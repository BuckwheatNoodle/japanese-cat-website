import * as T from "three"
import { laneWidth, SkyRace } from "@/lib/sky-race"
import { rider } from "./rider"
import { group, models } from "./models"

const tau = Math.PI * 2

export function createWorld(canvas: HTMLCanvasElement, race: SkyRace, pilot: number) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(48, 1, .15, 135)
  const { ball, mesh, star, storm, heartGeo, paint } = models()
  const { fog, road, length } = race.track
  scene.fog = new T.Fog(fog, 27, 82)
  const light = new T.DirectionalLight(0xfff0d6, 2.05)
  light.position.set(-6,10,5)
  const rim = new T.DirectionalLight(0xffeaff, 2.2)
  rim.position.set(4, 5, -7)
  scene.add(new T.HemisphereLight(0xfffafa,0xe2c4e4,1.72),light,rim)
  const player = group(scene)
  const pose = rider(player,pilot,race.course)
  const shadow = new T.Mesh(new T.CircleGeometry(1,32), new T.MeshBasicMaterial({color:"#673566",transparent:true,opacity:.21,depthWrite:false}))
  shadow.rotation.x = -Math.PI / 2
  scene.add(shadow)

  // Build one striped ribbon. Each cross-section follows the bends ahead.
  const geometry = new T.BufferGeometry()
  const sections = 112
  const boundaries = [-4.28,-4.09,-3.91,-3.8,-1.34,-1.21,1.21,1.34,3.8,3.91,4.09,4.28]
  const palette = ["#ff719a","#fff8d7","#ff8aa6",road[0],"#fffbed",road[1],"#fffbed",road[2],"#ff8aa6","#fff8d7","#ff719a"]
  const positions: number[] = [], colors: number[] = [], triangles: number[] = []
  for (let i=0; i<=sections; i++) {
    palette.forEach((hex,j) => {
      const color = new T.Color(hex)
      const start = positions.length / 3
      for (const k of [j,j+1]) {
        positions.push(boundaries[k],k < 3 || k > 8 ? .21 : 0,12-i)
        colors.push(color.r,color.g,color.b)
      }
      const next = start + palette.length * 2
      if (i < sections) triangles.push(start,start+1,next,next,start+1,next+1)
    })
  }
  const vertices = new T.Float32BufferAttribute(positions,3)
  geometry.setAttribute("position",vertices)
  geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(triangles)
  const track = new T.Mesh(geometry, new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  track.frustumCulled = false
  scene.add(track)

  // Batch the cloud banks, candy trees, balloons and deck markings.
  const dummy = new T.Object3D()
  const cloudGeo = new T.SphereGeometry(1,14,9)
  const orbs = new T.InstancedMesh(cloudGeo,new T.MeshPhongMaterial({shininess:14}),850)
  const blocks = new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),140)
  const twinkles = new T.InstancedMesh(star,paint("#ffbf17"),70)
  for (const batch of [orbs,blocks,twinkles]) {
    batch.frustumCulled = false
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(batch)
  }
  const swatches = new Map<string,T.Color>()
  function instance(batch: T.InstancedMesh, color: string, x: number, y: number, z: number, a: number, b=a, c=a, tilt=0) {
    dummy.position.set(x,y,z)
    dummy.scale.set(a,b,c)
    dummy.rotation.set(0,0,tilt)
    dummy.updateMatrix()
    batch.setMatrixAt(batch.count,dummy.matrix)
    if (!swatches.has(color)) swatches.set(color,new T.Color(color))
    batch.setColorAt(batch.count++,swatches.get(color)!)
  }
  const cloudTint = ["#fffaff","#ffe2d4","#b4a6f0"][race.course]
  const accents = [["#ff6182","#45d7c6","#ffbf35"],["#ef556c","#ffac4b","#e270bd"],["#9b56ee","#36d6d4","#5789ff"]][race.course]
  const pickups = Array.from({length:20},()=>mesh(scene,star,"#ffbf17",0,0,0,.62))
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
  const trails = Array.from({length:5},(_,i)=>mesh(scene,cube,["#ff679a","#ff9939","#fff38e","#42e9af","#64c0ff"][i],0,0,0,.15,.055,4))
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

  function draw(time: number, reduced: boolean, burst: number) {
    const menu = race.status === "ready"
    const statue = menu || race.status === "won" || race.status === "lost"
    const boost = race.turbo > 0 && !statue
    const portrait = aspect < .84
    const motion = reduced ? 0 : time
    const travel = statue ? 0 : race.distance
    const lane = statue ? 0 : race.x
    const jump = statue ? 0 : race.jump
    const bank = statue || reduced ? 0 : (race.lane*laneWidth-lane)/laneWidth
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
      camera.position.set(lane*.32, depth*.64+jump*.16,depth)
      camera.rotation.set(portrait ? -.29 : -.325,0,-bank*.023)
    }
    camera.updateProjectionMatrix()
    player.scale.setScalar(statue ? Math.min(1,aspect*1.87,height < 640 ? .80 : 1) : portrait ? .65 : .62)
    player.position.set(lane,(statue ? .12 : .21)+jump + Math.sin(motion*3.8)*.06,0)
    player.rotation.set(statue ? -.04 : -.09 + race.velocity*.014,statue ? -.13 + Math.sin(motion*1.4)*.15 : Math.PI-bank*.23,-bank*.25 + Math.sin(motion*2.4)*.04)
    player.visible = !race.shield || reduced || statue || Math.sin(time*25) > -.35
    pose(motion, bank, boost)
    track.visible = shadow.visible = orbs.visible = blocks.visible = twinkles.visible = !statue
    shadow.position.set(lane,.019,0)
    shadow.scale.set(statue ? 1.38 : .86,statue ? .64 : .4,1)
    shadow.material.opacity = .2-jump*.056
    for(let i=0; i<=sections; i++) {
      const x=curve(i-12)
      const first=i*palette.length*2
      for(let j=first;j<first+palette.length*2;j++) vertices.setX(j,positions[j*3]+x)
    }
    vertices.needsUpdate=true
    orbs.count=blocks.count=twinkles.count=0
    for (let i=0;i<26;i++) {
      const z = ((i*4 - travel%104 + 104)%104)-12
      const bend = curve(z)
      for(const d of [-1,1]) {
        instance(blocks,"#fffaf1",bend+d*4,.24,-z,.17,.045,1.66)
        if(i%2===0) instance(blocks,"#fffbf7",bend+d*1.275,.012,-z,.28,.02,.58)
        const base = bend + d*(7.7+Math.cos(i*9+d)*1.2)
        for(let k=0;k<5;k++) {
          const x=base + d*(k*2.9-.37)
          const y= -2.22 + Math.sin(i*2.3+k*1.6+d)*.91 + k*.44
          instance(orbs, k%2 ? cloudTint : fog, x,y,-z,2.5,1.84,2.8)
        }
        if(i%3===1) {
          const color = accents[(Math.floor(i/3)+(d+1))%3]
          const top = 2+Math.sin(i+d)*1.1
          instance(orbs,"#fff5d8",base,-.9,-z,.16,top+1,.16)
          instance(orbs,color,base,top,-z,1.05,1.05,.65)
          instance(orbs,"#fff4da",base,top,-z+.35,.73,.73,.46)
          instance(orbs,color,base,top,-z+.62,.49,.49,.27)
          instance(twinkles,"#ffffff",base,top,-z+.92,.26)
        }
        if(i%5===0) {
          const x=base+d*4.6
          const y=5.7+2.2*Math.cos(i*5+d+motion*.33)
          const color=accents[(i+(d+1))%3]
          instance(orbs,color,x,y,-z,1.65,1.95,1.65)
          instance(orbs,"#fff1be",x,y+.18,-z,1.72,.45,1.72)
          instance(orbs,color,x,y-.12,-z,1.70,.26,1.70)
          instance(orbs,"#d5895d",x,y-2.41,-z,.52,.42,.5)
          for (const dir of [-1,1]) instance(orbs,"#85506c",x+dir*.34,y-1.86,-z,.039,.57,.039)
        }
        if(i%2===0) instance(twinkles,"#ffffeb",bend+d*4,.65,-z,.22,.22,.22,.15)
      }
    }
    for (const batch of [orbs,blocks,twinkles]) {
      batch.instanceMatrix.needsUpdate = true
      if(batch.instanceColor) batch.instanceColor.needsUpdate = true
    }
    let a=0,b=0,c=0
    if(!statue) for (let i=race.next; i<race.items.length; i++) {
      const item = race.items[i]
      const z = item.z - travel
      if (z>76) break
      const hazard=item.kind==="cloud"
      const obj=hazard?storms[a++]:item.kind==="star"?pickups[b++]:hearts[c++]
      const x=curve(z)+item.lane*laneWidth
      if (!boost) instance(orbs,hazard ? "#865d90" : "#df9963",x,.017,-z,hazard ? .84 : .39,.021,hazard ? .48 : .22)
      const magnet = !hazard && boost ? Math.max(0,1-z/9) : 0
      obj.position.set(x+(lane-x)*magnet,(hazard?.76:1.12)+Math.sin(motion*4+i)*.09+magnet*jump,-z)
      obj.rotation.set(0,hazard?0:Math.sin(motion*4+i)*.65,hazard?Math.sin(motion*3+i)*.07:motion*.8)
      obj.visible=true
    }
    for(;a<storms.length;a++) storms[a].visible=false
    for(;b<pickups.length;b++) pickups[b].visible=false
    for(;c<hearts.length;c++) hearts[c].visible=false
    arch.visible=!statue && length-travel<76
    arch.position.set(curve(length-travel),0,travel-length)
    trails.forEach((obj,i)=>{
      obj.visible=!statue
      obj.position.set(lane+(i-2)*.15,.27+jump,boost?3.1:1.4)
      obj.scale.z=boost?6:2.7
    })
    flicker.forEach((obj,i)=>{
      const cycle=(motion*1.5+i*.137)%1
      obj.visible=!reduced && (statue||boost||burst>0)
      const size = .13*Math.sin(Math.PI*cycle)
      obj.scale.setScalar(size)
      const angle=i*tau/15+motion*.36
      obj.position.set(lane+Math.cos(angle)*(statue?2.05:1.1+cycle),jump+(statue?1.9:1.1)+Math.sin(angle)*(statue?1.6:1.1),cycle*1.7)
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
