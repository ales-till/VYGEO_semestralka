#!/usr/bin/env python3
"""
mbtiles_to_tiles.py
-------------------
Rozbalí rastrové dlaždice z MBTiles do složek {z}/{x}/{y}.<přípona>,
které umí přímo načíst Leaflet (L.tileLayer) i statický hosting (GitHub Pages).

Dlaždice se nepřekódovávají (webp zůstane webp, bez ztráty kvality).
MBTiles ukládá osu Y od jihu (TMS), Leaflet ji čeká od severu (XYZ),
proto skript číslo řádku přepočítá:  y_xyz = 2**z - 1 - tile_row

Použití (z kořene projektu):
    python tools/mbtiles_to_tiles.py data/Orto_tiles.mbtiles
    python tools/mbtiles_to_tiles.py data/Orto_tiles.mbtiles -o data/tiles --clean

Skript nepotřebuje žádné další knihovny (jen Python 3.8+).
"""
import argparse
import gzip
import shutil
import sqlite3
import sys
from pathlib import Path

# Přípona podle formátu uvedeného v metadatech MBTiles
EXTENSIONS = {"webp": "webp", "png": "png", "jpg": "jpg", "jpeg": "jpg"}


def sniff_extension(data: bytes):
    """Záloha: formát poznáme podle začátku dat, když chybí v metadatech."""
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "png"
    if data[:3] == b"\xff\xd8\xff":
        return "jpg"
    return None


def read_metadata(con):
    try:
        return dict(con.execute("SELECT name, value FROM metadata"))
    except sqlite3.Error:
        return {}


def main():
    parser = argparse.ArgumentParser(description="Rozbalí MBTiles do složek {z}/{x}/{y}.webp")
    parser.add_argument("mbtiles", type=Path, help="vstupní soubor .mbtiles")
    parser.add_argument("-o", "--output", type=Path, default=Path("data/tiles"),
                        help="cílová složka (výchozí: data/tiles)")
    parser.add_argument("--keep-tms", action="store_true",
                        help="neotáčet osu Y (v Leafletu pak nastavit tms: true)")
    parser.add_argument("--clean", action="store_true",
                        help="před rozbalením smazat obsah cílové složky")
    args = parser.parse_args()

    if not args.mbtiles.is_file():
        sys.exit(f"Chyba: soubor {args.mbtiles} neexistuje.")

    # Otevřeno jen pro čtení, soubor se nijak nemění.
    con = sqlite3.connect(f"file:{args.mbtiles.resolve().as_posix()}?mode=ro", uri=True)
    meta = read_metadata(con)

    fmt = (meta.get("format") or "").lower()
    extension = EXTENSIONS.get(fmt)
    if fmt in ("pbf", "mvt"):
        sys.exit("Chyba: soubor obsahuje vektorové dlaždice (pbf). Skript je jen pro rastry.")

    if args.clean and args.output.exists():
        shutil.rmtree(args.output)
    args.output.mkdir(parents=True, exist_ok=True)

    counts = {}      # zoom -> počet dlaždic
    sizes = {}       # zoom -> bajty
    total = 0
    unknown = 0

    cursor = con.execute("SELECT zoom_level, tile_column, tile_row, tile_data FROM tiles")
    for z, x, row, data in cursor:
        if data[:2] == b"\x1f\x8b":        # dlaždice zabalená gzipem
            data = gzip.decompress(data)
        ext = extension or sniff_extension(data)
        if ext is None:
            unknown += 1
            continue
        extension = extension or ext        # první rozpoznaný formát platí pro všechny

        y = row if args.keep_tms else (2 ** z) - 1 - row
        target = args.output / str(z) / str(x) / f"{y}.{ext}"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)

        counts[z] = counts.get(z, 0) + 1
        sizes[z] = sizes.get(z, 0) + len(data)
        total += 1
    con.close()

    if total == 0:
        sys.exit("Chyba: nebyla nalezena žádná dlaždice.")

    # ---- Shrnutí a hodnoty pro config.js ------------------------------------
    print(f"Hotovo: {total} dlaždic ({sum(sizes.values()) / 1e6:.1f} MB) -> {args.output}")
    for z in sorted(counts):
        print(f"  zoom {z:>2}: {counts[z]:>5} dlaždic, {sizes[z] / 1e6:6.2f} MB")
    if unknown:
        print(f"Pozor: {unknown} dlaždic mělo neznámý formát a byly přeskočeny.")

    print("\nHodnoty pro js/config.js (sekce orto):")
    print(f"  url: '{args.output.as_posix()}/{{z}}/{{x}}/{{y}}.{extension}'")
    print(f"  minZoom: {min(counts)},  maxZoom: {max(counts)}")
    bounds = meta.get("bounds")
    if bounds:
        west, south, east, north = (float(v) for v in bounds.split(","))
        print(f"  bounds: [[{south:.6f}, {west:.6f}], [{north:.6f}, {east:.6f}]]")
    if args.keep_tms:
        print("  tms: true")


if __name__ == "__main__":
    main()
