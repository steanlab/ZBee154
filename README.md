# ZBee154: Zigbee 3.0 Firmware for 1.54" / 1.60" Hanshow E-Ink Price Tags

[![GitHub release](https://img.shields.io/github/v/release/steanlab/ZBee154?style=flat-square)](https://github.com/steanlab/ZBee154/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](LICENSE)
[![Zigbee 3.0](https://img.shields.io/badge/Zigbee-3.0-red.svg?style=flat-square&logo=zigbee)](https://csa-iot.org/)
[![Zigbee2MQTT](https://img.shields.io/badge/Zigbee2MQTT-verified-green.svg?style=flat-square)](z2m/zbee154.mjs)
[![Home Assistant ZHA](https://img.shields.io/badge/Home%20Assistant-ZHA-41BDF5.svg?style=flat-square&logo=home-assistant)](zha/quirk_zbee154.py)
[![Tags](https://img.shields.io/badge/Tags-Hanshow%201.54%22%20%2F%201.60%22%20200x200-orange.svg?style=flat-square)](#firmware-targets)
[![SoC](https://img.shields.io/badge/SoC-Telink%20TLSR8359-purple.svg?style=flat-square)](docs/HARDWARE.md)

Standalone **Zigbee 3.0** custom firmware for surplus **Hanshow 1.54" / 1.60"** square electronic shelf labels (`Nebular`, `Stellar`, `Polaris`, `200×200`, based on the Telink `TLSR8359` SoC). Originally started as a Zigbee port of [badge154](https://github.com/steanlab/badge154), it replaces the proprietary vendor protocol with standard ZCL networking directly in Zigbee2MQTT and Home Assistant ZHA.

> **Project pages:** [Hackaday.io](https://hackaday.io/project/205756-zbee154-zigbee-firmware-for-hanshow-154-esl-tags) | [Hackster News](https://www.hackster.io/news/siarhei-besarab-s-zbee154-custom-firmware-turns-hanshow-electronic-shelf-labels-into-zigbee-displays-04f3fc3b3800) | [Releases & OTA](https://github.com/steanlab/ZBee154/releases)

<p align="center">
  <img src="docs/images/zbee154_demo.jpg" alt="Hanshow Nebular 154Q-N running ZBee154 firmware" width="520">
</p>

## ZBee Firmware Family

Part of the unified **ZBee** open-source Zigbee 3.0 firmware series for surplus Hanshow e-paper ESL tags:

| Repository | Size | Resolution & Colors | SoC | Supported Tag Models | Protocol Engine |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **[ZBee154](https://github.com/steanlab/ZBee154)** *(this repo)* | 1.54" / 1.60" | `200×200` (BWRY / BWR) | `TLSR8359` | Nebular 154Q-N / Plus / Pro, Nebular 154R-N, Stellar Pro-154R-N, Polaris 160SQ-NP | `0xFC00` v1 (5 layouts, 24 icons) |
| **[ZBee213](https://github.com/steanlab/ZBee213)** | 2.13" | `250×122` BWR / `212×104` BW | `TLSR8359` | Stellar Pro-213R-N, Stellar-M3N@ (`JD79656`/`SSD1680`/`UC`), Stellar-MFN@ | `0xFC00` v2 (7 layouts, `dashboard`, LZ4, 32 icons) |
| **[ZBee420](https://github.com/steanlab/ZBee420)** | 4.20" | `400×300` (BWR) | `TLSR825x` | Stellar-XL-3N@ E31PA *(reed switch)*, Stellar Pro 420R-N D5LW | `0xFC00` v1 (5 layouts, 24 icons `48×48`) |
| **[ZBee437](https://github.com/steanlab/ZBee437)** | 4.37" | `516×368` (BWRY) | `TLSR8258` | Nebular Pro 437Q-N | `0xFC00` v2 (7 layouts, `dashboard`, LZ4) |

> **Hardware warning:** Flash memory layouts and SWire/UART unlock sequences differ between tag families. Always use the binary and flashing tool from the repository matching your exact hardware model.

## Firmware Targets

| Firmware Target | OTA `IMAGE_TYPE` | Target Model(s) | Resolution / Colors | Status |
| :--- | :--- | :--- | :--- | :--- |
| `ZBee154-154QN` | `0x8154` | **Nebular-154Q-N**, **Nebular-154Q-N-Plus**, **Nebular Pro-154Q-N** | `200×200` BWRY | **Verified** |
| `ZBee154-154RN` | `0x8157` | **Nebular-154R-N** | `200×200` BWR | **Experimental** |
| `ZBee154-STELLAR-154RN` | `0x8155` | **Stellar Pro-154R-N-E4HW** | `200×200` BWR | **Experimental** |
| `ZBee154-POLARIS-160SQ` | `0x8156` | **Polaris Pro-160SQ-NP** | `200×200` BWRY | **Experimental** |

### Hardware Verification Status & Disclaimer

* **Nebular 154Q-N** (`ZBee154-154QN`) is tested on real hardware — Zigbee joining, ZCL rendering, 4-color BWRY, `ST25DV` NFC tap, RGB LED, and OTA have been exercised end-to-end.
* **Experimental targets** (`154R-N`, `Stellar 154R-N`, `Polaris 160SQ-NP`) are compiled from PCB trace logs, datasheets, and sibling firmware ports (`badge154` / `OpenEPaperLink`) without physical hardware on the bench yet. They may have subtle display timing, orientation, or pinout quirks. Flash with caution, always keep a full `512 KB` backup first, and report bench results via Issues.

## Key Capabilities

* **Direct Zigbee 3.0 End Device** — communicates over standard ZCL with Zigbee2MQTT or Home Assistant ZHA without any vendor gateway, ESP32 access point, or BLE scanner.
* **5 built-in layouts** via custom Zigbee cluster `0xFC00`: `classic` (header + main text + subtitle), `sensor` (header + oversized value + trend/footer), `alert` (full-bleed banner + bold title + body), `qr` (1–3 stacked QR codes from URLs or Wi-Fi strings), and `chart` (header + 4–16 point bar graph).
* **4-color BWRY & 3-color BWR rendering** — selectable accent color (`yellow`, `red`, `black`), per-zone `accent_zones` (`header,body,footer` on 4-color panels; `header,footer` on 3-color panels), and runtime `rotation` (`0° / 90° / 180° / 270°`). Full refresh takes ~34–40 s on 4-color BWRY and ~15 s on BWR.
* **24 built-in icons & packed UTF-8 fonts** — crisp icons (`0–24`) plus 4 bitmap font sizes (`6×8`, `8×14`, `16×28`, `24×44`) covering Latin-1, Polish, Lithuanian, and Cyrillic.
* **RGB LED & `ST25DV` NFC tap** — triggers a standard Zigbee `Toggle` (`0x0006`) on physical NFC tap (exposed as `action: "tap"` in Z2M and an event in ZHA) for smart-home automations.
* **`PA7 / SWS` coexistence & brownout protection** — `20 s` boot recovery window before `PA7` is handed over to the e-paper SPI bus, `< 2550 mV` brownout guard to prevent coin-cell resets, and NV flash persistence across reboots/rejoins.
* **Safe RP2040 flashing & OTA** — backed by [`tools/flash_zbee.py`](tools/flash_zbee.py) and [`tools/unlock_wipe.py`](tools/unlock_wipe.py), plus Zigbee OTA upgrades.

## Quick Start & Flashing

1. **Read [`docs/FLASHING.md`](docs/FLASHING.md) first** — you need a Raspberry Pi Pico (RP2040) running the SWire programmer.
2. **Back up the full `512 KB` flash** before writing anything — factory calibration, MAC address, and the `48 KB` display waveform LUT live in the upper flash (`0x78000–0x7FFFF`) and cannot be regenerated if wiped.
3. **Flash the matching firmware target** from [Releases](https://github.com/steanlab/ZBee154/releases) (or build from source via [`firmware/README.md`](firmware/README.md)).
4. **Pair the tag** with your Zigbee coordinator (short-press `RESET` or power-cycle), then install the Zigbee2MQTT converter or ZHA quirk below.

## Home Assistant & Zigbee2MQTT Setup

### Zigbee2MQTT (Recommended)

1. Copy [`z2m/zbee154.mjs`](z2m/zbee154.mjs) into your Zigbee2MQTT `external_converters/` directory.
2. Enable it and configure the OTA index in `configuration.yaml`:

```yaml
external_converters:
  - zbee154.mjs

ota:
  zigbee_ota_override_index_location: https://raw.githubusercontent.com/steanlab/ZBee154/main/ota_index.json
```

*(Note: Once `ota_index.json` is attached to GitHub Releases, you can alternatively point this to `/releases/latest/download/ota_index.json`.)*

3. Restart Zigbee2MQTT and publish payloads to `zigbee2mqtt/<device>/set`:

* **Classic (header + main + subtitle, yellow header):**

```json
{
  "layout": "classic",
  "title": "Workshop",
  "line1": "18.6 C",
  "line2": "Humidity 44%",
  "icon": 1,
  "accent": "yellow",
  "accent_zones": "header"
}
```

* **Sensor (big number + unit/trend):**

```json
{
  "layout": "sensor",
  "title": "Outdoor",
  "line1": "-3.2 C",
  "line2": "falling, baro 1008",
  "icon": 15,
  "accent": "red",
  "accent_zones": "header,footer"
}
```

* **Alert (full-bleed banner + bold title + body):**

```json
{
  "layout": "alert",
  "title": "WINDOW OPEN",
  "line1": "Balcony door open 12 min",
  "icon": 7,
  "accent": "red"
}
```

* **QR (1–3 stacked QR codes; prefix with `title|url` for a caption):**

```json
{
  "layout": "qr",
  "title": "Guest Wi-Fi",
  "line1": "WIFI:T:WPA;S:Guest;P:letmein;;",
  "line2": "Dashboard|http://ha.local:8123"
}
```

* **Chart (4–16 comma-separated integers or floats):**

```json
{
  "layout": "chart",
  "title": "CO2 ppm",
  "line1": "420,450,510,680,740,610,540,490",
  "line2": "last 8 hours",
  "accent": "yellow"
}
```

* **LED only (no screen refresh):**

```json
{"led": "green"}
```

**Built-in icon IDs (`0–24`):** `0` `none`, `1` `thermometer`, `2` `humidity`, `3` `sun`, `4` `cloud`, `5` `rain`, `6` `bell`, `7` `warning`, `8` `check`, `9` `home`, `10` `wifi`, `11` `battery`, `12` `lock`, `13` `unlock`, `14` `power`, `15` `snowflake`, `16` `flame`, `17` `leaf`, `18` `clock`, `19` `door`, `20` `window`, `21` `mail`, `22` `user`, `23` `light`, `24` `co2`.

### Home Assistant ZHA

Copy [`zha/quirk_zbee154.py`](zha/quirk_zbee154.py) into your ZHA `custom_zha_quirks` directory and add `zha: custom_quirks_path: ...` to `configuration.yaml`.

### Home Assistant Blueprints

Ready-to-use automation blueprints are included in [`ha/`](ha/) (sensor displays, NFC-tap actions, weather/status cards).

## Documentation

| Document | Contents |
| :--- | :--- |
| [Hardware & Pinouts](docs/HARDWARE.md) | Pinouts, SWire pads, power & battery sense, `ST25DV` NFC, LEDs, flash map |
| [Flashing & Backup](docs/FLASHING.md) | RP2040 bridge setup, backup verification, safe flashing, OTA updates |
| [Cluster `0xFC00` Protocol](docs/PROTOCOL.md) | ZCL cluster `0xFC00` attributes, layouts, icons, fonts, rotation, NFC tap |
| [Recovery & Troubleshooting](docs/RECOVERY.md) | `PA7 / SWS` lock-out recovery and common troubleshooting |
| [Firmware Build Guide](firmware/README.md) | Building `.bin` and `.zigbee` OTA images from source with `TLSR` SDK |
| [Flashing Tools](tools/flash_zbee.py) | RP2040 flasher (`tools/flash_zbee.py`) and lock-out helper (`tools/unlock_wipe.py`) |
| [Z2M Converter](z2m/zbee154.mjs) | Zigbee2MQTT external converter |
| [ZHA Quirk](zha/quirk_zbee154.py) | Home Assistant ZHA quirk |
| [HA Blueprints](ha/) | Home Assistant automation blueprints |
| [OTA Index](ota_index.json) | Zigbee2MQTT OTA firmware index |

## Known Limitations & Hardware Scope

* **Not yet done:**
  * Internal chip temperature reporting is omitted (`TLSR8359` temperature sensor reading is not wired in).
  * `zha/quirk_zbee154.py` has not yet been live-tested against a `v0.3.0+` tag (only against `v0.2.x`).
* **Requesting support for another square ESL tag:**
  If you have another Hanshow `1.54"` / `1.60"` tag based on a Telink `TLSR8359` / `TLSR825x` SoC, open an Issue with a clear photo of the back label, a sharp photo of both sides of the PCB, and — if possible — a flash dump or SPI trace.
  For other panel sizes in the family, see **[ZBee213](https://github.com/steanlab/ZBee213)** (`2.13"`), **[ZBee420](https://github.com/steanlab/ZBee420)** (`4.20"`), and **[ZBee437](https://github.com/steanlab/ZBee437)** (`4.37"`). Non-Telink tags (e.g. `CC26xx`, `nRF52`) are outside the scope of this project.

## Press & Media

* [Hackster News — Siarhei Besarab's ZBee154 Custom Firmware Turns Hanshow Electronic Shelf Labels into Zigbee Displays](https://www.hackster.io/news/siarhei-besarab-s-zbee154-custom-firmware-turns-hanshow-electronic-shelf-labels-into-zigbee-displays-04f3fc3b3800)
* [Alte Preisschilder als Zigbee-Anzeige – mit Grenzen](https://koennig.de/zbee154-alte-preisschilder-als-zigbee-anzeige-mit-grenzen/) — *koennig.de*

## License & Credits

* Built on [ZigbeeTLc](https://github.com/pvvx/ZigbeeTLc) and [badge154](https://github.com/steanlab/badge154); see [`NOTICE.md`](NOTICE.md) for upstream attributions.
* Project code and documentation are released under the [MIT License](LICENSE).
