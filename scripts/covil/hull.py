"""Mãe-Casco • beached attack boat and the Saurians' improvised roost.
Run from the repo root: blender -b -t 2 -P scripts/covil/hull.py
Unit = one playable cell. Use GLB as-is (X east, Y up, Z south).
The exported boat is split into contiguous sections for culling.
"""
import math
from math import cos, sin, pi
from pathlib import Path
from random import Random

import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
rng = Random(831)
CENTER = 43.5
DECK = 2.4
# Enamel, sacrificial anodes, red lead, rope, polished glass and bone.
INK, SHADOW, IRON, PETROL, MOSS, EDGE = '101c25', '182e38', '294554', '346068', '547f7a', '77a09a'
OXIDE, RUST, CORAL, FLAG, ORANGE = '53282c', '983c28', 'bd5730', 'd63921', 'ff7532'
BRONZE, BRASS, GOLD, BISCUIT, CREAM = '824328', 'c37a34', 'ffc55f', 'c9b88c', 'fbeabb'
ROPES, SKY, LENS, GLINT = '99714d', '5aabac', '41dad3', 'cefff1'
V = Vector
X, Y, Z = V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))
models = {}


def section(name, x, z):
    global vertices, faces, colors
    vertices, faces, colors = models.setdefault(f'{name}_{int(x)}_{int(z)}', ([], [], []))


def patch(c, points, normal=None):
    points = [V(p) for p in points]
    if normal is not None and (points[1]-points[0]).cross(points[2]-points[0]).dot(normal) < 0:
        points.reverse()
    first = len(vertices)
    vertices.extend((x, -z, y) for x, y, z in points)
    faces.append(tuple(range(first, first+len(points))))
    colors.extend([c] * len(points))


def plane(c, p, a, b, normal):
    p, a, b = V(p), a*.5, b*.5
    patch(c, [p-a-b, p+a-b, p+a+b, p-a+b], normal)


def box(c, x, y, z, w, h, d, top=None):
    p = V((x, y, z))
    for u, v, n in [(X*w, Z*d, Y*h), (Y*h, Z*d, X*w), (X*w, Y*h, Z*d)]:
        plane(c, p-n*.5, u, v, -n)
        plane(top if top and n.y else c, p+n*.5, u, v, n)


def tube(c, a, b, r, end=None, n=8, cap=None, close=True):
    a, b = V(a), V(b)
    axis = (b-a).normalized()
    u = axis.cross(Y if abs(axis.y)<.8 else Z).normalized()
    v = axis.cross(u)
    ring = [u*cos(i*2*pi/n) + v*sin(i*2*pi/n) for i in range(n)]
    foot = [a+r*s for s in ring]
    head = [b+(r if end is None else end)*s for s in ring]
    for i in range(n):
        patch(c, [foot[i-1], foot[i], head[i], head[i-1]] if end!=0 else [foot[i-1], foot[i], b])
    if close:
        patch(c, foot[::-1])
        if end!=0:
            patch(cap or c, head)


def post(c, x, z, base, top, radius, *args, **kwargs):
    tube(c, (x, base, z), (x, top, z), radius, *args, **kwargs)


def cable(c, a, b, sag=.25, r=.036, pennants=False):
    a, b = V(a), V(b)
    count = max(3, round((a-b).length*1.35))
    pts = [a.lerp(b, i/count) - Y*(sag*sin(i*pi/count)) for i in range(count+1)]
    for i, (start, stop) in enumerate(zip(pts, pts[1:])):
        tube(c, start, stop, r, n=4, close=False)
        if pennants:
            length = rng.uniform(.42, .83)
            rim = start.lerp(stop, .85)
            tip = start.lerp(stop, .50) - Y*length + X*.15 + Z*.11
            cloth = [CORAL, CREAM, FLAG, FLAG, GOLD][i%5]
            patch(cloth, [start, rim, tip])
            patch(cloth, [tip, rim, start])
    return pts


def stripe(c, x, z, w, d, y=DECK+.014):
    plane(c, (x, y, z), X*w, Z*d, Y)


def stencil(x, y, z, scale, side, vertical=False):
    # Seven rows, broken bridges. Repeated fleet number on the fairwater and deck.
    for j, pixels in enumerate(['01110011111','11011000011','11011000110','10001001100',
                                '11011001100','11011011000','01110011000']):
        for i, dot in enumerate(pixels):
            if dot!='1':
                continue
            c = BISCUIT if rng.random()<.14 else CREAM
            if vertical:
                plane(c, (x+(i-5)*scale*side, y+(3-j)*scale, z), X*scale, Y*scale, Z*side)
            else:
                stripe(c, x+(i-5)*scale*side, z+(j-3)*scale*side, scale, scale, y)


def radius(x):
    if x < 54:
        return 2.3 + .267*(x-42)
    if x <= 92:
        return 5.5
    return 5.5*math.sqrt(max(.05, 1-((x-92)/10.5)**2))


# Oxidized pressure hull. Each longitudinal panel has a faceted, rolled gunwale.
def skinside(side):
    for x in range(42, 102):
        section('Hull', x//8*8+4, CENTER+side*4)
        accent = x in [51, 52, 65, 75, 92, 93]
        streak = x in [49, 50, 80, 81]
        entry = side==1 and x in [70, 71] or side==-1 and x==84
        plate = rng.choice([IRON, PETROL, '2f515c', '2b4c56'])
        flank = rng.choice(['294650', '25414b', '2b4752'])
        dark = rng.choice([OXIDE, '672d2a', '73382c'])
        if accent:
            plate, flank = CORAL, RUST
        if streak:
            plate, flank = BISCUIT, '917d5d'
        profile = [
            (-1.24, 2.375, SHADOW), (-.68, 2.38, plate), (-.53, 2.455, plate),
            (-.13, 2.31, plate), (.07, 2.01, flank), (.155, 1.88, flank),
            (.185, 1.14, INK), (.18, 1.04, RUST), (.13, .80, dark), (-.12, -.3, INK),
        ]

        def pos(u, a, h):
            return V((u, min(h, 2.36) if entry else h, CENTER + side*(radius(u)+a)))

        def strip(c, u, w, a, h, b, j):
            poly = [pos(u, a, h), pos(u, b, j), pos(u+w, b, j), pos(u+w, a, h)]
            patch(c, poly if side>0 else poly[::-1])

        for (a, h, c), (b, j, _) in zip(profile, profile[1:]):
            if side == 1 and x == 48 and h <= 1.88:
                continue  # open to the flooded stern, with a folded rim below
            strip(c, x, 1, a, h, b, j)
        if entry:
            continue
        if x%3==0:
            strip(INK, x+.02, .08, .206, 1.9, .206, .85)
            strip(SHADOW, x+.02, .08, -.5, 2.48, -.10, 2.34)
        strip(EDGE if not accent else GOLD, x+.02, .96, -.55, 2.465, -.48, 2.446)
        # Tarnished rivets, runoff from seams and blistered red oxide low on the hull.
        for u in [.13, .82]:
            strip(IRON if accent else EDGE, x+u, .08, .2, 1.81, .2, 1.72)
        if rng.random()<.55:
            u = x+rng.uniform(.06, .55)
            for i in range(rng.randint(1, 4)):
                width = rng.uniform(.05, .11)
                strip(RUST if i%2 else BRONZE, u, width, .21, 1.075+rng.uniform(.07, .42), .21, .99)
                u += width
        if x%4==0 and 52<=x<=92:
            # Port array and a bright sliver of reflected sea.
            p = pos(x+.54, .17, 1.52)
            n = Z*side
            tube(INK, p-n*.035, p+n*.085, .26, n=10, cap=BRONZE)
            tube(BRASS, p+n*.08, p+n*.12, .228, n=10, cap=INK)
            tube(PETROL, p+n*.12, p+n*.13, .156, n=8, cap=SKY)
            plane(GLINT, p+n*.14+Y*.065-X*.04, X*.105, Y*.058, n)

    # Inset spillways, freeboard stripe and gunwale fasteners.
    for x in range(53, 95, 4):
        section('Hull', x//8*8+4, CENTER+side*4)
        z = CENTER+side*4.74
        if side==1 and x==69:
            continue
        box(SHADOW, x+.3, 2.462, z, 1.68, .14, .345, IRON)
        for k in range(5):
            stripe(INK, x-.29+.29*k, z, .14, .27, 2.54)
        for k in [-1, 1]:
            stripe(EDGE, x+.3+k*.766, z, .046, .31, 2.54)


def hatches():
    # A rusted spider wheel aft, an open ladder in the sail and a sealed bow hatch.
    for x, base, opened in [(55.5, DECK, False), (70.5, 3.6, True), (90.5, DECK, False)]:
        z = CENTER
        section('Hatch', x, z)
        post(INK, x, z, base+.012, base+.065, 1.1, n=16, cap=SHADOW)
        post(BRONZE, x, z, base+.06, base+.18, .91, n=16, cap=BRASS)
        post(IRON, x, z, base+.18, base+.20, .732, n=16, cap=INK if opened else MOSS)
        for i in range(8):
            a = i*pi/4
            post(INK, x+.815*cos(a), z+.815*sin(a), base+.18, base+.238, .061, n=5, cap=GOLD)
        if opened:
            for k in [-1,1]:
                post(BRASS, x+k*.31, z+.35, base+.20, base+.78, .063, cap=GOLD)
            for k in range(3):
                tube(BRASS, (x-.31, base+.242+k*.23, z+.35), (x+.31, base+.242+k*.23, z+.35), .057)
            tube(SHADOW, (x, base+.83, z-.78), (x, base+.83, z-.58), .73, n=12, cap=MOSS)
            tube(IRON, (x, base+.83, z-.58), (x, base+.83, z-.55), .54, n=12, cap=PETROL)
            tube(BRONZE, (x, base+.83, z-.55), (x, base+.83, z-.45), .175, cap=GOLD)
            continue
        post(SHADOW, x, z, base+.2, base+.41, .18, cap=BRASS)
        for i in range(8):
            a, b = i*pi/4, (i+1)*pi/4
            p = (x+.434*cos(a), base+.39, z+.434*sin(a))
            q = (x+.434*cos(b), base+.39, z+.434*sin(b))
            tube(FLAG, p, q, .061, n=6, close=False)
            if i%2:
                tube(BRONZE, p, (x, base+.39, z), .041, n=5, close=False)
        if x>80:
            for k in range(11):
                a = k*pi*.379
                post(MOSS, x+cos(a)*.94, z+sin(a)*.94, base+.05, base+rng.uniform(.16,.29), .124, .08, n=5, cap=BISCUIT)


def deck():
    for x in range(44, 101):
        section('Hull', x//8*8+4, CENTER)
        for side in [-1, 1]:
            clear = radius(x)-1.5
            z = CENTER+side*clear
            if not (side>0 and x in [69, 70, 71, 72]):
                stripe(BISCUIT if x%11 else BRONZE, x+.45, z, .78, .094)
            if x%3==0:
                stripe(SHADOW, x+.02, CENTER+side*(clear*.5+.52), .052, clear-.80)
            if x%4==0 and 53<x<94 and not 64<=x<=76:
                for k in range(4):
                    stripe(SHADOW, x+.18*k, z-side*.5, .091, .57, DECK+.021)
        if 52<=x<=96 and not 65<=x<=76:
            for side in [-1, 1]:
                stripe(SHADOW, x+.5, CENTER+side*1.27, 1.0, .091, DECK+.017)
                stripe(EDGE, x+.5, CENTER+side*1.38, 1.0, .046, DECK+.019)
    stencil(61, 2.42, CENTER, .25, 1)
    stencil(84, 2.42, CENTER, .25, 1)
    for x in [57.35, 64.65, 77.35, 94.35]:
        section('Hull', x//8*8+4, CENTER)
        for side in [-1, 1]:
            for i in range(5):
                stripe(BRASS, x+(i%2)*.24, CENTER+side*(1.585+i*.485), .41, .24, DECK+.021)
    hatches()

def casing(x, z, width, depth, base, layers):
    # Stepped chamfers around the octagonal fairwater molding.
    def ring(y, cut):
        w, d = width*.5-cut, depth*.5-cut
        a = min(.55, .55*w, .55*d)
        return [(x+u, y, z+v) for u, v in
                [(w-a,d), (w,d-a), (w,-d+a), (w-a,-d),
                 (-w+a,-d),(-w,-d+a),(-w,d-a),(-w+a,d)]]

    low = ring(base, 0)
    for c, y, cut in layers:
        high = ring(y, cut)
        for i in range(len(high)):
            patch(c, [low[i-1], low[i], high[i], high[i-1]])
        low = high
    patch(layers[-1][0], low)


def signal_rag(a, width, length):
    # Ragged strip of red oilskin, its leading edge lashed to a spar.
    p = V(a)
    for i in range(7):
        def rim(j):
            return p+V((-j*width/7, .16*sin(j*1.35), .29*sin(j*.91)))
        left, right = rim(i), rim(i+1)
        low = .23+.74*(1.-(i/7.)**2)
        for k, (t, b) in enumerate([(0,.10),(.10,.19),(.19,low)]):
            poly = [left-Y*t*length, right-Y*t*length, right-Y*b*length, left-Y*b*length]
            patch(([RUST, FLAG, FLAG, RUST][i%4], GOLD, [FLAG, FLAG, CORAL, FLAG, RUST][i%5])[k], poly)
            patch(RUST, poly[::-1])


def skull(x, y, z):
    p = V((x, y, z))
    tube(BISCUIT, p-Z*.32, p, .57, .515, n=8, cap=CREAM)
    for s in [-1,1]:
        eye = p+X*.224*s+Y*.037
        tube(INK, eye, eye+Z*.037, .145, n=5)
        horn = p+Y*.29+X*.32*s
        tip = horn+V((.47*s,.23,-.27))
        tube(BISCUIT, horn, tip, .205, .119, n=6)
        tube(CREAM, tip, tip+V((.35*s,.51,-.14)), .129, 0., n=6)
        tube(BRONZE, tip, tip+V((.039*s,.062,-.017)), .143, .127, n=6, cap=GOLD)
        tube(GOLD, eye+Z*.025, eye+Z*.05, .049, n=5)
    box(BISCUIT, x, y-.295, z+.092, .44, .31, .26, CREAM)
    for i in [-1,1]:
        box(IRON, x+i*.085, y-.284, z+.221, .078, .088, .033)
    for i in range(-2,3):
        q = p+V((i*.103, -.413, .15))
        tube(CREAM, q, q-Y*(.18+abs(i)*.08), .066, 0., n=4)


def sail():
    section('Sail', 70, 41)
    casing(71, 41.45, 10.1, 1.23, DECK, [
        (SHADOW,2.77,.0),(PETROL,4.84,.13),(BISCUIT,5.08,.14),
        (IRON,5.18,.15),(SHADOW,5.24,.037),(MOSS,5.4,.046),
    ])
    # The upper watch bridge wraps the rear, leaving the cutaway open for play.
    casing(71.34, 41.38, 6.36, 1.57, 5.33, [
        (INK,5.63,.02),(MOSS,5.69,.06),(PETROL,6.51,.1),
        (SHADOW,6.56,.006),(EDGE,6.70,.015),(MOSS,6.78,.093),
    ])
    for side in [-1,1]:
        for i in range(5):
            x = 69.25+i*1.034
            z = 41.38+.715*side
            box(INK, x, 6.081, z, .936, .62, .088)
            plane(PETROL, (x, 6.08, z+.051*side), X*.801, Y*.45, Z*side)
            plane(SKY, (x, 5.953, z+.059*side), X*.801, Y*.19, Z*side)
            plane(GLINT, (x-.261, 6.164, z+.062*side), X*.095, Y*.123, Z*side)
        for i in range(9):
            x = 67.16+i*.96
            z = 41.45+.546*side
            box(BRONZE if i%4==0 else SHADOW, x, 4.392, z, .095, .979, .119, EDGE)
            if i%2==1:
                p = V((x+.406, 4.289, z))
                tube(INK, p, p+Z*side*.101, .266, cap=BRASS)
                tube(IRON, p+Z*side*.098, p+Z*side*.15, .192, cap=LENS)
    for side in [-1,1]:
        # Forward edges kept low. Brass trim delineates the raised hatch landing.
        x = 71+side*4.52
        section('Sail', x, 43)
        casing(x, 43.45, 1.06, 4.95, DECK, [
            (SHADOW,2.72,.005),(IRON,3.54,.034),(CORAL,3.74,.026),
            (PETROL,3.99,.058),(INK,4.055,.005),(MOSS,4.167,.013)
        ])
        for i in range(4):
            q = V((x+side*.524, 3.248, 41.995+i))
            tube(INK, q-X*side*.027, q+X*side*.12, .244, cap=BRASS)
            tube(IRON, q+X*side*.10, q+X*side*.174, .184, cap=SKY)
        for z in [41.66, 42.96, 44.26]:
            post(SHADOW, x, z, 4.14, 4.85, .061, cap=GOLD)
        for z in [41.66, 42.96]:
            cable(BRASS, (x,4.78,z), (x,4.78,z+1.3), .13)
        x = 68 if side<0 else 73.5
        casing(x, 45.49, 4.02 if side<0 else 5.02, 1.00, DECK, [
            (SHADOW,2.73,.022),(PETROL,3.78,.029),(BRASS,3.895,.049),
            (SHADOW,3.98,.001),(MOSS,4.098,.009)
        ])
        post(IRON, x-1.6*side, 45.57, 4.08, 4.34, .16)
        post(BRASS, x-1.6*side, 45.57, 4.34, 4.59, .119, cap=GLINT)
    section('Sail', 71, 45)
    stencil(73.54, 3.251, 46.025, .134, 1, True)
    for i in range(3):
        box(RUST, 70.5, 3.077+.196*i, 45.827-i*.329, 1.024, .17+.38*i, .358, BISCUIT)
    # Aft and forward fairwater planes. The large horned skull is the clan sign.
    for side in [-1,1]:
        z = CENTER+side*3.03
        section('Sail', 69, z)
        casing(69, z, 2.15, 1.24, DECK, [
            (IRON,3.03,.22),(SHADOW,3.47,.04),(CORAL,3.70,.007),
            (BRASS,3.753,.016),(PETROL,3.85,.034)
        ])
    skull(68.90, 3.63, 47.427)
    # Culvert ladder, radio masts, dish and periscope housing.
    section('Rig', 71, 41)
    for x in [67.259, 67.784]:
        post(IRON, x, 42.243, 3.7, 5.74, .047, cap=GOLD)
    for i in range(7):
        tube(BRASS, (67.259, 3.856+i*.282, 42.243), (67.784, 3.856+i*.282,42.243), .047, n=5)
    x, z = 70.317, 41.518
    post(IRON, x, z, 6.77, 7.044, .614, .55, n=12, cap=MOSS)
    post(BRASS, x, z, 6.967, 7.56, .439, .355, n=10, cap=GOLD)
    post(BRASS, x, z, 7.56, 9.612, .26, n=10)
    for y in [7.624, 8.608, 9.248]:
        post(BRONZE, x, z, y, y+.153, .327, n=10, cap=GOLD)
    p = V((x, 9.69, z))
    front = V((.38,0,1)).normalized()
    tube(BRASS, p-front*.38, p+front*.68, .393, .443, n=10, cap=GOLD)
    tube(SHADOW, p+front*.64, p+front*.82, .384, n=10, cap=INK)
    tube(SKY, p+front*.80, p+front*.841, .282, n=10, cap=LENS)
    tube(GLINT, p+front*.84+Y*.098, p+front*.869+Y*.098, .10)
    post(IRON, 72.62, 41.47, 6.761, 8.093, .174, cap=CORAL)
    tube(IRON, (72.62,8.15,41.28), (72.62,8.15,41.79), .241, .837, n=10, cap=EDGE)
    tube(MOSS, (72.62,8.15,41.79), (72.62,8.15,41.84), .747, n=10, cap=PETROL)
    tube(BRASS, (72.62,8.15,41.81), (72.62,8.15,42.36), .076, .114, cap=GOLD)
    for i in [-1, 1]:
        tube(EDGE, (72.62+i*.72, 8.15, 41.85), (72.62,8.15,42.30), .032, n=4)
    for x, z, h in [(67.396,41.431,9.743), (74.783,41.581,8.24)]:
        post(SHADOW, x, z, 5.353, h, .125, .059)
        for y in [h-.22, h-.56]:
            post(CORAL, x, z, y, y+.184, .082, cap=GOLD)
        post(GOLD, x, z, h, h+.16, .089, cap=CREAM)
    signal_rag((67.397, 9.379, 41.46), 3.744, 1.424)
    cable(ROPES, (67.391,8.039,41.406), (60.13,3.641,38.894), .95, .042, True)
    cable(ROPES, (74.787,7.44,41.571), (82.93,3.704,38.885), .84, .044, True)
    for x in [60.13, 82.93]:
        post(BRONZE, x, 38.89, 2.418, 3.807, .11, cap=GOLD)
    cable(INK, (74.783,8.02,41.581), (67.396,9.459,41.431), .526)


def ends():
    for x, side in [(42, -1), (102, 1)]:
        section('Hull', x, CENTER)
        casing(x-.48*side, CENTER, 1.21, radius(x)*2.12, -.3, [
            (OXIDE,.91,.008), (RUST,1.085,.002), (IRON,2.073,.012), (MOSS,2.399,.123)
        ])
    # The stern screws are visible at the tide line, with one bent blade in the mud.
    section('Screw', 40, 43)
    p = V((40.637, 1.728, CENTER))
    tube(IRON, p, p+X*1.78, .421, .69, n=10)
    tube(BRONZE, p-X*.654, p+X*.394, .39, .63, n=10)
    tube(BRASS, p-X*.654, p-X*.914, .395, .203, n=10, cap=GOLD)
    for i in range(5):
        a = i*2*pi/5 - .184
        outward = Y*cos(a)+Z*sin(a)
        across = Y*sin(a)-Z*cos(a)
        shape = [(.15,.16),(.60,-.169), (1.42,-.22), (2.12,.154), (2.303,.62),
                 (2.13,1.06), (1.825,1.21), (1.35,1.097),(.72,.74)]
        blade = [p+outward*u+across*v+X*(v*.473-.27) for u, v in shape]
        patch(BRASS, blade, X)
        patch(BRONZE, [q-X*.135 for q in blade], -X)
        for k in range(len(blade)):
            q, r = blade[k-1], blade[k]
            patch(GOLD if k in (3,4,5,6) else BRONZE, [q, r, r-X*.135, q-X*.135], (r-q).cross(X))
    # Rudder and dive planes.
    section('Hull', 44, CENTER)
    for offset in [-.144,.144]:
        patch(PETROL, [(42,2.366,CENTER+offset),(42.891,4.228,CENTER+offset),
               (43.639,4.228,CENTER+offset),(44.436,2.366,CENTER+offset)], Z*offset)
    tube(BRASS,(42.9,4.20,CENTER),(43.64,4.20,CENTER),.181, n=6)
    for x, k in [(42,.9),(44.43,-.82)]:
        patch(IRON, [(x,2.366,CENTER-.15),(x,2.366,CENTER+.15),
               (x+k,4.228,CENTER+.15),(x+k,4.228,CENTER-.15)], -X*k)
    for side in [-1, 1]:
        z = CENTER+side*4.05
        casing(45, z, 2.312, 3.09, 1.617, [
            (SHADOW,1.873,.01),(IRON,2.115,.001),(MOSS,2.215,.147)
        ])
        for i in range(3):
            stripe(CORAL, 44.37+i*.285, z+side*.82, .142, .91, 2.24)
    section('Hull', 98, 43)
    # Salvaged torpedo ports and paired watchful eyes painted on the prow.
    for side in [-1,1]:
        for y in [.73,1.70]:
            q = V((102.11, y, CENTER+side*.733))
            tube(INK, q-X*.155, q+X*.146, .475, n=12, cap=BRONZE)
            tube(IRON, q+X*.146, q+X*.258, .395, n=10, cap=INK)
            tube(SHADOW, q+X*.258, q+X*.268, .202, n=8, cap=PETROL)
        def paint(c, marks):
            patch(c, [(x, y, CENTER+side*(radius(x)+.233)) for x,y in marks], Z*side)
        paint(INK, [(95.053,1.848), (97.7,1.838), (97.328,1.165),(96.447,1.228)])
        paint(GOLD, [(95.6,1.79), (96.948,1.757), (97.448,1.786), (97.036,1.285), (96.572,1.331)])
        for k in range(7):
            x = 97.582+k*.541
            paint(CREAM, [(x,1.166),(x+.46,1.166),(x+.347,.597 if k%2 else .771)])


def fittings():
    section('Hull', 84, 38)
    for k in range(5):
        box(ROPES,84.5,2.327,38.09+k*.20,1.004,.146,.19,BISCUIT if k%2==0 else ROPES)
    for side in [-1,1]:
        # The rail stops before the ramp. No clutter across either access point.
        for a,b in [(53,60),(61,65),(76,82),(86,92)]:
            section('Hull', (a+b)//2, CENTER+side*5)
            z = CENTER+side*4.92
            for x in range(a,b+1,2):
                post(IRON, x, z, 2.373, 3.14, .067, .055, n=5, cap=GOLD)
                post(BRONZE, x, z, 2.378, 2.594, .137, n=5, cap=BRASS)
                if x+2<=b:
                    cable(ROPES, (x,3.073,z), (x+2,3.073,z), .194, .033)
    for x in [69.555, 72.438]:
        section('Hull', x, 48)
        post(SHADOW, x, 48.449, 2.30, 2.64, .29, cap=BRASS)
        post(PETROL, x, 48.449, 2.64, 3.69, .14)
        post(IRON, x, 48.449, 3.69, 3.81, .276, cap=GOLD)
        post(ORANGE, x, 48.449, 3.81, 4.19, .195, cap=CREAM)
        post(BRONZE, x, 48.449, 4.19, 4.46, .285, .05, cap=GOLD)
    # Charred plating curled away from the split. Keep the centre below
    # the netting open at the mud line, with a broken plank into the gap.
    section('Breach', 48, 48)
    def lip(x, y, off=0):
        return V((x, y, CENTER+radius(x)+off))
    patch('0b141a', [lip(48,.28,-.33), lip(49,.28,-.33),
                     lip(49,1.91,-.33), lip(48,1.91,-.33)], Z)
    for x, u in [(48, -.16), (49, .14)]:
        a, b = lip(x,.38,.17), lip(x,1.9,.16)
        patch(OXIDE, [a,b,lip(x,1.91,-.34),lip(x,.38,-.34)], X*(48.5-x))
        tube(RUST,a,b,.08,.063,5)
        for j in range(3):
            y = .77+j*.39
            patch(BRONZE if j==2 else IRON,
                  [lip(x,y-.19,.18),lip(x+u,y+.16,.39+j*.09),lip(x,y+.21,.16)], Z)
    tube(BRASS, lip(48,1.88,.18), lip(49,1.88,.18), .041, n=5)
    for j in range(4):
        box(ROPES if j%2 else BRONZE,48.5,.638,47.73+j*.29,.83+j*.063,.088,.24)
    # A patch of torn netting and trophy teeth above the breach.
    section('Hull', 48, 47)
    for x in [47.08, 49.87]:
        post(IRON, x, CENTER+radius(x)-.54, 2.313, 3.38, .105, cap=GOLD)
    for i in range(8):
        x = 47.11+i*.37
        z = CENTER+radius(x)
        top = 3.247-.303*sin(.4*i)
        p = V((x,top,z-.55))
        q = V((x+.164,2.39 if 48 <= x <= 49 else 2.006,z+.146))
        tube(ROPES,p,q,.027,n=4)
        tube(CREAM,q,q+V((.075,-.45-rng.random()*.37,.086)),.125,0.,n=5)
        if i:
            tube(BISCUIT,last,p,.056,n=5)
            tube(ROPES,last,q,.025,n=4)
        last = p


def export():
    for key, (verts, polys, swatches) in models.items():
        mesh = bpy.data.meshes.new(key)
        mesh.from_pydata(verts, [], polys)
        color = mesh.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
        palette = {c: tuple(u/255 for u in bytes.fromhex(c))+(1,) for c in set(swatches)}
        color.data.foreach_set('color_srgb', [v for c in swatches for v in palette[c]])
        mesh.update()
        bpy.context.collection.objects.link(bpy.data.objects.new(key, mesh))
    bpy.ops.export_scene.gltf(
        filepath=str(Path('public/assets3d/covil-hull.glb').resolve()),
        export_format='GLB', export_yup=True, export_animations=False,
        export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True,
        export_all_vertex_colors=True)


for sign in [1,-1]:
    skinside(sign)
deck()
ends()
sail()
fittings()
export()
