# Dragonstaff: The Stillness

A dragon staff learning game. 162 demo videos from the MasterFlowArts skill trees are laid out as a journey across Rotara:

| Continent | Level | Areas | Videos |
| --- | --- | --- | --- |
| Greenreach | Beginner | 4 | 39 |
| Tidewild | Intermediate | 9 | 77 |
| Stormspire | Advanced | 6 | 45 |
| Skyhold | Expert | 1 (final boss) | 1 |

Each area has up to 10 move nodes and a boss. Open a node, the demo loops, practice, then press **Mark learned**. Clear every move to unlock the boss; beat it to open the next area. Progress saves in the browser (export/import in Settings).

## Art

Drop images into `assets/` using the codes from the art prompt doc (for example `char-ranger.png`, `bio-twin-falls.jpg`). Anything missing uses drawn placeholder art. Cut-out art on a green background is keyed automatically.

## Rebuilding the move data

`js/data.js` is generated from the move tree:

```
python3 tools/build_data.py tools/seed.json js/data.js
```

## Run locally

```
python3 -m http.server 8000
```
