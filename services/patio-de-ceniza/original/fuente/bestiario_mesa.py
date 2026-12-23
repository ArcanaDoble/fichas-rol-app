"""Instantánea local de lectura del bestiario Roguelite de NOMA."""
import hashlib
import io
import json
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen

from PIL import Image, ImageOps


ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "arte" / "bestiario"
COLLECTION = "https://firestore.googleapis.com/v1/projects/base-de-datos-noma/databases/(default)/documents/rogueliteEnemies"


def decode(value):
    kind, item = next(iter(value.items()))
    if kind == "mapValue":
        return {k: decode(v) for k, v in item.get("fields", {}).items()}
    if kind == "arrayValue":
        return [decode(v) for v in item.get("values", [])]
    if kind == "integerValue":
        return int(item)
    return item


def portrait(url):
    if not url:
        return ""
    parsed = urlsplit(url)
    if parsed.scheme != "https" or parsed.hostname not in ("firebasestorage.googleapis.com", "storage.googleapis.com"):
        return ""
    name = hashlib.sha256(url.encode()).hexdigest()[:24] + ".webp"
    path = DEST / name
    if not path.exists():
        with urlopen(Request(url), timeout=14) as response:
            with Image.open(io.BytesIO(response.read())) as source:
                photo = ImageOps.exif_transpose(source).convert("RGBA")
                photo.thumbnail((640, 640), Image.Resampling.LANCZOS)
                stream = io.BytesIO()
                photo.save(stream, "WEBP", quality=89, method=5)
                path.with_suffix(".tmp").write_bytes(stream.getvalue())
                path.with_suffix(".tmp").replace(path)
    return "/retratos/" + name


def pieces(slots):
    result = []
    for slot in slots or []:
        if not isinstance(slot, dict):
            continue
        item = slot.get("payload") or slot
        name = item.get("nombre") or item.get("name")
        if not name:
            continue
        traits = item.get("rasgos") or item.get("traits") or []
        if isinstance(traits, list):
            traits = ", ".join(str(t.get("name") or t.get("nombre") or "") if isinstance(t, dict) else str(t) for t in traits)
        result.append({"name": name, "damage": (item.get("dano") or item.get("damage") or "").strip(),
                       "art": portrait(item.get("image") or item.get("imageSource")),
                       "range": item.get("alcance") or item.get("range") or "",
                       "description": (item.get("descripcion") or item.get("description") or "").strip(),
                       "traits": traits, "cost": item.get("actionCost"), "defense": item.get("defenseClass")})
    return result


def boss_inlay(template):
    """Distintivo del retrato. No modifica la iniciativa ni la plantilla de combate."""
    return template.get("boss") is True or any(
        str(template.get(field, "")).strip().casefold() in ("jefe", "boss")
        for field in ("role", "category", "categoria")
    )


def refresh():
    DEST.mkdir(parents=True, exist_ok=True)
    monsters, token = [], ""
    while True:
        query = {"pageSize": 100}
        if token:
            query["pageToken"] = token
        with urlopen(COLLECTION + "?" + urlencode(query), timeout=12) as response:
            page = json.load(response)
        for document in page.get("documents", []):
            key = document["name"].rsplit("/", 1)[-1]
            row = decode({"mapValue": {"fields": document["fields"]}})
            art = portrait(row.get("image") or row.get("imageSource") or row.get("headerImage"))
            monsters.append({"id": key, "name": row.get("name") or key, "art": art,
                             "description": row.get("description") or "", "rarity": row.get("rarity") or "",
                             **({"boss": True} if boss_inlay(row) else {}),
                             "stats": row.get("stats") or {}, "threat": row.get("threatDie") or "",
                             "order": row.get("sortOrder") or 0, "equipment": pieces(row.get("equipmentSlots")),
                             "abilities": pieces(row.get("abilitySlots"))})
        token = page.get("nextPageToken")
        if not token:
            break
    monsters.sort(key=lambda m: (m["order"], m["name"].casefold()))
    snapshot = {"fetched": datetime.now(timezone.utc).isoformat(timespec="seconds"), "enemies": monsters}
    path = DEST / "catalogo.json"
    path.with_suffix(".tmp").write_text(json.dumps(snapshot, ensure_ascii=False, indent=2), encoding="utf-8")
    path.with_suffix(".tmp").replace(path)
    return snapshot


def cached():
    return json.loads((DEST / "catalogo.json").read_text(encoding="utf-8"))


if __name__ == "__main__":
    for enemy in refresh()["enemies"]:
        print(enemy["name"], "-", enemy["stats"].get("vida", {}).get("current"), "de vida")
