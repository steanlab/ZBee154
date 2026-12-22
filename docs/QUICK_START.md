# ZBee154 Quick Start Guide

Pre-flashed **Hanshow 1.54" / 1.60" (`200×200`) E-Paper Tag** running **ZBee154** (Zigbee 3.0).

**Works with:** **Zigbee2MQTT** (recommended, verified on 2.x) · Home Assistant (via Zigbee2MQTT, or experimental [ZHA quirk](../zha/quirk_zbee154.py)).

---

## 1. Add the Converter to Zigbee2MQTT *(First-Time Setup)*

1. Download [`z2m/zbee154.mjs`](../z2m/zbee154.mjs) and place it in Zigbee2MQTT's `data/external_converters/` folder.
2. Make sure `enable_external_js: true` is set in `configuration.yaml` (if required by your Z2M version).
3. **Restart Zigbee2MQTT** before pairing, otherwise the tag will show as unsupported.
4. *(Optional)* Add [`ota_index.json`](../ota_index.json) under `ota.zigbee_ota_override_index_location` to enable Zigbee OTA updates.

> **ZHA users:** Copy [`zha/quirk_zbee154.py`](../zha/quirk_zbee154.py) to your Home Assistant custom quirks folder and restart Home Assistant (see [`zha/README.md`](../zha/README.md)).

## 2. Pair the Tag

1. Enable **Permit join** in Zigbee2MQTT.
2. Pull the battery tab / power on the tag (tap with an NFC-enabled phone if needed to wake and check in faster).
3. Wait **20–30 seconds** for pairing and device interview to complete.

## 3. Everyday Use

* **NFC Wake & Action:** Tap any NFC-enabled phone to the tag for a **double blue LED flash**, a `toggle` action in Zigbee2MQTT / Home Assistant, and a faster wake/check-in.
* **Fast LED Alerts:** `notify_led` (`red`, `green`, `blue`, `yellow`) runs a 5-second battery-friendly pulse-blink without refreshing the e-paper screen.
* **Layouts (`layout`):** `classic`, `sensor`, `alert`, `qr` (up to 106 bytes), and `chart`.
* **Styling:** 24 built-in icons (e.g. `[thermometer] 72°F` or `mdi:thermometer`), `invert` (dark theme), `0° / 90° / 180° / 270°` rotation, and `normal` / `yellow` / `red` accents *(3-color BWR models map `yellow` to `red`)*.
* **OTA Updates:** Supported wirelessly via Zigbee2MQTT OTA.

## 4. Unpairing / Moving to Another Network

The tag has **no physical reset button**, so it **must be unpaired from its current coordinator before moving it to another network or handing it to someone else**:

1. In Zigbee2MQTT (or ZHA), choose **Remove** for the device — **do NOT check Force remove**, otherwise the tag will stay bound to the old network.
2. Immediately **tap the tag with an NFC-enabled phone** to wake it up so it receives the Zigbee `Leave` command and resets back to factory-new pairing mode.
3. Before storing or shipping the tag, **remove the battery or insert an insulator tab** so it does not drain searching for the old coordinator.

## Important — Battery & Care

* Powered by a **non-rechargeable** `3.0 V` primary lithium battery. **DO NOT RECHARGE.**
* Avoid refreshing the screen too frequently to maximize battery life (use `notify_led` for rapid alerts). Below `2.55 V`, screen refreshes are safely skipped to prevent brownouts.

---

More examples and Home Assistant blueprints: [`README.md`](../README.md) · [`ha/`](../ha/) · [`z2m/README.md`](../z2m/README.md)
