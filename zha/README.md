# ZHA quirk

[`quirk_zbee154.py`](quirk_zbee154.py) registers ZBee154's custom panel cluster (`0xFC00`) with ZHA (Home Assistant's built-in zigpy-based Zigbee integration) using quirks v2 (`QuirkBuilder`), exposing layout/display controls and panel diagnostics instead of an unknown manufacturer-specific cluster.

NFC tap events (`On/Off` `Toggle` from outgoing cluster `0x0006`) are handled natively by ZHA as `zha_event` and need no quirk code.

**Not yet verified against a running ZHA instance or a real device.** The quirk sets `manufacturer_id_override = foundation.ZCLHeader.NO_MANUFACTURER_ID`, `is_manufacturer_specific=False` on attributes (matching the firmware's `MANUFACTURER_CODE_NONE`), and `fallback_name` on all quirks v2 entities. No dedicated Home Assistant `text` entity is created for `line1`–`line4`, because `zigpy.quirks.v2` does not document a string/text entity builder method (`sensor`, `binary_sensor`, `switch`, `number`, `enum`, `write_attr_button`, `command_button`).

## What this gets you today

With the quirk installed, ZHA exposes 9 entities for cluster `0xFC00`:
- **`Layout`** (`select`): `Classic`, `Sensor`, `Alert`, `QR`, `Chart`.
- **`Icon ID`** (`number`): `0`–`24` (matches the built-in icon table in [`../docs/PROTOCOL.md`](../docs/PROTOCOL.md)).
- **`Accent`** (`select`): `Normal`, `Yellow`, `Red`.
- **`Notify LED`** (`select`): `Off`, `Red`, `Green`, `Blue`, `Yellow` (5 s low-duty pulse-blink).
- **`Invert`** (`switch`): toggles light/dark background theme.
- **`Panel status`** (`sensor`): `OK`, `Refreshing`, `LowBatterySkip`, `BusyTimeout`, `QRError`.
- **`Panel timeouts`** (`sensor`): `0`–`255` (`0` on a healthy panel).
- **`Panel temp raw`** (`sensor`): raw 16-bit panel controller temperature (`CMD 0x40`; divide by `256` for `°C`).
- **`Refresh seq`** (`sensor`): increments after each completed e-paper refresh.
- **NFC tap events**: listen for `zha_event` (`command: toggle`) or bind cluster `0x0006` directly to another Zigbee device.
- **Four panel lines (`line1`–`line4`)**: set through Home Assistant's UI (**Settings → Devices & services → (ZBee154 device) → Manage zigbee device → Clusters tab → cluster `0xfc00` → attribute `0x0000`–`0x0003` → Write Attribute**) or from automations using the `zha.set_zigbee_cluster_attribute` service.

## Installing

1. Copy `quirk_zbee154.py` into Home Assistant's configured custom quirks folder (see ZHA's "Custom quirks module" documentation for your Home Assistant version's `configuration.yaml` path).
2. Restart Home Assistant.
3. Pair the tag, or use ZHA's **Reconfigure** action if it is already paired.

## If something needs adjusting on real hardware

- Check Home Assistant logs on startup for any quirk loading errors.
- If `0xFC00` attributes fail to read/write, check ZHA debug logs for manufacturer-code handling on `ZBee154PanelCluster`.
