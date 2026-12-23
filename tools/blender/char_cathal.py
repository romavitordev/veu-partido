"""
CATHAL — A Vigília, um dos três soldados do Exército Real (o lutador "Aed · Cathal · Tadg") — public/models/cathal.glb.
O uniforme e as peças de cada um estão em soldado_vigilia.py (referências: as artes de frente da wiki).
  exec(open(r"C:/Users/Vitor/veu-partido/tools/blender/mcp_build.py", encoding="utf-8").read()); mcp_build("cathal")
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from soldado_vigilia import build

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'cathal.glb'
build('cathal', OUT)
