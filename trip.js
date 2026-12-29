/* The Barcelona fund: every point in English Kick also fills the trip with dad.
   P.trip = {e: points earned for the trip, seen, day, d: today, bag: [bought ids], st: stops already celebrated}
   Points are counted in content.js (tripSync), so both pages feed the same fund. */
(function(){
const GAME=new Date(2027,3,18), BY=new Date(2027,2,18), GOAL=2000;
const STOPS=[
  {at:150, t:"הדרכון", d:"הדרכון מוכן. המסע התחיל!"},
  {at:600, t:"הטיסה", d:"כרטיסי הטיסה שלך ושל אבא"},
  {at:1200,t:"המלון", d:"מקום לישון בברצלונה"},
  {at:2000,t:"הדרבי", d:"כרטיס לברצלונה נגד אספניול"}
];
const SHOP=[
  {k:"window", c:80, t:"מושב ליד החלון", d:"בטיסה לברצלונה אתה יושב ליד החלון."},
  {k:"dessert",c:100,t:"קינוח ענק", d:"קינוח כשר בברצלונה, ואתה בוחר מה לקחת."},
  {k:"scarf",  c:180,t:"צעיף אוהדים", d:"צעיף כחול־ארגמן, ללבוש ביציע בדרבי."},
  {k:"captain",c:200,t:"קפטן ליום", d:"יום שלם בברצלונה שבו אתה מחליט לאן הולכים."},
  {k:"cable",  c:220,t:"רכבל מעל העיר", d:"הרכבל של הר מונז׳ואיק, עם נוף לעיר ולים."},
  {k:"ball",   c:250,t:"כדור מהחנות", d:"כדור מהחנות של ברצלונה, לקחת הביתה."},
  {k:"museum", c:350,t:"מוזיאון ברצלונה", d:"הגביעים, החולצות והרגעים הגדולים של המועדון."},
  {k:"sea",    c:400,t:"מנהרת הכרישים", d:"האקווריום של ברצלונה: הולכים במנהרה שקופה, והכרישים מעליך."},
  {k:"shirt",  c:500,t:"חולצה של ברצלונה", d:"חולצה מהחנות. אתה בוחר את השם שעל הגב."},
  {k:"tour",   c:500,t:"סיור בקאמפ נואו", d:"נכנסים לתוך האצטדיון, גם ביום שאין בו משחק."}
];
window.makeTrip=function(H){
  const {$,P,save,app,topbar,bindMute,leaveHome,confetti,ctx}=H;
  const T=()=>P.trip, item=k=>SHOP.find(s=>s.k===k);
  const spent=()=>T().bag.reduce((a,k)=>a+(item(k)?item(k).c:0),0), purse=()=>Math.max(0,T().e-spent());
  const reached=()=>STOPS.filter(s=>T().e>=s.at).length;
  const days=d=>Math.max(0,Math.round((d-new Date(new Date().setHours(0,0,0,0)))/864e5));
  /* days left to play until d, today included, without Saturdays */
  const playDays=d=>{ let n=0; for(const x=new Date(new Date().setHours(0,0,0,0));x<d;x.setDate(x.getDate()+1)) if(x.getDay()!==6) n++; return n; };
  const pct=()=>{ const i=reached(); if(i>=STOPS.length) return 100; const a=i?STOPS[i-1].at:0; return (i+(T().e-a)/(STOPS[i].at-a))/STOPS.length*100; };
  const calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SPK='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>';
  const COIN='<i class="coin" aria-hidden="true"></i>';

  function card(){
    const i=reached(), n=STOPS[i], fresh=i>(T().st||0);
    return `<button class="tripcard" id="tripopen"><span class="tc-in"><small>ברצלונה נגד אספניול · 18.4.2027</small><b>נוסעים לברצלונה עם אבא</b>
      <span class="tbar"><i style="width:${Math.max(3,T().e/GOAL*100)}%"></i></span>
      <span class="tc-s">${fresh?`תחנה חדשה נפתחה: ${STOPS[i-1].t}!`:n?`עוד ${n.at-T().e} נקודות לתחנה הבאה: ${n.t}`:"כל התחנות פתוחות!"}</span></span></button>`;
  }
  const bindCard=()=>{ const b=$("#tripopen"); if(b) b.onclick=()=>{ ctx(); open(); }; };

  function pace(){
    const left=GOAL-T().e, d=playDays(BY);
    if(left<=0) return "אספת את כל הנקודות לנסיעה. עכשיו אוספים להפתעות.";
    if(!d) return `חסרות עוד ${left} נקודות לכרטיס לדרבי.`;
    return `${Math.ceil(left/d)} נקודות ביום, בלי שבתות, וב־18 במרץ הכרטיס לדרבי שלך.`;
  }
  function open(quiet){
    leaveHome("trip"); H.music.level(.4); const i=reached(), fresh=i>(T().st||0), dd=days(GAME);
    app.innerHTML=topbar()+`
    <section class="triphero"><div class="th-in"><small>יום ראשון · 18.4.2027 · קאמפ נואו</small><h1>ברצלונה נגד אספניול</h1><p>הדרבי של ברצלונה. אתה ואבא ביציע.</p></div>
      <div class="th-d"><b>${dd}</b><span>ימים למשחק</span></div></section>
    <section class="tripway"><div class="tw-h"><h2>הדרך לברצלונה</h2><b><bdi>${T().e}</bdi> / ${GOAL}</b></div>
      <div class="way"><div class="tbar"><i style="width:${pct()}%"></i></div><div class="stops">${STOPS.map((s,k)=>`<div class="stop ${k<i?"on":""}"><i>${k<i?"✓":s.at}</i><span>${s.t}</span></div>`).join("")}</div></div>
      <p>${pace()}</p>
      <div class="today"><span>היום אספת ${T().d} מתוך ${H.cap}</span><div class="tbar"><i style="width:${T().d/H.cap*100}%"></i></div></div></section>
    <button class="gd-btn" id="twhat">${SPK}<span>מה עושים כאן?</span></button>
    <button class="vqgo" id="tplay"><span>משחקים ואוספים נקודות</span></button>
    <section class="tripshop"><div class="tw-h"><h2>מה עושים שם?</h2><span class="purse">${COIN}<b>${purse()}</b></span></div>
      <p>קונים עכשיו בנקודות, ומקבלים בברצלונה. קנייה לא מחזירה אותך אחורה בדרך.</p>
      <div class="shop">${SHOP.map(s=>{ const own=T().bag.includes(s.k); return `<button class="it ${own?"own":purse()<s.c?"far":""}" data-k="${s.k}"><img src="vq/art/t_${s.k}.webp" alt="" loading="lazy" width="320" height="320"><b>${s.t}</b><span class="pr">${own?"✓ במזוודה":COIN+s.c}</span></button>`; }).join("")}</div></section>
    <p class="tripnote">שעת המשחק עוד לא נקבעה. אם הליגה תזיז אותו לשבת, נבחר משחק אחר שלא בשבת. אבא מזמין את הטיסה והכרטיסים.</p>
    <div class="vq-foot"><button class="ghost" id="quit">→ חזרה לעמוד הראשי</button><button class="ghost" id="tsend">לשלוח לאבא ולגבות</button></div>`;
    bindMute(); window.scrollTo(0,0);
    $("#quit").onclick=H.home; $("#tplay").onclick=()=>H.play(); $("#tsend").onclick=send; $("#twhat").onclick=()=>H.guide.show("trip");
    app.querySelectorAll(".it").forEach(b=>b.onclick=()=>sheet(item(b.dataset.k)));
    if(fresh){ T().st=i; save(); const s=STOPS[i-1]; setTimeout(()=>party(`תחנה ${i} מתוך ${STOPS.length}`,s.t,s.d),350); }
    else if(!quiet) H.guide.first("trip");
  }
  /* keep the scroll position when only the purse changes */
  function redraw(){ const y=scrollY; open(true); window.scrollTo(0,y); }

  function dlg(html,cls){
    const d=document.createElement("dialog"); d.className="tdlg "+(cls||""); d.innerHTML=html; document.body.appendChild(d);
    d.onclose=()=>d.remove(); const c=d.close.bind(d); d.close=()=>{ c(); d.remove(); };
    d.onclick=e=>{ if(e.target===d||e.target.closest("[data-x]")) d.close(); }; d.showModal(); return d;
  }
  function party(l,t,s){ dlg(`<small>${l}</small><strong>${t}</strong><p>${s}</p><button class="vqgo" data-x><span>יש!</span></button>`,"win"); H.cheer(); if(!calm) confetti(innerWidth/2,innerHeight*.3); }
  function sheet(s){
    const own=T().bag.includes(s.k), miss=s.c-purse();
    const d=dlg(`<img src="vq/art/t_${s.k}.webp" alt=""><strong>${s.t}</strong><p>${s.d}</p>
      ${own?`<p class="ok">✓ במזוודה שלך</p><button class="ghost" id="tgo">להחזיר ולקבל ${s.c} נקודות</button>`:miss>0?`<p class="need">${COIN}עוד ${miss} נקודות וזה שלך</p>`:`<button class="vqgo" id="tgo"><span>לקנות ב־${s.c} נקודות</span></button>`}
      <button class="ghost" data-x>סגירה</button>`);
    const b=d.querySelector("#tgo"); if(b) b.onclick=()=>{ d.close(); const bag=T().bag;
      if(own) T().bag=bag.filter(k=>k!==s.k); else if(purse()>=s.c&&!bag.includes(s.k)) bag.push(s.k);
      save(); redraw(); if(!own) party("נכנס למזוודה",s.t,"מחכה לך בברצלונה."); };
  }

  /* Progress lives in one browser. The link carries it in the #hash (never sent to a server) so nothing is lost. */
  async function send(){
    const v=P.vq||{}, o={e:T().e,b:T().bag,s:T().st||0,g:P.goals,x:P.xp,u:P.unlocked,st:P.stars,w:v.w||{},sp:v.sp||{}};
    const url=location.href.split("#")[0]+"#trip="+btoa(JSON.stringify(o)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=/g,"");
    const bag=T().bag.map(k=>item(k)).filter(Boolean).map(s=>s.t).join(", ");
    const text=`אבא, אספתי ${T().e} מתוך ${GOAL} נקודות לברצלונה!${bag?`\nבמזוודה שלי: ${bag}.`:""}\nגיבוי של ההתקדמות (לשמור את ההודעה):`;
    if(navigator.share){ try{ await navigator.share({text,url}); return; }catch(e){ if(e.name==="AbortError") return; } }
    window.open("https://wa.me/?text="+encodeURIComponent(text+"\n"+url),"_blank","noopener");
  }
  function restore(){
    const m=/^#trip=([\w-]+)$/.exec(location.hash); if(!m) return; history.replaceState(null,"",location.pathname+location.search);
    let o; try{ o=JSON.parse(atob(m[1].replace(/-/g,"+").replace(/_/g,"/"))); }catch(e){ return; }
    const num=(x,max)=>Math.min(max,Math.max(0,Math.floor(Number(x))||0)), map=(x,max)=>{ const r={}; Object.keys(x||{}).slice(0,60).forEach(k=>{ if(/^\w{1,20}$/.test(k)) r[k]=num(x[k],max); }); return r; };
    const e=num(o.e,20000); if(e<=T().e) return;
    const d=dlg(`<strong>להחזיר את ההתקדמות?</strong><p>בגיבוי יש ${e} נקודות לברצלונה. במכשיר הזה יש ${T().e}.</p><button class="vqgo" id="tgo"><span>להחזיר</span></button><button class="ghost" data-x>לא עכשיו</button>`);
    d.querySelector("#tgo").onclick=()=>{
      P.goals=Math.max(P.goals||0,num(o.g,1e6)); P.xp=Math.max(P.xp||0,num(o.x,1e6)); P.unlocked=Math.max(P.unlocked||1,Math.min(20,num(o.u,20)));
      const st=map(o.st,3); P.stars=P.stars||{}; Object.keys(st).forEach(k=>P.stars[k]=Math.max(P.stars[k]||0,st[k]));
      const v=P.vq||(P.vq={}), w=map(o.w,4); v.w=v.w||{}; Object.keys(w).forEach(k=>v.w[k]=Math.max(v.w[k]||0,w[k]));
      const sp=map(o.sp,3); v.sp=v.sp||{}; Object.keys(sp).forEach(k=>v.sp[k]=Math.max(v.sp[k]||0,sp[k]));
      const t=T(); t.e=e; t.st=num(o.s,4); t.seen=(P.goals||0)+(P.xp||0); t.bag=(Array.isArray(o.b)?o.b:[]).filter((k,n,a)=>item(k)&&a.indexOf(k)===n);
      save(); d.close(); open(); };
  }
  return {card,bindCard,open,restore,_t:{STOPS,SHOP,GOAL,purse}};
};
})();
