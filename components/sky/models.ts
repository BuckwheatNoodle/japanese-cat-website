import * as T from "three"
import { pillow } from "./rider"
import { enamel } from "./plush"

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
  const star = pillow(12,4)
  const gold = enamel("#ffbe10")
  const heart = new T.Shape()
  heart.moveTo(0,.33)
  heart.bezierCurveTo(-.45,1.02,-1.35,.36,0,-.58)
  heart.bezierCurveTo(1.35,.36,.45,1.02,0,.33)
  const heartGeo = puff(heart,.15,.08)

  function mesh(parent: T.Object3D, geometry: T.BufferGeometry, color: string, x: number, y: number, z: number, sx = 1, sy = sx, sz = sx) {
    const shape = new T.Mesh(geometry, geometry===star && color==="#ffbf17" ? gold : paint(color))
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
      ball(parent,"#291c48",d*.23,.018,.58,.082,.104,.043)
      ball(parent,"#ffffff",d*.23-.017,.034,.623,.026)
      ball(parent,"#f590bc",d*.422,-.108,.445,.099,.052,.034)
      ball(parent,"#8563b6",d*.315,.271,-.072,.374,.375,.396)
      ball(parent,"#372352",d*.24,.146,.586,.18,.048,.038).rotation.z=d*.39
    }
    ball(parent,"#342245",0,-.18,.534,.095,.046,.04)
    mesh(parent,boltGeo,"#ffbf17",0,-.54,.41,.85)
  }
  return { ball, mesh, star, heartGeo, sphere, storm, paint }
}
