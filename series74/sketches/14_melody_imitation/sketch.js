// ============================================
// 14 メロディをまねる 🔊 ─ キーボードで弾いたメロディを「前の 2 音 → 次の音」の回数の表で覚え、続きを弾く（音楽の行動クローニング）。
// 観測 = 直前の 2 音、行動 = 次の音。表を数えるだけの小さな方策。見たことのない 2 音のあとは「前の 1 音」だけの表に下がる（バックオフ）。
// はじめに 2 曲のお手本（この教材のために作った短い曲）が入っている。自分のメロディを足すと、続きの弾き方が変わる。
// A S D F G H J K 鍵盤（ド〜ド）/ Enter いま弾いたメロディをお手本にする / スペース 続きを弾かせる / Backspace 弾いたメロディを消す
// ↑↓ 温度（小さい = いちばん多い音ばかり）/ 1 2 お手本の曲を足す / C 表を空にする。まずクリック（音は小さめ）
// ============================================

const NOTE_KEYS = 'asdfghjk', NOTE_NAMES = ['ド', 'レ', 'ミ', 'ファ', 'ソ', 'ラ', 'シ', 'ド'], NOTE_MIDI = [60, 62, 64, 65, 67, 69, 71, 72];
const SONGS = [[0, 1, 2, 0, 2, 3, 4, 4, 3, 2, 1, 0, 1, 2, 1, 0, 4, 3, 2, 1, 0, 2, 4, 7, 7, 6, 5, 4, 2, 1, 0, 0],   // ★ お手本の曲（この教材で作ったもの）
               [4, 4, 5, 4, 2, 0, 2, 4, 5, 7, 5, 4, 2, 4, 2, 1, 0, 1, 2, 4, 2, 1, 0, 2, 4, 5, 4, 2, 1, 2, 1, 0]];
const NOTE_LEN = 14;                       // ★ 1 音の長さ（フレーム）
let counts3 = [], counts2 = [], nDemos14 = 0, played = [], robotNotes = [], playQueue = [], playTimer = 0, temp = 1, lastDist = null, flashKey = -1, flashT = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  clearTable(); learnMelody(SONGS[0]); learnMelody(SONGS[1]);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function clearTable() { counts3 = []; for (let i = 0; i < 64; i++) counts3.push(new Array(8).fill(0)); counts2 = []; for (let i = 0; i < 8; i++) counts2.push(new Array(8).fill(0)); nDemos14 = 0; }
// ★ 覚える：メロディの中の「2 音 → 次の音」と「1 音 → 次の音」を全部数える
function learnMelody(m) {
  if (m.length < 2) return;
  for (let t = 2; t < m.length; t++) counts3[m[t - 2] * 8 + m[t - 1]][m[t]]++;
  for (let t = 1; t < m.length; t++) counts2[m[t - 1]][m[t]]++;
  nDemos14++;
}
// ★ 方策：直前の 2 音 → 次の音の確率。見たことがなければ 1 音の表、それもなければ一様。温度 τ で p^(1/τ) にとがらせる
function nextDist(a, b, tau) {
  let c = a >= 0 && b >= 0 ? counts3[a * 8 + b] : null, src = '2 音の表';
  if (!c || sumOf(c) === 0) { c = b >= 0 ? counts2[b] : null; src = '1 音の表（バックオフ）'; }
  if (!c || sumOf(c) === 0) { c = new Array(8).fill(1); src = '一様（何も知らない）'; }
  let p = c.map((v) => (v > 0 ? Math.pow(v, 1 / Math.max(0.05, tau)) : 0)), s = sumOf(p);
  return { p: p.map((v) => v / s), src };
}
function sampleIdx(p) { let u = rnd(), c = 0; for (let i = 0; i < p.length; i++) { c += p[i]; if (u < c) return i; } return p.length - 1; }
function continueMelody(seq, n, tau) {     // 続きを n 音つくる
  let out = [], a = seq.length >= 2 ? seq[seq.length - 2] : -1, b = seq.length >= 1 ? seq[seq.length - 1] : -1;
  if (b < 0) { a = SONGS[0][0]; b = SONGS[0][1]; }
  for (let k = 0; k < n; k++) { let d = nextDist(a, b, tau), x = sampleIdx(d.p); out.push(x); a = b; b = x; }
  return out;
}
function playIdx(i) { startAudio(); if (audioCtx) playNote(midiHz(NOTE_MIDI[i]), audioCtx.currentTime + 0.01, 0.35, 'triangle', 0.5); flashKey = i; flashT = 10; }

function draw() {
  background(...BG);
  if (playQueue.length && --playTimer <= 0) { let x = playQueue.shift(); robotNotes.push(x); playIdx(x); playTimer = NOTE_LEN; }
  if (flashT > 0) flashT--;
  hudTitle('メロディをまねる：「前の 2 音 → 次の音」の表で続きを弾く', 'A S D F G H J K 鍵盤　Enter お手本にする　スペース 続きを弾かせる　Backspace 消す　↑↓ 温度 ' + fmtN(temp, 2) + '　1 2 お手本の曲を足す　C 表を空に　（まずクリック、音は小さめ）');
  // ---- 鍵盤
  let kw = Math.min(70, (width * 0.5) / 8), kx = 40, ky = 110;
  for (let i = 0; i < 8; i++) {
    noStroke(); fill(...(flashKey === i && flashT > 0 ? CHALK : [220, 220, 210])); rect(kx + i * kw, ky, kw - 4, 120, 0, 0, 6, 6);
    fill(...BG); textAlign(CENTER, CENTER); textSize(15); text(NOTE_NAMES[i], kx + i * kw + kw / 2 - 2, ky + 80); textSize(13); fill(90); text(NOTE_KEYS[i].toUpperCase(), kx + i * kw + kw / 2 - 2, ky + 104);
  }
  // ---- 譜面（ピアノロール）：人 = 黄、ロボット = 桃
  let ry = ky + 160, rh = 160, rw = width * 0.5, all = played.concat(robotNotes), cellW = Math.min(18, rw / Math.max(16, all.length + 1));
  noStroke(); fill(...PANEL); rect(kx, ry, rw, rh, 6);
  let start = Math.max(0, all.length - Math.floor(rw / cellW) + 1);
  for (let t = start; t < all.length; t++) { fill(...(t < played.length ? CHALK : PINK)); rect(kx + (t - start) * cellW + 2, ry + rh - 14 - all[t] * ((rh - 24) / 8), cellW - 3, 10, 2); }
  note('黄 = あなたが弾いた音（' + played.length + '）　桃 = ロボットが続けた音', kx, ry + rh + 22, INK, 13);
  // ---- いまの「次の音」の確率
  let src = robotNotes.length ? played.concat(robotNotes) : played, a = src.length >= 2 ? src[src.length - 2] : -1, b = src.length >= 1 ? src[src.length - 1] : -1;
  if (b < 0) { a = SONGS[0][0]; b = SONGS[0][1]; note('まだ何も弾いていない：スペースを押すと「' + NOTE_NAMES[a] + NOTE_NAMES[b] + '」のあとを続ける', kx + 12, ry + rh / 2, DIMC, 14); }
  lastDist = nextDist(a, b, temp);
  let by = ry + rh + 60, bh = Math.max(60, height - by - 60);
  note('いまの直前の 2 音（' + (a >= 0 ? NOTE_NAMES[a] : '−') + ', ' + (b >= 0 ? NOTE_NAMES[b] : '−') + '）のあと、次の音の確率 ─ ' + lastDist.src, kx, by, INK, 14);
  for (let i = 0; i < 8; i++) { let h = lastDist.p[i] * (bh - 30); noStroke(); fill(...SKY); rect(kx + i * kw, by + bh - h, kw - 8, h, 3); fill(...DIMC); textAlign(CENTER, TOP); textSize(12); text(NOTE_NAMES[i], kx + i * kw + kw / 2 - 4, by + bh + 4); }
  // ---- 右：2 音の表（どの組み合わせを何回見たか）
  let tx = kx + Math.max(8 * kw, rw) + 50, tw = width - tx - 30, c = Math.min(tw / 9, (height - 220) / 9);
  note('覚えた表：行 = 2 つ前、列 = 1 つ前の音（明るい = よく見た）。お手本 ' + nDemos14 + ' 曲', tx, ky - 6, INK, 13);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    let n = sumOf(counts3[i * 8 + j]), v = clampv(n / 6, 0, 1); noStroke(); fill(PANEL[0] + v * 160, PANEL[1] + v * 150, PANEL[2] + v * 60); rect(tx + c * (j + 1), ky + 10 + c * (i + 1), c - 2, c - 2, 2);
    if (i === a && j === b) { noFill(); stroke(...PINK); strokeWeight(2.5); rect(tx + c * (j + 1), ky + 10 + c * (i + 1), c - 2, c - 2, 2); }
    if (n > 0 && c > 26) { noStroke(); fill(...BG); textAlign(CENTER, CENTER); textSize(11); text(n, tx + c * (j + 1.5) - 1, ky + 10 + c * (i + 1.5) - 1); }
  }
  for (let i = 0; i < 8; i++) { noStroke(); fill(...DIMC); textAlign(CENTER, CENTER); textSize(11); text(NOTE_NAMES[i], tx + c / 2, ky + 10 + c * (i + 1.5)); text(NOTE_NAMES[i], tx + c * (i + 1.5), ky + 10 + c / 2); }
  note('桃の枠 = いまの直前の 2 音', tx, ky + 10 + c * 9 + 16, PINK, 13);
  drawSelfTest();
}

function mousePressed() { startAudio(); }
function keyPressed() {
  startAudio();
  let k = typeof key === 'string' ? NOTE_KEYS.indexOf(key.toLowerCase()) : -1;
  if (key.length === 1 && k >= 0) { if (robotNotes.length) { played = played.concat(robotNotes); robotNotes = []; } played.push(k); playIdx(k); if (played.length > 400) played.shift(); }
  if (key === 'Enter') { learnMelody(played); played = []; robotNotes = []; }
  if (key === 'Backspace') { played = []; robotNotes = []; playQueue = []; }
  if (key === ' ') { seedRng(7414 + frameCount); robotNotes = []; playQueue = continueMelody(played, 16, temp); playTimer = 1; }
  if (key === UP_ARROW) temp = Math.min(3, Math.round((temp + 0.25) * 100) / 100);
  if (key === DOWN_ARROW) temp = Math.max(0.25, Math.round((temp - 0.25) * 100) / 100);
  if (key === '1' || key === '2') learnMelody(SONGS[+key - 1]);
  if (key === 'c' || key === 'C') clearTable();
  return false;
}

// やってみよう
// 1. C で表を空にして、自分のメロディを 1 曲だけ教えよう。スペースで続けると、同じ曲をなぞる？（覚えただけ = 過学習）
// 2. 曲をいくつも教えると、まざった新しいメロディが出てくる。温度を下げる・上げるとどうなる？
// 3. 「前の 2 音」を「前の 3 音」にすると、もっとお手本に似る？ そのかわり何が困る？（表の数が 8³ = 512 → 8⁴）
// 4. 本物の音楽の生成は、表のかわりに大きなネットで「前の全部の音」を見る。ロボットの方策と何が同じ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7414);
  clearTable(); learnMelody(SONGS[0]); learnMelody(SONGS[1]);
  let tot = 0; for (let r of counts3) tot += sumOf(r);
  check('表の回数の合計 = 3 音の並びの数（' + tot + ' = ' + (SONGS[0].length - 2) + ' + ' + (SONGS[1].length - 2) + '）', tot === SONGS[0].length - 2 + SONGS[1].length - 2);
  let okRow = true; for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) for (let tau of [0.25, 1, 3]) if (!near(sumOf(nextDist(a, b, tau).p), 1, 1e-12)) okRow = false;
  check('どの 2 音のあとでも、次の音の確率の合計 = 1（温度 0.25・1・3、見たことのない組も）', okRow);
  check('見たことのない 2 音（シ, シ）→ 1 音の表へ下がる、何もなければ一様', nextDist(6, 6, 1).src.indexOf('1 音') === 0 && (clearTable(), near(nextDist(6, 6, 1).p[3], 1 / 8, 1e-12)));
  clearTable(); let mel = [0, 2, 4, 5, 7, 6, 3, 1]; learnMelody(mel);
  let gen = continueMelody([0, 2], 6, 0.25);
  check('1 曲だけ（どの 2 音も次が 1 つに決まる）なら、続きはお手本そのまま：' + gen.map((x) => NOTE_NAMES[x]).join(''), gen.join() === mel.slice(2).join());
  clearTable(); learnMelody(SONGS[0]); learnMelody(SONGS[1]);
  let many = continueMelody([4, 4], 200, 1);
  check('つくった 200 音は全部 8 つの鍵盤の中', many.every((x) => x >= 0 && x < 8 && Number.isInteger(x)));
  let ctx = -1; for (let i = 0; i < 64; i++) { let r = counts3[i].filter((v) => v > 0); if (r.length >= 2 && Math.max(...r) > Math.min(...r)) { ctx = i; break; } }   // 回数にちがいのある 2 音を探す
  let d1 = nextDist(Math.floor(ctx / 8), ctx % 8, 1).p, d0 = nextDist(Math.floor(ctx / 8), ctx % 8, 0.25).p;
  check('温度を下げると、いちばん多い音の確率が上がる（' + fmtN(Math.max(...d1), 2) + ' → ' + fmtN(Math.max(...d0), 2) + '）', ctx >= 0 && Math.max(...d0) > Math.max(...d1));
  clearTable();
  reportSelfTest();
}

// ==================================================
// ここから下は「模倣学習の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（黒板とチョーク：黄 = お手本（専門家）、桃 = まねした方策（学習したロボット））
const BG = [24, 36, 31];                // 背景（深い緑の黒板）
const INK = [238, 238, 228];            // 文字（チョークの白）
const CHALK = [246, 220, 110], PINK = [242, 140, 168], SKY = [128, 196, 232], LEAF = [150, 214, 134], ORNG = [240, 168, 96], LILAC = [184, 164, 236];
const DIMC = [150, 166, 158], PANEL = [34, 50, 44], LINEC = [72, 94, 84];
function clampv(v, a, b) { return v < a ? a : v > b ? b : v !== v ? a : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function wrapAng(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndInt(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
// ---- 音の道具（Web Audio）。全体の音量 MASTER は 0.2 以下
const MASTER = 0.12;                   // ★ 全体の音量（0.2 以下にしておく）
let audioCtx = null, masterOut = null;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    masterOut = audioCtx.createGain(); masterOut.gain.value = Math.min(0.2, MASTER); masterOut.connect(audioCtx.destination);
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
}
function playNote(freq, when, dur, wave, vol) {   // 1 音（やわらかく立ち上がって消える）
  if (!audioCtx) return;
  let o = audioCtx.createOscillator(), gn = audioCtx.createGain();
  o.type = wave || 'triangle'; o.frequency.setValueAtTime(freq, when);
  gn.gain.setValueAtTime(0.0001, when); gn.gain.exponentialRampToValueAtTime(clampv(vol === undefined ? 0.6 : vol, 0.001, 1), when + 0.02);
  gn.gain.exponentialRampToValueAtTime(0.001, when + dur);
  o.connect(gn); gn.connect(masterOut); o.start(when); o.stop(when + dur + 0.05);
}
function midiHz(mi) { return 440 * Math.pow(2, (mi - 69) / 12); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LEAF : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
