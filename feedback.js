function showExaminerFeedback(){
  const sc = SCRIPTS[currentIndex];
  const ex = sc.exemplar;
  const yourMark = Object.values(annotationsPerScript[currentIndex].qmarks).reduce((a,b)=>a+b,0);
  document.getElementById('efScriptLabel').textContent = sc.candNo + ' — revealed: ' + ex.level + ' standard';
  document.getElementById('efYourMark').textContent = yourMark;
  document.getElementById('efExaminerMark').textContent = ex.awarded;
  document.getElementById('efMax').textContent = ex.max;
  document.getElementById('efLevel').textContent = ex.level;
  document.getElementById('efCommentaryText').textContent = ' ' + ex.commentary;

  const diffEl = document.getElementById('efDiff');
  const diff = yourMark - ex.awarded;
  if(diff === 0){
    diffEl.textContent = '✓ Exact match with the examiner\'s mark';
    diffEl.className = 'match';
  } else if(diff > 0){
    diffEl.textContent = `You marked ${diff} ${diff===1?'mark':'marks'} higher than the examiner`;
    diffEl.className = 'over';
  } else {
    diffEl.textContent = `You marked ${Math.abs(diff)} ${Math.abs(diff)===1?'mark':'marks'} lower than the examiner`;
    diffEl.className = 'under';
  }

  annotationsPerScript[currentIndex].fed = true;
  document.getElementById('examinerFeedback').classList.add('show');
}
document.getElementById('efContinue').addEventListener('click', ()=>{
  document.getElementById('examinerFeedback').classList.remove('show');
  advanceScript();
});

function updateQuotas(){
  const done = annotationsPerScript.filter(a=>a.submitted).length;
  document.getElementById('dailyTxt').textContent = done+' / '+dailyQuota;
  document.getElementById('overallTxt').textContent = done+' / '+overallQuota;
  document.getElementById('dailyFill').style.width = Math.min(100,(done/dailyQuota)*100)+'%';
  document.getElementById('overallFill').style.width = Math.min(100,(done/overallQuota)*100)+'%';
}

/* ---------- SUMMARY ---------- */
function showSummary(){
  const totalMarks = annotationsPerScript.reduce((sum,a)=> sum + Object.values(a.qmarks).reduce((x,y)=>x+y,0), 0);
  const avg = (totalMarks/BATCH_SIZE).toFixed(1);
  document.getElementById('sumCount').textContent = BATCH_SIZE;
  document.getElementById('sumAnn').textContent = totalAnnPlaced;
  document.getElementById('sumComments').textContent = totalComments;
  document.getElementById('sumAvg').textContent = avg;
  const secs = Math.floor((Date.now()-startTime)/1000);
  document.getElementById('sumTime').textContent = Math.floor(secs/60)+'m '+String(secs%60).padStart(2,'0')+'s';

  const accRow = document.getElementById('sumAccuracyRow');
  if(usingExemplar){
    let totalGap = 0;
    SCRIPTS.forEach((sc,i)=>{
      const yourMark = Object.values(annotationsPerScript[i].qmarks).reduce((a,b)=>a+b,0);
      totalGap += Math.abs(yourMark - sc.exemplar.awarded);
    });
    document.getElementById('sumAccuracy').textContent = (totalGap/BATCH_SIZE).toFixed(1);
    accRow.style.display = 'flex';
  } else {
    accRow.style.display = 'none';
  }

  document.getElementById('summary').classList.add('show');
}
function restartBatch(){
  SCRIPTS = buildScripts();
  annotationsPerScript = SCRIPTS.map(()=>({marks:[],lines:[],comments:[],qmarks:{}}));
  totalAnnPlaced=0; totalComments=0; startTime=Date.now();
  document.getElementById('summary').classList.remove('show');
  document.getElementById('sumMax').textContent = SCRIPT_MAX;
  updateQuotas();
  loadScript(0);
  fadeHelpHint();
}
function fadeHelpHint(){
  const hint = document.getElementById('helpHint');
  if(!hint) return;
  setTimeout(()=>{ hint.style.transition='opacity .6s'; hint.style.opacity='0'; setTimeout(()=>hint.remove(),700); }, 6000);
}

/* ---------- CASE STUDY / MARK SCHEME MODAL ---------- */
function openCaseModal(){
  const key = SETUP.board + '|' + SETUP.paper.name + '|' + SETUP.marker.label;
  const mat = CASE_MATERIALS[key];
  if(!mat) return;
  document.getElementById('caseTitle').textContent = 'Case Study & Mark Scheme — ' + SETUP.marker.label;

  // ---- Extracts pane ----
  const ext = mat.extracts;
  let extHtml = `<div style="font-weight:700;font-size:14px;margin-bottom:10px;color:var(--accent-dark);">${ext.title}</div>`;
  (ext.figures||[]).forEach(fig=>{
    extHtml += `<div class="caseFig">${fig.caption}</div><table class="caseTable"><tr>${fig.rows[0].map(h=>`<th>${h}</th>`).join('')}</tr>`;
    fig.rows.slice(1).forEach(r=>{ extHtml += `<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`; });
    extHtml += `</table>`;
  });
  (ext.passages||[]).forEach(p=>{
    if(p.heading) extHtml += `<div class="casePassageHead">${p.heading}</div>`;
    extHtml += `<div class="casePassage">${p.text}</div>`;
  });
  document.getElementById('paneExtracts').innerHTML = extHtml;

  // ---- Mark scheme pane ----
  const ms = mat.markScheme;
  let msHtml = '';
  if(ms.type === 'points'){
    ms.bands.forEach(b=>{
      msHtml += `<div class="msBandRow"><div class="msBandLabel">${b.label}</div><div class="msBandDesc">${b.desc}</div></div>`;
    });
  } else if(ms.type === 'levels'){
    ms.levels.forEach(L=>{
      msHtml += `<div class="msLevelBlock"><div class="msLevelHead"><span>Level ${L.level}</span><span>${L.range} marks</span></div>
        <div class="msLevelBody"><ul style="margin:0;padding-left:18px;">${L.bullets.map(b=>`<li>${b}</li>`).join('')}</ul></div></div>`;
    });
  }
  if(ms.indicative && ms.indicative.length){
    msHtml += `<div class="msIndicative"><h4>Indicative Content</h4><ul style="margin:0;padding-left:18px;">${ms.indicative.map(i=>`<li>${i}</li>`).join('')}</ul></div>`;
  }
  document.getElementById('paneMarkScheme').innerHTML = msHtml;

  document.getElementById('caseModal').classList.add('show');
}
document.getElementById('caseStudyBtn').addEventListener('click', openCaseModal);
document.getElementById('caseClose').addEventListener('click', ()=> document.getElementById('caseModal').classList.remove('show'));
document.querySelectorAll('.caseTab').forEach(tab=>{
  tab.addEventListener('click', ()=>{
    document.querySelectorAll('.caseTab').forEach(t=>t.classList.remove('active'));
    document.querySelectorAll('.casePane').forEach(p=>p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(tab.dataset.pane).classList.add('active');
  });
});

