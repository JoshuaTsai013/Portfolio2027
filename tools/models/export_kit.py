# Blender side of `npm run models` for the kit-built assets in assets.json: the hangar, the
# current player mech, Boxy (body + three chassis) and the boss with its weapon packages.
# (The seven hand-modelled weapons go through export_weapons.py.)
#
# Run by tools/models/build-models.mjs, never by hand:
#   blender -b --factory-startup <file.blend> --python export_kit.py -- <assets.json> <job> <out dir>
#
# Read-only on the source: the .blend is opened, changed in memory and never saved.
#
# What every job does before writing GLB:
#   - Modifiers are applied in memory (bevel, triangulate, geometry nodes; armatures at rest).
#   - No skins: a mesh deformed by an armature is frozen at the rest pose. The player mechs'
#     rigid-weighted meshes are split per bone instead (see rig_to_nodes()), so every moving
#     part is a plain mesh under a node named after its bone and the site can move parts by
#     moving nodes.
#   - Collision shells, trigger volumes and anything hidden from render are left out.
#   - Empties (mounts, muzzles, yaw/pitch stages, camera and stand anchors) are kept as nodes.
#   - The vertex mask "Col" goes out as the numbers the game's shader reads (a layer mask for
#     HDRP Layered Lit, not paint; see docs/game-materials.md). build-models.mjs renames it
#     from COLOR_0 to _MASK so no viewer multiplies it into the colour. No textures, no UVs:
#     materials go out as flat colour factors.
#   - Custom properties are never exported: the files' properties hold local paths.
import json
import math
import os
import re
import sys

import bmesh
import bpy
from mathutils import Matrix

argv = sys.argv[sys.argv.index("--") + 1:]
spec = json.load(open(argv[0], encoding="utf-8"))
job_id = argv[1]
out_dir = argv[2]
job = spec["jobs"][job_id]
os.makedirs(out_dir, exist_ok=True)


def _show(layer_coll):
    for child in layer_coll.children:
        child.exclude = False
        child.hide_viewport = False
        _show(child)


_show(bpy.context.view_layer.layer_collection)
scene_coll = bpy.context.scene.collection


def depsgraph():
    bpy.context.view_layer.update()
    return bpy.context.evaluated_depsgraph_get()


def subtree(root):
    return [root] + list(root.children_recursive)


def set_parent(obj, parent):
    """Re-parent keeping the world pose (also turns a bone parent into a plain object parent)."""
    mw = obj.matrix_world.copy()
    obj.parent = parent
    obj.parent_type = "OBJECT"
    obj.matrix_world = mw


def prune(objs, drop):
    """objs minus drop (and minus drop's subtrees unless kept explicitly by keep_children).
    A kept object whose parent is dropped moves up to its nearest kept ancestor."""
    keep = [o for o in objs if o not in drop]
    keep_set = set(keep)
    for o in keep:
        p = o.parent
        if p is not None and p not in keep_set:
            while p is not None and p not in keep_set:
                p = p.parent
            set_parent(o, p)
    return keep


def realize(meshes):
    """Apply every modifier in memory: the mesh data becomes what the game shows (at rest)."""
    dg = depsgraph()
    baked = {o: bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
             for o in meshes}
    for o, me in baked.items():
        o.modifiers.clear()
        o.data = me


def free_names(names, keep):
    """New objects must get exactly these names: move any other object holding one aside."""
    for n in names:
        o = bpy.data.objects.get(n)
        if o is not None and o not in keep:
            o.name = "zz_src_" + n


def triangles(objs):
    return sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs if o.type == "MESH")


MASK_ATTR = "Col"


def mask_as_read(objs):
    """Make each mesh's mask attribute hold the numbers Unity reads, and make it the active
    colour so the exporter writes it. The mech, weapon and boss kits paint FLOAT_COLOR and
    export it LINEAR: stored number == read number, nothing to do. The hub kit paints
    BYTE_COLOR and its FBX goes out sRGB, so Unity reads the stored (sRGB-encoded) byte; the
    glTF exporter would decode it to linear instead. Copy the stored values into a FLOAT_COLOR
    attribute so glTF carries the same number the game reads."""
    for o in objs:
        if o.type != "MESH":
            continue
        me = o.data
        lay = me.color_attributes.get(MASK_ATTR)
        if lay is None:
            continue
        if lay.data_type == "BYTE_COLOR":
            values = [tuple(d.color_srgb) for d in lay.data]
            domain = lay.domain
            me.color_attributes.remove(lay)
            lay = me.color_attributes.new(MASK_ATTR, "FLOAT_COLOR", domain)
            for d, v in zip(lay.data, values):
                d.color = v
        # Both: meshes built from bmesh (the per-bone parts) start with no render colour, and
        # the exporter then writes plain white.
        me.color_attributes.active_color = lay
        me.color_attributes.render_color_index = me.color_attributes.active_color_index


def export(objs, path):
    mask_as_read(objs)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.hide_set(False)
        o.hide_viewport = False
        o.hide_select = False
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        use_visible=False,
        export_apply=False,
        export_yup=True,
        export_extras=False,
        export_animations=False,
        export_skins=False,
        export_morph=False,
        export_cameras=False,
        export_lights=False,
        export_materials="EXPORT",
        export_image_format="NONE",
        export_vertex_color="ACTIVE",
        export_texcoords=False,
        export_normals=True,
        export_tangents=False,
    )
    return dict(file=os.path.basename(path), nodes=sorted(o.name for o in objs), triangles=triangles(objs))


def dropped_by_rule(objs, prefixes=(), names=()):
    """Collision shells and volumes by name, plus anything hidden from render."""
    return [o for o in objs
            if o.hide_render or o.name.startswith(tuple(prefixes)) or o.name in names]


# -------------------------------------------------------------------------------------------
# hangar: the warehouse hub, without the shooting range
# -------------------------------------------------------------------------------------------
def hangar():
    root = bpy.data.objects[job["root"]]
    objs = subtree(root)
    drop = set()
    for g in job["drop_groups"]:
        drop.update(subtree(bpy.data.objects[g]))
    for c in job["drop_collections"]:
        drop.update(o for o in bpy.data.collections[c].objects if o in objs)
    drop.update(o for o in objs if any(s in o.name for s in job["drop_name_contains"]))
    drop.update(dropped_by_rule(objs))
    keep = prune(objs, drop)
    root.matrix_world = Matrix.Identity(4)
    realize([o for o in keep if o.type == "MESH"])
    info = export(keep, os.path.join(out_dir, job["file"]))
    info["dropped"] = len(drop)
    return [info]


# -------------------------------------------------------------------------------------------
# Player mechs: a skinned rig becomes rigid parts on bone nodes
# -------------------------------------------------------------------------------------------
def rig_to_nodes(rig, drop, merge_pattern=None):
    """Replace the armature by one empty per bone (same names, rest pose) and split every
    rigid-weighted mesh into one part per bone, parented to that bone's node. Bones whose name
    matches merge_pattern (track links: one bone per link in the game) fold into their parent
    bone, so a belt stays one part. Returns (root, {bone: node}, attached empties, parts)."""
    rig.data.pose_position = "REST"
    kids = list(rig.children_recursive)
    meshes = [o for o in kids if o.type == "MESH" and o not in drop]
    attached = [o for o in kids if o.type == "EMPTY" and o not in drop and o.parent == rig]
    merge = re.compile(merge_pattern) if merge_pattern else None

    def target(b):
        while merge and merge.search(b.name) and b.parent is not None:
            b = b.parent
        return b

    # The bones that become nodes: every deform bone, any bone something hangs from, and any
    # bone others fold into.
    used = {o.parent_bone for o in attached if o.parent_type == "BONE"}
    keep = {target(b).name for b in rig.data.bones if b.use_deform or b.name in used}
    bones = [b for b in rig.data.bones if b.name in keep]
    bone_set = {b.name for b in bones}
    names = sorted(bone_set)

    # Tag each vertex with its bone (rigid weights: the strongest group) before the modifiers
    # run, so the tag follows the bevel and geometry-nodes output.
    for o in meshes:
        groups = {g.index: g.name for g in o.vertex_groups}
        attr = o.data.attributes.new("_bone_id", "INT", "POINT")
        for v in o.data.vertices:
            best = max(v.groups, key=lambda g: g.weight, default=None)
            name = groups.get(best.group) if best else None
            bone = rig.data.bones.get(name) if name else None
            name = target(bone).name if bone else None
            if name not in bone_set:
                raise RuntimeError("%s: vertex %d is weighted to %r, not a bone node" % (o.name, v.index, name))
            attr.data[v.index].value = names.index(name)
    realize(meshes)

    root_name = rig.name
    rig.name = "zz_src_rig"
    free_names([root_name] + names, set(meshes) | set(attached))

    root = bpy.data.objects.new(root_name, None)
    scene_coll.objects.link(root)
    root.matrix_world = rig.matrix_world.copy()
    nodes = {}
    for b in sorted(bones, key=lambda b: len(b.parent_recursive)):
        e = bpy.data.objects.new(b.name, None)
        scene_coll.objects.link(e)
        p = b.parent
        while p is not None and p.name not in bone_set:
            p = p.parent
        e.parent = nodes[p.name] if p else root
        e.matrix_world = rig.matrix_world @ b.matrix_local
        nodes[b.name] = e
    bpy.context.view_layer.update()

    for o in attached:
        bone = rig.data.bones.get(o.parent_bone) if o.parent_type == "BONE" else None
        set_parent(o, nodes[target(bone).name] if bone else root)

    # Weapon sockets: in the game a weapon goes on a socket with zero offset, but that relies on
    # Unity's FBX axis conversion. In Blender (and so in glTF, which keeps Blender's relations)
    # a weapon sits under its socket turned about X; the kit's own preview weapons show it.
    # Turn the socket by that much, so a weapon GLB goes on with zero offset on the site too.
    turn = job.get("socket_turn")
    if turn:
        rot = Matrix.Rotation(math.radians(turn["x_deg"]), 4, "X")
        for o in attached:
            if not re.search(turn["pattern"], o.name):
                continue
            for w in (c for c in o.children if c not in drop):  # preview weapons must agree
                diff = w.matrix_basis.to_3x3() - rot.to_3x3()
                if max(abs(v) for row in diff for v in row) > 1e-4:
                    raise RuntimeError("%s: preview %s is not turned %s deg about X" % (o.name, w.name, turn["x_deg"]))
            o.matrix_world = o.matrix_world @ rot

    parts = []
    for o in meshes:
        me = o.data
        bm = bmesh.new()
        bm.from_mesh(me)
        layer = bm.verts.layers.int.get("_bone_id")
        if layer is None:
            raise RuntimeError("%s: the bone tag did not survive the modifiers" % o.name)
        by_bone = {}
        for i, f in enumerate(bm.faces):
            ids = [v[layer] for v in f.verts]
            by_bone.setdefault(max(set(ids), key=ids.count), []).append(i)
        for bid, faces in sorted(by_bone.items()):
            keep_faces = set(faces)
            pb = bm.copy()
            # bm.copy() keeps the face order, so the position in the sequence is the old index.
            bmesh.ops.delete(pb, geom=[f for i, f in enumerate(pb.faces) if i not in keep_faces], context="FACES")
            bmesh.ops.delete(pb, geom=[v for v in pb.verts if not v.link_faces], context="VERTS")
            pme = bpy.data.meshes.new(o.name + "-" + names[bid])
            pb.to_mesh(pme)
            pb.free()
            for m in me.materials:
                pme.materials.append(m)
            if "_bone_id" in pme.attributes:
                pme.attributes.remove(pme.attributes["_bone_id"])
            part = bpy.data.objects.new(o.name + "-" + names[bid], pme)
            scene_coll.objects.link(part)
            part.matrix_world = o.matrix_world.copy()
            set_parent(part, nodes[names[bid]])
            parts.append(part)
        bm.free()
    return root, nodes, attached, parts


def part_counts(objs):
    return {o.name: len(o.data.polygons) for o in objs if o.type == "MESH"}


# mech: the current player mech (MechRig), all in one file.
def mech():
    rig = bpy.data.objects[job["root"]]
    drop = set()
    for n in job["drop_subtrees"]:
        drop.update(subtree(bpy.data.objects[n]))
    root, nodes, attached, parts = rig_to_nodes(rig, drop)
    objs = [root] + list(nodes.values()) + attached + parts
    info = export(objs, os.path.join(out_dir, job["file"]))
    info["parts"] = part_counts(parts)
    return [info]


# boxy: Boxy split at the game's leg/body interface (Waist). The chassis file is MechRoot,
# Pelvis and everything under it except Waist, plus an empty socket_Waist where the body sits.
# The body file is Waist and everything under it, moved so the seat is at its origin: put it
# under socket_Waist with zero offset, the way a weapon goes under socket_WeaponL.
def boxy():
    rig = bpy.data.objects[job["root"]]
    drop = set()
    for c in job["drop_collections"]:
        for o in bpy.data.collections[c].objects:
            drop.update(subtree(o))
    root, nodes, attached, parts = rig_to_nodes(rig, drop, job.get("merge_bones"))
    cut = nodes[job["cut_bone"]]
    seat = cut.matrix_world.translation.copy()
    body = set(subtree(cut)) - drop
    infos = []

    free_names([job["seat_name"], job["body_root"]], set())
    socket = bpy.data.objects.new(job["seat_name"], None)
    scene_coll.objects.link(socket)
    socket.parent = cut.parent
    socket.matrix_world = Matrix.Translation(seat)
    chassis = [o for o in subtree(root) if o not in body and o not in drop]  # socket_Waist included
    info = export(chassis, os.path.join(out_dir, job["file"]))
    info["parts"] = part_counts(chassis)
    info["seat"] = [round(v, 4) for v in seat]
    infos.append(info)

    if job.get("body_file"):
        broot = bpy.data.objects.new(job["body_root"], None)
        scene_coll.objects.link(broot)
        broot.matrix_world = Matrix.Translation(seat)
        set_parent(cut, broot)
        broot.matrix_world = Matrix.Identity(4)
        bpy.context.view_layer.update()
        objs = [broot] + [o for o in subtree(cut) if o not in drop]
        info = export(objs, os.path.join(out_dir, job["body_file"]))
        info["parts"] = part_counts(objs)
        infos.append(info)
    return infos


# -------------------------------------------------------------------------------------------
# boss: the body (with its hp_ mounts) and one file per weapon package
# -------------------------------------------------------------------------------------------
def boss():
    for a in bpy.data.objects:
        if a.type == "ARMATURE":
            a.data.pose_position = "REST"
    infos = []

    body_root = bpy.data.objects[job["root"]]
    objs = subtree(body_root)
    drop = set(dropped_by_rule(objs, job["drop_prefixes"]))
    drop.update(o for o in objs if o.type == "ARMATURE")  # their skinned meshes are frozen below
    keep = [o for o in objs if o not in drop]
    realize([o for o in keep if o.type == "MESH"])
    keep = prune(objs, drop)
    body_root.matrix_world = Matrix.Identity(4)
    infos.append(export(keep, os.path.join(out_dir, job["file"])))
    infos[-1]["mounts"] = sorted(o.name for o in keep if o.name.startswith("hp_"))

    roots = sorted((o for o in bpy.data.objects if o.name.startswith(job["weapon_prefix"]) and o.parent is None),
                   key=lambda o: o.name)
    for r in roots:
        for c in list(r.constraints):
            r.constraints.remove(c)
        r.matrix_basis = Matrix.Identity(4)
        objs = subtree(r)
        drop = set(dropped_by_rule(objs, job["drop_prefixes"]))
        keep = [o for o in objs if o not in drop]
        realize([o for o in keep if o.type == "MESH"])
        keep = prune(objs, drop)
        wid = r.name[len(job["weapon_prefix"]):]
        info = export(keep, os.path.join(out_dir, job["weapon_dir"], wid + ".glb"))
        info["file"] = job["weapon_dir"] + "/" + info["file"]
        slots = [c.name[len(job["weapon_prefix"]):] for c in r.users_collection if c.name.startswith(job["weapon_prefix"])]
        extra = r.get("bosskit_slots")
        if extra:
            slots += [s.strip() for s in str(extra).split(",") if s.strip() and s.strip() not in slots]
        info["root"] = r.name
        info["slots"] = slots
        info["breakable"] = sorted(o.name for o in keep if o.name.startswith("intact_"))
        infos.append(info)
    return infos


os.makedirs(os.path.join(out_dir, job.get("weapon_dir", "")), exist_ok=True)
result = {"hangar": hangar, "mech": mech, "boxy": boxy, "boss": boss}[job["kind"]]()
print("EXPORT_REPORT" + json.dumps(result))
