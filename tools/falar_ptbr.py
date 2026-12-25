"""edge-tts com o idioma do pedido em pt-BR. A biblioteca manda xml:lang='en-US' fixo, e as vozes multilíngues (Emma, Ava, Andrew, Brian)
liam algumas frases curtas em inglês (dono, 2026-12-25: "Aghata misturou ptbr com inglês numa frase").
Uso: python tools/falar_ptbr.py <voz> <rate> <saida.mp3> <texto>"""
import asyncio
import sys

from edge_tts import communicate as c

ssml = c.mkssml


def em_portugues(tc, texto):
    s = ssml(tc, texto)
    assert "xml:lang='en-US'" in s, 'o edge-tts mudou: confira onde vai o idioma'
    return s.replace("xml:lang='en-US'", "xml:lang='pt-BR'", 1)


c.mkssml = em_portugues
voz, rate, saida, texto = sys.argv[1:5]
asyncio.run(c.Communicate(texto, voz, rate=rate).save(saida))
