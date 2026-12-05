// Moon Relay: an original, one-screen GBA game for the RetroOne gameplay recording.
#include <stdint.h>

#define REG16(a) (*(volatile uint16_t *)(a))
#define RGB(r, g, b) ((r) | ((g) << 5) | ((b) << 10))
enum {
    INK = RGB(3, 4, 8),
    MINT = RGB(15, 30, 24),
    CREAM = RGB(31, 29, 23),
    GOLD = RGB(31, 20, 9),
    RUST = RGB(23, 9, 6),
    SEA = RGB(5, 13, 15)
};
static volatile uint16_t *const screen = (volatile uint16_t *)0x06000000;
extern const uint16_t landscape[240 * 160];

static void box(int x, int y, int w, int h, unsigned color) {
    for (int j = 0; j < h; j++)
        for (int i = 0; i < w; i++)
            screen[(y + j) * 240 + x + i] = color;
}
static void restore(int x, int y, int w, int h) {
    for (int j = 0; j < h; j++)
        for (int i = 0; i < w; i++) {
            int pos = (y + j) * 240 + x + i;
            screen[pos] = landscape[pos];
        }
}
// Five columns per original bitmap glyph, low bit at the top.
static const uint8_t letters[][5] = {
    {126, 9, 9, 9, 126},   {127, 73, 73, 73, 54}, {62, 65, 65, 65, 34},   {127, 65, 65, 34, 28},
    {127, 73, 73, 73, 65}, {127, 9, 9, 9, 1},     {62, 65, 73, 73, 122},  {127, 8, 8, 8, 127},
    {65, 65, 127, 65, 65}, {32, 64, 64, 64, 63},  {127, 8, 20, 34, 65},   {127, 64, 64, 64, 64},
    {127, 2, 12, 2, 127},  {127, 4, 8, 16, 127},  {62, 65, 65, 65, 62},   {127, 9, 9, 9, 6},
    {62, 65, 81, 33, 94},  {127, 9, 25, 41, 70},  {38, 73, 73, 73, 50},   {1, 1, 127, 1, 1},
    {63, 64, 64, 64, 63},  {31, 32, 64, 32, 31},  {127, 32, 24, 32, 127}, {99, 20, 8, 20, 99},
    {3, 4, 120, 4, 3},     {97, 81, 73, 69, 67}};
static void text(int x, int y, const char *s, int scale, unsigned color) {
    while (*s) {
        int c = *s++;
        if (c >= 'A' && c <= 'Z') {
            for (int i = 0; i < 5; i++)
                for (int j = 0; j < 7; j++)
                    if (letters[c - 'A'][i] & (1 << j))
                        box(x + i * scale, y + j * scale, scale, scale, color);
        }
        x += 6 * scale;
    }
}
static void tower(int lit, int frame) {
    box(196, 122, 24, 4, INK);
    box(203, 101, 9, 21, SEA);
    box(205, 102, 2, 20, CREAM);
    box(202, 100, 11, 3, INK);
    box(203, 95, 9, 5, GOLD);
    box(201, 93, 13, 2, INK);
    box(207, 86, 2, 11, GOLD);
    box(196, 83, 3, 6, CREAM);
    box(199, 87, 4, 5, CREAM);
    box(203, 90, 6, 4, CREAM);
    box(209, 86, 4, 4, CREAM);
    box(213, 82, 3, 4, CREAM);
    box(207, 82, 2, 5, MINT);
    box(205, 95, 5, 3, lit ? MINT : RUST);
    if (lit && (frame & 32)) {
        box(202, 77, 2, 2, MINT);
        box(212, 76, 2, 2, MINT);
        box(207, 70, 2, 4, CREAM);
    }
}
static void cell(int frame) {
    int y = 106 + ((frame >> 4) & 1);
    box(98, y + 1, 9, 10, INK);
    box(100, y - 1, 5, 2, CREAM);
    box(99, y + 2, 7, 7, GOLD);
    box(100, y + 3, 2, 4, CREAM);
    box(97, 120, 12, 2, SEA);
}
static void rover(int x, int frame, int powered) {
    int y = 111;
    box(x + 1, y + 8, 22, 6, INK);
    box(x + 3, y + 6, 17, 5, GOLD);
    box(x + 6, y + 1, 12, 7, CREAM);
    box(x + 8, y - 1, 8, 2, CREAM);
    box(x + 9, y + 2, 8, 4, SEA);
    box(x + 11, y + 2, 4, 2, MINT);
    box(x + 1, y + 1, 1, 6, CREAM);
    box(x, y - 1, 3, 2, powered ? MINT : GOLD);
    box(x + 18, y + 7, 5, 3, CREAM);
    box(x + 4, y + 9, 10, 2, RUST);
    for (int wheel = 0; wheel < 3; wheel++) {
        int p = x + 2 + 7 * wheel;
        box(p, y + 11, 5, 4, INK);
        box(p + 1 + ((frame >> 3) & 1), y + 12, 2, 1, CREAM);
    }
}
static void panel(int phase) {
    box(0, 0, 240, 16, INK);
    text(7, 5, "MOON RELAY", 1, CREAM);
    if (phase == 1)
        text(135, 5, "FIND THE CELL", 1, GOLD);
    if (phase == 2)
        text(125, 5, "POWER THE RELAY", 1, GOLD);
    if (phase == 3)
        text(145, 5, "LINK ONLINE", 1, MINT);
    if (phase == 0) {
        text(11, 31, "MOON", 3, INK);
        text(9, 29, "MOON", 3, CREAM);
        text(11, 56, "RELAY", 3, INK);
        text(9, 54, "RELAY", 3, GOLD);
        box(9, 85, 83, 15, INK);
        text(15, 89, "PRESS START", 1, MINT);
    }
    if (phase == 3) {
        box(12, 44, 129, 22, INK);
        box(12, 44, 3, 22, MINT);
        text(20, 52, "SIGNAL DELIVERED", 1, CREAM);
    }
    box(0, 144, 240, 16, INK);
    const char *hint = phase == 0   ? "LUNAR COURIER SERVICE"
                       : phase == 1 ? "DRIVE RIGHT TO COLLECT"
                       : phase == 2 ? "PRESS A AT THE ANTENNA"
                                    : "MISSION COMPLETE";
    text(7, 149, hint, 1, phase == 3 ? MINT : CREAM);
}
void game(void) {
    REG16(0x04000000) = 0x0483;
    REG16(0x04000020) = 256;
    REG16(0x04000026) = 256;
    int x = 24, phase = 0, prev = -1, frame = 0, steps = 0;
    for (;;) {
        while (REG16(0x04000006) >= 160) {
        }
        while (REG16(0x04000006) < 160) {
        }
        int keys = (~REG16(0x04000130)) & 1023, old = x;
        if (phase == 0 && (keys & 8))
            phase = 1;
        if (phase == 1 || phase == 2) {
            if ((keys & 16) && x < 215) {
                x++;
                steps++;
            }
            if ((keys & 32) && x > 2) {
                x--;
                steps++;
            }
            if (phase == 1 && x + 16 >= 98 && x <= 106)
                phase = 2;
            if (phase == 2 && x + 18 >= 201 && x <= 216 && (keys & 1))
                phase = 3;
        }
        if (phase != prev) {
            restore(0, 0, 240, 160);
            panel(phase);
            REG16(0x04000000) = 0x0403;
            prev = phase;
        } else {
            restore(old, 109, 25, 18);
            restore(95, 103, 16, 20);
            restore(196, 70, 24, 57);
        }
        if (phase < 2)
            cell(frame);
        tower(phase == 3, frame);
        rover(x, steps, phase >= 2);
        frame++;
    }
}
