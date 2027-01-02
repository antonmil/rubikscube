/* Learning mode: same 3D cube, hidden answer, incremental prompts and local progress. */
(()=>{
 const S=F2LStudy, storage='wuerfelwerk.f2l.study.v1';
 let stats=S.fresh(),group='upper',card=null,shown=0,usedHelp=false,full=false,storedCfg=null,failed=false;
 try{const saved=JSON.parse(localStorage.getItem(storage)||'null');if(saved?.records&&Number.isFinite(saved.turn))stats=saved}catch{}
 const hints={
  paired:'Die gemeinsamen Farben passen schon zusammen. Halte das Paar über dem freien Schacht und nutze einen Einsetzer über rechts oder vorne.',
  white:'Weiß zeigt nach oben. Überlege, wie du die Ecke mit einer kurzen Öffnen–U–Schließen-Bewegung so drehst, dass Weiß zur Seite zeigt.',
  same:'Die oberen Farben stimmen überein, aber das Paar ist noch nicht fertig. Verstecke einen Stein kurz, positioniere den anderen mit U und bringe sie passend zusammen.',
  different:'Die oberen Farben sind verschieden. Suche eine Position, in der der nächste Schacht-Dreierblock beide Steine miteinander verbindet oder einsetzt.',
  lower:'Mindestens ein Stein sitzt in einer unteren Ebene. Schau zuerst, welchen Schacht du öffnen kannst, ohne das weiße Kreuz oder andere fertige Paare zu zerstören.'
 };
 function save(){try{localStorage.setItem(storage,JSON.stringify(stats))}catch{}}
 function renderStats(){let p=S.filter(group),c=S.counts(p,stats),total=S.counts(S.deck,stats);$('studyKnown').textContent=total.known;$('studyMeter').style.width=(c.total?c.known/c.total*100:0)+'%';$('studyMeta').textContent=c.known+' / '+c.total+' sicher gemerkt · '+c.seen+' geübt';$('studySummary').textContent=stats.turn+' Bewertungen · sicher gemerkt nach 2× ohne Hilfe';
   const rows=$('groupStats');rows.replaceChildren();for(let [k,name] of Object.entries(S.names)){let n=S.counts(S.filter(k),stats);let row=mk('div','stat-line');row.append(mk('span','',name),mk('strong','',n.known+' / '+n.total));rows.append(row)}
 }
 function setMode(on){
  if(on===learning)return;
  if(on){storedCfg={...cfg};learning=true;document.body.classList.add('learning');$('studyPanel').hidden=false;$('solutionPanel').hidden=true;$('solverConfig').hidden=true;$('manualConfig').hidden=true;$('selectedPieces').hidden=true;$('demo').hidden=true;newCard()}
  else{learning=false;document.body.classList.remove('learning');$('studyPanel').hidden=true;$('solutionPanel').hidden=false;$('solverConfig').hidden=false;$('manualConfig').hidden=false;$('selectedPieces').hidden=false;$('demo').hidden=false;cfg={...storedCfg};recalculate();view(Math.PI/5.5,Math.PI/7.3,'defaultView')}
  for(let [b,v] of [['trainerMode',!on],['learnMode',on]]){$(b).classList.toggle('selected',v);$(b).setAttribute('aria-pressed',String(v))}
 }
 function newCard(same=false){
  if(!learning)return;
  const previous=card?.key;
  if(!same||!card){card=S.pick(S.filter(group),stats,previous);if(!card)return;cfg={...card.variants[Math.floor(Math.random()*card.variants.length)]}}
  else {cfg={...card.original}}
  card={...card,original:{...cfg}};
  shown=0;usedHelp=false;full=false;failed=false;
  $('solutionPanel').hidden=true;$('hintBox').hidden=true;$('hintMoves').textContent='';$('showHintState').hidden=true;$('hintText').textContent='';$('ownMoves').value='';$('checkFeedback').textContent='';$('checkFeedback').className='';$('setupCard').open=false;$('checkCard').open=false;
  recalculate();view(Math.PI/5.5,Math.PI/7.3,'defaultView');
  $('setupMoves').textContent=S.inverse(flat).join(' ');
  let r=stats.records[card.key];$('caseStatus').textContent=r?r.streak>=2?'Sicher':r.rating==='again'?'Wiederholung':'Bekannt':'Neu';
  $('studyPrompt').textContent='Überlege dir erst die Zugfolge. Du kannst sie im Kopf lösen, am echten Würfel ausprobieren oder unten eingeben.';
  $('rateNote').textContent='Schwierige Fälle kommen früher wieder.';sync();renderStats();
 }
 function sync(){
  $('rateGood').disabled=usedHelp||failed;
  $('thinkHint').disabled=usedHelp||full;
  $('blockHint').disabled=full||shown>=solution.path.length;
  $('reveal').disabled=full;
  $('showHintState').hidden=!shown||full;
 }
 function hint(){usedHelp=true;$('hintBox').hidden=false;$('hintText').textContent=hints[card.group];$('rateNote').textContent='Der Fall zählt jetzt als mit Hilfe gelöst.';sync()}
 function block(){if(full)return;hint();shown=Math.min(solution.path.length,shown+1);$('hintMoves').textContent=solution.path.slice(0,shown).map(m=>m.join(' ')).join('  |  ');sync()}
 function reveal(){hint();full=true;shown=solution.path.length;$('hintMoves').textContent='';$('solutionPanel').hidden=false;$('studyPrompt').textContent='Vergleiche deine Idee mit der Lösung und bewerte danach, wie sicher du warst.';jump(0);sync();$('solutionPanel').scrollIntoView({behavior:'smooth',block:'nearest'})}
 function rate(r){if(r==='good'&&(usedHelp||failed))return;stats=S.grade(stats,card.key,r);save();newCard()}
 function check(){let ms=S.parseMoves($('ownMoves').value),msg=$('checkFeedback');if(!ms){msg.textContent='Ungültige Notation. Erlaubt sind U, R, F, L, B, D mit optionalem ′ oder 2.';msg.className='feedback-bad';return}
  let v=S.verify(card.original,ms);if(v.pair&&v.preserve){msg.textContent='Richtig! Das Paar sitzt und die übrigen unbeteiligten Schächte bleiben erhalten.';msg.className='feedback-good'}
  else{failed=true;msg.textContent=v.pair?'Das Paar sitzt, aber das Kreuz oder ein anderer fertiger Schacht würde verändert.': 'Noch nicht gelöst. Überlege, wie sich die Ecke und Kante verbinden.';msg.className='feedback-bad'}sync()
 }
 $('trainerMode').onclick=()=>setMode(false);$('learnMode').onclick=()=>setMode(true);
 $('studyGroup').onchange=()=>{group=$('studyGroup').value;newCard()};
 $('thinkHint').onclick=hint;$('blockHint').onclick=block;$('reveal').onclick=reveal;$('showHintState').onclick=()=>jump(solution.path.slice(0,shown).flat().length);
 $('rateAgain').onclick=()=>rate('again');$('rateHard').onclick=()=>rate('hard');$('rateGood').onclick=()=>rate('good');$('repeatCard').onclick=()=>newCard(true);$('skipCard').onclick=()=>newCard();
 $('checkMoves').onclick=check;$('ownMoves').addEventListener('keydown',v=>{if(v.key==='Enter'){v.preventDefault();check()}});
 if(new URLSearchParams(location.search).get('mode')==='learn')setMode(true);
})();