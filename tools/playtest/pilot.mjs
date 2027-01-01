// 🤖 A simple bot that flies with the same controls a player has. Body of (G, IDLE) => input
export const PILOT = `
const S=G.ship,V=S.p.constructor,inv=S.q.clone().invert();if(!G.active)return IDLE;
const c=f=>f.hit??(f.hitY?f.p.clone().setY(f.p.y+f.hitY):f.p),goals=G.mission?.goals?.()??[];
let aim=null,shoot=false,boost=false,thr=.55;const t=G.target&&!G.target.dead?G.target:(goals.length?null:G.foes.filter(f=>!f.dead&&f.def.speed).sort((a,b)=>a.p.distanceTo(S.p)-b.p.distanceTo(S.p))[0]??null);
const type=G.mission&&G.world.axis&&S.p.z>-4180&&!G.freeBoost?'tunnel':'';
if(type==='tunnel'){aim=G.world.axis({z:S.p.z-150}).clone();for(const b of G.world.blades){const d=S.p.z-b.z;if(d>0&&d<230){const c0=G.world.axis({z:b.z}),a=b.a+b.w*(d/S.speed)+1.047;let best=null,bd=9;for(const k of[0,2.094,4.189]){const q=new V(c0.x+Math.cos(a+k)*25,c0.y+Math.sin(a+k)*25,b.z);const e=q.distanceTo(S.p)+0;if(!best||e<bd){best=q;bd=e}}aim=best;break}}thr=.5;shoot=true}
else if(G.freeBoost){aim=S.p.z<-4200?goals[0]?.p.clone():G.world.axis({z:S.p.z+150}).clone();boost=true}
else if(goals.length&&!goals[0].f){aim=goals[0].p.clone();boost=S.p.distanceTo(aim)>260;shoot=!!t}
else{const g=t&&(!goals.length||t.p.distanceTo(S.p)<520)?t:(goals.sort((a,b)=>a.p.distanceTo(S.p)-b.p.distanceTo(S.p))[0]?.f??t);if(g){const p=c(g).clone(),d=p.distanceTo(S.p);if(d<(/prime|shell/.test(g.kind)?330:g.r+90))G._off=1.6;aim=p.addScaledVector(g.v,d/950);shoot=true;thr=d>700?1:.35;if((G._off=(G._off??0)-1/60)>0){aim=S.p.clone().add(S.p.clone().sub(c(g)).setLength(300)).add(new V(0,120,40));shoot=false;thr=.8}}}
if(G.world.ceiling&&type!=='tunnel'){const z=S.p.z-170,x=190*Math.sin(z/560)+85*Math.sin(z/247+1);const g=goals[0];const far=g&&Math.abs(g.p.z-S.p.z)>430;if(far){aim=new V(x,120,z*(1));if(g.p.z>S.p.z){const z2=S.p.z+170;aim=new V(190*Math.sin(z2/560)+85*Math.sin(z2/247+1),140,z2)}shoot=!!t}if(aim)aim.y=Math.max(70,Math.min(200,aim.y))}
if(!aim)return{...IDLE,fire:false};
for(const a of G.world.near??[]){const r=a.p.clone().sub(S.p),d=r.length();if(d<a.r+120&&r.clone().applyQuaternion(inv).z<0){aim.add(S.p.clone().sub(a.p).setLength((a.r+120-d)*1.3))}}
const r=aim.sub(S.p).applyQuaternion(inv).normalize(),k=x=>Math.max(-1,Math.min(1,x*3.2));
const back=r.z>0;return{...IDLE,yaw:back?(r.x<0?1:-1):k(-r.x),pitch:back?k(r.y)*.5:k(r.y),set:thr,boost,fire:shoot&&r.z<-.9,missile:G.lock>=1&&G.vit.missiles>0&&t&&t.hp>60&&Math.random()<.02,emp:G.vit.emp>0&&G.vit.shield<15&&Math.random()<.02,device:'bot'}`
