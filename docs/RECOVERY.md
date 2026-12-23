# Recovering / Flashing Locked Hanshow TLSR8359 Tags (Nebular 154, Stellar Pro-154R-N, Polaris Pro-160SQ-NP, Nebular 154R-N)

Guide to unlock, recover, or reliably flash **Hanshow Nebular 154**, **Stellar Pro-154R-N-E4HW**, **Polaris Pro-160SQ-NP**, and **Nebular 154R-N** tags (Telink `TLSR8359`).

---

### Root Cause: Why Browser Web-Flashers Silently Fail

Unidirectional browser-based UART-SWire flashers (such as `ATC_BLE_OEPL_Image_Upload.html` and `ATC_TLSR_Paper_UART_Flasher.html`) transmit `TX -> SWS` **without `RX` readback or verification**. They report `"Done"` even when the target rejects or misses every command. This happens both on **fresh factory tags** (especially newer `Stellar Pro-154R-N` and `Polaris Pro-160SQ-NP` batches) and when returning from deep-sleeping Zigbee firmware, due to four combined issues:

1. **SPI Flash Deep Power-Down on Immediate Halt:** Newer Hanshow tags use SPI flash chips (e.g. `0xEB6013`, `0xEB6014`) that can remain in Deep Power-Down when CPU Stop (`0x0602 = 0x05`) halts the MCU straight out of reset before the factory bootloader issues `0xAB` (Release from Deep Power-Down). Without sending `0xAB` + ~5 ms delay, all JEDEC/status/erase/write SPI commands return `0xFF` and are ignored.
2. **16-bit SPI Flash Write Protection (`SR1 + SR2` / `CMP`):** Internal SPI flash chips on `TLSR8359` modules often ship with upper/lower block-protect (`BP` = `0x007C`) or Status Register 2 (`CMP` = `0x4000`, e.g. `0x2C` / `0x407C`) bits set. Standard 1-byte `WRSR` (`0x01 0x00`) unlock commands do not clear SR2, causing writes (`0x02`) and erases (`0x20`) to be silently ignored.
3. **Immediate Deep Sleep & SWS Power-Down:** `ZigbeeTLc` enters deep sleep with SRAM retention rapidly after boot, powering down both the CPU and the hardware SWire (`SWS` / `PA7`) controller. Without a clean, hardware-synchronized `NRST` pulse (and with the battery removed to prevent parasitic powering through `SWS`), the `0x0602 = 0x05` burst misses the awake window.
4. **Multi-Address Boot Fallback (`0x00000` -> `0x20000` -> `0x40000`):** The `TLSR8359` Boot ROM scans for the `KNLT` magic header (`+0x08`) sequentially at `0x00000`, `0x20000`, and `0x40000`. Because `ZigbeeTLc` stores an OTA image at `0x40000`, erasing only `0x00000` causes the bootloader to fall back to `0x20000` or `0x40000`.

> **Warning:** Never run full chip erase (`0x60` / `Erase All`) on Hanshow tags — factory panel waveform/calibration data, screen config (`0x07E000`), and MAC info are stored in upper flash sectors (`0x040000..0x07FFFF`).

---

### Method 1 (Recommended): Bidirectional RP2040 Flashing with Verification (`flash_zbee.py`)

Because TX-only tools give false-positive `"Done"` messages on locked or sleeping SPI flash (`0xEB6013`), **the verified method for both initial flashing and recovery is the RP2040 bidirectional SWire programmer** ([`gerard780/hanshow-rp2040-programmer`](https://github.com/gerard780/hanshow-rp2040-programmer) v1.6 + [`tools/flash_zbee.py`](../tools/flash_zbee.py), see [`docs/FLASHING.md`](FLASHING.md)), which reads back JEDEC ID, wakes flash with `0xAB`, clears 16-bit `SR1+SR2` (`0x407C`) with status verification, writes `0x00000..`, and verifies full SHA-256:

1. Remove the coin-cell battery from the tag.
2. Wire `VCC (3.3 V)`, `GND`, `SWS`, and `NRST` to the RP2040 programmer (see [`docs/FLASHING.md`](FLASHING.md)).
3. Flash directly with full SHA-256 verification (upper factory sectors `0x040000..0x07FFFF` are preserved):
   ```bash
   sudo .venv/bin/python tools/flash_zbee.py -p /dev/ttyACM0 ZBee154-PolarisPro160SQ.bin
   ```
4. Disconnect `SWS` and `3.3 V`, then insert a fresh 3.0 V battery.

---

### Method 2 (Fallback): Blind MicroPython Unbrick Script (`unlock_wipe.py`)

If you only have a bare Raspberry Pi Pico running standard MicroPython (no resistors, no bidirectional programmer firmware), `unlock_wipe.py` resets the MCU, halts the CPU, wakes flash (`0xAB`), clears SR1/SR2, and erases the first 4 KB sectors at `0x000000`, `0x020000`, and `0x040000`.

> **Limitation:** Like the web flashers, `unlock_wipe.py` is **unidirectional (TX-only)** — it prints `"Unlock & wipe done!"` without reading `RX`, so it cannot confirm whether `0x0602=0x05` or `WRSR` actually succeeded on `0xEB6013` flash. If a tag still fails to boot or flash after running `unlock_wipe.py`, use **Method 1** above.

#### Wiring

**Remove the coin-cell battery first**, then wire directly to the Raspberry Pi Pico:

| RP Pico Pin | Signal | Tag Pad |
| :--- | :--- | :--- |
| `GP0` (Pin 1) | `UART0 TX` | `SWS` |
| `GP3` (Pin 5) | Reset | `NRST` |
| `3V3(OUT)` (Pin 36) | Power (3.3V) | `VCC` |
| `GND` (e.g. Pin 38) | Ground | `GND` |

> **Note:** Disconnect `SWS` (`PA7`) after flashing (or insert a 470–1000 Ω resistor on `TX -> SWS` during testing), because `PA7` also drives the active-low blue LED during NFC taps—leaving an idle-high UART `TX` connected directly can short `TX` to `GND` when the blue LED turns on.

#### Script (`unlock_wipe.py`)

Download [`tools/unlock_wipe.py`](../tools/unlock_wipe.py) (or copy the script below) and run it via Thonny or `mpremote` on a Pico flashed with MicroPython:

```python
from machine import Pin, UART
import time

def sws_encode(blk):
    out = bytearray()
    first = True
    for b in blk:
        out.append(0x80 if first else 0xfe)
        first = False
        for bit in range(7, -1, -1):
            out.append(0x80 if (b >> bit) & 1 else 0xfe)
        out.append(0xfe)
    return out

def sws_wr(uart, addr, data):
    hdr = bytes([0x5a, (addr >> 16) & 0xff, (addr >> 8) & 0xff, addr & 0xff, 0x00]) + bytes(data)
    uart.write(sws_encode(hdr))
    uart.write(sws_encode(b'\xff'))

def sws_fifo_wr(uart, addr, data):
    sws_wr(uart, 0x00b3, b'\x80')  # Enable FIFO write mode
    sws_wr(uart, addr, data)
    sws_wr(uart, 0x00b3, b'\x00')  # Disable FIFO write mode

def spi_cmd(uart, data):
    sws_wr(uart, 0x0d, b'\x00')    # MSPI CS low
    sws_fifo_wr(uart, 0x0c, data)  # MSPI data
    sws_wr(uart, 0x0d, b'\x01')    # MSPI CS high

def unlock_and_wipe(baud):
    rst = Pin(3, Pin.OUT, value=0)
    uart = UART(0, baudrate=baud, tx=Pin(0), rx=Pin(1))
    time.sleep_ms(100)
    rst.init(Pin.IN)               # Release NRST (Hi-Z)

    # Spam CPU Stop (0x0602 = 0x05) for 500 ms immediately out of reset
    stop_pkt = sws_encode(b'\x5a\x00\x06\x02\x00\x05') + sws_encode(b'\xff')
    t0 = time.ticks_ms()
    while time.ticks_diff(time.ticks_ms(), t0) < 500:
        uart.write(stop_pkt)
    time.sleep_ms(5)

    # Set SWire clock divider (0x00b2) for 24 MHz boot RC oscillator
    div = round(24000000 * 2 / baud)
    sws_wr(uart, 0x00b2, bytes([div]))

    # Wake up SPI flash from deep power-down (0xAB)
    spi_cmd(uart, b'\xab')
    time.sleep_ms(5)

    # Clear protection bits across SR1 (0x01), SR2 (0x31), and 16-bit WRSR (0x01)
    for cmd in (b'\x01\x00', b'\x31\x00', b'\x01\x00\x00'):
        spi_cmd(uart, b'\x06')     # WREN
        spi_cmd(uart, cmd)
        time.sleep_ms(30)

    # 4 KB Sector Erase (0x20) at all three boot slots (0x000000, 0x020000, 0x040000)
    for addr in (0x000000, 0x020000, 0x040000):
        spi_cmd(uart, b'\x06')     # WREN
        spi_cmd(uart, bytes([0x20, (addr >> 16) & 0xff, (addr >> 8) & 0xff, addr & 0xff]))
        time.sleep_ms(450)

    uart.deinit()
    Pin(0, Pin.IN)                 # Release TX (Hi-Z) to avoid parasitic powering via SWS

unlock_and_wipe(921600)
unlock_and_wipe(460800)
print("Unlock & wipe done!")
```

### Next Steps after `unlock_wipe.py`

1. Power-cycle `VCC` on the tag.
2. The firmware will no longer boot (MCU stays awake in ROM bootloader with SWS active and Flash unlocked).
3. Flash your target `.bin` via **Method 1** (or via WebSerial at `460800`/`921600` baud, **Write Firmware only — do NOT run Erase All**).
