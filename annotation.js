function placeSymbol(x,y,pageIdx){
  annotationsPerScript[currentIndex].marks.push({x,y,code:selectedSymbol,page:pageIdx});
  totalAnnPlaced++;
  renderAnnotations();
}
function placeComment(x,y,pageIdx){
  const txt = prompt('Comment text:');
  if(txt===null || txt.trim()==='') return;
  annotationsPerScript[currentIndex].comments.push({x,y,text:txt.trim(),page:pageIdx});
  totalComments++;
  renderAnnotations();
}
function eraseNear(x,y,pageIdx){
  const data = annotationsPerScript[currentIndex];
  const within = (ax,ay)=> Math.hypot(ax-x,ay-y) < 18;
  const onPage = (item)=> (item.page||0) === pageIdx;
  data.marks = data.marks.filter(m=>!(onPage(m) && within(m.x,m.y)));
  data.comments = data.comments.filter(c=>!(onPage(c) && within(c.x,c.y)));
  data.lines = data.lines.filter(l=>{
    if(!onPage(l)) return true;
    const midx=(l.x1+l.x2)/2, midy=(l.y1+l.y2)/2;
    return !within(midx,midy) && !within(l.x1,l.y1) && !within(l.x2,l.y2);
  });
  renderAnnotations();
}

function renderAnnotations(){
  const data = annotationsPerScript[currentIndex];
  document.querySelectorAll('#pagesContainer .page-sheet').forEach(sheet=>{
    const pageIdx = parseInt(sheet.dataset.pageIndex, 10);
    const annLayer = sheet.querySelector('.annLayer');
    const drawLayer = sheet.querySelector('.drawLayer');
    annLayer.innerHTML=''; drawLayer.innerHTML='';

    data.marks.filter(m=>(m.page||0)===pageIdx).forEach(m=>{
      const s = SYMBOLS[m.code];
      const el = document.createElement('div');
      el.className='ann-mark';
      el.style.left=m.x+'px'; el.style.top=m.y+'px';
      el.style.color=s.color;
      el.style.fontSize = (m.code==='bod'||m.code==='nr') ? '11px' : '19px';
      el.textContent = s.icon;
      annLayer.appendChild(el);
    });

    data.lines.filter(l=>(l.page||0)===pageIdx).forEach(l=>{
      const ln = document.createElementNS('http://www.w3.org/2000/svg','line');
      ln.setAttribute('x1',l.x1); ln.setAttribute('y1',l.y1);
      ln.setAttribute('x2',l.x2); ln.setAttribute('y2',l.y2);
      ln.setAttribute('class','leader');
      drawLayer.appendChild(ln);
    });

    data.comments.filter(c=>(c.page||0)===pageIdx).forEach(c=>{
      const noteX = Math.min(c.x+14, 560);
      const noteY = Math.max(c.y-46, 6);
      const note = document.createElement('div');
      note.className='commentNote';
      note.style.left=noteX+'px'; note.style.top=noteY+'px';
      note.textContent = c.text;
      annLayer.appendChild(note);

      const ln = document.createElementNS('http://www.w3.org/2000/svg','line');
      ln.setAttribute('x1', noteX+5); ln.setAttribute('y1', noteY+28);
      ln.setAttribute('x2', c.x); ln.setAttribute('y2', c.y);
      ln.setAttribute('class','leader');
      drawLayer.appendChild(ln);
      const dot = document.createElementNS('http://www.w3.org/2000/svg','circle');
      dot.setAttribute('cx',c.x); dot.setAttribute('cy',c.y); dot.setAttribute('r',3);
      dot.setAttribute('class','leader-dot');
      drawLayer.appendChild(dot);
    });
  });

  document.getElementById('annCount').textContent = data.marks.length + data.lines.length;
}

/* ---------- NAVIGATION / QUOTA ---------- */
async function loadScript(i){
  currentIndex = i;
  await renderScriptText();
  renderAnnotations();
  document.getElementById('generalComment').value = annotationsPerScript[i].generalComment || '';
  document.querySelectorAll('.markInput').forEach(inp=>{
    inp.value = annotationsPerScript[i].qmarks[inp.dataset.q] || 0;
  });
  updateScriptTotal();
  document.getElementById('scriptPill').innerHTML = (i+1)+' / '+BATCH_SIZE+'<span class="sub" id="scriptScoreSub">'+ (Object.values(annotationsPerScript[i].qmarks).reduce((a,b)=>a+b,0)) +'/'+SCRIPT_MAX+'</span>';
  document.getElementById('prevBtn').disabled = (i===0);
  document.getElementById('nextBtn').textContent = (i===BATCH_SIZE-1) ? 'Finish ✔' : '▶';
}

document.getElementById('generalComment').addEventListener('input', e=>{
  annotationsPerScript[currentIndex].generalComment = e.target.value;
});

document.getElementById('prevBtn').addEventListener('click', ()=>{
  if(currentIndex>0) loadScript(currentIndex-1);
});
document.getElementById('nextBtn').addEventListener('click', ()=>{
  if(usingExemplar && !annotationsPerScript[currentIndex].fed){
    showExaminerFeedback();
    return;
  }
  advanceScript();
});

function advanceScript(){
  // mark this script as "submitted" toward quota only the first time we leave it
  if(!annotationsPerScript[currentIndex].submitted){
    annotationsPerScript[currentIndex].submitted = true;
    updateQuotas();
  }
  if(currentIndex < BATCH_SIZE-1){
    loadScript(currentIndex+1);
  } else {
    showSummary();
  }
}

