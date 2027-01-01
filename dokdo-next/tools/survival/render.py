"""「독도에서 살아남기」 배경을 블렌더로 그린다.
쓰는 법: pip install bpy numpy 뒤  python tools/survival/render.py <day|dusk|night> <0|1> <폭> <높이> <계산 횟수> <나갈 파일>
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
E=bpy.data.objects.new('raft',None);S.collection.objects.link(E)
for k in('raft_hull','raft_sail'):o=mesh(k,*load(M[k]));o.parent=E
E.location=(*raft,.5);E.rotation_euler=(.03,-.02,math.radians(az)-.55)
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
if full:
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
    l=bpy.data.lights.new('lamp','POINT');l.energy=2300 if mode=='night' else 700;l.color=(1,.55,.2);l.shadow_soft_size=.3;o=bpy.data.objects.new('lamp',l);S.collection.objects.link(o);o.parent=E;o.location=at(hx,LP[1],1.16)
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);S.collection.objects.link(co);S.camera=co;cam.sensor_fit='VERTICAL';cam.angle=math.radians(52);cam.clip_end=40000
p=raft+d*50-side*2.5;co.location=(*p,15);t=Vector((*(raft-d*60-side*1),1));co.rotation_euler=(t-co.location).to_track_quat('-Z','Y').to_euler()
if len(sys.argv)>7 and sys.argv[7]: # 멀리서 내려다본 장면(1/1 교수님: "멀리서도 잡아주는 버드뷰"). 값: 뒤로,높이,앞을 보는 거리,화각
    bk,hi,fw,fv=map(float,sys.argv[7].split(','));cam.angle=math.radians(fv);co.location=(*(raft+d*bk),hi);t=Vector((*(raft-d*fw),0));co.rotation_euler=(t-co.location).to_track_quat('-Z','Y').to_euler()
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.render.resolution_x=W;S.render.resolution_y=H;S.render.filepath=fn;S.render.image_settings.file_format='PNG';bpy.ops.render.render(write_still=True)
