"""Original Science Halls models. Run blender -b -P scripts/science_models.py.
Compress each output with gltf-transform meshopt before installing in assets/models.
Coordinates and parent-local pivots here use the viewer's Y-up convention.
"""
import bpy
import random
from math import sin, cos, pi, tau, sqrt
from mathutils import Vector
from pathlib import Path

out = Path('/tmp/science-refinement')
out.mkdir(exist_ok=True)
V = Vector
gold, steel, navy, wood = 'D99A42', 'C4D1DE', '153451', '803D23'
glass = 'A4EAFF'


def start():
    global batches, mats
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(47)
    batches, mats = {}, {}
    for color, metal, rough in [(gold,.83,.24),(steel,.97,.12),(navy,.54,.26),
                                ('C3602D',.8,.25),('788797',.88,.32)]:
        material(color,metal,rough)
    material(glass,0,.08,.12)


def material(c, metal=0, rough=.42, alpha=1):
    m = bpy.data.materials.new(c)
    m.use_nodes = True
    bs = m.node_tree.nodes['Principled BSDF'].inputs
    bs['Base Color'].default_value = [((v/255+.055)/1.055)**2.4 for v in bytes.fromhex(c)] + [1]
    bs['Metallic'].default_value = metal
    bs['Roughness'].default_value = rough
    if alpha < 1:
        bs['Alpha'].default_value = alpha
        m.blend_method = 'BLEND'
    mats[c] = m
    return m


def xyz(p):
    return p[0], -p[2], p[1]


def obj(name, p, parent=None, mesh=None):
    o = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(o)
    o.parent = parent
    o.location = xyz(p)
    return o


def mesh(c, verts, faces, parent=None, name='', bevel=0, smooth=True):
    vs, fs = batches.setdefault((parent,c,name,bevel,smooth), ([],[]))
    n = len(vs)
    vs.extend(map(xyz,verts))
    fs.extend(tuple(n+i for i in f) for f in faces)


def save(id):
    for (parent,c,name,bevel,smooth),(vs,fs) in batches.items():
        data = bpy.data.meshes.new(c)
        data.from_pydata(vs, [], fs)
        data.materials.append(mats.get(c) or material(c))
        o = obj(name or 'Finish_'+c,(0,0,0),parent,data)
        if smooth:
            data.polygons.foreach_set('use_smooth',[True]*len(fs))
        if bevel:
            b = o.modifiers.new('Round edges','BEVEL')
            b.width, b.segments, b.harden_normals = bevel, 3, True
            o.modifiers.new('Faces','WEIGHTED_NORMAL')
    bpy.ops.export_scene.gltf(filepath=str(out/(id+'.glb')), export_apply=True)


def box(c,p,d,b=.008,g=None):
    verts = [V(p)+V((x*d[0]/2,y*d[1]/2,z*d[2]/2))
             for y in (-1,1) for x,z in [(-1,-1),(-1,1),(1,1),(1,-1)]]
    mesh(c,verts,[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],g,bevel=b)


def grid(c,rows,g=None,name='',loop=True,reverse=False,smooth=True):
    n = len(rows[0])
    fs = []
    for j in range(len(rows)-1):
        for i in range(n if loop else n-1):
            a, b = j*n+i, j*n+(i+1)%n
            face = (a,b,b+n,a+n)
            fs.append(face[::-1] if reverse else face)
    mesh(c,[p for row in rows for p in row],fs,g,name,smooth=smooth)


def lathe(c,p,profile,g=None,n=48,name='',axis='y',smooth=True):
    def point(r,h,a):
        x,z = r*cos(a),-r*sin(a)
        return V(p)+V((h,-x,z) if axis=='x' else (x,-z,h) if axis=='z' else (x,h,z))
    grid(c,[[point(r,h,tau*i/n) for i in range(n)] for r,h in profile],g,name,smooth=smooth)


def disc(c,p,r,h,g=None,axis='y',n=48,b=.004):
    t = h/2
    b = min(b,t*.7,r*.3)
    lathe(c,p,[(0,-t),(r-b,-t),(r,-t+b),(r,t-b),(r-b,t),(0,t)],g,n,axis=axis)


def ring(c,p,r,b,g=None,axis='y',n=56):
    lathe(c,p,[(r+b*cos(i*pi/5),b*sin(i*pi/5)) for i in range(11)],g,n,axis=axis)


def ball(c,p,d,g=None,n=24,name='',angle=0):
    rows = []
    for j in range(n//2+1):
        a = pi*(j/n*2-.5)
        row = []
        for i in range(n):
            x,y,z = d[0]*cos(a)*cos(tau*i/n),d[1]*sin(a),-d[2]*cos(a)*sin(tau*i/n)
            row.append(V(p)+V((x*cos(angle)-y*sin(angle),y*cos(angle)+x*sin(angle),z)))
        rows.append(row)
    grid(c,rows,g,name)


def tube(c,pts,r,g=None,n=10):
    pts = list(map(V,pts))
    rows = []
    u = None
    for j,p in enumerate(pts):
        axis = (pts[min(len(pts)-1,j+1)]-pts[max(0,j-1)]).normalized()
        if u is None:
            u = axis.orthogonal().normalized()
        v = axis.cross(u).normalized()
        u = v.cross(axis)
        w = r[j] if isinstance(r,list) else r
        rows.append([p+w*(u*cos(tau*i/n)+v*sin(tau*i/n)) for i in range(n)])
    grid(c,rows,g)


def plinth(w,d,c=wood):
    for x in (-w*.4,w*.4):
        for z in (-d*.35,d*.35):
            disc(navy,(x,.035,z),.064,.07)
    for y,h,inset,col in [(.085,.07,0,navy),(.127,.014,.024,gold),(.18,.095,.03,c),(.23,.012,.12,gold),(.24,.02,.14,c)]:
        box(col,(0,y,0),(w-inset,h,d-inset),min(.028,h*.36))


def cradle():
    start()
    plinth(3.52,1.36)
    for z in [-.45,.45]:
        for s in [-1,1]:
            x = 1.48*s
            for y,r,h,c in [(.27,.113,.045,navy),(.305,.096,.03,gold),(.36,.069,.092,navy),(.41,.071,.018,gold)]:
                disc(c,(x,y,z),r,h)
        path = [(-1.48,.375,z)]
        for i in range(13):
            a = pi*(1-i/24)
            path.append((-1.29+.19*cos(a),1.73+.19*sin(a),z))
        tube(steel,path+[(-x,y,z) for x,y,z in reversed(path)],.045,n=24)
        for i in range(5):
            x = (i-2)*.4
            disc(navy,(x,1.92,z),.062,.128,axis='x')
            for s in [-1,1]:
                ring(gold,(x+s*.05,1.92,z),.061,.007,axis='x',n=24)
            disc(gold,(x,1.92,z+.06*(1 if z>0 else -1)),.023,.017,axis='z',n=16)
            disc(gold,(x,1.845,z),.022,.058,n=16)
    for x in [-1.1,1.1]:
        disc(navy,(x,1.92,0),.029,.9,axis='z')
        for z in [-.45,.45]:
            disc(gold,(x,1.92,z),.054,.088,axis='x')
    for i in range(5):
        g = obj('BallPivot_'+str(i+1),((i-2)*.4,1.82,0))
        ball(steel,(0,-1.21,0),(.2,)*3,g,48)
        disc(gold,(0,-1.005,0),.047,.032,g)
        disc(navy,(0,-.978,0),.027,.034,g)
        for z in [-.45,.45]:
            tube('463731',[(0,0,z),(0,-.98,0)],.005,g)
            tube(gold,[(0,-.91,z*.072),(0,-.975,0)],.009,g)
    save('newtons_cradle')


def eye():
    start()
    plinth(3.74,.96,navy)
    x,y = .53,1.18
    for a,h in [(x,.52),(-1.4,.53)]:
        disc(gold,(a,.276,0),.16,.052)
        disc(navy,(a,.328,0),.116,.073)
        disc(gold,(a,(h+.36)/2,0),.049,h-.36)
        ring(steel,(a,h-.026,0),.052,.011)
    # Optical bench with a ruled scale, sliders and locking knobs.
    disc(steel,(0,.313,.25),.023,3.44,axis='x')
    for i in range(-30,31):
        box(gold,(i*.055,.18,.467),(.006,.05 if i%5==0 else .024,.004),0)
    for a in [x,-1.4]:
        box(navy,(a,.314,.187),(.24,.118,.23),.022)
        disc(gold,(a,.315,.325),.055,.057,axis='z')
    tube('387644',[(-1.4,.5,0),(-1.42,.79,0),(-1.4,y,0)],.021)
    for s in [-1,1]:
        ball('529633',(-1.4+s*.086,.69+s*.056,0),(.13,.045,.031),angle=s*.56)
    obj('ObjectTip',(-1.4,y,0))
    for i in range(14):
        a = tau*i/14
        ball(['F25B1B','FF9F0C'][i%2],(-1.4+.169*cos(a),y+.169*sin(a),0),(.14,.061,.033),angle=a)
    ball('853511',(-1.4,y,.025),(.128,.128,.065))
    for i in range(41):
        a,r = i*2.4,.016*sqrt(i)
        ball('FFBF27',(-1.4+r*cos(a),y+r*sin(a),.09-.021*i/41),(.013,)*3,n=8)
    # Posterior hemisphere open towards viewer. Concentric anatomical layers.
    for rad,c in [(.72,'FFF7E8'),(.679,'8B2824'),(.646,'EC7845')]:
        rows = []
        for j in range(53):
            a = -.91+(pi/2+.91)*j/52
            rows.append([(x+rad*sin(a),y+rad*cos(a)*cos(pi*i/56),-rad*cos(a)*sin(pi*i/56)) for i in range(57)])
        grid(c,rows,loop=False,reverse=rad<.7)
        for s in [-1,1]:
            grid(c,[[(x+r*sin(a),y+s*r*cos(a),0) for r in [rad,rad-.042]]
                    for a in [-.91+(pi/2+.91)*j/52 for j in range(53)]],loop=False)
    # Branching vessels lie just inside the retina.
    for s in [-1,1]:
        for k in range(3):
            def vessel(t,b=0):
                a = 1.33-t*(1.85-.28*k)
                u = -.19+s*(.24+.35*k)*sin(2*t)+.034*sin(15*t+k)+b
                return x+.638*sin(a),y+.638*cos(a)*sin(u),-.638*cos(a)*cos(u)
            tube('B6252C',[vessel(i/26) for i in range(27)],[.012-.011*i/26 for i in range(27)])
            for t in [.28,.55]:
                tube('B6252C',[vessel(t+i*.02,s*i*.016) for i in range(12)],[.006-i*.0005 for i in range(12)])
    for i in range(9):
        a = tau*i/9
        tube('E9B585' if i%2 else 'FFE1AE',[(1.15+.52*t,y-.14-.28*t+.08*sin(5*t)+.069*cos(a),-.1+.069*sin(a)) for t in [j/20 for j in range(21)]],.046)
    ball('FFE1AE',(1.67,y-.497,-.1),(.065,.109,.107))
    obj('Retina',(x+.646,y,0))
    obj('CrystalLens',(.174,y,0))
    material('80E9FF',0,.13,.77)
    ball('80E9FF',(.174,y,0),(.101,.283,.283),n=48)
    ring('F0B67D',(.139,y,0),.301,.016,axis='x')
    for i in range(48):
        a = tau*i/48
        tube('E6CA98',[(.14,y+.28*cos(a),.28*sin(a)),(.05,y+.4*cos(a),.4*sin(a))],.004)
    # Iris with an open pupil and radial fibres, surrounded by clear cornea.
    lathe('063451',(-.053,y,0),[(.194,-.012),(.424,.011),(.444,.04),(.195,.014),(.194,-.012)],axis='x',n=80)
    for i in range(156):
        a = tau*i/156
        tube(random.choice(['0EB6AE','2F92B9','095573','6CE0CB']),[(-.068+.021*t,y+r*cos(a+.02*sin(7*t)),r*sin(a+.02*sin(7*t))) for t,r in [(0,.197),(.52,.31),(1,random.uniform(.36,.42))]],.006,n=5)
    ring('052438',(-.07,y,0),.195,.012,axis='x')
    lathe(glass,(0,y,0),[(-.445*cos(a),-.308+.274*(1+sin(a))) for a in [-pi/2+i*pi/48 for i in range(25)]],axis='x')
    g = obj('GlassesLens',(-.71,y,0))
    ring(gold,(0,0,0),.397,.022,g,'x')
    # Radial cross sections for negative, plano and positive prescriptions.
    for name,centre,edge in [('Diverging',.009,.054),('Plano',.012,.012),('Converging',.059,.008)]:
        profile = [(.386*i/14, centre+(edge-centre)*(i/14)**2) for i in range(15)]
        lathe(glass,(0,0,0),[(r,-h) for r,h in profile]+profile[::-1],g,56,name,axis='x')
    disc(gold,(0,-.63,0),.021,.48,g)
    disc(navy,(0,-.9,0),.119,.062,g)
    save('eye_lens_focus')


def density():
    start()
    plinth(2.69,1.1,navy)
    # The DropObject coordinates are measured from the original floor, so
    # recess the sample stand and glass foot below that coordinate system.
    for (parent,c,name,b,s), (verts,faces) in batches.items():
        verts[:] = [(x,y,z-.19) for x,y,z in verts]
    material('76BECF',.22,.12,.55)
    lathe(glass,(0,0,0),[(0,.084),(.4,.084),(.425,.12),(.425,1.84),(.4,1.84),(.4,.16),(.37,.135),(0,.135)],name='TallCylinder',n=80)
    disc('76BECF',(0,.099,0),.507,.075,n=72,b=.016)
    for r,h,b in [(.49,.095,.016),(.419,.157,.009),(.414,1.845,.024)]:
        ring('76BECF',(0,h,0),r,b,n=80)
    for s in [-1,1]:
        for a,w in [(1.42,.006),(1.49,.003),(.97,.009)]:
            tube('76BECF',[(s*.426*sin(a),h,.426*cos(a)) for h in [.16,.27,1.73,1.83]],[.001,w,w,.001])
    for i in range(26):
        tube('2C586D',[(.428*sin(.72-j*(.017 if i%5 else .032)),.21+i*.056,.428*cos(.72-j*(.017 if i%5 else .032))) for j in range(10)],.004)
    for i,(label,c) in enumerate(zip(['Honey','Soap','Water','Oil','Alcohol'],['E96908','00AF73','0589FE','FFCA00','FC3575'])):
        g = obj('Layer_'+label,(0,.27+i*.28,0))
        material(c,0,.19,.58)
        lathe(c,(0,0,0),[(.396,-.14),(.396,.132),(.396,.155),(.387,.144),(.365,.14),(0,.14)],g,72)
        ring(c,(0,.144,0),.39,.006,g)
    for s in [-1,1]:
        for c,r,h,t in [(gold,.291,.08,.04),('EEE5D0',.269,.109,.03),('B9AD99',.21,.125,.005)]:
            disc(c,(s*.882,h,0),r,t)
    obj('DropObject',(0,0,0))
    g = obj('Grape',(0,0,0))
    material('621188',0,.24)
    ball('621188',(0,0,0),(.133,.144,.131),g,36)
    tube('5F7821',[(0,.13,0),(-.02,.18,0),(-.059,.22,0)],[.016,.012,.009],g)
    ball('599A23',(.038,.194,0),(.066,.03,.018),g,angle=.28)
    g = obj('Cork',(0,0,0))
    lathe('CA803D',(0,0,0),[(0,-.141),(.092,-.141),(.099,-.133),(.116,.131),(.108,.143),(0,.143)],g)
    for i in range(95):
        a,h = random.random()*tau,random.uniform(-.13,.13)
        r = .108+.063*h
        ball(random.choice(['88461E','F5B872']),(r*cos(a),h,r*sin(a)),(random.uniform(.004,.014),.003,.008),g,8)
    for h in [.07,.086]:
        ring('77381C',(0,h,0),.109+h*.063,.003,g)
    g = obj('Brick',(0,0,0))
    box('EC2714',(0,0,0),(.288,.16,.15),.009,g)
    for a in [-.071,.071]:
        disc('EC2714',(a,.099,0),.043,.042,g)
    g = obj('Nut',(0,0,0))
    lathe(steel,(0,0,0),[(.068,-.087),(.126,-.087),(.146,-.07),(.146,.07),(.126,.087),(.068,.087),(.068,-.087)],g,6,smooth=False)
    for i in range(-3,4):
        ring('788797',(0,.02*i,0),.063,.007,g)
    save('density_rainbow')


def battery():
    start()
    plinth(3.24,1.87)
    material('FFB600',0,.54)
    material('76BECF',.18,.12,.67)
    # One reusable sculpt. The cut surface faces forward and slightly upwards.
    g = obj('Fruit',(0,0,0))
    rows = []
    for j in range(56):
        a = -pi/2+2.365*j/55
        r = .31*cos(a)*(1-.36*max(0,-sin(a))**9)
        row = []
        for i in range(104):
            t = tau*i/104
            w = r*(1+.012*cos(t*9)) + random.uniform(-.0025,.0025)
            row.append((w*cos(t),-w*sin(t),.406*sin(a)))
        rows.append(row)
    grid('FFB600',rows,g)
    disc('FFF3AB',(0,0,.291),.219,.009,g,'z',72)
    ring('FFC511',(0,0,.29),.219,.009,g,'z')
    for i in range(10):
        a = i*tau/10
        for j in range(6):
            b = a+.035+j*.094
            def pulp(r,t):
                return (r*cos(t),r*sin(t),.297)
            grid(random.choice(['FFCD25','FFAC06','FFBA09']),[[pulp(r,b),pulp(r,b+.094)] for r in [.027,random.uniform(.175,.195)]],g,loop=False)
            tube('FFE468',[pulp(.054,b),pulp(random.uniform(.12,.17),b+.035)],.0019,g,5)
    for i in range(4):
        cell = obj('Lemon_'+str(i+1),(0,0,0))
        for x,c,sleeve in [(-.139,'C3602D','BA1821'),(.139,'788797',navy)]:
            box(c,(x,.312,0),(.093,.324,.029),.006,cell)
            for z in [-.026,.026]:
                box(steel,(x,.458,z),(.073,.126,.021),.007,cell)
                for h in [.415,.439]:
                    box('788797',(x,h,z),(.078,.008,.027),.002,cell)
            disc(gold,(x,.506,0),.024,.092,cell,'x',20)
            box(sleeve,(x,.555,0),(.088,.112,.079),.018,cell)
            disc(sleeve,(x,.61,0),.029,.056,cell)
    g = obj('BulbSocket',(0,.25,-.449))
    for c,r,h,t in [(navy,.342,.052,.104),(gold,.315,.114,.026),('FAEEDB',.285,.165,.083),(navy,.195,.225,.052),(steel,.143,.314,.15)]:
        disc(c,(0,h,0),r,t,g)
    for i in range(4):
        ring('788797',(0,.265+i*.032,0),.142,.014,g)
    for s in [-1,1]:
        disc(gold,(s*.265,.173,0),.044,.124,g)
        disc('BA1821' if s<0 else navy,(s*.265,.239,0),.039,.054,g)
    lathe(glass,(0,0,0),[(.128,.38),(.131,.409),(.14,.436),(.215,.528),(.243,.612),(.236,.69),(.2,.764),(.138,.822),(.071,.851),(0,.86)],g,64)
    for s in [-1,1]:
        tube('76BECF',[(s*r,h,.075) for r,h in [(.121,.427),(.195,.528),(.231,.612),(.224,.69),(.187,.764),(.118,.822)]],[.002,.004,.007,.006,.004,.001],g)
        tube('788797',[(s*.047,.374,0),(s*.091,.581,0)],.009,g)
    ball('FFB91E',(0,.601,0),(.124,.048,.062),g,32,'LEDBulb')
    save('lemon_battery')


if __name__ == '__main__':
    cradle()
    eye()
    density()
    battery()
