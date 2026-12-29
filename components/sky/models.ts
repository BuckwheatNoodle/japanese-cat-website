import * as T from "three"

export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}

function puff(shape: T.Shape, depth: number, bevel: number) {
  const geo = new T.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 6,
  })
  geo.translate(0, 0, -depth / 2)
  return geo
}

function starShape() {
  const s = new T.Shape()
  const points = Array.from({ length: 10 }, (_, i) => {
    const a = i * Math.PI / 5
    return new T.Vector2(Math.sin(a), Math.cos(a)).multiplyScalar(i % 2 ? .45 : 1.02)
  })
  points.forEach((p, i) => {
    const start = p.clone().lerp(points[(i + 9) % 10], .22)
    const end = p.clone().lerp(points[(i + 1) % 10], .22)
    if (i === 0) s.moveTo(start.x, start.y)
    else s.lineTo(start.x, start.y)
    s.quadraticCurveTo(p.x, p.y, end.x, end.y)
  })
  s.closePath()
  return puff(s, .18, .102)
}

export function models() {
  const materials = new Map<string, T.MeshPhongMaterial>()
  function paint(color: string) {
    if (!materials.has(color)) materials.set(color, new T.MeshPhongMaterial({
      color, shininess: 28, specular: 0x24201b,
      emissive: color, emissiveIntensity: color === "#ffbf17" ? .28 : .055,
    }))
    return materials.get(color)!
  }
  const sphere = new T.SphereGeometry(1, 32, 20)
  const detail = new T.SphereGeometry(1, 14, 10)
  const bolt = new T.Shape()
  bolt.moveTo(.02,.29)
  for (const [x,y] of [[-.19,-.035],[-.025,-.035],[-.095,-.32],[.2,.07],[.045,.07],[.16,.29]]) bolt.lineTo(x,y)
  bolt.closePath()
  const boltGeo = puff(bolt,.042,.015)
  const star = starShape()
  const ears = new T.Shape()
  ears.moveTo(-.34, 0)
  ears.bezierCurveTo(-.34, .15, -.14, .63, 0, .66)
  ears.bezierCurveTo(.14, .63, .34, .15, .34, 0)
  ears.closePath()
  const earGeo = puff(ears, .14, .09)
  const heart = new T.Shape()
  heart.moveTo(0,.33)
  heart.bezierCurveTo(-.45,1.02,-1.35,.36,0,-.58)
  heart.bezierCurveTo(1.35,.36,.45,1.02,0,.33)
  const heartGeo = puff(heart,.15,.08)

  function mesh(parent: T.Object3D, geometry: T.BufferGeometry, color: string, x: number, y: number, z: number, sx = 1, sy = sx, sz = sx) {
    const shape = new T.Mesh(geometry, paint(color))
    shape.position.set(x, y, z)
    shape.scale.set(sx, sy, sz)
    parent.add(shape)
    return shape
  }
  function ball(parent: T.Object3D, color: string, x: number, y: number, z: number, sx: number, sy = sx, sz = sx) {
    return mesh(parent, Math.max(sx,sy,sz) < .48 ? detail : sphere, color, x, y, z, sx, sy, sz)
  }

  function kitten(root: T.Group, id: number) {
    const fur = ["#ff9e38", "#3b314a", "#fff7eb"][id]
    const stripe = ["#c96328", "#262137", "#ffe3ce"][id]
    const milk = id === 1 ? "#64516a" : "#fff5de"
    const scarf = ["#0ac5b2","#f43d56","#ff6ba0"][id]
    const eye = ["#87411a", "#ffa328", "#219ad1"][id]
    const body = group(root)
    const wings = [-1, 1].map(d => {
      const wing = group(body, d * .64,.65,0)
      for (let i = 0; i < 3; i++) {
        ball(wing, i === 1 ? "#ffefe0" : "#fffdf8", d * (.45 - i * .055), .20 - .155 * i, -.03 + i * .025, .56 - i * .068, .135, .17).rotation.z = d * (.48 - .25 * i)
      }
      return wing
    })
    const board = mesh(body,star,"#ffbf17",0,.76,.2,1.01,.98,1.4)
    board.rotation.x = -.12
    for (let i=0; i<3; i++) ball(body,"#fff4a2",-.57+i*.085,1.01+i*.012,.498,.044-i*.009)
    const tail = group(body,.4,1.19,-.46)
    for (let i=0; i<12; i++) {
      const a = i * .18
      ball(tail,i>=10 ? milk : (i%5<=1 ? stripe : fur),Math.sin(a)*.69,.47*(1-Math.cos(a)),-i*.06,.115+i*.003)
    }
    ball(body,fur,0,1.64,-.04,.65,.75,.57)
    ball(body,milk,0,1.62,.28,.44,.47,.31)
    for (const d of [-1,1]) {
      ball(body,fur,d*.53,1.3,.03,.26,.3,.37)
      ball(body,fur,d*.34,1.59,.38,.205,.33,.21).rotation.z = d*.33
      ball(body,milk,d*.40,1.36,.48,.215,.175,.21)
    }
    ball(body,scarf,0,1.90,.01,.68,.165,.63)
    const ribbon = group(body,-.33,1.89,-.46)
    ball(ribbon,scarf,-.28,.05,-.5,.16,.095,.62).rotation.y = .51
    ball(ribbon,scarf,-.13,.14,-.40,.135,.07,.49).rotation.x = .32
    ball(body,"#ffbf17",0,1.83,.622,.125)

    const head = group(body,0,2.54,.015)
    const eyes = group(head,0,-.025,0)
    ball(head,fur,0,0,0,1.05,.85,.84)
    for (const d of [-1,1]) {
      const ear = group(head,d*.58,.51,-.03)
      ear.rotation.z = -d*.44
      mesh(ear,earGeo,fur,0,0,0)
      mesh(ear,earGeo,"#ff92a3",0,.115,.124,.62,.63,.43)
      ball(head,milk,d*.15,-.25,.765,.245,.17,.105)
      ball(head,"#ff8b94",d*.62,-.216,.651,.16,.068,.033).rotation.y = d*.65
      const iris = group(eyes,d*.409,.047,.739)
      iris.rotation.y = d*.38
      ball(iris,"#321e26",0,0,0,.222,.25,.102)
      ball(iris,eye,0,-.025,.041,.18,.193,.081)
      ball(iris,"#25192a",0,.021,.082,.146,.156,.065)
      ball(iris,"#ffffff",-.055,.077,.143,.054)
      ball(iris,"#fff9e1",.07,-.046,.142,.023)
      for (let i=0; i<2; i++) {
        ball(head,id===1 ? "#fff4de" : "#7c422d",d*.88,-.2-i*.104,.54,.262,.012,.013).rotation.z = d*(.12-i*.25)
        if (id===0) ball(head,stripe,d*.906,.04+i*.18,.303,.21,.047,.078).rotation.y = d*1.2
      }
    }
    if (id===0) {
      for (let i=-1;i<=1;i++) {
        ball(head,stripe,i*.204,.64,.52,.065,.235-Math.abs(i)*.058,.048).rotation.set(-.79, i*.19,-i*.23)
        ball(head,stripe,i*.22,.61,-.54,.066,.248,.052).rotation.set(.79,-i*.15,-i*.22)
      }
    }
    if (id===2) {
      for (const d of [-1,1]) ball(head,scarf,.72+d*.17,.55,.51,.22,.16,.11).rotation.z=d*.35
      ball(head,"#ffe09d",.72,.55,.64,.103)
    }
    ball(head,"#652635",0,-.34,.786,.142,.163,.068)
    ball(head,"#ff7c91",0,-.424,.818,.096,.062,.044)
    ball(head,"#f67076",0,-.159,.897,.085,.057,.046)
    return (time: number, bank: number, happy: boolean) => {
      head.rotation.z = .048 * Math.sin(time * 2.3) - bank*.13
      head.rotation.y = bank*.3 + .075*Math.sin(time*1.4)
      eyes.scale.y = Math.max(.055, Math.min(1, Math.abs(time%3.8 - 2.8) * 11))
      tail.rotation.y = -.38 + Math.cos(time*3)*.32
      tail.rotation.z = .2 + Math.sin(time*2.5)*.48
      ribbon.rotation.x = Math.sin(time*8)*.18
      wings.forEach((wing, i) => wing.rotation.z = (i ? 1 : -1)*(.12 + Math.sin(time*(happy?15:7))*.21))
    }
  }

  function storm(parent: T.Group) {
    ball(parent,"#614389",0,0,0,.67,.59,.56)
    for (const d of [-1,1]) {
      ball(parent,"#7554a4",d*.55,-.105,0,.42,.39,.46)
      ball(parent,"#ffefd6",d*.249,.02,.529,.115,.143,.065)
      ball(parent,"#291c48",d*.23,.018,.58,.06,.088,.035)
      ball(parent,"#372352",d*.24,.146,.586,.18,.048,.038).rotation.z=d*.39
    }
    ball(parent,"#342245",0,-.18,.534,.095,.046,.04)
    mesh(parent,boltGeo,"#ffbf17",0,-.54,.41,.85)
  }
  return { kitten, ball, mesh, star, heartGeo, sphere, storm, paint }
}
