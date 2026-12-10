"""Write tests/fixtures/qr.json with an independent encoder (the Python package
"qrcode"). Run only when the cases change.

Needs: pip install qrcode
"""
import json
from pathlib import Path

import qrcode
from qrcode.exceptions import DataOverflowError
from qrcode.util import MODE_8BIT_BYTE, QRData

LEVELS = {"L": qrcode.constants.ERROR_CORRECT_L, "M": qrcode.constants.ERROR_CORRECT_M,
          "Q": qrcode.constants.ERROR_CORRECT_Q, "H": qrcode.constants.ERROR_CORRECT_H}


def matrix(payload, level, version, mask):
    qr = qrcode.QRCode(version=version, error_correction=LEVELS[level], border=0, mask_pattern=mask)
    qr.add_data(QRData(payload, mode=MODE_8BIT_BYTE), optimize=0)
    qr.make(fit=False)
    return qr.get_matrix()


CASES = []
# Every version and level, with changing masks and a payload close to the capacity.
for version in range(1, 11):
    for i, level in enumerate("LMQH"):
        mask = (version + i) % 8
        probe = 1
        while True:
            try:
                matrix(b"x" * (probe + 1), level, version, mask)
                probe += 1
            except DataOverflowError:
                break
        text = ("https://example.com/menu/" * 20)[:probe]
        CASES.append((text, level, version, mask))
for mask in range(8):
    CASES.append(("https://example.com/menu/", "M", 2, mask))
CASES.append(("مطعم وهمي: https://example.com/", "Q", 4, 2))
CASES.append(("a", "M", 1, 0))

out = []
for text, level, version, mask in CASES:
    rows = matrix(text.encode("utf-8"), level, version, mask)
    out.append({"text": text, "level": level, "version": version, "mask": mask,
                "rows": ["".join("1" if m else "0" for m in row) for row in rows]})

path = Path(__file__).resolve().parent.parent / "tests" / "fixtures" / "qr.json"
path.write_text(json.dumps(out, ensure_ascii=False, indent=0) + "\n", encoding="utf-8", newline="\n")
print(f"{len(out)} cases written")
