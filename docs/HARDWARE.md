# Hardware notes: ZBee154 (Zigbee firmware for the Hanshow Nebular 154)

Everything below covers the same tag family that [badge154](https://github.com/steanlab/badge154) (BLE firmware, same author) already found out and verified on real hardware, restated here for the Zigbee SDK's own macro and driver style. Every statement carries one of three levels:

- **verified (badge154)**: seen working on a real tag under the BLE firmware in that project. Carried over here (same pin, same signal sense),
- **verified (ZBee154 build)**: confirmed by building and linking this source against the pvvx/ZigbeeTLc SDK,
- **verified (ZBee154 tag)**: confirmed on a real tag running this firmware,
- **unknown / not yet tried**: neither.

**Verified on live hardware with Zigbee2MQTT 2.x and Home Assistant** (text/layout updates, QR rendering, charts, OTA upgrade, NFC tap toggle, LED alerts, and battery/panel temperature reporting). ZHA quirk live testing is pending.

## Quick facts

| | |
|---|---|
| SoC | Telink TLSR8359 (TLSR8258 family). Verified (ZBee154 tag) |
| RAM | 64 KB SRAM. Deep-sleep retention keeps only the lower 32 KB (verified at build time by `firmware/check_ram.sh` / `TlsrMemInfo.py`, staying safely below the 32 KB retention limit). Verified (ZBee154 build) |
| Panel | 1.54", 200x200, four colours (black, white, yellow, red), "JD"-family controller, full refresh about 25 s. Row-streamed (50 bytes/row) with no 10 KB framebuffer in retention RAM. Verified (ZBee154 tag) |
| NFC | FM11NT083V on I2C. Tap detection, fast-poll wake, and outgoing Zigbee `On/Off` `Toggle` (`0x0006`) verified (ZBee154 tag) |
| LED | One RGB LED, three pins (`PB4`/`PD3`/`PA7`), active low. `PA7` is shared with `SWS` and stays in `AS_SWIRE` mode with a 1 MΩ pull-up during boot recovery and idle/sleep, switching to `AS_GPIO` only while the blue LED is active. Verified (ZBee154 tag) |
| Battery | SoC VBAT mode on `PB3`, read by `battery.c` into the Power Configuration cluster (voltage & percentage). Also checked before e-paper refreshes (`< 2550 mV` skips refresh to prevent brownout bootloops). Verified (ZBee154 tag) |
| Toolchain | Telink `tc32` GCC 4.5.1, vendored inside the pvvx/ZigbeeTLc repository as a zip, extracted by `make install` |
| Watchdog | SDK's own hardware watchdog (`MODULE_WATCHDOG_ENABLE`), on, 3000 ms interval (`APP_WD_INTERVAL_MS`), cleared every main-loop iteration and during long SPI e-paper writes. Verified (ZBee154 build) |
| Panel refresh timeout | A refresh (`EPD_ZBee154_tick()`) that runs past `45 s` (`EPD_REFRESH_MAX_MS`) self-recovers: the panel is powered off and the driver returns to idle rather than waiting on `BUSY` forever. A saturating counter (`g_epd_zbee154_timeouts`, `0`–`255`) is exposed read-only on cluster `0xFC00` attribute `0x0005` (`panel_timeouts`). Verified (ZBee154 build) |

## Pins

Same physical pins as badge154 (same tag hardware). Verified (ZBee154 tag) unless noted.

| Function | Pin | Notes |
|---|---|---|
| Panel RESET | PD4 | |
| Panel DC | PB7 | |
| Panel BUSY | PA1 | high = idle, low = busy (pulled down / input disabled while panel VCC is off to avoid ~3 uA ESD leakage) |
| Panel CS | PD2 | pulsed low for every single byte, command or data |
| Panel CLK | PD7 | software SPI (bit-banged), MSB first |
| Panel MOSI | PB6 | also the input for the 2-byte temperature read after command `0x40` |
| Panel power ENABLE | PB5 | driven low = panel powered. Input + 1 MΩ pull-up when off |
| LED red / green / blue | PB4 / PD3 / PA7 | active low. Only PB4 and PD3 have hardware PWM; PA7 is shared with SWS |
| Battery ADC | PB3 | SoC VBAT mode (`SHL_ADC_VBAT = B3P` in this SDK's `ADC_InputPchTypeDef` enum) |
| NFC SDA / SCL | PC0 / PC1 | I2C |
| NFC CS | PC6 | low during access, high otherwise |
| NFC IRQ | PC4 | idles high, low on an event; configured as GPIO wakeup before deep sleep |

No physical button exists on this tag. `BUTTON1` is defined to an unused pin (`PA0`) purely because this SDK's shared `app_ui.c`/`app_main.c` call `keys_init()`/`task_keys()` unconditionally for every board. See `firmware/src/board_zbee154.h` for details.

## What is different from badge154 (the BLE firmware)

- **SDK and HAL**: badge154 is built against the Telink BLE SDK (`ble_cfg.h`). ZBee154 is built against pvvx/ZigbeeTLc, a different SDK with its own HAL of the same name (`gpio_write`/`gpio_read`) and `clock_time()` + `CLOCK_16M_SYS_TIMER_CLK_1MS`. The panel driver, NFC driver, and LED driver are re-implementations against this HAL, using the same hardware-level command sequences badge154 confirmed.
- **No slideshow, no flash-stored images, no Bluetooth protocol.** Instead of BLE-uploaded slides, custom cluster `0xFC00` drives five built-in layouts (`classic`, `sensor`, `alert`, `qr`, `chart`), 24 built-in 16×16 icons (rendered 2×), an on-device QR code generator, and proportional UTF-8 DejaVu Sans bitmap fonts (`13`/`14`/`34 px`), with NV flash persistence across battery swaps.
- **Standard clusters do the rest.** Power Configuration (battery), Identify (green pulse-blink), Scenes, Poll Control, Diagnostics, OTA Upgrade (`.zigbee`), and an outgoing `On/Off` client cluster (`0x0006`) use this SDK's standard ZCL stack.
- **SoC Temperature Measurement cluster: omitted vs panel controller temp.** This SDK has no calibrated SoC chip-temperature function, only a raw ADC channel. Rather than publish an uncalibrated SoC number on `0x0402`, that cluster is omitted; instead, the e-paper controller's own temperature register (`CMD 0x40`) is read on refresh and exposed as `panel_temp_raw` (`0x0007`) on cluster `0xFC00`.
- **NFC tap wakes the tag and toggles Zigbee `On/Off`.** An NFC tap (`nfc_zbee154_tap_take()`) flashes a crisp double blue pulse (`led_zbee154_pulse2(LED_ZBEE154_BLUE)`, ~370 ms total) and triggers network action in `app_main.c`:
  - if joined and link is up: launches a 30 s fast-poll window (`app_fastPollWindow(30*1000)`), sends a Poll Control check-in (`sensorDevice_zclCheckInCmdSend()`), and fires `zcl_onOff_toggleCmd()` on outgoing cluster `0x0006` (verified live on Zigbee2MQTT 2.x + Home Assistant),
  - if joined but the parent was lost: triggers an immediate rejoin attempt (`app_rejoinNow()`).
  Before entering deep sleep, `nfc_zbee154_prepare_sleep()` clears any pending `NFC_IRQ` latch and configures `NFC_IRQ` (`PC4`) for GPIO wakeup.
