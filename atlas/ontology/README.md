# The atlas as an ontology

The atlas keeps its knowledge in the shape of [Unity Ontology](https://github.com/unitycatalog/unitycatalog/blob/ontology/docs/usage/ontology.md), the open context layer that Databricks released into Unity Catalog OSS (Apache 2.0) in December 2026. Any agent that speaks MCP can then read the same map of ideas that the atlas shows.

## Why Unity Ontology

It was weighed against NVIDIA's [Auto Ontology](https://github.com/NVIDIA/auto-ontology), also Apache 2.0.

- **Auto Ontology** drafts business terms from SQL schemas and query history so agents can write correct SQL. Its README says structured data is the first use case, and it reads no notes or documents yet. The atlas has no tables, so it has nothing to work on.
- **Unity Ontology** holds knowledge that needs no table: a page is a definition in Markdown, and a snippet is a piece of a wiki or a folder of Markdown files. It has two layers that match the atlas: curated pages and raw, learned snippets that get promoted into pages. It also imports and exports RDF and OWL, the open standards for linked data, so the atlas is never locked into one tool.

## How the atlas maps onto it

| Atlas | Unity Ontology |
|---|---|
| An area of work, such as *The Moneyless World* or *Apps* | **Domain** |
| An idea or project | **Page** (a default page, `skos:Concept`), published |
| Its summary | the page's description |
| Status, kind, pieces, journal counts | the page's body |
| *Part of* a bigger project | a link to the project's page (same domain) |
| Repo, website and other links | links to external URLs |
| Journal entry (progress, learning, dead end, note) | **Snippet**, in the learned layer |
| What an Idea and a Journal entry are | **Typed pages**: classes *Idea* and *Journal entry*, properties *status* and *entry type*, relationships *part of* and *moves forward* |

Domains are flat and a page can only link pages in its own domain, so a big project and all its pieces share one domain. Ideas that belong to no big project are grouped by kind.

Journal entries go where Unity Ontology puts raw knowledge: snippets are never edited by hand and each sync replaces them. An entry that keeps proving useful can be promoted into a page, the same way a journal thought becomes an idea in the atlas.

## Files

- `atlas.ttl`: the domains, the schema and every idea, in Turtle (a text format for linked data).
- `journal/<domain>/<idea>.md`: each idea's path, one `##` section per journal entry, in the format the `markdown_folder` connector reads.
- `data/`: the public snapshot of the atlas these are built from. Ideas tied to the day job and entries with private plans stay out.
- `build.py`: rebuilds all of the above. `python3 build.py` uses `data/`; `python3 build.py ideas.txt journal.txt` first refreshes `data/` from an export of the atlas database.

The atlas page itself can also download its full, current knowledge: the *Export ontology* button at the top of the map saves it as JSON-LD (linked data written as JSON), which the same importer reads. That file holds every idea, private ones included, with each idea's path in its page body, so keep it to yourself.

## Load it into Unity Catalog

With a Unity Catalog server from the `ontology` branch running on port 8080 and `uc-knowledge` installed (`uv sync --all-extras` in `ai/knowledge`), create the domains, import the pages one domain at a time, then sync the journal:

```sh
python - <<'EOF'
from unitycatalog.knowledge import KnowledgeClient
client = KnowledgeClient("http://localhost:8080")
for d in ["moneyless-world", "apps", "ai-knowledge", "films-stories", "life", "writing-sites", "atlas"]:
    client.create_domain(d, tag_key=d)
EOF

for d in moneyless-world apps ai-knowledge films-stories life writing-sites atlas; do
  uc-knowledge-import-rdf --file atlas.ttl --domain $d --publish
done

uc-knowledge sync markdown_folder --create-source "Atlas journal" \
  --option root=./journal --option base_url=https://github.com/zanynik/book/blob/main/atlas/ontology/journal \
  --uri http://localhost:8080
```

Then point any MCP client at `http://localhost:8080/api/2.1/unity-catalog/mcp/ontology` and ask it things like *what has been tried for the zero-profit store, and what failed?*

This was tested on 20 December 2026 against a Unity Catalog server built from the `ontology` branch:
- **Import:** all 51 pages (45 ideas and the 6 schema pages) were imported with no problems, and the journal synced as 112 snippets.
- **Search:** `ontology_search` over MCP finds both layers, for example the grocery store's page next to its dead ends.
- **Atlas export:** the JSON-LD file from the atlas's export button imports too. It also holds a `work` domain, so create that domain first, or those two ideas land in whichever domain you name with `--domain`.
