function shuffleArr(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }

/* ---------- SCRIPT TEXT RENDER (paginated) ---------- */
// Pagination is measured against real rendered DOM heights (not an estimated
// character count) so that pages fill up correctly and don't break early,
// leaving blank space, or overflow and clip content.
const PAGE_CONTENT_HEIGHT = 970; // page-sheet is 1080px tall with 40px top / 70px bottom padding
const PAGE_SAFETY_MARGIN = 8;    // small buffer so a block never sits flush against the footer

let _measureSheet = null;
function getMeasureSheet(){
  if(_measureSheet) return _measureSheet;
  // Uses the real `.page-sheet` class so every scoped rule that depends on it
  // (e.g. `.page-sheet .qhead` font/margin) applies identically during
  // measurement as it will on the real, visible page. It's kept out of
  // #pagesContainer and positioned off-screen so it never gets picked up by
  // anything that queries visible pages (see the scoped query in renderAnnotations()).
  const sheet = document.createElement('div');
  sheet.className = 'page-sheet measure-sheet';
  sheet.style.cssText = 'position:absolute;left:-9999px;top:-9999px;visibility:hidden;pointer-events:none;overflow:visible;';
  const wrap = document.createElement('div');
  wrap.className = 'textContentInner';
  sheet.appendChild(wrap);
  document.body.appendChild(sheet);
  _measureSheet = { sheet, wrap };
  return _measureSheet;
}

function buildBlockNode(b){
  if(b.type === 'head'){
    const d = document.createElement('div'); d.className='qhead'; d.textContent = b.text; return d;
  } else if(b.type === 'para'){
    const p = document.createElement('p'); p.style.margin='0 0 6px'; p.textContent = b.text; return p;
  } else if(b.type === 'gap'){
    const p = document.createElement('p'); p.style.margin='0 0 6px'; p.innerHTML='&nbsp;'; return p;
  } else if(b.type === 'diagram'){
    const frag = document.createElement('div');
    const cap = document.createElement('p');
    cap.style.cssText = "margin:8px 0 4px;font-family:'Inter',sans-serif;font-size:11px;color:#888;font-style:italic;";
    cap.textContent = "[Candidate's diagram:]";
    frag.appendChild(cap);
    const img = document.createElement('img');
    img.src = b.src;
    img.style.cssText = 'max-width:300px;display:block;margin:0 0 10px;border:1px solid #e2dfc8;';
    frag.appendChild(img);
    return frag;
  }
}

function waitForImages(node){
  const imgs = node.querySelectorAll ? node.querySelectorAll('img') : [];
  const pending = Array.from(imgs).filter(img=>!img.complete);
  if(pending.length === 0) return Promise.resolve();
  return Promise.all(pending.map(img=>new Promise(res=>{
    img.addEventListener('load', res, { once:true });
    img.addEventListener('error', res, { once:true });
  })));
}

async function measureNodeHeight(node){
  const { wrap } = getMeasureSheet();
  wrap.innerHTML = '';
  wrap.appendChild(node);
  await waitForImages(node);
  const rect = node.getBoundingClientRect();
  const style = getComputedStyle(node);
  return rect.height + (parseFloat(style.marginBottom) || 0);
}

// If a paragraph is too tall to fit in the space left on the current page,
// find the largest whole-word prefix that DOES fit (via binary search against
// real measured heights), so the page fills up fully instead of leaving the
// rest of the paragraph — and the blank space it would have left — for the
// next page. Returns null if even one word doesn't fit (caller then just
// moves the whole paragraph to the next page as before).
async function splitParaToFit(text, maxHeight){
  const words = text.split(' ');
  if(words.length <= 1) return null;
  let lo = 1, hi = words.length - 1, best = 0;
  while(lo <= hi){
    const mid = (lo + hi) >> 1;
    const p = document.createElement('p');
    p.style.margin = '0 0 6px';
    p.textContent = words.slice(0, mid).join(' ');
    const h = await measureNodeHeight(p);
    if(h <= maxHeight){ best = mid; lo = mid + 1; } else { hi = mid - 1; }
  }
  if(best === 0) return null;
  return [ words.slice(0, best).join(' '), words.slice(best).join(' ') ];
}

async function paginateContent(sc, qLabel){
  const blocks = [];
  blocks.push({ type:'head', text:qLabel });
  sc.paras.forEach(p=>{
    if(p === ''){ blocks.push({ type:'gap' }); return; }
    blocks.push({ type:'para', text:p });
  });
  if(sc.diagram){
    blocks.push({ type:'diagram', src: sc.diagram });
  }

  const budget = PAGE_CONTENT_HEIGHT - PAGE_SAFETY_MARGIN;
  // Only worth attempting a split if there's enough room left for a few real
  // lines of text — otherwise a one- or two-word orphan fragment isn't worth it.
  const MIN_SPLIT_HEIGHT = 100;

  const queue = blocks.slice();
  const pages = [[]];
  let used = 0;

  while(queue.length){
    const b = queue.shift();
    const h = await measureNodeHeight(buildBlockNode(b));

    if(used + h <= budget){
      pages[pages.length-1].push(b);
      used += h;
      continue;
    }

    if(used === 0){
      // Doesn't even fit on a fresh, empty page (a very long paragraph).
      // Split it against the full page budget rather than letting it overflow.
      if(b.type === 'para'){
        const split = await splitParaToFit(b.text, budget);
        if(split){
          pages[pages.length-1].push({ type:'para', text: split[0] });
          queue.unshift({ type:'para', text: split[1] });
          pages.push([]);
          used = 0;
          continue;
        }
      }
      // Can't usefully split (single huge word, or a non-text block) — place
      // as-is; the next block will correctly start a fresh page after it.
      pages[pages.length-1].push(b);
      used += h;
      continue;
    }

    // Doesn't fit in what's left on this page (which already has content on
    // it). If it's a paragraph and there's meaningful room left, split it at
    // a word boundary to use up the remaining space, carrying the rest over.
    const remaining = budget - used;
    if(b.type === 'para' && remaining >= MIN_SPLIT_HEIGHT){
      const split = await splitParaToFit(b.text, remaining);
      if(split){
        pages[pages.length-1].push({ type:'para', text: split[0] });
        queue.unshift({ type:'para', text: split[1] });
        pages.push([]);
        used = 0;
        continue;
      }
    }

    pages.push([]);
    used = 0;
    pages[pages.length-1].push(b);
    used += h;
  }
  return pages;
}

async function renderScriptText(){
  const sc = SCRIPTS[currentIndex];
  const q = QUESTIONS[0];
  const pages = await paginateContent(sc, q.label);
  const container = document.getElementById('pagesContainer');
  container.innerHTML = '';

  pages.forEach((blocks, idx)=>{
    const sheet = document.createElement('div');
    sheet.className = 'page-sheet';
    sheet.dataset.pageIndex = idx;

    const wrap = document.createElement('div');
    wrap.className = 'textContentInner';
    blocks.forEach(b=>{ wrap.appendChild(buildBlockNode(b)); });
    sheet.appendChild(wrap);

    const drawLayer = document.createElementNS('http://www.w3.org/2000/svg','svg');
    drawLayer.setAttribute('class','drawLayer'); drawLayer.setAttribute('width','100%'); drawLayer.setAttribute('height','100%');
    sheet.appendChild(drawLayer);
    const annLayer = document.createElement('div');
    annLayer.className = 'annLayer';
    sheet.appendChild(annLayer);

    const foot = document.createElement('div');
    foot.className = 'page-foot';
    foot.innerHTML = `Page ${idx+1} of ${pages.length}` + (idx < pages.length-1 ? `<span class="cont">continued overleaf \u25b8</span>` : '');
    sheet.appendChild(foot);

    container.appendChild(sheet);
  });

  const notice = document.getElementById('multiPageNotice');
  if(pages.length > 1){
    document.getElementById('multiPageText').textContent =
      `This script has ${pages.length} pages — scroll down to read all of it before marking.`;
    notice.classList.add('show');

    // Dismiss notice once the second page scrolls into view
    const secondSheet = container.children[1];
    if(secondSheet && window.IntersectionObserver){
      const obs = new IntersectionObserver((entries)=>{
        if(entries[0].isIntersecting){ notice.classList.remove('show'); obs.disconnect(); }
      }, { threshold: 0.15 });
      obs.observe(secondSheet);
    }
  } else {
    notice.classList.remove('show');
  }

  document.getElementById('candNo').textContent = sc.candNo;
}

/* ---------- SCRIPT CANVAS INTERACTION (delegated across pages) ---------- */
const pagesContainer = document.getElementById('pagesContainer');
let drawing = false; let drawStart=null; let drawPageIdx=0;

pagesContainer.addEventListener('mousedown', (e)=>{
  if(e.target.closest('.commentNote')) return;
  const sheet = e.target.closest('.page-sheet');
  if(!sheet) return;
  const pageIdx = parseInt(sheet.dataset.pageIndex, 10);
  const rect = sheet.getBoundingClientRect();
  const x = e.clientX-rect.left, y = e.clientY-rect.top;

  if(activeTool==='symbol'){
    placeSymbol(x,y,pageIdx);
  } else if(activeTool==='pen'){
    drawing=true; drawStart={x,y}; drawPageIdx=pageIdx;
  } else if(activeTool==='comment'){
    placeComment(x,y,pageIdx);
  } else if(activeTool==='eraser'){
    eraseNear(x,y,pageIdx);
  }
});
pagesContainer.addEventListener('mousemove', (e)=>{
  if(!drawing) return;
});
pagesContainer.addEventListener('mouseup', (e)=>{
  if(drawing && drawStart){
    const sheet = pagesContainer.querySelector(`.page-sheet[data-page-index="${drawPageIdx}"]`);
    if(sheet){
      const rect = sheet.getBoundingClientRect();
      const x = e.clientX-rect.left, y = e.clientY-rect.top;
      const dx=x-drawStart.x, dy=y-drawStart.y;
      if(Math.sqrt(dx*dx+dy*dy) > 6){
        annotationsPerScript[currentIndex].lines.push({x1:drawStart.x,y1:drawStart.y,x2:x,y2:y,page:drawPageIdx});
        totalAnnPlaced++;
        renderAnnotations();
      }
    }
  }
  drawing=false; drawStart=null;
});

