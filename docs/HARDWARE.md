# Hardware notes: ZBee154 (Zigbee firmware for Hanshow 1.54" / 1.60" TLSR8359 tags)

Hardware specifications for the Hanshow 1.54" and 1.60" TLSR8359 tag family supported by ZBee154. Every statement carries one of four verification levels, following the convention of [badge154-src/docs/HARDWARE.md](https://github.com/steanlab/badge154-src/blob/main/docs/HARDWARE.md):

- **verified (badge154)**: seen working on a real tag under the BLE firmware in that project; carried over unchanged (same pin, same signal sense),
- **verified (ZBee154 build)**: confirmed by building and linking against the pvvx/ZigbeeTLc SDK,
- **verified (ZBee154 tag)**: confirmed on a real tag running this firmware,
- **unknown / not yet tried**: neither.

**Supported lineups:**
- **Nebular 154 BWRY** (`Nebular-154Q-N`, `Nebular-Plus-154Q-N`, `Nebular-Pro-154Q-N` — `BOARD_ZBEE154 = 64`) — `verified (ZBee154 tag)`
- **Stellar Pro-154R-N-E4HW** (`BOARD_STELLAR_PRO_154R = 65`) — `verified (ZBee154 tag)`
- **Polaris Pro-160SQ-NP** (`BOARD_POLARIS_PRO_160SQ = 66`) — `verified (ZBee154 tag)`
- **Nebular 154R-N BWR** (`BOARD_NEBULAR_154R = 67`, OEPL Type 18 `154 HS BWR H SSD`) — `verified (ZBee154 build)` (live ZBee154 tag check pending; pinout verified via ATC HW Config / OEPL)

## Quick facts

| | |
|---|---|
| SoC | Telink TLSR8359 (TLSR8258 family, 24 MHz XTAL, 512 KB internal SPI flash). Verified (badge154 / ZBee154 tag) |
| RAM | 64 KB SRAM. Deep-sleep retention keeps only the lower 32 KB. This build uses ~23 KB of it (verified (ZBee154 build): `TlsrMemInfo.py`'s own report, no overflow warning) |
| Panel (Nebular 154 BWRY) | 1.54", 200x200, four colours (black, white, yellow, red), "JD"-family controller, full refresh about 25 s. Verified (badge154 / ZBee154 tag) |
| Panel (Stellar Pro-154R-N-E4HW) | 1.54", 200x200, three colours (black, white, red), SSD1681 / 200-px SSD1680-compatible controller (`0x44 = 0x18`), BUSY active-high. Verified (ZBee154 tag) |
| Panel (Nebular 154R-N BWR) | 1.54", 200x200, three colours (black, white, red), SSD1675/SSD1680/SSD1681-family controller, BUSY active-high (note: original SSD1675 silicon without `0x18`/`0x1B` internal temp commands is unverified). Pinout verified via OEPL / Type 18 |
| Panel (Polaris Pro-160SQ-NP) | 1.60" square (`183 DPI`), 200x200, four colours (black, white, yellow, red), "JD"-family controller, BUSY active-low, full refresh about 25 s. Verified (ZBee154 tag) |
| NFC | FM11NT083V on I2C (`0xAE` 8-bit / `0x57` 7-bit). Tap detection verified (ZBee154 tag) |
| LED | One RGB LED, three pins, active low. Verified (badge154 / ZBee154 tag) |
| Battery | SoC VBAT mode on PB3, read by this SDK's own `battery.c`, fed straight into the standard Power Configuration cluster. Verified (ZBee154 build / ZBee154 tag) |
| Toolchain | Telink `tc32` GCC 4.5.1, vendored inside the pvvx/ZigbeeTLc repository as a zip, extracted by `make install` |
| Watchdog | SDK's own hardware watchdog (`MODULE_WATCHDOG_ENABLE`), on, 3000 ms interval (`APP_WD_INTERVAL_MS`, ZBee154-specific -- every other board keeps the stock 600 ms, sized up here because an ordinary panel write can legitimately block for close to 1.5 s), cleared every main-loop iteration |
| Panel refresh timeout | A refresh (`EPD_ZBee154_tick()`) that runs past 45 s self-recovers: the panel is powered off and the driver returns to idle rather than waiting on the BUSY pin forever, and a per-boot counter (`g_epd_zbee154_timeouts`, 0–255) is exposed read-only as attribute `0x0005` |

## Pins

### Hanshow Nebular 154 BWRY (`BOARD_ZBEE154 = 64`) & Polaris Pro-160SQ-NP (`BOARD_POLARIS_PRO_160SQ = 66`)
Applies to **Nebular-154Q-N**, **Nebular-Plus-154Q-N**, **Nebular-Pro-154Q-N** (BWRY, `IMAGE_TYPE = 0x8154`) and **Polaris Pro-160SQ-NP** (1.60" 200x200 BWRY, `IMAGE_TYPE = 0x8156`). Verified (ZBee154 tag).

> **Developer note:** Polaris Pro-160SQ-NP shares the exact same SoC, pinout, BUSY/ENABLE polarity, LED pins, NFC wiring, and VBAT ADC channel as Nebular 154 BWRY. See the Polaris Pro-160SQ-NP reference section below for flash layout, pixel format, and EPD command sequence details.

| Function | Pin | Notes |
|---|---|---|
| Panel RESET | PD4 | Active-low reset pulse |
| Panel DC | PB7 | `0` = command, `1` = data |
| Panel BUSY | PA1 | **Active-low**: `1` = idle, `0` = busy. Keep pulled down / input disabled while panel VCC is off to avoid ~3 µA ESD leakage |
| Panel CS | PD2 | Active-low, pulsed low for every single byte (command or data) |
| Panel CLK | PD7 | Software SPI (bit-banged Mode 0), MSB first |
| Panel MOSI | PB6 | Bidirectional: also switched to input for the 2-byte temperature read after command `0x40` |
| Panel power ENABLE | PB5 | **Active-low**: driven `0` = panel powered. Input + 1 MΩ pull-up when off |
| LED red / green / blue | PB4 / PD3 / PA7 | Active-low. Only PB4 and PD3 have hardware PWM; PA7 is shared with `SWS` |
| Battery ADC | PB3 | SoC VBAT mode (`SHL_ADC_VBAT = B3P` in this SDK's `ADC_InputPchTypeDef` enum) |
| NFC SDA / SCL | PC0 / PC1 | Hardware I2C (`I2C_GPIO_GROUP_C0C1`, 400 kHz) |
| NFC CS | PC6 | Low during I2C access, high otherwise |
| NFC IRQ | PC4 | Idles high, active-low on RF/field event |

### Hanshow Stellar Pro-154R-N-E4HW (`BOARD_STELLAR_PRO_154R = 65`) & Nebular 154R-N (`BOARD_NEBULAR_154R = 67`)
`IMAGE_TYPE = 0x8155` (Stellar Pro-154R-N-E4HW) and `IMAGE_TYPE = 0x8157` (Nebular 154R-N BWR, Type 18 `154 HS BWR H SSD`). Both share the exact same pinout:

| Function | Pin | Notes |
|---|---|---|
| Panel RESET | PD4 | Active-low reset pulse |
| Panel DC | PD7 | `0` = command, `1` = data |
| Panel BUSY | PA1 | **Active-high** for SSD1675/1680/1681: `1` = busy, `0` = idle |
| Panel CS | PB4 | Active-low |
| Panel CLK | PB5 | Software SPI (bit-banged Mode 0), MSB first |
| Panel MOSI | PB6 | Also switched to input for temperature read after command `0x1B` |
| Panel power ENABLE | PC5 | Driven `0` = panel powered (**active-low**). Input + 1 MΩ pull-up when off |
| Panel power ENABLE1 | PB7 | Driven `1` = panel powered (**active-high**). Input + 100 kΩ pull-down when off |
| LED red / green / blue | PD2 / PD3 / PA7 | Active-low |
| Battery ADC | PB3 | SoC VBAT mode (`SHL_ADC_VBAT = B3P`) |
| NFC SDA / SCL | PC0 / PC1 | Hardware I2C (`I2C_GPIO_GROUP_C0C1`, 400 kHz) |
| NFC CS | PC6 | Low during I2C access, high otherwise |
| NFC IRQ | PC4 | Idles high, active-low on an event |

No physical button exists on these tags. `BUTTON1` is defined to an unused pin (PA0) purely because this SDK's shared `app_ui.c`/`app_main.c` call `keys_init()`/`task_keys()` unconditionally for every board. See `firmware/src/board_zbee154.h` for the reasoning. NFC tap is the real "button" (see Protocol doc).

---

## Polaris Pro-160SQ-NP Hardware & Bring-Up Reference

Complete hardware specification for implementing standalone firmware for **Hanshow Polaris Pro-160SQ-NP**:

- **SPI Flash Layout & Protection (512 KB, `0x000000`–`0x07FFFF`)**:
  - `0x000000`–`0x033FFF`: Primary firmware slot (`208 KB`; TLSR8359 Boot ROM scans for `KNLT` at `0x00000`, `0x20000`, `0x40000`).
  - `0x034000`–`0x03FFFF`: Zigbee `NV_1`.
  - `0x040000`–`0x075FFF`: Zigbee OTA staging (`0x040000+`).
  - `0x076000`–`0x077FFF`: Zigbee MAC / `F_Cfg`.
  - `0x07A000`–`0x07BFFF`: `NV_MODULE_APP` (saved ZBee154 panel state).
  - `0x07E000`–`0x07FFFF`: Factory panel configuration & calibration — preserve this region and **never** run full chip erase (`0x60`).
  - `0x078000`–`0x07FFFF`: Factory calibration, panel configuration (`0x07E000`), and RF crystal trim (`0x07F000`) — preserve this region and **never** run full chip erase (`0x60`).
  - **Flash lock / flashing behaviour**: Units ship with SPI flash chips (such as `0xEB6013`) that can stay in Deep Power-Down on reset/halt and have 16-bit `SR1+SR2` (`0x407C`, `CMP` + `BP`) write protection enabled. Programmers must issue `0xAB` (Release from Deep Power-Down), clear both SR1 (`0x01`) and SR2 (`0x31` / 16-bit `0x01 0x00 0x00`), and verify status readback (`(sr & 0x407C) == 0`). See `RECOVERY.md`.
- **EPD Controller & Pixel Format**:
  - Display: 1.60" square (`183 DPI`), `200 × 200` pixels, "JD"-family 4-colour BWRY controller, Mode 0 software SPI (`CPOL=0, CPHA=0`, MSB first), `CS` (`PD2`) pulsed per byte.
  - Pixel encoding (command `0x10`, `50` bytes/row × `200` rows = `10,000` bytes, 4 pixels/byte, MSB-left):
    - `0b00` = Black, `0b01` = White, `0b10` = Yellow, `0b11` = Red.
  - Init / Refresh / Sleep sequence:
    1. Power on: `EPD_ENABLE` (`PB5`) = `0`, `EPD_RESET` (`PD4`) = `0` for 20 ms -> `1` for 60 ms -> wait `BUSY` (`PA1`) == `1` (max 400 ms).
    2. Init registers: `0x00 (0x0F, 0x29)`, `0x01 (0x07, 0x00, 0x22, 0x78, 0x0A, 0x22)`, `0x03 (0x10, 0x54, 0x44)`, `0x06 (0xC0, 0xC0, 0xC0)`, `0x41 (0x00)`, `0x50 (0x37)`, `0x60 (0x02, 0x02)`, `0xE7 (0x1C)`, `0xE3 (0x22)`, `0xE9 (0x01)`, `0x41 (0x00)`. *(Note: bit 3 `SHL` in `0x00` selects horizontal scan direction, `0x0F` vs `0x07` depending on panel glass batch).*
    3. Temperature read: send `0x40`, wait `BUSY == 1`, switch `MOSI` (`PB6`) to input, read 2 bytes `(b0 << 8) | b1`.
    4. Vendor trim: `0xFF (0xA5)`, `0xEF (0x03, 0x44, 0x07, 0x32, 0x07, 0x16, 0x09, 0x33)`, `0xDC (0x01)`, `0xDD (0x06)`, `0xDE (0x70)`, `0xE8 (0x00)`, `0xDA (0x00)`, `0xFF (0xE3)`.
    5. Resolution & window: `0x61 (0x00, 0xC8, 0x00, 0xC8)`, `0x65 (0x00, 0x00, 0x00, 0x00)`.
    6. Booster power-on: `0x04`, wait `BUSY == 1`.
    7. Pixel RAM: `0x10` followed by 10,000 bytes.
    8. Display update: `0x12 (0x00)`, keep `PB5` low and wait `BUSY == 1` (~25 s; timeout 45 s).
    9. Power-off & deep sleep: `0x02 (0x00)`, wait `BUSY == 1`, `0x07 (0xA5)`, drive SPI/reset/DC/CS low, float `PB5` (`EPD_ENABLE`) to input with pull-up, disable `PA1` input with pull-down.
- **NFC (`FM11NT083V`)**:
  - 8-bit I2C ID `0xAE` (7-bit `0x57`), `PC0` SDA / `PC1` SCL at 400 kHz, `PC6` CS (pull low 500 µs before I2C transfer, release high after), `PC4` IRQ (active-low).
  - Config register `0x03B5` (`0xA0` for field/RF IRQ wake); event/status registers `0xFFF7`, `0xFFF8`, `0xFFF9`, `0xFFF3` (read to clear `NFC_IRQ` before entering deep sleep).
- **LED & SWire Sharing (`PA7`)**:
  - `PA7` (`LED_BLUE`, active-low) is shared with `SWS`. Keep `PA7` in `AS_SWIRE` with 1 MΩ pull-up during idle/deep-sleep and boot; switch to `AS_GPIO` output only while driving blue LED flashes, then restore `AS_SWIRE`. Disconnect `SWS` before battery operation or insert a 470–1000 Ω series resistor on `TXD -> SWS` during bench testing.

---

## What is different from badge154 (the BLE firmware)

- **SDK and HAL**: badge154 is built against the Telink BLE SDK (`ble_cfg.h`, `gpio_write`/`gpio_read` of that SDK). ZBee154 is built against pvvx/ZigbeeTLc, a different SDK with its own HAL of the same name (`gpio_write`/`gpio_read`) but a different timebase helper (`clock_time()` + `CLOCK_16M_SYS_TIMER_CLK_1MS` instead of badge154's `get_time()`). The panel driver, NFC driver and LED driver here are re-implementations against this HAL, not a straight port of badge154's `.c` files, even though the hardware-level sequences are the same ones badge154 verified.
- **No slideshow, no flash-stored images, no Bluetooth protocol.** The panel shows layouts and text written by the Zigbee coordinator (Home Assistant, zigbee2mqtt, ...) through the custom cluster described in `PROTOCOL.md`, not a slide uploaded over BLE.
- **Standard clusters do the rest.** Battery, identify and OTA use this SDK's existing standard ZCL clusters.
- **Temperature Measurement cluster: not implemented.** This SDK has no calibrated chip-temperature reading function, only a raw ADC channel (`tempsensor_p`/`tempsensor_n`). Rather than publish an uncalibrated number as a real measurement, this is left out; panel controller temperature is exposed diagnostically in `0xFC00` (`panel_temp_raw`).
- **NFC tap action (`v0.3.6+`).** When `factory-new`, a tap flashes **yellow** twice and restarts Zigbee pairing (`sensorDevice_bdbNetworkSteerStart`). When paired, taps `1–2` flash **green** twice and send `Toggle` (`0x0006`) + 30 s fast-poll (or `app_rejoinNow()` if disconnected); taps `3–4` within 25 s warn **yellow**; the **5th tap** flashes **red** (`400 ms`), resets Zigbee and panel NV (`tl_bdbReset2FN()` + `nv_resetModule(NV_MODULE_APP)`), and reboots to `Waiting...`.