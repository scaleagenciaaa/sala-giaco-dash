/* SALA | GIACO — 2 funis (LP + FORM5) numa dash · render puro SVG sobre window.SALA */
(function(){
'use strict';
var D = window.SALA || {};
if(window.SALA_IMR){ D.imersao = window.SALA_IMR; }  // funil de vendas Imersão (dados via MCP do Meta, arquivo separado)
if(window.SALA_MCP){ D.aq = window.SALA_MCP.aq; D.seg = window.SALA_MCP.seg; }  // Aquecimento + Seguidores (via MCP do Meta)
var arr = function(x){ return Array.isArray(x) ? x : (x ? [x] : []); };
var clamp = function(x){ return Math.max(0, Math.min(1, x)); };
var nf0 = new Intl.NumberFormat('pt-BR');
var nf1 = new Intl.NumberFormat('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1});
var nf2 = new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
var nf4 = new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:4});
var money = function(v){ return 'R$ ' + nf2.format(v||0); };
var money0 = function(v){ return 'R$ ' + nf0.format(Math.round(v||0)); };
var intf = function(v){ return nf0.format(Math.round(v||0)); };
var pct = function(v){ return nf1.format(v||0) + '%'; };
var dv = function(a,b){ return b>0 ? a/b : 0; };
function isDate(x){ return /^\d{4}-\d{2}-\d{2}$/.test(x); }
function fmtBR(iso){ if(!isDate(iso)) return iso; var p=iso.split('-'); return p[2]+'/'+p[1]; }
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }
function addDays(iso,n){ var p=iso.split('-'); var dt=new Date(Date.UTC(+p[0],+p[1]-1,+p[2])); dt.setUTCDate(dt.getUTCDate()+n); return dt.toISOString().slice(0,10); }
function daysBetween(a,b){ var pa=a.split('-'),pb=b.split('-'); return Math.round((Date.UTC(+pb[0],+pb[1]-1,+pb[2])-Date.UTC(+pa[0],+pa[1]-1,+pa[2]))/86400000); }
function inRange(dt,r){ return dt>=r[0] && dt<=r[1]; }
/* limpa rótulos underscore/minúsculo dos forms nativos p/ exibição */
function prettify(s){ if(s==null) return ''; s=String(s).replace(/_/g,' ').replace(/\s*\/\s*/g,' / ').replace(/\s+/g,' ').trim();
  if(s==='') return ''; return s.split(' ').map(function(w){ return w ? w.charAt(0).toUpperCase()+w.slice(1) : w; }).join(' '); }
var TC={A:'#10b981',B:'#84cc16',C:'#eab308',D:'#f97316',E:'#ef4444'};

var PRESETS = [
  {k:'hoje',label:'Hoje'},{k:'ontem',label:'Ontem'},{k:'7d',label:'7 dias'},
  {k:'30d',label:'30 dias'},{k:'leads',label:'Período dos leads'},{k:'tudo',label:'Tudo'}
];

/* tooltip global dos gráficos */
var _tip=null;
function tipEl(){ if(!_tip){ _tip=document.createElement('div'); _tip.className='chart-tip'; _tip.style.display='none'; document.body.appendChild(_tip); } return _tip; }
function tipShow(html,x,y){ var t=tipEl(); t.innerHTML=html; t.style.display='block'; var w=t.offsetWidth,h=t.offsetHeight,nx=x+14,ny=y+14;
  if(nx+w>window.innerWidth-8) nx=x-w-14; if(ny+h>window.innerHeight-8) ny=y-h-14; t.style.left=Math.max(6,nx)+'px'; t.style.top=Math.max(6,ny)+'px'; }
function tipHide(){ if(_tip) _tip.style.display='none'; }

function cplClass(v,lo,hi){ if(v==null||!isFinite(v)||v<=0) return 'cpl-n'; if(v<=lo) return 'cpl-g'; if(v<=hi) return 'cpl-a'; return 'cpl-r'; }
function heatBg(rgb,frac){ return 'background:rgba('+rgb+','+(0.10+0.42*clamp(frac)).toFixed(3)+')'; }
function trendHTML(cur, prev, higherBetter){
  if(prev==null || !isFinite(prev) || prev===0 || !isFinite(cur)) return '';
  var ch=(cur-prev)/Math.abs(prev)*100; if(Math.abs(ch)<0.1) return '';
  var up=ch>0, good = higherBetter?up:!up;
  return '<span class="trend '+(good?'up':'down')+'">'+(up?'▲':'▼')+' '+nf1.format(Math.abs(ch))+'%</span>';
}

/* donut reutilizável (nível de módulo) */
function donutHTML(frac,color,cv,cl,size){ size=size||160; var sw=15,r=(size-sw)/2,cx=size/2,c=2*Math.PI*r,off=c*(1-clamp(frac));
  return '<div class="gauge" style="width:'+size+'px;height:'+size+'px"><svg width="'+size+'" height="'+size+'" viewBox="0 0 '+size+' '+size+'">'
    +'<circle cx="'+cx+'" cy="'+cx+'" r="'+r+'" fill="none" style="stroke:var(--grid)" stroke-width="'+sw+'"/>'
    +'<circle cx="'+cx+'" cy="'+cx+'" r="'+r+'" fill="none" stroke="'+color+'" stroke-width="'+sw+'" stroke-linecap="round" stroke-dasharray="'+c+'" stroke-dashoffset="'+off+'" transform="rotate(-90 '+cx+' '+cx+')"/></svg>'
    +'<div class="gauge-num"><span class="g-val" style="color:'+color+'">'+cv+'</span><span class="g-lab" style="color:'+color+'">'+cl+'</span></div></div>'; }
/* funde distribuições de perfil de LP + FORM5 por rótulo normalizado */
function normKey(s){ return prettify(s).toLowerCase().replace(/[^a-zà-ú0-9]+/g,' ').trim().split(' ').filter(Boolean).sort().join(' '); }
function mergeDist(){ var m={},order=[]; for(var i=0;i<arguments.length;i++){ arr(arguments[i]).forEach(function(x){ var k=normKey(x.label); if(k===''){return;} if(!m[k]){m[k]={label:prettify(x.label),n:0}; order.push(k);} m[k].n+=(x.n||0); }); }
  return order.map(function(k){return m[k];}).sort(function(x,y){return y.n-x.n;}); }
/* helpers de gráfico (nível de módulo, usados por SVG na mão) */
function xticksM(days){ var n=days.length; if(n<=1) return [0]; var step=Math.max(1,Math.round(n/7)); var t=[]; for(var i=0;i<n;i+=step)t.push(i); if(t[t.length-1]!==n-1)t.push(n-1); return t; }
function hitRectsM(days,pl,gw,pt,ph){ var s=''; for(var i=0;i<days.length;i++){ s+='<rect class="hit" data-i="'+i+'" x="'+(pl+gw*i).toFixed(1)+'" y="'+pt+'" width="'+gw.toFixed(1)+'" height="'+ph+'" fill="transparent" pointer-events="all"/>'; } return s; }
function bindHitsM(container,days,fmt){ if(!container) return; Array.prototype.forEach.call(container.querySelectorAll('.hit'),function(r){
  r.addEventListener('mousemove',function(e){ var i=+r.getAttribute('data-i'); if(days[i]) tipShow(fmt(days[i]),e.clientX,e.clientY); });
  r.addEventListener('mouseleave',tipHide); }); }

/* =====================================================================
   FUNNEL FACTORY — renderiza um funil completo em elementos key-prefixados
   ===================================================================== */
function Funnel(key, fd){
  var CFG={ lpv:!!fd.hasLPV, reach:!!fd.hasReach, video:!!fd.hasVideo };
  var midLabel = CFG.reach ? 'Alcance' : 'Landing Page Views';
  var daily = arr(fd.daily), grain = arr(fd.grain);
  var allDates = daily.map(function(d){return d.date;}).filter(isDate).sort();
  var maxDate = fd.dateMax || allDates[allDates.length-1] || '';
  var minDate = fd.dateMin || allDates[0] || '';
  var period='tudo', customRange=null, sub='traf', treeExpanded={}, treeInited=false;
  function q(id){ return document.getElementById(key+'-'+id); }

  function rangeFor(k){
    if(k==='custom' && customRange) return customRange;
    if(k==='tudo')  return [minDate, maxDate];
    if(k==='hoje')  return [maxDate, maxDate];
    if(k==='ontem'){ var y=addDays(maxDate,-1); return [y,y]; }
    if(k==='7d')    return [addDays(maxDate,-6),  maxDate];
    if(k==='30d')   return [addDays(maxDate,-29), maxDate];
    if(k==='leads') return [fd.leadDateMin||minDate, fd.leadDateMax||maxDate];
    return [minDate, maxDate];
  }
  function prevRange(rng){ var len=daysBetween(rng[0],rng[1])+1; var pe=addDays(rng[0],-1); return [addDays(pe,-(len-1)), pe]; }
  var METS=['spend','impr','reach','clicks','lpv','v3','v75','metaLeads','leads','A','B','C','D','E'];
  function aggDaily(rng){ var o={}; METS.forEach(function(k){o[k]=0;});
    daily.forEach(function(d){ if(!inRange(d.date,rng))return; METS.forEach(function(k){o[k]+=(d[k]||0);}); }); return o; }
  function daysInRange(rng){ return daily.filter(function(d){return isDate(d.date)&&inRange(d.date,rng);}).sort(function(a,b){return a.date.localeCompare(b.date);}); }

  function getMeta(){ var v=parseFloat(localStorage.getItem('sala_'+key+'_meta')); return (isFinite(v)&&v>0)?v:2000; }
  function setMeta(v){ localStorage.setItem('sala_'+key+'_meta', v); }

  /* ---------- KPI COLUMN ---------- */
  function subRow(l,v,tr){ return '<div class="sub-row"><span class="s-l">'+l+'</span><span class="s-v">'+v+(tr||'')+'</span></div>'; }
  function kpiCard(hl,label,val,subs){
    return '<div class="kpi-card'+(hl?' hl':'')+'"><div class="kpi-main"><div class="m-lab">'+label+'</div><div class="m-val">'+val+'</div></div>'
      +'<div class="kpi-sub">'+subs+'</div></div>';
  }
  function renderKpiCol(a,p){
    var qy=a.A+a.B, pq=p.A+p.B;
    var meta=getMeta(), goal = meta>0 ? a.spend/meta*100 : 0;
    var hero='<div class="kpi-hero"><div class="h-top"><div><div class="h-lab">Investimento com imposto</div>'
      +'<div class="h-val">'+money(a.spend)+'</div></div>'
      +'<div class="meta-inp">Meta R$ <input id="'+key+'-metaInp" type="number" min="0" step="500" value="'+meta+'"></div></div>'
      +'<div class="goal-wrap"><div class="goal-track"><span style="width:'+Math.min(100,goal).toFixed(1)+'%"></span></div>'
      +'<div class="goal-meta"><span class="goal-pct">'+pct(goal)+' da meta</span><span>Meta '+money0(meta)+'</span></div></div></div>';
    var cards='';
    cards+=kpiCard(false,'Impressões',intf(a.impr),
      subRow('CPM', money(dv(a.spend,a.impr)*1000), trendHTML(dv(a.spend,a.impr)*1000, dv(p.spend,p.impr)*1000, false))
      + subRow('CTR', pct(dv(a.clicks,a.impr)*100), trendHTML(dv(a.clicks,a.impr), dv(p.clicks,p.impr), true)));
    if(CFG.reach){
      cards+=kpiCard(false,'Alcance',intf(a.reach),
        subRow('Frequência', nf1.format(dv(a.impr,a.reach))+'x', '')
        + subRow('Custo/mil alcance', money(dv(a.spend,a.reach)*1000), trendHTML(dv(a.spend,a.reach)*1000, dv(p.spend,p.reach)*1000, false)));
    }
    cards+=kpiCard(false,'Cliques no link',intf(a.clicks),
      subRow('CPC', money(dv(a.spend,a.clicks)), trendHTML(dv(a.spend,a.clicks), dv(p.spend,p.clicks), false))
      + subRow(CFG.lpv?'CR clique→LP':'CR clique→Lead', pct(dv(CFG.lpv?a.lpv:a.leads,a.clicks)*100), trendHTML(dv(CFG.lpv?a.lpv:a.leads,a.clicks), dv(CFG.lpv?p.lpv:p.leads,p.clicks), true)));
    if(CFG.lpv){
      cards+=kpiCard(false,'Landing Page Views',intf(a.lpv),
        subRow('CPV', money(dv(a.spend,a.lpv)), trendHTML(dv(a.spend,a.lpv), dv(p.spend,p.lpv), false))
        + subRow('Conv. LP→Lead', pct(dv(a.leads,a.lpv)*100), trendHTML(dv(a.leads,a.lpv), dv(p.leads,p.lpv), true)));
    }
    cards+=kpiCard(true,'Leads',intf(a.leads),
      subRow('CPL', money(dv(a.spend,a.leads)), trendHTML(dv(a.spend,a.leads), dv(p.spend,p.leads), false))
      + subRow('Taxa de qualificação', pct(dv(qy,a.leads)*100), trendHTML(dv(qy,a.leads), dv(pq,p.leads), true))
      + subRow('Meta reportou', '<small>'+intf(a.metaLeads)+' leads</small>',''));
    var cplQ=dv(a.spend,qy), tgt=120, barW=Math.min(100, tgt>0?cplQ/tgt*100:0), barC = cplQ<=tgt?'var(--good)':(cplQ<=tgt*2?'var(--warn)':'var(--bad)');
    cards+=kpiCard(true,'Leads Qualificados (A+B)',intf(qy),
      subRow('CPL Qualificado', qy?money(cplQ):'—', trendHTML(cplQ, dv(p.spend,pq), false))
      + subRow('Composição', '<small><b style="color:var(--A)">'+a.A+' A</b> · <b style="color:var(--B)">'+a.B+' B</b></small>','')
      + '<div class="mini-bar"><span style="width:'+barW.toFixed(0)+'%;background:'+barC+'"></span></div>'
      + '<div class="goal-meta"><span>CPL Qualif vs ref. R$ '+tgt+'</span></div>');
    q('kpiCol').innerHTML = hero + cards;
    var mi=q('metaInp'); if(mi){ mi.addEventListener('change',function(){ var v=parseFloat(mi.value); if(isFinite(v)&&v>0){ setMeta(v); renderKpiCol(a,p);} }); }
  }

  /* ---------- CHARTS ---------- */
  function xticks(days){ var n=days.length; if(n<=1) return [0]; var step=Math.max(1,Math.round(n/7)); var t=[]; for(var i=0;i<n;i+=step)t.push(i); if(t[t.length-1]!==n-1)t.push(n-1); return t; }
  function hitRects(days,pl,gw,pt,ph){ var s=''; for(var i=0;i<days.length;i++){ s+='<rect class="hit" data-i="'+i+'" x="'+(pl+gw*i).toFixed(1)+'" y="'+pt+'" width="'+gw.toFixed(1)+'" height="'+ph+'" fill="transparent" pointer-events="all"/>'; } return s; }
  function bindHits(id,days,fmt){ var c=q(id); if(!c) return;
    Array.prototype.forEach.call(c.querySelectorAll('.hit'),function(r){
      r.addEventListener('mousemove',function(e){ var i=+r.getAttribute('data-i'); if(days[i]) tipShow(fmt(days[i]),e.clientX,e.clientY); });
      r.addEventListener('mouseleave',tipHide); }); }
  function tipLeads(d){ var qy=d.A+d.B;
    return '<div class="tt-d">'+fmtBR(d.date)+'</div>'
      +'<div class="tt-r"><span style="color:var(--muted)">Leads</span><b>'+intf(d.leads)+'</b></div>'
      +'<div class="tt-r"><span style="color:var(--gold2)">Qualificados A+B</span><b>'+intf(qy)+'</b></div>'
      +'<div class="tt-sub">A '+d.A+' · B '+d.B+' · C '+d.C+' · D '+d.D+' · E '+d.E+'</div>'; }
  function tipInvest(d){ var qy=d.A+d.B;
    return '<div class="tt-d">'+fmtBR(d.date)+'</div>'
      +'<div class="tt-r"><span style="color:var(--gold2)">Investimento</span><b>'+money0(d.spend)+'</b></div>'
      +'<div class="tt-r"><span style="color:var(--teal)">CPL Qualificado</span><b>'+(qy>0?money(dv(d.spend,qy)):'—')+'</b></div>'
      +'<div class="tt-sub">Leads '+intf(d.leads)+' · Qualif '+intf(qy)+' · CPM '+money(dv(d.spend,d.impr)*1000)+'</div>'; }
  function renderChartLeads(days){
    var W=600,H=210,pl=30,pr=10,pt=12,pb=22,pw=W-pl-pr,ph=H-pt-pb,base=pt+ph;
    var maxL=Math.max.apply(null,days.map(function(d){return d.leads||0;}).concat([1]));
    var n=days.length||1,gw=pw/n,bw=Math.max(2,Math.min(13,gw*0.34));
    var s='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid meet">';
    [0,0.5,1].forEach(function(f){ var y=pt+ph*(1-f); s+='<line x1="'+pl+'" y1="'+y+'" x2="'+(W-pr)+'" y2="'+y+'" style="stroke:var(--grid)" stroke-dasharray="2 3"/>'; s+='<text x="'+(pl-4)+'" y="'+(y+3)+'" text-anchor="end" style="fill:var(--muted)" font-size="9">'+Math.round(maxL*f)+'</text>'; });
    days.forEach(function(d,i){ var xc=pl+gw*i+gw/2, lh=ph*dv(d.leads,maxL), qh=ph*dv((d.A+d.B),maxL);
      if(d.leads>0) s+='<rect x="'+(xc-bw-1).toFixed(1)+'" y="'+(base-lh).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+lh.toFixed(1)+'" rx="1.5" fill="rgba(180,187,214,.6)"/>';
      if((d.A+d.B)>0) s+='<rect x="'+(xc+1).toFixed(1)+'" y="'+(base-qh).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+qh.toFixed(1)+'" rx="1.5" fill="url(#'+key+'g1)"/>';
    });
    s='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid meet"><defs><linearGradient id="'+key+'g1" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#3B5BDB"/><stop offset="1" stop-color="#8AA0F0"/></linearGradient></defs>'+s.slice(s.indexOf('>')+1);
    xticks(days).forEach(function(i){ var xc=pl+gw*i+gw/2; s+='<text x="'+xc.toFixed(1)+'" y="'+(H-6)+'" text-anchor="middle" style="fill:var(--muted)" font-size="9">'+fmtBR(days[i].date)+'</text>'; });
    s+=hitRects(days,pl,gw,pt,ph)+'</svg>';
    q('chartLeads').innerHTML='<div class="chart">'+s+'</div><div class="chart-legend"><span><span class="dot" style="background:rgba(180,187,214,.7)"></span>Leads</span><span><span class="dot" style="background:var(--gold)"></span>Qualificados (A+B)</span></div>';
    bindHits('chartLeads',days,tipLeads);
  }
  function renderChartInvest(days){
    var W=600,H=210,pl=34,pr=38,pt=12,pb=22,pw=W-pl-pr,ph=H-pt-pb,base=pt+ph;
    var maxS=Math.max.apply(null,days.map(function(d){return d.spend||0;}).concat([1]));
    var cpls=days.map(function(d){ var qy=d.A+d.B; return qy>0?dv(d.spend,qy):null; });
    var maxC=Math.max.apply(null,cpls.filter(function(x){return x!=null;}).concat([1]));
    var n=days.length||1,gw=pw/n,bw=Math.max(2,Math.min(15,gw*0.55));
    var s='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid meet">';
    [0,0.5,1].forEach(function(f){ var y=pt+ph*(1-f); s+='<line x1="'+pl+'" y1="'+y+'" x2="'+(W-pr)+'" y2="'+y+'" style="stroke:var(--grid)" stroke-dasharray="2 3"/>';
      s+='<text x="'+(pl-4)+'" y="'+(y+3)+'" text-anchor="end" style="fill:var(--muted)" font-size="9">'+Math.round(maxS*f)+'</text>';
      s+='<text x="'+(W-pr+4)+'" y="'+(y+3)+'" text-anchor="start" fill="#E8A400" font-size="9">'+Math.round(maxC*f)+'</text>'; });
    days.forEach(function(d,i){ var xc=pl+gw*i+gw/2, sh=ph*dv(d.spend,maxS);
      if(d.spend>0) s+='<rect x="'+(xc-bw/2).toFixed(1)+'" y="'+(base-sh).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+sh.toFixed(1)+'" rx="1.5" fill="rgba(227,73,72,.38)"/>'; });
    var pts=[]; days.forEach(function(d,i){ if(cpls[i]!=null){ var xc=pl+gw*i+gw/2, y=base-ph*dv(cpls[i],maxC); pts.push([xc,y]); } });
    if(pts.length>1){ var dpath='M'+pts.map(function(pp){return pp[0].toFixed(1)+' '+pp[1].toFixed(1);}).join(' L'); s+='<path d="'+dpath+'" fill="none" stroke="#E8A400" stroke-width="2"/>'; }
    pts.forEach(function(pp){ s+='<circle cx="'+pp[0].toFixed(1)+'" cy="'+pp[1].toFixed(1)+'" r="2.6" fill="#E8A400"/>'; });
    xticks(days).forEach(function(i){ var xc=pl+gw*i+gw/2; s+='<text x="'+xc.toFixed(1)+'" y="'+(H-6)+'" text-anchor="middle" style="fill:var(--muted)" font-size="9">'+fmtBR(days[i].date)+'</text>'; });
    s+=hitRects(days,pl,gw,pt,ph)+'</svg>';
    q('chartInvest').innerHTML='<div class="chart">'+s+'</div><div class="chart-legend"><span><span class="dot" style="background:rgba(227,73,72,.6)"></span>Investimento</span><span><span class="ln" style="background:#E8A400"></span>CPL Qualificado</span></div>';
    bindHits('chartInvest',days,tipInvest);
  }

  /* ---------- DAILY HEATMAP ---------- */
  function renderDaily(rng){
    var rows=daysInRange(rng).slice().sort(function(a,b){return b.date.localeCompare(a.date);});
    var maxS=Math.max.apply(null,rows.map(function(r){return r.spend||0;}).concat([1]));
    var maxL=Math.max.apply(null,rows.map(function(r){return r.leads||0;}).concat([1]));
    var maxQ=Math.max.apply(null,rows.map(function(r){return (r.A+r.B)||0;}).concat([1]));
    var maxM=Math.max.apply(null,rows.map(function(r){return (CFG.reach?r.reach:r.lpv)||0;}).concat([1]));
    var head='<thead><tr><th>Dia</th><th>Gasto</th><th>'+midLabel+'</th><th>Leads</th><th>A</th><th>B</th><th>Qualif</th><th>%Qualif</th><th>CPL Qualif</th><th>CPM</th></tr></thead>';
    var body=rows.map(function(r){
      var qy=r.A+r.B, taxaQ=dv(qy,r.leads)*100, cplQ=qy>0?dv(r.spend,qy):null, cpm=dv(r.spend,r.impr)*1000, midv=CFG.reach?r.reach:r.lpv;
      return '<tr><td>'+fmtBR(r.date)+'</td>'
        +'<td class="num"><span class="heatcell" style="'+heatBg('227,73,72',r.spend/maxS)+'">'+money0(r.spend)+'</span></td>'
        +'<td class="num"><span class="heatcell" style="'+heatBg('59,130,246',midv/maxM)+'">'+intf(midv)+'</span></td>'
        +'<td class="num"><span class="heatcell" style="'+heatBg('148,163,184',r.leads/maxL)+'">'+intf(r.leads)+'</span></td>'
        +'<td class="num">'+(r.A?'<span class="pillA">'+r.A+'</span>':'·')+'</td>'
        +'<td class="num">'+(r.B?'<span class="pillB">'+r.B+'</span>':'·')+'</td>'
        +'<td class="num"><span class="heatcell" style="'+heatBg('59,91,219',qy/maxQ)+'">'+(qy||'·')+'</span></td>'
        +'<td class="num">'+(r.leads?'<span class="heatcell" style="'+heatBg('59,91,219',taxaQ/100)+'">'+pct(taxaQ)+'</span>':'—')+'</td>'
        +'<td class="num">'+(cplQ!=null?'<span class="cpl-pill '+cplClass(cplQ,60,150)+'">'+money0(cplQ)+'</span>':'—')+'</td>'
        +'<td class="num">'+money(cpm)+'</td></tr>';
    }).join('');
    if(!rows.length) body='<tr><td colspan="10" class="empty">Sem dados no período.</td></tr>';
    q('dailyTbl').innerHTML=head+'<tbody>'+body+'</tbody>';
  }

  /* ---------- OTIMIZAÇÃO (árvore) ---------- */
  function prettyNode(c){ return c==='SEM_RASTREIO' ? '— sem rastreio —' : c; }
  function newNode(name,full){ return {name:name,full:full,spend:0,impr:0,clicks:0,lpv:0,leads:0,A:0,B:0,C:0,D:0,E:0,kids:{}}; }
  function accum(n,r){ n.spend+=r.spend||0;n.impr+=r.impr||0;n.clicks+=r.clicks||0;n.lpv+=r.lpv||0;n.leads+=r.leads||0;n.A+=r.A||0;n.B+=r.B||0;n.C+=r.C||0;n.D+=r.D||0;n.E+=r.E||0; }
  function buildTree(rows){ var c={}; rows.forEach(function(r){
    var cn=c[r.campaign]||(c[r.campaign]=newNode(prettyNode(r.campaign),r.campaign)); accum(cn,r);
    var sn=cn.kids[r.adset]||(cn.kids[r.adset]=newNode(prettyNode(r.adset),r.adset)); accum(sn,r);
    var an=sn.kids[r.ad]||(sn.kids[r.ad]=newNode(prettyNode(r.ad),r.ad)); accum(an,r); }); return c; }
  function metricsCells(n){ var qy=n.A+n.B, taxaQ=dv(qy,n.leads)*100, cpl=n.leads>0?dv(n.spend,n.leads):null, cplQ=qy>0?dv(n.spend,qy):null,
        ctr=n.impr>0?dv(n.clicks,n.impr)*100:null, cpm=n.impr>0?dv(n.spend,n.impr)*1000:null, cpc=n.clicks>0?dv(n.spend,n.clicks):null;
    return '<td class="num">'+money0(n.spend)+'</td>'
      +'<td class="num">'+(n.impr?intf(n.impr):'·')+'</td>'
      +'<td class="num">'+(cpm!=null?money(cpm):'—')+'</td>'
      +'<td class="num">'+(n.clicks?intf(n.clicks):'·')+'</td>'
      +'<td class="num">'+(ctr!=null?pct(ctr):'—')+'</td>'
      +'<td class="num">'+(cpc!=null?money(cpc):'—')+'</td>'
      +'<td class="num">'+intf(n.leads)+'</td>'
      +'<td class="num">'+(cpl!=null?'<span class="cpl-pill '+cplClass(cpl,50,120)+'">'+money0(cpl)+'</span>':'—')+'</td>'
      +'<td class="num">'+(n.A?'<span class="pillA">'+n.A+'</span>':'·')+'</td>'
      +'<td class="num">'+(n.B?'<span class="pillB">'+n.B+'</span>':'·')+'</td>'
      +'<td class="num qcell">'+(qy||'·')+'</td>'
      +'<td class="num">'+(n.leads?pct(taxaQ):'—')+'</td>'
      +'<td class="num">'+(cplQ!=null?'<span class="cpl-pill '+cplClass(cplQ,60,150)+'">'+money0(cplQ)+'</span>':'—')+'</td>'; }
  function treeRow(n,lvl,tkey,hasKids){
    var caret=hasKids?'<span class="caret'+(treeExpanded[tkey]?' open':'')+'">▶</span>':'<span class="caret" style="opacity:.2">•</span>';
    return '<tr class="lvl'+lvl+(hasKids?' parent':'')+'" data-key="'+encodeURIComponent(tkey)+'">'
      +'<td><span class="name" title="'+esc(n.full||n.name)+'">'+caret+' '+esc(n.name)+'</span></td>'+metricsCells(n)+'</tr>';
  }
  function sortKids(obj){ return Object.keys(obj).sort(function(x,y){ return (obj[y].A+obj[y].B)-(obj[x].A+obj[x].B) || obj[y].spend-obj[x].spend; }); }
  function renderTree(rng){
    var rows=grain.filter(function(r){return inRange(r.date,rng);});
    var camps=buildTree(rows), order=sortKids(camps);
    if(!treeInited){ order.forEach(function(cK){ treeExpanded['c:'+cK]=true; }); treeInited=true; }
    var head='<thead><tr><th>Campanha › Conjunto › Anúncio</th><th>Gasto</th><th>Impr.</th><th>CPM</th><th>Cliques</th><th>CTR</th><th>CPC</th><th>Leads</th><th>CPL</th><th>A</th><th>B</th><th>Qualif</th><th>%Qualif</th><th>CPL Qualif</th></tr></thead>';
    var out=[];
    order.forEach(function(cK){ var c=camps[cK],cKey='c:'+cK,cHas=Object.keys(c.kids).length>0; out.push(treeRow(c,0,cKey,cHas));
      if(treeExpanded[cKey]){ sortKids(c.kids).forEach(function(sK){ var sN=c.kids[sK],sKey=cKey+'|s:'+sK,sHas=Object.keys(sN.kids).length>0; out.push(treeRow(sN,1,sKey,sHas));
        if(treeExpanded[sKey]){ sortKids(sN.kids).forEach(function(aK){ out.push(treeRow(sN.kids[aK],2,sKey+'|a:'+aK,false)); }); } }); } });
    if(!out.length) out.push('<tr><td colspan="14" class="empty">Sem dados no período.</td></tr>');
    q('treeTbl').innerHTML=head+'<tbody>'+out.join('')+'</tbody>';
    q('treeLegend').innerHTML='<span><span class="dot" style="background:var(--A)"></span>Leadscore A</span>'
      +'<span><span class="dot" style="background:var(--B)"></span>Leadscore B</span>'
      +'<span><span class="dot" style="background:#1f9c73"></span>CPL Qualif barato</span>'
      +'<span><span class="dot" style="background:#c23b52"></span>CPL Qualif caro</span>'
      +'<span style="color:var(--muted2)">ordenado por quem traz mais lead qualificado</span>';
    Array.prototype.forEach.call(q('treeTbl').querySelectorAll('tr.parent'),function(tr){
      tr.addEventListener('click',function(){ var k=decodeURIComponent(tr.getAttribute('data-key')); treeExpanded[k]=!treeExpanded[k]; renderTree(rangeFor(period)); }); });
  }

  /* ---------- LEADSCORE ---------- */
  function donut(frac,color,cv,cl,size){ size=size||150; var sw=14,r=(size-sw)/2,cx=size/2,c=2*Math.PI*r,off=c*(1-clamp(frac));
    return '<div class="gauge" style="width:'+size+'px;height:'+size+'px"><svg width="'+size+'" height="'+size+'" viewBox="0 0 '+size+' '+size+'">'
      +'<circle cx="'+cx+'" cy="'+cx+'" r="'+r+'" fill="none" style="stroke:var(--grid)" stroke-width="'+sw+'"/>'
      +'<circle cx="'+cx+'" cy="'+cx+'" r="'+r+'" fill="none" stroke="'+color+'" stroke-width="'+sw+'" stroke-linecap="round" stroke-dasharray="'+c+'" stroke-dashoffset="'+off+'" transform="rotate(-90 '+cx+' '+cx+')"/></svg>'
      +'<div class="gauge-num"><span class="g-val" style="color:'+color+'">'+cv+'</span><span class="g-lab" style="color:'+color+'">'+cl+'</span></div></div>'; }
  var TMETA = (fd.tiers && arr(fd.tiers).length) ? arr(fd.tiers) : arr(D.tiers);
  var SMETA = (fd.scoring && arr(fd.scoring).length) ? arr(fd.scoring) : arr(D.scoring);
  var PTITLES = (fd.profileTitles && arr(fd.profileTitles).length) ? arr(fd.profileTitles) : ['Cargo','Área de atuação','Conhecimento sobre conselho'];
  function renderScore(a){
    var qy=a.A+a.B, total=a.leads, qFrac=dv(qy,total);
    q('scoreGauge').innerHTML=donut(qFrac,'#10b981',total?pct(qFrac*100):'—','qualif A+B',150);
    var tiers=TMETA.map(function(t){ return [t.tier, t.label, a[t.tier]||0]; });
    var maxT=Math.max.apply(null,tiers.map(function(t){return t[2];}).concat([1]));
    q('scoreBars').innerHTML=tiers.map(function(t){ var w=t[2]>0?Math.max(4,t[2]/maxT*100):0;
      return '<div class="hl-row"><span class="hl-k"><b style="color:'+TC[t[0]]+'">'+t[0]+'</b> '+esc(t[1])+'</span><span class="hl-bar"><span style="width:'+w+'%;background:'+TC[t[0]]+'"></span></span><span class="hl-v">'+intf(t[2])+(total?' · '+pct(dv(t[2],total)*100):'')+'</span></div>'; }).join('');
    q('scoringRules').innerHTML=SMETA.map(function(s){
      if(s.tier){ return '<div class="rule"><span>'+esc(s.label)+'</span><span class="pts" style="background:'+TC[s.tier]+'22;color:'+TC[s.tier]+'">nota '+s.tier+'</span></div>'; }
      var pos=s.pts>=0; return '<div class="rule"><span>'+esc(s.label)+'</span><span class="pts '+(pos?'pos':'neg')+'">'+(pos?'+':'')+s.pts+'</span></div>'; }).join('');
    q('tierRules').innerHTML='<div class="tier-rules">'+TMETA.map(function(t){ var col=TC[t.tier];
      var rng = t.desc ? esc(t.desc) : ((t.tier==='A')?'4/4':(t.tier==='E')?'0/4':(t.min+'/4'));
      return '<div class="tier-chip"><div class="t" style="color:'+col+'">'+t.tier+'</div><div class="l">'+esc(t.label)+'</div><div class="r">'+rng+'</div></div>'; }).join('')+'</div>';
    // critérios (base completa) — esconde o card se o funil não usa os 4 critérios (ex.: FORM7)
    var crit=arr(fd.criteria), critCard=q('criteria').parentNode;
    if(critCard) critCard.style.display = crit.length ? '' : 'none';
    q('criteria').innerHTML=crit.map(function(cr){ var w=Math.max(3,cr.pct);
      return '<div class="crit"><div class="crit-top"><span class="cl">'+esc(cr.label)+'<small>'+esc(cr.hint)+'</small></span><span class="cn">'+intf(cr.n)+' <small>('+pct(cr.pct)+')</small></span></div><div class="crit-track"><span style="width:'+w+'%"></span></div></div>'; }).join('');
    q('qualifBreak').innerHTML=qbBlock(PTITLES[0],arr(fd.qualifCargo))+qbBlock(PTITLES[1],arr(fd.qualifArea))+qbBlock(PTITLES[2],arr(fd.qualifNivel));
    renderAdRank(rangeFor(period));
  }
  function qbBlock(title,list){ var max=Math.max.apply(null,list.map(function(x){return x.n;}).concat([1]));
    var bars=list.length?list.map(function(x){ var lab=prettify(x.label); return '<div class="qbar"><div class="qbar-top"><span class="l" title="'+esc(lab)+'">'+esc(lab)+'</span><span class="n">'+x.n+'</span></div><div class="qbar-track"><span style="width:'+Math.max(6,x.n/max*100)+'%"></span></div></div>'; }).join(''):'<div class="empty">Sem qualificados ainda.</div>';
    return '<div><div class="qb-h">'+title+'</div>'+bars+'</div>'; }
  function renderAdRank(rng){
    var rows=grain.filter(function(r){return inRange(r.date,rng)&&r.ad!=='SEM_RASTREIO';}), ads={};
    rows.forEach(function(r){ var k=r.ad+'##'+r.campaign; var n=ads[k]||(ads[k]={ad:prettyNode(r.ad),camp:r.campaign,spend:0,leads:0,A:0,B:0}); n.spend+=r.spend||0;n.leads+=r.leads||0;n.A+=r.A||0;n.B+=r.B||0; });
    var list=Object.keys(ads).map(function(k){return ads[k];}).filter(function(n){return n.leads>0;}).sort(function(x,y){return (y.A+y.B)-(x.A+x.B)||y.A-x.A;});
    var head='<thead><tr><th>Anúncio</th><th>Campanha</th><th>Gasto</th><th>Leads</th><th>A</th><th>B</th><th>Qualif</th><th>CPL Qualif</th></tr></thead>';
    var body=list.map(function(n){ var qy=n.A+n.B, cplQ=qy>0?dv(n.spend,qy):null;
      return '<tr><td>'+esc(n.ad)+'</td><td style="color:var(--muted)"><span class="name" title="'+esc(n.camp)+'">'+esc(n.camp)+'</span></td>'
        +'<td class="num">'+money0(n.spend)+'</td><td class="num">'+intf(n.leads)+'</td>'
        +'<td class="num">'+(n.A?'<span class="pillA">'+n.A+'</span>':'·')+'</td><td class="num">'+(n.B?'<span class="pillB">'+n.B+'</span>':'·')+'</td>'
        +'<td class="num qcell">'+(qy||'·')+'</td><td class="num">'+(cplQ!=null?'<span class="cpl-pill '+cplClass(cplQ,60,150)+'">'+money0(cplQ)+'</span>':'—')+'</td></tr>'; }).join('');
    if(!list.length) body='<tr><td colspan="8" class="empty">Nenhum lead rastreado no período.</td></tr>';
    q('adRankTbl').innerHTML=head+'<tbody>'+body+'</tbody>';
  }

  /* ---------- CHROME (período + subnav) ---------- */
  function periodsHTML(){
    return PRESETS.map(function(p){return '<button data-k="'+p.k+'" class="pbtn">'+p.label+'</button>';}).join('')
      + '<span class="daterange" id="'+key+'-daterange"><span class="dr-l">De</span> <input type="date" id="'+key+'-dtDe" min="'+minDate+'" max="'+maxDate+'"> <span class="dr-l">até</span> <input type="date" id="'+key+'-dtAte" min="'+minDate+'" max="'+maxDate+'"></span>';
  }
  function syncPeriodUI(){
    var rng=rangeFor(period);
    Array.prototype.forEach.call(q('periods').querySelectorAll('.pbtn'),function(b){ b.classList.toggle('on', period===b.getAttribute('data-k')); });
    var drEl=q('daterange'); if(drEl) drEl.classList.toggle('on', period==='custom');
    var de=q('dtDe'), ate=q('dtAte'); if(de&&ate){ de.value=rng[0]; ate.value=rng[1]; }
  }
  function renderAll(){ var rng=rangeFor(period), a=aggDaily(rng), p=aggDaily(prevRange(rng)), days=daysInRange(rng);
    renderKpiCol(a,p); renderChartLeads(days); renderChartInvest(days); renderDaily(rng); renderTree(rng); renderScore(a); }
  function activateSub(id){ if(id!=='traf'&&id!=='score')id='traf'; sub=id;
    Array.prototype.forEach.call(q('subnav').querySelectorAll('button'),function(b){ b.classList.toggle('on', b.getAttribute('data-s')===id); });
    q('traf').classList.toggle('hidden', id!=='traf'); q('score').classList.toggle('hidden', id!=='score'); }
  this.showSub = activateSub;

  function coverageHTML(){
    if(!daily.length && !grain.length) return '<b>Sem dados.</b> Rode o build.ps1 para gerar o data.js.';
    return 'Leads: <b>'+fmtBR(fd.leadDateMin||'')+' → '+fmtBR(fd.leadDateMax||'')+'</b> · Tráfego/gasto: <b>'+fmtBR(minDate)+' → '+fmtBR(maxDate)+'</b>'
      +' · '+intf(fd.totals.leads)+' leads · '+intf(fd.totals.A+fd.totals.B)+' qualificados (A+B) · '+intf(fd.totals.attributed)+' rastreados'
      + (CFG.reach?' · atribuição direta pelo form nativo do Meta':' · atribuição por UTM da landing page');
  }
  function skeleton(){
    return '<div class="coverage" id="'+key+'-coverage"></div>'
      +'<div class="subhead"><div class="subnav" id="'+key+'-subnav"><button data-s="traf" class="on">Visão de Tráfego</button><button data-s="score">Leadscore A–E</button></div>'
      +'<div class="periods" id="'+key+'-periods"></div></div>'
      +'<div class="panel-sub" id="'+key+'-traf">'
        +'<div class="funil-grid"><div class="kpi-col" id="'+key+'-kpiCol"></div>'
        +'<div class="chart-col">'
          +'<div class="card"><div class="card-h">Leads x Qualificados por dia <span class="hint">qualificado = Leadscore A+B</span></div><div id="'+key+'-chartLeads"></div></div>'
          +'<div class="card"><div class="card-h">Investimento x CPL Qualificado por dia <span class="hint">barras = gasto · linha = CPL A+B</span></div><div id="'+key+'-chartInvest"></div></div>'
        +'</div></div>'
        +'<div class="card"><div class="card-h">Visão diária <span class="hint">mais recente no topo · cor mais forte = maior no período · CPL Qualif verde (bom) → vermelho (caro)</span></div><div class="table-scroll"><table class="tbl" id="'+key+'-dailyTbl"></table></div></div>'
        +'<div class="card"><div class="card-h">Otimização — Campanha › Conjunto › Anúncio <span class="hint">clique p/ abrir os níveis · veja de onde vêm os Leadscore A e B</span></div><div class="tree-legend" id="'+key+'-treeLegend"></div><div class="table-scroll"><table class="tbl tree" id="'+key+'-treeTbl"></table></div></div>'
      +'</div>'
      +'<div class="panel-sub hidden" id="'+key+'-score">'
        +'<div class="row-2">'
          +'<div class="card"><div class="card-h">Distribuição por Leadscore <span class="hint">no período</span></div><div class="score-body"><div id="'+key+'-scoreGauge"></div><div id="'+key+'-scoreBars" style="flex:1"></div></div></div>'
          +'<div class="card"><div class="card-h">Como o Leadscore é calculado <span class="hint">'+(fd.scoreSource==='invest'?'nota vem da resposta sobre o investimento':'+1 por critério · 4 perguntas')+'</span></div><div id="'+key+'-scoringRules"></div><div id="'+key+'-tierRules"></div></div>'
        +'</div>'
        +'<div class="card"><div class="card-h">Critérios de qualificação <span class="hint">quantos leads atendem cada pergunta · base completa</span></div><div id="'+key+'-criteria"></div></div>'
        +'<div class="card"><div class="card-h">Quem são os Qualificados (A + B) <span class="hint">perfil dos leads quentes/mornos · base completa</span></div><div class="row-3" id="'+key+'-qualifBreak"></div></div>'
        +'<div class="card"><div class="card-h">Ranking de anúncios por Qualificados (A + B) <span class="hint">onde investir p/ trazer mais lead bom</span></div><div class="table-scroll"><table class="tbl" id="'+key+'-adRankTbl"></table></div></div>'
      +'</div>';
  }

  this.mount = function(){
    document.getElementById('tab-'+key).innerHTML = skeleton();
    q('coverage').innerHTML = coverageHTML();
    q('periods').innerHTML = periodsHTML();
    Array.prototype.forEach.call(q('periods').querySelectorAll('.pbtn'),function(b){
      b.addEventListener('click',function(){ period=b.getAttribute('data-k'); customRange=null; syncPeriodUI(); renderAll(); }); });
    var de=q('dtDe'), ate=q('dtAte');
    function onDate(){ var s=de.value,e=ate.value; if(!s||!e)return; if(s>e){var t=s;s=e;e=t;} if(s<minDate)s=minDate; if(e>maxDate)e=maxDate; customRange=[s,e]; period='custom'; syncPeriodUI(); renderAll(); }
    de.addEventListener('change',onDate); ate.addEventListener('change',onDate);
    Array.prototype.forEach.call(q('subnav').querySelectorAll('button'),function(b){ b.addEventListener('click',function(){ activateSub(b.getAttribute('data-s')); }); });
    syncPeriodUI(); renderAll();
  };
}

/* =====================================================================
   ABA MTR — captação por UTM, SEM leadscore. Só tráfego + Perfil do Lead.
   ===================================================================== */
function mountMtr(){
  var fd=D.mtr||{};
  var daily=arr(fd.daily), grain=arr(fd.grain);
  var allDates=daily.map(function(d){return d.date;}).filter(isDate).sort();
  var maxDate=fd.dateMax||allDates[allDates.length-1]||'';
  var minDate=fd.dateMin||allDates[0]||'';
  var leadMin=fd.leadDateMin||minDate, leadMax=fd.leadDateMax||maxDate;
  var period='tudo', customRange=null, treeExpanded={}, treeInited=false;
  function q(id){ return document.getElementById('mtr-'+id); }
  function rangeFor(k){
    if(k==='custom'&&customRange) return customRange;
    if(k==='hoje') return [maxDate,maxDate];
    if(k==='ontem'){ var y=addDays(maxDate,-1); return [y,y]; }
    if(k==='7d') return [addDays(maxDate,-6),maxDate];
    if(k==='30d') return [addDays(maxDate,-29),maxDate];
    if(k==='leads') return [leadMin,leadMax];
    return [minDate,maxDate];
  }
  function prevRange(rng){ var len=daysBetween(rng[0],rng[1])+1; var pe=addDays(rng[0],-1); return [addDays(pe,-(len-1)),pe]; }
  var METS=['spend','impr','reach','clicks','leads'];
  function aggDaily(rng){ var o={}; METS.forEach(function(k){o[k]=0;});
    daily.forEach(function(d){ if(!inRange(d.date,rng))return; METS.forEach(function(k){o[k]+=(d[k]||0);}); }); return o; }
  function daysInRange(rng){ return daily.filter(function(d){return isDate(d.date)&&inRange(d.date,rng);}).sort(function(a,b){return a.date.localeCompare(b.date);}); }
  function getMeta(){ var v=parseFloat(localStorage.getItem('sala_mtr_meta')); return (isFinite(v)&&v>0)?v:5000; }
  function setMeta(v){ localStorage.setItem('sala_mtr_meta', v); }

  /* ---- KPIs ---- */
  function subRow(l,v,tr){ return '<div class="sub-row"><span class="s-l">'+l+'</span><span class="s-v">'+v+(tr||'')+'</span></div>'; }
  function kpiCard(hl,label,val,subs){ return '<div class="kpi-card'+(hl?' hl':'')+'"><div class="kpi-main"><div class="m-lab">'+label+'</div><div class="m-val">'+val+'</div></div><div class="kpi-sub">'+subs+'</div></div>'; }
  function renderKpiCol(a,p){
    var meta=getMeta(), goal=meta>0?a.spend/meta*100:0;
    var hero='<div class="kpi-hero"><div class="h-top"><div><div class="h-lab">Investimento com imposto</div>'
      +'<div class="h-val">'+money(a.spend)+'</div></div>'
      +'<div class="meta-inp">Meta R$ <input id="mtr-metaInp" type="number" min="0" step="500" value="'+meta+'"></div></div>'
      +'<div class="goal-wrap"><div class="goal-track"><span style="width:'+Math.min(100,goal).toFixed(1)+'%"></span></div>'
      +'<div class="goal-meta"><span class="goal-pct">'+pct(goal)+' da meta</span><span>Meta '+money0(meta)+'</span></div></div></div>';
    var cards='';
    cards+=kpiCard(false,'Impressões',intf(a.impr),
      subRow('CPM',money(dv(a.spend,a.impr)*1000),trendHTML(dv(a.spend,a.impr)*1000,dv(p.spend,p.impr)*1000,false))
      +subRow('CTR',pct(dv(a.clicks,a.impr)*100),trendHTML(dv(a.clicks,a.impr),dv(p.clicks,p.impr),true)));
    cards+=kpiCard(false,'Alcance',intf(a.reach),
      subRow('Frequência',nf1.format(dv(a.impr,a.reach))+'x','')
      +subRow('Custo/mil alcance',money(dv(a.spend,a.reach)*1000),trendHTML(dv(a.spend,a.reach)*1000,dv(p.spend,p.reach)*1000,false)));
    cards+=kpiCard(false,'Cliques no link',intf(a.clicks),
      subRow('CPC',money(dv(a.spend,a.clicks)),trendHTML(dv(a.spend,a.clicks),dv(p.spend,p.clicks),false))
      +subRow('CR clique→Lead',pct(dv(a.leads,a.clicks)*100),trendHTML(dv(a.leads,a.clicks),dv(p.leads,p.clicks),true)));
    cards+=kpiCard(true,'Leads',intf(a.leads),
      subRow('CPL',a.leads?money(dv(a.spend,a.leads)):'—',trendHTML(dv(a.spend,a.leads),dv(p.spend,p.leads),false))
      +subRow('Rastreados','<small>'+intf(fd.totals?fd.totals.attributed:0)+' vinculados</small>','')
      +subRow('Conv. clique→Lead',pct(dv(a.leads,a.clicks)*100),''));
    q('kpiCol').innerHTML=hero+cards;
    var mi=q('metaInp'); if(mi){ mi.addEventListener('change',function(){ var v=parseFloat(mi.value); if(isFinite(v)&&v>0){ setMeta(v); renderKpiCol(a,p);} }); }
  }

  /* ---- charts ---- */
  function tipLeads(d){ return '<div class="tt-d">'+fmtBR(d.date)+'</div>'
    +'<div class="tt-r"><span style="color:var(--teal)">Leads</span><b>'+intf(d.leads)+'</b></div>'
    +'<div class="tt-r"><span style="color:var(--gold2)">Investimento</span><b>'+money0(d.spend)+'</b></div>'
    +'<div class="tt-sub">CPL '+(d.leads>0?money(dv(d.spend,d.leads)):'—')+' · Alcance '+intf(d.reach)+' · Cliques '+intf(d.clicks)+'</div>'; }
  function tipInvest(d){ return '<div class="tt-d">'+fmtBR(d.date)+'</div>'
    +'<div class="tt-r"><span style="color:var(--gold2)">Investimento</span><b>'+money0(d.spend)+'</b></div>'
    +'<div class="tt-r"><span style="color:#E8A400">CPL</span><b>'+(d.leads>0?money(dv(d.spend,d.leads)):'—')+'</b></div>'
    +'<div class="tt-sub">Leads '+intf(d.leads)+' · CPM '+money(dv(d.spend,d.impr)*1000)+'</div>'; }
  function renderChartLeads(days){
    var W=600,H=210,pl=30,pr=10,pt=12,pb=22,pw=W-pl-pr,ph=H-pt-pb,base=pt+ph;
    var maxV=Math.max.apply(null,days.map(function(d){return d.leads||0;}).concat([1]));
    var n=days.length||1,gw=pw/n,bw=Math.max(2,Math.min(15,gw*0.5));
    var s='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid meet"><defs><linearGradient id="mtrg1" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#3B5BDB"/><stop offset="1" stop-color="#8AA0F0"/></linearGradient></defs>';
    [0,0.5,1].forEach(function(f){ var y=pt+ph*(1-f); s+='<line x1="'+pl+'" y1="'+y+'" x2="'+(W-pr)+'" y2="'+y+'" style="stroke:var(--grid)" stroke-dasharray="2 3"/>'; s+='<text x="'+(pl-4)+'" y="'+(y+3)+'" text-anchor="end" style="fill:var(--muted)" font-size="9">'+Math.round(maxV*f)+'</text>'; });
    days.forEach(function(d,i){ var xc=pl+gw*i+gw/2, vh=ph*dv(d.leads,maxV);
      if(d.leads>0) s+='<rect x="'+(xc-bw/2).toFixed(1)+'" y="'+(base-vh).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+vh.toFixed(1)+'" rx="1.5" fill="url(#mtrg1)"/>'; });
    xticksM(days).forEach(function(i){ var xc=pl+gw*i+gw/2; s+='<text x="'+xc.toFixed(1)+'" y="'+(H-6)+'" text-anchor="middle" style="fill:var(--muted)" font-size="9">'+fmtBR(days[i].date)+'</text>'; });
    s+=hitRectsM(days,pl,gw,pt,ph)+'</svg>';
    q('chartLeads').innerHTML='<div class="chart">'+s+'</div><div class="chart-legend"><span><span class="dot" style="background:var(--teal)"></span>Leads por dia</span></div>';
    bindHitsM(q('chartLeads'),days,tipLeads);
  }
  function renderChartInvest(days){
    var W=600,H=210,pl=34,pr=38,pt=12,pb=22,pw=W-pl-pr,ph=H-pt-pb,base=pt+ph;
    var maxS=Math.max.apply(null,days.map(function(d){return d.spend||0;}).concat([1]));
    var cpls=days.map(function(d){ return d.leads>0?dv(d.spend,d.leads):null; });
    var maxC=Math.max.apply(null,cpls.filter(function(x){return x!=null;}).concat([1]));
    var n=days.length||1,gw=pw/n,bw=Math.max(2,Math.min(15,gw*0.55));
    var s='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid meet">';
    [0,0.5,1].forEach(function(f){ var y=pt+ph*(1-f); s+='<line x1="'+pl+'" y1="'+y+'" x2="'+(W-pr)+'" y2="'+y+'" style="stroke:var(--grid)" stroke-dasharray="2 3"/>';
      s+='<text x="'+(pl-4)+'" y="'+(y+3)+'" text-anchor="end" style="fill:var(--muted)" font-size="9">'+Math.round(maxS*f)+'</text>';
      s+='<text x="'+(W-pr+4)+'" y="'+(y+3)+'" text-anchor="start" fill="#E8A400" font-size="9">'+Math.round(maxC*f)+'</text>'; });
    days.forEach(function(d,i){ var xc=pl+gw*i+gw/2, sh=ph*dv(d.spend,maxS);
      if(d.spend>0) s+='<rect x="'+(xc-bw/2).toFixed(1)+'" y="'+(base-sh).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+sh.toFixed(1)+'" rx="1.5" fill="rgba(227,73,72,.38)"/>'; });
    var pts=[]; days.forEach(function(d,i){ if(cpls[i]!=null){ var xc=pl+gw*i+gw/2, y=base-ph*dv(cpls[i],maxC); pts.push([xc,y]); } });
    if(pts.length>1){ var dpath='M'+pts.map(function(pp){return pp[0].toFixed(1)+' '+pp[1].toFixed(1);}).join(' L'); s+='<path d="'+dpath+'" fill="none" stroke="#E8A400" stroke-width="2"/>'; }
    pts.forEach(function(pp){ s+='<circle cx="'+pp[0].toFixed(1)+'" cy="'+pp[1].toFixed(1)+'" r="2.6" fill="#E8A400"/>'; });
    xticksM(days).forEach(function(i){ var xc=pl+gw*i+gw/2; s+='<text x="'+xc.toFixed(1)+'" y="'+(H-6)+'" text-anchor="middle" style="fill:var(--muted)" font-size="9">'+fmtBR(days[i].date)+'</text>'; });
    s+=hitRectsM(days,pl,gw,pt,ph)+'</svg>';
    q('chartInvest').innerHTML='<div class="chart">'+s+'</div><div class="chart-legend"><span><span class="dot" style="background:rgba(227,73,72,.6)"></span>Investimento</span><span><span class="ln" style="background:#E8A400"></span>CPL</span></div>';
    bindHitsM(q('chartInvest'),days,tipInvest);
  }

  /* ---- daily ---- */
  function renderDaily(rng){
    var rows=daysInRange(rng).slice().sort(function(a,b){return b.date.localeCompare(a.date);});
    var maxS=Math.max.apply(null,rows.map(function(r){return r.spend||0;}).concat([1]));
    var maxL=Math.max.apply(null,rows.map(function(r){return r.leads||0;}).concat([1]));
    var head='<thead><tr><th>Dia</th><th>Gasto</th><th>Alcance</th><th>Cliques</th><th>Leads</th><th>CPL</th><th>CTR</th><th>CPM</th></tr></thead>';
    var body=rows.map(function(r){ var cpl=r.leads>0?dv(r.spend,r.leads):null, ctr=dv(r.clicks,r.impr)*100, cpm=dv(r.spend,r.impr)*1000;
      return '<tr><td>'+fmtBR(r.date)+'</td>'
        +'<td class="num"><span class="heatcell" style="'+heatBg('227,73,72',r.spend/maxS)+'">'+money0(r.spend)+'</span></td>'
        +'<td class="num">'+intf(r.reach)+'</td><td class="num">'+intf(r.clicks)+'</td>'
        +'<td class="num"><span class="heatcell" style="'+heatBg('59,91,219',r.leads/maxL)+'">'+(r.leads||'·')+'</span></td>'
        +'<td class="num">'+(cpl!=null?'<span class="cpl-pill '+cplClass(cpl,120,300)+'">'+money0(cpl)+'</span>':'—')+'</td>'
        +'<td class="num">'+pct(ctr)+'</td><td class="num">'+money(cpm)+'</td></tr>';
    }).join('');
    if(!rows.length) body='<tr><td colspan="8" class="empty">Sem dados no período.</td></tr>';
    q('dailyTbl').innerHTML=head+'<tbody>'+body+'</tbody>';
  }

  /* ---- otimização (árvore) ---- */
  function prettyNode(c){ return c==='SEM_RASTREIO'?'— sem rastreio —':c; }
  function newNode(name,full){ return {name:name,full:full,spend:0,impr:0,clicks:0,leads:0,kids:{}}; }
  function accum(n,r){ n.spend+=r.spend||0;n.impr+=r.impr||0;n.clicks+=r.clicks||0;n.leads+=r.leads||0; }
  function buildTree(rows){ var c={}; rows.forEach(function(r){
    var cn=c[r.campaign]||(c[r.campaign]=newNode(prettyNode(r.campaign),r.campaign)); accum(cn,r);
    var sn=cn.kids[r.adset]||(cn.kids[r.adset]=newNode(prettyNode(r.adset),r.adset)); accum(sn,r);
    var an=sn.kids[r.ad]||(sn.kids[r.ad]=newNode(prettyNode(r.ad),r.ad)); accum(an,r); }); return c; }
  function metricsCells(n){ var cpl=n.leads>0?dv(n.spend,n.leads):null,
        ctr=n.impr>0?dv(n.clicks,n.impr)*100:null, cpm=n.impr>0?dv(n.spend,n.impr)*1000:null, cpc=n.clicks>0?dv(n.spend,n.clicks):null;
    return '<td class="num">'+money0(n.spend)+'</td>'
      +'<td class="num">'+(n.impr?intf(n.impr):'·')+'</td>'
      +'<td class="num">'+(cpm!=null?money(cpm):'—')+'</td>'
      +'<td class="num">'+(n.clicks?intf(n.clicks):'·')+'</td>'
      +'<td class="num">'+(ctr!=null?pct(ctr):'—')+'</td>'
      +'<td class="num">'+(cpc!=null?money(cpc):'—')+'</td>'
      +'<td class="num qcell">'+(n.leads||'·')+'</td>'
      +'<td class="num">'+(cpl!=null?'<span class="cpl-pill '+cplClass(cpl,120,300)+'">'+money0(cpl)+'</span>':'—')+'</td>'; }
  function treeRow(n,lvl,tkey,hasKids){ var caret=hasKids?'<span class="caret'+(treeExpanded[tkey]?' open':'')+'">▶</span>':'<span class="caret" style="opacity:.2">•</span>';
    return '<tr class="lvl'+lvl+(hasKids?' parent':'')+'" data-key="'+encodeURIComponent(tkey)+'"><td><span class="name" title="'+esc(n.full||n.name)+'">'+caret+' '+esc(n.name)+'</span></td>'+metricsCells(n)+'</tr>'; }
  function sortKids(obj){ return Object.keys(obj).sort(function(x,y){ return (obj[y].leads-obj[x].leads) || obj[y].spend-obj[x].spend; }); }
  function renderTree(rng){
    // inserções manuais (date='sem-data') só aparecem no "Tudo"; recortes de data mostram só o que tem data
    var rows=grain.filter(function(r){ return r.date==='sem-data' ? (period==='tudo') : inRange(r.date,rng); });
    var camps=buildTree(rows), order=sortKids(camps);
    if(!treeInited){ order.forEach(function(cK){ treeExpanded['c:'+cK]=true; }); treeInited=true; }
    var head='<thead><tr><th>Campanha › Conjunto › Anúncio</th><th>Gasto</th><th>Impr.</th><th>CPM</th><th>Cliques</th><th>CTR</th><th>CPC</th><th>Leads</th><th>CPL</th></tr></thead>';
    var out=[];
    order.forEach(function(cK){ var c=camps[cK],cKey='c:'+cK,cHas=Object.keys(c.kids).length>0; out.push(treeRow(c,0,cKey,cHas));
      if(treeExpanded[cKey]){ sortKids(c.kids).forEach(function(sK){ var sN=c.kids[sK],sKey=cKey+'|s:'+sK,sHas=Object.keys(sN.kids).length>0; out.push(treeRow(sN,1,sKey,sHas));
        if(treeExpanded[sKey]){ sortKids(sN.kids).forEach(function(aK){ out.push(treeRow(sN.kids[aK],2,sKey+'|a:'+aK,false)); }); } }); } });
    if(!out.length) out.push('<tr><td colspan="9" class="empty">Sem dados no período.</td></tr>');
    q('treeTbl').innerHTML=head+'<tbody>'+out.join('')+'</tbody>';
    q('treeLegend').innerHTML='<span><span class="dot" style="background:var(--teal)"></span>Leads</span>'
      +'<span><span class="dot" style="background:#10b981"></span>CPL barato</span>'
      +'<span><span class="dot" style="background:#ef4444"></span>CPL caro</span>'
      +'<span style="color:var(--muted2)">ordenado por quem traz mais lead</span>';
    Array.prototype.forEach.call(q('treeTbl').querySelectorAll('tr.parent'),function(tr){
      tr.addEventListener('click',function(){ var k=decodeURIComponent(tr.getAttribute('data-key')); treeExpanded[k]=!treeExpanded[k]; renderTree(rangeFor(period)); }); });
  }

  /* ---- Perfil do lead (base completa) ---- */
  function renderProfile(){
    var blocks=arr(fd.profile);
    if(!blocks.length){ q('perfil').innerHTML='<div class="card"><div class="empty">Sem respostas de perfil ainda.</div></div>'; return; }
    var totalAns=fd.totals?fd.totals.leads:0;
    function barBlock(blk){ var list=arr(blk.items), max=Math.max.apply(null,list.map(function(x){return x.n;}).concat([1]));
      var bars=list.length?list.map(function(x){ var lab=prettify(x.label); return '<div class="qbar"><div class="qbar-top"><span class="l" title="'+esc(lab)+'">'+esc(lab)+'</span><span class="n">'+x.n+'</span></div><div class="qbar-track"><span style="width:'+Math.max(6,x.n/max*100)+'%"></span></div></div>'; }).join(''):'<div class="empty">Sem respostas.</div>';
      return '<div><div class="qb-h">'+esc(blk.title)+'</div>'+bars+'</div>'; }
    function textBlock(blk){ var list=arr(blk.items);
      var items=list.length?list.map(function(x){ return '<div class="ans"><span class="ans-t">'+esc(x.label)+'</span>'+(x.n>1?'<span class="ans-n">'+x.n+'×</span>':'')+'</div>'; }).join(''):'<div class="empty">Sem respostas.</div>';
      return '<div class="card"><div class="card-h">'+esc(blk.title)+' <span class="hint">resposta aberta · '+list.length+' distinta(s)</span></div><div class="ans-list">'+items+'</div></div>'; }
    var bars=[], texts=[];
    blocks.forEach(function(blk){ if(/problema|desafio/i.test(blk.title||'')) texts.push(blk); else bars.push(blk); });
    var html='<div class="card"><div class="card-h">Perfil dos leads <span class="hint">respostas de cada pergunta · base completa · '+intf(totalAns)+' leads</span></div><div class="row-2">'+bars.map(barBlock).join('')+'</div></div>';
    html+=texts.map(textBlock).join('');
    q('perfil').innerHTML=html;
  }

  /* ---- período + subnav + mount ---- */
  function periodsHTML(){ return PRESETS.map(function(p){return '<button data-k="'+p.k+'" class="pbtn">'+p.label+'</button>';}).join('')
    +'<span class="daterange" id="mtr-daterange"><span class="dr-l">De</span> <input type="date" id="mtr-dtDe" min="'+minDate+'" max="'+maxDate+'"> <span class="dr-l">até</span> <input type="date" id="mtr-dtAte" min="'+minDate+'" max="'+maxDate+'"></span>'; }
  function syncPeriodUI(){ var rng=rangeFor(period);
    Array.prototype.forEach.call(q('periods').querySelectorAll('.pbtn'),function(b){ b.classList.toggle('on', period===b.getAttribute('data-k')); });
    var dr=q('daterange'); if(dr) dr.classList.toggle('on', period==='custom');
    var de=q('dtDe'), ate=q('dtAte'); if(de&&ate){ de.value=rng[0]; ate.value=rng[1]; } }
  // no "Tudo" o KPI usa os TOTAIS (inclui as inserções manuais sem-data); recortes usam só o daily (com data)
  function totAgg(){ var t=fd.totals||{}; return {spend:t.spend||0,impr:t.impr||0,reach:t.reach||0,clicks:t.clicks||0,leads:t.leads||0}; }
  function draw(){ var rng=rangeFor(period), a=(period==='tudo')?totAgg():aggDaily(rng), p=aggDaily(prevRange(rng)), days=daysInRange(rng);
    renderKpiCol(a,p); renderChartLeads(days); renderChartInvest(days); renderDaily(rng); renderTree(rng); }
  function activateSub(id){ if(id!=='traf'&&id!=='perfil')id='traf';
    Array.prototype.forEach.call(q('subnav').querySelectorAll('button'),function(b){ b.classList.toggle('on', b.getAttribute('data-s')===id); });
    q('traf').classList.toggle('hidden', id!=='traf'); q('perfil').classList.toggle('hidden', id!=='perfil'); }
  this.showSub = activateSub;

  document.getElementById('tab-mtr').innerHTML=
    '<div class="coverage">Captação <b>MTR</b> · atribuição por <b>UTM</b> · sem leadscore (só perfil do lead) · imposto ×1,1385 incluso · Leads '+fmtBR(leadMin)+' → '+fmtBR(leadMax)+' · Tráfego/gasto '+fmtBR(minDate)+' → '+fmtBR(maxDate)+'</div>'
    +'<div class="subhead"><div class="subnav" id="mtr-subnav"><button data-s="traf" class="on">Visão de Tráfego</button><button data-s="perfil">Perfil do Lead</button></div><div class="periods" id="mtr-periods"></div></div>'
    +'<div class="panel-sub" id="mtr-traf">'
      +'<div class="funil-grid"><div class="kpi-col" id="mtr-kpiCol"></div>'
      +'<div class="chart-col">'
        +'<div class="card"><div class="card-h">Leads por dia <span class="hint">captação por dia</span></div><div id="mtr-chartLeads"></div></div>'
        +'<div class="card"><div class="card-h">Investimento x CPL por dia <span class="hint">barras = gasto · linha = custo por lead</span></div><div id="mtr-chartInvest"></div></div>'
      +'</div></div>'
      +'<div class="card"><div class="card-h">Visão diária <span class="hint">mais recente no topo · cor mais forte = maior no período · CPL verde (bom) → vermelho (caro)</span></div><div class="table-scroll"><table class="tbl" id="mtr-dailyTbl"></table></div></div>'
      +'<div class="card"><div class="card-h">Otimização — Campanha › Conjunto › Anúncio <span class="hint">clique p/ abrir os níveis · veja de onde vêm os leads</span></div><div class="tree-legend" id="mtr-treeLegend"></div><div class="table-scroll"><table class="tbl tree" id="mtr-treeTbl"></table></div></div>'
    +'</div>'
    +'<div class="panel-sub hidden" id="mtr-perfil"></div>';

  q('periods').innerHTML=periodsHTML();
  Array.prototype.forEach.call(q('periods').querySelectorAll('.pbtn'),function(b){ b.addEventListener('click',function(){ period=b.getAttribute('data-k'); customRange=null; syncPeriodUI(); draw(); }); });
  var de=q('dtDe'), ate=q('dtAte');
  function onDate(){ var s=de.value,e=ate.value; if(!s||!e)return; if(s>e){var t=s;s=e;e=t;} if(s<minDate)s=minDate; if(e>maxDate)e=maxDate; customRange=[s,e]; period='custom'; syncPeriodUI(); draw(); }
  de.addEventListener('change',onDate); ate.addEventListener('change',onDate);
  Array.prototype.forEach.call(q('subnav').querySelectorAll('button'),function(b){ b.addEventListener('click',function(){ activateSub(b.getAttribute('data-s')); }); });
  renderProfile(); syncPeriodUI(); draw();
}

/* =====================================================================
   ABA IMERSÃO — funil de VENDAS (só queries, sem cruzamento). Métrica = compras.
   ===================================================================== */
function mountImersao(){
  var fd=D.imersao||{};
  var daily=arr(fd.daily), grain=arr(fd.grain);
  var allDates=daily.map(function(d){return d.date;}).filter(isDate).sort();
  var maxDate=fd.dateMax||allDates[allDates.length-1]||'';
  var minDate=fd.dateMin||allDates[0]||'';
  var period='tudo', customRange=null, treeExpanded={}, treeInited=false;
  function q(id){ return document.getElementById('imr-'+id); }
  function rangeFor(k){
    if(k==='custom'&&customRange) return customRange;
    if(k==='hoje') return [maxDate,maxDate];
    if(k==='ontem'){ var y=addDays(maxDate,-1); return [y,y]; }
    if(k==='7d') return [addDays(maxDate,-6),maxDate];
    if(k==='30d') return [addDays(maxDate,-29),maxDate];
    if(k==='tudo') return [minDate,maxDate];
    return [minDate,maxDate];
  }
  function prevRange(rng){ var len=daysBetween(rng[0],rng[1])+1; var pe=addDays(rng[0],-1); return [addDays(pe,-(len-1)),pe]; }
  var METS=['spend','impr','clicks','lpv','v3','purchases','revenue'];
  function aggDaily(rng){ var o={}; METS.forEach(function(k){o[k]=0;});
    daily.forEach(function(d){ if(!inRange(d.date,rng))return; METS.forEach(function(k){o[k]+=(d[k]||0);}); }); return o; }
  function daysInRange(rng){ return daily.filter(function(d){return isDate(d.date)&&inRange(d.date,rng);}).sort(function(a,b){return a.date.localeCompare(b.date);}); }
  function getMeta(){ var v=parseFloat(localStorage.getItem('sala_imr_meta')); return (isFinite(v)&&v>0)?v:5000; }
  function setMeta(v){ localStorage.setItem('sala_imr_meta', v); }
  function cpaClass(v){ if(v==null||!isFinite(v)||v<=0) return 'cpl-n'; if(v<=400) return 'cpl-g'; if(v<=800) return 'cpl-a'; return 'cpl-r'; }

  /* ---- KPIs ---- */
  function subRow(l,v,tr){ return '<div class="sub-row"><span class="s-l">'+l+'</span><span class="s-v">'+v+(tr||'')+'</span></div>'; }
  function kpiCard(hl,label,val,subs){ return '<div class="kpi-card'+(hl?' hl':'')+'"><div class="kpi-main"><div class="m-lab">'+label+'</div><div class="m-val">'+val+'</div></div><div class="kpi-sub">'+subs+'</div></div>'; }
  function renderKpiCol(a,p){
    var meta=getMeta(), goal=meta>0?a.spend/meta*100:0;
    var hero='<div class="kpi-hero"><div class="h-top"><div><div class="h-lab">Investimento com imposto</div>'
      +'<div class="h-val">'+money(a.spend)+'</div></div>'
      +'<div class="meta-inp">Meta R$ <input id="imr-metaInp" type="number" min="0" step="500" value="'+meta+'"></div></div>'
      +'<div class="goal-wrap"><div class="goal-track"><span style="width:'+Math.min(100,goal).toFixed(1)+'%"></span></div>'
      +'<div class="goal-meta"><span class="goal-pct">'+pct(goal)+' da meta</span><span>Meta '+money0(meta)+'</span></div></div></div>';
    var cards='';
    cards+=kpiCard(false,'Impressões',intf(a.impr),
      subRow('CPM',money(dv(a.spend,a.impr)*1000),trendHTML(dv(a.spend,a.impr)*1000,dv(p.spend,p.impr)*1000,false))
      +subRow('CTR',pct(dv(a.clicks,a.impr)*100),trendHTML(dv(a.clicks,a.impr),dv(p.clicks,p.impr),true)));
    cards+=kpiCard(false,'Cliques no link',intf(a.clicks),
      subRow('CPC',money(dv(a.spend,a.clicks)),trendHTML(dv(a.spend,a.clicks),dv(p.spend,p.clicks),false))
      +subRow('CR clique→LP',pct(dv(a.lpv,a.clicks)*100),trendHTML(dv(a.lpv,a.clicks),dv(p.lpv,p.clicks),true)));
    cards+=kpiCard(false,'Landing Page Views',intf(a.lpv),
      subRow('CPV',money(dv(a.spend,a.lpv)),trendHTML(dv(a.spend,a.lpv),dv(p.spend,p.lpv),false))
      +subRow('Conv. LP→Venda',pct(dv(a.purchases,a.lpv)*100),trendHTML(dv(a.purchases,a.lpv),dv(p.purchases,p.lpv),true)));
    var cpa=dv(a.spend,a.purchases), tgt=400, barW=Math.min(100,tgt>0?cpa/tgt*100:0), barC=cpa<=tgt?'var(--good)':(cpa<=tgt*2?'var(--warn)':'var(--bad)');
    cards+=kpiCard(true,'Vendas (compras)',intf(a.purchases),
      subRow('CPA (custo/venda)',a.purchases?money(cpa):'—',trendHTML(cpa,dv(p.spend,p.purchases),false))
      +subRow('Conv. clique→Venda',pct(dv(a.purchases,a.clicks)*100),'')
      +'<div class="mini-bar"><span style="width:'+barW.toFixed(0)+'%;background:'+barC+'"></span></div>'
      +'<div class="goal-meta"><span>CPA vs ref. R$ '+tgt+'</span></div>');
    var roas=dv(a.revenue,a.spend), pRoas=dv(p.revenue,p.spend), ticket=dv(a.revenue,a.purchases);
    cards+=kpiCard(false,'Faturamento (Meta)',money(a.revenue),
      subRow('ROAS',nf2.format(roas)+'x',trendHTML(roas,pRoas,true))
      +subRow('Ticket médio',a.purchases?money(ticket):'—','')
      +subRow('Resultado',money(a.revenue-a.spend),''));
    q('kpiCol').innerHTML=hero+cards;
    var mi=q('metaInp'); if(mi){ mi.addEventListener('change',function(){ var v=parseFloat(mi.value); if(isFinite(v)&&v>0){ setMeta(v); renderKpiCol(a,p);} }); }
  }

  /* ---- charts ---- */
  function tipSales(d){ return '<div class="tt-d">'+fmtBR(d.date)+'</div>'
    +'<div class="tt-r"><span style="color:var(--teal)">Vendas</span><b>'+intf(d.purchases)+'</b></div>'
    +'<div class="tt-r"><span style="color:var(--gold2)">Investimento</span><b>'+money0(d.spend)+'</b></div>'
    +'<div class="tt-sub">CPA '+(d.purchases>0?money(dv(d.spend,d.purchases)):'—')+' · LPV '+intf(d.lpv)+' · Cliques '+intf(d.clicks)+'</div>'; }
  function tipInvest(d){ return '<div class="tt-d">'+fmtBR(d.date)+'</div>'
    +'<div class="tt-r"><span style="color:var(--gold2)">Investimento</span><b>'+money0(d.spend)+'</b></div>'
    +'<div class="tt-r"><span style="color:var(--teal)">CPA</span><b>'+(d.purchases>0?money(dv(d.spend,d.purchases)):'—')+'</b></div>'
    +'<div class="tt-sub">Vendas '+intf(d.purchases)+' · CPM '+money(dv(d.spend,d.impr)*1000)+'</div>'; }
  function renderChartSales(days){
    var W=600,H=210,pl=30,pr=10,pt=12,pb=22,pw=W-pl-pr,ph=H-pt-pb,base=pt+ph;
    var maxV=Math.max.apply(null,days.map(function(d){return d.purchases||0;}).concat([1]));
    var n=days.length||1,gw=pw/n,bw=Math.max(2,Math.min(15,gw*0.5));
    var s='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid meet"><defs><linearGradient id="imrg1" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#3B5BDB"/><stop offset="1" stop-color="#8AA0F0"/></linearGradient></defs>';
    [0,0.5,1].forEach(function(f){ var y=pt+ph*(1-f); s+='<line x1="'+pl+'" y1="'+y+'" x2="'+(W-pr)+'" y2="'+y+'" style="stroke:var(--grid)" stroke-dasharray="2 3"/>'; s+='<text x="'+(pl-4)+'" y="'+(y+3)+'" text-anchor="end" style="fill:var(--muted)" font-size="9">'+Math.round(maxV*f)+'</text>'; });
    days.forEach(function(d,i){ var xc=pl+gw*i+gw/2, vh=ph*dv(d.purchases,maxV);
      if(d.purchases>0) s+='<rect x="'+(xc-bw/2).toFixed(1)+'" y="'+(base-vh).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+vh.toFixed(1)+'" rx="1.5" fill="url(#imrg1)"/>'; });
    xticksM(days).forEach(function(i){ var xc=pl+gw*i+gw/2; s+='<text x="'+xc.toFixed(1)+'" y="'+(H-6)+'" text-anchor="middle" style="fill:var(--muted)" font-size="9">'+fmtBR(days[i].date)+'</text>'; });
    s+=hitRectsM(days,pl,gw,pt,ph)+'</svg>';
    q('chartSales').innerHTML='<div class="chart">'+s+'</div><div class="chart-legend"><span><span class="dot" style="background:var(--teal)"></span>Vendas por dia</span></div>';
    bindHitsM(q('chartSales'),days,tipSales);
  }
  function renderChartInvest(days){
    var W=600,H=210,pl=34,pr=38,pt=12,pb=22,pw=W-pl-pr,ph=H-pt-pb,base=pt+ph;
    var maxS=Math.max.apply(null,days.map(function(d){return d.spend||0;}).concat([1]));
    var cpas=days.map(function(d){ return d.purchases>0?dv(d.spend,d.purchases):null; });
    var maxC=Math.max.apply(null,cpas.filter(function(x){return x!=null;}).concat([1]));
    var n=days.length||1,gw=pw/n,bw=Math.max(2,Math.min(15,gw*0.55));
    var s='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid meet">';
    [0,0.5,1].forEach(function(f){ var y=pt+ph*(1-f); s+='<line x1="'+pl+'" y1="'+y+'" x2="'+(W-pr)+'" y2="'+y+'" style="stroke:var(--grid)" stroke-dasharray="2 3"/>';
      s+='<text x="'+(pl-4)+'" y="'+(y+3)+'" text-anchor="end" style="fill:var(--muted)" font-size="9">'+Math.round(maxS*f)+'</text>';
      s+='<text x="'+(W-pr+4)+'" y="'+(y+3)+'" text-anchor="start" fill="#E8A400" font-size="9">'+Math.round(maxC*f)+'</text>'; });
    days.forEach(function(d,i){ var xc=pl+gw*i+gw/2, sh=ph*dv(d.spend,maxS);
      if(d.spend>0) s+='<rect x="'+(xc-bw/2).toFixed(1)+'" y="'+(base-sh).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+sh.toFixed(1)+'" rx="1.5" fill="rgba(227,73,72,.38)"/>'; });
    var pts=[]; days.forEach(function(d,i){ if(cpas[i]!=null){ var xc=pl+gw*i+gw/2, y=base-ph*dv(cpas[i],maxC); pts.push([xc,y]); } });
    if(pts.length>1){ var dpath='M'+pts.map(function(pp){return pp[0].toFixed(1)+' '+pp[1].toFixed(1);}).join(' L'); s+='<path d="'+dpath+'" fill="none" stroke="#E8A400" stroke-width="2"/>'; }
    pts.forEach(function(pp){ s+='<circle cx="'+pp[0].toFixed(1)+'" cy="'+pp[1].toFixed(1)+'" r="2.6" fill="#E8A400"/>'; });
    xticksM(days).forEach(function(i){ var xc=pl+gw*i+gw/2; s+='<text x="'+xc.toFixed(1)+'" y="'+(H-6)+'" text-anchor="middle" style="fill:var(--muted)" font-size="9">'+fmtBR(days[i].date)+'</text>'; });
    s+=hitRectsM(days,pl,gw,pt,ph)+'</svg>';
    q('chartInvest').innerHTML='<div class="chart">'+s+'</div><div class="chart-legend"><span><span class="dot" style="background:rgba(227,73,72,.6)"></span>Investimento</span><span><span class="ln" style="background:#E8A400"></span>CPA</span></div>';
    bindHitsM(q('chartInvest'),days,tipInvest);
  }

  /* ---- daily heatmap ---- */
  function renderDaily(rng){
    var rows=daysInRange(rng).slice().sort(function(a,b){return b.date.localeCompare(a.date);});
    var maxS=Math.max.apply(null,rows.map(function(r){return r.spend||0;}).concat([1]));
    var maxV=Math.max.apply(null,rows.map(function(r){return r.purchases||0;}).concat([1]));
    var head='<thead><tr><th>Dia</th><th>Gasto</th><th>Impr.</th><th>Cliques</th><th>LPV</th><th>Vendas</th><th>Receita</th><th>ROAS</th><th>CPA</th><th>Conv LP→Venda</th><th>CPM</th></tr></thead>';
    var body=rows.map(function(r){ var cpa=r.purchases>0?dv(r.spend,r.purchases):null, conv=dv(r.purchases,r.lpv)*100, cpm=dv(r.spend,r.impr)*1000, roas=r.spend>0?dv(r.revenue,r.spend):null;
      return '<tr><td>'+fmtBR(r.date)+'</td>'
        +'<td class="num"><span class="heatcell" style="'+heatBg('227,73,72',r.spend/maxS)+'">'+money0(r.spend)+'</span></td>'
        +'<td class="num">'+intf(r.impr)+'</td><td class="num">'+intf(r.clicks)+'</td><td class="num">'+intf(r.lpv)+'</td>'
        +'<td class="num"><span class="heatcell" style="'+heatBg('59,91,219',r.purchases/maxV)+'">'+(r.purchases||'·')+'</span></td>'
        +'<td class="num">'+(r.revenue>0?money0(r.revenue):'·')+'</td>'
        +'<td class="num">'+(roas!=null&&r.revenue>0?nf2.format(roas)+'x':'—')+'</td>'
        +'<td class="num">'+(cpa!=null?'<span class="cpl-pill '+cpaClass(cpa)+'">'+money0(cpa)+'</span>':'—')+'</td>'
        +'<td class="num">'+(r.lpv?pct(conv):'—')+'</td>'
        +'<td class="num">'+money(cpm)+'</td></tr>';
    }).join('');
    if(!rows.length) body='<tr><td colspan="11" class="empty">Sem dados no período.</td></tr>';
    q('dailyTbl').innerHTML=head+'<tbody>'+body+'</tbody>';
  }

  /* ---- optimização (árvore) ---- */
  function prettyNode(c){ return c==='SEM_RASTREIO'?'— sem rastreio —':c; }
  function newNode(name,full){ return {name:name,full:full,spend:0,impr:0,clicks:0,lpv:0,purchases:0,revenue:0,kids:{}}; }
  function accum(n,r){ n.spend+=r.spend||0;n.impr+=r.impr||0;n.clicks+=r.clicks||0;n.lpv+=r.lpv||0;n.purchases+=r.purchases||0;n.revenue+=r.revenue||0; }
  function buildTree(rows){ var c={}; rows.forEach(function(r){
    var cn=c[r.campaign]||(c[r.campaign]=newNode(prettyNode(r.campaign),r.campaign)); accum(cn,r);
    var sn=cn.kids[r.adset]||(cn.kids[r.adset]=newNode(prettyNode(r.adset),r.adset)); accum(sn,r);
    var an=sn.kids[r.ad]||(sn.kids[r.ad]=newNode(prettyNode(r.ad),r.ad)); accum(an,r); }); return c; }
  function metricsCells(n){ var cpa=n.purchases>0?dv(n.spend,n.purchases):null, ctr=dv(n.clicks,n.impr)*100, conv=dv(n.purchases,n.lpv)*100, roas=n.spend>0?dv(n.revenue,n.spend):null;
    return '<td class="num">'+money0(n.spend)+'</td><td class="num">'+intf(n.clicks)+'</td><td class="num">'+intf(n.lpv)+'</td>'
      +'<td class="num qcell">'+(n.purchases||'·')+'</td>'
      +'<td class="num">'+(n.revenue>0?money0(n.revenue):'·')+'</td>'
      +'<td class="num">'+(roas!=null&&n.revenue>0?nf2.format(roas)+'x':'—')+'</td>'
      +'<td class="num">'+(cpa!=null?'<span class="cpl-pill '+cpaClass(cpa)+'">'+money0(cpa)+'</span>':'—')+'</td>'
      +'<td class="num">'+(n.lpv?pct(conv):'—')+'</td><td class="num">'+pct(ctr)+'</td>'; }
  function treeRow(n,lvl,tkey,hasKids){ var caret=hasKids?'<span class="caret'+(treeExpanded[tkey]?' open':'')+'">▶</span>':'<span class="caret" style="opacity:.2">•</span>';
    return '<tr class="lvl'+lvl+(hasKids?' parent':'')+'" data-key="'+encodeURIComponent(tkey)+'"><td><span class="name" title="'+esc(n.full||n.name)+'">'+caret+' '+esc(n.name)+'</span></td>'+metricsCells(n)+'</tr>'; }
  function sortKids(obj){ return Object.keys(obj).sort(function(x,y){ return (obj[y].purchases-obj[x].purchases) || obj[y].spend-obj[x].spend; }); }
  function renderTree(rng){
    var rows=grain.slice(); // grão vem agregado do Meta (período completo) — árvore não filtra por data
    var camps=buildTree(rows), order=sortKids(camps);
    if(!treeInited){ order.forEach(function(cK){ treeExpanded['c:'+cK]=true; }); treeInited=true; }
    var head='<thead><tr><th>Campanha › Conjunto › Anúncio</th><th>Gasto</th><th>Cliques</th><th>LPV</th><th>Vendas</th><th>Receita</th><th>ROAS</th><th>CPA</th><th>Conv</th><th>CTR</th></tr></thead>';
    var out=[];
    order.forEach(function(cK){ var c=camps[cK],cKey='c:'+cK,cHas=Object.keys(c.kids).length>0; out.push(treeRow(c,0,cKey,cHas));
      if(treeExpanded[cKey]){ sortKids(c.kids).forEach(function(sK){ var sN=c.kids[sK],sKey=cKey+'|s:'+sK,sHas=Object.keys(sN.kids).length>0; out.push(treeRow(sN,1,sKey,sHas));
        if(treeExpanded[sKey]){ sortKids(sN.kids).forEach(function(aK){ out.push(treeRow(sN.kids[aK],2,sKey+'|a:'+aK,false)); }); } }); } });
    if(!out.length) out.push('<tr><td colspan="10" class="empty">Sem dados no período.</td></tr>');
    q('treeTbl').innerHTML=head+'<tbody>'+out.join('')+'</tbody>';
    q('treeLegend').innerHTML='<span><span class="dot" style="background:var(--teal)"></span>Vendas</span>'
      +'<span><span class="dot" style="background:#1f9c73"></span>CPA barato</span>'
      +'<span><span class="dot" style="background:#c23b52"></span>CPA caro</span>'
      +'<span style="color:var(--muted2)">ordenado por quem mais vende</span>';
    Array.prototype.forEach.call(q('treeTbl').querySelectorAll('tr.parent'),function(tr){
      tr.addEventListener('click',function(){ var k=decodeURIComponent(tr.getAttribute('data-key')); treeExpanded[k]=!treeExpanded[k]; renderTree(rangeFor(period)); }); });
  }

  /* ---- período + mount ---- */
  function periodsHTML(){ return PRESETS.filter(function(p){return p.k!=='leads';}).map(function(p){return '<button data-k="'+p.k+'" class="pbtn">'+p.label+'</button>';}).join('')
    +'<span class="daterange" id="imr-daterange"><span class="dr-l">De</span> <input type="date" id="imr-dtDe" min="'+minDate+'" max="'+maxDate+'"> <span class="dr-l">até</span> <input type="date" id="imr-dtAte" min="'+minDate+'" max="'+maxDate+'"></span>'; }
  function syncPeriodUI(){ var rng=rangeFor(period);
    Array.prototype.forEach.call(q('periods').querySelectorAll('.pbtn'),function(b){ b.classList.toggle('on', period===b.getAttribute('data-k')); });
    var dr=q('daterange'); if(dr) dr.classList.toggle('on', period==='custom');
    var de=q('dtDe'), ate=q('dtAte'); if(de&&ate){ de.value=rng[0]; ate.value=rng[1]; } }
  function draw(){ var rng=rangeFor(period), a=aggDaily(rng), p=aggDaily(prevRange(rng)), days=daysInRange(rng);
    renderKpiCol(a,p); renderChartSales(days); renderChartInvest(days); renderDaily(rng); renderTree(rng); }

  document.getElementById('tab-imersao').innerHTML=
    '<div class="coverage">Funil de <b>VENDAS</b> (Imersão · tag <b>IMRS</b>) · dados puxados <b>via MCP do Meta</b> (conta CA 01 - Giacobelli), <b>sem cruzamento com planilha</b> · métricas: <b>compras, CPA, receita e ROAS</b> do próprio gerenciador · imposto ×1,1385 no investimento · período '+fmtBR(minDate)+' → '+fmtBR(maxDate)+'</div>'
    +'<div class="subhead"><div style="font-size:13px;color:var(--ink2);font-weight:700">Imersão · funil de vendas</div><div class="periods" id="imr-periods"></div></div>'
    +'<div class="funil-grid"><div class="kpi-col" id="imr-kpiCol"></div>'
    +'<div class="chart-col">'
      +'<div class="card"><div class="card-h">Vendas por dia <span class="hint">compras registradas no gerenciador</span></div><div id="imr-chartSales"></div></div>'
      +'<div class="card"><div class="card-h">Investimento x CPA por dia <span class="hint">barras = gasto · linha = custo por venda</span></div><div id="imr-chartInvest"></div></div>'
    +'</div></div>'
    +'<div class="card"><div class="card-h">Visão diária <span class="hint">mais recente no topo · cor mais forte = maior no período · CPA verde (bom) → vermelho (caro)</span></div><div class="table-scroll"><table class="tbl" id="imr-dailyTbl"></table></div></div>'
    +'<div class="card"><div class="card-h">Otimização — Campanha › Conjunto › Anúncio <span class="hint">clique p/ abrir os níveis · veja de onde vêm as vendas · período completo (agregado)</span></div><div class="tree-legend" id="imr-treeLegend"></div><div class="table-scroll"><table class="tbl tree" id="imr-treeTbl"></table></div></div>';

  q('periods').innerHTML=periodsHTML();
  Array.prototype.forEach.call(q('periods').querySelectorAll('.pbtn'),function(b){ b.addEventListener('click',function(){ period=b.getAttribute('data-k'); customRange=null; syncPeriodUI(); draw(); }); });
  var de=q('dtDe'), ate=q('dtAte');
  function onDate(){ var s=de.value,e=ate.value; if(!s||!e)return; if(s>e){var t=s;s=e;e=t;} if(s<minDate)s=minDate; if(e>maxDate)e=maxDate; customRange=[s,e]; period='custom'; syncPeriodUI(); draw(); }
  de.addEventListener('change',onDate); ate.addEventListener('change',onDate);
  syncPeriodUI(); draw();
}

/* =====================================================================
   ABA LEADS — visão geral combinada (LP + FORM5), com filtro de data
   ===================================================================== */
function mountLeads(){
  var L=D.lp||{}, F=D.form5||{}, lt=L.totals||{}, ft=F.totals||{};
  var minDate=[L.dateMin,F.dateMin].filter(Boolean).sort()[0]||'';
  var maxDate=[L.dateMax,F.dateMax].filter(Boolean).sort().slice(-1)[0]||'';
  var leadMin=[L.leadDateMin,F.leadDateMin].filter(Boolean).sort()[0]||minDate;
  var leadMax=[L.leadDateMax,F.leadDateMax].filter(Boolean).sort().slice(-1)[0]||maxDate;
  var period='tudo', customRange=null;
  function q(id){ return document.getElementById('leads-'+id); }
  function rangeFor(k){
    if(k==='custom'&&customRange) return customRange;
    if(k==='hoje') return [maxDate,maxDate];
    if(k==='ontem'){ var y=addDays(maxDate,-1); return [y,y]; }
    if(k==='7d') return [addDays(maxDate,-6),maxDate];
    if(k==='30d') return [addDays(maxDate,-29),maxDate];
    if(k==='leads') return [leadMin,leadMax];
    return [minDate,maxDate];
  }
  /* agrega os 2 funis no período. 'tudo' usa os totais (inclui leads sem data);
     recortes de data somam a partir do daily/grain (só leads com data). */
  function periodAgg(rng,isTudo){
    var o={leads:0,A:0,B:0,C:0,D:0,E:0,spend:0,attributed:0,lp:{leads:0,A:0,B:0,spend:0},f5:{leads:0,A:0,B:0,spend:0}};
    var pairs=[['lp',L],['f5',F]];
    if(isTudo){ pairs.forEach(function(p){ var k=p[0],t=p[1].totals||{};
      o.leads+=t.leads||0;o.A+=t.A||0;o.B+=t.B||0;o.C+=t.C||0;o.D+=t.D||0;o.E+=t.E||0;o.spend+=t.spend||0;o.attributed+=t.attributed||0;
      o[k].leads=t.leads||0;o[k].A=t.A||0;o[k].B=t.B||0;o[k].spend=t.spend||0; }); return o; }
    pairs.forEach(function(p){ var k=p[0],fd=p[1]||{};
      arr(fd.daily).forEach(function(d){ if(!isDate(d.date)||!inRange(d.date,rng))return;
        o.leads+=d.leads||0;o.A+=d.A||0;o.B+=d.B||0;o.C+=d.C||0;o.D+=d.D||0;o.E+=d.E||0;o.spend+=d.spend||0;
        o[k].leads+=d.leads||0;o[k].A+=d.A||0;o[k].B+=d.B||0;o[k].spend+=d.spend||0; });
      arr(fd.grain).forEach(function(g){ if(!isDate(g.date)||!inRange(g.date,rng))return; if(g.campaign!=='SEM_RASTREIO')o.attributed+=g.leads||0; });
    });
    return o;
  }

  /* ---------- seções que reagem ao período ---------- */
  function statCard(gold,lab,val,foot){ return '<div class="stat-card'+(gold?' gold':'')+'"><div class="s-lab">'+lab+'</div><div class="s-val">'+val+'</div><div class="s-foot">'+foot+'</div></div>'; }
  function renderPeriod(o){
    var total=o.leads, A=o.A,B=o.B,C=o.C,Dd=o.D,E=o.E, qualif=A+B, naoQ=C+Dd+E, spend=o.spend, attributed=o.attributed;
    var qPct=dv(qualif,total)*100, nqPct=dv(naoQ,total)*100, eqPct=dv(E,total)*100, rPct=dv(attributed,total)*100;
    var isGood=qualif>=naoQ;

    q('stats').innerHTML='<div class="big-stats">'
      +statCard(false,'Total de leads',intf(total),'<b>'+intf(o.lp.leads)+'</b> LP · <b>'+intf(o.f5.leads)+'</b> FORM5')
      +statCard(true,'Qualificados (A+B)',intf(qualif),'<b>'+pct(qPct)+'</b> da base · perfil de conselheiro')
      +statCard(false,'Não-qualificados (C–E)',intf(naoQ),'<b>'+pct(nqPct)+'</b> da base · '+intf(E)+' desqualificados (E)')
      +statCard(false,'Leads rastreados',intf(attributed),'<b>'+pct(rPct)+'</b> vinculados a um anúncio')
      +'</div>';

    if(total<=0){ q('verdict').innerHTML='<div class="verdict"><div class="v-txt"><div class="v-tag">Veredito geral · LP + FORM5</div><div class="v-head">Sem leads no período selecionado</div><div class="v-sub">Ajuste o filtro de data acima.</div></div></div>';
      q('thermo').innerHTML=''; q('qdonut').innerHTML=''; q('source').innerHTML=''; return; }

    q('verdict').innerHTML='<div class="verdict'+(isGood?'':' bad')+'">'
      +donutHTML(dv(qualif,total),isGood?'#10b981':'#ef4444',pct(qPct),'qualif A+B',132)
      +'<div class="v-txt"><div class="v-tag">Veredito geral · LP + FORM5</div>'
      +'<div class="v-head">A maioria dos seus leads '+(isGood?'é <span class="hi">QUALIFICADA</span>':'ainda <span class="hi">NÃO é qualificada</span>')+'</div>'
      +'<div class="v-sub"><b style="color:var(--ink2)">'+intf(qualif)+'</b> de <b style="color:var(--ink2)">'+intf(total)+'</b> leads ('+pct(qPct)+') são Leadscore <b style="color:var(--A)">A</b> ou <b style="color:var(--B)">B</b> — cargo/interesse de conselheiro. '
      +(isGood?'Boa densidade de lead bom na base.':'Vale revisar segmentação e criativos p/ atrair mais perfil de conselheiro.')+'</div></div></div>';

    var tiersInfo=[['A','Quente',A],['B','Morno',B],['C','Médio',C],['D','Frio',Dd],['E','Desqualif.',E]];
    var thermo='<div class="thermo">'+tiersInfo.map(function(t){ var w=dv(t[2],total)*100; if(w<=0) return '';
      return '<div class="seg" style="width:'+w+'%;background:'+TC[t[0]]+'" title="'+t[0]+' '+t[1]+': '+intf(t[2])+' ('+pct(w)+')">'+(w>6?t[0]+'<small>'+Math.round(w)+'%</small>':'')+'</div>'; }).join('')+'</div>';
    var thLegend='<div class="thermo-legend">'+tiersInfo.map(function(t){ return '<span class="li"><span class="sw" style="background:'+TC[t[0]]+'"></span><b>'+t[0]+'</b> '+t[1]+' · '+intf(t[2])+' ('+pct(dv(t[2],total)*100)+')</span>'; }).join('')+'</div>';
    var thSplit='<div class="thermo-split"><span>✅ Qualificados <b>A+B</b>: <b style="color:var(--gold2)">'+intf(qualif)+' ('+pct(qPct)+')</b></span>'
      +'<span>⚠️ Médio/Frio <b>C+D</b>: <b>'+intf(C+Dd)+' ('+pct(dv(C+Dd,total)*100)+')</b></span>'
      +'<span>❌ Desqualificados <b>E</b>: <b style="color:var(--bad)">'+intf(E)+' ('+pct(eqPct)+')</b></span></div>';
    q('thermo').innerHTML='<div class="card"><div class="card-h">Termômetro de qualidade da base <span class="hint">todos os leads dos 2 funis por Leadscore · no período</span></div>'
      +'<div class="thermo-wrap">'+thermo+'</div>'+thLegend+thSplit+'</div>';

    q('qdonut').innerHTML='<div class="card"><div class="card-h">Qualificado vs Não-qualificado <span class="hint">no período</span></div>'
      +'<div class="score-body"><div>'+donutHTML(dv(qualif,total),'#10b981',pct(qPct),'qualif A+B',150)+'</div>'
      +'<div style="flex:1">'
        +'<div class="hl-row"><span class="hl-k"><b style="color:var(--gold2)">Qualificado</b> A+B</span><span class="hl-bar"><span style="width:'+qPct+'%;background:linear-gradient(90deg,var(--A),var(--B))"></span></span><span class="hl-v">'+intf(qualif)+' · '+pct(qPct)+'</span></div>'
        +'<div class="hl-row"><span class="hl-k"><b style="color:var(--muted)">Não-qualif.</b> C–E</span><span class="hl-bar"><span style="width:'+nqPct+'%;background:var(--D)"></span></span><span class="hl-v">'+intf(naoQ)+' · '+pct(nqPct)+'</span></div>'
        +'<div class="hl-row"><span class="hl-k"><b style="color:var(--bad)">Desqualif.</b> E</span><span class="hl-bar"><span style="width:'+eqPct+'%;background:var(--E)"></span></span><span class="hl-v">'+intf(E)+' · '+pct(eqPct)+'</span></div>'
      +'</div></div></div>';

    function srcRow(tag,cls,t){ var qy=(t.A||0)+(t.B||0), taxa=dv(qy,t.leads||0)*100, cpl=qy>0?dv(t.spend||0,qy):null;
      return '<tr><td><span class="src-pill '+cls+'">'+tag+'</span></td><td class="num">'+intf(t.leads||0)+'</td>'
        +'<td class="num qcell">'+intf(qy)+'</td><td class="num">'+(t.leads?pct(taxa):'—')+'</td>'
        +'<td class="num">'+money0(t.spend||0)+'</td><td class="num">'+(cpl!=null?'<span class="cpl-pill '+cplClass(cpl,60,150)+'">'+money0(cpl)+'</span>':'—')+'</td></tr>'; }
    var totRow=(function(){ var qy=qualif, taxa=dv(qy,total)*100, cpl=qy>0?dv(spend,qy):null;
      return '<tr style="border-top:2px solid var(--line)"><td><b>Total</b></td><td class="num"><b>'+intf(total)+'</b></td>'
        +'<td class="num qcell"><b>'+intf(qy)+'</b></td><td class="num"><b>'+pct(taxa)+'</b></td>'
        +'<td class="num"><b>'+money0(spend)+'</b></td><td class="num">'+(cpl!=null?'<span class="cpl-pill '+cplClass(cpl,60,150)+'">'+money0(cpl)+'</span>':'—')+'</td></tr>'; })();
    q('source').innerHTML='<div class="card"><div class="card-h">Comparação por fonte <span class="hint">qual canal traz mais lead qualificado · no período</span></div>'
      +'<table class="tbl"><thead><tr><th>Fonte</th><th>Leads</th><th>Qualif</th><th>%Qualif</th><th>Invest</th><th>CPL Qualif</th></tr></thead><tbody>'
      +srcRow('SALA LP','src-lp',o.lp)+srcRow('SALA FORM5','src-f5',o.f5)+totRow+'</tbody></table></div>';
  }

  /* ---------- seções base completa (não filtram por data) ---------- */
  function renderStatic(){
    var totalAll=(lt.leads||0)+(ft.leads||0);
    var LC=arr(L.criteria), FC=arr(F.criteria);
    var crit=LC.map(function(c,i){ var fc=FC[i]||{}; var n=(c.n||0)+(fc.n||0); return {label:c.label,hint:c.hint,n:n,pct:dv(n,totalAll)*100}; });
    q('criteria').innerHTML='<div class="card"><div class="card-h">% que respondem cada critério <span class="hint">quantos dos '+intf(totalAll)+' leads atendem cada pergunta · base completa</span></div>'
      +crit.map(function(cr){ var w=Math.max(3,cr.pct); return '<div class="crit"><div class="crit-top"><span class="cl">'+esc(cr.label)+'<small>'+esc(cr.hint)+'</small></span><span class="cn">'+intf(cr.n)+' <small>('+pct(cr.pct)+')</small></span></div><div class="crit-track"><span style="width:'+w+'%"></span></div></div>'; }).join('')+'</div>';
    function qbBlockG(title,list){ var max=Math.max.apply(null,list.map(function(x){return x.n;}).concat([1]));
      var bars=list.length?list.slice(0,8).map(function(x){ return '<div class="qbar"><div class="qbar-top"><span class="l" title="'+esc(x.label)+'">'+esc(x.label)+'</span><span class="n">'+x.n+'</span></div><div class="qbar-track"><span style="width:'+Math.max(6,x.n/max*100)+'%"></span></div></div>'; }).join(''):'<div class="empty">Sem qualificados ainda.</div>';
      return '<div><div class="qb-h">'+title+'</div>'+bars+'</div>'; }
    q('profile').innerHTML='<div class="card"><div class="card-h">Perfil dos qualificados (A + B) <span class="hint">LP + FORM5 somados · base completa</span></div>'
      +'<div class="row-3">'+qbBlockG('Cargo',mergeDist(L.qualifCargo,F.qualifCargo))
      +qbBlockG('Área de atuação',mergeDist(L.qualifArea,F.qualifArea))
      +qbBlockG('Conhecimento sobre conselho',mergeDist(L.qualifNivel,F.qualifNivel))+'</div></div>';
  }

  /* ---------- período (UI) ---------- */
  function periodsHTML(){
    return PRESETS.map(function(p){return '<button data-k="'+p.k+'" class="pbtn">'+p.label+'</button>';}).join('')
      +'<span class="daterange" id="leads-daterange"><span class="dr-l">De</span> <input type="date" id="leads-dtDe" min="'+minDate+'" max="'+maxDate+'"> <span class="dr-l">até</span> <input type="date" id="leads-dtAte" min="'+minDate+'" max="'+maxDate+'"></span>';
  }
  function syncPeriodUI(){ var rng=rangeFor(period);
    Array.prototype.forEach.call(q('periods').querySelectorAll('.pbtn'),function(b){ b.classList.toggle('on', period===b.getAttribute('data-k')); });
    var dr=q('daterange'); if(dr) dr.classList.toggle('on', period==='custom');
    var de=q('dtDe'), ate=q('dtAte'); if(de&&ate){ de.value=rng[0]; ate.value=rng[1]; } }
  function draw(){ renderPeriod(periodAgg(rangeFor(period), period==='tudo')); }

  document.getElementById('tab-leads').innerHTML =
    '<div class="coverage">Visão geral somando os <b>2 funis</b> (SALA LP + SALA FORM5) · Leadscore idêntico nos dois · use o filtro de data à direita · <b>Critérios</b> e <b>Perfil</b> são base completa (todos os períodos)</div>'
    +'<div class="subhead"><div style="font-size:13px;color:var(--ink2);font-weight:700">Leads · visão geral</div><div class="periods" id="leads-periods"></div></div>'
    +'<div id="leads-stats"></div><div id="leads-verdict"></div><div id="leads-thermo"></div>'
    +'<div class="row-2"><div id="leads-qdonut"></div><div id="leads-source"></div></div>'
    +'<div id="leads-criteria"></div><div id="leads-profile"></div>';

  q('periods').innerHTML=periodsHTML();
  Array.prototype.forEach.call(q('periods').querySelectorAll('.pbtn'),function(b){
    b.addEventListener('click',function(){ period=b.getAttribute('data-k'); customRange=null; syncPeriodUI(); draw(); }); });
  var de=q('dtDe'), ate=q('dtAte');
  function onDate(){ var s=de.value,e=ate.value; if(!s||!e)return; if(s>e){var t=s;s=e;e=t;} if(s<minDate)s=minDate; if(e>maxDate)e=maxDate; customRange=[s,e]; period='custom'; syncPeriodUI(); draw(); }
  de.addEventListener('change',onDate); ate.addEventListener('change',onDate);
  renderStatic(); syncPeriodUI(); draw();
}

/* =====================================================================
   ABA AQUECIMENTO — campanha de ALCANCE (dados via MCP do Meta)
   ===================================================================== */
function mountAquecimento(){
  var fd=D.aq||{}; var daily=arr(fd.daily), grain=arr(fd.grain), T=fd.totals||{};
  var allDates=daily.map(function(d){return d.date;}).filter(isDate).sort();
  var maxDate=fd.dateMax||allDates[allDates.length-1]||''; var minDate=fd.dateMin||allDates[0]||'';
  var period='tudo', customRange=null, treeExpanded={}, treeInited=false;
  function q(id){ return document.getElementById('aq-'+id); }
  function rangeFor(k){ if(k==='custom'&&customRange)return customRange; if(k==='hoje')return[maxDate,maxDate]; if(k==='ontem'){var y=addDays(maxDate,-1);return[y,y];} if(k==='7d')return[addDays(maxDate,-6),maxDate]; if(k==='30d')return[addDays(maxDate,-29),maxDate]; return[minDate,maxDate]; }
  function prevRange(rng){ var len=daysBetween(rng[0],rng[1])+1; var pe=addDays(rng[0],-1); return [addDays(pe,-(len-1)),pe]; }
  function daysInRange(rng){ return daily.filter(function(d){return isDate(d.date)&&inRange(d.date,rng);}).sort(function(a,b){return a.date.localeCompare(b.date);}); }
  function agg(rng,isTudo){ if(isTudo)return{spend:T.spend||0,impr:T.impr||0,reach:T.reach||0,clicks:T.clicks||0};
    var o={spend:0,impr:0,reach:0,clicks:0}; daysInRange(rng).forEach(function(d){o.spend+=d.spend||0;o.impr+=d.impr||0;o.reach+=d.reach||0;o.clicks+=d.clicks||0;}); return o; }
  function getMeta(){ var v=parseFloat(localStorage.getItem('sala_aq_meta')); return (isFinite(v)&&v>0)?v:2000; }
  function setMeta(v){ try{localStorage.setItem('sala_aq_meta',v);}catch(e){} }
  function subRow(l,v,tr){ return '<div class="sub-row"><span class="s-l">'+l+'</span><span class="s-v">'+v+(tr||'')+'</span></div>'; }
  function kpiCard(hl,label,val,subs){ return '<div class="kpi-card'+(hl?' hl':'')+'"><div class="kpi-main"><div class="m-lab">'+label+'</div><div class="m-val">'+val+'</div></div><div class="kpi-sub">'+subs+'</div></div>'; }
  function renderKpiCol(a,p,isTudo){
    var meta=getMeta(), goal=meta>0?a.spend/meta*100:0;
    var hero='<div class="kpi-hero"><div class="h-top"><div><div class="h-lab">Investimento com imposto</div><div class="h-val">'+money(a.spend)+'</div></div>'
      +'<div class="meta-inp">Meta R$ <input id="aq-metaInp" type="number" min="0" step="500" value="'+meta+'"></div></div>'
      +'<div class="goal-wrap"><div class="goal-track"><span style="width:'+Math.min(100,goal).toFixed(1)+'%"></span></div>'
      +'<div class="goal-meta"><span class="goal-pct">'+pct(goal)+' da meta</span><span>Meta '+money0(meta)+'</span></div></div></div>';
    var cpr=dv(a.spend,a.reach)*1000, pcpr=dv(p.spend,p.reach)*1000, freq=dv(a.impr,a.reach), cpm=dv(a.spend,a.impr)*1000;
    var cards='';
    cards+=kpiCard(true,'Alcance'+(isTudo?'':' (aprox.)'),intf(a.reach),
      subRow('Custo/mil alcance',money(cpr),trendHTML(cpr,pcpr,false))
      +subRow('Frequência',nf1.format(freq)+'x','')
      +subRow('Impressões',intf(a.impr),''));
    cards+=kpiCard(false,'Impressões',intf(a.impr), subRow('CPM',money(cpm),trendHTML(cpm,dv(p.spend,p.impr)*1000,false)));
    cards+=kpiCard(false,'Cliques no link',intf(a.clicks), subRow('CPC',a.clicks?money(dv(a.spend,a.clicks)):'—',''));
    q('kpiCol').innerHTML=hero+cards;
    var mi=q('metaInp'); if(mi){ mi.addEventListener('change',function(){ var v=parseFloat(mi.value); if(isFinite(v)&&v>0){setMeta(v);renderKpiCol(a,p,isTudo);} }); }
  }
  function tipReach(d){ return '<div class="tt-d">'+fmtBR(d.date)+'</div><div class="tt-r"><span style="color:var(--teal)">Alcance</span><b>'+intf(d.reach)+'</b></div><div class="tt-sub">Gasto '+money0(d.spend)+' · Freq '+nf1.format(d.freq||dv(d.impr,d.reach))+'x</div>'; }
  function tipCpr(d){ var cpr=dv(d.spend,d.reach)*1000; return '<div class="tt-d">'+fmtBR(d.date)+'</div><div class="tt-r"><span style="color:var(--gold2)">Investimento</span><b>'+money0(d.spend)+'</b></div><div class="tt-r"><span style="color:#E8A400">Custo/mil alc.</span><b>'+money(cpr)+'</b></div>'; }
  function barChart(elId,days,valFn,color,legend,tipFn){
    var W=600,H=210,pl=34,pr=10,pt=12,pb=22,pw=W-pl-pr,ph=H-pt-pb,base=pt+ph;
    var maxV=Math.max.apply(null,days.map(valFn).concat([1])); var n=days.length||1,gw=pw/n,bw=Math.max(2,Math.min(15,gw*0.5));
    var s='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid meet">';
    [0,0.5,1].forEach(function(f){ var y=pt+ph*(1-f); s+='<line x1="'+pl+'" y1="'+y+'" x2="'+(W-pr)+'" y2="'+y+'" style="stroke:var(--grid)" stroke-dasharray="2 3"/><text x="'+(pl-4)+'" y="'+(y+3)+'" text-anchor="end" style="fill:var(--muted)" font-size="9">'+intf(maxV*f)+'</text>'; });
    days.forEach(function(d,i){ var xc=pl+gw*i+gw/2, v=valFn(d), vh=ph*dv(v,maxV); if(v>0) s+='<rect x="'+(xc-bw/2).toFixed(1)+'" y="'+(base-vh).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+vh.toFixed(1)+'" rx="1.5" fill="'+color+'"/>'; });
    xticksM(days).forEach(function(i){ var xc=pl+gw*i+gw/2; s+='<text x="'+xc.toFixed(1)+'" y="'+(H-6)+'" text-anchor="middle" style="fill:var(--muted)" font-size="9">'+fmtBR(days[i].date)+'</text>'; });
    s+=hitRectsM(days,pl,gw,pt,ph)+'</svg>';
    q(elId).innerHTML='<div class="chart">'+s+'</div><div class="chart-legend"><span><span class="dot" style="background:'+color+'"></span>'+legend+'</span></div>';
    bindHitsM(q(elId),days,tipFn);
  }
  function spendLineChart(elId,days,lineFn,lineLabel,tipFn){
    var W=600,H=210,pl=34,pr=38,pt=12,pb=22,pw=W-pl-pr,ph=H-pt-pb,base=pt+ph;
    var maxS=Math.max.apply(null,days.map(function(d){return d.spend||0;}).concat([1]));
    var lv=days.map(lineFn); var maxL=Math.max.apply(null,lv.filter(function(x){return x!=null;}).concat([1]));
    var n=days.length||1,gw=pw/n,bw=Math.max(2,Math.min(15,gw*0.55));
    var s='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid meet">';
    [0,0.5,1].forEach(function(f){ var y=pt+ph*(1-f); s+='<line x1="'+pl+'" y1="'+y+'" x2="'+(W-pr)+'" y2="'+y+'" style="stroke:var(--grid)" stroke-dasharray="2 3"/><text x="'+(pl-4)+'" y="'+(y+3)+'" text-anchor="end" style="fill:var(--muted)" font-size="9">'+intf(maxS*f)+'</text><text x="'+(W-pr+4)+'" y="'+(y+3)+'" text-anchor="start" fill="#E8A400" font-size="9">'+nf1.format(maxL*f)+'</text>'; });
    days.forEach(function(d,i){ var xc=pl+gw*i+gw/2, sh=ph*dv(d.spend,maxS); if(d.spend>0) s+='<rect x="'+(xc-bw/2).toFixed(1)+'" y="'+(base-sh).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+sh.toFixed(1)+'" rx="1.5" fill="rgba(227,73,72,.38)"/>'; });
    var pts=[]; days.forEach(function(d,i){ if(lv[i]!=null&&isFinite(lv[i])){ var xc=pl+gw*i+gw/2, y=base-ph*dv(lv[i],maxL); pts.push([xc,y]); } });
    if(pts.length>1){ s+='<path d="M'+pts.map(function(pp){return pp[0].toFixed(1)+' '+pp[1].toFixed(1);}).join(' L')+'" fill="none" stroke="#E8A400" stroke-width="2"/>'; }
    pts.forEach(function(pp){ s+='<circle cx="'+pp[0].toFixed(1)+'" cy="'+pp[1].toFixed(1)+'" r="2.6" fill="#E8A400"/>'; });
    xticksM(days).forEach(function(i){ var xc=pl+gw*i+gw/2; s+='<text x="'+xc.toFixed(1)+'" y="'+(H-6)+'" text-anchor="middle" style="fill:var(--muted)" font-size="9">'+fmtBR(days[i].date)+'</text>'; });
    s+=hitRectsM(days,pl,gw,pt,ph)+'</svg>';
    q(elId).innerHTML='<div class="chart">'+s+'</div><div class="chart-legend"><span><span class="dot" style="background:rgba(227,73,72,.6)"></span>Investimento</span><span><span class="ln" style="background:#E8A400"></span>'+lineLabel+'</span></div>';
    bindHitsM(q(elId),days,tipFn);
  }
  function renderDaily(rng){
    var rows=daysInRange(rng).slice().sort(function(a,b){return b.date.localeCompare(a.date);});
    var maxS=Math.max.apply(null,rows.map(function(r){return r.spend||0;}).concat([1]));
    var maxR=Math.max.apply(null,rows.map(function(r){return r.reach||0;}).concat([1]));
    var head='<thead><tr><th>Dia</th><th>Gasto</th><th>Alcance</th><th>Freq</th><th>Impr.</th><th>CPM</th><th>Custo/mil alc.</th></tr></thead>';
    var body=rows.map(function(r){ var cpr=dv(r.spend,r.reach)*1000, cpm=dv(r.spend,r.impr)*1000, freq=r.freq||dv(r.impr,r.reach);
      return '<tr><td>'+fmtBR(r.date)+'</td><td class="num"><span class="heatcell" style="'+heatBg('227,73,72',r.spend/maxS)+'">'+money0(r.spend)+'</span></td>'
        +'<td class="num"><span class="heatcell" style="'+heatBg('52,211,176',r.reach/maxR)+'">'+intf(r.reach)+'</span></td>'
        +'<td class="num">'+nf1.format(freq)+'x</td><td class="num">'+intf(r.impr)+'</td><td class="num">'+money(cpm)+'</td><td class="num">'+money(cpr)+'</td></tr>'; }).join('');
    if(!rows.length) body='<tr><td colspan="7" class="empty">Sem dados no período.</td></tr>';
    q('dailyTbl').innerHTML=head+'<tbody>'+body+'</tbody>';
  }
  function prettyNode(c){ return c==='SEM_RASTREIO'?'— sem rastreio —':c; }
  function newNode(name,full){ return {name:name,full:full,spend:0,impr:0,reach:0,clicks:0,kids:{}}; }
  function accum(n,r){ n.spend+=r.spend||0;n.impr+=r.impr||0;n.reach+=r.reach||0;n.clicks+=r.clicks||0; }
  function buildTree(rows){ var c={}; rows.forEach(function(r){ var cn=c[r.campaign]||(c[r.campaign]=newNode(prettyNode(r.campaign),r.campaign)); accum(cn,r); var sn=cn.kids[r.adset]||(cn.kids[r.adset]=newNode(prettyNode(r.adset),r.adset)); accum(sn,r); var an=sn.kids[r.ad]||(sn.kids[r.ad]=newNode(prettyNode(r.ad),r.ad)); accum(an,r); }); return c; }
  function metricsCells(n){ var cpr=dv(n.spend,n.reach)*1000, cpm=dv(n.spend,n.impr)*1000, freq=dv(n.impr,n.reach);
    return '<td class="num">'+money0(n.spend)+'</td><td class="num">'+intf(n.reach)+'</td><td class="num">'+nf1.format(freq)+'x</td><td class="num">'+intf(n.impr)+'</td><td class="num">'+money(cpm)+'</td><td class="num">'+money(cpr)+'</td>'; }
  function treeRow(n,lvl,tkey,hasKids){ var caret=hasKids?'<span class="caret'+(treeExpanded[tkey]?' open':'')+'">▶</span>':'<span class="caret" style="opacity:.2">•</span>'; return '<tr class="lvl'+lvl+(hasKids?' parent':'')+'" data-key="'+encodeURIComponent(tkey)+'"><td><span class="name" title="'+esc(n.full||n.name)+'">'+caret+' '+esc(n.name)+'</span></td>'+metricsCells(n)+'</tr>'; }
  function sortKids(obj){ return Object.keys(obj).sort(function(x,y){ return obj[y].reach-obj[x].reach || obj[y].spend-obj[x].spend; }); }
  function renderTree(){ var rows=grain.slice(); var camps=buildTree(rows), order=sortKids(camps);
    if(!treeInited){ order.forEach(function(cK){ treeExpanded['c:'+cK]=true; }); treeInited=true; }
    var head='<thead><tr><th>Campanha › Conjunto › Anúncio</th><th>Gasto</th><th>Alcance</th><th>Freq</th><th>Impr.</th><th>CPM</th><th>Custo/mil alc.</th></tr></thead>';
    var out=[]; order.forEach(function(cK){ var c=camps[cK],cKey='c:'+cK,cHas=Object.keys(c.kids).length>0; out.push(treeRow(c,0,cKey,cHas));
      if(treeExpanded[cKey]){ sortKids(c.kids).forEach(function(sK){ var sN=c.kids[sK],sKey=cKey+'|s:'+sK,sHas=Object.keys(sN.kids).length>0; out.push(treeRow(sN,1,sKey,sHas));
        if(treeExpanded[sKey]){ sortKids(sN.kids).forEach(function(aK){ out.push(treeRow(sN.kids[aK],2,sKey+'|a:'+aK,false)); }); } }); } });
    if(!out.length) out.push('<tr><td colspan="7" class="empty">Sem dados.</td></tr>');
    q('treeTbl').innerHTML=head+'<tbody>'+out.join('')+'</tbody>';
    q('treeLegend').innerHTML='<span style="color:var(--muted2)">ordenado por alcance · período completo (agregado)</span>';
    Array.prototype.forEach.call(q('treeTbl').querySelectorAll('tr.parent'),function(tr){ tr.addEventListener('click',function(){ var k=decodeURIComponent(tr.getAttribute('data-key')); treeExpanded[k]=!treeExpanded[k]; renderTree(); }); });
  }
  function periodsHTML(){ return PRESETS.filter(function(p){return p.k!=='leads';}).map(function(p){return '<button data-k="'+p.k+'" class="pbtn">'+p.label+'</button>';}).join('')+'<span class="daterange" id="aq-daterange"><span class="dr-l">De</span> <input type="date" id="aq-dtDe" min="'+minDate+'" max="'+maxDate+'"> <span class="dr-l">até</span> <input type="date" id="aq-dtAte" min="'+minDate+'" max="'+maxDate+'"></span>'; }
  function syncPeriodUI(){ var rng=rangeFor(period); Array.prototype.forEach.call(q('periods').querySelectorAll('.pbtn'),function(b){ b.classList.toggle('on', period===b.getAttribute('data-k')); }); var dr=q('daterange'); if(dr) dr.classList.toggle('on', period==='custom'); var de=q('dtDe'),ate=q('dtAte'); if(de&&ate){de.value=rng[0];ate.value=rng[1];} }
  function draw(){ var isTudo=(period==='tudo'); var rng=rangeFor(period), a=agg(rng,isTudo), p=agg(prevRange(rng),false), days=daysInRange(rng);
    renderKpiCol(a,p,isTudo); barChart('chartReach',days,function(d){return d.reach||0;},'var(--teal)','Alcance por dia',tipReach); spendLineChart('chartInvest',days,function(d){return dv(d.spend,d.reach)*1000;},'Custo/mil alcance',tipCpr); renderDaily(rng); renderTree(); }
  document.getElementById('tab-aquecimento').innerHTML=
    '<div class="coverage">Campanha de <b>ALCANCE</b> (Aquecimento · tag E1-DIST) · dados <b>via MCP do Meta</b> (CA 01 - Giacobelli) · métricas: <b>alcance, frequência, CPM e custo por mil alcançados</b> · imposto ×1,1385 · <b>alcance do período total = alcance único real</b> (recortes de data somam o diário) · '+fmtBR(minDate)+' → '+fmtBR(maxDate)+'</div>'
    +'<div class="subhead"><div style="font-size:13px;color:var(--ink2);font-weight:700">Aquecimento · alcance</div><div class="periods" id="aq-periods"></div></div>'
    +'<div class="funil-grid"><div class="kpi-col" id="aq-kpiCol"></div><div class="chart-col">'
      +'<div class="card"><div class="card-h">Alcance por dia <span class="hint">contas Meta alcançadas</span></div><div id="aq-chartReach"></div></div>'
      +'<div class="card"><div class="card-h">Investimento x Custo/mil alcance <span class="hint">barras = gasto · linha = custo por mil pessoas</span></div><div id="aq-chartInvest"></div></div>'
    +'</div></div>'
    +'<div class="card"><div class="card-h">Visão diária <span class="hint">mais recente no topo · cor mais forte = maior no período</span></div><div class="table-scroll"><table class="tbl" id="aq-dailyTbl"></table></div></div>'
    +'<div class="card"><div class="card-h">Otimização — Campanha › Conjunto › Anúncio <span class="hint">clique p/ abrir · período completo (agregado)</span></div><div class="tree-legend" id="aq-treeLegend"></div><div class="table-scroll"><table class="tbl tree" id="aq-treeTbl"></table></div></div>';
  q('periods').innerHTML=periodsHTML();
  Array.prototype.forEach.call(q('periods').querySelectorAll('.pbtn'),function(b){ b.addEventListener('click',function(){ period=b.getAttribute('data-k'); customRange=null; syncPeriodUI(); draw(); }); });
  var de=q('dtDe'),ate=q('dtAte'); function onDate(){ var s=de.value,e=ate.value; if(!s||!e)return; if(s>e){var t=s;s=e;e=t;} if(s<minDate)s=minDate; if(e>maxDate)e=maxDate; customRange=[s,e]; period='custom'; syncPeriodUI(); draw(); } de.addEventListener('change',onDate); ate.addEventListener('change',onDate);
  syncPeriodUI(); draw();
}

/* =====================================================================
   ABA SEGUIDORES — engajamento / visitas ao perfil (dados via MCP do Meta)
   OBS: Meta nao expoe "seguidores" na API de ads; a campanha otimiza VISITAS AO PERFIL.
   ===================================================================== */
function mountSeguidores(){
  var fd=D.seg||{}; var daily=arr(fd.daily), grain=arr(fd.grain), T=fd.totals||{};
  var allDates=daily.map(function(d){return d.date;}).filter(isDate).sort();
  var maxDate=fd.dateMax||allDates[allDates.length-1]||''; var minDate=fd.dateMin||allDates[0]||'';
  var period='tudo', customRange=null, treeExpanded={}, treeInited=false;
  function q(id){ return document.getElementById('seg-'+id); }
  function rangeFor(k){ if(k==='custom'&&customRange)return customRange; if(k==='hoje')return[maxDate,maxDate]; if(k==='ontem'){var y=addDays(maxDate,-1);return[y,y];} if(k==='7d')return[addDays(maxDate,-6),maxDate]; if(k==='30d')return[addDays(maxDate,-29),maxDate]; return[minDate,maxDate]; }
  function prevRange(rng){ var len=daysBetween(rng[0],rng[1])+1; var pe=addDays(rng[0],-1); return [addDays(pe,-(len-1)),pe]; }
  function daysInRange(rng){ return daily.filter(function(d){return isDate(d.date)&&inRange(d.date,rng);}).sort(function(a,b){return a.date.localeCompare(b.date);}); }
  function agg(rng,isTudo){ if(isTudo)return{spend:T.spend||0,impr:T.impr||0,reach:T.reach||0,clicks:T.clicks||0,pageEng:T.pageEng||0,visits:T.visits||0};
    var o={spend:0,impr:0,reach:0,clicks:0,pageEng:0,visits:0}; daysInRange(rng).forEach(function(d){o.spend+=d.spend||0;o.impr+=d.impr||0;o.reach+=d.reach||0;o.clicks+=d.clicks||0;o.pageEng+=d.pageEng||0;o.visits+=d.visits||0;}); return o; }
  function getMeta(){ var v=parseFloat(localStorage.getItem('sala_seg_meta')); return (isFinite(v)&&v>0)?v:1000; }
  function setMeta(v){ try{localStorage.setItem('sala_seg_meta',v);}catch(e){} }
  function cpvClass(v){ if(v==null||!isFinite(v)||v<=0) return 'cpl-n'; if(v<=1) return 'cpl-g'; if(v<=3) return 'cpl-a'; return 'cpl-r'; }
  function subRow(l,v,tr){ return '<div class="sub-row"><span class="s-l">'+l+'</span><span class="s-v">'+v+(tr||'')+'</span></div>'; }
  function kpiCard(hl,label,val,subs){ return '<div class="kpi-card'+(hl?' hl':'')+'"><div class="kpi-main"><div class="m-lab">'+label+'</div><div class="m-val">'+val+'</div></div><div class="kpi-sub">'+subs+'</div></div>'; }
  function renderKpiCol(a,p,isTudo){
    var meta=getMeta(), goal=meta>0?a.spend/meta*100:0;
    var hero='<div class="kpi-hero"><div class="h-top"><div><div class="h-lab">Investimento com imposto</div><div class="h-val">'+money(a.spend)+'</div></div>'
      +'<div class="meta-inp">Meta R$ <input id="seg-metaInp" type="number" min="0" step="200" value="'+meta+'"></div></div>'
      +'<div class="goal-wrap"><div class="goal-track"><span style="width:'+Math.min(100,goal).toFixed(1)+'%"></span></div>'
      +'<div class="goal-meta"><span class="goal-pct">'+pct(goal)+' da meta</span><span>Meta '+money0(meta)+'</span></div></div></div>';
    var cpv=dv(a.spend,a.visits), pcpv=dv(p.spend,p.visits), cpe=dv(a.spend,a.pageEng), cpm=dv(a.spend,a.impr)*1000, ctr=dv(a.clicks,a.impr)*100;
    var cards='';
    cards+=kpiCard(true,'Visitas ao perfil',intf(a.visits),
      subRow('Custo/visita',a.visits?money(cpv):'—',trendHTML(cpv,pcpv,false))
      +subRow('Engajamentos',intf(a.pageEng),'')
      +subRow('Custo/engaj.',a.pageEng?money(cpe):'—',''));
    cards+=kpiCard(false,'Alcance'+(isTudo?'':' (aprox.)'),intf(a.reach), subRow('CPM',money(cpm),trendHTML(cpm,dv(p.spend,p.impr)*1000,false))+subRow('Impressões',intf(a.impr),''));
    cards+=kpiCard(false,'Cliques no link',intf(a.clicks), subRow('CTR',pct(ctr),trendHTML(dv(a.clicks,a.impr),dv(p.clicks,p.impr),true))+subRow('CPC',a.clicks?money(dv(a.spend,a.clicks)):'—',''));
    q('kpiCol').innerHTML=hero+cards;
    var mi=q('metaInp'); if(mi){ mi.addEventListener('change',function(){ var v=parseFloat(mi.value); if(isFinite(v)&&v>0){setMeta(v);renderKpiCol(a,p,isTudo);} }); }
  }
  function tipVis(d){ return '<div class="tt-d">'+fmtBR(d.date)+'</div><div class="tt-r"><span style="color:var(--teal)">Visitas ao perfil</span><b>'+intf(d.visits)+'</b></div><div class="tt-sub">Gasto '+money0(d.spend)+' · Engaj '+intf(d.pageEng)+'</div>'; }
  function tipCpv(d){ var cpv=dv(d.spend,d.visits); return '<div class="tt-d">'+fmtBR(d.date)+'</div><div class="tt-r"><span style="color:var(--gold2)">Investimento</span><b>'+money0(d.spend)+'</b></div><div class="tt-r"><span style="color:#E8A400">Custo/visita</span><b>'+(d.visits?money(cpv):'—')+'</b></div>'; }
  function barChart(elId,days,valFn,color,legend,tipFn){
    var W=600,H=210,pl=34,pr=10,pt=12,pb=22,pw=W-pl-pr,ph=H-pt-pb,base=pt+ph;
    var maxV=Math.max.apply(null,days.map(valFn).concat([1])); var n=days.length||1,gw=pw/n,bw=Math.max(2,Math.min(18,gw*0.5));
    var s='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid meet">';
    [0,0.5,1].forEach(function(f){ var y=pt+ph*(1-f); s+='<line x1="'+pl+'" y1="'+y+'" x2="'+(W-pr)+'" y2="'+y+'" style="stroke:var(--grid)" stroke-dasharray="2 3"/><text x="'+(pl-4)+'" y="'+(y+3)+'" text-anchor="end" style="fill:var(--muted)" font-size="9">'+intf(maxV*f)+'</text>'; });
    days.forEach(function(d,i){ var xc=pl+gw*i+gw/2, v=valFn(d), vh=ph*dv(v,maxV); if(v>0) s+='<rect x="'+(xc-bw/2).toFixed(1)+'" y="'+(base-vh).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+vh.toFixed(1)+'" rx="1.5" fill="'+color+'"/>'; });
    xticksM(days).forEach(function(i){ var xc=pl+gw*i+gw/2; s+='<text x="'+xc.toFixed(1)+'" y="'+(H-6)+'" text-anchor="middle" style="fill:var(--muted)" font-size="9">'+fmtBR(days[i].date)+'</text>'; });
    s+=hitRectsM(days,pl,gw,pt,ph)+'</svg>';
    q(elId).innerHTML='<div class="chart">'+s+'</div><div class="chart-legend"><span><span class="dot" style="background:'+color+'"></span>'+legend+'</span></div>';
    bindHitsM(q(elId),days,tipFn);
  }
  function spendLineChart(elId,days,lineFn,lineLabel,tipFn){
    var W=600,H=210,pl=34,pr=38,pt=12,pb=22,pw=W-pl-pr,ph=H-pt-pb,base=pt+ph;
    var maxS=Math.max.apply(null,days.map(function(d){return d.spend||0;}).concat([1]));
    var lv=days.map(lineFn); var maxL=Math.max.apply(null,lv.filter(function(x){return x!=null&&isFinite(x);}).concat([1]));
    var n=days.length||1,gw=pw/n,bw=Math.max(2,Math.min(18,gw*0.55));
    var s='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid meet">';
    [0,0.5,1].forEach(function(f){ var y=pt+ph*(1-f); s+='<line x1="'+pl+'" y1="'+y+'" x2="'+(W-pr)+'" y2="'+y+'" style="stroke:var(--grid)" stroke-dasharray="2 3"/><text x="'+(pl-4)+'" y="'+(y+3)+'" text-anchor="end" style="fill:var(--muted)" font-size="9">'+intf(maxS*f)+'</text><text x="'+(W-pr+4)+'" y="'+(y+3)+'" text-anchor="start" fill="#E8A400" font-size="9">'+nf2.format(maxL*f)+'</text>'; });
    days.forEach(function(d,i){ var xc=pl+gw*i+gw/2, sh=ph*dv(d.spend,maxS); if(d.spend>0) s+='<rect x="'+(xc-bw/2).toFixed(1)+'" y="'+(base-sh).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+sh.toFixed(1)+'" rx="1.5" fill="rgba(227,73,72,.38)"/>'; });
    var pts=[]; days.forEach(function(d,i){ if(lv[i]!=null&&isFinite(lv[i])){ var xc=pl+gw*i+gw/2, y=base-ph*dv(lv[i],maxL); pts.push([xc,y]); } });
    if(pts.length>1){ s+='<path d="M'+pts.map(function(pp){return pp[0].toFixed(1)+' '+pp[1].toFixed(1);}).join(' L')+'" fill="none" stroke="#E8A400" stroke-width="2"/>'; }
    pts.forEach(function(pp){ s+='<circle cx="'+pp[0].toFixed(1)+'" cy="'+pp[1].toFixed(1)+'" r="2.6" fill="#E8A400"/>'; });
    xticksM(days).forEach(function(i){ var xc=pl+gw*i+gw/2; s+='<text x="'+xc.toFixed(1)+'" y="'+(H-6)+'" text-anchor="middle" style="fill:var(--muted)" font-size="9">'+fmtBR(days[i].date)+'</text>'; });
    s+=hitRectsM(days,pl,gw,pt,ph)+'</svg>';
    q(elId).innerHTML='<div class="chart">'+s+'</div><div class="chart-legend"><span><span class="dot" style="background:rgba(227,73,72,.6)"></span>Investimento</span><span><span class="ln" style="background:#E8A400"></span>'+lineLabel+'</span></div>';
    bindHitsM(q(elId),days,tipFn);
  }
  function renderDaily(rng){
    var rows=daysInRange(rng).slice().sort(function(a,b){return b.date.localeCompare(a.date);});
    var maxS=Math.max.apply(null,rows.map(function(r){return r.spend||0;}).concat([1]));
    var maxV=Math.max.apply(null,rows.map(function(r){return r.visits||0;}).concat([1]));
    var head='<thead><tr><th>Dia</th><th>Gasto</th><th>Impr.</th><th>Alcance</th><th>Cliques</th><th>Engaj.</th><th>Visitas perfil</th><th>Custo/visita</th><th>CPM</th></tr></thead>';
    var body=rows.map(function(r){ var cpv=dv(r.spend,r.visits), cpm=dv(r.spend,r.impr)*1000;
      return '<tr><td>'+fmtBR(r.date)+'</td><td class="num"><span class="heatcell" style="'+heatBg('227,73,72',r.spend/maxS)+'">'+money0(r.spend)+'</span></td>'
        +'<td class="num">'+intf(r.impr)+'</td><td class="num">'+intf(r.reach)+'</td><td class="num">'+intf(r.clicks)+'</td><td class="num">'+intf(r.pageEng)+'</td>'
        +'<td class="num"><span class="heatcell" style="'+heatBg('52,211,176',r.visits/maxV)+'">'+(r.visits||'·')+'</span></td>'
        +'<td class="num">'+(r.visits?'<span class="cpl-pill '+cpvClass(cpv)+'">'+money(cpv)+'</span>':'—')+'</td><td class="num">'+money(cpm)+'</td></tr>'; }).join('');
    if(!rows.length) body='<tr><td colspan="9" class="empty">Sem dados no período.</td></tr>';
    q('dailyTbl').innerHTML=head+'<tbody>'+body+'</tbody>';
  }
  function prettyNode(c){ return c==='SEM_RASTREIO'?'— sem rastreio —':c; }
  function newNode(name,full){ return {name:name,full:full,spend:0,impr:0,reach:0,clicks:0,pageEng:0,visits:0,kids:{}}; }
  function accum(n,r){ n.spend+=r.spend||0;n.impr+=r.impr||0;n.reach+=r.reach||0;n.clicks+=r.clicks||0;n.pageEng+=r.pageEng||0;n.visits+=r.visits||0; }
  function buildTree(rows){ var c={}; rows.forEach(function(r){ var cn=c[r.campaign]||(c[r.campaign]=newNode(prettyNode(r.campaign),r.campaign)); accum(cn,r); var sn=cn.kids[r.adset]||(cn.kids[r.adset]=newNode(prettyNode(r.adset),r.adset)); accum(sn,r); var an=sn.kids[r.ad]||(sn.kids[r.ad]=newNode(prettyNode(r.ad),r.ad)); accum(an,r); }); return c; }
  function metricsCells(n){ var cpv=dv(n.spend,n.visits), ctr=dv(n.clicks,n.impr)*100;
    return '<td class="num">'+money0(n.spend)+'</td><td class="num">'+intf(n.reach)+'</td><td class="num">'+intf(n.clicks)+'</td><td class="num">'+intf(n.pageEng)+'</td>'
      +'<td class="num qcell">'+(n.visits||'·')+'</td><td class="num">'+(n.visits?'<span class="cpl-pill '+cpvClass(cpv)+'">'+money(cpv)+'</span>':'—')+'</td><td class="num">'+pct(ctr)+'</td>'; }
  function treeRow(n,lvl,tkey,hasKids){ var caret=hasKids?'<span class="caret'+(treeExpanded[tkey]?' open':'')+'">▶</span>':'<span class="caret" style="opacity:.2">•</span>'; return '<tr class="lvl'+lvl+(hasKids?' parent':'')+'" data-key="'+encodeURIComponent(tkey)+'"><td><span class="name" title="'+esc(n.full||n.name)+'">'+caret+' '+esc(n.name)+'</span></td>'+metricsCells(n)+'</tr>'; }
  function sortKids(obj){ return Object.keys(obj).sort(function(x,y){ return obj[y].visits-obj[x].visits || obj[y].spend-obj[x].spend; }); }
  function renderTree(){ var rows=grain.slice(); var camps=buildTree(rows), order=sortKids(camps);
    if(!treeInited){ order.forEach(function(cK){ treeExpanded['c:'+cK]=true; }); treeInited=true; }
    var head='<thead><tr><th>Campanha › Conjunto › Anúncio</th><th>Gasto</th><th>Alcance</th><th>Cliques</th><th>Engaj.</th><th>Visitas</th><th>Custo/visita</th><th>CTR</th></tr></thead>';
    var out=[]; order.forEach(function(cK){ var c=camps[cK],cKey='c:'+cK,cHas=Object.keys(c.kids).length>0; out.push(treeRow(c,0,cKey,cHas));
      if(treeExpanded[cKey]){ sortKids(c.kids).forEach(function(sK){ var sN=c.kids[sK],sKey=cKey+'|s:'+sK,sHas=Object.keys(sN.kids).length>0; out.push(treeRow(sN,1,sKey,sHas));
        if(treeExpanded[sKey]){ sortKids(sN.kids).forEach(function(aK){ out.push(treeRow(sN.kids[aK],2,sKey+'|a:'+aK,false)); }); } }); } });
    if(!out.length) out.push('<tr><td colspan="8" class="empty">Sem dados.</td></tr>');
    q('treeTbl').innerHTML=head+'<tbody>'+out.join('')+'</tbody>';
    q('treeLegend').innerHTML='<span><span class="dot" style="background:var(--teal)"></span>Visitas ao perfil</span><span style="color:var(--muted2)">ordenado por visitas · período completo (agregado)</span>';
    Array.prototype.forEach.call(q('treeTbl').querySelectorAll('tr.parent'),function(tr){ tr.addEventListener('click',function(){ var k=decodeURIComponent(tr.getAttribute('data-key')); treeExpanded[k]=!treeExpanded[k]; renderTree(); }); });
  }
  function periodsHTML(){ return PRESETS.filter(function(p){return p.k!=='leads';}).map(function(p){return '<button data-k="'+p.k+'" class="pbtn">'+p.label+'</button>';}).join('')+'<span class="daterange" id="seg-daterange"><span class="dr-l">De</span> <input type="date" id="seg-dtDe" min="'+minDate+'" max="'+maxDate+'"> <span class="dr-l">até</span> <input type="date" id="seg-dtAte" min="'+minDate+'" max="'+maxDate+'"></span>'; }
  function syncPeriodUI(){ var rng=rangeFor(period); Array.prototype.forEach.call(q('periods').querySelectorAll('.pbtn'),function(b){ b.classList.toggle('on', period===b.getAttribute('data-k')); }); var dr=q('daterange'); if(dr) dr.classList.toggle('on', period==='custom'); var de=q('dtDe'),ate=q('dtAte'); if(de&&ate){de.value=rng[0];ate.value=rng[1];} }
  function draw(){ var isTudo=(period==='tudo'); var rng=rangeFor(period), a=agg(rng,isTudo), p=agg(prevRange(rng),false), days=daysInRange(rng);
    renderKpiCol(a,p,isTudo); barChart('chartVis',days,function(d){return d.visits||0;},'var(--teal)','Visitas ao perfil por dia',tipVis); spendLineChart('chartInvest',days,function(d){return dv(d.spend,d.visits);},'Custo/visita',tipCpv); renderDaily(rng); renderTree(); }
  document.getElementById('tab-seguidores').innerHTML=
    '<div class="coverage">Campanha de <b>ENGAJAMENTO</b> (Seguidores · tag C1) · dados <b>via MCP do Meta</b> (CA 01 - Giacobelli) · ⚠️ o Meta <b>não expõe seguidores líquidos na API</b> — a campanha otimiza <b>visitas ao perfil do Instagram</b>, então a métrica principal aqui é <b>visitas ao perfil</b> (+ engajamento) · imposto ×1,1385 · '+fmtBR(minDate)+' → '+fmtBR(maxDate)+'</div>'
    +'<div class="subhead"><div style="font-size:13px;color:var(--ink2);font-weight:700">Seguidores · visitas ao perfil</div><div class="periods" id="seg-periods"></div></div>'
    +'<div class="funil-grid"><div class="kpi-col" id="seg-kpiCol"></div><div class="chart-col">'
      +'<div class="card"><div class="card-h">Visitas ao perfil por dia <span class="hint">cliques que foram ao perfil do IG</span></div><div id="seg-chartVis"></div></div>'
      +'<div class="card"><div class="card-h">Investimento x Custo/visita <span class="hint">barras = gasto · linha = custo por visita</span></div><div id="seg-chartInvest"></div></div>'
    +'</div></div>'
    +'<div class="card"><div class="card-h">Visão diária <span class="hint">mais recente no topo · cor mais forte = maior no período</span></div><div class="table-scroll"><table class="tbl" id="seg-dailyTbl"></table></div></div>'
    +'<div class="card"><div class="card-h">Otimização — Campanha › Conjunto › Anúncio <span class="hint">clique p/ abrir · período completo (agregado)</span></div><div class="tree-legend" id="seg-treeLegend"></div><div class="table-scroll"><table class="tbl tree" id="seg-treeTbl"></table></div></div>';
  q('periods').innerHTML=periodsHTML();
  Array.prototype.forEach.call(q('periods').querySelectorAll('.pbtn'),function(b){ b.addEventListener('click',function(){ period=b.getAttribute('data-k'); customRange=null; syncPeriodUI(); draw(); }); });
  var de=q('dtDe'),ate=q('dtAte'); function onDate(){ var s=de.value,e=ate.value; if(!s||!e)return; if(s>e){var t=s;s=e;e=t;} if(s<minDate)s=minDate; if(e>maxDate)e=maxDate; customRange=[s,e]; period='custom'; syncPeriodUI(); draw(); } de.addEventListener('change',onDate); ate.addEventListener('change',onDate);
  syncPeriodUI(); draw();
}

/* =====================================================================
   ABA CAFÉ — funil de captação (2 campanhas) · dados via MCP do Meta (data-cafe.js)
   grão = anúncio × dia → tudo filtra por data e por campanha (inclusive a árvore)
   Conversão (régua da agência): campanha de SITE = leads ÷ LPV · campanha de FORM nativo = leads ÷ cliques
   ===================================================================== */
function mountCafe(){
  var C=window.SALA_CAFE||{}, camps=arr(C.campaigns), grain=arr(C.grain);
  var byKey={}; camps.forEach(function(c){ byKey[c.key]=c; });
  var minDate=C.dateMin||'', maxDate=C.dateMax||'';
  var period='tudo', customRange=null, campSel='all', treeExpanded={}, treeInited=false;
  function q(id){ return document.getElementById('cafe-'+id); }
  function rangeFor(k){ if(k==='custom'&&customRange)return customRange; if(k==='hoje')return[maxDate,maxDate]; if(k==='ontem'){var y=addDays(maxDate,-1);return[y,y];} if(k==='7d')return[addDays(maxDate,-6),maxDate]; if(k==='30d')return[addDays(maxDate,-29),maxDate]; return[minDate,maxDate]; }
  function prevRange(rng){ var len=daysBetween(rng[0],rng[1])+1; var pe=addDays(rng[0],-1); return [addDays(pe,-(len-1)),pe]; }
  function zero(){ return {spend:0,impr:0,reach:0,clicks:0,lpv:0,leads:0,lpLeads:0,lpLpv:0,fLeads:0,fClicks:0}; }
  function add(o,r){ o.spend+=r.spend||0;o.impr+=r.impr||0;o.reach+=r.reach||0;o.clicks+=r.clicks||0;o.lpv+=r.lpv||0;o.leads+=r.leads||0;
    if(r.camp==='form'){ o.fLeads+=r.leads||0; o.fClicks+=r.clicks||0; } else { o.lpLeads+=r.leads||0; o.lpLpv+=r.lpv||0; } }
  function rowsIn(rng){ return grain.filter(function(r){ return inRange(r.date,rng) && (campSel==='all'||r.camp===campSel); }); }
  function agg(rng,isTudo){ var o=zero(); rowsIn(rng).forEach(function(r){ add(o,r); });
    if(isTudo){ var re=0; camps.forEach(function(c){ if(campSel==='all'||c.key===campSel) re+=(c.totals&&c.totals.reach)||0; }); o.reach=re; o.reachExact=true; }
    return o; }
  function daysIn(rng){ var m={}; rowsIn(rng).forEach(function(r){ add(m[r.date]||(m[r.date]=zero()),r); });
    var out=[], d=rng[0]; while(d<=rng[1]){ var x=m[d]||zero(); x.date=d; out.push(x); d=addDays(d,1); } return out; }
  function convLp(o){ return o.lpLpv>0?dv(o.lpLeads,o.lpLpv)*100:null; }
  function convForm(o){ return o.fClicks>0?dv(o.fLeads,o.fClicks)*100:null; }
  function cplClassC(v){ return cplClass(v,35,60); }

  /* ---- KPIs (coluna estilo funil) ---- */
  function subRow(l,v,tr){ return '<div class="sub-row"><span class="s-l">'+l+'</span><span class="s-v">'+v+(tr||'')+'</span></div>'; }
  function kpiCard(hl,label,val,subs){ return '<div class="kpi-card'+(hl?' hl':'')+'"><div class="kpi-main"><div class="m-lab">'+label+'</div><div class="m-val">'+val+'</div></div><div class="kpi-sub">'+subs+'</div></div>'; }
  function renderKpiCol(a,p){
    var hero='<div class="kpi-hero"><div class="h-top"><div><div class="h-lab">Gasto total (com imposto)</div><div class="h-val">'+money(a.spend)+'</div></div></div>'
      +'<div class="goal-meta" style="margin-top:6px"><span>'+(campSel==='all'?'2 campanhas':esc(byKey[campSel].short))+'</span><span>'+trendHTML(a.spend,p.spend,true)+'</span></div></div>';
    var cl=convLp(a), cf=convForm(a), pcl=convLp(p), pcf=convForm(p), cpl=a.leads?dv(a.spend,a.leads):null;
    var cards='';
    cards+=kpiCard(false,'Impressões',intf(a.impr), subRow('CPM',money(dv(a.spend,a.impr)*1000),trendHTML(dv(a.spend,a.impr),dv(p.spend,p.impr),false)));
    cards+=kpiCard(false,'Alcance'+(a.reachExact?'':' <small>(soma)</small>'),intf(a.reach), subRow('Frequência',a.reach?nf2.format(dv(a.impr,a.reach)):'—',''));
    cards+=kpiCard(false,'Cliques no link',intf(a.clicks), subRow('CTR',pct(dv(a.clicks,a.impr)*100),trendHTML(dv(a.clicks,a.impr),dv(p.clicks,p.impr),true))+subRow('CPC',a.clicks?money(dv(a.spend,a.clicks)):'—',trendHTML(dv(a.spend,a.clicks),dv(p.spend,p.clicks),false)));
    cards+=kpiCard(false,'Visitas à página (LPV)',intf(a.lpv), subRow('Custo/LPV',a.lpv?money(dv(a.spend,a.lpv)):'—','')+subRow('Conv. página',cl!=null?pct(cl):'—',trendHTML(cl,pcl,true)));
    cards+=kpiCard(true,'Leads',intf(a.leads), subRow('CPL',cpl!=null?money(cpl):'—',trendHTML(cpl,p.leads?dv(p.spend,p.leads):null,false))
      +subRow('ConvForm (form nativo)',cf!=null?pct(cf):'—',trendHTML(cf,pcf,true)));
    q('kpiCol').innerHTML=hero+cards;
  }

  /* ---- gráficos ---- */
  function tip(d){ return '<div class="tt-d">'+fmtBR(d.date)+'</div>'
    +'<div class="tt-r"><span style="color:var(--c-leads)">Leads</span><b>'+intf(d.leads)+'</b></div>'
    +'<div class="tt-r"><span style="color:var(--c-gasto)">Gasto</span><b>'+money(d.spend)+'</b></div>'
    +'<div class="tt-r"><span>CPL</span><b>'+(d.leads?money(dv(d.spend,d.leads)):'—')+'</b></div>'
    +'<div class="tt-sub">Cliques '+intf(d.clicks)+' · LPV '+intf(d.lpv)+' · CPM '+money(dv(d.spend,d.impr)*1000)+'</div>'; }
  function renderCombo(days){
    var W=600,H=230,pl=30,pr=40,pt=12,pb=22,pw=W-pl-pr,ph=H-pt-pb,base=pt+ph;
    var maxL=Math.max.apply(null,days.map(function(d){return d.leads;}).concat([1]));
    var maxS=Math.max.apply(null,days.map(function(d){return d.spend;}).concat([1]));
    var n=days.length||1,gw=pw/n,bw=Math.max(3,Math.min(22,gw*0.6));
    var s='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid meet">';
    [0,0.5,1].forEach(function(f){ var y=pt+ph*(1-f); s+='<line x1="'+pl+'" y1="'+y+'" x2="'+(W-pr)+'" y2="'+y+'" style="stroke:var(--grid)" stroke-dasharray="2 3"/>'
      +'<text x="'+(pl-4)+'" y="'+(y+3)+'" text-anchor="end" style="fill:var(--muted)" font-size="9">'+Math.round(maxL*f)+'</text>'
      +'<text x="'+(W-pr+4)+'" y="'+(y+3)+'" text-anchor="start" style="fill:var(--c-gasto)" font-size="9">'+Math.round(maxS*f)+'</text>'; });
    days.forEach(function(d,i){ var xc=pl+gw*i+gw/2, vh=ph*dv(d.leads,maxL); if(d.leads>0) s+='<rect x="'+(xc-bw/2).toFixed(1)+'" y="'+(base-vh).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+vh.toFixed(1)+'" rx="2" style="fill:var(--c-leads)"/>'; });
    var pts=days.map(function(d,i){ return [pl+gw*i+gw/2, base-ph*dv(d.spend,maxS)]; });
    if(pts.length>1) s+='<path d="M'+pts.map(function(pp){return pp[0].toFixed(1)+' '+pp[1].toFixed(1);}).join(' L')+'" fill="none" style="stroke:var(--c-gasto)" stroke-width="2"/>';
    pts.forEach(function(pp){ s+='<circle cx="'+pp[0].toFixed(1)+'" cy="'+pp[1].toFixed(1)+'" r="2.6" style="fill:var(--c-gasto)"/>'; });
    xticksM(days).forEach(function(i){ var xc=pl+gw*i+gw/2; s+='<text x="'+xc.toFixed(1)+'" y="'+(H-6)+'" text-anchor="middle" style="fill:var(--muted)" font-size="9">'+fmtBR(days[i].date)+'</text>'; });
    s+=hitRectsM(days,pl,gw,pt,ph)+'</svg>';
    q('combo').innerHTML='<div class="chart">'+s+'</div><div class="chart-legend"><span><span class="dot" style="background:var(--c-leads)"></span>Leads</span><span><span class="ln" style="background:var(--c-gasto)"></span>Gasto (eixo direito)</span></div>';
    bindHitsM(q('combo'),days,tip);
  }
  function renderCpl(days){
    var W=600,H=230,pl=40,pr=10,pt=12,pb=22,pw=W-pl-pr,ph=H-pt-pb,base=pt+ph;
    var cpls=days.map(function(d){ return d.leads>0?dv(d.spend,d.leads):null; });
    var maxC=Math.max.apply(null,cpls.filter(function(x){return x!=null;}).concat([1]));
    var n=days.length||1,gw=pw/n;
    var s='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid meet">';
    [0,0.5,1].forEach(function(f){ var y=pt+ph*(1-f); s+='<line x1="'+pl+'" y1="'+y+'" x2="'+(W-pr)+'" y2="'+y+'" style="stroke:var(--grid)" stroke-dasharray="2 3"/><text x="'+(pl-4)+'" y="'+(y+3)+'" text-anchor="end" style="fill:var(--muted)" font-size="9">'+Math.round(maxC*f)+'</text>'; });
    var pts=[]; days.forEach(function(d,i){ if(cpls[i]!=null) pts.push([pl+gw*i+gw/2, base-ph*dv(cpls[i],maxC)]); });
    if(pts.length>1) s+='<path d="M'+pts.map(function(pp){return pp[0].toFixed(1)+' '+pp[1].toFixed(1);}).join(' L')+'" fill="none" style="stroke:var(--c-cpl)" stroke-width="2"/>';
    pts.forEach(function(pp){ s+='<circle cx="'+pp[0].toFixed(1)+'" cy="'+pp[1].toFixed(1)+'" r="3" style="fill:var(--c-cpl)"/>'; });
    xticksM(days).forEach(function(i){ var xc=pl+gw*i+gw/2; s+='<text x="'+xc.toFixed(1)+'" y="'+(H-6)+'" text-anchor="middle" style="fill:var(--muted)" font-size="9">'+fmtBR(days[i].date)+'</text>'; });
    s+=hitRectsM(days,pl,gw,pt,ph)+'</svg>';
    q('cpl').innerHTML='<div class="chart">'+s+'</div><div class="chart-legend"><span><span class="ln" style="background:var(--c-cpl)"></span>CPL por dia (dias sem lead ficam sem ponto)</span></div>';
    bindHitsM(q('cpl'),days,tip);
  }

  /* ---- tabela diária ---- */
  function renderDaily(rng){
    var rows=daysIn(rng).slice().reverse();
    var maxS=Math.max.apply(null,rows.map(function(r){return r.spend;}).concat([1])), maxL=Math.max.apply(null,rows.map(function(r){return r.leads;}).concat([1]));
    var DOW=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
    var head='<thead><tr><th>Data</th><th>Dia</th><th>Gasto</th><th>Impr.</th><th>CPM</th><th>Cliques</th><th>CTR</th><th>CPC</th><th>LPV</th><th>Conv. pág.</th><th>ConvForm</th><th>Leads</th><th>CPL</th></tr></thead>';
    var body=rows.map(function(r){ var p=r.date.split('-'), dow=DOW[new Date(Date.UTC(+p[0],+p[1]-1,+p[2])).getUTCDay()], cpl=r.leads?dv(r.spend,r.leads):null, cl=convLp(r), cf=convForm(r);
      return '<tr><td>'+fmtBR(r.date)+'</td><td>'+dow+'</td>'
        +'<td class="num"><span class="heatcell" style="'+heatBg('227,73,72',r.spend/maxS)+'">'+money(r.spend)+'</span></td>'
        +'<td class="num">'+intf(r.impr)+'</td><td class="num">'+(r.impr?money(dv(r.spend,r.impr)*1000):'—')+'</td>'
        +'<td class="num">'+intf(r.clicks)+'</td><td class="num">'+(r.impr?pct(dv(r.clicks,r.impr)*100):'—')+'</td><td class="num">'+(r.clicks?money(dv(r.spend,r.clicks)):'—')+'</td>'
        +'<td class="num">'+intf(r.lpv)+'</td><td class="num">'+(cl!=null?pct(cl):'—')+'</td><td class="num">'+(cf!=null?pct(cf):'—')+'</td>'
        +'<td class="num"><span class="heatcell" style="'+heatBg('59,91,219',r.leads/maxL)+'">'+(r.leads||'·')+'</span></td>'
        +'<td class="num">'+(cpl!=null?'<span class="cpl-pill '+cplClassC(cpl)+'">'+money(cpl)+'</span>':'—')+'</td></tr>'; }).join('');
    var a=agg(rng,false), tcpl=a.leads?dv(a.spend,a.leads):null;
    var foot='<tfoot><tr><td><b>Total</b></td><td></td><td class="num">'+money(a.spend)+'</td><td class="num">'+intf(a.impr)+'</td><td class="num">'+(a.impr?money(dv(a.spend,a.impr)*1000):'—')+'</td><td class="num">'+intf(a.clicks)+'</td><td class="num">'+(a.impr?pct(dv(a.clicks,a.impr)*100):'—')+'</td><td class="num">'+(a.clicks?money(dv(a.spend,a.clicks)):'—')+'</td><td class="num">'+intf(a.lpv)+'</td><td class="num">'+(convLp(a)!=null?pct(convLp(a)):'—')+'</td><td class="num">'+(convForm(a)!=null?pct(convForm(a)):'—')+'</td><td class="num">'+intf(a.leads)+'</td><td class="num">'+(tcpl!=null?money(tcpl):'—')+'</td></tr></tfoot>';
    if(!rows.length) body='<tr><td colspan="13" class="empty">Sem dados no período.</td></tr>';
    q('dailyTbl').innerHTML=head+'<tbody>'+body+'</tbody>'+foot;
  }

  /* ---- comparativo por campanha ---- */
  function renderCamps(rng,isTudo){
    var head='<thead><tr><th>Campanha</th><th>Tipo</th><th>Gasto</th><th>Impr.</th><th>Alcance</th><th>CPM</th><th>Cliques</th><th>CTR</th><th>CPC</th><th>LPV</th><th>Conversão</th><th>Leads</th><th>CPL</th></tr></thead>';
    var body=camps.map(function(c){ var o=zero(); grain.forEach(function(r){ if(r.camp===c.key&&inRange(r.date,rng)) add(o,r); }); if(isTudo) o.reach=(c.totals&&c.totals.reach)||o.reach;
      var cpl=o.leads?dv(o.spend,o.leads):null, conv=c.kind==='form'?convForm(o):convLp(o);
      return '<tr><td><span class="name" title="'+esc(c.name)+'">'+esc(c.short)+'</span></td><td>'+(c.kind==='form'?'Form nativo':'Site (LP)')+'</td>'
        +'<td class="num">'+money(o.spend)+'</td><td class="num">'+intf(o.impr)+'</td><td class="num">'+intf(o.reach)+(isTudo?'':'*')+'</td><td class="num">'+(o.impr?money(dv(o.spend,o.impr)*1000):'—')+'</td>'
        +'<td class="num">'+intf(o.clicks)+'</td><td class="num">'+(o.impr?pct(dv(o.clicks,o.impr)*100):'—')+'</td><td class="num">'+(o.clicks?money(dv(o.spend,o.clicks)):'—')+'</td>'
        +'<td class="num">'+intf(o.lpv)+'</td><td class="num">'+(conv!=null?pct(conv)+' <small style="color:var(--muted)">'+(c.kind==='form'?'leads÷cliques':'leads÷LPV')+'</small>':'—')+'</td>'
        +'<td class="num qcell">'+intf(o.leads)+'</td><td class="num">'+(cpl!=null?'<span class="cpl-pill '+cplClassC(cpl)+'">'+money(cpl)+'</span>':'—')+'</td></tr>'; }).join('');
    q('campTbl').innerHTML=head+'<tbody>'+body+'</tbody>';
  }

  /* ---- árvore Campanha › Conjunto › Anúncio ---- */
  function newNode(name,full,kind){ var o=zero(); o.name=name; o.full=full; o.kind=kind; o.kids={}; return o; }
  function buildTree(rows){ var c={}; rows.forEach(function(r){ var cc=byKey[r.camp]||{};
    var cn=c[r.campaign]||(c[r.campaign]=newNode(cc.short||r.campaign,r.campaign,cc.kind)); add(cn,r);
    var sn=cn.kids[r.adset]||(cn.kids[r.adset]=newNode(r.adset,r.adset,cc.kind)); add(sn,r);
    var an=sn.kids[r.ad]||(sn.kids[r.ad]=newNode(r.ad,r.ad,cc.kind)); add(an,r); }); return c; }
  function cells(n){ var cpl=n.leads?dv(n.spend,n.leads):null, conv=n.kind==='form'?convForm(n):convLp(n);
    return '<td class="num">'+money(n.spend)+'</td><td class="num">'+intf(n.impr)+'</td><td class="num">'+(n.impr?money(dv(n.spend,n.impr)*1000):'—')+'</td>'
      +'<td class="num">'+intf(n.clicks)+'</td><td class="num">'+(n.impr?pct(dv(n.clicks,n.impr)*100):'—')+'</td><td class="num">'+(n.clicks?money(dv(n.spend,n.clicks)):'—')+'</td>'
      +'<td class="num">'+intf(n.lpv)+'</td><td class="num">'+(conv!=null?pct(conv):'—')+'</td>'
      +'<td class="num qcell">'+(n.leads||'·')+'</td><td class="num">'+(cpl!=null?'<span class="cpl-pill '+cplClassC(cpl)+'">'+money(cpl)+'</span>':'—')+'</td>'; }
  function treeRow(n,lvl,tkey,hasKids){ var caret=hasKids?'<span class="caret'+(treeExpanded[tkey]?' open':'')+'">▶</span>':'<span class="caret" style="opacity:.2">•</span>';
    return '<tr class="lvl'+lvl+(hasKids?' parent':'')+'" data-key="'+encodeURIComponent(tkey)+'"><td><span class="name" title="'+esc(n.full||n.name)+'">'+caret+' '+esc(n.name)+'</span></td>'+cells(n)+'</tr>'; }
  function sortKids(obj){ return Object.keys(obj).sort(function(x,y){ return (obj[y].leads-obj[x].leads) || obj[y].spend-obj[x].spend; }); }
  function renderTree(rng){
    var camp=buildTree(rowsIn(rng)), order=sortKids(camp);
    if(!treeInited){ order.forEach(function(k){ treeExpanded['c:'+k]=true; }); treeInited=true; }
    var head='<thead><tr><th>Campanha › Conjunto › Anúncio</th><th>Gasto</th><th>Impr.</th><th>CPM</th><th>Cliques</th><th>CTR</th><th>CPC</th><th>LPV</th><th>Conversão</th><th>Leads</th><th>CPL</th></tr></thead>';
    var out=[];
    order.forEach(function(cK){ var c=camp[cK],cKey='c:'+cK; out.push(treeRow(c,0,cKey,true));
      if(treeExpanded[cKey]){ sortKids(c.kids).forEach(function(sK){ var sN=c.kids[sK],sKey=cKey+'|s:'+sK; out.push(treeRow(sN,1,sKey,true));
        if(treeExpanded[sKey]){ sortKids(sN.kids).forEach(function(aK){ out.push(treeRow(sN.kids[aK],2,sKey+'|a:'+aK,false)); }); } }); } });
    if(!out.length) out.push('<tr><td colspan="11" class="empty">Sem dados no período.</td></tr>');
    q('treeTbl').innerHTML=head+'<tbody>'+out.join('')+'</tbody>';
    Array.prototype.forEach.call(q('treeTbl').querySelectorAll('tr.parent'),function(tr){ tr.addEventListener('click',function(){ var k=decodeURIComponent(tr.getAttribute('data-key')); treeExpanded[k]=!treeExpanded[k]; renderTree(rangeFor(period)); }); });
  }

  /* ---- filtros + mount ---- */
  function periodsHTML(){ return PRESETS.filter(function(p){return p.k!=='leads';}).map(function(p){return '<button data-k="'+p.k+'" class="pbtn">'+p.label+'</button>';}).join('')
    +'<span class="daterange" id="cafe-daterange"><span class="dr-l">De</span> <input type="date" id="cafe-dtDe" min="'+minDate+'" max="'+maxDate+'"> <span class="dr-l">até</span> <input type="date" id="cafe-dtAte" min="'+minDate+'" max="'+maxDate+'"></span>'; }
  function syncUI(){ var rng=rangeFor(period);
    Array.prototype.forEach.call(q('periods').querySelectorAll('.pbtn'),function(b){ b.classList.toggle('on', period===b.getAttribute('data-k')); });
    Array.prototype.forEach.call(q('camps').querySelectorAll('.pbtn'),function(b){ b.classList.toggle('on', campSel===b.getAttribute('data-c')); });
    var dr=q('daterange'); if(dr) dr.classList.toggle('on', period==='custom'); var de=q('dtDe'),ate=q('dtAte'); if(de&&ate){ de.value=rng[0]; ate.value=rng[1]; } }
  function draw(){ var isTudo=(period==='tudo'), rng=rangeFor(period), a=agg(rng,isTudo), p=agg(prevRange(rng),false), days=daysIn(rng);
    renderKpiCol(a,p); renderCombo(days); renderCpl(days); renderDaily(rng); renderCamps(rng,isTudo); renderTree(rng); }

  document.getElementById('tab-cafe').innerHTML=
    '<div class="coverage">Funil <b>CAFÉ</b> · captação de leads · <b>2 campanhas</b> puxadas <b>via MCP do Meta</b> (conta '+esc(C.account||'CA 01 - Giacobelli')+'), sem planilha · '
      +'<b>Teste inicial</b> = leads no site (conversão = leads ÷ LPV) · <b>Teste lead ads</b> = formulário nativo (ConvForm = leads ÷ cliques) · imposto ×1,1385 no gasto · '+fmtBR(minDate)+' → '+fmtBR(maxDate)+' · puxado em '+esc(C.generatedAtBR||'—')+'</div>'
    +'<div class="subhead"><div class="periods" id="cafe-camps"></div><div class="periods" id="cafe-periods"></div></div>'
    +'<div class="funil-grid"><div class="kpi-col" id="cafe-kpiCol"></div>'
    +'<div class="chart-col">'
      +'<div class="card"><div class="card-h">Combinação diária <span class="hint">leads (barras) · gasto (linha vermelha)</span></div><div id="cafe-combo"></div></div>'
      +'<div class="card"><div class="card-h">CPL por dia <span class="hint">custo por lead com imposto</span></div><div id="cafe-cpl"></div></div>'
    +'</div></div>'
    +'<div class="card"><div class="card-h">Comparativo das 2 campanhas <span class="hint">no período selecionado · * alcance somado por dia (aproximado) fora do "Tudo"</span></div><div class="table-scroll"><table class="tbl" id="cafe-campTbl"></table></div></div>'
    +'<div class="card"><div class="card-h">Visão diária <span class="hint">último dia no topo · heatmap por coluna (gasto · leads) · CPL verde (bom) → vermelho (caro)</span></div><div class="table-scroll"><table class="tbl" id="cafe-dailyTbl"></table></div></div>'
    +'<div class="card"><div class="card-h">Otimização — Campanha › Conjunto › Anúncio <span class="hint">filtra pelo período e pela campanha · clique para abrir os níveis · ordenado por leads</span></div><div class="table-scroll"><table class="tbl tree" id="cafe-treeTbl"></table></div></div>';

  q('camps').innerHTML='<button data-c="all" class="pbtn">Todas as campanhas</button>'+camps.map(function(c){ return '<button data-c="'+c.key+'" class="pbtn">'+esc(c.short)+'</button>'; }).join('');
  Array.prototype.forEach.call(q('camps').querySelectorAll('.pbtn'),function(b){ b.addEventListener('click',function(){ campSel=b.getAttribute('data-c'); syncUI(); draw(); }); });
  q('periods').innerHTML=periodsHTML();
  Array.prototype.forEach.call(q('periods').querySelectorAll('.pbtn'),function(b){ b.addEventListener('click',function(){ period=b.getAttribute('data-k'); customRange=null; syncUI(); draw(); }); });
  var de=q('dtDe'), ate=q('dtAte');
  function onDate(){ var s=de.value,e=ate.value; if(!s||!e)return; if(s>e){var t=s;s=e;e=t;} if(s<minDate)s=minDate; if(e>maxDate)e=maxDate; customRange=[s,e]; period='custom'; syncUI(); draw(); }
  de.addEventListener('change',onDate); ate.addEventListener('change',onDate);
  syncUI(); draw();
}
/* resumo do CAFÉ no formato que a aba Geral lê (totals + daily) */
if(window.SALA_CAFE){ (function(){ var C=window.SALA_CAFE, m={}, t={spend:0,impr:0,reach:0,clicks:0,lpv:0,leads:0};
  arr(C.grain).forEach(function(r){ var d=m[r.date]||(m[r.date]={date:r.date,spend:0,impr:0,reach:0,clicks:0,lpv:0,leads:0}); ['spend','impr','reach','clicks','lpv','leads'].forEach(function(k){ d[k]+=r[k]||0; t[k]+=r[k]||0; }); });
  t.reach=0; arr(C.campaigns).forEach(function(c){ t.reach+=(c.totals&&c.totals.reach)||0; });
  D.cafe={dateMin:C.dateMin,dateMax:C.dateMax,totals:t,daily:Object.keys(m).sort().map(function(k){return m[k];})}; })(); }

/* =====================================================================
   ABA GERAL — visão de abertura: soma do investimento dos funis desta dash
   ===================================================================== */
function mountGeral(){
  function q(id){ return document.getElementById('geral-'+id); }
  var COL={form7:'#3B5BDB',mtr:'#0891B2',imersao:'#1BAF7A',aq:'#E8A400',seg:'#9B59B6',cafe:'#E67E22'};
  var FN=[];
  if(D.form7&&D.form7.totals) FN.push({k:'form7',label:'FORM7',tag:'captação · form ABI',fd:D.form7});
  if(D.mtr&&D.mtr.totals) FN.push({k:'mtr',label:'MTR',tag:'captação · perfil',fd:D.mtr});
  if(D.imersao&&D.imersao.totals) FN.push({k:'imersao',label:'Imersão',tag:'vendas',fd:D.imersao});
  if(D.aq&&D.aq.totals) FN.push({k:'aq',label:'Aquecimento',tag:'alcance',fd:D.aq});
  if(D.seg&&D.seg.totals) FN.push({k:'seg',label:'Seguidores',tag:'perfil',fd:D.seg});
  if(D.cafe&&D.cafe.totals) FN.push({k:'cafe',label:'Café',tag:'captação · MCP',fd:D.cafe});
  var minDate=FN.map(function(f){return f.fd.dateMin;}).filter(isDate).sort()[0]||'';
  var maxDate=FN.map(function(f){return f.fd.dateMax;}).filter(isDate).sort().slice(-1)[0]||'';
  var period='tudo', customRange=null;
  var sw=function(c){ return '<span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:'+c+';margin-right:7px;vertical-align:middle"></span>'; };
  function rangeFor(k){ if(k==='custom'&&customRange)return customRange; if(k==='hoje')return[maxDate,maxDate]; if(k==='ontem'){var y=addDays(maxDate,-1);return[y,y];} if(k==='7d')return[addDays(maxDate,-6),maxDate]; if(k==='30d')return[addDays(maxDate,-29),maxDate]; return[minDate,maxDate]; }
  // métricas de um funil no período: 'tudo' usa os totais; recorte soma o diário (só linhas com data)
  function metr(f,rng,isTudo){
    var o={spend:0,leads:0,A:0,B:0,purchases:0,revenue:0,reach:0,impr:0,visits:0,pageEng:0};
    if(isTudo){ var t=f.fd.totals||{}; o.spend=t.spend||0;o.leads=t.leads||0;o.A=t.A||0;o.B=t.B||0;o.purchases=t.purchases||0;o.revenue=t.revenue||0;o.reach=t.reach||0;o.impr=t.impr||0;o.visits=t.visits||0;o.pageEng=t.pageEng||0; return o; }
    arr(f.fd.daily).forEach(function(d){ if(!isDate(d.date)||!inRange(d.date,rng))return; o.spend+=d.spend||0;o.leads+=d.leads||0;o.A+=d.A||0;o.B+=d.B||0;o.purchases+=d.purchases||0;o.revenue+=d.revenue||0;o.reach+=d.reach||0;o.impr+=d.impr||0;o.visits+=d.visits||0;o.pageEng+=d.pageEng||0; });
    return o;
  }
  function resCost(k,m){
    if(k==='form7'){ var fq=m.A+m.B; return {res:intf(m.leads)+' leads · '+intf(fq)+' qualif', cost:'CPL Qualif '+(fq?money0(m.spend/fq):'—')}; }
    if(k==='mtr'){ return {res:intf(m.leads)+' leads', cost:'CPL '+(m.leads?money0(m.spend/m.leads):'—')}; }
    if(k==='cafe'){ return {res:intf(m.leads)+' leads', cost:'CPL '+(m.leads?money(m.spend/m.leads):'—')}; }
    if(k==='imersao'){ return {res:intf(m.purchases)+' vendas · ROAS '+nf2.format(dv(m.revenue,m.spend))+'x', cost:'CPA '+(m.purchases?money0(m.spend/m.purchases):'—')}; }
    if(k==='aq'){ return {res:intf(m.reach)+' alcance'+(m.impr?' · '+nf1.format(dv(m.impr,m.reach))+'x':''), cost:'Custo/mil '+money(dv(m.spend,m.reach)*1000)}; }
    if(k==='seg'){ return {res:intf(m.visits)+' visitas perfil', cost:'Custo/visita '+(m.visits?money(m.spend/m.visits):'—')}; }
    return {res:'',cost:''};
  }
  function render(){
    var isTudo=(period==='tudo'), rng=rangeFor(period);
    var items=FN.map(function(f){ var m=metr(f,rng,isTudo), rc=resCost(f.k,m); return {k:f.k,label:f.label,tag:f.tag,spend:m.spend,m:m,res:rc.res,cost:rc.cost}; });
    var total=0; items.forEach(function(x){total+=x.spend;});
    items.sort(function(a,b){return b.spend-a.spend;});
    var maxS=Math.max.apply(null,items.map(function(x){return x.spend;}).concat([1]));
    var f7m=null,mtrm=null,imrm=null,aqm=null,cfm=null; items.forEach(function(x){ if(x.k==='cafe')cfm=x.m; if(x.k==='form7')f7m=x.m; if(x.k==='mtr')mtrm=x.m; if(x.k==='imersao')imrm=x.m; if(x.k==='aq')aqm=x.m; });
    var capt=((f7m?f7m.leads:0))+((mtrm?mtrm.leads:0))+((cfm?cfm.leads:0));
    var stats='<div class="big-stats">'
      +'<div class="stat-card gold"><div class="s-lab">Investimento total · '+(isTudo?'funis da dash':'no período')+'</div><div class="s-val">'+money(total)+'</div><div class="s-foot"><b>'+items.length+'</b> funis · imposto ×1,1385 incluso</div></div>'
      +'<div class="stat-card"><div class="s-lab">Captação (leads)</div><div class="s-val">'+intf(capt)+'</div><div class="s-foot">FORM7 + MTR + Café</div></div>'
      +(imrm?'<div class="stat-card"><div class="s-lab">Vendas · Imersão</div><div class="s-val">'+intf(imrm.purchases)+'</div><div class="s-foot">CPA '+(imrm.purchases?money0(imrm.spend/imrm.purchases):'—')+'</div></div>':'')
      +(aqm?'<div class="stat-card"><div class="s-lab">Alcance · Aquecimento'+(isTudo?'':' (aprox.)')+'</div><div class="s-val">'+intf(aqm.reach)+'</div><div class="s-foot">'+(aqm.impr?'Freq '+nf1.format(dv(aqm.impr,aqm.reach))+'x':'')+'</div></div>':'')
      +'</div>';
    var bars=items.map(function(x){ var w=Math.max(2,x.spend/maxS*100), pctT=total>0?x.spend/total*100:0;
      return '<div class="crit"><div class="crit-top"><span class="cl">'+sw(COL[x.k])+x.label+' <small>'+x.tag+'</small></span><span class="cn">'+money0(x.spend)+' <small>('+pct(pctT)+')</small></span></div><div class="crit-track"><span style="width:'+w.toFixed(1)+'%;background:'+COL[x.k]+'"></span></div></div>'; }).join('');
    var head='<thead><tr><th>Funil</th><th>Investimento</th><th>% do total</th><th>Resultado</th><th>Custo do resultado</th></tr></thead>';
    var body=items.map(function(x){ var pctT=total>0?x.spend/total*100:0;
      return '<tr><td><span class="name">'+sw(COL[x.k])+esc(x.label)+'</span></td><td class="num">'+money0(x.spend)+'</td><td class="num">'+pct(pctT)+'</td><td class="num">'+x.res+'</td><td class="num">'+x.cost+'</td></tr>'; }).join('');
    var totRow='<tr style="border-top:2px solid var(--line)"><td><b>Total</b></td><td class="num"><b>'+money0(total)+'</b></td><td class="num"><b>100%</b></td><td class="num">—</td><td class="num">—</td></tr>';
    if(!items.length) body='<tr><td colspan="5" class="empty">Sem dados no período.</td></tr>';
    q('body').innerHTML=stats
      +'<div class="card"><div class="card-h">Investimento por funil <span class="hint">participação de cada um no gasto'+(isTudo?' total':' do período')+'</span></div>'+bars+'</div>'
      +'<div class="card"><div class="card-h">Resumo por funil <span class="hint">investimento + resultado principal de cada funil</span></div><div class="table-scroll"><table class="tbl">'+head+'<tbody>'+body+totRow+'</tbody></table></div></div>';
  }
  function periodsHTML(){ return PRESETS.filter(function(p){return p.k!=='leads';}).map(function(p){return '<button data-k="'+p.k+'" class="pbtn">'+p.label+'</button>';}).join('')+'<span class="daterange" id="geral-daterange"><span class="dr-l">De</span> <input type="date" id="geral-dtDe" min="'+minDate+'" max="'+maxDate+'"> <span class="dr-l">até</span> <input type="date" id="geral-dtAte" min="'+minDate+'" max="'+maxDate+'"></span>'; }
  function syncPeriodUI(){ var rng=rangeFor(period); Array.prototype.forEach.call(q('periods').querySelectorAll('.pbtn'),function(b){ b.classList.toggle('on', period===b.getAttribute('data-k')); }); var dr=q('daterange'); if(dr) dr.classList.toggle('on', period==='custom'); var de=q('dtDe'),ate=q('dtAte'); if(de&&ate){de.value=rng[0];ate.value=rng[1];} }
  document.getElementById('tab-geral').innerHTML=
    '<div class="coverage">Visão <b>GERAL</b> · soma do <b>investimento dos funis desta dash</b> (FORM7 + MTR + Imersão + Aquecimento + Seguidores + Café) · imposto ×1,1385 · use o filtro de data à direita — em <b>Tudo</b> usa o total de cada funil; recortes somam o diário (alcance vira aproximado)</div>'
    +'<div class="subhead"><div style="font-size:13px;color:var(--ink2);font-weight:700">Geral</div><div class="periods" id="geral-periods"></div></div>'
    +'<div id="geral-body"></div>';
  q('periods').innerHTML=periodsHTML();
  Array.prototype.forEach.call(q('periods').querySelectorAll('.pbtn'),function(b){ b.addEventListener('click',function(){ period=b.getAttribute('data-k'); customRange=null; syncPeriodUI(); render(); }); });
  var de=q('dtDe'),ate=q('dtAte'); function onDate(){ var s=de.value,e=ate.value; if(!s||!e)return; if(s>e){var t=s;s=e;e=t;} if(s<minDate)s=minDate; if(e>maxDate)e=maxDate; customRange=[s,e]; period='custom'; syncPeriodUI(); render(); } de.addEventListener('change',onDate); ate.addEventListener('change',onDate);
  syncPeriodUI(); render();
}

/* =================== BOOT =================== */
function el(id){ return document.getElementById(id); }
el('updated').textContent = D.generatedAtBR || '—';
el('taxf').textContent = nf4.format(D.taxMultiplier||1.1385);
(function(){ var b=el('themeBtn'); if(!b)return; b.addEventListener('click',function(){ var r=document.documentElement, cur=r.getAttribute('data-theme')||(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'), nx=cur==='dark'?'light':'dark'; r.setAttribute('data-theme',nx); try{localStorage.setItem('sala_theme',nx);}catch(e){} }); })();
// esconde do menu as abas sem dados
Array.prototype.forEach.call(document.querySelectorAll('.tabs.main .tab'),function(t){ var id=t.getAttribute('data-tab'); if((id==='cafe'&&!window.SALA_CAFE)||(id==='aquecimento'&&!D.aq)||(id==='seguidores'&&!D.seg)) t.style.display='none'; });

if(!D.form7 && !D.mtr){
  el('tab-f7').innerHTML='<div class="coverage"><b>Sem dados.</b> Rode o build.ps1 para gerar o data.js.</div>';
} else {
  var f7=new Funnel('f7', D.form7||{}); f7.mount();
  var mtr=new mountMtr(); // captação MTR (sem leadscore)
  var funnels={ f7:f7, mtr:mtr };
  var TABS=['geral','f7','mtr'];
  if(D.imersao){ mountImersao(); TABS.push('imersao'); } // funil de vendas Imersão (Meta MCP)
  else { el('tab-imersao').innerHTML='<div class="coverage"><b>Sem dados da Imersão.</b> Rode o build-imersao.ps1 (dados via MCP do Meta).</div>'; }
  if(D.aq){ mountAquecimento(); TABS.push('aquecimento'); }  // campanha de alcance (Meta MCP)
  if(D.seg){ mountSeguidores(); TABS.push('seguidores'); }   // visitas ao perfil (Meta MCP)
  if(window.SALA_CAFE){ mountCafe(); TABS.push('cafe'); }   // funil CAFÉ (Meta MCP)
  mountGeral(); // visão geral (soma do gasto dos funis desta dash) — sempre por último (lê os totais já montados)
  function activateTab(id){ if(TABS.indexOf(id)<0)id='geral'; var nt=document.getElementById('navToggle'); if(nt)nt.checked=false; var bt=document.querySelector('.tabs.main .tab[data-tab="'+id+'"] .nv'); if(bt&&el('ptitle'))el('ptitle').textContent=bt.firstChild.textContent.trim(); Array.prototype.forEach.call(document.querySelectorAll('.tabs.main .tab'),function(x){x.classList.toggle('active',x.getAttribute('data-tab')===id);});
    TABS.forEach(function(t){ el('tab-'+t).classList.toggle('hidden',t!==id); }); }
  function route(){ var raw=(location.hash||'').replace('#',''); var parts=raw.split('.'); var t=parts[0]; if(TABS.indexOf(t)<0)return; activateTab(t); if(parts[1]&&funnels[t]&&funnels[t].showSub)funnels[t].showSub(parts[1]); }
  Array.prototype.forEach.call(document.querySelectorAll('.tabs.main .tab'),function(t){ t.addEventListener('click',function(){ var id=t.getAttribute('data-tab'); activateTab(id); if(history.replaceState)history.replaceState(null,'','#'+id); }); });
  route();
  window.addEventListener('hashchange',route);
}
})();
