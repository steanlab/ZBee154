# ZBee154

[![Release](https://img.shields.io/github/v/release/steanlab/ZBee154)](https://github.com/steanlab/ZBee154/releases)
[![License](https://img.shields.io/github/license/steanlab/ZBee154)](LICENSE)
![Zigbee](https://img.shields.io/badge/Zigbee-3.0-EB0443?logo=zigbee&logoColor=white)
![Z2M](https://img.shields.io/badge/Zigbee2MQTT-verified-brightgreen)
![Tags](https://img.shields.io/badge/Hanshow-1.54%22%20%2F%201.60%22%20200x200-lightgrey)
![SoC](https://img.shields.io/badge/SoC-Telink%20TLSR8359-orange)

Native **Zigbee 3.0** End Device firmware for **Hanshow** 1.54" and 1.60" (`200x200`, Telink `TLSR8359`) e-paper electronic shelf labels, a Zigbee port of [badge154](https://github.com/steanlab/badge154).

> **Project links & ZBee family:** [Hackaday.io](https://hackaday.io/project/207483-zbee154) | [Hackster News](https://www.hackster.io/news/the-price-is-right-for-these-zigbee-displays-355e16c6c3db) | [GitHub Releases](https://github.com/steanlab/ZBee154/releases) | [ZBee213 (2.13" Stellar)](https://github.com/steanlab/ZBee213) | [ZBEE437 (4.37" Nebular)](https://github.com/steanlab/ZBEE437)

## Supported Hardware

| Firmware Target | `IMAGE_TYPE` | Display & Colours | Supported Models |
| :--- | :--- | :--- | :--- |
| **`ZBee154-Nebular154`** | `0x8154` | `1.54"` BWRY (black, white, yellow, red) | `Nebular-154Q-N`, `Nebular-Plus-154Q-N`, `Nebular-Pro-154Q-N` |
| **`ZBee154-StellarPro154R`** | `0x8155` | `1.54"` BWR (black, white, red) | `Stellar Pro-154R-N-E4HW` |
| **`ZBee154-PolarisPro160SQ`** | `0x8156` | `1.60"` square BWRY (black, white, yellow, red) | `Polaris Pro-160SQ-NP` |
| **`ZBee154-Nebular154R`** | `0x8157` | `1.54"` BWR (black, white, red) | `Nebular-154R-N` |

> **Verified on live hardware** (`Nebular 154 BWRY`, `Stellar Pro-154R-N-E4HW`, and `Polaris Pro-160SQ-NP`, while `Nebular-154R-N` BWR live tag testing is pending) with Zigbee2MQTT 2.x and Home Assistant across 5 layouts, proportional UTF-8 text, on-device QR, OTA upgrades, NFC tap toggle, LED alerts, and battery plus panel temperature reporting. ZHA quirk live testing is pending.
>
> Use at your own risk, no warranty. Unofficial project, not affiliated with Hanshow, Telink, the Zigbee Alliance / Connectivity Standards Alliance, Home Assistant, or Koenkk/zigbee2mqtt.

## What it does (v0.3.0+)

ZBee154 operates as a standard Zigbee 3.0 Sleepy End Device with Power Configuration (battery voltage and percentage), Identify (green LED blink), Poll Control (`sendWhen: 'active'` queue support), OTA Upgrade (`.zigbee` images for `0x8154` to `0x8157`), and outgoing `On/Off` `Toggle` (`0x0006`) commands triggered on NFC tap.

On custom cluster `0xFC00`, the `200x200` e-paper driver renders five built-in layouts (`classic`, `sensor`, `alert`, `qr`, `chart`), dark mode (`invert`), runtime display rotation (`0`, `90`, `180`, `270`), and `normal`, `yellow`, or `red` accents (4-colour BWRY on Nebular 154Q and Polaris, while `yellow` falls back to `red` on 3-colour Stellar Pro and Nebular 154R-N BWR). Proportional UTF-8 DejaVu Sans fonts (`13`, `14`, and `34 px`) provide automatic word-wrap up to 36 characters per line for English, Russian, Ukrainian (`Ґ Є І Ї`), Belarusian (`Ў`), Polish (`Ą Ć Ę Ł Ń Ó Ś Ź Ż`), Lithuanian (`Č Ė Į Š Ų Ū Ž`), German/French basics, and UI symbols (`° № ± × € £ ₴ ₽ ↑ ↓ ← → ✓ ✕ • « »`). It also includes 24 built-in pixel-art icons and an on-device QR code generator (Versions 1 to 5 EC-L up to 106 bytes with no bitmap transfers needed).

For visual alerts and reliability, NFC taps produce a double blue flash and `notify_led` supports `off`, `red`, `green`, `blue`, and `yellow` in a 5-second battery-friendly pulse-blink. NV flash persistence preserves display state (`108` UTF-8 bytes per line) across battery swaps, enforces a `< 2550 mV` brownout guard before EPD refreshes, deduplicates identical screen updates, and reports `panel_status`, `panel_timeouts`, `panel_temp`, and `refresh_seq` after refreshes. Keeping `PA7` (`LED_BLUE` / `SWS`) in `AS_SWIRE` mode during the `500 ms` boot window and idle/sleep ensures UART/SWire recovery always stays accessible.

## Quick start

First back up the stock flash, then flash the `.bin` matching your tag model (`ZBee154-Nebular154`, `ZBee154-StellarPro154R`, `ZBee154-PolarisPro160SQ`, or `ZBee154-Nebular154R`) from [Releases](https://github.com/steanlab/ZBee154/releases) or [`firmware/prebuilt/`](firmware/prebuilt) as detailed in [`firmware/README.md`](firmware/README.md). On newer locked tags (`Stellar Pro-154R-N`, `Polaris Pro-160SQ-NP`, `Nebular-154R-N`, and `0xEB6013` SPI flash), browser WebSerial flashers are TX-only and often report `"Done"` without writing anything, so use the bidirectional RP2040 programmer described in [`docs/FLASHING.md`](docs/FLASHING.md) with [`tools/flash_zbee.py`](tools/flash_zbee.py). Never run a full chip erase (`Erase All`), because factory panel calibration, screen configuration (`0x07E000`), and MAC data reside in upper flash sectors. Disconnect `SWS` (`PA7`) after flashing (or insert a `470 to 1000 Ohm` resistor on `TX -> SWS`), since `PA7` also drives the active-low blue LED. When upgrading from `<= v0.2.9`, `IMAGE_TYPE` changed from `0x0240` to `0x8154` (and `0x8155` to `0x8157` for other variants), requiring a one-time wired `.bin` flash before future updates can run over Zigbee OTA (`.zigbee`). If a web-flasher cannot overwrite an earlier build, check [`docs/RECOVERY.md`](docs/RECOVERY.md).

For **Zigbee2MQTT** (recommended and verified live on 2.x), copy [`z2m/zbee154.mjs`](z2m/zbee154.mjs) into `data/external_converters/`, set `enable_external_js: true` in `configuration.yaml`, optionally add [`ota_index.json`](ota_index.json) under `ota.zigbee_ota_override_index_location`, restart Zigbee2MQTT, and pair the tag (tap with an NFC phone to wake and check in faster). Full instructions are in [`z2m/README.md`](z2m/README.md).

For **ZHA (Home Assistant)**, copy [`zha/quirk_zbee154.py`](zha/quirk_zbee154.py) into your custom quirks folder and restart Home Assistant as described in [`zha/README.md`](zha/README.md). Ready-to-import Home Assistant automation blueprints (`zbee154_sensor.yaml`, `zbee154_alert.yaml`, and `zbee154_nfc_actions.yaml`) live in [`ha/`](ha/).

## Zigbee2MQTT examples (`zigbee2mqtt/<friendly_name>/set`)

Classic 4-line text (UTF-8):
```json
{"layout": "classic", "line1": "№ 14 ПРИХОЖАЯ", "line2": "ŚMIECI: JUTRO", "line3": "ŠILUMA: 22.5°C", "line4": "ДВЕРІ ЗАЧИНЕНІ", "accent": "red"}
```

Sensor widget (with `mdi:` icon alias and dark theme):
```json
{"layout": "sensor", "icon": "mdi:thermometer", "line1": "23.4°C", "line2": "ГОСТИНАЯ", "line3": "ВЛАЖНОСТЬ: 48%", "accent": "normal", "invert": false}
```

Alert banner with LED blink:
```json
{"layout": "alert", "icon": "door_open", "line1": "ВНИМАНИЕ", "line2": "ВХОДНАЯ ДВЕРЬ", "line3": "ОТКРЫТА 10 МИН", "accent": "red", "notify_led": "red"}
```

On-device QR code (Home Assistant or project URL):
```json
{"layout": "qr", "line1": "https://github.com/steanlab/ZBee154", "line2": "ZBEE154 QR", "accent": "normal"}
```

Sparkline chart:
```json
{"layout": "chart", "line1": "ТЕМПЕРАТУРА", "line2": "24.1°C", "line3": "24H HISTORY", "line4": [20, 24, 30, 42, 58, 75, 80, 62, 48, 40, 55, 70], "accent": "yellow"}
```

Display rotation (`0`, `90`, `180`, `270`):
```json
{"rotation": "90"}
```

### Built-in Icons (`0` to `24`)

`none`, `thermometer`, `humidity`, `door_open`, `door_closed`, `window_open`, `lock`, `unlock`, `sun`, `cloud`, `rain`, `snow`, `trash`, `washer`, `water_drop`, `flame`, `wifi`, `battery_low`, `alert`, `check`, `cross`, `bell`, `lightbulb`, `plug`, `home`.

## Not yet done

Chip temperature reporting is omitted because no calibrated reading function exists in this SDK (only a raw, uncalibrated ADC channel), so the Temperature Measurement cluster is left out rather than publishing a fabricated number. Panel controller temperature is reported diagnostically via `panel_temp` and `panel_temp_raw`. Live verification of the updated ZHA quirk for v0.3.0+ attributes (`layout`, `icon`, `invert`, `rotation`, `panel_status`, `panel_temp_raw`, `refresh_seq`) is also pending.

## Requesting support for another square ESL tag

ZBee154 focuses strictly on **square `200x200` e-paper tags (`1.54"` or `1.60"`)** built on the **Telink `TLSR8359` / `TLSR8258` (or Hanshow `HS9118`)** SoC with 512 KB flash and 64 KB SRAM (BW, BWR, BWY, or BWRY). For `2.13"` (`250x122`) Hanshow Stellar tags see **[ZBee213](https://github.com/steanlab/ZBee213)**, and for `4.37"` (`516x368`) Nebular Pro-437Q-N tags see **[ZBEE437](https://github.com/steanlab/ZBEE437)**. Other rectangular sizes (`2.66"`, `2.9"`, `4.2"`) and non-Telink tags (`SoluM EFR32`, `ZBS243`, `nRF52`, `TI CC26xx`) are outside the scope of this project.

Because I do not own every regional model or hardware batch, adding a new `200x200` `TLSR8359` tag requires providing four details before opening a GitHub Issue. First, confirm the exact model printed on the case/back, the panel colour type (BW, BWR, BWY, or BWRY), and attach a clear photo of the PCB showing the main IC (`TLSR8359`, `TLSR8258`, or `HS9118`) and test pads. Second, verify whether `ATC_BLE_OEPL` or `ATC_TLSR_Paper` flashes and refreshes the display on your tag and note which Device Type preset worked. Third, open `ATC_BLE_OEPL_Image_Upload.html` in Chrome or Edge over BLE, open **HW Config -> Read Current Config**, and paste all fields (`Controller`, `Width/Height`, `Colors`, `Invert` flags, EPD `RESET/DC/BUSY/CS/CLK/MOSI/ENABLE/ENABLE1`, `LED R/G/B`, `NFC SDA/SCL/CS/IRQ`, and `ADC Pin`). Fourth, confirm you have a wired programmer (such as the RP2040 bridge in [`docs/FLASHING.md`](docs/FLASHING.md) or a 3.3 V USB-UART adapter) to test a `.bin` build and report back on pairing, refresh, LEDs, NFC tap, and battery readout.

If you have already backed up the full 512 KB stock SPI flash (for example using `readback.py` from `hanshow-rp2040-programmer` or `TLSRPGM`), attaching it as a `.zip` alongside the flash JEDEC ID greatly speeds up verifying EPD init commands, LUTs, scan direction, and upper-flash factory layout.

## ZBee Firmware Family

| Project | Display Size | Target Hardware |
| :--- | :--- | :--- |
| **[ZBee154](https://github.com/steanlab/ZBee154)** | `1.54" / 1.60"` (`200x200`) | Hanshow Nebular 154 / 154R-N, Stellar Pro-154R-N, Polaris Pro-160SQ-NP |
| **[ZBee213](https://github.com/steanlab/ZBee213)** | `2.13"` (`250x122` BWR) | Hanshow Stellar Pro-213R-N-E4LW, Stellar-M3N-E31HA (`JD79656`, `SSD1680`, `UC`) |
| **[ZBEE437](https://github.com/steanlab/ZBEE437)** | `4.37"` (`516x368` BWRY) | Hanshow Nebular Pro-437Q-N (`TLSR8258`) |

## Repository

| Path | What |
| :--- | :--- |
| [`docs/HARDWARE.md`](docs/HARDWARE.md) | Pins, chip facts, and hardware notes |
| [`docs/PROTOCOL.md`](docs/PROTOCOL.md) | Custom `0xFC00` cluster, layouts, icons, attributes, and OTA image types |
| [`docs/FLASHING.md`](docs/FLASHING.md) | Bidirectional RP2040 flashing guide (`hanshow-rp2040-programmer` + `flash_zbee.py`) |
| [`docs/RECOVERY.md`](docs/RECOVERY.md) | Locked flash recovery and Pico (`unlock_wipe.py`) unbrick guide |
| [`tools/flash_zbee.py`](tools/flash_zbee.py) | Python flasher with `0xAB` wake, `SR1+SR2` unlock, and SHA-256 verification |
| [`tools/unlock_wipe.py`](tools/unlock_wipe.py) | Raspberry Pi Pico MicroPython unbrick and flash-unlock fallback script |
| [`firmware/`](firmware/README.md) | Flashing instructions and `prebuilt/` `.bin` / `.zigbee` binaries with `SHA256SUMS.txt` |
| [`z2m/`](z2m/README.md) | Zigbee2MQTT external converter (`zbee154.mjs`) |
| [`zha/`](zha/README.md) | ZHA custom quirk (`quirk_zbee154.py`) |
| [`ha/`](ha/) | Home Assistant Blueprints (`zbee154_sensor.yaml`, `zbee154_alert.yaml`, `zbee154_nfc_actions.yaml`) |
| [`ota_index.json`](ota_index.json) | Zigbee2MQTT custom OTA index |

## Press & Media

| Publication / Platform | Article / Page | Date |
|---|---|---|
| **MechaNoticias** | [ZBee154 convierte etiquetas de precio e-paper en pantallas Zigbee](https://noticias.mechatronicstore.cl/robotica/zbee154-convierte-etiquetas-de-precio-e-paper-en-pantallas-zigbee) | Dec 2026 |
| **koennig.de** | [ZBee154: Alte Preisschilder als Zigbee-Anzeige – mit Grenzen](https://koennig.de/zbee154-alte-preisschilder-als-zigbee-anzeige-mit-grenzen/) | Dec 2026 |

## Credits and licence

MIT licence, see [`LICENSE`](LICENSE). Firmware builds on pvvx's [ZigbeeTLc](https://github.com/pvvx/ZigbeeTLc). Hardware notes originate from [badge154](https://github.com/steanlab/badge154) (same author). Third-party licences and provenance: [`NOTICE.md`](NOTICE.md).

Project write-up and build log: [Hackaday.io](https://hackaday.io/project/207483-zbee154).
