# -*- coding: utf-8 -*-
"""Open World workshop: turns 3D models into plain .glb files that Open World can read.

Started by start-workshop.bat, which runs it inside Blender without a window. It then waits.
Whatever model is put into the folder "in" comes out in the folder "out" as one .glb file:
thinned if it is too heavy, its pictures made smaller, its skeleton stood still. The original
goes to "done", or to "failed" with a note that says why.

A model that needs other files (pictures, .mtl, .bin) is dropped as one folder or one .zip.

Reads .fbx .obj .glb .gltf .ply .stl .usd .usda .usdc .usdz .abc .blend, and .dae .x3d .wrl .3ds
where this Blender still has a reader for them.

Open World's own reader (js/model.js) takes: triangles, places in the scene, a colour and one
picture per material, colours per corner. It does not take skeletons, Draco or Meshopt, more
than 600 parts or more than 1.5 million triangles. What this script writes stays inside that.

Nothing here touches the network. It only reads and writes inside its own folder.
"""
import json
import os
import shutil
import struct
import sys
import threading
import time
import traceback
import zipfile

import bpy

VERSION = '2026-12-26a'
HERE = os.path.dirname(os.path.abspath(__file__))
IN, OUT, DONE, FAILED, WORK, LOG = (os.path.join(HERE, d) for d in ('in', 'out', 'done', 'failed', 'work', 'log'))
QUIET = 6.0           # seconds the folder "in" must lie still before its content is taken
PARTS_MOST = 200      # more parts than this are joined (the page stops at 600)
PAGE_TRIANGLES = 1500000

DEFAULTS = {'triangles': 300000, 'picture': 2048, 'pictures': 'colour', 'pose': 'first', 'tall': 0.0, 'scale': 1.0, 'minutes': 60}
SETTINGS_TEXT = """# Settings for the workshop. A line that starts with # is a note.
# A file with this name inside a folder you drop in counts for that folder only.

# Most triangles a model may keep. A heavier one is thinned down to this. 0 leaves it as it is.
# (Open World reads up to 1,500,000, and a laptop is happier with far fewer.)
triangles = 300000

# Longest side of a picture on the model, in pixels. Larger ones are made smaller. 0 leaves them.
picture = 2048

# Which pictures to keep: colour (the one Open World shows) or all (gloss and relief too, for use elsewhere).
pictures = colour

# A model with a skeleton: stand it as its first movement begins (first) or as it was built (rest).
pose = first

# Make the model this many metres tall. 0 keeps the size in the file.
tall = 0

# Multiply its size. 1 keeps it. (Many old files are in centimetres: 0.01 mends that.)
scale = 1

# Give up on one model after this many minutes.
minutes = 60
"""

READERS = {
    '.glb': ['import_scene.gltf'], '.gltf': ['import_scene.gltf'],
    '.fbx': ['wm.fbx_import', 'import_scene.fbx'],
    '.obj': ['wm.obj_import', 'import_scene.obj'],
    '.ply': ['wm.ply_import', 'import_mesh.ply'],
    '.stl': ['wm.stl_import', 'import_mesh.stl'],
    '.usd': ['wm.usd_import'], '.usda': ['wm.usd_import'], '.usdc': ['wm.usd_import'], '.usdz': ['wm.usd_import'],
    '.abc': ['wm.alembic_import'],
    '.dae': ['wm.collada_import'],
    '.x3d': ['import_scene.x3d'], '.wrl': ['import_scene.x3d'],
    '.3ds': ['import_scene.max3ds', 'import_scene.autodesk_3ds'],
    '.blend': [],
}
GONE = {
    '.dae': 'This Blender no longer reads Collada (.dae) files; version 5 dropped them. Save it as .fbx, .obj or .glb in the program it came from, or in Blender 4.5.',
    '.x3d': 'This Blender has no reader for X3D and VRML switched on. Save it as .obj or .glb first.',
    '.wrl': 'This Blender has no reader for X3D and VRML switched on. Save it as .obj or .glb first.',
    '.3ds': 'This Blender has no reader for .3ds switched on. Save it as .fbx or .obj first.',
}
FOREIGN = {'.skp': 'SketchUp', '.max': '3ds Max', '.c4d': 'Cinema 4D', '.ma': 'Maya', '.mb': 'Maya', '.3dm': 'Rhino', '.dwg': 'AutoCAD', '.dxf': 'AutoCAD',
           '.ifc': 'a building model (IFC)', '.rvt': 'Revit', '.step': 'CAD (STEP)', '.stp': 'CAD (STEP)', '.iges': 'CAD (IGES)', '.igs': 'CAD (IGES)',
           '.sldprt': 'SolidWorks', '.lwo': 'LightWave', '.ztl': 'ZBrush', '.vox': 'MagicaVoxel', '.schematic': 'Minecraft', '.schem': 'Minecraft',
           '.litematic': 'Minecraft', '.nbt': 'Minecraft', '.mca': 'Minecraft', '.pmx': 'MikuMikuDance', '.pmd': 'MikuMikuDance'}
SHAPES = {'MESH', 'CURVE', 'SURFACE', 'FONT', 'META'}
SKIP = {'desktop.ini', 'thumbs.db', '.ds_store'}


class Refuse(Exception):
    """A model that cannot be converted, with a sentence a person can act on."""


# ---------------------------------------------------------------- small things

def stamp():
    return time.strftime('%Y-%m-%d %H:%M:%S')


def say(*parts):
    line = ' '.join(str(p) for p in parts)
    try:
        print('[workshop] ' + line, flush=True)
    except Exception:
        try:
            print('[workshop] ' + line.encode('ascii', 'replace').decode('ascii'), flush=True)
        except Exception:
            pass
    try:
        path = os.path.join(LOG, 'workshop.log')
        if os.path.exists(path) and os.path.getsize(path) > 2000000:
            os.replace(path, os.path.join(LOG, 'workshop-older.log'))
        with open(path, 'a', encoding='utf-8') as f:
            f.write(stamp() + '  ' + line + '\n')
    except Exception:
        pass


def patient(fn, *args):
    """Windows now and then holds a fresh file for a moment (a virus scanner, the indexer). Try a few times before giving up."""
    for n in range(8):
        try:
            return fn(*args)
        except PermissionError:
            if n == 7:
                raise
            time.sleep(0.4)


def write(path, text):
    tmp = path + '.part'
    with open(tmp, 'w', encoding='utf-8') as f:
        f.write(text)
    patient(os.replace, tmp, path)


def read_json(path, otherwise):
    try:
        with open(path, encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return otherwise


def free_name(folder, name):
    """A name in folder that is not taken yet."""
    stem, ext = os.path.splitext(name)
    out, n = name, 1
    while os.path.exists(os.path.join(folder, out)):
        n += 1
        out = '%s (%d)%s' % (stem, n, ext)
    return out


def blender_name():
    try:
        return 'Blender ' + bpy.app.version_string
    except Exception:
        return 'Blender'


def beat(doing):
    try:
        write(os.path.join(LOG, 'running.txt'), '%s  %s\nworkshop %s, %s\n' % (stamp(), doing, VERSION, blender_name()))
    except Exception:
        pass


def find_op(name):
    """bpy.ops.<module>.<name> if this Blender has it, else None."""
    mod, fn = name.split('.')
    try:
        op = getattr(getattr(bpy.ops, mod), fn)
        op.get_rna_type()
        return op
    except Exception:
        return None


def op_names(mod, word):
    try:
        return sorted(n for n in dir(getattr(bpy.ops, mod)) if word in n)
    except Exception:
        return []


def about():
    """What this Blender can read and write, so the script can be fitted to it from afar."""
    lines = ['workshop ' + VERSION, blender_name(), 'python ' + sys.version.split()[0], 'binary ' + str(getattr(bpy.app, 'binary_path', '')), '']
    for ext in sorted(READERS):
        found = [n for n in READERS[ext] if find_op(n)]
        lines.append('%-7s %s' % (ext, ', '.join(found) if found else ('wm.open_mainfile' if ext == '.blend' else 'NO READER')))
    lines += ['', 'wm import: ' + ', '.join(op_names('wm', 'import')), 'import_scene: ' + ', '.join(op_names('import_scene', '')), 'import_mesh: ' + ', '.join(op_names('import_mesh', '')), 'export_scene: ' + ', '.join(op_names('export_scene', '')), 'wm export: ' + ', '.join(op_names('wm', 'export'))]
    gl = find_op('export_scene.gltf')
    if gl:
        try:
            lines += ['', 'gltf export options: ' + ', '.join(sorted(gl.get_rna_type().properties.keys()))]
        except Exception as e:
            lines += ['', 'gltf export options could not be listed: %s' % e]
    else:
        lines += ['', 'NO glTF EXPORTER: nothing can be written']
    try:
        import numpy
        lines.append('numpy ' + numpy.__version__)
    except Exception as e:
        lines.append('NO numpy: %s' % e)
    write(os.path.join(LOG, 'about-this-blender.txt'), '\n'.join(lines) + '\n')
    return bool(gl)


def read_settings(path):
    out = {}
    try:
        with open(path, encoding='utf-8-sig') as f:
            for line in f:
                line = line.split('#', 1)[0].strip()
                if '=' not in line:
                    continue
                k, v = (s.strip().lower() for s in line.split('=', 1))
                if k not in DEFAULTS:
                    continue
                if isinstance(DEFAULTS[k], str):
                    out[k] = {'color': 'colour'}.get(v, v)
                else:
                    try:
                        out[k] = type(DEFAULTS[k])(float(v.replace(',', '.').replace(' ', '')))
                    except ValueError:
                        pass
    except OSError:
        pass
    return out


# ---------------------------------------------------------------- one model

def tris_of(me):
    me.calc_loop_triangles()
    return len(me.loop_triangles)


def parts_of(me):
    import numpy as np
    n = len(me.polygons)
    if not n:
        return 0
    mi = np.empty(n, dtype=np.int32)
    me.polygons.foreach_get('material_index', mi)
    return int(len(np.unique(mi)))


def box_of(meshes):
    import numpy as np
    lo, hi = np.array([1e30] * 3), np.array([-1e30] * 3)
    for me in meshes:
        n = len(me.vertices)
        if not n:
            continue
        co = np.empty(n * 3, dtype=np.float32)
        me.vertices.foreach_get('co', co)
        co = co.reshape(-1, 3)
        lo, hi = np.minimum(lo, co.min(axis=0)), np.maximum(hi, co.max(axis=0))
    return (lo, hi) if hi[0] >= lo[0] else (np.zeros(3), np.zeros(3))


def read_model(src, ext, notes):
    if ext == '.blend':
        try:
            bpy.ops.wm.open_mainfile(filepath=src, use_scripts=False, load_ui=False)
        except Exception as e:
            raise Refuse('Blender could not open this .blend file: ' + str(e).strip().splitlines()[-1])
        return
    for name in READERS.get(ext, []):
        op = find_op(name)
        if not op:
            continue
        try:
            res = op(filepath=src)
        except Exception as e:
            raise Refuse('Blender could not read this file: ' + (str(e).strip().splitlines() or ['no reason given'])[-1].replace(src, os.path.basename(src)))
        if 'FINISHED' not in res:
            raise Refuse('Blender could not read this file.')
        return
    raise Refuse(GONE.get(ext, 'This Blender has no reader for %s files.' % ext))


def stand(scene, S, notes):
    arms = [o for o in scene.objects if o.type == 'ARMATURE']
    if not arms:
        return
    if S['pose'] == 'rest':
        for a in arms:
            a.data.pose_position = 'REST'
        notes.append('It has a skeleton. It stands as it was built; its movements were left out, because Open World does not play them yet.')
        return
    first = None
    for a in arms:
        try:
            act = a.animation_data.action if a.animation_data else None
            if act:
                f = act.frame_range[0]
                first = f if first is None else min(first, f)
        except Exception:
            pass
    if first is not None:
        try:
            scene.frame_set(int(round(first)))
        except Exception:
            pass
    notes.append('It has a skeleton. It stands as its first movement begins; the movements themselves were left out, because Open World does not play them yet.')


def bake(scene, notes):
    """Everything with a shape, as plain meshes with nothing left to work out: places, modifiers, poses and copies are all in the points."""
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    got = []
    for inst in dg.object_instances:
        ob = inst.object
        if ob.type not in SHAPES or not inst.show_self:
            continue
        try:
            me = bpy.data.meshes.new_from_object(ob, preserve_all_data_layers=True, depsgraph=dg)
        except Exception:
            continue
        if me is None:
            continue
        if not len(me.polygons):
            bpy.data.meshes.remove(me)
            continue
        for i, slot in enumerate(ob.material_slots):
            mat = slot.material.original if slot.material is not None else None
            if i < len(me.materials):
                me.materials[i] = mat
            else:
                me.materials.append(mat)
        got.append((me, inst.matrix_world.copy(), ob.name))
        if len(got) > 20000:
            notes.append('It has more than 20,000 pieces; the rest were left out.')
            break
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    objs = []
    for me, M, name in got:
        me.transform(M)
        if M.determinant() < 0:
            me.flip_normals()
        me.update()
        ob = bpy.data.objects.new(name, me)
        scene.collection.objects.link(ob)
        objs.append(ob)
    bpy.context.view_layer.update()
    return objs


def soften(objs, notes):
    """A heavy mesh whose faces are all flat is written with three points per triangle, which makes the file three times as large.
    Let its faces share their points wherever they meet at less than 40 degrees; real edges stay sharp."""
    import math
    import numpy as np
    n = 0
    for me in {o.data for o in objs}:
        faces = len(me.polygons)
        if faces < 50000:
            continue
        flat = np.empty(faces, dtype=bool)
        me.polygons.foreach_get('use_smooth', flat)
        if flat.any():
            continue
        try:
            me.shade_smooth()
            me.set_sharp_from_angle(angle=math.radians(40))
            me.update()
            n += 1
        except Exception:
            pass
    if n:
        notes.append('Its flat faces now share their points where they meet at less than 40 degrees. It looks the same from a few steps away and the file is far lighter.')


def thin(objs, most, notes):
    total = sum(tris_of(o.data) for o in objs)
    if not most or total <= most:
        return total
    ratio = max(0.002, most / float(total))
    work = []
    for o in objs:
        if tris_of(o.data) < 300:
            continue
        m = o.modifiers.new('thin', 'DECIMATE')
        m.ratio = ratio
        work.append(o)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    for o in work:
        new = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        old = o.data
        o.modifiers.clear()
        o.data = new
        bpy.data.meshes.remove(old)
    bpy.context.view_layer.update()
    after = sum(tris_of(o.data) for o in objs)
    notes.append('Thinned from {:,} triangles to {:,}.'.format(total, after))
    return after


def one_layer_each(objs):
    """Before joining: every mesh keeps the one set of picture coordinates and the one set of colours it is drawn with, under the same names, so they land on each other."""
    import numpy as np
    coloured = [o for o in objs if len(o.data.color_attributes)]
    for o in objs:
        me = o.data
        if len(me.uv_layers):
            keep = next((l for l in me.uv_layers if l.active_render), me.uv_layers[0]).name
            for l in [l.name for l in me.uv_layers if l.name != keep]:
                me.uv_layers.remove(me.uv_layers[l])
            me.uv_layers[0].name = 'UVMap'
        if len(me.color_attributes):
            keep = (me.color_attributes.active_color or me.color_attributes[0]).name
            for l in [l.name for l in me.color_attributes if l.name != keep]:
                me.color_attributes.remove(me.color_attributes[l])
            me.color_attributes[0].name = 'Col'
        elif coloured:
            a = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
            a.data.foreach_set('color', np.ones(len(a.data) * 4, dtype=np.float32))


def join(objs, notes):
    parts = sum(parts_of(o.data) for o in objs)
    if parts <= PARTS_MOST or len(objs) < 2:
        return objs, parts
    try:
        one_layer_each(objs)
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        with bpy.context.temp_override(active_object=objs[0], object=objs[0], selected_objects=objs, selected_editable_objects=objs):
            bpy.ops.object.join()
        left = [o for o in bpy.context.scene.objects if o.type == 'MESH']
        after = sum(parts_of(o.data) for o in left)
        if after < parts:
            notes.append('Its {:,} parts were joined into {:,}, one for each material.'.format(parts, after))
        return left, after
    except Exception as e:
        notes.append('Its {:,} parts could not be joined ({}); Open World draws the first 600.'.format(parts, str(e).strip().splitlines()[-1] if str(e).strip() else type(e).__name__))
        return objs, parts


def shader_of(mat):
    nt = mat.node_tree
    if not nt:
        return None
    out = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output), None) or next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'), None)
    if out and out.inputs['Surface'].is_linked:
        n = out.inputs['Surface'].links[0].from_node
        if n.type == 'BSDF_PRINCIPLED':
            return n
    return None


def picture_behind(sock, depth=0):
    """The picture node a colour comes from, looked for through whatever stands between."""
    if not sock.is_linked or depth > 8:
        return None
    n = sock.links[0].from_node
    if n.type == 'TEX_IMAGE':
        return n if n.image else None
    for i in n.inputs:
        if i.is_linked and i.type == 'RGBA':
            r = picture_behind(i, depth + 1)
            if r:
                return r
    return None


def see_through(img):
    """Does this picture really have holes in it?"""
    import numpy as np
    try:
        w, h = img.size
        if not w or not h or img.channels < 4:
            return False
        if w * h > 5000 * 5000:
            return True
        px = np.empty(w * h * 4, dtype=np.float32)
        img.pixels.foreach_get(px)
        return bool((px[3::4] < 0.97).mean() > 0.002)
    except Exception:
        return True


def tidy_materials(objs, S, notes):
    """Make every material say what Open World can show: one colour, one picture, in a form the glTF writer understands."""
    mats = []
    for o in objs:
        for m in o.data.materials:
            if m is not None and m not in mats:
                mats.append(m)
    pics, lost = [], []
    for mat in mats:
        nt = mat.node_tree
        if not nt:
            continue
        p = shader_of(mat)
        if p is None:
            # an old or home-made shader: keep its picture or its colour, on a plain surface
            img = next((n for n in nt.nodes if n.type == 'TEX_IMAGE' and n.image), None)
            out = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output), None) or nt.nodes.new('ShaderNodeOutputMaterial')
            p = nt.nodes.new('ShaderNodeBsdfPrincipled')
            nt.links.new(p.outputs['BSDF'], out.inputs['Surface'])
            if img:
                nt.links.new(img.outputs['Color'], p.inputs['Base Color'])
            else:
                try:
                    p.inputs['Base Color'].default_value = tuple(mat.diffuse_color)
                except Exception:
                    pass
        base = p.inputs['Base Color']
        if base.is_linked and base.links[0].from_node.type != 'TEX_IMAGE':
            n = picture_behind(base)
            if n:
                nt.links.new(n.outputs['Color'], base)
        if S['pictures'] != 'all':
            for i in p.inputs:
                if i.name in ('Base Color', 'Alpha') or not i.is_linked:
                    continue
                glow = i.name.startswith('Emission')
                for l in list(i.links):
                    nt.links.remove(l)
                if glow and 'Emission Strength' in p.inputs:
                    p.inputs['Emission Strength'].default_value = 0.0
        node = base.links[0].from_node if base.is_linked and base.links[0].from_node.type == 'TEX_IMAGE' else None
        img = node.image if node else None
        if img is not None and img not in pics:
            pics.append(img)
        if S['pictures'] == 'all':
            for n in nt.nodes:
                if n.type == 'TEX_IMAGE' and n.image and n.image not in pics:
                    pics.append(n.image)
    lim = int(S['picture'])
    small = 0
    for img in pics:
        try:
            w, h = img.size
            if not w or not h:
                lost.append(img.name)
                continue
            if lim and max(w, h) > lim:
                k = lim / float(max(w, h))
                img.scale(max(1, int(round(w * k))), max(1, int(round(h * k))))
                small += 1
        except Exception:
            lost.append(img.name)
    for mat in mats:
        p = shader_of(mat) if mat.node_tree else None
        if p is None or 'Alpha' not in p.inputs:
            continue
        a = p.inputs['Alpha']
        if a.is_linked and a.links[0].from_node.type == 'TEX_IMAGE':
            img = a.links[0].from_node.image
            if img is None or not see_through(img):
                for l in list(a.links):
                    mat.node_tree.links.remove(l)
                a.default_value = 1.0
    if small:
        notes.append('%d picture%s made smaller, to %d pixels on the longer side.' % (small, ' was' if small == 1 else 's were', lim))
    if lost:
        notes.append('Not found beside the model, so missing on it: ' + ', '.join(sorted(set(lost))[:8]) + ('.' if len(set(lost)) <= 8 else ' and more.') + ' Drop the model and its pictures together, as one folder or one .zip.')
    return len(pics) - len(set(lost))


def write_glb(dst, S):
    op = find_op('export_scene.gltf')
    if not op:
        raise Refuse('This Blender cannot write glTF files.')
    want = dict(filepath=dst, export_format='GLB', use_selection=False, export_apply=False, export_yup=True,
                export_animations=False, export_skins=False, export_morph=False, export_cameras=False, export_lights=False,
                export_extras=False, export_tangents=False, export_texcoords=True, export_normals=True, export_materials='EXPORT',
                export_image_format='JPEG', export_image_quality=88, export_jpeg_quality=88,
                export_draco_mesh_compression_enable=False, export_gpu_instances=False, export_gn_mesh=False,
                export_unused_images=False, export_unused_textures=False, export_try_sparse_sk=False)
    known = set(op.get_rna_type().properties.keys())
    kw = {k: v for k, v in want.items() if k in known}
    res = op(**kw)
    if 'FINISHED' not in res or not os.path.isfile(dst):
        raise Refuse('Blender could not write the .glb file.')


def look(glb):
    """What is in a .glb, counted from the file itself."""
    with open(glb, 'rb') as f:
        magic, ver, total, n, kind = struct.unpack('<4sIIII', f.read(20))
        if magic != b'glTF' or kind != 0x4E4F534A:
            raise Refuse('What Blender wrote is not a .glb file.')
        js = json.loads(f.read(n).decode('utf-8'))
    tris = parts = 0
    acc = js.get('accessors', [])
    for m in js.get('meshes', []):
        for p in m.get('primitives', []):
            if p.get('mode', 4) != 4:
                continue
            parts += 1
            i = p.get('indices', p.get('attributes', {}).get('POSITION'))
            if i is not None:
                tris += acc[i]['count'] // 3
    kinds = sorted({i.get('mimeType', '?') for i in js.get('images', [])})
    return {'triangles': tris, 'parts': parts, 'pictures': len(js.get('images', [])), 'materials': len(js.get('materials', [])),
            'needs': js.get('extensionsRequired', []), 'kinds': kinds, 'bytes': os.path.getsize(glb)}


def convert(src, dst, S, root):
    """One model file in, one .glb out. Returns what was done, in numbers and in sentences."""
    t0 = time.time()
    notes = []
    ext = os.path.splitext(src)[1].lower()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    read_model(src, ext, notes)
    scene = bpy.context.scene
    try:
        bpy.ops.file.find_missing_files(directory=root, find_all=False)
    except Exception:
        pass
    stand(scene, S, notes)
    objs = bake(scene, notes)
    if not objs:
        raise Refuse('There is no shape in this file.')
    before = sum(tris_of(o.data) for o in objs)
    thin(objs, int(S['triangles']), notes)
    soften(objs, notes)
    objs, parts = join(objs, notes)
    lo, hi = box_of([o.data for o in objs])
    size = [float(hi[i] - lo[i]) for i in range(3)]
    k = float(S['scale']) or 1.0
    if S['tall'] and size[2] > 1e-9:
        k *= float(S['tall']) / (size[2] * k)
    if abs(k - 1.0) > 1e-6:
        from mathutils import Matrix
        for me in {o.data for o in objs}:
            me.transform(Matrix.Scale(k, 4))
            me.update()
        size = [s * k for s in size]
        notes.append('Its size was multiplied by %g.' % round(k, 6))
    pics = tidy_materials(objs, S, notes)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    tmp = dst[:-4] + '.part.glb'
    write_glb(tmp, S)
    info = look(tmp)
    if info['needs']:
        notes.append('The file asks for ' + ', '.join(info['needs']) + ', which Open World may not read.')
    if any(k not in ('image/jpeg', 'image/png') for k in info['kinds']):
        notes.append('It holds pictures of a kind Open World may not show: ' + ', '.join(info['kinds']) + '.')
    if info['triangles'] > PAGE_TRIANGLES:
        notes.append('It has more than 1,500,000 triangles, which is more than Open World reads. Set "triangles" lower in settings.txt and drop it in again.')
    if info['parts'] > 600:
        notes.append('It has more than 600 parts; Open World draws the first 600.')
    try:
        patient(os.replace, tmp, dst)
    except OSError:
        raise Refuse('The finished file could not be put into "out". Is an older one with the same name open somewhere?')
    info.update(before=before, size=[round(size[0], 3), round(size[1], 3), round(size[2], 3)], seconds=round(time.time() - t0, 1), notes=notes, out=os.path.relpath(dst, HERE).replace('\\', '/'))
    return info


# ---------------------------------------------------------------- jobs

def models_in(folder):
    out = []
    for base, dirs, files in os.walk(folder):
        dirs[:] = sorted(d for d in dirs if d != '__MACOSX' and not d.startswith('.'))
        for f in sorted(files):
            if os.path.splitext(f)[1].lower() in READERS and not f.startswith('.'):
                out.append(os.path.relpath(os.path.join(base, f), folder))
    return out


def unzip(path, into):
    """Unpack a .zip, refusing names that climb out of the folder and archives that unpack to more than 8 GB."""
    root = os.path.realpath(into)
    with zipfile.ZipFile(path) as z:
        if sum(i.file_size for i in z.infolist()) > 8 * 1024 ** 3:
            raise Refuse('This .zip unpacks to more than 8 GB.')
        for i in z.infolist():
            to = os.path.realpath(os.path.join(root, i.filename))
            if to != root and not to.startswith(root + os.sep):
                raise Refuse('This .zip holds a file that would land outside its folder (%s).' % i.filename)
        z.extractall(root)


def fail(path, why):
    """Put something in "failed" with a note beside it."""
    try:
        name = free_name(FAILED, os.path.basename(path))
        patient(shutil.move, path, os.path.join(FAILED, name))
        write(os.path.join(FAILED, name + '.why.txt'), stamp() + '\n' + why + '\n')
        say('Failed:', name, '-', why)
    except Exception as e:
        say('Could not move', path, 'to failed:', e)


def claim(entries):
    """Take what lies in "in" over to "work", as jobs: each folder, each .zip, and the loose files together."""
    jobs = []
    loose = []
    for e in entries:
        low = e.name.lower()
        try:
            if e.is_dir():
                name = free_name(WORK, e.name)
                shutil.move(e.path, os.path.join(WORK, name))
                jobs.append(name)
            elif low.endswith('.zip'):
                name = free_name(WORK, os.path.splitext(e.name)[0])
                to = os.path.join(WORK, name)
                os.makedirs(to)
                try:
                    unzip(e.path, to)
                    os.remove(e.path)
                    jobs.append(name)
                except (Refuse, zipfile.BadZipFile, OSError) as err:
                    shutil.rmtree(to, ignore_errors=True)
                    fail(e.path, str(err) if isinstance(err, Refuse) else 'This .zip could not be unpacked: %s' % err)
            else:
                loose.append(e)
        except OSError as err:
            say('Not taken yet (still in use?):', e.name, '-', err)
    for e in [e for e in loose if os.path.splitext(e.name)[1].lower() in FOREIGN]:
        loose.remove(e)
        ext = os.path.splitext(e.name)[1].lower()
        fail(e.path, 'This is a %s file, which Blender does not read. Open it in the program it came from and save it as .fbx, .obj or .glb, then drop that in.' % FOREIGN[ext])
    models = [e for e in loose if os.path.splitext(e.name)[1].lower() in READERS]
    if models:
        name = free_name(WORK, os.path.splitext(models[0].name)[0] if len(models) == 1 else 'loose ' + time.strftime('%Y-%m-%d %H%M%S'))
        to = os.path.join(WORK, name)
        os.makedirs(to)
        for e in loose:
            try:
                shutil.move(e.path, os.path.join(to, e.name))
            except OSError as err:
                say('Not taken yet (still in use?):', e.name, '-', err)
        write(os.path.join(to, 'workshop-state.json'), json.dumps({'loose': True}))
        jobs.append(name)
    else:
        for e in loose:
            ext = os.path.splitext(e.name)[1].lower() or 'such'
            fail(e.path, 'The workshop does not read %s files on their own. It reads: %s. A model with pictures or other files beside it is dropped as one folder or one .zip.' % (ext, ' '.join(sorted(READERS))))
    return jobs


def out_name(job, rel, models, loose):
    stem = os.path.splitext(os.path.basename(rel))[0]
    same = [m for m in models if os.path.splitext(os.path.basename(m))[0].lower() == stem.lower()]
    label = stem + (' (%s)' % os.path.splitext(rel)[1][1:].lower() if len(same) > 1 else '')
    if loose:
        return label + '.glb'
    if len(models) == 1:
        return job + '.glb'
    return os.path.join(job, label + '.glb')


def line_for(name, info):
    s = info['size']
    return '{}  {:.1f} MB  {:,} triangles  {} part{}  {} picture{}  {:g} x {:g} x {:g} m'.format(
        name, info['bytes'] / 1048576.0, info['triangles'], info['parts'], '' if info['parts'] == 1 else 's', info['pictures'], '' if info['pictures'] == 1 else 's',
        round(s[0], 2), round(s[1], 2), round(s[2], 2))


def run_job(job):
    folder = os.path.join(WORK, job)
    state_path = os.path.join(folder, 'workshop-state.json')
    st = read_json(state_path, {})
    st.setdefault('done', {})
    st.setdefault('bad', {})
    if st.get('current'):
        st['bad'][st['current']] = 'Blender stopped while working on this file, or took longer than the minutes allowed in settings.txt.'
        st['current'] = None
    S = dict(DEFAULTS)
    S.update(read_settings(os.path.join(HERE, 'settings.txt')))
    S.update(read_settings(os.path.join(folder, 'settings.txt')))
    models = models_in(folder)
    for rel in models:
        if rel in st['done'] or rel in st['bad']:
            continue
        st['current'] = rel
        write(state_path, json.dumps(st))
        name = out_name(job, rel, models, st.get('loose'))
        beat('working on ' + rel)
        say('Reading', rel, '...')
        guard = threading.Timer(max(1.0, float(S['minutes'])) * 60.0, give_up, [rel])
        guard.daemon = True
        guard.start()
        try:
            info = convert(os.path.join(folder, rel), os.path.join(OUT, name), S, folder)
            st['done'][rel] = info
            say('Made', line_for(name, info), '(%.0f s)' % info['seconds'])
            for n in info['notes']:
                say('   ', n)
            try:
                with open(os.path.join(OUT, 'results.txt'), 'a', encoding='utf-8') as f:
                    f.write(stamp() + '  ' + line_for(name, info) + '\n' + ''.join('      ' + n + '\n' for n in info['notes']))
                with open(os.path.join(LOG, 'results.jsonl'), 'a', encoding='utf-8') as f:
                    f.write(json.dumps(dict(info, at=stamp(), job=job, model=rel, workshop=VERSION)) + '\n')
            except OSError:
                pass
        except Refuse as e:
            st['bad'][rel] = str(e)
            say('Could not convert', rel, '-', e)
        except Exception as e:
            st['bad'][rel] = 'The workshop tripped over this file: %s: %s' % (type(e).__name__, e)
            say('Tripped over', rel, '-', traceback.format_exc())
        finally:
            guard.cancel()
        st['current'] = None
        write(state_path, json.dumps(st))
    if not models:
        odd = sorted({os.path.splitext(f)[1].lower() for b, d, fs in os.walk(folder) for f in fs} & set(FOREIGN))
        st['bad']['(nothing)'] = 'No model was found in here that Blender reads. The workshop reads: ' + ' '.join(sorted(READERS)) + ('. Files of ' + ', '.join(sorted({FOREIGN[o] for o in odd})) + ' have to be saved as .fbx, .obj or .glb in the program they came from.' if odd else '')
    try:
        os.remove(state_path)
    except OSError:
        pass
    good = bool(st['done'])
    if st.get('loose'):
        for f in sorted(os.listdir(folder)):
            src = os.path.join(folder, f)
            if f in st['bad']:
                fail(src, st['bad'][f])
            else:
                try:
                    patient(shutil.move, src, os.path.join(DONE, free_name(DONE, f)))
                except OSError as e:
                    say('Could not move', f, 'to done:', e)
        try:
            os.rmdir(folder)
        except OSError:
            pass
        if st['bad']:
            try:
                with open(os.path.join(LOG, 'results.jsonl'), 'a', encoding='utf-8') as f:
                    f.write(json.dumps({'at': stamp(), 'job': job, 'bad': st['bad'], 'workshop': VERSION}) + '\n')
            except OSError:
                pass
        return good
    to = DONE if good else FAILED
    name = free_name(to, job)
    if st['bad']:
        try:
            write(os.path.join(folder, 'what went wrong.txt'), stamp() + '\n' + ''.join('%s\n    %s\n' % kv for kv in st['bad'].items()))
            with open(os.path.join(LOG, 'results.jsonl'), 'a', encoding='utf-8') as f:
                f.write(json.dumps({'at': stamp(), 'job': job, 'bad': st['bad'], 'workshop': VERSION}) + '\n')
        except OSError:
            pass
    try:
        patient(shutil.move, folder, os.path.join(to, name))
    except OSError as e:
        say('Could not move', job, 'out of work:', e)
    return good


def give_up(rel):
    say('Giving up on', rel, ': it took longer than the minutes allowed in settings.txt.')
    os._exit(9)


def lies_still(entries, seen):
    """True once nothing in "in" has changed for QUIET seconds and every file can be opened."""
    snap = []
    for e in entries:
        if e.is_dir():
            n = size = newest = 0
            for base, dirs, files in os.walk(e.path):
                for f in files:
                    try:
                        s = os.stat(os.path.join(base, f))
                        n, size, newest = n + 1, size + s.st_size, max(newest, s.st_mtime)
                    except OSError:
                        n += 1
            snap.append((e.name, n, size, newest))
        else:
            try:
                s = e.stat()
                snap.append((e.name, 1, s.st_size, s.st_mtime))
            except OSError:
                snap.append((e.name, -1, 0, 0))
    now = time.time()
    if snap != seen.get('snap'):
        seen['snap'], seen['since'] = snap, now
        return False
    if now - seen['since'] < QUIET:
        return False
    for e in entries:
        if e.is_file():
            try:
                with open(e.path, 'rb'):
                    pass
            except OSError:
                seen['since'] = now
                return False
    return True


def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    once = '--once' in args
    for d in (IN, OUT, DONE, FAILED, WORK, LOG):
        os.makedirs(d, exist_ok=True)
    if not os.path.exists(os.path.join(HERE, 'settings.txt')):
        write(os.path.join(HERE, 'settings.txt'), SETTINGS_TEXT)
    mine = os.path.getmtime(os.path.abspath(__file__))
    first = read_json(os.path.join(LOG, 'started.json'), {}).get('with') != VERSION + ' ' + blender_name()
    if first or not os.path.exists(os.path.join(LOG, 'about-this-blender.txt')):
        can_write = about()
        write(os.path.join(LOG, 'started.json'), json.dumps({'with': VERSION + ' ' + blender_name(), 'at': stamp()}))
        print('', flush=True)
        say('Open World workshop', VERSION, 'in', blender_name())
        say('Drop models into:  ', IN)
        say('They come out in:  ', OUT)
        say('Reads', ' '.join(e for e in sorted(READERS) if e == '.blend' or any(find_op(n) for n in READERS[e])) + ', loose, as a folder or as a .zip.')
        say('Settings are in settings.txt. Leave this window open; close it to stop the workshop.')
        if not can_write:
            say('This Blender has no glTF writer, so nothing can be made. See log/about-this-blender.txt.')
    else:
        print('', flush=True)
        say('Open World workshop', VERSION, 'is waiting for models in', IN, '- close this window to stop it.')
    # what an earlier run left unfinished comes first
    left = sorted(d for d in os.listdir(WORK) if os.path.isdir(os.path.join(WORK, d)))
    for job in left:
        run_job(job)
    if left and not once:
        return 0
    seen, last_beat = {}, 0.0
    beat('waiting')
    while True:
        now = time.time()
        if now - last_beat > 20:
            beat('waiting')
            last_beat = now
        try:
            if os.path.getmtime(os.path.abspath(__file__)) != mine:
                time.sleep(3)
                say('A newer workshop script has arrived. Starting again with it.')
                return 0
        except OSError:
            pass
        entries = [e for e in os.scandir(IN) if e.name.lower() not in SKIP and not e.name.startswith('.') and not e.name.endswith('.part')]
        if entries and (once or lies_still(entries, seen)):
            jobs = claim(entries)
            for job in jobs:
                run_job(job)
            beat('waiting')
            if jobs or once:
                return 0     # a fresh Blender for the next lot
            seen.clear()
        elif not entries:
            seen.clear()
            if once:
                return 0
        time.sleep(2)


if __name__ == '__main__':
    code = 1
    try:
        code = main()
    except KeyboardInterrupt:
        code = 0
    except Exception:
        say('The workshop itself tripped:', traceback.format_exc())
        time.sleep(5)
    sys.stdout.flush()
    os._exit(code or 0)
