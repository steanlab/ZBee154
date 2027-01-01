"""ZHA quirk for ZBee154 (Hanshow Nebular 154 Zigbee e-paper tag, steanlab)."""

import zigpy.types as t
from zigpy.zcl import foundation
from zigpy.zcl.foundation import BaseAttributeDefs, ZCLAttributeDef

from zhaquirks.builder import EntityPlatform, EntityType, QuirkBuilder
from zhaquirks.clusters import CustomCluster


class ZBee154PanelAccent(t.enum8):
    Normal = 0x00
    Yellow = 0x01
    Red = 0x02


class ZBee154PanelLed(t.enum8):
    Off = 0x00
    Red = 0x01
    Green = 0x02
    Blue = 0x03
    Yellow = 0x04


class ZBee154PanelLayout(t.enum8):
    Classic = 0x00
    Sensor = 0x01
    Alert = 0x02
    QR = 0x03
    Chart = 0x04
    Custom = 0x05


class ZBee154PanelStatus(t.enum8):
    OK = 0x00
    Refreshing = 0x01
    LowBatterySkip = 0x02
    BusyTimeout = 0x03
    QRError = 0x04
    ImgError = 0x05


class ZBee154PanelRotation(t.enum8):
    Rotate0 = 0x00
    Rotate90 = 0x01
    Rotate180 = 0x02
    Rotate270 = 0x03


class ZBee154PanelCluster(CustomCluster):
    """Cluster 0xFC00: e-paper panel layouts, icons, text, accent, diagnostics, and LED notifications."""

    cluster_id = 0xFC00
    name = "ZBee154 Panel"
    ep_attribute = "zbee154_panel"
    manufacturer_id_override = foundation.ZCLHeader.NO_MANUFACTURER_ID

    class AttributeDefs(BaseAttributeDefs):
        line1 = ZCLAttributeDef(
            id=0x0000, type=t.CharacterString, access="rw", is_manufacturer_specific=False
        )
        line2 = ZCLAttributeDef(
            id=0x0001, type=t.CharacterString, access="rw", is_manufacturer_specific=False
        )
        line3 = ZCLAttributeDef(
            id=0x0002, type=t.CharacterString, access="rw", is_manufacturer_specific=False
        )
        line4 = ZCLAttributeDef(
            id=0x0003, type=t.CharacterString, access="rw", is_manufacturer_specific=False
        )
        # Firmware registers these attributes as ZCL_DATA_TYPE_UINT8 (0x20), not enum8 (0x30)
        accent = ZCLAttributeDef(
            id=0x0004, type=t.uint8_t, access="rw", is_manufacturer_specific=False
        )
        panel_timeouts = ZCLAttributeDef(
            id=0x0005, type=t.uint8_t, access="rp", is_manufacturer_specific=False
        )
        notify_led = ZCLAttributeDef(
            id=0x0006, type=t.uint8_t, access="rw", is_manufacturer_specific=False
        )
        panel_temp_raw = ZCLAttributeDef(
            id=0x0007, type=t.uint16_t, access="rp", is_manufacturer_specific=False
        )
        invert = ZCLAttributeDef(
            id=0x0008, type=t.Bool, access="rw", is_manufacturer_specific=False
        )
        icon = ZCLAttributeDef(
            id=0x0009, type=t.uint16_t, access="rw", is_manufacturer_specific=False
        )
        layout = ZCLAttributeDef(
            id=0x000A, type=t.uint8_t, access="rw", is_manufacturer_specific=False
        )
        refresh_seq = ZCLAttributeDef(
            id=0x000B, type=t.uint16_t, access="rp", is_manufacturer_specific=False
        )
        panel_status = ZCLAttributeDef(
            id=0x000C, type=t.uint8_t, access="rp", is_manufacturer_specific=False
        )
        rotation = ZCLAttributeDef(
            id=0x000D, type=t.uint8_t, access="rw", is_manufacturer_specific=False
        )


(
    QuirkBuilder("steanlab", "ZBee154")
    .replaces(ZBee154PanelCluster, endpoint_id=1)
    .enum(
        "layout",
        ZBee154PanelLayout,
        cluster_id=ZBee154PanelCluster.cluster_id,
        endpoint_id=1,
        translation_key="layout",
        fallback_name="Layout",
    )
    .number(
        "icon",
        cluster_id=ZBee154PanelCluster.cluster_id,
        endpoint_id=1,
        min_value=0,
        max_value=32,
        step=1,
        translation_key="icon",
        fallback_name="Icon ID",
    )
    .enum(
        "accent",
        ZBee154PanelAccent,
        cluster_id=ZBee154PanelCluster.cluster_id,
        endpoint_id=1,
        translation_key="accent",
        fallback_name="Accent",
    )
    .enum(
        "notify_led",
        ZBee154PanelLed,
        cluster_id=ZBee154PanelCluster.cluster_id,
        endpoint_id=1,
        translation_key="notify_led",
        fallback_name="Notify LED",
    )
    .switch(
        "invert",
        cluster_id=ZBee154PanelCluster.cluster_id,
        endpoint_id=1,
        translation_key="invert",
        fallback_name="Invert",
    )
    .enum(
        "rotation",
        ZBee154PanelRotation,
        cluster_id=ZBee154PanelCluster.cluster_id,
        endpoint_id=1,
        translation_key="rotation",
        fallback_name="Rotation",
    )
    .enum(
        "panel_status",
        ZBee154PanelStatus,
        cluster_id=ZBee154PanelCluster.cluster_id,
        endpoint_id=1,
        entity_platform=EntityPlatform.SENSOR,
        entity_type=EntityType.DIAGNOSTIC,
        translation_key="panel_status",
        fallback_name="Panel status",
    )
    .sensor(
        "panel_timeouts",
        cluster_id=ZBee154PanelCluster.cluster_id,
        endpoint_id=1,
        entity_type=EntityType.DIAGNOSTIC,
        translation_key="panel_timeouts",
        fallback_name="Panel timeouts",
    )
    .sensor(
        "panel_temp_raw",
        cluster_id=ZBee154PanelCluster.cluster_id,
        endpoint_id=1,
        entity_type=EntityType.DIAGNOSTIC,
        translation_key="panel_temp_raw",
        fallback_name="Panel temp raw",
    )
    .sensor(
        "refresh_seq",
        cluster_id=ZBee154PanelCluster.cluster_id,
        endpoint_id=1,
        entity_type=EntityType.DIAGNOSTIC,
        translation_key="refresh_seq",
        fallback_name="Refresh seq",
    )
    .add_to_registry()
)