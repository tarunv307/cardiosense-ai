# Hardware Architecture & Wiring Guide

## Bill of Materials (Exact)
1. **ESP32-C3 DevKit** (RISC-V single-core MCU with BLE 5.0 & Wi-Fi)
2. **AD8232 Single-Lead Heart Rate Monitor Front-End**
3. **Three Ag/AgCl Chest Electrodes** (RA, LA, RL)
4. **MPU6050 6-Axis Accelerometer + Gyroscope**
5. **HT7333-A 3.3V Low-Dropout Voltage Regulator** (low quiescent current, clean analog rail)
6. **2000 mAh 3.7V LiPo Battery** + **TP4056 / DW01A Protection & Charging Circuit**

> **Product Form Factor:** Compact chest-worn central module with 3 snap/cable chest electrodes. Not a smartwatch or wrist wearable.

## ESP32-C3 Pin Mapping (`firmware/CardioSense/config.h`)

| Signal | ESP32-C3 Pin | Peripheral | Notes |
|---|---|---|---|
| AD8232 `OUTPUT` | `GPIO0` | `ADC1_CH0` | **Must be ADC1** (`GPIO0..4`). `GPIO5` is `ADC2` and conflicts with Wi-Fi. |
| AD8232 `LO+` | `GPIO1` | Digital Input | High when positive electrode is disconnected. |
| AD8232 `LO-` | `GPIO2` | Digital Input | High when negative electrode is disconnected. Verify strapping behavior on your DevKit. |
| AD8232 `SDN` | `GPIO3` | Digital Output | Driven `HIGH` during acquisition. |
| Battery Sense | `GPIO4` | `ADC1_CH4` | Optional 2:1 resistor divider from `VBAT`. Keep `ENABLE_BATTERY_ADC 0` if unpopulated. |
| MPU6050 `SDA` | `GPIO8` | I2C SDA | Verify 4.7kΩ pull-up to 3.3V. |
| MPU6050 `SCL` | `GPIO9` | I2C SCL | `GPIO9` is boot-mode strapping pin on ESP32-C3; pull-up keeps it HIGH at boot. |
| Status LED | `GPIO10` | Digital Output | Lit when BLE gateway is connected. |

## Chest Electrode Placement (3-Lead)
- **RA (White / Right Chest):** Just below the right clavicle.
- **LA (Black / Left Chest):** Just below the left clavicle.
- **RL (Red / Lower Left Rib):** Lower left rib cage (reference drive).
