"""Transforma um PNG de 256 px no recurso de ícone do Windows (.syso) que o Go embute no programa."""
import struct, sys
png = open(sys.argv[1], 'rb').read()
grupo = struct.pack('<HHH', 0, 1, 1) + struct.pack('<BBBBHHIH', 0, 0, 0, 0, 1, 32, len(png), 1)
def pasta(ident, alvo): return struct.pack('<IIHHHH', 0, 0, 0, 0, 0, 1) + struct.pack('<II', ident, alvo)
SUB = 0x80000000
# raiz (2 tipos) -> nome -> idioma -> dados
raiz = struct.pack('<IIHHHH', 0, 0, 0, 0, 0, 2) + struct.pack('<IIII', 3, SUB | 32, 14, SUB | 80)
arv = raiz + pasta(1, SUB | 56) + pasta(1033, 128) + pasta(1, SUB | 104) + pasta(1033, 144)
ini = 160
par = lambda b: b + b'\0' * (-len(b) % 8)
d1, d2 = par(png), par(grupo)
sec = arv + struct.pack('<IIII', ini, len(png), 0, 0) + struct.pack('<IIII', ini + len(d1), len(grupo), 0, 0) + d1 + d2
rel = b''.join(struct.pack('<IIH', o, 0, 3) for o in (128, 144))  # IMAGE_REL_AMD64_ADDR32NB
cab = struct.pack('<HHIIIHH', 0x8664, 1, 0, 60 + len(sec) + len(rel), 1, 0, 0)
sc = b'.rsrc\0\0\0' + struct.pack('<IIIIIIHHI', 0, 0, len(sec), 60, 60 + len(sec), 0, 2, 0, 0x40000040)
sim = b'.rsrc\0\0\0' + struct.pack('<IhHBB', 0, 1, 0, 3, 0)
open(sys.argv[2], 'wb').write(cab + sc + sec + rel + sim + struct.pack('<I', 4))
