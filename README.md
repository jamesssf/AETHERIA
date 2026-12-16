# Aetheria — The Turning Flame

A dragonstaff learning adventure driven by the **skill-tree diagrams supplied for this project**. This is not a playlist browser: the diagrams define progression, branches, prerequisites, and learning tiers. Videos are demonstrations attached to the matching nodes.

## The three realms

- **Horizontal Tree** — revised Horizontal and Advanced Horizontal diagrams: static rolls, pivots, continuous rolling, rewinds, propellors, stepping, and matrix branches.
- **Chi Roll Tree** — revised Chi Roll and Advanced Chi Roll diagrams: one-sided, same-time and split-time foundations; vertical and horizontal Chi Roll families; Vi-Chi; anti-spin; pressed rolls; pressure transitions; and inside rolls.
- **Vertical & Other** — the supplied Advanced Vertical & Other diagram: tracing, throws, head rolls, vertical foundations, Dragon Wings, halos, pendulums/stalls/rocking, and partner Dragonstaff.

The game contains **161 unique interactive nodes across 166 realm-map placements**. Shared Start Here and beginner foundations appear in more than one realm. Distinct named techniques found in lesson pages are child nodes under their closest skill-tree parent; directional and camera/demo variations remain together when they are the same technique.

## Features

- Candy Crush-inspired maps with actual prerequisite connectors and locked/unlocked/completed states.
- Three curriculum realms based on the supplied diagrams.
- Large 16:9 YouTube training player; individual videos loop with YouTube's `loop=1` and `playlist=<same video ID>` parameters.
- Replay and Finished controls; multi-clip nodes progress through their lesson queue.
- Animated training character, boss introductions, and victory scenes.
- Three selectable adventurers and three dragon companions.
- Browser autosave, three named save slots, and JSON export/import.
- Self-contained SVG fantasy world map and character illustrations; no missing local image dependencies.

## Run locally

Run `python3 -m http.server 8000` from the repository root and open `http://localhost:8000`.

## Save-game behavior

Autosave and the three named slots use browser `localStorage`. Export/import creates a JSON file that can move progress between browsers/devices. Browser saves are local to the current browser profile and do not automatically sync across devices.

## Video reconciliation

The app currently contains **157 direct clip placements and 154 distinct YouTube IDs** identified from the accessible MasterFlowArts lesson pages and the Start Here orientation. The owner reports **163 skill-tree videos** in the [MasterFlowArts Demo Vids playlists](https://www.youtube.com/@MasterFlowArtsDemoVids/playlists); nine IDs remain to be reconciled. Four known positions are under **17.0 Horizontal Chi Weaves** (rolling away/towards, clockwise/counter-clockwise); their child nodes exist, but the official page does not expose individual iframe IDs in retrieved page text. Five further playlist entries still need exact titles/IDs. No titles or IDs are fabricated. See `VIDEO_AUDIT.md`, `VIDEO_AUDIT.csv`, and `VIDEO_NODE_MAP.csv`.

## GitHub Pages

This repository includes a GitHub Actions workflow at `.github/workflows/pages.yml`. Open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**. The workflow deploys the repository root on every push to `main`.

Expected site URL after the first successful deployment:

`https://jamesssf.github.io/AETHERIA/`

## Attribution

Skill-tree names, prerequisites, learning tiers, and lesson references are based on the user's supplied diagrams and public MasterFlowArts resources by Jed Fowler. Videos remain hosted by YouTube/MasterFlowArts. Aetheria is an independent learning companion and is not affiliated with MasterFlowArts.
