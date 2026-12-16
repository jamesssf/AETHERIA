# MasterFlowArts video-to-node audit

## Curriculum rule

The **user-supplied skill-tree diagrams define progression**. The YouTube channel playlists are a source of demonstrations/tutorials to attach to those nodes; they do not define level order. Distinct named techniques found inside multi-video lessons have been split into child nodes below the closest tree parent. Direction, grip, camera, and demo/tutorial variants remain grouped when they are still the same movement.

## Current verified mapping

| Measure | Count |
|---|---:|
| Unique interactive skill nodes | 161 |
| Realm-map placements | 166 |
| Direct video placements from MasterFlowArts lesson pages | 156 |
| Distinct direct YouTube IDs from lesson pages | 153 |
| Shared Start Here orientation video placements | 1 |
| Total direct clip placements in the app | 157 |
| Total distinct direct YouTube IDs in the app | 154 |
| Extra Dragonstaff Playground homepage video in archive (not a skill node) | 1 |

The 166 map placements include five repeated appearances of shared content: the Start Here node appears in all three realms, and the three beginner Chi Roll foundations appear in both Horizontal and Chi Roll realms. The 161 underlying nodes remain unique.

## Reconciliation against the owner's 163-video playlist count

The project owner reports **163 skill-tree videos** in the [MasterFlowArts Demo Vids playlist hub](https://www.youtube.com/@MasterFlowArtsDemoVids/playlists). The channel's dynamic playlist page is not exposing its individual playlist/video rows to the current retrieval path. I can inspect the public MasterFlowArts skill-tree lesson pages, but I cannot currently enumerate every video card on the YouTube channel's playlist page.

The build maps **154 unique, directly identified video IDs**, leaving **9 IDs to reconcile** against the reported 163-video count. Four known source positions are under **17.0 Horizontal Chi Weaves**: Rolling Away Clockwise, Rolling Away Counter-Clockwise, Rolling Towards Clockwise, and Rolling Towards Counter-Clockwise. All four have dedicated child nodes and official page links, but the page-text extraction does not expose their individual iframe IDs. The other five playlist entries are not individually named in the lesson-page text currently retrievable, so their titles and best-fit skill-tree branches cannot be responsibly inferred yet.

The Chi Rolls tree page says to watch its introductory video first. The homepage embed labelled “Skill-tree introduction / overview” is provisionally assigned to the shared **Start Here · Skill-Tree Orientation** node. Verify this against the channel playlist list when it is available. The separate “Dragonstaff Playground” homepage video remains an optional archive item, not a skill-tree move.

## Where extra technique nodes were placed

Examples of additional named techniques separated into child nodes include:

- **50.0 Static / 2-Armed Rolls:** Hand Pass, Horizontal Throw, Superman Turns, Bridges.
- **51.0 / 52.0 body integration:** 2-Armed Minimal Steve, 2-Armed Chest Roll, Duckout / Minimal Steve, Chest Roll / Minimal Chest Steve.
- **53.0 / 56.0 / 57.0 pivots:** Combover, Hand Spins, Body-Entry Elbow Pivots, Shoulder Pivots, SuperSpin and Antiturn.
- **58.0 / 59.0 body pivots:** Back Pivots, Chest Pivots, Back Spins, and the diagram's Chest Spins branch.
- **60.0 / 62.0 transitions:** Takeouts, Place-ons, combined transitions, Body/Arm Rewinds, One-Handed and Two-Handed Rewinds.
- **64.0 / 69.0 flow branches:** Forearm, Upper-Arm and Throatside Stepping; Upper-Arm Propellors and Prayer Rolls.
- **Chi Roll branches:** palms-up and darkside foundations, extra half/full spins, pivot variations, bridges, timing, Box Chi Rolls, low/high weaves, Fountains, Windmills, Vi-Chi Variations, T-Roll Sweeps, split-time/moving T-Rolls, and the four 17.0 direction nodes.

The supplied advanced Vertical & Other tree is also represented as its own realm; it is not replaced by the current YouTube playlist order.

## Files

- `VIDEO_NODE_MAP.csv` — each direct video placement, mapped to the exact in-game node.
- `VIDEO_AUDIT.csv` — direct video placements, the four named unresolved 17.0 source positions, the provisional intro match, and the optional homepage extra.
- `CURRICULUM_MANIFEST.json` — tree and node counts.

## Sources

- [MasterFlowArts Dragonstaff Skill Trees](https://www.masterflowarts.com/dragonstaff/dragonstaff-skill-trees)
- [Horizontal Skill Tree](https://www.masterflowarts.com/dragonstaff/dragonstaff-skill-trees/horizontal-skill-tree)
- [Chi Rolls Skill Tree](https://www.masterflowarts.com/dragonstaff/dragonstaff-skill-trees/chi-rolls-skill-tree)
- [17.0 Horizontal Chi Weaves](https://www.masterflowarts.com/dragonstaff/dragonstaff-skill-trees/chi-skill-tree-pages/horizontal-chi-rolls/17-0-horizontal-chi-weaves)
- [MasterFlowArts Demo Vids playlists](https://www.youtube.com/@MasterFlowArtsDemoVids/playlists)