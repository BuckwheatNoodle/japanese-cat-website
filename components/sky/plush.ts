import * as T from "three"

// Surface colors are authored in display space. These materials render directly
// to the sRGB canvas with their own velvet, glass and candy lighting.
const vertex = `
  varying vec3 N, V, P;
  varying vec3 pigment;
  void main() {
    vec4 positionView = modelViewMatrix * vec4(position, 1.);
    gl_Position = projectionMatrix * positionView;
    N = normalMatrix * normal;
    V = -positionView.xyz;
    P = position;
    pigment = color;
  }
`

const velvet = `
  varying vec3 N, V, P, pigment;
  uniform vec3 bounce;
  void main() {
    vec3 n = normalize(N);
    vec3 v = normalize(V);
    float key = dot(n,normalize(vec3(-.52,.78,.46)));
    float rim = pow(1.-clamp(dot(n,v),0.,1.),2.);
    float warmth = smoothstep(-.3,1.,n.y - .5*n.x);
    vec3 sky = mix(vec3(.69,.55,.64),vec3(1.09,1.04,1.01),smoothstep(-.74,.81,key));
    sky += vec3(.14,.09,.04)*pow(max(-n.y,0.),3.);
    vec3 c = pigment*sky;
    c += .06*vec3(.82,.76,1.)*smoothstep(.35,.97,n.x);
    c += (.32*rim + .23*pow(max(dot(n,normalize(vec3(-.5,1.,-.22))),0.),4.))
         *mix(bounce,vec3(1.,.91,.62),warmth);
    c += .095 * pow(max(0.,dot(n,normalize(vec3(-.6,.72,.5)))),6.);
    // Roll off the brightest values to retain detail in white fur.
    vec3 peak=max(c-.80,0.);
    c=min(c,vec3(.80))+.207*(1.-exp(-peak*4.4));
    gl_FragColor=vec4(c,1.);
  }
`

export type Tint = (unit: T.Vector3, tint: T.Color) => void
type Sculpt = (unit: T.Vector3, p: T.Vector3) => void
export const tint = (hex: string) => new T.Color(hex).convertLinearToSRGB()

export function plushKit(course: number) {
  let seed = 97869
  function random() {
    seed = (Math.imul(1664525,seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const cloth = new T.ShaderMaterial({
    vertexColors:true, vertexShader:vertex, fragmentShader:velvet,
    uniforms:{bounce:{value:tint(["#ffdbcc","#ffe6a7","#a5e8ff"][course])}},
  })
  const fibers = cloth.clone()
  fibers.side = T.DoubleSide

  // A dense sculpted undercoat carries continuous face markings. Triangular
  // guard hairs grow along the surface and soften the moving silhouette.
  function coat(parent:T.Object3D, color:string, x:number,y:number,z:number,
    width:number,height:number,depth:number,count:number,
    length:number, pattern?:Tint, sculpt?:Sculpt) {
    const high = count >= 5000
    const geo = new T.SphereGeometry(1,high ? 112 : 32,high ? 76 : 22)
    const pos = geo.getAttribute("position")
    const rgb = new T.BufferAttribute(new Float32Array(pos.count*3),3)
    const base=tint(color)
    const unit=new T.Vector3(), root=new T.Vector3(), ink=new T.Color()
    function sample() {
      root.copy(unit)
      sculpt?.(unit,root)
      ink.copy(base)
      pattern?.(unit,ink)
    }
    for (let i=0;i<pos.count;i++) {
      unit.fromBufferAttribute(pos,i)
      sample()
      pos.setXYZ(i,root.x,root.y,root.z)
      rgb.setXYZ(i,ink.r,ink.g,ink.b)
    }
    geo.setAttribute("color",rgb)
    if (sculpt) geo.computeVertexNormals()
    const shell = new T.Mesh(geo,cloth)
    shell.scale.set(width,height,depth)
    shell.position.set(x,y,z)
    parent.add(shell)
    if (!count) return shell
    const strands = new T.BufferGeometry()
    const vertices = new Float32Array(9*count)
    const colors = new Float32Array(9*count)
    const normals = new Float32Array(9*count)
    const direction=new T.Vector3(), side=new T.Vector3(), point=new T.Vector3()
    for(let i=0;i<count;i++) {
      const a = random()*Math.PI*2, v=random()*2-1
      const r = Math.sqrt(1-v*v)
      unit.set(Math.sin(a)*r,v,Math.cos(a)*r)
      sample()
      const mask = high && unit.z>.65 && unit.y<.48 ? .28 : 1
      const len = length * (.48+random()*.86)*mask
      const w = (.003+random()*.009) * (high ? 1 : 2)
      const light = .87+random()*.22
      direction.set(unit.x*.65+(random()-.5)*.32,unit.y*.73-.33+random()*.19,-.46+unit.z*.45)
      direction.addScaledVector(unit,-direction.dot(unit)).normalize()
      side.crossVectors(unit,direction).normalize()
      for(let j=0;j<3;j++) {
        const tip = j===2
        point.copy(root).addScaledVector(unit,tip ? len*.57 : -.002)
        if(tip) point.addScaledVector(direction,len)
        else point.addScaledVector(side,j===0?w:-w)
        const offset=i*9+j*3
        point.toArray(vertices,offset)
        unit.toArray(normals,offset)
        const f=light*(tip?1.1:.94)
        colors[offset]=ink.r*f
        colors[offset+1]=ink.g*f
        colors[offset+2]=ink.b*f
      }
    }
    strands.setAttribute("position",new T.BufferAttribute(vertices,3))
    strands.setAttribute("normal",new T.BufferAttribute(normals,3))
    strands.setAttribute("color",new T.BufferAttribute(colors,3))
    shell.add(new T.Mesh(strands,fibers))
    return shell
  }
  return {coat}
}

export function eyeMaterial(color:string) {
  return new T.ShaderMaterial({
    uniforms:{iris:{value:tint(color)}},
    vertexShader:`
      varying vec3 p, n, v;
      void main() {
        p=position;
        n=normalMatrix*normal;
        vec4 view=modelViewMatrix*vec4(position,1.);
        v=-view.xyz;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      uniform vec3 iris;
      varying vec3 p, n, v;
      float circle(vec2 q,float r) {return 1.-smoothstep(r-.025,r+.025,length(q));}
      void main() {
        vec2 uv=p.xy;
        vec2 q=uv+vec2(0.,.025);
        float a=atan(q.y,q.x);
        float r=length(q);
        float rays=.09*sin(a*55.+3.*r)+.05*cos(a*91.);
        vec3 c=mix(vec3(.16,.055,.085),iris*(1.2+rays),(1.-smoothstep(-.86,.4,q.y)));
        c=mix(c,vec3(1.,.85,.44),.45*circle(uv-vec2(0.,-.81),.22));
        c=mix(c,vec3(.105,.044,.083),smoothstep(.83,.94,r));
        c=mix(c,vec3(.075,.037,.082),circle(uv-vec2(0.,.075),.66));
        c+=vec3(.29,.24,.34)*smoothstep(.05,.83,uv.y);
        float fresnel=pow(1.-max(dot(normalize(n),normalize(v)),0.),3.);
        c+=vec3(.52,.30,.25)*fresnel;
        vec2 glint=uv+normalize(v).xy*.28;
        c+=vec3(.18,.2,.26)*circle(glint-vec2(-.24,.52),.46);
        c+=vec3(1.1)*circle(glint-vec2(-.27,.37),.206);
        c+=vec3(.94,.99,1.)*circle(glint-vec2(.29,-.19),.087);
        c+=vec3(.92,.67,.48)*circle(glint-vec2(-.45,-.61),.053);
        gl_FragColor=vec4(c,1.);
      }`
  })
}

// A shared curved reflection field gives the gold, enamel and satin surfaces
// a broad softbox highlight, warm bounce light and a bright edge.
export function enamel(hex:string, gloss=1) {
  return new T.ShaderMaterial({
    uniforms:{base:{value:tint(hex)},gloss:{value:gloss}},
    vertexShader:`
      varying vec3 N,V;
      void main(){
        vec4 p = modelViewMatrix*vec4(position,1.);
        N=normalMatrix*normal; V=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 N,V;
      uniform vec3 base;
      uniform float gloss;
      void main(){
        vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.),v=normalize(V);
        vec3 r=reflect(-v,n);
        vec3 key=normalize(vec3(-.58,.78,.51));
        float diffuse=smoothstep(-.86,.88,dot(key,n));
        vec3 c=base*mix(vec3(.79,.47,.49),vec3(1.1,1.08,1.),diffuse);
        float edge=pow(1.-clamp(dot(v,n),0.,1.),2.);
        c+=vec3(.23,.19,.17)*edge;
        c+=vec3(.21,.19,.15)*pow(max(0.,-n.y),5.);
        float hot=max(0.,dot(r,key));
        c+=gloss*(vec3(1.,.96,.85)*(.74*pow(hot,53.)+.25*pow(hot,7.))
          +vec3(.73,.85,1.)*.51*pow(max(0.,dot(r,normalize(vec3(.97,.38,-.4)))),23.)
          +.22*pow(max(0.,r.y),5.));
        vec3 peak=max(c-.83,0.);
        c=min(c,vec3(.83))+.19*(1.-exp(-peak*5.));
        gl_FragColor=vec4(c,1.);
      }`
  })
}
