const tones={mid:[.52,.515,.53],low:[.72,.93,1.02],falling:[.2,-.41,.86],high:[.38,.39,.04],rising:[.78,1.49,.24]};
const ink={mid:"#112d4e",low:"#384da9",falling:"#643404",high:"#2a753f",rising:"#9e478f"};
// The shape of each tone as the app draws it: strokes in packages/ui/lib/tone-strokes.ts.
const strokes={mid:[.52,.515,.53],low:[.72,.93,1.02],falling:[.2,-.41,.86],high:[.38,.39,.04],rising:[.78,1.49,.24]};
const toneY=(t,p)=>{const[a,c,b]=strokes[t],q=clamp(p),r=1-q;return r*r*a+2*r*q*c+q*q*b};
const curve=(t,x,y,w,h,to=1)=>{let d="";for(let i=0;i<=24;i++){const p=i/24*to;d+=(i?"L":"M")+(x+w*p).toFixed(2)+" "+(y+h*toneY(t,p)).toFixed(2)}return d};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,p)=>a+(b-a)*p,ease=p=>1-(1-p)**3,inOut=p=>p<.5?2*p*p:1-(2-2*p)**2/2;
const back=p=>{const c=1.7;return 1+(c+1)*(p-1)**3+c*(p-1)**2};
let W,ART,current;
const ready=Promise.all([fetch("words.json").then(r=>r.json()),fetch("art.json").then(r=>r.json())]).then(([w,a])=>{W=w;ART={};for(const k in a){const s=document.createElementNS("http://www.w3.org/2000/svg","svg");s.innerHTML=a[k];ART[k]=s}});
const part=(k,sel)=>{const n=(sel?ART[k].querySelector(sel):ART[k]).cloneNode(true);n.querySelectorAll(".moving-shadow,.fast-tongue").forEach(x=>x.remove());return sel?n.outerHTML:n.innerHTML};
const after=(ms,f)=>{const o=current;setTimeout(()=>{if(o===current)f()},ms)};
/* Plays a word in one of the two voices. on(p,begun): the voice is at p, on every frame. */
function say(id,{voice="male",rate=1,on=()=>{},end=()=>{}}={}){current?.stop();const a=new Audio(`a/${id}-${voice}.mp3`);a.playbackRate=rate;const t=W[id].v[voice];let t0,done=false;const me=current={stop(){done=true;a.pause()}};
 a.addEventListener("playing",()=>{t0??=performance.now();requestAnimationFrame(f)},{once:true});
 function f(){if(done)return;const s=(performance.now()-t0)/1000*rate;on(clamp((s-t.start)/(t.end-t.start)),s>=t.start);if(s<t.end+.08)requestAnimationFrame(f);else end()}
 a.play().catch(()=>{t0=performance.now();f()});return me}
/* Runs f(p) for ms. */
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
function run(ms,f,then=()=>{}){if(still){f(1);return then()}const o=current,t0=performance.now();(function g(){if(o!==current)return;const p=clamp((performance.now()-t0)/ms);f(p);p<1?requestAnimationFrame(g):then()})()}
const $=s=>document.querySelector(s);
