"""Generate the site's photos with Gemini (Nano Banana 2.1). Fictional people only.

Usage:  python3 tools/gen_images.py [name ...]   (key: $GEMINI_IMAGE_KEY, ~/.config/pf-ready/gemini_key, or $GEMINI_API_KEY)
Writes: tools/gen/<name>.png  (originals; tools/make_specimens.py and the site use resized copies)

All generated images carry Google's SynthID watermark. No real person, brand, logo
or government emblem is requested.
"""
import base64, json, os, pathlib, sys, urllib.error, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT / "gen"
OUT.mkdir(exist_ok=True)
MODEL = "gemini-nano-banana-2.1"
STYLE = (
    "Photorealistic editorial photograph, natural soft daylight, 50mm lens, shallow depth of field, "
    "warm and hopeful mood, clean modern Indian setting. No text, no words, no logos, no brand names, "
    "no government emblems, no watermarks drawn in the image."
)
PORTRAIT = (
    "Passport-style head-and-shoulders portrait photo of a fictional person, facing the camera, gentle natural smile, "
    "even soft studio light, plain very light grey-blue background, sharp focus on the face. "
)

JOBS = {
    "person-A": ("3:4", PORTRAIT + "A 38-year-old South Indian woman, schoolteacher, dark hair neatly tied back, small red bindi, "
                 "wearing a teal cotton saree blouse. " + STYLE),
    "person-B": ("3:4", PORTRAIT + "A 35-year-old South Indian man, factory supervisor, short black hair, neat moustache, "
                 "wearing a light blue collared shirt. " + STYLE),
    "person-C": ("3:4", PORTRAIT + "A 32-year-old South Indian man, warehouse team lead, short wavy black hair, light stubble, "
                 "wearing a rust-orange polo shirt. " + STYLE),
    "hero": ("4:5", "A 35-year-old South Indian man with short black hair and a neat moustache, light blue shirt, sitting at a small "
             "wooden desk at home in Chennai in the evening, laptop open in front of him, a bank passbook and an ID card on the desk, "
             "looking at the laptop screen with relief and a small smile. Laptop screen faces away from the camera. Soft window light, "
             "potted plant, uncluttered. " + STYLE),
    "helpdesk": ("4:3", "Inside a small, bright neighbourhood citizen help centre in Tamil Nadu: a young woman operator in a simple "
                 "kurta helps an older man in a white shirt with his documents at a desk with a laptop. Both look at the laptop "
                 "(screen facing away from camera), papers and an ID card on the desk, friendly and calm. " + STYLE),
    "phone": ("4:3", "Close-up of a worker's hands holding a smartphone above a wooden table with a bank passbook and an ID card, "
              "the phone screen glowing softly and out of focus so nothing on it is readable, cup of tea beside, morning light. " + STYLE),
}


def generate(name: str, ratio: str, prompt: str) -> pathlib.Path:
    keyfile = pathlib.Path.home() / ".config" / "pf-ready" / "gemini_key"
    key = os.environ.get("GEMINI_IMAGE_KEY") or (keyfile.read_text().strip() if keyfile.exists() else "") or os.environ.get("GEMINI_API_KEY")
    if not key:
        sys.exit("No Gemini key: set GEMINI_IMAGE_KEY or write it to ~/.config/pf-ready/gemini_key")
    body = json.dumps({
        "model": MODEL,
        "input": prompt,
        "response_format": {"type": "image", "aspect_ratio": ratio, "image_size": "2K"},
    }).encode()
    req = urllib.request.Request(
        "https://generativelanguage.googleapis.com/v1beta/interactions",
        data=body,
        headers={"x-goog-api-key": key, "Content-Type": "application/json", "Api-Revision": "2026-05-20"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=240) as r:
            data = json.loads(r.read())
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"HTTP {e.code}: {e.read().decode()[:300]}")

    found = []

    def walk(o):
        if isinstance(o, dict):
            mime = o.get("mime_type") or o.get("mimeType") or ""
            if isinstance(o.get("data"), str) and mime.startswith("image/"):
                found.append((mime, o["data"]))
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)

    walk(data)
    if not found:
        raise RuntimeError(f"{name}: no image in response: {json.dumps(data)[:400]}")
    mime, b64 = found[-1]
    out = OUT / f"{name}.{'png' if 'png' in mime else 'jpg'}"
    out.write_bytes(base64.b64decode(b64))
    return out


if __name__ == "__main__":
    names = sys.argv[1:] or list(JOBS)
    for n in names:
        ratio, prompt = JOBS[n]
        try:
            p = generate(n, ratio, prompt)
            print("ok", n, p.name, p.stat().st_size)
        except Exception as e:  # keep going for the others
            print("fail", n, str(e)[:300])
