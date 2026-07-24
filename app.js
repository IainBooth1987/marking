/* ---------- INIT ---------- */
/* Board content now lives in data/*.json rather than being baked into a <script>
   tag, so it has to be fetched before the wizard can be used. The board tiles
   are marked .disabled (reusing the same style as the "OCR — Coming soon" tile)
   until the fetch resolves, so a click can't race ahead of the data. */

(async function initApp(){
  const boardTiles = document.querySelectorAll('.tile[data-board]');
  boardTiles.forEach(t => t.classList.add('disabled'));

  try {
    const [aqa, edexcel] = await Promise.all([
      fetch('data/aqa.json').then(r => {
        if(!r.ok) throw new Error('Failed to load data/aqa.json: ' + r.status);
        return r.json();
      }),
      fetch('data/edexcel.json').then(r => {
        if(!r.ok) throw new Error('Failed to load data/edexcel.json: ' + r.status);
        return r.json();
      }),
    ]);

    BOARD_DATA.AQA = aqa.boardData;
    BOARD_DATA.EDEXCEL = edexcel.boardData;

    Object.assign(EXEMPLAR_BANK, aqa.exemplarBank, edexcel.exemplarBankAdditions);
    Object.assign(CASE_MATERIALS, aqa.caseMaterials, edexcel.caseMaterialsAdditions);

  } catch(err) {
    console.error('Could not load exam board data:', err);
    const tilegrid = document.querySelector('.tilegrid');
    if(tilegrid){
      const notice = document.createElement('div');
      notice.style.cssText = 'grid-column:1/-1;color:#8a1f2b;font-size:14px;padding:8px 0;';
      notice.textContent = 'Could not load exam content (data/aqa.json / data/edexcel.json). Check that this page is served over http(s):// rather than opened directly from disk.';
      tilegrid.appendChild(notice);
    }
    return; // don't enable tiles or init the wizard on a failed load
  }

  boardTiles.forEach(t => t.classList.remove('disabled'));
  dataLoaded = true;

  updateToolStatus();
  goStep(1);
})();
