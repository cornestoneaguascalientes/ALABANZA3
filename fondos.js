/**
 * FONDOS.JS - Colección de fondos animados worship (canvas, sin imágenes ni videos) + la tipografía de cada fondo
 *
 * Cada fondo = { n, d, init(), draw(ctx, w, h, t, estado), dim? }. Se registran en Proy.Fondos.ALL con id 'f-<nombre>',
 * color, tipo, estilo de letra sugerido (sty 1..7, ver proyeccion.css: .pr-root[data-ty="N"]) y oscurecido central (dim).
 *   Proy.Fondos.build(host, id, { still })  -> { stop() }   (lo usa Proy.Render.Fx; still = miniatura de un solo cuadro)
 *   Proy.Fondos.setPhrase('Santo · Santo…')  frase que se repite en los fondos de texto en filas
 * Se carga ANTES de proy-render.js.
 */
(function (root) {
  'use strict';
  const Proy = root.Proy = root.Proy || {};
  let phrase = 'Santo · Santo · Santo · Aleluya';
  const SETS = [];
{

const R=(a,b)=>a+Math.random()*(b-a);
const vig=(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,h*.25,w/2,h/2,h*.95);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.6)');c.fillStyle=g;c.fillRect(0,0,w,h)};
const BG=[
{n:'Haces de luz',d:'Azul profundo, estilo Hillsong',init(){return{}},
draw(c,w,h,t){let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#070b24');g.addColorStop(1,'#02030a');c.fillStyle=g;c.fillRect(0,0,w,h);
c.globalCompositeOperation='lighter';
for(let i=0;i<6;i++){const x=w*(.1+i*.16),a=Math.sin(t*.00018+i*1.7)*.3,s=w*.09;
g=c.createLinearGradient(x,0,x+Math.sin(a)*h,h);g.addColorStop(0,'rgba(110,150,255,.22)');g.addColorStop(1,'rgba(110,150,255,0)');c.fillStyle=g;
c.beginPath();c.moveTo(x-s*.1,0);c.lineTo(x+s*.1,0);c.lineTo(x+Math.sin(a)*h+s,h);c.lineTo(x+Math.sin(a)*h-s,h);c.fill()}
c.globalCompositeOperation='source-over';vig(c,w,h)}},
{n:'Bokeh dorado',d:'Luces cálidas, estilo Elevation',init(){return Array.from({length:45},()=>({x:Math.random(),y:Math.random(),r:R(.012,.05),v:R(.00001,.00004),a:R(.15,.5),p:R(0,6)}))},
draw(c,w,h,t,s){let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0a0605');g.addColorStop(1,'#241208');c.fillStyle=g;c.fillRect(0,0,w,h);
c.globalCompositeOperation='lighter';
s.forEach(p=>{const y=((p.y-t*p.v)%1+1)%1,x=p.x+Math.sin(t*.0004+p.p)*.01,r=p.r*h,al=p.a*(.6+.4*Math.sin(t*.001+p.p));
g=c.createRadialGradient(x*w,y*h,0,x*w,y*h,r);g.addColorStop(0,`rgba(255,200,110,${al})`);g.addColorStop(.7,`rgba(255,160,60,${al*.4})`);g.addColorStop(1,'rgba(255,140,40,0)');c.fillStyle=g;c.beginPath();c.arc(x*w,y*h,r,0,7);c.fill()});
c.globalCompositeOperation='source-over';vig(c,w,h)}},
{n:'Humo azul',d:'Atmósfera suave, ideal para letras',init(){return Array.from({length:7},(_,i)=>({x:R(.1,.9),y:R(.2,.8),r:R(.3,.55),p:R(0,6),h:i%2?200:225}))},
draw(c,w,h,t,s){c.fillStyle='#02050d';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';
s.forEach(b=>{const x=(b.x+Math.sin(t*.00013+b.p)*.18)*w,y=(b.y+Math.cos(t*.00011+b.p)*.14)*h,r=b.r*w*.6;
const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`hsla(${b.h},80%,45%,.28)`);g.addColorStop(1,`hsla(${b.h},80%,40%,0)`);c.fillStyle=g;c.fillRect(0,0,w,h)});
c.globalCompositeOperation='source-over';vig(c,w,h)}},
{n:'Amanecer',d:'Rayos desde abajo, adoración y victoria',init(){return Array.from({length:30},()=>({x:Math.random(),y:Math.random(),v:R(.00002,.00006),r:R(.8,2.2)}))},
draw(c,w,h,t,s){let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#060814');g.addColorStop(.6,'#1a1030');g.addColorStop(1,'#5a2a14');c.fillStyle=g;c.fillRect(0,0,w,h);
c.globalCompositeOperation='lighter';const cx=w/2,cy=h*1.08;
for(let i=0;i<14;i++){const a=-Math.PI/2+(i-6.5)*.19+Math.sin(t*.0002+i)*.04,wd=.05;
g=c.createRadialGradient(cx,cy,0,cx,cy,h*1.3);g.addColorStop(0,'rgba(255,190,110,.2)');g.addColorStop(1,'rgba(255,190,110,0)');c.fillStyle=g;
c.beginPath();c.moveTo(cx,cy);c.arc(cx,cy,h*1.4,a-wd,a+wd);c.fill()}
s.forEach(p=>{const y=((p.y-t*p.v)%1+1)%1;c.fillStyle=`rgba(255,220,170,${.15+.5*y})`;c.beginPath();c.arc(p.x*w,y*h,p.r*h/500+.5,0,7);c.fill()});
c.globalCompositeOperation='source-over';vig(c,w,h)}},
{n:'Aurora',d:'Ondas fluidas turquesa y violeta',init(){return{}},
draw(c,w,h,t){c.fillStyle='#040613';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';
const cols=[[40,200,190],[120,90,255],[60,140,255],[170,90,230]];
cols.forEach((k,i)=>{const base=h*(.35+i*.13);c.beginPath();c.moveTo(0,h);
for(let x=0;x<=w;x+=w/60){const y=base+Math.sin(x*.004+t*.0004+i*2)*h*.07+Math.sin(x*.009-t*.0003+i)*h*.04;c.lineTo(x,y)}
c.lineTo(w,h);c.closePath();const g=c.createLinearGradient(0,base-h*.1,0,h);g.addColorStop(0,`rgba(${k},.28)`);g.addColorStop(1,`rgba(${k},0)`);c.fillStyle=g;c.fill()});
c.globalCompositeOperation='source-over';vig(c,w,h)}}
];
BG.forEach(b=>b.s=b.init());
SETS.push({set:'Set 1 · Primeros fondos',bg:BG,sty:[4, 2, 1, 5, 4],orig:false,dim:0});
}
{

const SANS='system-ui,-apple-system,"Segoe UI",sans-serif',SERIF='Georgia,"Times New Roman",serif';
const words=()=>phrase.split(/[\s·,]+/).filter(Boolean);
function base(c,w,h,t,o){let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,o.a);g.addColorStop(1,o.b);c.fillStyle=g;c.fillRect(0,0,w,h);
const x=w*(.5+Math.sin(t*.00017)*.25),y=h*(.5+Math.cos(t*.00013)*.2);g=c.createRadialGradient(x,y,0,x,y,w*.6);g.addColorStop(0,o.glow);g.addColorStop(1,'rgba(0,0,0,0)');c.globalCompositeOperation='lighter';c.fillStyle=g;c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over'}
function finish(c,w,h){let g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,h*.6);g.addColorStop(0,'rgba(0,0,0,.4)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,w,h);
g=c.createRadialGradient(w/2,h/2,h*.3,w/2,h/2,h*1.0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.6)');c.fillStyle=g;c.fillRect(0,0,w,h)}
function rows(c,w,h,t,o){const fs=Math.max(9,h*o.fs);c.font=`${o.wt} ${fs}px ${o.ff}`;c.textBaseline='middle';c.fillStyle=o.col;
const unit=phrase+'   ·   ',uw=Math.max(20,c.measureText(unit).width),rh=fs*o.gap;
c.save();c.translate(w/2,h/2);c.rotate(o.rot||0);c.translate(-w/2,-h/2);
let i=0;for(let y=-h*.6;y<h*1.6;y+=rh,i++){const dir=i%2?1:-1,off=(((t*o.sp*dir*h/1000)+i*uw*.37)%uw+uw)%uw;
for(let x=-w*.6-uw+off;x<w*1.6;x+=uw){const yy=o.wave?y+Math.sin(x/w*6.28*1.5+t*.0012+i*.4)*fs*.7:y;c.fillText(unit,x,yy)}}
c.restore()}
const BG=[
{n:'Filas azules',d:'Frase deslizando en filas, azul profundo',init(){return 0},
draw(c,w,h,t){const o={a:'#050a22',b:'#0b1a4a',glow:'rgba(70,120,255,.35)'};base(c,w,h,t,o);rows(c,w,h,t,{fs:.034,wt:700,ff:SANS,gap:2.2,sp:.014,col:'rgba(175,205,255,.17)'});finish(c,w,h)}},
{n:'Marquesina dorada',d:'Letras serif doradas, solemne y cálido',init(){return 0},
draw(c,w,h,t){base(c,w,h,t,{a:'#0b0704',b:'#1d1006',glow:'rgba(255,170,60,.3)'});rows(c,w,h,t,{fs:.04,wt:400,ff:SERIF,gap:2.4,sp:.01,col:'rgba(255,210,140,.2)'});finish(c,w,h)}},
{n:'Diagonal violeta',d:'Filas inclinadas, estilo conferencia',init(){return 0},
draw(c,w,h,t){base(c,w,h,t,{a:'#0d0620',b:'#1f0b45',glow:'rgba(210,80,255,.3)'});rows(c,w,h,t,{fs:.045,wt:800,ff:SANS,gap:2.1,sp:.018,rot:-.35,col:'rgba(225,195,255,.15)'});finish(c,w,h)}},
{n:'Ondas turquesa',d:'Las palabras ondulan como agua',init(){return 0},
draw(c,w,h,t){base(c,w,h,t,{a:'#031014',b:'#06303a',glow:'rgba(40,220,210,.28)'});rows(c,w,h,t,{fs:.036,wt:700,ff:SANS,gap:2.3,sp:.012,wave:1,col:'rgba(160,240,235,.18)'});finish(c,w,h)}},
{n:'Destellos',d:'Palabras que aparecen, brillan y suben',init(){return Array.from({length:55},()=>({x:Math.random(),y:Math.random(),s:.02+Math.random()*.045,p:Math.random()*6,v:.00001+Math.random()*.00003,k:Math.floor(Math.random()*9)}))},
draw(c,w,h,t,s){base(c,w,h,t,{a:'#170407',b:'#3a0a12',glow:'rgba(255,90,70,.3)'});const W=words();c.textBaseline='middle';c.textAlign='center';
s.forEach(p=>{const y=((p.y-t*p.v)%1+1)%1,al=Math.pow(.5+.5*Math.sin(t*.0007+p.p),2)*.5;c.font=`700 ${Math.max(9,h*p.s)}px ${SANS}`;c.fillStyle=`rgba(255,210,195,${al})`;c.fillText(W[p.k%W.length]||'',p.x*w,y*h)});
c.textAlign='start';finish(c,w,h)}}
];
BG.forEach(b=>b.s=b.init());
SETS.push({set:'Set 2 · Texto repetido en filas',bg:BG,sty:[1, 2, 5, 6, 3],orig:false,dim:0});
}
{

const SANS='system-ui,-apple-system,"Segoe UI",sans-serif',SERIF='Georgia,"Times New Roman",serif';
const words=()=>phrase.split(/[\s·,]+/).filter(Boolean);
function base(c,w,h,t,o){let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,o.a);g.addColorStop(1,o.b);c.fillStyle=g;c.fillRect(0,0,w,h);
const x=w*(.5+Math.sin(t*.00017)*.25),y=h*(.5+Math.cos(t*.00013)*.2);g=c.createRadialGradient(x,y,0,x,y,w*.6);g.addColorStop(0,o.glow);g.addColorStop(1,'rgba(0,0,0,0)');c.globalCompositeOperation='lighter';c.fillStyle=g;c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over'}
function finish(c,w,h){let g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,h*.6);g.addColorStop(0,'rgba(0,0,0,.4)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,w,h);
g=c.createRadialGradient(w/2,h/2,h*.3,w/2,h/2,h*1.0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.85)');c.fillStyle=g;c.fillRect(0,0,w,h)}
function rows(c,w,h,t,o){const fs=Math.max(9,h*o.fs);c.font=`${o.wt} ${fs}px ${o.ff}`;c.textBaseline='middle';c.fillStyle=o.col;
const unit=phrase+'  ·  ',uw=Math.max(20,c.measureText(unit).width),rh=fs*o.gap;
c.save();c.translate(w/2,h/2);c.rotate(o.rot||0);c.translate(-w/2,-h/2);
let i=0;for(let y=-h*.6;y<h*1.6;y+=rh,i++){const dir=i%2?1:-1,off=(((t*o.sp*dir*h/1000)+i*uw*.37)%uw+uw)%uw;
for(let x=-w*.6-uw+off;x<w*1.6;x+=uw){const yy=o.wave?y+Math.sin(x/w*6.28*1.5+t*.0012+i*.4)*fs*.7:y;c.fillText(unit,x,yy)}}
c.restore()}
const K=(a,glow)=>({a:'#000',b:a,glow});
const BG=[
{n:'Negro y blanco',d:'Texto grande blanco tenue sobre negro puro',init(){return 0},
draw(c,w,h,t){base(c,w,h,t,K('#06070c','rgba(120,140,200,.12)'));rows(c,w,h,t,{fs:.085,wt:800,ff:SANS,gap:1.25,sp:.02,col:'rgba(255,255,255,.2)'});finish(c,w,h)}},
{n:'Negro y azul',d:'Azul intenso, el negro domina',init(){return 0},
draw(c,w,h,t){base(c,w,h,t,K('#030614','rgba(40,90,255,.14)'));rows(c,w,h,t,{fs:.08,wt:800,ff:SANS,gap:1.25,sp:.022,col:'rgba(70,130,255,.34)'});finish(c,w,h)}},
{n:'Negro y dorado',d:'Serif dorada, solemne',init(){return 0},
draw(c,w,h,t){base(c,w,h,t,K('#0a0602','rgba(255,170,40,.12)'));rows(c,w,h,t,{fs:.09,wt:700,ff:SERIF,gap:1.3,sp:.016,col:'rgba(255,190,70,.32)'});finish(c,w,h)}},
{n:'Diagonal grande',d:'Filas inclinadas, texto muy grande',init(){return 0},
draw(c,w,h,t){base(c,w,h,t,K('#07030f','rgba(160,60,255,.12)'));rows(c,w,h,t,{fs:.1,wt:900,ff:SANS,gap:1.2,sp:.028,rot:-.3,col:'rgba(190,120,255,.3)'});finish(c,w,h)}},
{n:'Ondas cian',d:'Palabras ondulando sobre negro',init(){return 0},
draw(c,w,h,t){base(c,w,h,t,K('#010a0c','rgba(30,220,210,.12)'));rows(c,w,h,t,{fs:.08,wt:800,ff:SANS,gap:1.35,sp:.02,wave:1,col:'rgba(40,230,215,.3)'});finish(c,w,h)}},
{n:'Rojo sobre negro',d:'Rojo vivo, fuerte para momentos de victoria',init(){return 0},
draw(c,w,h,t){base(c,w,h,t,K('#0a0204','rgba(255,50,40,.12)'));rows(c,w,h,t,{fs:.085,wt:800,ff:SANS,gap:1.25,sp:.02,col:'rgba(255,70,60,.34)'});finish(c,w,h)}},
{n:'Destellos grandes',d:'Palabras grandes que brillan y suben',init(){return Array.from({length:22},()=>({x:Math.random(),y:Math.random(),s:.07+Math.random()*.1,p:Math.random()*6,v:.00001+Math.random()*.00002,k:Math.floor(Math.random()*9)}))},
draw(c,w,h,t,s){base(c,w,h,t,K('#05050a','rgba(255,200,110,.1)'));const W=words();c.textBaseline='middle';c.textAlign='center';
s.forEach(p=>{const y=((p.y-t*p.v)%1+1)%1,al=Math.pow(.5+.5*Math.sin(t*.0007+p.p),2)*.4;c.font=`800 ${Math.max(10,h*p.s)}px ${SANS}`;c.fillStyle=`rgba(255,225,170,${al})`;c.fillText(W[p.k%W.length]||'',p.x*w,y*h)});
c.textAlign='start';finish(c,w,h)}}
];
BG.forEach(b=>b.s=b.init());
SETS.push({set:'Set 3 · Negro dominante',bg:BG,sty:[5, 1, 2, 5, 6, 3, 4],orig:false,dim:0});
}
{

const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const grain=(c,w,h,n,a)=>{for(let i=0;i<n;i++){c.fillStyle=`rgba(255,255,255,${Math.random()*a})`;c.fillRect(Math.random()*w,Math.random()*h,1.3,1.3)}};
const glow=(c,x,y,r,col,a)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)};
const BG=[
{n:'Humo carmesí',d:'Listón de partículas rojas sobre negro y violeta',
init(){const r=rng(1);return Array.from({length:420},()=>({u:r(),o:r()+r()+r()-1.5,s:r(),p:r()*6,k:r()}))},
draw(c,w,h,t,s){c.fillStyle='#050208';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';
glow(c,w*(.3+Math.sin(t*.0002)*.1),h*.35,w*.35,'90,20,100',.22);glow(c,w*.75,h*(.7+Math.cos(t*.00017)*.1),w*.3,'70,10,70',.2);
s.forEach((p,i)=>{const u=p.u,cx=w*(.62+.1*Math.sin(u*5+t*.0004)+.05*Math.sin(u*11-t*.0006)),th=(.03+.06*Math.abs(Math.sin(u*4+t*.0003)))*w,x=cx+p.o*th,y=h*u,al=.3+.7*Math.abs(Math.sin(t*.0018+p.p));
c.fillStyle=`rgba(255,${40+p.k*90|0},${35+p.k*30|0},${al*.85})`;c.beginPath();c.arc(x,y,p.s*h*.005+.7,0,7);c.fill();
if(i%24===0)glow(c,x,y,h*.13,'255,40,40',.1)});
c.globalCompositeOperation='source-over'}},
{n:'Lámina negra',d:'Textura oscura que brilla con barras de color',
init(){const r=rng(2),C=16,R=9,P=[],T=[];for(let y=0;y<=R;y++)for(let x=0;x<=C;x++)P.push([(x+(x>0&&x<C?(r()-.5)*.8:0))/C,(y+(y>0&&y<R?(r()-.5)*.8:0))/R]);
for(let y=0;y<R;y++)for(let x=0;x<C;x++){const i=y*(C+1)+x;T.push([i,i+1,i+C+1,r()*6,r()]);T.push([i+1,i+C+2,i+C+1,r()*6,r()])}return{P,T}},
draw(c,w,h,t,s){c.fillStyle='#0a0a0c';c.fillRect(0,0,w,h);
s.T.forEach(([a,b,d,ph,k])=>{const v=Math.round(14+k*18+16*Math.max(0,Math.sin(t*.0004+ph)));c.fillStyle=c.strokeStyle=`rgb(${v},${v},${v+3})`;c.beginPath();
[a,b,d].forEach((q,j)=>{const p=s.P[q];j?c.lineTo(p[0]*w,p[1]*h):c.moveTo(p[0]*w,p[1]*h)});c.closePath();c.fill();c.stroke()});
[0,w*.945].forEach((x,i)=>{const g=c.createLinearGradient(0,0,0,h);for(let k=0;k<=4;k++)g.addColorStop(k/4,`hsl(${(t*.03+k*55+i*180)%360},95%,55%)`);c.fillStyle=g;c.fillRect(x,0,w*.055,h)})}},
{n:'Flores sobre papel',d:'Papel rosado con ramo pintado que se mece',
init(){const r=rng(3),cols=['215,65,50','240,150,60','240,200,90','230,120,140','250,235,225','195,55,80'],
F=Array.from({length:28},()=>({x:.5+(r()+r()-1)*.26,y:.5+(r()+r()-1)*.22,r:.05+r()*.06,c:cols[Math.floor(r()*6)],a:r()*6,p:r()*6,n:6+Math.floor(r()*4)})),
L=Array.from({length:12},()=>({x:.5+(r()+r()-1)*.3,y:.5+(r()+r()-1)*.26,r:.05+r()*.04,a:r()*6})),
B=Array.from({length:56},()=>1+(r()-.5)*.2);return{F,L,B}},
draw(c,w,h,t,s){let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#bd938d');g.addColorStop(1,'#a67b77');c.fillStyle=g;c.fillRect(0,0,w,h);
c.fillStyle='rgba(18,10,10,.93)';c.beginPath();s.B.forEach((k,i)=>{const a=i/56*6.283,m=k+Math.sin(t*.0006+i)*.015,x=w*.5+Math.cos(a)*w*.3*m,y=h*.5+Math.sin(a)*h*.4*m;i?c.lineTo(x,y):c.moveTo(x,y)});c.fill();
s.L.forEach(l=>{c.fillStyle='rgba(40,70,40,.8)';c.beginPath();c.ellipse(l.x*w,l.y*h,l.r*h*1.3,l.r*h*.5,l.a+Math.sin(t*.0007+l.a)*.1,0,7);c.fill()});
s.F.forEach(f=>{const R=f.r*h*(1+.04*Math.sin(t*.0008+f.p)),rot=f.a+Math.sin(t*.0005+f.p)*.15,x=f.x*w,y=f.y*h;
for(let i=0;i<f.n;i++){const a=rot+i*6.283/f.n;c.fillStyle=`rgb(${f.c})`;c.strokeStyle='rgba(0,0,0,.15)';c.beginPath();c.ellipse(x+Math.cos(a)*R*.5,y+Math.sin(a)*R*.5,R*.5,R*.3,a,0,7);c.fill();c.stroke()}
c.fillStyle='rgba(60,20,20,.55)';c.beginPath();c.arc(x,y,R*.22,0,7);c.fill()});
grain(c,w,h,450,.3)}},
{n:'Tinta azul',d:'Humo de tinta en bandas, elegante y sobrio',
init(){const r=rng(4);return Array.from({length:44},(_,i)=>({x:r()*1.2-.1,y:i%2?.06+r()*.22:.68+r()*.26,r:.12+r()*.18,p:r()*6,w:r()}))},
draw(c,w,h,t,s){c.fillStyle='#02040a';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';
s.forEach(b=>{const x=(b.x+Math.sin(t*.00012+b.p)*.12)*w,y=(b.y+Math.cos(t*.0001+b.p)*.03)*h;glow(c,x,y,b.r*w,b.w>.6?'225,235,255':'90,130,230',b.w>.6?.3:.34)});
c.globalCompositeOperation='source-over';c.fillStyle='rgba(0,0,0,.72)';c.fillRect(0,h*.34,w,h*.28);c.fillStyle='#000';c.fillRect(0,0,w,h*.07);c.fillRect(0,h*.93,w,h*.07)}},
{n:'Seda magenta',d:'Ondas de luz rosa y violeta con grano',
init(){return 0},
draw(c,w,h,t){c.fillStyle='#050105';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';
[[255,50,130],[170,60,255],[255,110,80],[120,40,200]].forEach((k,i)=>{for(let u=0;u<=1;u+=.035){const x=u*w*1.2-w*.1,y=h*(.52+.2*Math.sin(u*3.5+t*.0005+i*1.3)+.08*Math.sin(u*8-t*.0007+i)),r=h*(.17+.05*Math.sin(u*5+i));glow(c,x,y,r,k.join(','),.13)}});
c.globalCompositeOperation='source-over';grain(c,w,h,500,.25)}}
];
BG.forEach(b=>b.s=b.init());
SETS.push({set:'Set 4 · Referencias de Instagram',bg:BG,sty:[1, 2, 3, 4, 5],orig:true,dim:0});
}
{

const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const grain=(c,w,h,n,a)=>{for(let i=0;i<n;i++){c.fillStyle=`rgba(255,255,255,${Math.random()*a})`;c.fillRect(Math.random()*w,Math.random()*h,1.3,1.3)}};
const glow=(c,x,y,r,col,a)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)};
const silk=(c,w,h,t,cols,al)=>{c.fillStyle='#050302';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';
cols.forEach((k,i)=>{for(let u=0;u<=1;u+=.035){const x=u*w*1.2-w*.1,y=h*(.52+.2*Math.sin(u*3.5+t*.0005+i*1.3)+.08*Math.sin(u*8-t*.0007+i)),r=h*(.17+.05*Math.sin(u*5+i));glow(c,x,y,r,k.join(','),al)}});c.globalCompositeOperation='source-over';grain(c,w,h,450,.22)};
const BG=[
{n:'Brasas',d:'Chispas naranjas que suben sobre negro',
init(){const r=rng(6);return Array.from({length:130},()=>({x:r(),y:r(),v:.00003+r()*.00007,s:r(),p:r()*6,k:r(),sw:.01+r()*.03}))},
draw(c,w,h,t,s){let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#020101');g.addColorStop(1,'#1c0700');c.fillStyle=g;c.fillRect(0,0,w,h);
c.globalCompositeOperation='lighter';glow(c,w*.5,h*1.05,w*.55,'255,90,20',.28+.06*Math.sin(t*.001));
s.forEach((p,i)=>{const y=((p.y-t*p.v)%1+1)%1,x=(p.x+Math.sin(t*.0006+p.p)*p.sw)*w,al=(.25+.75*Math.abs(Math.sin(t*.002+p.p)))*(y*.8+.2);
c.fillStyle=`rgba(255,${120+p.k*100|0},${30+p.k*40|0},${al})`;c.beginPath();c.arc(x,y*h,p.s*h*.006+.8,0,7);c.fill();if(i%10===0)glow(c,x,y*h,h*.03,'255,140,40',al*.4)});
c.globalCompositeOperation='source-over'}},
{n:'Oro líquido',d:'Ondas doradas fluyendo sobre negro',init(){return 0},
draw(c,w,h,t){silk(c,w,h,t,[[255,190,70],[255,140,40],[200,120,30],[255,225,150]],.12)}},
{n:'Nebulosa',d:'Nubes azules y violetas con estrellas que titilan',
init(){const r=rng(8),C=['30,120,160','60,70,210','110,50,170','40,160,170'];return{b:Array.from({length:9},(_,i)=>({x:r(),y:r(),r:.25+r()*.25,p:r()*6,c:C[i%4]})),st:Array.from({length:140},()=>({x:r(),y:r(),s:r(),p:r()*6}))}},
draw(c,w,h,t,s){c.fillStyle='#01030a';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';
s.b.forEach(b=>glow(c,(b.x+Math.sin(t*.00011+b.p)*.08)*w,(b.y+Math.cos(t*.00009+b.p)*.08)*h,b.r*w,b.c,.2));
s.st.forEach(p=>{c.fillStyle=`rgba(255,255,255,${.1+.7*Math.pow(.5+.5*Math.sin(t*.0012+p.p),2)})`;c.beginPath();c.arc(p.x*w,p.y*h,p.s*h*.003+.6,0,7);c.fill()});
c.globalCompositeOperation='source-over'}},
{n:'Rayos de luz',d:'Luz que baja desde arriba con polvo flotando',
init(){const r=rng(9);return Array.from({length:80},()=>({x:r(),y:r(),v:.00001+r()*.00003,p:r()*6,s:r()}))},
draw(c,w,h,t,s){c.fillStyle='#030304';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';const sx=w*.82,sy=-h*.1;
for(let i=0;i<9;i++){const a=Math.PI/2+.1+i*.11+Math.sin(t*.0003+i*1.3)*.035,wd=.025+.015*Math.sin(t*.0005+i),g=c.createRadialGradient(sx,sy,0,sx,sy,h*1.5);
g.addColorStop(0,'rgba(255,245,225,.2)');g.addColorStop(1,'rgba(255,245,225,0)');c.fillStyle=g;c.beginPath();c.moveTo(sx,sy);c.arc(sx,sy,h*1.6,a-wd,a+wd);c.closePath();c.fill()}
glow(c,sx,0,w*.45,'255,240,210',.22);
s.forEach(p=>{const x=(p.x+Math.sin(t*.0003+p.p)*.02)*w,y=((p.y+t*p.v)%1)*h;c.fillStyle=`rgba(255,245,225,${.08+.4*Math.abs(Math.sin(t*.0012+p.p))})`;c.beginPath();c.arc(x,y,p.s*h*.004+.7,0,7);c.fill()});
c.globalCompositeOperation='source-over'}},
{n:'Ondas de agua',d:'Ondas turquesa que se expanden sobre negro',
init(){const r=rng(10);return Array.from({length:6},()=>({x:.1+r()*.8,y:.15+r()*.7,ph:r(),per:7000+r()*4000}))},
draw(c,w,h,t,s){c.fillStyle='#010708';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';
s.forEach(p=>{glow(c,p.x*w,p.y*h,h*.25,'30,200,190',.1);for(let k=0;k<3;k++){const u=(t/p.per+p.ph+k/3)%1;c.strokeStyle=`rgba(60,230,220,${Math.pow(1-u,2)*.5})`;c.lineWidth=h*.004*(1-u)+1;c.beginPath();c.arc(p.x*w,p.y*h,u*h*.7,0,7);c.stroke()}});
c.globalCompositeOperation='source-over'}}
];
BG.forEach(b=>b.s=b.init());
SETS.push({set:'Set 5 · Más cinematográficos',bg:BG,sty:[1, 2, 4, 5, 6],orig:false,dim:0});
}
{

const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const glow=(c,x,y,r,col,a)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)};
const OF=document.createElement('canvas');OF.width=120;OF.height=68;const OX=OF.getContext('2d'),OI=OX.createImageData(120,68);
const PAL=[[8,3,1],[150,50,8],[225,100,20],[255,150,50],[255,215,130]];
const BG=[
{n:'Fragrance',d:'Resplandor naranja con rayos y destellos de prisma',init(){return 0},
draw(c,w,h,t){c.fillStyle='#3a1507';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';
glow(c,w*.5,h*1.02,w*.7,'255,120,55',.5+.1*Math.sin(t*.0008));
for(let i=0;i<11;i++){const a=-Math.PI/2+(i-5)*.16+Math.sin(t*.0004+i*1.7)*.04,wd=.05+.02*Math.sin(t*.0006+i),g=c.createRadialGradient(w/2,h*1.05,0,w/2,h*1.05,h*1.2);g.addColorStop(0,'rgba(255,175,115,.28)');g.addColorStop(1,'rgba(255,175,115,0)');c.fillStyle=g;c.beginPath();c.moveTo(w/2,h*1.05);c.arc(w/2,h*1.05,h*1.3,a-wd,a+wd);c.fill()}
[['40,175,190',.2],['60,110,230',.3],['255,150,70',.4],['40,190,170',.12]].forEach((k,i)=>glow(c,w*(k[1]+Math.sin(t*.0005+i)*.03),h*.97,h*.25,k[0],.3));
c.globalCompositeOperation='source-over'}},
{n:'Curtains',d:'Cortina de luz naranja con cruz brillante',
init(){const r=rng(11);return Array.from({length:170},()=>({x:r(),w:.4+r()*1.6,a:.25+r()*.6,p:r()*6}))},
draw(c,w,h,t,s){c.fillStyle='#140803';c.fillRect(0,0,w,h);glow(c,w/2,h*.5,w*.4,'255,120,40',.18);
const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,150,60,1)');g.addColorStop(1,'rgba(255,110,30,.2)');c.strokeStyle=g;
s.forEach(p=>{c.globalAlpha=p.a*(.75+.25*Math.sin(t*.001+p.p));c.lineWidth=p.w*h/300+.6;const x=(p.x+Math.sin(t*.0005+p.p)*.003)*w;c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke()});c.globalAlpha=1;
c.shadowColor='rgba(255,150,50,1)';c.shadowBlur=h*.07;c.fillStyle=`rgba(255,175,85,${.8+.15*Math.sin(t*.0012)})`;c.fillRect(w*.478,h*.13,w*.044,h*.72);c.fillRect(w*.4,h*.34,w*.2,h*.07);c.shadowBlur=0}},
{n:'Holy Night',d:'Noche azul con destellos de cristal',
init(){const r=rng(12);return{b:Array.from({length:16},()=>({x:r()*.65,y:r(),r:.04+r()*.09,p:r()*6})),st:Array.from({length:40},()=>({x:r(),y:r(),p:r()*6}))}},
draw(c,w,h,t,s){c.fillStyle='#050918';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';glow(c,w*.3,h*.4,w*.5,'40,60,150',.22);glow(c,w*.8,h*.7,w*.4,'30,50,120',.15);
s.b.forEach(b=>glow(c,(b.x+Math.sin(t*.0002+b.p)*.03)*w,(b.y+Math.cos(t*.00017+b.p)*.04)*h,b.r*w,'175,205,255',.2+.2*Math.abs(Math.sin(t*.0008+b.p))));
s.st.forEach(p=>{c.fillStyle=`rgba(230,240,255,${.7*Math.pow(.5+.5*Math.sin(t*.0014+p.p),3)})`;c.beginPath();c.arc(p.x*w,p.y*h,h*.004+.6,0,7);c.fill()});c.globalCompositeOperation='source-over'}},
{n:'Starfall II',d:'Estelas doradas cayendo y curvándose como fuente',
init(){const r=rng(13);return Array.from({length:240},()=>({x:r(),v:.00006+r()*.00012,ph:r(),len:.08+r()*.18,b:r()}))},
draw(c,w,h,t,s){c.fillStyle='#0a0502';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';glow(c,w/2,h,w*.6,'255,140,30',.3);c.lineCap='round';
s.forEach(p=>{const u0=(t*p.v+p.ph)%1;c.strokeStyle=`rgba(255,${150+p.b*70|0},${40+p.b*60|0},${.5+.4*p.b})`;c.lineWidth=h*.0025+p.b*h*.002;c.beginPath();
for(let k=0;k<=8;k++){const u=Math.max(0,u0-p.len*k/8),x=(p.x+(p.x-.5)*Math.pow(u,5)*.55)*w,y=h*(.02+.93*Math.pow(u,.85));k?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()});c.globalCompositeOperation='source-over'}},
{n:'Beautiful Name',d:'Manchas blanco y negro que se deslizan',dim:.5,
init(){const r=rng(14),f=n=>Array.from({length:n},()=>({x:r(),y:r(),v:.00002+r()*.00005,sx:3+r()*3,r:.1+r()*.1}));return{W:f(18),K:f(14)}},
draw(c,w,h,t,s){c.fillStyle='#303030';c.fillRect(0,0,w,h);
const bl=(b,col,a)=>{const x=((b.x+t*b.v)%1.4-.2)*w,y=(b.y+Math.sin(t*.0003+b.x*9)*.04)*h;c.save();c.translate(x,y);c.scale(b.sx,1);glow(c,0,0,b.r*h*2,col,a);c.restore()};
s.W.forEach(b=>bl(b,'255,255,255',.55));s.K.forEach(b=>bl(b,'0,0,0',.75))}},
{n:'Starts & Ends',d:'Metal líquido naranja y negro en movimiento',init(){return 0},
draw(c,w,h,t){const d=OI.data;for(let y=0;y<68;y++)for(let x=0;x<120;x++){const X=x/120,Y=y/68,v=.5+.28*Math.sin(X*7+Math.sin(Y*5+t*.0004)*2+t*.0003)+.22*Math.sin(Y*9+Math.sin(X*6-t*.0005)*2.2),p=PAL[v<.38?0:v<.55?1:v<.72?2:v<.88?3:4],i=(y*120+x)*4;d[i]=p[0];d[i+1]=p[1];d[i+2]=p[2];d[i+3]=255}
OX.putImageData(OI,0,0);c.imageSmoothingEnabled=true;c.drawImage(OF,0,0,w,h)}},
{n:'Glimmer',d:'Destellos azules que salen disparados desde abajo',
init(){const r=rng(15);return Array.from({length:260},()=>({a:-Math.PI*(.04+.92*r()),d:r(),v:.00005+r()*.00012,b:r()}))},
draw(c,w,h,t,s){c.fillStyle='#02040c';c.fillRect(0,0,w,h);glow(c,w/2,h*1.05,w*.6,'40,70,160',.25);c.globalCompositeOperation='lighter';const ox=w/2,oy=h*1.05,R=Math.hypot(w,h);
s.forEach(p=>{const d=(p.d+t*p.v)%1,r1=d*R,r0=Math.max(0,r1-R*.12*d);c.strokeStyle=`rgba(160,190,255,${Math.sin(d*Math.PI)*(.3+.6*p.b)})`;c.lineWidth=.6+p.b*h*.0025;c.beginPath();c.moveTo(ox+Math.cos(p.a)*r0,oy+Math.sin(p.a)*r0);c.lineTo(ox+Math.cos(p.a)*r1,oy+Math.sin(p.a)*r1);c.stroke()});c.globalCompositeOperation='source-over'}},
{n:'Dynamic Glass',d:'Vidrio acanalado con fuego ondulante',
init(){return Array.from({length:36},(_,i)=>Math.sin(i*1.7)*.5)},
draw(c,w,h,t,s){c.fillStyle='#000';c.fillRect(0,0,w,h);const N=36,rw=w/N;
s.forEach((tl,i)=>{const g=c.createLinearGradient(0,0,0,h);for(let k=0;k<=8;k++){const v=.5+.5*Math.sin(k*1.3+i*.35+tl+t*.0006+Math.sin(i*.5+t*.0004)*1.5);g.addColorStop(k/8,`rgb(${Math.round(15+v*v*240)},${Math.round(3+v*v*v*160)},${Math.round(v*v*v*v*40)})`)}
c.fillStyle=g;c.fillRect(i*rw+rw*.06,0,rw*.88,h);const e=c.createLinearGradient(i*rw,0,(i+1)*rw,0);e.addColorStop(0,'rgba(0,0,0,.6)');e.addColorStop(.4,'rgba(0,0,0,0)');e.addColorStop(1,'rgba(0,0,0,.35)');c.fillStyle=e;c.fillRect(i*rw,0,rw,h)})}},
{n:'Cosmos',d:'Polvo de estrellas azules que titilan',
init(){const r=rng(16);return Array.from({length:380},()=>({x:.5+(r()+r()+r()-1.5)*.55,y:.5+(r()+r()-1)*.3,s:r(),p:r()*6}))},
draw(c,w,h,t,s){c.fillStyle='#02040a';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';glow(c,w/2,h/2,w*.5,'30,60,140',.12);
s.forEach((p,i)=>{const x=(p.x+Math.sin(t*.0002+p.p)*.01)*w,y=p.y*h,al=.2+.7*Math.pow(.5+.5*Math.sin(t*.0014+p.p),2);c.fillStyle=`rgba(170,200,255,${al})`;c.beginPath();c.arc(x,y,p.s*h*.004+.7,0,7);c.fill();if(i%6===0)glow(c,x,y,h*.025,'120,160,255',al*.5)});c.globalCompositeOperation='source-over'}}
];
BG.forEach(b=>b.s=b.init());
SETS.push({set:'Set 6 · Video (Fragrance, Curtains…)',bg:BG,sty:[1, 2, 4, 5, 5, 3, 4, 1, 4],orig:false,dim:0.22});
}

{

const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const grain=(c,w,h,n,a)=>{for(let i=0;i<n;i++){c.fillStyle=`rgba(255,255,255,${Math.random()*a})`;c.fillRect(Math.random()*w,Math.random()*h,1.3,1.3)}};
const glow=(c,x,y,r,col,a)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)};

const OF=document.createElement('canvas');OF.width=120;OF.height=68;const OX=OF.getContext('2d'),OI=OX.createImageData(120,68);
const fld=(c,w,h,f,pal)=>{const d=OI.data;for(let y=0;y<68;y++)for(let x=0;x<120;x++){const v=Math.max(0,Math.min(.999,f(x/120,y/68))),k=v*(pal.length-1),i=Math.floor(k),m=k-i,a=pal[i],b=pal[Math.min(i+1,pal.length-1)],o=(y*120+x)*4;d[o]=a[0]+(b[0]-a[0])*m;d[o+1]=a[1]+(b[1]-a[1])*m;d[o+2]=a[2]+(b[2]-a[2])*m;d[o+3]=255}OX.putImageData(OI,0,0);c.imageSmoothingEnabled=true;c.drawImage(OF,0,0,w,h)};
function angel(c,x,y,sc,dir){c.save();c.translate(x,y);c.scale(dir*sc,sc);c.fillStyle='rgba(228,178,112,.95)';
c.beginPath();c.moveTo(-.5,.2);c.quadraticCurveTo(-.9,1.2,-.7,2.4);c.lineTo(.7,2.4);c.quadraticCurveTo(.9,1.2,.5,.2);c.closePath();c.fill();
c.beginPath();c.ellipse(0,.1,.4,.5,0,0,7);c.fill();c.beginPath();c.arc(0,-.7,.3,0,7);c.fill();
c.beginPath();c.moveTo(-.3,.1);c.bezierCurveTo(-1.8,-1.2,-2.4,.4,-1.9,1.9);c.bezierCurveTo(-1.5,.9,-1,.6,-.4,.9);c.closePath();c.fill();
c.beginPath();c.moveTo(.3,-.2);c.lineTo(1.8,-1.4);c.lineTo(1.95,-1.25);c.lineTo(.4,-.05);c.fill();c.restore()}
const IC=[(c,r)=>{c.beginPath();c.moveTo(-r*.55,r*.5);c.quadraticCurveTo(-r*.5,-r*.6,0,-r*.7);c.quadraticCurveTo(r*.5,-r*.6,r*.55,r*.5);c.closePath();c.fill();c.beginPath();c.arc(0,r*.65,r*.14,0,7);c.fill()},
(c,r)=>{for(let k=0;k<3;k++){c.rotate(Math.PI/3);c.fillRect(-r*.06,-r*.7,r*.12,r*1.4)}},
(c,r)=>{c.beginPath();for(let k=0;k<8;k++){const a=k*Math.PI/4,d=k%2?r*.2:r*.7;c.lineTo(Math.cos(a)*d,Math.sin(a)*d)}c.fill()},
(c,r)=>{c.lineWidth=r*.14;c.beginPath();for(let k=0;k<5;k++)c.lineTo(-r*.7+k*r*.35,k%2?r*.2:-r*.2);c.stroke()},
(c,r)=>{c.beginPath();c.arc(0,-r*.45,r*.18,0,7);c.fill();c.beginPath();c.moveTo(0,-r*.2);c.lineTo(-r*.6,r*.1);c.lineTo(-r*.2,r*.7);c.lineTo(r*.2,r*.7);c.lineTo(r*.6,r*.1);c.closePath();c.fill()},
(c,r)=>{c.beginPath();c.moveTo(0,-r*.55);c.lineTo(r*.55,0);c.lineTo(0,r*.55);c.lineTo(-r*.55,0);c.closePath();c.fill()}];
const ICE=[[22,14,70],[70,40,140],[150,50,150],[70,100,225],[190,220,255]],OIL=[[35,4,4],[140,22,22],[210,70,40],[235,205,160],[200,160,70]];
const BG=[
{n:'Ángeles de fuego',d:'Rojo intenso con ángeles dorados y rayos que laten',
init(){const r=rng(21);return Array.from({length:110},()=>({a:r()*6.283,l:.15+r()*.55,p:r()*6,w:.6+r()*1.6}))},
draw(c,w,h,t,s){const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w*.65);g.addColorStop(0,'#c42a2c');g.addColorStop(1,'#6e0c10');c.fillStyle=g;c.fillRect(0,0,w,h);
c.strokeStyle='rgba(245,195,115,.75)';s.forEach(p=>{const L=p.l*h*1.2*(1+.12*Math.sin(t*.002+p.p)),r0=h*.05*(1+p.l);c.lineWidth=p.w*h/300;c.beginPath();c.moveTo(w/2+Math.cos(p.a)*r0,h/2+Math.sin(p.a)*r0*.8);c.lineTo(w/2+Math.cos(p.a)*(r0+L),h/2+Math.sin(p.a)*(r0+L)*.8);c.stroke()});
const bob=Math.sin(t*.0012)*h*.01;angel(c,w*.27,h*.4+bob,h*.17,1);angel(c,w*.73,h*.4+bob,h*.17,-1)}},
{n:'JESÚS',d:'Letras doradas borrosas que se deslizan',init(){return 0},
draw(c,w,h,t){c.fillStyle='#0b0705';c.fillRect(0,0,w,h);const fs=h*.23;c.font=`800 ${fs}px Montserrat,system-ui,sans-serif`;c.textBaseline='middle';const uw=c.measureText('JESÚS ').width;c.shadowColor='rgba(235,190,130,.9)';c.shadowBlur=h*.04;
for(let i=-1;i<6;i++){const y=i*fs*.92+h*.05,dir=i%2?1:-1,off=((t*.00018*h*dir+i*uw*.4)%uw+uw)%uw,al=.18+.3*Math.max(0,1-Math.abs(y-h*.45)/(h*.5));c.fillStyle=`rgba(235,195,140,${al})`;for(let x=-uw+off;x<w+uw;x+=uw)c.fillText('JESÚS ',x,y)}
c.shadowBlur=0;const g=c.createRadialGradient(w/2,h/2,h*.2,w/2,h/2,w*.6);g.addColorStop(0,'rgba(11,7,5,0)');g.addColorStop(1,'rgba(11,7,5,.85)');c.fillStyle=g;c.fillRect(0,0,w,h)}},
{n:'Estrella de Belén',d:'Noche azul, montaña nevada y estrella con destellos',
init(){const r=rng(22);return Array.from({length:120},()=>({x:r(),y:r()*.6,p:r()*6,s:r()}))},
draw(c,w,h,t,s){let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#08122e');g.addColorStop(.6,'#1d3f6e');g.addColorStop(1,'#2a4a70');c.fillStyle=g;c.fillRect(0,0,w,h);
s.forEach(p=>{c.fillStyle=`rgba(255,255,255,${.15+.6*Math.pow(.5+.5*Math.sin(t*.0012+p.p),2)})`;c.fillRect(p.x*w,p.y*h,p.s*2+1,p.s*2+1)});
const P=[[0,.8],[.1,.76],[.22,.7],[.3,.6],[.38,.5],[.42,.45],[.46,.5],[.52,.58],[.62,.68],[.74,.72],[.86,.74],[1,.78],[1,1],[0,1]];
g=c.createLinearGradient(0,h*.4,0,h);g.addColorStop(0,'#2b3d5e');g.addColorStop(1,'#080d1a');c.fillStyle=g;c.beginPath();P.forEach((q,i)=>i?c.lineTo(q[0]*w,q[1]*h):c.moveTo(q[0]*w,q[1]*h));c.fill();
const sx=w*.43,sy=h*.35,pu=.75+.25*Math.sin(t*.002);c.globalCompositeOperation='lighter';glow(c,sx,sy,h*.18*pu,'200,225,255',.8);
[-.55,-2.4].forEach(a=>{const L=w*.55,gg=c.createLinearGradient(sx,sy,sx+Math.cos(a)*L,sy+Math.sin(a)*L);gg.addColorStop(0,'rgba(220,235,255,.9)');gg.addColorStop(1,'rgba(220,235,255,0)');c.strokeStyle=gg;c.lineWidth=h*.006;c.beginPath();c.moveTo(sx,sy);c.lineTo(sx+Math.cos(a)*L,sy+Math.sin(a)*L);c.stroke();c.beginPath();c.moveTo(sx,sy);c.lineTo(sx-Math.cos(a)*L*.5,sy-Math.sin(a)*L*.5);c.stroke()});
c.globalCompositeOperation='source-over'}},
{n:'Pergamino con rayos',d:'Papel antiguo claro con rayos que laten (letra oscura)',dim:0,
init(){const r=rng(23);return Array.from({length:150},()=>({a:r()*6.283,l:.1+r()*.5,w:.5+r()*1.2,p:r()*6}))},
draw(c,w,h,t,s){const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w*.6);g.addColorStop(0,'#f0e6d0');g.addColorStop(1,'#cbb690');c.fillStyle=g;c.fillRect(0,0,w,h);
glow(c,w*.1,h*.5,h*.5,'90,60,25',.55);glow(c,w*.92,h*.9,h*.45,'110,75,35',.4);glow(c,w*.55,h*.05,h*.35,'120,85,45',.25);
c.strokeStyle='rgba(150,85,35,.7)';s.forEach(p=>{const a=p.a+t*.00004,r0=h*.06,L=p.l*h*(1+.1*Math.sin(t*.002+p.p));c.lineWidth=p.w*h/320;c.beginPath();c.moveTo(w/2+Math.cos(a)*r0,h/2+Math.sin(a)*r0);c.lineTo(w/2+Math.cos(a)*(r0+L),h/2+Math.sin(a)*(r0+L));c.stroke()});grain(c,w,h,350,.35)}},
{n:'Velas',d:'Velas encendidas con llamas que parpadean',
init(){const r=rng(24);return Array.from({length:26},()=>({x:r(),d:r(),p:r()*6,hh:.25+r()*.5})).sort((a,b)=>a.d-b.d)},
draw(c,w,h,t,s){c.fillStyle='#030201';c.fillRect(0,0,w,h);
s.forEach(p=>{const bw=w*(.03+.03*p.d),top=h*(.95-p.hh*(.5+.5*p.d)),x=p.x*w,fl=.85+.15*Math.sin(t*.008+p.p)+.1*Math.sin(t*.0213+p.p*2),al=.45+.5*p.d,g=c.createLinearGradient(0,top,0,h);
g.addColorStop(0,`rgba(235,130,50,${al})`);g.addColorStop(1,`rgba(50,18,6,${al})`);c.fillStyle=g;c.fillRect(x-bw/2,top,bw,h-top);
c.globalCompositeOperation='lighter';glow(c,x,top-bw*.9,bw*3.2*fl,'255,150,50',.45*al);c.fillStyle=`rgba(255,${190+p.d*40|0},110,${.5+.5*al})`;c.beginPath();c.ellipse(x,top-bw*.8,bw*.28*fl,bw*.75*fl,0,0,7);c.fill();c.globalCompositeOperation='source-over'})}},
{n:'Aurora glitch',d:'Franjas de color neón con chispas cayendo',dim:.4,
init(){const r=rng(25);return{c:Array.from({length:70},()=>({x:r(),w:.01+r()*.03,h:.2+r()*.6,y:r(),v:.00004+r()*.0001,hu:[130,160,190,230,290][Math.floor(r()*5)]+r()*30})),sp:Array.from({length:220},()=>({x:r(),y:r(),v:.0001+r()*.0003,k:Math.floor(r()*3)}))}},
draw(c,w,h,t,s){c.fillStyle='#050f26';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';
s.c.forEach(p=>{const y=((p.y+t*p.v)%1.4-.2)*h;c.fillStyle=`hsla(${p.hu},90%,52%,.45)`;c.fillRect(p.x*w,y,p.w*w,p.h*h)});
s.sp.forEach(p=>{c.fillStyle=['rgba(255,255,255,.9)','rgba(255,235,120,.9)','rgba(255,120,220,.8)'][p.k];c.fillRect(p.x*w,((p.y+t*p.v)%1)*h,1+h*.002,2+h*.012)});c.globalCompositeOperation='source-over'}},
{n:'Partituras',d:'Pentagramas con notas que suben lentamente',dim:.4,init(){return 0},
draw(c,w,h,t){c.fillStyle='#070707';c.fillRect(0,0,w,h);const gh=h*.5,off=(t*.00012*h)%gh;c.strokeStyle='rgba(215,215,215,.55)';c.fillStyle='rgba(225,225,225,.75)';c.lineWidth=Math.max(1,h*.002);
for(let g=-1;g<3;g++){const y0=g*gh-off;[0,1].forEach(st=>{const ys=y0+gh*(.1+st*.22);for(let l=0;l<5;l++){c.beginPath();c.moveTo(w*.08,ys+l*h*.018);c.lineTo(w*.92,ys+l*h*.018);c.stroke()}
for(let n=0;n<26;n++){const q=Math.abs(Math.sin((g+10)*12.9+st*78.2+n*37.7)*437.58)%1,x=w*(.12+n*.031),y=ys+q*h*.09;c.beginPath();c.ellipse(x,y,h*.011,h*.008,-.3,0,7);c.fill();c.beginPath();c.moveTo(x+h*.01,y);c.lineTo(x+h*.01,y-h*.05);c.stroke()}})}
const g2=c.createLinearGradient(0,0,w,0);g2.addColorStop(0,'rgba(7,7,7,.95)');g2.addColorStop(.18,'rgba(7,7,7,0)');g2.addColorStop(.82,'rgba(7,7,7,0)');g2.addColorStop(1,'rgba(7,7,7,.95)');c.fillStyle=g2;c.fillRect(0,0,w,h)}},
{n:'Hielo violeta',d:'Cristales de hielo violeta y azul que se transforman',init(){return 0},
draw(c,w,h,t){fld(c,w,h,(X,Y)=>.5+.28*Math.sin(X*8+Math.sin(Y*6+t*.0004)*2.2+t*.0003)+.2*Math.sin(Y*10+Math.sin(X*7-t*.0005)*2.4)+.06*Math.sin((X+Y)*70+t*.001),ICE)}},
{n:'Adornos de Alegría',d:'Esferas y estrella dorada flotando con la palabra Alegría',dim:.35,
init(){return[{x:.38,y:.18,r:.13,c:'150,175,120',p:0},{x:.66,y:.33,r:.15,c:'225,105,110',p:2},{x:.88,y:.07,r:.1,c:'150,175,120',p:4},{x:.12,y:.1,r:.09,c:'150,165,200',p:1}]},
draw(c,w,h,t,s){c.fillStyle='#030303';c.fillRect(0,0,w,h);
s.forEach(o=>{const x=(o.x+Math.sin(t*.0005+o.p)*.012)*w,y=(o.y+Math.cos(t*.0004+o.p)*.01)*h,r=o.r*h*1.6,rot=Math.sin(t*.0006+o.p)*.15;
c.strokeStyle='rgba(200,150,110,.8)';c.lineWidth=h*.004;c.beginPath();c.moveTo(x,0);c.lineTo(x,y-r);c.stroke();
c.save();c.translate(x,y);c.rotate(rot);for(let k=0;k<6;k++){const a=k*Math.PI/3,a2=a+Math.PI/3;c.fillStyle=`rgba(${o.c},${.55+.35*Math.sin(k*1.3+t*.001)})`;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*r,Math.sin(a)*r);c.lineTo(Math.cos(a2)*r,Math.sin(a2)*r);c.fill()}c.restore()});
c.save();c.translate(w*.87,h*.78);c.rotate(t*.0002);c.fillStyle='rgba(235,190,90,.95)';c.beginPath();for(let k=0;k<16;k++){const a=k*Math.PI/8,d=k%2?h*.07:h*.2;c.lineTo(Math.cos(a)*d,Math.sin(a)*d)}c.fill();c.restore();
const tg=c.createLinearGradient(0,h*.5,0,h*.75);tg.addColorStop(0,'#e6c27a');tg.addColorStop(1,'#a8823c');c.fillStyle=tg;c.font=`italic 500 ${h*.2}px "Playfair Display",Georgia,serif`;c.textBaseline='middle';c.fillText('Alegría',w*.1,h*.68)}},
{n:'Patrón navideño',d:'Cuadrícula roja y crema con campanas, ángeles y copos',dim:.55,init(){return 0},
draw(c,w,h,t){const n=8,sz=w/n,o=(t*.00008*w)%(sz*2);
for(let j=-2;j<h/sz+3;j++)for(let i=-2;i<n+3;i++){const x=i*sz+o,y=j*sz+o*.5,red=(i+j+200)%2===0;c.fillStyle=red?'#e5452d':'#e8c9a0';c.fillRect(x,y,sz+1,sz+1);c.save();c.translate(x+sz/2,y+sz/2);c.fillStyle=c.strokeStyle=red?'#ecd2ac':'#e5452d';IC[(((i+j*2)%6)+6)%6](c,sz*.42);c.restore()}}},
{n:'Estrella brillante',d:'Cielo negro, montaña rojiza y estrella con halo',
init(){const r=rng(26);return Array.from({length:160},()=>({x:r(),y:r()*.85,p:r()*6,s:r()}))},
draw(c,w,h,t,s){c.fillStyle='#020309';c.fillRect(0,0,w,h);s.forEach(p=>{c.fillStyle=`rgba(255,255,255,${.1+.5*Math.pow(.5+.5*Math.sin(t*.001+p.p),2)})`;c.fillRect(p.x*w,p.y*h,p.s*1.8+.6,p.s*1.8+.6)});
const sx=w*.5,sy=h*.36,pu=.8+.2*Math.sin(t*.0015);
for(let k=0;k<24;k++){c.strokeStyle=`hsla(${k*15},70%,55%,.07)`;c.lineWidth=h*.006;c.beginPath();c.arc(sx,sy,h*(.2+k*.004),0,7);c.stroke()}
const P=[[0,1],[0,.9],[.2,.88],[.33,.84],[.43,.76],[.5,.66],[.56,.74],[.64,.82],[.8,.86],[1,.9],[1,1]],g=c.createLinearGradient(0,h*.65,0,h);g.addColorStop(0,'#6a3320');g.addColorStop(1,'#140808');c.fillStyle=g;c.beginPath();P.forEach((q,i)=>i?c.lineTo(q[0]*w,q[1]*h):c.moveTo(q[0]*w,q[1]*h));c.fill();
c.globalCompositeOperation='lighter';glow(c,sx,sy,h*.3*pu,'255,225,190',.7);glow(c,sx,sy,h*.08,'255,255,255',1);
const bm=c.createLinearGradient(0,sy-h*.2,0,h*.66);bm.addColorStop(0,'rgba(255,240,210,0)');bm.addColorStop(.3,'rgba(255,240,210,.9)');bm.addColorStop(1,'rgba(255,240,210,0)');c.fillStyle=bm;c.fillRect(sx-h*.004,sy-h*.2,h*.008,h*.5);c.globalCompositeOperation='source-over'}},
{n:'Pinceladas rojas y doradas',d:'Pintura al óleo en rojo, crema y oro que se mueve',dim:.4,init(){return 0},
draw(c,w,h,t){fld(c,w,h,(X,Y)=>{const u=X*.8+Y*.6;return .5+.3*Math.sin(u*9+Math.sin(Y*7+t*.0004)*2.2)+.25*Math.sin(Y*5-X*3+t*.0003+Math.sin(X*9)*1.5)},OIL);grain(c,w,h,250,.2)}},
{n:'Alegría al mundo',d:'Cartón dorado en relieve con rayos',dim:.4,init(){return Array.from({length:90},(_,i)=>i)},
draw(c,w,h,t,s){let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#c99d5e');g.addColorStop(1,'#a97d40');c.fillStyle=g;c.fillRect(0,0,w,h);
s.forEach(i=>{const a=i*6.283/90+t*.00003,p=.5+.5*Math.sin(t*.0015+i),r0=h*.3,r1=h*(.5+.3*((i*7)%5)/5)*(1+.04*p);c.strokeStyle=i%2?'rgba(240,205,150,.6)':'rgba(110,70,25,.5)';c.lineWidth=h*.004;c.beginPath();c.moveTo(w/2+Math.cos(a)*r0,h*.5+Math.sin(a)*r0);c.lineTo(w/2+Math.cos(a)*r1*1.6,h*.5+Math.sin(a)*r1*1.6);c.stroke()});
glow(c,w/2,h*.5,h*.34,'225,185,120',.55);c.textAlign='center';c.textBaseline='middle';
[['ALEGRÍA',.34,.2],['AL',.5,.1],['MUNDO',.68,.2]].forEach(([tx,y,sz])=>{c.font=`400 ${h*sz}px Forum,Georgia,serif`;c.fillStyle='rgba(95,58,20,.65)';c.fillText(tx,w/2+h*.006,h*y+h*.006);c.fillStyle='rgba(245,215,160,.6)';c.fillText(tx,w/2-h*.004,h*y-h*.004);c.fillStyle='#bd9254';c.fillText(tx,w/2,h*y)});c.textAlign='start';grain(c,w,h,300,.2)}},
{n:'Luz dorada',d:'Bandas de luz dorada que cruzan en diagonal',init(){return 0},
draw(c,w,h,t){c.fillStyle='#050403';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';c.save();c.translate(w/2,h/2);c.rotate(-.55);
for(let i=0;i<5;i++){const x=((t*.00005*w+i*.34*w)%(1.7*w))-.85*w,bw=w*(.18+.1*Math.sin(i*2+t*.0004)),g=c.createLinearGradient(x-bw,0,x+bw,0);g.addColorStop(0,'rgba(255,200,120,0)');g.addColorStop(.5,'rgba(255,215,150,.55)');g.addColorStop(1,'rgba(255,200,120,0)');c.fillStyle=g;c.fillRect(x-bw,-h*1.5,bw*2,h*3)}
c.restore();glow(c,w*.4,h*.5,h*.6,'255,190,100',.18);c.globalCompositeOperation='source-over'}},
{n:'Bokeh dorado girando',d:'Orbes de luz dorados y rojizos que giran',
init(){const r=rng(27);return Array.from({length:110},()=>({a:r()*6.283,d:.18+r()*.5,v:(.00004+r()*.00008)*(r()<.5?1:-1),r:.008+r()*r()*.05,k:r(),p:r()*6}))},
draw(c,w,h,t,s){c.fillStyle='#050202';c.fillRect(0,0,w,h);glow(c,w/2,h/2,w*.5,'110,40,20',.15);c.globalCompositeOperation='lighter';
s.forEach(p=>{const a=p.a+t*p.v,x=w/2+Math.cos(a)*p.d*w*.9,y=h/2+Math.sin(a)*p.d*h*1.1,r=p.r*h*1.8,col=p.k<.35?'255,200,110':p.k<.7?'240,110,40':'255,245,220',al=.35+.25*Math.sin(t*.001+p.p);
c.fillStyle=`rgba(${col},${al})`;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.strokeStyle=`rgba(${col},${al+.2})`;c.lineWidth=Math.max(1,r*.12);c.stroke()});c.globalCompositeOperation='source-over'}},
{n:'Cuadro de luz',d:'Un cuadrado de luz en un cuarto oscuro con niebla',
init(){const r=rng(28);return Array.from({length:90},()=>({x:r(),y:r(),v:.00001+r()*.00002,s:r()}))},
draw(c,w,h,t,s){let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#05080f');g.addColorStop(.8,'#0b1626');g.addColorStop(1,'#050a12');c.fillStyle=g;c.fillRect(0,0,w,h);
const fy=h*.83;g=c.createLinearGradient(0,fy,0,h);g.addColorStop(0,'#4a6f94');g.addColorStop(.3,'#16293f');g.addColorStop(1,'#050a12');c.fillStyle=g;c.fillRect(0,fy,w,h-fy);
const pu=.85+.15*Math.sin(t*.0012);c.globalCompositeOperation='lighter';glow(c,w/2,h*.46,h*.5*pu,'120,170,255',.3);glow(c,w/2,fy+h*.03,w*.25,'160,200,255',.35*pu);
s.forEach(p=>{c.fillStyle=`rgba(200,220,255,${.15+.4*p.s})`;c.fillRect(p.x*w,((p.y+t*p.v)%1)*h,1+p.s*1.5,1+p.s*1.5)});c.globalCompositeOperation='source-over';
const q=h*.3;c.shadowColor='rgba(200,225,255,1)';c.shadowBlur=h*.06;c.fillStyle='#fff';c.fillRect(w/2-q/2,h*.46-q/2,q,q);c.shadowBlur=0}}
];
BG.forEach(b=>b.s=b.init());
SETS.push({set:'Set 7 · Video 2 (Adviento y Navidad)',bg:BG,sty:[2, 5, 4, 7, 2, 5, 4, 1, 2, 5, 4, 5, 5, 1, 2, 4],orig:false,dim:.22});
}
{

const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const grain=(c,w,h,n,a)=>{for(let i=0;i<n;i++){c.fillStyle=`rgba(255,255,255,${Math.random()*a})`;c.fillRect(Math.random()*w,Math.random()*h,1.3,1.3)}};
const glow=(c,x,y,r,col,a)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)};

const OF=document.createElement('canvas');OF.width=120;OF.height=68;const OX=OF.getContext('2d'),OI=OX.createImageData(120,68);
const fld=(c,w,h,f,pal)=>{const d=OI.data;for(let y=0;y<68;y++)for(let x=0;x<120;x++){const v=Math.max(0,Math.min(.999,f(x/120,y/68))),k=v*(pal.length-1),i=Math.floor(k),m=k-i,a=pal[i],b=pal[Math.min(i+1,pal.length-1)],o=(y*120+x)*4;d[o]=a[0]+(b[0]-a[0])*m;d[o+1]=a[1]+(b[1]-a[1])*m;d[o+2]=a[2]+(b[2]-a[2])*m;d[o+3]=255}OX.putImageData(OI,0,0);c.imageSmoothingEnabled=true;c.drawImage(OF,0,0,w,h)};
const FIND=n=>SETS.flatMap(S=>S.bg).find(b=>b.n===n);
const tint=(c,w,h,hu,sa)=>{c.globalCompositeOperation='color';c.fillStyle=`hsl(${hu},${sa}%,50%)`;c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over'};
const cloud=(c,w,h,t,pal,k)=>fld(c,w,h,(X,Y)=>.5+.25*Math.sin(X*5*k+Math.sin(Y*4*k+t*.0002)*2)+.2*Math.sin(Y*7*k+Math.sin(X*6*k-t*.00025)*2)+.1*Math.sin((X+Y)*13*k+t*.0004),pal);
const grad=(n,d,col,tag,a,b,gl)=>({n,d,col,tag,init(){return 0},draw(c,w,h,t){const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#000');g.addColorStop(.5,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';glow(c,w*(.5+Math.sin(t*.0004)*.25),h*.95,w*.7,gl,.25+.08*Math.sin(t*.001));c.globalCompositeOperation='source-over'}});
function angel(c,x,y,sc,dir){c.save();c.translate(x,y);c.scale(dir*sc,sc);c.fillStyle='rgba(228,178,112,.95)';
c.beginPath();c.moveTo(-.5,.2);c.quadraticCurveTo(-.9,1.2,-.7,2.4);c.lineTo(.7,2.4);c.quadraticCurveTo(.9,1.2,.5,.2);c.closePath();c.fill();
c.beginPath();c.ellipse(0,.1,.4,.5,0,0,7);c.fill();c.beginPath();c.arc(0,-.7,.3,0,7);c.fill();
c.beginPath();c.moveTo(-.3,.1);c.bezierCurveTo(-1.8,-1.2,-2.4,.4,-1.9,1.9);c.bezierCurveTo(-1.5,.9,-1,.6,-.4,.9);c.closePath();c.fill();
c.beginPath();c.moveTo(.3,-.2);c.lineTo(1.8,-1.4);c.lineTo(1.95,-1.25);c.lineTo(.4,-.05);c.fill();c.restore()}
const BGa=[
{n:'Brújula dorada',d:'Estrella de brújula dorada sobre verde con rayos finos',col:'Verde',tag:'símbolo',
init(){const r=rng(31);return Array.from({length:90},()=>({a:r()*6.283,l:.08+r()*.3,p:r()*6}))},
draw(c,w,h,t,s){c.fillStyle='#233b2c';c.fillRect(0,0,w,h);glow(c,w/2,h/2,h*.6,'60,95,70',.3);const cx=w/2,cy=h/2,R=h*.2;
c.strokeStyle='rgba(215,170,95,.75)';c.lineWidth=Math.max(1,h*.002);s.forEach(p=>{const a=p.a+t*.00003,L=h*p.l*(1+.1*Math.sin(t*.002+p.p));c.beginPath();c.moveTo(cx+Math.cos(a)*R*1.15,cy+Math.sin(a)*R*1.15);c.lineTo(cx+Math.cos(a)*(R*1.15+L),cy+Math.sin(a)*(R*1.15+L));c.stroke()});
const g=c.createRadialGradient(cx,cy,0,cx,cy,R);g.addColorStop(0,'#e3b66a');g.addColorStop(1,'#c9964a');c.fillStyle=g;c.beginPath();c.arc(cx,cy,R,0,7);c.fill();
c.fillStyle='rgba(40,50,35,.9)';c.strokeStyle='rgba(235,200,130,.9)';c.lineWidth=h*.003;
for(let k=0;k<16;k++){const a=-Math.PI/2+k*Math.PI/8,d=k%4===0?R*1.55:k%2===0?R*1.05:R*.8;c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(a-.2)*R*.3,cy+Math.sin(a-.2)*R*.3);c.lineTo(cx+Math.cos(a)*d,cy+Math.sin(a)*d);c.lineTo(cx+Math.cos(a+.2)*R*.3,cy+Math.sin(a+.2)*R*.3);c.closePath();c.fill();c.stroke()}}},
{n:'Lluvia de luz verde',d:'Hilos de luz verde cayendo sobre negro',col:'Verde',tag:'luz',
init(){const r=rng(32);return Array.from({length:110},()=>({x:r(),y:r(),v:.00005+r()*.0001,l:.05+r()*.15,a:.3+r()*.6}))},
draw(c,w,h,t,s){c.fillStyle='#050a07';c.fillRect(0,0,w,h);c.lineCap='round';s.forEach(p=>{const y=((p.y+t*p.v)%1.2-.1)*h,g=c.createLinearGradient(0,y-p.l*h,0,y);g.addColorStop(0,'rgba(190,230,170,0)');g.addColorStop(1,`rgba(200,240,180,${p.a})`);c.strokeStyle=g;c.lineWidth=h*.004;c.beginPath();c.moveTo(p.x*w,y-p.l*h);c.lineTo(p.x*w,y);c.stroke()})}},
{n:'Sol naranja',d:'Esfera naranja brillante sobre fondo durazno (letra oscura)',col:'Naranja',tag:'luz',dim:0,init(){return 0},
draw(c,w,h,t){c.fillStyle='#f3cfa5';c.fillRect(0,0,w,h);const R=h*.3*(1+.03*Math.sin(t*.0012));glow(c,w/2,h/2,R*1.7,'255,170,90',.45);
const g=c.createRadialGradient(w/2,h*.4,R*.1,w/2,h/2,R);g.addColorStop(0,'#e8572a');g.addColorStop(.7,'#d9441a');g.addColorStop(1,'#f08a3a');c.fillStyle=g;c.beginPath();c.arc(w/2,h/2,R,0,7);c.fill()}},
{n:'Iconos de línea',d:'Cruz, clavos, árbol, ancla y ventana en trazo naranja',col:'Naranja',tag:'símbolo',init(){return 0},
draw(c,w,h,t){c.fillStyle='#030201';c.fillRect(0,0,w,h);const P=2600,k=Math.floor(t/P)%5,ph=(t%P)/P,u=h*.22;c.globalAlpha=Math.min(1,ph*5,(1-ph)*5);c.strokeStyle='#e9833c';c.lineCap='round';
c.save();c.translate(w/2,h/2);c.scale(u,u);c.lineWidth=h*.005/u;const L=(a,b,d,e)=>{c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke()};
const tr=(x,y,a,l,d)=>{const x2=x+Math.sin(a)*l,y2=y-Math.cos(a)*l;L(x,y,x2,y2);if(d>0){tr(x2,y2,a-.45,l*.74,d-1);tr(x2,y2,a+.45,l*.74,d-1)}};
if(k===0){c.strokeRect(-.22,-1.4,.44,2.8);c.strokeRect(-.9,-.85,1.8,.44)}
else if(k===1){[-.5,0,.5].forEach(o=>{c.save();c.rotate(o*.8);L(0,-1.1,0,1.2);c.beginPath();c.ellipse(0,-1.15,.28,.08,0,0,7);c.stroke();c.restore()})}
else if(k===2){tr(0,.9,0,.6,6);tr(0,.9,Math.PI,.35,4)}
else if(k===3){c.beginPath();c.arc(0,-1.1,.18,0,7);c.stroke();L(0,-.92,0,1.1);L(-.45,-.6,.45,-.6);c.beginPath();c.arc(0,.2,.85,.2*Math.PI,.8*Math.PI);c.stroke();L(-.8,.45,-.95,.2);L(.8,.45,.95,.2)}
else{c.beginPath();c.moveTo(-.7,1.2);c.lineTo(-.7,-.2);c.quadraticCurveTo(-.7,-1.3,0,-1.5);c.quadraticCurveTo(.7,-1.3,.7,-.2);c.lineTo(.7,1.2);c.closePath();c.stroke();L(0,-1.3,0,1.2);c.beginPath();c.arc(0,-.6,.25,0,7);c.stroke()}
c.restore();if(k===0){c.fillStyle='#e9833c';c.font=`700 ${h*.05}px Montserrat,sans-serif`;c.textAlign='center';c.fillText('JESÚS',w/2,h/2-h*.02);c.textAlign='start'}c.globalAlpha=1}},
{n:'Vitral naranja',d:'Mosaico de vidrio en crema, naranja y rojo que brilla',col:'Naranja',tag:'patrón',dim:.5,
init(){const r=rng(33),cols=['#eadcc0','#f0c040','#e8821e','#d9421c','#c92a1a','#f2e6cf'],cells=[];let y=0;while(y<1){const hh=.08+r()*.12;let x=0;while(x<1){const ww=.08+r()*.18;cells.push({x,y,w:Math.min(ww,1-x),h:Math.min(hh,1-y),c:cols[Math.floor(r()*6)],p:r()*6});x+=ww}y+=hh}return cells},
draw(c,w,h,t,s){c.fillStyle='#120804';c.fillRect(0,0,w,h);s.forEach(q=>{c.fillStyle=q.c;c.fillRect(q.x*w+1,q.y*h+1,q.w*w-2,q.h*h-2);const m=Math.sin(t*.0009+q.p);c.fillStyle=`rgba(${m>0?'255,240,200':'60,20,5'},${.12*Math.abs(m)})`;c.fillRect(q.x*w+1,q.y*h+1,q.w*w-2,q.h*h-2)});grain(c,w,h,300,.2)}},
{n:'Fuego líquido',d:'Olas de fuego naranja que fluyen',col:'Naranja',tag:'textura',init(){return 0},
draw(c,w,h,t){fld(c,w,h,(X,Y)=>{const a=Math.abs(Math.sin(X*13+Math.sin(Y*9+t*.0008)*2.4+t*.0005)),b=Math.abs(Math.sin(Y*11+Math.sin(X*8-t*.0007)*2.2));return .15+.55*a*b+.4*b*b*(.5+.5*Math.sin(X*5+t*.0004))},[[20,4,0],[120,30,5],[225,100,20],[255,170,50],[255,225,140]])}},
{n:'Biblia antigua',d:'Página de la Biblia (Isaías 53) con texto que sube',col:'Blanco y negro',tag:'texto',dim:.5,
init(){return['CAPÍTULO 53','¿Quién ha creído a nuestro anuncio?','¿Y sobre quién se ha manifestado','el brazo de Jehová?','Subirá cual renuevo delante de él,','y como raíz de tierra seca;','no hay parecer en él, ni hermosura;','le veremos, mas sin atractivo','para que le deseemos.','Despreciado y desechado entre los hombres,','varón de dolores, experimentado en quebranto;','y como que escondimos de él el rostro,','fue menospreciado, y no lo estimamos.']},
draw(c,w,h,t,L){c.fillStyle='#08080a';c.fillRect(0,0,w,h);const fs=h*.034,lh=fs*1.45,P=L.length*lh,off=(t*.00006*h)%P;c.textBaseline='middle';
for(let col=0;col<2;col++)for(let k=-1;k<h/P+2;k++)L.forEach((l,i)=>{const y=k*P+i*lh-off+(col?P*.37:0);if(y<-lh||y>h+lh)return;c.font=`${i===0?800:400} ${fs*(i===0?1.15:1)}px Georgia,serif`;c.fillStyle=`rgba(235,235,230,${i===0?.95:.8})`;c.fillText(l,w*(.06+col*.5),y)});
const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'rgba(8,8,10,.9)');g.addColorStop(.12,'rgba(8,8,10,0)');g.addColorStop(.88,'rgba(8,8,10,0)');g.addColorStop(1,'rgba(8,8,10,.9)');c.fillStyle=g;c.fillRect(0,0,w,h);grain(c,w,h,200,.2)}},
{n:'Pasillo de arcos',d:'Arcos blancos en perspectiva que avanzan hacia la luz',col:'Blanco y negro',tag:'paisaje',dim:0,init(){return 0},
draw(c,w,h,t){const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#e8e8e6');g.addColorStop(1,'#cfcfcd');c.fillStyle=g;c.fillRect(0,0,w,h);glow(c,w/2,h*.5,h*.25,'255,255,255',1);const z=(t*.00018)%1,cx=w/2,cy=h*.56;
for(let i=8;i>=0;i--){const s=Math.pow(.68,i-z),aw=h*.62*s,ah=h*.95*s,v=Math.round(238-24*((8-i+z)/8));c.beginPath();c.rect(0,0,w,h);c.moveTo(cx-aw,cy+ah*.5);c.lineTo(cx-aw,cy-ah*.35);c.arc(cx,cy-ah*.35,aw,Math.PI,0);c.lineTo(cx+aw,cy+ah*.5);c.closePath();c.fillStyle=`rgb(${v},${v},${v-2})`;c.fill('evenodd')}}},
{n:'Resplandor gris con prisma',d:'Luz gris desenfocada con destellos de prisma',col:'Blanco y negro',tag:'luz',init(){return 0},
draw(c,w,h,t){c.fillStyle='#17181b';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';glow(c,w*.5,h*.4,w*.5,'140,145,155',.4+.1*Math.sin(t*.0008));glow(c,w*(.3+Math.sin(t*.0004)*.1),h*.9,h*.5,'70,110,190',.3);glow(c,w*(.7+Math.cos(t*.0005)*.1),h*.95,h*.4,'210,150,90',.25);for(let i=0;i<5;i++)glow(c,w*(.2+i*.15+Math.sin(t*.0003+i)*.03),h*.3,h*.3,'110,115,125',.18);c.globalCompositeOperation='source-over'}},
{n:'Tormenta',d:'Nubes oscuras con relámpagos',col:'Blanco y negro',tag:'paisaje',dim:.3,init(){return 0},
draw(c,w,h,t){cloud(c,w,h,t,[[6,6,8],[40,41,46],[110,112,120],[190,192,200]],.8);const P=3600,k=Math.floor(t/P),ph=t%P;
if(ph<500){const r=rng(k*7+3),fl=(ph<120||(ph>200&&ph<330))?1:.35;c.fillStyle=`rgba(220,230,255,${.25*fl})`;c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';c.strokeStyle=`rgba(235,240,255,${fl})`;c.shadowColor='#aac';c.shadowBlur=h*.03;c.lineWidth=Math.max(1,h*.006);
const bolt=(x,y,n)=>{c.beginPath();c.moveTo(x,y);for(let i=0;i<n;i++){x+=(r()-.5)*h*.12;y+=h*.07+r()*h*.05;c.lineTo(x,y);if(i>3&&r()<.3)bolt(x,y,3)}c.stroke()};bolt(w*(.3+r()*.4),0,12);c.shadowBlur=0;c.globalCompositeOperation='source-over'}}},
{n:'Tablero en perspectiva',d:'Tablero blanco y negro que avanza como un túnel',col:'Blanco y negro',tag:'patrón',dim:.55,init(){return 0},
draw(c,w,h,t){c.fillStyle='#000';c.fillRect(0,0,w,h);const hy=h/2,sp=t*.0006,cyc=Math.floor(sp),off=sp-cyc;
for(let half=0;half<2;half++)for(let k=0;k<34;k++){const d0=.55*Math.pow(1.17,k-off),d1=.55*Math.pow(1.17,k+1-off),y0=h*.25/d0,y1=h*.25/d1,s=half?-1:1;
for(let i=-14;i<14;i++){const xa=w/2+i*w*.14/d0,xb=w/2+(i+1)*w*.14/d0,xc=w/2+(i+1)*w*.14/d1,xd=w/2+i*w*.14/d1;c.fillStyle=((i+k+cyc)%2+2)%2?'#f2f2f2':'#0a0a0a';c.beginPath();c.moveTo(xa,hy+s*y0);c.lineTo(xb,hy+s*y0);c.lineTo(xc,hy+s*y1);c.lineTo(xd,hy+s*y1);c.closePath();c.fill()}}}},
{n:'Haces borrosos',d:'Barras de luz desenfocadas que se desplazan',col:'Blanco y negro',tag:'luz',init(){return 0},
draw(c,w,h,t){c.fillStyle='#202022';c.fillRect(0,0,w,h);for(let i=0;i<6;i++){const x=(.1+i*.17+Math.sin(t*.0003+i*1.7)*.06)*w,bw=w*(.1+.06*Math.sin(i*3+t*.0005)),g=c.createLinearGradient(x-bw,0,x+bw,0),lt=i%2===0;
g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.3,lt?'rgba(240,240,245,.55)':'rgba(0,0,0,.6)');g.addColorStop(.5,lt?'rgba(255,255,255,.7)':'rgba(10,10,12,.8)');g.addColorStop(.7,lt?'rgba(240,240,245,.55)':'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-bw,0,bw*2,h)}
glow(c,w*.08,h*.5,h*.4,'80,130,220',.25);glow(c,w*.62,h*.5,h*.4,'200,130,70',.2)}},
{n:'Arco de nombres',d:'Arco de nombres de Dios escritos en miniatura',col:'Blanco y negro',tag:'texto',dim:0,init(){return'ALFA Y OMEGA · REY DE REYES · SEÑOR DE SEÑORES · PRÍNCIPE DE PAZ · EMANUEL · CORDERO DE DIOS · CAMINO, VERDAD Y VIDA · PAN DE VIDA · LUZ DEL MUNDO · BUEN PASTOR · SALVADOR · REDENTOR · '},
draw(c,w,h,t,S){c.fillStyle='#f6f6f4';c.fillRect(0,0,w,h);const fs=h*.028,R0=Math.min(w*.3,h*.3),cx=w/2,cy=h*.42,sideL=h-cy+fs*3,adv=fs*.52;c.fillStyle='#111';c.font=`700 ${fs}px "Helvetica Neue",Arial,sans-serif`;c.textAlign='center';c.textBaseline='middle';
for(let k=0;k<9;k++){const R=R0+fs*.5+k*fs*1.08,arc=Math.PI*R,n=Math.floor((2*sideL+arc)/adv),sh=Math.floor(t*.004)*(k%2?1:-1);
for(let i=0;i<n;i++){const s=i*adv;let x,y,a;if(s<sideL){x=cx-R;y=cy+sideL-s;a=-Math.PI/2}else if(s<sideL+arc){const q=(s-sideL)/R;x=cx-Math.cos(q)*R;y=cy-Math.sin(q)*R;a=q-Math.PI/2}else{x=cx+R;y=cy+(s-sideL-arc);a=Math.PI/2}
c.save();c.translate(x,y);c.rotate(a);c.fillText(S[((i+sh)%S.length+S.length)%S.length],0,0);c.restore()}}c.textAlign='start'}},
{n:'Nubes claras',d:'Nubes grises y lilas muy luminosas que se mueven',col:'Blanco y negro',tag:'paisaje',dim:.45,init(){return 0},
draw(c,w,h,t){cloud(c,w,h,t,[[22,20,32],[95,90,115],[190,185,210],[250,248,255]],1)}},
{n:'Cruz de luz azul',d:'Cruz brillante sobre un cielo azul con horizonte de luz',col:'Azul',tag:'símbolo',init(){return 0},
draw(c,w,h,t){const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#1636a0');g.addColorStop(.55,'#2a8ae0');g.addColorStop(.82,'#8fd0f5');g.addColorStop(1,'#eaf4ff');c.fillStyle=g;c.fillRect(0,0,w,h);const pu=.85+.15*Math.sin(t*.0012);
glow(c,w/2,h*.82,w*.7,'255,255,255',.6);c.shadowColor='rgba(140,210,255,1)';c.shadowBlur=h*.08;c.fillStyle=`rgba(150,215,255,${.75*pu})`;c.fillRect(w*.485,h*.15,w*.03,h*.5);c.fillRect(w*.4,h*.26,w*.2,h*.035);c.fillStyle=`rgba(120,190,250,${.5*pu})`;c.fillRect(w*.48,h*.65,w*.04,h*.12);c.shadowBlur=0}},
{n:'Nube cian',d:'Humo y nubes turquesa oscuras que se transforman',col:'Azul',tag:'textura',init(){return 0},
draw(c,w,h,t){cloud(c,w,h,t,[[1,8,14],[4,40,58],[30,130,155],[150,220,230]],.9)}},
{n:'Nubes en espiral',d:'Cielo de nubes que giran hacia una luz',col:'Azul',tag:'paisaje',init(){return 0},
draw(c,w,h,t){fld(c,w,h,(X,Y)=>{const dx=X-.5,dy=(Y-.5)*.57,r=Math.hypot(dx,dy),a=Math.atan2(dy,dx);return .45+.28*Math.sin(a*5+r*14-t*.0006)+.18*Math.sin(a*3-r*9+t*.0004)+Math.max(0,.45-r*1.3)},[[35,45,95],[100,112,165],[185,198,230],[245,248,255]])}},
{n:'Sol dorado de rayos',d:'Disco dorado con rayos finos que brillan',col:'Dorado y tierra',tag:'luz',
init(){const r=rng(34);return Array.from({length:140},(_,i)=>({a:i*6.283/140,l:.05+r()*.35,p:r()*6}))},
draw(c,w,h,t,s){const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#b98a4b');g.addColorStop(1,'#a87b3f');c.fillStyle=g;c.fillRect(0,0,w,h);const cx=w/2,cy=h/2,R=h*.22;glow(c,cx,cy,R*1.5,'230,190,120',.35);
c.fillStyle='#c79a56';c.beginPath();c.arc(cx,cy,R,0,7);c.fill();c.strokeStyle='rgba(60,35,10,.5)';c.lineWidth=Math.max(1,h*.002);
s.forEach(p=>{const a=p.a+t*.00002,L=h*p.l*(1+.1*Math.sin(t*.002+p.p)),r0=R*1.1;c.beginPath();c.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);c.lineTo(cx+Math.cos(a)*(r0+L),cy+Math.sin(a)*(r0+L));c.stroke()});grain(c,w,h,300,.2)}},
{n:'Velocidad marrón',d:'Rayos de movimiento color café y crema',col:'Dorado y tierra',tag:'luz',
init(){const r=rng(35);return Array.from({length:130},()=>({a:-.1-r()*.95,l:.3+r()*.8,w:r(),p:r()*6}))},
draw(c,w,h,t,s){const g=c.createLinearGradient(0,h,w,0);g.addColorStop(0,'#1a0f08');g.addColorStop(1,'#6b4a2e');c.fillStyle=g;c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';const ox=-w*.05,oy=h*1.05;
s.forEach(p=>{const L=w*p.l,r0=w*.1+((t*.0004*w*(.5+p.w))%(w*.8));c.strokeStyle=`rgba(230,190,140,${.04+.1*p.w})`;c.lineWidth=h*(.004+p.w*.03);c.beginPath();c.moveTo(ox+Math.cos(p.a)*r0,oy+Math.sin(p.a)*r0);c.lineTo(ox+Math.cos(p.a)*(r0+L*.4),oy+Math.sin(p.a)*(r0+L*.4));c.stroke()});c.globalCompositeOperation='source-over'}},
{n:'Sala de luz',d:'Espacio beige minimalista con luz de ventana',col:'Dorado y tierra',tag:'paisaje',dim:0,init(){return 0},
draw(c,w,h,t){const li=.92+.08*Math.sin(t*.0006),P=(pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach((q,i)=>i?c.lineTo(q[0]*w,q[1]*h):c.moveTo(q[0]*w,q[1]*h));c.fill()};
P([[0,0],[1,0],[1,1],[0,1]],'#bfb4a0');P([[0,0],[.3,.25],[.3,.75],[0,.65]],'#a89c86');P([[.3,.25],[.7,.2],[.7,.78],[.3,.78]],'#cfc4af');P([[.7,.2],[1,.05],[1,.8],[.7,.78]],`rgb(${Math.round(236*li)},${Math.round(228*li)},${Math.round(212*li)})`);P([[0,.65],[.3,.75],[.7,.78],[1,.8],[1,1],[0,1]],'#b6ab97');P([[0,0],[1,0],[1,.05],[.7,.2],[.3,.25],[0,.1]],'#e8e0d0');P([[.78,.88],[1,.84],[1,1],[.72,1]],'#d9cfba');glow(c,w*.85,h*.35,h*.5,'255,248,225',.25*li)}},
{n:'Atardecer en el mar',d:'Cielo rojo y naranja sobre un mar oscuro',col:'Rojo',tag:'paisaje',init(){return 0},
draw(c,w,h,t){const hy=h*.72;let g=c.createLinearGradient(0,0,0,hy);g.addColorStop(0,'#150403');g.addColorStop(.6,'#8a2208');g.addColorStop(1,'#f07a30');c.fillStyle=g;c.fillRect(0,0,w,hy);g=c.createLinearGradient(0,hy,0,h);g.addColorStop(0,'#c04a1c');g.addColorStop(.3,'#4a1408');g.addColorStop(1,'#120403');c.fillStyle=g;c.fillRect(0,hy,w,h-hy);
c.globalCompositeOperation='lighter';glow(c,w/2,hy,w*.5,'255,150,60',.35+.08*Math.sin(t*.001));c.strokeStyle='rgba(255,170,90,.18)';c.lineWidth=Math.max(1,h*.002);for(let i=0;i<14;i++){const y=hy+h*.02+i*h*.018+Math.sin(t*.001+i)*h*.003,x0=w*(.2+Math.sin(t*.0004+i*2)*.1);c.beginPath();c.moveTo(x0,y);c.lineTo(w-x0,y);c.stroke()}c.globalCompositeOperation='source-over'}},
{n:'Cruz de fuego',d:'Fragmentos de fuego formando una cruz rota',col:'Rojo',tag:'símbolo',dim:.3,
init(){const r=rng(36),S=[];for(let i=0;i<34;i++){const v=i<18,u=v?i/18:(i-18)/16;S.push({x:v?.5:.3+u*.4,y:v?.12+u*.72:.34,w:v?.045:.05,h:v?.06:.045,a:(r()-.5)*.8,p:r()*6,k:r()})}return S.concat(Array.from({length:30},()=>({x:r(),y:r(),w:.02+r()*.03,h:.02+r()*.04,a:r()*6,p:r()*6,k:r(),f:1})))},
draw(c,w,h,t,s){c.fillStyle='#050101';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';c.shadowColor='rgba(255,80,30,1)';c.shadowBlur=h*.04;
s.forEach(q=>{const dx=Math.sin(t*.0007+q.p)*h*.012,dy=Math.cos(t*.0006+q.p)*h*.012,fl=.55+.45*Math.sin(t*.003+q.p*3);c.save();c.translate(q.x*w+dx,q.y*h+dy);c.rotate(q.a+Math.sin(t*.0005+q.p)*.15);c.fillStyle=`rgba(255,${60+q.k*160|0},${20+q.k*30|0},${(q.f?.5:.85)*fl})`;c.beginPath();c.moveTo(-q.w*h*.5,-q.h*h*.5);c.lineTo(q.w*h*.5,-q.h*h*.3);c.lineTo(q.w*h*.4,q.h*h*.5);c.lineTo(-q.w*h*.5,q.h*h*.4);c.closePath();c.fill();c.restore()});c.shadowBlur=0;c.globalCompositeOperation='source-over'}},
{n:'Ángel con sol',d:'Ángel dorado con trompeta frente a un sol sobre rojo',col:'Rojo',tag:'símbolo',
init(){const r=rng(37);return Array.from({length:100},()=>({a:r()*6.283,l:.1+r()*.3,p:r()*6}))},
draw(c,w,h,t,s){const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w*.6);g.addColorStop(0,'#b3282a');g.addColorStop(1,'#6a0d10');c.fillStyle=g;c.fillRect(0,0,w,h);const R=h*.3;
c.strokeStyle='rgba(240,190,115,.6)';s.forEach(p=>{const L=h*p.l*(1+.12*Math.sin(t*.002+p.p));c.lineWidth=h*.002;c.beginPath();c.moveTo(w/2+Math.cos(p.a)*R*1.1,h/2+Math.sin(p.a)*R*1.1);c.lineTo(w/2+Math.cos(p.a)*(R*1.1+L),h/2+Math.sin(p.a)*(R*1.1+L));c.stroke()});
c.fillStyle='#d9a45c';c.beginPath();c.arc(w/2,h/2,R,0,7);c.fill();angel(c,w*.5,h*.3+Math.sin(t*.0012)*h*.01,h*.2,-1)}},
{n:'Ondas rojas',d:'Curvas rojas brillantes superpuestas como seda',col:'Rojo',tag:'textura',init(){return 0},
draw(c,w,h,t){c.fillStyle='#2a0306';c.fillRect(0,0,w,h);for(let k=6;k>=0;k--){const R=h*(.32+.17*k)*(1+.02*Math.sin(t*.0008+k)),cx=w*(.12+.02*Math.sin(t*.0005+k)),cy=h*1.12,g=c.createLinearGradient(cx-R,cy-R,cx+R,cy);g.addColorStop(0,'#e0342f');g.addColorStop(.4,'#a8101a');g.addColorStop(1,'#3a0508');c.fillStyle=g;c.beginPath();c.arc(cx,cy,R,0,7);c.fill()}}},
{n:'Franjas de luz',d:'Franjas verticales negro, naranja y crema que se deslizan',col:'Rojo',tag:'patrón',
init(){const r=rng(38),P=[[10,6,6],[220,110,60],[245,225,200],[200,70,40],[20,10,8],[240,160,100]];return Array.from({length:14},()=>({w:.02+r()*.09,c:P[Math.floor(r()*6)],p:r()*6}))},
draw(c,w,h,t,s){c.fillStyle='#0a0504';c.fillRect(0,0,w,h);const tot=s.reduce((a,b)=>a+b.w,0),off=((t*.00006)%1)*w;
for(let rep=0;rep<2;rep++){let x=-off+rep*w;s.forEach(q=>{const sw=q.w/tot*w,g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0a0504');g.addColorStop(.5,`rgb(${q.c})`);g.addColorStop(1,'#140806');c.globalAlpha=.75+.25*Math.sin(t*.001+q.p);c.fillStyle=g;c.fillRect(x,0,sw+1,h);x+=sw})}c.globalAlpha=1}}
];
const FIND2=n=>FIND(n)||BGa.find(b=>b.n===n);
const vr=(n,d,src,hu,sa,col,tag,ex)=>{const b=FIND2(src);return{n,d,col,tag,dim:b.dim,init(){return 0},draw(c,w,h,t){c.globalCompositeOperation='source-over';b.draw(c,w,h,t,b.s);if(hu!==null)tint(c,w,h,hu,sa);if(ex)ex(c,w,h,t)}}};
const BG=BGa.concat([
vr('Luz diagonal olivo','Bandas de luz verde oliva','Luz dorada',75,45,'Verde','luz'),
vr('Cortina verde con cruz','Cortina de luz verde con cruz','Curtains',135,60,'Verde','símbolo'),
vr('Patrón navideño verde','Cuadrícula verde y crema con campanas y ángeles','Patrón navideño',125,55,'Verde','patrón'),
vr('JESÚS verde','Letras verdes borrosas que se deslizan','JESÚS',115,28,'Verde','texto'),
vr('Partituras azules','Pentagramas azules brillantes','Partituras',215,90,'Azul','texto'),
vr('Starfall azul','Estelas azules cayendo y curvándose','Starfall II',215,90,'Azul','luz'),
vr('Cristal turquesa','Cristal turquesa líquido','Hielo violeta',185,80,'Azul','textura'),
vr('Biblia roja','Página de la Biblia en rojo','Biblia antigua',0,85,'Rojo','texto'),
vr('Llama con prisma','Resplandor cálido con llama y prisma','Fragrance',null,0,'Dorado y tierra','luz',(c,w,h,t)=>{c.globalCompositeOperation='lighter';glow(c,w*.2,h*.85,h*.35*(1+.1*Math.sin(t*.006)),'255,190,90',.6);glow(c,w*.3,h*.7,h*.2,'90,200,120',.2);c.globalCompositeOperation='source-over'}),
grad('Degradado verde','Del negro al verde azulado','Verde','textura','#06302c','#2ea898','60,200,170'),
grad('Degradado naranja','Del negro al naranja y durazno','Naranja','textura','#8a3510','#f2b57c','255,140,50'),
grad('Degradado tierra','Del negro al café y crema','Dorado y tierra','textura','#4a2a14','#e6c9a0','230,170,110')
]);
const STYM={'Brújula dorada':2,'Lluvia de luz verde':4,'Sol naranja':7,'Iconos de línea':4,'Vitral naranja':5,'Fuego líquido':5,'Biblia antigua':5,'Pasillo de arcos':7,'Resplandor gris con prisma':4,'Tormenta':5,'Tablero en perspectiva':5,'Haces borrosos':4,'Arco de nombres':7,'Nubes claras':5,'Cruz de luz azul':4,'Nube cian':4,'Nubes en espiral':5,'Sol dorado de rayos':2,'Velocidad marrón':1,'Sala de luz':7,'Atardecer en el mar':2,'Cruz de fuego':5,'Ángel con sol':2,'Ondas rojas':1,'Franjas de luz':5,'Luz diagonal olivo':1,'Cortina verde con cruz':4,'Patrón navideño verde':5,'JESÚS verde':4,'Partituras azules':4,'Starfall azul':1,'Cristal turquesa':1,'Biblia roja':5,'Llama con prisma':2,'Degradado verde':4,'Degradado naranja':5,'Degradado tierra':2};
BG.forEach(b=>b.s=b.init());
SETS.push({set:'Set 8 · Video 3 (por color)',bg:BG,sty:BG.map(b=>STYM[b.n]||5),orig:false,dim:.22});
}

  // ---------- Metadatos: color y tipo de cada fondo (los de los sets 1 a 7; el set 8 los trae en el propio fondo) ----------
  const M0=`Haces de luz|Azul|luz
Bokeh dorado|Dorado y tierra|luz
Humo azul|Azul|textura
Amanecer|Naranja|luz
Aurora|Azul|textura
Filas azules|Azul|texto
Marquesina dorada|Dorado y tierra|texto
Diagonal violeta|Violeta|texto
Ondas turquesa|Azul|texto
Destellos|Rojo|texto
Negro y blanco|Blanco y negro|texto
Negro y azul|Azul|texto
Negro y dorado|Dorado y tierra|texto
Diagonal grande|Violeta|texto
Ondas cian|Azul|texto
Rojo sobre negro|Rojo|texto
Destellos grandes|Dorado y tierra|texto
Humo carmesí|Rojo|luz
Lámina negra|Blanco y negro|textura
Flores sobre papel|Rojo|textura
Tinta azul|Azul|textura
Seda magenta|Violeta|textura
Brasas|Naranja|luz
Oro líquido|Dorado y tierra|textura
Nebulosa|Azul|luz
Rayos de luz|Blanco y negro|luz
Ondas de agua|Azul|textura
Fragrance|Naranja|luz
Curtains|Dorado y tierra|símbolo
Holy Night|Azul|textura
Starfall II|Dorado y tierra|luz
Beautiful Name|Blanco y negro|textura
Starts & Ends|Naranja|textura
Glimmer|Azul|luz
Dynamic Glass|Naranja|textura
Cosmos|Azul|luz
Ángeles de fuego|Rojo|símbolo
JESÚS|Dorado y tierra|texto
Estrella de Belén|Azul|paisaje
Pergamino con rayos|Dorado y tierra|luz
Velas|Naranja|luz
Aurora glitch|Verde|luz
Partituras|Blanco y negro|texto
Hielo violeta|Violeta|textura
Adornos de Alegría|Multicolor|texto
Patrón navideño|Rojo|patrón
Estrella brillante|Rojo|paisaje
Pinceladas rojas y doradas|Rojo|textura
Alegría al mundo|Dorado y tierra|texto
Luz dorada|Dorado y tierra|luz
Bokeh dorado girando|Dorado y tierra|luz
Cuadro de luz|Azul|paisaje`;
  const META = {};
  M0.split('\n').forEach((l) => { const p = l.split('|'); META[p[0]] = [p[1], p[2]]; });
  const COLS = ['Verde', 'Naranja', 'Blanco y negro', 'Azul', 'Dorado y tierra', 'Rojo', 'Violeta', 'Multicolor'];
  const TAGS = { texto: 'Con letras', símbolo: 'Con símbolo', luz: 'Luz y partículas', textura: 'Texturas y fluidos', paisaje: 'Paisajes y espacios', patrón: 'Patrones' };
  const TK = Object.keys(TAGS);
  /** Tipografía de cada estilo de letra (el CSS está en proyeccion.css: .pr-root[data-ty="N"]) */
  const TYPO = {
    1: 'Montserrat: 1.ª línea cursiva fina, el resto extranegrita',
    2: 'Playfair Display cursiva (1.ª línea) + Montserrat extranegrita',
    3: 'Helvetica negrita sobre franja roja',
    4: 'Forum (serif clásica)',
    5: 'Montserrat extranegrita con sombra suave',
    6: 'Helvetica negrita sobre franja turquesa',
    7: 'Forum en marrón oscuro (para fondos claros)'
  };
  const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const ALL = [], BYID = {};
  SETS.forEach((S) => S.bg.forEach((b, i) => {
    const m = META[b.n] || [];
    const x = { b, set: S.set, sty: S.sty[i], orig: S.orig, name: b.n, desc: b.d, dim: b.dim !== undefined ? b.dim : S.dim, col: b.col || m[0] || 'Multicolor', tag: b.tag || m[1] || 'textura' };
    let id = 'f-' + norm(b.n).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    while (BYID[id]) id += '-2';
    x.id = id; BYID[id] = x; ALL.push(x);
  }));
  ALL.sort((x, y) => COLS.indexOf(x.col) - COLS.indexOf(y.col) || TK.indexOf(x.tag) - TK.indexOf(y.tag) || x.name.localeCompare(y.name, 'es'));

  // ---------- Dibujo ----------
  function paint(cv, x, t) {
    const c = cv.getContext('2d');
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0; c.lineWidth = 1; c.lineCap = 'butt'; c.textAlign = 'start';
    x.b.draw(c, cv.width, cv.height, t, x.b.s);
    if (x.dim) {                                                  // oscurecido al centro para que la letra se lea
      const g = c.createRadialGradient(cv.width / 2, cv.height / 2, 0, cv.width / 2, cv.height / 2, cv.height * 0.7);
      g.addColorStop(0, 'rgba(0,0,0,' + x.dim + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
    }
  }

  const MAXW = 1280;                                              // ancho máximo del lienzo: cuida la computadora que proyecta
  const stillQ = []; let stillT = 0;                              // las miniaturas se dibujan una por una para no congelar la galería
  function runStill() { stillT = 0; const fn = stillQ.shift(); if (fn) { try { fn(); } catch (e) { /* noop */ } } if (stillQ.length) stillT = setTimeout(runStill, 6); }
  function queueStill(fn) { stillQ.push(fn); if (!stillT) stillT = setTimeout(runStill, 0); }

  /** Dibuja el fondo `id` dentro de `host`. opts.still = miniatura de un solo cuadro. Devuelve { stop() } */
  function build(host, id, opts) {
    const x = BYID[id];
    if (!x) return { stop() {} };
    const still = !!(opts && opts.still);
    host.classList.add('pr-fx', 'fx-fondo');
    host.innerHTML = '<canvas style="position:absolute;inset:0;width:100%;height:100%;display:block"></canvas>';
    const cv = host.firstChild;
    let dead = false, raf = 0, last = 0;
    if (still) {
      cv.width = 320; cv.height = 180;
      queueStill(() => { if (!dead) paint(cv, x, 5000); });
      return { stop() { dead = true; } };
    }
    const size = () => {
      const cw = cv.clientWidth, ch = cv.clientHeight;
      if (!cw || !ch) return false;
      const d = Math.min(root.devicePixelRatio || 1, 1.5);
      let w = Math.round(cw * d), h = Math.round(ch * d);
      if (w > MAXW) { h = Math.round(h * MAXW / w); w = MAXW; }
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      return true;
    };
    const frame = (t) => {
      if (dead) return;
      raf = root.requestAnimationFrame(frame);
      if (t - last < 33) return;                                  // ~30 cuadros por segundo
      last = t;
      if (size()) paint(cv, x, t);
    };
    raf = root.requestAnimationFrame(frame);
    return { stop() { dead = true; root.cancelAnimationFrame(raf); } };
  }

  Proy.Fondos = {
    ALL, COLS, TAGS, TYPO, byId: (id) => BYID[id] || null, build,
    setPhrase(s) { const t = String(s == null ? '' : s).trim(); if (t) phrase = t.slice(0, 80); },
    getPhrase: () => phrase
  };
})(typeof window !== 'undefined' ? window : this);
