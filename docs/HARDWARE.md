# Hardware notes: ZBee154 (Zigbee firmware for Hanshow 1.54" TLSR8359 tags)

Everything below the same tag family that badge154-src (BLE firmware, same author) already found out and verified on real hardware, restated here for the Zigbee SDK's own macro and driver style. Every statement carries one of three levels, same convention as [badge154-src/docs/HARDWARE.md](https://github.com/steanlab/badge154-src/blob/main/docs/HARDWARE.md):

- **verified (badge154)**: seen working on a real tag, under the BLE firmware, in that project. Carried over here unchanged (same pin, same signal sense) but **not independently re-verified under this Zigbee firmware**,
- **verified (ZBee154 build)**: confirmed here, but only by building and linking this source against the pvvx/ZigbeeTLc SDK (twice, from two independent fresh clones) -- not by running on a tag,
- **verified (ZBee154 tag)**: confirmed on a real tag running this firmware,
- **unknown / not yet tried**: neither.

**Nebular 154 BWRY (`Nebular-154R-N`, `Nebular-Plus-154Q-N`, `Nebular-Pro-154Q-N`) is flashed and verified on real hardware.** Stellar Pro-154R-N-E4HW (`BOARD_STELLAR_PRO_154R`) pinout and SSD1680 init sequence were extracted from a stock firmware dump; live hardware verification is pending.

## Quick facts

| | |
|---|---|
| SoC | Telink TLSR8359 (TLSR8258 family). Verified (badge154) |
| RAM | 64 KB SRAM. Deep-sleep retention keeps only the lower 32 KB. This build uses 22904 bytes of it (verified (ZBee154 build): `TlsrMemInfo.py`'s own report, no overflow warning) |
| Panel (Nebular 154 BWRY) | 1.54", 200x200, four colours (black, white, yellow, red), "JD"-family controller, full refresh about 25 s. Verified (badge154 / ZBee154 tag) |
| Panel (Stellar Pro-154R-N-E4HW) | 1.54", 200x200, three colours (black, white, red), SSD1680 controller, BUSY active-high. Extracted from stock dump; live verification pending |
| NFC | FM11NT083V on I2C. Tap detection verified (ZBee154 tag) |
| LED | one RGB LED, three pins, active low. Verified (badge154) |
| Battery | SoC VBAT mode on PB3, read by this SDK's own `battery.c`, fed straight into the standard Power Configuration cluster. Verified (ZBee154 build): confirmed by reading `battery.h`/`battery.c` directly |
| Toolchain | Telink `tc32` GCC 4.5.1, vendored inside the pvvx/ZigbeeTLc repository as a zip, extracted by `make install` |
| Watchdog | SDK's own hardware watchdog (`MODULE_WATCHDOG_ENABLE`), on, 3000 ms interval (`APP_WD_INTERVAL_MS`, ZBee154-specific -- every other board keeps the stock 600 ms, sized up here because an ordinary panel write can legitimately block for close to 1.5 s), cleared every main-loop iteration |
| Panel refresh timeout | A refresh (`EPD_ZBee154_tick()`) that runs past 45 s self-recovers: the panel is powered off and the driver returns to idle rather than waiting on the BUSY pin forever, and a per-boot counter (`g_epd_zbee154_timeouts`, 0–255) is exposed read-only as attribute `0x0005` |

## Pins

### Hanshow Nebular 154 BWRY (`BOARD_ZBEE154 = 64`)
Applies to **Nebular-154R-N**, **Nebular-Plus-154Q-N**, **Nebular-Pro-154Q-N** (BWRY). Verified (badge154 / ZBee154 tag) unless noted.

| Function | Pin | Notes |
|---|---|---|
| Panel RESET | PD4 | |
| Panel DC | PB7 | |
| Panel BUSY | PA1 | high = idle, low = busy |
| Panel CS | PD2 | pulsed low for every single byte, command or data |
| Panel CLK | PD7 | software SPI (bit-banged), MSB first |
| Panel MOSI | PB6 | also the input for the 2-byte read after command 0x40 |
| Panel power ENABLE | PB5 | driven low = panel powered. Input + 1 MΩ pull-up when off |
| LED red / green / blue | PB4 / PD3 / PA7 | active low. Only PB4 and PD3 have hardware PWM |
| Battery ADC | PB3 | SoC VBAT mode (`SHL_ADC_VBAT = B3P` in this SDK's `ADC_InputPchTypeDef` enum) |
| NFC SDA / SCL | PC0 / PC1 | I2C |
| NFC CS | PC6 | low during access, high otherwise |
| NFC IRQ | PC4 | idles high, low on an event |

### Hanshow Stellar Pro-154R-N-E4HW (`BOARD_STELLAR_PRO_154R = 65`)
Extracted from the stock firmware dump (`board_stellar_pro_154r.h`). Differs from Nebular in EPD SPI/power and LED pins:

| Function | Pin | Notes |
|---|---|---|
| Panel RESET | PD4 | |
| Panel DC | PD7 | |
| Panel BUSY | PA1 | high = busy, low = idle (active-high for SSD1680) |
| Panel CS | PB4 | |
| Panel CLK | PB5 | software SPI (bit-banged), MSB first |
| Panel MOSI | PB6 | also the input for temperature read after command 0x1B |
| Panel power ENABLE | PC5 | |
| LED red / green / blue | PB7 / PD3 / PA7 | active low |
| Battery ADC | PB3 | SoC VBAT mode (`SHL_ADC_VBAT = B3P`) |
| NFC SDA / SCL | PC0 / PC1 | I2C |
| NFC CS | PC6 | low during access, high otherwise |
| NFC IRQ | PC4 | idles high, low on an event |

No physical button exists on these tags. `BUTTON1` is defined to an unused pin (PA0) purely because this SDK's shared `app_ui.c`/`app_main.c` call `keys_init()`/`task_keys()` unconditionally for every board. See `firmware/src/board_zbee154.h` for the reasoning. NFC tap is the real "button" (see Protocol doc).

## What is different from badge154 (the BLE firmware)

- **SDK and HAL**: badge154 is built against the Telink BLE SDK (`ble_cfg.h`, `gpio_write`/`gpio_read` of that SDK). ZBee154 is built against pvvx/ZigbeeTLc, a different SDK with its own HAL of the same name (`gpio_write`/`gpio_read`) but a different timebase helper (`clock_time()` + `CLOCK_16M_SYS_TIMER_CLK_1MS` instead of badge154's `get_time()`). The panel driver, NFC driver and LED driver here are re-implementations against this HAL, not a straight port of badge154's `.c` files, even though the hardware-level command sequences are the same ones badge154 verified.
- **No slideshow, no flash-stored images, no Bluetooth protocol.** The panel shows layouts and text written by the Zigbee coordinator (Home Assistant, zigbee2mqtt, ...) through the custom cluster described in `PROTOCOL.md`, not a slide uploaded over BLE.
- **Standard clusters do the rest.** Battery, identify and OTA use this SDK's existing standard ZCL clusters.
- **Temperature Measurement cluster: not implemented.** This SDK has no calibrated chip-temperature reading function, only a raw ADC channel (`tempsensor_p`/`tempsensor_n`). Rather than publish an uncalibrated number as a real measurement, this is left out; panel controller temperature is exposed diagnostically in `0xFC00` (`panel_temp_raw`).
- **NFC tap action.** A tap (`nfc_zbee154_tap_take()`, polled from `app_task()`) triggers a 30 s fast-poll burst, a Poll Control check-in, and sends an outgoing Zigbee `On/Off` `Toggle` command (`0x0006`) if joined (or `app_rejoinNow()` if the parent was lost), accompanied by a crisp double blue LED flash (`led_zbee154_pulse2()`).
