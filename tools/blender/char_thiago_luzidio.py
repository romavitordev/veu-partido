"""
THIAGO FRITZ LUZIDIO (O Segredo na Floresta, quando leva o Símbolo) — public/models/thiago_luzidio.glb
Dono, 2026-12-18: "o modelo do Thiago versão luzidio para o modo santo berço". Referências (wiki, galeria do Thiago):
 - "Thiago Luzidio em OSNF Pt.2" (corpo inteiro) e "Arte de Thiago Luzidio": pele cinza-esverdeada, cabelo, sobrancelhas
   e barba BRANCOS, orelhas pontudas para cima, olhos todo pretos, a CRUZ escura no rosto (uma faixa da testa ao nariz e
   outra atravessando a testa — textures.js face_thiago_luzidio), braços à mostra e as duas mãos enfaixadas.
A roupa, o escudo e a espada são os do Thiago: é o mesmo script (char_thiago.py), que liga a versão pelo nome do arquivo.
"""
import os, runpy
runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'char_thiago.py'), run_name='__main__')
