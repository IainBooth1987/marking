function goStep(n){
  document.querySelectorAll('.wstep').forEach(s=>s.classList.remove('active'));
  document.getElementById('step'+n).classList.add('active');
  [1,2,3].forEach(i=>{
    const c = document.getElementById('crumb'+i);
    c.classList.remove('active','done');
    if(i<n) c.classList.add('done');
    if(i===n) c.classList.add('active');
  });
}
document.querySelectorAll('.tile[data-board]').forEach(tile=>{
  tile.addEventListener('click', ()=>{
    if(!dataLoaded) return; // exam content hasn't finished loading yet
    const boardKey = tile.dataset.board;
    SETUP.board = boardKey;
    const data = BOARD_DATA[boardKey];
    const list = document.getElementById('paperList');
    list.innerHTML='';
    data.papers.forEach(p=>{
      const row = document.createElement('div');
      row.className='paperrow';
      row.innerHTML = `<div><div class="pname">${p.name}</div><div class="psub">${p.subtitle}</div></div><div class="arrow">▸</div>`;
      row.addEventListener('click', ()=> selectPaper(p));
      list.appendChild(row);
    });
    goStep(2);
  });
});
function selectPaper(p){
  SETUP.paper = p;
  const grid = document.getElementById('markerGrid');
  grid.innerHTML='';
  p.markers.forEach(m=>{
    const t = document.createElement('div');
    t.className='markertile';
    t.innerHTML = `<div class="mnum">${m.value}</div><div class="mtxt">${m.label}</div>`;
    t.addEventListener('click', ()=> selectMarker(m));
    grid.appendChild(t);
  });
  goStep(3);
}
function selectMarker(m){
  SETUP.marker = m;
  configureBatch();
  document.getElementById('wizard').classList.add('hidden');
  restartBatch();
}
document.getElementById('back1').addEventListener('click', ()=> goStep(1));
document.getElementById('back2').addEventListener('click', ()=> goStep(2));
document.getElementById('changeSetup').addEventListener('click', ()=>{
  document.getElementById('wizard').classList.remove('hidden');
  goStep(1);
});

function configureBatch(){
  const key = SETUP.board + '|' + SETUP.paper.name + '|' + SETUP.marker.label;
  currentExemplar = EXEMPLAR_BANK[key] || null;
  usingExemplar = !!currentExemplar;

  if(usingExemplar){
    QUESTIONS = [{ id:'q1', label: currentExemplar.questionLabel, max: SETUP.marker.value }];
    BATCH_SIZE = currentExemplar.scripts.length;
  } else {
    QUESTIONS = [{ id:'q1', label: SETUP.paper.name + ' Question (' + SETUP.marker.label + ')', max: SETUP.marker.value }];
    BATCH_SIZE = 8;
  }
  SCRIPT_MAX = SETUP.marker.value;
  document.getElementById('setupLabel').textContent =
    '— ' + SETUP.board + ' · ' + SETUP.paper.name + ' · ' + SETUP.marker.label +
    (usingExemplar ? ' · Examiner-marked exemplars' : '');
  buildQuestionSidebar();

  const csBtn = document.getElementById('caseStudyBtn');
  if(usingExemplar && CASE_MATERIALS[key]){
    csBtn.style.display = 'inline-flex';
  } else {
    csBtn.style.display = 'none';
  }
}

function buildQuestionSidebar(){
  const qboxesEl = document.getElementById('qboxes');
  qboxesEl.innerHTML='';
  QUESTIONS.forEach(q=>{
    const div = document.createElement('div');
    div.className='qbox';
    div.innerHTML = `<div class="qtitle">${q.label}</div>
      <input type="number" min="0" max="${q.max}" value="0" data-q="${q.id}" class="markInput">
      <span class="max">/ ${q.max}</span>`;
    qboxesEl.appendChild(div);
  });
  document.getElementById('scriptMax').textContent = SCRIPT_MAX;
  document.querySelectorAll('.markInput').forEach(inp=>{
    inp.addEventListener('input', ()=>{
      let v = parseInt(inp.value||0);
      const max = parseInt(inp.max);
      if(v>max) v=max; if(v<0) v=0;
      inp.value=v;
      annotationsPerScript[currentIndex].qmarks[inp.dataset.q]=v;
      updateScriptTotal();
    });
  });
}

const PARAGRAPHS_BANK = [
  "The diagram above shows the effect of an increase in demand on the equilibrium price and quantity in the market. As more buyers enter the market, the demand curve shifts to the right from D1 to D2, causing the equilibrium price to rise from P1 to P2.",
  "This is likely to encourage firms to increase output in the short run, as the higher price signals greater profitability. However, this may also lead to diseconomies of scale if the firm grows too quickly without adequate planning.",
  "One evaluative point is that the extent of the shift depends on the elasticity of demand. If demand is price inelastic, the percentage change in quantity demanded will be smaller than the percentage change in price.",
  "Furthermore, government intervention such as a subsidy could lower production costs and shift the supply curve to the right, partially offsetting the price increase and benefiting consumers in the long run.",
  "In conclusion, while the short-run impact favours producers through higher prices, the long-run outcome depends on the responsiveness of supply and the actions of competitors entering the market.",
  "It is also important to consider opportunity cost, as resources allocated to this market may be diverted away from other sectors, potentially reducing overall allocative efficiency across the economy.",
];

function buildScripts(){
  if(usingExemplar){
    const order = shuffleArr(currentExemplar.scripts.map((s,i)=>i));
    return order.map((idx,pos)=>{
      const s = currentExemplar.scripts[idx];
      return {
        candNo: 'Script ' + String.fromCharCode(65+pos),
        paras: s.lines,
        diagram: s.diagram || null,
        exemplar: s
      };
    });
  }
  const scripts = [];
  const paraCount = Math.max(2, Math.min(7, Math.round(SCRIPT_MAX/4)));
  for(let i=0;i<BATCH_SIZE;i++){
    const paras = [];
    for(let p=0;p<paraCount;p++){
      paras.push(PARAGRAPHS_BANK[(i+p)%PARAGRAPHS_BANK.length]);
    }
    scripts.push({
      candNo: 'CAND-' + String(1000+i),
      paras: paras
    });
  }
  return scripts;
}
function updateScriptTotal(){
  const qm = annotationsPerScript[currentIndex].qmarks;
  let total = 0;
  QUESTIONS.forEach(q=> total += (qm[q.id]||0));
  document.getElementById('scriptTotal').textContent = total;
  document.getElementById('scriptScoreSub').textContent = total + '/' + SCRIPT_MAX;
}

