"""독도 코리아 월드의 섬과 배를 블렌더로 짓고, 휴대폰에서 돌아가는 크기로 구워 camp/world.bin 을 만든다.
쓰는 법: pip install bpy scipy 뒤  python tools/world/build_world.py
- 섬: camp/healing.js 의 높이표(HB)를 그대로 쓰고, 바위 결을 더해 색과 그늘을 점마다 굽는다. 걷기·부딪힘 계산은 원래 높이표를 쓰므로 바뀌지 않는다.
  높이표의 출처는 기록이 없다. 실제로 잰 지형이라고 적지 않는다.
- 배: 통나무 뗏목, 돛단배, 쌍돛 어선, 수호선. 상상으로 지은 모양이다(옛 배를 복원한 것이 아님).
파일 짜임: [머리말 길이 uint32][머리말 JSON, 4바이트 맞춤][점 int16x3 … 색 uint8x4 … 면 uint16/uint32]"""
import bpy,re,base64,math,sys,os,json,struct
import numpy as np
from mathutils import Vector
HERE=os.path.dirname(os.path.abspath(__file__));CAMP=os.path.normpath(os.path.join(HERE,'..','..','camp'))
ISLAND_TRIS=60000
def nd(t,k,**kw):
    q=t.nodes.new(k)
    for a,b in kw.items():
        if a in q.inputs:q.inputs[a].default_value=b
        else:setattr(q,a,b)
    return q
def ramp(q,st):
    e=q.color_ramp.elements
    while len(e)<len(st):e.new(.5)
    for x,(p,c) in zip(e,st):x.position=p;x.color=(*c,1)
def mat(name):
    a=bpy.data.materials.new(name);a.use_nodes=True;t=a.node_tree;return a,t,t.nodes['Principled BSDF'],lambda k,**kw:nd(t,k,**kw)
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=24
w_=bpy.data.worlds.new('w');S.world=w_
OUT=[]
def bake(o):
    """색(COL)과 그늘(AO)을 점마다 굽고 곱한다."""
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;m=o.data;got=[]
    for nm,ty,kw,n in(('c','DIFFUSE',{'pass_filter':{'COLOR'}},8),('a','AO',{},48)):
        at=m.color_attributes.new(nm,'FLOAT_COLOR','POINT');m.color_attributes.active_color=at;S.cycles.samples=n
        bpy.ops.object.bake(type=ty,target='VERTEX_COLORS',**kw);v=np.empty(len(m.vertices)*4,dtype=np.float32);m.color_attributes[nm].data.foreach_get('color',v);got.append(v.reshape(-1,4)[:,:3])
    col=np.clip(got[0],0,1)*(.34+.66*np.clip(got[1],0,1));at=m.color_attributes.new('v','FLOAT_COLOR','POINT');at.data.foreach_set('color',np.c_[col,np.ones(len(col))].astype(np.float32).ravel())
    m.color_attributes.remove(m.color_attributes['c']);m.color_attributes.remove(m.color_attributes['a'])
def out(name,o,conv,extra=None):
    m=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();m.calc_loop_triangles();n=len(m.vertices)
    p=np.empty(n*3,dtype=np.float32);m.vertices.foreach_get('co',p);p=conv(p.reshape(-1,3));c=np.empty(n*4,dtype=np.float32);m.color_attributes['v'].data.foreach_get('color',c);c=c.reshape(-1,4)
    t=np.empty(len(m.loop_triangles)*3,dtype=np.int32);m.loop_triangles.foreach_get('vertices',t);OUT.append((name,p,np.clip(c[:,:3],0,1),t,extra or {}));print(name,n,len(t)//3,p.min(0).round(1),p.max(0).round(1))
# ── 섬 ──
s=open(os.path.join(CAMP,'healing.js'),encoding='utf-8').read()
hb=np.frombuffer(base64.b64decode(re.search(r'HB=atob\("([^"]+)"\)',s).group(1)),dtype=np.uint8)
w,h=430,251;st,sc,th,cx,cy=5.376744186046512,0.5615988621676835,3.0890441317747066,991.752729334209,460.25837533602413
raw=hb[:w*h].reshape(h,w).astype(float)/255*176-4
c0,n0=math.cos(th),math.sin(th);px=np.arange(w)[None]*st-cx;py=np.arange(h)[:,None]*st-cy;X0=(c0*px-n0*py)*sc;Z0=(n0*px+c0*py)*sc
q=(raw>30)&(X0>0);DX,DZ=X0[q].mean(),Z0[q].mean()   # healing.js 와 같은 셈(동도를 1.25배로 벌리는 가운데)
U=2
def up(a,n):
    H0,W0=a.shape;yi=np.linspace(0,H0-1,(H0-1)*n+1);xi=np.linspace(0,W0-1,(W0-1)*n+1);t=np.array([np.interp(xi,np.arange(W0),r) for r in a]);return np.array([np.interp(yi,np.arange(H0),c) for c in t.T]).T
def blur(a,k):
    g=np.exp(-np.arange(-3*k,3*k+1)**2/(2*k*k));g/=g.sum();p=lambda r:np.convolve(np.pad(r,3*k,mode='edge'),g,'valid');return np.apply_along_axis(p,0,np.apply_along_axis(p,1,a))
z=blur(up(raw,U),1);rng=np.random.default_rng(3)
def noise(shape,cell):
    a=rng.standard_normal((shape[0]//cell+3,shape[1]//cell+3));y=np.arange(shape[0])/cell;x=np.arange(shape[1])/cell;yi=y.astype(int);xi=x.astype(int);fy=(y-yi)[:,None];fx=(x-xi)[None];fy=fy*fy*(3-2*fy);fx=fx*fx*(3-2*fx)
    return (a[yi][:,xi]*(1-fx)+a[yi][:,xi+1]*fx)*(1-fy)+(a[yi+1][:,xi]*(1-fx)+a[yi+1][:,xi+1]*fx)*fy
gy,gx=np.gradient(z);k=np.clip(np.hypot(gx,gy)/1.8,.08,1.2)*np.clip((z-4)/10,0,1)
for cell,a in((18,2.4),(9,1.6),(4,.9)):
    n=noise(z.shape,cell);z=z+k*a*(1-2*np.abs(np.clip(n,-1.4,1.4)))*.8
nh,nw=z.shape;px=np.arange(nw)[None]/U*st-cx;py=np.arange(nh)[:,None]/U*st-cy;X=(c0*px-n0*py)*sc;Z=(n0*px+c0*py)*sc;e=X>30;X=np.where(e,DX+(X-DX)*1.25,X);Z=np.where(e,DZ+(Z-DZ)*1.25,Z)
v=np.stack([X,-Z,z],-1).reshape(-1,3);i=(np.arange(nh-1)[:,None]*nw+np.arange(nw-1)[None]).ravel();f=np.stack([i,i+1,i+nw+1,i+nw],-1);f=f[z.reshape(-1)[f].max(1)>-1.5]
use=np.unique(f);mp_=np.full(len(v),-1);mp_[use]=np.arange(len(use));v=v[use];f=mp_[f]
m=bpy.data.meshes.new('island');m.from_pydata(v.tolist(),[],f.tolist());m.polygons.foreach_set('use_smooth',[True]*len(m.polygons));m.update()
o=bpy.data.objects.new('island',m);S.collection.objects.link(o)
if np.mean([p.normal.z for p in m.polygons[:200]])<0:m.flip_normals()
a,t,b,N=mat('rock');L=t.links.new
g=N('ShaderNodeNewGeometry');tc=N('ShaderNodeTexCoord');mp=N('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1,1,2.6);L(tc.outputs['Object'],mp.inputs[0])
n1=N('ShaderNodeTexNoise',Scale=.045,Detail=12,Roughness=.68);n2=N('ShaderNodeTexNoise',Scale=.5,Detail=12,Roughness=.7);vo=N('ShaderNodeTexVoronoi',Scale=.16)
for q in(n1,n2,vo):L(mp.outputs[0],q.inputs['Vector'])
r1=N('ShaderNodeValToRGB');ramp(r1,[(.32,(.055,.042,.032)),(.5,(.17,.128,.088)),(.7,(.33,.265,.19))]);L(n1.outputs[0],r1.inputs[0])
r2=N('ShaderNodeValToRGB');ramp(r2,[(.3,(.45,.42,.4)),(.75,(1.25,1.2,1.12))]);L(n2.outputs[0],r2.inputs[0])
mx=N('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY');mx.inputs[0].default_value=.9;L(r1.outputs[0],mx.inputs[6]);L(r2.outputs[0],mx.inputs[7])
sep=N('ShaderNodeSeparateXYZ');L(g.outputs['Normal'],sep.inputs[0]);po=N('ShaderNodeSeparateXYZ');L(g.outputs['Position'],po.inputs[0])
ad=N('ShaderNodeMath',operation='MULTIPLY_ADD');L(n2.outputs[0],ad.inputs[0]);ad.inputs[1].default_value=.55;L(sep.outputs[2],ad.inputs[2])
gr=N('ShaderNodeMapRange');gr.inputs['From Min'].default_value=.86;gr.inputs['From Max'].default_value=1.04;L(ad.outputs[0],gr.inputs[0])
hi=N('ShaderNodeMapRange');hi.inputs['From Min'].default_value=14;hi.inputs['From Max'].default_value=34;L(po.outputs[2],hi.inputs[0])
gm=N('ShaderNodeMath',operation='MULTIPLY');L(gr.outputs[0],gm.inputs[0]);L(hi.outputs[0],gm.inputs[1])
r3=N('ShaderNodeValToRGB');ramp(r3,[(.3,(.035,.06,.014)),(.55,(.085,.12,.03)),(.75,(.2,.19,.07))]);L(n2.outputs[0],r3.inputs[0])
m2=N('ShaderNodeMix',data_type='RGBA');L(gm.outputs[0],m2.inputs[0]);L(mx.outputs[2],m2.inputs[6]);L(r3.outputs[0],m2.inputs[7])
wet=N('ShaderNodeMapRange');wet.inputs['From Min'].default_value=1.5;wet.inputs['From Max'].default_value=7;wet.inputs['To Min'].default_value=.3;L(po.outputs[2],wet.inputs[0])
m3=N('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY');m3.inputs[0].default_value=1;L(m2.outputs[2],m3.inputs[6]);L(wet.outputs[0],m3.inputs[7]);L(m3.outputs[2],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.88
bu=N('ShaderNodeBump',Strength=.75,Distance=2.4);L(n2.outputs[0],bu.inputs['Height']);bu2=N('ShaderNodeBump',Strength=.45,Distance=3);L(vo.outputs[0],bu2.inputs['Height']);L(bu.outputs[0],bu2.inputs['Normal']);L(bu2.outputs[0],b.inputs['Normal'])
m.materials.append(a);bake(o)
dc=o.modifiers.new('d','DECIMATE');dc.ratio=ISLAND_TRIS/(len(m.polygons)*2);out('island',o,lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],-1));bpy.data.objects.remove(o)
# ── 배 ── (블렌더 +x 가 뱃머리 → 화면 -z)
def wood(name,c1,c2,sc=(1.2,9,9),ro=.75,bump=.5):
    a=bpy.data.materials.new(name);a.use_nodes=True;t=a.node_tree;b=t.nodes['Principled BSDF'];tc=nd(t,'ShaderNodeTexCoord');mp=nd(t,'ShaderNodeMapping');mp.inputs['Scale'].default_value=sc;t.links.new(tc.outputs['Object'],mp.inputs[0])
    n=nd(t,'ShaderNodeTexNoise',Scale=1.6,Detail=9,Roughness=.65);t.links.new(mp.outputs[0],n.inputs['Vector']);r=nd(t,'ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=.3;e[0].color=(*c1,1);e[1].position=.72;e[1].color=(*c2,1);t.links.new(n.outputs[0],r.inputs[0]);t.links.new(r.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=ro
    u=nd(t,'ShaderNodeBump',Strength=bump,Distance=.03);t.links.new(n.outputs[0],u.inputs['Height']);t.links.new(u.outputs[0],b.inputs['Normal']);return a
def flat(name,c,ro=.8,em=0):
    a=bpy.data.materials.new(name);a.use_nodes=True;b=a.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=ro
    if em:b.inputs['Emission Color'].default_value=(*c,1);b.inputs['Emission Strength'].default_value=em
    return a
OLD=wood('old',(.055,.035,.02),(.23,.15,.085));NEW=wood('new',(.12,.062,.028),(.38,.22,.11));DARK=wood('dark',(.025,.014,.009),(.12,.065,.035));LOG=wood('log',(.07,.045,.027),(.3,.2,.12),(1,5,5));BAM=wood('bam',(.3,.22,.08),(.6,.48,.22),(1,1,1),.5,.1)
CL=wood('cloth',(.42,.33,.2),(.66,.55,.37),(3,3,3),.95,.25);CL2=wood('cloth2',(.36,.12,.05),(.55,.22,.1),(3,3,3),.95,.25);ROPE=flat('rope',(.38,.29,.16));LAMP=flat('lamp',(1,.55,.18),.5,14);IRON=flat('iron',(.05,.05,.055),.45);STRAW=wood('straw',(.35,.24,.09),(.62,.47,.22),(9,2,9),.95,.8);CLAY=flat('clay',(.13,.06,.035),.5)
class G:
    def __init__(s,n):s.e=bpy.data.objects.new(n,None);S.collection.objects.link(s.e)
    def mesh(s,v,f,m,sm=False):
        q=bpy.data.meshes.new('m');q.from_pydata([tuple(map(float,a)) for a in v],[],f);q.polygons.foreach_set('use_smooth',[sm]*len(q.polygons));q.materials.append(m);o=bpy.data.objects.new('m',q);S.collection.objects.link(o);o.parent=s.e;return o
    def box(s,c,d,m,rz=0,ry=0,rx=0,bev=.03):
        x,y,z=[a/2 for a in d];o=s.mesh([(i*x,j*y,k*z) for i in(-1,1) for j in(-1,1) for k in(-1,1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m);o.location=c;o.rotation_euler=(rx,ry,rz);b=o.modifiers.new('b','BEVEL');b.width=min(bev,min(d)*.3);b.segments=2;return o
    def rod(s,a,b,r,m,r2=None,n=12,wob=0,seed=0):
        a,b=Vector(a),Vector(b);d=b-a;q=d.to_track_quat('Z','Y');r2=r if r2 is None else r2;rg=np.random.default_rng(seed);L=9 if wob else 2;v=[]
        for i in range(L):
            t=i/(L-1);rr=(r+(r2-r)*t)*(1+wob*rg.normal());off=Vector((wob*r*rg.normal(),wob*r*rg.normal(),0)) if 0<i<L-1 else Vector((0,0,0))
            for j in range(n):v.append(a+q@(Vector((math.cos(j/n*6.283)*rr,math.sin(j/n*6.283)*rr,d.length*t))+off))
        f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(L-1) for j in range(n)]+[tuple(range(n))[::-1],tuple((L-1)*n+j for j in range(n))];return s.mesh(v,f,m,True)
    def sail(s,foot,h,w,m,bat,yaw=.5,belly=.5,patch=False,lean=.0,top=.86):
        f=Vector(foot);nu,nv=14,18;v=[];c,q=math.cos(yaw),math.sin(yaw)
        P=lambda a,b:f+Vector((c*((a-.3)*w*(1+(top-1)*b))-q*math.sin(a*math.pi)*belly*(.5+.5*math.sin(b*3)),q*((a-.3)*w*(1+(top-1)*b))+c*math.sin(a*math.pi)*belly*(.5+.5*math.sin(b*3)),b*h+(a-.3)*h*.12*b+.02*math.sin(a*19)))
        for i in range(nv+1):
            for j in range(nu+1):v.append(P(j/nu,i/nv))
        o=s.mesh(v,[(i*(nu+1)+j,i*(nu+1)+j+1,(i+1)*(nu+1)+j+1,(i+1)*(nu+1)+j) for i in range(nv) for j in range(nu)],m,True);o.modifiers.new('s','SOLIDIFY').thickness=.03
        for k in range(bat+1):
            for j in range(6):s.rod(P(j/6,k/bat)+Vector((-q,c,0))*-.05,P((j+1)/6,k/bat)+Vector((-q,c,0))*-.05,.045 if 0<k<bat else .07,BAM)
        if patch:
            for a,b in((.35,.3),(.62,.62)):p=P(a,b);s.box(p+Vector((q,-c,0))*.06,(.75,.03,.65),CL2,yaw,0,0)
    def lamp(s,p,k=1):
        p=Vector(p);s.box(p,(.26*k,.26*k,.36*k),LAMP);
        for a in(-1,1):
            for b in(-1,1):s.box(p+Vector((a*.14*k,b*.14*k,0)),(.035*k,.035*k,.44*k),IRON)
        s.box(p+Vector((0,0,.24*k)),(.4*k,.4*k,.06*k),IRON);pass
    def jar(s,p,r=.3):
        p=Vector(p);n=20;pr=[(.6,0),(.95,.35),(1,.75),(.8,1.15),(.62,1.3),(.7,1.38)];v=[p+Vector((math.cos(j/n*6.283)*a*r,math.sin(j/n*6.283)*a*r,b*r*1.3)) for a,b in pr for j in range(n)];s.mesh(v,[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(5) for j in range(n)],CLAY,True)
def hull(g,L,B,D,m,rail,pl=5,rise=(.55,.35)):
    # 바닥이 평평한 우리 배: 판자를 층층이 겹쳐 올린다
    n=26;X=np.linspace(-1,1,n);wd=lambda x:np.clip(1-abs(x)**3.2*np.where(x>0,.62,.38),.1,1);sh=lambda x:np.where(x>0,rise[0]*x**2.6,rise[1]*abs(x)**2.4)*D*1.6
    for k in range(pl):
        a,b=k/pl,(k+1.12)/pl
        for sg in(1,-1):
            v=[]
            for t,o in((a,0),(b,0),(b,.09),(a,.09)):
                y=sg*(B/2)*wd(X)*(.62+.38*t**.8)+sg*o;z=-.35*D+D*1.35*t+sh(X)*(.45+.55*t);v+=[(x*L/2,yy,zz) for x,yy,zz in zip(X,y,z)]
            f=[(r*n+i,r*n+i+1,((r+1)%4)*n+i+1,((r+1)%4)*n+i) for r in range(4) for i in range(n-1)]+[(0,n,2*n,3*n),(n-1,2*n-1,3*n-1,4*n-1)];g.mesh(v,f,m)
    for t in(.02,.62):
        y=(B/2)*wd(X)*(.62+.38*t**.8);z=-.35*D+D*1.35*t+sh(X)*(.45+.55*t);v=[(x*L/2,s*yy,zz) for s in(1,-1) for x,yy,zz in zip(X,y,z)];g.mesh(v,[(i,i+1,n+i+1,n+i) for i in range(n-1)],m)
    for e in(0,n-1):
        x=X[e];hh=np.linspace(0,1.05,6);v=[]
        for t in hh:
            y=(B/2)*wd(x)*(.62+.38*t**.8);z=-.35*D+D*1.35*t+sh(x)*(.45+.55*t);v+=[(x*L/2,y,z),(x*L/2,-y,z)]
        o=g.mesh(v,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(5)],m);o.modifiers.new('s','SOLIDIFY').thickness=.14
    y=(B/2)*wd(X)+.06;z=D+sh(X)+.04
    for s in(1,-1):
        for i in range(n-1):g.rod((X[i]*L/2,s*y[i],z[i]),(X[i+1]*L/2,s*y[i+1],z[i+1]),.075,rail)
    return lambda x:(float((B/2)*wd(np.array(x))),float(D+sh(np.array(x))),float(-.35*D+D*1.35*.62+sh(np.array(x))*.79))
def raft():
    g=G('raft')
    for i in range(7):g.rod((-2.5+.25*math.sin(i*2.1),(i-3)*.46,.12),(2.5+.3*math.cos(i*1.7),(i-3)*.46,.14),.235,LOG,.2,14,.07,i)
    for x in(-1.7,0,1.7):g.rod((x,-1.65,.4),(x,1.65,.42),.085,OLD,None,10,.05,int(x*9)+30)
    for x in(-1.7,1.7):
        for i in range(7):g.rod((x-.12,(i-3)*.46-.2,.36),(x+.12,(i-3)*.46+.2,.5),.03,ROPE)
    g.rod((.3,0,.2),(.32,.05,4.1),.085,OLD,.06,10,.05,4);g.sail((.32,.1,1.0),2.7,2.3,CL,2,.55,.45,True);g.rod((-2.2,.3,.5),(-3.6,.6,.0),.05,OLD);g.box((-1.1,.75,.62),(.6,.5,.42),OLD,.3);g.jar((-1.2,-.7,.45),.25);return g
def small():
    g=G('small');e=hull(g,7.2,2.5,.95,NEW,DARK,5);g.rod((.7,0,.2),(.62,0,6.1),.11,OLD,.07,12);g.sail((.68,.16,1.5),4.1,3.0,CL,5,.5,.6)
    g.box((-1.8,0,.85),(1.7,1.7,.09),OLD);g.rod((-3.3,.2,1.45),(-5.2,.55,-.3),.07,OLD);g.lamp((-2.9,-.5,2.0),.8);g.rod((-2.9,-.5,.6),(-2.9,-.5,2.3),.035,OLD);g.jar((1.9,.4,.55),.3);g.box((2.3,-.35,.75),(.65,.55,.45),OLD,.2);return g
def mid():
    g=G('mid');e=hull(g,11,3.7,1.35,OLD,DARK,6);
    for x,h,w,b in((-1.2,7.6,4.3,7),(3.0,5.4,3.0,5)):g.rod((x,0,.2),(x-.12,0,h+1.9),.15,OLD,.09,12);g.sail((x,.22,2.1),h-1.2,w,CL2 if x<0 else CL,b,.52,.75)
    for sg in(1,-1):   # 초가지붕 선실
        g.box((-3.4,sg*.62,2.55),(2.5,1.5,.16),STRAW,0,0,-sg*.55,.05)
    g.box((-3.4,0,1.65),(2.2,1.9,1.25),NEW)
    for p in((-4.9,1.0,2.6),(4.7,.0,2.9)):g.lamp(p,1.);g.rod((p[0],p[1],1.),(p[0],p[1],p[2]+.3),.04,OLD)
    for i in range(3):g.jar((1.1+.6*i,-.9,1.0),.32)
    g.box((.6,.9,1.25),(1.,.8,.6),NEW,.1);g.rod((-5.4,.2,2.2),(-7.7,.6,-.4),.09,OLD);return g
def big():
    g=G('big');e=hull(g,16,5.4,1.9,DARK,OLD,7,(.62,.42));
    g.box((-.6,0,2.75),(11,5.1,.14),OLD)
    for sg in(1,-1):   # 윗층 난간과 방패판
        for i in range(11):g.box((-5.8+i*1.04,sg*2.58,3.35),(.98,.1,1.05),NEW if i%2 else OLD)
        for i in range(4):g.rod((-4.4+i*2.4,sg*2.3,2.2),(-5.6+i*2.4,sg*5.2,-.3),.06,OLD);g.box((-5.75+i*2.4,sg*5.55,-.45),(.55,.05,.9),OLD,0,.3,sg*-1.05)
    g.box((-3.0,0,4.0),(2.9,2.7,1.5),NEW)
    for sg in(1,-1):
        g.box((-3.0,sg*.98,5.2),(3.7,2.1,.2),DARK,0,0,-sg*.5,.05)
    for x,h,w,b,m in((.9,10.4,5.6,9,CL),(5.0,7.4,4.0,6,CL2)):g.rod((x,0,1),(x-.15,0,h+2.2),.2,OLD,.12,12);g.sail((x,.3,4.2),h-3.0,w,m,b,.52,1.)
    for p in((-7.1,1.6,4.6),(-7.1,-1.6,4.6),(7.3,0,4.4),(-1.2,-2.4,4.7)):g.lamp(p,1.25);g.rod((p[0],p[1],2.4),(p[0],p[1],p[2]+.3),.05,IRON)
    g.box((7.0,0,3.2),(1.3,.55,.55),IRON);g.rod((7.4,0,3.35),(8.9,0,3.6),.16,IRON,.2);return g

# scale: 한 칸 크기, lift: 물에 뜨는 높이, deck: 선장이 서는 자리(블렌더 좌표 x, 높이), mast: 돛대 자리와 높이, lamp: 등불 자리
BOATS={'raft':(raft,3.0,.02,(-1.55,.40),(.31,4.1)),'small':(small,2.6,-.12,(-1.8,.90),(.66,6.1)),'mid':(mid,2.45,-.12,(.9,.62),(-1.25,9.5)),'big':(big,2.3,-.12,(-5.3,2.82),(.85,12.6))}
for k,(fn,sc_,lift,deck,mast) in BOATS.items():
    before=set(bpy.data.objects);g=fn();objs=[x for x in bpy.data.objects if x not in before and x.type=='MESH'];sails=[x for x in objs if x.data.materials and x.data.materials[0].name.startswith('cloth') and len(x.data.polygons)>200];rest=[x for x in objs if x not in sails]
    # 등대처럼 밝은 등불 자리는 색으로 남기고, 화면에서 밤에 밝힌다
    lamps=[[float(a) for a in x.location] for x in rest if x.data.materials[0].name=='lamp']
    for part,ls in(('hull',rest),('sail',sails)):
        bpy.ops.object.select_all(action='DESELECT')
        for x in ls:
            x.parent=None;x.select_set(True);bpy.context.view_layer.objects.active=x
        bpy.ops.object.convert(target='MESH')
        if len(ls)>1:bpy.ops.object.join()
        o=bpy.context.view_layer.objects.active;bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
        for p in o.data.materials:   # 등불은 스스로 빛나지 않게 굽는다
            if p.name=='lamp':p.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=0
        BOATS_O=o;bake(o);out(k+'_'+part,o,lambda p:np.stack([-p[:,1],p[:,2]+lift,-p[:,0]],-1)*sc_,{'scale':sc_,'deck':[round((deck[1]+lift)*sc_,2),round(-deck[0]*sc_,2)],'mast':[round(-mast[0]*sc_,2),round(mast[1]*sc_,2)],'lamps':[[round(-a[1]*sc_,2),round((a[2]+lift)*sc_,2),round(-a[0]*sc_,2)] for a in lamps]})
    for x in [x for x in bpy.data.objects if x not in before]:bpy.data.objects.remove(x)
# ── 쓰기 ── 처음 필요한 것(섬, 뗏목, 돛단배)과 나중 배(쌍돛 어선, 수호선)를 나눠, 첫 화면이 가볍게 뜨게 한다.
def write(fn,items):
    head=[];blob=b''
    for name,p,c,t,ex in items:
        lo,hi=p.min(0),p.max(0);sp=np.maximum(hi-lo,1e-6);pq=np.round((p-lo)/sp*65535-32768).astype('<i2');cq=np.c_[np.round(np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)*255),np.full(len(c),255)].astype('u1');wide=len(p)>65535;tq=t.astype('<u4' if wide else '<u2')
        e={'name':name,'n':len(p),'i':len(t),'lo':[round(float(a),4) for a in lo],'size':[round(float(a),4) for a in sp],'wide':wide,**ex}
        for key,b in(('p',np.c_[pq,np.zeros(len(pq),'<i2')].astype('<i2').tobytes()),('c',cq.tobytes()),('t',tq.tobytes())):
            blob+=b'\0'*(-len(blob)%4);e[key]=len(blob);blob+=b
        head.append(e)
    j=json.dumps({'v':1,'meshes':head},separators=(',',':')).encode();j+=b' '*(-len(j)%4);open(os.path.join(CAMP,fn),'wb').write(struct.pack('<I',len(j))+j+blob);print(fn,(4+len(j)+len(blob))//1024,'KB')
write('world.bin',[x for x in OUT if x[0].split('_')[0] in('island','raft','small')]);write('fleet.bin',[x for x in OUT if x[0].split('_')[0] in('mid','big')])
