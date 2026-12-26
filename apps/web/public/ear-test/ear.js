const words={"come": {"en": "come", "s": "maa", "t": "mid", "ms": {"male": 570, "female": 550}}, "dog": {"en": "dog", "s": "mǎa", "t": "rising", "ms": {"male": 710, "female": 840}}, "far": {"en": "far", "s": "glai", "t": "mid", "ms": {"male": 550, "female": 660}}, "near": {"en": "near", "s": "glâi", "t": "falling", "ms": {"male": 520, "female": 500}}, "rice": {"en": "rice", "s": "kâao", "t": "falling", "ms": {"male": 720, "female": 730}}, "white": {"en": "white", "s": "kǎao", "t": "rising", "ms": {"male": 860, "female": 890}}, "want-to": {"en": "want to", "s": "yàak", "t": "low", "ms": {"male": 460, "female": 450}}, "difficult": {"en": "difficult", "s": "yâak", "t": "falling", "ms": {"male": 510, "female": 570}}, "forest": {"en": "forest", "s": "bpàa", "t": "low", "ms": {"male": 430, "female": 330}}, "aunt": {"en": "aunt", "s": "bpâa", "t": "falling", "ms": {"male": 470, "female": 690}}};
const pairs=[["come", "dog"], ["far", "near"], ["rice", "white"], ["want-to", "difficult"], ["forest", "aunt"]];
const ink={mid:"#112d4e",low:"#384da9",falling:"#643404",high:"#2a753f",rising:"#9e478f"};
const $=s=>document.querySelector(s),wait=ms=>new Promise(r=>setTimeout(r,ms));
const coin=()=>crypto.getRandomValues(new Uint8Array(1))[0]&1;
const shuffled=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(crypto.getRandomValues(new Uint32Array(1))[0]/2**32*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
// One player for every sound: an iPhone lets a player go on by itself once a tap has started it.
const player=new Audio(),file=(w,v)=>"/ear-test/a/"+w+"-"+v+".mp3";player.preload="auto";for(const w in words)for(const v of ["male","female"])fetch(file(w,v)).catch(()=>{});
let token=0,round=[],at=0,answers=[];
const show=id=>{for(const s of document.querySelectorAll("section"))s.hidden=s.id!==id;scrollTo(0,0)};
const play=(w,v)=>new Promise((done,fail)=>{player.onended=done;player.onerror=fail;player.src=file(w,v);player.play().catch(fail)});
const stop=()=>{token++;player.onended=player.onerror=null;player.pause();for(const n of document.querySelectorAll(".on"))n.classList.remove("on")};
async function sound(){stop();const me=token,q=round[at],other=q.voice==="male"?"female":"male";const step=async(sel,w,v)=>{if(me!==token)return;$(sel).classList.add("on");await play(w,v);if(me!==token)return;$(sel).classList.remove("on");await wait(420)};
 try{await step("#first",q.word,q.voice);await wait(200);await step("#c0",q.choices[0],other);await step("#c1",q.choices[1],other);if(me===token)for(const b of ["#c0","#c1"])$(b).disabled=false}catch{if(me===token)$("#trouble").hidden=false}}
function question(){$("#count").textContent=`Question ${at+1} of 10`;$("#trouble").hidden=true;for(const b of ["#c0","#c1"])$(b).disabled=true;sound()}
function start(){round=shuffled([...pairs,...pairs]).map((p,i)=>({pair:p,word:p[coin()],choices:coin()?p:[p[1],p[0]],voice:i%2?"male":"female"}));at=0;answers=[];show("ask");question()}
function choose(n){const q=round[at];stop();answers.push({pair:q.pair,right:q.choices[n]===q.word});at++;if(at<round.length)question();else end()}
function end(){$("#list").innerHTML=pairs.map(p=>{const r=answers.filter(a=>a.pair===p).filter(a=>a.right).length;return`<li><div class="names">${p.map(w=>`<button class="word" data-w="${w}"><b style="color:${ink[words[w].t]}">${words[w].s}</b><span>${words[w].en}</span><i>${words[w].t} tone</i></button>`).join("")}</div><p>${["You mixed them up both times.","You chose the right word one time of two.","You chose the right word both times."][r]}</p></li>`}).join("");show("end")}
$("#start").onclick=start;$("#again").onclick=()=>{for(const b of ["#c0","#c1"])$(b).disabled=true;sound()};$("#c0").onclick=()=>choose(0);$("#c1").onclick=()=>choose(1);$("#new").onclick=start;
$("#list").onclick=e=>{const b=e.target.closest(".word");if(!b)return;stop();b.classList.add("on");play(b.dataset.w,"male").catch(()=>{}).finally(()=>b.classList.remove("on"))};
show("intro");document.documentElement.dataset.ready="1";
