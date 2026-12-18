"""Arruma o mapa "WAR: Crônicas de Nárnia" (arte do Gemini) sem redesenhar a pintura.

O que faz, nesta ordem:
1. separa os territórios (watershed a partir das bolinhas, parando nas linhas de fronteira);
2. cores de região: dentro de cada região, puxa para a cor da região só os pixels que fogem dela
   (verde e cinza no Sul Dourado, verde no Oeste Selvagem); rios e mar ficam como estão;
3. apaga os medalhões de porto e os tracejados soltos do mar (preenche copiando o mar ao lado);
4. dá ao Mar Oriental borda e a cor das ilhas do Leste Marítimo;
5. desenha rotas novas, sempre de porto a porto, com o próprio medalhão do mapa nas pontas;
6. corrige o título (NÁRNDA → NÁRNIA) e "Soba Terra" → "Sob a Terra".

Uso: python3 ferramentas/arrumar_mapa_v3.py ENTRADA.jpg SAIDA.webp [pasta_de_depuração]
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from skimage import color, filters, measure, morphology, restoration, segmentation

ENTRADA, SAIDA = sys.argv[1], sys.argv[2]
DEPURAR = Path(sys.argv[3]) if len(sys.argv) > 3 else None

# ---------- territórios: id, nome, região e a bolinha (x, y) na imagem de 1600×900 ----------
TERRITORIOS = [
    ('ermo-do-norte', 'Ermo do Norte', 'norte', 343, 167),
    ('castelo-da-feiticeira', 'Castelo da Feiticeira Branca', 'norte', 557, 169),
    ('campos-de-gelo', 'Campos de Gelo', 'norte', 760, 166),
    ('penhascos-do-norte', 'Penhascos do Norte', 'norte', 930, 177),
    ('passagem-do-norte', 'Passagem do Norte', 'norte', 1082, 193),
    ('ettinsmoor', 'Ettinsmoor', 'norte', 777, 252),
    ('ruinas-de-harfang', 'Ruínas de Harfang', 'norte', 1039, 266),
    ('ermo-do-lampiao', 'Ermo do Lampião', 'oeste', 245, 216),
    ('grandes-bosques', 'Grandes Bosques', 'oeste', 358, 275),
    ('charneca-ocidental', 'Charneca Ocidental', 'oeste', 186, 348),
    ('passagem-do-oeste', 'Passagem do Oeste', 'oeste', 419, 376),
    ('terras-do-oeste', 'Terras do Oeste', 'oeste', 289, 410),
    ('montanhas-ocidentais', 'Montanhas Ocidentais', 'oeste', 231, 525),
    ('campina-ocidental', 'Campina Ocidental', 'oeste', 380, 515),
    ('lantern-waste', 'Lantern Waste', 'narnia', 562, 323),
    ('bosque-entre-os-mundos', 'Bosque entre os Mundos', 'narnia', 708, 356),
    ('rio-shribble', 'Rio Shribble', 'narnia', 937, 391),
    ('colinas-de-arquelandia', 'Colinas de Arquelândia', 'narnia', 553, 421),
    ('cair-paravel', 'Cair Paravel', 'narnia', 820, 446),
    ('planicies-de-narnia', 'Planícies de Nárnia', 'narnia', 697, 498),
    ('ponte-de-beruna', 'Ponte de Beruna', 'narnia', 941, 500),
    ('calormania', 'Calormânia', 'sul', 440, 593),
    ('tashbaan', 'Tashbaan', 'sul', 603, 598),
    ('deserto-do-sul', 'Deserto do Sul', 'sul', 755, 607),
    ('costa-dourada', 'Costa Dourada', 'sul', 897, 609),
    ('terras-do-sul', 'Terras do Sul', 'sul', 469, 723),
    ('floresta-selvagem', 'Floresta Selvagem', 'sul', 681, 741),
    ('montanhas-do-sul', 'Montanhas do Sul', 'sul', 853, 735),
    ('galma', 'Galma', 'leste', 1218, 252),
    ('terebintia', 'Terebintia', 'leste', 1343, 264),
    ('ilhas-solitarias', 'Ilhas Solitárias', 'leste', 1093, 403),
    ('mar-oriental', 'Mar Oriental', 'leste', 1283, 357),
    ('ilha-de-ramandu', 'Ilha de Ramandu', 'leste', 1372, 416),
    ('arquipelago-da-manha', 'Arquipélago da Manhã', 'leste', 1234, 503),
    ('fim-do-mundo', 'Fim do Mundo', 'leste', 1477, 533),
    ('sob-a-terra', 'Sob a Terra', 'sub', 1058, 651),
    ('bismo', 'Bismo', 'sub', 1242, 644),
    ('cavernas-profundas', 'Cavernas Profundas', 'sub', 1343, 660),
    ('reino-de-harfang', 'Reino de Harfang', 'sub', 1044, 768),
    ('vale-dos-gigantes', 'Vale dos Gigantes', 'sub', 1194, 764),
    ('poco-das-sombras', 'Poço das Sombras', 'sub', 1352, 771),
    ('porta-subterranea', 'Porta Subterrânea', 'sub', 1450, 803),
]
IDS = [t[0] for t in TERRITORIOS]
MAR = 100  # rótulo do mar e do pergaminho

# pontos de mar/pergaminho para o watershed
FORA = [(30, 60), (1580, 40), (1560, 880), (20, 880), (800, 880), (60, 300), (90, 560), (260, 840), (1000, 560),
        (1120, 560), (1560, 300), (1520, 180), (1300, 120), (1570, 700), (470, 860), (780, 880), (1170, 600),
        (1500, 640), (990, 300), (1120, 300), (160, 620), (300, 620), (140, 90), (400, 70), (1150, 470),
        (1330, 480), (1440, 350), (1180, 30), (950, 95), (1550, 420)]

# medalhões antigos (achados por transformada de Hough no original): x, y, raio.
# Os que já estão num litoral, na ponta de uma rota que faz sentido, ficam; os outros saem.
MEDALHOES_FICAM = [(1195, 150, 15), (1290, 187, 15), (1364, 345, 12), (1174, 407, 12), (1274, 451, 12),
                   (1427, 421, 12), (1427, 517, 12)]
MEDALHOES_SAEM = [(1274, 268, 12), (1405, 266, 12), (1066, 416, 12)]
MODELO_MEDALHAO = (1174, 407, 12)  # o mais limpo, vira o carimbo dos portos novos

# rotas: território A, território B, porto A, porto B, ponto de controle da curva
ROTAS = [
    ('passagem-do-norte', 'terebintia', (1195, 150), (1290, 187), (1243, 150)),
    ('terebintia', 'ilha-de-ramandu', (1350, 302), (1364, 345), (1366, 322)),
    ('ilhas-solitarias', 'arquipelago-da-manha', (1174, 407), (1274, 451), (1218, 448)),
    ('arquipelago-da-manha', 'fim-do-mundo', (1318, 506), (1427, 517), (1372, 530)),
    ('ilha-de-ramandu', 'fim-do-mundo', (1427, 421), (1470, 470), (1462, 435)),
    ('costa-dourada', 'sob-a-terra', (972, 572), (1030, 593), (1000, 560)),
    ('montanhas-do-sul', 'reino-de-harfang', (928, 750), (978, 772), (950, 785)),
]
# onde não se procura traço: título, legenda, rosa dos ventos e moldura
SEM_TRACO = [(430, 0, 1200, 100), (35, 555, 285, 800), (270, 730, 420, 895)]
# tracejados antigos que a busca automática não pega (claros ou fora do azul): caminhos à mão
TRACOS_VELHOS = [
    [(985, 575), (975, 605), (958, 645), (950, 665), (941, 690), (930, 735), (915, 770), (890, 795), (860, 810),
     (825, 815), (790, 810), (768, 798)],  # estreito do sul
    [(1072, 440), (1100, 457), (1130, 457), (1162, 452)],  # Ilhas Solitárias para o leste
    [(1168, 420), (1157, 450), (1165, 485), (1184, 507)],  # Ilhas Solitárias para baixo
    [(1372, 428), (1362, 450), (1352, 470), (1345, 488), (1333, 500), (1322, 510)],  # Ramandu para baixo
    [(990, 578), (1030, 563), (1072, 552), (1100, 550), (1150, 540), (1172, 530)],
    [(1314, 406), (1300, 422), (1287, 440)],  # Ramandu para o Arquipélago  # do Subterrâneo para o Arquipélago
    [(1330, 500), (1375, 507), (1422, 513)],  # Arquipélago para o Fim do Mundo (a rota nova passa por cima)
]


def salvar_depuracao(nome, arr):
    if DEPURAR:
        DEPURAR.mkdir(parents=True, exist_ok=True)
        Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(DEPURAR / nome)


orig = Image.open(ENTRADA).convert('RGB')
assert orig.size == (1600, 900), f'esperava 1600×900, veio {orig.size}'
im = np.asarray(orig).astype(float) / 255
H, W = im.shape[:2]
yy, xx = np.mgrid[:H, :W]

# ---------- 1. territórios ----------
R, G, B = im[..., 0], im[..., 1], im[..., 2]
cinza = color.rgb2gray(im)
creme = ((R > 0.80) & (G > 0.74) & (B > 0.60) & (R - B > 0.06)).astype(float)
elevacao = filters.gaussian(creme, 1.2) + filters.sobel(filters.gaussian(cinza, 2.0)) * 3
marcas = np.zeros((H, W), int)
for i, (_, _, _, x, y) in enumerate(TERRITORIOS):
    d2 = (yy - y) ** 2 + (xx - x) ** 2
    elevacao[d2 < 15 ** 2] = 0
    marcas[d2 < 13 ** 2] = i + 1
for x, y in FORA:
    marcas[max(y - 3, 0):y + 4, max(x - 3, 0):x + 4] = MAR
rotulos = segmentation.watershed(elevacao, marcas)


def regiao(nome):
    m = np.zeros((H, W), bool)
    for i, t in enumerate(TERRITORIOS):
        if t[2] == nome:
            m |= rotulos == i + 1
    return m


# ---------- 2. cores de região ----------
lab = color.rgb2lab(im)


def tingir(mascara, alvo_ab, peso, forca):
    """Leva o croma (a, b) para o da região, mantendo a luz (L) e o desenho."""
    w = np.clip(peso, 0, 1) * forca * mascara
    w = filters.gaussian(w, 1.5)  # sem degrau na borda
    for k, alvo in ((1, alvo_ab[0]), (2, alvo_ab[1])):
        lab[..., k] = lab[..., k] * (1 - w) + alvo * w


a, b = lab[..., 1], lab[..., 2]
croma = np.hypot(a, b)

# Sul Dourado: verde (a < 0) e cinza (pouco croma) viram dourado; água (b < 0) fica
sul = morphology.erosion(regiao('sul'), morphology.disk(3))
dourado = sul & (b > 22) & (a > 2)
alvo_sul = (np.median(a[dourado]), np.median(b[dourado]))
peso_sul = np.clip((-a + 4) / 10, 0, 1) + np.clip((14 - croma) / 10, 0, 1)
peso_sul *= np.clip((b + 2) / 6, 0, 1)  # azul (rios e mar) não muda
peso_sul *= np.clip((lab[..., 0] - 12) / 15, 0, 1)  # traço preto fica preto
tingir(sul, alvo_sul, peso_sul, 0.9)

# Oeste Selvagem: o verde dos Grandes Bosques vira lilás
oeste = morphology.erosion(regiao('oeste'), morphology.disk(3))
lilas = oeste & (a > 4) & (b < 2)
alvo_oeste = (np.median(a[lilas]), np.median(b[lilas]))
peso_oeste = np.clip((-a + 2) / 8, 0, 1) * np.clip((lab[..., 0] - 12) / 15, 0, 1)
tingir(oeste, alvo_oeste, peso_oeste, 0.85)

# Mar Oriental: a mesma cor e luz das ilhas do Leste Marítimo
i_mar = IDS.index('mar-oriental') + 1
mar_oriental = rotulos == i_mar
ilhas = np.zeros((H, W), bool)
for i, t in enumerate(TERRITORIOS):
    if t[2] == 'leste' and t[0] != 'mar-oriental':
        ilhas |= morphology.erosion(rotulos == i + 1, morphology.disk(6))
alvo_leste = (np.median(a[ilhas]), np.median(b[ilhas]))
dL = np.median(lab[..., 0][ilhas]) - np.median(lab[..., 0][mar_oriental])
m_or = filters.gaussian(morphology.erosion(mar_oriental, morphology.disk(2)).astype(float), 1.5)
lab[..., 0] += dL * 0.8 * m_or
tingir(mar_oriental, alvo_leste, np.ones((H, W)), 0.8)

im2 = np.clip(color.lab2rgb(lab), 0, 1)

# ---------- 3. apagar medalhões fora do lugar e os tracejados ----------
L0 = color.rgb2lab(im)[..., 0]
buraco = np.zeros((H, W), bool)
for x, y, r in MEDALHOES_SAEM:
    buraco |= (yy - y) ** 2 + (xx - x) ** 2 <= (r + 4) ** 2
fica = np.zeros((H, W), bool)
for x, y, r in MEDALHOES_FICAM:
    fica |= (yy - y) ** 2 + (xx - x) ** 2 <= (r + 3) ** 2

leste = np.zeros((H, W), bool)
for i, t in enumerate(TERRITORIOS):
    if t[2] == 'leste':
        leste |= rotulos == i + 1
azulado = filters.gaussian((B > R - 0.02).astype(float), 3) > 0.5  # mar (o pergaminho é bege)
dominio = (((rotulos == MAR) & azulado) | leste) & (xx > 40) & (xx < 1548) & (yy > 40) & (yy < 872)
dominio |= (rotulos == MAR) & (xx > 1150) & (xx < 1215) & (yy > 95) & (yy < 140)  # rabo do traço até a moldura
for x0, y0, x1, y1 in SEM_TRACO:
    dominio[y0:y1, x0:x1] = False

protegido = fica.copy()
for _, _, _, x, y in TERRITORIOS:  # nomes (acima da bolinha) e a bolinha
    protegido |= (xx > x - 62) & (xx < x + 62) & (yy > y - 48) & (yy < y + 12)
escuro = L0 < 30
grandes = measure.label(escuro)
for r in measure.regionprops(grandes):
    y0, x0, y1, x1 = r.bbox
    if r.area > 2000:  # contornos enormes (borda do Subterrâneo, moldura): só a vizinhança
        protegido |= morphology.dilation(grandes == r.label, morphology.disk(4))
    elif r.area > 110 or max(y1 - y0, x1 - x0) > 24:  # navios, dragão, baleia, rochas
        protegido[max(y0 - 10, 0):y1 + 10, max(x0 - 10, 0):x1 + 10] = True
for x, y, r in MEDALHOES_SAEM:
    protegido[(yy - y) ** 2 + (xx - x) ** 2 <= (r + 6) ** 2] = False

traco = escuro & dominio & ~protegido
# tracejados antigos marcados à mão: só o pixel escuro numa faixa estreita em volta do caminho
local = filters.gaussian(L0, 4)
faixa = np.zeros((H, W), bool)
for caminho in TRACOS_VELHOS:
    for (xa, ya), (xb, yb) in zip(caminho, caminho[1:]):
        for t in np.linspace(0, 1, int(np.hypot(xb - xa, yb - ya)) + 1):
            cx, cy = xa + (xb - xa) * t, ya + (yb - ya) * t
            faixa |= (xx - cx) ** 2 + (yy - cy) ** 2 <= 9 ** 2
velho = faixa & (L0 < local - 5) & (L0 < 55) & ~fica
velho = morphology.dilation(velho, morphology.disk(3)) & faixa & ~fica  # o traço tem um halo claro em volta

comp = measure.label(traco)
so_tracos = np.zeros((H, W), bool)
for r in measure.regionprops(comp):
    if 3 <= r.area <= 70 and r.axis_major_length <= 18:
        so_tracos[comp == r.label] = True
buraco |= morphology.dilation(so_tracos, morphology.disk(2)) & ~fica
salvar_depuracao('buraco.png', np.where(buraco[..., None], [255, 0, 255], im * 255))

# textura de mar limpa: a janela de mar aberto com menos pixel escuro
melhor = None
for y0 in range(560, 760, 10):
    for x0 in range(1420, 1530, 10):
        jan = (slice(y0, y0 + 48), slice(x0, x0 + 64))
        if not (rotulos[jan] == MAR).all():
            continue
        n = escuro[jan].sum() + 500 * (~azulado[jan]).sum()
        if melhor is None or n < melhor[0]:
            melhor = (n, y0, x0)
_, ty, tx = melhor
textura = im2[ty:ty + 48, tx:tx + 64]


def preencher(img, buraco):
    """Cobre o buraco com a textura de mar repetida, no tom médio da volta de cada buraco."""
    saida = img.copy()
    comp = measure.label(buraco)
    for r in measure.regionprops(comp):
        m = comp == r.label
        anel = morphology.dilation(m, morphology.disk(5)) & ~buraco & ~escuro
        if not anel.any():
            continue
        y0, x0, y1, x1 = r.bbox
        y0, x0, y1, x1 = max(y0 - 2, 0), max(x0 - 2, 0), min(y1 + 2, H), min(x1 + 2, W)
        ty_, tx_ = np.mgrid[y0:y1, x0:x1]
        pedaco = textura[ty_ % textura.shape[0], tx_ % textura.shape[1]]
        pedaco = pedaco - textura.reshape(-1, 3).mean(0) + img[anel].mean(0)
        alvo = m[y0:y1, x0:x1].astype(float)
        alfa = np.maximum(filters.gaussian(alvo, 1.0), alvo)[..., None]
        saida[y0:y1, x0:x1] = saida[y0:y1, x0:x1] * (1 - alfa) + np.clip(pedaco, 0, 1) * alfa
    return saida


# o carimbo sai do original, antes de apagar
mx, my, mr = MODELO_MEDALHAO
carimbo = (np.asarray(orig).astype(float) / 255)[my - mr - 2:my + mr + 3, mx - mr - 2:mx + mr + 3].copy()

im3 = preencher(im2, buraco)
for r in measure.regionprops(measure.label(morphology.dilation(velho, morphology.disk(3)))):
    y0, x0, y1, x1 = r.bbox
    y0, x0, y1, x1 = max(y0 - 3, 0), max(x0 - 3, 0), min(y1 + 3, H), min(x1 + 3, W)
    m = velho[y0:y1, x0:x1]
    if m.any():
        liso = restoration.inpaint_biharmonic(im3[y0:y1, x0:x1], m, channel_axis=-1)
        ty_, tx_ = np.mgrid[y0:y1, x0:x1]  # devolve a hachura do mar, que o inpainting alisa
        detalhe = (textura - filters.gaussian(textura, 3, channel_axis=-1))[ty_ % textura.shape[0], tx_ % textura.shape[1]]
        im3[y0:y1, x0:x1] = np.where(m[..., None], np.clip(liso + detalhe * 0.8, 0, 1), im3[y0:y1, x0:x1])
salvar_depuracao('sem_tracos.png', im3 * 255)

# onde o buraco cortou uma fronteira entre duas ilhas, a linha creme volta
fronteiras = segmentation.find_boundaries(np.where(rotulos == MAR, 0, rotulos), mode='inner') & (rotulos != MAR)
refazer = fronteiras & morphology.dilation(buraco, morphology.disk(1)) & leste
im3[morphology.dilation(refazer, morphology.disk(1))] = np.array([226, 212, 182]) / 255

# ---------- 4. borda do Mar Oriental (onde ele encosta no mar aberto) ----------
mo = filters.gaussian(morphology.closing(mar_oriental, morphology.disk(8)).astype(float), 4) > 0.5
linha = (mo & ~morphology.erosion(mo, morphology.disk(1))) & morphology.dilation(rotulos == MAR, morphology.disk(5))
nucleo = morphology.dilation(linha, morphology.disk(1))
contorno_escuro = morphology.dilation(linha, morphology.disk(2)) & ~nucleo
im3[contorno_escuro] = im3[contorno_escuro] * 0.5 + np.array([70, 56, 36]) / 255 * 0.5
im3[nucleo] = im3[nucleo] * 0.15 + np.array([228, 214, 184]) / 255 * 0.85

# ---------- 5. rotas novas e portos ----------
saida = Image.fromarray((np.clip(im3, 0, 1) * 255).astype(np.uint8))
K = 4  # desenha em 4× e reduz, para o traço sair liso
camada = Image.new('RGBA', (W * K, H * K), (0, 0, 0, 0))
d = ImageDraw.Draw(camada)


def bezier(p0, p1, c, n=200):
    t = np.linspace(0, 1, n)[:, None]
    return (1 - t) ** 2 * np.array(p0) + 2 * (1 - t) * t * np.array(c) + t ** 2 * np.array(p1)


for _, _, pa, pb, c in ROTAS:
    pts = bezier(pa, pb, c)
    seg = np.hypot(*np.diff(pts, axis=0).T)
    acum = np.concatenate([[0], np.cumsum(seg)])
    traco_len, vao = 7.0, 5.0
    s = 17.0  # começa fora do medalhão
    while s < acum[-1] - 17:
        e = min(s + traco_len, acum[-1] - 17)
        ia, ib = np.searchsorted(acum, [s, e])
        trecho = [(float(x) * K, float(y) * K) for x, y in pts[ia:ib + 1]]
        if len(trecho) > 1:
            d.line(trecho, fill=(24, 18, 8, 235), width=int(2.4 * K))
        s = e + vao
camada = camada.resize((W, H), Image.LANCZOS)
saida = Image.alpha_composite(saida.convert('RGBA'), camada)

# carimbo do medalhão com sombra, em cada ponta de rota
mascara = Image.new('L', (carimbo.shape[1] * K, carimbo.shape[0] * K), 0)
ImageDraw.Draw(mascara).ellipse((K, K, (carimbo.shape[1] - 1) * K, (carimbo.shape[0] - 1) * K), fill=255)
mascara = mascara.resize((carimbo.shape[1], carimbo.shape[0]), Image.LANCZOS)
selo = Image.fromarray((carimbo * 255).astype(np.uint8)).convert('RGBA')
selo.putalpha(mascara)
sombra = Image.new('RGBA', selo.size, (0, 0, 0, 0))
sombra.putalpha(mascara.point(lambda v: int(v * 0.45)))
sombra = sombra.filter(ImageFilter.GaussianBlur(1.5))
portos = []
for ta, tb, pa, pb, _ in ROTAS:
    for t, p in ((ta, pa), (tb, pb)):
        portos.append({'territorio': t, 'x': p[0], 'y': p[1]})
        if any((p[0] - x) ** 2 + (p[1] - y) ** 2 < 8 ** 2 for x, y, _ in MEDALHOES_FICAM):
            continue  # já tem o medalhão original ali
        ox, oy = p[0] - selo.width // 2, p[1] - selo.height // 2
        saida.alpha_composite(sombra, (ox + 1, oy + 2))
        saida.alpha_composite(selo, (ox, oy))
saida = saida.convert('RGB')
arr = np.asarray(saida).astype(float) / 255

# ---------- 6. textos ----------
Lf = color.rgb2lab(arr)[..., 0]
Lf_local = filters.gaussian(Lf, 5)


def apagar(mascara):
    """Tira a tinta da máscara e preenche com o fundo em volta (inpainting em janelas pequenas)."""
    for r in measure.regionprops(measure.label(morphology.dilation(mascara, morphology.disk(3)))):
        y0, x0, y1, x1 = r.bbox
        y0, x0, y1, x1 = max(y0 - 3, 0), max(x0 - 3, 0), min(y1 + 3, H), min(x1 + 3, W)
        m = mascara[y0:y1, x0:x1]
        if m.any():
            arr[y0:y1, x0:x1] = restoration.inpaint_biharmonic(arr[y0:y1, x0:x1], m, channel_axis=-1)


def caixa(x0, y0, x1, y1):
    c = np.zeros((H, W), bool)
    c[y0:y1, x0:x1] = True
    return c


# título: o floreio do "I" de NÁRNIA fica como veio (a pedido).

# "Soba Terra" vira "Sob a Terra": as colunas do "Sob" (x 1022 a 1048) andam 3 px para a esquerda, com o fundo,
# e o vão que abre antes do "a" repete a coluna limpa que já havia ali
y0, y1 = 623, 645
faixa_sob = arr[y0:y1, 1019:1049].copy()
arr[y0:y1, 1019:1046] = faixa_sob[:, 3:30]
arr[y0:y1, 1046:1049] = arr[y0:y1, 1049:1050]  # a coluna limpa entre o "b" e o "a"

# ---------- 7. áreas sem nome juntadas ao vizinho ----------
# o deserto no alto do Sul Dourado não tem nome: some a borda dele com Calormânia e ele vira Calormânia
BORDAS_APAGAR = [
    [(447, 536), (460, 544), (472, 550), (484, 556), (500, 560), (512, 568), (522, 571)],
]
Lb = color.rgb2lab(arr)[..., 0]
Lb_local = filters.gaussian(Lb, 4)
deserto = arr[478:500, 505:545].copy()
for caminho in BORDAS_APAGAR:
    perto = np.full((H, W), np.inf)
    for (xa, ya), (xb, yb) in zip(caminho, caminho[1:]):
        for t in np.linspace(0, 1, int(np.hypot(xb - xa, yb - ya)) + 1):
            cx, cy = xa + (xb - xa) * t, ya + (yb - ya) * t
            perto = np.minimum(perto, np.hypot(xx - cx, yy - cy))
    # a borda tem miolo escuro e brilho claro dos lados: sai a faixa de 4 px e, até 9 px, o que destoa do chão
    linha_b = (perto <= 4) | ((perto <= 9) & (np.abs(Lb - Lb_local) > 5))
    linha_b = morphology.closing(linha_b, morphology.disk(1)) & (perto <= 9)
    # cobre com o chão do próprio deserto, um pouco acima e à direita, com a beirada esfumada
    # (o inpainting alongava a borda em vez de apagar)
    dy, dx = -18, 10
    alfa = np.clip(filters.gaussian(linha_b.astype(float), 1.5) * 1.6, 0, 1)
    ys, xs = np.nonzero(alfa > 0.01)
    arr[ys, xs] = arr[ys, xs] * (1 - alfa[ys, xs, None]) + arr[ys + dy, xs + dx] * alfa[ys, xs, None]

Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8)).save(SAIDA, quality=92)
json.dump(
    {'territorios': [dict(id=t[0], nome=t[1], regiao=t[2], x=t[3], y=t[4]) for t in TERRITORIOS],
     'rotas': [dict(a=r[0], b=r[1]) for r in ROTAS], 'portos': portos},
    open(Path(SAIDA).with_suffix('.json'), 'w'), ensure_ascii=False, indent=1)
print('ok', SAIDA)
