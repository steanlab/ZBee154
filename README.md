# ZBee154

Zigbee 3.0 End Device firmware for the **Hanshow Nebular 154** e-paper tag (1.54", 200x200, black/white/yellow/red, Telink TLSR8359) - a Zigbee port of [badge154](https://github.com/steanlab/badge154).

> **Build verified; real-tag Zigbee pairing pending.** NFC tap detection and wired flashing have been confirmed on real hardware on an earlier build; coordinator pairing, Home Assistant (ZHA / zigbee2mqtt) integration, e-paper text updates, `On/Off` tap reporting, and `notify_led` blinking have not been tested on a live Zigbee network yet.
>
> Use at your own risk, no warranty. Unofficial: not affiliated with Hanshow, Telink, the Zigbee Alliance / Connectivity Standards Alliance, Home Assistant or Koenkk/zigbee2mqtt.

## What it does (v0.2.8+)

- **Standard Zigbee 3.0 End Device**: Power Configuration (battery voltage & percentage), Identify (green LED blink), Poll Control (`sendWhen: 'active'` queue support), OTA Upgrade (`.zigbee`), and outgoing `On/Off` `Toggle` (`0x0006`) on NFC tap.
- **200×200 four-colour BWRY e-paper (`0xFC00`)** with 5 built-in layouts (`classic`, `sensor`, `alert`, `qr`, `chart`), dark mode (`invert`), and `normal`/`yellow`/`red` accents.
- **Multi-language UTF-8 font (`5×9`)**: English, Russian, Ukrainian (`Ґ Є І Ї`), Belarusian (`Ў`), Polish (`Ą Ć Ę Ł Ń Ó Ś Ź Ż`), Lithuanian (`Č Ė Į Š Ų Ū Ž`), plus UI symbols (`° № ± € £ ₴ ↑ ↓ ← → ✓ ✕ • « »`).
- **24 built-in pixel-art icons** (thermometer, humidity, doors/windows, locks, weather, trash, washer, Wi-Fi, alerts, etc.) and **on-device QR code generator** (Versions 1–5 EC-L, up to 106 bytes — no bitmap transfers needed).
- **NV flash persistence & power safety**: saves display state across battery swaps, enforces `< 2450 mV` brownout protection before EPD refreshes, and reports `panel_timeouts`, `panel_temp`, and `refresh_seq` after refreshes.
- **UART/SWire-friendly recovery**: keeps `PA7` (`LED_BLUE` / `SWS`) in `AS_SWIRE` mode during boot recovery and idle/sleep so wired re-flashing stays accessible.

### zigbee2mqtt examples (`zigbee2mqtt/<friendly_name>/set`)

Classic 4-line text (UTF-8):
```json
{"layout": "classic", "line1": "№ 14 ПРИХОЖАЯ", "line2": "ŚMIECI: JUTRO", "line3": "ŠILUMA: 22.5°C", "line4": "ДВЕРІ ЗАЧИНЕНІ", "accent": "red"}
```

Sensor widget:
```json
{"layout": "sensor", "icon": "thermometer", "line1": "23.4°C", "line2": "ГОСТИНАЯ", "line3": "ВЛАЖНОСТЬ: 48%", "accent": "normal", "invert": false}
```

Alert banner:
```json
{"layout": "alert", "icon": "door_open", "line1": "ВНИМАНИЕ", "line2": "ВХОДНАЯ ДВЕРЬ", "line3": "ОТКРЫТА 10 МИН", "accent": "red"}
```

On-device QR code (Wi-Fi / Home Assistant URL):
```json
{"layout": "qr", "line1": "WIFI:T:WPA;S:GuestNet;P:Secret123;;", "line2": "GUEST WI-FI", "accent": "normal"}
```

Sparkline chart:
```json
{"layout": "chart", "line1": "ТЕМПЕРАТУРА", "line2": "24.1°C", "line3": "24H HISTORY", "line4": [20, 24, 30, 42, 58, 75, 80, 62, 48, 40, 55, 70], "accent": "yellow"}
```

## Quick start

1. Download **`ZBee154-v0.2.7.bin`** from [Releases](../../releases) (or from [`firmware/prebuilt/`](firmware/prebuilt/)). For subsequent over-the-air updates after the initial wired flash, use the **`.zigbee`** file.
2. **Back up the stock flash** before writing anything, then flash `.bin` over a USB-UART adapter (`SWS` -> `TXD`, `NRST` -> `DTR`, `GND`, and `3.3 V` only if the battery is out). See [`firmware/README.md`](firmware/README.md) for wiring and flashing tools.
> **Flashing back to another firmware or unbricking?**
> If a web-flasher reports success but the tag still boots old firmware, the tag is entering deep sleep before SWS connects, or Flash SR2 protection is locked. See the **[Raspberry Pi Pico Recovery Guide](docs/RECOVERY.md)** to deterministically unlock and erase both boot slots.
3. Pair the tag with your Zigbee coordinator.
4. Install [`zha/quirk_zbee154.py`](zha/quirk_zbee154.py) (ZHA) or [`z2m/zbee154.mjs`](z2m/zbee154.mjs) (zigbee2mqtt) to set panel lines, accent colour, LED alerts, and bind NFC `toggle` actions.

## Not yet done

- **Chip temperature reporting**: no calibrated reading function exists in this SDK, so the Temperature Measurement cluster is intentionally left out rather than publishing an uncalibrated number.
- **Persistence across battery removal**: panel lines and accent are kept across deep-sleep cycles in retention RAM, but reset to the boot splash (`ZBEE154` / `WAITING...`) on a full power loss or reset (NV flash persistence is not implemented yet).
- **Live Zigbee / Home Assistant verification**: pairing with a coordinator and testing the updated firmware with ZHA and zigbee2mqtt on real hardware.

## Repository

| Path | What |
|---|---|
| [`firmware/`](firmware/README.md) | flashing instructions and [`prebuilt/`](firmware/prebuilt/) binaries (`.bin`, `.zigbee`) with SHA-256 checksums |
| [`zha/`](zha/README.md) | Home Assistant ZHA custom quirk ([`quirk_zbee154.py`](zha/quirk_zbee154.py)) for cluster `0xFC00` |
| [`z2m/`](z2m/README.md) | zigbee2mqtt external converter ([`zbee154.mjs`](z2m/zbee154.mjs)) for cluster `0xFC00`, battery, OTA, and NFC `toggle` |
| [`LICENSE`](LICENSE) | MIT licence |
| [`NOTICE.md`](NOTICE.md) | third-party licences and provenance |
| [`docs/RECOVERY.md`](docs/RECOVERY.md) | Raspberry Pi Pico (RP2040) unbrick & Flash unlock guide |
