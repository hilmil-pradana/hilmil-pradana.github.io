// Illustrative figures, procedurally drawn from analytic curves, not experimental data.
(() => {
  const canvas = document.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const {cos, sin, exp, PI} = Math;
  let ink, light, warm, paper, teal, seed;
  function random(){
    seed = (Math.imul(1664525,seed)+1013904223) >>> 0;
    return seed / 4294967296;
  }
  function line(points, color, width=1, alpha=1, dash=[], fill=''){
    ctx.beginPath(); points.forEach(([x,y],i)=> i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.setLineDash(dash);ctx.globalAlpha=alpha;
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function dot([x,y],r,color,alpha=1){
    ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,PI*2);ctx.fill();
  }
  function point(p,r=4){
    dot(p,r+5,warm,.15);dot(p,r+1.4,paper);dot(p,r,warm);
  }
  function cross([x,y],size=4){
    line([[x-size,y],[x+size,y]],ink,.85,.55);
    line([[x,y-size],[x,y+size]],ink,.85,.55);
  }
  const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));
  function field(){
    // Perspective projection of a continuous surface with two ridges.
    const g=(x,y)=>exp(-(x*x+y*y));
    const elev=(u,v)=>194*g((u-.29+.19*v)/.39,(v+.42)/.55)+
      116*g((u+.55-.20*v)/.42,(v+.09)/.53)+
      77*g((u-.38-.47*v)/.53,(v-.58)/.48)-
      15*g((u-.13)/.59,(v-.12)/.4)+9*sin(4*u+v*3)+6*cos(6*v-2*u);
    const project=(u,v,z=0)=>[286+171*u-97*v,268+43*u+68*v-z];
    const pos=(u,v)=>project(u,v,elev(u,v)+14);
    for(let i=-10;i<=10;i++){
      const a=i/10;
      line([project(-1,a),project(1,a)],teal,.7,.21);
      line([project(a,-1),project(a,1)],teal,.7,.21);
    }
    for (const [a,b] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
      const p=project(a,b);
      line([p,[p[0],p[1]-92]],ink,.7,.3,[2,4]);cross(p);
    }
    // Fine wire and sampled points, drawn back to front.
    const N=180, M=126;
    let last;
    for(let j=0;j<=M;j++){
      const v=2*j/M-1;
      const row=seq(N,u=>pos(2*u-1,v));
      if(last){
        ctx.globalAlpha=.96;ctx.beginPath();
        last.forEach(([x,y])=>ctx.lineTo(x,y));
        for(let k=N;k>=0;k--)ctx.lineTo(...row[k]);
        ctx.fillStyle=paper;ctx.fill();
        for(let k=0;k<=N;k+=3){
          line([last[k], row[k]],teal,.59,k%9===0?.42:.25);
        }
      }
      line(row,teal,j%9===0?.95:.53,j%3===0?.54:.21);
      row.forEach((p,k)=>{
        const h=elev(2*k/N-1,v);
        let depth=(p[0]+p[1])/950;
        dot(p,.68+.38*depth+.11*cos(h/19), h>153?teal:ink,.58+.23*depth);
      });
      last=row;
    }
    // Project three example samples and draw an interpolated path.
    const trace=t=>pos(-.82+1.61*t,0.3-.33*t-.22*sin(5.7*t));
    line(seq(155,trace),paper,3.4,.72);
    line(seq(155,trace),warm,1.9,1,[4,3.2]);
    for(const t of [0,.24,.5,.74,1])point(trace(t),t===.74?4.8:3.6);
    for(const [a,b,vertical] of [[.363,-.42,26],[-.56,-.1,45],[.73,.61,78]]){
      const [x,y]=pos(a,b);
      line([[x,y],[x,y-vertical]],ink,.85,.69,[2.3,3.5]);
      dot([x,y],3.5,paper);dot([x,y],2.7,teal);cross([x,y-vertical],4.4);
    }
    for(let i=0;i<210;i++){
      let u=2*random()-1, v=2*random()-1;
      const p=pos(u,v);p[1]-=10+random()**2*95;
      if(p[1]>14)dot(p,random()*.95+.38,random()<.16?warm:teal,.2+random()*.42);
    }
  }
  function neuron(){
    for(let x=35;x<545;x+=16) for(let y=24;y<381;y+=16)dot([x,y],.8,teal,.14);
    const center=[277,209];
    const project=([x,y])=>[center[0]+x*1.28,center[1]+y*.9];
    function grow(start,angle,length,r,depth){
      let p=start;
      const n=Math.ceil(length/2.2);
      for(let k=0;k<n;k++){
        angle+=(random()-.5)*.48;
        let q=[p[0]+2.2*cos(angle),p[1]+2.2*sin(angle)];
        const thickness=r*(1-.62*k/n);
        line([project(p),project(q)],teal,thickness+.4,.83);
        if(random()<.17)dot(project(q),thickness/2+random()*1.15,ink,.74);
        if(depth>0 && k>n*.32 && k<n*.8 && random()<.085){
          grow(q,angle+(random()>.5?1:-1)*(.49+.46*random()),length*.46,r*.46,depth-1);
        }
        p=q;
      }
      if(depth){
        grow(p,angle+.25+random()*.52,length*(.54+random()*.21),r*.57,depth-1);
        grow(p,angle-.32-random()*.53,length*(.51+random()*.26),r*.54,depth-1);
      }else{dot(project(p),random()*1.8+.6,random()>.64?warm:teal,.85)}
    }
    ctx.lineCap='round';
    for (let i=0;i<8;i++)grow([0,0],2*PI*i/8+.18,52+random()*18,4+random()*3,5);
    for(let i=0;i<1500;i++){
      const a=random()*2*PI,r=13*random()**.48*(1+.21*sin(6*a));
      dot(project([cos(a)*r,sin(a)*r]),random()*1.9,ink,.65);
    }
    point(center,5);
    for(const x of [38,532])for(const y of [30,370])cross([x,y]);
  }
  function tracking(){
    const project=(x,y,z)=>[292+x*180-y*78,224+x*46+y*56-z*125];
    for(let i=0;i<=20;i++){
      const k=i/10-1;
      line([project(k,-1,-.4),project(k,1,-.4)],ink,.65,.19);
      line([project(-1,k,-.4),project(1,k,-.4)],ink,.65,.19);
    }
    for(let j=0;j<14;j++){
      const a=(j/13-.5)*1.7;
      const track=t=>project(2*t-1,a*cos(4*t+.4)+.28*sin(8*t+j*.5),
        .28+.63*sin(4.62*t+1.1*a-.3)+.29*cos(10*t-2*a)+.32*a);
      line(seq(170,track),j===4?warm:teal,j===4?2.3:1.1,.85);
      seq(40,t=>dot(track(t),j===4?2.1:1.4,j===4?warm:ink,.8));
      const p=track(.7+.15*sin(j));
      line([p,[p[0],p[1]+51]],teal,1,.4,[2,3]);
      point(p,j===4?5:3);
    }
  }
  window.renderDiagram=index=>{
    if(!ctx)return;
    const dark=document.documentElement.classList.contains('dark');
    ink=dark?'#8fdac6':'#074b48';light=dark?'#32615a':'#c2deda';
    paper=dark?'#101e1e':'#fafaf6';teal=dark?'#5bcbb5':'#04857a';warm=dark?'#ffa070':'#ed723e';
    seed=947;
    ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,570,400);ctx.save();
    ctx.lineJoin='round';
    [field,neuron,tracking][index]();ctx.restore();
  };
})();
