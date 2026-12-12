"""Reads API keys from the environment, or from a .env file in this folder or the repo root. Never prints them."""
import os, pathlib

def key(name):
    if os.environ.get(name):
        return os.environ[name]
    here = pathlib.Path(__file__).resolve().parent.parent
    for p in (here / '.env', here.parent / '.env'):
        if p.exists():
            for line in p.read_text().splitlines():
                k, _, v = line.partition('=')
                if k.strip() == name and v.strip():
                    return v.strip().strip('"\'')
    raise SystemExit(f'{name} not found in the environment or a .env file')
