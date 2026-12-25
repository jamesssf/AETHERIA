# Dragonstaff: The Stillness

A dragon staff learning game. 162 demo videos from the MasterFlowArts skill trees are laid out as a journey across Rotara:

| Continent | Level | Areas | Videos |
| --- | --- | --- | --- |
| Greenreach | Beginner | 4 | 39 |
| Tidewild | Intermediate | 9 | 77 |
| Stormspire | Advanced | 6 | 45 |
| Skyhold | Expert | 1 (final boss) | 1 |

Each area has up to 10 move nodes and a boss. Open a node, the demo loops, practice, then rate yourself: one star (can do it), two (both sides), three (in flow). Learn every move to unlock the boss; beat it to open the next area. Progress saves in the browser (export/import in Settings).

## Practice features

- **Hands-free training** (Practice button): each demo loops for a set time, then the next starts on its own. Space skips, P pauses, M mirrors, S changes speed, Esc ends. Optional beeps.
- **Mirror and slow motion** on every video.
- **The Stillness returns:** moves left unpracticed for two weeks start to fade, and go grey at three weeks. Practicing them brings the color back. Nothing re-locks.
- **Flow combos** (after the Grove Warden): chains of 2-4 learned moves that connect, trained back to back.
- **Notes** on every move, and a **practice streak** that allows one rest day between sessions.
- **Explore** lets you look inside locked areas; **Unlock all areas** (Settings) opens everything.

## Art

Drop images into `assets/` using the codes from the art prompt doc (for example `char-ranger.png`, `bio-twin-falls.jpg`). Anything missing uses drawn placeholder art. Cut-out art on a green background is keyed automatically.

## Rebuilding the move data

`js/data.js` is generated from the move tree:

```
python3 tools/build_data.py tools/seed.json js/data.js
```

After adding or renaming art in `assets/`, refresh the art list (the game only loads files on this list):

```
python3 tools/build_assets.py
```

## Scenery and composed art

`js/fx.js` holds the moving scenery (windmills, whirlpool, falls, snow, lighthouse beam). It freezes and speeds up with progress.

`tools/compose_art.py` builds some art from the paintings: Shifting Peaks, the arrival scenes, the relit bay areas and the
windmill sails. Untouched originals of the edited paintings are in `art-src/`. `tools/moving_pieces.py` then cuts clouds, waves, spray and swings out of Tidepools, Lighthouse Point and Pivot Isles (run it once, straight
after `compose_art.py`, because it also paints over where they were).

To swap in a new painting, save it over the file in
`assets/`, remove its line from the script, and run `python3 tools/build_assets.py`. When code changes, bump `?v=` in `index.html`.

## Music

`tools/render_tracks.py` composes the songs in `audio/`; the list of songs is in the Music part of `js/game.js`.

## XP, levels and the caravan

XP is spent at the caravan. Level and rank come from all XP ever earned, so they never drop (`levelStart`, `RANKS`, `wallet` in
`js/game.js`). Prices and colors are in `SHOP`. Outfits are recolored in the browser through the `assets/dye-*.png` masks
(`tools/dye_masks.py`); staff finishes and glows are painted onto the staff art.

## Run locally

```
python3 -m http.server 8000
```

### Paths, maps and the cyclone
- `tools/trace_trails.py` writes `js/trails.js`: the footpath through every level, and the route on the world and land maps (drawn as dots ahead, boot prints behind, ripples over water).
- `tools/animate_maps.py` makes the world and land map moving parts (floating isle, clouds, windmills, whirls) from `art-src/`.
- `tools/render_cyclone.py` renders the turning funnel, cloud ring and prayer flags.

### The dancing characters
- `art-src/pose-*.jpg` (arms-out paintings) are cut into a body and two bendable arms by `tools/build_rig.py`, which also fits every move in `motion/` to each character. `js/dance.js` draws them.
- To add a move: trace a front-on clip to an .npz of pose joints and staff line, run `tools/trace_motion.py` to make a loop in `motion/`, then `tools/build_rig.py`.

### Music
- `tools/render_flow.py` renders the five upbeat songs; `tools/render_tracks.py` and `tools/render_stillwater.py` the calmer ones and the story music. Settings > Music style picks between them.
