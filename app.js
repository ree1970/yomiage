
// ====== 状態 ======
let sentences = [];
let currentIndex = 0;
let speaking = false;
let currentFileKey = null;
let synth = window.speechSynthesis;
let voices = [];

// ====== ユーティリティ ======
function getFileKey(file) {
  return `${file.name}-${file.size}`;
}
function saveState() {
  if (!currentFileKey) return;
  const container = document.getElementById('textContainer');
  const state = {
    index: currentIndex,
    scrollTop: container.scrollTop,
    ts: Date.now(),
    textHash: sentences.length
  };
  localStorage.setItem(`state:${currentFileKey}`, JSON.stringify(state));
  notify('進捗を保存しました');
}
function loadState(key) {
  try {
    const raw = localStorage.getItem(`state:${key}`);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch { return null; }
}
function resetState() {
  if (currentFileKey) localStorage.removeItem(`state:${currentFileKey}`);
  currentIndex = 0;
  stopSpeak();
  clearHighlight();
  notify('状態をリセットしました');
}
function notify(msg){
  console.log(msg);
}

// スクロールして可視化
function scrollToCurrent() {
  const el = document.querySelector(`.sentence[data-idx="${currentIndex}"]`);
  if (el) el.scrollIntoView({ block: "center", behavior: "smooth" });
}

function clearHighlight() {
  document.querySelectorAll('.sentence.highlight').forEach(s => s.classList.remove('highlight'));
}

function highlightCurrent() {
  clearHighlight();
  const el = document.querySelector(`.sentence[data-idx="${currentIndex}"]`);
  if (el) el.classList.add('highlight');
}

// 日本語中心の分割（。！？、改行など）
function splitIntoSentences(text) {
  // 句点で基本的に区切るが、短すぎる断片は次と結合
  const rough = text
    .replace(/\r/g, '')
    .replace(/\n{2,}/g, '\n')
    .split(/(?<=[。！？\?！])|\n/g)
    .map(s => s.trim())
    .filter(Boolean);

  // 短文の結合
  const merged = [];
  for (let s of rough) {
    if (merged.length && s.length < 8) {
      merged[merged.length - 1] += s;
    } else {
      merged.push(s);
    }
  }
  return merged;
}

// ====== PDF -> テキスト抽出 ======
async function extractTextFromPDF(file) {
  const url = URL.createObjectURL(file);
  const pdf = await pdfjsLib.getDocument({ url }).promise;
  let all = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const strings = content.items.map(i => i.str);
    // ページ毎に空行を挟んで結合
    all.push(strings.join(' '));
  }
  URL.revokeObjectURL(url);
  return all.join('\n\n');
}

// 表示構築
function renderSentences(list) {
  const container = document.getElementById('textContainer');
  container.innerHTML = '';
  list.forEach((s, i) => {
    const span = document.createElement('span');
    span.textContent = s + ' ';
    span.className = 'sentence';
    span.dataset.idx = i;
    span.addEventListener('click', () => {
      currentIndex = i;
      highlightCurrent();
      scrollToCurrent();
    });
    container.appendChild(span);
  });
}

// ====== Speech Synthesis ======
function populateVoices() {
  voices = synth.getVoices();
  const sel = document.getElementById('voiceSelect');
  sel.innerHTML = '';
  // 日本語を優先
  const sorted = voices.sort((a,b)=>{
    const aj = a.lang.startsWith('ja') ? 0 : 1;
    const bj = b.lang.startsWith('ja') ? 0 : 1;
    return aj - bj || a.name.localeCompare(b.name);
  });
  sorted.forEach(v => {
    const opt = document.createElement('option');
    opt.value = v.name;
    opt.textContent = `${v.name} (${v.lang})`;
    sel.appendChild(opt);
  });
  // デフォルト：ja優先
  const firstJa = sorted.find(v=>v.lang.startsWith('ja'));
  if (firstJa) sel.value = firstJa.name;
}
if (speechSynthesis.onvoiceschanged !== undefined) {
  speechSynthesis.onvoiceschanged = populateVoices;
}
window.addEventListener('load', populateVoices);

function speakCurrent() {
  if (currentIndex >= sentences.length) {
    speaking = false;
    notify('最後まで読み上げました');
    return;
  }
  const text = sentences[currentIndex];
  const u = new SpeechSynthesisUtterance(text);
  const sel = document.getElementById('voiceSelect');
  const rate = parseFloat(document.getElementById('rateRange').value);
  const vol = parseFloat(document.getElementById('volRange').value);
  u.rate = rate;
  u.volume = vol;
  const chosen = voices.find(v => v.name === sel.value);
  if (chosen) u.voice = chosen;

  u.onstart = () => {
    highlightCurrent();
    scrollToCurrent();
  };
  u.onend = () => {
    currentIndex++;
    if (speaking) speakCurrent();
  };
  u.onerror = (e) => {
    console.error('TTS error', e);
    speaking = false;
  };
  synth.speak(u);
}

function startSpeak() {
  if (!sentences.length) {
    alert('先にPDFを読み込んでください。');
    return;
  }
  if (speaking) return;
  speaking = true;
  if (synth.paused) {
    synth.resume();
  } else {
    speakCurrent();
  }
}
function pauseSpeak() {
  if (synth.speaking && !synth.paused) synth.pause();
}
function resumeSpeak() {
  if (synth.paused) {
    synth.resume();
    speaking = true;
  } else if (!synth.speaking) {
    speaking = true;
    speakCurrent();
  }
}
function stopSpeak() {
  speaking = false;
  synth.cancel();
}

// ====== イベント配線 ======
document.getElementById('rateRange').addEventListener('input', (e)=>{
  document.getElementById('rateVal').textContent = e.target.value;
});
document.getElementById('volRange').addEventListener('input', (e)=>{
  document.getElementById('volVal').textContent = e.target.value;
});

document.getElementById('btnStart').addEventListener('click', startSpeak);
document.getElementById('btnPause').addEventListener('click', pauseSpeak);
document.getElementById('btnResume').addEventListener('click', resumeSpeak);
document.getElementById('btnStop').addEventListener('click', stopSpeak);
document.getElementById('btnSave').addEventListener('click', saveState);
document.getElementById('btnReset').addEventListener('click', resetState);

document.getElementById('fileInput').addEventListener('change', async (e)=>{
  const file = e.target.files?.[0];
  if (!file) return;
  currentFileKey = getFileKey(file);
  document.getElementById('fileInfo').textContent = `${file.name}（${(file.size/1024/1024).toFixed(2)}MB）`;
  stopSpeak();
  currentIndex = 0;

  // 抽出＆表示
  const rawText = await extractTextFromPDF(file);
  sentences = splitIntoSentences(rawText);
  renderSentences(sentences);

  // 既存の保存データがあれば復元
  const st = loadState(currentFileKey);
  if (st && st.textHash === sentences.length) {
    currentIndex = Math.min(st.index, sentences.length - 1);
    highlightCurrent();
    const container = document.getElementById('textContainer');
    container.scrollTop = st.scrollTop || 0;
  }
});

// 画面離脱時、自動保存（任意）
window.addEventListener('beforeunload', ()=>{
  saveState();
});
