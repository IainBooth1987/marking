/* ---------- EXAM CONTENT (populated asynchronously by js/app.js from data/*.json) ---------- */
let BOARD_DATA = {};
let EXEMPLAR_BANK = {};
let CASE_MATERIALS = {};
let dataLoaded = false; // guards board-tile clicks until the fetch in js/app.js resolves

let SETUP = { board:null, paper:null, marker:null };

/* ---------- EXEMPLAR BANK (real marked low/mid/high scripts) ---------- */
let QUESTIONS = [];
let SCRIPT_MAX = 0;
let BATCH_SIZE = 8;
let usingExemplar = false;
let currentExemplar = null;

/* ---------- WIZARD LOGIC ---------- */
let SCRIPTS = [];

/* ---------- STATE ---------- */
let currentIndex = 0;
let selectedSymbol = 'cross';
let activeTool = 'symbol'; // symbol | pen | comment | eraser
let annotationsPerScript = [];
let totalAnnPlaced = 0;
let totalComments = 0;
let dailyQuota = BATCH_SIZE;
let overallQuota = BATCH_SIZE;
let startTime = Date.now();

const SYMBOLS = {
  tick:{icon:'✔',color:'#2f8f4e'},
  cross:{icon:'✘',color:'#c0392b'},
  q:{icon:'?',color:'#7a5cc7'},
  star:{icon:'✻',color:'#d6a40f'},
  eye:{icon:'👁',color:'#2f8fb0'},
  bod:{icon:'BOD',color:'#1f7a99'},
  nr:{icon:'NR',color:'#b35a1f'},
};


