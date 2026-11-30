"""Render fictional SPECIMEN documents and portraits (no logos, no emblems, no real people) with headless Chrome.

Usage:  python3 tools/make_specimens.py
Writes: public/specimens/{A,B,C}-{aadhaar,pan,bank,uan}.jpg
        public/people/{A,B,C}.svg   (illustrated portraits, also used on the website)

The designs are deliberately generic: they do not copy any real Indian document,
use no government emblem or trademark, and carry a SPECIMEN stamp and watermark.
"""
import hashlib, html, json, pathlib, subprocess, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "specimens"
PEOPLE = ROOT / "public" / "people"
OUT.mkdir(parents=True, exist_ok=True)
PEOPLE.mkdir(parents=True, exist_ok=True)
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
PERSONAS = json.loads((ROOT / "tools" / "personas.json").read_text())

# ------------------------------------------------------------------ portraits

LOOKS = {
    "A": dict(skin="#c68a63", shade="#a8704d", hair="#1c1917", style="long", shirt="#0f766e", bg="#e6f4f1", bindi=True),
    "B": dict(skin="#b97b56", shade="#9a6243", hair="#111827", style="short", shirt="#1e40af", bg="#e8eefc", mustache=True),
    "C": dict(skin="#8d5a3b", shade="#74472d", hair="#0c0a09", style="wavy", shirt="#7c2d12", bg="#fdf0e6", stubble=True),
    "D": dict(skin="#b07650", shade="#93603f", hair="#17110d", style="long", shirt="#6d28d9", bg="#f1ecfb", bindi=True),
    "E": dict(skin="#9a6243", shade="#7f4f35", hair="#1f1a17", style="short", shirt="#475569", bg="#eef1f5", mustache=True),
}


def portrait(look: dict) -> str:
    s = look
    back = ""
    front = ""
    if s["style"] == "long":
        back = f'<path d="M50 112 C44 58 74 40 100 40 C126 40 156 58 150 112 L156 196 C140 206 60 206 44 196 Z" fill="{s["hair"]}"/>'
        front = f'<path d="M58 104 C58 64 80 50 100 52 C120 50 142 64 142 104 C134 80 116 68 101 66 L100 60 L99 66 C84 68 66 80 58 104 Z" fill="{s["hair"]}"/>'
    elif s["style"] == "short":
        front = f'<path d="M58 104 C52 60 78 44 104 46 C130 46 150 64 143 104 C140 88 132 78 118 74 C104 82 80 84 64 86 C61 92 59 98 58 104 Z" fill="{s["hair"]}"/>'
    else:  # wavy
        front = (
            f'<path d="M57 106 C50 70 66 46 92 44 C98 38 112 38 118 44 C140 46 152 66 144 106 '
            f'C141 92 136 84 128 80 C124 86 114 86 110 80 C104 88 92 88 88 80 C82 86 70 88 64 84 C60 92 58 98 57 106 Z" fill="{s["hair"]}"/>'
        )
    extras = ""
    if s.get("bindi"):
        extras += '<circle cx="100" cy="94" r="3.2" fill="#be123c"/>'
    if s.get("mustache"):
        extras += f'<path d="M85 134 C92 128 100 131 100 131 C100 131 108 128 115 134 C108 137 103 135 100 134 C97 135 92 137 85 134 Z" fill="{s["hair"]}"/>'
    if s.get("stubble"):
        extras += f'<path d="M62 118 C66 150 84 160 100 160 C116 160 134 150 138 118 C134 140 120 150 100 150 C80 150 66 140 62 118 Z" fill="{s["hair"]}" opacity=".28"/>'
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240">
<rect width="200" height="240" fill="{s["bg"]}"/>
<circle cx="100" cy="100" r="86" fill="#ffffff" opacity=".55"/>
{back}
<path d="M18 240 C24 192 58 174 100 174 C142 174 176 192 182 240 Z" fill="{s["shirt"]}"/>
<path d="M84 176 L100 202 L116 176 Z" fill="#ffffff" opacity=".9"/>
<rect x="86" y="138" width="28" height="44" rx="12" fill="{s["shade"]}"/>
<ellipse cx="61" cy="110" rx="7" ry="11" fill="{s["shade"]}"/>
<ellipse cx="139" cy="110" rx="7" ry="11" fill="{s["shade"]}"/>
<ellipse cx="100" cy="106" rx="40" ry="49" fill="{s["skin"]}"/>
{front}
<path d="M77 99 Q85 94 93 98" stroke="{s["hair"]}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
<path d="M107 98 Q115 94 123 99" stroke="{s["hair"]}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
<ellipse cx="85" cy="110" rx="4" ry="4.6" fill="#1f2937"/><ellipse cx="115" cy="110" rx="4" ry="4.6" fill="#1f2937"/>
<circle cx="86.3" cy="108.6" r="1.2" fill="#fff"/><circle cx="116.3" cy="108.6" r="1.2" fill="#fff"/>
<path d="M100 114 C98 122 96 126 101 128" stroke="{s["shade"]}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
<path d="M88 139 C95 146 105 146 112 139" stroke="#7f1d1d" stroke-width="3" fill="none" stroke-linecap="round"/>
{extras}
</svg>"""


def data_uri_svg(svg: str) -> str:
    import base64
    return "data:image/svg+xml;base64," + base64.b64encode(svg.encode()).decode()


# ------------------------------------------------------------------ shared bits

FONT = "'Helvetica Neue',Helvetica,Arial,sans-serif"


def guilloche(color: str, opacity: float = 0.14, w: int = 920, h: int = 580) -> str:
    """Abstract wavy security pattern (not any real document's)."""
    import math
    paths = []
    for i in range(16):
        amp = 18 + i * 2.4
        y0 = 40 + i * 34
        pts = []
        for x in range(0, w + 20, 20):
            y = y0 + amp * math.sin((x / w) * 6.283 * 2 + i * 0.6)
            pts.append(f"{x},{y:.1f}")
        paths.append(f'<polyline points="{" ".join(pts)}" fill="none" stroke="{color}" stroke-width="1.2"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" style="position:absolute;inset:0;opacity:{opacity}">{"".join(paths)}</svg>'


def qr(seed: str, n: int = 21, px: int = 6) -> str:
    """QR-looking block (not a real QR code): a deterministic pattern from a hash."""
    bits = bin(int(hashlib.sha256(seed.encode()).hexdigest(), 16))[2:].zfill(256) * 3
    cells = []
    for y in range(n):
        for x in range(n):
            finder = (x < 7 and y < 7) or (x >= n - 7 and y < 7) or (x < 7 and y >= n - 7)
            if finder:
                fx, fy = x % (n - 7) if x >= n - 7 else x, y % (n - 7) if y >= n - 7 else y
                on = fx in (0, 6) or fy in (0, 6) or (2 <= fx <= 4 and 2 <= fy <= 4)
            else:
                on = bits[y * n + x] == "1"
            if on:
                cells.append(f'<rect x="{x * px}" y="{y * px}" width="{px}" height="{px}"/>')
    s = n * px
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{s}" height="{s}" fill="#111827" style="background:#fff;padding:6px;border-radius:6px">{"".join(cells)}</svg>'


STAMP = f'<div style="position:absolute;right:22px;top:18px;font:700 13px/1 {FONT};color:#b91c1c;border:2px solid #b91c1c;padding:6px 9px;border-radius:6px;transform:rotate(3deg);background:rgba(255,255,255,.85);z-index:5">SPECIMEN — NOT A REAL DOCUMENT</div>'
WATERMARK = f'<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:900 92px {FONT};color:rgba(185,28,28,.07);transform:rotate(-16deg);pointer-events:none;z-index:4;letter-spacing:6px">SPECIMEN</div>'


TABLE = ROOT / "tools" / "assets" / "table.jpg"


def page(body: str, w: int, h: int, bg: str = "radial-gradient(circle at 30% 20%,#f4f1ea,#d9d4c7)", photo: bool = False, tilt: float = -2.0) -> str:
    """photo=True: the card lies on a wooden table, slightly tilted, lit like a phone photo."""
    if photo:
        import base64
        table = "data:image/jpeg;base64," + base64.b64encode(TABLE.read_bytes()).decode()
        bg = f"url({table}) center/cover"
        body = f"""<div style="transform:perspective(1700px) rotateX(9deg) rotateZ({tilt}deg) scale(.9);filter:drop-shadow(0 26px 26px rgba(30,18,8,.45)) drop-shadow(0 4px 6px rgba(30,18,8,.35))">{body}</div>
<div style="position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse at 28% 18%,rgba(255,248,235,.32),transparent 55%),radial-gradient(ellipse at 90% 100%,rgba(40,25,10,.28),transparent 60%)"></div>"""
    return f"""<html><head><meta charset="utf-8"><style>
*{{box-sizing:border-box;margin:0;padding:0}}
body{{width:{w}px;height:{h}px;display:flex;align-items:center;justify-content:center;background:{bg};font-family:{FONT};color:#111827;overflow:hidden}}
.lab{{font:600 12px/1 {FONT};letter-spacing:.08em;text-transform:uppercase;color:#4b5563}}
.val{{font:700 24px/1.15 {FONT};color:#0b1220;margin-top:5px;letter-spacing:.2px}}
</style></head><body>{body}</body></html>"""


def render(name: str, doc: str, w: int, h: int) -> pathlib.Path:
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False) as f:
        f.write(doc)
        path = f.name
    out = OUT / f"{name}.png"
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", f"--window-size={w},{h}", f"--screenshot={out}", f"file://{path}"], check=True, capture_output=True)
    jpg = OUT / f"{name}.jpg"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(out), "-q:v", "3", str(jpg)], check=True)
    out.unlink()
    return jpg


def dmy(iso: str) -> str:
    y, m, d = iso.split("-")
    return f"{d}/{m}/{y}"


def gender_word(g: str) -> str:
    return {"M": "Male", "F": "Female", "T": "Transgender"}[g]


def field(label: str, value: str, big: bool = False) -> str:
    size = "30px" if big else "24px"
    return f'<div style="margin-bottom:16px"><div class="lab">{html.escape(label)}</div><div class="val" style="font-size:{size}">{html.escape(value)}</div></div>'


# ------------------------------------------------------------------ documents

HINDI_NAME = {"A": "मीना राघवन", "B": "अरुण प्रकाश", "C": "कार्तिक रामासामी", "D": "दिव्या नटराजन", "E": "सुरेश बाबू"}
ADDRESS = {
    "A": ("12, 3rd Cross Street, Demo Nagar", "Specimen Town, Chennai, Tamil Nadu"),
    "B": ("48, Lake View Road, Sample Colony", "Specimen Town, Chennai, Tamil Nadu"),
    "C": ("7, Mill Street, Test Layout", "Specimen Town, Coimbatore, Tamil Nadu"),
    "D": ("21, Temple Road, Demo Gardens", "Specimen Town, Madurai, Tamil Nadu"),
    "E": ("3, Station Road, Sample Nagar", "Specimen Town, Salem, Tamil Nadu"),
}
GENDER_BI = {"M": "पुरुष / MALE", "F": "महिला / FEMALE", "T": "ट्रांसजेंडर / TRANSGENDER"}


def vid_for(p) -> str:
    """Fictional 16-digit Virtual ID printed on the back (the real-world 'VID trap')."""
    d = str(int(hashlib.sha256(("vid" + p["id"]).encode()).hexdigest(), 16))[:16]
    d = ("9" + d)[:16]
    return " ".join(d[i:i + 4] for i in range(0, 16, 4))


def id_side(inner: str) -> str:
    return f"""<div style="position:relative;width:860px;height:500px;border-radius:22px;overflow:hidden;background:linear-gradient(135deg,#ffffff 0%,#f6fbf8 60%,#eef6fb 100%);box-shadow:0 18px 40px rgba(0,0,0,.22),0 2px 5px rgba(0,0,0,.12)">
  {guilloche('#0d9488', .12, 860, 500)}
  <div style="position:relative;height:74px;display:flex;align-items:center;gap:14px;padding:0 28px;border-bottom:3px solid #0d9488;background:linear-gradient(90deg,rgba(13,148,136,.10),rgba(255,255,255,0))">
    <div style="width:44px;height:44px;border-radius:50%;border:2.5px solid #0d9488;display:flex;align-items:center;justify-content:center;font:800 15px {FONT};color:#0d9488">ID</div>
    <div><div style="font:800 23px {FONT};color:#0b3b36;letter-spacing:.4px">DEMO NATIONAL ID</div><div style="font:600 14px {FONT};color:#3f5f5b;margin-top:2px">डेमो पहचान पत्र · specimen for software testing</div></div>
  </div>
  <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:900 110px {FONT};color:rgba(185,28,28,.10);transform:rotate(-17deg);letter-spacing:10px;z-index:4;pointer-events:none">SPECIMEN</div>
  {inner}
</div>"""


def national_id(p, face):
    """Front and back printed together, like a typical home print of an ID letter: bilingual labels,
    the 12-digit number on both sides, address, QR-style block and a 16-digit VID on the back.
    Deliberately NOT a copy of any real document: no emblem, no government or agency name or logo."""
    a = p["fields"]["aadhaar"]
    num = html.escape(a["idNumber"])
    line1, line2 = ADDRESS[p["id"]]
    front = id_side(f"""
  <div style="position:absolute;right:20px;top:86px;font:700 12px/1 {FONT};color:#b91c1c;border:2px solid #b91c1c;padding:5px 8px;border-radius:6px;transform:rotate(3deg);background:rgba(255,255,255,.85);z-index:5">SPECIMEN — NOT A REAL DOCUMENT</div>
  <div style="position:relative;display:flex;gap:34px;padding:30px 34px 0">
    <div style="width:170px;height:206px;border-radius:10px;overflow:hidden;box-shadow:0 0 0 3px #fff,0 5px 14px rgba(0,0,0,.18);flex-shrink:0"><img src="{face}" style="width:100%;height:100%;object-fit:cover;object-position:center 20%"></div>
    <div style="padding-top:8px;font-family:{FONT};color:#0b1220">
      <div style="font:600 21px {FONT};color:#334155">{HINDI_NAME[p["id"]]}</div>
      <div style="font:800 26px {FONT};margin-top:4px">{html.escape(a["name"])}</div>
      <div style="font:600 20px {FONT};margin-top:16px">जन्म तिथि / DOB: <b>{dmy(a["dob"])}</b></div>
      <div style="font:700 20px {FONT};margin-top:10px">{GENDER_BI[a["gender"]]}</div>
    </div>
  </div>
  <div style="position:absolute;left:0;right:0;bottom:22px;text-align:center">
    <div style="font:800 40px {FONT};letter-spacing:2px;word-spacing:14px;color:#0b1220">{num}</div>
    <div style="margin:8px auto 0;width:70%;border-top:3px solid #c0392b"></div>
  </div>""")
    back = id_side(f"""
  <div style="position:relative;display:flex;gap:30px;padding:26px 34px 0">
    <div style="flex:1;font-family:{FONT};color:#0b1220">
      <div style="font:700 15px {FONT};color:#475569">पता / Address:</div>
      <div style="font:600 19px/1.45 {FONT};margin-top:6px">{html.escape(line1)},<br>{html.escape(line2)} - 600000</div>
    </div>
    <div style="flex-shrink:0;margin-top:2px">{qr("back" + a["idNumber"], 25, 6)}</div>
  </div>
  <div style="position:absolute;left:0;right:0;bottom:20px;text-align:center">
    <div style="font:800 38px {FONT};letter-spacing:2px;word-spacing:14px;color:#0b1220">{num}</div>
    <div style="margin:6px auto 0;width:70%;border-top:3px solid #c0392b"></div>
    <div style="font:700 18px {FONT};color:#334155;margin-top:10px;letter-spacing:1px">VID : {vid_for(p)}</div>
  </div>""")
    body = f"""<div style="display:flex;flex-direction:column;gap:26px">{front}{back}</div>"""
    return page(body, 1000, 1180, photo=True, tilt=-1.6)


def tax_id(p, face):
    n = p["fields"]["pan"]
    body = f"""
<div style="position:relative;width:920px;height:580px;border-radius:28px;overflow:hidden;background:linear-gradient(160deg,#eff6ff 0%,#dbeafe 45%,#e0e7ff 100%);box-shadow:0 24px 60px rgba(0,0,0,.28),0 2px 6px rgba(0,0,0,.12)">
  {guilloche('#1d4ed8', .14)}
  <div style="position:relative;padding:30px 40px 0;display:flex;align-items:center;gap:16px">
    <div style="width:54px;height:54px;border-radius:14px;background:linear-gradient(135deg,#1e3a8a,#2563eb);display:flex;align-items:center;justify-content:center;color:#fff;font:800 18px {FONT}">TX</div>
    <div><div style="font:800 28px {FONT};color:#1e3a8a;letter-spacing:.5px">DEMO TAX ID CARD</div><div style="font:500 15px {FONT};color:#334155;margin-top:4px">Specimen tax identity card · for software testing only</div></div>
  </div>
  {STAMP}{WATERMARK}
  <div style="position:relative;display:flex;gap:40px;padding:30px 40px 0">
    <div style="flex:1">
      <div style="margin-bottom:20px"><div class="lab">Tax ID</div><div style="font:800 40px {FONT};letter-spacing:2px;color:#0b1220;margin-top:6px">{html.escape(n["idNumber"])}</div></div>
      {field("Name", n["name"])}
      {field("Father's Name", n["fatherName"])}
      {field("Date of Birth", dmy(n["dob"]))}
    </div>
    <div style="display:flex;flex-direction:column;align-items:center;gap:14px">
      <div style="width:180px;height:216px;border-radius:12px;overflow:hidden;box-shadow:0 0 0 4px #fff,0 6px 16px rgba(0,0,0,.18)"><img src="{face}" style="width:100%;height:100%;object-fit:cover;object-position:center 20%"></div>
      <svg width="170" height="44" viewBox="0 0 170 44"><path d="M6 30 C20 8 30 40 44 22 C54 10 58 34 70 26 C82 18 86 30 98 22 C110 14 118 36 132 20 C142 10 150 28 164 18" fill="none" stroke="#1e293b" stroke-width="2.4" stroke-linecap="round"/></svg>
      <div class="lab" style="font-size:10px;margin-top:-10px">Signature</div>
    </div>
  </div>
</div>"""
    return page(body, 1000, 640, photo=True, tilt=1.8)


def passbook(p, face):
    b = p["fields"]["bank"]
    lines = "".join(f'<div style="position:absolute;left:0;right:0;top:{150 + i * 46}px;border-top:1px solid rgba(30,64,175,.10)"></div>' for i in range(9))
    seal = f"""<svg width="150" height="150" viewBox="0 0 150 150" style="position:absolute;right:70px;bottom:46px;transform:rotate(-14deg);opacity:.78;z-index:3">
<defs><path id="c{p['id']}" d="M75 75 m-54 0 a54 54 0 1 1 108 0 a54 54 0 1 1 -108 0"/></defs>
<circle cx="75" cy="75" r="68" fill="none" stroke="#1d4ed8" stroke-width="4"/><circle cx="75" cy="75" r="40" fill="none" stroke="#1d4ed8" stroke-width="2"/>
<text font-family="Helvetica" font-size="12" font-weight="700" fill="#1d4ed8"><textPath href="#c{p['id']}" textLength="330" lengthAdjust="spacingAndGlyphs">DEMO BANK · CHENNAI BRANCH · SPECIMEN · </textPath></text>
<text x="75" y="80" text-anchor="middle" font-family="Helvetica" font-size="15" font-weight="800" fill="#1d4ed8">DEMO</text></svg>"""
    body = f"""
<div style="position:relative;width:920px;height:600px;border-radius:10px;overflow:hidden;background:#fffdf6;box-shadow:0 24px 60px rgba(0,0,0,.28),0 2px 6px rgba(0,0,0,.12)">
  <div style="position:absolute;left:0;top:0;bottom:0;width:22px;background:linear-gradient(90deg,#d6cfbf,#fffdf6)"></div>
  {lines}
  <div style="position:relative;display:flex;align-items:center;gap:16px;padding:26px 44px 18px;border-bottom:3px solid #7c2d12">
    <div style="width:56px;height:56px;border-radius:50%;background:conic-gradient(#7c2d12 0 25%,#b45309 0 50%,#7c2d12 0 75%,#b45309 0);box-shadow:inset 0 0 0 8px #fffdf6"></div>
    <div><div style="font:800 28px {FONT};color:#7c2d12;letter-spacing:.5px">DEMO BANK</div><div style="font:600 15px {FONT};color:#57534e;margin-top:3px">Savings Account Passbook · specimen first page</div></div>
  </div>
  {STAMP}{WATERMARK}
  <div style="position:relative;display:flex;gap:40px;padding:26px 44px 0">
    <div style="flex:1">
      {field("Account Holder", b["accountHolder"])}
      {field("Account No.", "XXXXXX" + b["accountLast4"])}
      {field("IFSC", b["ifsc"])}
      {field("Branch", "Demo Branch, Chennai")}
    </div>
    <div style="width:150px;height:180px;border-radius:8px;overflow:hidden;box-shadow:0 0 0 3px #fff,0 4px 12px rgba(0,0,0,.16);margin-top:6px"><img src="{face}" style="width:100%;height:100%;object-fit:cover;object-position:center 20%"></div>
  </div>
  {seal}
</div>"""
    return page(body, 1000, 660, photo=True, tilt=-1.4)


def member_portal(p, face):
    u = p["fields"]["uan"]
    rows = [
        ("UAN", u["uan"], None),
        ("Name", u["name"], None),
        ("Date of Birth", dmy(u["dob"]), None),
        ("Gender", gender_word(u["gender"]), None),
        ("Aadhaar (linked)", "XXXX XXXX " + u["aadhaarLast4"], "Verified"),
        ("Bank A/c (KYC)", "XXXXXX" + u["bankLast4"], "Approved" if p["answers"]["bankKycApproved"] == "yes" else "Pending"),
        ("Bank IFSC", u["bankIfsc"], None),
    ]
    trs = "".join(
        f'<tr><td style="padding:12px 18px;color:#374151;border-bottom:1px solid #e5e7eb;width:250px;font-size:23px">{html.escape(k)}</td>'
        f'<td style="padding:12px 18px;font-weight:800;font-size:27px;letter-spacing:.5px;border-bottom:1px solid #e5e7eb">{html.escape(v)}'
        + (f' <span style="margin-left:12px;font:700 15px {FONT};color:{"#b45309" if chip == "Pending" else "#047857"};background:{"#fef3c7" if chip == "Pending" else "#d1fae5"};padding:4px 10px;border-radius:99px;vertical-align:middle">{chip}</span>' if chip else "")
        + "</td></tr>"
        for k, v, chip in rows
    )
    nav = "".join(f'<div style="padding:10px 14px;border-radius:8px;font:600 15px {FONT};{"background:#1f2937;color:#fff" if i == 1 else "color:#d1d5db"}">{t}</div>' for i, t in enumerate(["Home", "Profile", "KYC", "Passbook", "Claims", "Track status"]))
    body = f"""
<div style="position:relative;width:1040px;height:720px;border-radius:14px;overflow:hidden;background:#fff;box-shadow:0 24px 60px rgba(0,0,0,.22)">
  <div style="height:44px;background:#e5e7eb;display:flex;align-items:center;gap:8px;padding:0 16px">
    <span style="width:12px;height:12px;border-radius:50%;background:#f87171"></span><span style="width:12px;height:12px;border-radius:50%;background:#fbbf24"></span><span style="width:12px;height:12px;border-radius:50%;background:#34d399"></span>
    <div style="margin-left:14px;flex:1;max-width:560px;height:28px;border-radius:8px;background:#fff;display:flex;align-items:center;padding:0 12px;font:500 14px {FONT};color:#6b7280">member.demo-portal.example/profile</div>
  </div>
  <div style="display:flex;height:676px">
    <div style="width:150px;background:#111827;padding:16px 8px">
      <div style="font:800 15px {FONT};color:#fff;padding:4px 10px 16px">Demo Member Portal</div>{nav}
    </div>
    <div style="position:relative;flex:1;padding:16px 20px;background:#f9fafb">
      {STAMP}{WATERMARK}
      <div style="display:flex;align-items:center;gap:16px;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:16px 18px">
        <div style="width:64px;height:64px;border-radius:50%;overflow:hidden"><img src="{face}" style="width:100%;height:100%;object-fit:cover;object-position:center 15%"></div>
        <div><div style="font:800 22px {FONT}">Member Profile</div><div style="font:500 14px {FONT};color:#6b7280;margin-top:3px">Basic details and KYC as recorded by your employer</div></div>
      </div>
      <table style="border-collapse:collapse;width:100%;margin-top:16px;background:#fff;border:1px solid #e5e7eb;border-radius:12px">{trs}</table>
    </div>
  </div>
</div>"""
    return page(body, 1100, 780, bg="linear-gradient(135deg,#e5e7eb,#cbd5e1)")


if __name__ == "__main__":
    for p in PERSONAS:
        svg = portrait(LOOKS[p["id"]])
        (PEOPLE / f"{p['id']}.svg").write_text(svg)
        photo = PEOPLE / f"{p['id']}.jpg"
        import base64
        face = ("data:image/jpeg;base64," + base64.b64encode(photo.read_bytes()).decode()) if photo.exists() else data_uri_svg(svg)
        render(f"{p['id']}-aadhaar", national_id(p, face), 1000, 1180)
        render(f"{p['id']}-pan", tax_id(p, face), 1000, 640)
        render(f"{p['id']}-bank", passbook(p, face), 1000, 660)
        render(f"{p['id']}-uan", member_portal(p, face), 1100, 780)
    print("wrote", sorted(x.name for x in OUT.glob("*.jpg")), sorted(x.name for x in PEOPLE.glob("*.svg")))
