import * as T from "three"
import { skies } from "@/lib/sky-race"
import { tint } from "./plush"

export function runway(scene:T.Scene, course:number) {
  const palette=skies[course]
  const geo=new T.BufferGeometry()
  const rows=119
  const profile=[
    [-4.38,-.48],[-4.38,.14],[-4.31,.28],[-4.21,.33],[-3.99,.33],[-3.9,.28],[-3.82,.14],[-3.82,0],
    [0,0],[3.82,0],[3.82,.14],[3.9,.28],[3.99,.33],[4.21,.33],[4.31,.28],[4.38,.14],[4.38,-.48],
  ]
  const n=profile.length
  const pos=new T.BufferAttribute(new Float32Array(rows*n*3),3)
  const uv=new T.BufferAttribute(new Float32Array(rows*n*2),2)
  const index:number[]=[]
  for(let j=0;j<rows;j++) {
    profile.forEach(([x,y],i)=>{
      const k=j*n+i
      pos.setXYZ(k,x,y-.018*Math.max(0,j-86)**2,14-j)
      uv.setXY(k,x,j-14)
      if(j&&i) index.push(k-n-1,k-n,k,k-n-1,k,k-1)
    })
  }
  geo.setIndex(index)
  geo.setAttribute("position",pos)
  geo.setAttribute("uv",uv)
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{
      scroll:{value:0}, mist:{value:tint(palette.fog)}, left:{value:tint(palette.road[0])},
      center:{value:tint(palette.road[1])},right:{value:tint(palette.road[2])},
      turbo:{value:0}, shade:{value:new T.Vector2()},
    },
    vertexShader:`
      varying vec2 path;
      varying vec3 view;
      void main() {
        path=uv;
        vec4 p=modelViewMatrix*vec4(position,1.);
        view=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform vec3 left,center,right,mist;
      uniform vec2 shade;
      uniform float scroll,turbo;
      varying vec2 path;
      varying vec3 view;
      float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
      void main(){
        float x=path.x, z=path.y, s=z+scroll, a=abs(x);
        float px=max(.006,fwidth(x));
        float lane=mod(x+1.275,2.55)-1.275;
        float t=abs(lane)/1.275;
        float brick=fract(s*.24);
        vec3 c=mix(mix(left,center,smoothstep(-1.57,-.98,x)),right,smoothstep(.98,1.57,x));
        c=mix(c,vec3(1.,.99,.96),.10+.07*cos(3.14159*brick));
        c*=1.-.11*pow(max(t,0.),3.);
        c+=.12*smoothstep(.94,.98,t);
        float seam=1.-smoothstep(.0,.008+fwidth(s)*.17,min(brick,1.-brick));
        c+=vec3(.15,.14,.18)*seam;
        c+=.16*pow(max(0.,sin((x+z*.067)*2.1)),10.)*smoothstep(-7.,3.,z);
        c+=.12*pow(max(0.,cos(1.1*x+z*.115)),4.);
        float stripe=1.-smoothstep(.018,.036+px,abs(a-1.275));
        c=mix(c,vec3(1.),stripe*(.63+.33*step(.58,brick)));
        vec2 sprinkle=vec2(x*4.,s*3.);
        float grit=hash(floor(sprinkle));
        vec2 p=fract(sprinkle)-.5;
        float twinkle=1.-smoothstep(.01,.04,abs(p.x*p.y)+.09*dot(p,p));
        c+=.255*twinkle*step(.907,grit)*(1.-smoothstep(4.,22.,z));
        float rail=smoothstep(3.78,3.82,a);
        if(rail>0.){
          vec3 curb=mix(vec3(1.,.32,.51),vec3(1.,.97,.82),smoothstep(-.16,.16,cos(s*2.75+a*3.7)));
          curb*=.71+.3*smoothstep(3.82,4.08,a);
          curb+=.4*exp(-pow(abs(a-4.19)*21.,2.));
          c=mix(c,curb,rail);
        }
        c+=vec3(.19,.16,.11)*exp(-abs(a-3.72)*8.);
        c*=1.-.19*exp(-abs(a-3.8)*5.);
        vec2 q=vec2((x-shade.x)*.97,z*1.3);
        c=mix(c,vec3(.34,.12,.39),(.37-.085*shade.y)*exp(-dot(q,q)*1.67));
        if(turbo>.5) {
          float line=abs(a-3.62);
          c=mix(c,vec3(1.,.67,.09),.76*exp(-line*3.2));
          c+=vec3(.9,.8,.42)*exp(-line*13.);
          c+=.34*vec3(.55,.98,1.)*smoothstep(.57,1.,t);
        }
        c=mix(c,mist,smoothstep(29.,78.,view.z));
        gl_FragColor=vec4(c,1.);
      }`
  })
  const road=new T.Mesh(geo,mat)
  road.frustumCulled=false
  scene.add(road)
  return (curve:(z:number)=>number, travel:number, x:number, jump:number, boost:boolean, visible:boolean) => {
    road.visible=visible
    if (!visible) return
    mat.uniforms.scroll.value=travel
    mat.uniforms.shade.value.set(x,jump)
    mat.uniforms.turbo.value=Number(boost)
    for(let row=0;row<rows;row++) {
      const dx=curve(row-14)
      for(let i=0;i<n;i++) pos.setX(row*n+i,profile[i][0]+dx)
    }
    pos.needsUpdate=true
  }
}

// One fading curved wake follows the actual path through the air.
export function wake(scene:T.Scene) {
  const geo=new T.PlaneGeometry(1,1,1,22)
  const pos=geo.getAttribute("position")
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{time:{value:0},power:{value:0}},
    vertexShader:`
      varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec2 v;
      uniform float time,power;
      void main(){
        vec3 rgb=.72+.33*cos(6.283*(vec3(.0,-.33,-.67)+v.x*.86-.08));
        float shine=pow(max(0.,cos(42.*v.x+sin(v.y*5.+time*4.))),16.);
        float edge=sin(v.x*3.14159);
        float a=smoothstep(0.,.11,edge)*smoothstep(.01,.84,v.y);
        vec3 gold=mix(vec3(1.,.57,.08),vec3(1.,1.,.73),shine);
        rgb=mix(rgb,gold,power*(1.-smoothstep(.22,.42,edge)));
        gl_FragColor=vec4(rgb+.15*shine+power*.12,a*.94);
      }`
  })
  const ribbon=new T.Mesh(geo,mat)
  ribbon.frustumCulled=false
  scene.add(ribbon)
  const positions=Array.from({length:23},()=>new T.Vector3())
  let last=-1
  return (x:number,y:number,dist:number,time:number,boost:boolean,visible:boolean)=>{
    ribbon.visible=visible
    if(!visible){ last=-1; return }
    const dx=dist-last
    if(last<0||dx<0) positions.forEach(p=>p.set(x,y,0))
    last=dist
    positions[0].set(x,y,0)
    const width=boost?.74:.49
    for(let i=1;i<=22;i++) positions[i].lerp(positions[i-1],1-Math.exp(-Math.max(0,dx)*2.8))
    positions.forEach((p,i)=>{
      const w=width*(1+i*.023)
      for(let j=0;j<2;j++) pos.setXYZ(2*i+j,p.x+(j?1:-1)*w,p.y+.48+.047*Math.sin(i*.5+time*6),i*.305+.08)
    })
    mat.uniforms.time.value=time
    mat.uniforms.power.value=Number(boost)
    pos.needsUpdate=true
  }
}
