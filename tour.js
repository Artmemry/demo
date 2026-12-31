/* THE TOUR. It opens the real pages in the frame and works them the way a student would.
   What it says and does is in STOPS, further down: one block for each stop, in plain steps.
   short:1 = also in the three-minute tour. s = its length in seconds, for the clock. */
(function(){ "use strict";
var $=function(q){ return document.querySelector(q); }, ROOT="../", V="full", L=[], at=0, run=0, paused=false, own=false, fr=null, W=null, spent=0, KEEP="bba-tour-keep";
var OK=/^https?:$/.test(location.protocol); if(!OK){ $("#warn").hidden=false; document.querySelectorAll("#start button").forEach(function(b){ b.disabled=true; }); }

/* ---- the visitor's own saved work is set aside during the tour and put back afterwards ---- */
var kept=null;
function grab(){ var o={}; for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(k!==KEEP) o[k]=localStorage.getItem(k); } return o; }
function put(o){ localStorage.clear(); for(var k in o) try{ localStorage.setItem(k,o[k]); }catch(e){} }
function aside(){ if(kept) return true; try{ var o=grab(), j=JSON.stringify(o); localStorage.clear(); try{ localStorage.setItem(KEEP,j); }catch(e){ put(o); return false; } kept=o; return true; }catch(e){ return true; } }
function fresh(){ if(!kept) return; var j=localStorage.getItem(KEEP); localStorage.clear(); if(j) localStorage.setItem(KEEP,j); }
function giveBack(){ if(fr){ fr.remove(); fr=null; W=null; } if(kept){ put(kept); kept=null; } }
try{ var left=localStorage.getItem(KEEP); if(left){ put(JSON.parse(left)); } }catch(e){}
addEventListener("pagehide",function(){ run++; giveBack(); }); addEventListener("pageshow",function(e){ if(e.persisted) location.reload(); });

/* ---- time: everything waits through here, so Pause and Next work at any moment ---- */
var STOP={}, SPEED=+(/[?&]speed=([\d.]+)/.exec(location.search)||[0,1])[1];
function sleep(ms){ var me=run, left=ms/SPEED; return new Promise(function(ok,no){ (function f(t){ setTimeout(function(){ if(me!==run) return no(STOP); if(!paused) left-=t; left<=0?ok():f(Math.min(50,Math.max(4,left))); },t); })(Math.min(50,left)); }); }
function say(t,ms){ $(".cap").textContent=t; return sleep(ms||1000+t.length*60); }
function note(t){ $(".cap").textContent=t; }
function until(f,ms){ var n=0; return (function g(){ var x=null; try{ x=f(); }catch(e){} if(x) return Promise.resolve(x); n+=120; if(n>(ms||15000)) return Promise.reject(new Error("not found")); return sleep(120*SPEED).then(g); })(); }

/* ---- the frame ---- */
function open(u,ready){ ring(); if(fr) fr.remove(); fr=document.createElement("iframe"); fr.title="The page being shown"; fr.allow="autoplay; microphone 'none'"; var loaded=false; fr.onload=function(){ loaded=true; }; fr.src=ROOT+u; $(".stage").insertBefore(fr,$(".stage").firstChild);
  return until(function(){ return loaded&&fr.contentDocument&&fr.contentDocument.readyState==="complete"; },25000).then(function(){ W=fr.contentWindow; W.alert=function(){}; W.confirm=function(){ return false; }; W.open=function(){ return null; };
    try{ if(window.speechSynthesis) Object.defineProperty(W,"speechSynthesis",{value:window.speechSynthesis,configurable:true}); }catch(e){} return until(function(){ return find(ready||"body"); }); }).then(function(){ return sleep(500); }); }
/* find("css") or find("css","words in it") : the first visible one */
function find(q,t){ var a=[].slice.call(W.document.querySelectorAll(q)).filter(function(e){ return e.offsetParent!==null||e.getClientRects().length; }); if(t) a=a.filter(function(e){ return e.textContent.replace(/\s+/g," ").trim().indexOf(t)>=0; }); return a[0]||null; }
function get(q,t){ return typeof q==="string"?until(function(){ return find(q,t); },6000):Promise.resolve(q); }
function still(e){ var last=null, n=0; return (function f(){ return sleep(90*SPEED).then(function(){ var t=e.getBoundingClientRect().top; if(last!==null&&Math.abs(t-last)<1) n++; else n=0; last=t; return n>1?null:f(); }); })(); }
function see(e,blk){ var r=e.getBoundingClientRect(), h=W.innerHeight; if(r.top<110||r.bottom>h-170||blk){ var H=blk==="start"||r.height>h*.55, y=H?r.top-(blk==="start"?120:90):r.top+r.height/2-h*.42; W.scrollBy({top:y,behavior:"smooth"}); return still(e).then(function(){ var b=e.getBoundingClientRect(); if(b.top>h-170||b.bottom<60){ W.scrollBy({top:H?b.top-110:b.top+b.height/2-h*.42,behavior:"instant"}); return still(e); } }); } return Promise.resolve(); }
function ptr(x,y){ $(".ptr").style.transform="translate("+x+"px,"+y+"px)"; }
var RE=null; (function f(){ if(RE&&RE.isConnected) lay(RE); requestAnimationFrame(f); })();
function ring(e){ RE=e||null; if(!e) $(".ring").classList.remove("on"); else lay(e); }
function lay(e,pad){ var r=$(".ring"); var b=e.getBoundingClientRect(), p=pad==null?5:pad, H=$(".stage").clientHeight, t=Math.max(3,b.top-p), u=Math.min(H-3,b.bottom+p); r.style.left=Math.max(2,b.left-p)+"px"; r.style.top=t+"px"; r.style.width=Math.min($(".stage").clientWidth-6,b.width+2*p)+"px"; r.style.height=Math.max(10,u-t)+"px"; r.classList.add("on"); }
function to(e){ var b=e.getBoundingClientRect(); ptr(b.left+Math.min(b.width*.5,220),b.top+Math.min(b.height*.6,60)); return sleep(700); }
function show(q,t,blk){ return get(q,t).then(function(e){ return see(e,blk).then(function(){ ring(e); return to(e); }).then(function(){ return e; }); }); }
function press(q,t){ return show(q,t).then(function(e){ return sleep(200).then(function(){ ring(); e.click(); return sleep(450); }); }); }
function write(e,v){ var p=e.tagName==="TEXTAREA"?W.HTMLTextAreaElement:W.HTMLInputElement; Object.getOwnPropertyDescriptor(p.prototype,"value").set.call(e,v); e.dispatchEvent(new W.Event("input",{bubbles:true})); }
function type(q,v,ms){ return get(q).then(function(e){ return see(e).then(function(){ return to(e); }).then(function(){ e.focus({preventScroll:true}); var i=0; write(e,""); return (function f(){ if(i>=v.length) return sleep(250); i++; write(e,v.slice(0,i)); return sleep(ms||75).then(f); })(); }).then(function(){ return e; }); }); }

/* ---- the vocabulary trainers ---- */
/* the lists are shuffled each time ; for the tour the wanted words come first. n = length of the list, w = their places in it */
function first(n,w){ var T=w.slice(), a=[], q=[], i, r=W.Math.random; for(i=0;i<n;i++){ a.push(i); if(w.indexOf(i)<0) T.push(i); } for(i=n-1;i>0;i--){ var j=a.indexOf(T[i]), x=a[i]; q.push((j+.5)/(i+1)); a[i]=a[j]; a[j]=x; } W.Math.random=function(){ return q.length?q.shift():r(); }; }
function corpus(){ return W.eval("CORPUS"); }
function wanted(lesson,ids){ var c=corpus().filter(function(e){ return e.lesson===lesson; }).map(function(e){ return e.id; }); first(c.length,ids.map(function(i){ return c.indexOf(i); })); }
function answer(v,ms){ return type("input.typed",v,ms).then(function(){ return until(function(){ return find(".entry .btn.primary","Vérifier")||find(".entry .btn.primary","Comprobar"); }).then(press); }); }
function quick(v){ return get("input.typed").then(function(e){ write(e,v); return sleep(350); }).then(function(){ find(".entry .btn.primary","Vérifier").click(); return sleep(650); }).then(function(){ return next(1); }); }
function next(fast){ return get(".entry .btn.primary",fast===0?null:"").then(function(){ var a=[].slice.call(W.document.querySelectorAll(".entry .btn.primary")).filter(function(b){ return !b.disabled; }), b=a[a.length-1]; return (fast?Promise.resolve():to(b)).then(function(){ ring(); b.click(); return sleep(350); }); }); }
function fb(){ return show(".entry .feedback"); }
function link(o){ return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""); }
var LEX="A-Level-French-Edexcel-Vocab-training/index.html", COLL="?task="+link({label:"La collaboration",lessons:["U10.2"],t:1,m:{d:1}})+"#U10.2";
/* an invented student, three weeks in: only for the Review and Progress screens */
function student(){ var S={name:"Demo",audio:true,srs:{},sessions:[],exams:[],created:Date.now()-26*864e5,v:3}, D=864e5, n=0; corpus().forEach(function(e){ if(!/^U(1|2|4|5|9|10)$/.test(e.unit)) return; n++; if(n%3===0) return; var c=e.lesson==="U10.2", r=(n*7919)%100, seen=3+r%3, known=r<46; S.srs[e.id+"|r"]={ef:2.5,int:known?25:6,reps:known?4:2,due:Date.now()+(c?-1:3+r%9)*D,seen:seen,ok:seen-(r%5===0?1:0),lapses:0}; if(r<72) S.srs[e.id+"|f"]={ef:2.3,int:r<21?24:6,reps:r<21?4:2,due:Date.now()+(c?-1:2+r%7)*D,seen:seen+1,ok:seen+1-(r%2?1:0)-(r%3?0:1),lapses:0}; }); localStorage.setItem("lexique-fr-v2",JSON.stringify(S)); }

/* ================================================================ THE STOPS */
var STOPS=[
{t:"Years 7 to 11 French: by ear",who:"French vocabulary, Year 10",s:27,go:async function(){
  note("Every lesson of the course has its own word list. This one is Year 10, modal verbs."); await open("KS3-KS4-French-Vocabulary-training/index.html#Y10U3.3",".btn.primary"); await sleep(3200);
  await say("A student picks a direction: into French, into English, mixed, or by ear."); first(29,[19,14]); await press("button","Dictée"); await press(".btn.primary","Commencer");
  await say("The computer says the word. The student types what they hear.",3600); await answer("nous pouvons"); await fb(); await say("Right. The meaning is shown too, so the sound, the spelling and the sense stay together."); }},
{t:"Years 7 to 11 Spanish: a near miss",short:1,who:"Spanish vocabulary, Year 10",s:21,ss:21,go:async function(){
  note(V==="short"?"Every lesson has its own word list. This one is Year 10 Spanish: querer, deber, poder.":"The same trainer in Spanish: querer, deber, poder."); await open("KS3-KS4-Spanish-Vocabulary-training/index.html#Y10U3.7",".btn.primary"); await sleep(1500);
  first(19,[8,1]); await press("button","Inglés → Español"); await press(".btn.primary","Empezar"); note("The student knows the word but doubles a letter."); await answer("quierres"); await fb();
  await say("“Nearly”, not “No”. A slip is not treated like a word that was never learnt."); await say("The other meaning is there as well: quieres is both “you want” and “you love”."); }},
{t:"One A-Level list: read it",short:1,who:"Le Lexique, A-Level French vocabulary",s:21,ss:13,go:async function(){
  note("Now one A-Level list, step by step. The topic is collaboration in occupied France."); await open(LEX,".unit-tile"); await sleep(1800); await press(".unit-tile","La France occupée"); 
  var b=await until(function(){ return [].slice.call(W.document.querySelectorAll("button")).filter(function(x){ return x.textContent==="Liste"; })[1]; }); await press(b);
  await show("tr","dénoncer"); await say("Words are listed with all their partners. Dénoncer, trahir, balancer: to denounce, to betray, to grass on.",V==="short"?5200:0); if(V!=="short") await say("Each one can be heard, and the list can be printed or saved in Word."); }},
{t:"Step 1: understand the word",short:1,who:"Le Lexique · Lire",s:36,ss:34,go:async function(){
  note("The teacher has set this list. The student meets each word three times, each time harder."); await open(LEX+COLL,".btn.primary"); await sleep(V==="short"?3000:4200); wanted("U10.2",["U10.4.017","U10.4.013","U10.4.008","U10.4.014"]); await press(".btn.primary","Commencer");
  note("First, reading: what does it mean?"); await answer("to inform on"); await fb(); await say("Right. Six English answers are accepted, because the word has six."); await next();
  note("The next one goes wrong."); await answer("the treaty"); await fb(); await say("The answer is not given away. The student gets a hint and thinks again."); await answer("the traitor"); await fb(); await say("Found, with one hint. This word will come back sooner.",3000); await next(); }},
{t:"Step 2: write it",short:1,who:"Le Lexique · Écrire",s:32,ss:32,cont:1,go:async function(){
  note("Two more words, quickly…"); if(!W||!find("input.typed")||!find(".entry","la dénonciation")) await prep(2); await quick("denunciation"); await quick("cooperate");
  await show(".entry"); await say("And dénoncer is back. Now it has to be written in French."); await answer("denoncer"); await fb(); await say("Accepted, with a reminder about the accent."); await next();
  note("Next, a gender mistake."); await answer("la traître"); await fb(); await say("The feedback names the problem: the word is right, the article is not."); await answer("le traître",60); await sleep(900); await next(); }},
{t:"Step 3: hear it",short:1,who:"Le Lexique · Dictée",s:16,ss:15,cont:1,go:async function(){
  if(!W||!find("input.typed")||!find(".entry","the denunciation")) await prep(6); note("Two more to write…"); await quick("la dénonciation"); await quick("collaborer");
  await show(".entry"); await say("Third time for dénoncer: by ear. Understood, written and heard.",3600); await answer("dénoncer"); await fb(); await say("Only a list that has been written counts as done.",V==="short"?2600:0); }},
{t:"Weeks later: it comes back",short:1,who:"Le Lexique · Review",s:13,ss:13,go:async function(){
  if(!W||!/Vocab-training/.test(W.location.pathname)||!/French-Ed/.test(W.location.pathname)) await open(LEX,".unit-tile"); student(); note("Three weeks on, with an example student made up for this tour."); await open(LEX,"#tab-revision"); await press("#tab-revision"); await show(".lede");
  await say("Known words come back after a day, then about a week, then at longer and longer gaps. Forgotten ones start again."); }},
{t:"What the student sees",short:1,who:"Le Lexique · Progress",s:13,ss:12,cont:1,go:async function(){
  if(!W||!localStorage.getItem("lexique-fr-v2")||!find("#tab-suivi")){ await open(LEX,".unit-tile"); student(); await open(LEX,"#tab-suivi"); } await press("#tab-suivi"); note("Understanding a word is one thing, producing it is another.");
  await show(".kpi","COMPREHENSION ACCURACY".toLowerCase()).catch(function(){ return show(".kpi:nth-child(2)"); }); await sleep(2600); await show(".kpi:nth-child(3)"); await say("The two are counted apart. The gap shows where to work. Example figures.",V==="short"?4200:0); }},
{t:"The same in Spanish: Lorca and Almodóvar",who:"El Léxico, A-Level Spanish vocabulary",s:22,go:async function(){
  note("El Léxico works the same way. This list is for writing about symbols in the play and the film."); await open("A-Level-Spanish-Edexcel-Vocabulary-training/index.html#ESS.10",".btn.primary"); await sleep(2400);
  wanted("ESS.10",["ESS.10.007"]); await press("button","Español → Inglés"); await press(".btn.primary","Empezar"); await answer("shadow"); await fb(); await sleep(2200); await answer("omen"); await fb(); await say("Foreshadowing, omen, premonition: any of them is right, and the student sees them all."); }},
{t:"The words at work",short:1,who:"A-Level French activities",s:27,ss:13,go:async function(){
  note("The words from the list now carry a full unit on the same topic."); await open("A-Level-French-BBA/U10_1_la_collaboration.html","#bbaAudio"); await sleep(900); var a=await show("#bbaAudio",null,"center");
  if(V!=="short"){ note("It opens with a short radio report, as in the listening exam."); try{ var p=a.play(); if(p&&p.catch) p.catch(function(){}); }catch(e){} await sleep(7500); try{ a.pause(); }catch(e){} }
  var h=await until(function(){ return [].slice.call(W.document.querySelectorAll("p")).filter(function(x){ return /un voisin qui dénonce/.test(x.textContent); })[0]; }); await show(h); await say("There it is again: “un voisin qui dénonce…”. Vocabulary, reading, grammar and speaking share one question."); 
  if(V!=="short"){ var g=await until(function(){ return [].slice.call(W.document.querySelectorAll("h2")).filter(function(x){ return /^G\./.test(x.textContent.trim()); })[0]; }).catch(function(){ return null; }); if(g){ await show(g,null,"start"); await say("It ends on a speaking card, as in the oral exam."); } } }},
{t:"Draw what you read",who:"A-Level French activities · a game",s:22,go:async function(){
  note("A game. The figures are hidden: the student reads the sentence and draws the graph."); await open("A-Level-French-BBA/Jeu_T1_Courbe_Famille.html",".cv"); await show(".stage .read"); await sleep(3800);
  var v=await show(".cv",null,"center"); ring(); v.setPointerCapture=function(){}; var P=[[0,.10],[.12,.2],[.25,.33],[.4,.46],[.55,.56],[.7,.66],[.82,.74],[.9,.75],[1,.75]], ev=function(k,x,y){ var b=v.getBoundingClientRect(), X=b.left+b.width*(58+x*622)/700, Y=b.top+b.height*(316-y*296)/360; ptr(X,Y); v.dispatchEvent(new W.PointerEvent(k,{bubbles:true,clientX:X,clientY:Y,buttons:1,pointerId:1,pointerType:"mouse"})); };
  $(".ptr").style.transition="none"; try{ ev("pointerdown",0,.1); for(var i=1;i<P.length;i++) for(var k=1;k<=8;k++){ ev("pointermove",P[i-1][0]+(P[i][0]-P[i-1][0])*k/8,P[i-1][1]+(P[i][1]-P[i-1][1])*k/8); await sleep(45); } v.dispatchEvent(new W.PointerEvent("pointerup",{bubbles:true,pointerId:1})); } finally { $(".ptr").style.transition=""; }
  await press(".stage .b.p"); note("In green, the real curve: births outside marriage in France since 1975."); await sleep(3600); await show(".stage .fb"); await say("Students learn to describe a trend, which the speaking exam asks for."); }},
{t:"Translation into French, gap by gap",short:1,who:"A-Level French activities · a game",s:26,ss:25,go:async function(){
  note("Translation into French, built on what past papers test again and again."); await open("A-Level-French-BBA/Jeu_P2_Traduction_a_trous.html",".gapt"); await sleep(1200); var z=[]; W.GAME.rounds[0].lines.forEach(function(l){ l.g.forEach(function(g){ z.push(g.a[0]); }); }); var I=W.document.querySelectorAll(".gapt");
  for(var i=2;i<I.length;i++){ write(I[i],z[i]); await sleep(110); } await type(I[0],"devraient"); await type(I[1],"à"); await press(".stage .b.p"); await show(".stage .fb"); await say("Two slips, and each gets its own explanation: “tout le monde” is singular, and “refuser” needs another small word."); 
  await type(I[0],"devrait",55); await type(I[1],"de"); await press(".stage .b.p"); await show(".stage .fb"); if(V!=="short") await say("All nine right, on the second try."); else await sleep(1500); }},
{t:"An essay on Lorca",who:"A-Level Spanish activities",s:29,go:async function(){
  note("La casa de Bernarda Alba: an essay workshop with real exam questions."); await open("A-Level-Spanish-BBA/LCBA_Taller_Astar.html","#intro"); await sleep(3200);
  await show(".tab-btn","Frases evaluativas"); await say("Connectors, phrases and key quotations are at hand.",3000); ring(); note("The student drafts an introduction and a first paragraph.");
  await type("#intro","En La casa de Bernarda Alba, Lorca presenta una casa donde nadie habla con libertad. La Poncia aconseja a Adela que tenga paciencia; sin embargo, su consejo no nace solo del cariño, sino también del miedo.",9);
  await type("#peel1","En primer lugar, el consejo parece prudente, dado que La Poncia conoce las reglas del pueblo. No obstante, al pedir silencio, acaba defendiendo el mismo orden que condena a Adela.",9);
  await press("#btn-evaluate"); await sleep(700); var o=await until(function(){ return find("#feedback,.feedback,#feedback-content,.fb-list,.retro"); },4000).catch(function(){ return null; }); if(o) await show(o,null,"start"); await say("At the press of a button: length, structure, connectors, quotations, and what is still missing."); }},
{t:"How it reaches the teacher",who:"Le Lexique · Progress",s:18,go:async function(){
  note("Everything stays in the student's own browser until they decide to send it."); await open(LEX,".unit-tile"); student(); await open(LEX,"#tab-suivi"); await press("#tab-suivi"); await show("button","Send via MS Forms"); await say("One button sends a short code through a Microsoft form. The tour does not press it."); await say("The results can then appear in the teacher's homework tracker, class by class."); }}
];
/* arriving in the middle of the list with Next or Back: go through the first words quickly */
async function prep(n){ note("One moment: going through the earlier words of the list."); await open(LEX+COLL,".btn.primary"); wanted("U10.2",["U10.4.017","U10.4.013","U10.4.008","U10.4.014"]); find(".btn.primary","Commencer").click(); await sleep(300); var A=["to denounce","the traitor","denunciation","cooperate","dénoncer","le traître"]; for(var i=0;i<n;i++) await quick(A[i]); }

/* ================================================================ PLAYING */
function total(v){ return STOPS.filter(function(x){ return v==="full"||x.short; }).reduce(function(a,x){ return a+(v==="short"&&x.ss||x.s); },0); }
function mins(s){ var m=Math.round(s/30)/2; return "about "+(m%1?Math.floor(m)+"½":m)+" minutes"; }
$("#tf").textContent=mins(total("full"))+", "+STOPS.length+" stops"; $("#ts").textContent=mins(total("short"))+", mostly vocabulary";
function list(){ var o=$("ol.st"); o.innerHTML=""; L.forEach(function(s,i){ var li=document.createElement("li"), b=document.createElement("button"); b.type="button"; b.textContent=s.t; var t=document.createElement("span"); t.textContent=Math.floor(len(s)/60)+":"+("0"+len(s)%60).slice(-2); b.appendChild(t); b.onclick=function(){ play(i); }; li.appendChild(b); o.appendChild(li); }); }
function len(s){ return V==="short"&&s.ss||s.s; }
function screen(n){ ["start","run","end"].forEach(function(x){ $("#"+x).hidden=x!==n; }); }
function begin(v){ V=v; L=STOPS.filter(function(x){ return v==="full"||x.short; }); if(!aside()){ $("#warn").innerHTML="<b>This browser's storage is nearly full,</b> so the tour cannot set your own work aside safely. Please open the tour in a private window."; $("#warn").hidden=false; return; } fresh(); screen("run"); list(); play(0); }
function hold(p,t){ paused=p; $("#pp").textContent=p?"Play":"Pause"; $(".tip").hidden=!t; $(".tip").textContent=t||""; if(p&&window.speechSynthesis) speechSynthesis.cancel(); }
var TIMES=window.TOUR_TIMES=[];
async function play(i){ var me=++run; if(window.speechSynthesis) speechSynthesis.cancel(); own=false; $(".shield").hidden=false; $(".ptr").style.display=""; hold(false); if(i>=L.length) return finish(); at=i; var s=L[i]; $(".meta").textContent="Stop "+(i+1)+" of "+L.length+" · "+s.who; $("#run h2").textContent=s.t; $("#bk").disabled=i===0; $("#nx").textContent=i===L.length-1?"Finish":"Next";
  document.querySelectorAll("ol.st button").forEach(function(b,k){ if(k===i){ b.setAttribute("aria-current","step"); if(innerWidth>820){ var o=$("ol.st"); o.scrollTop=b.offsetTop-60; } } else b.removeAttribute("aria-current"); }); var before=L.slice(0,i).reduce(function(a,x){ return a+len(x); },0), all=total(V), t0=performance.now(), off=0, last=t0;
  var iv=setInterval(function(){ if(me!==run) return clearInterval(iv); var n=performance.now(); if(paused) off+=n-last; last=n; $(".bar i").style.width=Math.min(100,100*(before+Math.min(len(s),(n-t0-off)/1000*SPEED))/all)+"%"; },300);
  if(!s.cont&&i>0) fresh();
  try{ await s.go(); ring(); await sleep(500); }catch(e){ if(e===STOP||me!==run) return; window.TOUR_ERR=(window.TOUR_ERR||[]).concat(s.t+": "+(e&&e.message)); note("This page did not answer as expected. Going on to the next one."); try{ await sleep(2500); }catch(x){ return; } }
  TIMES[i]=Math.round((performance.now()-t0-off)/1000*SPEED); if(me===run) play(i+1); }
function finish(){ run++; ring(); giveBack(); if(window.speechSynthesis) speechSynthesis.cancel(); screen("end"); scrollTo(0,0); }
document.querySelectorAll("#start .big button").forEach(function(b){ b.onclick=function(){ begin(b.dataset.v); }; });
$("#again").onclick=function(){ screen("start"); }; $("#quit").onclick=finish; $("#bk").onclick=function(){ play(Math.max(0,at-1)); }; $("#nx").onclick=function(){ play(at+1); };
$("#pp").onclick=function(){ if(own) return play(at); hold(!paused,paused?"":"Paused"); };
$(".shield").onclick=function(){ hold(!paused,paused?"":"Paused. Press Play, or click here, to go on."); };
$("#try").onclick=function(){ own=true; hold(true,"It is your turn: use the page as a student would. Play starts this stop again."); setTimeout(function(){ if(own) $(".tip").hidden=true; },6000); $(".shield").hidden=true; $(".ptr").style.display="none"; ring(); };
/* tour.html?short shows the short tour first, for a link that goes straight to it */
if(/[?&]short/.test(location.search)){ var B=$("#start .big"); B.insertBefore(B.lastElementChild,B.firstElementChild); B.firstElementChild.className="p"; B.lastElementChild.className=""; }
})();
