import * as T from "three"
import { assetPath } from "@/lib/utils"
import { orbit, type Night } from "./night"

function mosaic(){
  const canvas=document.createElement("canvas")
  canvas.width=canvas.height=2048
  const g=canvas.getContext("2d")!
  g.fillStyle="#2e2864";g.fillRect(0,0,2048,2048)
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
    const dx=x*64,dy=y*64
    g.fillStyle=["#49438d","#494891","#514898","#464894"][(x*x+3*y+x*y)%4]
    g.beginPath();g.roundRect(dx+1,dy+1,62,62,10);g.fill()
    g.strokeStyle="#8279c977";g.lineWidth=2;g.stroke()
    if((x*17+y*13)%7===0){
      g.save();g.translate(dx+32,dy+32)
      g.fillStyle="#9386e588"
      for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.beginPath();g.moveTo(-4,0);g.lineTo(0,-15);g.lineTo(4,0);g.lineTo(0,5);g.fill()}
      g.restore()
    }
  }
  const glow=g.createRadialGradient(1024,1024,40,1024,1024,1250)
  glow.addColorStop(0,"#4186cf80");glow.addColorStop(1,"#39245dcc")
  g.fillStyle=glow;g.fillRect(0,0,2048,2048)
  g.translate(1024,1024)
  for(const radius of [242,260,480,490,824]){
    g.beginPath();g.arc(0,0,radius,0,Math.PI*2)
    g.lineWidth=radius===260?11:3
    g.strokeStyle="#f6cda15e";g.stroke()
  }
  for(let i=0;i<12;i++){
    g.rotate(Math.PI/6)
    g.fillStyle="#ffe1ae70";g.beginPath();g.moveTo(0,218);g.lineTo(-11,250);g.lineTo(0,282);g.lineTo(11,250);g.fill()
    g.strokeStyle="#fff3d72e"
    g.beginPath();g.moveTo(0,226);g.lineTo(124,-57);g.lineTo(0,-109);g.stroke()
    g.beginPath();g.arc(0,480,14,0,Math.PI*2);g.fill()
  }
  g.lineWidth=7;g.strokeStyle="#ffc4e9";g.strokeRect(-907,-907,1814,1814)
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  return tex
}
export function plaza(el:HTMLCanvasElement,hero:number,reduced:boolean){
  const renderer=new T.WebGLRenderer({canvas:el,alpha:false,antialias:true,powerPreference:"high-performance"})
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-9,9,10,-10,.1,100)
  scene.background=new T.Color("#22184b")
  scene.add(new T.HemisphereLight(0xfffaff,0xff9ad6,1.9))
  const key=new T.DirectionalLight(0xfff5d6,2.35);key.position.set(-4,8,3);scene.add(key)
  const rim=new T.DirectionalLight(0x98faff,2.1);rim.position.set(4,4,-4);scene.add(rim)
  const floor=mosaic()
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
  const cat=new T.Group();scene.add(cat)
  const fur=["#3a3257","#ffa643","#fff6ef"][hero],cloth=["#9b4cfd","#20c7b1","#fb62a6"][hero]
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
  const tail=solid(cat,ball,fur,0,.48,-.5,.105,.105,.39)
  const atlas=keep(new T.TextureLoader().load(assetPath("/cafe/quest-icons.webp")))
  atlas.colorSpace=T.SRGBColorSpace
  const maps=new Map<number,T.SpriteMaterial>()
  function sticker(id:number){
    if(!maps.has(id)){
      const tile=keep(atlas.clone())
      tile.repeat.set(1/6,1/6);tile.offset.set(id%6/6,1-(Math.floor(id/6)+1)/6)
      tile.needsUpdate=true
      maps.set(id,keep(new T.SpriteMaterial({map:tile,transparent:true,depthWrite:false})))
    }
    return maps.get(id)!
  }
  const sprites:T.Sprite[]=[],loops:T.Mesh[]=[],shadows:T.Mesh[]=[]
  const plane=keep(new T.CircleGeometry(1,20))
  const shade=keep(new T.MeshBasicMaterial({transparent:true,opacity:.32,color:0x100728,depthWrite:false}))
  const inks=new Map<string,T.MeshBasicMaterial>()
  let a=0,b=0,c=0
  function sprite(n:number,x:number,z:number,h:number,size:number){
    const m=sticker(n)
    if(!sprites[a]){const s=new T.Sprite(m);sprites.push(s);scene.add(s)}
    const s=sprites[a++];s.material=m;s.visible=true
    s.scale.setScalar(size);s.position.set(x,h,z)
  }
  function shadow(x:number,z:number,size:number){
    if(!shadows[c]){
      const m=new T.Mesh(plane,shade);m.rotation.x=-Math.PI/2;scene.add(m);shadows.push(m)
    }
    const m=shadows[c++];m.visible=true;m.scale.set(size,size*.72,1);m.position.set(x,.014,z)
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
      const vh=Math.max(11,Math.min(21,14*h/w+4))
      camera.top=vh/2;camera.bottom=-vh/2;camera.left=-vh*w/h/2;camera.right=-camera.left
      camera.updateProjectionMatrix()
    }
    // Orthographic camera and tilted face keep the kitten readable when moving up.
    const px=r.x*.89,py=r.y*.92
    camera.position.set(px,24,py+15);camera.lookAt(px,0,py)
    const t=reduced?0:r.time
    const stride=moving?Math.sin(t*19):0
    cat.position.set(r.x,.08+Math.abs(stride)*.085+Math.sin(t*4)*.03,r.y)
    cat.rotation.set(-.26,r.face*.32,-stride*.055)
    head.rotation.x=-.44
    tail.rotation.y=Math.sin(t*5)*.64
    feet[0].position.z=.16+stride*.2;feet[1].position.z=.16-stride*.2
    a=b=c=0
    shadow(r.x,r.y,.73)
    ring(r.x,r.y,r.guard?.9:.74,r.guard?"#80fff6":"#fff2a0")
    if(r.dash)for(let i=1;i<5;i++)sprite(12,r.x-r.dx*i*.42,r.y-r.dy*i*.42,.35,.6-i*.09)
    for(const m of r.mobs){
      const z=m.size
      shadow(m.x,m.y,z*.95)
      sprite(m.id+30,m.x,m.y,z+.13+Math.sin(t*4+m.x)*.083,z*2.36*(m.flash>0?1.1:1))
      if(m.wind>0||m.frost>0||m.boss)ring(m.x,m.y,z*1.1,m.wind>0?"#ff5545":m.frost>0?"#5dfbff":"#ffc642")
      if(m.wind>0)sprite(3,m.x,m.y,2*z+.6,.54)
    }
    for(const p of r.drops)sprite(14,p.x,p.y,.19,.33)
    for(const p of r.shots)sprite(p.kind<0?3:p.kind===4?5:12,p.x,p.y,.47,p.kind<0?.65:.44)
    for(const p of orbit(r))sprite(3,p.x,p.y,.5,.74)
    for(const p of r.warnings){
      ring(p.x,p.y,1.65,"#ff4969");ring(p.x,p.y,Math.max(.02,1.65*(1-p.t/1.4)),"#ffaf75")
    }
    for(const p of r.fx){
      if(p.kind===3)sprite(6,p.x,p.y,1,.85)
      else if(!reduced||p.kind===2||p.kind===5)ring(p.x,p.y,Math.max(.02,p.size*(1-p.t/.33)),p.kind===5?"#ff5743":p.kind===2?"#87faff":"#ffe388")
    }
    for(;a<sprites.length;a++)sprites[a].visible=false
    for(;b<loops.length;b++)loops[b].visible=false
    for(;c<shadows.length;c++)shadows[c].visible=false
    renderer.render(scene,camera)
  }
  return {render,dispose(){resources.forEach(o=>o.dispose());renderer.dispose()}}
}
