"""Run after node lab/qa/poses.mjs cpp --dump. Tests the rendered, weighted meshes."""
from pathlib import Path
from itertools import combinations
import sys
import json
import re
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

root = Path(__file__).resolve().parents[2] / 'shots/cpp26/qa'
targets = dict(morthos='Bell', vulkar='Phoenix', nyxara='Lyre', briarok='BloomTom',
               fulgra='Vinyl', nivor='Triad')
props = re.compile(r'^(Bell|Clapper|Phoenix|Amp|Lyre|TideStar|BloomTom|Console|Vinyl|Faders|Resonator|Keys|Triad|Stand)')
playing = re.compile('^(Grip|PlayingArm|PlayingForearm|Finger)')
mounts = [{'Bell', 'Clapper'}, {'Lyre','TideStar'}, {'Faders', 'Console'}, {'Vinyl', 'Console'},
          {'Keys', 'Triad'}, {'Keys', 'Stand'}, {'Stand', 'Resonator'}]


def matrix(values):
    return Matrix((values[:4], values[4:8], values[8:12], values[12:])).transposed()


def wanted(a, b, solo):
    # The bell and wrist rotor stay attached to their own gauntlet.
    # Include contacts between opposite arms and with the shoulders, face,
    # boots, chest, fins and all articulated parts of the headpiece.
    for part, other in ((a,b),(b,a)):
        if part.startswith('Crest') and other.startswith(('Scarf','Antenna','Sleeve')):
            return True
        if part.startswith('Pack') and other=='Helmet':
            return True
        if part.startswith(('Glove','Cuff')):
            return not (other.startswith(('Glove','Sleeve','Cuff')) and part[-1]==other[-1])
        if part.startswith(('Fist','Elbow','Rotor')):
            return not (other.startswith(('Fist','Elbow','Shoulder','Clapper','Rotor')) and part[-1]==other[-1])
    # The colored facets on the drums are fixed to their own shells.
    if a.startswith('Rind'+b[-1]) and b.startswith('BloomTom') or b.startswith('Rind'+a[-1]) and a.startswith('BloomTom'):
        return False
    if not solo:
        if 'Wand' in (a,b):
            return 'HandL' not in (a,b)
        for part,other in ((a,b),(b,a)):
            if part.startswith(('HandL','HandR','Forearm')):
                return not (other.startswith(('Hand','Arm','Forearm')) and part[-1]==other[-1])
        return False
    if props.match(a) and props.match(b) and {props.match(a)[1], props.match(b)[1]} in mounts:
        return False
    if (a.startswith('Grip') and b.startswith('Finger'+a[-1]) or
        b.startswith('Grip') and a.startswith('Finger'+b[-1])):
        return False
    if a.startswith('PlayingArm') and b in ('Torso', 'Recital') or b.startswith('PlayingArm') and a in ('Torso', 'Recital'):
        return False
    if playing.match(a) and playing.match(b) and a[-1] == b[-1] and 'PlayingForearm' in (playing.match(a)[1], playing.match(b)[1]):
        return False
    return bool(playing.match(a) or playing.match(b) or props.match(a) or props.match(b))


def check(path):
    data = json.loads(path.read_text(encoding='utf8'))
    key, mode = data['key'], data['id']
    solo = mode in ('Solo', 'Strike')
    parts = {p['name']: p for p in data['parts']}
    assert len(parts) == len(data['parts'])
    joints = [(a, b) for a, b in combinations(parts, 2) if wanted(a, b, solo)]
    used = {a for pair in joints for a in pair}
    idx = {k: i for i, k in enumerate(parts)}
    data_points = {k: [Vector(v) for v in parts[k]['xyz']] for k in used}
    failures = {}
    max_gap = 0
    cache, meshes, clouds, bounds = {}, {}, {}, {}
    contacts, connections = [], []
    # Fulgra's rear turbine must clear the cable runs and still sit
    # against the housing. RotorL/R are Vóltis's independent wrist coils.
    if key=='fulgra' and 'Rotor' in parts:
        contacts.append(('Rotor','Torso'))
    if key=='spark':
        for side in ('L','R'):
            connections.extend([('Jacket','Sleeve'+side),('Sleeve'+side,'Cuff'+side),('Cuff'+side,'Glove'+side),
                                ('Leg'+side,'Boot'+side)])
        connections.append(('Helmet','Antenna'))
        for part in parts:
            if part.startswith('Crest'):
                connections.append(('Helmet',part))
            elif part.startswith(('Charm','Pack')):
                connections.append(('Jacket',part))
            elif part.startswith('Sole'):
                connections.append(('Boot'+part[-1],part))
    if 'FistL' in parts:
        for side in ('L','R'):
            connections.extend([('Shoulder'+side,'Elbow'+side),('Elbow'+side,'Fist'+side)])
        if 'BellLoop' in parts:
            connections.append(('Head','BellLoop'))
    if solo:
        for side in ('L','R'):
            palm='Grip'+side
            connections.extend([('PlayingArm'+side,'PlayingForearm'+side),('PlayingForearm'+side,palm)])
            if key=='nivor':
                for j in range(3):
                    digit='Finger'+side+str(j)
                    connections.append((digit,palm))
                    contacts.append((digit,'Triad'+side+str(j)))
            else:
                contacts.append((palm,targets[key]+(side if key not in ('nyxara','vulkar') else '')))

    def error(reason, frame, pt=None):
        if reason not in failures:
            failures[reason] = (frame, None if pt is None else tuple(round(x, 3) for x in pt))

    def nearby(a,b):
        m,n=bounds[a],bounds[b]
        return all(m[i]<=n[3+i] and n[i]<=m[3+i] for i in range(3))

    for frame, values in enumerate(data['frames']):
        for k in used:
            new=values[idx[k]]
            if cache.get(k)==new:
                continue
            cache[k]=new
            transform=matrix(new)
            pts=clouds[k]=[transform@pt for pt in data_points[k]]
            meshes[k]=BVHTree.FromPolygons(pts,parts[k]['tri'],all_triangles=True)
            bounds[k]=[f(p[i] for p in pts) for f in (min,max) for i in range(3)]
        for a,b in joints:
            if not nearby(a,b):
                continue
            pairs=meshes[a].overlap(meshes[b])
            if pairs:
                pt=clouds[a][parts[a]['tri'][pairs[0][0]][0]]
                error((a,b),frame,pt)
        if contacts:
            for hand,target in contacts:
                closest=.15
                for pt in clouds[hand]:
                    distance=meshes[target].find_nearest(pt,closest)[-1]
                    if distance is not None:
                        closest=min(closest,distance)
                # A string can meet the middle of the pick edge between
                # vertices. Subdivide only candidates near the instrument.
                if closest > .008:
                    points=clouds[hand]
                    candidates={i for i,v in enumerate(points)
                                if meshes[target].find_nearest(v,.04)[-1] is not None}
                    edges={(min(i,j),max(i,j)) for a,b,c in parts[hand]['tri']
                           for i,j in ((a,b),(b,c),(c,a)) if i in candidates and j in candidates}
                    for i,j in edges:
                        for t in (.25,.5,.75):
                            distance=meshes[target].find_nearest(points[i].lerp(points[j],t),closest)[-1]
                            if distance is not None:
                                closest=min(closest,distance)
                max_gap=max(max_gap,closest)
                if closest>.009:
                    error(('gap',hand,target),frame)
        for a,b in connections:
            if not meshes[a].overlap(meshes[b]):
                error(('detached',a,b),frame)
    if failures or solo:
        print(path.stem,len(data['frames']),'max gap',round(max_gap,5),'issues',len(failures),flush=True)
        for rule, info in failures.items():
            print('   ',rule,info,flush=True)
    return len(failures)


args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
files=sorted(root.glob((args[0] if args else 'cpp-*-Solo')+'.json'))
if '--costume' in args:
    files=[p for p in files if not p.stem.endswith(('-Solo','-Strike'))]
assert files
issues=sum(check(p) for p in files if not p.stem.endswith('-bounds'))
print("Total issues",issues,flush=True)
if '--strict' in args:
    assert not issues
