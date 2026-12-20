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

# Accessories follow the same joint axes as the playable survivors.
npc = {
    'mechanic': ('a74c22','ffd151'), 'chief': ('902a23',brass),
    'archivist': ('573755','a082af'), 'scribe': ('28536a',cream),
    'elder': ('684d42',cyan), 'oracle': ('492760',brass),
    'novice': ('413857','ad76c0'), 'dealer': ('962623',cream),
    'trader': ('28505c',cyan), 'helldriver': ('59291f','fb722f'),
    'nomad': ('876443',cream), 'exile': ('504939','92824d'),
    'scrappirate': ('254966',scarf), 'piratecaptain': ('982d29',cream),
    'gardener': ('446037','ecc85b')
}

def wardrobe(role,coat,accent):
    global bone
    bone='Head'
    if role in ('oracle','novice','exile','nomad'):
        ball(coat,0,.033,1,.459,.418,.459)
        if role in ('oracle','novice'):
            ball(black,0,-.139,.957,.343,.164,.243)
            for r,y,col in [(.151,-.212,accent),(.104,-.229,'8648ad'),(.052,-.247,cream)]:
                tube(col,0,y,.965,r,r,.03,pi/2)
            if role=='oracle':
                for j in range(-4,5):
                    a=j*.34
                    rod(brass,(0,.07,1.02),(.317*math.sin(a),.07,1.02+.322*math.cos(a)),.026)
        else:
            ball(accent,0,-.117,.884,.363,.19,.146)
            tube(accent,0,0,1.043,.455,.442,.047)
            if role=='nomad':
                for i in [-1,1]:rod(cream,(0,.134,1.14),(i*.24,.039,1.19),.055)
            else:
                rod(scarf,(-.119,-.15,1.04),(-.052,-.169,.938),.021)
    if role in ('archivist','scribe','mechanic'):
        for i in [-1,1]:
            tube(black,.08*i,-.168,.976,.14,.14,.048,pi/2)
            tube(cyan,.08*i,-.194,.976,.1,.1,.017,pi/2)
        if role=='mechanic':
            ball(accent,0,0,1.089,.431,.41,.253)
            tube(accent,0,-.038,1.054,.488,.506,.039)
            box(scarf,0,0,1.196,.058,.206,.032)
        if role=='archivist':
            tube(coat,0,0,1.069,.412,.397,.079)
            ball(hide,0,.173,1.096,.222,.192,.213)
        if role=='scribe':
            ball(black,0,.005,1.081,.411,.394,.227)
            tube(steel,0,0,1.044,.41,.394,.03)
    if role=='elder':
        ball(steel,0,.025,1.035,.407,.369,.329)
        ball(cream,0,-.12,.838,.331,.201,.217)
        for i in [-1,1]:ball('fff4d8',i*.065,-.19,.891,.162,.057,.068)
    if role=='chief':
        tube(brass,0,0,1.093,.419,.406,.089)
        for j in range(8):
            a=pi*j/4
            x,y=.189*math.sin(a),.189*math.cos(a)
            rod(brass,(x,y,1.114),(x*1.14,y*1.14,1.238),.049)
            ball(scarf,x*1.14,y*1.14,1.238,.044,.044,.044)
        tube(black,.081,-.172,.97,.109,.109,.039,pi/2)
    if role=='helldriver':
        ball(iron,0,0,.996,.457,.456,.479)
        box(black,0,-.178,1,.368,.122,.157)
        box(accent,0,-.24,1.013,.32,.018,.046)
        for i in range(-2,3):box(steel,i*.034,-.201,.89,.018,.038,.058)
        for j in range(6):box(scarf,0,(j-2.5)*.052,1.248-abs(j-2.5)*.019,.062,.047,.077)
    if role in ('gardener','trader'):
        hat=accent if role=='gardener' else '2b6b88'
        tube(hat,0,0,1.07,.596 if role=='gardener' else .498,.534,.029)
        tube(hat,0,0,1.132,.386,.362,.151)
        tube('862524' if role=='gardener' else cream,0,0,1.104,.399,.371,.038)
    if role=='scrappirate':
        ball(scarf,0,.02,1.106,.421,.389,.202)
        for i in [-1,1]:ball(scarf,.202,.095+i*.035,1.054,.124,.076,.085)
        box(black,-.079,-.162,.973,.112,.03,.075)
    if role=='piratecaptain':
        ball(iron,0,0,1.121,.424,.435,.249)
        for j in range(3):
            a=j*2*pi/3
            part(steel,(.175*math.sin(a),-.175*math.cos(a),1.114),(.528,.073,.138),'box',(.33,0,a))
        ball(scarf,0,-.222,1.141,.088,.04,.088)
        box('b92b34',0,-.154,.883,.09,.019,.025)
    if role=='dealer':
        ball('d97324',0,.013,1.071,.41,.405,.292)
        for i in [-1,1]:
            ball(scarf,i*.151,-.043,1.181,.107,.116,.127)
            ball(cream,i*.059,-.153,.897,.155,.091,.119)
            for j in range(3):rod(black,(i*.179,-.09,.944+j*.061),(i*.106,-.151,.917+j*.061),.022)
        ball(black,0,-.202,.925,.066,.048,.045)
    bone='Chest'
    if role in ('gardener','dealer','piratecaptain'):
        box(cream,0,-.148,.616,.247 if role=='gardener' else .118,.035,.275)
        for i in [-1,1]:
            if role=='dealer':ball(scarf,.048*i,-.174,.724,.102,.049,.075)
            for j in range(3):
                ball('d95b73' if role=='gardener' else brass,i*.089,-.171,.549+.064*j,.032,.029,.035)
    if role in ('chief','helldriver'):
        for i in [-1,1]:
            ball(steel,i*.217,0,.752,.227,.268,.147)
            for j in range(4):box(accent,i*.308,j*.047-.07,.711,.024,.027,.096)
    if role=='scrappirate':
        for j in range(4):tube(cream,0,0,.556+j*.051,.404,.286,.018)
    if role in ('exile','nomad','trader','mechanic'):
        for j in range(2):
            z=.823+j*.084
            rod(accent,(-.186,.18,z),(.186,.18,z),.088)
            for i in [-1,1]:rod(hide,(.102*i,.18,z),(.133*i,.18,z),.099)
    elif role in ('scribe','archivist','novice'):
        for j in range(3):
            box([coat,hide,accent][j],0,.261,.554+j*.079,.236,.093,.069)
            box(cream,0,.31,.554+j*.079,.169,.012,.026)
    else:
        for i in [-1,1]:rod(accent,(i*.13,.26,.532),(-i*.13,.26,.753),.023)
    bone='Hand1'
    if role in ('scrappirate','elder','oracle','nomad','chief'):
        rod(hide,(.242,-.151,.045),(.242,-.188,1.032),.043)
        for j in range(3):tube(brass,.242,-.184,.888+j*.038,.069,.069,.019)
        if role=='scrappirate':
            for i in [-1,1]:rod(steel,(.242+i*.071,-.19,1.003),(.242,-.19,1.173),.038)
            rod(steel,(.242,-.19,.992),(.242,-.19,1.165),.04)
        else:ball(cyan if role!='chief' else scarf,.242,-.188,1.046,.102,.108,.13)
    elif role=='gardener':
        tube(hide,.25,-.234,.384,.251,.235,.127)
        tube(oak,.25,-.234,.438,.27,.25,.034)
        for j in range(5):ball('c44776',.25+math.cos(j*1.257)*.078,-.234+math.sin(j*1.257)*.063,.477,.094,.084,.093)
    elif role=='mechanic':
        rod(steel,(.24,-.127,.295),(.307,-.169,.678),.053)
        for i in [-1,1]:rod(steel,(.307,-.169,.647),(.307+i*.079,-.18,.766),.052)
    elif role=='trader':
        tube(cyan,.242,-.188,.538,.139,.139,.206)
        tube(iron,.242,-.188,.659,.084,.084,.058)
    elif role in ('piratecaptain','helldriver','exile'):
        rod(hide,(.24,-.147,.359),(.24,-.168,.535),.071)
        rod(brass if role=='piratecaptain' else iron,(.24,-.122,.52),(.24,-.362,.55),.107)
        tube(black,.24,-.359,.55,.073,.073,.018,pi/2)
    elif role=='dealer':
        for j in range(3):
            box(cream,.183+j*.064,-.206-j*.014,.469,.105,.015,.159)
            ball(scarf,.183+j*.064,-.22-j*.014,.49,.032,.013,.043)
    else:
        box(hide,.242,-.206,.471,.205,.081,.258)
        box(cream,.242,-.249,.471,.183,.017,.207)
        for j in range(4):box(iron,.242,-.26,.421+.036*j,.138,.009,.009)
        if role=='scribe':
            bone='Hand-1'
            rod(oak,(-.24,-.149,.345),(-.334,-.16,.711),.022)
            ball(cream,-.334,-.16,.735,.061,.053,.17)

cast = {
    'happydad': ('497444', cream), 'happymom': ('be6378', cream),
    'happygran': ('714a7e', scarf), 'happygirl': ('e7a929', scarf),
    'happyson': ('365778', brass), 'arkkid': ('3c6159', 'b07b35'),
    'silveroracle': ('e4dfcb', steel), 'rootthrall': ('606341', '9db54c'),
    'cultist': ('492657', brass), 'ghoul': ('743637', black),
    'morlock': ('45535a', steel), 'cannibal': ('692722', cream),
    'moldprophet': ('57602b', 'c5d164')
}

def character(role,coat,accent):
    global bone
    bone='Head'
    if role.startswith('happy'):
        box(cream,0,-.155,.885,.11,.015,.022)
    if role=='happydad':
        ball(cream,0,0,1.103,.412,.398,.212)
        ball(oak,0,-.161,1.056,.383,.248,.041)
        ball(black,0,-.169,.91,.153,.036,.042)
        bone='Chest'
        for i in range(-2,3):box('26392c',i*.057,-.143,.641,.018,.021,.214)
        for z in [.593,.682]:tube('9f3430',0,0,z,.413,.321,.023)
        bone='Hand1'
        rod(hide,(.24,-.12,.228),(.286,-.162,.568),.094)
        for i in [-1,1]:rod(iron,(.286+i*.02,-.164,.548),(.344+i*.02,-.208,1.151),.038)
    elif role=='happymom':
        for j in range(3):ball(brass,0,.026,1.057+j*.083,.428-.062*j,.409-.059*j,.217)
        bone='Chest'
        box(cream,0,-.143,.586,.268,.044,.289)
        box('db9083',0,-.169,.563,.153,.017,.089)
        bone='Hand-1'
        tube(cream,-.258,-.204,.491,.132,.132,.127)
        tube(hide,-.258,-.204,.555,.108,.108,.006)
        ball(cream,-.324,-.196,.489,.073,.028,.086)
    elif role=='happygran':
        ball(steel,0,.027,1.054,.411,.392,.304)
        ball(cream,0,.173,1.165,.212,.226,.221)
        for i in [-1,1]:
            bone='Head'
            tube(iron,i*.071,-.167,.973,.128,.128,.023,pi/2)
            tube(cyan,i*.071,-.183,.973,.096,.096,.016,pi/2)
            bone='Hand'+str(i)
            rod(steel,(i*.168,-.171,.345),(i*.331,-.15,.627),.018)
        bone='Chest'
        for j in range(6):box(scarf if j%3 else cream,-.094,-.177,.748-j*.062,.104,.04,.063)
    elif role=='happygirl':
        for i in [-1,1]:
            ball('a64021',i*.188,.076,.929,.116,.131,.349)
            ball(scarf,i*.188,.077,.791,.115,.117,.072)
        bone='Hand1'
        ball(cream,.246,-.207,.539,.165,.161,.169)
        ball(coat,.246,-.205,.412,.134,.127,.148)
        for i in [-1,1]:ball(black,.246+i*.031,-.28,.548,.019,.016,.02)
    elif role=='happyson':
        ball(brass,0,.03,1.073,.407,.391,.251)
        bone='Chest'
        ball(coat,0,0,.624,.497,.381,.443)
        box('557a97',0,-.182,.625,.245,.042,.179)
        for i in [-1,1]:
            box(coat,.101*i,-.168,.746,.055,.044,.144)
            ball(brass,.101*i,-.199,.692,.037,.036,.038)
        bone='Hand1'
        rod(oak,(.23,-.161,.24),(.351,-.188,1.044),.069)
        box(steel,.35,-.181,.952,.249,.347,.211)
        box(iron,.35,-.181,.952,.261,.079,.226)
    elif role=='arkkid':
        ball(coat,0,0,1.091,.414,.388,.251)
        tube(accent,0,0,1.034,.422,.401,.064)
        ball(accent,0,0,1.236,.103,.096,.094)
        bone='Chest'
        tube(coat,0,0,.526,.414,.319,.19)
        for i in range(4):ball(brass,0,-.164,.491+.067*i,.038,.03,.038)
    elif role=='silveroracle':
        ball(cream,0,.02,1.065,.391,.367,.26)
        tube(steel,0,0,.971,.39,.363,.067)
        box(cyan,0,-.187,.971,.171,.018,.034)
        bone='Chest'
        for i in [-1,1]:
            for j in range(7):
                a=j*pi/7
                rod(iron,(i*.17,.063+.241*math.sin(a),.656+.181*math.cos(a)),
                    (i*.17,.063+.241*math.sin(a+pi/7),.656+.181*math.cos(a+pi/7)),.038)
            tube(cyan,i*.091,.235,.657,.062,.062,.195)
    elif role in ('rootthrall','moldprophet'):
        for i in [-1,1]:
            ball(accent,.07*i,-.163,.973,.058,.032,.045)
            for j in range(3):
                x=i*(.075+j*.053)
                if role=='moldprophet':
                    tube(cream,x,0,1.131,.046,.046,.238-j*.052)
                    ball('ce6c38',x,0,1.25-j*.053,.145,.151,.078)
                else:rod(oak,(x,.068,.984),(x*1.52,.086,1.203-j*.052),.037)
        for i in [-1,1]:
            bone='Hand'+str(i)
            for j in range(3):
                x=i*(.193+.052*j)
                rod(hide,(x,-.116,.485),(x*1.23,-.172,.271+j*.034),.039)
                ball(accent,x*1.23,-.172,.271+j*.034,.052,.054,.084)
        if role=='moldprophet':
            rod(hide,(.257,-.151,.053),(.339,-.152,1.098),.046)
            ball(accent,.339,-.152,1.098,.159,.156,.198)
    else:
        ball(coat,0,.035,1.012,.446,.423,.433)
        ball(black,0,-.134,.959,.342,.17,.247)
        for i in [-1,1]:
            ball('efbe49',i*.076,-.217,.978,.053,.025,.036)
            if role in ('morlock','cannibal'):
                rod(cream,(i*.155,.031,1.093),(i*.261,-.008,1.287 if role=='morlock' else 1.147),.057)
            if role!='cultist':
                for j in range(3):box(cream,i*(.015+.028*j),-.211,.907,.024,.021,.04+j*.012)
        if role=='cultist':
            rod(brass,(0,-.122,1.122),(0,-.048,1.326),.041)
            box(brass,0,-.077,1.241,.141,.029,.035)
        bone='Chest'
        for j in range(-3,4):
            ball(cream if role=='cannibal' else accent,j*.046,-.158,.661+abs(j)*.023,.048,.045,.072)
        bone='Hand1'
        if role=='ghoul':
            for j in range(3):rod(steel,(.21+j*.032,-.165,.441),(.21+j*.032,-.341,.49),.022)
        elif role=='cannibal':
            box(iron,.239,-.169,.638,.041,.134,.281)
            box(steel,.239,-.24,.638,.039,.017,.278)
        else:
            rod(oak,(.238,-.13,.221),(.289,-.188,.866),.047)
            ball(accent,.289,-.188,.876,.141,.159,.154)

survivors = [('enforcer','843922',brass),('gearhead','676a40',brass),('stalker','435338',scarf),('fixer','577979',cream),('doghandler','834b29',cyan),('chronicler','bca16b','8e3932'),('boss','792e27',brass),('slave','807768','a06044'),('medic','d4c7a6',scarf),('merchant','775545',cyan),('arkmutant','697079',scarf)]
for role,coat,accent in survivors + [(k,*v) for k,v in {**npc, **cast}.items()]:
    if role in cast or role in npc:
        random.seed(role)
    elif os.getenv('ONLY_NPCS'):
        continue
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
    if role=='arkmutant':
        # The Ark resident wears a patched forage cap and carries a crank radio.
        bone='Head'
        ball(coat,0,0,1.103,.417,.403,.209)
        ball(iron,0,-.157,1.054,.369,.257,.038)
        box(brass,0,-.196,1.107,.058,.022,.042)
        bone='Hand1'
        box(iron,.239,-.198,.476,.152,.108,.216)
        rod(black,(.288,-.184,.553),(.316,-.187,.846),.018)
        box(cyan,.239,-.255,.538,.113,.016,.047)
        for j in range(4):box(black,.239,-.255,.405+j*.023,.109,.012,.012)
    if role in cast: character(role,coat,accent)
    if role in npc: wardrobe(role,coat,accent)
    # Field repairs on articulated parts, with contact-darkened overlapping layers.
    for side in (-1,1):
        bone='Boot'+str(side)
        for j in range(3):
            rod('b58d57',(.098*side-.043,-.092,.119+j*.025),(.098*side+.043,-.092,.132+j*.025),.012)
        box('342c24',.098*side,-.043,.018,.175,.273,.035)
        bone='Thigh'+str(side)
        box('54372a',side*.184,-.018,.399,.028,.165,.055)
        ball(brass,side*.198,-.024,.394,.016,.027,.027)
    bone='Chest'
    if role in ['stalker','doghandler','enforcer','boss','gearhead','medic','fixer','merchant','arkmutant']:
        # Diagonal webbing and a clipped utility pouch.
        rod('422e25',(-.156,-.113,.755),(.145,-.143,.528),.054)
        for j in range(4):
            x=-.098+j*.048
            rod(brass if role in ['enforcer','stalker'] else oak,(x,-.159,.686-j*.034),(x+.023,-.163,.718-j*.034),.024)
        box('344237',-.162,.167,.592,.097,.12,.171)
        tube(iron,-.172,.163,.699,.048,.048,.055)
        tube(brass,-.172,.163,.727,.055,.055,.017)
        # Separate irregular folds tucked under the collar.
        for j in range(3):
            part(accent if j==0 else coat,(0,-.038,.785-j*.027),(.41-j*.027,.309,.079),'ball',(.08,(-1)**j*.13,0))
    if role in ['stalker','doghandler']:
        # Compact spotter scope and a field aerial on the pack.
        rod(black,(.156,.194,.521),(.217,.219,1.29),.014)
        for z in [.72,.76,.80]:tube(iron,.177,.202,z,.033,.033,.029)
        rod(iron,(-.186,.22,.52),(.153,.22,.94),.079)
        rod(hide,(.091,.22,.864),(.161,.22,.956),.104)
        rod(cyan,(.161,.22,.956),(.169,.22,.966),.082)
    if role in ['enforcer','boss','gearhead']:
        bone='Arm-1'
        for j in range(3):
            part(['4a5555','815131','596361'][j],(-.242-j*.014,0,.771-j*.056),(.195,.268,.086),'ball',(0,-.32,0))
            ball(brass,-.284,-.114,.782-j*.056,.028,.026,.027)
    if role=='gearhead':
        bone='Head'
        box(black,.009,-.188,1.109,.199,.092,.098)
        for i in [-1,1]:
            tube(brass,.043*i,-.236,1.11,.067,.067,.032,pi/2)
            tube(cream,.043*i,-.256,1.11,.046,.046,.015,pi/2)
    if role=='medic':
        bone='Chest'
        for j in range(3):
            tube(cream,.162,.13+j*.052,.67,.046,.046,.215)
            tube(scarf,.162,.13+j*.052,.752,.049,.049,.035)
        bone='Head'
        box(cream,0,-.191,1.122,.158,.044,.116)
        for w,h in [(.09,.028),(.028,.09)]:box(scarf,0,-.218,1.122,w,.015,h)
    if role=='stalker':
        bone='Head'
        for side in [-1,1]:
            tube(iron,side*.102,-.207,.887,.089,.089,.079,pi/2)
            for j in range(3):tube('302e28',side*.102,-.212-.017*j,.887,.096,.096,.009,pi/2)
        bone='Hand1'
        rod(iron,(.251,-.211,.574),(.251,-.404,.597),.055)
        rod(brass,(.251,-.385,.595),(.251,-.413,.599),.069)
    save(role)
