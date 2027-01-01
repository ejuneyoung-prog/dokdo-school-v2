"""「독도에서 살아남기」 배경을 블렌더로 그린다.
쓰는 법: pip install bpy numpy 뒤  python tools/survival/render.py <day|dusk|night> <0|1> <폭> <높이> <계산 횟수> <나갈 파일>
바닷가 장면은 RAFT_OUT=-55 RAFT_SIDE=40 을 두고 끝에 cove를 붙인다: 0 빈 바닷가, 1 가족과 삽살개, 2 다 만든 뗏목. BAND=.44,.72 는 그 높이만 그린다(빠르다).
0은 빈 뗏목, 1은 지붕·빗물통·닻줄·무전기를 모두 단 뗏목. 카메라가 같으므로 게임은 만든 것이 있는 자리만 1번 그림으로 바꿔 보여 준다.
섬과 뗏목은 독도 코리아 월드의 구운 모형(camp/world.bin)이다. 높이표의 출처가 기록되어 있지 않으니 실제로 잰 지형이라고 적지 않는다."""
import os
import bpy,sys,struct,json,math,numpy as np
from mathutils import Vector
mode,az,full,W,H,spp,fn=sys.argv[1],300.,sys.argv[2]=='1',int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]),sys.argv[6]
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=spp;S.cycles.use_denoising=True;S.cycles.max_bounces=5
raw=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','camp','world.bin'),'rb').read();n=struct.unpack('<I',raw[:4])[0];head=json.loads(raw[4:4+n]);B=raw[4+n:]
def load(e):
    p=np.frombuffer(B,'<i2',e['n']*4,e['p']).reshape(-1,4)[:,:3].astype(float);p=(p+32768)/65535*np.array(e['size'])+np.array(e['lo']);c=np.frombuffer(B,'u1',e['n']*4,e['c']).reshape(-1,4)[:,:3]/255.;c=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
    t=np.frombuffer(B,'<u4' if e['wide'] else '<u2',e['i'],e['t']).reshape(-1,3);v=np.stack([p[:,0],-p[:,2],p[:,1]],-1);return v,c,t
def mesh(name,v,c,t,rough=.85,bump=0):
    m=bpy.data.meshes.new(name);m.from_pydata(v.tolist(),[],t.tolist());m.polygons.foreach_set('use_smooth',[True]*len(m.polygons));a=m.color_attributes.new('v','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.c_[c,np.ones(len(c))].astype(np.float32).ravel())
    o=bpy.data.objects.new(name,m);S.collection.objects.link(o);q=bpy.data.materials.new(name);q.use_nodes=True;N=q.node_tree;b=N.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=rough;x=N.nodes.new('ShaderNodeVertexColor');x.layer_name='v';N.links.new(x.outputs[0],b.inputs['Base Color'])
    if bump:
        tc=N.nodes.new('ShaderNodeTexCoord');z=N.nodes.new('ShaderNodeTexNoise');z.inputs['Scale'].default_value=.22;z.inputs['Detail'].default_value=12;z.inputs['Roughness'].default_value=.72;N.links.new(tc.outputs['Object'],z.inputs['Vector']);u=N.nodes.new('ShaderNodeBump');u.inputs['Strength'].default_value=.9;u.inputs['Distance'].default_value=bump;N.links.new(z.outputs[0],u.inputs['Height']);N.links.new(u.outputs[0],b.inputs['Normal'])
    m.materials.append(q);return o
M={e['name']:e for e in head['meshes']};iv,ic,it=load(M['island']);isl=mesh('island',iv,ic,it,.9,3)
Q=isl.data.materials[0].node_tree;ou=Q.nodes['Material Output'];cd=Q.nodes.new('ShaderNodeCameraData');mr=Q.nodes.new('ShaderNodeMapRange');mr.interpolation_type='SMOOTHSTEP';mr.inputs['From Min'].default_value=130;mr.inputs['From Max'].default_value=1100;mr.inputs['To Max'].default_value={'day':.55,'dusk':.72,'night':.5}[mode];em=Q.nodes.new('ShaderNodeEmission');em.inputs[0].default_value={'day':(.45,.6,.75,1),'dusk':(.62,.26,.2,1),'night':(.018,.034,.07,1)}[mode];mx=Q.nodes.new('ShaderNodeMixShader')
Q.links.new(cd.outputs['View Distance'],mr.inputs[0]);Q.links.new(mr.outputs[0],mx.inputs[0]);Q.links.new(Q.nodes['Principled BSDF'].outputs[0],mx.inputs[1]);Q.links.new(em.outputs[0],mx.inputs[2]);Q.links.new(mx.outputs[0],ou.inputs[0])
sh=iv[(iv[:,2]>0)];cen=np.array([(sh[:,0].min()+sh[:,0].max())/2,(sh[:,1].min()+sh[:,1].max())/2]);d=np.array([math.cos(math.radians(az)),math.sin(math.radians(az))])
R=(sh[:,:2]-cen)@d;raft=cen+d*(R.max()+float(os.environ.get('RAFT_OUT','150')))+np.array([-d[1],d[0]])*float(os.environ.get('RAFT_SIDE','0'));side=np.array([-d[1],d[0]])
cove=len(sys.argv)>7 and sys.argv[7]=='cove' # 섬에서 시작하는 장면: 절벽 밑 바닷가의 모닥불, 천막, 가족, 삽살개, 만드는 중인 뗏목
W_=lambda a,b,z:Vector((*(raft+side*a-d*b),z)) # 화면 오른쪽 a, 섬 쪽 b, 높이 z
E=bpy.data.objects.new('raft',None);S.collection.objects.link(E)
PART={}
for k in('raft_hull','raft_sail'):
    o=mesh(k,*load(M[k]));o.parent=E;PART[k]=o
E.location=(*raft,.5);E.rotation_euler=(.03,-.02,math.radians(az)-.55)
if cove:
    E.location=W_(5.7,8.6,1.15);E.scale=(.5,)*3;E.rotation_euler=(.04,.03,math.radians(az)-.5)
    if sys.argv[2]!='2':
        for o in PART.values():o.hide_render=True
# 뗏목 위 물건. (길이 x, 너비 y, 높이 z)는 뗏목 모형의 자리다.
def pbr(n,c,ro=.8,em=0):
    q=bpy.data.materials.new(n);q.use_nodes=True;b=q.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=ro
    if em:b.inputs['Emission Color'].default_value=(*c,1);b.inputs['Emission Strength'].default_value=em
    else:
        T=q.node_tree;z=T.nodes.new('ShaderNodeTexNoise');z.inputs['Scale'].default_value=6;z.inputs['Detail'].default_value=8;u=T.nodes.new('ShaderNodeBump');u.inputs['Strength'].default_value=.5;u.inputs['Distance'].default_value=.05;T.links.new(z.outputs[0],u.inputs['Height']);T.links.new(u.outputs[0],b.inputs['Normal'])
    return q
WOOD,CLOTH,ROPE,IRON,ORANGE=pbr('wood_',(.17,.095,.045)),pbr('cloth_',(.52,.40,.24),.95),pbr('rope_',(.42,.31,.16)),pbr('iron_',(.06,.065,.07),.4),pbr('orange_',(.75,.16,.02),.5)
at=lambda x,y,z:Vector((-y*3,x*3,z*3+.06))
def add(o,m):o.data.materials.clear();o.data.materials.append(m);o.parent=E;return o
def rod(a,b,rad,m):
    a,b=at(*a),at(*b);bpy.ops.mesh.primitive_cylinder_add(vertices=14,radius=rad*3,depth=(b-a).length,location=(a+b)/2,rotation=(b-a).to_track_quat('Z','Y').to_euler());return add(bpy.context.object,m)
def quad(ps,m):
    n=9;P=[at(*p) for p in ps];v=[];rg=np.random.default_rng(4)
    for i in range(n):
        for j in range(n):
            a,b=i/(n-1),j/(n-1);p=(P[0]*(1-a)+P[1]*a)*(1-b)+(P[3]*(1-a)+P[2]*a)*b;v.append(p+Vector((0,0,-.35*math.sin(a*math.pi)*math.sin(b*math.pi)+.04*rg.normal())))
    q=bpy.data.meshes.new('q');q.from_pydata(v,[],[(i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j) for i in range(n-1) for j in range(n-1)]);q.polygons.foreach_set('use_smooth',[True]*len(q.polygons));o=bpy.data.objects.new('q',q);S.collection.objects.link(o);o.modifiers.new('s','SOLIDIFY').thickness=.09;return add(o,m)
if full and not cove:
    for y in(-1.35,1.35):
        rod((-2.35,y,.3),(-2.35,y*.0,1.75),.05,WOOD);rod((-.5,y,.3),(-.5,0,1.75),.05,WOOD)
    rod((-2.5,0,1.75),(-.35,0,1.75),.055,WOOD)
    for y in(-1.42,1.42):quad([(-2.45,0,1.8),(-.4,0,1.8),(-.4,y,.62),(-2.45,y,.62)],CLOTH)
    bpy.ops.mesh.primitive_cylinder_add(vertices=26,radius=1.15,depth=2.1,location=at(1.75,.75,.78));add(bpy.context.object,WOOD)
    for z in(.55,1.0):bpy.ops.mesh.primitive_torus_add(major_radius=1.17,minor_radius=.07,location=at(1.75,.75,z));add(bpy.context.object,IRON)
    for k in range(4):bpy.ops.mesh.primitive_torus_add(major_radius=.95-.05*k,minor_radius=.13,location=at(1.35,-.95,.5+.075*k));add(bpy.context.object,ROPE)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.62,location=at(2.05,-.85,.68));add(bpy.context.object,ORANGE)
    rod((.31,0,4.0),(.31,0,5.35),.022,IRON)
    for z,w in((4.55,.55),(4.85,.42),(5.15,.3)):rod((.31-w,0,z),(.31+w,0,z),.018,IRON)
# 바닷가 장면
def ball(p,sc,m,rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=14,radius=1,location=p,rotation=rot);o=bpy.context.object;o.scale=sc;o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons));o.data.materials.append(m);return o
def stick(a,b,rad,m,tip=None):
    a,b=Vector(a),Vector(b);bpy.ops.mesh.primitive_cone_add(vertices=20,radius1=rad,radius2=rad if tip is None else tip,depth=(b-a).length,location=(a+b)/2,rotation=(b-a).to_track_quat('Z','Y').to_euler());o=bpy.context.object;o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons));o.data.materials.append(m);return o
def heap(name,parts,m): # 여러 조각을 한 덩어리로(빠르다). parts: (점들, 면들)
    v,t=[],[]
    for a,b in parts:k=len(v);v+=a;t+=[tuple(x+k for x in q) for q in b]
    q=bpy.data.meshes.new(name);q.from_pydata(v,[],t);q.polygons.foreach_set('use_smooth',[True]*len(q.polygons));o=bpy.data.objects.new(name,q);S.collection.objects.link(o);o.data.materials.append(m);return o
def tuft(a,b,rad): # 털 한 가닥: 세모뿔
    a,b=Vector(a),Vector(b);z=(b-a).normalized();x=z.orthogonal().normalized();y=z.cross(x);return [tuple(a+(x*math.cos(t)+y*math.sin(t))*rad) for t in(0,2.1,4.2)]+[tuple(b)],[(0,1,3),(1,2,3),(2,0,3)]
def rock(p,sc,rg): # 조약돌 하나
    v=[];f=[]
    for i in range(6):
        for j in range(9):a,b=math.pi*i/5,6.283*j/9;k=1+.1*rg.normal();v.append((p[0]+sc[0]*k*math.sin(a)*math.cos(b),p[1]+sc[1]*k*math.sin(a)*math.sin(b),p[2]+sc[2]*math.cos(a)))
    for i in range(5):
        for j in range(9):f.append((i*9+j,(i+1)*9+j,(i+1)*9+(j+1)%9,i*9+(j+1)%9))
    return v,f
if cove:
    rg=np.random.default_rng(11);nx,ny=150,110;v=[];c=[]
    for j in range(ny):
        for i in range(nx):
            a,b=-34+68*i/(nx-1),-9+50*j/(ny-1);edge=-5.2+1.1*math.sin(a*.33)+.6*math.sin(a*.9+1);h=max(-2.2,min(1.05,(b-edge)*.36))+.10*math.sin(a*1.7+b)+.09*math.sin(b*2.3-a*.6)+.10*rg.normal()+max(0,b-15)*.22;v.append(tuple(W_(a,b,h)))
            w=np.clip((h-.05)/.5,0,1);g=.9+.25*rg.random();c.append(np.array((.045,.040,.034))*(1-w)*g+np.array((.115,.098,.078))*w*g*(.8+.35*math.sin(a*2.1+b*1.3)*math.sin(b*1.9-a)))
    mesh('shore',np.array(v),np.array(c),np.array([t for j in range(ny-1) for i in range(nx-1) for k in[j*nx+i] for t in((k,k+1,k+nx+1),(k,k+nx+1,k+nx))]),.95,.5)
    STONE=pbr('stone',(.16,.145,.125),.95)
    RK=[]
    for _ in range(520):
        a,b=rg.uniform(-22,22),rg.uniform(-4.5,17)
        if -10<a<10 and -2<b<11 and rg.random()<.8:continue
        q=rg.uniform(.12,.6)*(2.2 if b>12 else 1);RK.append(rock(W_(a,b,.95),(q,q*rg.uniform(.6,1),q*rg.uniform(.45,.8)),rg))
    heap('rocks',RK,STONE)
    for k in range(11):t=k/11*6.283;ball(W_(-.6+.95*math.cos(t),2.2+.75*math.sin(t),1.15),(.27,.24,.2),STONE)
    for k in range(5):t=k*1.256;stick(W_(-.6+.7*math.cos(t),2.2+.6*math.sin(t),1.1),W_(-.6-.1*math.cos(t),2.2,1.95),.1,WOOD)
    fl=pbr('fire',(1,.42,.08),.5,14 if mode!='day' else 5)
    for a,z,q in((-.6,1.75,.34),(-.82,1.6,.24),(-.4,1.6,.24)):ball(W_(a,2.2,z),(q,q,q*2.0),fl).visible_shadow=False
    l=bpy.data.lights.new('fire','POINT');l.energy={'day':250,'dusk':1500,'night':3600}[mode];l.color=(1,.5,.18);l.shadow_soft_size=.5;o=bpy.data.objects.new('fire',l);S.collection.objects.link(o);o.location=W_(-.6,1.9,2.7)
    # 천막: 부서진 배의 돛천으로 친 것이라 처음부터 있다
    for b in(4.2,8.2):stick(W_(-8.3,b+2,1),W_(-6.3,b+2,4.7),.11,WOOD);stick(W_(-4.3,b+2,1),W_(-6.3,b+2,4.7),.11,WOOD)
    stick(W_(-6.3,5.9,4.65),W_(-6.3,10.6,4.65),.1,WOOD)
    for s_ in(-1,1):
        v=[];n=12
        for i in range(n):
            for j in range(n):u_,w_=i/(n-1),j/(n-1);v.append(tuple(W_(-6.3+s_*2.35*u_,6+4.4*w_,4.7-3.6*u_-.28*math.sin(u_*math.pi)*math.sin(w_*math.pi))))
        q=bpy.data.meshes.new('tent');q.from_pydata(v,[],[(i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j) for i in range(n-1) for j in range(n-1)]);q.polygons.foreach_set('use_smooth',[True]*len(q.polygons));o=bpy.data.objects.new('tent',q);S.collection.objects.link(o);o.modifiers.new('s','SOLIDIFY').thickness=.08;o.data.materials.append(CLOTH)
    if full:
        SKIN,HAIR=pbr('skin',(.62,.36,.24),.6),pbr('hair',(.018,.013,.011),.5)
        def person(a,b,h,col,long=0,lean=0): # 담요를 두르고 앉은 사람
            C=pbr('cloak'+str(a),col,.95);stick(W_(a,b,.95),W_(a+lean*.3,b,.95+h*.72),h*.36,C,h*.15);ball(W_(a+lean*.3,b,.95+h*.66),(h*.21,h*.19,h*.13),C);ball(W_(a+lean*.34,b-.08,.95+h*.88),(h*.155,h*.155,h*.17),SKIN)
            ball(W_(a+lean*.34,b+.07,.95+h*.92),(h*.175,h*.17,h*.175),HAIR)
            if long:ball(W_(a+lean*.34,b+.2,.95+h*.74),(h*.17,h*.11,h*.22),HAIR)
            for e in(-1,1):ball(W_(a+lean*.34+e*h*.055,b-.08-h*.148,.95+h*.875),(h*.017,)*3,HAIR)
        person(-5.0,2.7,3.4,(.05,.13,.27),0,1);person(5.3,2.6,3.2,(.42,.08,.05),1,-1);person(-2.6,.9,2.5,(.50,.33,.04),0,.5)
        # 삽살개: 누런 털이 눈을 덮고, 까만 코와 처진 귀, 말려 올라간 꼬리가 보인다
        FUR,FUR2,DARK=pbr('fur',(.60,.38,.17),1),pbr('fur2',(.42,.25,.11),1),pbr('ear',(.20,.11,.05),1);da,db=1.95,.2;yaw=math.atan2(side[1],side[0])
        ball(W_(da+.15,db+.1,2.0),(.95,.58,.62),FUR2,(0,0,yaw));hx_,hz_=da-.95,2.95
        ball(W_(hx_,db-.1,hz_),(.55,.5,.5),FUR);ball(W_(hx_-.16,db-.55,hz_-.14),(.27,.3,.22),FUR);ball(W_(hx_-.19,db-.86,hz_-.08),(.115,.09,.09),HAIR);ball(W_(hx_-.17,db-.74,hz_-.3),(.10,.10,.07),pbr('tongue',(.6,.12,.12),.5))
        for e in(-1,1):ball(W_(hx_+e*.47,db-.05,hz_-.12),(.15,.2,.42),DARK,(0,0,yaw));ball(W_(hx_-.13+e*.19,db-.55,hz_+.08),(.055,)*3,HAIR)
        for a,b in((-.55,-.28),(-.5,.28),(.75,-.28),(.75,.28)):stick(W_(da+a,db+b,.95),W_(da+a,db+b,1.9),.2,FUR)
        for k in range(7):t=k/6;ball(W_(da+1.0+.32*math.sin(t*2.6),db+.1,2.35+t*.95),(.2,.2,.22),FUR)
        for cen_,R_,n_,L_,F_ in((W_(da+.15,db+.1,2.0),(.97,.6,.64),520,.5,FUR),(W_(hx_,db-.1,hz_),(.54,.5,.5),200,.34,FUR)):
            TF=[[],[]]
            for _ in range(n_*3):
                n3=rg.normal(size=3);n3/=np.linalg.norm(n3)
                if cen_.z>2.5 and n3[1]<-.35 and n3[2]<.35:continue
                q=cen_+Vector((*(side*n3[0]*R_[0]-d*n3[1]*R_[1]),n3[2]*R_[2]));o3=Vector((*(side*n3[0]-d*n3[1]),n3[2]));TF[rg.random()>.7].append(tuft(q,q+o3*L_*.3+Vector((0,0,-L_*(.8 if n3[2]<.8 else .25))),.06))
            heap('fur_',TF[0],F_);heap('fur_',TF[1],FUR2)
# 바다
bpy.ops.mesh.primitive_grid_add(x_subdivisions=420,y_subdivisions=420,size=520,location=(*(raft-d*60),0));near=bpy.context.object;m=near.data;v=np.empty(len(m.vertices)*3);m.vertices.foreach_get('co',v);v=v.reshape(-1,3);X,Y=v[:,0]+raft[0],v[:,1]+raft[1];f=np.clip((250-np.hypot(v[:,0],v[:,1]))/80,0,1);z=0
for L,h,a in((96,.5,.3),(57,.34,1.2),(33,.22,2.3),(19,.11,.7),(9,.07,1.9),(5,.04,2.9)):z=z+h*np.sin((X*math.cos(a+az)+Y*math.sin(a+az))*6.283/L+a*5)
v[:,2]=z*f;m.vertices.foreach_set('co',v.ravel());m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
bpy.ops.mesh.primitive_plane_add(size=30000,location=(0,0,-.75));far=bpy.context.object
q=bpy.data.materials.new('sea');q.use_nodes=True;N=q.node_tree;b=N.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.006,.045,.055,1);b.inputs['Roughness'].default_value=.09;b.inputs['IOR'].default_value=1.33
tc=N.nodes.new('ShaderNodeNewGeometry');u=None
for sc,di in((.09,.7),(.4,.22),(1.6,.05)):
    z=N.nodes.new('ShaderNodeTexNoise');z.inputs['Scale'].default_value=sc;z.inputs['Detail'].default_value=6;N.links.new(tc.outputs['Position'],z.inputs['Vector']);w=N.nodes.new('ShaderNodeBump');w.inputs['Distance'].default_value=di*3;w.inputs['Strength'].default_value=.55;N.links.new(z.outputs[0],w.inputs['Height'])
    if u:N.links.new(u.outputs[0],w.inputs['Normal'])
    u=w
N.links.new(u.outputs[0],b.inputs['Normal'])
for o in(near,far):o.data.materials.clear();o.data.materials.append(q)
# 하늘과 빛
wd=bpy.data.worlds.new('w');S.world=wd;wd.use_nodes=True;N=wd.node_tree;bg=N.nodes['Background'];back=math.atan2(-d[1],-d[0]) # 카메라가 보는 쪽
def sun(e,rel,st,col,ang=.02):
    l=bpy.data.lights.new('s','SUN');l.energy=st;l.color=col;l.angle=ang;o=bpy.data.objects.new('s',l);S.collection.objects.link(o);a=back+rel;v=Vector((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e)));o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
def sky(hor,mid,zen,sunv,glow,gc,stars,st):
    A=lambda k:N.nodes.new(k);L=N.links.new;tc=A('ShaderNodeTexCoord');s=A('ShaderNodeSeparateXYZ');L(tc.outputs['Generated'],s.inputs[0]);ra=A('ShaderNodeValToRGB');e=ra.color_ramp.elements;e[0].position=0;e[0].color=(*hor,1);e[1].position=.62;e[1].color=(*zen,1);k=e.new(.17);k.color=(*mid,1);L(s.outputs[2],ra.inputs[0])
    dt=A('ShaderNodeVectorMath');dt.operation='DOT_PRODUCT';L(tc.outputs['Generated'],dt.inputs[0]);dt.inputs[1].default_value=sunv;pw=A('ShaderNodeMath');pw.operation='POWER';mxm=A('ShaderNodeMath');mxm.operation='MAXIMUM';mxm.inputs[1].default_value=0;L(dt.outputs['Value'],mxm.inputs[0]);L(mxm.outputs[0],pw.inputs[0]);pw.inputs[1].default_value=glow
    m=A('ShaderNodeMix');m.data_type='RGBA';m.blend_type='ADD';L(pw.outputs[0],m.inputs[0]);L(ra.outputs[0],m.inputs[6]);m.inputs[7].default_value=(*gc,1);out=m.outputs[2]
    if stars:
        vo=A('ShaderNodeTexVoronoi');vo.inputs['Scale'].default_value=95;L(tc.outputs['Generated'],vo.inputs['Vector']);lt=A('ShaderNodeMath');lt.operation='LESS_THAN';lt.inputs[1].default_value=.055;L(vo.outputs['Distance'],lt.inputs[0]);m2=A('ShaderNodeMix');m2.data_type='RGBA';m2.blend_type='ADD';L(lt.outputs[0],m2.inputs[0]);L(out,m2.inputs[6]);m2.inputs[7].default_value=(.55,.62,.75,1);out=m2.outputs[2]
    L(out,bg.inputs[0]);bg.inputs[1].default_value=st
if mode=='dusk':
    a=back+.2;sky((.95,.3,.1),(.5,.17,.2),(.07,.075,.2),(math.cos(a)*.997,math.sin(a)*.997,.07),14,(1.6,.55,.12),0,.75);sun(math.radians(5),.62,2.4,(1,.42,.16));sun(math.radians(20),2.6,.5,(.6,.5,.9),.5)
elif mode=='day':
    k=N.nodes.new('ShaderNodeTexSky');k.sky_type='MULTIPLE_SCATTERING';k.sun_disc=False;el=math.radians(38 if mode=='day' else 3.2);rel=2.2 if mode=='day' else .62;k.sun_elevation=el;k.sun_rotation=math.pi/2-(back+rel);N.links.new(k.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=.13 if mode=='day' else .5
    sun(el,rel,3.2 if mode=='day' else 2.6,(1,.95,.86) if mode=='day' else (1,.42,.16));S.view_settings.exposure=0 if mode=='day' else .25
else:
    sky((.03,.055,.1),(.014,.028,.062),(.004,.009,.026),(0,0,1),50,(0,0,0),1,1.15);sun(math.radians(38),1.25,.75,(.55,.7,1));sun(math.radians(30),2.7,.18,(.5,.65,1))
LP=(-2.45,-1.45);rod((*LP,.3),(*LP,1.45),.035,WOOD);rod((*LP,1.42),(LP[0]+.3,LP[1],1.42),.025,WOOD);hx=LP[0]+.3
for x in(-.085,.085):
    for y in(-.085,.085):rod((hx+x,LP[1]+y,1.02),(hx+x,LP[1]+y,1.3),.012,IRON)
rod((hx,LP[1],1.0),(hx,LP[1],1.03),.13,IRON);rod((hx,LP[1],1.29),(hx,LP[1],1.34),.12,IRON);g=rod((hx,LP[1],1.05),(hx,LP[1],1.27),.06,pbr('flame',(1,.5,.14),.5,9 if mode!='day' else .4));g.visible_shadow=False
if mode!='day':
    l=bpy.data.lights.new('lamp','POINT');l.energy=0 if cove else 2300 if mode=='night' else 700;l.color=(1,.55,.2);l.shadow_soft_size=.3;o=bpy.data.objects.new('lamp',l);S.collection.objects.link(o);o.parent=E;o.location=at(hx,LP[1],1.16)
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);S.collection.objects.link(co);S.camera=co;cam.sensor_fit='VERTICAL';cam.angle=math.radians(52);cam.clip_end=40000
if cove:
    for o in list(E.children):
        if sys.argv[2]!='2' or o.name not in(PART['raft_hull'].name,PART['raft_sail'].name):o.hide_render=True
p=raft+d*50-side*2.5;co.location=(*p,15);t=Vector((*(raft-d*60-side*1),1));co.rotation_euler=(t-co.location).to_track_quat('-Z','Y').to_euler()
if cove:
    co.location=W_(-.2,-33,9.5);t=W_(-.2,20,5.2);co.rotation_euler=(t-co.location).to_track_quat('-Z','Y').to_euler()
elif len(sys.argv)>7 and sys.argv[7]: # 멀리서 내려다본 장면(1/1 교수님: "멀리서도 잡아주는 버드뷰"). 값: 뒤로,높이,앞을 보는 거리,화각
    bk,hi,fw,fv=map(float,sys.argv[7].split(','));cam.angle=math.radians(fv);co.location=(*(raft+d*bk),hi);t=Vector((*(raft-d*fw),0));co.rotation_euler=(t-co.location).to_track_quat('-Z','Y').to_euler()
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';bd=os.environ.get('BAND')
if bd:S.render.use_border=True;S.render.use_crop_to_border=False;S.render.border_max_y,S.render.border_min_y=[1-float(x) for x in bd.split(',')];S.render.border_min_x,S.render.border_max_x=0,1
S.render.resolution_x=W;S.render.resolution_y=H;S.render.filepath=fn;S.render.image_settings.file_format='PNG';bpy.ops.render.render(write_still=True)
