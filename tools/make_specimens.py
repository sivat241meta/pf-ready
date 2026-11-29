"""Render fictional SPECIMEN documents (no logos, no real people) to PNG with headless Chrome.

Usage:  python3 tools/make_specimens.py
Writes: public/specimens/{A,B,C}-{aadhaar,pan,bank,uan}.png  (+ a few noisy variants for the accuracy test)
"""
import json, pathlib, subprocess, tempfile, html

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "specimens"
OUT.mkdir(parents=True, exist_ok=True)
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

PERSONAS = json.loads((ROOT / "tools" / "personas.json").read_text())

BASE_CSS = """
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Helvetica,Arial,sans-serif;background:#e9edf3;display:flex;align-items:center;justify-content:center;width:%dpx;height:%dpx}
.stamp{position:absolute;right:18px;top:14px;font:700 13px/1 Helvetica;color:#b91c1c;border:2px solid #b91c1c;padding:5px 8px;border-radius:6px;transform:rotate(4deg);background:rgba(255,255,255,.7)}
.wm{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:800 64px Helvetica;color:rgba(185,28,28,.07);transform:rotate(-18deg);pointer-events:none}
.row{display:flex;gap:10px;margin:7px 0;font-size:19px}
.k{color:#475569;min-width:150px}
.v{color:#0f172a;font-weight:700;letter-spacing:.3px}
"""

def card(title, sub, rows, color, photo=True, w=860, h=540, extra=""):
    rows_html = "".join(f'<div class="row"><span class="k">{html.escape(k)}</span><span class="v">{html.escape(v)}</span></div>' for k, v in rows)
    ph = '<div style="width:150px;height:185px;border-radius:10px;background:linear-gradient(160deg,#cbd5e1,#94a3b8);flex-shrink:0;display:flex;align-items:flex-end;justify-content:center;color:#fff;font:700 12px Helvetica;padding-bottom:8px">PHOTO</div>' if photo else ""
    return f"""<html><head><style>{BASE_CSS % (w, h)}</style></head><body>
<div style="position:relative;width:{w-40}px;height:{h-40}px;background:#fff;border-radius:22px;box-shadow:0 10px 30px rgba(0,0,0,.15);overflow:hidden">
  <div style="background:{color};color:#fff;padding:18px 26px"><div style="font:800 26px Helvetica">{html.escape(title)}</div><div style="font:500 14px Helvetica;opacity:.85;margin-top:4px">{html.escape(sub)}</div></div>
  <div class="stamp">SPECIMEN — NOT A REAL DOCUMENT</div><div class="wm">SPECIMEN</div>
  <div style="display:flex;gap:26px;padding:22px 26px">{ph}<div style="flex:1">{rows_html}</div></div>
  {extra}
</div></body></html>"""

def dmy(iso):
    y, m, d = iso.split("-")
    return f"{d}/{m}/{y}"

def gender_word(g):
    return {"M": "Male", "F": "Female", "T": "Transgender"}[g]

def render(name, html_text, w=860, h=540):
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False) as f:
        f.write(html_text)
        path = f.name
    out = OUT / f"{name}.png"
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", f"--window-size={w},{h}", f"--screenshot={out}", f"file://{path}"],
                   check=True, capture_output=True)
    return out

def make(p):
    f = p["fields"]
    a, n, b, u = f["aadhaar"], f["pan"], f["bank"], f["uan"]
    pid = p["id"]
    render(f"{pid}-aadhaar", card("DEMO NATIONAL ID", "Specimen identity card for software testing", [
        ("Name", a["name"]), ("Date of Birth", dmy(a["dob"])), ("Gender", gender_word(a["gender"])), ("ID Number", a["idNumber"])], "#334155"))
    render(f"{pid}-pan", card("DEMO TAX ID CARD", "Specimen tax identity card for software testing", [
        ("Name", n["name"]), ("Father's Name", n["fatherName"]), ("Date of Birth", dmy(n["dob"])), ("Tax ID", n["idNumber"])], "#1e3a5f"))
    render(f"{pid}-bank", card("DEMO BANK · SAVINGS PASSBOOK", "Specimen passbook first page", [
        ("Account Holder", b["accountHolder"]), ("Account No.", "XXXXXX" + b["accountLast4"]), ("IFSC", b["ifsc"]), ("Branch", "Demo Branch, Chennai")], "#0f766e", photo=False))
    # UAN profile: a generic web-page style screenshot, not a copy of any real portal
    rows = [("UAN", u["uan"]), ("Name", u["name"]), ("Date of Birth", dmy(u["dob"])), ("Gender", gender_word(u["gender"])),
            ("Aadhaar (linked)", "XXXX XXXX " + u["aadhaarLast4"]), ("Bank A/c (KYC)", "XXXXXX" + u["bankLast4"]), ("Bank IFSC", u["bankIfsc"])]
    rows_html = "".join(f'<tr><td style="padding:10px 14px;color:#475569;border-bottom:1px solid #e2e8f0;width:230px">{html.escape(k)}</td><td style="padding:10px 14px;font-weight:700;border-bottom:1px solid #e2e8f0">{html.escape(v)}</td></tr>' for k, v in rows)
    page = f"""<html><head><style>{BASE_CSS % (980, 620)}</style></head><body>
<div style="position:relative;width:940px;height:580px;background:#fff;border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,.12);overflow:hidden;font-size:18px">
  <div style="background:#1f2937;color:#fff;padding:12px 18px;font:700 16px Helvetica">Demo Member Portal &nbsp;·&nbsp; <span style="opacity:.7;font-weight:500">Profile</span></div>
  <div class="stamp">SPECIMEN — NOT A REAL DOCUMENT</div><div class="wm">SPECIMEN</div>
  <div style="padding:18px 22px"><div style="font:800 22px Helvetica;margin-bottom:10px">Member Profile</div>
  <table style="border-collapse:collapse;width:100%">{rows_html}</table></div>
</div></body></html>"""
    render(f"{pid}-uan", page, 980, 620)

if __name__ == "__main__":
    for p in PERSONAS:
        make(p)
    print("wrote", sorted(x.name for x in OUT.glob("*.png")))
