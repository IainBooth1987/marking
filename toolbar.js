/* ---------- NR SYMBOL MENU ---------- */
const nrMain = document.getElementById('nrMain');
const symbolMenu = document.getElementById('symbolMenu');
nrMain.addEventListener('click', (e)=>{
  symbolMenu.classList.toggle('open');
  e.stopPropagation();
});
document.addEventListener('click', ()=> symbolMenu.classList.remove('open'));
symbolMenu.querySelectorAll('.symitem').forEach(item=>{
  item.addEventListener('click', (e)=>{
    e.stopPropagation();
    symbolMenu.querySelectorAll('.symitem').forEach(i=>i.classList.remove('selected'));
    item.classList.add('selected');
    selectedSymbol = item.dataset.code;
    const s = SYMBOLS[selectedSymbol];
    document.getElementById('nrSwatch').style.background = s.color;
    document.getElementById('nrLabel').textContent = item.textContent.trim().split(/\s+/).pop()==='' ? selectedSymbol : item.querySelector('.ic').nextSibling.textContent.trim();
    activeTool = 'symbol';
    setActiveToolBtn(null);
    updateToolStatus();
    symbolMenu.classList.remove('open');
  });
});

function updateToolStatus(){
  if(activeTool==='symbol'){
    const s = SYMBOLS[selectedSymbol];
    document.getElementById('toolStatus').textContent = labelFor(selectedSymbol)+' ('+s.icon+')';
  } else if(activeTool==='pen'){
    document.getElementById('toolStatus').textContent = 'Freehand line';
  } else if(activeTool==='comment'){
    document.getElementById('toolStatus').textContent = 'Comment';
  } else if(activeTool==='eraser'){
    document.getElementById('toolStatus').textContent = 'Eraser';
  }
}
function labelFor(code){
  const map={tick:'Correct',cross:'Incorrect',q:'Missing',star:'VeryGood',eye:'SeenButNoMark',bod:'BenefitOfDoubt',nr:'NotRelevant'};
  return map[code];
}

/* ---------- TOOLBAR BUTTONS ---------- */
function setActiveToolBtn(btn){
  document.querySelectorAll('.tbtn').forEach(b=>b.classList.remove('active'));
  if(btn) btn.classList.add('active');
}
document.getElementById('toolPen').addEventListener('click', (e)=>{
  activeTool='pen'; setActiveToolBtn(e.currentTarget); updateToolStatus();
});
document.getElementById('toolComment').addEventListener('click',(e)=>{
  activeTool='comment'; setActiveToolBtn(e.currentTarget); updateToolStatus();
});
document.getElementById('toolEraser').addEventListener('click',(e)=>{
  activeTool='eraser'; setActiveToolBtn(e.currentTarget); updateToolStatus();
});
document.getElementById('toolUndo').addEventListener('click',()=>{
  const data = annotationsPerScript[currentIndex];
  if(data.marks.length) data.marks.pop();
  else if(data.lines.length) data.lines.pop();
  else if(data.comments.length) data.comments.pop();
  renderAnnotations();
});
document.getElementById('toolClear').addEventListener('click',()=>{
  annotationsPerScript[currentIndex].marks=[];
  annotationsPerScript[currentIndex].lines=[];
  annotationsPerScript[currentIndex].comments=[];
  renderAnnotations();
});

