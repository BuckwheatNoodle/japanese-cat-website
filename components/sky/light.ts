import * as T from "three"

function pool(scene:T.Scene, count:number, paint:string) {
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 p;
      void main(){
        p=2.*uv-1.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      void main(){
        float r=dot(p,p);
        ${paint}
      }`
  })
  const batch=new T.InstancedMesh(new T.PlaneGeometry(),material,count)
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  batch.frustumCulled=false
  scene.add(batch)
  const stamp=new T.Object3D()
  return {
    start(){ batch.count=0 },
    add(x:number,y:number,z:number,w:number,h=w,pitch=0,angle=0) {
      stamp.position.set(x,y,z)
      stamp.scale.set(w,h,1)
      stamp.rotation.set(pitch,0,angle)
      stamp.updateMatrix()
      batch.setMatrixAt(batch.count++,stamp.matrix)
    },
    end(){batch.visible=batch.count>0;batch.instanceMatrix.needsUpdate=true},
  }
}

export function effects(scene:T.Scene){
  const glitter=pool(scene,130,`
    float rays=(1.-smoothstep(.01,.047,abs(p.x*p.y)+r*.043));
    gl_FragColor=vec4(1.,.998,.87, .38*exp(-3.8*r)+rays);
  `)
  const glows=pool(scene,24,`
    gl_FragColor=vec4(1.,.875,.34,.48*exp(-3.8*r));
  `)
  const shadows=pool(scene,38,`
    gl_FragColor=vec4(.36,.12,.34,.47*exp(-3.6*r));
  `)
  function flecks(t:number,travel:number,menu:boolean,aspect:number){
    glitter.start()
    for(let i=0;i<98;i++){
      const d=i%2?1:-1
      const k=.5+.5*Math.sin(73.22*i+t*2.7)
      const y=(i*.618034%1)*12-3+.23*Math.cos(t+i)
      const z=menu?-3-i%6:6-(i*4.721+86-travel%86)%86
      const x=menu?d*(.10+(i*.7574%1)*.4)*(10.48-z)*.814*aspect:d*(4.39+i*1.942%7)
      const size=(.068+.26*k*k)*(i%3?.56:1)
      glitter.add(x,y,z,size,size*1.14,0,.16*Math.sin(i+t))
    }
    glitter.end()
  }
  return {glows,shadows,flecks}
}