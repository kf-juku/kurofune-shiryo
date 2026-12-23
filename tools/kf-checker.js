/* 合格ラインチェッカー（本体）。学校の数字は持たない。KFChecker.mount(要素, データ) で動く。データ＝kf-data-*.js の window.KF_CHECKER_DATA */
(function(){
'use strict';
var EXAMPLE={c2:'36',c3:'38',c1:'36',hv:'55',g:'340'};  /* 欄は空にして、薄い字の例だけ出す（川上さん 2026-12-21 11:07 B＝ア） */

function esc(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function sg(d){return d>=0?'+'+d:'−'+(-d);}
function shortName(n){return n.replace('横浜市立','市立').replace('高校','');}

/* ---------- 計算（画面に触らない） ---------- */
function entries(D){
  var out=[];
  D.公立.forEach(function(s,si){
    s.学科.forEach(function(g){
      var nm=s.名+(g.学科?'（'+g.学科+'）':'');
      var e={s:s,si:si,g:g,f:nm,n:(D.設定.略&&D.設定.略[s.名])||shortName(s.名)+(g.学科?' '+g.学科.replace(/（.*$/,'').replace(/科$/,''):''),
        a:(D.設定.リンク&&D.設定.リンク[s.名])||'',r:g.比率?[g.比率.内申,g.比率.学力検査]:null,ln:g.合格ライン,av:g.合格者平均,out:g.出せない||null};
      if(e.r){e.w=(100/135*e.r[0])/(100/500*e.r[1]);if(e.av){e.nai=e.av.内申;e.gak=e.av.学力検査;e.s1=e.nai/135*100*e.r[0]+e.gak/500*100*e.r[1];}}
      out.push(e);
    });
  });
  return out;
}
function gOn(e,x,S1){return (S1-x/135*100*e.r[0])/(100/500*e.r[1]);}
function makeHen(D){
  var HEN=D.偏差値と点.map(function(p){return p[0];}),TEN=D.偏差値と点.map(function(p){return p[1];}),k=HEN.length-1;
  return {
    h2t:function(h){if(h<=HEN[0])return TEN[0]+(h-HEN[0])*(TEN[1]-TEN[0])/5;for(var i=0;i<k;i++){if(h<=HEN[i+1])return TEN[i]+(h-HEN[i])*(TEN[i+1]-TEN[i])/5;}return Math.min(500,TEN[k]+(h-HEN[k])*(TEN[k]-TEN[k-1])/5);},
    t2h:function(t){if(t<=TEN[0])return HEN[0]+(t-TEN[0])*5/(TEN[1]-TEN[0]);for(var i=0;i<k;i++){if(t<=TEN[i+1])return HEN[i]+(t-TEN[i])*5/(TEN[i+1]-TEN[i]);}return HEN[k]+(t-TEN[k])*5/(TEN[k]-TEN[k-1]);}
  };
}
function estG(D,n){if(50>n)return null;var b=null;D.学力検査の見込み.forEach(function(e){if(n>=e[0])b=e[1];});return b;}
/* 重点化を入れたときの S値（合格ライン.計算 と同じ式）。足りない欄があれば null */
function weightedS(e,J,nai,g,per){
  var jt=e.s.重点化;if(!jt||!J)return null;
  if(jt.対象==='内申'){
    var extra=0;
    if(jt.教科){for(var k in jt.教科){var v=J[k];if(v==null)return null;extra+=v*(jt.教科[k]-1);}}
    else if(jt['いちばん高い1教科']){if(J.top==null)return null;extra=J.top*(jt['いちばん高い1教科']-1);}
    return (nai+extra)/jt.満点*100*e.r[0]+g/500*100*e.r[1];
  }
  if(g==null)return null;
  var G=g;for(var k2 in jt.教科){var p=J[k2];if(p==null)return null;G+=p*(jt.教科[k2]-1);}
  return nai/135*100*e.r[0]+G/jt.満点*100*e.r[1];
}
function gPerS(e){var jt=e.s.重点化;var gm=(jt&&jt.対象==='学力検査')?jt.満点:500;return 100*e.r[1]/gm;}

/* 私立の基準の判定。k＝中3の通知表・n＝内申・g＝中3の5教科（公立を選んだ欄では読み方だけ） */
function judge(kij,me){
  var al=kij.比べ方,best=null,near=null;
  al.forEach(function(a){var v=me[a.比べ方];if(v==null)return;var d=a.値-v;var o={a:a,v:v,d:d};if(0>=d){if(!best)best=o;}if(!near||near.d>d)near=o;});
  return best?{ok:true,o:best}:(near?{ok:false,o:near}:null);
}
var LAB={k:'中3の通知表',n:'内申',g:'中3の5教科'};

/* ---------- 画面 ---------- */
function mount(root,D){
  var ST=D.設定,E=entries(D),CORE=E.filter(function(e){return e.r&&e.av&&e.ln!=null;}),HEN=makeHen(D),uid='k'+Math.random().toString(36).slice(2,7);
  var COLS=['#c25a00','#1f6fc5','#7b3fa0','#18835a','#a8327f','#2c7f8f','#6b5a00'];
  function q(k){return root.querySelector('[data-k="'+k+'"]');}
  /* 「超えている」の一覧：全学科がそろっている学校は学校名だけにする */
  /* 設定「一覧の数」があるとき（全校版＝2）は、差がいちばん小さい学校から、学校が重ならないように上からその数だけ出す（川上さん 2026-12-21 10:24） */
  function topNames(list,margin){var n=ST.一覧の数;if(!n)return null;var seen={},out=[];
    list.slice().sort(function(a,b){return margin(a)-margin(b);}).forEach(function(x){var e=x.s&&x.s.s?x.s:x;if(out.length>=n||seen[e.s.名])return;seen[e.s.名]=1;out.push(e.f);});
    return out;}
  function okl(lab,list,margin){var tn=topNames(list,margin);
    if(tn&&ST.一覧の形){var srt=list.slice().sort(function(a,b){return margin(a)-margin(b);}),all=srt.map(function(x){return x.s&&x.s.s?x.s:x;}),allN=names(all).split('・'),
      restN=allN.filter(function(nm){return !tn.some(function(t){return t===nm||t.indexOf(nm+'（')===0;});});
      if(ST.一覧の形==='数だけ')return '<details class="okl okd"><summary>'+lab+'学校：'+allN.length+'校</summary><p>'+allN.join('・')+'</p></details>';
      return '<div class="okl">'+lab+'学校：'+tn.join('・')+(restN.length?'<details class="okd"><summary>ほか'+restN.length+'校を見る</summary><p>'+restN.join('・')+'</p></details>':'')+'</div>';}
    if(tn)return '<p class="okl">'+lab+'学校（上から'+tn.length+'校）：'+tn.join('・')+'</p>';
    return '<p class="okl">'+lab+'：'+names(list[0]&&list[0].s&&list[0].s.s?list.map(function(x){return x.s;}):list)+'</p>';}
  function names(list){var out=[],seen={};list.forEach(function(e){var s=e.s,all=E.filter(function(x){return x.s===s&&x.r&&x.ln!=null;});
    if(all.length>1&&all.every(function(x){return list.indexOf(x)>=0;})){if(!seen[s.名]){seen[s.名]=1;out.push(s.名);}}else out.push(e.f);});return out.join('・');}
  var opts='<option value="" selected>まだ決まっていない</option>';
  if(ST.私立を志望校に選べる)opts+='<optgroup label="公立">';
  D.公立.forEach(function(s,i){opts+='<option value="p'+i+'">'+esc(s.名)+'</option>';});
  if(ST.私立を志望校に選べる){opts+='</optgroup><optgroup label="私立">';D.私立.forEach(function(p,i){opts+='<option value="s'+i+'">'+esc(p.名)+'</option>';});opts+='</optgroup>';}
  var btns=ST.ボタン.map(function(b,i){return '<a class="'+(i?'g':'r')+'" href="'+esc(b[1])+'">'+esc(b[0])+'</a>';}).join('');
  root.innerHTML='<div class="kf-calc">'+(ST.名前?'<p class="kc-name">'+esc(ST.名前)+'</p>':'')+'<div class="kc-grid"><div class="kc-l">'+
  '<p class="kc-h"><span>1</span>成績を入れる</p>'+
  '<div class="kc-row"><div class="kc-lab">内申<span class="seg"><label><input type="radio" name="'+uid+'m" value="2" checked>中2・中3の通知表</label><label><input type="radio" name="'+uid+'m" value="1">通知表1回分で仮に計算</label></span></div>'+
  '<div class="kc-ins" data-k="i2"><label>中2の通知表<input type="text" inputmode="numeric" autocomplete="off" min="9" max="45" data-k="c2" value="" placeholder="例 '+EXAMPLE.c2+'"></label><label>中3の通知表<input type="text" inputmode="numeric" autocomplete="off" min="9" max="45" data-k="c3" value="" placeholder="例 '+EXAMPLE.c3+'"></label><p class="kc-res">内申 <b data-k="n2">—</b><small>/135</small></p></div>'+
  '<div class="kc-ins" data-k="i1" hidden><label>通知表<input type="text" inputmode="numeric" autocomplete="off" min="9" max="45" data-k="c1" value="" placeholder="例 '+EXAMPLE.c1+'"></label><p class="kc-res">仮の内申 <b data-k="n1">—</b><small>/135（×3）</small></p></div></div>'+
  '<div class="kc-row"><div class="kc-lab">学力検査<span class="seg"><label><input type="radio" name="'+uid+'g" value="h" checked>偏差値</label><label><input type="radio" name="'+uid+'g" value="t">入試の自己採点</label><label><input type="radio" name="'+uid+'g" value="n">わからない</label></span></div>'+
  '<div class="kc-ins" data-k="gh"><label>模試の偏差値（5教科）<input type="text" inputmode="decimal" autocomplete="off" min="25" max="80" step="0.1" data-k="hv" value="" placeholder="例 '+EXAMPLE.hv+'"></label><p class="kc-res">予想点 <b data-k="go">—</b><small>/500</small></p></div>'+
  '<div class="kc-ins" data-k="gt" hidden><label>入試の自己採点（5教科・500点満点）<input type="text" inputmode="numeric" autocomplete="off" min="0" max="500" data-k="g" value="" placeholder="例 '+EXAMPLE.g+'"></label><p class="kc-hint">入試（学力検査）のあとに自己採点した点を入れます。模試の点数しかないときは「偏差値」で入れてください。</p></div>'+
  '<p class="kc-wait" data-k="gn" hidden>学力検査の点は、内申が同じくらいの人の平均で見込みます。</p></div>'+
  '<div class="kc-row"><div class="kc-lab">志望校</div><div class="kc-ins"><span class="kc-selw"><select data-k="sh" class="kc-sel" aria-label="志望校">'+opts+'</select></span>'+(ST.志望校の下の文?'<p class="kc-hint kc-allsch">'+ST.志望校の下の文+'</p>':'')+'</div>'+
  '<div class="kc-ins" data-k="k5w" hidden><label>中3の5教科（国・社・数・理・英）の通知表の合計<input type="text" inputmode="numeric" autocomplete="off" min="5" max="25" data-k="k5" value=""></label></div>'+
  '<details class="kc-jt" data-k="jt" hidden><summary data-k="jts"></summary><p class="kc-hint" data-k="jtx"></p><div class="kc-ins" data-k="jti"></div></details></div>'+
  '<button type="button" class="kc-go" data-k="go1">チェックする<span class="ar">→</span></button>'+
  '<details class="kc-more"><summary>通知表の合計・偏差値とは</summary><p>通知表の合計は、9教科の5段階の数字を足した数です（オール3なら27、オール4なら36）。中3は、いちばん新しい通知表で入れてください。偏差値は、模試の成績表の「5教科（5科）」の偏差値です。</p></details>'+
  '</div><div class="kc-r"><p class="kc-h"><span>2</span>今のあなたの位置</p><p class="kc-err" data-k="err" hidden></p><div class="kc-sum" data-k="sum"></div>'+
  '<div class="kc-up" data-k="up" hidden></div>'+
  '<p class="kc-hosho">結果は、2026年春の入試の数字をもとにした目安です。合格を保証するものではありません。</p>'+
  '<div class="kc-pri" data-k="pri" hidden></div><div class="kc-tbl" data-k="tbl"></div><div class="kc-fig" data-k="fig"></div>'+
  (ST.早見表?'<div class="kc-hy"><p class="kc-hh" data-k="hyh">内申点早見表</p><div class="kc-seg" data-k="hyseg"><button type="button" class="on" data-v="両方">公立と私立</button><button type="button" data-v="公立">公立だけ</button><button type="button" data-v="私立">私立だけ</button></div><div class="kc-hylg"><span><i class="pub"></i>公立 合格者の平均</span><span><i class="pri"></i>私立 併願の目安</span><span><i class="al"></i>オール5・4・3の位置</span></div><div data-k="hy"></div><p class="kc-note">上ほど内申が高い。公立は2026年春の合格者の内申の平均、私立は2026年春入試の併願の目安です。'+(D.早見表.置いていない.length?esc(D.早見表.置いていない.join('・'))+'は、データの人数が少ない、または内申を選考に使わないため、置いていません。':'')+'</p></div>':'')+
  '<div class="kc-hei" data-k="hei" hidden></div>'+
  '<div class="kc-cta"><p data-k="ct">'+esc(ST.相談の文)+'</p><div class="b">'+btns+'</div></div>'+
  '<details class="kc-more"><summary>計算のしかた</summary><p>'+esc(ST.計算のしかた)+'</p></details>'+
  '</div></div></div>';

  var SHOWN=false,HYSHOW='両方';
  function val(k){return q(k)?q(k).value.trim():'';}
  /* 半角数字だけにする（川上さん 2026-12-21 11:08）。全角の数字は半角に直し、それ以外の字は消す。小数点は偏差値の欄だけ */
  function hankaku(e){var el=e.target;if(!el||el.tagName!=='INPUT'||el.type!=='text')return;
    var dec=el.getAttribute('inputmode')==='decimal',v=el.value.replace(/[０-９．]/g,function(c){return String.fromCharCode(c.charCodeAt(0)-0xFEE0);});
    v=v.replace(dec?/[^0-9.]/g:/[^0-9]/g,'');if(dec){var i=v.indexOf('.');if(i>=0)v=v.slice(0,i+1)+v.slice(i+1).replace(/\./g,'');}
    if(v!==el.value)el.value=v;}
  root.addEventListener('input',hankaku,true);root.addEventListener('compositionend',function(e){hankaku(e);r();},true);
  var ERR='';
  function v(k,lo,hi,nm){var t=val(k);if(t===''){if(!ERR)ERR=nm+'を入れてください';return null;}var x=parseFloat(t);if(isNaN(x)||x<lo||x>hi){if(!ERR)ERR=nm+'は'+lo+'〜'+hi+'の数で入れてください';return null;}return x;}
  function radio(n){return root.querySelector('input[name="'+uid+n+'"]:checked').value;}
  function pick(){var x=q('sh').value;if(x==='')return null;if(x[0]==='p')return {pub:D.公立[+x.slice(1)]};return {pri:D.私立[+x.slice(1)]};}

  /* 重点化の欄：志望校が重点化のある学校のときだけ出す（ふだんは閉じておく。川上さん 2026-12-20 22:4x） */
  var JTSCHOOL=null;
  function jtSetup(){
    var p=pick(),el=q('jt');
    if(!ST.重点化の欄||!p||!p.pub||!p.pub.重点化){el.hidden=true;JTSCHOOL=null;return;}
    if(JTSCHOOL===p.pub)return;JTSCHOOL=p.pub;el.hidden=false;el.open=false;
    var jt=p.pub.重点化,m=radio('m'),h='',tx='';
    q('jts').textContent=p.pub.名+'の重点化も入れる（入れなくても計算できます）';
    if(jt.対象==='内申'&&jt.教科){tx='この学校は、内申の'+Object.keys(jt.教科).join('・')+'を2倍にします。教科ごとの通知表の数字（5段階）を入れると、その分も計算に入ります。';
      Object.keys(jt.教科).forEach(function(k){h+=jtIn('j_'+k+'_2','中2の'+k,1,5)+jtIn('j_'+k+'_3','中3の'+k,1,5);});}
    else if(jt.対象==='内申'){tx='この学校は、内申でいちばん高い1教科を2倍にします。その教科の通知表の数字（5段階）を入れると、その分も計算に入ります。';h=jtIn('j_top_2','中2',1,5)+jtIn('j_top_3','中3',1,5);}
    else{tx='この学校は、入試の'+Object.keys(jt.教科).map(function(k){return k+'を'+jt.教科[k]+'倍';}).join('・')+'にします。教科の点（100点満点）を入れると、その分も計算に入ります。';
      Object.keys(jt.教科).forEach(function(k){h+=jtIn('j_'+k,k+'の点',0,100);});}
    q('jtx').textContent=tx;q('jti').innerHTML=h;
    q('jti').querySelectorAll('input').forEach(function(i){i.addEventListener('input',r);});
  }
  function jtIn(k,nm,lo,hi){return '<label>'+esc(nm)+'<input type="text" inputmode="numeric" autocomplete="off" min="'+lo+'" max="'+hi+'" data-k="'+k+'" value=""></label>';}
  function jtRead(m){
    var p=pick();if(!JTSCHOOL||!p||p.pub!==JTSCHOOL)return null;var jt=JTSCHOOL.重点化,J={},ok=true;
    function num(k,lo,hi){var t=val(k);if(t==='')return null;var x=parseFloat(t);return (isNaN(x)||x<lo||x>hi)?null:x;}
    if(jt.対象==='内申'&&jt.教科){Object.keys(jt.教科).forEach(function(k){var a=num('j_'+k+'_2',1,5),b=num('j_'+k+'_3',1,5);if(m==='1'){if(b==null)ok=false;else J[k]=b*3;}else{if(a==null||b==null)ok=false;else J[k]=a+b*2;}});}
    else if(jt.対象==='内申'){var a=num('j_top_2',1,5),b=num('j_top_3',1,5);if(m==='1'){if(b==null)ok=false;else J.top=b*3;}else{if(a==null||b==null)ok=false;else J.top=a+b*2;}}
    else{Object.keys(jt.教科).forEach(function(k){var x=num('j_'+k,0,100);if(x==null)ok=false;else J[k]=x;});}
    return ok?J:null;
  }

  function r(){
    ERR='';var m=radio('m'),gm=radio('g'),nai=null,g=null,hv=null,cx=null,p=pick();
    q('i2').hidden=(m!=='2');q('i1').hidden=(m!=='1');q('gh').hidden=(gm!=='h');q('gt').hidden=(gm!=='t');q('gn').hidden=(gm!=='n');
    q('k5w').hidden=!(p&&p.pri);jtSetup();
    if(m==='2'){var c2=v('c2',9,45,'中2の通知表');cx=v('c3',9,45,'中3の通知表');if(c2!=null)if(cx!=null)nai=Math.round(c2+cx*2);q('n2').textContent=nai==null?'—':nai;}
    else{cx=v('c1',9,45,'通知表');if(cx!=null)nai=Math.round(cx*3);q('n1').textContent=nai==null?'—':nai;}
    if(gm==='h'){hv=v('hv',30,80,'偏差値');if(hv!=null)g=Math.round(HEN.h2t(hv));q('go').textContent=g==null?'—':g;}else if(gm==='t'){g=v('g',0,500,'自己採点');}
    ['sum','tbl','fig','pri'].forEach(function(k){q(k).innerHTML='';});q('pri').hidden=true;q('up').hidden=true;q('up').innerHTML='';
    var EMPTY=!SHOWN;
    if(EMPTY){nai=null;g=null;}
    else if(nai==null||(gm!=='n'&&!(p&&p.pri)?g==null:false)){q('err').textContent=ERR;q('err').hidden=false;hei(false);hy(null);return;}
    q('err').hidden=true;
    var ctx={m:m,gm:gm,nai:nai,g:g,hv:hv,cx:cx,p:p,EMPTY:EMPTY,J:EMPTY?null:jtRead(m)};
    hy(EMPTY?null:nai);
    if(p&&p.pri){if(!EMPTY)priRes(ctx);else drawPub(ctx);hei(false);return;}
    drawPub(ctx);
  }

  /* 公立の結果（総評・表・図） */
  function drawPub(c){
    var nai=c.nai,g=c.g,gm=c.gm,m=c.m,cx=c.cx,hv=c.hv,EMPTY=c.EMPTY,pk=c.p&&c.p.pub?c.p.pub:null;
    var nm=(m==='2'?'中3の通知表':'通知表'),per=(m==='2'?2:3),HS=pk||null;
    function hyo(dNai){var k=Math.ceil(dNai/per),room=45-cx;return k>room?{k:null,t:'<li>'+nm+'だけでは届かない（全部5にしても、内申は'+(room*per)+'点しか上がらない）</li>'}:{k:k,t:'<li>'+nm+'なら 評定を<b>あと'+k+'</b>上げる</li>'};}
    function naiLi(s){var d=nai-s.nai,pp=Math.round(Math.abs(d)*s.w*10)/10;return '<li>内申は'+s.f+'の合格者平均（'+s.nai+'）'+(d==0?'と同じ':(d>0?'より'+d+'点高い':'より'+(-d)+'点低い（学力検査に直すと約'+pp+'点分）'))+'</li>';}
    function gakLi(add){if(gm==='n')return g==null?'<li>学力検査の点が分からないので、内申だけで比べています</li>':'<li>学力検査は、内申が同じくらいの人の平均（'+g+'点）で見込んでいます'+(add?'。届くには <b>'+Math.min(500,g+add)+'点</b>':'')+'</li>';if(gm==='h')return '<li>模試の偏差値なら '+hv+(add?' → <b>約'+(Math.round(HEN.t2h(g+add)*10)/10)+'</b>':'（学力検査の予想点 '+g+'）')+'</li>';return '<li>自己採点なら '+g+(add?' → <b>'+Math.min(500,g+add)+'点</b>':'点')+'</li>';}
    var pkE=pk?E.filter(function(e){return e.s===pk;}):null;
    var pkCore=pkE&&pkE.length===1&&pkE[0].av&&pkE[0].ln!=null?pkE[0]:null;
    var ALLTXT=ST.全部超えた;
    function head(s,pick){return pick?'<p class="lead">志望校：<b>'+s.f+'</b><br>':'<p class="lead">まだ届いていない学校で、いちばん近いのは <b>'+s.f+'</b><br>';}
    function sumN(){var ab=CORE.filter(function(s){return nai>=s.nai;}),t='',s=pkCore;
      if(!s&&!pk){var up=CORE.filter(function(x){return x.nai>nai;}).sort(function(a,b){return a.nai-b.nai;});s=up.length?up[0]:null;}
      if(!pk)HS=s?s.s:null;
      if(pk&&!pkCore){t+=special(pk,null);}
      else if(s){var d=s.nai-nai;
        if(d>0){var hy2=hyo(d),li=upBox(c,s,d*s.w);t+=head(s,pk)+'合格者平均まで、内申で<span class="big">あと'+d+'点</span></p><ul>'+gakLi(0)+(li||hy2.t)+naiLi(s)+'</ul>';}
        else{t+=head(s,pk)+'合格者平均の内申を<span class="big">超えています</span></p><ul>'+gakLi(0)+naiLi(s)+'</ul>';}}
      else{t+='<p class="lead">'+ALLTXT.N+'<span class="big">超えています</span></p><ul>'+gakLi(0)+'</ul>';}
      t+='<p class="kc-warn">内申だけで比べています。合否は学力検査と合わせて決まるので、内申が合格者平均を超えていても安心はできません。</p>';
      if(ab.length)t+=okl('合格者平均の内申を超えている',ab,function(e){return nai-e.nai;});
      q('sum').innerHTML=t;}
    var WARN='<p class="kc-warn">合格ラインは、合格した人の中で低いほうの位置です。ぎりぎり超えても安心はできません。合格者平均（安全圏の目安）を目指しましょう。</p>';
    function two(o){return '<span class="kc-two"><span>合格ライン</span>'+(o.d>=0?'<b class="ok">超えています</b>':'あと<b>'+(-o.d)+'点</b>')+'</span>'+(o.e==null?'':'<span class="kc-two"><span>合格者平均（安全圏の目安）</span>あと<b>'+(-o.e)+'点</b></span>');}
    function jtLi(o){var s=o.s.s;if(!ST.重点化の欄||!s.重点化||!pk||pk!==s)return '';return o.jw?'<li>重点化の分も入れて計算しています</li>':'<li>この学校の重点化は入れていません（左の「重点化も入れる」に入れると、より正確になります）</li>';}
    /* 学科が2つ以上・合格者平均が無い・合格ラインが出せない志望校 */
    function special(s,res){
      var rows=E.filter(function(e){return e.s===s;}),t='<p class="lead">志望校：<b>'+esc(s.名)+'</b></p>';
      rows.forEach(function(e){
        if(e.out){t+='<div class="kc-twos"><p class="kc-sch">'+esc(e.f)+'</p><span class="kc-two"><span>'+esc(e.out)+'</span></span></div>';return;}
        if(!res){t+='<div class="kc-twos"><p class="kc-sch">'+esc(e.f)+'</p><span class="kc-two"><span>学力検査の点が分からないので、合格ラインと比べられません</span></span></div>';return;}
        var o=res.filter(function(x){return x.s===e;})[0];
        t+='<div class="kc-twos"><p class="kc-sch"><i style="background:'+(o.c||'#26415f')+'"></i>'+esc(e.f)+'</p>学力検査で'+two(o)+'</div>';});
      if(res)t+='<ul>'+gakLi(0)+'</ul>'+WARN;
      return t;}
    function sumG(res){var ok=res.filter(function(o){return o.d!=null&&o.d>=0;}),av=res.filter(function(o){return o.e!=null&&o.e>=0;}),t='',o=null;
      if(pk&&!pkCore){t=special(pk,res);}
      else{
      if(pkCore){o=res.filter(function(x){return x.s===pkCore;})[0];}
      else{var ne=res.filter(function(x){return x.e!=null&&0>x.e;}).sort(function(a,b){return b.e-a.e;});o=ne.length?ne[0]:null;}
      if(!pk)HS=o?o.s.s:null;
      if(o){var s=o.s,hd=pkCore?'<p class="lead">志望校：<b>'+s.f+'</b></p>':'<p class="lead">まだ合格者平均に届いていない学校で、いちばん近いのは <b>'+s.f+'</b></p>';
        if(o.e>=0){t+=hd.replace('</p>','')+'<br>合格者平均を<span class="big">超えています</span></p><ul>'+gakLi(0)+naiLi(s)+jtLi(o)+'</ul>';}
        else{var m2=-o.e,hy2=hyo(Math.ceil(m2/s.w)),li=upBox(c,s,m2);t+=(pkCore?'<p class="lead">志望校</p>':'<p class="lead">まだ合格者平均に届いていない学校のうち、いちばん近い学校</p>')+'<div class="kc-twos"><p class="kc-sch"><i style="background:'+o.c+'"></i>'+s.f+'</p>学力検査で'+two(o)+'</div><ul>'+gakLi(m2)+(li||hy2.t)+naiLi(s)+jtLi(o)+'</ul>'+WARN;}}
      else{t+='<p class="lead">'+ALLTXT.G+'<span class="big">超えています</span></p><ul>'+gakLi(0)+'</ul>';}}
      if(ok.length)t+=okl('合格ラインを超えている',ok,function(o){return o.d;});
      if(av.length)t+=okl('合格者平均を超えている',av,function(o){return o.e;});
      q('sum').innerHTML=t;}

    // わからない：早見表（HP版は4校だけの早見表を図の欄に）
    if(gm==='n'){
      if(!ST.早見表&&window.KFHayami){q('fig').innerHTML='<div data-k="hyf"></div><p class="kc-note">上ほど内申が高い。学校の数字は2026年春の合格者平均（内申・135点満点）。（ ）は通知表の目安（内申÷3）。合否は学力検査と合わせて決まります。</p>';window.KFHayami.draw(q('hyf'),D.早見表,{show:'公立',you:EMPTY?null:nai});}
      if(!EMPTY){var ge=estG(D,nai);if(ge==null){q('tbl').innerHTML='';sumN();hei(HS);return;}g=ge;}
    }
    // 結果（学力検査の点で、合格ライン・合格者平均までの差）
    var res=E.filter(function(e){return e.r&&e.ln!=null;}).map(function(e){
      if(EMPTY)return {s:e,d:null,e:null};
      var o={s:e,d:Math.round(g-gOn(e,nai,e.ln)),e:e.s1!=null?Math.round(g-gOn(e,nai,e.s1)):null};
      if(pk&&pk===e.s&&c.J){var Su=weightedS(e,c.J,nai,g);if(Su!=null){var k=gPerS(e);o.d=Math.round((Su-e.ln)/k);if(e.s1!=null)o.e=Math.round((Su-e.s1)/k);o.jw=true;}}
      return o;});
    // 図と表に出す学校
    var show;
    if(ST.図の学校==='すべて')show=res.slice();
    else{
      var base=pk?res.filter(function(o){return o.s.s===pk;}):[];
      if(!pk&&!EMPTY){var ne2=res.filter(function(x){return x.e!=null&&0>x.e;}).sort(function(a,b){return b.e-a.e;});if(ne2.length)base=[ne2[0]];}
      show=base.slice();
      if(!EMPTY&&base.length){var ref=base[0],others=res.filter(function(o){return o.s.s!==ref.s.s&&o.d!=null;});
        var up=others.filter(function(o){return ref.d>o.d;}).sort(function(a,b){return b.d-a.d;})[0],dn=others.filter(function(o){return o.d>=ref.d;}).sort(function(a,b){return a.d-b.d;})[0];
        if(up)show.push(up);if(dn)show.push(dn);}
    }
    show.forEach(function(o,i){o.c=(ST.色&&ST.色[o.s.s.名])||COLS[i%COLS.length];});
    res.forEach(function(o){if(!o.c)o.c='#26415f';});
    if(!EMPTY)sumG(res);
    if(!show.length){hei(HS);return;}
    var h='<table><thead><tr><th>学校</th><th>合格ライン</th><th>合格者平均</th></tr></thead><tbody>';
    show.forEach(function(o){h+='<tr><td><i style="background:'+o.c+'"></i>'+(o.s.a?'<a href="'+o.s.a+'">'+o.s.f+'</a>':o.s.f)+'</td>'+(o.d==null?'<td class="em">ーーー</td><td class="em">ーーー</td></tr>':'<td class="'+(o.d>=0?'up':'dn')+'">'+sg(o.d)+'</td><td>'+(o.e==null?'<span class="em">―</span>':sg(o.e))+'</td></tr>');});
    q('tbl').innerHTML=h+'</tbody></table><p class="kc-note">数字は学力検査の点。＋は超えている、−は足りない点</p>';
    if(gm!=='n')fig(show,nai,g,EMPTY);
    hei(HS);
  }

  /* 通知表の上げ方の欄。need＝合格者平均まで足りない点（学力検査の点）。
     内申に重点化がある学校では、教科で1の重みが違うので、総評の「評定をあと◯」の行も返して入れかえる。自己採点のときは欄を出さない */
  function upBox(c,s,need){
    var per=c.m==='2'?2:3,nm=c.m==='2'?'中3の通知表':'通知表',room=45-c.cx,jt=s.s.重点化,nj=jt&&jt.対象==='内申'?jt:null;
    var k,k2=null,okK,ok2=false,li='',h='',ks=null;
    if(nj){var one=per*(100/nj.満点*s.r[0])/(100/500*s.r[1]);k=Math.ceil(need/one-1e-9);k2=Math.ceil(need/(one*2)-1e-9);ks=nj.教科?Object.keys(nj.教科).join('・'):null;}
    else k=Math.ceil(Math.ceil(need/s.w)/per);
    okK=room>=k;if(ks)ok2=Math.min(12,room)>=k2;
    var none='<li>'+nm+'だけでは届かない（全部5にしても、内申は'+(room*per)+'点しか上がらない）</li>';
    if(ks)li=ok2?'<li>'+nm+'なら 評定を'+ks+'で<b>あと'+k2+'</b>'+(okK?'、ほかの教科なら<b>あと'+k+'</b>':'')+'上げる</li>':none;
    else if(nj)li=okK?'<li>'+nm+'なら 評定を<b>あと'+k+'</b>上げる</li>':none;
    if(c.gm==='t')return li;
    /* 例の数字は、その子の通知表の平均に近い所から */
    var b=Math.max(2,Math.min(4,Math.round(c.cx/9))),hi=[b,b+1],lo=b>2?[b-1,b]:[b,b+1];
    function bx(t,r){return '<i class="bx'+(r?' r':'')+'">'+t+'</i>';}
    function st(n,p){return '<span class="st"><b>'+n+'</b>'+bx(p[0])+'<span class="yj"><em>＋1</em>→</span>'+bx(p[1])+'</span>';}
    var eq='<span class="eq">＝</span>';
    if(nj){
      if(ks?ok2:okK)h='<p class="kc-hh">'+(ks?ks+'なら <b>あと'+k2+'</b>'+(okK?'、ほかの教科なら <b>あと'+k+'</b>':''):'通知表を<b>あと'+k+'</b>上げる（いちばん高い1教科は、1で2つ分）')+'</p>'+
        '<div class="ex">'+st(ks?'数学':'いちばん高い教科',hi)+eq+'<span class="br"></span>'+st('音楽',lo)+'<span class="eq">＋</span>'+st('美術',lo)+'</div><p class="cp">'+esc(s.s.名)+'は'+(ks||'いちばん高い1教科')+'が2倍で計算される。</p>';
    }else if(okK){
      var ex=[['数学',hi],['音楽',lo],['英語',hi],['保体',lo],['理科',hi]];
      h='<p class="kc-hh">通知表を<b>あと'+k+'</b>上げる'+(k>5?'':'（例）')+'</p><div class="ex">'+(k>5?st('数学',hi)+eq+st('音楽',lo):ex.slice(0,k).map(function(e){return st(e[0],e[1]);}).join('')+(k>1?'<span class="sum">合わせて＋'+k+'</span>':''))+
        '</div><p class="cp">数学の1も、音楽の1も同じ。好きな教科でも、実技4教科でもいい。</p>';
    }
    var A0='A<span class="mu" role="img" aria-label="まる"></span>',MR='<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 9C-2 20 4 45 25 44C47 43 48 8 26 5C18 4 10 8 7 14" fill="none" stroke="#c8161d" stroke-width="3.4" stroke-linecap="round"/></svg>';
    function ab(x,y,z,n,y2,n2){return '<div class="ab">'+bx(x)+'<span class="mr">'+bx(y)+MR+'</span>'+bx(z)+'<strong>'+n+'</strong><span class="yj2">→</span>'+bx(x)+bx(y2,1)+bx(z)+'<strong>'+n2+'</strong></div>';}
    h+='<p class="kc-hh k2">あと1つで上がる教科を探す</p>'+ab('A','B','B',3,'A',4)+ab(A0,'A','A',4,A0,5)+'<p class="cp">通知表の3つの観点を見る。Aが2つとBで4、'+A0+'が2つとAで5になる。</p>';
    q('up').innerHTML=h;q('up').hidden=false;
    return li;
  }

  /* 線の図（HPの図と同じ形。内申が低い学校が入るときは目盛りを広げる） */
  function fig(show,nai,g,EMPTY){
    var X0=80,X1=135,Y0=150,Y1=500,W=340,H=280,L=46,R=50,T=8,B=30;
    var mxl=0;show.forEach(function(o){if(o.s.n.length>mxl)mxl=o.s.n.length;});if(mxl>3){R=Math.min(120,mxl*12+10);W=290+R;}
    show.forEach(function(o){var e=o.s;var lo=e.nai!=null?e.nai:(e.s.合格者平均?e.s.合格者平均.内申:80);if(X0>lo-5)X0=Math.floor((lo-5)/10)*10;var gl=e.gak!=null?e.gak:(e.s.合格者平均?e.s.合格者平均.学力検査:150);if(Y0>gl-30)Y0=Math.floor((gl-30)/50)*50;});
    if(!EMPTY){if(X0>nai-3)X0=Math.max(27,Math.floor((nai-3)/10)*10);if(Y0>g-20)Y0=Math.max(0,Math.floor((g-20)/50)*50);}
    function xs(x){return L+(x-X0)/(X1-X0)*(W-L-R);} function ys(y){return H-B-(y-Y0)/(Y1-Y0)*(H-B-T);}
    function line(e,x){return gOn(e,x,e.ln);}
    var cid=uid+'clip';
    var f='<svg viewBox="0 0 '+W+' '+H+'" width="100%" font-family="sans-serif"><defs><clipPath id="'+cid+'"><rect x="'+L+'" y="'+T+'" width="'+(W-L-R)+'" height="'+(H-B-T)+'"/></clipPath></defs>';
    for(var x=Math.ceil((X0+1)/10)*10;x<=130;x+=10){f+='<line x1="'+xs(x)+'" y1="'+T+'" x2="'+xs(x)+'" y2="'+(H-B)+'" stroke="#eceff2"/><text x="'+xs(x)+'" y="'+(H-B+12)+'" style="font-size:11px" text-anchor="middle" fill="#666">'+x+'</text>';}
    for(var y=Math.ceil((Y0+1)/100)*100;y<=500;y+=100){f+='<line x1="'+L+'" y1="'+ys(y)+'" x2="'+(W-R)+'" y2="'+ys(y)+'" stroke="#eceff2"/><text x="'+(L-4)+'" y="'+(ys(y)+3)+'" style="font-size:11px" text-anchor="end" fill="#666">'+y+'</text>';}
    f+='<text x="'+((L+W-R)/2)+'" y="'+(H-2)+'" style="font-size:11px" text-anchor="middle" fill="#444">内申（135点満点）</text><text transform="translate(11,'+((T+H-B)/2)+') rotate(-90)" style="font-size:11px" text-anchor="middle" fill="#444">学力検査（500点満点）</text><g clip-path="url(#'+cid+')">';
    show.forEach(function(o){var e=o.s;f+='<line x1="'+xs(X0)+'" y1="'+ys(line(e,X0))+'" x2="'+xs(X1)+'" y2="'+ys(line(e,X1))+'" stroke="'+o.c+'" stroke-width="2"/>'+(e.nai!=null?'<circle cx="'+xs(e.nai)+'" cy="'+ys(e.gak)+'" r="3.2" fill="#fff" stroke="'+o.c+'" stroke-width="1.8"/>':'');});
    f+='</g>';
    var lab=show.map(function(o){return {o:o,y:Math.max(T+6,Math.min(H-B,ys(line(o.s,X1))))};}).sort(function(a,b){return a.y-b.y;});
    for(var i=1;i<lab.length;i++){if(12>lab[i].y-lab[i-1].y)lab[i].y=lab[i-1].y+12;}
    for(i=lab.length-1;i>=0;i--){var mx=(i==lab.length-1)?(H-B):lab[i+1].y-12;if(lab[i].y>mx)lab[i].y=mx;}
    lab.forEach(function(qq){f+='<text x="'+(W-R+4)+'" y="'+(qq.y+4)+'" style="font-size:12px" font-weight="700" fill="'+qq.o.c+'">'+esc(qq.o.s.n)+'</text>';});
    if(EMPTY){f+='</svg>';}else{var px=Math.max(X0,Math.min(X1,nai)),py=Math.max(Y0,Math.min(Y1,g));
      var cx=xs(px),cy=ys(py),LW=42,LH=14,cand=[[cx+10,cy-LH/2,'start',cx+10],[cx-10-LW,cy-LH/2,'end',cx-10],[cx-LW/2,cy-10-LH,'middle',cx],[cx-LW/2,cy+10,'middle',cx]];
      var best=null,bs=1e9;cand.forEach(function(cd,k){var sc=k*0.1;if((L>cd[0])||(cd[0]+LW>W-R)||(T>cd[1])||(cd[1]+LH>H-B))sc+=10;show.forEach(function(o){if(o.s.nai==null)return;var ox=Math.abs(xs(o.s.nai)-cd[0]-LW/2)*2-(LW+10),oy=Math.abs(ys(o.s.gak)-cd[1]-LH/2)*2-(LH+10);if(0>=Math.max(ox,oy))sc+=5;});if(bs>sc){bs=sc;best=cd;}});
      f+='<circle cx="'+cx+'" cy="'+cy+'" r="6" fill="#c8161d"/><text x="'+best[3]+'" y="'+(best[1]+LH-3)+'" style="font-size:13px" font-weight="800" text-anchor="'+best[2]+'" fill="#c8161d" stroke="#fff" stroke-width="3.5" paint-order="stroke" stroke-linejoin="round">あなた</text></svg>';}
    f+='<p class="kc-note"><span class="ln"></span>合格ライン　<span class="dt"></span>合格者平均（2026年春）</p>';
    q('fig').innerHTML=f;
  }

  /* 私立を選んだとき：推薦・併願の基準と判定 */
  function priRes(c){
    var p=c.p.pri,k5=val('k5')===''?null:parseFloat(val('k5')),me={k:c.cx,n:c.nai,g:(k5==null||isNaN(k5))?null:k5};
    var h='<p class="kc-hh">'+esc(p.名)+'の推薦・併願の基準</p><ul class="kc-hl">';
    function cell(kij,lab){if(!kij)return '<p class="kc-hk">'+lab+' なし</p>';var j=judge(kij,me),t='<p class="kc-hk">'+lab+' '+esc(kij.札)+'</p>';
      if(j)t+='<p class="kc-hm">あなたの'+LAB[j.o.a.比べ方]+' '+j.o.v+' → '+(j.ok?'<b class="up">基準を満たしています</b>':'<b class="dn">あと'+j.o.d+'</b>')+'</p>';
      else t+='<p class="kc-hm">中3の5教科の合計を入れると判定します</p>';return t;}
    p.行.forEach(function(row){h+='<li><p class="kc-hn">'+esc(row.コース||'')+'</p>'+cell(row.推薦,'推薦（専願）')+cell(row.併願,'併願')+'</li>';});
    h+='</ul><p class="kc-hp">私立高校は、英検などで内申点に加点がある場合があります。加点は計算に入れていません。くわしくは各高校にお問い合わせください。</p><p class="kc-note">'+esc(p.注)+'</p>';
    q('pri').innerHTML=h;q('pri').hidden=false;
    q('sum').innerHTML='<p class="lead">志望校：<b>'+esc(p.名)+'</b><br>私立は合格ラインではなく、内申の基準で決まります。下の表で、あなたの成績と基準を比べられます。</p>';
  }

  /* 併願の私立（目安） */
  /* 未定で全部超えたときは、合格者平均がいちばん高い学校の併願先（HPは横須賀） */
  var TOP=CORE.slice().sort(function(a,b){return b.s1-a.s1;})[0];
  function hei(s){
    var el=q('hei');if(SHOWN&&s==null&&TOP)s=TOP.s;if(!SHOWN||!s){el.hidden=true;el.innerHTML='';return;}
    var L2=D.併願[s.名]||[],cn=(radio('m')==='2'?'中3の通知表':'通知表');
    if(!L2.length){el.hidden=true;el.innerHTML='';return;}
    var m=radio('m'),cx=parseFloat(val(m==='2'?'c3':'c1')),nai=m==='2'?Math.round(parseFloat(val('c2'))+cx*2):Math.round(cx*3),me={k:cx,n:nai,g:null};
    var h='<p class="kc-hh">併願の私立（目安）</p><p class="kc-hs"><b>'+esc(s.名)+'</b>を受けた人が併願した、横須賀市と近くの私立（多い順）</p><ul class="kc-hl">';
    L2.forEach(function(x){var q2=x.判定,row;
      var j=judge({比べ方:q2.比べ方.filter(function(a){return a.比べ方!=='g';})},me);
      if(!j){var g1=q2.比べ方.filter(function(a){return a.比べ方==='g';})[0];row='中3の5教科（国・数・英・理・社）の合計が'+g1.値+'以上で基準を満たします';}
      else{var lb=j.o.a.比べ方==='k'?cn:'内申';row='あなたの'+lb+' '+j.o.v+' → '+(j.ok?'<b class="up">基準を満たしています</b>':'<b class="dn">あと'+j.o.d+'</b>');}
      h+='<li><p class="kc-hn">'+esc(q2.学校)+(q2.コース?' <span>'+esc(q2.コース)+'</span>':'')+'</p><p class="kc-hk">併願の基準 '+esc(q2.札)+'</p><p class="kc-hm">'+row+'</p></li>';});
    h+='</ul><p class="kc-hp">私立高校は、英検などで内申点に加点がある場合があります。くわしくは各高校にお問い合わせください。</p>';
    h+='<p class="kc-note">併願先は、神奈川全県模試（伸学工房）の追跡調査で、2023〜2026年春の入試にその公立高校へ出願した人が併願した私立のうち、基準の目安が分かるコースを多い順に並べたものです。基準は市販の高校受験案内（2027年度用）に載っている2026年春入試の併願の内申の基準です。9科は中3の通知表の9教科（45点満点）、／135は上の内申と同じ出し方です。'+(L2.some(function(x){return x.判定.コースの決め方;})?'コース名の分からない学校は、あなたの志望校に近いレベルのコースを出しています。':'')+'最新の基準は各高校の説明会で必ず確かめてください。</p>';
    el.innerHTML=h;el.hidden=false;
  }

  /* 早見表（あなたの位置） */
  /* 志望校を選んでいたら早見表でもその学校を強調する（川上さん 2026-12-21 11:03）。見出しの「（あなたの位置）」はチェックしたあとだけ */
  function hy(nai){if(!ST.早見表||!window.KFHayami)return;var p=pick(),hl=p?[p.pub?p.pub.名:p.pri.名]:[];
    q('hyh').textContent='内申点早見表'+(SHOWN&&nai!=null?'（あなたの位置）':'');
    window.KFHayami.draw(q('hy'),D.早見表,{show:HYSHOW,you:SHOWN?nai:null,hl:hl});}
  if(ST.早見表){q('hyseg').addEventListener('click',function(ev){var b=ev.target.closest('button');if(!b)return;q('hyseg').querySelectorAll('button').forEach(function(x){x.classList.toggle('on',x===b);});HYSHOW=b.dataset.v;r();});
    window.addEventListener('resize',function(){r();});}

  q('go1').addEventListener('click',function(){SHOWN=true;r();
    try{if(window.gtag){var ks=q('sh'),qm=root.querySelector('input[name="'+uid+'m"]:checked'),qg=root.querySelector('input[name="'+uid+'g"]:checked');window.gtag('event','checker_run',{naishin_mode:qm?qm.parentNode.textContent.trim():'',gakuryoku_mode:qg?qg.parentNode.textContent.trim():'',school:(ks.value==='')?'未定':ks.options[ks.selectedIndex].text});}}catch(e){}
    if(900>window.innerWidth){var t=root.querySelector('.kc-r');window.scrollTo({top:t.getBoundingClientRect().top+window.scrollY-70,behavior:'smooth'});}});
  q('sh').addEventListener('change',r);
  ['c2','c3','g','c1','hv','k5'].forEach(function(k){q(k).addEventListener('input',r);});
  root.querySelectorAll('input[type=radio]').forEach(function(e){e.addEventListener('change',function(){JTSCHOOL=null;r();});});
  r();
}
window.KFChecker={mount:mount};
})();
