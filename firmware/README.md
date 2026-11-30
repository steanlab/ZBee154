# Firmware

The firmware is the upstream [pvvx/ZigbeeTLc](https://github.com/pvvx/ZigbeeTLc) (commit `c249d8a7caddb5012d06aba580d4a53d1957f9c1`) with this overlay applied. The upstream code is not copied into this repository. `apply.py` stops with an error if any edit does not match exactly once, so a different upstream commit fails loudly rather than silently patching the wrong thing.

## What the overlay does

| File | What |
|---|---|
| `src/board_zbee154.h` | board definition: pins, `DEV_SERVICES`, `USE_REMOTE_ONOFF` / `NOT_INPYT_ONOFF` (`0x0006` client for NFC tap), `PB3` ADC setup, low-idle EPD pins, `APP_WD_INTERVAL_MS` (`3000 ms`), `PA7` kept in `AS_SWIRE`, and dummy `BUTTON1`/`init_sensor()` macros |
| `src/epd_zbee154.c`, `.h` | panel driver (200x200 four-colour e-paper, JD-family controller), row-streamed so no 10 KB framebuffer sits in retention RAM, with `PB5` output enable, ghost-powering prevention, SPI Mode 0, controller temp read (`CMD 0x40`), and 45 s refresh timeout (`0`–`255`) |
| `src/nfc_zbee154.c`, `.h` | NFC (FM11NT083V) tap detector over I2C with 50 ms IRQ backoff, 2500 ms tap quiet window, and `nfc_zbee154_prepare_sleep()` IRQ clear before deep sleep |
| `src/led_zbee154.c`, `.h` | RGB LED driver: crisp double blue flash (`led_zbee154_pulse2`, ~370 ms) on local NFC tap, and battery-friendly RGB/Y pulse-blink (`led_zbee154_blink`, 60 ms ON / 440 ms OFF, hard-capped at 15 s) for HA notifications and ZCL Identify |
| `src/panel_font.c`, `.h` | proportional UTF-8 DejaVu Sans bitmap fonts (`13 px` regular, `14 px` bold, `34 px` bold digits) generated from TTF by `firmware/gen_font.py` |
| `src/panel_icons.c`, `.h` | 24 built-in 16×16 pixel-art UI icons (scaled 2× to 32×32) |
| `src/qrcodegen.c`, `.h` | compact on-device QR code encoder (Versions 1–5 EC-L, up to 106 bytes) |
| `src/custom_zcl/zcl_zbee154_panel.c`, `.h` | custom ZCL cluster `0xFC00` (5 layouts, 256-byte ZCL line buffers, accent, invert, icon, `notify_led`, diagnostics `panel_timeouts`/`panel_temp_raw`/`refresh_seq`/`panel_status`), 1 s debounce, FNV-1a deduplication, `< 2550 mV` brownout guard, NV flash persistence, and row-streamed renderer |
| `apply.py` | ensures `panel_font.c` is up to date (running `gen_font.py` if needed), copies the files above into the upstream tree, and patches seven shared SDK files: `BOARD_ZBEE154`, `SERVICE_ZBEE154_PANEL`, `IMAGE_TYPE` (`0x8154`), `ZBEE154_FW_BUILD`, cluster `0xFC00` attribute table & default reporting, NFC tap `zcl_onOff_toggleCmd()`, deep-sleep guard (`EPD_ZBee154_busy()`, `zbee154_panel_pending()`, `led_zbee154_active()`), `NFC_IRQ` (`PC4`) GPIO wakeup, and watchdog interval |
| `check_ram.sh` | build check: the deep-sleep retention RAM (first 32 KB of SRAM) must not overflow |
| `prebuilt/` | a copy of the released `.bin` and `.zigbee` files with their SHA-256 sums |

Everything else needed for a working Zigbee End Device (battery reporting, Poll Control, OTA, Basic/Power Configuration/Scenes/Identify clusters) comes from this SDK's own standard clusters and `battery.c` module, unmodified: see [`../docs/PROTOCOL.md`](../docs/PROTOCOL.md).

## Build

On GitHub the workflow `build` applies the overlay, installs the vendored SDK and `tc32` toolchain, builds the firmware, runs the retention-RAM check, and leaves `ZBee154.bin` / `ZBee154.zigbee` with `SHA256SUMS.txt` as an artifact of the run. Pushing a tag such as `v0.3.1` also publishes or updates a GitHub Release with `ZBee154-v0.3.1.bin` / `.zigbee` and `SHA256SUMS.txt`.

`prebuilt/` keeps a copy of the released binaries and their SHA-256 sums, so the firmware is available without building it.

Locally (Linux, Python 3; install `Pillow` and `fonts-dejavu-core` if regenerating fonts. The upstream `make install` extracts its own vendored SDK and `tc32` toolchain, no separate download needed):

```bash
git clone https://github.com/pvvx/ZigbeeTLc
git -C ZigbeeTLc checkout c249d8a7caddb5012d06aba580d4a53d1957f9c1
python3 firmware/apply.py ZigbeeTLc
cd ZigbeeTLc
make install
set -o pipefail
make POJECT_DEF="-DBOARD=BOARD_ZBEE154" PROJECT_NAME=ZBee154 2>&1 | tee ../build.log
bash ../firmware/check_ram.sh ../build.log
