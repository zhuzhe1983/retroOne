# Moon Relay · 月面信使

An original, single-screen Game Boy Advance homebrew used in the RetroOne Agent Play recording. Press **Start**, drive right to pick up the energy cell, then press **A** beside the antenna to transmit. The game displays **SIGNAL DELIVERED** when the mission succeeds.

Build with Python 3, Pillow, and the GNU Arm embedded toolchain (`arm-none-eabi-gcc` and `arm-none-eabi-objcopy` on PATH).

```sh
python3 examples/moon-relay/build.py "/path/to/your/roms/library/gba/Moon Relay.gba"
```

Choose a new output filename when rebuilding. Scan the library in RetroOne and open the game with a configured GBA browser core. The recording uses mGBA’s built-in boot path. All scenery, sprites and game logic are generated from these sources.
