/* the invented network shared by the module page and the full demo */
'use strict';
let seed=20;const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const pad=(n,l)=>String(n).padStart(l,'0');

/* ---------- synthetic network ---------- */
const TYPE={core:'Core router',agg:'Aggregation router',acc:'Access router',mw:'Microwave',ran:'Radio site'};
const N=[],L=[],by={},cnt={core:0,agg:0,acc:0,mw:0,ran:0},PRE={core:'CORE-',agg:'AGG-',acc:'ACC-',mw:'MW-',ran:'SITE-'};
const node=(t,x,y)=>{const n={i:N.length,t,x,y,id:PRE[t]+pad(++cnt[t],t==='ran'?4:t==='core'?1:t==='agg'?2:3),adj:[]};N.push(n);by[n.id]=n;return n};
const link=(a,b,restored)=>{const l={a,b,r:!!restored};L.push(l);a.adj.push([b,l]);b.adj.push([a,l])};
const cores=[[175,190],[330,400],[495,215],[640,420],[790,190],[880,430]].map(p=>node('core',...p));
[[0,1],[1,3],[3,5],[5,4],[4,2],[2,0],[2,3]].forEach(([a,b])=>link(cores[a],cores[b]));
for(const c of cores){
  const off=rnd()*6.28,ring=[];
  for(let i=0;i<4;i++){const a=off+i*1.57+rnd()*.4,r=62+rnd()*22;ring.push(node('agg',c.x+r*1.15*Math.cos(a),c.y+r*Math.sin(a)))}
  link(c,ring[0]);link(ring[0],ring[1]);link(ring[1],ring[2]);link(ring[2],ring[3]);link(ring[3],c);
  for(const g of ring){
    const out=Math.atan2(g.y-c.y,g.x-c.x);
    for(let k=0;k<3;k++){
      const a=out+(k-1)*1.05+rnd()*.4-.2,r=26+rnd()*20,h=node(rnd()<.45?'mw':'acc',g.x+r*Math.cos(a),g.y+r*Math.sin(a));
      link(g,h,rnd()<.13);
      let from=h;
      if(h.t==='mw'&&rnd()<.5){from=node('mw',h.x+20*Math.cos(a),h.y+20*Math.sin(a));link(h,from,rnd()<.12)}
      const m=3+Math.floor(rnd()*3)+[0,1,-1,0,-1,1][c.i];
      for(let s=0;s<m;s++){const b=a+(s-(m-1)/2)*.85+rnd()*.3,q=10+rnd()*11;link(from,node('ran',from.x+q*Math.cos(b),from.y+q*Math.sin(b)),rnd()<.05)}
    }
  }
}
const sites=N.filter(n=>n.t==='ran');
/* area = the core ring a node was generated around; vendors are invented */
let ar=0;for(const n of N){if(n.t==='agg'&&n.i>=cores.length)ar=Math.floor((+n.id.slice(4)-1)/4);n.area=n.t==='core'?n.i:ar;n.vendor='Vendor '+'ABC'[(n.i*7+n.area)%3]}

/* gaps and leased lines: some sites use a line from an invented provider, a few links are missing on purpose */
const unlink=(n,u)=>{const l=n.adj.find(a=>a[0]===u)[1];n.adj=n.adj.filter(a=>a[1]!==l);u.adj=u.adj.filter(a=>a[1]!==l);L.splice(L.indexOf(l),1)};
{const plain=sites.filter(s=>s.adj[0][0].t==='acc'&&!s.adj[0][1].r),at=i=>plain[Math.floor(i*plain.length)];
 const deal=(s,i,far)=>s.lease={by:'Provider '+'XY'[i%2],far,service:far?'Ethernet':'Satellite',cap:[100,50,200,20][i%4]+' Mbps',avail:[99.9,99.5,99.95][i%3]+'%',use:[42,67,35,71,58][i%5]+'%',end:['Mar','Aug','Nov'][i%3]+' 2027'};
 [.03,.2,.36,.52,.68,.9].forEach((f,i)=>{const s=at(f);s.adj[0][1].s=true;deal(s,i,true)});
 [.11,.44,.6,.82].forEach((f,i)=>{const s=at(f);unlink(s,s.adj[0][0]);deal(s,i+1,false)});
 [.28,.75,.97].forEach(f=>{const s=at(f);unlink(s,s.adj[0][0])});
 for(const t of['mw','acc']){const all=N.filter(n=>n.t===t&&n.adj.some(a=>a[0].t==='agg')&&n.adj.some(a=>a[0].t==='ran')),n=all[Math.floor(all.length*.7)];unlink(n,n.adj.find(a=>a[0].t==='agg')[0])}}
const conn=s=>!s.adj.length?s.lease?'Provider only':'No link':s.adj[0][1].s?'Leased line':s.adj[0][1].r?'Restored':'Recorded';

/* ---------- synthetic cells, with a few planted mistakes ---------- */
const cells=[];
for(const s of sites){
  s.az=Math.floor(rnd()*120);const h=20+Math.floor(rnd()*8)*4,base=Math.floor(rnd()*165)*3;
  const bands=rnd()<.35?['L1800','N2100']:['L1800'];
  for(const b of bands)for(let k=0;k<3;k++)cells.push({s,name:s.id+'-'+b+'-'+(k+1),b,pci:base+k,bw:b[0]==='N'?'40':'20',h});
  const mine=cells.slice(-3),r=rnd();
  if(r<.03)mine[1].pci=mine[0].pci;else if(r<.05)mine[2].pci=null;else if(r<.08)mine[0].bw='20 MHZ';else if(r<.11)mine[1].h=0;
}
cells.forEach((c,i)=>{c.sec=+c.name.slice(-1)-1;c.on=i*37%29!==5;(c.s.cells=c.s.cells||[]).push(c)});
/* settings that need no random numbers: tracking area, channel, tilt, azimuth, and a few odd tracking areas */
cells.forEach((c,i)=>{c.tac=4101+c.s.area*10+(c.s.x>cores[c.s.area].x?1:0);c.ch=c.b[0]==='N'?422000:1650;c.et=2+(c.s.i*3+c.sec)%7;c.mt=(c.s.i+c.sec)%4;c.dir=(c.s.az+c.sec*120)%360});
[77,402,688,1010].forEach(i=>{const c=cells[i];(c===c.s.cells[0]?cells[i+1]:c).tac+=30});
const groups={};cells.forEach(c=>{if(c.pci!=null){const k=c.s.id+c.b+c.pci;(groups[k]=groups[k]||[]).push(c)}});
const CHECKS=[
 {k:'pci',n:'Same PCI twice at one site',w:'Two cells on one band share a physical cell ID, so phones there may not be able to tell them apart.',r:cells.filter(c=>c.pci!=null&&groups[c.s.id+c.b+c.pci].length>1)},
 {k:'pci',n:'PCI missing',w:'An active cell without a physical cell ID points to an incomplete export.',r:cells.filter(c=>c.pci==null)},
 {k:'bw',n:'Bandwidth is not a number',w:'Text such as “20 MHZ” in a number column breaks sums and comparisons later.',r:cells.filter(c=>!/^\d+$/.test(c.bw))},
 {k:'h',n:'Antenna height is 0 m',w:'A height of zero is almost always an empty field, and it spoils coverage planning.',r:cells.filter(c=>!c.h)},
 {k:'tac',n:'TAC differs within a site',w:'Cells of one site normally share a tracking area. An odd one makes phones register again as they move between sectors.',r:cells.filter(c=>c.tac!==c.s.cells[0].tac)}];
