"""Generate SKYVANTA PWA PNG icons using only the Python standard library."""
from __future__ import annotations

import math
import struct
import zlib
from pathlib import Path


def chunk(tag: bytes, data: bytes) -> bytes:
    return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xFFFFFFFF)


def make_icon(size: int) -> bytes:
    rows: list[bytes] = []
    radius = size * 0.22
    cx = cy = size / 2
    for y in range(size):
        row = bytearray([0])  # PNG filter type 0
        for x in range(size):
            # Rounded-rect mask
            dx = max(radius - x, x - (size - 1 - radius), 0)
            dy = max(radius - y, y - (size - 1 - radius), 0)
            inside = dx * dx + dy * dy <= radius * radius
            if not inside:
                row.extend((0, 0, 0, 0))
                continue
            t = (x + y) / (2 * size)
            r = int(7 + t * 11)
            g = int(20 + t * 38)
            b = int(39 + t * 55)
            # Arc ring
            dist = math.hypot(x - cx, y - cy * 0.98)
            if 0.44 * size < dist < 0.52 * size and y < cy * 1.28:
                mix = x / size
                r = int(34 + mix * 105)
                g = int(211 - mix * 119)
                b = int(238 + mix * 14)
            # Horizon line
            if abs(y - cy * 1.39) < size * 0.032 and size * 0.31 < x < size * 0.69:
                r, g, b = 232, 244, 255
            # Sun dot
            if math.hypot(x - cx, y - cy * 0.59) < size * 0.05:
                r, g, b = 232, 244, 255
            # Apex beacon
            if abs(x - cx) < size * 0.032 and cy * 0.94 < y < cy * 1.12:
                r, g, b = 34, 211, 238
            row.extend((r, g, b, 255))
        rows.append(bytes(row))
    raw = b''.join(rows)
    ihdr = struct.pack('>IIBBBBB', size, size, 8, 6, 0, 0, 0)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', ihdr) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b'')


def main() -> None:
    out = Path(__file__).resolve().parent.parent / 'frontend' / 'public' / 'icons'
    out.mkdir(parents=True, exist_ok=True)
    for size in (192, 512):
        (out / f'skyvanta-icon-{size}.png').write_bytes(make_icon(size))
        print(f'wrote {out / f"skyvanta-icon-{size}.png"}')


if __name__ == '__main__':
    main()
