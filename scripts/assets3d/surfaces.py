"""Bake seamless physical surface data. Python 3, numpy and scipy.
Each RGBA texel stores tangent slopes, perceptual roughness and albedo modulation.
"""
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree

n = 256
rng = np.random.default_rng(81471)
y, x = np.indices((n, n)) / n
tau = np.pi * 2
layers = []

def noise(scale):
    a = gaussian_filter(rng.standard_normal(x.shape), scale, mode='wrap')
    return (a - a.mean()) / a.std()

def cells(count):
    tree = cKDTree(rng.random((count, 2)), boxsize=1)
    d, _ = tree.query(np.stack((x, y), axis=-1), k=2)
    return (d[..., 1] - d[..., 0]) * np.sqrt(count)

def bake(height, rough, tint):
    dx, dy = [np.roll(height, 1, axis=i) - np.roll(height, -1, axis=i) for i in (1, 0)]
    packed = np.stack((.5 + dx, .5 + dy, rough, .5 + tint), axis=-1)
    layers.append(np.rint(255 * np.clip(packed, 0, 1)).astype('u1'))

fine, grit, clumps, broad = noise(.6), noise(1.7), noise(5), noise(14)
# 0. Packed dirt, quartz grains, scuffed hollows.
bake(.073*grit + .05*fine + .16*clumps, .88+.06*grit, .09*grit+.08*clumps+.04*fine)
# 1. Leaf litter and grass blades in wind-combed patches.
grass = noise((4, .65))
bake(.092*grass + .082*grit, .79+.06*grass, .117*grass+.09*clumps+.055*broad)
# 2. Split clay with worn edges and finer secondary fissures.
split = np.exp(-15*cells(56)) + .3*np.exp(-25*cells(234))
bake(-.43*split + .041*fine, .86+.08*grit, -.48*split+.061*grit+.06*broad)
# 3. Concrete, broken aggregate and pits.
pores = np.maximum(0, -grit-1.6)
bake(.044*fine - .112*pores, .77+.08*fine, .057*grit+.045*clumps-.171*pores)
# 4. Saw marks, wavy growth bands, plank seams.
bands = np.sin(tau*(y*51 + .49*noise((3, 25)) + .32*broad))
groove = np.exp(-110*(np.sin(tau*y*8)**2))
bake(.048*bands-.168*groove+.028*fine, .67+.089*bands, .116*bands-.4*groove+.067*noise((1, 11)))
# 5. Pitted and abraded steel plate.
oxide = np.clip((clumps+.41*grit+.43*broad)-.47, 0, 1)
scratch = np.maximum(0, noise((.36, 16))-1.39)
bake(.09*oxide-.051*scratch+.022*fine, .39+.46*oxide+.058*fine, -.24*oxide+.14*scratch+.07*grit)
# 6. Crossed capillary waves.
wave = noise((2.3, 12))+.33*noise((1.1, 4))+.7*noise(8)
bake(.187*wave, .217+.039*clumps, .049*wave)
# 7. Canvas weave and faded threads.
weave = np.cos(tau*x*48)*np.cos(tau*y*48)
bake(.072*weave+.023*fine, .82+.038*weave, .118*weave+.033*broad)
Path('public/assets3d/surfaces.bin').write_bytes(np.stack(layers).tobytes())
