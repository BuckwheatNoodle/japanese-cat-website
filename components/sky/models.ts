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
  return { ball, mesh, star, heartGeo, sphere, storm, paint }
}
