// 内申点早見表の部品（モック）。データは外から渡す：KFHayami.draw(要素, データ, {show:'両方'|'公立'|'私立', you:あなたの内申})
// データの形：{公立:[{名,内申}], 私立:[{学校,コース,札,位置,位置の上}], 置いていない:[名]}
(function(){
const LO=60,HI=135;
const pubC='#18835a', priC='#a8327f';
const short=s=>s.replace('高校','').replace('横浜市立','市立');
function scale(el,D,opt){
  const W=Math.max(320,el.clientWidth||600), narrow=W<560;
  const nR=(opt.show!=='公立'?D.私立.length:0), nL=(opt.show!=='私立'?D.公立.length:0);
  const fs0=narrow?11:12.5, gap0=narrow?fs0*2+6:fs0+5;
  const H=Math.max(narrow?760:640, Math.max(nR,nL)*gap0*1.25+40), T=16, B=H-12, X0=narrow?86:104;
  const Y=v=>T+(HI-v)/(HI-LO)*(B-T);
  const fs=fs0, gap=gap0;
  const items=[];
  const HL=(opt.hl||[]), isHL=n=>HL.some(h=>n===h||n.indexOf(h+'（')===0);
  if(opt.show!=='私立') D.公立.forEach(p=>items.push({side:'L',v:p.内申,b:short(p.名),r:p.内申.toFixed(1)+(p.人数?`（${p.人数}人の平均）`:''),c:pubC,hl:isHL(p.名)}));
  if(opt.show!=='公立') D.私立.forEach(p=>items.push({side:'R',v:p.位置の上?(p.位置+p.位置の上)/2:p.位置,rng:p.位置の上?[p.位置,p.位置の上]:null,b:short(p.学校)+(p.コース?' '+p.コース:''),r:p.札,c:priC,hl:isHL(p.学校)}));
  const both=opt.show==='両方';
  const XL=X0+14, XR=both?(narrow?X0+(W-X0)*0.44:X0+(W-X0)*0.48):XL;
  function lay(arr){arr.sort((a,b)=>b.v-a.v);const ys=arr.map(a=>Y(a.v));
    for(let k=0;k<300;k++){let mv=false;for(let i=1;i<ys.length;i++){const d=ys[i]-ys[i-1];if(d<gap){const e=(gap-d)/2;ys[i-1]-=e;ys[i]+=e;mv=true}}if(!mv)break}
    return arr.map((a,i)=>({...a,yl:ys[i]}))}
  let g='';
  for(let v=LO;v<=HI;v+=5){g+=`<line x1="${X0-4}" x2="${X0}" y1="${Y(v)}" y2="${Y(v)}" stroke="#8a9096"/>`;
    if(v%10===0||!narrow) g+=`<text x="${X0-7}" y="${Y(v)+4}" text-anchor="end" font-size="${fs-1}" fill="#3a3f44">${v}</text>`}
  [[135,'オール5'],[108,'オール4'],[81,'オール3']].forEach(([v,t])=>{
    g+=`<rect x="${X0}" y="${Y(v)-3}" width="${W-X0}" height="6" fill="#eceef0"/><text x="4" y="${Y(v)+4}" font-size="${fs-1.5}" font-weight="700" fill="#6b7177">${t}</text>`});
  g+=`<line x1="${X0}" x2="${X0}" y1="${T-6}" y2="${B+4}" stroke="#3a3f44" stroke-width="1.2"/>`;
  const HALO=' stroke="#fff" stroke-width="3" paint-order="stroke" stroke-linejoin="round"';
  const tag=(a,x)=>{const ty=Y(a.v);let o=`<polyline points="${X0},${ty} ${x-8},${ty} ${x-3},${a.yl} ${x},${a.yl}" fill="none" stroke="${a.c}" stroke-width="1" opacity=".55"/>`;
    if(a.rng) o+=`<rect x="${X0-1}" y="${Y(a.rng[1])}" width="4" height="${Y(a.rng[0])-Y(a.rng[1])}" fill="${a.c}" opacity=".5"/>`;
    o+=`<circle cx="${X0}" cy="${ty}" r="${a.hl?5:3}" fill="${a.c}"${a.hl?' stroke="#fff" stroke-width="1.5"':''}/>`;
    if(a.hl){const hw=(a.b.length+(narrow?0:a.r.length*0.62+1))*fs+10;o+=`<rect x="${x-3}" y="${a.yl-(narrow?fs*0.9:fs*0.85)}" width="${hw}" height="${narrow?fs*2.3:fs*1.7}" rx="4" fill="#fff1a8"/>`;}
    if(narrow) return o+`<text x="${x+2}" y="${a.yl-1}" font-size="${fs}" font-weight="700" fill="${a.c}"${HALO}>${a.b}</text><text x="${x+2}" y="${a.yl+fs}" font-size="${fs-1}" fill="#3a3f44"${HALO}>${a.r}</text>`;
    return o+`<text x="${x+2}" y="${a.yl+fs*0.36}" font-size="${fs}" fill="#16181b"${HALO}><tspan font-weight="700" fill="${a.c}">${a.b}</tspan><tspan dx="5" fill="#3a3f44">${a.r}</tspan></text>`};
  // 「あなた」の点線は学校の札より先に描く（札の字が線の手前に来る。HP改訂 2026-12-21 12:23）
  if(opt.you){const y=Y(Math.max(LO,Math.min(HI,opt.you)));g+=`<line x1="${X0-4}" x2="${W}" y1="${y}" y2="${y}" stroke="#c8161d" stroke-width="2" stroke-dasharray="6 4"/>`}
  lay(items.filter(a=>a.side==='L')).forEach(a=>g+=tag(a,XL));
  lay(items.filter(a=>a.side==='R')).forEach(a=>g+=tag(a,XR));
  if(opt.you){const y=Y(Math.max(LO,Math.min(HI,opt.you)));g+=`<rect x="0" y="${y-11}" width="${X0-6}" height="22" rx="11" fill="#c8161d"/><text x="${(X0-6)/2}" y="${y+5}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="#fff">あなた ${opt.you}</text>`}
  // ページのCSS（WordPressのテーマの「* { font-size: inherit }」など）が svg の font-size 属性に勝つので、style で指定する（HP改訂 2026-12-21・kf-checker.js の図と同じ）
  g=g.replace(/font-size="([\d.]+)"/g,'style="font-size:$1px"');
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="内申の目安の目盛り">${g}</svg>`;
}
window.KFHayami={draw(el,D,opt){opt=Object.assign({show:'両方'},opt||{});scale(el,D,opt)}};
})();
