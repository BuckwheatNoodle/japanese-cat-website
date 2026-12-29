import * as T from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"

const PI=Math.PI
const TAU=PI*2

// Build each confection once. All icing, sprinkles and seams share one draw.
function confection() {
  const parts:T.BufferGeometry[]=[]
  function part(g:T.BufferGeometry,hex:string,x=0,y=0,z=0) {
    const color=new T.Color(hex)
    const rgb=new Float32Array(g.attributes.position.count*3)
    for(let i=0;i<rgb.length;i+=3) color.toArray(rgb,i)
    g.setAttribute("color",new T.BufferAttribute(rgb,3))
    g.translate(x,y,z)
    parts.push(g)
  }
  function oval(hex:string,x:number,y:number,z:number,w:number,h=w,d=w) {
    const detail=w>.4?16:8
    part(new T.SphereGeometry(1,detail,detail*.625).scale(w,h,d),hex,x,y,z)
  }
  function hoop(hex:string,y:number,r:number,w:number) {
    part(new T.TorusGeometry(r,w,6,28).rotateX(PI*.5),hex,0,y)
  }
  return {part,oval,hoop,finish:()=>mergeGeometries(parts)}
}

function balloon(accent:string,contrast:string) {
  const {part,oval,hoop,finish}=confection()
  for(let j=0;j<12;j++){
    const g=new T.SphereGeometry(1,4,14,j*TAU/12,TAU/12)
    const pos=g.getAttribute("position")
    for(let i=0;i<pos.count;i++){
      const t=g.attributes.uv.getX(i)
      const y=pos.getY(i)
      const w=(1+.19*y)*(1+.038*Math.sin(PI*t))
      pos.setXYZ(i,pos.getX(i)*w,y*1.23,pos.getZ(i)*w)
    }
    g.computeVertexNormals()
    part(g,j%2 ? "#fff3dc" : j%4 ? accent : contrast)
    const a=(j+.5)*TAU/12
    oval("#ffca55",.923*Math.sin(a),-.347,.923*Math.cos(a),.066)
  }
  hoop("#ffcf75",-.32,.925,.026)
  oval(accent,0,1.23,0,.224,.076,.224)
  for(const x of [-1,1]) for(const z of [-1,1]){
    part(new T.CylinderGeometry(.016,.016,.63,5).rotateZ(-x*.1), "#885068",x*.178,-1.32,z*.16)
  }
  part(new T.CylinderGeometry(.296,.206,.327,12),"#db8153",0,-1.717)
  hoop("#ffcf64",-1.57,.28,.05)
  hoop("#ad4d39",-1.79,.223,.04)
  hoop("#ffe18f",-1.09,.366,.067)
  return finish()
}

function cake(accent:string) {
  const {part,oval,hoop,finish}=confection()
  part(new T.CylinderGeometry(1.24,1.17,1.14,32),"#f7ac59")
  for(const y of [-.31,.12]) {
    part(new T.CylinderGeometry(1.234,1.218,.16,32), "#fff3ce",0,y)
    hoop("#ec4158",y-.108,1.217,.035)
  }
  part(new T.CylinderGeometry(1.249,1.249,.25,32),accent,0,.46)
  hoop(accent,.53,1.16,.134)
  for(let i=0;i<24;i++){
    const a=i*TAU/24,x=Math.sin(a),z=Math.cos(a)
    oval(accent,1.18*x,.386,1.18*z,.198,.18+.19*Math.sin(i*3.82)**2,.197)
    if(i%2===0) oval("#fff7d6",.962*x,.68,.962*z,.224,.178,.224)
  }
  oval("#fff3ed",0,.659,0,.83,.363,.83)
  oval("#dc1742",0,1.244,0,.48,.477,.48)
  const stem=new T.CatmullRomCurve3([new T.Vector3(0,1.6,0),new T.Vector3(.11,1.94,0),new T.Vector3(.39,2.14,0)])
  part(new T.TubeGeometry(stem,8,.038,6),"#6c5833")
  part(new T.SphereGeometry(1,10,6).scale(.376,.127,.106).rotateZ(-.46),"#43b471",-.17,1.993)
  return finish()
}

function donut(accent:string) {
  const {part,finish}=confection()
  const icing=new T.TorusGeometry(.86,.441,12,44)
  const pos=icing.getAttribute("position")
  for(let i=0;i<pos.count;i++){
    const a=Math.atan2(pos.getY(i),pos.getX(i))
    const z=pos.getZ(i)
    pos.setZ(i,z+.077+.073*Math.sin(8*a)*Math.cos(3*a))
  }
  icing.computeVertexNormals()
  part(icing,accent)
  part(new T.TorusGeometry(.86,.43,12,44),"#ed903e",0,0,-.075)
  for(let i=0;i<36;i++){
    const a=TAU*i/36
    const b=.97*Math.sin(i*5)
    const r=.86+.436*Math.sin(b)
    const candy=new T.CylinderGeometry(.034,.034,.166,5)
    candy.rotateZ(7*i).rotateY(b).rotateZ(a)
    part(candy,["#fffcec","#ffd632","#56e2ff","#ff3457"][i%4],
      r*Math.cos(a),r*Math.sin(a),.077+.448*Math.cos(b)+.073*Math.sin(8*a)*Math.cos(3*a))
  }
  return finish()
}

function cloud(tint:string) {
  const {oval,finish}=confection()
  oval(tint,0,-.82,0,4.9,1.56,3.5)
  for(let i=0;i<8;i++){
    const a=TAU*i/8
    const r=1.36+.41*Math.sin(i*2.412)
    oval(tint,2.97*Math.sin(a),-.32+.481*Math.cos(i*7.8),2.06*Math.cos(a),r*1.23,r,r*1.31)
  }
  oval(tint,0,.22,0,2.33,1.952,2.055)
  return finish()
}

export function landscape(scene:T.Scene,course:number) {
  const colors=[["#fe568d","#39c6bc","#ffb535"],["#ff6281","#f75d5f","#ffb154"],["#9369ff","#41cae8","#f251a8"]][course]
  const porcelain=new T.MeshPhongMaterial({vertexColors:true,shininess:18,specular:0x30202a})
  const cream=new T.MeshPhongMaterial({vertexColors:true,shininess:4,specular:0x080510})
  function batch(g:T.BufferGeometry, size:number, material=porcelain) {
    const mesh=new T.InstancedMesh(g,material,size)
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(mesh)
    return mesh
  }
  const banks=batch(cloud(["#ffecfa","#ffcba9","#a593e5"][course]),42,cream)
  const balloons=batch(balloon(colors[0],colors[2]),16)
  const mint=batch(balloon(colors[1],colors[0]),14)
  const cakes=batch(cake(colors[0]),12)
  const rings=batch(donut(colors[1]),12)
  const batches=[banks,balloons,mint,cakes,rings]
  const place=new T.Object3D()
  function put(mesh:T.InstancedMesh,x:number,y:number,z:number,size:number,tilt=0,turn=0) {
    place.position.set(x,y,z)
    place.rotation.set(0,turn,tilt)
    place.scale.setScalar(size)
    place.updateMatrix()
    mesh.setMatrixAt(mesh.count++,place.matrix)
  }
  return (bend:(z:number)=>number,travel:number,t:number,menu:boolean,aspect:number)=>{
    batches.forEach(b=>b.count=0)
    if(menu) {
      const width=aspect*7.9
      const small=aspect<.84
      put(balloons,-width*.77,small?4.68:3.61,-9,small?.477:1.035,-.16+.055*Math.sin(t),t*.077)
      put(mint,width*.755,small?4.1:2.26,-8,small?.377:1.49,.135+.06*Math.sin(t+.33),t*.096)
      if(!small){
        put(mint,-width*.79,.65,-14,.624,.23,t*.15)
        put(balloons,width*.71,4.69,-13,.589,-.189,t*.14)
      }
    } else for(let i=0;i<18;i++){
      for(const d of [-1,1]){
        const z=(i*6+(d+1)*1.5-travel%108+108)%108-14
        const x=bend(z)
        const wave=Math.cos(i*2.93+d*3.68)
        put(banks,x+d*(9.78+wave),-2.12+wave*.73,-z,1.065,0,i*.623)
        // Taper the floating sweets into the bank before they reach solid fog.
        if(z>58) continue
        const fade=1-T.MathUtils.smoothstep(z,32,58)
        if(i%2===0) {
          const pastry=(i+(d+1))%4===0
          const angle=.25*Math.sin(i*3.38+t*.63)
          put(pastry?cakes:rings,x+d*(7.53+wave),(pastry?.46+wave*.3:1.55+wave*.9)-2*(1-fade),-z,1.24*fade,angle,-d*.427)
        }
        if(i%3===1 && z<56) put(i%2?balloons:mint,x+d*(11.26+wave*3),5.6+2.2*Math.cos(t*.53+i+d),-z,(1.8+wave*.4)*fade,.179*wave,i+t*.15)
      }
    }
    batches.forEach(b=>{ b.visible=b.count!==0; b.instanceMatrix.needsUpdate=true })
  }
}
