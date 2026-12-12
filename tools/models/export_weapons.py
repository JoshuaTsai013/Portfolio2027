# Blender side of `npm run models`: exports the weapons listed in weapons.json to raw GLB.
#
# Run by tools/models/build-models.mjs, never by hand:
#   blender -b --factory-startup <weapons.blend> --python export_weapons.py -- <weapons.json> <out dir>
#
# Read-only on the source: the .blend is opened, changed in memory and never saved.
#
# Two files per weapon:
#   <id>.full.glb  as it looks in the game: every part, modifiers applied. Parts added later by a
#                  generator (names ending in a suffix from "generated_suffixes") stay separate
#                  nodes; build-models.mjs marks them extras.generated = true for the viewer.
#   <id>.base.glb  hand-made meshes only: generated parts left out, modifiers off, so a
#                  wireframe shows the topology as it was modelled.
#
# Empties (muzzles, spin/slide pivots) are kept as nodes; they cost nothing and the viewer can
# use them. Custom properties are never exported: the file's scene properties hold local paths.
import json
import os
import sys

import bpy
from mathutils import Matrix

argv = sys.argv[sys.argv.index("--") + 1:]
spec = json.load(open(argv[0], encoding="utf-8"))
out_dir = argv[1]
os.makedirs(out_dir, exist_ok=True)

suffixes = tuple(spec["generated_suffixes"])


def is_generated(obj):
    # SM_<id>_trim, SM_<id>_fitting, SM_<id>_fitting1 ...
    tail = obj.name.rsplit("_", 1)[-1].rstrip("0123456789")
    return tail in suffixes


def export(root, objs, path, apply_modifiers):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.hide_set(False)
        o.select_set(True)
    bpy.context.view_layer.objects.active = root
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        use_visible=False,
        export_apply=apply_modifiers,
        export_yup=True,
        export_extras=False,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
        export_materials="EXPORT",
        export_image_format="NONE",
        export_vertex_color="ACTIVE",
        export_texcoords=False,
        export_normals=True,
        export_tangents=False,
    )


# Make every collection visible so selection works regardless of how the file was saved.
def _show(layer_coll):
    for child in layer_coll.children:
        child.exclude = False
        child.hide_viewport = False
        _show(child)


_show(bpy.context.view_layer.layer_collection)

report = {}
for wid in spec["weapons"]:
    root = bpy.data.objects["WPN_" + wid]
    root.matrix_world = Matrix.Identity(4)
    kids = list(root.children_recursive)
    generated = [o for o in kids if is_generated(o)]

    export(root, [root] + kids, os.path.join(out_dir, wid + ".full.glb"), True)

    hand = [o for o in kids if o not in generated]
    saved = {}
    for o in hand:
        for m in o.modifiers:
            saved[(o.name, m.name)] = m.show_viewport
            m.show_viewport = False
    export(root, [root] + hand, os.path.join(out_dir, wid + ".base.glb"), True)
    for (oname, mname), shown in saved.items():
        bpy.data.objects[oname].modifiers[mname].show_viewport = shown

    report[wid] = dict(generated=[o.name for o in generated])

print("EXPORT_REPORT" + json.dumps(report))
