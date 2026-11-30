# zigbee2mqtt external converter

`zbee154.mjs` adds ZBee154 support to zigbee2mqtt using `modernExtend` (`battery()`, `identify()`, `ota()`, `commandsOnOff({commands: ['toggle'], bind: true})`, and `deviceAddCustomCluster('manuSpecificZBee154Panel', ...)` for cluster `0xFC00`, see [`../docs/PROTOCOL.md`](../docs/PROTOCOL.md)).

All writes and reads use `{sendWhen: 'active'}` (queued until the tag's next `CheckIn` or NFC tap) and automatically chunk oversized multi-line payloads (`<= 64` ZCL bytes) so they never hit APS fragmentation limits.

Exposed fields and actions:
- `layout`: `classic` / `sensor` / `alert` / `qr` / `chart`
- `icon`: `none` and 24 built-in icons (supports `mdi:` names in JSON payloads, e.g. `mdi:door-open`)
- `line1`–`line4`: UTF-8 text up to 36 characters per line with word-wrap (or up to 106 bytes for `qr`, or array of `0..92` numbers for `chart`)
- `accent`: `normal` / `yellow` / `red`
- `invert`: `true` / `false` (dark mode)
- `notify_led`: `off` / `red` / `green` / `blue` / `yellow` (5 s battery-friendly pulse-blink, auto-stops)
- `panel_temp` (`°C`), `panel_temp_raw`, `panel_timeouts`, `refresh_seq` (diagnostic/confirmation attributes, auto-reported after refresh)
- `battery` (`%`) and `voltage` (`mV`)
- `action`: `toggle` on NFC tap (bound automatically during configure/interview)
- Standard `identify` (green LED blink) and `ota` support

**Verified on live Zigbee2MQTT 2.x and Home Assistant.**

## Installing

1. Copy `zbee154.mjs` into zigbee2mqtt's `external_converters` folder (default: `data/external_converters/` next to `configuration.yaml`).
2. In `configuration.yaml`, enable external JS converters (required in zigbee2mqtt 2.11.0+):
   ```yaml
   advanced:
     enable_external_js: true
   ```
3. Restart zigbee2mqtt.
4. Pair the tag (or wake it with an NFC tap and click **Reconfigure**). Publish to `zigbee2mqtt/<friendly_name>/set`:
   ```json
   {"layout": "sensor", "icon": "thermometer", "line1": "23.4°C", "line2": "Living Room", "line3": "Humidity: 48%", "line4": "Updated now", "accent": "normal", "invert": false}
   ```
   ```json
   {"layout": "qr", "line1": "WIFI:T:WPA;S:GuestNet;P:Secret123;;", "line2": "Guest Wi-Fi", "accent": "normal"}
   ```
   Tapping the tag with a phone publishes `action: "toggle"`.

## Troubleshooting

- Requires zigbee2mqtt 2.x with `zigbee-herdsman-converters/lib/modernExtend` (`deviceAddCustomCluster`, `commandsOnOff`).
- Check the zigbee2mqtt log at startup for any converter import or schema errors.
- Because the tag sleeps deeply, commands sent from the UI or HA wait in queue (`sendWhen: 'active'`) until the next periodic `CheckIn` or an immediate NFC tap.
- If `action: "toggle"` does not appear on NFC tap, tap the tag to wake it and run **Reconfigure** in zigbee2mqtt so `genOnOff` and `genPollCtrl` bindings are applied.
