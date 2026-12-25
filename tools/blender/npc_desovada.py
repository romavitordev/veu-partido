"""
A ARANHA DESOVADA, a pequena (Floresta das Aranhas): a cópia preta e fina da Aracnasita, com as patas em mãozinhas; o molde está em
npc_aranha_lib.py. Vem em bando: sem cotovelo e com a malha leve. Pelo MCP: mcp_build("desovada", kind="npc")
"""
import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from npc_aranha_lib import aranha

aranha('desovada', sys.argv[sys.argv.index('--') + 1], orc=0.16, fina=0.66, joelho=False, cerdas=0, seed=3, res=0.017,
       cor={'skin': '#26271f', 'fold': '#5c5e48', 'deep': '#0b0b0a', 'belly': '#1d1e17'})
