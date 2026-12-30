"""Build Wave 4 with Blender 4.2 and gltf-transform on PATH.

blender -b -t 4 --python-exit-code 1 -P scripts/wave4_workshops.py
Viewer coordinates are Y-up. All animated parts have local, unscaled pivots.
"""
import random
import sys
from math import atan2, cos, pi, sin, tau
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from science_models import ball, box, disc, grid, lathe, material, obj, ring, save, tube, wood
from physics_workshops import bench, brass, compress, gilt, ink, ivory, jade, letter, maple, oak, red, steel


def arc(x, y, z, r, start, end, steps=24):
    return [(x+r*cos(a), y+r*sin(a), z) for a in
            (start+(end-start)*i/steps for i in range(steps+1))]


def sheave(parent, name, x, upper):
    mount = obj(name, (x,0,0), parent)
    wheel = obj(name+'Wheel', (0,0,0), mount)
    # Turned brass flanges straddle the rope centreline at radius .38.
    lathe(brass,(0,0,0),[(0,-.085),(.386,-.085),(.395,-.071),(.394,-.052),
          (.349,-.027),(.349,.027),(.394,.052),(.395,.071),(.386,.085),(0,.085)],wheel,64,axis='z')
    disc(ink,(0,0,.086),.331,.01,wheel,'z')
    disc('117571' if upper else 'AC3826',(0,0,.094),.297,.012,wheel,'z')
    for r in [.30,.361]:
        ring(gilt,(0,0,.094),r,.013,wheel,'z')
    for j in range(6):
        a = j*tau/6
        spoke = obj(name+'Spoke'+str(j),(0,0,0),wheel)
        spoke.rotation_euler.y = -a
        box(ivory if j==0 else brass,(0,.188,.105),(.066,.218,.025),.011,spoke)
    disc(ivory,(0,.238,.121),.062,.021,wheel,'z',24)
    disc(red,(0,.238,.136),.04,.015,wheel,'z',24)
    disc(brass,(0,0,0),.108,.285,mount,'z')
    disc(ink,(0,0,.149),.073,.035,mount,'z',8)
    disc(gilt,(0,0,.17),.035,.018,mount,'z',12)
    if upper:
        box(brass,(0,.35,-.126),(.129,.71,.068),.021,mount)
        box(ink,(0,.671,-.04),(.265,.114,.39),.023,mount)
        box(brass,(0,.769,-.04),(.25,.30,.394),.019,mount)
        disc(gilt,(0,.773,.169),.063,.025,mount,'z',8)
    else:
        box(brass,(0,-.218,-.123),(.132,.516,.069),.019,mount)


def spring_balance():
    gauge = obj('ForceGauge',(.26,3.1,.12))
    ring(brass,(0,-.051,0),.062,.022,gauge,'z')
    for y in [-.143,-.702]:
        disc(brass,(0,y,0),.178,.081,gauge,b=.015)
        ring(gilt,(0,y,0),.178,.012,gauge)
    # A cutaway brass tube exposes the graduated ivory strip and steel coil.
    for r,colour,inside in [(.155,brass,False),(.151,ink,True)]:
        grid(colour,[[(r*cos(i*pi/24),y,-r*sin(i*pi/24)) for i in range(25)]
                     for y in [-.68,-.17]],gauge,loop=False,reverse=inside)
    for s in [-1,1]:
        disc(gilt,(s*.154,-.424,0),.016,.534,gauge,n=16)
    box(ivory,(.107,-.424,.057),(.095,.51,.027),.008,gauge)
    for i in range(13):
        box(ink,(.113,-.34-i*.025,.073),(.076 if i%3==0 else .038,.009,.007),0,gauge)
    spring = obj('CoilSpring',(-.039,-.18,0),gauge)
    tube(steel,[(.079*cos(i*tau/16),-i/96,.079*sin(i*tau/16)) for i in range(97)],.014,spring)
    slider = obj('Indicator',(0,-.64,0),gauge)
    disc(red,(0,0,0),.144,.048,slider)
    box(red,(.122,0,.112),(.14,.038,.037),.008,slider)
    disc(steel,(0,-.152,0),.043,.304,slider)
    disc(brass,(0,-.278,0),.075,.084,slider)
    handle = obj('PullHandle',(0,-.466,0),slider)
    ring(brass,(0,0,0),.188,.046,handle,'z')
    tube('C64023',arc(0,0,0,.188,1.15*pi,1.85*pi),.052,handle,16)


def pulley_system():
    bench(6.45,1.95,'174542')
    frame = obj('Gantry',(0,0,0))
    for s in [-1,1]:
        x = 2.68*s
        box(wood,(x,1.975,-.07),(.245,3.95,.265),.038,frame)
        box(oak,(x,1.962,.066),(.145,3.5,.025),.012,frame)
        for h,w,c in [(.075,.53,ink),(.16,.46,brass),(.231,.362,wood),(.304,.33,gilt),
                      (3.545,.34,brass),(3.623,.384,ink),(4.09,.34,brass)]:
            box(c,(x,h,-.07),(w,.086,w+.104),.019,frame)
        box(wood,(x,.04,0),(.65,.096,1.44),.022,frame)
        for sign in [-1,1]:
            tube(brass,[(x,.077,.64*sign),(x,.672,-.06)],.046,frame)
            disc(gilt,(x,.091,.64*sign),.081,.061,frame,n=8)
        tube(brass,[(x,3.156,-.071),(s*1.965,3.923,-.071)],.081,frame)
        disc(brass,(x,3.156,.082),.112,.064,frame,'z')
        disc(ink,(x,3.156,.121),.056,.026,frame,'z',6)
        disc(brass,(x,3.954,.173),.112,.05,frame,'z')
        disc(ink,(x,3.954,.211),.071,.03,frame,'z',6)
    box(wood,(0,3.952,0),(5.88,.292,.324),.036,frame)
    for y in [3.86,4.045]:
        box(brass,(0,y,.16),(5.83,.021,.02),.006,frame)
    # Anchor, running blocks and cargo share the same z plane.
    anchor = obj('RopeAnchor',(-1.64,3.55,.12))
    disc(ink,(0,.271,0),.139,.076,anchor)
    disc(brass,(0,.205,0),.072,.129,anchor)
    ring(brass,(0,.089,0),.096,.032,anchor,'z')
    top = obj('TopBlock',(0,3.18,.12))
    bottom = obj('RunningBlock',(-.5,1.54,.12))
    sheave(top,'UpperA',-.5,True)
    sheave(top,'UpperB',1.02,True)
    sheave(bottom,'LowerA',-.76,False)
    sheave(bottom,'LowerB',.76,False)
    bar = obj('Yoke',(0,-.422,-.077),bottom)
    box(brass,(0,0,0),(1.685,.099,.195),.023,bar)
    box(ink,(0,0,.1),(1.53,.045,.012),.005,bar)
    hook = obj('CargoHook',(0,0,0),bottom)
    hook.rotation_euler.z = pi/2
    disc(gilt,(0,-.438,0),.082,.078,hook)
    tube(brass,[(0,-.44,0),(0,-.487,0)]+arc(0,-.57,0,.085,pi/2,1.99*pi),.031,hook)
    crate = obj('CargoCrate',(-.5,.402,.12))
    box(wood,(0,0,0),(1.373,.688,.887),.037,crate)
    for i in range(5):
        x = (i-2)*.269
        for s in [-1,1]:
            box(maple if i%2 else oak,(x,0,s*.445),(.262,.661,.051),.011,crate)
    for s in [-1,1]:
        box(oak,(0,s*.31,0),(1.415,.118,.959),.017,crate)
        box(ink,(s*.483,0,0),(.131,.767,.986),.017,crate)
        box(brass,(s*.483,0,0),(.071,.779,.995),.012,crate)
        for y in [-.285,.285]:
            disc(gilt,(s*.483,y,.507),.04,.021,crate,'z',16)
    box(brass,(0,0,.472),(.754,.32,.029),.014,crate)
    disc(brass,(0,.393,0),.139,.053,crate)
    ring(ink,(0,.499,0),.101,.034,crate,'z')
    spring_balance()
    save('pulley_system')


def sound_waves():
    bench(6.42,4.39,'153642')
    box_group = obj('Soundbox',(0,0,0))
    for y,h,w,d,c in [(.063,.093,4.4,2.77,ink),(.126,.068,4.47,2.82,brass),
                      (.286,.286,4.44,2.79,wood),(.415,.051,4.47,2.82,gilt),
                      (.444,.036,4.49,2.84,wood)]:
        box(c,(-.77,y,.54),(w,h,d),min(.046,h*.35),box_group)
    # Soundboard quads radiate from the lip of the sound hole to the rim.
    cx, cz = -1.28, .54
    angles = [tau*i/96 for i in range(96)]
    angles += [atan2(z-cz,x-cx)%tau for z in [-.86,1.94] for x in [-2.995,1.455]]
    lip, rim = [], []
    for a in sorted(angles):
        dx,dz = cos(a),sin(a)
        r = min((1.455-cx if dx>0 else -2.995-cx)/dx if dx else 10,1.4/abs(dz) if dz else 10)
        lip.append((cx+.421*dx,.513,cz+.421*dz))
        rim.append((cx+r*dx,.513,cz+r*dz))
    grid(maple,[lip,rim,[(x,.448,z) for x,y,z in rim]],box_group,smooth=False)
    disc('160F15',(cx,.465,cz),.44,.013,box_group)
    for c,r,w in [(wood,.42,.04),(ivory,.453,.014),(ink,.5,.042),(brass,.548,.014),(wood,.589,.01)]:
        ring(c,(cx,.506,cz),r,w,box_group)
    for j in range(32):
        a = tau*j/32
        disc(gilt,(cx+.5*cos(a),.548,cz+.5*sin(a)),.025,.008,box_group,n=8)
    for x in [-2.91,1.374]:
        box(oak,(x,.518,.54),(.035,.014,2.663),.003,box_group)
    for z in [-.78,1.86]:
        box(oak,(-.77,.518,z),(4.32,.014,.035),.003,box_group)
    for x,a in [(-2.36,0),(.16,atan2(.56,.60))]:
        bridge = obj('SlantedBridge' if a else 'Nut',(x,.51,.54),box_group)
        bridge.rotation_euler.z = a
        length = 2.18/cos(a)
        box(wood,(0,.073,0),(.137,.164,length),.021,bridge)
        box(ivory,(0,.164,0),(.061,.04,length-.02),.012,bridge)
    for i,(note,c) in enumerate(zip(['C4','E4','G4','C5'],[red,'155394',jade,'6F327F'])):
        z = 1.44-i*.6
        end = 1-i*.56
        peg = obj('Peg'+str(i+1),(-2.685,.51,z),box_group)
        for y,r,h,m in [(.023,.142,.043,wood),(.074,.101,.091,brass),(.146,.067,.103,gilt),
                        (.22,.124,.057,brass),(.253,.081,.023,c)]:
            disc(m,(0,y,0),r,h,peg,n=32,b=.012)
        tube(steel,[(-2.685,.677,z),(-2.36,.711,z)],.015,box_group)
        tube(steel,[(end,.711,z),(end+.236,.612,z)],.015,box_group)
        disc(brass,(end+.236,.559,z),.079,.119,box_group)
        disc(ink,(end+.236,.622,z),.049,.015,box_group,'y',8)
        # Inlaid note names directly on the soundboard.
        key = obj('Key'+str(i+1),(end-.383,.519,z+.176),box_group)
        box(c,(0,0,0),(.385,.017,.224),.008,key)
        letter(note,(0,.014,0),.19,ivory,key)
    fork = obj('TuningFork',(2.228,0,.826))
    for y,h,w,d,c in [(.059,.096,1.163,1.886,brass),(.249,.315,1.131,1.83,wood),(.434,.057,1.164,1.88,maple)]:
        box(c,(0,y,0),(w,h,d),min(h*.35,.05),fork)
    box(ink,(0,.246,.912),(.715,.101,.037),.017,fork)
    for y,r,h,c in [(.485,.32,.05,ink),(.531,.278,.065,brass),(.606,.157,.11,gilt),
                    (.765,.081,.304,brass),(.886,.126,.054,ink)]:
        disc(c,(0,y,0),r,h,fork,b=.012)
    tube(brass,arc(0,1.158,0,.237,pi,tau),.088,fork,20)
    for s in [-1,1]:
        tine = obj('TineL' if s<0 else 'TineR',(s*.237,1.158,0),fork)
        box(brass,(0,.594,0),(.173,1.202,.189),.035,tine)
        box(gilt,(0,.604,.093),(.073,1.04,.017),.008,tine)
        box(ink,(0,1.072,0),(.177,.063,.194),.006,tine)
    letter('A4',(0,.47,.63),.32,ink,fork)
    save('sound_waves')


def terrarium():
    glass = material('ABEBFF',0,.08,.2)
    glass.name = 'BorosilicateGlass'
    tank = obj('Terrarium',(-.23,0,0))
    box(ink,(0,.061,0),(4.67,.117,1.99),.038,tank)
    box(brass,(0,.123,0),(4.61,.054,1.976),.021,tank)
    for side in [-1,1]:
        box('ABEBFF',(0,.904,side*.938),(4.49,1.53,.044),.018,tank)
        box('ABEBFF',(side*2.244,.904,0),(.043,1.53,1.887),.016,tank)
        for z in [-.933,.933]:
            disc('B2D3CE',(side*2.247,.913,z),.035,1.54,tank,n=16)
            disc(brass,(side*2.247,1.667,z),.05,.083,tank,n=16)
        box('95BEBB',(0,1.661,side*.938),(4.456,.036,.046),.015,tank)
        box('95BEBB',(side*2.244,1.661,0),(.041,.036,1.88),.014,tank)
    # The undulating border between soil layers is continuous across the cut.
    def edge(i):
        return .933+.053*sin(i*.45)+.041*cos(i*.67)+.018*sin(i*2.71)
    for name,colour,lower,upper in [('Subsoil','985831',lambda i:.23,edge),
                                    ('Topsoil','52311F',edge,lambda i:1.508)]:
        layer = obj(name,(0,0,0),tank)
        rows = []
        for i in range(65):
            x = (i-32)*.069
            rows.append([(x,y,z) for z,y in [(-.914,lower(i)),(-.914,upper(i)),(.65,upper(i)),(.65,lower(i))]])
        grid(colour,rows,layer,smooth=False)
        for s in [-1,1]:
            box(colour,(s*2.206,(upper(0 if s<0 else 64)+lower(0 if s<0 else 64))/2,-.132),
                (.02,upper(0 if s<0 else 64)-lower(0 if s<0 else 64),1.561),.004,layer)
    box('482E24',(0,.219,0),(4.43,.137,1.808),.016,tank)
    for i in range(47):
        x = -2.169+i*.094
        r = random.uniform(.052,.111)
        ball(random.choice(['D1AB75','C8814C','AC947B','8A6452','68544A']),
             (x,.23+random.uniform(-.03,.044),.79+.061*(i%2)),(r,r*.83,.066),tank,12,angle=i)
    for i in range(225):
        x,y = random.uniform(-2.171,2.171),random.uniform(.33,1.50)
        r = random.uniform(.009,.041)
        c = random.choice(['43251A','754329','BC8050','613621'])
        ball(c,(x,y,.65),(r,.54*r,.011),tank,8,angle=i)
    for i in range(245):
        r = random.uniform(.021,.091)
        ball(random.choice(['43251A','754329','986142','613621']),
             (random.uniform(-2.13,2.13),1.492,random.uniform(-.86,.628)),(r,r*.67,r),tank,10)
    # Each half closes on the centre seam. A pale hilum catches the light.
    seed = obj('Bean',(-.23,1.222,.783))
    for s in [-1,1]:
        coat = obj('CoatL' if s<0 else 'CoatR',(0,0,0),seed)
        rows = []
        for j in range(21):
            a = pi*j/40
            row = []
            for i in range(36):
                b = tau*i/36
                row.append((s*(.301*sin(a)-.003),.19*cos(a)*cos(b)+.057*sin(a)**2,.121*cos(a)*sin(b)))
            rows.append(row)
        grid('D47428',rows,coat,reverse=s<0)
        disc('FFE18E',(0,0,0),.118,.012,coat,'x')
    ball('FFF3BD',(.079,-.036,.117),(.059,.029,.012),seed,n=16)


def sun_lamp():
    stand = obj('LampArm',(-2.889,0,-.29))
    for y,r,h,c in [(.064,.316,.124,ink),(.14,.284,.047,brass),(.229,.167,.147,jade),(.342,.111,.091,brass)]:
        disc(c,(0,y,0),r,h,stand,b=.014)
    path = [(0,.352,0)]+arc(.436,3.75,0,.436,pi,pi/2)+[(2.73,4.186,0)]
    tube(brass,path,.069,stand,18)
    for h in [.48,1.1,3.49]:
        disc(ink,(0,h,0),.094,.093,stand)
        ring(gilt,(0,h,0),.093,.011,stand)
    lamp = obj('SunLamp',(-.159,3.727,-.29))
    disc(brass,(0,.376,0),.099,.276,lamp)
    ball(gilt,(0,.45,0),(.118,)*3,lamp)
    lathe(jade,(0,0,0),[(.663,0),(.652,.062),(.463,.19),(.287,.284),(.158,.309),(0,.313)],lamp,72)
    for r,y in [(.127,.313),(.26,.284),(.612,.097),(.657,.033)]:
        ring(brass,(0,y,0),r,.028,lamp)
    ball('FFD369',(0,-.018,0),(.628,.137,.628),lamp,48,'SunBulb')


def watering_can():
    can = obj('WateringCan',(2.33,2.712,-.006))
    lathe(jade,(0,0,0),[(0,-.426),(.399,-.426),(.443,-.374),(.413,.196),
          (.379,.302),(.313,.342),(.294,.353),(.279,.33),(.306,.251),(.36,.016),(0,-.018)],can,64)
    for y,r in [(-.387,.433),(-.289,.438),(.201,.411),(.336,.312)]:
        ring(brass,(0,y,0),r,.023,can)
    disc('225D78',(0,.18,0),.333,.012,can)
    tube(brass,arc(.361,-.027,0,.356,-pi/2,pi/2),.053,can,16)
    tube(jade,arc(0,.241,0,.358,0,pi),.055,can,16)
    tube(jade,[(-.34,-.224,0),(-.622,-.017,0),(-.968,.36,0)],[.15,.099,.073],can,20)
    rose = obj('ShowerRose',(-1.008,.395,0),can)
    rose.rotation_euler.y = -.981
    lathe(brass,(0,0,0),[(0,-.162),(.082,-.162),(.181,-.046),(.2,.016),(0,.016)],rose)
    for j in range(8):
        a = j*tau/8
        disc(ink,(.128*cos(a),.017,.128*sin(a)),.021,.005,rose,n=10)
    # An enamel flower on the belly of the can.
    for j in range(6):
        a = j*pi/3
        ball(ivory,(.133*cos(a),.133*sin(a)-.034,.405),(.091,.048,.027),can,16,angle=a)
    ball(gilt,(0,-.034,.435),(.077,.077,.036),can,20)


def seed_sprout():
    bench(6.81,2.45,oak)
    terrarium()
    sun_lamp()
    watering_can()
    save('seed_sprout')


if __name__ == '__main__':
    for exhibit in [pulley_system, sound_waves, seed_sprout]:
        exhibit()
        compress(exhibit.__name__)
