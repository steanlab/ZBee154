# ZBee154: Zigbee 3.0 Firmware for 1.54" / 1.60" Hanshow E-Ink Price Tags

> **Project home:** [zbee.ink](https://zbee.ink) · **Organization:** [github.com/zbee-ink](https://github.com/zbee-ink) *(unified monorepo coming soon — this repo remains active until migration completes).*

[![GitHub release](https://img.shields.io/github/v/release/steanlab/ZBee154?style=flat-square)](https://github.com/steanlab/ZBee154/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](LICENSE)
[![Zigbee 3.0](https://img.shields.io/badge/Zigbee-3.0-red.svg?style=flat-square&logo=zigbee)](https://csa-iot.org/)
[![Zigbee2MQTT](https://img.shields.io/badge/Zigbee2MQTT-verified-green.svg?style=flat-square)](z2m/zbee154.mjs)
[![Home Assistant ZHA](https://img.shields.io/badge/Home%20Assistant-ZHA-41BDF5.svg?style=flat-square&logo=home-assistant)](zha/quirk_zbee154.py)
[![Tags](https://img.shields.io/badge/Tags-Hanshow%201.54%22%20%2F%201.60%22%20200x200-orange.svg?style=flat-square)](#firmware-targets)
[![SoC](https://img.shields.io/badge/SoC-Telink%20TLSR8359-purple.svg?style=flat-square)](docs/HARDWARE.md)

Standalone **Zigbee 3.0** custom firmware for surplus **Hanshow 1.54" / 1.60"** square electronic shelf labels (`Nebular`, `Stellar`, `Polaris`, `200×200`, based on the Telink `TLSR8359` SoC). Originally started as a Zigbee port of [badge154](https://github.com/steanlab/badge154), it replaces the proprietary vendor protocol with standard ZCL networking directly in Zigbee2MQTT and Home Assistant ZHA.

> **Project pages:** [Hackaday.io](https://hackaday.io/project/205756-zbee154-zigbee-firmware-for-hanshow-154-esl-tags) | [Hackster News](https://www.hackster.io/news/siarhei-besarab-s-zbee154-custom-firmware-turns-hanshow-electronic-shelf-labels-into-zigbee-displays-04f3fc3b3800) | [Releases & OTA](https://github.com/steanlab/ZBee154/releases)

<img src="docs/images/zbee154_demo.jpg" alt="Hanshow Nebular 1.54&quot; tag running ZBee154 Zigbee 3.0 firmware" width="100%">

## ZBee Firmware Family

Part of the unified **ZBee** open-source Zigbee 3.0 firmware series for surplus Hanshow e-paper ESL tags:

| Repository | Size | Resolution & Colors | SoC | Supported Tag Models | Protocol Engine |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **[ZBee154](https://github.com/steanlab/ZBee154)** *(this repo)* | 1.54" / 1.60" | `200×200` (BWRY / BWR) | `TLSR8359` | Nebular 154Q-N / Plus / Pro, Nebular 154R-N, Stellar Pro-154R-N, Polaris 160SQ-NP | `0xFC00` v1+`ZBS1` (6 layouts, `ZBS1`, 32 icons) |
| **[ZBee213](https://github.com/steanlab/ZBee213)** | 2.13" / 2.30" | `250×122` BWR/BWRY / `212×104` BW | `TLSR8359` | Stellar Pro-213R-N, Stellar-M3N@ (`JD79656`/`SSD1680`/`UC`), Stellar-MN@, Stellar-MFN@, Polaris Pro 230SQ-N | `0xFC00` v2 (7 layouts, `dashboard`, LZ4 + `ZBS1`, 32 icons) |
| **[ZBee350](https://github.com/steanlab/ZBee350)** | 3.50" | `480×232` (BWRY) | `TLSR8258` / `TLSR8359` | Polaris Pro 350EQ-HN (`HSEL40_03_50M_46`) | `0xFC00` v2 (7 layouts, `dashboard`, 20 KiB LZ4 + `ZBS1`, 32 icons) |
| **[ZBee420](https://github.com/steanlab/ZBee420)** | 4.20" | `400×300` (BWR / BWRY) | `TLSR825x` / `TLSR8359` | Stellar-XL-3N@ E31PA *(reed switch)*, Stellar Pro 420R-N D5LW, Polaris Pro 420 QN (`HSEL3_04_20M_32`) | `0xFC00` v2 (7 layouts, `dashboard`, 16 KiB LZ4 + `ZBS1`, 32 icons) |
| **[ZBee437](https://github.com/steanlab/ZBee437)** | 4.37" | `480×176` (BWRY) | `TLSR8258` | Nebular Pro 437Q-N | `0xFC00` v2 (7 layouts, `dashboard`, 12 KiB LZ4 + `ZBS1`, 32 icons) |

> **Hardware warning:** Flash memory layouts and SWire/UART unlock sequences differ between tag families. Always use the binary and flashing tool from the repository matching your exact hardware model.

## Firmware Targets

| Firmware Target | OTA `IMAGE_TYPE` | Target Model(s) | Resolution / Colors | Status |
| :--- | :--- | :--- | :--- | :--- |
| `ZBee154-Nebular154` | `0x8154` | **Nebular-154Q-N**, **Nebular-Plus-154Q-N**, **Nebular-Pro-154Q-N** | `200×200` BWRY | **Verified** |
| `ZBee154-StellarPro154R` | `0x8155` | **Stellar Pro-154R-N-E4HW** | `200×200` BWR | **Verified** |
| `ZBee154-PolarisPro160SQ` | `0x8156` | **Polaris Pro-160SQ-NP** | `200×200` BWRY | **Verified** |
| `ZBee154-Nebular154R` | `0x8157` | **Nebular-154R-N** | `200×200` BWR | **Experimental** |

### Hardware Verification Status & Disclaimer

**Nebular 154 BWRY**, **Stellar Pro-154R-N-E4HW**, and **Polaris Pro-160SQ-NP** are verified on live hardware (Zigbee joining, ZCL rendering, QR generation, `FM11NT083V` NFC tap, RGB LED, and OTA). **Nebular 154R-N** (`ZBee154-Nebular154R`) is built from verified OEPL Type 18 pinouts and awaits live bench testing. Always keep a full `512 KB` backup first and report bench results via Issues.

## Key Capabilities

**Direct Zigbee 3.0 End Device:** Communicates over standard ZCL with Zigbee2MQTT or Home Assistant ZHA without any vendor gateway, ESP32 access point, or BLE scanner.

**6 built-in layouts (`classic` to `chart` + `ZBS1` 24h Sparklines):** Cluster `0xFC00` provides `classic` (4 wrapped text lines), `sensor` (32×32 icon, title, large value, subtitles), `alert` (colored banner, icon, body), `qr` (on-device QR Versions 1–5 EC-L up to 106 UTF-8 bytes + caption), `chart` (title, value, 1–44 point bar graph), and `custom` (compact ~220–300 B `ZBS1` 1–4 sensor 24h sparkline scenes via `custom_image`, retained across deep sleep with automatic `custom` switching and hash deduplication).

**4-color BWRY & 3-color BWR rendering:** Supports `normal`, `yellow`, and `red` accents (`yellow` maps to `red` on BWR), dark mode (`invert`), and `0° / 90° / 180° / 270°` `rotation`. Full refresh takes ~25 s on 4-color BWRY.

**32 built-in icons & DejaVu Sans UTF-8 fonts:** Crisp 16×16 icons (`0–32`, rendered 2× as 32×32) and proportional bitmap fonts (`13 / 14 / 34 px`) covering ASCII, Russian/Ukrainian/Belarusian Cyrillic, Polish, Lithuanian, German/French essentials, and UI symbols.

**RGB LED & `FM11NT083V` NFC tap (`v0.3.6+`):** Yellow flash restarts pairing when `factory-new`. Green flash triggers outgoing Zigbee `Toggle` (`0x0006`, `action: "toggle"` in Z2M) plus a 30 s wake window when joined (or `rejoin` if disconnected). **5 NFC taps within 25 s** (3–4 yellow warning, 5th red) performs a full factory reset without opening the tag.

**`PA7 / SWS` coexistence & brownout protection:** `PA7` (`SWS`) stays in `AS_SWIRE` during boot and sleep, the `< 2550 mV` brownout guard skips EPD refreshes (including boot splash) to prevent coin-cell reset loops, and NV flash preserves text layouts across battery swaps.

**Safe RP2040 flashing & OTA:** Backed by [`tools/flash_zbee.py`](tools/flash_zbee.py) (use `--wipe-nv` when migrating from stock) and [`tools/unlock_wipe.py`](tools/unlock_wipe.py), plus standard Zigbee OTA upgrades.

## Quick Start & Flashing

1. **Read [`docs/FLASHING.md`](docs/FLASHING.md) first.** Use an RP2040-Zero SWire programmer (`hanshow_pio_bridge.uf2` v1.6) and [`tools/flash_zbee.py`](tools/flash_zbee.py).
2. **Back up the full `512 KB` flash** before writing anything. Factory panel configuration and calibration live in `0x78000–0x7FFFF` (specifically `0x07E000`) and cannot be regenerated if wiped.
3. **Flash the matching firmware target** from [Releases](https://github.com/steanlab/ZBee154/releases) (pass `--wipe-nv` for a clean factory-new flash) or build from source via [`firmware/README.md`](firmware/README.md).
4. **Pair the tag:** Enable **Permit join** in Zigbee2MQTT and insert the battery, or tap with an NFC phone. A double yellow flash restarts pairing if `factory-new`. If previously paired to an old network, tap NFC 5 times within 25 s until the red LED resets it.

## Home Assistant & Zigbee2MQTT Setup

### Zigbee2MQTT (Recommended)

> **Native support:** `ZBee154` is merged into `zigbee-herdsman-converters` (`26.145.0+`, with non-ASCII and QR fixes in `26.146.0+` / [PR #14241](https://github.com/Koenkk/zigbee-herdsman-converters/pull/14241)). Note that built-in `ZBS1` (`custom_image`) and icons `25–32` require an upcoming upstream converter update or using [`z2m/zbee154.mjs`](z2m/zbee154.mjs) in `external_converters/`.

1. To use [`z2m/zbee154.mjs`](z2m/zbee154.mjs), copy it into `data/external_converters/`.
2. Enable external JS converters (if needed on Z2M 2.11+) and configure the OTA index in `configuration.yaml`:

    advanced:
      enable_external_js: true

    ota:
      zigbee_ota_override_index_location: https://raw.githubusercontent.com/steanlab/ZBee154/main/ota_index.json

3. Restart Zigbee2MQTT and publish payloads to `zigbee2mqtt/<device>/set`:

**Classic (4 wrapped UTF-8 lines)**

    {
      "layout": "classic",
      "line1": "№ 14 WORKSHOP",
      "line2": "Temp: 18.6°C",
      "line3": "Humidity: 44%",
      "line4": "Doors locked",
      "accent": "yellow"
    }

**Sensor (icon + title + large value + subtitles)**

    {
      "layout": "sensor",
      "icon": "thermometer",
      "line1": "-3.2°C",
      "line2": "Outdoor",
      "line3": "Humidity: 62%",
      "line4": "Pressure: 1008 hPa",
      "accent": "red",
      "invert": false
    }

**Alert (colored banner + icon + body)**

    {
      "layout": "alert",
      "icon": "door_open",
      "line1": "WINDOW OPEN",
      "line2": "Balcony door open",
      "line3": "12 minutes",
      "accent": "red"
    }

**QR (auto-generated QR up to 106 UTF-8 bytes + caption)**

    {
      "layout": "qr",
      "line1": "WIFI:T:WPA;S:Guest;P:letmein;;",
      "line2": "Guest Wi-Fi",
      "accent": "normal"
    }

**Chart (1–44 point sparkline/bar graph)**

    {
      "layout": "chart",
      "line1": "TEMPERATURE",
      "line2": "24.1°C",
      "line3": "24h history",
      "line4": [20, 24, 30, 42, 58, 75, 80, 62, 48, 40, 55, 70],
      "accent": "yellow"
    }

**Compact `ZBS1` 1–4 sensor 24h sparklines (`custom_image`, `<= 512` B)**

    python3 tools/zbs1_test.py --cards 2 --hours 24 > zbs1.json
    mosquitto_pub -h <BROKER> -t 'zigbee2mqtt/<device>/set' -f zbs1.json

**LED only (5 s pulse-blink, no screen refresh)**

    {"notify_led": "green"}

**Built-in icons (`0–32`):** `0` `none`, `1` `thermometer`, `2` `humidity`, `3` `door_open`, `4` `door_closed`, `5` `window_open`, `6` `lock`, `7` `unlock`, `8` `sun`, `9` `cloud`, `10` `rain`, `11` `snow`, `12` `trash`, `13` `washer`, `14` `water_drop`, `15` `flame`, `16` `wifi`, `17` `battery_low`, `18` `alert`, `19` `check`, `20` `cross`, `21` `bell`, `22` `lightbulb`, `23` `plug`, `24` `home`, `25` `battery_full`, `26` `motion`, `27` `garage`, `28` `fan`, `29` `air`, `30` `moon`, `31` `mail`, `32` `energy`.

### Home Assistant ZHA

Copy [`zha/quirk_zbee154.py`](zha/quirk_zbee154.py) into your ZHA `custom_zha_quirks` directory and add `zha: custom_quirks_path: ...` to `configuration.yaml`.

### Home Assistant Blueprints

Ready-to-use automation blueprints are included in [`ha/`](ha/), including [`ha/zbee154_sparklines.yaml`](ha/zbee154_sparklines.yaml) (24h `ZBS1` sparklines via `recorder.get_statistics`), sensor displays, NFC-tap actions, and weather/status cards.

## Documentation

| Document | Contents |
| :--- | :--- |
| [Quick Start Guide](docs/QUICKSTART.md) | Printable quick start: pairing, NFC tap / 5-tap reset, layouts, unpairing |
| [Hardware & Pinouts](docs/HARDWARE.md) | Pinouts, SWire pads, power & battery sense, `FM11NT083V` NFC, LEDs, flash map |
| [Flashing & Backup](docs/FLASHING.md) | RP2040-Zero bridge setup, backup verification, safe flashing, OTA updates |
| [Cluster `0xFC00` Protocol](docs/PROTOCOL.md) | ZCL cluster `0xFC00` attributes, layouts, `ZBS1`, icons, fonts, rotation, NFC tap |
| [Recovery & Troubleshooting](docs/RECOVERY.md) | Deep-sleep & `0xEB6013` flash unlock recovery (`unlock_wipe.py`) |
| [Firmware Build Guide](firmware/README.md) | Building `.bin` and `.zigbee` OTA images from source with `TLSR` SDK |
| [Flashing & Test Tools](tools/flash_zbee.py) | RP2040 flasher (`tools/flash_zbee.py`), lock-out helper (`tools/unlock_wipe.py`), and `ZBS1` generator (`tools/zbs1_test.py`) |
| [Z2M Converter](z2m/zbee154.mjs) | Zigbee2MQTT external converter |
| [ZHA Quirk](zha/quirk_zbee154.py) | Home Assistant ZHA quirk |
| [HA Blueprints](ha/) | Home Assistant automation blueprints |
| [OTA Index](ota_index.json) | Zigbee2MQTT OTA firmware index |

## Known Limitations & Hardware Scope

**Not yet done:** SoC internal temperature reporting is omitted (uncalibrated ADC, while panel controller `panel_temp_raw` / `panel_temp` is exposed via `0xFC00`). `zha/quirk_zbee154.py` (`uint8` wire fix in `v0.3.6`) awaits live ZHA verification.

**Requesting support for another square ESL tag:** If you have another Hanshow `1.54"` / `1.60"` tag based on a Telink `TLSR8359` / `TLSR825x` SoC, open an Issue with a clear photo of the back label, a sharp photo of both sides of the PCB, and, if possible, a flash dump or SPI trace. For other panel sizes in the family, see **[ZBee213](https://github.com/steanlab/ZBee213)** (`2.13"`), **[ZBee350](https://github.com/steanlab/ZBee350)** (`3.50"`), **[ZBee420](https://github.com/steanlab/ZBee420)** (`4.20"`), and **[ZBee437](https://github.com/steanlab/ZBee437)** (`4.37"`). Non-Telink tags (e.g. `CC26xx`, `nRF52`) are outside the scope of this project.

## Press & Media

[Hackster News: Siarhei Besarab's ZBee154 Custom Firmware Turns Hanshow Electronic Shelf Labels into Zigbee Displays](https://www.hackster.io/news/siarhei-besarab-s-zbee154-custom-firmware-turns-hanshow-electronic-shelf-labels-into-zigbee-displays-04f3fc3b3800)

[Alte Preisschilder als Zigbee-Anzeige – mit Grenzen (koennig.de)](https://koennig.de/zbee154-alte-preisschilder-als-zigbee-anzeige-mit-grenzen/)

## License & Credits

Built on [ZigbeeTLc](https://github.com/pvvx/ZigbeeTLc) and [badge154](https://github.com/steanlab/badge154). See [`NOTICE.md`](NOTICE.md) for upstream attributions. Project code and documentation are released under the [MIT License](LICENSE).
