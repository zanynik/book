#!/usr/bin/env python3
"""Turn the atlas into a Unity Ontology knowledge base.

Reads the public snapshot of the atlas (data/ideas.json, data/journal.json)
and writes, in the formats Unity Catalog's ontology reads:

  atlas.ttl   the modeled layer: one domain per area, one page per idea,
              and the atlas's own schema as typed pages (classes,
              properties, relationships). Import it with
              uc-knowledge-import-rdf.
  journal/    the learned layer: one Markdown file per idea, one section
              per journal entry. Sync it with the markdown_folder connector.

To refresh from the live atlas, pass the two files that the atlas database
exports (one JSON document per line); they are filtered to what may be public
and written to data/ first:

  python3 build.py [ideas-export.txt journal-export.txt]
"""
import json
import re
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
DATA = HERE / "data"
BASE = "https://zanynik.com/atlas/"

# What stays out of the public snapshot: ideas tied to the day job, and
# journal entries with private plans (travel, a phone backup).
PRIVATE_KINDS = {"Work"}
PRIVATE_ENTRIES = {"d20261218a", "imp009"}

# Domains are flat in Unity Ontology, and a page may only link pages in its own
# domain, so a big project and all its pieces share one domain. Ideas that
# belong to no big project are grouped by kind.
DOMAINS = {
    "moneyless-world": ("The Moneyless World", "Can an economy work without money? The book, film, store and everything else that asks it."),
    "apps": ("Apps", "Small apps and tools, most of them open source."),
    "ai-knowledge": ("AI and knowledge", "Agents, second brains and models that run on your own machine."),
    "films-stories": ("Films and stories", "Screenplays and film ideas that are not part of the moneyless world."),
    "life": ("Life", "Places to live, people to meet, and ways to spend a life."),
    "writing-sites": ("Writing and sites", "Where the writing lives on the web."),
    "atlas": ("The atlas", "The map of all these ideas, and the schema it keeps them in."),
}
KIND_DOMAIN = {
    "Apps": "apps",
    "AI & knowledge": "ai-knowledge",
    "Film & stories": "films-stories",
    "Life": "life",
    "Writing & sites": "writing-sites",
    "Meta": "atlas",
}
STATUSES = ["spark", "exploring", "building", "shipped", "parked", "dead-end"]
ENTRY_TYPES = ["progress", "learning", "dead-end", "note"]


def read_export(path):
    """The documents of a database export: one JSON object per line."""
    docs = []
    for line in Path(path).read_text().splitlines():
        start = line.find("{")
        if start >= 0:
            docs.append(json.loads(line[start:])["data"])
    return docs


def refresh(ideas_export, journal_export):
    ideas = [i for i in read_export(ideas_export) if i.get("kind") not in PRIVATE_KINDS]
    keep = {i["id"] for i in ideas}
    journal = []
    for e in read_export(journal_export):
        links = [l for l in e.get("links", []) if l["id"] in keep]
        if e["id"] in PRIVATE_ENTRIES or not links:
            continue
        journal.append({**e, "links": links})
    ideas.sort(key=lambda i: i["id"])
    journal.sort(key=lambda e: (e["at"], e["id"]))
    DATA.mkdir(exist_ok=True)
    for name, docs in (("ideas", ideas), ("journal", journal)):
        (DATA / f"{name}.json").write_text(json.dumps(docs, indent=1, ensure_ascii=False) + "\n")


def domain_of(idea, by_id):
    seen = set()
    while idea.get("parent") in by_id and idea["id"] not in seen:
        seen.add(idea["id"])
        idea = by_id[idea["parent"]]
    if any(i.get("parent") == idea["id"] for i in by_id.values()):
        return idea["id"]  # a big project is its own domain
    return KIND_DOMAIN.get(idea.get("kind"), "apps")


def lit(text):
    text = str(text).replace("\\", "\\\\").replace('"', '\\"')
    if "\n" in text:
        return '"""' + text.replace('"""', '\\"""') + '"""'
    return '"' + text + '"'


def when(ms):
    return datetime.fromtimestamp(ms / 1000, timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def day(ms):
    return when(ms)[:10]


def safe_url(url):
    return bool(re.fullmatch(r"https://[^\s<>\"{}|\\^`]+", url or ""))


def node(subject, types, props):
    lines = [f"{subject} a {types}"]
    for predicate, value in props:
        if value is not None and value != "":
            lines.append(f"  {predicate} {value}")
    return " ;\n".join(lines) + " .\n"


def schema():
    """The atlas's own data model, as Unity Ontology typed pages."""
    s = "atlas:"
    out = ["# The schema: what the atlas stores, as classes, properties and relationships.\n"]
    out.append(node(s + "Idea", "owl:Class", [
        ("uc:pageType", "uc:ClassPage"), ("uc:state", "uc:Published"),
        ("skos:inScheme", "dom:atlas"), ("rdfs:label", lit("Idea")),
        ("skos:altLabel", lit("Project")),
        ("rdfs:comment", lit("Something worth doing: a project, an artifact, or a thought that may become one.")),
        ("dcterms:description", lit("A star on the map. Big projects hold their artifacts as smaller ideas, joined by part of.")),
    ]))
    out.append(node(s + "JournalEntry", "owl:Class", [
        ("uc:pageType", "uc:ClassPage"), ("uc:state", "uc:Published"),
        ("skos:inScheme", "dom:atlas"), ("rdfs:label", lit("Journal entry")),
        ("rdfs:comment", lit("Something written or spoken, mapped onto the ideas it moves forward.")),
        ("dcterms:description", lit("Entries are the learned layer: raw, dated, never edited. In Unity Ontology they are snippets.")),
    ]))
    out.append(node(s + "status", "owl:DatatypeProperty", [
        ("uc:pageType", "uc:PropertyPage"), ("uc:state", "uc:Published"),
        ("skos:inScheme", "dom:atlas"), ("rdfs:label", lit("Status")),
        ("rdfs:domain", s + "Idea"), ("rdfs:range", "xsd:string"),
        ("rdfs:comment", lit("Where an idea stands: " + ", ".join(STATUSES) + ".")),
    ]))
    out.append(node(s + "entryType", "owl:DatatypeProperty", [
        ("uc:pageType", "uc:PropertyPage"), ("uc:state", "uc:Published"),
        ("skos:inScheme", "dom:atlas"), ("rdfs:label", lit("Entry type")),
        ("rdfs:domain", s + "JournalEntry"), ("rdfs:range", "xsd:string"),
        ("rdfs:comment", lit("What an entry is: " + ", ".join(ENTRY_TYPES) + ". A path tested and found not to work is a dead end, and still a learning.")),
    ]))
    out.append(node(s + "partOf", "owl:ObjectProperty", [
        ("uc:pageType", "uc:RelationshipPage"), ("uc:state", "uc:Published"),
        ("skos:inScheme", "dom:atlas"), ("rdfs:label", lit("part of")),
        ("rdfs:domain", s + "Idea"), ("rdfs:range", s + "Idea"),
        ("uc:cardinality", "uc:ManyToOne"),
        ("rdfs:comment", lit("An artifact belongs to the big project it serves, such as the book to the moneyless world.")),
    ]))
    out.append(node(s + "movesForward", "owl:ObjectProperty", [
        ("uc:pageType", "uc:RelationshipPage"), ("uc:state", "uc:Published"),
        ("skos:inScheme", "dom:atlas"), ("rdfs:label", lit("moves forward")),
        ("rdfs:domain", s + "JournalEntry"), ("rdfs:range", s + "Idea"),
        ("uc:cardinality", "uc:ManyToMany"),
        ("rdfs:comment", lit("A journal entry is mapped onto every idea it is about.")),
    ]))
    return "\n".join(out)


def idea_body(idea, by_id, entries):
    lines = [f"**Status:** {idea.get('status', 'spark')} · **Kind:** {idea.get('kind', '')}"]
    parent = by_id.get(idea.get("parent"))
    if parent:
        lines.append(f"**Part of:** {parent['title']}")
    kids = sorted((i for i in by_id.values() if i.get("parent") == idea["id"]), key=lambda i: i["title"])
    if kids:
        lines.append("**Pieces:** " + ", ".join(k["title"] for k in kids))
    if idea.get("created"):
        lines.append(f"**Since:** {day(idea['created'])}")
    if entries:
        types = {}
        for e in entries:
            types[e.get("type", "note")] = types.get(e.get("type", "note"), 0) + 1
        counts = ", ".join(f"{n} {t}" for t, n in sorted(types.items()))
        lines.append(f"**Journal:** {len(entries)} entries ({counts}), last on {day(entries[-1]['at'])}")
    return "\n\n".join(lines)


def build_ttl(ideas, journal):
    by_id = {i["id"]: i for i in ideas}
    entries_for = {}
    for e in journal:
        for l in e["links"]:
            entries_for.setdefault(l["id"], []).append(e)
    out = [
        "# The atlas as a Unity Ontology knowledge base. Generated by build.py; do not edit by hand.\n"
        "# Domains are skos:ConceptSchemes, ideas are default pages (skos:Concept), and the\n"
        "# atlas's own schema is typed pages (OWL). The journal is the learned layer: see journal/.\n",
        "@prefix atlas:   <" + BASE + "schema#> .",
        "@prefix dom:     <" + BASE + "domains/> .",
        "@prefix idea:    <" + BASE + "ideas/> .",
        "@prefix owl:     <http://www.w3.org/2002/07/owl#> .",
        "@prefix rdfs:    <http://www.w3.org/2000/01/rdf-schema#> .",
        "@prefix skos:    <http://www.w3.org/2004/02/skos/core#> .",
        "@prefix dcterms: <http://purl.org/dc/terms/> .",
        "@prefix xsd:     <http://www.w3.org/2001/XMLSchema#> .",
        "@prefix uc:      <https://unitycatalog.io/ns/knowledge#> .\n",
        "# Domains.\n",
    ]
    for key, (label, description) in DOMAINS.items():
        out.append(node(f"dom:{key}", "skos:ConceptScheme, uc:Domain", [
            ("skos:prefLabel", lit(key)), ("uc:tagKey", lit(key)),
            ("uc:subtitle", lit(label)), ("dcterms:description", lit(description)),
        ]))
    out.append(schema())
    out.append("# Ideas.\n")
    for idea in sorted(ideas, key=lambda i: (domain_of(i, by_id), i.get("parent") or "", i["id"])):
        entries = entries_for.get(idea["id"], [])
        props = [
            ("uc:pageType", "uc:DefaultPage"), ("uc:state", "uc:Published"),
            ("skos:inScheme", f"dom:{domain_of(idea, by_id)}"),
            ("skos:prefLabel", lit(idea["title"])),
            ("skos:definition", lit(idea.get("summary") or idea["title"])),
            ("skos:scopeNote", lit(idea_body(idea, by_id, entries))),
        ]
        if idea.get("parent") in by_id:
            props.append(("skos:related", f"idea:{idea['parent']}"))
        urls = [l["url"] for l in idea.get("links", []) if safe_url(l.get("url"))]
        if urls:
            props.append(("rdfs:seeAlso", ", ".join(f"<{u}>" for u in urls)))
        if idea.get("created"):
            props.append(("dcterms:created", f'"{when(idea["created"])}"^^xsd:dateTime'))
        if idea.get("updated"):
            props.append(("dcterms:modified", f'"{when(idea["updated"])}"^^xsd:dateTime'))
        out.append(node(f"idea:{idea['id']}", "skos:Concept, uc:Page", props))
    return "\n".join(out)


def toml_str(text):
    return json.dumps(text, ensure_ascii=False)


def build_journal(ideas, journal, root):
    """One Markdown file per idea, one ## section per entry, for markdown_folder."""
    by_id = {i["id"]: i for i in ideas}
    if root.exists():
        shutil.rmtree(root)
    for idea in ideas:
        entries = [e for e in journal if any(l["id"] == idea["id"] for l in e["links"])]
        if not entries:
            continue
        folder = root / domain_of(idea, by_id)
        folder.mkdir(parents=True, exist_ok=True)
        parts = [
            "+++",
            f"title = {toml_str(idea['title'])}",
            f"updated = {toml_str(when(max(e['at'] for e in entries)))}",
            "+++",
            "",
            f"The path of *{idea['title']}*: every journal entry mapped onto it, oldest first.",
        ]
        for e in entries:
            parts += ["", f"## {day(e['at'])} · {e.get('type', 'note')}", "", e["text"].strip()]
            others = [by_id[l["id"]]["title"] for l in e["links"] if l["id"] != idea["id"] and l["id"] in by_id]
            if others:
                parts += ["", "Also moves: " + ", ".join(others) + "."]
            if e.get("reflection") and not e["reflection"].startswith("Imported from"):
                parts += ["", "> " + e["reflection"].strip().replace("\n", "\n> ")]
        (folder / f"{idea['id']}.md").write_text("\n".join(parts) + "\n")


def main(argv):
    if len(argv) == 3:
        refresh(argv[1], argv[2])
    ideas = json.loads((DATA / "ideas.json").read_text())
    journal = json.loads((DATA / "journal.json").read_text())
    (HERE / "atlas.ttl").write_text(build_ttl(ideas, journal))
    build_journal(ideas, journal, HERE / "journal")
    print(f"{len(ideas)} ideas in {len(DOMAINS)} domains, {len(journal)} journal entries")


if __name__ == "__main__":
    main(sys.argv)
