import * as T from "three"
import { enamel, eyeMaterial, plushKit, tint, type Tint } from "./plush"

const { smoothstep, clamp } = T.MathUtils
const TAU = Math.PI * 2

function mount(parent:T.Object3D,x=0,y=0,z=0) {
  const group = new T.Group()
  group.position.set(x,y,z)
  parent.add(group)
  return group
}

// Rounded star pillow. Each concentric ring is a cross-section of the dome.
export function pillow(rings=24,rounding=7) {
  const corners = Array.from({length:10},(_,i)=>{
    const a = -i*Math.PI/5
    return new T.Vector2(Math.sin(a),Math.cos(a)).multiplyScalar(i%2 ? .564 : 1.17)
  })
  const path = new T.Shape()
  corners.forEach((p,i)=>{
    const w=i%2 ? .19 : .314
    const a = p.clone().lerp(corners[(i+9)%10],w)
    const b = p.clone().lerp(corners[(i+1)%10],w)
    if (!i) path.moveTo(a.x,a.y)
    else path.lineTo(a.x,a.y)
    path.quadraticCurveTo(p.x,p.y,b.x,b.y)
  })
  const points = path.getPoints(rounding)
  const pos:number[] = [], indices:number[]=[]
  const n=points.length
  for(let j=0;j<=rings;j++) {
    const theta=Math.PI*j/rings
    points.forEach((p,i)=>{
      const scale=Math.sin(theta)
      pos.push(p.x*scale,p.y*scale,-.38*Math.cos(theta)*(.84+.16*p.length()))
      const a=j*n+i, b=j*n+(i+1)%n
      if(j) indices.push(a-n,b-n,a, b-n,b,a)
    })
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute("position",new T.Float32BufferAttribute(pos,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function tube(points:number[][],radius:number,segments=18) {
  const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)))
  return new T.TubeGeometry(curve,segments,radius,12,false)
}

export function rider(root:T.Group,id:number,course:number) {
  const {coat}=plushKit(course)
  const fur = ["#ffac51","#43394e","#fff9f3"][id]
  const milk = ["#fff2d6","#776273","#fffdf5"][id]
  const stripe = tint(["#bd5724","#261e30","#eed6cf"][id])
  const cream=tint(milk), blush=tint(id===1?"#e5778b":"#ff8984")
  const scarf = ["#0ac9bf","#ff365f","#fb68a3"][id]
  const fabric=enamel(scarf,.23)
  const eye=eyeMaterial(["#c97624","#fda627","#36baff"][id])
  const gold=enamel("#ffcc23")
  const white=enamel("#fff2ea",.55)
  const velvet=enamel("#3c1c30",.025)
  const sphere=new T.SphereGeometry(1,36,22)
  const small=new T.SphereGeometry(1,16,12)
  function item(parent:T.Object3D,geo:T.BufferGeometry,mat:T.Material,x=0,y=0,z=0) {
    const obj=new T.Mesh(geo,mat)
    obj.position.set(x,y,z)
    parent.add(obj)
    return obj
  }
  function oval(parent:T.Object3D,mat:T.Material,x:number,y:number,z:number,a:number,b=a,c=a) {
    const node=item(parent,a>.14?sphere:small,mat,x,y,z)
    node.scale.set(a,b,c)
    return node
  }

  const star = item(root,pillow(),gold,0,.76,.14)
  star.scale.set(1.13,1.02,1)
  star.rotation.x=-.11
  const emblem=enamel("#fff3ac",.61)
  for(const side of [-1,1]) {
    const mark=mount(root,0,.73,.14+side*.38)
    mark.rotation.y=side<0 ? Math.PI : 0
    oval(mark,emblem,0,-.055,.008,.137,.105,.032)
    for(let k=0;k<4;k++) {
      const a=(k-1.5)*.67
      oval(mark,emblem,Math.sin(a)*.182,Math.cos(a)*.178+.005,.003,.046,.056,.022).rotation.z=-a
    }
  }
  const wings = [-1,1].map(d=>{
    const wing=mount(root,d*.74,.69,-.04)
    for(let i=0;i<4;i++) {
      const feather=oval(wing,white,d*(.48-i*.05),.26-i*.155,.015*i,.585-.068*i,.151,.145)
      feather.rotation.z = d*(.57-i*.31)
    }
    oval(wing,emblem,d*.12,.025,.1,.18,.21,.145)
    return wing
  })

  const cat = mount(root)
  const tail=mount(cat,.39,1.24,-.32)
  const tailPath = new T.CatmullRomCurve3([
    new T.Vector3(),new T.Vector3(.52,-.06,-.45),new T.Vector3(.88,.18,-.54),
    new T.Vector3(.95,.63,-.4),new T.Vector3(.77,.82,-.31)
  ])
  const tailGeo = new T.TubeGeometry(tailPath,54,.179,22,false)
  const pigment = []
  for(let i=0;i<tailGeo.attributes.position.count;i++){
    const u = tailGeo.attributes.uv.getX(i)
    const c = tint(fur).lerp(stripe,(id===0?.88:.12)*smoothstep(Math.cos(u*TAU*3.8),-.43,.22))
    c.lerp(cream,smoothstep(u,.79,.85))
    pigment.push(c.r,c.g,c.b)
  }
  tailGeo.setAttribute("color",new T.Float32BufferAttribute(pigment,3))
  const belly:Tint=(u,c)=>{
    c.lerp(cream,smoothstep(u.z,.54,.87))
    c.multiplyScalar(1-.37*smoothstep(u.y,.08,.68)-.19*smoothstep(-u.y,.28,.7))
  }
  const torso=coat(cat,fur,0,1.53,-.08,.662,.70,.59,4100,.083,belly)
  item(tail,tailGeo,torso.material)
  coat(tail,milk,.77,.82,-.31,.185,.18,.181,880,.122)
  for(const d of [-1,1]) {
    coat(cat,fur,d*.55,1.27,-.075,.285,.278,.384,780,.084,(_,c)=>c.multiplyScalar(.89))
    coat(cat,milk,d*.63,1.19,.19,.19,.169,.20,400,.07)
    const arm=coat(cat,fur,d*.391,1.53,.34,.225,.353,.232,1230,.092,(p,c)=>{
      c.lerp(cream,smoothstep(-p.y,.23,.78))
      c.multiplyScalar(1-.34*smoothstep(p.y,.08,.82))
    })
    arm.rotation.x=-.61
    arm.rotation.z=d*.23
    const paw=mount(cat,d*.446,1.349,.571)
    paw.rotation.z=d*.38
    coat(paw,milk,0,0,0,.242,.175,.188,795,.068)
    for(let k=-1;k<2;k++) {
      coat(paw,milk,k*.104,-.04,-.023*Math.abs(k)+.082,.108,.131,.123,92,.046)
    }
  }
  const collar = item(cat,new T.TorusGeometry(.544,.134,18,68),fabric,0,1.876,.019)
  collar.rotation.set(Math.PI/2-.10,-.074,0)
  const rim=item(cat,new T.TorusGeometry(.55,.072,12,64),fabric,0,1.797,.019)
  rim.rotation.set(Math.PI/2-.108,-.067,0)
  const knot=mount(cat,-.48,1.833,-.41)
  oval(knot,fabric,0,0,0,.198,.152,.164)
  const silk: T.Mesh[]=[]
  for(let j=0;j<2;j++) {
    const ribbon = new T.PlaneGeometry(1,1,28,6)
    const edge=ribbon.getAttribute("position")
    for(let i=0;i<edge.count;i++){
      const t=edge.getX(i)+.5, v=edge.getY(i)
      const u = t*(j===0?1.24:.99) - .15*t**8*(.5-Math.abs(v))
      edge.setXYZ(i,-u*.89,.055 + Math.sin(u*5.7)*.113+u*(j===0?.28:-.12)+v*(.24+.044*t),-u*(j===0?.73:1.08)+v*.12+.052*Math.cos(v*5.2)-.105*Math.sin(u*5.3))
    }
    ribbon.computeVertexNormals()
    const mat=fabric.clone()
    mat.side=T.DoubleSide
    silk.push(item(knot,ribbon,mat))
  }
  oval(cat,gold,.028,1.721,.638,.126,.128,.122)
  oval(cat,velvet,.026,1.708,.76,.024)
  oval(cat,velvet,.026,1.676,.754,.009,.034,.009)
  const head=mount(cat,0,2.642,.036)
  const face:Tint=(p,c)=>{
    const x=Math.abs(p.x), y=p.y, z=p.z
    const whiteMask=smoothstep(-y+.51*Math.exp(-x*x*9.5),.38,.53)*smoothstep(z,.21,.87)
    c.lerp(cream,whiteMask*(id===1?.56:1))
    if(id!==2) {
      const h=y+.06*Math.cos(x*12)
      const brow=Math.min(Math.abs(x-.215-.051*y),x*.76)
      const forehead=(1-smoothstep(brow,.016,.063))*smoothstep(h,.34+x*.69,.52+x*.62)
      const cheek=(1-smoothstep(Math.abs(y-.1-.11*z),.017,.071))*smoothstep(x,.72,.97)
      const side=(1-smoothstep(Math.abs(y+.13-.14*z),.005,.06))*smoothstep(x,.81,.99)
      const back=(1-smoothstep(Math.abs(y+.09-.28*x*x),.03,.13))*smoothstep(-z,.18,.62)*smoothstep(x,.25,.72)
      c.lerp(stripe,Math.max(cheek,forehead,side,back)*(id===1?.45:.91))
    }
    if(z>.2) {
      c.lerp(blush,.82*Math.exp(-((x-.57)**2*49+(y+.228)**2*88)))
      c.multiplyScalar(1-.18*Math.exp(-((x-.382)**2*42+(y+.013)**2*27)))
    }
    c.multiplyScalar(1-.11*smoothstep(-y,.54,.96))
  }
  coat(head,fur,0,0,0,1.097,.853,.857,33000,id===2?.078:.057,face,(p,v)=>{
    v.x*=1-.126*p.y+.045*Math.exp(-((p.y+.3)**2)*10)
    v.z*=1+.05*Math.exp(-((p.y+.24)**2)*14)
  })
  const blink:T.Group[]=[], ears:T.Group[]=[]
  const whiskers = new T.MeshBasicMaterial({color:id===1?"#ffdfb4":"#87472b"})
  for(const d of [-1,1]){
    const ear=mount(head,d*.638,.47,-.054)
    ear.rotation.z=-d*.48
    ears.push(ear)
    coat(ear,fur,0,.13,0,.363,.62,.215,3100,.091,(p,c)=>{
      const inner = smoothstep(p.z,.36,.83)*smoothstep(p.y,-.4,.08)
      c.lerp(tint("#ff9997"),inner)
      c.multiplyScalar(1-.155*inner*(1-p.y))
    },(p,v)=>{
      v.x*=1-.55*p.y
      v.z=v.z*(1-.46*p.y)-.45*smoothstep(p.z,.33,1)*smoothstep(p.y,-.62,-.1)
      v.y+=.14*(1-p.y*p.y)
    })
    const socket=mount(head,d*.417,-.021,.796)
    // Size the whole eye together, leaving the inner group free to blink.
    socket.scale.set(.69,.635,.55)
    socket.rotation.y=d*.34
    const lids=mount(socket)
    blink.push(lids)
    oval(lids,velvet,0,.015,.005,.249,.271,.108)
    oval(lids,white,0,-.005,.017,.228,.24,.113)
    oval(lids,eye,-d*.013,.004,.058,.217,.23,.136)
    coat(head,milk,d*.137,-.235,.835,.211,.133,.102,460,.06,(u,c)=>c.multiplyScalar(.99+.07*u.y))
    for(let j=0;j<3;j++) {
      const y=-.228-j*.069
      const rise=.137-j*.131
      const line=tube([[d*.638,y,.62],[d*.933,y+rise*.43,.62],[d*(1.205-j*.043),y+rise,.575]],.008,7)
      item(head,line,whiskers)
    }
  }
  const mouth = new T.Shape()
  mouth.moveTo(-.14,.069)
  mouth.bezierCurveTo(-.082,.018,.082,.018,.14,.069)
  mouth.bezierCurveTo(.113,-.22,-.113,-.22,-.14,.069)
  item(head,new T.ShapeGeometry(mouth),new T.MeshBasicMaterial({color:"#681e31",side:T.DoubleSide}),0,-.34,.846)
  oval(head,enamel("#ff7a87",.23),0,-.433,.853,.077,.046,.01)
  oval(head,enamel("#f37077",.55),0,-.153,.942,.085,.051,.047)
  if(id===2) {
    const bow=mount(head,.855,.797,.067)
    bow.rotation.z=-.31
    for(const d of [-1,1]){
      const loop=oval(bow,fabric,d*.167,0,0,.185,.151,.154)
      loop.rotation.z=d*.36
      oval(bow,enamel("#cc396c",.22),d*.133,.001,.134,.079,.036,.014).rotation.z=d*.33
    }
    oval(bow,gold,0,0,.104,.089)
    oval(bow,gold,0,0,-.102,.089)
  }
  if(id===1){
    for(const d of [-1,1]){
      const pin=item(head,pillow(12,4),gold,-.731,.643,.255*d)
      pin.scale.setScalar(.166)
      pin.rotation.set(.04,-.42*d,.29)
    }
  }
  return (time:number,bank:number,happy:boolean) => {
    head.rotation.set(-.021+.033*Math.cos(time*1.8),bank*.26+.085*Math.sin(time*1.33),.078*Math.cos(time*1.84)-bank*.12)
    cat.position.y=.023*Math.sin(time*2.8)
    const openness=clamp(Math.abs(time%3.78-2.84)*10.5,.061,1)
    blink.forEach(eye=>eye.scale.y=openness)
    ears[0].rotation.x=.27*Math.max(0,Math.cos(time*3.3))**12
    ears[1].rotation.x=.22*Math.max(0,Math.cos(time*3.3+.54))**12
    tail.rotation.y=-.22+.24*Math.cos(time*2.48)
    tail.rotation.z=.04+.22*Math.sin(time*2.71)
    silk.forEach((s,i)=>s.rotation.x=.14*Math.sin(time*7+i))
    wings.forEach((wing,i)=>wing.rotation.z=(i?1:-1)*(.16+.227*Math.sin(time*(happy?14:6))))
  }
}
