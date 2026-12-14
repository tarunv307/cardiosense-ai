# CardioSense BLE GATT Protocol (`v1`)

Machine-readable source of truth: [`shared/protocols/ble-gatt.json`](../shared/protocols/ble-gatt.json)

- **Advertised Name Prefix:** `CardioSense-` (e.g., `CardioSense-A1B2`)
- **Primary Service UUID:** `6e400001-b5a3-f393-e0a9-e50e24dcca9e`
- **Preferred MTU:** `247` bytes

## Characteristics

| Name | UUID | Properties | Payload |
|---|---|---|---|
| ECG Batch Stream | `6e400002-b5a3-f393-e0a9-e50e24dcca9e` | `NOTIFY` | 68-byte little-endian binary packet (`25` samples @ `250 Hz` = 100 ms/packet) |
| Motion & Fall | `6e400003-b5a3-f393-e0a9-e50e24dcca9e` | `NOTIFY` | 28-byte little-endian binary packet (`50 Hz` MPU6050 summary) |
| Device Control | `6e400004-b5a3-f393-e0a9-e50e24dcca9e` | `WRITE`, `READ` | UTF-8 commands: `TIME_SYNC:<epoch_ms>`, `START_STREAM`, `STOP_STREAM`, `SET_WIFI:<ssid>,<pass>` |
| Device Status | `6e400005-b5a3-f393-e0a9-e50e24dcca9e` | `READ`, `NOTIFY` | UTF-8 JSON diagnostics (`fw`, `hw`, `batt`, `leadOff`, `dropped`) |

## ECG Batch Packet (`68 bytes`, Little-Endian)
- `0..0` (`uint8`): `version` (`0x01`)
- `1..1` (`uint8`): `flags` (`bit0=leadOffPlus`, `bit1=leadOffMinus`, `bit2=motionArtifact`, `bit3=fallSuspected`, `bit4=wifiFallbackActive`)
- `2..3` (`uint16`): `sampleRateHz` (`250`)
- `4..7` (`uint32`): `sequenceNumber` (monotonic)
- `8..15` (`uint64`): `timestampMs` (UTC epoch ms once `TIME_SYNC` sent)
- `16..16` (`uint8`): `sampleCount` (`25`)
- `17..17` (`uint8`): `batteryPct` (`0..100`, or `255` = `UNAVAILABLE`)
- `18..67` (`int16[25]`): `samplesRawAdc` (`0..4095`, or `-1` during lead-off/dropped sample)
