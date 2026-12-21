"""Rigid plate skinning and local animation channels for the gate captain.

The draw routine emits joint frames at the start of each piece. Its bind
triangles go into the GLB once. Every other sample needs only joint transforms.
All positions are in metres, +Y up, captain looking along -Z. The game supplies
world movement and yaw, leaving the skeleton's single root at the origin.
"""
import math
import struct

FPS = 60
FRAMES = 72  # 24 simulation intervals at 20 Hz, plus a key at time zero
PARENTS = {'root': None, 'body': 'root', 'head': 'body', 'cloak': 'body', 'scabbard': 'body'}
for side in ('.L', '.R'):
    for chain in (('thigh', 'shin', 'foot'), ('upper_arm', 'forearm', 'hand'), ('pauldron',)):
        parent = 'body'
        for link in chain:
            PARENTS[link + side] = parent
            parent = link + side


def dot(a, b):
    return sum(x*y for x, y in zip(a, b))


def unit(v):
    n = math.hypot(*v)
    if not math.isfinite(n) or n < 1e-7:
        raise ValueError('Degenerate joint axis')
    return tuple(x/n for x in v)


def cross(a, b):
    x, y, z = a
    u, v, w = b
    return y*w-z*v, z*u-x*w, x*v-y*u


def delta(a, b):
    return tuple(x-y for x, y in zip(a, b))


def basis(origin, end, lateral):
    y = unit(delta(end, origin))
    z = unit(cross(lateral, y))
    return origin, (cross(y, z), y, z)


def quaternion(columns):
    # Extract xyzw from a rotation matrix using its largest component.
    # This keeps rotations near pi stable, including the initial facing.
    (a, d, g), (b, e, h), (c, f, i) = columns
    choices = ((1+a-e-i, b+d, c+g, h-f),
               (b+d, 1-a+e-i, f+h, c-g),
               (c+g, f+h, 1-a-e+i, d-b),
               (h-f, c-g, d-b, 1+a+e+i))
    return unit(max(choices, key=lambda q: dot(q, q)))


def relative(frame, joint):
    p, axes = frame[PARENTS[joint]]
    q, child = frame[joint]
    # Parent axes are orthonormal. Their transpose converts to parent space.
    offset = [dot(axis, delta(q, p)) for axis in axes]
    rotation = quaternion([[dot(axis, v) for axis in axes] for v in child])
    return offset, rotation


def inverse_bind(transform):
    p, axes = transform
    # Column-major homogeneous [ R^T | -R^T p ].
    return [k for row in zip(*axes) for k in (*row, 0)] + [-dot(v, p) for v in axes] + [1]


class CaptainRig:
    def __init__(self, house, index):
        self.house = house
        self.index = index

    def sample(self, page):
        samples = page.evaluate("""([house, frames, fps])=>{
            const g=sceneGeometry, out=[];
            // Leave the bind frame in the shared buffer for the mesh writer.
            for(let i=frames;i>=0;--i){
                g.reset();
                const t=i/fps, segments=[];
                g.knight(0,0,Math.PI,house,0,0,false,false,0,t,0,true,turnPose(t),
                    (name,p,q,x=[1,0,0])=>segments.push([g.count(),name,p,q,x]));
                out[i]=[g.count(),segments];
            }
            return out
        }""", [self.index, FRAMES, FPS])

        self.frames = []
        self.triangle_joint = []
        for frame_index, (count, segments) in enumerate(samples):
            joints = {'root': basis([0,0,0], [0,1,0], [1,0,0])}
            if not segments or segments[0][0] != 0 or count % 3:
                raise ValueError('Expected labeled triangle ranges')
            for j, (start, name, p, q, x) in enumerate(segments):
                end = segments[j+1][0] if j+1 < len(segments) else count
                if start % 3 or end < start:
                    raise ValueError(f'Invalid triangle range for {name}')
                transform = basis(p, q, x)
                if name in joints and transform != joints[name]:
                    raise ValueError(f'Inconsistent frame for {name}')
                joints[name] = transform
                if frame_index == 0:
                    joint = list(PARENTS).index(name)
                    self.triangle_joint.extend([joint] * ((end-start)//3))
            if joints.keys() != PARENTS.keys():
                raise ValueError(f'Unexpected skeleton: {joints.keys() ^ PARENTS.keys()}')
            self.frames.append(joints)

    @staticmethod
    def weights(attrs, verts, view, accessor):
        # Every plate is rigid. Extra weights are zero, so elbows never stretch
        # or shear the vambrace. Byte attributes are four-byte aligned.
        indices = b''.join(bytes([p[8], 0, 0, 0]) for p in verts)
        weights = bytes([255, 0, 0, 0]) * len(verts)
        attrs['JOINTS_0'] = accessor(view(indices, 34962), 5121, len(verts), 'VEC4')
        attrs['WEIGHTS_0'] = accessor(view(weights, 34962), 5121, len(verts), 'VEC4', normalized=True)

    def animate(self, gltf, view, accessor):
        def floats(rows, form, **kwargs):
            data = b''.join(struct.pack('<' + 'f'*len(v), *v) for v in rows)
            return accessor(view(data), 5126, len(rows), form, **kwargs)

        nodes = gltf['nodes']
        ids = {joint: i+len(nodes) for i, joint in enumerate(PARENTS)}
        nodes.extend(dict(name=joint) for joint in ids)
        nodes[0]['skin'] = 0
        gltf['scenes'][0]['nodes'].append(ids['root'])
        bind = [inverse_bind(self.frames[0][k]) for k in ids]
        gltf['skins'] = [dict(name=self.house+'Rig', joints=list(ids.values()),
                              skeleton=ids['root'], inverseBindMatrices=floats(bind, 'MAT4'))]
        anim = dict(name=self.house+'Turn', channels=[], samplers=[])
        gltf['animations'] = [anim]
        times = floats([[k/FPS] for k in range(len(self.frames))], 'SCALAR',
                       min=[0], max=[FRAMES/FPS])
        for joint, parent in PARENTS.items():
            if not parent:
                continue
            nodes[ids[parent]].setdefault('children', []).append(ids[joint])
            translations, rotations = [], []
            for frame in self.frames:
                offset, q = relative(frame, joint)
                if rotations and dot(q, rotations[-1]) < 0:
                    q = tuple(-v for v in q)
                translations.append(offset)
                rotations.append(q)
            for path, values, form in (('translation', translations, 'VEC3'),
                                       ('rotation', rotations, 'VEC4')):
                nodes[ids[joint]][path] = values[0]
                anim['channels'].append(dict(sampler=len(anim['samplers']),
                    target=dict(node=ids[joint], path=path)))
                anim['samplers'].append(dict(input=times, interpolation='LINEAR',
                                             output=floats(values, form)))
