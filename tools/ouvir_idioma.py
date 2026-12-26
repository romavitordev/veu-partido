"""Procura falas de voz multilíngue lidas em outro idioma (dono, 2026-12-26: a Aghata falava metade da frase em inglês).
Não há reconhecedor de fala: cada fala é comparada com a MESMA frase dita por uma voz só de português (MFCC + DTW). A nota
é a distância média ('tudo') e a do pior trecho de 1,2 s ('pior'), e o z de cada uma dentro das falas da mesma voz.
É um palpite para ouvir de novo, não uma prova: voz e efeito diferentes também afastam.

Uso: python tools/ouvir_idioma.py <pasta de trabalho> [--who a,b] [--audios pasta com os <hash>.mp3] [--ref voz]
A pasta de trabalho guarda as referências (e o notas.json). Precisa de numpy, edge-tts e ffmpeg."""
import argparse
import asyncio
import json
import subprocess
from pathlib import Path

import edge_tts
import numpy as np

RAIZ = Path(__file__).resolve().parent.parent
ANTONIO, FRANCISCA = 'pt-BR-AntonioNeural', 'pt-BR-FranciscaNeural'
SR, PASSO = 16000, 160
LISTA = """const m = await import('./tools/voices.mjs');
console.log(JSON.stringify([...await m.collect()].map(([key, l]) => ({ key, who: l.who, voice: m.CAST[l.who].voice, rate: m.CAST[l.who].rate, text: m.spoken(l.text || '') }))));"""


def mfcc(arquivo):
    cru = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(arquivo), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(cru, np.float32)
    x = np.append(x[0], x[1:] - 0.97 * x[:-1])
    quadros = np.lib.stride_tricks.sliding_window_view(x, 400)[::PASSO] * np.hamming(400)
    pot = np.abs(np.fft.rfft(quadros, 512)) ** 2
    mel = lambda f: 2595 * np.log10(1 + f / 700)
    pontos = (700 * (10 ** (np.linspace(mel(60), mel(7600), 28) / 2595) - 1)) * 512 / SR
    k = np.arange(257)
    banco = np.array([np.maximum(0, np.minimum((k - a) / (b - a), (c - k) / (c - b))) for a, b, c in zip(pontos, pontos[1:], pontos[2:])])
    logm = np.log(pot @ banco.T + 1e-8)
    forca = logm.mean(1)
    fala = np.flatnonzero(forca > forca.max() - 7)
    logm = logm[fala[0]:fala[-1] + 1]  # sem o silêncio das pontas
    n = np.arange(26)
    c = logm @ np.cos(np.pi * np.outer(np.arange(1, 13), (n + 0.5) / 26)).T
    c = (c - c.mean(0)) / (c.std(0) + 1e-8)  # tira o timbre fixo da voz e do filtro
    d = np.gradient(c, axis=0)
    v = np.hstack([c, d / (d.std(0) + 1e-8) * 0.5])
    return v / (np.linalg.norm(v, axis=1, keepdims=True) + 1e-8)


def dtw(a, b):
    custo = 1 - a @ b.T
    n, m = custo.shape
    D = np.full((n + 1, m + 1), np.inf)
    D[0, 0] = 0
    for s in range(2, n + m + 1):  # por antidiagonais, para o numpy fazer o laço de dentro
        i = np.arange(max(1, s - m), min(n, s - 1) + 1)
        j = s - i
        D[i, j] = custo[i - 1, j - 1] + np.minimum(np.minimum(D[i - 1, j - 1], D[i - 1, j]), D[i, j - 1])
    i, j, caminho = n, m, []
    while i and j:
        caminho.append((i - 1, custo[i - 1, j - 1]))
        k = np.argmin((D[i - 1, j - 1], D[i - 1, j], D[i, j - 1]))
        i, j = i - (k != 2), j - (k != 1)
    por_quadro = np.zeros(n)
    vezes = np.zeros(n)
    for q, v in caminho:
        por_quadro[q] += v
        vezes[q] += 1
    por_quadro /= np.maximum(vezes, 1)
    janela = min(120, n)
    pior = np.convolve(por_quadro, np.ones(janela) / janela, 'valid').max()
    return float(por_quadro.mean()), float(pior)


async def referencias(falas, pasta):
    vez = asyncio.Semaphore(5)

    async def uma(f):
        saida = pasta / f"{f['key']}_{f['ref']}.mp3"
        if saida.exists() and saida.stat().st_size:
            return
        async with vez:
            for tentativa in range(4):
                try:
                    # voz só de português: não tem idioma para errar
                    await edge_tts.Communicate(f['text'], f['ref'], rate=f['rate']).save(str(saida))
                    return
                except Exception:
                    saida.unlink(missing_ok=True)
                    if tentativa == 3:
                        raise
                    await asyncio.sleep(2 * (tentativa + 1))

    await asyncio.gather(*(uma(f) for f in falas))


def z(valores):
    v = np.array(valores)
    med = np.median(v)
    return (v - med) / (1.4826 * np.median(np.abs(v - med)) + 1e-8)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('pasta', type=Path)
    ap.add_argument('--who', help='só estas pessoas (sem isto: todas as de voz multilíngue)')
    ap.add_argument('--audios', type=Path, default=RAIZ / 'public/voices/pt-BR')
    ap.add_argument('--ref', help='voz de comparação (sem isto: Francisca para Ava e Emma, Antonio para o resto)')
    a = ap.parse_args()
    a.pasta.mkdir(parents=True, exist_ok=True)
    todas = json.loads(subprocess.run(['node', '--input-type=module', '-e', LISTA], cwd=RAIZ, capture_output=True, check=True).stdout)
    quem = a.who.split(',') if a.who else None
    falas = [f for f in todas if (f['who'] in quem if quem else 'Multilingual' in f.get('voice', '')) and (a.audios / f"{f['key']}.mp3").exists()]
    for f in falas:
        f['ref'] = a.ref or (FRANCISCA if any(n in f['voice'] for n in ('Ava', 'Emma')) else ANTONIO)
    asyncio.run(referencias(falas, a.pasta))
    for f in falas:
        f['tudo'], f['pior'] = dtw(mfcc(a.audios / f"{f['key']}.mp3"), mfcc(a.pasta / f"{f['key']}_{f['ref']}.mp3"))
    for who in {f['who'] for f in falas}:
        grupo = [f for f in falas if f['who'] == who]
        for campo in ('tudo', 'pior'):
            for f, nota in zip(grupo, z([f[campo] for f in grupo])):
                f['z_' + campo] = float(nota)
    falas.sort(key=lambda f: -max(f['z_tudo'], f['z_pior']))
    (a.pasta / 'notas.json').write_text(json.dumps(falas, ensure_ascii=False, indent=1), encoding='utf-8')
    for f in falas:
        print(f"{f['key']:8} {f['who']:11} tudo {f['tudo']:.3f} (z {f['z_tudo']:+.1f})  pior {f['pior']:.3f} (z {f['z_pior']:+.1f})  {f['text']}")


if __name__ == '__main__':
    main()
