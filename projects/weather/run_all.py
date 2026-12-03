"""Rebuild the Chongqing weather analysis from the archived daily observations."""
from pathlib import Path
import subprocess
import sys


def main():
    root = Path(__file__).resolve().parent
    for script in ("clean.py", "analyze.py", "plot.py"):
        subprocess.run([sys.executable, str(root / "code" / script)], cwd=root, check=True)


if __name__ == "__main__":
    main()
