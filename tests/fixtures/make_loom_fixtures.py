"""Loom file fixtures for tests/loomfile.test.js, written with the BMP Shifter's own Python
(rows_to_ep and write_bmp copied from bmp_shifter.py, whose EP was checked byte for byte against
Texcelle). Run: python3 tests/fixtures/make_loom_fixtures.py"""
import os
import random
import struct

HERE = os.path.dirname(os.path.abspath(__file__))
HOOKS = 1440

_REV = bytes(int("{:08b}".format(b)[::-1], 2) for b in range(256))
_INVREV = bytes(_REV[b ^ 0xFF] for b in range(256))


def rows_to_ep(rows, name):
    n = len(rows)
    B = [v.to_bytes(180, "big").translate(_INVREV) for v in rows]
    main = lambda b: b[42:176]
    tail = lambda b: b[176:180] + b[0:42]
    end = 80 + n * 180
    K = -(-end // 4096)
    h = bytearray(80)
    h[0:3] = K.to_bytes(3, "little")
    h[3:6] = n.to_bytes(3, "little")
    h[6:14] = name.upper().encode("ascii")[:8].ljust(8, b" ")
    h[14:16] = b"\x00\x04"
    h[31] = 0x0A
    h[32:34] = (1408).to_bytes(2, "little")
    h[34:80] = tail(B[0])
    body = b"".join(main(B[p]) + (tail(B[p + 1]) if p < n - 1 else b"\xff" * 46) for p in range(n))
    return bytes(h) + body + b"\xff" * (K * 4096 - end) + b"\xff\xff" + b"\x00" * 1022


def write_bmp(rows):
    h, w = len(rows), HOOKS
    stride = ((w + 31) // 32) * 4
    off = 14 + 40 + 8
    size = off + stride * h
    out = bytearray(size)
    out[0:2] = b"BM"
    struct.pack_into("<IHHI", out, 2, size, 0, 0, off)
    struct.pack_into("<IiiHHIIiiII", out, 14, 40, w, h, 1, 1, 0, stride * h, 3780, 3780, 2, 0)
    out[off - 8:off] = bytes((0, 0, 255, 0, 255, 255, 255, 0))
    for i, v in enumerate(rows):
        out[off + i * stride: off + i * stride + w // 8] = v.to_bytes(w // 8, "big")
    return bytes(out)


def write_bmp8(rows):
    """256 colours: palette 0 black, 1 white, 2 red, 3 blue; woven hooks use 0, 2 or 3."""
    h, w = len(rows), HOOKS
    stride = (w + 3) // 4 * 4
    pal = bytes((0, 0, 0, 0, 255, 255, 255, 0, 0, 0, 255, 0, 255, 0, 0, 0)) + b"\x00" * (252 * 4)
    off = 14 + 40 + len(pal)
    size = off + stride * h
    out = bytearray(size)
    out[0:2] = b"BM"
    struct.pack_into("<IHHI", out, 2, size, 0, 0, off)
    struct.pack_into("<IiiHHIIiiII", out, 14, 40, w, h, 1, 8, 0, stride * h, 3780, 3780, 256, 0)
    out[54:off] = pal
    for i, v in enumerate(rows):
        for x in range(w):
            white = (v >> (w - 1 - x)) & 1
            out[off + i * stride + x] = 1 if white else (0, 2, 3)[(i + x) % 3]
    return bytes(out)


def feeder_of(v):
    sel = (v >> (HOOKS - 8)) & 0xFF
    for f in range(1, 9):
        if not (sel >> (8 - f)) & 1:
            return f
    return 0


def design():
    r = random.Random(7)
    rows = []
    for p in range(37):
        v = (1 << HOOKS) - 1
        f = (1, 3, 5, 3)[p % 4] if p < 36 else 0
        if f:
            v &= ~(1 << (HOOKS - f))
        for hook in range(40, 1300):
            if r.random() < 0.3:
                v &= ~(1 << (HOOKS - hook))
        rows.append(v)
    return rows


if __name__ == "__main__":
    rows = design()
    with open(os.path.join(HERE, "loom.bmp"), "wb") as fh:
        fh.write(write_bmp(rows))
    with open(os.path.join(HERE, "loom8.bmp"), "wb") as fh:
        fh.write(write_bmp8(rows))
    with open(os.path.join(HERE, "loom.ep"), "wb") as fh:
        fh.write(rows_to_ep(rows, "d1024"))
    print("feeders", sorted(set(feeder_of(v) for v in rows)))
