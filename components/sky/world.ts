import * as T from "three"
import { laneWidth, SkyRace } from "@/lib/sky-race"
import { rider } from "./rider"
import { group, models } from "./models"
import { landscape } from "./landscape"
import { runway, wake } from "./runway"
import { enamel } from "./plush"
import { barrier } from "./barrier"
import { effects } from "./light"

const tau = Math.PI * 2

export function createWorld(canvas: HTMLCanvasElement, race: SkyRace, pilot: number) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(48, 1, .15, 135)
  const { ball, mesh, star, storm, heartGeo } = models()
  const { fog } = race.track
  scene.fog = new T.Fog(fog, 27, 82)
  const light = new T.DirectionalLight(0xfff0d6, 2.05)
  light.position.set(-6,10,5)
  const rim = new T.DirectionalLight(0xffeaff, 2.2)
  rim.position.set(4, 5, -7)
  scene.add(new T.HemisphereLight(0xfffafa,0xe2c4e4,1.72),light,rim)
  const player = group(scene)
  const pose = rider(player,pilot,race.course)
  const showBarrier=barrier(scene)
  const roadSurface=runway(scene,race.course)
  const trail=wake(scene)
  const backdrop=landscape(scene,race.course)
  const {glows,shadows,flecks}=effects(scene)
  const pickups = Array.from({length:20},()=>mesh(scene,star,"#ffbf17",0,0,0,.61))
  // Pink centres and wings distinguish jump targets from magnetic stars.
  const hoop=new T.TorusGeometry(.93,.103,12,48)
  const gold=enamel("#ffb600")
  const jewel=enamel("#ff327c")
  // Two chevrons mark the launch point, one jump apex before the hoop.
  const padGeometry=new T.PlaneGeometry(2.02,2.9)
  const padMaterial=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 p;
      void main(){
        p=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      void main(){
        vec2 q=abs(p)-vec2(.72,.76);
        float edge=length(max(q,0.))+min(max(q.x,q.y),0.)-.21;
        vec3 c=mix(vec3(.92,.15,.43),vec3(1.,.49,.12),p.y*.5+.5);
        c=mix(c,vec3(1.,.96,.60),smoothstep(-.13,-.08,edge));
        float chevron=abs(abs(p.y+.55*abs(p.x)-.18)-.31);
        float a=(1.-smoothstep(.113,.148,chevron))*(1.-smoothstep(.52,.57,abs(p.x)));
        gl_FragColor=vec4(mix(c,vec3(1.),a),.92*(1.-smoothstep(-.045,0.,edge)));
      }`
  })
  const pads=Array.from({length:6},()=>{
    const pad=new T.Mesh(padGeometry,padMaterial)
    pad.rotation.x=-Math.PI/2
    scene.add(pad)
    return pad
  })
  const gates=Array.from({length:6},()=>{
    const gate=group(scene)
    gate.add(new T.Mesh(hoop,gold))
    const core=new T.Mesh(star,jewel)
    core.scale.setScalar(.55)
    gate.add(core)
    for(const d of [-1,1]){
      for(let i=0;i<3;i++){
        const feather=ball(gate,"#fff8de",d*(1.12-.035*i),.22-i*.19,0,.389-i*.053,.109,.091)
        feather.rotation.z=d*(.57-.41*i)
      }
    }
    return gate
  })
  const hearts = Array.from({length:3},()=>mesh(scene,heartGeo,"#fc4370",0,0,0,.73))
  const storms = Array.from({length:14},()=>{ const g=group(scene); storm(g); return g })
  const arch = group(scene)
  for (const d of [-1,1]) {
    ball(arch,"#ff6792",d*4,2.35,0,.19,3.1,.19)
    mesh(arch,star,"#ffbf17",d*4,5.7,0,.64)
  }
  const cube = new T.BoxGeometry()
  for (let i=0;i<16;i++) for (let j=0;j<2;j++) {
    mesh(arch,cube,(i+j)%2 ? "#fffdf3" : "#6e4888",-3.75+i*.5,4.9+j*.5,0,.51,.51,.2)
  }
  const flicker = Array.from({length:15},(_,i)=>mesh(scene,star,i%2?"#ffbf17":"#fff5b6",0,0,0,.10))

  let aspect = 1, height = 1, pixelBudget = 1400000
  function resize() {
    const width = Math.max(1,canvas.clientWidth)
    height = Math.max(1,canvas.clientHeight)
    aspect = width / height
    renderer.setPixelRatio(Math.min(1.7,window.devicePixelRatio,Math.sqrt(pixelBudget/(width*height))))
    renderer.setSize(width,height,false)
    camera.aspect = aspect
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)

  function draw(time: number, reduced: boolean, burst: number, yaw: number) {
    const menu = race.status === "ready"
    const statue = menu || race.status === "won" || race.status === "lost"
    const boost = race.turbo > 0 && !statue
    const portrait = aspect < .84
    const motion = reduced ? 0 : time
    const travel = statue ? 0 : race.distance
    const lane = statue ? 0 : race.x
    const jump = statue ? 0 : race.jump
    const bank = statue || reduced ? 0 : T.MathUtils.clamp((race.lane*laneWidth-lane)/laneWidth,-1,1)
    const curve = (z: number) => reduced ? 0 : 6.6*Math.sin(z*.058 + travel*.038) * Math.min(1,Math.max(0,z-4)**2/1100)
    if (statue) {
      camera.fov = 44
      camera.position.set(0,1.34,10.48)
      camera.rotation.set(.045,0,0)
      const wide = height <= 570 && aspect > 1
      camera.setViewOffset(aspect*height,height,wide?aspect*height*.24:0,height*(wide ? -.05 : menu ? .085 : .128),aspect*height,height)
    } else {
      camera.clearViewOffset()
      camera.fov = (portrait ? 62 : 49) + (boost && !reduced ? 5 : 0)
      const depth = portrait ? Math.max(8.6,5.4/aspect) : 7.7
      camera.position.set(lane*.41, depth*.66+jump*.26,depth)
      camera.rotation.set(portrait ? -.29 : -.325,0,-bank*.013)
    }
    camera.updateProjectionMatrix()
    player.scale.setScalar(statue ? Math.min(1,aspect*1.82,height < 640 ? .80 : .957) : portrait ? .65 : .62)
    player.position.set(lane,(statue ? .18 : .21)+jump + Math.sin(motion*3.8)*.06,0)
    player.rotation.set(statue ? -.04 : -.09 + race.velocity*.014,statue ? yaw - .13 + Math.sin(motion*1.4)*.15 : Math.PI-bank*.23,-bank*.25 + Math.sin(motion*2.4)*.04)
    if(!statue && !reduced){
      const stretch=.046*Math.min(1,Math.abs(race.velocity)/12)
      player.scale.y*=1+stretch
      player.scale.x*=1-stretch
    }
    player.visible = boost || !race.shield || reduced || statue || Math.sin(time*25) > -.35
    pose(motion, bank, boost)
    showBarrier(player.position,boost?race.turbo:0,reduced)
    roadSurface(curve,travel,lane,jump,boost,!statue)
    trail(lane,jump,travel,motion,boost,!statue)
    backdrop(curve,travel,motion,statue,aspect)
    flecks(motion,travel,statue,aspect)
    glows.start()
    shadows.start()
    let a=0,b=0,c=0,g=0
    if(!statue) for (let i=race.next; i<race.items.length; i++) {
      const item = race.items[i]
      const z = item.z - travel
      if (z>64) break
      const hazard=item.kind==="cloud"
      if(item.kind==="ring"){
        const pad=pads[g]
        const launch=z-race.speed*.37
        pad.visible=launch> -2 && launch<33
        if(pad.visible){
          pad.position.set(curve(launch)+item.lane*laneWidth,.045,-launch)
          pad.scale.setScalar(1-T.MathUtils.smoothstep(launch,23,33))
          pad.rotation.order="YXZ"
          pad.rotation.y=-Math.atan((curve(launch+.5)-curve(launch-.5)))
        }
        const gate=gates[g++]
        gate.visible=true
        gate.position.set(curve(z)+item.lane*laneWidth,3.18+.073*Math.cos(motion*4),-z)
        gate.rotation.z=.1*Math.sin(motion*4)
        gate.children[1].rotation.y=.48*Math.sin(motion*5)
        gate.scale.setScalar(1-T.MathUtils.smoothstep(z,40,63))
        if(z<43) glows.add(gate.position.x,gate.position.y,-z-.26,3.1)
        continue
      }
      const obj=hazard?storms[a++]:item.kind==="star"?pickups[b++]:hearts[c++]
      const x=curve(z)+item.lane*laneWidth
      const magnet = !hazard && boost ? Math.max(0,1-z/9) : 0
      obj.position.set(x+(lane-x)*magnet,(hazard?.76:1.12)+Math.sin(motion*4+i)*.09+magnet*jump,-z)
      obj.rotation.set(0,hazard?0:Math.sin(motion*4+i)*.65,hazard?Math.sin(motion*3+i)*.07:motion*.8)
      if (!hazard) obj.scale.setScalar((item.kind==="star"?.61:.73)*(1-T.MathUtils.smoothstep(z,49,64)))
      if (!boost && z<51) shadows.add(x,.029,-z,hazard?2.72:1.4,hazard?1.9:.83,-Math.PI*.5)
      if (!hazard && z<51) glows.add(obj.position.x,obj.position.y,-z-.28,2.54)
      obj.visible=true
    }
    for(;g<gates.length;g++)gates[g].visible=pads[g].visible=false
    glows.end()
    shadows.end()
    for(;a<storms.length;a++) storms[a].visible=false
    for(;b<pickups.length;b++) pickups[b].visible=false
    for(;c<hearts.length;c++) hearts[c].visible=false
    const remaining=race.track.length-travel
    arch.visible=!race.endless && !statue && remaining<67
    if (arch.visible) arch.position.set(curve(remaining),0,-remaining)
    flicker.forEach((obj,i)=>{
      const cycle=(motion*1.5+i*.137)%1
      obj.visible=statue||(!reduced&&(boost||burst>0))
      const size = (boost ? .159 : statue ? .104 : .083)*Math.sin(Math.PI*cycle)
      obj.scale.setScalar(size)
      const angle=i*tau/15+motion*.36
      obj.position.set(lane+Math.cos(angle)*(statue?1.92:1.1+cycle),jump+(statue?1.9:1.1)+Math.sin(angle)*(statue?1.73:1.1),statue?cycle*1.42:cycle*1.7-.7)
      if(boost) {
        const a=i*tau/15+motion*.97
        obj.position.set(lane+1.69*Math.cos(a),player.position.y+1.23+1.73*Math.sin(a),.57)
      }
      obj.rotation.z=motion*2
    })
    renderer.render(scene,camera)
  }
  function dispose() {
    observer.disconnect()
    const geometries = new Set<T.BufferGeometry>()
    const materials = new Set<T.Material>()
    scene.traverse(obj=>{
      if(obj instanceof T.Mesh) {
        geometries.add(obj.geometry)
        materials.add(obj.material)
        if (obj instanceof T.InstancedMesh) obj.dispose()
      }
    })
    geometries.forEach(geo=>geo.dispose())
    materials.forEach(mat=>mat.dispose())
    renderer.dispose()
  }
  function simplify() {
    if (pixelBudget <= 420000) return
    pixelBudget = Math.max(420000, pixelBudget * .56)
    resize()
  }
  return { draw, dispose, simplify }
}
