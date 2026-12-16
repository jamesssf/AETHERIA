import json, sys
seed = json.load(open(sys.argv[1]))
N = seed['nodes']; by = {x['id']: x for x in N}
skills = {x['t'].split(' ')[0]: x for x in N if x['k'] == 'skill'}
def moves(num):
    s = skills[num]
    return sorted([m for m in N if m['k'] == 'move' and m['p'] == s['id']], key=lambda m: m['o'])
def sel(spec, pool):
    kind, val = spec
    if kind == 'skill': return [m for m in pool if m['p'] == skills[val]['id']]
    if kind == 'starts': return [m for m in pool if m['t'].lower().startswith(val.lower())]
    if kind == 'has': return [m for m in pool if val.lower() in m['t'].lower()]
    if kind == 'ends': return [m for m in pool if m['t'].endswith(val)]
C = [
 ('greenreach','Greenreach','Beginner','#8fd16f',[
  ('windmill-meadows','Windmill Meadows',['1.0'],('starts','Darkside'),'Still Knot: Darkside Chi'),
  ('twin-falls','Twin Falls',['2.0','3.0'],('starts','split time variations'),'Still Knot: Split-Time Variations'),
  ('mirror-lake','Mirror Lake',['15.0','21.0'],('starts','T-Rolls - Turns'),'Still Knot: T-Roll Turns'),
  ('bridgewood','Bridgewood',['50.0','51.0'],('starts','Combining 2 Armed'),'The Grove Warden')]),
 ('tidewild','Tidewild','Intermediate','#3fc4a8',[
  ('lighthouse-point','Lighthouse Point',['8.0','9.0'],('starts','Turning with Bridges'),'Still Knot: Turning with Bridges'),
  ('tidepools','Tidepools',['4.0'],('starts','Darkside Chi'),'Still Knot: Darkside Chi'),
  ('whirlpool-bay','Whirlpool Bay',['5.0'],('starts','Extra Spins'),'Still Knot: Extra Spins'),
  ('backwater-mangroves','Backwater Mangroves',['6.0'],('ends','- Left'),'Still Knot: Left-Side Anti-Spin'),
  ('weavers-jungle',"Weaver's Jungle",['16.0','17.0'],('skill','17.0'),'Still Knot: Horizontal Weaves'),
  ('coral-deep','Coral Deep',['20.0','24.0'],('skill','24.0'),'Still Knot: Vertical Pressure Rolls'),
  ('corkscrew-caves','Corkscrew Caves',['12.0','22.0','23.0'],('has','TwisTees - Weaves'),'Still Knot: The Corkscrew'),
  ('pivot-isles','Pivot Isles',['52.0','53.0','56.0','57.0'],('has','Super spin'),'Still Knot: Super Spin and Antiturn'),
  ('propeller-cliffs','Propeller Cliffs',['62.0','66.0','68.0','69.0'],('skill','69.0'),'The Tide Warden')]),
 ('stormspire','Stormspire','Advanced','#5fb6f0',[
  ('glacier-looms','Glacier Looms',['10.0'],('starts','Low Weaves'),'Still Knot: Low Weaves'),
  ('fountain-gorge','Fountain Gorge',['7.0','11.0'],('skill','11.0'),'Still Knot: Windmills and Fountains'),
  ('shifting-peaks','Shifting Peaks',['13.0','14.0','18.0','25.0','26.0'],('skill','14.0'),'Still Knot: Transitions'),
  ('cyclone-plateau','Cyclone Plateau',['54.0','58.0','59.0'],('skill','59.0'),'Still Knot: Back Spins'),
  ('stairs-of-the-sky','Stairs of the Sky',['60.0','61.0','63.0','64.0'],('skill','64.0'),'Still Knot: Stepping'),
  ('matrix-gate','Matrix Gate',['70.0','71.0'],('skill','71.0'),'The Storm Warden')]),
 ('skyhold','Skyhold','Expert','#c58af0',[
  ('aurex-summit',"Aurex's Summit",['72.0'],('skill','72.0'),'Aurex the Still Dragon')]),
]
def mv(m):
    o = {'id': m['id'], 't': m['t'], 'v': m['v']}
    if m.get('tut'): o['tut'] = m['tut']
    tg = m.get('tg') or {}
    keep = {k: tg[k] for k in ('plane', 'rot', 'tech', 'type', 'hands') if tg.get(k)}
    if keep: o['tg'] = keep
    return o
out = []; seen = []
for cid, name, lvl, col, biomes in C:
    bl = []
    for i, (bid, bname, nums, bspec, bossname) in enumerate(biomes):
        pool = [m for n in nums for m in moves(n)]
        boss = sel(bspec, pool)
        assert boss, (bid, bspec)
        reg = [m for m in pool if m not in boss]
        seen += [m['id'] for m in pool]
        kind = 'final' if cid == 'skyhold' else ('warden' if i == len(biomes) - 1 else 'knot')
        bl.append({'id': bid, 'name': bname, 'skills': [skills[n]['t'] for n in nums],
                   'nodes': [mv(m) for m in reg],
                   'boss': {'name': bossname, 'kind': kind, 'phases': [mv(m) for m in boss]}})
        print(f'{cid:11} {bid:20} reg={len(reg):2} boss={len(boss)}')
    out.append({'id': cid, 'name': name, 'level': lvl, 'color': col, 'biomes': bl})
allmoves = [m['id'] for m in N if m['k'] == 'move']
assert sorted(seen) == sorted(allmoves), (len(seen), len(allmoves))
print('placed', len(seen), 'of', len(allmoves))
open(sys.argv[2], 'w').write('window.GAME_DATA = ' + json.dumps(out, ensure_ascii=False) + ';\n')
