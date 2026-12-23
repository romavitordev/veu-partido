"""ZUMBI DE TINTA, a versão da REGATA (O Segredo na Ilha): a construção está em npc_zumbi_tinta_lib.py."""
import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from npc_zumbi_tinta_lib import build

build('regata')
