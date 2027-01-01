# Protocol: ZBee154 on Zigbee

ZBee154 is a Zigbee 3.0 Sleepy End Device. Standard clusters handle device management, battery, OTA, and NFC tap events: Basic, Power Configuration (battery voltage & percentage), Identify (green pulse-blink), Scenes, Poll Control, Diagnostics, OTA (ZCL OTA Upgrade cluster), and an outgoing **On/Off client cluster (`0x0006`)** in `outClusterList` for NFC taps.

Display layouts, icons, QR/chart rendering, LED alerts, and diagnostics live in custom cluster `0xFC00`.

## Endpoint, OTA image types, and clusters

- Endpoint: `1` (`src/app_EpCfg.c`).
- Custom panel cluster ID: `0xFC00` (server).
- Manufacturer code: none (`MANUFACTURER_CODE_NONE` / `0xFFFF`).
- Outgoing NFC tap trigger: standard **On/Off (`0x0006`) client cluster** (`zcl_onOff_toggleCmd` via binding table).
- OTA `IMAGE_TYPE` (`modelId`: `"ZBee154"`, `manufacturerName`: `"steanlab"`):
  - `0x8154`: Hanshow Nebular 154 BWRY (`BOARD_ZBEE154`)
  - `0x8155`: Hanshow Stellar Pro-154R-N-E4HW BWR (`BOARD_STELLAR_PRO_154R`)
  - `0x8156`: Hanshow Polaris Pro-160SQ-NP BWRY (`BOARD_POLARIS_PRO_160SQ`)
  - `0x8157`: Hanshow Nebular 154R-N BWR (`BOARD_NEBULAR_154R`)

## Cluster `0xFC00` attributes

| Attribute ID | Name | Type | Access | Range / details |
|---|---|---|---|---|
| `0x0000` | Line 1 | `CHAR_STR` (`0x42`) | R / W | Up to 36 rendered chars with word-wrap in text layouts (or up to 106-byte QR payload in `qr` layout; 256-byte buffer) |
| `0x0001` | Line 2 | `CHAR_STR` (`0x42`) | R / W | Up to 36 rendered chars with word-wrap (Title in `sensor`, Big Value in `chart`, Caption in `qr`) |
| `0x0002` | Line 3 | `CHAR_STR` (`0x42`) | R / W | Up to 36 rendered chars with word-wrap (Subtitle) |
| `0x0003` | Line 4 | `CHAR_STR` (`0x42`) | R / W | Up to 36 rendered chars with word-wrap (or up to 44 ASCII-encoded chart points `char(32 + 0..92)` in `chart` layout) |
| `0x0004` | Accent | `UINT8` (`0x20`) | R / W | `0` normal / `1` yellow / `2` red (on 3-colour BWR panels such as Stellar Pro-154R and Nebular 154R-N, `yellow` falls back to `red`) |
| `0x0005` | Panel timeouts | `UINT8` (`0x20`) | R, Reportable | `0`–`255`. BUSY waits that timed out (`> 45 s` refresh or `> 400 ms` init). `0` on a healthy panel |
| `0x0006` | Notify LED | `UINT8` (`0x20`) | R / W | `0` off / `1` red / `2` green / `3` blue / `4` yellow (5 s pulse-blink, 60 ms/440 ms, resets to `0` on start) |
| `0x0007` | Panel temp raw | `UINT16` (`0x21`) | R, Reportable | Raw 16-bit signed panel controller temp (`CMD 0x40` / `0x1B`, `(b0 << 8) \| b1`; divide signed int16 by `256.0` for `°C`, e.g. `0x1800` / `6144` = `24.0 °C`) |
| `0x0008` | Invert | `BOOLEAN` (`0x10`) | R / W | `0` white background / `1` black background (dark theme) |
| `0x0009` | Icon | `UINT16` (`0x21`) | R / W | `0` none, `1`–`32` built-in 16×16 pixel-art icons (rendered 2× as 32×32) |
| `0x000A` | Layout | `UINT8` (`0x20`) | R / W | `0` classic, `1` sensor, `2` alert, `3` qr, `4` chart, `5` custom (`ZBS1`) |
| `0x000B` | Refresh seq | `UINT16` (`0x21`) | R, Reportable | Increments on every completed e-paper refresh (confirms physical display update) |
| `0x000C` | Panel status | `UINT8` (`0x20`) | R, Reportable | `0` ok, `1` refreshing, `2` low_battery_skip, `3` busy_timeout, `4` qr_error, `5` img_error |
| `0x000D` | Rotation | `UINT8` (`0x20`) | R / W | `0` = 0°, `1` = 90° CW, `2` = 180°, `3` = 270° CW |
| `0xFFFD` | Cluster Revision | `UINT16` (`0x21`) | R | Standard ZCL global attribute |

### Layouts (`0x000A`)

- **`0` (`classic`)**: 4 lines (`line1`–`line4`, up to 36 chars/line with automatic word-wrap).
- **`1` (`sensor`)**: top `32×32` `icon` + `line2` title, divider, large `line1` value (31 px bold digits/units), `line3` & `line4` subtitles.
- **`2` (`alert`)**: top coloured banner (`accent`) with `icon` + `line1` header, body text in `line2`–`line4`.
- **`3` (`qr`)**: auto-generated QR code (Versions 1–5 EC-L, up to 106 UTF-8/ASCII bytes from `line1`) inside a white quiet zone + `line2` caption below.
- **`4` (`chart`)**: single-line `line1` title, `line2` large current value, bar/sparkline plot from `line4` (1–44 points), single-line `line3` footer.
- **`5` (`custom` / `ZBS1`)**: 1 to 4 sensor cards with icons, titles, current/min/max values, and up to 48-hour sparklines delivered via `custom_image` (`0x10..0x13`).

### Compact Scene Format: `ZBS1` (`0x10..0x13`, Retention RAM `<= 512` B)

`ZBee154` implements a lightweight `ZBS1`-only `custom_image` receiver (without LZ4 bitmaps) using cluster commands `0x10` (`CMD_IMG_BEGIN`: `[totalLen:u32 LE][crc32:u32 LE][format:u8]`, `8..512` B), `0x11` (`CMD_IMG_DATA`, <= 44 B chunks with 15 s fast-poll and sleep lock), `0x12` (`CMD_IMG_END`), and `0x13` (`CMD_IMG_ABORT`):

    ZBS1,<count>,<hours>
    <icon_id>|<title>|<cur>|<min>|<max>|<spark>
    ...

- `count` (`1..4`), `hours` (`1..48`), `icon_id` (`0..32`), `spark` (`1..48` points: `0..9` = `0..9`, `A..V`/`a..v` = `10..31`, `.` = gap). Optional leading `\n`/`\r` before `ZBS1,` is tolerated for Z2M `26.146`/`26.147` compatibility.
- On `CMD_IMG_END`, firmware validates CRC32 + `ZBS1`, copies the `<= 512` B scene into deep-sleep retention RAM (`zbs1_ret`), switches `layout` to `5`, renders `1` card (`200x200` with 32×32 icon), `2` cards (`200x99` stacked), `3` cards, or `4` cards (`2x2` `99x99`) with all 4 rotations, `invert`, `accent`, and hash deduplication. `min`/`max` labels appear left of the sparkline when `gw >= 2 * spark_len` and `gh >= 2 * sm_h + 2`. Note: `ZBS1` is kept across deep sleep in retention RAM (not NV flash), so cold battery removal resets to the NV-saved text layout.

### Built-in Icons (`0x0009`)

`0: none`, `1: thermometer`, `2: humidity`, `3: door_open`, `4: door_closed`, `5: window_open`, `6: lock`, `7: unlock`, `8: sun`, `9: cloud`, `10: rain`, `11: snow`, `12: trash`, `13: washer`, `14: water_drop`, `15: flame`, `16: wifi`, `17: battery_low`, `18: alert`, `19: check`, `20: cross`, `21: bell`, `22: lightbulb`, `23: plug`, `24: home`, `25: battery_full`, `26: motion`, `27: garage`, `28: fan`, `29: air`, `30: moon`, `31: mail`, `32: energy`.

### Character Set (UTF-8)

All text layouts decode UTF-8 (`1–3` bytes per glyph) using proportional **DejaVu Sans** bitmap fonts (`13 px` regular, `14 px` bold, `34 px` bold digits; mixed case preserved):
- ASCII `0x20–0x7E`
- Russian, Ukrainian, Belarusian Cyrillic (`А–Я`, `а–я`, `Ёё`, `Ґґ`, `Єє`, `Іі`, `Її`, `Ўў`, `’`)
- Polish (`Ąą Ćć Ęę Łł Ńń Óó Śś Źź Żż`), Lithuanian (`Čč Ėė Įį Šš Ųų Ūū Žž`), and German/French basics (`Ää Öö Üü ß Éé Èè Àà Çç`)
- UI symbols: `° № ± × € £ ₴ ₽ ↑ ↓ ← → ✓ ✕ • « » – — …`
- Large value font (`34 px` bold, used in `sensor` `line1` and `chart` `line2`): `0-9 . , : - + / % ° C F V W A k h m ± $ € £ l x p H z d B` (inputs containing other characters fall back cleanly to `14 px` bold).

### Write behaviour, power safety & NV persistence

- Writing `0x0000`–`0x0004`, `0x0008`–`0x000A`, or `0x000D` triggers a **1-second debounce** (`panel_redraw_at`) before refreshing, coalescing multi-packet writes into one e-paper refresh.
- Before driving the panel charge pump (both on boot splash and ZCL updates), firmware checks `measured_battery.mv` (`PB3` VBAT ADC) and skips refresh if `< 2550 mV` (`panel_status = 2`) to prevent brownout bootloops.
- Panel state (`line1`–`line4` up to 108 UTF-8 bytes/line, `accent`, `invert`, `layout`, `rotation`, `icon`) is saved to NV flash (`NV_MAGIC = 0x5A35`) and restored on cold boot without forcing a redundant e-paper redraw.
- `PA7` (`LED_BLUE` / `SWS`) stays in `AS_SWIRE` mode with 1 MΩ pull-up during boot recovery (`500 ms`) and idle/sleep, switching to `AS_GPIO` only while blinking blue.
- Identical screen payloads are deduplicated via an FNV-1a content hash so redundant Home Assistant updates skip both NV flash writes and EPD refreshes.