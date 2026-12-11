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
    manifest_path = work / "scan-manifest.json"
    manifest = {}
    if manifest_path.is_file():
        try:
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        except (ValueError, OSError):
            manifest = {}
    image_count = len(list(images.glob("*.jpg"))) + len(list(images.glob("*.jpeg")))
    if image_count < 20:
        fail(f"Túl kevés kép a megbízható rekonstrukcióhoz ({image_count}/20). Készíts több, átfedő képet.")
    requested_quality = manifest.get("reconstructionQuality", "balanced")
    quality = "high" if requested_quality == "high" and image_count >= 100 else "medium"
    emit(8, f"COLMAP: {image_count} kép elemzése, {quality} részletesség…")
    run([colmap, "automatic_reconstructor", "--workspace_path", str(work),
         "--image_path", str(images), "--quality", quality, "--mesher", "poisson"])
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
        "for obj in bpy.context.selected_objects:\n"
        "    if obj.type == 'MESH':\n"
        "        obj.data.validate(clean_customdata=True)\n"
        "        for poly in obj.data.polygons: poly.use_smooth = True\n"
        "bpy.ops.export_scene.gltf(filepath=str(dst), export_format='GLB', use_selection=True, export_apply=True, export_attributes=True)\n",
        encoding="utf-8")
    run([blender, "--background", "--python", str(exporter), "--", str(model), str(glb)])
    if not glb.is_file() or glb.stat().st_size < 1024:
        fail("A Blender nem készített érvényes GLB-fájlt.")
    emit(100, "Elkészült a helyi 3D modell.")
    print(json.dumps({"ok": True, "modelPath": str(glb), "sizeBytes": glb.stat().st_size,
                      "format": "glb", "imageCount": image_count, "quality": quality,
                      "appearance": "vertex-color-if-present",
                      "note": "Helyi mesh; fotóalapú UV-textúrázás külön textúrázó eszköz nélkül nem garantált."}), flush=True)

if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        fail(str(exc))
