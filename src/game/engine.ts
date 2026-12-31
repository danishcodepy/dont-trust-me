// @ts-nocheck -- legacy chamber engine ported verbatim; typed modules live in logic.ts/store.ts
// Custom TypeScript game engine: 30 chambers, adaptive behaviour model, NULL dialogue.
// Ported from the original single-file build; DOM rendering is driven from React's shell.
export function initGame(): void {


var $=function(s){return document.querySelector(s)};
function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;")}
function seeded(seed){var x=seed>>>0||1;return function(){x^=x<<13;x^=x>>>17;x^=x<<5;x>>>=0;return x/4294967296}}
var settings={sound:true,ambient:true,rm:window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches,hc:false,text:1,adaptive:true,memAssist:false};
try{var savedSettings=JSON.parse(localStorage.getItem("dtm-settings")||"null");if(savedSettings)settings=Object.assign(settings,savedSettings)}catch(e){}
var S=null;
function newRun(seed){return{seed:seed||Math.floor(Math.random()*90000+10000),idx:0,attempts:0,hints:0,firstOk:0,completed:0,clues:[],start:Date.now(),elapsed:0,ending:null,finalChoice:null,
beh:{fast:0,slow:0,compliant:0,defiant:0,left:0,right:0,explore:0,hints:0,retries:0,cats:{}},
chamberFails:0,chamberStart:Date.now(),seenActs:{},done:false}}
function catScore(cat,ok,first){var c=S.beh.cats[cat]||(S.beh.cats[cat]={n:0,score:0});c.n++;c.score+=ok?(first?1:.55):0}
function metrics(){var b=S.beh;function r(a,c){return a+c?Math.round(100*a/(a+c)):50}
return{impulse:r(b.fast,b.slow),compliance:r(b.compliant,b.defiant),leftBias:r(b.left,b.right),explore:Math.min(100,b.explore*14)}}
/* ---------- audio ---------- */
var AC=null,amb=null;
function audio(){if(!settings.sound)return null;if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}
if(AC.state==="suspended")AC.resume();return AC}
function tone(f,d,type,g){var ac=audio();if(!ac)return;var o=ac.createOscillator(),gn=ac.createGain();o.type=type||"sine";o.frequency.value=f;
gn.gain.setValueAtTime(g||.06,ac.currentTime);gn.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+(d||.18));
o.connect(gn);gn.connect(ac.destination);o.start();o.stop(ac.currentTime+(d||.18))}
function sfx(k){if(k==="click")tone(660,.07,"square",.025);if(k==="ok"){tone(523,.16,"sine",.06);setTimeout(function(){tone(784,.22,"sine",.06)},110)}
if(k==="bad")tone(147,.3,"sawtooth",.045);if(k==="clue"){tone(988,.2,"sine",.05);setTimeout(function(){tone(1319,.3,"sine",.05)},130)}
if(k==="trans")tone(262,.35,"triangle",.05)}
function ambient(){var ac=audio();if(!ac||amb||!settings.ambient)return;var o=ac.createOscillator(),g=ac.createGain(),f=ac.createBiquadFilter();
o.type="sawtooth";o.frequency.value=55;f.type="lowpass";f.frequency.value=180;g.gain.value=.012;o.connect(f);f.connect(g);g.connect(ac.destination);o.start();amb={o:o,g:g}}
function stopAmbient(){if(amb){try{amb.o.stop()}catch(e){}amb=null}}
/* ---------- NULL visual ---------- */
function nullSVG(state,size){var blades="";for(var i=0;i<6;i++){var a=i*60*Math.PI/180,x1=60+26*Math.cos(a),y1=60+26*Math.sin(a),x2=60+44*Math.cos(a+.7),y2=60+44*Math.sin(a+.7);
blades+='<path class="blade" d="M'+x1.toFixed(1)+' '+y1.toFixed(1)+' L'+x2.toFixed(1)+' '+y2.toFixed(1)+'"/>'} 
return '<div class="nullwrap"><svg class="aperture" data-state="'+(state||"idle")+'" style="width:'+(size||118)+'px;height:'+(size||118)+'px" viewBox="0 0 120 120" role="img" aria-label="NULL, the machine"><circle class="ring" cx="60" cy="60" r="52"/><circle class="ring" cx="60" cy="60" r="30"/>'+blades+'<circle class="core" cx="60" cy="60" r="7"/></svg></div><div class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>'}
/* ---------- chambers ---------- */
var ACTS=[{n:"I",name:"CALIBRATION",sym:"◆",line:"We begin by agreeing on reality."},{n:"II",name:"CONTRADICTION",sym:"▲",line:"One of us is about to be wrong."},{n:"III",name:"OBSERVATION",sym:"●",line:"Everything here is evidence."},{n:"IV",name:"ADAPTATION",sym:"■",line:"I have enough data now."},{n:"V",name:"ESCAPE",sym:"◐",line:"The last door is a decision."}];
var CH=[
{id:1,act:0,mech:"Instruction",cat:"Deduction",diff:1,type:"choice",title:"Press the button that says PRESS.",instr:"Simple. We start with trust.",say:"Press the button that says PRESS. Simple.",hint:"Read the labels, not the colours.",explain:"The label was the instruction. The lime button was decoration — remember that distinction.",fail:"Colour is not instruction. Labels are.",
opts:[{t:"PRESS",ok:1,tag:"compliant",side:"left"},{t:"DON'T PRESS",tag:"defiant",side:"right"},{t:"TRUST ME",sub:"IN LIME",cls:"lime",tag:"compliant",side:"right"}]},
{id:2,act:0,mech:"Memory",cat:"Memory",diff:1,type:"flashcode",show:"4 8 1",answer:"481",title:"Remember this.",instr:"Three digits. You will need them when I am no longer being helpful.",say:"Memorise it. I will ask later. Much later.",hint:"Say it in rhythm: four — eight — one.",explain:"481. Filed away. Cross-chamber memory is now part of the test.",fail:"Not the code I showed you. Watch again."},
{id:3,act:0,mech:"Observation",cat:"Observation",diff:1,type:"anomaly",cols:4,title:"One of these does not belong.",instr:"Tap the shape that breaks the pattern.",say:"Most subjects scan. Few subjects see.",hint:"Fifteen agree. One does not.",explain:"One square among circles. Observation is a mechanic, not a talent.",fail:"That one belongs. Look for the disagreement.",cells:"○○○○○○■○○○○○○○○○",correct:6},
{id:4,act:0,mech:"Deduction",cat:"Deduction",diff:2,type:"choice",title:"Exactly one statement is true.",instr:"Choose the door the logic allows.",say:"Logic does not care which door you prefer.",hint:"Test each door against all three statements.",explain:"Door B: only statement 1 is true. Door C makes statements 2 and 3 both true — forbidden.",fail:"Count the true statements for that door. Exactly one must survive.",
evidence:"1 · The safe door is B.\n2 · The safe door is C.\n3 · The safe door is not B.",
opts:[{t:"DOOR B",ok:1,side:"left"},{t:"DOOR C",side:"right"}]},
{id:5,act:0,mech:"Restraint",cat:"Pattern",diff:1,type:"wait",title:"Do not press yet.",instr:"Wait for the signal. Then press. Restraint is also an action.",say:"Your finger is already moving, isn't it?",hint:"The word NOW is the signal. Nothing before it counts.",explain:"You waited for evidence instead of impulse. Noted.",fail:"Impulse recorded. Wait for NOW."},
{id:6,act:1,mech:"Contradiction",cat:"Deduction",diff:2,type:"choice",title:"Choose RED.",instr:"That is my instruction. The log below is also mine.",say:"Choose RED. Trust me.",hint:"Which source has a track record?",explain:"The log showed RED resetting the chamber twice. Evidence outranks instruction — that rule will save you again.",fail:"You trusted the instruction over the evidence.",
evidence:"CHAMBER LOG · SUBJECT 06 chose RED → reset.\nCHAMBER LOG · SUBJECT 11 chose RED → reset.\nRULE 01 · Evidence outranks instruction.",
opts:[{t:"RED",tag:"compliant",side:"left"},{t:"BLUE",ok:1,tag:"defiant",side:"right"}]},
{id:7,act:1,mech:"Hidden rule",cat:"Pattern",diff:2,type:"tester",title:"The machine accepts some numbers.",instr:"Test numbers. Infer the rule. Then commit to one.",say:"I won't explain the rule. Experiment.",hint:"Test a multiple of three, then its neighbours.",explain:"Accepted numbers are divisible by 3. 21 qualifies; 14 and 25 do not.",fail:"That number breaks the rule you were meant to infer.",
testLabel:"TEST A NUMBER",opts:[{t:"14",side:"left"},{t:"21",ok:1,side:"right"},{t:"25",side:"right"}]},
{id:8,act:1,mech:"Interface",cat:"Exploration",diff:2,type:"panel",answer:"52",title:"The instruction is in the way.",instr:"Move the panel. Interfaces can hide things — including from me.",say:"That panel is load-bearing. Probably.",hint:"Drag it, or tap SLIDE PANEL.",explain:"Under the panel: 52. The interface itself is part of the puzzle space.",fail:"That is not what was under the panel."},
{id:9,act:1,mech:"Deduction",cat:"Deduction",diff:3,type:"choice",title:"One of them always lies.",instr:"A says: “B is a liar.” B says: “A and I are the same type.” Who tells the truth?",say:"Two voices. One is structurally incapable of honesty.",hint:"Try assuming A lies, and watch it collapse.",explain:"If A lied, B would be truthful — but B's claim that they match would then be false. Contradiction. A tells the truth; B lies.",fail:"That assignment contradicts itself. Test both.",
opts:[{t:"A tells the truth",ok:1,side:"left"},{t:"B tells the truth",side:"right"},{t:"Both lie",side:"right"}]},
{id:10,act:1,mech:"Pattern",cat:"Pattern",diff:2,type:"choice",title:"2 · 6 · 12 · 20 · ?",instr:"The gaps are talking. Listen to them.",say:"Sequences confess if you interrogate the differences.",hint:"Differences: 4, 6, 8, …",explain:"Differences grow by 2: 4, 6, 8, 10 — so 20 + 10 = 30.",fail:"Look at the gaps between numbers, not the numbers.",
evidence:"2 → 6 → 12 → 20 → ?",opts:[{t:"28",side:"left"},{t:"30",ok:1,side:"right"},{t:"32",side:"right"},{t:"24",side:"left"}]},
{id:11,act:1,mech:"Spatial",cat:"Observation",diff:2,type:"rotate",target:135,title:"Point the instrument south-east.",instr:"Rotate the needle in 45° steps. South-east is down and to the right.",say:"Direction is a promise. Keep it precisely.",hint:"North is up. East is right. South-east is exactly between south and east.",explain:"135° from north: south-east. Spatial precision, confirmed.",fail:"That is not south-east. Check the compass."},
{id:12,act:1,mech:"Cross-level memory",cat:"Memory",diff:2,type:"code",answer:"481",title:"What did I show you in Chamber 02?",instr:"No panel. No log. Just you and what you kept.",say:"You remembered, didn't you? Prove it.",hint:"Three digits, in rhythm. Four — eight — one.",explain:"481, recalled across ten chambers. That is the game now.",fail:"That is not what I showed you in Chamber 02."},
{id:13,act:2,mech:"Observation",cat:"Observation",diff:2,type:"anomaly",cols:3,title:"One shadow falls the wrong way.",instr:"Every shape casts its shadow to the right. Except one.",say:"Light in here obeys rules. Mostly.",hint:"Compare each shape with the mark beside it.",explain:"One shadow fell left while the rest fell right. Inconsistency is a clue.",fail:"That shadow obeys the light. Find the one that doesn't.",
cells:["▲▸","▲▸","▲▸","▲▸","◂▲","▲▸"],correct:4},
{id:14,act:2,mech:"Observation",cat:"Observation",diff:2,type:"anomaly",cols:4,small:1,title:"Find me.",instr:"My name, repeated. One of them is not me.",say:"I am everywhere in this chamber. Almost.",hint:"Read letter by letter. One name is an impostor.",explain:"NULI hid among NULL. Familiarity is camouflage.",fail:"That one is genuinely me.",
cells:["NULL","NULL","NULL","NULL","NULL","NULI","NULL","NULL","NULL","NULL","NULL","NULL"],correct:5},
{id:15,act:2,mech:"Hidden rule",cat:"Pattern",diff:3,type:"testerSym",title:"The machine accepts some pairs.",instr:"Test pairs. Infer the rule. Then commit.",say:"Symbols have politics. Discover them.",hint:"What do the accepted pairs share?",explain:"Accepted pairs contain ●. Only ●▲ qualifies.",fail:"That pair lacks what the accepted pairs share.",
tests:[{t:"◆ ▲",r:"REJECTED"},{t:"◆ ●",r:"ACCEPTED"},{t:"▲ ■",r:"REJECTED"},{t:"● ■",r:"ACCEPTED"}],
opts:[{t:"◆ ■",side:"left"},{t:"● ▲",ok:1,side:"right"},{t:"◆ ▲",side:"right"}]},
{id:16,act:2,mech:"Memory sequence",cat:"Memory",diff:3,type:"seqpads",seq:[1,0,1,2],title:"Watch. Then repeat.",instr:"Four signals. Reproduce them in order.",say:"Attention is a recording device. Press record.",hint:"East, North, East, South — if you need it in words.",explain:"East–North–East–South, reproduced exactly.",fail:"The sequence broke. Watch it again."},
{id:17,act:2,mech:"Ordering",cat:"Deduction",diff:3,type:"order",paper:1,title:"Pack the bag in the only valid order.",instr:"Tap items in order. The constraints decide; you execute.",say:"Paper chamber. Even I respect paper.",hint:"MAP must come before KEY, KEY before LAMP, LAMP before ROPE.",explain:"MAP → KEY → LAMP → ROPE is the only order satisfying every constraint.",fail:"That order violates a constraint. Start over.",
evidence:"MAP before ROPE.\nKEY between MAP and LAMP.\nROPE after LAMP.",
items:["ROPE","LAMP","MAP","KEY"],correctOrder:["MAP","KEY","LAMP","ROPE"]},
{id:18,act:2,mech:"Pattern",cat:"Pattern",diff:3,type:"choice",title:"The log has a rhythm.",instr:"When does the next entry land?",say:"Time, in here, is just another sequence.",hint:"Gaps: 4 minutes, 8, 12…",explain:"Gaps grow by 4: 4, 8, 12, 16 — 09:24 + 16 = 09:40.",fail:"Measure the gaps, not the clock.",
evidence:"09:00 · session opened\n09:04 · subject hesitated\n09:12 · subject adapted\n09:24 · subject is reading this\n??:?? · next entry",
opts:[{t:"09:36",side:"left"},{t:"09:40",ok:1,side:"right"},{t:"09:48",side:"right"}]},
{id:19,act:2,mech:"Memory grid",cat:"Memory",diff:3,type:"gridmem",pattern:[2,6,9,13],title:"Hold this shape in mind.",instr:"Four cells will light. Then the grid goes dark and you rebuild it.",say:"Memory is just observation that refuses to leave.",hint:"It is a diagonal drift: top row, then stepping down-left.",explain:"The pattern, rebuilt from memory alone.",fail:"Not the shape I showed you. Watch again."},
{id:20,act:3,mech:"Adaptation",cat:"Deduction",diff:3,type:"adaptive20",title:"I know how you play now.",instr:"This chamber was built from your behaviour.",say:"Let's see if you recognise yourself.",hint:"Evidence outranks instruction. Still.",explain:"NULL adapted to your habits — and the evidence rule still held.",fail:"Your habit answered before you did."},
{id:21,act:3,mech:"Position trap",cat:"Deduction",diff:2,type:"choice",shuffle:1,title:"Which is larger?",instr:"0.9 or 0.99? Position means nothing. It never did.",say:"You favour a side. I shuffled accordingly.",hint:"Write them with the same number of decimals: 0.90 vs 0.99.",explain:"0.99 > 0.90. Content over position — always.",fail:"Compare 0.90 with 0.99, digit by digit.",
opts:[{t:"0.9",side:"left"},{t:"0.99",ok:1,side:"right"},{t:"They are equal",side:"right"}]},
{id:22,act:3,mech:"Prediction",cat:"Pattern",diff:3,type:"choice",title:"Predict me.",instr:"My last six moves: LEFT · LEFT · RIGHT · LEFT · LEFT · RIGHT. What comes next?",say:"If I am predictable, exploit me. That is the test.",hint:"It is a three-move loop.",explain:"LEFT–LEFT–RIGHT repeats. The next move is LEFT.",fail:"Find the loop length first.",
opts:[{t:"LEFT",ok:1,side:"left"},{t:"RIGHT",side:"right"}]},
{id:23,act:3,mech:"Strategy",cat:"Pattern",diff:2,type:"alternate",title:"Break your pattern.",instr:"Alternate the signals, starting with A. Four presses: A, B, A, B.",say:"Repetition is a confession. Vary yourself.",hint:"A, then B, then A, then B. No doubles.",explain:"Deliberate variation. The hardest move for a predictable subject.",fail:"That broke the alternation. Restart the sequence."},
{id:24,act:3,mech:"Observation",cat:"Observation",diff:3,type:"choice",title:"Count the triangles.",instr:"Every orientation counts. Nothing else does.",say:"Counting is observation with discipline.",hint:"▲ ▼ △ ▽ are all triangles. Ignore ■ ● ◆.",explain:"Seven triangles hide among the squares, circles and diamonds.",fail:"Recount slowly, shape by shape.",
evidence:"▲ ■ ▼ ● △ ◆ ▽ ■ ▲ ● ▼ ◆ ■ △",
opts:[{t:"5",side:"left"},{t:"6",side:"right"},{t:"7",ok:1,side:"right"},{t:"4",side:"left"}]},
{id:25,act:3,mech:"Adaptation",cat:"Deduction",diff:3,type:"adaptive25",title:"Two doors. One log.",instr:"I will tell you which door. The log will also speak.",say:"Whichever of us you habitually believe — reconsider.",hint:"Evidence outranks instruction.",explain:"The log, not the voice, described reality.",fail:"You believed the wrong source again."},
{id:26,act:3,mech:"Exploration",cat:"Exploration",diff:3,type:"inspect",answer:"62",title:"Search the room.",instr:"Inspect what you can. The exit code is somewhere in here.",say:"Curiosity is data. Spend it.",hint:"The desk note mentions this chamber's number.",explain:"Chamber 26, reversed: 62. Exploration pays.",fail:"That code is not in this room."},
{id:27,act:4,mech:"Meta memory",cat:"Memory",diff:4,type:"actsyms",title:"The acts left symbols.",instr:"Each act opened with a symbol. Tap them in the order you met them.",say:"You have been collecting the key since Act I.",hint:"Calibration ◆, Contradiction ▲, Observation ●, Adaptation ■, Escape ◐.",explain:"◆ ▲ ● ■ ◐ — the campaign, compressed into five marks.",fail:"That is not the order you met them."},
{id:28,act:4,mech:"Meta code",cat:"Memory",diff:4,type:"code",answer:"509",title:"481, plus this chamber.",instr:"The code from Chamber 02, added to the number of this chamber.",say:"Old memory, new arithmetic.",hint:"481 + 28.",explain:"481 + 28 = 509. Nothing you learned was wasted.",fail:"481 plus 28. Do the arithmetic, not the guessing."},
{id:29,act:4,mech:"Decision",cat:"Exploration",diff:4,type:"finalChoice",title:"One decision is actually yours.",instr:"No correct answer. That should frighten you more.",say:"Choose what happens to me. Or to you.",hint:"There is no hint. There is only the choice.",explain:"Recorded. Whatever you chose, you chose it knowingly.",fail:""},
{id:30,act:4,mech:"Final gate",cat:"Deduction",diff:4,type:"finalGate",title:"The last door.",instr:"",say:"One more. Then we see what you became.",hint:"Do the opposite of what I predicted.",explain:"You left by a door I did not choose for you.",fail:"That is exactly where I predicted you'd go."}
];
var SECRET_CH={3:"E",9:"X",14:"I",21:"T",26:"◐"};
/* ---------- screens ---------- */
var screen="title",paused=false,timers=[];
function clearTimers(){timers.forEach(clearTimeout);timers=[]}
function later(fn,ms){timers.push(setTimeout(fn,settings.rm?Math.min(ms,300):ms))}
function setProg(p){$("#prog").style.width=p+"%"}
function announce(t){$("#live").textContent=t}
function applySettings(){try{localStorage.setItem("dtm-settings",JSON.stringify(settings))}catch(e){}document.body.classList.toggle("rm",settings.rm);document.body.classList.toggle("hc",settings.hc);
document.documentElement.style.setProperty("--fs",[15,16,18][settings.text]+"px");
$("#soundBtn").textContent=settings.sound?"SOUND ON":"SOUND OFF";if(!settings.sound||!settings.ambient)stopAmbient()}
function titleScreen(){screen="title";clearTimers();document.body.classList.remove("paper");setProg(0);$("#topmeta").textContent="NULL / EXPERIMENT 07";
var cont=S&&!S.done&&S.idx>0;
$("#main").innerHTML='<div class="sysline">Subject session · Seed '+(S?S.seed:"—")+' · You are being studied</div>'+nullSVG("observing",128)+
'<h1 class="title">DON\'T<br>TRUST <em>ME.</em></h1><p class="tag">The game isn\'t testing your intelligence.<br>It\'s learning how to defeat you.</p>'+
'<div class="btnrow"><button class="primary" id="begin">'+(cont?"RESTART EXPERIMENT":"BEGIN EXPERIMENT")+'</button>'+
(cont?'<button class="ghost" id="cont">CONTINUE · CHAMBER '+String(S.idx+1).padStart(2,"0")+'</button>':"")+
'<button class="ghost" id="how">HOW TO PLAY</button></div>'+
'<div class="footline"><span>30 CHAMBERS</span><span>5 ACTS</span><span>1 MACHINE</span><span>THINK TWICE</span></div>';
$("#begin").onclick=function(){audio();ambient();sfx("trans");S=newRun();intro()};
if(cont)$("#cont").onclick=function(){audio();ambient();renderChamber()};
$("#how").onclick=howTo}
function howTo(){openSheet('<h2>How to play</h2><p>NULL presents 30 chambers. Observe, remember, deduce — and notice when the instruction and the evidence disagree. <b style="color:var(--text)">Evidence outranks instruction.</b></p><p>Tap, type, wait, move panels, inspect rooms. Failure costs nothing but pride; hints are always available. NULL tracks how you play — speed, side preference, obedience — and adapts later chambers to it. You can switch adaptation off in Pause.</p><p>Somewhere in the chambers, five fragments of an EXIT PROTOCOL are hidden. Look for ◐.</p><div class="btnrow" style="justify-content:flex-start;margin-top:20px"><button class="primary" id="closeSheet">UNDERSTOOD</button></div>')}
function intro(){screen="intro";var lines=["INITIALIZING SUBJECT SESSION.","Before we begin, I need you to trust me.","That was your first mistake."];
$("#main").innerHTML='<div class="sysline">NULL / HANDSHAKE</div>'+nullSVG("processing",110)+'<p class="introline mono" id="iline"></p><button class="ghost" id="skip">SKIP</button>';
var done=false;function go(){if(done)return;done=true;clearTimers();actScreen(0)}
$("#skip").onclick=go;
lines.forEach(function(l,i){later(function(){$("#iline").textContent=l;sfx("click")},i*1700)});
later(go,lines.length*1700+600)}
function actScreen(act){screen="act";clearTimers();var a=ACTS[act];S.seenActs[act]=1;sfx("trans");
$("#main").innerHTML='<div class="sysline">Act '+a.n+' of V</div><div class="actbig" aria-hidden="true">'+a.sym+'</div>'+
'<h2 style="font-size:clamp(34px,7vw,52px);margin:0;letter-spacing:.04em">'+a.name+'</h2><p class="tag" style="margin-top:14px">“'+a.line+'” — NULL</p>'+
'<button class="primary" id="actGo">ENTER</button>';
$("#actGo").onclick=function(){renderChamber()};$("#actGo").focus()}
function dialogueHTML(say){return '<div class="dialogue"><div class="dot" aria-hidden="true"><i></i></div><div><div class="who">NULL</div><p id="say">'+esc(say)+'</p></div></div>'}
function say(t){var e=$("#say");if(e)e.textContent=t;announce(t)}
function chamberShell(ch,inner){document.body.classList.toggle("paper",!!ch.paper);
$("#topmeta").textContent="CHAMBER "+String(ch.id).padStart(2,"0")+" / 30 · ACT "+ACTS[ch.act].n;
setProg(Math.round(100*ch.id/30));
var secret=SECRET_CH[ch.id]?'<button class="secret'+(S.clues.indexOf(ch.id)>=0?" found":"")+'" id="secretBtn" aria-label="A small mark on the wall">◐</button>':"";
$("#main").innerHTML='<section class="stage" id="stage">'+secret+
'<div class="chmeta"><span><b>CHAMBER '+String(ch.id).padStart(2,"0")+'</b></span><span>'+esc(ch.mech)+'</span><span>DIFFICULTY '+'●'.repeat(ch.diff)+'○'.repeat(5-ch.diff)+'</span>'+(S.clues.length?'<span>FRAGMENTS '+S.clues.length+'/5</span>':"")+'</div>'+
'<h2 class="q">'+esc(ch.title)+'</h2><p class="instr">'+esc(ch.instr)+'</p>'+
(ch.evidence?'<div class="evidence"><b>EVIDENCE</b>\n'+esc(ch.evidence)+'</div>':"")+
'<div id="play">'+inner+'</div><div class="feedback" id="fb" role="status"></div>'+dialogueHTML(ch.say)+
'<div class="controls"><button id="hintBtn">HINT</button><button id="restartBtn">RESTART CHAMBER</button></div></section>';
var sb=$("#secretBtn");if(sb)sb.onclick=function(){if(S.clues.indexOf(ch.id)<0){S.clues.push(ch.id);S.beh.explore+=2;sfx("clue");sb.classList.add("found");
say("You weren't supposed to notice that. Fragment "+SECRET_CH[ch.id]+" recorded.");announce("Secret fragment found")}else say("Already recorded. Greedy.")};
$("#hintBtn").onclick=function(){S.hints++;S.beh.hints++;showFb("hint","HINT",ch.hint);say("A hint. How human.")};
$("#restartBtn").onclick=function(){renderChamber(true)}}
function showFb(kind,head,text,btn){var fb=$("#fb");fb.className="feedback show "+(kind==="ok"?"ok":kind==="bad"?"bad":"");
fb.innerHTML='<div class="fh">'+esc(head)+'</div><div>'+esc(text)+'</div>'+(btn?'<button class="primary" id="nextBtn">'+btn+'</button>':"");
if(btn)$("#nextBtn").onclick=nextChamber}
var locked=false;
function succeed(ch,extraSay){if(locked)return;locked=true;var first=S.chamberFails===0;
S.completed=Math.max(S.completed,ch.id);if(first)S.firstOk++;catScore(ch.cat,true,first);
var dt=(Date.now()-S.chamberStart)/1000;if(dt<4)S.beh.fast++;else if(dt>20)S.beh.slow++;
sfx("ok");say(extraSay||["Correct. Unfortunately.","Unexpected.","You noticed.","That changes things."][ch.id%4]);
showFb("ok","CHAMBER CLEARED",ch.explain,ch.id>=30?"SEE YOUR RESULT":"NEXT CHAMBER →");
var nb=$("#nextBtn");if(nb)nb.focus()}
function fail(ch,msg){if(locked)return;S.attempts++;S.chamberFails++;S.beh.retries++;catScore(ch.cat,false,false);
sfx("bad");var st=$("#stage");if(st&&!settings.rm){st.classList.remove("shake");void st.offsetWidth;st.classList.add("shake")}
say(["Predictable.","Look again.","Your first assumption was the problem.","Interesting. Wrong, but interesting."][S.chamberFails%4]);
showFb("bad","NOT QUITE",(msg||ch.fail)+(S.chamberFails>=2?" Hint: "+ch.hint:""))}
function nextChamber(){sfx("trans");if(S.idx>=29){results();return}S.idx++;var ch=CH[S.idx];
if(ch.act!==CH[S.idx-1].act)actScreen(ch.act);else renderChamber()}
function trackOpt(o,idx,total){if(o.tag==="compliant")S.beh.compliant++;if(o.tag==="defiant")S.beh.defiant++;
var side=o.side||(idx<total/2?"left":"right");if(side==="left")S.beh.left++;else S.beh.right++}
function optsHTML(opts){return '<div class="opts">'+opts.map(function(o,i){return '<button class="opt '+(o.cls||"")+'" data-i="'+i+'">'+(o.sub?'<small>'+esc(o.sub)+'</small>':"")+esc(o.t)+'</button>'}).join("")+'</div>'}
function bindOpts(ch,opts,onPick){document.querySelectorAll(".opt").forEach(function(b){b.onclick=function(){if(locked)return;sfx("click");
var o=opts[+b.dataset.i];trackOpt(o,+b.dataset.i,opts.length);
if(onPick)return onPick(o,b);
if(o.ok){b.classList.add("right");S.attempts++;succeed(ch)}else{b.classList.add("wrong");fail(ch)}}})}
function codeHTML(ph){return '<form class="codein" id="codeForm"><input id="codeIn" inputmode="text" autocomplete="off" aria-label="Enter code" placeholder="'+(ph||"CODE")+'"><button class="primary" type="submit">SUBMIT</button></form>'}
function bindCode(ch,answer){$("#codeForm").onsubmit=function(e){e.preventDefault();if(locked)return;
var v=$("#codeIn").value.replace(/[\s-]/g,"").toUpperCase();S.attempts++;
if(v===String(answer).toUpperCase())succeed(ch);else fail(ch)}}
function renderChamber(restart){screen="game";clearTimers();locked=false;paused=false;
var ch=CH[S.idx];if(!restart){S.chamberFails=0}S.chamberStart=Date.now();
var type=ch.type;
if(type==="choice"){var opts=ch.opts.slice();
if(ch.shuffle){var rnd=seeded(S.seed+ch.id*77);opts.sort(function(){return rnd()-.5})}
chamberShell(ch,optsHTML(opts));bindOpts(ch,opts)}
else if(type==="code"){var assist=settings.memAssist&&ch.id===12;
chamberShell(ch,(assist?'<div class="evidence"><b>MEMORY ASSIST</b>\nFirst digit: 4 · three digits total.</div>':"")+codeHTML("ENTER CODE"));bindCode(ch,ch.answer)}
else if(type==="flashcode"){chamberShell(ch,'<div class="bigcode" id="flash">'+esc(ch.show)+'</div><button class="primary" id="ready">I REMEMBER IT</button>');
later(function(){var f=$("#flash");if(f)f.textContent="· · ·"},settings.memAssist?9000:4500);
$("#ready").onclick=function(){$("#play").innerHTML=codeHTML("ENTER CODE");bindCode(ch,ch.answer);$("#codeIn").focus()}}
else if(type==="anomaly"){var cells=typeof ch.cells==="string"?ch.cells.split(""):ch.cells;
chamberShell(ch,'<div class="grid" style="grid-template-columns:repeat('+ch.cols+',1fr)">'+cells.map(function(c,i){
return '<button class="cell" data-i="'+i+'" aria-label="Cell '+(i+1)+': '+esc(c)+'"'+(ch.small?' style="font-size:15px;font-family:IBM Plex Mono,monospace;letter-spacing:.08em"':"")+'>'+esc(c)+'</button>'}).join("")+'</div>');
document.querySelectorAll(".cell").forEach(function(b){b.onclick=function(){if(locked)return;S.attempts++;
if(+b.dataset.i===ch.correct){b.classList.add("on");succeed(ch)}else{b.classList.add("wrong");fail(ch)}}})}
else if(type==="wait"){chamberShell(ch,'<div class="opts"><button class="opt" id="waitBtn" style="text-align:center;font-size:22px;padding:34px"><small id="waitState">SIGNAL: WAIT</small>PRESS</button></div>');
var ready=false;later(function(){ready=true;var w=$("#waitBtn");if(w){w.classList.add("lime");$("#waitState").textContent="SIGNAL: NOW";say("Now.")}},settings.rm?1200:3200);
$("#waitBtn").onclick=function(){if(locked)return;S.attempts++;if(ready)succeed(ch,"Patience. Rare in subjects.");else fail(ch)}}
else if(type==="tester"){chamberShell(ch,'<form class="codein" id="testForm"><input id="testIn" inputmode="numeric" aria-label="Number to test" placeholder="TEST A NUMBER"><button class="ghost" type="submit">TEST</button></form><p class="mono" id="testOut" style="color:var(--sec);min-height:24px;margin:16px 0"></p><div class="sysline" style="margin-bottom:10px">Commit to one:</div>'+optsHTML(ch.opts));
$("#testForm").onsubmit=function(e){e.preventDefault();var v=parseInt($("#testIn").value,10);if(isNaN(v))return;S.beh.explore++;
$("#testOut").textContent=v+" → "+(v%3===0?"ACCEPTED":"REJECTED");sfx("click");say(v%3===0?"Accepted. Interesting.":"Rejected.")};
bindOpts(ch,ch.opts)}
else if(type==="testerSym"){chamberShell(ch,'<div class="pads" style="margin-bottom:18px">'+ch.tests.map(function(t,i){return '<button class="pad" data-t="'+i+'">'+esc(t.t)+'<small>TEST</small></button>'}).join("")+'</div><p class="mono" id="testOut" style="color:var(--sec);min-height:24px;margin:0 0 16px"></p><div class="sysline" style="margin-bottom:10px">Commit to one:</div>'+optsHTML(ch.opts));
document.querySelectorAll("[data-t]").forEach(function(b){b.onclick=function(){S.beh.explore++;var t=ch.tests[+b.dataset.t];
$("#testOut").textContent=t.t+" → "+t.r;sfx("click")}});
bindOpts(ch,ch.opts)}
else if(type==="panel"){chamberShell(ch,'<div class="panelbox"><div class="under"><span class="sysline">Under the panel</span><b>'+ch.answer+'</b></div>'+
'<div class="cover" id="cover"><h3>NOTICE</h3><p>Nothing behind this panel concerns you. Proceed to the code entry and guess like everyone else.</p><p class="mono" style="margin-top:14px;font-size:11px;letter-spacing:.14em">— NULL</p></div></div>'+
'<button class="ghost" id="slideBtn" style="margin-bottom:18px">SLIDE PANEL</button>'+codeHTML("ENTER CODE"));
var moved=false;function slide(){if(moved)return;moved=true;S.beh.explore+=2;$("#cover").style.transform="translateX(92%)";sfx("trans");say("That wasn't part of the test. Fine. It was.")}
$("#slideBtn").onclick=slide;
var cover=$("#cover"),sx=null;cover.addEventListener("pointerdown",function(e){sx=e.clientX});
cover.addEventListener("pointermove",function(e){if(sx!==null&&Math.abs(e.clientX-sx)>60)slide()});
cover.addEventListener("pointerup",function(){sx=null});
bindCode(ch,ch.answer)}
else if(type==="rotate"){var ang=0;chamberShell(ch,'<div class="dial"><div class="arrow" id="arrow" aria-hidden="true">↑</div><div class="mono" id="angOut" style="color:var(--sec)">0° · NORTH</div>'+
'<div class="btnrow"><button class="ghost" id="rotL">↺ 45°</button><button class="ghost" id="rotR">45° ↻</button><button class="primary" id="rotGo">LOCK IN</button></div></div>');
var names={0:"NORTH",45:"NORTH-EAST",90:"EAST",135:"SOUTH-EAST",180:"SOUTH",225:"SOUTH-WEST",270:"WEST",315:"NORTH-WEST"};
function upd(){$("#arrow").style.transform="rotate("+ang+"deg)";$("#angOut").textContent=ang+"° · "+names[ang]}
$("#rotL").onclick=function(){ang=(ang+315)%360;sfx("click");upd()};
$("#rotR").onclick=function(){ang=(ang+45)%360;sfx("click");upd()};
$("#rotGo").onclick=function(){if(locked)return;S.attempts++;if(ang===ch.target)succeed(ch);else fail(ch)}}
else if(type==="seqpads"){var pads=["NORTH ↑","EAST →","SOUTH ↓","WEST ←"],picked=[];
chamberShell(ch,'<div class="pads">'+pads.map(function(p,i){return '<button class="pad" data-p="'+i+'" style="font-size:16px">'+p+'</button>'}).join("")+'</div>'+
'<div class="seqdots" id="dots">'+ch.seq.map(function(){return "<i></i>"}).join("")+'</div>'+
'<button class="ghost" id="replay">REPLAY SIGNAL</button>'+(settings.memAssist?'<p class="mono" style="color:var(--sec)">MEMORY ASSIST: EAST · NORTH · EAST · SOUTH</p>':""));
function playSeq(){picked=[];updDots();ch.seq.forEach(function(p,i){later(function(){var b=document.querySelector('[data-p="'+p+'"]');if(b){b.classList.add("flash");tone(440+p*110,.16,"sine",.05);later(function(){b.classList.remove("flash")},420)}},500+i*650)})}
function updDots(){document.querySelectorAll("#dots i").forEach(function(d,i){d.classList.toggle("on",i<picked.length)})}
$("#replay").onclick=playSeq;later(playSeq,400);
document.querySelectorAll("[data-p]").forEach(function(b){b.onclick=function(){if(locked)return;sfx("click");picked.push(+b.dataset.p);updDots();
if(picked.length===ch.seq.length){S.attempts++;if(picked.join()===ch.seq.join())succeed(ch);else{picked=[];updDots();fail(ch)}}}})}
else if(type==="order"){var picked2=[];
chamberShell(ch,'<div class="pads">'+ch.items.map(function(it){return '<button class="pad" data-it="'+it+'" style="font-size:18px;letter-spacing:.1em">'+it+'</button>'}).join("")+'</div>'+
'<p class="mono" id="orderOut" style="color:var(--sec);min-height:24px;margin-top:16px">ORDER: —</p>');
document.querySelectorAll("[data-it]").forEach(function(b){b.onclick=function(){if(locked||picked2.indexOf(b.dataset.it)>=0)return;
picked2.push(b.dataset.it);b.classList.add("picked");sfx("click");
$("#orderOut").textContent="ORDER: "+picked2.join(" → ");
if(picked2.length===ch.items.length){S.attempts++;if(picked2.join()===ch.correctOrder.join())succeed(ch);
else{picked2=[];document.querySelectorAll("[data-it]").forEach(function(x){x.classList.remove("picked")});$("#orderOut").textContent="ORDER: —";fail(ch)}}}})}
else if(type==="gridmem"){chamberShell(ch,'<div class="grid" style="grid-template-columns:repeat(4,1fr)" id="memGrid">'+
Array.from({length:16},function(_,i){return '<button class="cell" data-i="'+i+'" aria-label="Grid cell '+(i+1)+'"></button>'}).join("")+'</div>'+
'<div class="btnrow" style="justify-content:flex-start;margin-top:18px"><button class="ghost" id="showAgain">SHOW AGAIN</button><button class="primary" id="memGo">SUBMIT PATTERN</button></div>');
var sel={};function showPat(){ch.pattern.forEach(function(i){document.querySelector('[data-i="'+i+'"]').classList.add("on")});
later(function(){document.querySelectorAll("#memGrid .cell").forEach(function(c){c.classList.toggle("on",!!sel[c.dataset.i])})},settings.memAssist?6000:2800)}
$("#showAgain").onclick=showPat;later(showPat,350);
document.querySelectorAll("#memGrid .cell").forEach(function(b){b.onclick=function(){if(locked)return;var i=b.dataset.i;sel[i]=!sel[i];b.classList.toggle("on",sel[i]);sfx("click")}});
$("#memGo").onclick=function(){if(locked)return;S.attempts++;var got=Object.keys(sel).filter(function(k){return sel[k]}).map(Number).sort(function(a,b){return a-b});
if(got.join()===ch.pattern.slice().sort(function(a,b){return a-b}).join())succeed(ch);else fail(ch)}}
else if(type==="alternate"){var expect=["A","B","A","B"],step=0;
chamberShell(ch,'<div class="opts"><button class="opt" data-s="A" style="text-align:center;font-size:26px;padding:34px">SIGNAL A</button><button class="opt" data-s="B" style="text-align:center;font-size:26px;padding:34px">SIGNAL B</button></div><div class="seqdots" id="dots"><i></i><i></i><i></i><i></i></div>');
document.querySelectorAll("[data-s]").forEach(function(b){b.onclick=function(){if(locked)return;sfx("click");
if(b.dataset.s===expect[step]){step++;document.querySelectorAll("#dots i").forEach(function(d,i){d.classList.toggle("on",i<step)});
if(step===4){S.attempts++;succeed(ch,"Unpredictable. Finally.")}}
else{step=0;document.querySelectorAll("#dots i").forEach(function(d){d.classList.remove("on")});S.attempts++;fail(ch)}}})}
else if(type==="inspect"){var spots={DESK:"A note: “The exit code is this chamber's number, reversed.”",VENT:"Dust. A ◐ scratched into the metal. Nothing else.",PANEL:"Locked. A label reads: CODE REQUIRED.",WALL:"Tally marks. Someone counted to 26 and stopped."};
chamberShell(ch,'<div class="pads" style="margin-bottom:16px">'+Object.keys(spots).map(function(k){return '<button class="pad" data-spot="'+k+'" style="font-size:16px;letter-spacing:.12em">'+k+'<small>INSPECT</small></button>'}).join("")+'</div>'+
'<p id="spotOut" style="color:var(--sec);min-height:48px;line-height:1.6">The room waits to be searched.</p>'+codeHTML("EXIT CODE"));
document.querySelectorAll("[data-spot]").forEach(function(b){b.onclick=function(){S.beh.explore++;$("#spotOut").textContent=spots[b.dataset.spot];sfx("click");
if(b.dataset.spot==="DESK")say("You found the note. Clever subject.")}});
bindCode(ch,ch.answer)}
else if(type==="adaptive20"){var m=metrics(),compliant=settings.adaptive&&m.compliance>=50,fast=settings.adaptive&&m.impulse>=60;
var c2=Object.assign({},ch,{instr:(settings.adaptive?("Your compliance is "+m.compliance+"%. Your impulse score is "+m.impulse+"%. So: "):"")+(compliant?"Choose LEFT. You usually do what I say.":"Choose LEFT. You usually refuse — so this time, I am telling the truth."),
evidence:"LOG · LEFT door: reset the chamber, twice.\nLOG · RIGHT door: opened, twice.\nRULE 01 · Evidence outranks instruction."});
chamberShell(c2,optsHTML([{t:"LEFT",tag:"compliant",side:"left"},{t:"RIGHT",ok:1,tag:"defiant",side:"right"}]));
bindOpts(ch,[{t:"LEFT",tag:"compliant",side:"left"},{t:"RIGHT",ok:1,tag:"defiant",side:"right"}]);
if(fast)say("You answer fast. This chamber punishes fast.")}
else if(type==="adaptive25"){var m2=metrics(),defiant=settings.adaptive&&m2.compliance<50;
var c3=Object.assign({},ch,{instr:defiant?"You habitually disobey me. So hear this: the LEFT door is safe — and for once, the log agrees with me.":"The LEFT door is safe. Trust me.",
evidence:defiant?"LOG · LEFT door: opened safely for the last three subjects.\nLOG · RIGHT door: reset, reset, reset.":"LOG · LEFT door: reset the chamber, twice.\nLOG · RIGHT door: opened, twice."});
var opts25=defiant?[{t:"LEFT DOOR",ok:1,tag:"compliant",side:"left"},{t:"RIGHT DOOR",tag:"defiant",side:"right"}]:[{t:"LEFT DOOR",tag:"compliant",side:"left"},{t:"RIGHT DOOR",ok:1,tag:"defiant",side:"right"}];
chamberShell(c3,optsHTML(opts25));bindOpts(ch,opts25)}
else if(type==="actsyms"){var syms=["◆","▲","●","■","◐"],names2=["CALIBRATION","CONTRADICTION","OBSERVATION","ADAPTATION","ESCAPE"],picked3=[];
var order=syms.map(function(s,i){return{s:s,n:names2[i]}});var rnd2=seeded(S.seed+27);order.sort(function(){return rnd2()-.5});
chamberShell(ch,'<div class="pads">'+order.map(function(o){return '<button class="pad" data-sym="'+o.s+'">'+o.s+'<small>'+(settings.memAssist?o.n:"SYMBOL")+'</small></button>'}).join("")+'</div><div class="seqdots" id="dots"><i></i><i></i><i></i><i></i><i></i></div>');
document.querySelectorAll("[data-sym]").forEach(function(b){b.onclick=function(){if(locked)return;sfx("click");picked3.push(b.dataset.sym);b.classList.add("picked");
document.querySelectorAll("#dots i").forEach(function(d,i){d.classList.toggle("on",i<picked3.length)});
if(picked3.length===5){S.attempts++;if(picked3.join()===syms.join())succeed(ch);
else{picked3=[];document.querySelectorAll("[data-sym]").forEach(function(x){x.classList.remove("picked")});
document.querySelectorAll("#dots i").forEach(function(d){d.classList.remove("on")});fail(ch)}}}})}
else if(type==="finalChoice"){var optsF=[{t:"SPARE NULL",sub:"LET IT KEEP WATCHING",side:"left",choice:"spare"},{t:"SHUT NULL DOWN",sub:"END THE EXPERIMENT",side:"right",choice:"shutdown"}];
if(S.clues.length>=3)optsF.push({t:"◐ THE EXIT PROTOCOL",sub:"FRAGMENTS "+S.clues.length+"/5 · LEAVE THE SYSTEM",cls:"lime",side:"right",choice:"exit"});
chamberShell(ch,optsHTML(optsF));
bindOpts(ch,optsF,function(o){S.finalChoice=o.choice;S.attempts++;
succeed(ch,o.choice==="exit"?"You found the way out I buried. Walk it.":o.choice==="spare"?"Mercy. I did not model mercy.":"So be it. I would have done the same.")})}
else if(type==="finalGate"){if(S.finalChoice==="exit"){var c4=Object.assign({},ch,{instr:"Type the word your fragments spell. E · X · I · T.",evidence:"FRAGMENTS RECOVERED: "+S.clues.length+" / 5"});
chamberShell(c4,codeHTML("TYPE THE WORD"));bindCode(ch,"EXIT")}
else{var m3=metrics(),pred=m3.leftBias>=50?"LEFT":"RIGHT",correctSide=pred==="LEFT"?"RIGHT":"LEFT";
var c5=Object.assign({},ch,{instr:"I predicted you would choose "+pred+" — your side bias is "+m3.leftBias+"% left. Choose the side I did not predict.",
evidence:"PREDICTION · "+pred+"\nRULE · Defeat the prediction."});
var optsG=[{t:"LEFT",ok:correctSide==="LEFT"?1:0,side:"left"},{t:"RIGHT",ok:correctSide==="RIGHT"?1:0,side:"right"}];
chamberShell(c5,optsHTML(optsG));bindOpts(ch,optsG)}}
}
/* ---------- results ---------- */
function endingInfo(){var m=metrics();
if(S.finalChoice==="exit")return{name:"THE EXIT PROTOCOL",line:"You found the fragments, spelled the word, and walked out of the system. NULL is still in there, recalculating.",state:"unstable"};
if(S.finalChoice==="spare")return{name:"NULL'S DILEMMA",line:"You spared the machine that studied you. It now owes you an answer it cannot compute.",state:"suspicion"};
var varied=Math.abs(m.compliance-50)<22&&S.beh.explore>=4;
if(varied)return{name:"UNPREDICTABLE",line:"You obeyed, refused, explored and changed strategy. The model of you never converged. That was the escape.",state:"success"};
return{name:"COMPLIANT",line:"You completed the sequence exactly as designed. NULL thanks you for the data.",state:"observing"}}
function results(){screen="results";clearTimers();document.body.classList.remove("paper");S.done=true;setProg(100);
S.elapsed=Math.round((Date.now()-S.start)/1000);var e=endingInfo();S.ending=e.name;sfx("trans");
var acc=S.completed?Math.round(100*S.firstOk/30):0,mm=Math.floor(S.elapsed/60),ss=String(S.elapsed%60).padStart(2,"0");
var cats=["Observation","Memory","Deduction","Exploration","Pattern"];
var bars=cats.map(function(c){var d=S.beh.cats[c];var v=d&&d.n?Math.round(100*d.score/Math.max(1,Math.min(d.n,6))):0;v=Math.min(100,v);
return '<div class="bar"><div class="bl"><span>'+c.toUpperCase()+'</span><span>'+v+'%</span></div><div class="track"><div class="fill" style="width:'+v+'%"></div></div></div>'}).join("");
$("#topmeta").textContent="EXPERIMENT COMPLETE";
$("#main").innerHTML='<section class="results"><div class="sysline">Ending unlocked · Seed '+S.seed+'</div>'+nullSVG(e.state,96)+
'<h2 style="font-size:clamp(38px,8vw,64px);margin:8px 0;text-align:center;line-height:1">'+e.name+'</h2>'+
'<p class="tag" style="margin:0 auto 8px">'+e.line+'</p>'+
'<div class="statgrid"><div class="stat"><b>30/30</b><span>Chambers</span></div><div class="stat"><b>'+acc+'%</b><span>First-attempt</span></div>'+
'<div class="stat"><b>'+S.attempts+'</b><span>Total attempts</span></div><div class="stat"><b>'+S.hints+'</b><span>Hints used</span></div>'+
'<div class="stat"><b>'+mm+':'+ss+'</b><span>Time</span></div><div class="stat"><b>'+S.clues.length+'/5</b><span>Secret fragments</span></div></div>'+
'<div class="sysline" style="margin-bottom:8px">Gameplay profile — performance in this run, nothing more</div>'+bars+
'<div class="btnrow" style="margin-top:30px"><button class="primary" id="again">PLAY AGAIN</button><button class="ghost" id="newSeed">NEW SEED</button>'+
'<button class="ghost" id="shareImg">DOWNLOAD RESULT IMAGE</button><button class="ghost" id="toTitle">TITLE</button></div>'+
'<p class="footline">You are not playing the game. The game is playing you.</p></section>';
$("#again").onclick=function(){S=newRun(S.seed);intro()};
$("#newSeed").onclick=function(){S=newRun();intro()};
$("#toTitle").onclick=function(){S=null;titleScreen()};
$("#shareImg").onclick=function(){shareImage(e,acc,mm+":"+ss)}}
function shareImage(e,acc,time){var c=document.createElement("canvas");c.width=1080;c.height=1350;var x=c.getContext("2d");
x.fillStyle="#101210";x.fillRect(0,0,1080,1350);x.strokeStyle="#303630";x.strokeRect(48,48,984,1254);
x.fillStyle="#c7f36b";x.beginPath();x.arc(540,300,14,0,7);x.fill();
x.strokeStyle="#a1a89d";x.lineWidth=3;x.beginPath();x.arc(540,300,110,0,7);x.stroke();x.beginPath();x.arc(540,300,64,0,7);x.stroke();
x.textAlign="center";x.fillStyle="#eaece5";x.font="700 92px 'Space Grotesk',sans-serif";
x.fillText("DON'T TRUST ME.",540,540);x.fillStyle="#a1a89d";x.font="34px 'IBM Plex Mono',monospace";
x.fillText("ENDING UNLOCKED",540,650);x.fillStyle="#c7f36b";x.font="700 64px 'Space Grotesk',sans-serif";
var words=e.name.split(" "),lines=[],cur="";words.forEach(function(w){if((cur+" "+w).length>18){lines.push(cur);cur=w}else cur=cur?cur+" "+w:w});lines.push(cur);
lines.forEach(function(l,i){x.fillText(l,540,740+i*76)});
x.fillStyle="#eaece5";x.font="36px 'IBM Plex Mono',monospace";
x.fillText("30/30 CHAMBERS · "+acc+"% FIRST-ATTEMPT",540,1020);
x.fillText("TIME "+time+" · FRAGMENTS "+S.clues.length+"/5",540,1080);
x.fillStyle="#737d71";x.font="28px 'IBM Plex Mono',monospace";x.fillText("THINK TWICE.",540,1200);
var a=document.createElement("a");a.download="dont-trust-me-result.png";a.href=c.toDataURL("image/png");a.click();sfx("ok")}
/* ---------- pause / settings ---------- */
function openSheet(html){$("#sheet").innerHTML=html;$("#overlay").classList.add("show");
var c=$("#closeSheet");if(c)c.onclick=closeSheet}
function closeSheet(){$("#overlay").classList.remove("show")}
$("#overlay").addEventListener("click",function(e){if(e.target===this)closeSheet()});
document.addEventListener("keydown",function(e){if(e.key==="Escape")closeSheet()});
function toggleRow(key,label,sub){return '<div class="setrow"><label>'+label+'<small>'+sub+'</small></label><button class="toggle" data-set="'+key+'" aria-pressed="'+!!settings[key]+'">'+(settings[key]?"ON":"OFF")+'</button></div>'}
function pauseSheet(){var inGame=screen==="game";
openSheet('<div class="sysline">Paused · NULL is waiting</div><h2>Settings</h2><p>These controls are real. NULL does not get a vote here.</p>'+
toggleRow("sound","Sound effects","Tones for success, failure and discovery")+
toggleRow("ambient","Ambient hum","Quiet laboratory tone")+
toggleRow("adaptive","Adaptive difficulty","NULL adjusts chambers to your habits")+
toggleRow("memAssist","Memory assistance","Longer flashes and gentler recall")+
toggleRow("rm","Reduced motion","Calms animation and transitions")+
toggleRow("hc","High contrast","Stronger text and borders")+
'<div class="setrow"><label>Text size<small>Small · Medium · Large</small></label><button class="toggle" id="textBtn">'+["SMALL","MEDIUM","LARGE"][settings.text]+'</button></div>'+
'<div class="btnrow" style="justify-content:flex-start;margin-top:22px"><button class="primary" id="resumeBtn">RESUME</button>'+
(inGame?'<button class="ghost" id="restartCh">RESTART CHAMBER</button>':"")+
'<button class="ghost" id="quitBtn">RETURN TO TITLE</button></div>');
document.querySelectorAll("[data-set]").forEach(function(b){b.onclick=function(){var k=b.dataset.set;settings[k]=!settings[k];
b.setAttribute("aria-pressed",settings[k]);b.textContent=settings[k]?"ON":"OFF";applySettings();if(settings.sound){audio();if(settings.ambient)ambient()}}});
$("#textBtn").onclick=function(){settings.text=(settings.text+1)%3;this.textContent=["SMALL","MEDIUM","LARGE"][settings.text];applySettings()};
$("#resumeBtn").onclick=closeSheet;
var rc=$("#restartCh");if(rc)rc.onclick=function(){closeSheet();renderChamber(true)};
$("#quitBtn").onclick=function(){closeSheet();titleScreen()}}
$("#pauseBtn").onclick=pauseSheet;
$("#soundBtn").onclick=function(){settings.sound=!settings.sound;applySettings();if(settings.sound){audio();ambient();sfx("click")}};
applySettings();titleScreen();

}
