"""Transforma um GIF de personagem (fundo liso escuro) em folha de sprites para o Phaser.

Uso:
    python3 -I ferramentas/gif_para_sprites.py ENTRADA.gif SAIDA_SEM_EXTENSAO \
        --acoes parado=0-11 defesa=12-19 ataque=20-29 [--escala 0.5] [--cores 64]

O que faz, quadro a quadro:
1. Tira o fundo: cor mediana das bordas, removida por inundação a partir das bordas, com tolerância
   (o que é da cor do fundo mas está preso dentro do desenho, como o vão entre as pernas, também sai se
   tocar a borda por algum caminho).
2. Recorta todos os quadros pela MESMA caixa (a união do que aparece em todos), para o boneco não
   "pular" entre quadros.
3. Reduz para a grade de pixel de verdade (--escala) e limita a paleta (--cores), com uma paleta única
   para todos os quadros. Sem pontilhado, para ficar pixel art limpo.
4. Monta uma folha em grade de até 4096 px de largura (SAIDA.png) e um JSON (SAIDA.json) com o tamanho do quadro, a âncora dos
   pés e as ações com os índices dos quadros e o tempo de cada um.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageSequence
from scipy import ndimage


def tira_magenta(rgb: np.ndarray) -> np.ndarray:
    """Tira o tom do fundo magenta que vaza nas partes translúcidas (sombra, névoa, brilho).

    Magenta = vermelho e azul acima do verde. Onde os dois passam do verde, tira o excesso dos dois.
    Vermelho puro, laranja e vinho escuro quase não mudam, porque neles o azul fica perto do verde."""
    c = rgb.astype(int)
    excesso = np.minimum(c[..., 0], c[..., 2]) - c[..., 1]
    tirar = np.where(excesso > 25, excesso, 0)
    c[..., 0] -= tirar
    c[..., 2] -= tirar
    return np.clip(c, 0, 255).astype(np.uint8)


def em_grade(tira: np.ndarray, larg: int, alt: int, limite: int = 4096) -> np.ndarray:
    """Reorganiza a tira horizontal de quadros em linhas, para a folha caber em `limite` px de largura."""
    n = tira.shape[1] // larg
    colunas = max(1, min(n, limite // larg))
    linhas = -(-n // colunas)
    grade = np.zeros((alt * linhas, larg * colunas, tira.shape[2]), dtype=tira.dtype)
    for i in range(n):
        lin, col = divmod(i, colunas)
        grade[lin * alt:(lin + 1) * alt, col * larg:(col + 1) * larg] = tira[:, i * larg:(i + 1) * larg]
    return grade


def mascara_do_boneco(rgb: np.ndarray, fundo: np.ndarray, tolerancia: float, franja: float = 0.0,
                      buracos: bool = False) -> np.ndarray:
    """True onde é personagem. Fundo = pixels parecidos com o fundo e ligados à borda."""
    dist = np.sqrt(((rgb.astype(int) - fundo) ** 2).sum(-1))
    parecido = dist < tolerancia
    rotulos, _ = ndimage.label(parecido)
    na_borda = np.unique(np.concatenate([rotulos[0], rotulos[-1], rotulos[:, 0], rotulos[:, -1]]))
    fundo_ligado = np.isin(rotulos, na_borda[na_borda > 0])
    boneco = ~fundo_ligado
    # fundo preso por dentro (o vão entre o arco e a corda, o meio de um brilho): mais rigoroso na cor e
    # só para áreas grandes, para não apagar cabelo ou armadura escura
    quase_igual, _ = ndimage.label((dist < tolerancia * 0.6) & ~fundo_ligado)
    if quase_igual.max():
        tam = ndimage.sum(np.ones_like(dist), quase_igual, range(1, quase_igual.max() + 1))
        boneco &= ~np.isin(quase_igual, np.nonzero(tam >= 120)[0] + 1)
    # buracos: com fundo de chave (magenta), toda cor igual ao fundo sai, mesmo presa por dentro e pequena
    if buracos:
        boneco &= ~parecido
    # franja: o contorno misturado com o fundo (o halo rosa de um fundo magenta). Só a faixa de 2 pixels
    # colada ao fundo, e só o que ainda puxa para a cor do fundo
    if franja > 0:
        perto_do_fundo = ndimage.binary_dilation(~boneco, iterations=2)
        boneco &= ~(perto_do_fundo & (dist < tolerancia * franja))
    # tira sujeira solta de 1 ou 2 pixels (ruído da compressão do GIF), mas mantém faíscas maiores
    rot, n = ndimage.label(boneco)
    if n:
        tamanhos = ndimage.sum(boneco, rot, range(1, n + 1))
        pequenos = np.isin(rot, np.nonzero(tamanhos < 6)[0] + 1)
        boneco &= ~pequenos
    return boneco


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("entrada")
    p.add_argument("saida")
    p.add_argument("--acoes", nargs="+", required=True, help="nome=ini-fim (índices do GIF, inclusivos)")
    p.add_argument("--escala", type=float, default=0.5)
    p.add_argument("--cores", type=int, default=64)
    p.add_argument("--tolerancia", type=float, default=22.0)
    p.add_argument("--magenta", action="store_true",
                   help="fundo de chave magenta: tira os buracos da cor do fundo e o tom rosado que vaza")
    p.add_argument("--franja", type=float, default=0.0,
                   help="tira o halo da cor do fundo na borda (ex.: 3 = até 3× a tolerância); 0 desliga")
    a = p.parse_args()

    gif = Image.open(a.entrada)
    quadros, tempos = [], []
    for q in ImageSequence.Iterator(gif):
        quadros.append(np.asarray(q.convert("RGB")))
        tempos.append(q.info.get("duration", 100) or 100)
    # mediana das bordas: um fundo gerado por IA tem ruído e a cor exata mais comum pode ser rara
    q0 = quadros[0]
    fundo = np.median(np.concatenate([q0[0], q0[-1], q0[:, 0], q0[:, -1]]), axis=0).astype(int)

    mascaras = [mascara_do_boneco(q, fundo, a.tolerancia, a.franja, a.magenta) for q in quadros]
    if a.magenta:
        quadros = [tira_magenta(q) for q in quadros]
    uniao = np.logical_or.reduce(mascaras)
    ys, xs = np.nonzero(uniao)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    # os pés: a linha mais baixa do corpo no primeiro quadro (âncora vertical do sprite)
    pes = np.nonzero(mascaras[0].any(1))[0].max()
    # centro do corpo: meio da largura ocupada no primeiro quadro (os efeitos do golpe não contam)
    cols = np.nonzero(mascaras[0].any(0))[0]
    centro_x = (cols.min() + cols.max()) / 2

    larg = max(1, round((x1 - x0) * a.escala))
    alt = max(1, round((y1 - y0) * a.escala))
    rgba = []
    for q, m in zip(quadros, mascaras):
        img = np.dstack([q, (m * 255).astype(np.uint8)])[y0:y1, x0:x1]
        im = Image.fromarray(img, "RGBA")
        # BOX faz a média de cada bloco: a forma de reduzir que menos inventa pixel
        im = im.resize((larg, alt), Image.BOX)
        arr = np.asarray(im).copy()
        arr[..., 3] = np.where(arr[..., 3] >= 128, 255, 0)  # alfa binário: pixel art não tem meio-termo
        rgba.append(arr)

    # paleta única para todos os quadros
    folha = np.concatenate(rgba, axis=1)
    rgb = Image.fromarray(folha[..., :3], "RGB")
    pal = rgb.quantize(colors=a.cores, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    cor = np.asarray(pal.convert("RGB"))
    final = np.dstack([cor, folha[..., 3]])
    final[final[..., 3] == 0] = 0
    # em grade, com no máximo 4096 px de largura: celulares e muitas placas não aceitam textura maior
    # (o Phaser numera os quadros da esquerda para a direita, linha por linha)
    final = em_grade(final, larg, alt)

    saida = Path(a.saida)
    saida.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(final, "RGBA").save(saida.with_suffix(".png"), optimize=True)

    acoes = {}
    for item in a.acoes:
        nome, faixa = item.split("=")
        ini, fim = (int(x) for x in faixa.split("-"))
        acoes[nome] = {"quadros": list(range(ini, fim + 1)), "ms": [tempos[i] for i in range(ini, fim + 1)]}
    meta = {
        "imagem": saida.with_suffix(".png").name,
        "quadro": {"largura": larg, "altura": alt},
        "total": len(rgba),
        "ancora": {"x": round((centro_x - x0) * a.escala) / larg, "y": round((pes - y0) * a.escala) / alt},
        "acoes": acoes,
        "origem": {"arquivo": Path(a.entrada).name, "caixa": [int(x0), int(y0), int(x1), int(y1)], "escala": a.escala},
    }
    saida.with_suffix(".json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"{saida.with_suffix('.png')}: {len(rgba)} quadros de {larg}×{alt}, fundo {tuple(fundo)}")


if __name__ == "__main__":
    main()
