"""Build the original Moon Relay GBA homebrew. Needs Pillow and arm-none-eabi GCC/binutils."""

import argparse
import math
from pathlib import Path
import random
import struct
import subprocess
import tempfile

from PIL import Image, ImageDraw


def landscape():
    image = Image.new("RGB", (240, 160), "#201c43")
    draw = ImageDraw.Draw(image)
    rng = random.Random(731)
    for y, color in [
        (28, "#302451"),
        (49, "#483057"),
        (69, "#704864"),
        (90, "#b66b73"),
    ]:
        draw.rectangle((0, y, 239, 112), fill=color)
    for _ in range(105):
        x, y = rng.randrange(240), rng.randrange(78)
        draw.point((x, y), fill=rng.choice(["#a490bb", "#786a99", "#ffdcbb"]))
    for x, y in [(20, 43), (101, 26), (164, 11), (218, 57)]:
        draw.line((x - 2, y, x + 2, y), fill="#eec6b0")
        draw.line((x, y - 2, x, y + 2), fill="#eec6b0")
    cx, cy, radius = 172, 55, 28

    def ring(front, color):
        for x in range(-51, 52):
            arc = math.sqrt(1 - (x / 51) ** 2) * 6
            y = round(cy - x * 0.29 + (arc if front else -arc))
            draw.line((cx + x, y, cx + x, y + 1), fill=color)

    ring(False, "#bb7e82")
    bands = ["#ffe1a0", "#ffc287", "#f5a27a", "#df8274", "#c1636f"]
    for y in range(-radius, radius + 1):
        reach = int(math.sqrt(radius * radius - y * y))
        for x in range(-reach, reach + 1):
            shade = int((x + radius) / 19) + (
                1 if (y + radius) // 5 in (2, 6, 8) else 0
            )
            draw.point((cx + x, cy + y), fill=bands[min(4, shade)])
    ring(True, "#ffd090")

    def ridge(points, color):
        draw.polygon([*points, (239, 159), (0, 159)], fill=color)

    ridge(
        [
            (0, 87),
            (16, 74),
            (25, 76),
            (41, 62),
            (51, 62),
            (64, 81),
            (88, 92),
            (106, 78),
            (124, 88),
            (137, 72),
            (152, 69),
            (166, 85),
            (182, 78),
            (196, 85),
            (220, 65),
            (234, 65),
            (239, 71),
        ],
        "#746580",
    )
    ridge(
        [
            (0, 90),
            (19, 82),
            (33, 92),
            (50, 69),
            (56, 70),
            (67, 88),
            (87, 96),
            (117, 82),
            (135, 88),
            (151, 75),
            (183, 98),
            (223, 72),
            (239, 78),
        ],
        "#534e70",
    )
    ridge(
        [
            (0, 93),
            (10, 89),
            (16, 78),
            (26, 78),
            (31, 89),
            (42, 91),
            (49, 102),
            (69, 102),
            (86, 92),
            (94, 92),
            (102, 104),
            (136, 104),
            (147, 96),
            (163, 93),
            (181, 107),
            (201, 101),
            (211, 86),
            (220, 86),
            (232, 95),
            (239, 93),
        ],
        "#384860",
    )
    ridge(
        [
            (0, 104),
            (19, 101),
            (40, 113),
            (70, 108),
            (90, 108),
            (119, 114),
            (149, 104),
            (179, 114),
            (203, 103),
            (222, 105),
            (239, 98),
        ],
        "#37595f",
    )
    for n in range(88):
        x, y = rng.randrange(240), rng.randrange(115, 130)
        draw.line(
            (x, y, x + rng.randrange(1, 6), y), fill=rng.choice(["#577171", "#749084"])
        )
    draw.rectangle((0, 126, 239, 129), fill="#b1b694")
    draw.line((0, 126, 239, 126), fill="#e5ce9a")
    draw.rectangle((0, 130, 239, 159), fill="#4a6871")
    ridge(
        [
            (0, 137),
            (18, 133),
            (41, 139),
            (70, 134),
            (98, 143),
            (123, 139),
            (146, 141),
            (167, 133),
            (199, 137),
            (222, 132),
            (239, 135),
        ],
        "#344857",
    )
    for n in range(175):
        x, y = rng.randrange(240), rng.randrange(132, 159)
        draw.line(
            (x, y, x + rng.randrange(1, 7), y), fill=rng.choice(["#567079", "#293d50"])
        )
    return image


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    source = Path(__file__).resolve().parent
    with tempfile.TemporaryDirectory() as temp:
        work = Path(temp)
        colors = [
            ((r >> 3) | (g >> 3) << 5 | (b >> 3) << 10)
            for r, g, b in struct.iter_unpack("BBB", landscape().tobytes())
        ]
        (work / "landscape.rgb").write_bytes(struct.pack("<38400H", *colors))
        # The emulator supplies its built-in boot path. The logo area stays empty.
        header = bytearray(192)
        struct.pack_into("<I", header, 0, 0xEA00002E)
        header[160:172] = b"MOON RELAY  "
        header[172:176] = b"MRLY"
        header[176:178] = b"01"
        header[178] = 0x96
        header[189] = (-sum(header[160:189]) - 0x19) & 255
        (work / "header").write_bytes(header)
        (work / "boot.s").write_text(""".section .boot,"ax"
.arm
.incbin "header"
ldr sp, =0x03007f00
bl game
b .
.ltorg
.section .rodata
.balign 4
.global landscape
landscape: .incbin "landscape.rgb"
""")
        (work / "rom.ld").write_text("""SECTIONS {
 . = 0x08000000;
 .text : { *(.boot) *(.text*) *(.rodata*) }
 /DISCARD/ : { *(.comment) *(.ARM.attributes) *(.ARM.exidx*) }
}""")
        subprocess.run(
            [
                "arm-none-eabi-gcc",
                "-mcpu=arm7tdmi",
                "-marm",
                "-Os",
                "-ffreestanding",
                "-fno-builtin",
                "-nostdlib",
                "-Wl,--build-id=none",
                "-T",
                "rom.ld",
                "boot.s",
                str(source / "game.c"),
                "-lgcc",
                "-o",
                "game.elf",
            ],
            cwd=work,
            check=True,
        )
        subprocess.run(
            ["arm-none-eabi-objcopy", "-O", "binary", "game.elf", "game.gba"],
            cwd=work,
            check=True,
        )
        args.output.parent.mkdir(parents=True, exist_ok=True)
        with args.output.open("xb") as destination:
            destination.write((work / "game.gba").read_bytes())


if __name__ == "__main__":
    main()
