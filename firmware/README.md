# Prebuilt Firmware & Flashing

`prebuilt/` contains the latest compiled binaries (`.bin`) for wired flashing, Zigbee OTA images (`.zigbee`), and `SHA256SUMS.txt`.

> **Choose the file matching your hardware:**
> - **Nebular-154Q-N / Nebular-Plus-154Q-N / Nebular-Pro-154Q-N** (1.54" BWRY, `IMAGE_TYPE = 0x8154`): `ZBee154-Nebular154-v*.bin` / `.zigbee`
> - **Stellar Pro-154R-N-E4HW** (1.54" BWR, `IMAGE_TYPE = 0x8155`): `ZBee154-StellarPro154R-v*.bin` / `.zigbee`
> - **Polaris Pro-160SQ-NP** (1.60" square BWRY, `IMAGE_TYPE = 0x8156`): `ZBee154-PolarisPro160SQ-v*.bin` / `.zigbee`
> - **Nebular-154R-N** (1.54" BWR, `IMAGE_TYPE = 0x8157`): `ZBee154-Nebular154R-v*.bin` / `.zigbee`

## Wired Flashing (`.bin`)

Remove the coin-cell battery before wiring. Connect a 3.3 V programmer or USB-UART adapter to the tag pads:

- **SWS** -> **TXD** (or bidirectional SWire on an RP2040 programmer; disconnect `SWS` after flashing so an idle-high `TXD` never shorts `PA7` when the blue LED turns on)
- **NRST** -> **DTR** / programmer reset (or touch **NRST** briefly to **GND** right as activation starts)
- **GND** -> **GND**
- **VCC** -> **3.3 V** (never 5 V, and only with the battery removed)

Recommended flashing tools:
1. **Bidirectional RP2040 SWire with SHA-256 verification (Recommended — required on newer locked tags):**
   - **[`hanshow-rp2040-programmer` + `flash_zbee.py`](../docs/FLASHING.md)** (Raspberry Pi Pico bridge — wakes SPI flash with `0xAB`, clears 16-bit `SR1+SR2` protection, writes and verifies SHA-256).
2. **Browser WebSerial (TX-only, works on many older Nebular tags):**
   - **[`ATC_BLE_OEPL_Image_Upload.html`](https://atc1441.github.io/ATC_BLE_OEPL_Image_Upload.html)** (Chrome/Edge WebSerial, `921600` or `460800` baud). Select the `.bin` file **after** opening the COM port and click **Write Firmware** only.

> **Known WebSerial flashing issue (Stellar Pro-154R-N, Polaris Pro-160SQ-NP, Nebular-154R-N, `0xEB6013` flash):**
> Browser-based WebSerial flashers (`ATC_BLE_OEPL_Image_Upload.html` and `ATC_TLSR_Paper_UART_Flasher.html`) are **unidirectional (TX-only, no RX readback)**. On newer Hanshow tags whose SPI flash enters Deep Power-Down on reset or has 16-bit `SR1+SR2` (`CMP` / `0x407C`) write protection enabled, web flashers often print `"Done"` while writing nothing (leaving the tag untouched or blank if wiped). If a web flasher appears to succeed yet the tag shows no boot splash, no NFC blue LED blink, and no Zigbee join, flash using the **RP2040 `flash_zbee.py` programmer** and see [`../docs/RECOVERY.md`](../docs/RECOVERY.md).

> **Important:**
> - **Back up the stock flash first** before flashing.
> - **Never run `Erase All`** — factory panel calibration, screen config (`0x07E000`), and MAC data live in the upper flash sectors.
> - ZBee154 keeps `PA7` (`LED_BLUE` / `SWS`) in `AS_SWIRE` mode during the 500 ms cold-boot window and idle/sleep so wired re-flashing stays accessible.

## Zigbee OTA Updates (`.zigbee`)

Once ZBee154 (`>= v0.3.0`, matching `IMAGE_TYPE`: `0x8154` Nebular BWRY, `0x8155` Stellar Pro BWR, `0x8156` Polaris Pro 160SQ BWRY, `0x8157` Nebular 154R-N BWR) is flashed by wire, future firmware updates can be delivered over Zigbee OTA using the matching `.zigbee` image and [`../ota_index.json`](../ota_index.json):

1. Trigger **Check for updates** / **Update** in Zigbee2MQTT.
2. Tap the tag with an NFC phone so it enters its 30 s fast-poll window and starts pulling OTA blocks immediately.

> **Upgrading from `<= v0.2.9`:** earlier builds used `IMAGE_TYPE = 0x0240`. Because Zigbee OTA requires a matching `imageType`, upgrading from `<= v0.2.9` to `v0.3.0+` (`0x8154`–`0x8157`) requires a one-time wired `.bin` flash.
