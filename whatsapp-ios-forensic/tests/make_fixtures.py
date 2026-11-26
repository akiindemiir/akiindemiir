"""Geriye dönük uyumluluk: başvuru veri seti artık wa_forensic.referans içinde."""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from wa_forensic import referans as _ref  # noqa: E402

globals().update({k: v for k, v in vars(_ref).items() if not k.startswith("__")})

if __name__ == "__main__":
    print(_ref.main(sys.argv[1] if len(sys.argv) > 1 else "fixtures"))
