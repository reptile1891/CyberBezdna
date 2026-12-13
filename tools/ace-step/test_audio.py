import json
from pathlib import Path
import shutil
import struct
import subprocess
import tempfile
import unittest
import wave

from audio import prepare


class AudioTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.path = self.root / "проверка стерео.wav"
        # A non-musical step signal makes both sides of the splice measurable.
        with wave.open(str(self.path), "wb") as target:
            target.setparams((2, 2, 48000, 0, "NONE", ""))
            target.writeframes(struct.pack("<hh", 12000, -7000) * 48000)
            target.writeframes(struct.pack("<hh", -5000, 9000) * 72000)
        self.original = self.path.read_bytes()

    def run_audio(self, **kw):
        return prepare(self.path, output=self.root / "out", **kw)

    def test_loop(self):
        folder = self.run_audio(bars=1, bpm=140, start=0.1)
        with wave.open(str(folder / "loop.wav")) as audio:
            self.assertEqual(audio.getnframes(), round(48000 * 240 / 140))
            self.assertEqual(audio.readframes(1), struct.pack("<hh", -5000, 9000))
            audio.setpos(3839)
            self.assertEqual(audio.readframes(1), struct.pack("<hh", 12000, -7000))
        meta = json.loads((folder / "audio.json").read_text(encoding="utf-8"))
        self.assertEqual(meta["start_frame"], 4800)
        self.assertEqual(self.path.read_bytes(), self.original)

    def test_exact_end_and_repeat(self):
        first = self.run_audio(bars=1, bpm=96, fade=0)
        second = self.run_audio(bars=1, bpm=96, fade=0)
        self.assertNotEqual(first, second)
        self.assertEqual((first / "loop.wav").read_bytes(), self.original)

    @unittest.skipUnless(hasattr(wave.Wave_read, "getformat"), "Python 3.15 required")
    def test_float_wav(self):
        with wave.open(str(self.path), "wb") as target:
            target.setparams((1, 4, 48000, 0, "NONE", ""))
            target.setformat(wave.WAVE_FORMAT_IEEE_FLOAT)
            target.writeframes(struct.pack("<f", 0.25) * 96000)
            target.writeframes(struct.pack("<f", -0.75) * 4800)
        folder = self.run_audio(bars=1, bpm=120, fade=0.1)
        with wave.open(str(folder / "loop.wav")) as audio:
            self.assertEqual(audio.getformat(), wave.WAVE_FORMAT_IEEE_FLOAT)
            self.assertEqual(audio.getnframes(), 96000)
            data = struct.unpack("<4800f", audio.readframes(4800))
            self.assertEqual(data[0], -0.75)
            self.assertAlmostEqual(data[2400], -0.75 + 2400 / 4799, places=6)
            self.assertEqual(data[-1], 0.25)

    def test_bad_input(self):
        for options in [dict(bars=1, bpm=96), dict(bars=2, bpm=140),
                        dict(bars=1, bpm=0), dict(bars=1), dict(start=-1, ogg=True)]:
            with self.assertRaises(ValueError):
                self.run_audio(**options)
        self.path.write_bytes(self.original[:-3])
        with self.assertRaises(ValueError):
            self.run_audio(bars=1, bpm=140)
        self.assertFalse((self.root / "out").exists())

    @unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "FFmpeg required")
    def test_vorbis(self):
        for name, options, frames in [("track", {}, 120000), ("loop", dict(bars=1, bpm=120), 96000)]:
            folder = self.run_audio(ogg=True, **options)
            ogg = str(folder / f"{name}.ogg")
            data = subprocess.check_output(["ffprobe", "-v", "error", "-show_streams", "-of", "json", ogg])
            stream = json.loads(data)["streams"][0]
            self.assertEqual(stream["codec_name"], "vorbis")
            self.assertEqual(stream["duration_ts"], frames)
            subprocess.run(["ffmpeg", "-v", "error", "-xerror", "-i", ogg, "-f", "null", "-"], check=True)
        self.assertEqual(self.path.read_bytes(), self.original)


if __name__ == "__main__":
    unittest.main()
