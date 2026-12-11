# ZBee154

Zigbee 3.0 End Device firmware for **Hanshow** 1.54" / 1.60" (200×200, Telink TLSR8359) e-paper tags — a Zigbee port of [badge154](https://github.com/steanlab/badge154):

- **BWRY 1.54" (black/white/yellow/red, `IMAGE_TYPE = 0x8154`)**: **Nebular-154Q-N**, **Nebular-Plus-154Q-N**, **Nebular-Pro-154Q-N**
- **BWR 1.54" (black/white/red, `IMAGE_TYPE = 0x8155`)**: **Stellar Pro-154R-N-E4HW**
- **BWRY 1.60" square (black/white/yellow/red, `IMAGE_TYPE = 0x8156`)**: **Polaris Pro-160SQ-NP**
- **BWR 1.54" (black/white/red, `IMAGE_TYPE = 0x8157`)**: **Nebular-154R-N**

> **Verified on live hardware** (Nebular 154 BWRY, Stellar Pro-154R-N-E4HW, and Polaris Pro-160SQ-NP; Nebular-154R-N BWR live tag test pending) with Zigbee2MQTT 2.x and Home Assistant (5 layouts, proportional UTF-8 text, on-device QR, OTA upgrades, NFC tap toggle, LED alerts, battery & panel temperature reporting). ZHA quirk live testing is pending.
>
> Use at your own risk, no warranty. Unofficial: not affiliated with Hanshow, Telink, the Zigbee Alliance / Connectivity Standards Alliance, Home Assistant or Koenkk/zigbee2mqtt.

## What it does (v0.3.0+)

- **Standard Zigbee 3.0 End Device**: Power Configuration (battery voltage & percentage), Identify (green LED blink), Poll Control (`sendWhen: 'active'` queue support), OTA Upgrade (`.zigbee`, `IMAGE_TYPE = 0x8154` for Nebular BWRY / `0x8155` for Stellar Pro BWR / `0x8156` for Polaris Pro 160SQ BWRY / `0x8157` for Nebular 154R-N BWR), and outgoing `On/Off` `Toggle` (`0x0006`) on NFC tap.
- **200×200 E-Paper Display (`0xFC00`)** with **5 built-in layouts** (`classic`, `sensor`, `alert`, `qr`, `chart`), **dark mode** (`invert`), **display rotation** (`0` / `90` / `180` / `270`), and `normal`/`yellow`/`red` accents (4-colour BWRY on Nebular 154Q/Polaris; `yellow` falls back to `red` on 3-colour Stellar Pro / Nebular 154R-N BWR).
- **Proportional UTF-8 DejaVu Sans fonts (13/14/34 px)** with automatic word-wrap (up to 36 chars/line): English, Russian, Ukrainian (`Ґ Є І Ї`), Belarusian (`Ў`), Polish (`Ą Ć Ę Ł Ń Ó Ś Ź Ż`), Lithuanian (`Č Ė Į Š Ų Ū Ž`), German/French basics, plus UI symbols (`° № ± × € £ ₴ ₽ ↑ ↓ ← → ✓ ✕ • « »`).
- **24 built-in pixel-art icons** and **on-device QR code generator** (Versions 1–5 EC-L, up to 106 bytes — no bitmap transfers needed).
- **RGB LED notifications**: double blue flash on NFC tap, plus `notify_led` (`off`/`red`/`green`/`blue`/`yellow`, 5 s battery-friendly pulse-blink).
- **NV flash persistence & power safety**: saves display state (`108` UTF-8 bytes/line) across battery swaps, enforces `< 2550 mV` brownout protection before EPD refreshes, deduplicates identical screen updates, and reports `panel_status`, `panel_timeouts`, `panel_temp`, and `refresh_seq` after refreshes.
- **UART/SWire-friendly recovery**: keeps `PA7` (`LED_BLUE` / `SWS`) in `AS_SWIRE` mode during boot recovery (`500 ms`) and idle/sleep.

## Quick start

1. **Back up the stock flash first**, then flash the `.bin` matching your tag model (`ZBee154-Nebular154`, `ZBee154-StellarPro154R`, `ZBee154-PolarisPro160SQ`, or `ZBee154-Nebular154R`) from [Releases](https://github.com/steanlab/ZBee154/releases) (or [`firmware/prebuilt/`](firmware/prebuilt)) — see [`firmware/README.md`](firmware/README.md).
   - **Newer locked tags (`Stellar Pro-154R-N`, `Polaris Pro-160SQ-NP`, `Nebular-154R-N`, `0xEB6013` SPI flash):** browser WebSerial flashers are TX-only and often report `"Done"` without writing anything. Use the bidirectional RP2040 programmer ([`docs/FLASHING.md`](docs/FLASHING.md) + [`tools/flash_zbee.py`](tools/flash_zbee.py)).
   - Never run full chip erase (`Erase All`) — factory panel calibration, screen config (`0x07E000`), and MAC data are stored in upper flash sectors.
   - Disconnect `SWS` (`PA7`) after flashing (or insert a 470–1000 Ω resistor on `TX -> SWS`), because `PA7` also drives the active-low blue LED.
   - **Upgrading from `<= v0.2.9`:** `IMAGE_TYPE` changed from `0x0240` to `0x8154` (and `0x8155`–`0x8157` for other hardware variants), so updating from `<= v0.2.9` requires a one-time wired `.bin` flash; all future updates work over Zigbee OTA (`.zigbee`).
   - If a web-flasher cannot overwrite an earlier build, see [`docs/RECOVERY.md`](docs/RECOVERY.md).
2. **Zigbee2MQTT (recommended, verified live on 2.x):** copy [`z2m/zbee154.mjs`](z2m/zbee154.mjs) to `data/external_converters/`, enable `enable_external_js: true` in `configuration.yaml`, optionally add [`ota_index.json`](ota_index.json) under `ota.zigbee_ota_override_index_location`, restart Zigbee2MQTT, and pair the tag (tap with an NFC phone to wake / check in faster). See [`z2m/README.md`](z2m/README.md).
3. **ZHA (Home Assistant):** copy [`zha/quirk_zbee154.py`](zha/quirk_zbee154.py) into your custom quirks folder and restart Home Assistant. See [`zha/README.md`](zha/README.md).
4. **Home Assistant Blueprints:** ready-to-import automations are in [`ha/`](ha/) (`zbee154_sensor.yaml`, `zbee154_alert.yaml`, `zbee154_nfc_actions.yaml`).

## Zigbee2MQTT examples (`zigbee2mqtt/<friendly_name>/set`)

Classic 4-line text (UTF-8):
~~~json
{"layout": "classic", "line1": "№ 14 ПРИХОЖАЯ", "line2": "ŚMIECI: JUTRO", "line3": "ŠILUMA: 22.5°C", "line4": "ДВЕРІ ЗАЧИНЕНІ", "accent": "red"}
~~~

Sensor widget (with `mdi:` icon alias and dark theme):
~~~json
{"layout": "sensor", "icon": "mdi:thermometer", "line1": "23.4°C", "line2": "ГОСТИНАЯ", "line3": "ВЛАЖНОСТЬ: 48%", "accent": "normal", "invert": false}
~~~

Alert banner with LED blink:
~~~json
{"layout": "alert", "icon": "door_open", "line1": "ВНИМАНИЕ", "line2": "ВХОДНАЯ ДВЕРЬ", "line3": "ОТКРЫТА 10 МИН", "accent": "red", "notify_led": "red"}
~~~

On-device QR code (Wi-Fi / Home Assistant URL):
~~~json
{"layout": "qr", "line1": "WIFI:T:WPA;S:GuestNet;P:Secret123;;", "line2": "GUEST WI-FI", "accent": "normal"}
~~~

Sparkline chart:
~~~json
{"layout": "chart", "line1": "ТЕМПЕРАТУРА", "line2": "24.1°C", "line3": "24H HISTORY", "line4": [20, 24, 30, 42, 58, 75, 80, 62, 48, 40, 55, 70], "accent": "yellow"}
~~~

Display rotation (`0`, `90`, `180`, `270`):
~~~json
{"rotation": "90"}
~~~

### Built-in Icons (`0`–`24`)

`none`, `thermometer`, `humidity`, `door_open`, `door_closed`, `window_open`, `lock`, `unlock`, `sun`, `cloud`, `rain`, `snow`, `trash`, `washer`, `water_drop`, `flame`, `wifi`, `battery_low`, `alert`, `check`, `cross`, `bell`, `lightbulb`, `plug`, `home`.

## Not yet done

- **Chip temperature reporting**: no calibrated reading function exists in this SDK (only a raw, uncalibrated ADC channel), so the Temperature Measurement cluster is not implemented rather than publish a fabricated number. Panel controller temperature is reported diagnostically as `panel_temp` / `panel_temp_raw`.
- **ZHA live testing**: the ZHA quirk is updated for v0.3.0+ attributes (`layout`, `icon`, `invert`, `rotation`, `panel_status`, `panel_temp_raw`, `refresh_seq`), live verification on ZHA is pending.

## Requesting support for another square ESL tag

ZBee154 focuses strictly on **square 200x200 e-paper tags (1.54" or 1.60")** built on the **Telink TLSR8359 / TLSR8258 (or Hanshow HS9118)** SoC with 512 KB flash and 64 KB SRAM (BW, BWR, BWY, or BWRY). Rectangular displays (2.13", 2.66", 2.9", 4.2") and non-Telink tags (SoluM EFR32, ZBS243, nRF52, TI CC26xx) are outside the scope of this project.

Because I do not own every regional model or hardware batch, adding a new 200x200 TLSR8359 tag is fastest and most reliable when you can provide the hardware details upfront. Before opening a GitHub Issue, please check and include these four items:

1. **Exact model and board confirmation:** the label printed on the case/back, panel color type (BW, BWR, BWY, or BWRY), and a clear photo of the PCB showing the main IC (confirming `TLSR8359`, `TLSR8258`, or `HS9118`) and test pads.
2. **Working `ATC_BLE_OEPL` or `ATC_TLSR_Paper` check:** please verify first whether `ATC_BLE_OEPL` (or `ATC_TLSR_Paper`) flashes and refreshes the screen on your tag, and mention which Device Type preset worked.
3. **Exact GPIO pinout from `HW Config`:** open `ATC_BLE_OEPL_Image_Upload.html` in Chrome/Edge, connect over BLE, go to **HW Config -> Read Current Config**, and paste the text or screenshot of all fields (`Controller`, `Width/Height`, `Colors`, `Invert` flags, EPD `RESET/DC/BUSY/CS/CLK/MOSI/ENABLE/ENABLE1`, `LED R/G/B`, `NFC SDA/SCL/CS/IRQ`, and `ADC Pin`).
4. **Testing on live hardware:** confirm that you have a wired programmer (such as the RP2040 bridge in [`docs/FLASHING.md`](docs/FLASHING.md) or a 3.3 V USB-UART adapter) and can flash a test `.bin` build to report back on pairing, screen refresh, LED alerts, NFC tap, and battery readout.

**Factory flash dump (optional, very welcome):** if you already backed up the full 512 KB stock SPI flash (for example with `readback.py` from `hanshow-rp2040-programmer` or `TLSRPGM`), attaching it as a `.zip` alongside the flash JEDEC ID helps a lot with verifying EPD init commands, LUTs, scan direction, and upper-flash factory layout.

With those details provided, adding a new 200x200 board target usually takes very little effort and avoids blind trial-and-error.

## Repository

| Path | What |
|---|---|
| [`docs/HARDWARE.md`](docs/HARDWARE.md) | pins, chip facts, and hardware notes |
| [`docs/PROTOCOL.md`](docs/PROTOCOL.md) | custom `0xFC00` cluster, layouts, icons, attributes, and OTA image types |
| [`docs/FLASHING.md`](docs/FLASHING.md) | bidirectional RP2040 flashing guide (`hanshow-rp2040-programmer` + `flash_zbee.py`) |
| [`docs/RECOVERY.md`](docs/RECOVERY.md) | locked flash recovery & RP2040 (`unlock_wipe.py`) unbrick guide |
| [`tools/flash_zbee.py`](tools/flash_zbee.py) | Python flasher with `0xAB` wake, `SR1+SR2` unlock, and SHA-256 verification |
| [`tools/unlock_wipe.py`](tools/unlock_wipe.py) | Raspberry Pi Pico MicroPython unbrick and flash-unlock fallback script |
| [`firmware/`](firmware/README.md) | flashing instructions and `prebuilt/` `.bin` / `.zigbee` binaries with `SHA256SUMS.txt` |
| [`z2m/`](z2m/README.md) | Zigbee2MQTT external converter (`zbee154.mjs`) |
| [`zha/`](zha/README.md) | ZHA custom quirk (`quirk_zbee154.py`) |
| [`ha/`](ha/) | Home Assistant Blueprints (`zbee154_sensor.yaml`, `zbee154_alert.yaml`, `zbee154_nfc_actions.yaml`) |
| [`ota_index.json`](ota_index.json) | Zigbee2MQTT custom OTA index |

## Credits and licence

MIT licence, see [`LICENSE`](LICENSE). Firmware builds on pvvx's [ZigbeeTLc](https://github.com/pvvx/ZigbeeTLc). Hardware notes originate from [badge154](https://github.com/steanlab/badge154) (same author). Third-party licences and provenance: [`NOTICE.md`](NOTICE.md).

Project write-up & build log: [Hackaday.io](https://hackaday.io/project/207483-zbee154).
