# Prebuilt Firmware & Flashing

`prebuilt/` contains the latest compiled binaries (`.bin`) for wired flashing, Zigbee OTA images (`.zigbee`), and `SHA256SUMS.txt`.

> **Choose the file matching your hardware:**
> - **Nebular-154R-N / Nebular-Plus-154Q-N / Nebular-Pro-154Q-N** (BWRY, `IMAGE_TYPE = 0x8154`): `ZBee154-v*.bin` / `.zigbee`
> - **Stellar Pro-154R-N-E4HW** (BWR, `IMAGE_TYPE = 0x8155`): `ZBee154_StellarPro-v*.bin` / `.zigbee`

## Wired Flashing (`.bin`)

Remove the coin-cell battery before wiring. Connect a 3.3 V USB-UART adapter to the tag pads:

- **SWS** -> **TXD** (recommended: via a 470–1000 Ω resistor; disconnect `SWS` after flashing so an idle-high `TXD` never shorts `PA7` when the blue LED turns on)
- **NRST** -> **DTR** (or touch **NRST** briefly to **GND** right as activation starts)
- **GND** -> **GND**
- **VCC** -> **3.3 V** (never 5 V, and only with the battery removed)

Recommended flashing tools:
1. **[`ATC_BLE_OEPL_Image_Upload.html`](https://atc1441.github.io/ATC_BLE_OEPL_Image_Upload.html)** (Chrome/Edge WebSerial, `921600` baud). Select the `.bin` file **after** opening the COM port and click **Write Firmware** only.
2. **[`pvvx/TlsrComSwireWriter`](https://github.com/pvvx/TlsrComSwireWriter)** (`TLSR825xComFlasher.py`, bidirectional SWire with readback verification using a 470–1000 Ω resistor between `TX` and `SWS`).

> **Important:**
> - **Back up the stock flash first** before flashing.
> - **Never run `Erase All`** — factory panel calibration and MAC data live in the upper flash sectors.
> - ZBee154 keeps `PA7` (`LED_BLUE` / `SWS`) in `AS_SWIRE` mode during the 500 ms cold-boot window and idle/sleep so wired re-flashing stays accessible. If an older build or locked flash prevents overwriting, follow [`../docs/RECOVERY.md`](../docs/RECOVERY.md).

## Zigbee OTA Updates (`.zigbee`)

Once ZBee154 (`>= v0.3.0`, `IMAGE_TYPE = 0x8154` for Nebular BWRY or `0x8155` for Stellar Pro BWR) is flashed by wire, future firmware updates can be delivered over Zigbee OTA using the matching `.zigbee` image and [`../ota_index.json`](../ota_index.json):

1. Trigger **Check for updates** / **Update** in Zigbee2MQTT.
2. Tap the tag with an NFC phone so it enters its 30 s fast-poll window and starts pulling OTA blocks immediately.

> **Upgrading from `<= v0.2.9`:** earlier builds used `IMAGE_TYPE = 0x0240`. Because Zigbee OTA requires a matching `imageType`, upgrading from `<= v0.2.9` to `v0.3.0+` (`0x8154`) requires a one-time wired `.bin` flash.
