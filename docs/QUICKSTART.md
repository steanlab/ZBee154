# ZBee154 Quick Start Guide

Pre-flashed **Hanshow 1.54" / 1.60" (`200×200`) E-Paper Tag** running **ZBee154** (Zigbee 3.0).

**Works with:** **Zigbee2MQTT** (recommended, verified on 2.x) · Home Assistant (via Zigbee2MQTT, or experimental [ZHA quirk](../zha/quirk_zbee154.py)).

---

## 1. Add the Converter to Zigbee2MQTT *(First-Time Setup)*

*(Skip steps 1–3 if your Zigbee2MQTT already includes built-in ZBee154 support via `zigbee-herdsman-converters 26.145.0+` — and remove any old `zbee154.mjs` from `external_converters/`.)*

1. Download [`z2m/zbee154.mjs`](../z2m/zbee154.mjs) and place it in Zigbee2MQTT's `data/external_converters/` folder.
2. Make sure `enable_external_js: true` is set in `configuration.yaml` (if required by your Z2M version).
3. **Restart Zigbee2MQTT** before pairing, otherwise the tag will show as unsupported.
4. *(Optional)* Add [`ota_index.json`](../ota_index.json) under `ota.zigbee_ota_override_index_location` to enable Zigbee OTA updates.

> **ZHA users:** Copy [`zha/quirk_zbee154.py`](../zha/quirk_zbee154.py) to your Home Assistant custom quirks folder and restart Home Assistant (see [`zha/README.md`](../zha/README.md)).

## 2. Pair the Tag

1. Enable **Permit join** in Zigbee2MQTT.
2. Pull the battery tab / insert the battery — the LED flashes **yellow** twice (if `factory-new`) and the screen renders **`ZBee154 / Waiting...`** (~25 s).
3. If pairing timed out before Permit join was enabled, **tap the tag with an NFC-enabled phone** (double **yellow** flash restarts pairing). On iPhone, use an NFC reader app such as *NFC Tools → Read*.
4. Wait **20–30 seconds** for pairing and device interview to complete.

## 3. Everyday Use

* **NFC Wake & Action:** Tap an NFC-enabled phone to flash **green** twice, send a `toggle` action in Zigbee2MQTT / Home Assistant, and wake/check in for 30 seconds.
* **Fast LED Alerts:** `notify_led` (`red`, `green`, `blue`, `yellow`) runs a 5-second battery-friendly pulse-blink without refreshing the e-paper screen.
* **Layouts (`layout`):** `classic`, `sensor`, `alert`, `qr` (up to 106 UTF-8 bytes), and `chart`.
* **Styling:** 24 built-in icons (e.g. `thermometer` or `mdi:thermometer`), `invert` (dark theme), `0° / 90° / 180° / 270°` rotation, and `normal` / `yellow` / `red` accents *(3-color BWR models map `yellow` to `red`)*.
* **OTA Updates:** Supported wirelessly via Zigbee2MQTT OTA.

## 4. Unpairing / Factory Reset (Moving to Another Network)

* **Preferred (over Zigbee):** In Zigbee2MQTT / ZHA, click **Remove** (**do NOT check Force remove**) and immediately tap the tag with an NFC phone to wake it so it receives the `Leave` command.
* **5-Tap NFC Factory Reset (no coordinator needed):** Tap the tag with an NFC phone **5 times within 25 seconds** (wait ~2–3 s between taps):
  * Taps 1–2: **green**
  * Taps 3–4: **yellow** (reset warning)
  * Tap 5: **red** — wipes network and display NV and reboots back to `ZBee154 / Waiting...` (double **yellow** flash).
* Remove the battery or insert an insulator tab before storing or shipping.

## Important — Battery & Care

* Powered by a **non-rechargeable** `3.0 V` primary lithium battery. **DO NOT RECHARGE.**
* Avoid refreshing the screen too frequently to maximize battery life (use `notify_led` for rapid alerts). Below `2.55 V`, screen refreshes are safely skipped to prevent brownouts.

---

More examples and Home Assistant blueprints: [`README.md`](../README.md) · [`ha/`](../ha/) · [`z2m/README.md`](../z2m/README.md)