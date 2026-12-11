#!/usr/bin/env python3
"""Offline COLMAP + Blender reconstruction worker for SeakR Jarvis scans."""
import json, os, shutil, subprocess, sys, zipfile
from pathlib import Path

def emit(percent, message):
    print(f"PROGRESS:{percent}:{message}", flush=True)

def fail(message):
    print(message, file=sys.stderr, flush=True)
    raise SystemExit(2)

def safe_extract(archive, target):
    root = target.resolve()
    with zipfile.ZipFile(archive) as zf:
        for info in zf.infolist():
            name = Path(info.filename)
            if name.is_absolute() or ".." in name.parts:
                raise ValueError("A ZIP nem biztonságos elérési utat tartalmaz.")
            dest = (root / name).resolve()
            if dest != root and root not in dest.parents:
                raise ValueError("A ZIP a célmappán kívülre mutató fájlt tartalmaz.")
            if info.is_dir():
                dest.mkdir(parents=True, exist_ok=True)
            else:
                dest.parent.mkdir(parents=True, exist_ok=True)
                with zf.open(info) as src, dest.open("wb") as out:
                    shutil.copyfileobj(src, out)

def run(command):
    proc = subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                            text=True, errors="replace")
    tail = []
    for line in proc.stdout:
        line = line.rstrip()
        if line:
            tail.append(line)
            tail = tail[-35:]
    code = proc.wait()
    if code:
        raise RuntimeError("\n".join(tail) or f"A folyamat hibakóddal állt le: {code}")

def main():
    if len(sys.argv) != 3:
        fail("Használat: scan-reconstructor.py input.zip output-folder")
    archive, output_root = Path(sys.argv[1]).expanduser().resolve(), Path(sys.argv[2]).expanduser().resolve()
    if not archive.is_file() or archive.suffix.lower() != ".zip":
        fail("Érvényes szkennelési ZIP-fájlt válassz.")
    colmap, blender = shutil.which("colmap"), shutil.which("blender")
    if not colmap or not blender:
        missing = [name for name, value in (("COLMAP", colmap), ("Blender", blender)) if not value]
        fail("Hiányzó helyi program: " + ", ".join(missing) +
             ". Telepítsd a COLMAP-ot és a Blendert, majd indítsd újra a SeakR-t.")
    output_root.mkdir(parents=True, exist_ok=True)
    work = output_root / ("seakr-scan-work-" + str(os.getpid()))
    images, dense = work / "images", work / "dense"
    work.mkdir(parents=True, exist_ok=False)
    emit(3, "A képadatkészlet biztonságos kicsomagolása…")
    safe_extract(archive, work)
    if not images.is_dir() or not list(images.glob("*.jpg")) and not list(images.glob("*.jpeg")):
        fail("A ZIP nem tartalmaz images/frame-XXXX.jpg képeket.")
    emit(8, "COLMAP: kamerák és képpont-egyezések keresése…")
    run([colmap, "automatic_reconstructor", "--workspace_path", str(work),
         "--image_path", str(images), "--quality", "low", "--mesher", "poisson"])
    candidates = [dense / "0" / "meshed-poisson.ply", dense / "meshed-poisson.ply",
                  dense / "0" / "fused.ply"]
    model = next((p for p in candidates if p.is_file()), None)
    if not model:
        fail("A COLMAP nem készített mesh-fájlt. Ellenőrizd a képek átfedését és fényviszonyait.")
    emit(88, "A rekonstrukció GLB formátumba alakítása Blenderrel…")
    glb = output_root / (archive.stem + ".glb")
    exporter = work / "export_glb.py"
    exporter.write_text(
        "import bpy, sys\nfrom pathlib import Path\n"
        "src=Path(sys.argv[-2]); dst=Path(sys.argv[-1])\n"
        "bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)\n"
        "if hasattr(bpy.ops.wm, 'ply_import'): bpy.ops.wm.ply_import(filepath=str(src))\n"
        "else: bpy.ops.import_mesh.ply(filepath=str(src))\n"
        "bpy.ops.object.select_all(action='SELECT')\n"
        "bpy.ops.export_scene.gltf(filepath=str(dst), export_format='GLB', use_selection=True)\n",
        encoding="utf-8")
    run([blender, "--background", "--python", str(exporter), "--", str(model), str(glb)])
    if not glb.is_file() or glb.stat().st_size < 1024:
        fail("A Blender nem készített érvényes GLB-fájlt.")
    emit(100, "Elkészült a helyi 3D modell.")
    print(json.dumps({"ok": True, "modelPath": str(glb), "sizeBytes": glb.stat().st_size,
                      "format": "glb", "appearance": "vertex-color-if-present",
                      "note": "Helyi mesh; UV-fotótextúra nem garantált."}), flush=True)

if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        fail(str(exc))
