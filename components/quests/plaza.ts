import * as T from "three"
import { assetPath } from "@/lib/utils"
import { paintEffects } from "./effects"
import { orbit, type Night } from "./night"

export function plaza(el:HTMLCanvasElement,effects:HTMLCanvasElement,hero:number,reduced:boolean){
  const ink=effects.getContext("2d")!
  const renderer=new T.WebGLRenderer({canvas:el,alpha:false,antialias:true,powerPreference:"high-performance"})
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-9,9,10,-10,.1,100)
  scene.background=new T.Color("#22184b")
  scene.add(new T.HemisphereLight(0xfffaff,0xff9ad6,1.9))
  const key=new T.DirectionalLight(0xfff5d6,2.35);key.position.set(-4,8,3);scene.add(key)
  const rim=new T.DirectionalLight(0x98faff,2.1);rim.position.set(4,4,-4);scene.add(rim)
  const floor=new T.TextureLoader().load(assetPath("/cafe/field-survivor.webp"))
  floor.colorSpace=T.SRGBColorSpace
  const ground=new T.Mesh(new T.PlaneGeometry(32,32),new T.MeshBasicMaterial({map:floor}))
  ground.rotation.x=-Math.PI/2;scene.add(ground)
  const resources=new Set<T.BufferGeometry|T.Material|T.Texture>()
  const keep=<A extends T.BufferGeometry|T.Material|T.Texture>(a:A)=>{resources.add(a);return a}
  keep(floor);keep(ground.geometry);keep(ground.material)
  const ball=keep(new T.SphereGeometry(1,20,14)),cone=keep(new T.ConeGeometry(1,1,24))
  const cube=keep(new T.BoxGeometry()),donut=keep(new T.TorusGeometry(1,.06,8,48))
  const mat=new Map<string,T.MeshStandardMaterial>()
  function solid(parent:T.Object3D,geo:T.BufferGeometry,color:string,x:number,y:number,z:number,w:number,h=w,d=w){
    if(!mat.has(color))mat.set(color,keep(new T.MeshStandardMaterial({color,roughness:.55})))
    const mesh=new T.Mesh(geo,mat.get(color))
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh)
    return mesh
  }
  // Four confectionery arcades frame the playable town square.
  for(let k=0;k<4;k++){
    const lane=new T.Group()
    lane.rotation.y=k*Math.PI/2;scene.add(lane)
    solid(lane,cube,"#ffb5dd",0,.08,-14.6,29,.24,.37)
    for(let i=-4;i<=4;i++){
      const x=i*3.5,tone=["#f27eb8","#76dbee","#a289fe"][(i+4)%3]
      solid(lane,cube,"#7563af",x,1,-17,3.2,2,3.8)
      solid(lane,cone,tone,x,2.78,-17,2.48,2.05,2.4)
      solid(lane,ball,"#ffe396",x,3.85,-17,.24)
      for(const a of [-.62,.62])solid(lane,cube,"#ffce80",x+a,1.18,-15,.56,.8,.12)
      solid(lane,ball,tone,x,.38,-14.8,.56)
    }
  }
  const cat=new T.Group();scene.add(cat);cat.scale.setScalar(1.12)
  const fur=["#3a3257","#ffa643","#fff6ef","#312549"][hero],cloth=["#9b4cfd","#20c7b1","#fb62a6","#ffb819"][hero]
  const head=new T.Group();cat.add(head);head.position.set(0,.97,0)
  solid(cat,cone,cloth,0,.52,-.11,.56,.82,.48)
  solid(cat,ball,fur,0,.53,.09,.39,.46,.33)
  solid(cat,ball,"#fff1e4",0,.51,.3,.27,.3,.12)
  solid(head,ball,fur,0,0,0,.65,.53,.52)
  solid(head,ball,"#fff5ec",0,-.17,.423,.282,.159,.111)
  solid(head,ball,"#f46f8d",0,-.102,.533,.066,.042,.042)
  const feet:T.Mesh[]=[]
  for(const s of [-1,1]){
    solid(head,cone,fur,.42*s,.39,0,.24,.53,.18).rotation.z=-s*.31
    solid(head,cone,"#ff9eaf",.42*s,.41,.085,.15,.35,.12).rotation.z=-s*.31
    solid(head,ball,"#251735",s*.247,.015,.477,.085,.103,.05)
    solid(head,ball,"#ffffff",s*.247-.02,.054,.525,.032)
    solid(head,ball,"#fb929d",s*.38,-.09,.414,.075,.03,.034)
    feet.push(solid(cat,ball,"#fff2e6",s*.21,.15,.18,.148,.135,.2))
    solid(cat,ball,fur,s*.344,.56,.26,.138,.196,.134)
  }
  solid(cat,ball,cloth,0,.69,.04,.47,.17,.44)
  solid(cat,ball,"#ffd23f",0,.63,.476,.112)
  if(hero===2){
    for(let i=-1;i<=1;i++)solid(head,cone,"#ffbd42",i*.16,.552,0,.11,i===0?.39:.27)
    solid(head,ball,"#ff5caf",0,.55,.1,.07)
  }else{
    const hat=new T.Group();hat.position.set(-.115,.485,-.09);hat.rotation.z=.21;head.add(hat)
    solid(hat,ball,cloth,0,0,0,.62,.06,.47)
    solid(hat,cone,cloth,0,.25,0,.429,.643,.391)
    solid(hat,ball,"#ffd450",0,.135,.304,.113)
    solid(hat,ball,"#ffe192",0,.58,0,.075)
  }
  const tail=solid(cat,ball,fur,0,.48,-.5,.105,.105,.39)
  const atlas=keep(new T.TextureLoader().load(assetPath("/cafe/quest-icons.webp")))
  atlas.colorSpace=T.SRGBColorSpace
  // Every gem, enemy and projectile shares one atlas and one draw call.
  const max=1024,geo=keep(new T.BufferGeometry())
  const attr=(width:number)=>new T.BufferAttribute(new Float32Array(max*4*width),width).setUsage(T.DynamicDrawUsage)
  const pos=attr(3),uv=attr(2),tint=attr(3)
  geo.setAttribute("position",pos);geo.setAttribute("uv",uv);geo.setAttribute("color",tint)
  const indices:number[]=[]
  for(let i=0;i<max*4;i+=4)indices.push(i,i+1,i+2,i,i+2,i+3)
  geo.setIndex(indices)
  const batch=new T.Mesh(geo,keep(new T.MeshBasicMaterial({map:atlas,vertexColors:true,transparent:true,depthWrite:false})))
  batch.frustumCulled=false;batch.renderOrder=2;scene.add(batch)
  const loops:T.Mesh[]=[]
  const plane=keep(new T.CircleGeometry(1,14));plane.rotateX(-Math.PI/2)
  const shade=keep(new T.MeshBasicMaterial({transparent:true,opacity:.29,color:0x100728,depthWrite:false}))
  const shadows=new T.InstancedMesh(plane,shade,200)
  shadows.frustumCulled=false;scene.add(shadows)
  const matrix=new T.Matrix4()
  const inks=new Map<string,T.MeshBasicMaterial>()
  let a=0,b=0,c=0
  const cos=24/Math.hypot(24,15),sin=15/Math.hypot(24,15)
  function sprite(n:number,x:number,z:number,h:number,size:number,flash=false){
    if(a>=max)return
    const k=a++*4
    for(let j=0;j<4;j++){
      const right=Number(j===1||j===2),top=Number(j>=2)
      const dy=(top-.5)*size
      pos.setXYZ(k+j,x+(right-.5)*size,h+sin*dy,z-cos*dy)
      uv.setXY(k+j,(n%6+right*.988+.006)/6,(5-Math.floor(n/6)+top*.988+.006)/6)
      tint.setXYZ(k+j,flash?2:1,flash?1.7:1,flash?1.45:1)
    }
  }
  function shadow(x:number,z:number,size:number){
    if(c>=200)return
    matrix.makeScale(size,1,size*.72).setPosition(x,.014,z)
    shadows.setMatrixAt(c++,matrix)
  }
  function ring(x:number,z:number,size:number,color:string){
    if(!inks.has(color))inks.set(color,keep(new T.MeshBasicMaterial({color})))
    if(!loops[b]){const m=new T.Mesh(donut,inks.get(color));m.rotation.x=-Math.PI/2;scene.add(m);loops.push(m)}
    const m=loops[b++];m.material=inks.get(color)!;m.visible=true;m.scale.setScalar(size);m.position.set(x,.068,z)
  }
  let prevW=0,prevH=0
  function render(r:Night,moving:boolean){
    const w=el.clientWidth,h=el.clientHeight
    if(!w||!h)return
    if(w!==prevW||h!==prevH){
      prevW=w;prevH=h
      renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(1450000/(w*h))))
      renderer.setSize(w,h,false)
      effects.width=el.width;effects.height=el.height
      const vh=Math.max(11.8,Math.min(24,15*h/w+6))
      camera.top=vh/2;camera.bottom=-vh/2;camera.left=-vh*w/h/2;camera.right=-camera.left
      camera.updateProjectionMatrix()
    }
    // Orthographic camera and tilted face keep the kitten readable when moving up.
    const px=r.x*.95,py=r.y*.90
    camera.position.set(px,24,py+15);camera.lookAt(px,0,py)
    const t=reduced?0:r.time
    const stride=moving?Math.sin(t*19):0
    cat.position.set(r.x,.08+Math.abs(stride)*.085+Math.sin(t*4)*.03,r.y)
    cat.rotation.set(-.26,r.face*.32,-stride*.055)
    head.rotation.x=-.64
    tail.rotation.y=Math.sin(t*5)*.64
    feet[0].position.z=.16+stride*.2;feet[1].position.z=.16-stride*.2
    a=b=c=0
    shadow(r.x,r.y,.73)
    ring(r.x,r.y,r.guard?.9:.74,r.guard?"#80fff6":"#fff2a0")
    for(const p of r.drops)sprite(14,p.x,p.y,.19,p.value>1?.43:.34)
    if(r.dash)for(let i=1;i<5;i++)sprite(12,r.x-r.dx*i*.42,r.y-r.dy*i*.42,.35,.6-i*.09)
    for(const m of r.mobs){
      const z=m.size
      shadow(m.x,m.y,z*.95)
      sprite(m.id+30,m.x,m.y,z+.13+Math.sin(t*4+m.x)*.083,z*2.68*(m.flash>0?1.14:1),m.flash>0)
      if(m.wind>0||m.boss)ring(m.x,m.y,z*1.1,m.wind>0?"#ff5545":m.frost>0?"#5dfbff":"#ffc642")
      if(m.wind>0)sprite(3,m.x,m.y,2*z+.6,.54)
    }
    for(const p of r.shots)if(p.kind<0||(p.x-r.x)**2+(p.y-r.y)**2>.72)sprite(p.kind<0?3:p.kind===4?5:12,p.x,p.y,.47,p.kind<0?.65:.56)
    for(const p of orbit(r))sprite(3,p.x,p.y,.5,.74)
    geo.setDrawRange(0,a*6)
    pos.needsUpdate=uv.needsUpdate=tint.needsUpdate=true
    shadows.count=c;shadows.instanceMatrix.needsUpdate=true
    for(;b<loops.length;b++)loops[b].visible=false
    renderer.render(scene,camera)
    paintEffects(ink,r,px,py,el.height/(2*camera.top),cos,sin,reduced)
  }
  return {render,dispose(){shadows.dispose();resources.forEach(o=>o.dispose());renderer.dispose()}}
}
