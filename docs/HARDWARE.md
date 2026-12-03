# Hardware notes: ZBee154 (Zigbee firmware for the Hanshow Nebular 154)

Everything below the same tag family that badge154-src (BLE firmware, same author) already found out and verified on real hardware, restated here for the Zigbee SDK's own macro and driver style. Every statement carries one of three levels, same convention as [badge154-src/docs/HARDWARE.md](https://github.com/steanlab/badge154-src/blob/main/docs/HARDWARE.md):

- **verified (badge154)**: seen working on a real tag, under the BLE firmware, in that project. Carried over here unchanged (same pin, same signal sense) but **not independently re-verified under this Zigbee firmware**,
- **verified (ZBee154 build)**: confirmed here, but only by building and linking this source against the pvvx/ZigbeeTLc SDK (twice, from two independent fresh clones) -- not by running on a tag,
- **verified (ZBee154 tag)**: confirmed on a real tag running this firmware,
- **unknown / not yet tried**: neither.

**Flashed and running on real hardware.** NFC tap detection is confirmed working. Joining a Zigbee coordinator and Home Assistant/zigbee2mqtt/ZHA integration have not been tested yet.

## Quick facts

| | |
|---|---|
| SoC | Telink TLSR8359 (TLSR8258 family). Verified (badge154) |
| RAM | 64 KB SRAM. Deep-sleep retention keeps only the lower 32 KB. This build uses 22904 bytes of it (verified (ZBee154 build): `TlsrMemInfo.py`'s own report, no overflow warning) |
| Panel | 1.54", 200x200, four colours (black, white, yellow, red), "JD"-family controller, full refresh about 25 s. Verified (badge154) |
| NFC | FM11NT083V on I2C. Tap detection verified (ZBee154 tag) |
| LED | one RGB LED, three pins, active low. Verified (badge154) |
| Battery | SoC VBAT mode on PB3, read by this SDK's own `battery.c`, fed straight into the standard Power Configuration cluster. Verified (ZBee154 build): confirmed by reading `battery.h`/`battery.c` directly. Not yet confirmed that the reported voltage is accurate on this build (no multimeter check done) |
| Toolchain | Telink `tc32` GCC 4.5.1, vendored inside the pvvx/ZigbeeTLc repository as a zip, extracted by `make install` |
| Watchdog | SDK's own hardware watchdog (`MODULE_WATCHDOG_ENABLE`), on, 3000 ms interval (`APP_WD_INTERVAL_MS`, ZBee154-specific -- every other board keeps the stock 600 ms, sized up here because an ordinary panel write can legitimately block for close to 1.5 s), cleared every main-loop iteration (the same iteration that drives our panel/NFC/LED code). Off by default upstream in every sample app. Verified (ZBee154 build): the flag flips, the interval override takes effect, and the firmware still builds and links clean. Recovery from an actual lockup has not been tried on a tag |
| Panel refresh timeout | A refresh (`EPD_ZBee154_tick()`) that runs past 30 s self-recovers: the panel is powered off and the driver returns to idle rather than waiting on the BUSY pin forever, and a per-boot, saturating counter (`g_epd_zbee154_timeouts`, capped at 6) is exposed read-only as the panel cluster's fifth attribute so a struggling panel is visible from the coordinator. Verified (ZBee154 build) |

## Pins

Same physical pins as badge154-src's `docs/HARDWARE.md` (same tag hardware). Verified (badge154) unless noted.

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

No physical button exists on this tag. `BUTTON1` is defined to an unused pin (PA0) purely because this SDK's shared `app_ui.c`/`app_main.c` call `keys_init()`/`task_keys()` unconditionally for every board. See `firmware/src/board_zbee154.h` for the reasoning. NFC tap is the real "button" (see Protocol doc).

## What is different from badge154 (the BLE firmware)

- **SDK and HAL**: badge154 is built against the Telink BLE SDK (`ble_cfg.h`, `gpio_write`/`gpio_read` of that SDK). ZBee154 is built against pvvx/ZigbeeTLc, a different SDK with its own HAL of the same name (`gpio_write`/`gpio_read`) but a different timebase helper (`clock_time()` + `CLOCK_16M_SYS_TIMER_CLK_1MS` instead of badge154's `get_time()`). The panel driver, NFC driver and LED driver here are re-implementations against this HAL, not a straight port of badge154's `.c` files, even though the hardware-level command sequences are the same ones badge154 verified.
- **No slideshow, no flash-stored images, no Bluetooth protocol.** The panel shows up to four lines of text plus a colour accent, written by the Zigbee coordinator (Home Assistant, zigbee2mqtt, ...) through the custom cluster described in `PROTOCOL.md`, not a slide uploaded over BLE.
- **Standard clusters do the rest.** Battery, identify and OTA use this SDK's existing standard ZCL clusters. Nothing was written for them beyond telling the existing `battery.c` module which pin to read (see `firmware/README.md`).
- **Temperature Measurement cluster: not implemented.** This SDK has no calibrated chip-temperature reading function, only a raw ADC channel (`tempsensor_p`/`tempsensor_n`). Rather than publish an uncalibrated number as a real measurement, this is left out for now.
- **NFC tap acts like this SDK's physical pairing button.** A tap (`nfc_zbee154_tap_take()`, polled from `app_task()`) triggers the exact same action this SDK's own button short-press does in `task_keys()` (`app_ui.c`): if already joined, a 30 s fast-poll burst plus a Poll Control check-in so queued commands go through quickly. If joined but the parent was lost, an immediate rejoin attempt (`app_rejoinNow()`). A factory-new device is already steering a network on its own since boot, so a tap has nothing extra to do in that case. Alongside this, the blue LED breathes for 5 seconds (`led_zbee154_start(ZBEE154_NFC_TAP_LED_SECONDS)`) purely as visual confirmation that the tap was seen. Tap detection is verified (ZBee154 tag). The fast-poll/rejoin action needs a joined Zigbee coordinator to observe, which has not been tested yet. The tap itself is still not reported to the coordinator as a Zigbee event (an on/off command or an attribute report) -- that would let an automation react to it, which this does not. See `firmware/src/nfc_zbee154.h` and `firmware/src/led_zbee154.h`.
