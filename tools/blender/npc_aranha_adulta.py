"""
A ARANHA ADULTA, do tamanho de uma pessoa (Floresta das Aranhas): PROPOSTA — uma Desovada que comeu; o molde está em npc_aranha_lib.py.
Pelo MCP: mcp_build("aranha_adulta", kind="npc")
"""
import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from npc_aranha_lib import aranha

aranha('aranha_adulta', sys.argv[sys.argv.index('--') + 1], orc=0.62, fina=0.86, cerdas=26, seed=9, res=0.012,
       cor={'skin': '#34362c', 'fold': '#74785e', 'belly': '#25271d'})
