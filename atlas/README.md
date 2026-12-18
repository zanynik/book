# Idea atlas

A star map of every idea and project I have, fed by a journal.

- **Open it:** https://claude.ai/artifact/TjKExxQ2kBDDQLjgiRess7 (private: only I can see my ideas and entries)
- **Source:** `index.html` here is the page's code, kept so the work is saved. It runs on claude.ai, which stores the ideas and journal and lets Claude link each entry to ideas. Opened anywhere else, it shows an empty map.

## How it works

- Ideas are stars, grouped by category and coloured by where they stand: spark, exploring, building, done, parked, or tested and found not feasible.
- A big project holds its artifacts. The Moneyless World, for example, holds this book, the film and its script, short clips, a game, a shop, podcasts and essays. They show together in one band on the map.
- Each journal entry is linked to ideas as progress, a learning, a dead end or a note. The dots under each star are that path.
- "Have I been here before?" checks a new thought against everything recorded, so tested paths are not walked twice.

## How the knowledge is stored

The atlas keeps its knowledge in the shape of Unity Ontology, the open context layer in Unity Catalog OSS: areas are domains, ideas are pages, journal entries are snippets. `ontology/` holds the public atlas in that format, ready to load into a Unity Catalog server so any MCP agent can read it. See [ontology/README.md](ontology/README.md) for why it was chosen over NVIDIA's Auto Ontology.

## The loop

The atlas is itself one of the ideas on the map ("This atlas"). Changes I want to its look or behaviour go into the journal, linked to it, and the page is rebuilt from them.

Next: journal in slowclaw.social and have those entries feed the map.
