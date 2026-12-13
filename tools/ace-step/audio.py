"""Локальная подготовка петель 4/4 и OGG Vorbis из WAV."""

import argparse
import json
import math
from pathlib import Path
import shutil
import struct
import subprocess
import tempfile
import wave


OUTPUT = Path(__file__).resolve().parent / "output"


def crossfade(head, tail, frames, channels, width, floating):
    """Продолжение после конца петли плавно переходит в её начало."""
    mixed = bytearray(head)
    for frame in range(frames):
        for channel in range(channels):
            i = (frame * channels + channel) * width
            if floating:
                a = struct.unpack_from("<f", tail, i)[0]
                b = struct.unpack_from("<f", head, i)[0]
                struct.pack_into("<f", mixed, i, a + (b - a) * frame / (frames - 1))
                continue
            a = int.from_bytes(tail[i:i + width], "little", signed=True)
            b = int.from_bytes(head[i:i + width], "little", signed=True)
            value = round(a + (b - a) * frame / (frames - 1))
            mixed[i:i + width] = value.to_bytes(width, "little", signed=True)
    return mixed


def read_frames(source, count):
    data = source.readframes(count)
    if len(data) != count * source.getsampwidth() * source.getnchannels():
        raise ValueError("Оборванный WAV. Данных меньше, чем указано в заголовке.")
    return data


def prepare(path, *, bars=None, bpm=None, start=0.0, fade=None, ogg=False, output=OUTPUT):
    if bars is None:
        if not ogg or bpm is not None or fade is not None or start:
            raise ValueError("Укажите --bars и --bpm для петли или только --ogg для конвертации.")
        fade = 0
    elif type(bars) is not int or bars < 1 or bpm is None or not 30 <= bpm <= 300:
        raise ValueError("Нужны целое число тактов от 1 и темп от 30 до 300 BPM.")
    if not math.isfinite(start) or start < 0:
        raise ValueError("Начало должно быть задано в секундах от нуля.")
    if fade is None:
        fade = 0.08
    if not 0 <= fade <= 2:
        raise ValueError("Длина перехода должна быть от 0 до 2 секунд.")
    encoder = shutil.which("ffmpeg") if ogg else None
    if ogg and not encoder:
        raise ValueError("Для --ogg нужен FFmpeg с libvorbis в PATH.")

    with wave.open(str(path), "rb") as source:
        channels, width, rate, total, _, _ = source.getparams()
        floating = hasattr(source, "getformat") and source.getformat() == wave.WAVE_FORMAT_IEEE_FLOAT
        if channels not in (1, 2) or width not in (2, 3, 4) or not rate or not total:
            raise ValueError("Нужен непустой WAV, моно или стерео, 16, 24 или 32 бита.")
        first = round(start * rate)
        length = round(bars * 240 * rate / bpm) if bars else total
        overlap = round(fade * rate)
        if length < 1 or overlap >= length or (fade and overlap < 2):
            raise ValueError("Переход должен быть короче петли и занимать хотя бы два отсчёта или ноль.")
        if first + length + overlap > total:
            raise ValueError(f"С учётом перехода нужно {(first + length + overlap) / rate:.4f} с, "
                             f"доступно {total / rate:.4f} с. Уменьшите --bars, --start или --fade.")
        source.setpos(total - 1)
        read_frames(source, 1)

        output.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=output) as temp:
            folder = Path(temp)
            audio = path
            if bars:
                audio = folder / "loop.wav"
                with wave.open(str(audio), "wb") as target:
                    target.setparams(source.getparams())
                    # getparams() omits the IEEE float flag even on Python 3.15.
                    if floating:
                        target.setformat(wave.WAVE_FORMAT_IEEE_FLOAT)
                    target.setnframes(length)
                    if overlap:
                        source.setpos(first + length)
                        tail = read_frames(source, overlap)
                        source.setpos(first)
                        head = read_frames(source, overlap)
                        target.writeframesraw(crossfade(head, tail, overlap, channels, width, floating))
                    source.setpos(first + overlap)
                    remaining = length - overlap
                    while remaining:
                        count = min(65536, remaining)
                        target.writeframesraw(read_frames(source, count))
                        remaining -= count
            if ogg:
                subprocess.run([encoder, "-nostdin", "-v", "error", "-xerror", "-n",
                                "-f", "wav", "-i", str(audio.resolve()), "-map", "0:a:0",
                                "-map_metadata", "-1", "-c:a", "libvorbis", "-q:a", "6",
                                str(folder / ("loop.ogg" if bars else "track.ogg"))],
                               check=True, timeout=300)
            info = dict(source=path.name, sample_rate=rate, channels=channels, bits=8 * width,
                        encoding="float" if floating else "pcm",
                        source_frames=total, start_frame=first, fade_frames=overlap,
                        frames=length, seconds=length / rate, bars=bars, bpm=bpm, ogg=ogg)
            metadata = json.dumps(info, ensure_ascii=False, indent=2)
            (folder / "audio.json").write_text(metadata + "\n", encoding="utf-8")
            result = output / f"{path.stem}-{folder.name}"
            folder.rename(result)
            return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("wav", type=Path, help="Исходный WAV (PCM или float32)")
    parser.add_argument("--bars", type=int, help="Количество тактов 4/4")
    parser.add_argument("--bpm", type=float, help="Темп в ударах в минуту")
    parser.add_argument("--start", type=float, default=0, help="Начало петли в секундах")
    parser.add_argument("--fade", type=float, help="Переход в секундах (по умолчанию 0.08, 0 отключает)")
    parser.add_argument("--ogg", action="store_true", help="Сохранить OGG Vorbis")
    args = parser.parse_args()
    try:
        print(prepare(args.wav, bars=args.bars, bpm=args.bpm, start=args.start,
                      fade=args.fade, ogg=args.ogg))
    except (OSError, EOFError, wave.Error, ValueError, OverflowError, subprocess.SubprocessError) as exc:
        parser.error(str(exc) or "Не удалось прочитать WAV.")


if __name__ == "__main__":
    main()
