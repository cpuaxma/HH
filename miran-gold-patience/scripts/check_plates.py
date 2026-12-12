#!/usr/bin/env python3
"""Refuses a final render while any shot still uses a placeholder plate."""
import json, os, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
P = json.load(open(os.path.join(ROOT, 'src', 'plates.json')))
missing = [k for k, v in P.items() if not k.startswith('_') and (not v['file'] or not os.path.exists(os.path.join(ROOT, 'public', v['file'])))]
if missing:
    sys.exit(f'Shots {", ".join(missing)} have no generated plate yet. Render the animatic instead (npm run animatic).')
print('All plates present.')
