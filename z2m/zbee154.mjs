// ZBee154 Zigbee2MQTT external converter (v0.3.0+, Hanshow Nebular 154 / 154R-N, Stellar Pro-154R-N & Polaris Pro-160SQ-NP)

import {Zcl} from 'zigbee-herdsman';
import {presets as e, access as ea} from 'zigbee-herdsman-converters/lib/exposes';
import {battery, identify, deviceAddCustomCluster, commandsOnOff} from 'zigbee-herdsman-converters/lib/modernExtend';

const PANEL_CLUSTER = 'manuSpecificZBee154Panel';
const PANEL_KEYS = ['layout', 'icon', 'line1', 'line2', 'line3', 'line4', 'accent', 'notify_led', 'invert', 'rotation', 'custom_image'];
const LINE_KEYS = ['line1', 'line2', 'line3', 'line4'];
const MAX_LINE_LEN = 108;
const MAX_QR_BYTES = 106;
const MAX_ZCL_BYTES = 48;
const MAX_IMG_BYTES = 512;
const IMG_CHUNK_BYTES = 44;

const accentByName = {normal: 0, yellow: 1, red: 2};
const accentByValue = {0: 'normal', 1: 'yellow', 2: 'red'};

const ledByName = {off: 0, red: 1, green: 2, blue: 3, yellow: 4};
const ledByValue = {0: 'off', 1: 'red', 2: 'green', 3: 'blue', 4: 'yellow'};

const layoutByName = {classic: 0, sensor: 1, alert: 2, qr: 3, chart: 4, custom: 5};
const layoutByValue = {0: 'classic', 1: 'sensor', 2: 'alert', 3: 'qr', 4: 'chart', 5: 'custom'};

const rotationByName = {'0': 0, '90': 1, '180': 2, '270': 3};
const rotationByValue = {0: '0', 1: '90', 2: '180', 3: '270'};

const statusByValue = {0: 'ok', 1: 'refreshing', 2: 'low_battery_skip', 3: 'busy_timeout', 4: 'qr_error', 5: 'img_error'};

const iconByName = {
    none: 0,
    thermometer: 1,
    humidity: 2,
    door_open: 3,
    door_closed: 4,
    window_open: 5,
    lock: 6,
    unlock: 7,
    sun: 8,
    cloud: 9,
    rain: 10,
    snow: 11,
    trash: 12,
    washer: 13,
    water_drop: 14,
    flame: 15,
    wifi: 16,
    battery_low: 17,
    alert: 18,
    check: 19,
    cross: 20,
    bell: 21,
    lightbulb: 22,
    plug: 23,
    home: 24,
    battery_full: 25,
    motion: 26,
    garage: 27,
    fan: 28,
    air: 29,
    moon: 30,
    mail: 31,
    energy: 32,
};
const iconByValue = Object.fromEntries(Object.entries(iconByName).map(([k, v]) => [v, k]));

const resolveIconId = (val) => {
    if (typeof val === 'number') return val;
    const clean = String(val ?? 'none').trim().toLowerCase().replace(/^mdi:/, '').replace(/-/g, '_');
    return Object.prototype.hasOwnProperty.call(iconByName, clean) ? iconByName[clean] : 0;
};

const normalizeText = (rawVal, maxChars) => {
    if (rawVal === null || rawVal === undefined) return '';
    return Array.from(String(rawVal)).slice(0, maxChars).join('');
};

const truncateUtf8Bytes = (rawVal, maxBytes) => {
    if (rawVal === null || rawVal === undefined) return '';
    let out = '';
    let used = 0;
    for (const ch of String(rawVal)) {
        const chBytes = Buffer.byteLength(ch, 'utf8');
        if (used + chBytes > maxBytes) break;
        out += ch;
        used += chBytes;
    }
    return out;
};

const encodeChartPoints = (rawVal) => {
    let nums = null;
    if (Array.isArray(rawVal)) {
        nums = rawVal.slice(0, 44).map((v) => Number(v)).filter((v) => Number.isFinite(v));
    } else if (typeof rawVal === 'string') {
        const trimmed = rawVal.trim();
        if (trimmed.startsWith('[')) {
            try {
                const parsed = JSON.parse(trimmed);
                if (Array.isArray(parsed)) {
                    nums = parsed.slice(0, 44).map((v) => Number(v)).filter((v) => Number.isFinite(v));
                }
            } catch {
                // Fall back to numeric delimiter parsing below
            }
        }
        if (nums === null && /^[\s,;\d.+-]+$/.test(trimmed)) {
            nums = trimmed
                .split(/[\s,;]+/)
                .filter((s) => s.length > 0)
                .slice(0, 44)
                .map((v) => Number(v))
                .filter((v) => Number.isFinite(v));
        }
    }
    if (nums !== null) {
        if (nums.length === 0) return '';
        const min = Math.min(...nums);
        const max = Math.max(...nums);
        const span = max - min;
        return nums
            .map((v) => {
                const scaled = span > 0 ? 8 + ((v - min) / span) * 82 : 46;
                return String.fromCharCode(32 + Math.max(0, Math.min(92, Math.round(scaled))));
            })
            .join('');
    }
    return String(rawVal ?? '').slice(0, 44);
};

const estimateAttrBytes = (attrName, val) => {
    if (
        attrName === 'accent' ||
        attrName === 'notifyLed' ||
        attrName === 'invert' ||
        attrName === 'layout' ||
        attrName === 'panelStatus' ||
        attrName === 'rotation'
    ) {
        return 4;
    }
    if (attrName === 'icon' || attrName === 'panelTempRaw' || attrName === 'refreshSeq') {
        return 5;
    }
    return 4 + Buffer.byteLength(String(val), 'utf8');
};

const crc32 = (buf) => {
    let crc = 0xffffffff;
    for (const byte of buf) {
        crc ^= byte;
        for (let b = 0; b < 8; b++) {
            crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
        }
    }
    return (crc ^ 0xffffffff) >>> 0;
};

const parseCustomImage = (val) => {
    let rawInput = val;
    let format = 2;
    if (typeof val === 'object' && val !== null && !Buffer.isBuffer(val) && !Array.isArray(val)) {
        if (val.format !== undefined) {
            format = Number(val.format);
            if (format !== 1 && format !== 2) throw new Error(`Unsupported custom_image format ${format}`);
        }
        rawInput = val.data;
    }
    let bytes;
    if (Buffer.isBuffer(rawInput)) bytes = rawInput;
    else if (Array.isArray(rawInput)) bytes = Buffer.from(rawInput);
    else if (typeof rawInput === 'string') bytes = Buffer.from(rawInput.trim(), 'base64');
    else throw new Error('custom_image must contain base64 string or byte array');

    if (bytes.length > 7 && bytes[0] === 0x5a && bytes[1] === 0x42 && (bytes[2] === 1 || bytes[2] === 2)) {
        const expectedCrc = bytes.readUInt32LE(3);
        const payload = bytes.subarray(7);
        if (payload.length === 0 || payload.length > MAX_IMG_BYTES) {
            throw new Error(`custom_image payload size ${payload.length} outside 1..${MAX_IMG_BYTES}`);
        }
        if (crc32(payload) !== expectedCrc) throw new Error('custom_image CRC32 mismatch');
        return {bytes: payload, format: bytes[2]};
    }
    if (bytes.length === 0 || bytes.length > MAX_IMG_BYTES) {
        throw new Error(`custom_image payload size ${bytes.length} outside 1..${MAX_IMG_BYTES}`);
    }
    return {bytes, format};
};

const fzLocal = {
    zbee154_panel: {
        cluster: PANEL_CLUSTER,
        type: ['attributeReport', 'readResponse'],
        convert: (_model, msg) => {
            const result = {};
            for (let i = 0; i < LINE_KEYS.length; i++) {
                const key = LINE_KEYS[i];
                if (msg.data[key] !== undefined) result[key] = msg.data[key];
                else if (msg.data[i] !== undefined) result[key] = msg.data[i];
            }
            const rawAccent = msg.data.accent !== undefined ? msg.data.accent : msg.data[4];
            if (rawAccent !== undefined) result.accent = accentByValue[rawAccent] ?? 'normal';

            const rawTimeouts = msg.data.panelTimeouts !== undefined ? msg.data.panelTimeouts : msg.data[5];
            if (rawTimeouts !== undefined) result.panel_timeouts = rawTimeouts;

            const rawLed = msg.data.notifyLed !== undefined ? msg.data.notifyLed : msg.data[6];
            if (rawLed !== undefined) result.notify_led = ledByValue[rawLed] ?? 'off';

            const rawTemp = msg.data.panelTempRaw !== undefined ? msg.data.panelTempRaw : msg.data[7];
            if (rawTemp !== undefined) {
                result.panel_temp_raw = rawTemp;
                const signed = rawTemp > 0x7fff ? rawTemp - 0x10000 : rawTemp;
                result.panel_temp = Math.round((signed / 256) * 10) / 10;
            }

            const rawInvert = msg.data.invert !== undefined ? msg.data.invert : msg.data[8];
            if (rawInvert !== undefined) result.invert = Boolean(rawInvert);

            const rawIcon = msg.data.icon !== undefined ? msg.data.icon : msg.data[9];
            if (rawIcon !== undefined) result.icon = iconByValue[rawIcon] ?? 'none';

            const rawLayout = msg.data.layout !== undefined ? msg.data.layout : msg.data[10];
            if (rawLayout !== undefined) result.layout = layoutByValue[rawLayout] ?? 'classic';

            const rawSeq = msg.data.refreshSeq !== undefined ? msg.data.refreshSeq : msg.data[11];
            if (rawSeq !== undefined) result.refresh_seq = rawSeq;

            const rawStatus = msg.data.panelStatus !== undefined ? msg.data.panelStatus : msg.data[12];
            if (rawStatus !== undefined) result.panel_status = statusByValue[rawStatus] ?? 'ok';

            const rawRotation = msg.data.rotation !== undefined ? msg.data.rotation : msg.data[13];
            if (rawRotation !== undefined) result.rotation = rotationByValue[rawRotation] ?? '0';

            return Object.keys(result).length ? result : undefined;
        },
    },
};

const tzLocal = {
    zbee154_panel: {
        key: PANEL_KEYS,
        convertSet: async (entity, key, value, meta) => {
            const msg = meta.message ?? {};
            const presentKeys = PANEL_KEYS.filter(
                (k) => Object.prototype.hasOwnProperty.call(msg, k) && msg[k] !== undefined,
            );
            if (presentKeys.length > 0 && presentKeys[0] !== key) return;

            const keysToSend = presentKeys.length > 0 ? presentKeys : [key];
            const activeLayout = msg.layout ?? meta.state?.layout ?? 'classic';
            const payload = {};
            const state = {};

            for (const k of keysToSend) {
                const rawVal = presentKeys.length > 0 ? msg[k] : value;
                if (k === 'accent') {
                    const num = Object.prototype.hasOwnProperty.call(accentByName, rawVal) ? accentByName[rawVal] : 0;
                    payload.accent = num;
                    state.accent = accentByValue[num];
                } else if (k === 'notify_led') {
                    const num = Object.prototype.hasOwnProperty.call(ledByName, rawVal) ? ledByName[rawVal] : 0;
                    payload.notifyLed = num;
                    /* One-shot 5 s pulse: do not cache a persistent LED state */
                } else if (k === 'invert') {
                    const boolVal =
                        typeof rawVal === 'boolean'
                            ? rawVal
                            : rawVal === 'true' || rawVal === 1 || rawVal === 'ON' || rawVal === '1';
                    payload.invert = boolVal;
                    state.invert = boolVal;
                } else if (k === 'layout') {
                    const num = Object.prototype.hasOwnProperty.call(layoutByName, rawVal) ? layoutByName[rawVal] : 0;
                    payload.layout = num;
                    state.layout = layoutByValue[num];
                } else if (k === 'rotation') {
                    const cleanRot = String(rawVal ?? '0').replace(/°/g, '').trim();
                    const num = Object.prototype.hasOwnProperty.call(rotationByName, cleanRot) ? rotationByName[cleanRot] : 0;
                    payload.rotation = num;
                    state.rotation = rotationByValue[num];
                } else if (k === 'icon') {
                    const num = resolveIconId(rawVal);
                    payload.icon = num;
                    state.icon = iconByValue[num] ?? 'none';
                } else if (k === 'line1' && activeLayout === 'qr') {
                    const str = truncateUtf8Bytes(rawVal, MAX_QR_BYTES);
                    payload.line1 = str;
                    state.line1 = str;
                } else if (k === 'custom_image') {
                    const {bytes, format} = parseCustomImage(rawVal);
                    const sum = crc32(bytes);
                    let uploadStarted = false;
                    try {
                        await entity.command(PANEL_CLUSTER, 'imgBegin', {totalLen: bytes.length, crc32: sum, format});
                        uploadStarted = true;
                        for (let off = 0; off < bytes.length; off += IMG_CHUNK_BYTES) {
                            const chunk = Array.from(bytes.subarray(off, off + IMG_CHUNK_BYTES));
                            await entity.command(PANEL_CLUSTER, 'imgData', {offset: off, chunk});
                        }
                        await entity.command(PANEL_CLUSTER, 'imgEnd', {});
                        uploadStarted = false;
                    } catch (err) {
                        if (uploadStarted) {
                            await entity.command(PANEL_CLUSTER, 'imgAbort', {}).catch(() => undefined);
                        }
                        throw err;
                    }
                    if (msg.layout === undefined && meta.state?.layout !== 'custom') {
                        payload.layout = layoutByName.custom;
                        state.layout = 'custom';
                    }
                } else if (k === 'line4' && activeLayout === 'chart') {
                    const str = encodeChartPoints(rawVal);
                    payload.line4 = str;
                    state.line4 = str;
                } else {
                    const limit = k === 'line1' ? MAX_QR_BYTES : MAX_LINE_LEN;
                    const str = truncateUtf8Bytes(rawVal, limit);
                    payload[k] = str;
                    state[k] = str;
                }
            }
            const chunks = [];
            let currentChunk = {};
            let currentBytes = 3;

            for (const [attrName, attrVal] of Object.entries(payload)) {
                const attrBytes = estimateAttrBytes(attrName, attrVal);
                if (Object.keys(currentChunk).length > 0 && currentBytes + attrBytes > MAX_ZCL_BYTES) {
                    chunks.push(currentChunk);
                    currentChunk = {};
                    currentBytes = 3;
                }
                currentChunk[attrName] = attrVal;
                currentBytes += attrBytes;
            }
            if (Object.keys(currentChunk).length > 0) chunks.push(currentChunk);

            for (const chunk of chunks) {
                await entity.write(PANEL_CLUSTER, chunk);
            }
            return Object.keys(state).length ? {state} : undefined;
        },
        convertGet: async (entity, key) => {
            const attrMap = {
                notify_led: 'notifyLed',
                line1: 'line1',
                line2: 'line2',
                line3: 'line3',
                line4: 'line4',
                accent: 'accent',
                invert: 'invert',
                icon: 'icon',
                layout: 'layout',
                rotation: 'rotation',
            };
            const attr = attrMap[key];
            if (attr) {
                await entity.read(PANEL_CLUSTER, [attr]);
            }
        },
    },
    zbee154_panel_diag: {
        key: ['panel_timeouts', 'panel_temp_raw', 'panel_temp', 'refresh_seq', 'panel_status'],
        convertGet: async (entity, key) => {
            const attrMap = {
                panel_timeouts: 'panelTimeouts',
                panel_temp_raw: 'panelTempRaw',
                panel_temp: 'panelTempRaw',
                refresh_seq: 'refreshSeq',
                panel_status: 'panelStatus',
            };
            const attr = attrMap[key];
            if (attr) {
                await entity.read(PANEL_CLUSTER, [attr]);
            }
        },
    },
};

const definition = {
    fingerprint: [{modelID: 'ZBee154', manufacturerName: 'steanlab'}],
    model: 'ZBee154',
    vendor: 'steanlab',
    description: 'Hanshow Nebular 154 / 154R-N, Stellar Pro-154R-N, Polaris Pro-160SQ-NP 200x200 e-paper tag (ZBee154)',
    ota: true,
    extend: [
        battery({percentage: true, voltage: true, voltageReporting: false}),
        identify(),
        commandsOnOff({commands: ['toggle'], bind: true}),
        deviceAddCustomCluster(PANEL_CLUSTER, {
            name: PANEL_CLUSTER,
            ID: 0xfc00,
            attributes: {
                line1:         {name: 'line1',         ID: 0x0000, type: Zcl.DataType.CHAR_STR, write: true},
                line2:         {name: 'line2',         ID: 0x0001, type: Zcl.DataType.CHAR_STR, write: true},
                line3:         {name: 'line3',         ID: 0x0002, type: Zcl.DataType.CHAR_STR, write: true},
                line4:         {name: 'line4',         ID: 0x0003, type: Zcl.DataType.CHAR_STR, write: true},
                accent:        {name: 'accent',        ID: 0x0004, type: Zcl.DataType.UINT8,    write: true, max: 0xff},
                panelTimeouts: {name: 'panelTimeouts', ID: 0x0005, type: Zcl.DataType.UINT8},
                notifyLed:     {name: 'notifyLed',     ID: 0x0006, type: Zcl.DataType.UINT8,    write: true, max: 0xff},
                panelTempRaw:  {name: 'panelTempRaw',  ID: 0x0007, type: Zcl.DataType.UINT16},
                invert:        {name: 'invert',        ID: 0x0008, type: Zcl.DataType.BOOLEAN,  write: true},
                icon:          {name: 'icon',          ID: 0x0009, type: Zcl.DataType.UINT16,   write: true, max: 0xffff},
                layout:        {name: 'layout',        ID: 0x000a, type: Zcl.DataType.UINT8,    write: true, max: 0xff},
                refreshSeq:    {name: 'refreshSeq',    ID: 0x000b, type: Zcl.DataType.UINT16},
                panelStatus:   {name: 'panelStatus',   ID: 0x000c, type: Zcl.DataType.UINT8},
                rotation:      {name: 'rotation',      ID: 0x000d, type: Zcl.DataType.UINT8,    write: true, max: 0xff},
            },
            commands: {
                imgBegin: {
                    name: 'imgBegin',
                    ID: 0x10,
                    parameters: [
                        {name: 'totalLen', type: Zcl.DataType.UINT32},
                        {name: 'crc32', type: Zcl.DataType.UINT32},
                        {name: 'format', type: Zcl.DataType.UINT8},
                    ],
                },
                imgData: {
                    name: 'imgData',
                    ID: 0x11,
                    parameters: [
                        {name: 'offset', type: Zcl.DataType.UINT32},
                        {name: 'chunk', type: Zcl.BuffaloZclDataType.LIST_UINT8},
                    ],
                },
                imgEnd: {name: 'imgEnd', ID: 0x12, parameters: []},
                imgAbort: {name: 'imgAbort', ID: 0x13, parameters: []},
            },
            commandsResponse: {},
        }),
    ],
    fromZigbee: [fzLocal.zbee154_panel],
    toZigbee: [tzLocal.zbee154_panel, tzLocal.zbee154_panel_diag],
    configure: async (device, coordinatorEndpoint) => {
        const endpoint = device.getEndpoint(1);
        if (endpoint && endpoint.supportsInputCluster('genPollCtrl')) {
            try {
                await endpoint.bind('genPollCtrl', coordinatorEndpoint);
            } catch {
                // Ignore if sleepy device is unreachable
            }
        }
    },
    exposes: [
        e.enum('layout', ea.ALL, Object.keys(layoutByName)).withDescription('Display layout mode'),
        e.enum('icon', ea.ALL, Object.keys(iconByName)).withDescription('Icon for sensor/alert layouts'),
        e.text('line1', ea.ALL).withDescription('classic: Line 1 | sensor: Big value (23.4°C) | alert: Banner title | qr: URL/Wi-Fi (<=106B) | chart: Title'),
        e.text('line2', ea.ALL).withDescription('classic: Line 2 | sensor: Header | alert: Body 1 | qr: Caption | chart: Big value'),
        e.text('line3', ea.ALL).withDescription('classic: Line 3 | sensor: Subtitle | alert: Body 2 | chart: Footer'),
        e.text('line4', ea.ALL).withDescription('classic: Line 4 | sensor: Footer | alert: Body 3 | chart: Numeric array or comma-separated numbers'),
        e.text('custom_image', ea.SET).withDescription('Base64 UTF-8 ZBS1 multi-sensor 24h sparkline payload (<= 512 B)'),
        e.enum('accent', ea.ALL, ['normal', 'yellow', 'red']).withDescription('Accent / text colour'),
        e.binary('invert', ea.ALL, true, false).withDescription('Dark theme'),
        e.enum('rotation', ea.ALL, Object.keys(rotationByName)).withDescription('Display rotation (degrees)'),
        e.enum('notify_led', ea.SET, ['off', 'red', 'green', 'blue', 'yellow']).withDescription('One-shot pulse-blink LED alert (5 s)'),
        e.enum('panel_status', ea.STATE_GET, Object.values(statusByValue)).withDescription('Last panel operation status'),
        e.numeric('panel_timeouts', ea.STATE_GET).withValueMin(0).withValueMax(255).withDescription('Panel BUSY timeouts'),
        e.numeric('panel_temp', ea.STATE_GET).withUnit('°C').withDescription('Panel controller temperature'),
        e.numeric('panel_temp_raw', ea.STATE_GET).withDescription('Raw panel temperature register (CMD 0x40 / 0x1B)'),
        e.numeric('refresh_seq', ea.STATE_GET).withValueMin(0).withValueMax(65535).withDescription('Increments when EPD refresh completes'),
    ],
};

export default definition;