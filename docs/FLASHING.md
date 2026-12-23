# Flashing ZBee154 with the RP2040 Programmer

Reliable wired flashing guide for **Hanshow Nebular 154**, **Stellar Pro-154R-N-E4HW**, **Polaris Pro-160SQ-NP**, and **Nebular 154R-N** tags (`TLSR8359`) using the bidirectional RP2040-Zero SWire programmer ([`gerard780/hanshow-rp2040-programmer`](https://github.com/gerard780/hanshow-rp2040-programmer) v1.6) and [`tools/flash_zbee.py`](../tools/flash_zbee.py).

## Why RP2040 + `flash_zbee.py` instead of WebSerial?

- Unidirectional browser WebSerial flashers (`ATC_BLE_OEPL_Image_Upload.html`, `ATC_TLSR_Paper_UART_Flasher.html`) have no `RX` readback and report `"Done"` even when every SPI flash command is ignored.
- Newer tags ship with SPI flash chips (e.g. `0xEB6013`, `0x026255`) that stay in **Deep Power-Down** if CPU Stop (`0x0602 = 0x05`) halts the MCU before `0xAB` is sent, and have **16-bit `SR1+SR2` (`0x407C`, `CMP` + `BP`)** write protection enabled.
- `flash_zbee.py` wakes the flash (`0xAB`), reads JEDEC ID (`0x9F`), clears 16-bit `SR1+SR2` (`0x407C`) with status verification, clears any stale `KNLT` boot-slot headers at `0x20000`/`0x40000` while preserving factory calibration/panel sectors (`0x07E000` / `0x078000..0x07FFFF`), writes sector `0` last, and verifies full **SHA-256** readback.

## 1. Prepare the RP2040-Zero Programmer

1. Download **`dist/hanshow_pio_bridge.uf2`** (v1.6, `ENABLE_TAG_RESET=ON`) from [`gerard780/hanshow-rp2040-programmer`](https://github.com/gerard780/hanshow-rp2040-programmer/releases/tag/v1.6).
2. Hold `BOOT` on the Waveshare RP2040-Zero while plugging USB in, and copy `hanshow_pio_bridge.uf2` to the `RPI-RP2` drive.
3. The board reboots with two USB serial ports (`if00` = SWS programmer, `if02` = tag UART).

## 2. Wiring (Upstream `gerard780/hanshow-rp2040-programmer`)

**Remove the coin-cell battery from the tag first** and disconnect USB while changing wires. Use the RP2040-Zero's printed **GPIO numbers**:

| RP2040-Zero Pin | Connection | Tag Pad |
| :--- | :--- | :--- |
| `GND` | Ground | `GND` |
| `3V3` | Power (`3.3 V` only — never `5 V`) | `VCC` |
| `GP0` | **Through `1 kΩ` resistor** | `SWS` |
| `GP1` | **Directly to `SWS`** (tag side of resistor) | `SWS` |
| `GP2` | Tag Reset (`DTR + RTS` asserted) | `RST` / `NRST` |

## 3. Flash ZBee154

Install `pyserial` and `pyusb` (`python3 -m venv .venv && .venv/bin/python -m pip install pyserial pyusb`) and identify the `if00` SWS port (`ls /dev/serial/by-id/*if00*` or `ls /dev/ttyACM*`).

Pass `--wipe-nv` when migrating from stock/older firmware to ensure a clean factory-new state (wipes `NV_1` and `NV_MODULE_APP` while leaving factory MAC/calibration untouched). Choose the `.bin` matching your tag hardware and run:

- **Nebular 154 BWRY (`IMAGE_TYPE 0x8154`):**
  ```bash
  sudo .venv/bin/python tools/flash_zbee.py --wipe-nv -p /dev/ttyACM0 firmware/prebuilt/ZBee154-Nebular154-v*.bin
  ```
- **Stellar Pro-154R-N-E4HW (`IMAGE_TYPE 0x8155`):**
  ```bash
  sudo .venv/bin/python tools/flash_zbee.py --wipe-nv -p /dev/ttyACM0 firmware/prebuilt/ZBee154-StellarPro154R-v*.bin
  ```
- **Polaris Pro-160SQ-NP (`IMAGE_TYPE 0x8156`):**
  ```bash
  sudo .venv/bin/python tools/flash_zbee.py --wipe-nv -p /dev/ttyACM0 firmware/prebuilt/ZBee154-PolarisPro160SQ-v*.bin
  ```
- **Nebular 154R-N BWR (`IMAGE_TYPE 0x8157`):**
  ```bash
  sudo .venv/bin/python tools/flash_zbee.py --wipe-nv -p /dev/ttyACM0 firmware/prebuilt/ZBee154-Nebular154R-v*.bin
  ```
*(Back up your stock flash first using `readback.py` from `gerard780/hanshow-rp2040-programmer` before flashing.)*

## 4. After Flashing

1. Wait for `flash_zbee.py` to print SHA-256 verification passed.
2. **Disconnect `SWS` and `3V3`** from the tag (`PA7` shares `SWS` with the active-low blue LED).
3. Insert a fresh `3.0 V` battery — the LED flashes **yellow** twice (confirming factory-new state) and within ~25 s the `ZBee154 / Waiting...` boot splash appears.