"""Blender 4.2 • Science Halls bench instruments, in viewer Y-up coordinates.

blender -b -t 4 --python-exit-code 1 -P scripts/wave5_workshops.py
Requires gltf-transform on PATH. Keep moving parts on unscaled parent pivots.
"""
import sys
from math import cos, pi, radians, sin, tau
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from science_models import ball, box, disc, grid, lathe, material, mesh, obj, ring, save, tube, wood
from physics_workshops import bench, brass, compress, gilt, ink, ivory, jade, letter, maple, oak, red, steel
from wave4_workshops import arc


def front(parent, text, pos, size, colour=ink):
    face = obj(parent.name+'Mark'+text, pos, parent)
    face.rotation_euler.x = pi/2
    letter(text, (0,0,0), size, colour, face)


def bolt(parent, x, y, z, r=.06):
    disc(gilt,(x,y,z),r,.031,parent,'z',24)
    box(ink,(x,y,z+.016),(1.16*r,.017,.007),0,parent)


def protractor():
    dial = obj('Protractor',(-2.45,.34,.862))
    # An annular sector, with a thin brass bezel around an enamel dial.
    for c,inner,outer,z in [(brass,1.03,1.69,0),(ivory,1.079,1.641,.039)]:
        rows = [arc(0,0,z+h,r,0,pi/3,60) for r,h in
                [(inner,-.035),(outer,-.035),(outer,.035),(inner,.035),(inner,-.035)]]
        grid(c,rows,dial,loop=False,smooth=False)
        for j in [0,-1]:
            mesh(c,[row[j] for row in rows[:-1]],[(0,1,2,3) if j==0 else (3,2,1,0)],dial,smooth=False)
    for deg in range(0,61,2):
        a = radians(deg)
        tube(ink,[(r*cos(a),r*sin(a),.078) for r in [1.585,1.439 if deg%10==0 else 1.52]],
             .013 if deg%10==0 else .008,dial,8)
        if deg%10==0 and 0<deg<60:
            front(dial,str(deg),(1.257*cos(a),1.257*sin(a),.079),.18)
    for angle in [2,58]:
        a = radians(angle)
        bolt(dial,1.264*cos(a),1.264*sin(a),.08,.046)
    for x in [1.121,1.582]:
        disc(brass,(x,-.17,0),.046,.34,dial,n=20)
        disc(ink,(x,-.295,0),.098,.09,dial,n=24)


def scale(block):
    gauge = obj('SpringScale',(.477,.293,0),block)
    hook = obj('ScaleHook',(0,0,0),gauge)
    hook.rotation_euler.x = pi/2
    tube(steel,arc(.055,0,0,.093,.4*pi,2*pi)+[(.32,0,0)],.025,hook,14)
    body = obj('ScaleBody',(.27,0,0),gauge)
    for x in [.035,.909]:
        disc(brass,(x,0,0),.207,.087,body,'x',b=.015)
        ring(gilt,(x,0,0),.204,.014,body,'x')
    for r,c,inward in [(.188,brass,False),(.179,ink,True)]:
        grid(c,[[(x,r*cos(a*pi/32),-r*sin(a*pi/32)) for a in range(33)]
                for x in [.048,.895]],body,loop=False,reverse=not inward)
    for s in [-1,1]:
        disc(gilt,(.466,s*.185,0),.017,.865,body,'x',16)
    box(ivory,(.48,-.128,.053),(.812,.116,.032),.008,body)
    for j in range(11):
        box(ink,(.199+.049*j,-.113,.073),(.012,.081 if j%5==0 else .044,.014),0,body)
    coil = obj('ScaleSpring',(.866,.039,0),body)
    tube(steel,[(-i/128,.094*cos(i*pi/8),.094*sin(i*pi/8)) for i in range(129)],.017,coil)
    index = obj('ScaleIndex',(.38,0,0),body)
    disc(red,(0,0,0),.158,.058,index,'x')
    box(red,(0,-.105,.119),(.045,.202,.042),.009,index)
    pin = obj('ScalePin',(0,0,0),index)
    disc(steel,(-.5,0,0),.043,1,pin,'x',24)
    disc(ink,(.997,0,0),.071,.161,body,'x')
    ring(brass,(1.196,0,0),.151,.041,body,'z')
    tube(red,arc(1.196,0,0,.151,-pi/3,pi/3),.049,body,14)


def inclined_plane():
    base = bench(6.17,2.49,'174444')
    for z in [-.385,.385]:
        box(ink,(1.39,.017,z),(2.656,.032,.155),.014,base)
        box(brass,(1.39,.045,z),(2.597,.052,.072),.018,base)
    for z in [-.741,.741]:
        box(wood,(-2.45,.142,z),(.539,.261,.275),.042,base)
        box(brass,(-2.45,.272,z),(.362,.243,.161),.031,base)
        disc(brass,(-2.45,.34,z),.194,.182,base,'z')
    hinge = obj('BrassHinge',(-2.45,.34,0))
    disc(brass,(0,0,0),.121,1.863,hinge,'z')
    protractor()
    arm = obj('Ramp',(-2.45,.34,0))
    box(wood,(2.45,0,0),(4.96,.253,1.4),.043,arm)
    box(oak,(2.45,.132,0),(4.975,.094,1.427),.024,arm)
    deck = obj('RampSurface',(2.45,.198,0),arm)
    box(maple,(0,0,0),(4.885,.041,1.283),.016,deck)
    for s in [-1,1]:
        box(brass,(2.45,.197,s*.677),(4.96,.079,.083),.022,arm)
        box(gilt,(2.45,-.049,s*.7),(4.871,.031,.018),.006,arm)
        for j in range(10):
            disc(gilt,(.24+j*.49,.031,s*.702),.032,.016,arm,'z',16)
    box(ink,(.098,.327,0),(.168,.301,1.409),.034,arm)
    box(red,(.187,.341,0),(.058,.207,1.26),.022,arm)
    # The red pointer is coaxial with the hinge and travels over the marks.
    tube(brass,[(0,0,.986),(1.103,0,.986)],.035,arm)
    tube(red,[(1.051,0,.986),(1.623,0,.986)],[.064,.009],arm,16)
    disc(brass,(0,0,.981),.165,.126,arm,'z')
    disc(jade,(0,0,1.053),.116,.026,arm,'z')
    bolt(arm,0,0,1.075)
    grip = obj('RampGrip',(4.815,0,0),arm)
    disc(brass,(0,0,0),.134,1.877,grip,'z')
    for s in [-1,1]:
        disc(red,(0,0,s*.959),.215,.229,grip,'z',b=.033)
        ring(gilt,(0,0,s*1.061),.172,.018,grip,'z')
        bolt(grip,0,0,s*1.082,.094)
    # Paired telescoping legs slide along the grooves as the ramp pivots.
    foot = obj('SlidingFoot',(1.72,0,0))
    box(wood,(0,.127,0),(.505,.131,1.244),.034,foot)
    legs = obj('Legs',(0,.167,0),foot)
    for z in [-.385,.385]:
        for r,y,h,c in [(.164,.213,.082,ink),(.131,.272,.068,brass)]:
            disc(c,(0,y,z),r,h,foot,b=.012)
        for r,y,h,c in [(.089,.235,.47,jade),(.098,.46,.047,brass),(.055,.728,.55,gilt)]:
            disc(c,(0,y,z),r,h,legs,n=32)
    block = obj('WeightedBlock',(4.106,.222,0),arm)
    box(maple,(0,.263,0),(.922,.504,.949),.051,block)
    for x in [-.311,.311]:
        box(ink,(x,.268,0),(.11,.536,.976),.023,block)
        box(brass,(x,.268,0),(.061,.544,.986),.014,block)
        bolt(block,x,.282,.498,.039)
    box(jade,(0,.268,.477),(.485,.277,.041),.02,block)
    front(block,'1 kg',(0,.263,.5),.182,ivory)
    lathe(brass,(0,.511,0),[(0,0),(.251,0),(.251,.04),(.213,.08),(.213,.203),
          (.185,.224),(.09,.224),(.09,.29),(.122,.301),(.122,.345),(0,.345)],block)
    for y in [.603,.677]:
        ring(jade,(0,y,0),.211,.013,block)
    ring(brass,(.519,.293,0),.093,.031,block,'z')
    scale(block)
    save('inclined_plane')


def glass_tank():
    tank = obj('WaterTank',(-1.176,0,0))
    for y,h,w,d,c in [(.064,.126,3.606,2.047,ink),(.146,.05,3.543,1.98,brass),(.18,.04,3.43,1.843,'B1E2DE')]:
        box(c,(0,y,0),(w,h,d),h*.28,tank)
    material('BEFAFF',.09,.094,.115).name = 'TankGlass'
    for s in [-1,1]:
        box('BEFAFF',(0,1.823,s*.828),(3.211,3.245,.056),.012,tank)
        box('BEFAFF',(s*1.628,1.823,0),(.056,3.245,1.709),.012,tank)
        for y in [.231,3.432]:
            box('78BCBE',(0,y,s*.832),(3.295,.047,.065),.019,tank)
            box('78BCBE',(s*1.628,y,0),(.062,.047,1.696),.019,tank)
        for z in [-.83,.83]:
            disc('9BD5D9',(s*1.628,1.814,z),.042,3.254,tank,n=16)
            for y,h,r in [(.307,.228,.082),(.453,.052,.067),(3.403,.131,.073)]:
                disc(brass,(s*1.628,y,z),r,h,tank,n=24,b=.014)
            ring(gilt,(s*1.628,3.466,z),.057,.012,tank,n=24)
    # Interior 16 x 8 cm, one viewer unit = 5 cm, zero at y=.20.
    gauge = obj('Graduations',(0,.2,.865),tank)
    for s in [-1,1]:
        box('E1F4ED',(1.306*s,1.622,0),(.494,3.15,.011),.005,gauge)
    for i in range(1,39):
        y = 50*i/640
        w = .147 if i%5==0 else .077
        box(ink,(-1.065-w/2,y,.012),(w,.014,.009),0,gauge)
        if not i%5:
            front(gauge,str(i*50),(-1.385,y,.022),.133)
    for i in range(1,31):
        y = i/10
        w = .16 if i%2==0 else .069
        box(ink,(1.063+w/2,y,.012),(w,.014,.009),0,gauge)
        if i%4==0:
            front(gauge,str(i//2),(1.385,y,.022),.164)
    front(gauge,'mL',(-1.298,3.047,.022),.19)
    front(gauge,'cm',(1.292,3.047,.022),.19)
    water = obj('TankWater',(0,.2,0),tank)
    material('138FD6',.04,.12,.32)
    # Open top. The viewer supplies the moving wave mesh at the meniscus.
    grid('138FD6',[[(x,y,z) for x,z in [(-1.6,-.8),(-1.6,.8),(1.6,.8),(1.6,-.8)]]
                   for y in [0,1]],water,smooth=False)


def duck(parent):
    yellow = 'FFB708'
    material(yellow,.03,.28)
    ball(yellow,(0,-.024,0),(.431,.293,.351),parent,36,'DuckBody')
    ball(yellow,(.316,.058,0),(.199,.118,.149),parent,24,angle=.71)
    ball(yellow,(-.162,.305,0),(.249,.249,.251),parent,32)
    for s in [-1,1]:
        ball('EF8B03',(.059,-.007,s*.291),(.241,.139,.093),parent,24,angle=.21)
        ball(ivory,(-.298,.353,s*.188),(.073,.077,.042),parent,20)
        ball('100E16',(-.324,.353,s*.21),(.05,.056,.033),parent,20)
        ball('FFFFFF',(-.339,.375,s*.237),(.016,)*3,parent,12)
    for y,h,c in [(.221,.045,'DF4815'),(.249,.017,'942E17'),(.276,.055,'FF6621')]:
        ball(c,(-.415,y,0),(.146,h,.166),parent,24,angle=.08)


def clay_boat(parent, colour):
    hull = obj('ClayBoat',(0,0,0),parent)
    rows = []
    # Pinch both ends of the clay up into a prow and stern. Widen the
    # midsection to preserve the area of the equivalent elliptical sections.
    for r,h in [(0,-.258),(.68,-.258),(.78,-.226),(.958,.131),(1,.204),
                (.996,.243),(.967,.259),(.899,.249),(.879,.215),(.707,-.107),(.625,-.15),(0,-.15)]:
        row = []
        for i in range(64):
            a = tau*i/64
            row.append((.67*r*cos(a),h+.221*r**4*cos(a)**4,-.544*r*sin(a)*(1-.65*cos(a)**4)))
        rows.append(row)
    grid(colour,rows,hull)
    tube('F7906E',rows[6]+[rows[6][0]],.014,hull)
    box(colour,(0,.206,0),(.139,.072,.98),.028,hull)
    for s in [-1,1]:
        tube('F7906E',[(s*.052,.237,z) for z in [-.42,.42]],.009,hull)


def buoyancy_tank():
    bench(6.47,2.729,'2E5655')
    glass_tank()
    tray = obj('SpecimenTray',(1.888,0,0))
    for x in [-1.206,1.206]:
        for z in [-.63,.63]:
            disc(brass,(x,1.316,z),.043,2.623,tray,n=24)
            for y in [.117,1.267,2.417,2.634]:
                disc(gilt,(x,y,z),.081,.109,tray,n=20,b=.019)
            ball(brass,(x,2.711,z),(.081,)*3,tray,16)
    for y in [.206,1.356,2.506]:
        box(wood,(0,y-.081,0),(2.557,.133,1.453),.036,tray)
        box(brass,(0,y-.028,0),(2.57,.023,1.458),.008,tray)
        box(oak,(0,y-.01,0),(2.549,.02,1.414),.009,tray)
        for x in [-.619,.548]:
            disc(ink,(x,y+.01,0),.537,.028,tray)
            ring(gilt,(x,y+.021,0),.519,.014,tray)
    for key,index,half in [('wood',0,.434),('iron',1,.309),('ice',2,.431),
                           ('duck',3,.317),('clay_ball',4,.36),('clay_boat',5,.258)]:
        x = 1.269 if index%2==0 else 2.436
        sample = obj('Obj_'+key,(x,.23+1.15*(2-index//2)+half,0))
        if key=='wood':
            box(maple,(0,0,0),(.868,)*3,.066,sample)
            for s in [-1,1]:
                for r in [.227,.29]:
                    ring(oak,(0,0,s*.432),r,.013,sample,'z',36)
                disc(oak,(0,0,s*.433),.085,.016,sample,'z',28)
        elif key=='iron':
            material('566379',.87,.295)
            box('566379',(0,0,0),(.618,)*3,.047,sample)
            for s in [-1,1]:
                for x in [-.205,.205]:
                    for y in [-.205,.205]:
                        disc(steel,(x,y,s*.312),.031,.016,sample,'z',12)
            front(sample,'Fe',(0,0,.311),.238,ivory)
        elif key=='ice':
            material('64C9F1',.08,.114,.78).name = 'FrostedIce'
            box('64C9F1',(0,0,0),(.862,)*3,.118,sample)
            for i in range(17):
                r = .017+.026*(i%3)/2
                ball('E1FAFF',(.278*sin(i*7),.294*cos(i*16),.266*sin(i)),(r,)*3,sample,12)
        elif key=='duck':
            duck(sample)
        elif key=='clay_ball':
            material('DA4C33',0,.72)
            ball('DA4C33',(0,0,0),(.36,)*3,sample,48,'ClayBall')
        else:
            clay_boat(sample,'DA4C33')
    save('buoyancy_tank')


def flashlight():
    lamp = obj('BenchLamp',(-2.79,0,-.36))
    lamp.rotation_euler.z = radians(-20)
    for y,h,r,c in [(.103,.118,.393,ink),(.173,.052,.385,brass),(.245,.105,.274,jade),
                    (.353,.119,.124,brass),(.551,.298,.077,gilt),(.739,.133,.137,ink)]:
        disc(c,(0,y,0),r,h,lamp,b=.017)
    lathe(brass,(0,1.09,0),[(0,-.571),(.249,-.571),(.275,-.527),(.275,.188),(.3,.24),
          (.416,.419),(.428,.535),(.392,.564),(.354,.562),(.289,.349),(0,.311)],lamp,64,axis='x')
    disc(jade,(-.149,1.09,0),.282,.477,lamp,'x',b=.014)
    for x in [-.47,-.385,.092,.204,.451,.529]:
        ring(gilt,(x,1.09,0),.283 if x<.38 else .426,.019,lamp,'x')
    for j in range(12):
        a = j*tau/12
        disc('155551',(-.152,1.09+.273*cos(a),.273*sin(a)),.016,.4,lamp,'x',12)
    disc(ink,(-.573,1.09,0),.177,.082,lamp,'x')
    disc(red,(-.626,1.09,0),.131,.065,lamp,'x',b=.013)
    ball('FFF6BF',(.534,1.09,0),(.087,.365,.365),lamp,40,'TorchWindow')
    disc(brass,(-.126,1.381,0),.091,.083,lamp)
    disc(red,(-.126,1.445,0),.076,.057,lamp,b=.015)


def optical_prism():
    base = bench(7.334,4.72,'183D46')
    material('85E1FF',.09,.062,.31).name = 'Crystal'
    # The torch travels on a radial rail pointing at the prism centre.
    rails = obj('LightRails',(-.61,0,.43),base)
    rails.rotation_euler.z = radians(-20)
    for s in [-1,1]:
        disc(brass,(-2.254,.056,s*.165),.046,1.41,rails,'x',24)
        for x in [-2.94,-1.58]:
            disc(ink,(x,.042,s*.165),.082,.081,rails,n=24)
    flashlight()
    for y,h,r,c in [(.068,.126,1.041,ink),(.144,.044,1.019,brass),(.189,.071,.951,wood)]:
        disc(c,(-.61,y,.43),r,h,base,n=72,b=.018)
    for j in range(72):
        a = j*tau/72
        tube(ivory, [(-.61+r*cos(a),.167,.43+r*sin(a)) for r in [.96,.992 if j%3 else 1.016]],.009,base,6)
    prism = obj('CrystalPrism',(-.61,0,.43))
    prism.rotation_euler.z = radians(-74)
    grip = obj('PrismGripRing',(0,.281,0),prism)
    disc(jade,(0,0,0),.929,.147,grip,n=80,b=.016)
    for y in [-.074,.07]:
        ring(gilt,(0,y,0),.919,.026,grip,n=80)
    for j in range(36):
        a = j*tau/36
        disc(brass,(.924*cos(a),0,.924*sin(a)),.019,.11,grip,n=10)
    disc(ink,(0,.365,0),.851,.039,prism,n=72)
    triangle = [(-.81*sin(a),-.81*cos(a)) for a in (0,tau/3,2*tau/3)]
    mesh('85E1FF',[(x,y,z) for y in [.385,1.798] for x,z in triangle],
         [(2,1,0),(3,4,5),(0,1,4,3),(1,2,5,4),(2,0,3,5)],prism,'CrystalGlass',.022)
    for x,z in triangle:
        disc(brass,(x,.426,z),.059,.113,prism,n=24)
        tube('B3F4FF',[(x,.477,z),(x,1.783,z)],.013,prism)
    for y in [.396,1.787]:
        tube('ABF1FF',[(x,y,z) for x,z in triangle+[triangle[0]]],.013,prism)
    disc(red,(0,.36,.799),.081,.031,prism,n=28)

    # Screen local +Z faces the prism. Its local X is the spectral axis.
    a = radians(25)
    screen = obj('WhiteScreen',(-.61+3.05*cos(a),1.09,.43-3.05*sin(a)))
    screen.rotation_euler.z = a-pi/2
    box(wood,(0,0,-.069),(2.921,1.993,.124),.049,screen)
    box(gilt,(0,0,-.009),(2.826,1.912,.058),.026,screen)
    box('FFFEFC',(0,0,.016),(2.748,1.835,.038),.017,screen)
    for s in [-1,1]:
        box(brass,(s*1.394,-.97,-.076),(.15,.174,.151),.02,screen)
        box(ink,(s*1.394,-1.036,-.076),(.267,.108,.562),.019,screen)
        for i in range(-13,14):
            box('84969D',(i*.1,s*.822,.038),(.012,.084 if i%5==0 else .044,.006),0,screen)
    lens = obj('ConvexLens',(1,0,1.3))
    lens.rotation_euler.z = a-pi/2
    for y,h,r,c in [(.057,.11,.384,ink),(.12,.041,.348,brass),(.2,.112,.226,jade),(.315,.176,.064,gilt)]:
        disc(c,(0,y,0),r,h,lens,b=.013)
    ring(brass,(0,1.09,0),.689,.06,lens,'z',80)
    for z in [-.046,.046]:
        ring(gilt,(0,1.09,z),.657,.022,lens,'z',80)
    profile = [(.656*sin(i*pi/48),-.178*cos(i*pi/48)) for i in range(49)]
    lathe('85E1FF',(0,1.09,0),profile,lens,72,'LensGlass','z')
    disc(ink,(0,1.848,0),.081,.107,lens)
    disc(red,(0,1.92,0),.107,.076,lens,b=.016)
    save('optical_prism')


def cells():
    pack = obj('CellHolder',(-2.291,0,0))
    box(ink,(0,.099,0),(1.072,.194,2.622),.061,pack)
    for s in [-1,1]:
        box(brass,(s*.502,.218,0),(.061,.139,2.466),.019,pack)
        box(ink,(0,.307,s*1.208),(1.071,.556,.135),.031,pack)
        box(brass,(0,.373,s*1.134),(.797,.297,.036),.012,pack)
        colour = red if s<0 else ink
        disc(colour,(0,.093,s*1.544),.181,.159,pack,b=.023)
        disc(brass,(0,.195,s*1.544),.118,.078,pack,b=.018)
        box(gilt,(0,.11,s*1.344),(.154,.102,.374),.016,pack)
        letter('+' if s<0 else '-',(0,.236,s*1.544),.264,ivory,pack)
    # Two cells in line, plus at the rear.
    for z in [-.548,.548]:
        disc(steel,(0,.544,z-.503),.171,.13,pack,'z')
        disc(ink,(0,.544,z),.36,.959,pack,'z',b=.025)
        disc('176784',(0,.544,z+.08),.365,.684,pack,'z')
        disc('C3602D',(0,.544,z-.339),.371,.219,pack,'z',b=.019)
        for dz in [-.218,.384]:
            ring(gilt,(0,.544,z+dz),.364,.016,pack,'z')
        letter('+',(0,.916,z-.343),.238,ivory,pack)
        letter('1.5 V',(0,.914,z+.069),.196,ivory,pack)


def knife_switch():
    switch = obj('BrassSwitch',(-1.093,0,1.544))
    box(ink,(0,.07,0),(1.234,.134,.664),.046,switch)
    box('F4EDD8',(0,.178,0),(1.176,.138,.611),.041,switch)
    for s in [-1,1]:
        x = s*.398
        box('C3602D',(x,.26,0),(.225,.1,.433),.018,switch)
        for z in [-.151,.151]:
            box(brass,(x,.39,z),(.195,.23,.076),.022,switch)
            disc(gilt,(x,.483,z),.098,.076,switch,'z')
        bolt(switch,x,.482,.196)
    blade = obj('KnifeBlade',(-.398,.482,0),switch)
    disc(gilt,(0,0,0),.071,.463,blade,'z')
    box(brass,(.427,0,0),(.944,.121,.212),.025,blade)
    box(gilt,(.412,.058,0),(.667,.016,.131),.006,blade)
    disc(ink,(.798,.113,0),.099,.231,blade)
    disc(red,(.798,.288,0),.206,.232,blade,b=.042)
    ring(gilt,(.798,.368,0),.191,.017,blade)
    disc('AB1914',(.798,.409,0),.137,.022,blade)


def lightbulb(index,x):
    socket = obj('Socket'+index,(x,0,0))
    for y,h,r,c in [(.078,.148,.639,ink),(.155,.071,.62,brass),(.241,.142,.572,'F4EDD8'),
                    (.355,.116,.434,'F4EDD8'),(.443,.083,.372,brass),(.472,.043,.313,ink)]:
        disc(c,(0,y,0),r,h,socket,n=56,b=.023)
    ring(brass,(0,.5,0),.312,.047,socket)
    for side in [-1,1]:
        disc(brass,(0,.147,side*.711),.133,.203,socket,b=.017)
        disc(gilt,(0,.269,side*.711),.088,.063,socket,n=8)
        box(ink,(0,.302,side*.711),(.106,.008,.023),0,socket)
        disc(steel,(side*.48,.307,0),.054,.028,socket,n=8)
    disc(brass,(-.667,.04,.726),.221,.069,socket,b=.011)
    disc(jade,(-.667,.081,.726),.192,.026,socket)
    letter(index,(-.667,.099,.726),.345,ivory,socket)

    bulb = obj('Bulb'+index,(0,.489,0),socket)
    disc(ink,(0,-.176,0),.173,.115,bulb)
    disc(steel,(0,-.015,0),.241,.368,bulb,b=.017)
    tube(brass,[(.248*cos(i*pi/12),-.151+.302*i/96,-.248*sin(i*pi/12))
                for i in range(97)],.034,bulb,12)
    ring(gilt,(0,.172,0),.257,.037,bulb)
    # Clear pear-shaped envelope, pinched neck and tungsten zigzag.
    profile = [(.245,.166),(.254,.27),(.316,.396),(.431,.533)]
    profile += [(.556*cos(a),.88+.559*sin(a)) for a in [-.63+(.63+pi/2)*i/32 for i in range(33)]]
    lathe('C3E5F6',(0,0,0),profile,bulb,64,'BulbGlass'+index)
    for side in [-1,1]:
        tube(steel,[(side*.096,.157,0),(side*.137,.531,0),(side*.257,.806,0)],.021,bulb)
    filament = obj('Filament'+index,(0,.806,0),bulb)
    path = [(-.257+.514*i/16,.132*(i%2)+.123*sin(pi*i/16),0) for i in range(17)]
    tube('A24B18',path,.025,filament,12)
    # Small enamel highlights follow the curve of the blown glass.
    for angle in [2.22,2.46]:
        tube('FFFBE9',[(.558*cos(angle)*cos(a),.88+.566*sin(a),.558*sin(angle)*cos(a))
             for a in [.16+i*.049 for i in range(16)]],.017 if angle>2.3 else .009,bulb)


def circuit_lab_v2():
    bench(6.51,4.312,'633621')
    material('C3E5F6',.164,.083,.215).name = 'BulbCrystal'
    material('F4EDD8',.066,.243)
    cells()
    knife_switch()
    lightbulb('1',-.282)
    lightbulb('2',2.012)
    save('circuit_lab_v2')


if __name__ == '__main__':
    for exhibit in [inclined_plane, buoyancy_tank, optical_prism, circuit_lab_v2]:
        exhibit()
        compress(exhibit.__name__)
