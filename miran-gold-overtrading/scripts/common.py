"""Shared paths. Intermediate frames and data go to WORK (default: ../work, git-ignored)."""
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = os.environ.get('WORK', os.path.join(ROOT, 'work'))
for d in ('all', 'clean', 'work', 'vo_final'):
    os.makedirs(os.path.join(S, d), exist_ok=True)
