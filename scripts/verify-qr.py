"""Decode this project's QR codes with an independent decoder (OpenCV), for every version and level.

Needs: pip install opencv-python-headless numpy, and Node.js on the PATH.
"""
import json
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
JS = """
import { encodeQr, qrCapacity } from "./src/qr.mjs";
const out = [];
for (let version = 1; version <= 10; version++) {
  for (const level of ["L", "M", "Q", "H"]) {
    let n = qrCapacity(level);
    for (; n > 0; n--) {
      try { encodeQr("x".repeat(n), { level, version }); break; } catch {}
    }
    const text = "https://example.com/".repeat(20).slice(0, n);
    const qr = encodeQr(text, { level, version });
    out.push({ version, level, text, rows: qr.modules.map((r) => r.map(Number)) });
  }
}
console.log(JSON.stringify(out));
"""
cases = json.loads(subprocess.run(["node", "--input-type=module", "-e", JS], cwd=ROOT, check=True,
                                  capture_output=True, text=True, encoding="utf-8").stdout)
detector = cv2.QRCodeDetector()
failed = []
for case in cases:
    pixels = (1 - np.pad(np.array(case["rows"], dtype=np.uint8), 4)) * 255
    # OpenCV can miss a code at one scale and read it at another, so try a few before failing it.
    for scale in (8, 6, 5, 10, 4):
        image = np.kron(pixels, np.ones((scale, scale), dtype=np.uint8))
        if detector.detectAndDecode(image)[0] == case["text"]:
            break
    else:
        failed.append(f'{case["version"]}{case["level"]}')
print(f"decoded {len(cases) - len(failed)} of {len(cases)} codes")
if failed:
    print("not decoded:", " ".join(failed))
    sys.exit(1)
