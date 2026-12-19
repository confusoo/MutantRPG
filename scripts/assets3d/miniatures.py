"""Generate skinned tabletop survivors. blender -b -t 2 -P scripts/assets3d/miniatures.py"""
import bpy as b, os, math, random
from math import pi
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
random.seed(5091)
black='282125';iron='455059';steel='8b9790';hide='77432a';oak='bc8143';brass='ebb45c'; scarf='ce4829'
skin='bb764b';tan='d8aa71';cream='f2dcaa';cyan='68c0b9'
# Each piece is rigidly weighted to an anatomical bone. Overlapping cuffs cover joints.
bones={'Hip':(None,(0,0,.444)), 'Chest':('Hip',(0,0,.508)), 'Head':('Chest',(0,0,.78))}
for i in [-1,1]:
    bones['Arm'+str(i)]=('Chest',(i*.201,0,.714))
    bones['Hand'+str(i)]=('Arm'+str(i),(i*.241,-.018,.552))
    bones['Thigh'+str(i)]=('Hip',(i*.094,0,.452))
    bones['Boot'+str(i)]=('Thigh'+str(i),(i*.098,-.016,.246))

def part(c,p,d,kind='box',rot=(0,0,0)):
    if kind=='ball':b.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=.5,location=p,rotation=rot)
    elif kind=='tube':b.ops.mesh.primitive_cylinder_add(vertices=12,radius=.5,depth=1,location=p,rotation=rot)
    else:b.ops.mesh.primitive_cube_add(size=1,location=p,rotation=rot)
    ob=b.context.object
    ob.scale=d
    ob.vertex_groups.new(name=bone).add(range(len(ob.data.vertices)),1,'REPLACE')
    attr=ob.data.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
    for v in attr.data:
        k=random.uniform(.85,1.05)
        v.color_srgb=tuple(int(c[j:j+2],16)/255*k for j in [0,2,4])+(1,)
    return ob
def ball(c,x,y,z,w,d,h):part(c,(x,y,z),(w,d,h),'ball')
def box(c,x,y,z,w,d,h,a=0):part(c,(x,y,z),(w,d,h),'box',(a,0,0))
def tube(c,x,y,z,w,d,h,a=0):part(c,(x,y,z),(w,d,h),'tube',(a,0,0))
def rod(c,a,e,r):
    a=Vector(a);e=Vector(e)
    ob=part(c,(a+e)/2,(r,r,(e-a).length),'tube')
    ob.rotation_euler=(e-a).to_track_quat('Z','Y').to_euler()
def save(role):
    b.ops.object.select_all(action='SELECT');b.ops.object.join()
    mesh=b.context.object;mesh.name=role
    b.ops.object.transform_apply(location=True,rotation=True,scale=True)
    mod=mesh.modifiers.new('Edges','BEVEL');mod.width=.005;mod.segments=1
    b.ops.object.modifier_apply(modifier=mod.name)
    rig=b.data.armatures.new('Rig')
    ob=b.data.objects.new('Survivor',rig)
    b.context.collection.objects.link(ob)
    b.context.view_layer.objects.active=ob
    b.ops.object.mode_set(mode='EDIT')
    for name,(parent,pt) in bones.items():
        bone=rig.edit_bones.new(name);bone.head=pt;bone.tail=Vector(pt)+Vector((0,0,.073))
        if parent:bone.parent=rig.edit_bones[parent]
    b.ops.object.mode_set(mode='OBJECT')
    mesh.parent=ob
    mesh.modifiers.new('Pose','ARMATURE').object=ob
    b.ops.export_scene.gltf(filepath=os.path.abspath('public/assets3d/'+role+'.glb'),export_format='GLB',export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_yup=True,export_texcoords=False,export_animations=False)
    b.ops.object.select_all(action='SELECT');b.ops.object.delete()

for role,coat,accent in [('enforcer','843922',brass),('gearhead','676a40',brass),('stalker','435338',scarf),('fixer','577979',cream),('doghandler','834b29',cyan),('chronicler','bca16b','8e3932'),('boss','792e27',brass),('slave','807768','a06044'),('medic','d4c7a6',scarf),('merchant','775545',cyan),('arkmutant','697079',scarf)]:
    bone='Hip'
    ball(iron,0,0,.463,.351,.238,.201)
    tube(black,0,0,.495,.379,.281,.07)
    box(brass,0,-.143,.493,.093,.027,.049)
    for i in [-1,1]:
        bone='Thigh'+str(i)
        ball(iron,.095*i,0,.344,.172,.181,.298)
        box(hide,.153*i,-.023,.375,.071,.165,.124)
        bone='Boot'+str(i)
        tube(hide,.098*i,.001,.154,.16,.17,.222)
        tube(black,.098*i,0,.207,.174,.181,.046)
        ball(steel,.098*i,-.084,.238,.136,.054,.134)
        box(black,.098*i,-.032,.053,.17,.259,.093)
        box(oak,.098*i,-.061,.097,.152,.19,.031)
        bone='Arm'+str(i)
        ball(coat,.222*i,0,.655,.139,.166,.29)
        ball(steel if role in ['boss','enforcer'] else coat,.213*i,0,.72,.188,.225,.161)
        tube(accent,.24*i,0,.625,.153,.177,.034)
        bone='Hand'+str(i)
        rod(hide,(.24*i,-.021,.57),(.242*i,-.119,.428),.124)
        box(steel,.285*i,-.079,.512,.045,.112,.129,-.55)
        ball(black,.242*i,-.127,.426,.146,.138,.152)
        ball(oak,.207*i,-.169,.445,.062,.07,.081)
    bone='Chest'
    ball(coat,0,0,.64,.406,.286,.404)
    tube(coat,0,0,.55,.363,.261,.119)
    box(hide,0,.146,.635,.301,.145,.284)
    box(oak,0,.22,.711,.289,.047,.077)
    for i in [-1,1]:
        rod(hide,(i*.136,-.087,.758),(i*.09,-.13,.53),.046)
        box(black,.079*i,.236,.636,.034,.016,.255)
        box(brass,.079*i,.245,.627,.041,.018,.036)
        box(hide,.147*i,-.096,.501,.082,.084,.093)
    if role in ['gearhead','stalker','doghandler','merchant']:
        rod(cream,(-.186,.163,.807),(.186,.163,.807),.118)
        for i in [-1,1]:rod(hide,(i*.124,.163,.807),(i*.149,.163,.807),.128)
    if role in ['boss','enforcer']:
        box(iron,0,-.111,.665,.298,.085,.149)
        for i in [-1,1]:
            for j in range(3):ball(brass,i*(.191+.032*j),-.054,.803,.036,.038,.057)
    if role=='medic':
        for w,h in [(.045,.147),(.148,.045)]:box(scarf,0,.247,.633,w,.02,h)
    tube(accent,0,0,.783,.391,.316,.097)
    bone='Head'
    ball(skin,0,0,.948,.362,.336,.401)
    ball(hide,0,.018,1.023,.395,.368,.316)
    ball(tan,0,-.159,.933,.066,.059,.074)
    for i in [-1,1]:
        ball(skin,.17*i,0,.932,.05,.083,.101)
        ball(black,.069*i,-.152,.97,.047,.026,.037)
        rod(black,(.038*i,-.15,.995),(.115*i,-.14,1.008),.024)
    box(hide,0,-.143,.882,.09,.017,.017)
    if role in ['enforcer','gearhead','stalker','medic','doghandler']:
        ball(coat,0,.017,1.089,.421,.4,.236)
        tube(iron,0,0,1.043,.442,.422,.044)
        for i in [-1,1]:
            tube(black,.08*i,-.168,.986,.142,.142,.056,pi/2)
            tube(cyan,.08*i,-.198,.986,.099,.099,.014,pi/2)
        if role=='stalker':
            ball(iron,0,-.143,.89,.241,.15,.145)
            tube(black,0,-.225,.894,.095,.095,.069,pi/2)
    if role in ['merchant','boss','fixer']:
        tube(coat,0,0,1.12,.364,.351,.192)
        tube(accent,0,0,1.057,.375,.36,.055)
        tube(hide,0,0,1.019,.531,.491,.036)
    if role=='chronicler':
        for i in [-1,1]:tube(iron,.069*i,-.163,.973,.106,.106,.023,pi/2)
    bone='Hand1'
    if role in ['enforcer','boss','stalker']:
        box(iron,.251,-.229,.491,.084,.41,.109)
        box(hide,.251,-.073,.535,.087,.243,.08)
        rod(black,(.251,-.406,.504),(.251,-.683,.54),.048)
        box(black,.251,-.281,.403,.057,.086,.124)
    elif role=='gearhead':
        box(steel,.241,-.166,.532,.048,.045,.424)
        for i in [-1,1]:box(steel,.241+i*.043,-.166,.746,.036,.043,.09)
    elif role in ['chronicler','fixer','medic','merchant']:
        box(hide,.242,-.206,.471,.205,.081,.258)
        box(cream,.242,-.249,.471,.183,.017,.207)
    elif role=='doghandler':
        for j in range(9):rod(oak,(.241+.088*math.sin(j*.698),-.154,.341+.099*math.cos(j*.698)),(.241+.088*math.sin((j+1)*.698),-.154,.341+.099*math.cos((j+1)*.698)),.025)
    save(role)
