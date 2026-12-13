"""NIDERE (O Segredo na Floresta; o "Cão de Lodo") — mob da onda final da Noite na Fazenda, o Ato 1 de Santo Berço
(docs/SANTO-BERCO-FASE.md, D30). Pela miniatura oficial vista na wiki (2026-12-13, "Miniatura Nidere em O Segredo na
Floresta"; a do Livro de Regras e a graphic novel Parte 2 confirmam o lobo de pelo desgrenhado): lobo PRETO e magro, de
pernas compridas, a cara de CRÂNIO cinza com os olhos VERMELHOS e os dentes à mostra, três espetos curvos atrás de cada
orelha, o rabo peludo. Sobre o cão da tinta (npc_bicho_lib.py, kind 'nidere'): as mesmas juntas do InkBeast (body,
torso, head, jaw, as quatro pernas e tail). PROPOSTA: o tamanho (maior que o cão da Tinta).
Pelo MCP: exec(open(r"E:/arena paranormal/tools/blender/mcp_build.py", encoding="utf-8").read()); mcp_build("nidere", kind="npc")
"""
import sys
import os

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from npc_bicho_lib import build

build('nidere')
