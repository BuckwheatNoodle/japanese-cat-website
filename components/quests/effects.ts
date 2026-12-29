import type { Night } from "./night"

// Project into the same tilted plane as the orthographic camera.
export function paintEffects(ctx:CanvasRenderingContext2D,r:Night,px:number,py:number,scale:number,cos:number,sin:number,reduced:boolean){
  const {width,height}=ctx.canvas
  ctx.resetTransform()
  ctx.clearRect(0,0,width,height)
  ctx.setTransform(scale,0,0,scale,width*.5-px*scale,height*.5-py*scale*cos)
  const tau=Math.PI*2
  ctx.lineCap="round"
  function circle(x:number,y:number,radius:number,stroke:string,line:number,fill?:string){
    ctx.beginPath();ctx.ellipse(x,y,radius,radius*cos,0,0,tau)
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    ctx.lineWidth=line;ctx.strokeStyle=stroke;ctx.stroke()
  }
  function ray(x:number,y:number,dx:number,dy:number,w:number,ink:string){
    ctx.strokeStyle=ink;ctx.lineWidth=w
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx,y+dy);ctx.stroke()
  }
  function gleam(x:number,y:number,size:number,ink:string){
    ctx.beginPath()
    for(let i=0;i<8;i++){
      const angle=i*tau/8,rad=i%2?size*.29:size
      ctx.lineTo(x+rad*Math.cos(angle),y+rad*Math.sin(angle)*1.3)
    }
    ctx.closePath();ctx.fillStyle=ink;ctx.fill()
  }
  if(!reduced){
    for(const s of r.shots){
      if(s.kind<0||(s.x-r.x)**2+(s.y-r.y)**2<2.3)continue
      const x=s.x,y=s.y*cos-.47*sin
      ray(x,y,-s.dx*.056,-s.dy*.056*cos,.16,s.kind===4?"#ff8ac286":"#ffd43f70")
      ray(x,y,-s.dx*.036,-s.dy*.036*cos,.058,"#fffde5d9")
    }
    for(const p of r.drops)if(p.pull)ray(p.x,p.y*cos-.1,(p.x-r.x)*.08,(p.y-r.y)*.08*cos,.055,"#98fff6d0")
  }
  for(const f of r.fx){
    const life=f.kind===6?.48:f.kind===3?.24:.32
    const t=Math.max(0,1-f.t/life)
    const y=f.y*cos
    ctx.globalAlpha=1-t*t
    if(f.kind===3&&f.fromX!=null&&f.fromY!=null){
      const dx=f.x-f.fromX,dy=(f.y-f.fromY)*cos
      for(let i=0;i<2;i++){
        ctx.lineWidth=i?.056:.17;ctx.strokeStyle=i?"#fefeff":"#8b77ffb5"
        ctx.beginPath();ctx.moveTo(f.fromX,f.fromY*cos-.4)
        for(let j=1;j<=5;j++)ctx.lineTo(f.fromX+dx*j/5+(j===5?0:j%2?.16:-.16),f.fromY*cos+dy*j/5-.4)
        ctx.stroke()
      }
      gleam(f.x,y-.4,.37,"#fff59b")
    }else if(f.kind===0){
      if(!reduced)for(let i=0;i<5;i++){
        const a=i*1.2566+f.x,d=(.12+Math.sqrt(t)*.84)*f.size
        gleam(f.x+Math.cos(a)*d,y-.31+Math.sin(a)*d,.19*(1-t*.74),["#fff7ae","#fff","#ffac51","#ff9bdc","#fff"][i])
      }
    }else{
      const size=f.size*(reduced?1:1-(1-t)**3)
      circle(f.x,y,size,f.kind===5?"#ff5476":f.kind===2?"#97ffff":"#ffed84",.09,f.kind===5?"#ff49494a":f.kind===2?"#59eeff1f":"#ffed611a")
      if(!reduced&&f.kind===6)for(let i=0;i<24;i++)gleam(f.x+size*Math.cos(i*tau/24),y+size*cos*Math.sin(i*tau/24),.27,"#fff5b2")
    }
  }
  ctx.globalAlpha=1
  if(r.fever>0){
    const t=reduced?0:r.time
    circle(r.x,r.y*cos,1.07,"#ffdb54",.064,"#ffd86112")
    for(let i=0;i<6;i++)gleam(r.x+1.08*Math.cos(t*3+i*tau/6),r.y*cos+cos*1.08*Math.sin(t*3+i*tau/6),.16,"#fffcd2")
  }
  if(r.guard>0)circle(r.x,r.y*cos-.42,.98,"#9bffff",.076,"#5ffcff25")
  // Hostile shots and blast zones must remain readable over every weapon.
  for(const w of r.warnings){
    circle(w.x,w.y*cos,1.65,"#fff2ce",.13,"#ff134b4d")
    circle(w.x,w.y*cos,1.65,"#ee124a",.088)
    circle(w.x,w.y*cos,Math.max(.01,1.65*(1-w.t/1.3)),"#ffab8c",.06,"#fc164047")
  }
  for(const s of r.shots)if(s.kind<0){
    const y=s.y*cos-.18
    circle(s.x,y,.275,"#741047",.11,"#ff245c")
    circle(s.x,y,.245,"#fff7db",.068)
  }
}
