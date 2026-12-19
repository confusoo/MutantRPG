"""blender -b -t 2 -P scripts/assets3d/landmarks.py (run at project root).
Metres in local Blender space, front faces -Y. One baked, bevelled mesh per kit.
"""
import bpy as b, math, random, os
from mathutils import Vector
from math import pi
random.seed(468)
b.ops.wm.read_factory_settings(use_empty=True)
rust='98482d';wood='855338';pale='e0c999'; steel='547075'; dark='29282a'; gold='e1a34d';red='b73927';teal='397972'
def part(color):
    obj=b.context.object
    attr=obj.data.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
    for v in attr.data:
        k=random.uniform(.80,1.04)
        v.color_srgb=tuple(int(color[i:i+2],16)/255*k for i in [0,2,4])+(1,)
    return obj
def box(c,x,y,z,w,d,h,angle=0):
    b.ops.mesh.primitive_cube_add(size=1,location=(x,y,z),rotation=(angle,0,0))
    o=part(c);o.scale=(w,d,h)
    return o
def tube(c,x,y,z,r,h,n=16):
    b.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=h,location=(x,y,z))
    return part(c)
def beam(c,a,e,r=.035):
    a=Vector(a);e=Vector(e)
    o=tube(c,*((a+e)/2),r,(e-a).length,8)
    o.rotation_euler=(e-a).to_track_quat('Z','Y').to_euler()
def label(s,x,y,z,size,c):
    b.ops.object.text_add(location=(x,y,z),rotation=(pi/2,0,0))
    o=b.context.object;o.data.body=s;o.data.align_x='CENTER';o.data.size=size
    b.ops.object.convert(target='MESH');part(c)
def save(name):
    b.ops.object.select_all(action='SELECT')
    b.ops.object.join()
    o=b.context.object;o.name=name
    b.ops.object.transform_apply(location=True,rotation=True,scale=True)
    mod=o.modifiers.new('Worn edges','BEVEL');mod.width=.012;mod.segments=1
    b.ops.object.modifier_apply(modifier=mod.name)
    b.ops.export_scene.gltf(filepath=os.path.abspath('public/assets3d/'+name+'.glb'),export_format='GLB',export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_yup=True)
    b.ops.object.delete()
for i in [-1,1]:
    for j in [-1,1]:
        box(dark,i,j,1.48,.16,.16,2.96)
        box(steel,i,j,.12,.43,.43,.24)
        beam(rust,(i,j,.35),(-i,j,2.75),.055)
        beam(rust,(i,j,.35),(i,-j,2.75),.055)
box(wood,0,0,2.96,3.55,3.55,.18)
tube(rust,0,0,4.18,1.46,2.28,32)
for z in [3.1,3.48,4.68,5.29]:tube(steel,0,0,z,1.49,.085,32)
for i in range(32):
    x,y=1.462*math.cos(i*pi/16),1.462*math.sin(i*pi/16)
    tube(random.choice([rust,'793620','ba6b42']),x,y,4.18,.018,2.2,6)
    for z in [3.48,4.68]:tube(gold,x*1.02,y*1.02,z,.03,.04,6)
tube(dark,0,0,5.37,.48,.12)
box(rust,0,-1.47,4.1,1.88,.08,.56)
label('AINDA DÁ',0,-1.52,4,.34,pale)
for i in [-1,1]:tube(steel,1.37+i*.22,-1.79,1.92,.045,3.84)
for i in range(12):box(gold,1.37,-1.8,.22+i*.3,.48,.06,.05)
tube(teal,-1.33,.23,1.52,.14,3.04)
save('watertower')
for med in (True,False):
    w,d=(7,3) if med else (6,4)
    for i in [-1,1]:
        for j in [-1,1]:box(wood,i*(w/2-.16),j*(d/2-.16),1.04,.13,.13,2.08)
        box(pale if med else teal,0,i*d/4,2.37,w,d*.56,.08,-i*.38)
        for k in range(17):box(wood if med else steel,(k-8)*w/17,i*d/4,2.43,.04,d*.56,.045,-i*.38)
        box(pale if med else wood,i*(w/2-.14),0,.76,.08,d-.28,1.52)
    box(wood,0,0,2.72,w,.14,.18)
    for i in range(24):box(pale if med else random.choice([wood,rust,steel]),(i-11.5)*w/24,d/2-.12,1,w/24-.01,.09,2)
    if med:
        for i in [-1,1]:
            box(pale,i*2.08,-1.36,1,2.55,.08,2)
            for x in [-.84,.84]:
                for y in [-.38,.38]:tube(steel,i*1.8+x,y,.31,.05,.62)
            box(teal,i*1.8,0,.68,2,.9,.16)
            box(pale,i*2.46,0,.82,.5,.75,.17)
            for w1,h1 in [(.22,.88),(.88,.22)]:box(red,i*2.08,-1.42,1.2,w1,.03,h1)
        save('fieldtent')
    else:
        for z in [.63,1.22,1.8]:
            box(wood,0,1.44,z,5.55,.52,.09)
            for i in range(16):
                x=(i-8)*.32
                tube(teal,x,1.37,z+.2,.094,.3,8);tube('275045',x,1.37,z+.39,.048,.12,8)
        box(rust,0,-1.17,.49,4.5,.67,.98)
        box(pale,0,-1.17,1.05,4.78,.85,.14)
        for i in range(5):
            tube(dark,(i-2)*.92,-1.8,.31,.07,.62)
            tube(wood,(i-2)*.92,-1.8,.66,.23,.09)
        box(dark,0,-2.05,1.94,3.8,.12,.61)
        label('BAR DA BRASA',0,-2.12,1.81,.42,gold)
        save('bar')
