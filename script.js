/* ===== 設定 ===== */
const MAX_LEVEL = 13;
const STAR_THRESH = { three: 2.7, two: 3.3, one: 3.8 };
const LV12_RANDOM_MARK = "__RANDOM_100x10__";
const SPECIAL_MAX_ROUNDS = 10;

/* 瞬間表示（チラ見）タイミング */
const FLASH_RIGHT_DELAY_MS_3 = 0;
const FLASH_RIGHT_DELAY_MS_4 = 1000;
const FLASH_RIGHT_DURATION_MS = 150;
const TIMED_BOTH_DURATION_MS  = 900;

/* ===== ストレージキー ===== */
const KEY_LEVEL        = 'mz_selLevel_v11';
const KEY_LIST_PREFIX  = 'mz_list_lv_v9_';
const KEY_ORIENT       = 'mz_pairOrient_v1';
const KEY_WRONG        = 'mz_wrongList_v1';
const KEY_L13_BASE     = 'mz_l13_base_v1';
const KEY_L13_TODAY    = 'mz_l13_today_v3';
const KEY_L13_STAGE    = 'mz_l13_stage_v1';
const KEY_STARTFROM    = 'mz_l13_startFrom_v1';
const KEY_LOGS         = 'mz_challenge_logs_v1';
const KEY_LEVEL_DOTS   = 'mz_levelDotsOn_v1';
const KEY_CH_MODE      = 'mz_ch_mode_v1';
const KEY_SUPER_STAGE  = 'mz_super_stage_v1';
const KEY_SPECIAL_PLAN = 'mz_special_plan_v1';
const KEY_SPECIAL_STAGE= 'mz_special_stage_v1';
const KEY_STRONG_STATE = 'mz_strong_state_v1';
const KEY_STRONG_MIN   = 'mz_strong_min_v1';    // ★ v06: STRONG最小Lv
const KEY_STRONG_RUNS  = 'mz_strong_runs_v1';   // ★ v06: STRONG回数(10回ボーナス用)


/* ===== Private account storage and revision-checked sync ===== */
const SYNC_KEYS=[KEY_LEVEL,KEY_ORIENT,KEY_WRONG,KEY_L13_BASE,KEY_L13_TODAY,KEY_L13_STAGE,KEY_STARTFROM,KEY_LOGS,KEY_LEVEL_DOTS,KEY_CH_MODE,KEY_SUPER_STAGE,KEY_SPECIAL_PLAN,KEY_SPECIAL_STAGE,KEY_STRONG_STATE,KEY_STRONG_MIN,KEY_STRONG_RUNS,...Array.from({length:MAX_LEVEL},(_,i)=>KEY_LIST_PREFIX+(i+1))];
const SYNC_KEY_SET=new Set(SYNC_KEYS);
const SYNC_PREFIX='tashizan-master:cloud:';
const syncConfig={apiKey:"AIzaSyClX1vzLw0IwXLQdPqXutwUf2LRWK9khyU",authDomain:"learning-games-52903.firebaseapp.com",projectId:"learning-games-52903",storageBucket:"learning-games-52903.firebasestorage.app",messagingSenderId:"549307980261",appId:"1:549307980261:web:ce91736f108649539df70c"};
let syncSDK=null,syncAuth=null,syncDB=null,syncAccount=null,syncReady=false,syncAction=false,syncTimer=0;
const syncEl=id=>document.getElementById(id);
function syncGuest(){const out={};for(const k of SYNC_KEYS){try{const v=localStorage.getItem(k);if(v!==null)out[k]=v;}catch(_){}}return out;}
function syncClean(v){
  if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Invalid learning data');
  const out={};for(const k of SYNC_KEYS){if(Object.prototype.hasOwnProperty.call(v,k)){if(typeof v[k]!=='string')throw Error('Invalid learning value');out[k]=v[k];}}return out;
}
const syncCacheKey=uid=>SYNC_PREFIX+uid;
function syncReadCache(uid){try{const x=JSON.parse(localStorage.getItem(syncCacheKey(uid))||'null');return x&&Number.isInteger(x.rev)&&x.rev>=0?{rev:x.rev,dirty:!!x.dirty,values:syncClean(x.values)}:null;}catch(_){return null;}}
function syncPersist(a){try{localStorage.setItem(syncCacheKey(a.uid),JSON.stringify({rev:a.rev,dirty:a.dirty,values:a.values}));a.localError=false;return true;}catch(e){a.localError=true;console.warn(e);return false;}}
function syncChanged(a){a.dirty=true;a.seq++;syncPersist(a);if(a.ready&&!a.conflict){clearTimeout(syncTimer);syncTimer=setTimeout(()=>syncFlush(),300);}syncUI();}
const learningStorage={
 getItem(k){if(!SYNC_KEY_SET.has(k))throw Error('Unknown key');return syncAccount?(Object.prototype.hasOwnProperty.call(syncAccount.values,k)?syncAccount.values[k]:null):localStorage.getItem(k);},
 setItem(k,v){if(!SYNC_KEY_SET.has(k))throw Error('Unknown key');v=String(v);const a=syncAccount;if(!a){localStorage.setItem(k,v);return;}if(!a.ready)throw Error('Cloud data not ready');if(a.values[k]!==v){a.values[k]=v;syncChanged(a);}},
 removeItem(k){if(!SYNC_KEY_SET.has(k))throw Error('Unknown key');const a=syncAccount;if(!a){localStorage.removeItem(k);return;}if(!a.ready)throw Error('Cloud data not ready');if(Object.prototype.hasOwnProperty.call(a.values,k)){delete a.values[k];syncChanged(a);}}
};
function syncUI(){
 const a=syncAccount;
 const status=!syncReady?'接続確認中…':!a?(syncSDK?'未ログイン・この端末に保存':'クラウド接続不可・この端末に保存'):a.conflict?'別端末と記録が異なります。バックアップ後、クラウドの記録を読み込んでください。':a.loading?'クラウドの記録を確認中…':a.localError?'端末への保存に失敗しました。同期またはバックアップを確認してください。':a.error?'同期できませんでした。今すぐ同期を押してください。':!a.ready?'学習記録を読み込み中…':a.dirty||a.flushing?'クラウドに保存中…':'✓ クラウド同期済み';
 syncEl('sync-status').textContent=status;
 syncEl('sync-account').textContent=a?(a.email||'Googleアカウントでログイン中'):'同じGoogleアカウントで学習記録を引き継げます。';
 syncEl('sync-login').hidden=!!a;syncEl('sync-login').disabled=!syncReady||!syncSDK||syncAction;
 syncEl('sync-logout').hidden=!a;syncEl('sync-logout').disabled=syncAction||!!a?.flushing||!!a?.loading;
 syncEl('sync-retry').hidden=!a;syncEl('sync-retry').disabled=syncAction||!!a?.loading||!!a?.flushing||!!a?.conflict;
 syncEl('sync-recover').hidden=!a?.conflict;syncEl('sync-recover').disabled=syncAction||!!a?.flushing;
 syncEl('sync-backup').disabled=!syncReady||syncAction||!!a?.loading;
}
function syncDoc(a){return syncSDK.doc(syncDB,'users',a.uid,'apps','tashizan-master');}
function syncDecode(snap){const d=snap.data();if(!d||!Number.isInteger(d.rev)||d.rev<1||typeof d.payload!=='string')throw Error('Invalid cloud save');return {rev:d.rev,values:syncClean(JSON.parse(d.payload))};}
function syncRefresh(renderNow=true){reloadLearningState();if(renderNow&&!state.inGame&&!state.starting)render();syncUI();}
async function syncLoad(a,renderNow=true){
 if(a!==syncAccount||a.loading||a.flushing)return false;
 a.loading=true;a.error=false;syncUI();
 try{
  const snap=await syncSDK.getDocFromServer(syncDoc(a));
  if(a!==syncAccount)return false;
  if(snap.exists()){
   const remote=syncDecode(snap);
   if(a.dirty&&a.rev!==remote.rev){a.conflict=true;a.ready=true;syncRefresh(renderNow);return false;}
   if(!a.dirty){a.values=remote.values;a.rev=remote.rev;}
  }else if(a.rev!==0){a.conflict=true;a.ready=true;syncRefresh(renderNow);return false;}
  else if(!a.dirty){
   const guest=syncGuest();
   if(!a.cached&&Object.keys(guest).length&&confirm('この端末のたしざんますたーの記録を引き継ぎますか？\nキャンセルすると新規記録で開始します。元の端末記録は残ります。'))a.values=guest;
   a.dirty=true;a.seq++;
  }
  a.ready=true;a.cached=true;syncPersist(a);syncRefresh(renderNow);return true;
 }catch(e){a.error=true;console.warn(e);return false;}finally{a.loading=false;if(a===syncAccount)syncUI();}
}
async function syncFlush(){
 const a=syncAccount;if(!a)return true;if(a.flushing)return a.flushing;if(!a.ready||a.conflict)return false;if(!a.dirty)return !a.error;
 clearTimeout(syncTimer);a.error=false;
 a.flushing=(async()=>{
  try{
   while(a===syncAccount&&a.dirty&&!a.conflict){
    const rev=a.rev,seq=a.seq,payload=JSON.stringify(a.values);
    if(new TextEncoder().encode(payload).length>900000)throw Error('Record too large');
    const next=await syncSDK.runTransaction(syncDB,async tx=>{
     const ref=syncDoc(a),snap=await tx.get(ref);const actual=snap.exists()?syncDecode(snap).rev:0;
     if(actual!==rev)throw Error('tashizan-sync-conflict');
     tx.set(ref,{rev:rev+1,payload,updatedAt:syncSDK.serverTimestamp()});return rev+1;
    });
    if(a!==syncAccount)return false;
    a.rev=next;a.dirty=a.seq!==seq;syncPersist(a);
   }return !a.conflict;
  }catch(e){if(e.message==='tashizan-sync-conflict')a.conflict=true;else a.error=true;syncPersist(a);console.warn(e);return false;}
 })();
 syncUI();try{return await a.flushing;}finally{a.flushing=null;if(a===syncAccount)syncUI();}
}
async function syncNow(renderNow=true){
 const a=syncAccount;if(!a)return syncReady;if(a.conflict||a.loading)return false;
 if(a.flushing)await a.flushing;
 if(a!==syncAccount||a.conflict)return false;
 if(!a.ready||!a.dirty){if(!await syncLoad(a,renderNow))return false;}
 if(a!==syncAccount)return false;if(a.dirty&&!await syncFlush())return false;
 return !a.error&&!a.conflict;
}
function syncCanStart(){if(!syncReady||syncAction||syncAccount?.loading||syncAccount?.conflict){alert('メニューの「ログイン・同期」で接続状況を確認してください。');return false;}return true;}
function syncAbortQuiz(){if(state.inGame||state.starting||location.hash==='#quiz'){state.inGame=false;state.starting=false;state.current=null;state.sessionMeta=null;state.ttsToken++;try{speechSynthesis.cancel();}catch(_){}navigate('#home');}}
async function syncAuthState(user){
 if(syncReady&&user?.uid===syncAccount?.uid&&syncAccount){syncAction=false;syncUI();return;}
 clearTimeout(syncTimer);syncAbortQuiz();
 if(!user){syncAccount=null;syncReady=true;syncAction=false;syncRefresh();return;}
 const cached=syncReadCache(user.uid);
 const a={uid:user.uid,email:user.email,values:cached?.values||{},rev:cached?.rev||0,dirty:!!cached?.dirty,cached:!!cached,seq:0,ready:false,loading:false,error:false,localError:false,conflict:false,flushing:null};
 syncAccount=a;syncReady=true;syncUI();
 if(await syncLoad(a)&&a.dirty)await syncFlush();
 if(a===syncAccount){syncAction=false;syncUI();}
}
function syncBackup(values){const link=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify({app:'tashizan-master',version:1,values},null,2)],{type:'application/json'}));link.href=url;link.download='tashizan-master-backup.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function syncInit(){
 syncUI();
 syncEl('sync-login').onclick=async()=>{if(!syncReady||!syncSDK||syncAction||state.inGame||state.starting)return;syncAction=true;syncUI();try{await syncSDK.signInWithPopup(syncAuth,new syncSDK.GoogleAuthProvider());}catch(e){syncAction=false;syncUI();alert('Googleログインに失敗しました。Safariのポップアップ設定などをご確認ください。\n'+(e.code||''));}};
 syncEl('sync-retry').onclick=async()=>{if(syncAction||state.inGame||state.starting)return;syncAction=true;syncUI();try{await syncNow();}finally{syncAction=false;syncUI();}};
 syncEl('sync-logout').onclick=async()=>{if(!syncAccount||syncAction||state.inGame||state.starting)return;if(!confirm('ログアウトしますか？ 学習記録はクラウドに残ります。'))return;syncAction=true;syncUI();try{if(!await syncNow()){alert('記録の保護のため、同期後にログアウトしてください。');return;}await syncSDK.signOut(syncAuth);}catch(e){alert('ログアウトに失敗しました。');}finally{syncAction=false;syncUI();}};
 syncEl('sync-backup').onclick=()=>syncBackup(syncAccount?syncAccount.values:syncGuest());
 syncEl('sync-recover').onclick=async()=>{
  const a=syncAccount;if(!a?.conflict||syncAction||state.inGame||state.starting)return;
  if(!confirm('端末の未同期記録をバックアップし、クラウドの記録に合わせますか？ 自動統合はされません。'))return;
  syncAction=true;syncUI();
  try{
   const snap=await syncSDK.getDocFromServer(syncDoc(a));if(a!==syncAccount)return;
   const remote=snap.exists()?syncDecode(snap):{rev:0,values:{}};
   localStorage.setItem(syncCacheKey(a.uid)+':conflict:'+Date.now(),JSON.stringify(a.values));syncBackup(a.values);
   a.values=remote.values;a.rev=remote.rev;a.dirty=!snap.exists();a.conflict=false;a.ready=true;a.error=false;a.seq++;syncPersist(a);syncRefresh();if(a.dirty)await syncFlush();
  }catch(e){console.warn(e);alert('記録の保護のため読み込みを中止しました。');}finally{syncAction=false;syncUI();}
 };
 try{
  const root='https://www.gstatic.com/firebasejs/12.11.0/';
  const [app,auth,db]=await Promise.all([import(root+'firebase-app.js'),import(root+'firebase-auth.js'),import(root+'firebase-firestore.js')]);
  syncSDK={...auth,...db};const instance=app.initializeApp(syncConfig);
  syncAuth=syncSDK.getAuth(instance);syncDB=syncSDK.getFirestore(instance);
  syncSDK.onAuthStateChanged(syncAuth,user=>syncAuthState(user).catch(e=>{console.warn(e);syncAction=false;syncReady=true;syncUI();}),e=>{console.warn(e);syncReady=true;syncSDK=null;syncUI();});
 }catch(e){console.warn(e);syncReady=true;syncSDK=null;syncUI();}
}
function syncForeground(){if(!syncAccount||state.inGame||state.starting||syncAction||syncAccount.conflict)return;if(['#home','#levels','#logs','#wrong','#sync',''].includes(location.hash))syncNow();}
window.addEventListener('online',()=>{if(syncAccount?.dirty)syncFlush();else syncForeground();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncForeground();});
function syncBlockMutation(e){
 if(state.inGame)return;
 if(syncReady&&!syncAction&&!syncAccount?.loading&&(!syncAccount||syncAccount.ready&&!syncAccount.conflict))return;
 const target=e.target;if(target.closest('#page-sync,.hamburger-btn,#nav-menu'))return;
 if(!target.closest('button,select,input,textarea,[onclick],#dots-pill'))return;
 e.preventDefault();e.stopImmediatePropagation();alert('「ログイン・同期」で接続状況を確認してください。');
 if(e.type==='change'&&!state.starting&&(!syncAccount||syncAccount.ready))syncRefresh();
}
document.addEventListener('click',syncBlockMutation,true);document.addEventListener('change',syncBlockMutation,true);

/* ===== 状態 ===== */
let state = {
  selLevel: 1,
  lists: {},
  wrong: [],
  questions: [],
  idx: 0,
  wrongCnt: 0,
  current: null,
  input: "",
  qStart: 0,
  times: [],
  inGame: false,
  starting: false,
  startGuardUntil: 0,
  ttsToken: 0,
  ttsWarmed: false,
  justJudged: false,
  l13Base: 12,
  sessionMeta: null,
  jpVoice: null,
  levelDotsOn: true,

  challengeMode: 'normal',   // normal / super / special / strong
  lastFlowKind: 'challenge',
  specialPlan: [],
  strongMin: 1               // ★ v06
};

/* ===== ユーティリティ ===== */
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
function navigate(hash){ location.hash = hash; }
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]] } return a; }
function clamp(n,min,max){ return Math.max(min, Math.min(max, n)); }
function canonKey(a,b){ return (a<=b)?`${a}+${b}`:`${b}+${a}`; }
function todayKey(){
  const d=new Date();
  const y=d.getFullYear();
  const m=String(d.getMonth()+1).padStart(2,'0');
  const da=String(d.getDate()).padStart(2,'0');
  return `${y}${m}${da}`;
}
function fmtDateJP_mmdd(d){
  const m=String(d.getMonth()+1).padStart(2,'0');
  const da=String(d.getDate()).padStart(2,'0');
  return `${m}/${da}`;
}

/* ===== 5×5グリッド準備 ===== */
const ROW_COUNT = 5;
const COL_COUNT = 5;

const orderIdx = [];
for(let r=4;r>=0;r--){
  for(let c=0;c<5;c++){
    orderIdx.push(r*5+c);
  }
}

function buildGrid(){
  const host = document.getElementById('grid25');
  if(!host) return;
  host.innerHTML = '';
  for(let row=ROW_COUNT; row>=1; row--){
    for(let col=0; col<COL_COUNT; col++){
      const d = document.createElement('div');
      d.className = 'cell';
      d.dataset.row = row;
      d.dataset.col = col;
      host.appendChild(d);
    }
  }
}
function resetGrid(){
  const host = document.getElementById('grid25');
  if(!host) return;
  host.querySelectorAll('.cell').forEach(c=> c.innerHTML='');
}
function getCell(row, col){
  const host = document.getElementById('grid25');
  if(!host) return null;
  const displayRowFromTop = ROW_COUNT - row;
  const index = displayRowFromTop * COL_COUNT + col;
  return host.children[index] || null;
}

/* ===== サウンド ===== */
let audioCtx=null;
function ensureAudio(){
  if(!audioCtx){
    const AC=window.AudioContext||window.webkitAudioContext;
    try{ audioCtx=new AC() }catch{}
  }
  if(audioCtx && audioCtx.state==='suspended') audioCtx.resume();
}
function playBeep(f=440,d=200,type='sine',g=0.06,delayMs=0){
  ensureAudio(); if(!audioCtx) return;
  const c=audioCtx, t0=c.currentTime+(delayMs||0)/1000;
  const o=c.createOscillator(), ga=c.createGain();
  o.type = type; o.frequency.value=f; ga.gain.value=g;
  o.connect(ga).connect(c.destination);
  o.start(t0); o.stop(t0+d/1000);
}
function soundCorrect(){
  playBeep(880,150,'sine',0.07);
  playBeep(1200,150,'sine',0.07,180);
}
function soundWrong(){
  playBeep(180,250,'square',0.06);
  playBeep(140,300,'square',0.06,300);
}

/* ===== TTS ===== */
function pickJapaneseVoice(){
  const vs = speechSynthesis.getVoices()||[];
  const pref=[/Kyoko/i,/Haruka/i,/Google.*日本語/i,/Microsoft.*Haruka/i,/Female/i,/女性/];
  for(const rx of pref){
    const v=vs.find(v=>rx.test(v.name||'')||rx.test(v.lang||''));
    if(v) return v;
  }
  const jp=vs.find(v=>/ja|日本語/i.test(v.lang||v.name));
  return jp || vs[0] || null;
}
async function prepareVoices(){
  if(state.jpVoice) return;
  let v = pickJapaneseVoice();
  if(!v){
    await new Promise(res=>{
      const h=()=>{ speechSynthesis.removeEventListener('voiceschanged',h); res(); };
      speechSynthesis.addEventListener('voiceschanged',h);
    });
    v = pickJapaneseVoice();
  }
  state.jpVoice = v || null;
}
async function speakJa(text, rate=1.1){
  try{
    await prepareVoices();
    const u=new SpeechSynthesisUtterance(text);
    if(state.jpVoice){
      u.voice=state.jpVoice;
      u.lang=state.jpVoice.lang||'ja-JP';
    }else{
      u.lang='ja-JP';
    }
    u.rate = rate;
    u.pitch=1.0;
    return await new Promise(r=>{
      u.onend=r;
      u.onerror=r;
      speechSynthesis.speak(u);
      setTimeout(r, 4000);
    });
  }catch{}
}
function warmupTTSOnce(){
  if(state.ttsWarmed) return;
  state.ttsWarmed = true;
  try{
    const u = new SpeechSynthesisUtterance(' ');
    u.lang = 'ja-JP';
    speechSynthesis.speak(u);
    speechSynthesis.cancel();
  }catch{}
}

/* ===== ストレージ ===== */
function loadSelLevel(){
  try{
    const raw=learningStorage.getItem(KEY_LEVEL);
    const n=raw?parseInt(raw,10):1;
    return (n>=1&&n<=MAX_LEVEL)?n:1;
  }catch{ return 1; }
}
function saveSelLevel(){ learningStorage.setItem(KEY_LEVEL, String(state.selLevel)); }

function keyForLevel(lv){ return KEY_LIST_PREFIX + String(lv); }
function loadList(lv){
  try{
    const raw=learningStorage.getItem(keyForLevel(lv));
    if(!raw) return DEFAULTS[lv].slice();
    const arr=JSON.parse(raw);
    return Array.isArray(arr)?arr:DEFAULTS[lv].slice();
  }catch{ return DEFAULTS[lv].slice(); }
}
function saveListLv(lv,arr){
  learningStorage.setItem(keyForLevel(lv), JSON.stringify(arr));
}

function loadWrong(){
  try{
    const raw=learningStorage.getItem(KEY_WRONG);
    const a=raw?JSON.parse(raw):[];
    return Array.isArray(a)?a:[];
  }catch{ return []; }
}
function saveWrong(){ learningStorage.setItem(KEY_WRONG, JSON.stringify(state.wrong||[])); }

function peekTodayCount(){
  const k=todayKey();
  let o=null;
  try{ o=JSON.parse(learningStorage.getItem(KEY_L13_TODAY)||'null') }catch{};
  if(!o||o.d!==k) return 0;
  return o.n;
}
function setTodayCount(n){
  const k=todayKey();
  const o={d:k,n:Math.max(0,n|0)};
  learningStorage.setItem(KEY_L13_TODAY, JSON.stringify(o));
}
function incTodayCount(){
  const n = peekTodayCount()+1;
  setTodayCount(n);
  return n;
}

function getStartFrom(){
  try{ return parseInt(learningStorage.getItem(KEY_STARTFROM)||'1',10) || 1 }catch{ return 1; }
}
function setStartFrom(n){
  try{ learningStorage.setItem(KEY_STARTFROM, String(n||1)); }catch{}
}
function getStage(){
  try{
    return parseInt(learningStorage.getItem(KEY_L13_STAGE)||'0',10) || 0;
  }catch{
    return 0;
  }
}
function setStage(n){
  try{
    if(n && n>0) learningStorage.setItem(KEY_L13_STAGE, String(n));
    else learningStorage.removeItem(KEY_L13_STAGE);
  }catch{}
}

function loadLogs(){
  try{
    const raw=learningStorage.getItem(KEY_LOGS);
    const a=raw?JSON.parse(raw):[];
    return Array.isArray(a)?a:[];
  }catch{ return []; }
}
function saveLogs(arr){
  try{ learningStorage.setItem(KEY_LOGS, JSON.stringify(arr||[])); }catch{}
}
function pushLog(entry){
  const arr=loadLogs();
  arr.unshift(entry);
  if(arr.length>300) arr.length=300;
  saveLogs(arr);
}

/* レベル別：マス表示 ON/OFF */
function loadLevelDotsOn(){
  try{
    const v = learningStorage.getItem(KEY_LEVEL_DOTS);
    if(v===null) return true;
    return v==='1';
  }catch{ return true; }
}
function saveLevelDotsOn(flag){
  try{ learningStorage.setItem(KEY_LEVEL_DOTS, flag?'1':'0'); }catch{}
}

/* チャレンジモード */
function loadChallengeMode(){
  try{
    const m = learningStorage.getItem(KEY_CH_MODE);
    return (m==='normal' || m==='super' || m==='special' || m==='strong') ? m : 'normal';
  }catch{
    return 'normal';
  }
}
function saveChallengeMode(m){
  try{ learningStorage.setItem(KEY_CH_MODE, m); }catch{}
}

/* SUPER 用ステージ */
function getSuperStage(){
  try{
    return parseInt(learningStorage.getItem(KEY_SUPER_STAGE)||'0',10) || 0;
  }catch{
    return 0;
  }
}
function setSuperStage(n){
  try{
    learningStorage.setItem(KEY_SUPER_STAGE, String(Math.max(0,n|0)));
  }catch{}
}

/* SPECIAL 設定 */
function loadSpecialPlan(){
  try{
    const raw = learningStorage.getItem(KEY_SPECIAL_PLAN);
    const a = raw ? JSON.parse(raw) : [];
    return Array.isArray(a)? a : [];
  }catch{
    return [];
  }
}
function saveSpecialPlan(plan){
  try{
    learningStorage.setItem(KEY_SPECIAL_PLAN, JSON.stringify(plan||[]));
  }catch{}
}
function getSpecialStage(){
  try{
    return parseInt(learningStorage.getItem(KEY_SPECIAL_STAGE)||'0',10) || 0;
  }catch{
    return 0;
  }
}
function setSpecialStage(n){
  try{
    learningStorage.setItem(KEY_SPECIAL_STAGE, String(Math.max(0,n|0)));
  }catch{}
}

/* STRONG 状態（phase & 消化済み canonical key） */
function loadStrongState(){
  try{
    const raw = learningStorage.getItem(KEY_STRONG_STATE);
    if(!raw) return { phase:0, done:{} };
    const obj = JSON.parse(raw);
    return {
      phase: obj && typeof obj.phase==='number' ? obj.phase : 0,
      done:  (obj && typeof obj.done==='object' && obj.done) ? obj.done : {}
    };
  }catch{
    return { phase:0, done:{} };
  }
}
function saveStrongState(st){
  try{
    learningStorage.setItem(KEY_STRONG_STATE, JSON.stringify(st||{phase:0,done:{}}));
  }catch{}
}

/* ★ v06: STRONG最小Lv */
function loadStrongMin(){
  try{
    const v = parseInt(learningStorage.getItem(KEY_STRONG_MIN)||'1',10);
    return clamp(v||1,1,12);
  }catch{
    return 1;
  }
}
function saveStrongMin(n){
  try{ learningStorage.setItem(KEY_STRONG_MIN, String(clamp(n||1,1,12))); }catch{}
}

/* ★ v06: STRONG回数 */
function getStrongRuns(){
  try{ return parseInt(learningStorage.getItem(KEY_STRONG_RUNS)||'0',10) || 0; }catch{ return 0; }
}
function setStrongRuns(n){
  try{ learningStorage.setItem(KEY_STRONG_RUNS, String(Math.max(0,n|0))); }catch{}
}

/* ===== デフォルト問題 ===== */
const DEFAULTS = {
  1:["1+1","1+2","1+3","1+4","2+1","2+2","2+3","3+1","3+2","4+1"],
  2:["1+5","2+5","3+5","4+5","5+1","5+2","5+3","5+4","5+5"],
  3:["6+1","6+2","6+3","6+4","7+1","7+2","7+3","8+1","8+2","9+1"],
  4:["1+6","1+7","1+8","1+9","2+6","2+7","2+8","3+6","3+7","4+6"],
  5:["2+4","3+3","3+4","4+2","4+3","4+4"],
  6:["5+6","5+7","5+8","5+9","6+5","7+5","8+5","9+5"],
  7:["1+10","2+10","3+10","10+1","10+2","10+3","10+4","10+5","10+6","10+7"],
  8:["4+10","5+10","6+10","7+10","8+10","9+10","10+8","10+9","10+10"],
  9:["2+9","3+8","3+9","4+7","4+8","4+9","7+4","8+3","8+4","9+2","9+3","9+4"],
  10:["6+6","6+7","6+8","6+9","7+6","7+7","7+8","7+9","8+6","8+7","9+6"],
  11:["8+8","8+9","9+7","9+8","9+9"],
  12:[LV12_RANDOM_MARK],
  13:[]
};

/* ===== リスト・向き ===== */
function sampleRandom100x10(){
  const all=[];
  for(let a=1;a<=10;a++){
    for(let b=1;b<=10;b++){
      all.push(`${a}+${b}`);
    }
  }
  shuffle(all);
  return all.slice(0,10);
}
function loadOrient(){
  try{ return JSON.parse(learningStorage.getItem(KEY_ORIENT)||'{}') }catch{ return {}; }
}
function saveOrient(o){
  learningStorage.setItem(KEY_ORIENT, JSON.stringify(o||{}));
}
function isLv12Random(list){
  return Array.isArray(list) && list.length===1 && list[0]===LV12_RANDOM_MARK;
}
function getList(lv){
  if(!state.lists[lv]) state.lists[lv]=loadList(lv);
  return state.lists[lv];
}
function makeSessionQuestions(raw){
  let base = raw.slice();
  if(isLv12Random(base)) base = sampleRandom100x10();
  const groups = new Map();
  base.forEach(s=>{
    const [a,b] = s.split('+').map(Number);
    groups.set(canonKey(a,b), true);
  });
  const omap = loadOrient();
  const out=[];
  groups.forEach((_,key)=>{
    const [x,y] = key.split('+').map(Number);
    const last = omap[key];
    const same = x===y;
    const choose = same
      ? {a:x,b:y,flag:'ab'}
      : (last==='ab'? {a:y,b:x,flag:'ba'} : {a:x,b:y,flag:'ab'});
    omap[key] = choose.flag;
    out.push({
      a: choose.a,
      b: choose.b,
      ans: choose.a+choose.b,
      txt: `${choose.a} + ${choose.b}`
    });
  });
  saveOrient(omap);
  shuffle(out);
  return out;
}

/* ===== ドット配置（元ロジック） ===== */
function isLevel5BasePattern(a, b){
  const s = Math.min(a,b), l = Math.max(a,b);
  return (
    (s===2 && l===4) ||
    (s===3 && l===3) ||
    (s===3 && l===4) ||
    (s===4 && l===4)
  );
}
function applyLevel5Pattern(rows, baseRow, va, vb, colorA, colorB){
  const pair = [
    {v:va, color:colorA},
    {v:vb, color:colorB}
  ].sort((p,q)=>p.v - q.v);
  const small = pair[0];
  const big   = pair[1];
  const r1 = baseRow;
  const r2 = baseRow + 1;
  if(!rows[r1]) rows[r1] = [];
  if(!rows[r2]) rows[r2] = [];
  if(small.v===2 && big.v===4){
    rows[r1].push(...Array(1).fill(small.color));
    rows[r1].push(...Array(4).fill(big.color));
    rows[r2].push(small.color);
  }else if(small.v===3 && big.v===3){
    rows[r1].push(...Array(2).fill(small.color));
    rows[r1].push(...Array(3).fill(big.color));
    rows[r2].push(small.color);
  }else if(small.v===3 && big.v===4){
    rows[r1].push(small.color);
    rows[r1].push(...Array(4).fill(big.color));
    rows[r2].push(...Array(2).fill(small.color));
  }else if(small.v===4 && big.v===4){
    rows[r1].push(small.color);
    rows[r1].push(...Array(4).fill(big.color));
    rows[r2].push(...Array(3).fill(small.color));
  }
}
function fillSimple(rows, baseRow, redCnt, blueCnt){
  let r = baseRow;
  let rc = redCnt;
  let bc = blueCnt;
  while(rc>0 || bc>0){
    if(r>ROW_COUNT) break;
    if(!rows[r]) rows[r]=[];
    const rowArr = rows[r];
    let cap = COL_COUNT - rowArr.length;
    if(cap<=0){ r++; continue; }
    if(rc>0){
      const take = Math.min(rc, cap);
      rowArr.push(...Array(take).fill('R'));
      rc -= take;
      cap -= take;
    }
    if(cap>0 && bc>0){
      const take = Math.min(bc, cap);
      rowArr.push(...Array(take).fill('B'));
      bc -= take;
    }
    r++;
  }
}
function buildRowsFor(a, b){
  const rows = {};
  let A = a;
  let B = b;

  if(A<=4 && B<=4 && isLevel5BasePattern(A,B)){
    applyLevel5Pattern(rows, 1, A, B, 'R','B');
    return rows;
  }

  if( (A===5 && B>=6 && B<=9) || (B===5 && A>=6 && A<=9) ){
    if(A===5){
      rows[1] = Array(5).fill('R');
      A = 0;
    }else{
      rows[1] = Array(5).fill('B');
      B = 0;
    }
    const extraRows = buildRowsForRest(A,B,2);
    for(const r in extraRows){
      const rr = Number(r);
      if(!rows[rr]) rows[rr]=[];
      rows[rr].push(...extraRows[rr]);
    }
    return rows;
  }
  const restRows = buildRowsForRest(A,B,1);
  return restRows;
}
function buildRowsForRest(a, b, baseRow){
  const rows = {};
  let A = a;
  let B = b;

  function placeTen(value, color){
    if(value !== 10) return 0;
    if((color === 'R' && B === 5) || (color === 'B' && A === 5)){
      let r1 = baseRow;
      if(!rows[r1]) rows[r1]=[];
      let r2 = r1+1;
      if(r2>ROW_COUNT) return 0;
      if(!rows[r2]) rows[r2]=[];
      rows[r1].push(...Array(5).fill(color));
      rows[r2].push(...Array(5).fill(color));
      const r3 = r2+1;
      if(r3<=ROW_COUNT){
        if(!rows[r3]) rows[r3]=[];
        const otherColor = (color === 'R') ? 'B' : 'R';
        rows[r3].push(...Array(5).fill(otherColor));
        if(color === 'R') B -= 5;
        else A -= 5;
      }
      return 10;
    }
    let r1 = baseRow;
    while(r1 <= ROW_COUNT && rows[r1] && rows[r1].length>0){
      r1++;
    }
    if(r1 > ROW_COUNT) return 0;
    let r2 = r1+1;
    if(r2>ROW_COUNT) return 0;
    if(!rows[r1]) rows[r1]=[];
    if(!rows[r2]) rows[r2]=[];
    rows[r1].push(...Array(5).fill(color));
    rows[r2].push(...Array(5).fill(color));
    return 10;
  }

  if(A===10){
    const used = placeTen(A,'R');
    A -= used;
  }
  if(B===10){
    const used = placeTen(B,'B');
    B -= used;
  }

  let rowBase = baseRow;
  for(let r=baseRow; r<=ROW_COUNT; r++){
    if(rows[r] && rows[r].length>0){
      rowBase = r + 1;
    }
  }
  if(rowBase > ROW_COUNT) rowBase = ROW_COUNT;

  const aHas5 = A>=5;
  const bHas5 = B>=5;

  if(aHas5 && bHas5){
    let aRem = A-5;
    let bRem = B-5;
    const r1 = rowBase;
    const r2 = rowBase+1;
    if(!rows[r1]) rows[r1]=[];
    if(!rows[r2]) rows[r2]=[];
    rows[r1].push(...Array(5).fill('R'));
    rows[r2].push(...Array(5).fill('B'));
    if(aRem>=0 && bRem>=0 && aRem<=4 && bRem<=4 && isLevel5BasePattern(aRem,bRem)){
      applyLevel5Pattern(rows, rowBase+2, aRem, bRem, 'R','B');
    }else{
      fillSimple(rows, rowBase+2, aRem, bRem);
    }
    return rows;
  }
  if(aHas5 || bHas5){
    const r1 = rowBase;
    if(!rows[r1]) rows[r1]=[];
    let aRem = A;
    let bRem = B;
    if(aHas5){
      rows[r1].push(...Array(5).fill('R'));
      aRem -= 5;
    }else{
      rows[r1].push(...Array(5).fill('B'));
      bRem -= 5;
    }
    const rrA = Math.max(aRem,0);
    const rrB = Math.max(bRem,0);
    if(rrA<=4 && rrB<=4 && isLevel5BasePattern(rrA,rrB)){
      applyLevel5Pattern(rows, rowBase+1, rrA, rrB, 'R','B');
    }else{
      fillSimple(rows, rowBase+1, rrA, rrB);
    }
    return rows;
  }
  fillSimple(rows, rowBase, A, B);
  return rows;
}

/* ===== ドット描画 ===== */
function animateDots(a,b,token,mode='both',groupGapMs=600){
  resetGrid();
  const host=document.getElementById('grid25');
  if(!host) return;

  if(mode==='none'){
    host.classList.add('nodots');
    return;
  }
  host.classList.remove('nodots');

  if(mode==='gridOnly'){
    resetGrid();
    host.classList.remove('nodots');
    return;
  }

  const rows = buildRowsFor(a,b);

  for(let row=1; row<=ROW_COUNT; row++){
    const arr = rows[row] || [];
    for(let col=0; col<arr.length && col<COL_COUNT; col++){
      const color = arr[col];
      const cell = getCell(row, col);
      if(!cell) continue;
      const dot = document.createElement('div');
      dot.className = (color==='R' ? 'dotR' : 'dotB') + ' dotAnim';
      dot.style.animationDelay = (color === 'B' ? groupGapMs : 0) + 'ms';
      cell.appendChild(dot);
    }
  }

  for(let row=1; row<=ROW_COUNT; row++){
    const arr = rows[row] || [];
    if(arr.length < 5) continue;
    const firstColor = arr[0];
    let allSame = true;
    for(let i=0;i<5;i++){
      if(arr[i] !== firstColor){ allSame=false; break; }
    }
    if(!allSame) continue;
    const baseCell = getCell(row, 0);
    if(!baseCell) continue;
    const rope = document.createElement('div');
    rope.className = 'rope-line ' + (firstColor === 'R' ? 'red' : 'blue') + ' dotAnim';
    rope.style.animationDelay = (firstColor === 'B' ? groupGapMs : 0) + 'ms';
    baseCell.appendChild(rope);
  }

  if(mode === 'timedBoth'){
    setTimeout(()=>{
      if(token===qToken) resetGrid();
    }, TIMED_BOTH_DURATION_MS);
  }
}

function flashRightDots(a,b,token,delayMs,durationMs){
  const host = document.getElementById('grid25');
  if(!host) return;
  host.classList.remove('nodots');
  const cells = host.querySelectorAll('.cell');
  let pos = 0;
  const advance = (n)=>{ pos += n; };

  setTimeout(()=>{
    if(token!==qToken) return;
    advance(a);
    for(let j=0;j<b;j++){
      const idx = orderIdx[pos++] ?? null;
      if(idx==null) break;
      const dot = document.createElement('div');
      dot.className = 'dotB dotAnim';
      dot.style.animationDelay = '0ms';
      cells[idx].appendChild(dot);
      setTimeout(()=>{
        if(token===qToken && dot.parentNode){
          dot.parentNode.removeChild(dot);
        }
      }, durationMs);
    }
  }, delayMs);
}

/* ===== 入力パッド ===== */
function onAnswerInputUpdated(){
  if(!state.current || state.justJudged) return;
  const ans = state.current.ans;
  const num = Number(state.input);
  if(state.input==='') return;
  if(!Number.isNaN(num) && num===ans){
    judgeIfReady(true);
    return;
  }
  const needDigits = String(ans).length;
  if(state.input.length >= needDigits){
    judgeIfReady(false);
  }
}
function buildMiniPad(){
  const host=document.getElementById('mini-pad');
  if(!host) return;
  host.innerHTML='';
  const keys=['1','2','3','4','5','6','7','8','9','0','⌫'];
  keys.forEach(k=>{
    const b=document.createElement('button');
    b.className='btn mini';
    b.textContent=k;
    b.onclick=()=>{
      if(k==='⌫'){
        state.input = state.input.slice(0,-1);
      }else{
        if(state.input.length>=2) state.input='';
        state.input += k;
      }
      document.getElementById('answerInline').textContent = state.input;
      onAnswerInputUpdated();
    };
    host.appendChild(b);
  });
}
window.addEventListener('keydown',(e)=>{
  if(!state.inGame || state.justJudged) return;
  const k=e.key;
  if(k>='0' && k<='9'){
    if(state.input.length>=2) state.input='';
    state.input += k;
    document.getElementById('answerInline').textContent = state.input;
    onAnswerInputUpdated();
  }else if(k==='Backspace'){
    state.input = state.input.slice(0,-1);
    document.getElementById('answerInline').textContent = state.input;
    onAnswerInputUpdated();
  }
},{passive:true});

/* ===== 出題＆読み上げ ===== */
function numJa(n){
  const map=[
    "れい","いち","に","さん","よん","ご","ろく","なな","はち","きゅう","じゅう",
    "じゅういち","じゅうに","じゅうさん","じゅうよん","じゅうご","じゅうろく","じゅうなな","じゅうはち","じゅうきゅう","にじゅう"
  ];
  return (n>=0&&n<=20)?map[n]:String(n);
}
async function presentWithTTS(q, token){
  const say = (t)=> speakJa(t, 1.12);
  const alive = ()=> token===state.ttsToken;
  try{
    if(!alive()) return; await say(numJa(q.a));
    if(!alive()) return; await say('たす');
    if(!alive()) return; await say(numJa(q.b));
    if(!alive()) return; await say('わ？');
  }catch{}
}

/* ===== 今日のチャレンジ：パターン ===== */
function planChallenge(baseLevel, attempt){
  let problemLv = baseLevel;
  let showMode  = 'both';
  let rightFlash = null;

  if (attempt===1){
    problemLv = baseLevel;
    showMode  = 'both';
  }else if (attempt===2){
    problemLv = baseLevel;
    showMode  = 'both';
  }else if (attempt===3 || attempt===4){
    problemLv = baseLevel;
    showMode  = 'timedBoth';
  }else if (attempt===5){
    problemLv = baseLevel;
    showMode  = 'gridOnly';
  }else if (attempt===6){
    problemLv = clamp(baseLevel-1,1,12);
    showMode  = 'both';
  }else if (attempt===7 || attempt===8){
    problemLv = clamp(baseLevel-1,1,12);
    showMode  = 'none';
  }else{
    const drop = attempt - 8;
    problemLv = clamp(baseLevel-1 - drop, 1, 12);
    showMode  = 'none';
  }

  const qs = makeSessionQuestions(getList(problemLv));
  return qs.map(q=>({
    ...q,
    showMode,
    rightFlash,
    problemLv
  }));
}
function inferProblemLevelForAttempt(baseLv, attempt){
  if (attempt<=5) return baseLv;
  if (attempt===6 || attempt===7 || attempt===8) return clamp(baseLv-1,1,12);
  const drop = attempt - 8;
  return clamp(baseLv-1 - drop, 1, 12);
}

/* ===== STRONG 用プール（v06: minLv〜maxLv） ===== */
function collectStrongPool(minLv, maxLv){
  const map = new Map();
  for(let lv=minLv; lv<=maxLv; lv++){
    const list = getList(lv);
    list.forEach(s=>{
      const [a,b] = s.split('+').map(Number);
      const key = canonKey(a,b);
      if(!map.has(key)){
        map.set(key, { a, b, lv });
      }
    });
  }
  return Array.from(map.entries()).map(([canon,info])=>({
    canon,
    a: info.a,
    b: info.b,
    lv: info.lv
  }));
}

/* ===== 進行 ===== */
let qToken = 0;

/* ===== 10円ゲット演出（10回クリア） =====
   v07: render() が最初に closeYenReward() を呼んでも落ちないよう
   初期化より前に定義しておく
*/
let rewardSparkleTimer = null;

function spawnDiamondSparkle(){
  const overlay = document.getElementById('yenReward');
  if(!overlay) return;

  const s = document.createElement('div');
  s.className = 'diamond-sparkle';

  const x = 5 + Math.random() * 90;
  const y = 5 + Math.random() * 90;
  s.style.left = x + '%';
  s.style.top  = y + '%';

  overlay.appendChild(s);
  s.addEventListener('animationend', () => s.remove());
}

function startRewardSparkles(){
  if(rewardSparkleTimer) return;
  for(let i=0;i<12;i++){
    setTimeout(spawnDiamondSparkle, i*90);
  }
  rewardSparkleTimer = setInterval(spawnDiamondSparkle, 220);
}

function stopRewardSparkles(){
  if(rewardSparkleTimer){
    clearInterval(rewardSparkleTimer);
    rewardSparkleTimer = null;
  }
  const overlay = document.getElementById('yenReward');
  if(overlay){
    overlay.querySelectorAll('.diamond-sparkle').forEach(el=>el.remove());
  }
}

function openYenReward(){
  const overlay = document.getElementById('yenReward');
  if(!overlay) return;
  overlay.classList.add('open');
  overlay.setAttribute('aria-hidden','false');
  startRewardSparkles();
}

function closeYenReward(){
  const overlay = document.getElementById('yenReward');
  if(!overlay) return;
  stopRewardSparkles();
  overlay.classList.remove('open');
  overlay.setAttribute('aria-hidden','true');
}
/* ===== 復習完了（花火）オーバーレイ（グローバル） ===== */
let reviewFireworkTimer = null;

function spawnReviewFirework(){
  const reviewOverlay = document.getElementById('reviewOverlay');
  if(!reviewOverlay) return;

  const fw = document.createElement('div');
  fw.className = 'review-firework';

  const x = 10 + Math.random() * 80;  // 10〜90%
  const y = 5  + Math.random() * 55;  // 5〜60%
  fw.style.left = x + '%';
  fw.style.top  = y + '%';

  const core = document.createElement('div');
  core.className = 'review-firework-core';
  fw.appendChild(core);

  const particles = 18;
  const baseHue = Math.floor(260 + Math.random()*80); // 青〜ピンク系
  const sizeClass = Math.random() < 0.5 ? 'small' : 'big';

  for(let i=0;i<particles;i++){
    const p = document.createElement('div');
    p.className = 'review-firework-particle ' + sizeClass;

    const angle = (360 / particles) * i;
    const hue = (baseHue + i*4) % 360;

    p.style.transform = 'rotate(' + angle + 'deg)';
    p.style.background = 'linear-gradient(to bottom, ' +
      'rgba(255,255,255,1) 0%, ' +
      'hsla(' + hue + ',100%,80%,1) 40%, ' +
      'hsla(' + hue + ',100%,50%,0) 100%)';

    fw.appendChild(p);
  }

  reviewOverlay.appendChild(fw);

  // ★ 要素自体には animation が無いので、確実に片付ける
  setTimeout(()=>{ fw.remove(); }, 1100);
}

function startReviewFireworks(){
  if(reviewFireworkTimer) return;
  for(let i=0;i<10;i++){
    setTimeout(spawnReviewFirework, i * 120);
  }
  reviewFireworkTimer = setInterval(spawnReviewFirework, 550);
}

function stopReviewFireworks(){
  if(reviewFireworkTimer){
    clearInterval(reviewFireworkTimer);
    reviewFireworkTimer = null;
  }
  const overlay = document.getElementById('reviewOverlay');
  if(overlay){
    overlay.querySelectorAll('.review-firework').forEach(el=>el.remove());
  }
}

function openReviewComplete(){
  const overlay = document.getElementById('reviewOverlay');
  if(!overlay) return;
  overlay.classList.add('open');
  overlay.setAttribute('aria-hidden','false');
  startReviewFireworks();
}

function closeReviewComplete(){
  const overlay = document.getElementById('reviewOverlay');
  if(!overlay) return;
  stopReviewFireworks();
  overlay.classList.remove('open');
  overlay.setAttribute('aria-hidden','true');
}


async function startFlow(kind){ // 'normal' | 'challenge'
  const now=Date.now();
  if(state.starting || state.inGame || now < state.startGuardUntil) return;
  if(!syncCanStart())return;
  state.starting=true;
  state.startGuardUntil=now+800;
  const originalAccount=syncAccount;
  if(syncAccount && !await syncNow(false)){
    state.starting=false;alert('メニューの「ログイン・同期」で同期を確認してください。');return;
  }
  if(originalAccount!==syncAccount){state.starting=false;return;}
  if(kind==='challenge'){state.selLevel=13;saveSelLevel();}
  else if(state.selLevel===13){state.selLevel=1;saveSelLevel();}

 
  
  // ★ CLEARオーバーレイが出ていたら閉じてからスタート
  const overlay = document.getElementById('clearOverlay');
  if (overlay) overlay.style.display = 'none';

  state.lastFlowKind = kind;

  const btnStart=document.getElementById('btn-start');
  const btnCh=document.getElementById('btn-challenge');
  const btnLv=document.getElementById('btn-start-level');
  if(kind==='normal' && btnLv) btnLv.setAttribute('disabled','');
  if(kind==='challenge' && btnStart) btnStart.setAttribute('disabled','');

  try{
    try{ speechSynthesis.cancel(); }catch{}
    state.inGame=false;

    navigate('#quiz');
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    if(originalAccount!==syncAccount || location.hash!=='#quiz'){state.starting=false;return;}

    buildGrid();
    resetGrid();
    buildMiniPad();
    document.getElementById('exprL').textContent='';
    document.getElementById('answerInline').textContent='';

    if(kind==='challenge'){
      const mode = state.challengeMode || 'normal';
      if(mode === 'super'){
        startQuizSuper();
      }else if(mode === 'special'){
        startQuizSpecial();
      }else if(mode === 'strong'){
        startQuizStrong();
      }else{
        startQuizChallenge();
      }
    }else{
      startQuiz();
    }

    setTimeout(()=>{ state.starting=false; }, 1200);
  } finally {
    if(btnStart) btnStart.removeAttribute('disabled');
    if(btnCh) btnCh.removeAttribute('disabled');
    if(btnLv) btnLv.removeAttribute('disabled');
  }
}

/* レベル別開始 */
function startQuiz(){
  try{ speechSynthesis.cancel(); }catch{}
  const list=getList(state.selLevel);
  const baseQs = makeSessionQuestions(list);
  const showMode = state.levelDotsOn ? 'both' : 'none';
  state.questions = baseQs.map(q=>({
    ...q,
    showMode,
    rightFlash:null,
    problemLv: state.selLevel
  }));
  state.idx=-1;
  state.wrongCnt=0;
  state.input='';
  state.current=null;
  state.times=[];
  state.qStart=0;
  state.inGame=true;
  state.sessionMeta=null;
  countdownRun(nextQuestion);
}

/* きょうのチャレンジ（通常） */
function startQuizChallenge(){
  try{ speechSynthesis.cancel(); }catch{}
  const baseLv = clamp(state.l13Base||12,1,12);
  const totalCount = peekTodayCount();
  const attemptRaw = totalCount + 1;
  const startFrom  = getStartFrom();

  let stage = getStage();
  if(!stage){
    stage = Math.max(startFrom, attemptRaw);
  }
  const attempt = stage;

  state.questions = planChallenge(baseLv, attempt);
  state.idx=-1;
  state.wrongCnt=0;
  state.input='';
  state.current=null;
  state.times=[];
  state.qStart=0;
  state.inGame=true;
  state.sessionMeta={
    isChallenge:true,
    mode:'normal',
    baseLv,
    attempt,
    problemLv: inferProblemLevelForAttempt(baseLv, attempt),
    startedAt: Date.now()
  };
  countdownRun(nextQuestion);
}

/* SUPERモード */
function startQuizSuper(){
  try{ speechSynthesis.cancel(); }catch{}
  const baseLv = clamp(state.l13Base||12,1,12);
  const stage = getSuperStage();
  const step  = baseLv>0 ? (stage % baseLv)+1 : 1;
  const problemLv = clamp(step,1,baseLv);

  const list = getList(problemLv);
  const baseQs = makeSessionQuestions(list);

  state.questions = baseQs.map(q=>({
    ...q,
    showMode:'none',
    rightFlash:null,
    problemLv
  }));
  state.idx=-1;
  state.wrongCnt=0;
  state.input='';
  state.current=null;
  state.times=[];
  state.qStart=0;
  state.inGame=true;
  state.sessionMeta={
    isChallenge:true,
    mode:'super',
    baseLv,
    stage,
    problemLv
  };
  countdownRun(nextQuestion);
}

/* SPECIAL モード */
function startQuizSpecial(){
  try{ speechSynthesis.cancel(); }catch{}
  const baseLv = clamp(state.l13Base||12,1,12);
  const plan = (state.specialPlan || []).filter(p=>p && p.lv);
  const active = plan.length ? plan : [{lv:baseLv, mask:'dots'}];
  const stage = getSpecialStage();
  const idx = stage % active.length;
  const conf = active[idx] || {lv:baseLv, mask:'dots'};

  const lv = clamp(conf.lv || baseLv,1,12);
  const list = getList(lv);
  const baseQs = makeSessionQuestions(list);

  const mask = conf.mask || 'dots';
  const showMode = (mask === 'dots') ? 'both' : 'none';

  state.questions = baseQs.map(q=>({
    ...q,
    showMode,
    rightFlash:null,
    problemLv:lv
  }));
  state.idx=-1;
  state.wrongCnt=0;
  state.input='';
  state.current=null;
  state.times=[];
  state.qStart=0;
  state.inGame=true;
  state.sessionMeta={
    isChallenge:true,
    mode:'special',
    baseLv,
    stage,
    problemLv: lv,
    mask: showMode
  };
  countdownRun(nextQuestion);
}

/* STRONG モード（v06: minLv〜baseLv） */
function startQuizStrong(){
  try{ speechSynthesis.cancel(); }catch{}

  const baseLv = clamp(state.l13Base||12,1,12);
  const minLv  = clamp(state.strongMin||1, 1, baseLv);

  const pool = collectStrongPool(minLv, baseLv);
  if(!pool.length){
    alert('STRONG用の問題がありません');
    startQuizChallenge();
    return;
  }

  let strongState = loadStrongState();
  const phase = strongState.phase || 0; // 0:ab, 1:ba

  const done = strongState.done || {};
  let candidates = pool.filter(p => !done[p.canon]);

  if(!candidates.length){
    strongState = { phase: (phase^1), done:{} };
    candidates = pool.slice();
  }

  shuffle(candidates);
  const pick = candidates.slice(0,6);

  pick.forEach(p => { strongState.done[p.canon] = true; });
  saveStrongState(strongState);

  const coreQs = pick.map(p=>{
    const [a0,b0] = p.canon.split('+').map(Number);
    let a=a0, b=b0;
    if(phase===1 && a0!==b0){
      a=b0; b=a0;
    }
    return {
      a,
      b,
      ans: a+b,
      txt: `${a} + ${b}`,
      showMode:'none',
      rightFlash:null,
      problemLv:p.lv
    };
  });

  const wrongQs=[];
  (state.wrong || []).slice(0,2).forEach(w=>{
    const [a,b] = (w.q||'0+0').split('+').map(Number);
    if(!a || !b) return;
    wrongQs.push({
      a,b,
      ans:a+b,
      txt:`${a} + ${b}`,
      showMode:'none',
      rightFlash:null,
      problemLv:null
    });
  });

  state.questions = wrongQs.concat(coreQs);
  state.idx=-1;
  state.wrongCnt=0;
  state.input='';
  state.current=null;
  state.times=[];
  state.qStart=0;
  state.inGame=true;
  state.sessionMeta={
    isChallenge:true,
    mode:'strong',
    baseLv,
    minLv,
    phase,
    problemLv:null
  };
  countdownRun(nextQuestion);
}

function stopQuiz(){
  try{ speechSynthesis.cancel(); }catch{}
  state.inGame=false;
  state.starting=false;
  navigate('#home');
}
window.stopQuiz = stopQuiz;

/* カウントダウン */
function countdownRun(cb){
  const el=document.getElementById('countdown');
  let i=0;
  const seq=["3","2","1","スタート！"];
  const tick=()=>{
    el.textContent=seq[i];
    playBeep(600,150,'sine',0.05);
    i++;
    if(i<seq.length) setTimeout(tick,420);
    else setTimeout(()=>{
      el.textContent='';
      cb&&cb();
    },140);
  };
  tick();
}

/* CLEAR タイム表示用：05秒03 */
function formatClearTime(avg){
  const totalCs = Math.round(avg*100);
  const s = Math.floor(totalCs/100);
  const cs = totalCs%100;
  return `${String(s).padStart(2,'0')}秒${String(cs).padStart(2,'0')}`;
}

/* 星数更新（0〜3） */
function setStarCount(count){
  const stars = document.querySelectorAll('.clear-star');
  stars.forEach((svg, i) => {
    const isFilled = i === 1
      ? (count>=2)
      : (i===0 ? count>=1 : count>=3);
    svg.classList.toggle('filled', isFilled);
    svg.classList.toggle('empty', !isFilled);
  });
}
/* ===== 復習完了（1周目完了）判定 ===== */
function shouldShowReviewComplete(meta){
  if(!meta || !meta.isChallenge) return false;

  // 今日のチャレンジ：問題Lvが1をクリアしたら（次が2周目に入る前）
  if(meta.mode === 'normal'){
    return (meta.problemLv === 1);
  }

  // SUPER：Max(=baseLv) をクリアしたら（次が1に戻る前）
  if(meta.mode === 'super'){
    return (meta.problemLv === meta.baseLv);
  }

  // STRONG：苦手対策モードが終わったら（=1セッション終了時）
  if(meta.mode === 'strong'){
    return true;
  }

  // SPECIAL：設定したレベルを全部やり切ったら（次が先頭に戻る前）
  if(meta.mode === 'special'){
    const baseLv = clamp(meta.baseLv || state.l13Base || 12, 1, 12);
    const plan = (state.specialPlan || []).filter(p=>p && p.lv);
    const active = plan.length ? plan : [{lv:baseLv, mask:'dots'}];
    const len = active.length || 1;
    if(len <= 1) return false;   // ★ 1件だけなら毎回出るのを抑止
    const idx = (meta.stage || 0) % len;
    return (idx === len - 1);
  }

  return false;
}

/* 次の問題 */
async function nextQuestion(){
  if(!state.inGame || location.hash!=='#quiz')return;
  resetGrid();
  state.justJudged=false;
  state.idx++;

  // 終了
  if(state.idx>=state.questions.length){
    const avg = state.times.length
      ? state.times.reduce((a,b)=>a+b,0)/state.times.length
      : 0;
    showPerformance(avg);

    const meta = state.sessionMeta || {};
const shouldShowReview = shouldShowReviewComplete(meta);
    // 10回ボーナス判定（モード別）
    const bonusVoice = async()=>{
      openYenReward();
      await speakJa('１０かい クリア！ １０えん ゲット！！', 1.05);
    };

    if(meta.mode === 'super'){
      const run = (meta.stage||0) + 1;
      setSuperStage((meta.stage||0)+1);
      const d = new Date();
      const starsTxt=document.getElementById('star-line').textContent;
      const stars=(starsTxt.match(/★/g)||[]).length;
      pushLog({
        dateStr: fmtDateJP_mmdd(d),
        ordinal: null,
        baseLv: meta.baseLv || null,
        problemLv: meta.problemLv || null,
        mask: 'なし',
        stars,
        avgTime: avg,
        wrongs: []
      });
      if(run % 10 === 0) (async()=>{ await bonusVoice(); })();

    }else if(meta.mode === 'special'){
      const run = (meta.stage||0) + 1;
      setSpecialStage((meta.stage||0)+1);
      const d = new Date();
      const starsTxt=document.getElementById('star-line').textContent;
      const stars=(starsTxt.match(/★/g)||[]).length;
      pushLog({
        dateStr: fmtDateJP_mmdd(d),
        ordinal: null,
        baseLv: meta.baseLv || null,
        problemLv: meta.problemLv || null,
        mask: modeLabelForLog(meta.mask || 'both', null),
        stars,
        avgTime: avg,
        wrongs: []
      });
      if(run % 10 === 0) (async()=>{ await bonusVoice(); })();

    }else if(meta.mode === 'strong'){
      const run = getStrongRuns() + 1;
      setStrongRuns(run);
      const d = new Date();
      const starsTxt=document.getElementById('star-line').textContent;
      const stars=(starsTxt.match(/★/g)||[]).length;
      pushLog({
        dateStr: fmtDateJP_mmdd(d),
        ordinal: null,
        baseLv: meta.baseLv || null,
        problemLv: null,
        mask: 'なし(STRONG)',
        stars,
        avgTime: avg,
        wrongs: []
      });
      if(run % 10 === 0) (async()=>{ await bonusVoice(); })();

    }else if(meta.isChallenge){
      // きょうのチャレンジ
      const ord = incTodayCount(); // 実施回数(1,2,3...)
const uiOrd = ord + (getStartFrom() - 1); // 表示回数(startFrom込み)

      const d   = new Date();
      const starsTxt=document.getElementById('star-line').textContent;
      const stars=(starsTxt.match(/★/g)||[]).length;

      pushLog({
        dateStr: fmtDateJP_mmdd(d),
        ordinal: ord,
        baseLv: meta.baseLv || state.l13Base,
        problemLv: meta.problemLv || state.l13Base,
        mask: modeLabelForLog(state.questions[0]?.showMode, state.questions[0]?.rightFlash),
        stars,
        avgTime: avg,
        wrongs: []
      });

      const att = meta.attempt||0;
      const isBonus = (uiOrd % 10 === 0);

      (async()=>{
        try{ speechSynthesis.cancel(); }catch{}
        if(att===2){
          await speakJa('むずかしいけど、あせらず！',1.05);
        }else if(att===4){
          await speakJa('つぎは、まるなし！',1.05);
        }else if(att===5){
          await speakJa('ここからは かんたんパート！',1.05);
        }
        if(isBonus){
          await bonusVoice();
        }
      })();

      const probLv = meta.problemLv || state.l13Base;
      let nextStage;
      if (probLv === 1){
        nextStage = 4;
      }else{
        nextStage = att + 1;
      }
      setStage(nextStage);
    }

      if(shouldShowReview) openReviewComplete(); // ★ 復習完了（花火版）
  state.inGame=false;
    navigate('#finish');
    return;
  }

  // 出題
  state.current = state.questions[state.idx];
  state.input   = '';
  document.getElementById('exprL').textContent = state.current.txt;
  document.getElementById('answerInline').textContent = '';

  const grid = document.getElementById('grid25');
  const useDots = state.current?.showMode !== 'none';
  grid.classList.toggle('nodots', !useDots);

  const a = state.current.a;
  const b = state.current.b;
  qToken++;
  const myToken = qToken;

  switch (state.current.showMode) {
    case 'both':
      animateDots(a,b,myToken,'both',600);
      break;
    case 'timedBoth':
      animateDots(a,b,myToken,'timedBoth',600);
      break;
    case 'left':
      animateDots(a,b,myToken,'left',600);
      if (state.current.rightFlash){
        const {delay, duration} = state.current.rightFlash;
        flashRightDots(a,b,myToken, delay, duration);
      }
      break;
    case 'gridOnly':
      animateDots(a,b,myToken,'gridOnly',600);
      break;
    case 'none':
    default:
      animateDots(a,b,myToken,'none',600);
      break;
  }

  state.qStart = performance.now();
  state.ttsToken++;
  presentWithTTS(state.current, state.ttsToken);
}

/* 判定 */
function judgeIfReady(isCorrect){
  if(!state.inGame || location.hash!=='#quiz' || !state.current || state.justJudged) return;
  state.justJudged = true;

  if(state.qStart){
    const dt = (performance.now()-state.qStart)/1000;
    if(isCorrect) state.times.push(dt);
  }

  if(isCorrect){
    soundCorrect();
    try{ speechSynthesis.cancel(); }catch{}
    setTimeout(nextQuestion, 120);
  }else{
    soundWrong();

    const correctAns = state.current.ans;
    const userAns = state.input === '' ? '（むかいとう）' : state.input;

    state.wrongCnt++;
    state.wrong.unshift({
      q: `${state.current.a}+${state.current.b}`,
      a: correctAns,
      ts: Date.now()
    });
    if(state.wrong.length>30) state.wrong.length=30;
    saveWrong();

    const wrongExpr = `${state.current.a}+${state.current.b}=${userAns}`;

    if(state.sessionMeta && state.sessionMeta.isChallenge){
      pushLog({
        dateStr: fmtDateJP_mmdd(new Date()),
        ordinal: peekTodayCount()+1,
        baseLv: state.sessionMeta.baseLv || state.l13Base,
        problemLv: state.sessionMeta.problemLv || state.l13Base,
        mask: modeLabelForLog(state.current.showMode, state.current.rightFlash),
        stars: 0,
        avgTime: null,
        wrongs: [wrongExpr]
      });
    }else{
      pushLog({
        dateStr: fmtDateJP_mmdd(new Date()),
        ordinal: null,
        baseLv: null,
        problemLv: state.selLevel,
        mask: modeLabelForLog(state.current.showMode, state.current.rightFlash),
        stars: 0,
        avgTime: null,
        wrongs: [wrongExpr]
      });
    }

    const judgedAccount=syncAccount;
    setTimeout(()=>{
      if(judgedAccount!==syncAccount || location.hash!=='#quiz')return;
      state.inGame=false;
      if(state.sessionMeta && state.sessionMeta.isChallenge){
        navigate('#home');
      }else{
        navigate('#levels');
      }
    }, 800);
  }
}

/* 成績 */
function showPerformance(avg){
  const avgEl=document.getElementById('avg-time');
  if(avgEl) avgEl.textContent = avg.toFixed(2);

  let s=0;
  if(avg<=STAR_THRESH.three)s=3;
  else if(avg<=STAR_THRESH.two)s=2;
  else if(avg<=STAR_THRESH.one)s=1;

  const line=document.getElementById('star-line');
  if(line) line.textContent='★'.repeat(s)+'☆'.repeat(3-s);

  const note=document.getElementById('challenge-note');
  if(note) note.textContent='';

  // CLEAR オーバーレイへ反映
  const clearTimeEl = document.getElementById('clearTime');
  if(clearTimeEl) clearTimeEl.textContent = formatClearTime(avg);
  setStarCount(s);

  // ★ v06: 何回目表示
  const roundEl = document.getElementById('clearRound');
  if(roundEl){
    const meta = state.sessionMeta || {};
    let roundTxt = '';
    if(meta.mode === 'super') roundTxt = `${(meta.stage||0)+1}かいめ`;
    else if(meta.mode === 'special') roundTxt = `${(meta.stage||0)+1}かいめ`;
    else if(meta.mode === 'strong') roundTxt = `${getStrongRuns()+1}かいめ`;
    else if(meta.isChallenge) roundTxt = `${peekTodayCount()+getStartFrom()}かいめ`;
    roundEl.textContent = roundTxt;
  }

  const overlay = document.getElementById('clearOverlay');
  if(overlay){
    overlay.style.display = 'flex';
  }

  (async()=>{
    try{ speechSynthesis.cancel(); }catch{}

    if(s===3){
      [
        {f:523,d:200,w:'square',g:0.14,delay:0},
        {f:659,d:200,w:'square',g:0.14,delay:60},
        {f:784,d:300,w:'square',g:0.14,delay:120},
        {f:1046,d:360,w:'triangle',g:0.16,delay:230}
      ].forEach(snd=>playBeep(snd.f,snd.d,snd.w,snd.g,snd.delay));
    }else{
      [
        {f:392,d:180,g:0.10,delay:0,w:'square'},
        {f:392,d:180,g:0.10,delay:160,w:'square'},
        {f:440,d:240,g:0.12,delay:340,w:'square'}
      ].forEach(snd=>playBeep(snd.f,snd.d,snd.w,snd.g,snd.delay));
    }

    const msgs = [
      "たいちゃん、てんさい！",
      "やったー！ だいせいこう！",
      "すっごい、しゅうちゅうりょく！",
      "がんばり、ちゃんぴおん！",
      "ひゃくてん、たいちゃん！",
      "やっぱり、すごいね！",
      "たしざんますたー！",
      "たいちゃんの、かち！",
      "できたね！ うれしいね！",
      "ほめほめ、めだるー！",
      "じしん、まんまん！ たいちゃん！",
      "たいちゃん、てんさいたいむ！",
      "かっこよすぎた〜！"
    ];
    const msg = msgs[Math.floor(Math.random()*msgs.length)];
    await speakJa(msg, 1.05);
  })();
}

/* ログ：マス表記用 */
function modeLabelForLog(mode, flash){
  if(mode==='both') return 'あり';
  if(mode==='timedBoth') return 'あり(すぐ消える)';
  if(mode==='left' && flash && flash.delay===0) return '左だけ+右チラ見(すぐ)';
  if(mode==='left' && flash) return '左だけ+右チラ見(あと)';
  if(mode==='gridOnly') return 'マスだけ';
  if(mode==='none') return 'なし';
  return '—';
}

/* ===== 画面遷移 ===== */
window.addEventListener('hashchange', ()=>{ render(); });

function render(){
  const page = location.hash || '#home';

  // ★ v06: 評価オーバーレイは #finish 以外では消す
  const overlay = document.getElementById('clearOverlay');
  if (overlay && page !== '#finish') overlay.style.display = 'none';

  // ★ v06: 10円ゲットも #finish 以外に移動したら閉じる
  if(page !== '#finish') closeYenReward();
if(page !== '#finish') closeReviewComplete();
  
  if(page !== '#quiz'){
    state.inGame = false;
    state.starting = false;
  }

  const isHome = (page === '#home');
  document.body.classList.toggle('is-home', isHome);

  const homeShell = document.getElementById('home-shell');
  const calcShell = document.getElementById('calc-shell');
  if(homeShell) homeShell.classList.toggle('hidden', !isHome);
  if(calcShell) calcShell.classList.toggle('hidden', isHome);

  const logo = document.querySelector('.logo-wrap');
  if (logo) logo.classList.toggle('hidden', !isHome);

  if(!isHome){
    ['levels','quiz','finish','wrong','edit','logs','sync'].forEach(id=>{
      const el = document.getElementById('page-'+id);
      if(el) el.classList.toggle('hidden', '#'+id !== page);
    });
  }

  if(page === '#home')   renderHome();
  if(page === '#levels') renderLevels();
  if(page === '#wrong')  renderWrong();
  if(page === '#edit')   renderEditor();
  if(page === '#logs')   renderLogs();
  if(page === '#sync')   syncUI();
}

/* ホームの表示更新 */
function renderHome(){
  const lvEl    = document.getElementById('home-lv');
  const nextEl  = document.getElementById('home-next');
  const countEl = document.getElementById('home-count');
  if(!lvEl || !nextEl || !countEl) return;

  const mode   = state.challengeMode || 'normal';
  const baseLv = state.l13Base;

  // ★ 表示フォーマット統一：LvX / LEVEL X / ます：XX
  const setHomeHeader = (lvText, levelText, masuText) => {
    lvEl.textContent = lvText;                 // 1行目 LvX
    nextEl.innerHTML = `LEVEL ${levelText}<br>ます：${masuText}`; // 右寄せはCSS(card-next)で
  };
  
  if(mode === 'super'){
    const stage = getSuperStage();
    const step  = baseLv>0 ? (stage % baseLv)+1 : 1;
 setHomeHeader('LvSUPER', `${step}`, 'なし');
  countEl.textContent = `${stage+1}かいめ`;
    return;
  }

  if(mode === 'special'){
    const plan = state.specialPlan || [];
    const active = plan.filter(p=>p && p.lv);
    const stage = getSpecialStage();
    const idx = active.length ? (stage % active.length) : 0;
    const conf = active[idx] || {lv:baseLv, mask:'dots'};
    const lv = conf.lv || baseLv;
    const maskLabel = conf.mask === 'none' ? 'なし' : 'あり';
setHomeHeader('LvSPECIAL', `${lv}`, maskLabel);
 countEl.textContent = `${stage+1}かいめ`;    return;
  }

  if(mode === 'strong'){
    const minLv = clamp(state.strongMin||1,1,baseLv);
  setHomeHeader('LvSTRONG', `${minLv}〜${baseLv}`, 'なし（にがて優先）');
 countEl.textContent = `${getStrongRuns()+1}かいめ`;
    return;
  }

  // 通常チャレンジ表示
  const n      = Math.max(getStartFrom(), peekTodayCount()+1);
  const problemLv = inferProblemLevelForAttempt(baseLv, n);

  let showMode;
  if (n === 1 || n === 2){
    showMode = 'both';
  }else if (n === 3 || n === 4){
    showMode = 'timedBoth';
  }else if (n === 5){
    showMode = 'gridOnly';
  }else if (n === 6){
    showMode = 'both';
  }else if (n === 7 || n === 8){
    showMode = 'none';
  }else{
    showMode = 'none';
  }
  const maskLabel = modeLabelForLog(showMode, null);

 setHomeHeader(`Lv${baseLv}`, `${problemLv}`, maskLabel);  countEl.textContent = `${n}かいめ`;
}

/* レベル別 */
function updateLevelDotsUI(){
  const pill  = document.getElementById('dots-pill');
  const label = document.getElementById('dots-label');
  if(!pill || !label) return;
  if(state.levelDotsOn){
    label.textContent = 'ON';
    pill.classList.remove('off');
  }else{
    label.textContent = 'OFF';
    pill.classList.add('off');
  }
}
function renderLevels(){
  // ★ v06: Lv13などが入っていたら、強制的にLv1へ
  if(!(state.selLevel>=1 && state.selLevel<=12)){
    state.selLevel = 1;
    if(!syncAccount||syncAccount.ready&&!syncAccount.conflict)saveSelLevel();
  }

  const grid=document.getElementById('level-grid');
  if(!grid) return;
  grid.innerHTML='';
  for(let lv=1;lv<=12;lv++){
    const b=document.createElement('button');
    b.className='level'+(lv===state.selLevel?' active':'');
    b.textContent=lv;
    b.title=`レベル${lv}`;
    b.onclick=()=>{
      state.selLevel=lv;
      saveSelLevel();
      renderLevels();
    };
    grid.appendChild(b);
  }
  updateLevelDotsUI();
}

/* にがて */
function renderWrong(){
  const ul=document.getElementById('wrong-list');
  if(!ul) return;
  ul.innerHTML='';
  const a=state.wrong||[];
  if(!a.length){
    ul.innerHTML='<li class="muted">（まだありません）</li>';
    return;
  }
  a.forEach(w=>{
    const d=new Date(w.ts);
    const t=`${fmtDateJP_mmdd(d)} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
    const li=document.createElement('li');
    li.textContent=`${w.q} = ${w.a} (${t})`;
    ul.appendChild(li);
  });
}
function clearWrong(){
  state.wrong=[];
  saveWrong();
  renderWrong();
}
window.clearWrong = clearWrong;

/* 記録 */
function renderLogs(){
  const tb=document.querySelector('#log-table tbody');
  if(!tb) return;
  tb.innerHTML='';
  const arr=loadLogs();
  if(!arr.length){
    const tr=document.createElement('tr');
    const td=document.createElement('td');
    td.colSpan=8;
    td.textContent='（まだ記録がありません）';
    tr.appendChild(td);
    tb.appendChild(tr);
    return;
  }
  arr.forEach(e=>{
    const tr=document.createElement('tr');
    const cells=[
      e.dateStr||'',
      e.ordinal? `${e.ordinal}回目` : '-',
      e.baseLv? `Lv${e.baseLv}` : '-',
      e.problemLv? `Lv${e.problemLv}` : '-',
      e.mask || '-',
      e.stars ?? '-',
      (e.avgTime!=null)? `${e.avgTime.toFixed(2)}s` : '-',
      (e.wrongs||[]).join(', ')
    ];
    cells.forEach(t=>{
      const td=document.createElement('td');
      td.textContent=t;
      tr.appendChild(td);
    });
    tb.appendChild(tr);
  });
}

/* 編集 */
function renderEditor(){
  const sel=document.getElementById('edit-level');
  if(!sel) return;
  sel.innerHTML='';
  for(let lv=1;lv<=MAX_LEVEL;lv++){
    const o=document.createElement('option');
    o.value=String(lv);
    o.textContent=(lv===13)
      ? 'きょうのちゃれんじ（設定）'
      : `レベル ${lv}`+(lv===12?'（100式ランダム）':'');
    if(lv===state.selLevel) o.selected=true;
    sel.appendChild(o);
  }
  sel.onchange=()=>{
    state.selLevel=parseInt(sel.value,10);
    saveSelLevel();
    loadEditorView();
  };

  const baseSel=document.getElementById('l13-base');
  if(baseSel){
    baseSel.innerHTML='';
    for(let lv=1;lv<=12;lv++){
      const o=document.createElement('option');
      o.value=String(lv);
      o.textContent=`レベル ${lv}`+(lv===12?'（100式ランダム）':'');
      if(lv===state.l13Base) o.selected=true;
      baseSel.appendChild(o);
    }
    baseSel.onchange=()=>{
      state.l13Base=parseInt(baseSel.value,10);
      learningStorage.setItem(KEY_L13_BASE, String(state.l13Base));
      renderHome();
    };
  }

  const modeSel = document.getElementById('challenge-mode');
  if(modeSel){
    modeSel.value = state.challengeMode || 'normal';
    modeSel.onchange = ()=>{
      state.challengeMode = modeSel.value;
      saveChallengeMode(state.challengeMode);
      renderHome();
    };
  }

  const startSel=document.getElementById('start-from');
  if(startSel){
    startSel.innerHTML='';
    const cur = getStartFrom();
    for(let i=1;i<=10;i++){
      const o=document.createElement('option');
      o.value=String(i);
      o.textContent=`${i}回目から`;
      if(i===cur) o.selected=true;
      startSel.appendChild(o);
    }
    startSel.onchange=()=>{
      setStartFrom(parseInt(startSel.value,10)||1);
      renderHome();
    };
  }

  // ★ v06: STRONG最小Lvセレクト
  const strongSel = document.getElementById('strong-min');
  if(strongSel){
    strongSel.innerHTML='';
    for(let lv=1; lv<=12; lv++){
      const o=document.createElement('option');
      o.value=String(lv);
      o.textContent=`Lv${lv}`;
      strongSel.appendChild(o);
    }
    strongSel.value = String(state.strongMin || 1);
    strongSel.onchange=()=>{
      state.strongMin = clamp(parseInt(strongSel.value,10)||1,1,12);
      saveStrongMin(state.strongMin);
      renderHome();
    };
  }

  loadEditorView();
  renderSpecialEditor();
}

function loadEditorView(){
  const ta=document.getElementById('editor');
  const count=document.getElementById('edit-count');
  if(!ta) return;

  if(state.selLevel===13){
    ta.value = `（「きょうのちゃれんじ」は基準レベル＋モードで決まります）\n現在の基準レベル：レベル${state.l13Base}\n今日の挑戦回数：${peekTodayCount()} 回\n開始回設定：${getStartFrom()}回目から\nモード：${state.challengeMode}`;
    ta.disabled=true;
    if(count) count.textContent='—';
  }else{
    ta.disabled=false;
    const list=getList(state.selLevel);
    ta.value = isLv12Random(list)
      ? '(レベル12：1+1〜10+10からランダム10問)\n※ 独自リストを入力して保存で上書き'
      : list.join('\n');
    if(count) count.textContent = isLv12Random(list)? '10' : String(list.length);
  }
}

/* SPECIAL 編集 UI */
function renderSpecialEditor(){
  const wrap = document.querySelector('.special-rows');
  if(!wrap) return;
  wrap.innerHTML='';
  const plan = state.specialPlan || [];

  for(let i=0;i<SPECIAL_MAX_ROUNDS;i++){
    const row = document.createElement('div');
    row.className = 'special-row';

    const label = document.createElement('span');
    label.className = 'special-row-label';
    label.textContent = `${i+1}回目`;

    const lvSel = document.createElement('select');
    lvSel.className = 'special-lv';
    const optBlank = document.createElement('option');
    optBlank.value = '';
    optBlank.textContent = '-';
    lvSel.appendChild(optBlank);
    for(let lv=1;lv<=12;lv++){
      const o=document.createElement('option');
      o.value=String(lv);
      o.textContent=`Lv${lv}`;
      lvSel.appendChild(o);
    }

    const maskSel = document.createElement('select');
    maskSel.className = 'special-mask';
    [
      {v:'dots', label:'マスあり'},
      {v:'none', label:'マスなし'}
    ].forEach(m=>{
      const o=document.createElement('option');
      o.value=m.v;
      o.textContent=m.label;
      maskSel.appendChild(o);
    });

    const conf = plan[i] || {};
    if(conf.lv) lvSel.value = String(conf.lv);
    if(conf.mask) maskSel.value = conf.mask;

    row.append(label, lvSel, maskSel);
    wrap.appendChild(row);
  }
}

function saveList(){
  if(state.selLevel===13){
    alert('「きょうのちゃれんじ」は問題リストを編集しません（基準レベルとモードを選んでください）。');
    return;
  }
  const ta=document.getElementById('editor');
  const lines=ta.value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  if(lines.length){
    state.lists[state.selLevel]=lines;
    saveListLv(state.selLevel,lines);
  }
  renderEditor();
}
window.saveList = saveList;

function resetToDefault(){
  if(state.selLevel===13) return;
  state.lists[state.selLevel] = DEFAULTS[state.selLevel].slice();
  saveListLv(state.selLevel, state.lists[state.selLevel]);
  loadEditorView();
}
window.resetToDefault = resetToDefault;

/* ===== 初期化 ===== */
function reloadLearningState(){
state.selLevel = loadSelLevel();
for(let lv=1;lv<=MAX_LEVEL;lv++){
  state.lists[lv] = loadList(lv);
}
state.wrong = loadWrong();
try{
  const base=learningStorage.getItem(KEY_L13_BASE);
  state.l13Base = base? clamp(parseInt(base,10)||12,1,12):12;
}catch{
  state.l13Base=12;
}
state.levelDotsOn = loadLevelDotsOn();
state.challengeMode = loadChallengeMode();
state.specialPlan = loadSpecialPlan();
state.strongMin = loadStrongMin();
}

reloadLearningState();
if(!location.hash) location.hash='#home';
render();
buildGrid();

/* ===== イベント紐付け ===== */

/* ホームの START（チャレンジ系） */
document.getElementById('btn-start')?.addEventListener(
  'click',
  () => {
    warmupTTSOnce();
    startFlow('challenge');
  },
  { passive: true }
);

/* レベル別画面の START ボタン */
document.getElementById('btn-start-level')?.addEventListener(
  'click',
  () => {
    warmupTTSOnce();
    startFlow('normal');
  },
  { passive: true }
);

/* もういっかいボタン（RESULT画面） */
document.getElementById('btn-restart')?.addEventListener(
  'click',
  () => {
    warmupTTSOnce();
    if(state.lastFlowKind === 'normal'){
      startFlow('normal');
    }else{
      startFlow('challenge');
    }
  },
  { passive: true }
);

/* CLEAR オーバーレイ内 START */
document.getElementById('restartBtn')?.addEventListener(
  'click',
  () => {
    const overlay = document.getElementById('clearOverlay');
    if(overlay) overlay.style.display = 'none';
    warmupTTSOnce();
    if(state.lastFlowKind === 'normal'){
      startFlow('normal');
    }else{
      startFlow('challenge');
    }
  },
  { passive: true }
);

/* レベル別：マス表示ON/OFFトグル */
document.getElementById('dots-pill')?.addEventListener(
  'click',
  () => {
    state.levelDotsOn = !state.levelDotsOn;
    saveLevelDotsOn(state.levelDotsOn);
    updateLevelDotsUI();
  },
  { passive: true }
);

/* 今日の回数リセットボタン */
document.getElementById('reset-count')?.addEventListener(
  'click',
  () => {
    setTodayCount(0);
    setStartFrom(1);
    setStage(0);
    setSuperStage(0);
    setSpecialStage(0);
    saveStrongState({phase:0,done:{}});
    setStrongRuns(0);
    renderHome();
  },
  { passive: true }
);

/* 記録コピペ */
document.getElementById('copy-logs')?.addEventListener(
  'click',
  () => {
    const arr = loadLogs();
    if (!arr.length) {
      alert('まだ記録がありません');
      return;
    }
    const lines = arr.map((e) => {
      const date = e.dateStr || '';
      const ord = e.ordinal ? `${e.ordinal}回目` : '-';
      const baseLv = e.baseLv ? `基準Lv${e.baseLv}` : '-';
      const probLv = e.problemLv ? `問題Lv${e.problemLv}` : '-';
      const mask = e.mask || '-';
      const stars = typeof e.stars === 'number' ? `★${e.stars}` : '★-';
      const avg = e.avgTime != null ? `${e.avgTime.toFixed(2)}s` : '-';
      const wrongs = (e.wrongs || []).length ? `誤: ${e.wrongs.join(', ')}` : '';
      return `${date} ${ord} ${baseLv} ${probLv} / マス:${mask} / ${stars} / 平均:${avg}${wrongs ? ' ' + wrongs : ''}`;
    });
    const text = lines.join('\n');

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => alert('コピーしました'))
        .catch(() => {
          const ta = document.createElement('textarea');
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
          alert('コピーしました');
        });
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      alert('コピーしました');
    }
  },
  { passive: true }
);

/* SPECIAL 保存ボタン */
document.getElementById('special-save')?.addEventListener(
  'click',
  () => {
    const rows = document.querySelectorAll('.special-row');
    const newPlan = [];
    rows.forEach((row,idx)=>{
      const lvSel = row.querySelector('.special-lv');
      const maskSel = row.querySelector('.special-mask');
      if(!lvSel || !maskSel) return;
      if(!lvSel.value) return;
      const lvVal = parseInt(lvSel.value,10);
      newPlan[idx] = {
        lv: clamp(lvVal,1,12),
        mask: (maskSel.value === 'none') ? 'none' : 'dots'
      };
    });
    state.specialPlan = newPlan;
    saveSpecialPlan(newPlan);
    alert('SPECIALモードを保存しました');
    renderHome();
  },
  { passive:true }
);

/* 10円ゲット OK / 背景タップで閉じる */
document.getElementById('rewardOkBtn')?.addEventListener(
  'click',
  () => closeYenReward(),
  { passive:true }
);
document.getElementById('yenReward')?.addEventListener(
  'click',
  (e) => {
    if (e.target && e.target.id === 'yenReward') closeYenReward();
  },
  { passive:true }
);
/* 復習完了 OK / 背景タップで閉じる */
document.getElementById('reviewOkBtn')?.addEventListener(
  'click',
  () => closeReviewComplete(),
  { passive:true }
);
document.getElementById('reviewOverlay')?.addEventListener(
  'click',
  (e) => {
    if (e.target && e.target.id === 'reviewOverlay') closeReviewComplete();
  },
  { passive:true }
);

/* ハンバーガーメニュー */
const hamburgerBtn = document.querySelector('.hamburger-btn');
const navMenu = document.getElementById('nav-menu');

if (hamburgerBtn && navMenu) {
  hamburgerBtn.addEventListener(
    'click',
    () => {
      const isOpen = navMenu.classList.toggle('open');
      navMenu.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
    },
    { passive: true }
  );
 navMenu.querySelectorAll('.overlay-item').forEach((btn) => {
  btn.addEventListener(
    'click',
    () => {
      const target = btn.dataset.target;
      if (target) {
        location.hash = target;
      }

      navMenu.classList.remove('open');
      navMenu.setAttribute('aria-hidden', 'true');
    },
    { passive: true }
  );
});
  navMenu.addEventListener(
    'click',
    (e) => {
      if (e.target === navMenu) {
        navMenu.classList.remove('open');
        navMenu.setAttribute('aria-hidden', 'true');
      }
    },
    { passive: true }
  );
}

syncInit();
