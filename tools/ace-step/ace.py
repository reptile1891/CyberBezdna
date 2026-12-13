"""Loopback-only ACE-Step 1.5 client. No dependencies for generation."""
from __future__ import annotations

import argparse
import ast
import http.client
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import subprocess
import time
from urllib.parse import parse_qs, urlencode, urlsplit
import wave

from audio import OUTPUT, prepare

TURBO = "acestep-v15-turbo"
DEFAULTS = dict(name="track", model=TURBO, genre="", bpm=140, key_scale="E minor",
                time_signature="4", audio_duration=30, inference_steps=8,
                infer_method="ode", batch_size=1, thinking=False, guidance_scale=7.0,
                shift=3.0, loop_bars=0, start=0.0, fade=0.08, ogg=False)


def require(ok, message):
    if not ok:
        raise ValueError(message)


def write_json(path, data):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(path)


def read_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8-sig"))


def number(value, low, high, name, integer=False):
    require(type(value) in ((int,) if integer else (int, float)) and low <= value <= high,
            f"{name} вне диапазона {low}–{high}")


class Server:
    def __init__(self):
        self.fields = set()
        self.models = []
        self.schema = ""

    def request(self, path, body=None, *, timeout=15, dest=None):
        # Direct loopback connection, no system HTTP proxy, redirects or remote URLs.
        conn = http.client.HTTPConnection("127.0.0.1", 8001, timeout=timeout)
        headers = {"Content-Type": "application/json"}
        if os.getenv("ACESTEP_API_KEY"):
            headers["Authorization"] = "Bearer " + os.environ["ACESTEP_API_KEY"]
        try:
            conn.request("GET" if body is None else "POST", path,
                         None if body is None else json.dumps(body).encode(), headers)
            reply = conn.getresponse()
            if reply.status != 200:
                raise ValueError(f"{path.split('?')[0]} HTTP {reply.status} {reply.reason}")
            if dest:
                with dest.open("wb") as stream:
                    size = reply.length
                    shutil.copyfileobj(reply, stream)
                    require(size is None or stream.tell() == size, "Неполная загрузка")
                return
            result = json.loads(reply.read())
            if path == "/openapi.json":
                return result
            require(isinstance(result, dict), f"{path}: неверный ответ")
            require(result.get("code", 200) == 200 and not result.get("error"),
                    f"{path}: {result.get('error') or result.get('detail') or result.get('code')}")
            return result.get("data", result)
        finally:
            conn.close()

    def check(self):
        health = self.request("/health")
        require(health.get("status") in ("ok", "healthy", "ready"), f"Сервис не готов: {health}")
        doc = self.request("/openapi.json")
        paths = doc.get("paths", {})
        for path, method in [("/release_task", "post"), ("/query_result", "post"),
                             ("/v1/audio", "get"), ("/v1/models", "get")]:
            require(method in paths.get(path, {}), f"OpenAPI: нет {method.upper()} {path}")
        content = paths["/release_task"]["post"].get("requestBody", {}).get("content", {})
        spec = content.get("application/json", {}).get("schema", {})
        schemas = doc.get("components", {}).get("schemas", {})
        if "$ref" in spec:
            spec = schemas.get(spec["$ref"].split("/")[-1], {})
        self.fields = set(spec.get("properties", {}))
        self.schema = "OpenAPI" if self.fields else ""
        if not self.fields:
            # Official FastAPI handlers may parse Request directly, with no requestBody.
            root = Path(os.environ.get("ACESTEP_HOME", "."))
            for rel in ("acestep/api/http/release_task_models.py", "acestep/api_server.py"):
                file = root / rel
                if not file.is_file():
                    continue
                tree = ast.parse(file.read_text(encoding="utf-8-sig"))
                for cls in tree.body:
                    if isinstance(cls, ast.ClassDef) and cls.name == "GenerateMusicRequest":
                        self.fields = {x.target.id for x in cls.body if isinstance(x, ast.AnnAssign)
                                       and isinstance(x.target, ast.Name)}
                        self.schema = rel
                        break
                if self.fields:
                    break
        inventory = self.request("/v1/models")
        # Some builds register the OpenAI-compatible list before the native one.
        if isinstance(inventory, list):
            self.models = [m["id"].removeprefix("acestep/") for m in inventory
                           if m.get("id") and m.get("is_loaded", True)]
        else:
            self.models = [m["name"] for m in inventory["models"] if m.get("is_loaded", True)]
        print("ACE-Step API", health.get("version", ""), "· модели:", ", ".join(self.models) or "нет")
        print("Поля генерации:", self.schema or "нет локальной схемы, используются поля API.md")
        print("FFmpeg:", shutil.which("ffmpeg") or "нет, доступен экспорт WAV")
        require(self.models, "Нет доступных моделей")

    def query(self, task, timeout=15):
        entries = self.request("/query_result", {"task_id_list": [task]}, timeout=timeout)
        entry = next((e for e in entries if str(e.get("task_id")) == task), None)
        require(entry, f"Сервер не нашёл задание {task}")
        return entry

    def download(self, url, dest):
        parsed = urlsplit(url)
        require(parsed.path == "/v1/audio" and not parsed.fragment,
                "Ожидался адрес /v1/audio?path=...")
        if parsed.netloc or parsed.scheme:
            require(parsed.scheme == "http" and parsed.netloc in ("localhost:8001", "127.0.0.1:8001"),
                    "Отказ от внешней загрузки")
        query = parse_qs(parsed.query)
        require(set(query) == {"path"} and len(query["path"]) == 1, "Некорректная ссылка WAV")
        temp = dest.with_suffix(".part")
        try:
            self.request("/v1/audio?" + urlencode(query, doseq=True), dest=temp, timeout=120)
            info = inspect_wav(temp)
            temp.replace(dest)
            return info
        finally:
            temp.unlink(missing_ok=True)


def inspect_wav(path):
    with wave.open(str(path), "rb") as wav:
        channels, width, rate, frames, _, _ = wav.getparams()
        require(frames > 0 and rate > 0, "Пустая запись")
        wav.setpos(frames - 1)
        require(len(wav.readframes(1)) == width * channels, "Неполная загрузка WAV")
        floating = hasattr(wav, "getformat") and wav.getformat() == wave.WAVE_FORMAT_IEEE_FLOAT
        return dict(seconds=frames / rate, frames=frames, sample_rate=rate, channels=channels,
                    bits=8 * width, encoding="float" if floating else "pcm")


def config(job):
    require(isinstance(job, dict), "Нужен JSON-объект")
    unknown = job.keys() - DEFAULTS.keys() - {"prompt", "seed"}
    require(not unknown, f"Неизвестные параметры: {sorted(unknown)}")
    x = {**DEFAULTS, "seed": secrets.randbelow(2**31), **job}
    for key in ("name", "prompt", "model", "key_scale"):
        require(isinstance(x.get(key), str) and x[key].strip(), f"Укажите {key}")
    require(isinstance(x["genre"], str), "genre должен быть строкой")
    require(x["time_signature"] in ("2", "3", "4", "6"), "Размер: 2, 3, 4 или 6")
    require(x["infer_method"] in ("ode", "sde"), "Метод: ode или sde")
    require(type(x["ogg"]) is bool and type(x["thinking"]) is bool, "ogg и thinking должны быть true/false")
    number(x["audio_duration"], 10, 600, "audio_duration")
    number(x["bpm"], 30, 300, "bpm", True)
    number(x["seed"], 0, 2**32-1, "seed", True)
    number(x["inference_steps"], 1, 20 if "turbo" in x["model"].lower() else 200, "inference_steps", True)
    number(x["batch_size"], 1, 8, "batch_size", True)
    number(x["guidance_scale"], 0, 30, "guidance_scale")
    number(x["shift"], 1, 5, "shift")
    number(x["loop_bars"], 0, 1024, "loop_bars", True)
    number(x["start"], 0, 600, "start")
    number(x["fade"], 0, 2, "fade")
    if x["loop_bars"]:
        require(x["time_signature"] == "4", "Автоматическая нарезка по тактам рассчитана на 4/4")
        length = x["loop_bars"] * 240 / x["bpm"]
        require(x["fade"] < length and x["start"] + length + x["fade"] <= x["audio_duration"],
                "Петля с переходом не помещается в трек")
    else:
        require(not x["start"] and x["fade"] == DEFAULTS["fade"],
                "Для start и fade укажите loop_bars")
    if "turbo" in x["model"].lower():
        require(x["shift"] == DEFAULTS["shift"] and x["guidance_scale"] == DEFAULTS["guidance_scale"],
                "Параметры shift и guidance_scale предназначены для базовых моделей")
    return x


def payload(x, api):
    model = x["model"]
    require(model in api.models, f"Модель {model} недоступна. Проверьте check")
    keys = "bpm key_scale time_signature audio_duration seed inference_steps batch_size infer_method thinking"
    data = {k: x[k] for k in keys.split()}
    prompt = ", ".join(filter(None, (x["prompt"].strip(), x["genre"].strip())))
    if "instrumental" not in prompt.lower():
        prompt += ", instrumental, no vocals"
    data.update(prompt=prompt, lyrics="[Instrumental]", model=model, use_random_seed=False,
                audio_format="wav", task_type="text2music", vocal_language="unknown",
                use_cot_caption=False, use_cot_language=False, use_format=False)
    if "turbo" not in model.lower():
        data.update(guidance_scale=x["guidance_scale"], shift=x["shift"])
    if api.fields:
        for key, alias in [("prompt", "caption"), ("key_scale", "keyscale"),
                           ("audio_duration", "duration"), ("time_signature", "timesignature")]:
            if key not in api.fields and alias in api.fields:
                data[alias] = data.pop(key)
        for key in ("use_cot_caption", "use_cot_language", "use_format", "vocal_language", "task_type"):
            if key not in api.fields:
                data.pop(key)
        missing = data.keys() - api.fields
        require(not missing, f"В схеме сервера отсутствуют параметры {sorted(missing)}")
    return data


def task_folder(task):
    require(isinstance(task, str) and re.fullmatch(r"[a-zA-Z0-9_-]{1,100}", task),
            "Неверный ID задания")
    return OUTPUT / ("task-" + task)


def progress(api, task, timeout=15):
    entry = api.query(task, timeout)
    state = int(entry["status"])
    rows = entry.get("result") or []
    if isinstance(rows, str):
        rows = json.loads(rows)
    require(isinstance(rows, list) and all(isinstance(r, dict) for r in rows),
            "Неверный формат результата ACE-Step")
    first = rows[0] if rows else {}
    if state == 2:
        raise ValueError(f"{task}: {first.get('error') or 'задание завершилось ошибкой'}")
    require(state in (0, 1), f"Неизвестный статус {state}")
    if state == 1:
        require(rows and all(r.get("file") for r in rows), "В ответе нет аудиофайлов")
        return "готово", rows
    stage = first.get("stage", "ожидание или неизвестный ID")
    percent = first.get("progress")
    return (f"{stage} {percent:.0%}" if isinstance(percent, (float, int)) else stage), []


def wait_result(api, task, timeout):
    deadline = time.monotonic() + timeout
    previous = None
    while True:
        left = deadline - time.monotonic()
        if left <= 0:
            raise TimeoutError(f"Время ожидания задания {task} истекло")
        message, rows = progress(api, task, min(15, left))
        if message != previous:
            print(task, message, flush=True)
            previous = message
        if rows:
            return rows
        time.sleep(max(0, min(2, deadline - time.monotonic())))


def fetch(api, task, timeout):
    folder = task_folder(task)
    path = folder / "job.json"
    job = read_json(path) if path.exists() else {"task_id": task}
    settings = job.get("settings", {})
    if "results" not in job:
        rows = wait_result(api, task, timeout)
        # Keep download links for recovery, without storing logs or credentials.
        job["results"] = [{k: row[k] for k in ("file", "seed_value", "dit_model", "metas") if k in row}
                          for row in rows]
        folder.mkdir(parents=True, exist_ok=True)
        write_json(path, job)
    for index, row in enumerate(job["results"], 1):
        wav = folder / f"{index:02}.wav"
        sidecar = wav.with_suffix(".json")
        info = inspect_wav(wav) if wav.exists() else api.download(row["file"], wav)
        print(f"{wav} · {info['seconds']:.3f} с", flush=True)
        seeds = str(row.get("seed_value") or "").split(",")
        seed = seeds[0] if len(seeds) == 1 else seeds[index - 1] if index <= len(seeds) else ""
        meta = dict(task_id=task, settings=settings, request=job.get("request"), audio=info,
                    file=wav.name, model=row.get("dit_model"), metas=row.get("metas"),
                    reported_seed=seed.strip() or None)
        if sidecar.exists() and (processed := read_json(sidecar).get("processed")):
            meta["processed"] = processed
        write_json(sidecar, meta)
        bars = settings.get("loop_bars")
        if bars or settings.get("ogg"):
            product = ("loop.ogg" if settings["ogg"] else "loop.wav") if bars else "track.ogg"
            if not meta.get("processed") or not (folder / meta["processed"] / product).is_file():
                options = dict(bars=bars, bpm=settings["bpm"], start=settings["start"],
                               fade=settings["fade"]) if bars else {}
                target = prepare(wav, output=folder, ogg=settings["ogg"], **options)
                meta["processed"] = target.name
                write_json(sidecar, meta)
            print(folder / meta["processed"])
    require(len(job["results"]) == settings.get("batch_size", len(job["results"])),
            "Сервер вернул другое количество вариантов. Полученные файлы сохранены.")


def generate(api, jobs, timeout, submit_only=False):
    require(isinstance(jobs, list) and jobs, "Нужен непустой JSON-массив заданий")
    settings = [config(job) for job in jobs]
    if any(x["ogg"] for x in settings):
        require(shutil.which("ffmpeg"), "Для --ogg нужен FFmpeg с libvorbis в PATH")
    api.check()
    requests = [payload(x, api) for x in settings]
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for x, request in zip(settings, requests):
        # Never retry this POST: a lost response may already have queued a job.
        try:
            reply = api.request("/release_task", request, timeout=30)
        except (OSError, http.client.HTTPException) as exc:
            raise OSError("Связь прервана при отправке. Проверьте очередь сервера перед повтором.") from exc
        task = reply["task_id"]
        print(f"ID: {task} · {x['name']} · продолжить: python tools/ace-step/ace.py fetch {task}",
              flush=True)
        folder = task_folder(task)
        folder.mkdir()
        write_json(folder / "job.json", dict(task_id=task, settings=x, request=request))
        if not submit_only:
            fetch(api, task, timeout)


def main():
    parser = argparse.ArgumentParser(description="Инструментальные треки через локальный ACE-Step 1.5")
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("check", help="Проверить API, модели и FFmpeg")
    single = commands.add_parser("generate", help="Создать трек")
    single.add_argument("--prompt", required=True)
    single.add_argument("--seed", type=int)
    for key, default in DEFAULTS.items():
        flag = "--" + key.replace("_", "-")
        if isinstance(default, bool):
            single.add_argument(flag, action="store_true")
        else:
            kind = float if key == "audio_duration" else type(default)
            single.add_argument(flag, type=kind, default=default, help=f"по умолчанию {default}")
    single.add_argument("--submit-only", action="store_true", help="Вернуть ID без ожидания")
    batch = commands.add_parser("batch", help="Выполнить JSON-массив по порядку")
    batch.add_argument("file", type=Path)
    status = commands.add_parser("status", help="Запросить текущий статус")
    resume = commands.add_parser("fetch", help="Дождаться и сохранить по ID")
    for sub in (status, resume):
        sub.add_argument("task")
    for sub in (single, batch, resume):
        sub.add_argument("--timeout", type=int, default=900, help="Ожидание каждого задания в секундах")
    args = parser.parse_args()
    api = Server()
    try:
        if hasattr(args, "timeout"):
            number(args.timeout, 1, 86400, "timeout", True)
        if args.command == "check":
            api.check()
        elif args.command == "status":
            print(args.task, progress(api, args.task)[0])
        elif args.command == "fetch":
            fetch(api, args.task, args.timeout)
        elif args.command == "batch":
            generate(api, read_json(args.file), args.timeout)
        else:
            job = {k: v for k, v in vars(args).items()
                   if k not in ("command", "submit_only", "timeout") and v is not None}
            generate(api, [job], args.timeout, args.submit_only)
    except KeyboardInterrupt:
        parser.exit(130, "Остановлен клиент. Задание на сервере может продолжаться.\n")
    except (OSError, EOFError, ValueError, TypeError, KeyError, AttributeError, http.client.HTTPException,
            wave.Error, subprocess.SubprocessError) as exc:
        detail = str(exc) or "пустой ответ"
        if key := os.getenv("ACESTEP_API_KEY"):
            detail = detail.replace(key, "***")
        parser.exit(1, f"Ошибка ACE-Step: {detail}\n")


if __name__ == "__main__":
    main()
