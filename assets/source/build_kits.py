"""Run with Blender 4.3 in factory-startup background mode. All geometry is original.
The anonymous teak practice dummy is for socket and motion testing only.
"""
from pathlib import Path
from math import radians, sin, cos, tau
import bpy
from mathutils import Vector, Matrix

OUTPUT = Path(__file__).resolve().parents[2] / 'apps/web/public/assets/models'
OUTPUT.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.render.fps = 30


def finish(name, color, metal, rough):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes['Principled BSDF']
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = rough
    return mat


cloth = finish('Crimson linen', (.38, .019, .029), 0, .85)
brass = finish('Burnished brass', (.88, .46, .12), .52, .36)
teak = finish('Carved teak', (.22, .086, .039), .04, .6)
iron = finish('Blue steel', (.085, .135, .175), .55, .42)
silver = finish('Honed steel', (.58, .68, .77), .7, .28)


class Geometry:
    def __init__(self):
        self.vertices, self.faces, self.materials, self.groups = [], [], [], {}

    def rings(self, bone, material, rings, sides=12, tilt=0):
        # Rings are (x, y, z, radius across, depth). -Y is the front.
        start = len(self.vertices)
        for i, (x, y, z, w, d) in enumerate(rings):
            for j in range(sides):
                a = tau * j / sides + tilt
                self.vertices.append((x + w*cos(a), y + d*sin(a), z))
            if i:
                for j in range(sides):
                    a, b = start + (i-1)*sides + j, start + (i-1)*sides + (j+1)%sides
                    self.faces.append((a, b, b+sides, a+sides))
                    self.materials.append(material)
        end = len(self.vertices)
        self.faces.extend([tuple(reversed(range(start, start+sides))), tuple(range(end-sides, end))])
        self.materials.extend([material, material])
        self.groups.setdefault(bone, []).extend(range(start, end))

    def band(self, bone, mat, x, y, z, w, d, h, sides=12):
        self.rings(bone, mat, [(x,y,z,w,d), (x,y,z+h,w,d)], sides)

    def create(self, name, rig=None):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.vertices, [], self.faces)
        palette = list(dict.fromkeys(self.materials))
        for mat in palette:
            mesh.materials.append(mat)
        for face, mat in zip(mesh.polygons, self.materials):
            face.material_index = palette.index(mat)
        mesh.update()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        if rig:
            obj.parent = rig
            for bone, ids in self.groups.items():
                obj.vertex_groups.new(name=bone).add(ids, 1, 'REPLACE')
            obj.modifiers.new('RIG-H', 'ARMATURE').object = rig
        return obj


def export(name, *objects):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.export_scene.gltf(
        filepath=str(OUTPUT / (name + '_v001.glb')), export_format='GLB',
        use_selection=True, export_animations=len(objects)>1, export_animation_mode='ACTIONS',
        export_force_sampling=True, export_rest_position_armature=True,
        export_armature_object_remove=True, export_anim_single_armature=True, export_yup=True, export_texcoords=False,
        export_cameras=False, export_lights=False)


arm = bpy.data.armatures.new('RIG-H')
rig = bpy.data.objects.new('RIG-H', arm)
bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')


def joint(name, parent, xyz):
    b = arm.edit_bones.new(name)
    b.head, b.tail = xyz, Vector(xyz) + Vector((0, 0, .06))
    if parent:
        b.parent = arm.edit_bones[parent]


joint('root', None, (0,0,0))
for name, parent, height in [('pelvis','root',.8), ('spine','pelvis',.98),
                             ('chest','spine',1.19), ('neck','chest',1.48), ('head','neck',1.54)]:
    joint(name, parent, (0,0,height))
for sign, side in [(-1,'.R'),(1,'.L')]:
    for name, parent, x, y, z in [('clavicle','chest',.075,0,1.44), ('upper_arm','clavicle'+side,.26,0,1.43),
                                ('lower_arm','upper_arm'+side,.36,-.03,1.13), ('hand','lower_arm'+side,.405,-.18,.956),
                                ('thigh','pelvis',.13,0,.85), ('shin','thigh'+side,.165,0,.49),
                                ('foot','shin'+side,.195,0,.105), ('toe','foot'+side,.195,-.12,.054)]:
        joint(name+side, parent, (x*sign,y,z))
    joint('socket_weapon_'+side[-1].lower(),'hand'+side,(.412*sign,-.202,.936))
for name, parent, xyz in [('shield_l','lower_arm.L',(.427,-.12,1.06)),('banner','chest',(0,.165,1.36)),
                          ('head','head',(0,0,1.827)),('quiver','chest',(.12,.187,1.26)),
                          ('mount','pelvis',(0,0,.77))]:
    joint('socket_'+name, parent, xyz)
bpy.ops.object.mode_set(mode='OBJECT')

body = Geometry()
# Layered tunic, cuirass, sash, collar and ceremonial brass pectoral.
body.rings('pelvis',cloth,[(0,0,.64,.325,.22),(0,0,.94,.212,.158),(0,0,1.01,.18,.145)])
body.band('pelvis',brass,0,0,.653,.324,.219,.018)
body.rings('spine',iron,[(0,0,.91,.201,.15),(0,0,1.22,.232,.162)])
body.rings('chest',iron,[(0,0,1.14,.22,.157),(0,0,1.38,.278,.183),(0,0,1.47,.192,.134)])
for height, width in [(.993,.213),(1.08,.223),(1.16,.233),(1.246,.25)]:
    body.band('spine' if height<1.16 else 'chest',brass,0,0,height,width,.172,.014)
body.band('spine',teak,0,0,.936,.229,.169,.08)
body.band('spine',brass,0,-.165,.934,.066,.025,.08,8)
body.rings('chest',brass,[(0,-.18,1.248,.012,.012),(0,-.18,1.345,.094,.027),(0,-.18,1.438,.012,.012)],8)
body.band('chest',cloth,0,-.204,1.321,.024,.012,.048,8)
body.band('neck',teak,0,0,1.44,.092,.087,.16)
body.rings('neck',cloth,[(0,0,1.425,.238,.16),(0,0,1.504,.161,.136),(0,0,1.535,.14,.117)])
# Smooth wooden oval and visor identify a faceless training figure.
body.rings('head',teak,[(0,-.036,1.512,.068,.084),(0,-.02,1.608,.136,.134),(0,0,1.745,.133,.133)])
body.rings('head',iron,[(0,0,1.67,.178,.18),(0,0,1.78,.149,.158),(0,0,1.855,.09,.09),(0,0,1.885,.04,.04)],16)
body.band('head',brass,0,0,1.67,.181,.185,.026,16)
body.band('head',brass,0,0,1.854,.081,.081,.022)
body.rings('head',cloth,[(0,0,1.87,.045,.05),(0,.04,1.956,.075,.083),(0,.17,1.974,.046,.075),(0,.196,1.989,.009,.01)])
for s, side in [(-1,'.R'),(1,'.L')]:
    upper, lower = 'upper_arm'+side, 'lower_arm'+side
    body.rings(upper,cloth,[(s*.36,-.032,1.10,.08,.074),(s*.27,0,1.395,.106,.118)])
    body.rings(upper,iron,[(s*.302,0,1.296,.133,.157),(s*.276,0,1.425,.139,.16),(s*.252,0,1.486,.08,.11)])
    body.band(upper,brass,s*.302,0,1.294,.138,.163,.023)
    body.rings(lower,teak,[(s*.403,-.177,.959,.061,.062),(s*.36,-.032,1.152,.083,.085)])
    for x,y,z,w in [(.402,-.169,.959,.074),(.368,-.061,1.096,.088)]:
        body.band(lower,brass,x*s,y,z,w,w,.026)
    body.rings('hand'+side,teak,[(s*.412,-.206,.856,.049,.055),(s*.412,-.212,.932,.079,.08),(s*.404,-.18,.991,.063,.067)],8)
    body.rings('thigh'+side,iron,[(s*.176,0,.409,.094,.096),(s*.137,0,.747,.13,.134)])
    body.rings('shin'+side,teak,[(s*.195,0,.073,.077,.081),(s*.166,0,.475,.091,.101)])
    body.band('shin'+side,brass,s*.169,0,.382,.099,.109,.031)
    body.rings('foot'+side,iron,[(s*.195,-.061,.012,.104,.164),(s*.195,-.06,.087,.103,.157),(s*.195,-.01,.144,.082,.11)])
model = body.create('Practice armor',rig)
rig.animation_data_create()
for clip, keyframes in [
    ('idle', [(1,0,0,0,0),(46,2,-2,1,1),(91,0,0,0,0)]),
    ('attack_melee',[(1,0,0,0,0),(8,65,29,-22,-6),(12,43,4,14,8),(17,18,-8,22,6),(25,0,0,0,0)])]:
    rig.animation_data.action = bpy.data.actions.new(clip)
    for frame, arm_angle, elbow, twist, lean in keyframes:
        for name, x, z in [('upper_arm.R',-arm_angle,0),('lower_arm.R',-elbow,0),
                           ('chest',lean,twist),('head',0,-twist*.58),('upper_arm.L',arm_angle*.3,0)]:
            bone = rig.pose.bones[name]
            # Express the rotations in armature space, then convert into bone-local space.
            basis = bone.bone.matrix_local.to_3x3()
            rotation = Matrix.Rotation(radians(z),3,'Z') @ Matrix.Rotation(radians(x),3,'X')
            bone.rotation_quaternion = (basis.inverted() @ rotation @ basis).to_quaternion()
            bone.keyframe_insert('rotation_quaternion', frame=frame)
    rig.animation_data.action = None
export('rig_h_practice',rig,model)

# Equipment origins are centered at the grip and share the socket's rest axes.
sword = Geometry()
sword.band('',teak,0,0,-.154,.026,.026,.306,10)
sword.band('',brass,0,0,-.168,.04,.04,.04)
sword.band('',brass,0,0,.114,.055,.094,.03)
sword.rings('',silver,[(0,0,.14,.011,.031),(0,-.012,.454,.012,.04),(0,-.069,.69,.011,.05),
                       (0,-.109,.786,.009,.036),(0,-.156,.848,.002,.004)],4)
export('w01_sword',sword.create('W01'))
spear = Geometry()
spear.band('',teak,0,0,-.869,.021,.021,1.78,8)
spear.band('',brass,0,0,.81,.03,.03,.115,8)
spear.rings('',silver,[(0,0,.923,.018,.021),(0,0,.997,.035,.071),(0,0,1.198,.003,.005)],4)
spear.band('',brass,0,0,-.872,.024,.024,.055,8)
export('kit_spear',spear.create('Spear'))
bow = Geometry()
bow.rings('',teak,[(0,.24*(i/10)**2,i*.068,.014,.023) for i in range(-10,11)],8)
bow.band('',brass,0,0,-.12,.024,.03,.24,8)
bow.band('',silver,0,.24,-.68,.003,.003,1.36,6)
export('kit_bow',bow.create('Bow'))
