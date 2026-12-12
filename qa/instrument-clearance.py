"""Component clearance in Blender's BVH, using the actual runtime poses.

blender --background --factory-startup --python-exit-code 1 --python qa/instrument-clearance.py
Optional arguments after -- include --fps 30, --outline or a list of biome IDs.
No scene, external packages or saved project are required.
"""
import argparse
from itertools import combinations
import json
from pathlib import Path
import subprocess
import sys

from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[1]
WORLDS = ["ruins", "forge", "abyss", "garden", "storm", "frost"]
# Designed seams, never the interface between a limb and an instrument.
MOUNTS = {frozenset(x) for x in [("deck", "vinyl"), ("deck", "mixer"),
                                ("keyboard", "chord"), ("windChest", "keyboard"), ("windChest", "pipe")]}
CONTACT_LIMIT = .0045  # bind-pose units, less than one pixel on the full-size pedestal


def matrix(values):
    return Matrix((values[:4], values[4:8], values[8:12], values[12:])).transposed()


def joints(names):
    """Check clearance, skipping co-moulded parts and adjacent joint sockets."""
    for a, b in combinations(names, 2):
        ga, pa = a.split("/")[:2]
        gb, pb = b.split("/")[:2]
        if ga == gb == "body":
            continue
        if ga == gb == "prop" and frozenset((pa, pb)) in MOUNTS:
            continue
        if ga == gb and ga in ("L", "R") and {pa, pb} in ({"pad", "upper"}, {"upper", "lower"}, {"lower", "hand"}):
            continue
        if a == "body/torso" and pb in ("pad", "upper"):
            continue
        yield a, b


def audit(world, fps, outline):
    raw = subprocess.check_output(["node", "qa/instrument-meshes.mjs", world, str(fps),
                                   "outline" if outline else "skin"], cwd=ROOT)
    data = json.loads(raw)
    parts = data["parts"]
    original = {k: [Vector(v) for v in shape["xyz"]] for k, shape in parts.items()}
    assert "body/torso" in parts and "body/head" in parts
    pairs = list(joints(parts))
    props = [k for k in parts if k.startswith("prop/")]
    assert props
    last, cloud, trees, bounds = {}, {}, {}, {}
    problems = {}
    max_distance = 0.
    min_height = float("inf")

    def near(a, b, margin=0):
        left, right = bounds[a], bounds[b]
        return all(left[i] <= right[i+3]+margin and right[i] <= left[i+3]+margin for i in range(3))

    for sample in data["frames"]:
        frame = sample["frame"]
        to_world = matrix(sample["toWorld"])
        for name, values in sample["matrices"].items():
            if last.get(name) == values:
                continue
            last[name] = values
            transform = matrix(values)
            points = cloud[name] = [transform @ v for v in original[name]]
            trees[name] = BVHTree.FromPolygons(points, parts[name]["tri"], all_triangles=True)
            bounds[name] = [f(p[i] for p in points) for f in (min, max) for i in range(3)]
        for prop in props:
            height = min((to_world @ p).y for p in cloud[prop])
            min_height = min(min_height, height)
            if height < 0:
                problems.setdefault(("floor", prop), frame)
        for a, b in pairs:
            if near(a, b) and trees[a].overlap(trees[b]):
                problems.setdefault(("intersection", a, b), frame)
        for side in ("L/", "R/"):
            links = ["body/torso", side+"pad", side+"upper", side+"lower", side+"hand"]
            for a, b in zip(links, links[1:]):
                if not trees[a].overlap(trees[b]):
                    problems.setdefault(("separated", a, b), frame)
            hand = side+"hand"
            best = .1
            for prop in props:
                if not near(hand, prop, best):
                    continue
                for v in cloud[hand]:
                    distance = trees[prop].find_nearest(v, best)[-1]
                    if distance is not None:
                        best = min(best, distance)
            max_distance = max(max_distance, best)
            if best > CONTACT_LIMIT:
                problems.setdefault(("missed contact", hand), frame)
    print(f"{data['key']}  poses={len(data['frames'])}  max grip gap={max_distance:.5f}  "
          f"min floor clearance={min_height:.4f}  problems={len(problems)}", flush=True)
    for pair, frame in problems.items():
        print("  ", *pair, "at", "reduced motion" if frame < 0 else f"{frame/fps:.4f} s", flush=True)
    return not problems


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--fps", type=int, default=60)
    parser.add_argument("--outline", action="store_true")
    parser.add_argument("worlds", nargs="*", default=WORLDS)
    options = parser.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
    assert all([audit(w, options.fps, options.outline) for w in options.worlds])
