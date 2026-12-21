"""Bake the game's shared geometry, materials and winch rigs into glTF 2.0.
Usage: python3 Tools/bake.py  (requires Playwright WebKit, no network).
"""
import base64
import json
import math
from pathlib import Path
import struct
from playwright.sync_api import sync_playwright
from rig import CaptainRig

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'Saved' / 'Art'
SRC = ROOT / 'Watch' / 'src'
HOUSE = ['Ash', 'Reed', 'Flint']

# name, texture layer, metallic, perceptual roughness
SURFACES = {
    0: ('Oak', 2, 0, .62), 1: ('Fieldstone', 0, 0, .67),
    2: ('Cobbles', 1, 0, .28), 3: ('River', None, .04, .18),
    4: ('WroughtIron', 3, .73, .39), 5: ('Slate', 1, 0, .49),
    6: ('Standard', 3, 0, .88), 7: ('Lantern', None, 0, .32),
    8: ('Bank', None, 0, 1), 10: ('Mail', 3, .64, .46),
    11: ('Leather', 3, 0, .57), 12: ('Wool', 3, 0, .87),
    13: ('Plaster', 3, 0, .76), 14: ('DressedStone', 0, 0, .51),
    18: ('Coals', None, 0, .86), 19: ('Plate', 3, .9, .25)
}


def rgba_to_material(entry):
    x, y, z, nx, ny, nz, r, g, b, code, u, v = entry
    code = int(code)
    # The browser projects the stone, wood and roof materials in world space.
    a = (x, z) if abs(ny) > .71 else (z if abs(nx) > .72 else x, -y)
    if code in (1, 14):
        scale = 5.24 if code == 1 else 2.91
        uv = (a[0] / scale, a[1] / scale)
    elif code == 2:
        uv = x / 4.95, z / 4.95
    elif code == 0:
        uv = a[0] * .77, a[1] * .77
    elif code == 5:
        uv = (x + .45*z) / 3.3, -y / 3.3
    else:
        uv = (a[0]*1.4, a[1]*1.4) if u < -80 else (u,v)
    # Keep house dyes in the material. Some importers ignore vertex colors.
    if code in (1,2,14):
        tint = (.91,.89,.86) if code != 14 else (1.,1.,1.)
    elif code == 0:
        tint = (.69,.49,.34)
    elif code == 8:
        tint = (.034,.043,.039)
    elif code == 13:
        tint = (.84,.76,.61)
    elif code in (6,12):
        tint = ((.65,.09,.055) if r > b and r > g else
                (.055,.29,.18) if g > b else (.053,.112,.28))
    else:
        gain = 2.65 if code in (4,10,11,19) else 1.
        tint = tuple(round(min(1.,gain*c*c),3) for c in (r,g,b))
    return (code,tint), (x,y,z,nx,ny,nz,*uv)


def bake(name, raw, layers, rig=None):
    buffer = bytearray()
    root = dict(asset=dict(version='2.0',generator='KING • Rookfall'), scene=0,
                scenes=[dict(nodes=[0])], nodes=[dict(name=name,mesh=0)],
                meshes=[dict(name=name,primitives=[])], accessors=[], materials=[],
                images=[], textures=[], bufferViews=[])
    textures = {}

    def view(data, target=None, stride=None):
        while len(buffer) % 4:
            buffer.append(0)
        desc = dict(buffer=0,byteOffset=len(buffer),byteLength=len(data))
        if target: desc['target'] = target
        if stride: desc['byteStride'] = stride
        root['bufferViews'].append(desc)
        buffer.extend(data)
        return len(root['bufferViews'])-1

    def bitmap(layer, normal):
        key = (layer,normal)
        if key not in textures:
            n = len(textures)
            textures[key] = n
            desc = dict(name=name+'_'+str(layer)+('_Normal' if normal else '_Color'),
                        mimeType='image/png' if normal else 'image/jpeg',
                        bufferView=view(layers[layer][int(normal)]))
            root['images'].append(desc)
            root['textures'].append(dict(source=n))
        return textures[key]

    def accessor(buf, component, count, form, offset=0, **extra):
        root['accessors'].append(dict(bufferView=buf,componentType=component,
            type=form,count=count,byteOffset=offset,**extra))
        return len(root['accessors'])-1

    groups = {}
    assert len(raw)%144 == 0
    for a in range(0,len(raw),144):
        tri = [rgba_to_material(row) for row in struct.iter_unpack('<12f',raw[a:a+144])]
        key = tri[0][0]
        vs = [v for _,v in tri]
        u = [vs[1][j]-vs[0][j] for j in range(3)]
        v = [vs[2][j]-vs[0][j] for j in range(3)]
        norm = (u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])
        if sum(n*n for n in norm) < 1e-18:
            continue
        if sum(norm[j]*vs[0][3+j] for j in range(3)) < 0:
            vs.reverse()
        vertices, indexes = groups.setdefault(key,({},[]))
        for vertex in vs:
            if not all(math.isfinite(n) for n in vertex):
                raise ValueError('Non-finite vertex in '+name)
            if rig:
                # A seam at a hinge can share position and normal but not skin.
                vertex += (rig.triangle_joint[a // 144],)
            indexes.append(vertices.setdefault(vertex,len(vertices)))

    for (kind,tint),(verts,ids) in groups.items():
        title,layer,metal,rough = SURFACES[kind]
        pbr = dict(baseColorFactor=[*tint,1], metallicFactor=metal, roughnessFactor=rough)
        mat = dict(name=f'{name}_{title}_{len(root["materials"])}',doubleSided=True,pbrMetallicRoughness=pbr)
        if layer is not None:
            pbr['baseColorTexture'] = dict(index=bitmap(layer,False))
            mat['normalTexture'] = dict(index=bitmap(layer,True),scale=.75 if layer!=3 else .43)
        if kind in (7,18): mat['emissiveFactor'] = [1.,.28,.035]
        root['materials'].append(mat)
        geom = view(b''.join(struct.pack('<8f',*p[:8]) for p in verts),34962,32)
        index = view(struct.pack('<'+'I'*len(ids),*ids),34963)
        bounds = list(zip(*verts))[:3]
        pos = accessor(geom,5126,len(verts),'VEC3',min=list(map(min,bounds)),max=list(map(max,bounds)))
        normals = accessor(geom,5126,len(verts),'VEC3',12)
        uvs = accessor(geom,5126,len(verts),'VEC2',24)
        indices = accessor(index,5125,len(ids),'SCALAR')
        attrs = dict(POSITION=pos,NORMAL=normals,TEXCOORD_0=uvs)
        if rig:
            rig.weights(attrs,verts,view,accessor)
        root['meshes'][0]['primitives'].append(dict(
            attributes=attrs,indices=indices,material=len(root['materials'])-1))
    if rig:
        rig.animate(root,view,accessor)
    if not textures:
        del root['textures'],root['images']
    root['buffers'] = [dict(byteLength=len(buffer))]
    metadata = json.dumps(root,separators=(',',':')).encode()
    metadata += b' '*((-len(metadata))%4)
    buffer.extend(b'\0'*((-len(buffer))%4))
    data = struct.pack('<4sIII4s',b'glTF',2,28+len(metadata)+len(buffer),len(metadata),b'JSON')
    data += metadata+struct.pack('<I4s',len(buffer),b'BIN\0')+buffer
    (OUT/(name+'.glb')).write_bytes(data)
    print(name,sum(len(g[1]) for g in groups.values())//3,'triangles',len(data),'bytes')


def main():
    OUT.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.webkit.launch(executable_path=pw.webkit.executable_path)
        page = browser.new_page()
        for f in ['weather','winch','armour','rookfall','geometry']:
            page.add_script_tag(content=(SRC/(f+'.js')).read_text(encoding='utf8'))
        atlas = base64.b64encode((ROOT/'Watch/media/forge.jpg').read_bytes()).decode()
        layers = page.evaluate("""async src=>{
          const img=new Image();img.src='data:image/jpeg;base64,'+src;await img.decode();
          const out=[];
          materialMaps(img,(layer,paint,normal,side)=>{
            const sheet=document.createElement('canvas');sheet.width=sheet.height=side;
            const ctx=sheet.getContext('2d');
            // glTF's tangent Y axis points up. Relief stores the slope in pixel coordinates.
            for(let j=0;j<normal.length;j+=4){normal[j+1]=255-normal[j+1];normal[j+3]=255}
            const encode=(data,type)=>{
              ctx.putImageData(new ImageData(new Uint8ClampedArray(data.buffer),side,side),0,0);
              return sheet.toDataURL('image/'+type,.93).split(',')[1]
            };
            out.push([encode(paint,'jpeg'),encode(normal,'png')]);
          });
          return out;
        }""",atlas)
        layers = [[base64.b64decode(x) for x in pair] for pair in layers]
        page.evaluate("window.sceneGeometry=forgeCourt();void 0")
        models = dict(Rookfall='g.dress(0,0,1)',Portcullis='g.portcullis(0)',
                      Standard='g.standard(0,0,0,2,1,1)', Capstan='g.capstan(0,0,0)')
        for i, house in enumerate(HOUSE):
            models[house+'Knight']=f'g.knight(0,0,Math.PI,{i},0,0,false,false,0,0,0,true)'
            models[house+'Captain']=CaptainRig(house,i)
        for name,expr in models.items():
            rig = expr if isinstance(expr,CaptainRig) else None
            if rig:
                rig.sample(page)
            else:
                page.evaluate('()=>{const g=sceneGeometry;'+expr+'}')
            n = page.evaluate('sceneGeometry.block().byteLength')
            raw=bytearray()
            for j in range(0,n,524288):
                result=page.evaluate("""start=>{
                  const buf=new Uint8Array(sceneGeometry.block().buffer),end=Math.min(start+524288,sceneGeometry.block().byteLength);
                  let s='';for(let i=start;i<end;i+=8192)s+=String.fromCharCode(...buf.subarray(i,Math.min(i+8192,end)));
                  return btoa(s);
                }""",j)
                raw.extend(base64.b64decode(result))
            assert n==len(raw)
            bake(name,raw,layers,rig)
            page.evaluate('sceneGeometry.reset()')
        browser.close()

if __name__=='__main__':
    main()
