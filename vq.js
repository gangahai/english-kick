/* ההרכב של אורחי: לימוד מילים בקול. אורחי שומע/רואה מילה באנגלית ואומר את הפירוש בעברית.
   כל מילה היא שחקן בהרכב; שתי תשובות נכונות ברצף = השחקן עולה למגרש.
   index.html קורא ל-makeVQ(helpers) ומקבל {card, open}. */
(function(){
"use strict";
/* en, book translation, accepted answers, close-but-not-exact answers, example + its translation, shirt number, position (x%,y%) */
const W=[
  {k:"huge", en:"huge", he:"ענק", ok:["ענק","ענקי","ענקית","עצום","עצומה","ענקים","אנק","גדול מאוד","גדול מאד","הנק"], near:["גדול","גדולה"], s:"Barcelona's stadium is huge!", t:"האצטדיון של ברצלונה ענק!", n:1, x:50, y:88},
  {k:"building", en:"building", he:"בניין", ok:["בניין","בנין","הבניין","מבנה","בניינים","בניאן"], near:["לבנות","בונה","בית"], s:"The stadium in Barcelona is a big building.", t:"האצטדיון בברצלונה הוא בניין גדול.", n:2, x:86, y:66},
  {k:"mountain", en:"mountain", he:"הר", ok:["הר","ההר","הרים","הארץ הר","אר","האר","הרר"], near:["גבעה"], s:"You can see a mountain from Barcelona.", t:"אפשר לראות הר מברצלונה.", n:4, x:62, y:70},
  {k:"elephant", en:"elephant", he:"פיל", ok:["פיל","הפיל","פילים","פילה","פיל פיל"], near:[], s:"Barcelona's goalkeeper is as big as an elephant!", t:"השוער של ברצלונה גדול כמו פיל!", n:5, x:38, y:70},
  {k:"climb", en:"climb", he:"לטפס", ok:["לטפס","מטפס","טיפס","תטפס","יטפס","לטפס למעלה","לעלות","טיפוס","לתפס","מטפסים"], near:["עולה","ללכת"], s:"Barcelona want to climb to first place.", t:"ברצלונה רוצה לטפס למקום הראשון.", n:3, x:14, y:66},
  {k:"market", en:"market", he:"שוק", ok:["שוק","השוק","שווק","שוקים","שווקים"], near:["סופר","סופרמרקט","חנות","מכולת"], s:"There is a famous market in Barcelona.", t:"יש שוק מפורסם בברצלונה.", n:6, x:50, y:50},
  {k:"quiet", en:"quiet", he:"שקט", ok:["שקט","שקטה","השקט","בשקט","שקטים","שקת"], near:["לשתוק","תשתוק","רגוע"], s:"The Barcelona fans are never quiet.", t:"האוהדים של ברצלונה אף פעם לא שקטים.", n:8, x:24, y:42},
  {k:"high", en:"high", he:"גבוה", ok:["גבוה","גבוהה","גבוהים","בגובה","גבוהה מאוד","גבוהות"], near:["גובה","למעלה"], s:"Barcelona's players can jump high.", t:"השחקנים של ברצלונה יודעים לקפוץ גבוה.", n:10, x:76, y:42},
  {k:"million", en:"million", he:"מיליון", ok:["מיליון","מליון","מיליונים","1000000","1 מיליון","מיליון אחד","מיליאן"], near:["מיליארד","אלף"], s:"A million fans love Barcelona.", t:"מיליון אוהדים אוהבים את ברצלונה.", n:7, x:82, y:19},
  {k:"especially", en:"especially", he:"במיוחד", ok:["במיוחד","בייחוד","ביחוד","במיוחד בשבילך"], near:["מיוחד","מיוחדת","מיוחדים"], s:"I love football, especially Barcelona.", t:"אני אוהב כדורגל, במיוחד ברצלונה.", n:9, x:50, y:14},
  {k:"past", en:"the past", he:"העבר", ok:["העבר","עבר","בעבר","זמן עבר","הזמן עבר","לעבר"], near:["לעבור","היסטוריה","פעם"], s:"In the past, Messi played for Barcelona.", t:"בעבר, מסי שיחק בברצלונה.", n:11, x:18, y:19}
];
const BY=Object.fromEntries(W.map(w=>[w.k,w]));
const IDK=["לא יודע","לא יודעת","אין לי מושג","לא זוכר","תגלה לי","פס","דלג","וותר","מוותר"];

const norm=t=>String(t).replace(/[\u0591-\u05C7]/g,"").replace(/(\d)[,.](?=\d{3})/g,"$1").replace(/[^\u05D0-\u05EAa-zA-Z0-9 ]/g," ").replace(/\s+/g," ").trim();
const has=(text,p)=>(" "+text+" ").includes(" "+p+" ");
const hit=(alts,list)=>alts.some(a=>list.some(p=>has(a,p)));
/* ok = התשובה נכונה · near = קרוב, עוד ניסיון · wrong = פירוש של מילה אחרת · idk = ויתר · unclear = לא זוהה, עוד ניסיון */
function judge(raw,w,final){
  const alts=raw.map(norm).filter(Boolean);
  if(!alts.length) return "none";
  if(hit(alts,w.ok)) return "ok";
  if(!final) return "wait";
  if(hit(alts.slice(0,2),IDK)) return "idk";
  if(hit(alts,w.near)) return "near";
  if(W.some(o=>o!==w&&hit(alts.slice(0,1),o.ok))) return "wrong";
  return "unclear";
}

window.makeVQ=function(H){
  const {$,esc,shuffle,P,save,app,topbar,bindMute,leaveHome,mountCrowd,confetti,crowd,whistle,ctx,KEEPER}=H;
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  const V=()=>{ const v=P.vq||(P.vq={}); v.w=v.w||{}; v.rec=v.rec||0; v.stars=v.stars||0; return v; };
  const lvl=w=>Math.min(2,V().w[w.k]||0);
  const inTeam=()=>W.filter(w=>lvl(w)>=2).length;
  const micOn=()=>!!SR&&V().mic!==false;
  const calm=matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- audio: recorded clips, one at a time ---------- */
  let run=0, G=null, clip=null, rec=null, timers=[];
  const later=(f,ms)=>{ const r=run; timers.push(setTimeout(()=>{ if(r===run) f(); },ms)); };
  const cache={};
  function play(id){
    if(clip){ try{ clip.pause(); }catch(e){} clip=null; }
    if(H.muted()) return Promise.resolve();
    return new Promise(res=>{
      const a=cache[id]||(cache[id]=new Audio("vq/"+id+".mp3")); clip=a;
      let done=false; const fin=()=>{ if(!done){ done=true; res(); } };
      a.onended=fin; a.onerror=fin; a.onpause=fin;
      try{ a.currentTime=0; }catch(e){}
      const p=a.play(); if(p&&p.catch) p.catch(fin);
      setTimeout(fin,6000);
    });
  }
  function stop(){
    run++; timers.forEach(clearTimeout); timers=[];
    if(G){ clearInterval(G.iv); G=null; }
    if(clip){ try{ clip.pause(); }catch(e){} clip=null; }
    killRec();
  }
  function killRec(){ if(rec){ const r=rec; rec=null; r.onresult=r.onerror=r.onend=null; try{ r.abort(); }catch(e){} } }
  document.addEventListener("visibilitychange",()=>{ if(document.hidden&&rec){ killRec(); micState("idle"); } });

  /* ---------- drawing ---------- */
  let uid=0;
  function shirt(n,state){
    const id="vqs"+(uid++), on=state>=2;
    const a=on?"#1c4fc4":"#2b3557", b=on?"#a3123f":"#222b49", c=on?"#ffcf4a":"#7f8bb0";
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><pattern id="${id}" width="24" height="100" patternUnits="userSpaceOnUse" x="2"><rect width="12" height="100" fill="${a}"/><rect x="12" width="12" height="100" fill="${b}"/></pattern></defs><path d="M32 8 L43 4 Q50 12 57 4 L68 8 L95 25 L85 44 L74 38 L74 96 L26 96 L26 38 L15 44 L5 25 Z" fill="url(#${id})" stroke="${state===1?"#ffcf4a":on?"#f4f6ff":"#46527c"}" stroke-width="3.5" stroke-linejoin="round" ${state===1?'stroke-dasharray="7 6"':""}/><text x="50" y="72" text-anchor="middle" font-family="Bungee,Rubik,sans-serif" font-size="34" fill="${c}">${n}</text></svg>`;
  }
  const MIC=`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>`;
  const SPK=`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>`;

  /* ---------- card on the home page ---------- */
  function card(){
    const n=inTeam();
    return `<section class="vqcard"><div class="vqstripes" aria-hidden="true"></div>
      <div class="vqc-h"><div><small>המבחן הבא · 11 מילים</small><h2>ברצלונה של אורחי</h2></div><div class="vqc-n"><b>${n}/11</b><span>בהרכב</span></div></div>
      <p>${n>=11?"ההרכב מלא. עוד משחק אחד לפני המבחן, כדי להישאר חד.":"שומעים מילה באנגלית, אומרים בקול את הפירוש בעברית, ומבקיעים לברצלונה."}</p>
      <button class="vqgo" id="vqopen">${MIC}<span>${n?"ממשיכים לשחק":"יוצאים למגרש"}</span></button></section>`;
  }
  const bindCard=()=>{ const b=$("#vqopen"); if(b) b.onclick=()=>{ ctx(); open(); }; };

  /* ---------- the squad ---------- */
  function open(){
    stop(); leaveHome("vq"); window.scrollTo(0,0);
    const n=inTeam(), v=V();
    app.innerHTML=topbar()+`
    <div class="vq-head"><div><h1>ברצלונה של אורחי</h1><p>${n>=11?"כל 11 המילים אצלך. מוכן למבחן!":n?`עוד ${11-n} מילים וההרכב של ברצלונה מלא.`:"כל מילה היא שחקן של ברצלונה. ענה עליה נכון פעמיים ברצף, והוא עולה למגרש."}</p></div><div class="vqc-n"><b>${n}/11</b><span>בהרכב</span></div></div>
    <div class="vq-field" aria-label="ההרכב">
      <svg class="vq-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="rgba(234,243,236,.34)" stroke-width="1.5" vector-effect="non-scaling-stroke"><path vector-effect="non-scaling-stroke" d="M3 2H97V98H3Z M3 33H97 M26 98V80H74V98 M39 98V91H61V98"/><ellipse vector-effect="non-scaling-stroke" cx="50" cy="33" rx="15" ry="11"/></g></svg>
      ${W.map(w=>`<button class="vq-p l${lvl(w)}" data-k="${w.k}" style="left:${w.x}%;top:${w.y}%" aria-label="${esc(w.en)}, ${["עוד לא בהרכב","חצי דרך","בהרכב"][lvl(w)]}">${shirt(w.n,lvl(w))}<span class="en">${esc(w.en)}</span></button>`).join("")}
    </div>
    <div class="vq-key"><span><i class="k0"></i>על הספסל</span><span><i class="k1"></i>תשובה אחת נכונה</span><span><i class="k2"></i>בהרכב</span></div>
    <button class="vqgo" id="vqplay">${micOn()?MIC:""}<span>למשחק</span></button>
    <div class="vq-two">
      <button id="vqlearn"><b>היכרות</b><small>שומעים ולומדים את המילים</small></button>
      <button id="vqblitz"><b>90 שניות</b><small>${v.rec?`השיא שלך: ${v.rec} גולים`:"כמה גולים תספיק?"}</small></button>
    </div>
    <div class="vq-foot"><button class="ghost" id="quit">→ חזרה לעמוד הראשי</button>${SR?`<button class="ghost" id="vqmode">${micOn()?"לשחק בלי מיקרופון":"לשחק עם מיקרופון"}</button>`:""}</div>`;
    bindMute();
    $("#quit").onclick=()=>{ stop(); H.home(); };
    $("#vqplay").onclick=()=>{ ctx(); match(); };
    $("#vqlearn").onclick=()=>learn(0);
    $("#vqblitz").onclick=()=>{ ctx(); blitz(); };
    const m=$("#vqmode"); if(m) m.onclick=()=>{ V().mic=!micOn(); save(); open(); };
    app.querySelectorAll(".vq-p").forEach(b=>b.onclick=()=>learn(W.findIndex(w=>w.k===b.dataset.k)));
  }

  /* ---------- learn: one word at a time, meaning hidden until he guesses ---------- */
  function learn(i){
    stop(); leaveHome("vq"); window.scrollTo(0,0);
    const w=W[i], st=lvl(w);
    app.innerHTML=topbar()+`
    <div class="vq-steps" aria-label="מילה ${i+1} מתוך 11">${W.map((x,k)=>`<i class="${k===i?"now":k<i?"was":""}"></i>`).join("")}</div>
    <section class="vq-learn">
      <div class="vq-lshirt">${shirt(w.n,Math.max(st,2))}</div>
      <div class="en vq-word">${esc(w.en)}</div>
      <button class="vq-round" id="hear" aria-label="לשמוע את המילה">${SPK}</button>
      <button class="vq-cover" id="cover"><span class="c">מה הפירוש? נחש, ואז לחץ לבדוק</span><b>${esc(w.he)}</b></button>
      <button class="vq-sent" id="sent"><span class="en">${esc(w.s)}</span><small>${esc(w.t)}</small></button>
    </section>
    <button class="vqgo" id="next"><span>${i<W.length-1?"לשחקן הבא":"למדתי, למשחק!"}</span></button>
    <div class="vq-foot">${i?`<button class="ghost" id="prev">→ הקודם</button>`:"<span></span>"}<button class="ghost" id="quit">חזרה להרכב</button></div>`;
    bindMute();
    $("#hear").onclick=()=>play("en_"+w.k);
    $("#sent").onclick=()=>play("s_"+w.k);
    $("#cover").onclick=()=>{ $("#cover").classList.add("open"); app.querySelector(".vq-learn").classList.add("open"); play("he_"+w.k); };
    $("#next").onclick=()=>i<W.length-1?learn(i+1):match();
    const pv=$("#prev"); if(pv) pv.onclick=()=>learn(i-1);
    $("#quit").onclick=open;
    later(()=>play("en_"+w.k),300);
  }

  /* ---------- the pitch, shared by the match and the 90 seconds ---------- */
  function stage(title){
    app.innerHTML=topbar()+`
    <div class="board"><div class="side"><i style="background:linear-gradient(90deg,#1c4fc4 50%,#a3123f 50%)"></i><span>ברצלונה</span></div><div class="score" id="score">0 - 0</div><div class="side">${G.blitz?`<span class="vq-clock" id="clock">90</span>`:`<span>השוער</span><i style="background:var(--keeper)"></i>`}</div></div>
    ${G.blitz?`<div class="vq-time"><i id="tbar"></i></div>`:`<div class="vq-line" id="line">${W.map(w=>`<i data-k="${w.k}"></i>`).join("")}</div>`}
    <div class="pitch vq-pitch" id="pitch"><canvas class="stands" id="stands"></canvas><div class="plane"></div>
      <div class="goal" id="goal"><div class="vq-sign"><button class="en" id="qword" aria-label="לשמוע שוב"></button></div><div class="keeper idle" id="keeper">${KEEPER}</div></div>
      <div class="bshadow" id="bshadow"></div><div class="ball ready" id="ball"></div><div class="lights"></div>
      <div class="flash" id="flash"><div class="box" id="flashbox"></div></div></div>
    <div class="vq-panel" id="panel"></div>
    <div class="vq-foot"><button class="ghost" id="quit">→ יציאה</button><button class="ghost" id="hint">רמז: משפט</button></div>`;
    bindMute();
    $("#quit").onclick=open;
    $("#qword").onclick=()=>{ if(G&&!G.busy) ask(true); };
    $("#hint").onclick=async()=>{ if(!G||G.busy) return; const w=G.w, r=run; killRec(); micState("idle"); say(`<span class="en">${esc(w.s)}</span>`,"hintline"); await play("s_"+w.k); if(r===run&&G&&G.w===w&&!G.busy&&!G.choice) listen(); };
    G.cr=mountCrowd($("#stands"));
  }
  const score=()=>{ $("#score").textContent=`${G.goals} - ${G.saves}`; };
  const say=(html,cls)=>{ const e=$("#vqmsg"); if(e){ e.innerHTML=html; e.className="vq-msg "+(cls||""); } };
  function micState(s){ const b=$("#mic"); if(b){ b.className="vq-mic "+s; b.setAttribute("aria-label",s==="on"?"מקשיב":"לחץ ודבר"); } }

  function panelMic(){
    G.choice=false;
    $("#panel").innerHTML=`<button class="vq-mic idle" id="mic" aria-label="לחץ ודבר">${MIC}</button><div class="vq-msg" id="vqmsg" aria-live="polite">מה הפירוש בעברית?</div><button class="vq-idk" id="idk">לא יודע, תגלה לי</button>`;
    $("#mic").onclick=()=>{ if(G.busy) return; if(rec){ try{ rec.stop(); }catch(e){} } else { if(clip){ try{ clip.pause(); }catch(e){} } listen(); } };
    $("#idk").onclick=()=>{ if(!G.busy) resolve(false); };
  }
  function panelChoice(note){
    killRec(); G.choice=true;
    const w=G.w, o=shuffle([w,...shuffle(W.filter(x=>x!==w)).slice(0,3)]);
    $("#panel").innerHTML=`<div class="vq-msg" id="vqmsg">${note||"מה הפירוש בעברית?"}</div><div class="vq-opts">${o.map(x=>`<button data-k="${x.k}">${esc(x.he)}</button>`).join("")}</div>`;
    $("#panel").querySelectorAll(".vq-opts button").forEach(b=>b.onclick=()=>{ if(G.busy) return; const good=b.dataset.k===w.k; b.classList.add(good?"right":"wrong"); resolve(good); });
  }

  async function ask(again){
    const w=G.w, r=run;
    killRec(); G.busy=false;
    if(!again){
      G.tries=0; G.shown=performance.now();
      const q=$("#qword"); q.textContent=w.en; q.style.fontSize=w.en.length>9?"clamp(27px,8.4vw,42px)":"";
      const ball=$("#ball"), sh=$("#bshadow"); [ball,sh].forEach(e=>{ e.style.transition="none"; e.style.transform=""; e.style.opacity=""; void e.offsetWidth; e.style.transition=""; });
      ball.classList.add("ready"); $("#keeper").className="keeper idle"; $("#flash").classList.remove("show");
      const l=$("#line"); if(l) l.querySelectorAll("i").forEach(i=>i.classList.toggle("now",i.dataset.k===w.k));
      micOn()&&!G.noMic?panelMic():panelChoice();
    } else if(!G.choice) micState("idle");
    if(!G.blitz||again) await play("en_"+w.k);
    if(r!==run||!G||G.w!==w||G.busy||G.choice) return;
    listen();
  }

  /* one recognition session per try. An interim result that already contains the answer scores at once. */
  function listen(){
    if(!G||G.busy||G.choice||rec) return;
    const w=G.w; let R;
    try{ R=new SR(); }catch(e){ G.noMic=true; return panelChoice(); }
    rec=R; R.lang="he-IL"; R.interimResults=true; R.maxAlternatives=5; R.continuous=false;
    let finals=null, err=null, live="";
    R.onresult=e=>{
      const alts=[]; let fin=false; live="";
      for(const res of e.results){ for(let k=0;k<res.length;k++) alts.push(res[k].transcript); live+=res[0].transcript; if(res.isFinal) fin=true; }
      if(live) say("״"+esc(live.trim())+"״","live");
      if(judge(alts,w,false)==="ok"){ killRec(); return resolve(true); }
      if(fin) finals=alts;
    };
    R.onerror=e=>{ err=e.error; };
    R.onend=()=>{
      if(rec!==R) return; rec=null; micState("idle");
      if(!G||G.w!==w||G.busy) return;
      if(err==="not-allowed"||err==="service-not-allowed"||err==="audio-capture"||err==="language-not-supported"){ G.noMic=true; return panelChoice(err==="not-allowed"?"המיקרופון חסום, אז עונים בלחיצה:":"אין כאן זיהוי דיבור, אז עונים בלחיצה:"); }
      if(err==="network"){ G.noMic=true; return panelChoice("אין חיבור לזיהוי הדיבור, אז עונים בלחיצה:"); }
      const heard=finals||(live?[live]:[]), v=judge(heard,w,true);
      if(v==="wrong"||v==="idk") return resolve(false,v==="wrong"?live.trim():"");
      G.tries++;
      if(v==="none"){ if(G.tries===1){ say("מקשיב… אמור את הפירוש בעברית"); return later(()=>{ if(G&&G.w===w) listen(); },250); } G.tries=1; return say("לא שמעתי. לחץ על המיקרופון ואמור את התשובה","warn"); }
      if(G.tries>=2+(v==="near"?1:0)) return panelChoice(`שמעתי ״${esc(live.trim())}״. בוא נבדוק בלחיצה:`);
      say(v==="near"?`״${esc(live.trim())}״ זה קרוב. יש מילה מדויקת יותר?`:`שמעתי ״${esc(live.trim())}״. נסה שוב`,"warn");
      later(()=>{ if(G&&G.w===w) listen(); },v==="near"?900:600);
    };
    try{ R.start(); micState("on"); }catch(e){ rec=null; micState("idle"); say("לחץ על המיקרופון ואמור את התשובה"); }
  }

  /* ---------- goal or save, with the correction right away ---------- */
  function resolve(good,heard){
    if(!G||G.busy) return; G.busy=true; killRec(); micState("idle");
    const w=G.w, v=V(), was=lvl(w), blitz=G.blitz;
    if(good){ G.goals++; P.goals++; v.w[w.k]=Math.min(2,(v.w[w.k]||0)+1); }
    else { G.saves++; v.w[w.k]=0; if(!G.missed.includes(w)) G.missed.push(w); if(!blitz){ const at=Math.min(G.q.length,2); G.q.splice(at,0,w); } }
    save();
    const joined=good&&was<2&&lvl(w)>=2; if(joined) G.joined.push(w);
    const side=Math.random()<.5?-1:1, goal=$("#goal").getBoundingClientRect(), ball=$("#ball"), b=ball.getBoundingClientRect(), sh=$("#bshadow");
    const tx=goal.left+goal.width*(side<0?.14:.86), ty=goal.top+goal.height*(good?.3:.55);
    const dx=tx-(b.left+b.width/2), dy=ty-(b.top+b.height/2), kp=$("#keeper");
    ball.classList.remove("ready"); kp.classList.remove("idle");
    ball.style.transform=`translate(${dx}px,${dy}px) scale(.55) rotate(${good?720:500}deg)`; sh.style.opacity=".2";
    kp.classList.add("dive-"+((side<0)===good?2:0));
    later(()=>{
      score();
      if(good){
        crowd(true); if(G.cr) G.cr.cheer(); if(!calm) confetti(tx,ty);
        const g=$("#goal"); g.classList.remove("ripple"); void g.offsetWidth; g.classList.add("ripple");
        const d=$(`#line i[data-k="${w.k}"]`); if(d) d.classList.add("g");
      } else crowd(false);
      $("#flashbox").innerHTML=good
        ?`<div class="big g">GOAL!</div><div class="vq-heard">גול של אורחי לברצלונה</div><div class="vq-pair"><span class="en">${esc(w.en)}</span><b>${esc(w.he)}</b></div>${joined?`<div class="vq-join">${shirt(w.n,2)}<span>מספר ${w.n} עלה להרכב!</span></div>`:""}`
        :`<div class="big s">SAVED</div>${heard?`<div class="vq-heard">אמרת ״${esc(heard)}״</div>`:""}<div class="vq-pair"><span class="en">${esc(w.en)}</span><b>${esc(w.he)}</b></div>${blitz?"":`<div class="vq-heard">המילה תחזור עוד מעט</div>`}`;
      $("#flash").classList.add("show");
    },calm?80:420);
    later(async()=>{
      const r=run;
      if(!blitz){
        if(good) await play("g"+Math.floor(Math.random()*5));
        else await play("he_"+w.k);
        await new Promise(x=>setTimeout(x,good?150:900));
      } else await new Promise(x=>setTimeout(x,good?350:1500));
      if(r===run&&G) next();
    },calm?250:750);
  }

  function next(){
    if(G.blitz){ if(G.left<=0) return blitzEnd(); if(!G.q.length) G.q=shuffle(W); let w=G.q.shift(); if(w===G.w&&G.q.length){ G.q.push(w); w=G.q.shift(); } G.w=w; return ask(); }
    if(!G.q.length) return matchEnd();
    G.w=G.q.shift(); ask();
  }
  function match(){
    stop(); leaveHome("vq"); window.scrollTo(0,0); G={q:[...shuffle(W.filter(w=>lvl(w)<2)),...shuffle(W.filter(w=>lvl(w)>=2))],goals:0,saves:0,missed:[],joined:[],before:H.snapshot()};
    stage(); score(); whistle(); later(next,600);
  }
  function blitz(){
    stop(); leaveHome("vq"); window.scrollTo(0,0); G={blitz:true,q:shuffle(W),goals:0,saves:0,missed:[],joined:[],left:90,before:H.snapshot()};
    stage(); score(); whistle();
    let last=performance.now(); const g=G;
    G.iv=setInterval(()=>{ const n=performance.now(); if(!document.hidden) g.left-=(n-last)/1000; last=n; const c=$("#clock"); if(!c) return clearInterval(g.iv);
      c.textContent=Math.max(0,Math.ceil(g.left)); $("#tbar").style.transform=`scaleX(${Math.max(0,g.left/90)})`; c.classList.toggle("hot",g.left<=10);
      if(g.left<=0){ clearInterval(g.iv); if(!g.busy) blitzEnd(); } },200);
    later(next,600);
  }

  /* ---------- full time ---------- */
  function result(o){
    const g=G, rw=H.collectRewards(g.before); stop();
    window.scrollTo(0,0);
    app.innerHTML=topbar()+`<section class="vq-end">
      <div class="vq-lbl">${o.label}</div><h1>${o.title}</h1><div class="final">${o.score}</div>
      ${o.stars!=null?`<div class="stars" aria-label="${o.stars} כוכבים">${"★".repeat(o.stars)+"☆".repeat(3-o.stars)}</div>`:""}
      <p>${o.text}</p>${rw.html}
      ${g.joined.length?`<h3>עלו להרכב</h3><div class="vq-new">${g.joined.map(w=>`<div>${shirt(w.n,2)}<span class="en">${esc(w.en)}</span></div>`).join("")}</div>`:""}
      ${g.missed.length?`<h3>לחזור עליהן</h3><div class="vq-miss">${g.missed.map(w=>`<button data-k="${w.k}"><span class="en">${esc(w.en)}</span><b>${esc(w.he)}</b>${SPK}</button>`).join("")}</div>`:""}
      </section><button class="vqgo" id="again"><span>${o.again}</span></button><div class="vq-foot"><button class="ghost" id="quit">→ להרכב</button></div>`;
    bindMute();
    app.querySelectorAll(".vq-miss button").forEach(b=>b.onclick=async()=>{ const r=run; await play("en_"+b.dataset.k); if(r===run) play("he_"+b.dataset.k); });
    $("#again").onclick=()=>{ ctx(); o.go(); }; $("#quit").onclick=open;
    if(!calm&&o.party) setTimeout(()=>confetti(innerWidth/2,innerHeight*.3),200);
    if(o.voice) later(()=>play(o.voice),500);
  }
  function matchEnd(){
    const s=G.saves, stars=s===0?3:s<=2?2:s<=5?1:0, n=inTeam(), v=V(), fullNow=n>=11&&G.joined.length>0;
    if(stars>v.stars) v.stars=stars; P.xp=(P.xp||0)+stars*3+(fullNow?10:0); save(); whistle();
    result({label:"שריקת סיום",title:fullNow?"Visca Barça! ההרכב מלא":stars===3?"משחק מושלם!":s<G.goals?"ניצחון לברצלונה!":"משחק קשה, ולמדת ממנו",score:`${G.goals} - ${s}`,stars,
      text:n>=11?"ידעת את כל 11 המילים פעמיים ברצף. אתה מוכן למבחן.":`${n} מתוך 11 בהרכב. עוד משחק יעלה עוד שחקנים.`,again:"עוד משחק",go:match,party:stars>=2||fullNow,voice:fullNow?"full":null});
  }
  function blitzEnd(){
    const v=V(), g=G.goals, best=g>v.rec, old=v.rec; if(best) v.rec=g; P.xp=(P.xp||0)+(best&&g?3:0); save(); whistle();
    result({label:"נגמר הזמן",title:best&&g?"שיא חדש!":"עוד ניסיון לשיא?",score:String(g),text:best?(old?`השיא הקודם היה ${old}.`:"זה השיא הראשון שלך. עכשיו לשבור אותו."):`השיא שלך: ${v.rec} גולים.`,again:"לשבור את השיא",go:blitz,party:best&&g>0});
  }

  return {card,bindCard,open,stop,_t:{judge,W,BY}};
};
})();
