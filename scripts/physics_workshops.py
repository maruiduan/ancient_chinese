"""Build the three hands-on physics benches with Blender 4.2.

Run blender -b -t 4 -P scripts/physics_workshops.py with gltf-transform on PATH.
All pivots are in viewer (Y-up) units.
"""
import json
import struct
import subprocess
import sys
from math import atan, cos, pi, sin, sqrt, tan, tau
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from science_models import (ball, box, disc, lathe, material, mesh, obj,
                            out, ring, save, start, tube, wood)

brass, gilt, steel, ink = 'D5933C', 'FFCC73', 'CAD6E2', '152233'
red, blue, jade, ivory = 'D31F19', '1444BF', '057466', 'FFF4CE'
oak, maple = 'BA713E', 'E79A4F'


def bench(w, d, surface, z=0):
    start()
    for color, metal, rough in [(brass,.71,.28), (gilt,.63,.24), (ink,.45,.35),
                                (steel,.74,.24), (red,.15,.25), (blue,.18,.25), (jade,.22,.25)]:
        material(color, metal, rough)
    base = obj('Bench', (0,0,z))
    for y,h,inset,c in [(-.27,.09,.16,ink),(-.221,.025,.075,brass),
                        (-.135,.16,0,wood),(-.058,.027,.022,brass),
                        (-.037,.049,.02,oak),(-.014,.021,.24,gilt),(-.01,.02,.28,surface)]:
        box(c,(0,y,0),(w-inset,h,d-inset),min(.038,.35*h),base)
    for x in [-w/2+.1,w/2-.1]:
        for a in [-d/2+.1,d/2-.1]:
            disc(brass,(x,0,a),.065,.028,base,n=24)
            box(ink,(x,.014,a),(.086,.004,.013),0,base)
    return base


def letter(text, pos, size, color, parent):
    # Use Blender's bundled vector letters, so the marks survive orbit and zoom.
    font = bpy.data.curves.new(text, 'FONT')
    font.body, font.size, font.extrude, font.offset = text, size, .002, .006
    font.align_x = font.align_y = 'CENTER'
    o = obj(parent.name + '_' + text, pos, parent, font)
    font.materials.append(bpy.data.materials.get(color) or material(color))
    data = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o, do_unlink=True)
    obj(parent.name + '_' + text, pos, parent, data)


def magnet_field():
    base = bench(6,3.72,'142F39')
    for side in [-1,1]:
        for i in range(-25,26):
            box(brass,(i*.1,.002,side*1.66),(.012,.004,.085 if not i%5 else .036),0,base)
    for name,x in [('A',-1.52),('B',1.52)]:
        bar = obj('Magnet'+name,(x,0,0))
        for pole,sign,c in [('N',-1,red),('S',1,blue)]:
            block = obj('Pole'+name+pole,(.603*sign,0,0),bar)
            box(c,(0,.225,0),(.914,.45,.68),.047,block)
            letter(pole,(0,.453,0),.52,ivory,block)
        box(ivory,(0,.224,0),(.278,.448,.675),.028,bar)
        for i in [-1,1]:
            box(brass,(.143*i,.224,0),(.046,.454,.684),.016,bar)
        letter(name,(0,.453,0),.22,ink,bar)
    for i,(x,z) in enumerate([(-1.74,1.08),(1.71,-1.1)]):
        case = obj('Compass'+str(i),(x,0,z))
        disc(ink,(0,.056,0),.365,.1,case,b=.02)
        disc(ivory,(0,.114,0),.341,.027,case)
        ring(brass,(0,.122,0),.335,.035,case)
        for j in range(24):
            a = j*tau/24
            tube(ink,[(r*cos(a),.128,r*sin(a)) for r in [.237 if not j%6 else .278,.305]],
                 .012 if not j%6 else .006,case,6)
        needle = obj('Needle'+str(i),(0,.159,0),case)
        for sign,c in [(1,red),(-1,ink)]:
            pts = [(0,0,-.083*sign),(.29*sign,0,0),(0,0,.083*sign),(0,.058,0)]
            mesh(c,pts,[(0,1,2),(0,3,1),(1,3,2),(2,3,0)],needle,smooth=False)
        disc(brass,(0,.197,0),.046,.047,case)
    for i,(x,z) in enumerate([(-1.12,-1.1),(.91,1.1),(1.97,.96)]):
        clip = obj('Clip'+str(i),(x,0,z))
        path = [(.12,.028,.133)]
        for centre,r,s in [(-.181,.133,-1),(.181,.099,1),(-.099,.066,-1)]:
            for j in range(17):
                a = pi*j/16
                path.append((centre+s*r*sin(a),.028,-s*r*cos(a)))
        tube(steel,path+[(.065,.028,-.066)],.027,clip)
    save('magnet_field')


def tooth_profile(n, pitch):
    # Involute flanks at 25 degrees. The tooth narrows from the base circle
    # to its tip. Leave a little backlash and root clearance for the bevels.
    module = 2*pitch/n
    pressure = 25*pi/180
    base = pitch*cos(pressure)
    tip, root = pitch+.93*module, pitch-1.15*module
    flank = []
    for i in range(6):
        r = max(root,base)+(tip-max(root,base))*i/5
        roll = sqrt((r/base)**2-1)
        half = .48*pi/n + tan(pressure)-pressure - (roll-atan(roll))
        flank.append((half,r))
    if root < base:
        flank.insert(0,(flank[0][0]+.07*pi/n,root))
    for tooth in range(n):
        a = tau*tooth/n
        yield a-pi/n,root
        for d,r in flank:
            yield a-d,r
        for d,r in reversed(flank):
            yield a+d,r


def build_wheel(n, group, metal):
    r = n*.08
    wheel = obj(group.name+str(n),(0,0,0),group)
    rim = r-.31
    c = brass if metal else maple
    points = list(tooth_profile(n,r))
    rows = []
    for h,inner in [(-.107,True),(-.107,False),(.107,False),(.107,True)]:
        rows.append([((rim if inner else rad)*cos(a),h,-(rim if inner else rad)*sin(a)) for a,rad in points])
    k = len(points)
    faces = [(j*k+i,j*k+(i+1)%k,(j+1)%4*k+(i+1)%k,(j+1)%4*k+i) for j in range(4) for i in range(k)]
    mesh(c,sum(rows,[]),faces,wheel,group.name+'Teeth'+str(n),.009)
    ring(gilt,(0,.107,0),rim+.042,.015,wheel,n=n*5)
    ring(ink if metal else wood,(0,.107,0),rim+.079,.009,wheel,n=n*5)
    spokes = {8:4, 16:6, 24:8}[n]
    for j in range(spokes):
        a = j*tau/spokes
        spoke = obj(f'{wheel.name}Spoke{j}',(0,0,0),wheel)
        spoke.rotation_euler.z = a
        width = .12 if n==8 else .18
        box(oak if metal else brass,((rim+.1)/2,0,0),(rim-.04,.166,width),.019,spoke)
        if n>8:
            box(gilt,((rim+.14)/2,.085,0),(rim-.21,.013,.034),.006,spoke)
            disc(ink,(rim+.04,.115,0),.029,.015,spoke,n=12)
            disc(gilt,(rim+.04,.126,0),.017,.012,spoke,n=12)
    disc(c,(0,.01,0),.213 if n==8 else .28,.23,wheel,b=.018)
    ring(gilt,(0,.12,0),.191 if n==8 else .25,.017,wheel)
    # A high-contrast pennant with an ivory keyline from hub to rim.
    for y,w,length,col in [(.137,.113,r-.16,ivory),(.151,.083,r-.21,red if metal else jade)]:
        end = length+.14
        pts = [(-w*.63,.115),(-w*.63,end-.17),(-w*1.24,end-.17),(0,end),
               (w*1.24,end-.17),(w*.63,end-.17),(w*.63,.115)]
        mesh(col,[(x,y+h,-z) for h in [-.009,.009] for x,z in pts],
             [tuple(range(7)),tuple(range(13,6,-1))]+
             [(i,i+7,(i+1)%7+7,(i+1)%7) for i in range(7)],wheel,smooth=False)


def gear_train():
    base = bench(5.95,4.04,'633621')
    for ix in range(-8,9):
        for iz in range(-5,6):
            x,z = ix*.32,iz*.32
            disc('351F19',(x,.002,z),.041,.004,base,n=12)
            disc('180E0F',(x,.005,z),.029,.004,base,n=12)
    for key,x,col in [('A',-1.22,red),('B',1.22,jade),('Middle',.48,ink)]:
        axle = obj('Axle'+key,(x,0,0))
        gear = obj('Gear'+key,(0,.19,0),axle)
        for n in ([8] if key=='Middle' else [8,16,24]):
            build_wheel(n,gear,key!='B')
        disc(ink,(0,.195,0),.107,.39,axle)
        disc(brass,(0,.372,0),.206,.064,axle,b=.019)
        disc(col,(0,.405,0),.172,.026,axle)
        ring(gilt,(0,.413,0),.17,.013,axle)
        if key!='Middle':
            letter(key,(0,.423,0),.268,ivory,axle)
        else:
            box(gilt,(0,.424,0),(.19,.01,.035),.005,axle)
    save('gear_train')


def cutout(c, points, z, thickness, parent):
    # Extrude a counterclockwise outline in the puppet's XY plane.
    n = len(points)
    verts = [(x,y,z+w*thickness/2) for w in (-1,1) for x,y in points]
    faces = [tuple(reversed(range(n))),tuple(range(n,2*n))]
    mesh(c,verts,faces+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],parent,bevel=min(.016,thickness*.35))


def build_cat():
    cat = obj('Cat',(0,.4,0))
    ball(oak,(0,.46,0),(.32,.48,.27),cat,36)
    ball(ivory,(0,.41,.12),(.236,.35,.171),cat)
    # A curled tail, carved paws and a red collar with a little bell.
    path = [(.18,.17,0),(.34,.134,0),(.47,.16,0),(.54,.24,0),(.57,.36,0),
            (.56,.49,0),(.58,.61,0),(.66,.69,0)]
    tube(oak,path,.081,cat,16)
    ball(ivory,path[-1],(.085,)*3,cat)
    disc(red,(0,.789,0),.271,.115,cat,b=.022)
    ball(brass,(0,.73,.27),(.072,)*3,cat)
    ball(maple,(0,1.135,0),(.468,.377,.3),cat,44)
    for s in [-1,1]:
        ball(maple,(s*.175,.091,.117),(.158,.102,.166),cat)
        for c,h,w,z,d in [(maple,1.63,.16,0,.25),('D56544',1.545,.084,.129,.014)]:
            a = .27*s
            cutout(c,[(a-w,1.297),(a+w,1.297),(.392*s,h)],z,d,cat)
        ball(ink,(s*.192,1.18,.272),(.043,.067,.029),cat)
        ball(ivory,(s*.192-.009,1.205,.299),(.012,)*3,cat,n=12)
        ball(ivory,(s*.07,1.058,.285),(.107,.072,.036),cat)
        for y in [1.025,1.08]:
            tube(wood,[(s*.21,y,.263),(s*.44,y+(y-1.056),.19)],.009,cat)
    ball('673023',(0,1.096,.32),(.049,.033,.022),cat)


def robot():
    bot = obj('Robot',(0,.4,0))
    box(oak,(0,.6,0),(.59,.56,.409),.051,bot)
    for s in [-1,1]:
        box(wood,(s*.17,.217,0),(.16,.34,.208),.022,bot)
        box(jade,(s*.17,.078,.041),(.271,.166,.33),.032,bot)
        box(maple,(s*.407,.55,0),(.161,.463,.24),.026,bot)
        disc(brass,(s*.407,.731,0),.124,.293,bot,'z')
        ball(jade,(s*.407,.29,0),(.133,)*3,bot)
        disc(brass,(s*.462,1.174,0),.094,.13,bot,'x')
        disc(ink,(s*.188,1.187,.235),.092,.057,bot,'z')
        disc(ivory,(s*.188,1.187,.271),.046,.036,bot,'z')
    box(jade,(0,.611,.211),(.406,.28,.047),.023,bot)
    for i,c in enumerate([red,gilt,ivory]):
        disc(c,((i-1)*.106,.613,.242),.037,.026,bot,'z')
    disc(ink,(0,.896,0),.142,.138,bot)
    box(maple,(0,1.168,0),(.853,.51,.46),.059,bot)
    box(wood,(0,1.028,.235),(.26,.045,.028),.011,bot)
    disc(brass,(0,1.481,0),.024,.142,bot)
    ball(red,(0,1.584,0),(.084,)*3,bot)


def pine():
    tree = obj('Pine',(0,.4,0))
    disc(wood,(0,.293,0),.117,.59,tree)
    for i,(y,r,c) in enumerate([(.28,.54,'105548'),(.64,.442,jade),(.977,.33,'499456')]):
        cutout(c,[(-r,y),(0,y+.69),(r,y)][::-1],i*.026,.319,tree)
        for s in [-1,1]:
            disc(brass if i==1 else red,(r*.46*s,y+.131,.171+i*.026),.054,.038,tree,'z',24)


def light_shadows():
    bench(6.04,3.9,oak,.44)
    frame = obj('ScreenFrame',(0,0,-1.16))
    screen = obj('Parchment',(0,1.655,0),frame)
    box('FFE7B5',(0,0,-.028),(5.59,3.19,.056),.012,screen)
    for s in [-1,1]:
        x = s*2.83
        box(wood,(x,1.683,-.057),(.139,3.362,.161),.027,frame)
        disc(brass,(x,.109,-.058),.147,.218,frame)
        for y in [.23,3.19]:
            disc(gilt,(x,y,.04),.042,.047,frame,'z')
    for y in [.096,3.268]:
        box(wood,(0,y,-.04),(5.86,.115,.139),.025,frame)
        box(brass,(0,y,.027),(5.72,.026,.015),.006,frame)
    pedestal = obj('Pedestal',(0,0,0))
    for y,h,r,c in [(.052,.103,.52,ink),(.115,.03,.49,brass),(.222,.196,.431,wood),
                    (.32,.043,.463,brass),(.369,.062,.515,oak)]:
        disc(c,(0,y,0),r,h,pedestal,n=64,b=.017)
    build_cat()
    robot()
    pine()
    # The lamp and rails share world coordinates, independent of the bench pivot.
    # Leave room for the .31 base at the centre and at full travel (x = ±1.78).
    def rail_z(x):
        return .84+.27*x*x

    rails = obj('LampRails',(0,0,0))
    for offset in [-.096,.096]:
        tube(brass,[(x,.032,rail_z(x)+offset) for x in (i/25 for i in range(-53,54))],.027,rails,12)
    for x in [-2.12,2.12]:
        disc(ink,(x,.052,rail_z(x)),.16,.106,rails)
        disc(brass,(x,.112,rail_z(x)),.113,.035,rails)
    stand = obj('LampStand',(-1.55,0,rail_z(-1.55)))
    for y,h,r,c in [(.099,.096,.31,ink),(.162,.046,.296,brass),(.206,.061,.231,jade),
                    (.266,.058,.159,brass),(.426,.329,.089,ink),(.606,.068,.12,brass)]:
        disc(c,(0,y,0),r,h,stand,b=.013)
    stem = obj('LampStem',(0,.585,0),stand)
    disc(gilt,(0,.5,0),.051,1,stem)
    head = obj('LampHead',(0,.88,0),stand)
    lathe(brass,(0,0,0),[(0,-.48),(.13,-.48),(.194,-.408),(.198,-.301),
          (.237,-.232),(.354,-.06),(.362,-.011),(.338,.002),(.226,-.145),(0,-.154)],head,64,axis='z')
    for z,r,c in [(-.432,.165,ink),(-.316,.201,ink),(-.26,.221,gilt),(-.023,.36,gilt)]:
        ring(c,(0,0,z),r,.017,head,'z')
    disc(jade,(0,0,-.512),.117,.134,head,'z')
    disc(brass,(0,0,-.598),.091,.045,head,'z')
    ball('FFF69B',(0,0,-.041),(.34,.34,.083),head,36,'Bulb')
    for s in [-1,1]:
        disc(ink,(s*.194,0,-.358),.077,.055,head,'x')
        disc(gilt,(s*.223,0,-.358),.046,.032,head,'x')
    save('light_shadows')


def compress(name):
    source = out/(name+'.glb')
    model = Path(__file__).resolve().parents[1]/'www/subjects/assets/models'/source.name
    subprocess.run(['gltf-transform','meshopt',source,model],check=True)

    def read_glb(path):
        data = path.read_bytes()
        end = 20+struct.unpack_from('<I',data,12)[0]
        return json.loads(data[20:end]),data[end:]

    # glTF Transform replaces the generator string. Keep both tool versions.
    header, binary = read_glb(model)
    header['asset']['generator'] = read_glb(source)[0]['asset']['generator']+' + '+header['asset']['generator']
    chunk = json.dumps(header,separators=(',',':')).encode()
    chunk += b' '*(-len(chunk)%4)
    model.write_bytes(struct.pack('<4sIII4s',b'glTF',2,20+len(chunk)+len(binary),len(chunk),b'JSON')+chunk+binary)


if __name__ == '__main__':
    for exhibit in [magnet_field,gear_train,light_shadows]:
        exhibit()
        compress(exhibit.__name__)
