# Aetheria — The Turning Flame

A static dragonstaff learning adventure whose progression is driven by the **skill-tree diagrams supplied for this project**. This is not a playlist viewer. The diagrams define the core branches, prerequisite relationships, and learning tiers. YouTube demonstrations/tutorials are attached to matching techniques.

## Three realms

- **Horizontal Tree** — revised Horizontal and Advanced Horizontal diagrams: static rolls, pivots, continuous rolling, rewinds, propellors, stepping, and matrix branches.
- **Chi Roll Tree** — revised Chi Roll and Advanced Chi Roll diagrams: one-sided/same-time/split-time foundations, vertical and horizontal Chi Roll families, Vi-Chi, anti-spin, pressed rolls, pressure transitions, and inside rolls.
- **Vertical & Other** — the supplied Advanced Vertical & Other diagram: tracing, throws, head rolls, vertical foundations, Dragon Wings, halos, pendulums/stalls/rocking, and partner Dragonstaff.

The map contains **161 unique interactive nodes across 166 realm-map placements**. Shared Start Here and beginner foundations appear in more than one realm. Distinct named techniques found in multi-video source lessons are child nodes under their closest skill-tree parent. Direction, grip, and camera/demo/tutorial variants remain grouped when they are the same technique.

## Game features

- Candy Crush-inspired world maps with prerequisite connectors and locked, unlocked, and completed nodes.
- Three curriculum realms built from the supplied diagrams.
- Shared **Start Here · Skill-Tree Orientation** node.
- Additional named technique nodes found in lesson material, including Hand Pass, Horizontal Throw, Superman Turns, Bridges, Combover, Hand Spins, pivots, stepping variants, Fountains, Windmills, and T-Roll variants.
- Large 16:9 YouTube training player. Individual videos loop with `loop=1` and `playlist=<same video ID>`.
- Replay and Finished controls; multi-clip nodes advance through their lesson queue.
- Animated training character, boss introductions, and victory scenes.
- Three selectable adventurers and three dragon companions.
- Browser autosave, three named save slots, and JSON export/import.
- Original fantasy map and character art, plus a Codex with the supplied source-tree diagrams.

## Run locally

Keep `index.html` beside the `assets/` folder. Run `python3 -m http.server 8000` from the repository root, then open `http://localhost:8000`.

## Save-game behavior

Autosave and the three named slots use browser `localStorage`. Export/import creates a JSON save file that can move progress between browsers or devices. Browser saves are local to the current browser profile and do not automatically sync between devices.

## Video reconciliation

The app currently contains **157 direct clip placements and 154 distinct YouTube IDs** from the accessible MasterFlowArts lesson pages and the shared Start Here orientation. The project owner reports **163 skill-tree videos** across the [MasterFlowArts Demo Vids playlists](https://www.youtube.com/@MasterFlowArtsDemoVids/playlists); nine IDs remain to be reconciled. Four known named lessons are children of **17.0 Horizontal Chi Weaves** (rolling away/towards, clockwise/counter-clockwise); their official page does not expose individual iframe IDs in the retrieved page text. Five other playlist entries still need exact titles/IDs. No IDs or technique names are fabricated. See `VIDEO_AUDIT.md`, `VIDEO_AUDIT.csv`, and `VIDEO_NODE_MAP.csv`.

## GitHub Pages

This repository includes a GitHub Actions workflow at `.github/workflows/pages.yml`. In GitHub, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**. The workflow deploys the repository root on every push to `main`. Once Pages is enabled and the deployment succeeds, the site URL will be:

`https://jamesssf.github.io/AETHERIA/`

## Attribution

Skill names, prerequisites, learning tiers, revised source diagrams, and tutorial-video references are based on the user's supplied materials and public MasterFlowArts resources by Jed Fowler. Videos remain hosted by YouTube/MasterFlowArts. Aetheria is an independent learning companion and is not affiliated with MasterFlowArts. The fantasy setting, interface, world map, and character art are original for this project.
