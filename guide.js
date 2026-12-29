/* המוזיקה וההדרכה הקולית. משותף ל-index.html ול-3d.html.
   EKMusic: רצועה אחת, עוצמה לפי מסך, נחלשת כשמדברים ונעלמת כשהמיקרופון מקשיב.
   EKGuide: "מה עושים?": כל צעד מוקרא בעברית ומודגש בזמן ההקראה. הקלטות: vq/h_<מזהה>_<צעד>.mp3 */
(function(){
"use strict";
const calm=matchMedia("(prefers-reduced-motion: reduce)").matches;

window.makeMusic=function(H){ /* H: ctx, muted, on (P.music) */
  let el=null, g=null, level=0, ducks=0, t0=0;
  const want=()=>H.muted()||!H.on()||document.hidden?0:level*(ducks?.3:1);
  function apply(){
    const v=want();
    if(!el){ if(v<=0) return; const a=H.ctx(); if(!a) return; el=new Audio("vq/midfield-sun.mp3"); el.loop=true; g=a.createGain(); g.gain.value=0; a.createMediaElementSource(el).connect(g); g.connect(a.destination); }
    const a=H.ctx(); clearTimeout(t0);
    if(v>0){ if(a.state==="suspended") a.resume(); if(el.paused){ const p=el.play(); if(p&&p.catch) p.catch(()=>{}); } }
    g.gain.cancelScheduledValues(a.currentTime); g.gain.setTargetAtTime(v,a.currentTime,v>g.gain.value?.35:.07);
    /* באמת עוצרים רק כשהמוזיקה כבויה, לא בהפסקה קצרה להקשבה */
    if(v<=0) t0=setTimeout(()=>{ if(want()<=0) el.pause(); },document.hidden||H.muted()||!H.on()?350:9000);
  }
  document.addEventListener("visibilitychange",apply);
  return {level(v){ level=v; apply(); }, duck(on){ ducks=Math.max(0,ducks+(on?1:-1)); apply(); }, refresh:apply, get playing(){ return !!el&&!el.paused&&want()>0; }, _el:()=>el};
};

const STEPS={
  home:["כאן מתכוננים למבחן. לחץ על הכפתור הצהוב, ותלמד 11 מילים באנגלית.","כל תשובה נכונה היא גול, וכל גול הוא נקודה בקופה לברצלונה.","אוספים את כל הנקודות, ונוסעים עם אבא למשחק."],
  squad:["כל מילה באנגלית היא שחקן של ברצלונה.","מתחילים בהיכרות: שם שומעים ולומדים את המילים.","אחר כך לוחצים על ״למשחק״. שתי תשובות נכונות ברצף, והשחקן עולה למגרש."],
  learn:["מקשיבים למילה באנגלית.","מנחשים מה הפירוש שלה בעברית.","לוחצים על הקלף, ומגלים אם צדקת."],
  match:["על המסך מופיעה מילה באנגלית.","כשהמיקרופון נצבע בירוק, אומרים בקול מה הפירוש בעברית.","תשובה נכונה היא גול. אם טעית, תשמע את התשובה, והמילה תחזור עוד מעט."],
  tap:["על המסך מופיעה מילה באנגלית.","לוחצים על הפירוש הנכון בעברית.","תשובה נכונה היא גול. אם טעית, תשמע את התשובה, והמילה תחזור עוד מעט."],
  blitz:["יש לך תשעים שניות.","עונים מה הפירוש של כל מילה, כמה שיותר מהר.","כל תשובה נכונה היא גול. בוא נראה אם תשבור את השיא!"],
  spell:["שומעים מילה, ורואים איך כותבים אותה. ואז האותיות נעלמות.","האותיות תלויות בשער. לוחצים עליהן לפי הסדר, משמאל לימין.","כל אות נכונה מתנפצת. כשהמילה שלמה, זה גול!"],
  trip:["כל גול באנגלית מוסיף נקודה לקופה של ברצלונה.","כשהקופה מתמלאת, נפתחות תחנות: דרכון, טיסה, מלון, וכרטיס למשחק.","באותן נקודות קונים גם הפתעות, ומקבלים אותן בברצלונה."],
  s1:["תשמע אות באנגלית. לחץ על האות ששמעת."],
  s2:["תראה אות קטנה. לחץ על אותה אות, כשהיא גדולה."],
  s3:["תראה תמונה ותשמע מילה באנגלית. לחץ על האות שהמילה מתחילה בה."],
  s4:["תשמע שם של כוכב כדורגל. לחץ על האות שהשם שלו מתחיל בה."],
  s5:["תראה תמונה. לחץ על המילה המתאימה באנגלית."],
  s6:["בשם של השחקן חסרה אות אחת. לחץ על האות החסרה."],
  s7:["תקרא מילה בעברית. לחץ על אותה מילה באנגלית."],
  s8:["תשמע מילה באנגלית. לחץ על המילה ששמעת."],
  s9:["תקרא או תשמע שם באנגלית. לחץ על השם של אותו שחקן."],
  s10:["במשפט באנגלית חסרה מילה. לחץ על המילה שמשלימה אותו."],
  t_meaning:["תראה ותשמע מילה באנגלית. לחץ על הפירוש שלה בעברית."],
  t_say:["תקרא מילה בעברית. לחץ על אותה מילה באנגלית."],
  t_cat:["תראה מילה באנגלית. לחץ על הקבוצה שהיא שייכת אליה."],
  t_full:["במבדק הזה השאלות מעורבבות. לפני כל תשובה, קרא מה שואלים."],
  d_pass:["מוסרים את הכדור לפי סדר האלפבית באנגלית. לחץ על האות הבאה בתור."],
  d_keeper:["אתה השוער. עצור רק כדורים עם האות שמופיעה למעלה."],
  d_memory:["הופכים שתי חולצות. מחפשים אות גדולה, ואת אותה אות קטנה."],
  x_pass:["תשמע שם של כוכב. מסור את הכדור לשחקן עם האות שהשם מתחיל בה."]
};
const TITLE={home:"מה עושים כאן?",spell:"קליעה למטרה",blitz:"90 שניות",trip:"הקופה לברצלונה",learn:"היכרות",squad:"ברצלונה של אורחי"};

window.makeGuide=function(H){ /* H: P, save, muted, music */
  const seen=id=>((H.P.gd||{})[id])||0;
  let open=null, clip=null;
  function voice(src){ return new Promise(res=>{ if(H.muted()) return res(); const a=clip=new Audio(src); let d=false; const fin=()=>{ if(!d){ d=true; H.music.duck(false); res(); } }; H.music.duck(true); a.onended=a.onerror=a.onpause=fin; const p=a.play(); if(p&&p.catch) p.catch(fin); setTimeout(fin,15000); }); }
  const hush=()=>{ if(clip){ try{ clip.pause(); }catch(e){} clip=null; } };
  /* go = מה קורה בלחיצה על "מתחילים". closed = תמיד, גם בסגירה בלי להתחיל */
  function show(id,go,closed){
    const S=STEPS[id]; if(!S||open) return go&&go();
    H.P.gd=H.P.gd||{}; H.P.gd[id]=seen(id)+1; H.save();
    const d=open=document.createElement("dialog"); d.className="gd"; d.setAttribute("aria-label","מה עושים?");
    d.innerHTML=`<div class="gd-top"><img src="vq/art/b_ready.webp" alt=""><h2>${TITLE[id]||"מה עושים?"}</h2></div>
      <ol class="${S.length===1?"one":""}">${S.map((t,i)=>`<li style="--i:${i}"><b>${i+1}</b><span>${t}</span></li>`).join("")}</ol>
      <button class="vqgo" data-go><span>${go?"הבנתי, מתחילים":"הבנתי"}</span></button><button class="ghost" data-re>לשמוע שוב</button>`;
    document.body.appendChild(d);
    let round=0, over=false; const li=[...d.querySelectorAll("li")];
    async function read(){ const r=++round; hush(); for(let i=0;i<S.length;i++){ if(r!==round||over) return; li.forEach((e,k)=>{ e.classList.toggle("on",k===i); e.classList.toggle("was",k<i); });
        const t=performance.now(); await voice(`vq/h_${id}_${i}.mp3`); const left=(H.muted()?2200:250)-(performance.now()-t); if(left>0) await new Promise(x=>setTimeout(x,left)); }
      if(r===round&&!over) li.forEach(e=>{ e.classList.remove("on"); e.classList.add("was"); }); }
    function end(start){ if(over) return; over=true; round++; hush(); open=null; d.classList.add("out"); setTimeout(()=>{ try{ d.close(); }catch(e){} d.remove(); },calm?0:200); closed&&closed(); if(start&&go) go(); }
    d.addEventListener("cancel",e=>{ e.preventDefault(); end(false); });
    d.onclick=e=>{ if(e.target.closest("[data-go]")) end(true); else if(e.target.closest("[data-re]")) read(); else if(e.target===d) end(false); };
    d.showModal(); setTimeout(()=>{ if(!over) read(); },350);
  }
  /* פעמיים ראשונות ההסבר עולה לבד. אחר כך רק בלחיצה על "מה עושים?" */
  const first=(id,go)=>seen(id)<2?show(id,go):go&&go();
  return {show,first,STEPS,voice,hush,get open(){ return !!open; }};
};
})();
