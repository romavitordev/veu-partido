"""
A ARACNASITA, a Cobaia 02 (chefe da Floresta das Aranhas): o molde está em npc_aranha_lib.py, com as referências.
Pelo MCP: exec(open(r"C:/Users/Vitor/veu-partido/tools/blender/mcp_build.py", encoding="utf-8").read()); mcp_build("aracnasita", kind="npc")
"""
import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from npc_aranha_lib import aranha

aranha('aracnasita', sys.argv[sys.argv.index('--') + 1], bolsa=True, simbolo=True, orc=1.7, cerdas=70, res=0.0095)
