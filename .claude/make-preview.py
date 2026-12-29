"""Copy the redesign into a "redesign" folder, for firstmarkchurch.org/redesign.

Run from anywhere:  python .claude/make-preview.py <folder where main is checked out>

The live site is the main branch, so commit and push the result there.
Only the copy is changed: preview note, no search listing, links back to live pages.
"""
import shutil
import sys
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
FILES = ["manuscript.css", "manuscript.js", "handmade.js", "Lindum-Regular.ttf",
         "LogoTextHorizontal.png", "logo.png", "og-card.jpg"]
HOME = "https://www.firstmarkchurch.org/"
NOTE = ('<p style="position:relative;z-index:1;margin:0;padding:9px 90px 9px 16px;background:#2a1a2c;color:#f5e6c3;'
        'font-size:1rem;line-height:1.3;text-align:center">Preview of our new website. Feedback welcome!</p>\n')

out = Path(sys.argv[1]).resolve() / "redesign"
if out.parent == SITE:
    sys.exit("Give the folder where main is checked out, not this one.")
if out.exists():
    shutil.rmtree(out)
out.mkdir()
for name in FILES:
    shutil.copy2(SITE / name, out / name)
for name in ("art", "audio"):
    shutil.copytree(SITE / name, out / name)

html = (SITE / "index.html").read_text(encoding="utf-8")
for old, new in [
    ('<meta name="theme-color"', '<meta name="robots" content="noindex">\n    <meta name="theme-color"'),
    ('<title>Church of the First Mark</title>', '<title>Preview: Church of the First Mark</title>'),
    (f'property="og:url" content="{HOME}"', f'property="og:url" content="{HOME}redesign/"'),
    (HOME + "og-card.jpg", HOME + "redesign/og-card.jpg"),
    ('href="about.html"', 'href="../about.html"'),
    ('href="donate.html"', 'href="../donate.html"'),
    ('<div class="page" id="top">', NOTE + '<div class="page" id="top">'),
]:
    if old not in html:
        sys.exit(f"Not found in index.html: {old}")
    html = html.replace(old, new)
(out / "index.html").write_text(html, encoding="utf-8")
print("Wrote", out)
