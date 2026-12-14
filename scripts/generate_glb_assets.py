#!/usr/bin/env python3
"""Generate optimized binary glTF 2.0 (.glb) assets for CardioSense AI:
1. apps/web/public/models/heart.glb     - Multi-chamber anatomical heart with aorta, pulmonary trunk & coronary vessels
2. apps/web/public/models/wearable.glb  - Chest-worn ESP32-C3 + AD8232 + MPU6050 central module & 3 chest electrodes
"""
from __future__ import annotations

import json
import math
import struct
from pathlib import Path
from typing import Dict, List, Tuple
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "apps/web/public/models"


def _compute_normals(positions: np.ndarray, indices: np.ndarray) -> np.ndarray:
    normals = np.zeros_like(positions, dtype=np.float32)
    tris = indices.reshape(-1, 3)
    v0 = positions[tris[:, 0]]
    v1 = positions[tris[:, 1]]
    v2 = positions[tris[:, 2]]
    fn = np.cross(v1 - v0, v2 - v0)
    for k in range(3):
        np.add.at(normals, tris[:, k], fn)
    norms = np.linalg.norm(normals, axis=1, keepdims=True)
    norms = np.where(norms < 1e-8, 1.0, norms)
    return (normals / norms).astype(np.float32)


def make_uv_sphere(rx: float, ry: float, rz: float, center: Tuple[float, float, float], stacks=24, slices=32, deform=None):
    verts = []
    idx = []
    cx, cy, cz = center
    for i in range(stacks + 1):
        v = i / stacks
        phi = v * math.pi
        for j in range(slices + 1):
            u = j / slices
            theta = u * 2.0 * math.pi
            x = math.sin(phi) * math.cos(theta) * rx
            y = math.cos(phi) * ry
            z = math.sin(phi) * math.sin(theta) * rz
            if deform is not None:
                x, y, z = deform(x, y, z, u, v)
            verts.append([cx + x, cy + y, cz + z])

    row = slices + 1
    for i in range(stacks):
        for j in range(slices):
            a = i * row + j
            b = a + row
            idx.extend([a, b, a + 1, b, b + 1, a + 1])
    pos = np.asarray(verts, dtype=np.float32)
    ind = np.asarray(idx, dtype=np.uint32)
    return pos, _compute_normals(pos, ind), ind


def make_tube(points: List[Tuple[float, float, float]], radii: List[float], radial_segs=14):
    pts = np.asarray(points, dtype=np.float64)
    n = len(pts)
    verts = []
    idx = []
    prev_normal = None
    for i in range(n):
        if i == 0:
            tangent = pts[1] - pts[0]
        elif i == n - 1:
            tangent = pts[-1] - pts[-2]
        else:
            tangent = pts[i + 1] - pts[i - 1]
        tangent = tangent / max(1e-8, np.linalg.norm(tangent))

        if prev_normal is None:
            up = np.array([0.0, 1.0, 0.0]) if abs(tangent[1]) < 0.9 else np.array([1.0, 0.0, 0.0])
            normal = np.cross(tangent, up)
            normal /= max(1e-8, np.linalg.norm(normal))
        else:
            normal = prev_normal - np.dot(prev_normal, tangent) * tangent
            if np.linalg.norm(normal) < 1e-6:
                normal = np.array([1.0, 0.0, 0.0])
            normal /= np.linalg.norm(normal)
        binormal = np.cross(tangent, normal)
        prev_normal = normal

        r = radii[i]
        for j in range(radial_segs + 1):
            ang = (j / radial_segs) * 2.0 * math.pi
            offset = (math.cos(ang) * normal + math.sin(ang) * binormal) * r
            verts.append((pts[i] + offset).tolist())

    row = radial_segs + 1
    for i in range(n - 1):
        for j in range(radial_segs):
            a = i * row + j
            b = a + row
            idx.extend([a, b, a + 1, b, b + 1, a + 1])

    pos = np.asarray(verts, dtype=np.float32)
    ind = np.asarray(idx, dtype=np.uint32)
    return pos, _compute_normals(pos, ind), ind


def make_box(sx: float, sy: float, sz: float, center: Tuple[float, float, float]):
    hx, hy, hz = sx / 2.0, sy / 2.0, sz / 2.0
    cx, cy, cz = center
    faces = [
        # normal, 4 corners
        ((0, 0, 1), [(-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz)]),
        ((0, 0, -1), [(hx, -hy, -hz), (-hx, -hy, -hz), (-hx, hy, -hz), (hx, hy, -hz)]),
        ((1, 0, 0), [(hx, -hy, hz), (hx, -hy, -hz), (hx, hy, -hz), (hx, hy, hz)]),
        ((-1, 0, 0), [(-hx, -hy, -hz), (-hx, -hy, hz), (-hx, hy, hz), (-hx, hy, -hz)]),
        ((0, 1, 0), [(-hx, hy, hz), (hx, hy, hz), (hx, hy, -hz), (-hx, hy, -hz)]),
        ((0, -1, 0), [(-hx, -hy, -hz), (hx, -hy, -hz), (hx, -hy, hz), (-hx, -hy, hz)]),
    ]
    verts, norms, idx = [], [], []
    for f_i, (nrm, corners) in enumerate(faces):
        base = f_i * 4
        for x, y, z in corners:
            verts.append([cx + x, cy + y, cz + z])
            norms.append(list(nrm))
        idx.extend([base, base + 1, base + 2, base, base + 2, base + 3])
    return np.asarray(verts, dtype=np.float32), np.asarray(norms, dtype=np.float32), np.asarray(idx, dtype=np.uint32)


def export_glb(path: Path, meshes: List[Tuple[str, np.ndarray, np.ndarray, np.ndarray, int]], materials: List[Dict]) -> None:
    bin_buf = bytearray()
    buffer_views = []
    accessors = []
    gltf_meshes = []
    nodes = []

    def append_bytes(raw: bytes, target: int) -> int:
        while len(bin_buf) % 4 != 0:
            bin_buf.append(0)
        offset = len(bin_buf)
        bin_buf.extend(raw)
        bv_idx = len(buffer_views)
        buffer_views.append({"buffer": 0, "byteOffset": offset, "byteLength": len(raw), "target": target})
        return bv_idx

    for idx_m, (name, pos, nrm, indices, mat_idx) in enumerate(meshes):
        bv_pos = append_bytes(pos.tobytes(), 34962)
        bv_nrm = append_bytes(nrm.tobytes(), 34962)
        bv_ind = append_bytes(indices.tobytes(), 34963)

        acc_pos = len(accessors)
        accessors.append({
            "bufferView": bv_pos,
            "componentType": 5126,
            "count": int(pos.shape[0]),
            "type": "VEC3",
            "min": pos.min(axis=0).tolist(),
            "max": pos.max(axis=0).tolist(),
        })
        acc_nrm = len(accessors)
        accessors.append({
            "bufferView": bv_nrm,
            "componentType": 5126,
            "count": int(nrm.shape[0]),
            "type": "VEC3",
        })
        acc_ind = len(accessors)
        accessors.append({
            "bufferView": bv_ind,
            "componentType": 5125,
            "count": int(indices.shape[0]),
            "type": "SCALAR",
        })

        gltf_meshes.append({
            "name": name,
            "primitives": [{
                "attributes": {"POSITION": acc_pos, "NORMAL": acc_nrm},
                "indices": acc_ind,
                "material": mat_idx,
            }],
        })
        nodes.append({"name": name, "mesh": idx_m})

    while len(bin_buf) % 4 != 0:
        bin_buf.append(0)

    gltf = {
        "asset": {"version": "2.0", "generator": "CardioSense-GLB-Generator"},
        "scene": 0,
        "scenes": [{"nodes": list(range(len(nodes)))}],
        "nodes": nodes,
        "meshes": gltf_meshes,
        "materials": materials,
        "buffers": [{"byteLength": len(bin_buf)}],
        "bufferViews": buffer_views,
        "accessors": accessors,
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_buf)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<II", len(bin_buf), 0x004E4942) + bytes(bin_buf)

    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(header + json_chunk + bin_chunk)


def build_heart_glb() -> None:
    # Anatomical ventricular body with tapered inferior-left apex & interventricular sulcus
    def ventricle_deform(x, y, z, u, v):
        taper = 0.58 + 0.42 * math.sin(v * math.pi)
        apex_shift = max(0.0, (0.35 - y) * 0.42)
        sulcus = 1.0 - 0.10 * math.exp(-((x - 0.05) ** 2) / 0.04) * (1.0 if z > 0 else 0.4)
        ripple = 1.0 + 0.025 * math.sin(u * math.pi * 6) * math.sin(v * math.pi * 4)
        return (x * taper * sulcus * ripple + apex_shift), y, z * taper * ripple

    lv = make_uv_sphere(0.68, 0.92, 0.62, (0.04, -0.14, 0.0), stacks=28, slices=36, deform=ventricle_deform)
    ra = make_uv_sphere(0.36, 0.34, 0.34, (-0.42, 0.55, 0.08), stacks=18, slices=24)
    la = make_uv_sphere(0.38, 0.32, 0.34, (0.36, 0.58, -0.08), stacks=18, slices=24)

    aorta = make_tube(
        [(0.02, 0.45, 0.05), (0.05, 0.85, 0.02), (0.18, 1.12, -0.05), (0.38, 1.08, -0.16), (0.44, 0.68, -0.26)],
        [0.19, 0.18, 0.17, 0.15, 0.14],
    )
    brachio = make_tube([(0.08, 1.04, 0.0), (0.02, 1.32, 0.02)], [0.06, 0.05], radial_segs=10)
    carotid = make_tube([(0.20, 1.12, -0.06), (0.22, 1.38, -0.07)], [0.05, 0.042], radial_segs=10)
    subclav = make_tube([(0.32, 1.10, -0.12), (0.39, 1.34, -0.16)], [0.05, 0.042], radial_segs=10)

    pulmonary = make_tube(
        [(-0.14, 0.42, 0.25), (-0.06, 0.78, 0.20), (0.12, 0.90, 0.10), (0.42, 0.88, 0.04)],
        [0.15, 0.14, 0.12, 0.10],
    )
    svc = make_tube([(-0.44, 0.58, 0.02), (-0.48, 1.18, -0.04)], [0.13, 0.12], radial_segs=12)

    # Anterior descending coronary artery wrapping heart surface
    lad = make_tube(
        [(0.06, 0.44, 0.46), (0.12, 0.12, 0.54), (0.20, -0.26, 0.46), (0.30, -0.62, 0.28)],
        [0.032, 0.028, 0.024, 0.018],
        radial_segs=8,
    )
    lcx = make_tube(
        [(0.08, 0.42, 0.44), (0.46, 0.28, 0.28), (0.56, 0.08, -0.10)],
        [0.028, 0.024, 0.018],
        radial_segs=8,
    )

    materials = [
        {
            "name": "Myocardium",
            "pbrMetallicRoughness": {"baseColorFactor": [0.56, 0.09, 0.16, 1.0], "metallicFactor": 0.08, "roughnessFactor": 0.42},
        },
        {
            "name": "AortaArterial",
            "pbrMetallicRoughness": {"baseColorFactor": [0.74, 0.12, 0.20, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.36},
        },
        {
            "name": "VenousBlue",
            "pbrMetallicRoughness": {"baseColorFactor": [0.22, 0.34, 0.52, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.45},
        },
        {
            "name": "CoronaryGlow",
            "pbrMetallicRoughness": {"baseColorFactor": [0.85, 0.18, 0.25, 1.0], "metallicFactor": 0.1, "roughnessFactor": 0.3},
            "emissiveFactor": [0.28, 0.02, 0.04],
        },
    ]

    meshes = [
        ("LeftRightVentricles", *lv, 0),
        ("RightAtrium", *ra, 0),
        ("LeftAtrium", *la, 0),
        ("AorticArch", *aorta, 1),
        ("Brachiocephalic", *brachio, 1),
        ("LeftCommonCarotid", *carotid, 1),
        ("LeftSubclavian", *subclav, 1),
        ("PulmonaryTrunk", *pulmonary, 2),
        ("SuperiorVenaCava", *svc, 2),
        ("CoronaryLAD", *lad, 3),
        ("CoronaryLCx", *lcx, 3),
    ]
    export_glb(OUT_DIR / "heart.glb", meshes, materials)


def build_wearable_glb() -> None:
    # Central chest electronics enclosure + internal ESP32-C3 / AD8232 / MPU6050 + 3 electrode leads
    chassis = make_box(1.36, 0.88, 0.26, (0.0, 0.0, 0.0))
    pcb = make_box(1.20, 0.72, 0.05, (0.0, 0.0, 0.135))
    esp32 = make_box(0.44, 0.36, 0.08, (-0.28, 0.08, 0.18))
    ad8232 = make_box(0.24, 0.24, 0.06, (0.28, 0.12, 0.17))
    mpu6050 = make_box(0.18, 0.18, 0.05, (0.28, -0.18, 0.17))
    lipo = make_box(0.46, 0.24, 0.08, (-0.26, -0.22, 0.17))

    # 3 electrode cables & pads: RA (-1.35, 0.72), LA (+1.35, 0.72), RL (+1.10, -1.05)
    wire_ra = make_tube([(-0.55, 0.25, 0.0), (-0.95, 0.52, -0.04), (-1.35, 0.72, -0.06)], [0.025, 0.025, 0.025], 8)
    wire_la = make_tube([(0.55, 0.25, 0.0), (0.95, 0.52, -0.04), (1.35, 0.72, -0.06)], [0.025, 0.025, 0.025], 8)
    wire_rl = make_tube([(0.32, -0.40, 0.0), (0.72, -0.78, -0.04), (1.10, -1.05, -0.06)], [0.025, 0.025, 0.025], 8)

    pad_ra = make_uv_sphere(0.22, 0.22, 0.05, (-1.35, 0.72, -0.06), stacks=12, slices=18)
    pad_la = make_uv_sphere(0.22, 0.22, 0.05, (1.35, 0.72, -0.06), stacks=12, slices=18)
    pad_rl = make_uv_sphere(0.22, 0.22, 0.05, (1.10, -1.05, -0.06), stacks=12, slices=18)

    materials = [
        {"name": "NavyEnclosure", "pbrMetallicRoughness": {"baseColorFactor": [0.055, 0.10, 0.17, 1.0], "metallicFactor": 0.25, "roughnessFactor": 0.45}},
        {"name": "MedicalPcb", "pbrMetallicRoughness": {"baseColorFactor": [0.10, 0.22, 0.18, 1.0], "metallicFactor": 0.2, "roughnessFactor": 0.5}},
        {"name": "RfShieldMetal", "pbrMetallicRoughness": {"baseColorFactor": [0.76, 0.79, 0.84, 1.0], "metallicFactor": 0.85, "roughnessFactor": 0.25}},
        {"name": "EcgRedAccent", "pbrMetallicRoughness": {"baseColorFactor": [0.77, 0.07, 0.18, 1.0], "metallicFactor": 0.15, "roughnessFactor": 0.35}},
        {"name": "ElectrodeWhite", "pbrMetallicRoughness": {"baseColorFactor": [0.97, 0.96, 0.94, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.4}},
        {"name": "LeadSlate", "pbrMetallicRoughness": {"baseColorFactor": [0.29, 0.33, 0.41, 1.0], "metallicFactor": 0.1, "roughnessFactor": 0.55}},
    ]

    meshes = [
        ("CentralModuleChassis", *chassis, 0),
        ("MainPcb", *pcb, 1),
        ("Esp32C3Module", *esp32, 2),
        ("Ad8232EcgSensor", *ad8232, 3),
        ("Mpu6050Imu", *mpu6050, 2),
        ("LiPo2000mAhCell", *lipo, 5),
        ("LeadWireRA", *wire_ra, 5),
        ("LeadWireLA", *wire_la, 5),
        ("LeadWireRL", *wire_rl, 3),
        ("ElectrodePadRA", *pad_ra, 4),
        ("ElectrodePadLA", *pad_la, 4),
        ("ElectrodePadRL", *pad_rl, 3),
    ]
    export_glb(OUT_DIR / "wearable.glb", meshes, materials)


if __name__ == "__main__":
    build_heart_glb()
    build_wearable_glb()
    print("Generated:", OUT_DIR / "heart.glb", (OUT_DIR / "heart.glb").stat().st_size, "bytes")
    print("Generated:", OUT_DIR / "wearable.glb", (OUT_DIR / "wearable.glb").stat().st_size, "bytes")
