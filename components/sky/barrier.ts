import * as T from "three"
import { turboTime } from "@/lib/sky-race"

// Keep the centre clear so the pilot and the next obstacle stay readable.
export function barrier(scene:T.Scene) {
  const field=new T.Group()
  scene.add(field)
  const time={value:0}, charge={value:1}
  const glass=new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    uniforms:{time,charge},
    vertexShader:`
      varying vec3 surface,eye;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        eye=-p.xyz;
        surface=normalMatrix*normal;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 surface,eye;
      uniform float time,charge;
      void main(){
        vec3 v=normalize(eye), n=normalize(surface);
        float facing=clamp(dot(n,v),0.,1.);
        float edge=1.-facing;
        vec3 right=normalize(cross(vec3(0.,1.,0.),v));
        vec2 uv=vec2(dot(right,n),dot(cross(v,right),n));
        float angle=atan(uv.y,uv.x);
        float wave=.5+.5*sin(3.*angle-2.7*time);
        vec3 pearl=mix(vec3(.17,.92,1.),vec3(.96,.39,1.),wave);
        float rim=smoothstep(.55,.81,edge);
        vec3 gold=mix(vec3(1.,.51,.025),vec3(1.,.97,.31),.35+.65*wave);
        vec3 c=mix(pearl,gold,rim);
        c+=vec3(.85,.92,1.)*exp(-pow(abs(edge-.58)*17.,2.));
        c+=vec3(.62,.53,.76)*smoothstep(.82,.97,edge);
        float gloss=1.-smoothstep(.03,.063,abs(length(uv)-.78));
        gloss*=smoothstep(.89,.99,dot(uv,vec2(-.68,.73))/.78);
        gloss+=1.-smoothstep(.047,.068,length(uv-vec2(-.25,.75)));
        float alpha=.028+.85*smoothstep(.12,.7,edge);
        alpha+=.13*wave*edge;
        gl_FragColor=vec4(mix(c,vec3(1.),gloss),charge*clamp(alpha+.75*gloss,0.,1.));
      }`
  })
  const bubble=new T.Mesh(new T.SphereGeometry(1.51,56,36),glass)
  bubble.renderOrder=3
  field.add(bubble)

  // A pair of comet tails orbits the outside of the dome.
  const band=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{time,charge},
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      uniform float time,charge;
      void main(){
        float d=abs(coord.y-.5)*2.;
        float comet=fract(2.*coord.x-.62*time);
        float width=.18+.82*comet;
        float core=1.-smoothstep(.15,.3,d/width);
        float glow=exp(-3.8*d*d);
        vec3 c=mix(vec3(1.,.58,.04),vec3(1.,1.,.79),core);
        gl_FragColor=vec4(c,charge*(.55*glow+core)*smoothstep(.02,.95,comet));
      }`
  })
  const ribbon=new T.PlaneGeometry(1,1,96,1)
  const positions=ribbon.getAttribute("position")
  const uv=ribbon.getAttribute("uv")
  for(let i=0;i<positions.count;i++){
    const a=uv.getX(i)*Math.PI*2
    positions.setXYZ(i,1.63*Math.cos(a),.34*(uv.getY(i)-.5),1.63*Math.sin(a))
  }
  const orbit=new T.Mesh(ribbon,band)
  orbit.renderOrder=4
  field.add(orbit)
  return (center:T.Vector3, remaining:number, reduced:boolean)=>{
    field.visible=remaining>0
    if(!field.visible) return
    const age=turboTime-remaining
    time.value=reduced?0:age
    const pulse=reduced?0:Math.sin(Math.min(1,age/.36)*Math.PI)
    charge.value=reduced?1:.48+.52*T.MathUtils.smoothstep(remaining,0,.25)
    field.scale.setScalar(1+.115*pulse)
    field.position.copy(center)
    field.position.y+=1.23
    orbit.rotation.set(-.21,.0,.34+.13*Math.sin(time.value*3.1))
    orbit.position.y=-.42
  }
}
