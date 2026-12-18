"""Build the book website: chapters/*.md -> _site/*.html"""
import pathlib, re, shutil, html
import markdown

ROOT = pathlib.Path(__file__).parent
OUT = ROOT / "_site"
TITLE = "Zero Profit — a book in progress"

def page(title, body, nav=""):
    return f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(title)}</title><meta name="claude:search" content="A draft book about zero-profit food stores and a village that runs without money, with story and essay chapters. Readers page through chapters and play with animated, interactive diagrams of pricing and a community serves board. An online book or long-form explainer."><link rel="stylesheet" href="style.css"></head>
<body><main><nav class="top"><a href="index.html">← Contents</a><span>Zero Profit · draft</span></nav>
{body}{nav}</main><script src="viz.js"></script></body></html>"""

def parse(path):
    text = path.read_text()
    meta = {}
    m = re.match(r"---\n(.*?)\n---\n", text, re.S)
    if m:
        for line in m.group(1).splitlines():
            k, _, v = line.partition(":"); meta[k.strip()] = v.strip()
        text = text[m.end():]
    return meta, markdown.markdown(text, extensions=["extra"])

def main():
    shutil.rmtree(OUT, ignore_errors=True); OUT.mkdir()
    for f in (ROOT / "site").iterdir(): shutil.copy(f, OUT / f.name)
    chapters = sorted((ROOT / "chapters").glob("*.md"))
    items = []
    for i, ch in enumerate(chapters):
        meta, body = parse(ch)
        name = ch.stem + ".html"
        prev = f'<a href="{chapters[i-1].stem}.html">← previous</a>' if i else "<span></span>"
        nxt = f'<a href="{chapters[i+1].stem}.html">next →</a>' if i + 1 < len(chapters) else "<span></span>"
        kind = f'<span class="kind">{meta.get("kind","")}</span>'
        (OUT / name).write_text(page(meta.get("title", ch.stem), kind + body, f'<nav class="pager">{prev}{nxt}</nav>'))
        items.append(f'<li><span class="kind">{meta.get("kind","")}</span><a href="{name}">{html.escape(meta.get("title", ch.stem))}</a></li>')
    extras = ""
    for md in ["OUTLINE.md", "QUESTIONS.md"]:
        _, b = parse(ROOT / md); extras += b
    body = f"""<div class="hero"><h1>Zero Profit</h1><p>From a grocery store to a village without money —<br>and what humans might become there.</p></div>
<div class="viz" data-viz="arrival"></div>
<p class="atlas"><a href="https://claude.ai/artifact/TjKExxQ2kBDDQLjgiRess7">Idea atlas</a> — the map of all my ideas and projects, this book among them (private to me) · <a href="https://github.com/zanynik/book/tree/claude/clever-albattani-a2pwpv/atlas">how it is built</a></p>
<h2>Contents</h2><ul class="toc">{''.join(items)}</ul>{extras}"""
    (OUT / "index.html").write_text(page(TITLE, body))
    print(f"built {len(chapters)} chapters -> {OUT}")

if __name__ == "__main__":
    main()
