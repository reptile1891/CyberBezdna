"""Offline tests. No network, model calls or music generation."""
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import Mock, patch
import wave

import ace


class ClientTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        output = patch.object(ace, "OUTPUT", Path(temp.name))
        output.start()
        self.addCleanup(output.stop)
        self.api = ace.Server()
        self.api.models = [ace.TURBO]
        self.api.request = Mock()
        self.job = dict(prompt="instrumental", seed=0)

    def test_inventory(self):
        paths = {path: {method: {}} for path, method in [
            ("/release_task", "post"), ("/query_result", "post"),
            ("/v1/models", "get"), ("/v1/audio", "get")]}
        for inventory in [[{"id": "acestep/" + ace.TURBO}],
                          {"models": [{"name": ace.TURBO}, {"name": "other", "is_loaded": False}]}]:
            self.api.request.side_effect = [{"status": "ok"}, {"paths": paths}, inventory]
            self.api.check()
            self.assertEqual(self.api.models, [ace.TURBO])

    def test_request(self):
        data = ace.payload(ace.config(self.job), self.api)
        self.assertEqual(data["prompt"], self.job["prompt"])
        self.assertEqual(data["lyrics"], "[Instrumental]")
        self.assertEqual(data["audio_duration"], 30)
        self.assertEqual(data["batch_size"], 1)
        self.assertEqual(data["inference_steps"], 8)
        self.assertEqual(data["seed"], 0)
        self.assertFalse(data["use_random_seed"])
        self.assertNotIn("shift", data)
        self.api.fields = set(data) - {"audio_duration"}
        with self.assertRaisesRegex(ValueError, "audio_duration"):
            ace.payload(ace.config(self.job), self.api)

    def test_validate_entire_batch_before_submission(self):
        for bad in [dict(audio_duration=-1), dict(seed=-1), dict(batch_size=0),
                    dict(loop_bars=64), dict(inference_steps=21), dict(typo=True)]:
            with self.assertRaises(ValueError):
                ace.generate(self.api, [self.job, {**self.job, **bad}], 10)
        self.api.request.assert_not_called()

    def test_sequential_jobs_and_cached_fetch(self):
        order = []
        ids = iter(["first", "second"])

        def respond(path, body=None, **kwargs):
            order.append(path.split("?")[0])
            if path == "/release_task":
                return {"task_id": next(ids)}
            if path == "/query_result":
                task = body["task_id_list"][0]
                self.assertTrue((ace.task_folder(task) / "job.json").exists())
                rows = [{"file": "/v1/audio?path=tmp.wav", "seed_value": "0"}]
                return [{"task_id": task, "status": 1, "result": json.dumps(rows)}]
            with wave.open(str(kwargs["dest"]), "wb") as target:
                target.setparams((1, 2, 8000, 0, "NONE", ""))
                target.writeframes(bytes(16000))

        self.api.check = Mock()
        self.api.request.side_effect = respond
        ace.generate(self.api, [self.job, self.job], 10)
        ace.fetch(self.api, "first", 10)
        self.assertEqual(order, ["/release_task", "/query_result", "/v1/audio"] * 2)
        self.assertEqual(ace.read_json(ace.task_folder("first") / "01.json")["reported_seed"], "0")

    def test_timeout_and_failure(self):
        self.api.check = Mock()
        self.api.request.side_effect = [{"task_id": "job"}]
        with patch.object(ace.time, "monotonic", side_effect=[0, 11]):
            with self.assertRaises(TimeoutError):
                ace.generate(self.api, [self.job, self.job], 10)
        self.assertEqual(self.api.request.call_count, 1)
        self.assertEqual(ace.read_json(ace.task_folder("job") / "job.json")["task_id"], "job")
        self.api.request.side_effect = [[{"task_id": "job", "status": 2, "result": [{"error": "failed"}]}]]
        with self.assertRaisesRegex(ValueError, "failed"):
            ace.fetch(self.api, "job", 10)

    def test_local_download_only(self):
        dest = ace.OUTPUT / "test.wav"
        for url in ["https://example.org/v1/audio?path=x", "//127.0.0.1:8002/v1/audio?path=x",
                    "/v1/audio?path=x&key=x", "/other?path=x"]:
            with self.assertRaises(ValueError):
                self.api.download(url, dest)
        self.api.request.assert_not_called()
        self.api.request.side_effect = lambda *a, **k: k["dest"].write_bytes(b"RIFF")
        with self.assertRaises((wave.Error, EOFError)):
            self.api.download("/v1/audio?path=x", dest)
        self.assertEqual(list(ace.OUTPUT.iterdir()), [])


if __name__ == "__main__":
    unittest.main()
