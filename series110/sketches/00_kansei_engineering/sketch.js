// ============================================
// 00 ことばから形へ（感性工学の一周）─ 「落ちついた」ランプがほしい。そのことばを、形・色・大きさの数にして、つくるほうへ使う。
//   ① ことばをえらぶ → ② 試作を見て評価してもらう → ③ 部品ごとの点数を計算する → ④ 648 通りから点数の高い候補をさがす → ⑤ 候補を評価してもらう → ③ にもどって直す
// 広島大学の長町三生らが 1970 年代はじめに始めた研究（はじめは「情緒工学」と呼ばれた）が、感性工学の出発点。ここでは、その考え方を小さなおもちゃで一周する。
// 1〜4 ことば　スペース 次の段階へ　← → 評価する人の数　A 自動　R 最初から　S 画像を保存
// ============================================

const NOISE0 = 1.0, FIRST = 24, PICK = 6;  // ★ 1 人の評価の誤差、最初に見せる数、1 周ごとに足す候補の数
const EXTRA = 0.55;                        // ★ 植えた「相性」：まるい × 木の三脚 は、足し算より少しよい（つつ形 × 木の三脚 は少し悪い）
let word0 = 0, crowd0 = 1, st0 = null, clock0 = 0, autoOn = true, seed0 = 5;
const CROWD = [3, 10, 40], STAGES = ['ことば', '評価する', '点数にする', '候補をさがす', '確かめる'];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart0(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart0() { word0 = 0; crowd0 = 1; seed0 = 5; clock0 = 0; autoOn = true; st0 = begin0(word0, seed0); }
function truth0(w, i) { let d = desOf(i); return sumParts(PLANT4[w], d) + (d[5] === 0 ? (d[0] === 0 ? EXTRA : d[0] === 2 ? -EXTRA : 0) : 0); }   // 植えた印象の点数
function begin0(w, seed) { rngPush(seed * 101 + w); let q = { w, seed, lap: 0, stage: 0, seen: shuffled(NDES).slice(0, FIRST), rate: [], pw: null, cand: [], hist: [], rs: 0 }; q.rs = rngState; rngPop(); return q; }
function askRate(q, ids, n) { rngPush(q.rs); ids.forEach((i) => q.rate.push([i, truth0(q.w, i) + (NOISE0 / Math.sqrt(n)) * randn()])); q.rs = rngState; rngPop(); }
function row0(d) { let r = [1]; d.forEach((v, k) => { for (let j = 1; j < ATTRS[k][1].length; j++) r.push(v === j ? 1 : 0); }); return r; }
function scoreParts(q) { let f = lsFit(q.rate.map(([i]) => row0(desOf(i))), q.rate.map((r) => r[1]), 0.3), p = 1; q.pw = ATTRS.map(([n, lv]) => { let r = [0]; for (let j = 1; j < lv.length; j++) r.push(f.b[p++]); let m = meanOf(r); return r.map((v) => v - m); }); }   // 部品の点数（数が少ないうちは、0 のほうへ少し縮める）
function findCand(q) { let known = new Set(q.rate.map((r) => r[0])), o = []; for (let i = 0; i < NDES; i++) if (!known.has(i)) o.push([i, sumParts(q.pw, desOf(i))]); o.sort((a, b) => b[1] - a[1] || a[0] - b[0]); q.cand = o.slice(0, PICK).map((v) => v[0]); }
function bestOf(q) { let b = q.rate[0]; for (let r of q.rate) if (r[1] > b[1]) b = r; return b; }
function advance0(q, n) {                  // 1 段階だけ進める
  q.stage = q.stage === 4 ? 2 : q.stage + 1;
  if (q.stage === 1) { askRate(q, q.seen, n); q.hist.push(bestOf(q)[0]); } if (q.stage === 2) scoreParts(q); if (q.stage === 3) findCand(q); if (q.stage === 4) { askRate(q, q.cand, n); q.lap++; q.hist.push(bestOf(q)[0]); }
}
function rankOf(w, i) { let v = truth0(w, i), n = 0; for (let k = 0; k < NDES; k++) if (truth0(w, k) > v + 1e-12) n++; return n + 1; }   // 648 個の中で何番目か（植えた答えで）

function draw() {
  hudTitle('ことばから形へ：「' + WORD4[st0.w] + '」ランプをつくる', '1〜4 ことば　スペース 次の段階へ　← → 評価する人の数（' + CROWD[crowd0] + ' 人）　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock0 += secStep(); if (autoOn && clock0 > (st0.stage === 1 ? 2.6 : 1.5)) { clock0 = 0; if (st0.lap >= 4 && st0.stage === 4) { word0 = (word0 + 1) % 4; st0 = begin0(word0, seed0); } else advance0(st0, CROWD[crowd0]); }
  drawRing(32, 100, width - 64); let y = 206, h = height - 256, w1 = Math.min(300, width * 0.24), w3 = Math.min(330, width * 0.27), wm = width - w1 - w3 - 128;
  drawBest(32, y, w1, h); drawShown(32 + w1 + 32, y, wm, h); drawScore0(width - 32 - w3, y, w3, h); footNote('評価は合成。部品の点数は、この教材で決めた模型（人・文化・場面によって変わる）'); drawSelfTest();
}
function drawRing(x, y, w) {
  let bw = (w - 4 * 34) / 5; STAGES.forEach((s, i) => { let bx = x + i * (bw + 34), on = st0.stage === i, c = drawingContext; if (on) { c.save(); c.shadowColor = cssRgb(GLOWC, 0.8); c.shadowBlur = 22; } noStroke(); fill(...(on ? GLOWC : BOARD)); rect(bx, y, bw, 40, 20); if (on) c.restore(); note('①②③④⑤'[i] + ' ' + s, bx + bw / 2, y + 26, on ? WALNUT : DIMC, 16, CENTER); if (i < 4) note('→', bx + bw + 17, y + 26, i === 1 || on ? INK : DIMC, 16, CENTER); });
  let x3 = x + 2 * (bw + 34) + bw / 2, x5 = x + 4 * (bw + 34) + bw / 2; noFill(); stroke(...(st0.stage === 4 ? GLOWC : RIMC)); strokeWeight(2); line(x5, y + 42, x5, y + 52); line(x5, y + 52, x3, y + 52); line(x3, y + 52, x3, y + 45); line(x3 - 5, y + 50, x3, y + 43); line(x3 + 5, y + 50, x3, y + 43); note(st0.lap + ' 周した', (x3 + x5) / 2, y + 68, DIMC, 13, CENTER);
}
function drawBest(x, y, w, h) {
  let has = st0.rate.length > 0, i = has ? bestOf(st0)[0] : st0.seen[0], hh = h - 122; wallBox(x, y, w, hh, y + hh - 60, () => { if (has) drawLamp(lampOfD(desOf(i)), x + w / 2, y + hh - 38, Math.min(w, hh * 0.72)); }); note(has ? 'いまのところ評価がいちばん高い' : 'まだ、どれがよいかわからない', x, y - 10, INK, 15);
  if (has) { note('評価 ' + fmtN(bestOf(st0)[1], 2), x, y + hh + 26, GLOWC, 18); note('（本当は 648 個中 ' + rankOf(st0.w, i) + ' 位）', x + w, y + hh + 26, CLAYC, 14, RIGHT); para(desName(desOf(i)), x, y + hh + 50, w, DIMC, 13); }
  st0.hist.forEach((q, k) => stampLamp(lampOfD(desOf(q)), x + 24 + k * 50, y + h + 6, 44, k === st0.hist.length - 1 ? 1 : 0.6, true));
}
function drawShown(x, y, w, h) {
  let late = st0.stage >= 3 || st0.lap > 0, ids = st0.stage === 3 || st0.stage === 4 ? st0.cand : st0.rate.length ? st0.rate.slice().sort((a, b) => b[1] - a[1]).slice(0, 24).map((r) => r[0]) : st0.seen, nc = ids.length > 6 ? 6 : 3, nr = Math.ceil(ids.length / nc), cw = w / nc, ch = h / nr, rate = new Map(st0.rate), fl = Math.floor(clampv(clock0 / 1.6, 0, 1) * ids.length + (st0.stage === 1 ? 0 : 99));
  note(st0.stage === 3 ? '点数の合計が高い、まだ見ていない 6 個' : st0.stage === 4 ? '候補 6 個を、もう一度評価してもらう' : st0.stage === 0 ? 'でたらめにえらんだ 24 個の試作' : '「' + WORD4[st0.w] + '」の評価（' + CROWD[crowd0] + ' 人の平均）' + (late ? '、高い順' : ''), x, y - 10, INK, 15);
  for (let r = 0; r < nr; r++) wallBox(x, y + r * ch, w, ch - 8, y + (r + 1) * ch - (nr > 2 ? 42 : 46), () => { for (let j = 0; j < nc && r * nc + j < ids.length; j++) stampLamp(lampOfD(desOf(ids[r * nc + j])), x + (j + 0.5) * cw, y + (r + 1) * ch - (nr > 2 ? 34 : 38), Math.min(cw * 1.1, ch * 0.66)); });
  ids.forEach((i, k) => { let v = st0.stage === 3 ? sumParts(st0.pw, desOf(i)) : rate.get(i), xx = x + ((k % nc) + 0.5) * cw, yy = y + (Math.floor(k / nc) + 1) * ch; if (v !== undefined && k <= fl) note((st0.stage === 3 ? '予測 ' : '') + fmtN(v, 2), xx, yy - 13, v > 0.5 ? GLOWC : INK, nr > 2 ? 13 : 16, CENTER); });
}
function drawScore0(x, y, w, h) {
  let nr = 18, st = Math.min(24, (h - 78) / (nr + 3)), yy = y, zx = x + 78 + (w - 78) / 2, U = (w - 90) / 2 / 1.0; note('部品の点数', x, y - 10, INK, 15); ATTRS.forEach(([n, lv], k) => { let hh = lv.length * st + 5; boardBox(x, yy, w, hh); stroke(...RIMC); line(zx, yy + 2, zx, yy + hh - 2); note(n, x + w - 6, yy + 13, DIMC, 11, RIGHT); lv.forEach((t, j) => { let cy = yy + 2 + (j + 0.5) * st; note(t, x + 74, cy + 5, INK, 12, RIGHT); if (st0.pw) { let v = clampv(st0.pw[k][j], -0.95, 0.95); barH(zx, cy - st * 0.28, v * U, st * 0.56, v > 0 ? GLOWC : MISTC); } stroke(...CLAYC); strokeWeight(2.5); let q = zx + PLANT4[st0.w][k][j] * U; line(q, cy - st * 0.36, q, cy + st * 0.36); }); yy += hh + 7; });
  note('■ 計算した点数', x, yy + 14, GLOWC, 13); note('┃ 植えた点数', x + 116, yy + 14, CLAYC, 13); para('植えた答えには「まるい × 三脚」の相性もあるので、足し算の点数だけではぴったり合わない', x, yy + 36, w, DIMC, 12);
}
function keyPressed() {
  if (key >= '1' && key <= '4') { word0 = +key - 1; st0 = begin0(word0, seed0); clock0 = 0; autoOn = false; }
  if (key === ' ') { if (st0.lap >= 6 && st0.stage === 4) st0 = begin0(word0, ++seed0); else advance0(st0, CROWD[crowd0]); autoOn = false; }
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { crowd0 = clampv(crowd0 + (key === RIGHT_ARROW ? 1 : -1), 0, 2); st0 = begin0(word0, seed0); autoOn = false; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock0 = 0; }
  if (key === 'r' || key === 'R') restart0();
  if (key === 's' || key === 'S') saveCanvas('kansei_engineering', 'png');
  return false;
}

// やってみよう
// 1. 1〜4 でことばを変えると、部品の点数と、できあがるランプはどう変わる？
// 2. 「落ちついた」と「新しい」で、反対向きの点数になる部品はどれ？
// 3. ← で評価する人を 3 人にすると、いちばんよいランプに何周でたどり着く？
// 4. ★ PLANT4（下の道具の中）を書きかえて、あなたのことばを 1 つ作ろう。それは「あなたの模型」です

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let run = (w, seed, n) => { let q = begin0(w, seed), r = []; for (let k = 0; k < 13; k++) { advance0(q, n); if (q.stage === 1 || q.stage === 4) r.push([rankOf(w, q.hist[q.hist.length - 1]), bestOf(q)[1], truth0(w, q.hist[q.hist.length - 1])]); } return { q, r }; }, first = [], last = [], mono = true, val = [];
  for (let w = 0; w < 4; w++) for (let s = 0; s < 5; s++) { let { r } = run(w, 30 + s, 10); first.push(r[0][2]); last.push(r[r.length - 1][2]); val.push(r.length); for (let k = 1; k < r.length; k++) if (r[k][1] < r[k - 1][1]) mono = false; }
  check('4 周まわすと、いちばんよいランプの本当の点数が上がる（平均 ' + fmtN(meanOf(first), 2) + ' → ' + fmtN(meanOf(last), 2) + '）', val.every((v) => v === 5) && meanOf(last) > meanOf(first) + 0.4); check('「いままででいちばん高い評価」は下がらない', mono);
  let tops = [0, 1, 2, 3].map((w) => { let m = -9; for (let i = 0; i < NDES; i++) m = Math.max(m, truth0(w, i)); return m; }), g = last.filter((v, i) => v > 0.85 * tops[Math.floor(i / 5)]).length; check('20 回中 ' + g + ' 回は、いちばんよい点数の 85 % をこえる（648 個のうち見たのは 48 個）', g >= 16);
  let q = begin0(0, 9), ids = []; for (let i = 0; i < NDES; i++) ids.push([i, sumParts(PLANT4[0], desOf(i))]); q.rate = ids; let f = lsFit(ids.map(([i]) => row0(desOf(i))), ids.map((r) => r[1])), pw = [], p = 1; ATTRS.forEach(([n, lv]) => { let r = [0]; for (let j = 1; j < lv.length; j++) r.push(f.b[p++]); let m = meanOf(r); pw.push(r.map((v) => v - m)); }); check('相性も誤差もなければ、全部見れば植えた部品の点数がそのまま戻る', pw.every((r, k) => r.every((v, j) => near(v, PLANT4[0][k][j], 1e-9))));
  check('植えた点数は、どのことば・どの項目でも合計 0', PLANT4.every((w) => w.length === 6 && w.every((r, k) => r.length === ATTRS[k][1].length && near(sumOf(r), 0, 1e-9))));
  let a = run(1, 33, 10), b = run(1, 33, 10), c = run(1, 34, 10); check('同じ種なら同じ結果、ちがう種ならちがう試作', a.q.hist.join() === b.q.hist.join() && a.q.seen.join() !== c.q.seen.join() && new Set(a.q.rate.map((r) => r[0])).size === 48);
  reportSelfTest();
}

// ==================================================
// ここから下は「ランプ工房の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（工房のランプ：くるみの木、電球のあかり、真ちゅう、夕方のしっくいの壁）
const WALNUT = [35, 26, 21], BOARD = [51, 39, 32], RIMC = [96, 76, 60];           // 背景・板（グラフの地）・けい線
const WALLC = [66, 75, 82], INK = [246, 236, 218], DIMC = [190, 172, 150];        // しっくいの壁・文字・うすい文字
const GLOWC = [255, 200, 116], BRASSC = [212, 166, 86], CLAYC = [226, 124, 88], SAGEC = [140, 192, 164], MISTC = [158, 190, 212], BADC = [255, 112, 100], OKC = [150, 210, 160];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function secStep() { return Math.min(0.05, (typeof deltaTime === 'number' ? deltaTime : 16) / 1000); }   // 1 コマの時間 [秒]（長すぎるときは 0.05 で切る）
function easeIO(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }          // なめらかな 0 → 1
function hudTitle(t, sub) {             // くるみ色の背景と、左上の見出し・操作の説明
  background(...WALNUT); textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textStyle(BOLD); textAlign(LEFT, BASELINE); text(t, 32, 42); textStyle(NORMAL);
  fill(...DIMC); textSize(14); textLeading(20); text(sub, 32, 68, width - 64);
}
function boardBox(x, y, w, h) { stroke(...RIMC); strokeWeight(1); fill(...BOARD); rect(x, y, w, h, 6); }       // グラフや表の下にしく板
function wallBox(x, y, w, h, fl, inside) {   // しっくいの壁と、木の棚（fl = 棚の面の高さ）。inside() で描いたものは、壁の外にはみ出さない
  let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgb(52,60,67)'); g.addColorStop(1, 'rgb(76,85,91)'); c.save(); c.fillStyle = g; c.beginPath(); c.roundRect(x, y, w, h, 6); c.fill(); c.clip();
  if (fl !== undefined) { let q = c.createLinearGradient(0, fl, 0, y + h); q.addColorStop(0, 'rgb(122,86,58)'); q.addColorStop(1, 'rgb(70,48,34)'); c.fillStyle = q; c.fillRect(x, fl, w, y + h - fl); c.fillStyle = 'rgba(255,220,170,0.25)'; c.fillRect(x, fl, w, 1.5); } if (inside) inside(); c.restore();
}
function note(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); }
let wrapped = {};
function para(s, x, y, w, col, sz) {    // 幅 w で折り返す文（句読点や数字の途中では折らない）。書いたあとの下の端を返す
  sz = sz || 14; noStroke(); fill(...(col || DIMC)); textSize(sz); textAlign(LEFT, BASELINE); let k = s + '|' + Math.round(w) + '|' + sz;
  if (!wrapped[k]) { let o = [], cur = '', cs = Array.from(s); if (Object.keys(wrapped).length > 300) wrapped = {}; cs.forEach((c) => { if (cur && textWidth(cur + c) > w && !'、。）」：…'.includes(c)) { let m = /[0-9.%−]/.test(c) ? cur.match(/[0-9.−]+$/) : /[「（]$/.test(cur) ? [cur.slice(-1)] : null, tail = m ? m[0] : ''; o.push(cur.slice(0, cur.length - tail.length)); cur = tail; } cur += c; }); o.push(cur); wrapped[k] = o; }
  wrapped[k].forEach((t, i) => text(t, x, y + i * sz * 1.45)); return y + wrapped[k].length * sz * 1.45;
}
function footNote(s) { note(s, 32, height - 16, DIMC, 13); }
function dashed(on) { drawingContext.setLineDash(on ? [5, 5] : []); }
function mixCol(a, b, t) { return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t); }
function cssRgb(q, a) { return 'rgba(' + Math.round(clampv(q[0], 0, 255)) + ',' + Math.round(clampv(q[1], 0, 255)) + ',' + Math.round(clampv(q[2], 0, 255)) + ',' + (a === undefined ? 1 : a) + ')'; }
function inBox(x, y, w, h) { return mouseX >= x && mouseX < x + w && mouseY >= y && mouseY < y + h; }
function barH(x, y, w, h, col) { noStroke(); fill(...col); rect(w < 0 ? x + w : x, y, Math.abs(w), h, 2); }   // 横の棒（マイナスなら左へのびる）
function frameSel(x, y, w, h, col, sw) { noFill(); stroke(...col); strokeWeight(sw || 2.5); rect(x, y, w, h, 6); }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ結果をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
function shuffled(n) { let a = []; for (let i = 0; i < n; i++) a.push(i); for (let i = n - 1; i > 0; i--) { let j = rndInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 連立 1 次方程式と最小二乗法
function solveLin(A, b) {              // A x = b（ピボットつきのガウスの消去法）。解けないときは null
  let n = b.length, m = A.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(m[i][c]) > Math.abs(m[p][c])) p = i;
    if (Math.abs(m[p][c]) < 1e-10) return null;
    [m[c], m[p]] = [m[p], m[c]];
    for (let i = c + 1; i < n; i++) { let f = m[i][c] / m[c][c]; if (f) for (let j = c; j <= n; j++) m[i][j] -= f * m[c][j]; }
  }
  let x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = m[i][n]; for (let j = i + 1; j < n; j++) s -= m[i][j] * x[j]; x[i] = s / m[i][i]; }
  return x;
}
function lsFit(X, y, ridge) {          // 最小二乗法：(XᵀX + ridge·I) b = Xᵀy。返すのは { b 係数, pred 予測, sse 残差の 2 乗和 }
  let p = X[0].length, A = [], c = new Array(p).fill(0);
  for (let i = 0; i < p; i++) { A.push(new Array(p).fill(0)); A[i][i] = ridge || 0; }
  for (let r = 0; r < X.length; r++) for (let i = 0; i < p; i++) { c[i] += X[r][i] * y[r]; for (let j = 0; j < p; j++) A[i][j] += X[r][i] * X[r][j]; }
  let b = solveLin(A, c); if (!b) return null;
  let pred = X.map((r) => { let s = 0; for (let i = 0; i < p; i++) s += r[i] * b[i]; return s; }), sse = 0; pred.forEach((v, i) => (sse += (y[i] - v) ** 2));
  return { b, pred, sse };
}
// ---- ランプの絵：1 個のランプは 9 つの数で決まる
//   wt・wb かさの上と下の半分の幅、bu ふくらみ、hs かさの高さ、ht 全体の高さ、col かさの色、wm 光のあたたかさ（0 白 〜 1 電球色）、lum 明るさ、st 台（0 三脚・1 真ちゅうの棒・2 石の台）
const SHADEC = [[240, 226, 196], [146, 180, 168], [196, 92, 58], [78, 70, 82]];  // かさの色：生成り・青磁・れんが・墨
function lampOfU(u) {                  // 0〜1 の 6 つの数（丸み・すその広がり・高さ・色の深さ・光のあたたかさ・明るさ）→ ランプ
  let v = u.map((q) => clampv(q, 0, 1)), k = v[3] * 3, i = Math.min(2, Math.floor(k)), ramp = [[242, 230, 204], [222, 178, 112], [184, 88, 58], [84, 44, 48]];
  return { wt: 0.27 - 0.17 * v[1], wb: 0.24 + 0.17 * v[1], bu: 0.17 * v[0] * (1 - 0.4 * v[1]), hs: 0.34, ht: 0.6 + 0.4 * v[2], col: mixCol(ramp[i], ramp[i + 1], k - i), wm: v[4], lum: 0.3 + 0.7 * v[5], st: 1 };
}
function lightCol(wm) { return mixCol([206, 224, 255], [255, 170, 84], clampv(wm, 0, 1)); }
function shadePath(c, p) {             // かさの輪かく：上の口 → 横（まっすぐな線 + ふくらみ）→ 下の口
  let t = -p.ht, b = -p.ht + p.hs, x1 = p.wt + (p.wb - p.wt) / 3 + 1.5 * p.bu, x2 = p.wt + ((p.wb - p.wt) * 2) / 3 + 1.25 * p.bu, y1 = t + p.hs / 3 - 0.42 * p.bu, y2 = t + (p.hs * 2) / 3 + 0.1 * p.bu;
  c.beginPath(); c.moveTo(-p.wt, t); c.bezierCurveTo(-x1, y1, -x2, y2, -p.wb, b); c.quadraticCurveTo(0, b + 0.06, p.wb, b); c.bezierCurveTo(x2, y2, x1, y1, p.wt, t); c.quadraticCurveTo(0, t - 0.03, -p.wt, t); c.closePath();
}
function paintLamp(c, p, noGlow) {     // 台の下のまん中が (0, 0)、大きさ 1 の絵。c は 2D の描画コンテキスト
  let L = lightCol(p.wm), t = -p.ht, b = -p.ht + p.hs, mid = (t + b) / 2, g; c.lineCap = 'round'; c.lineJoin = 'round';
  if (!noGlow) {                       // 壁に広がるあかりと、棚に落ちるあかり
    c.save(); c.globalCompositeOperation = 'lighter'; g = c.createRadialGradient(0, mid, 0.05, 0, mid, 0.78); g.addColorStop(0, cssRgb(L, 0.5 * p.lum)); g.addColorStop(0.35, cssRgb(L, 0.2 * p.lum)); g.addColorStop(1, cssRgb(L, 0)); c.fillStyle = g; c.fillRect(-0.8, mid - 0.8, 1.6, Math.min(1.6, -mid + 0.8)); 
    c.translate(0, 0.015); c.scale(1, 0.13); g = c.createRadialGradient(0, 0, 0.02, 0, 0, 0.6); g.addColorStop(0, cssRgb(L, 0.55 * p.lum)); g.addColorStop(1, cssRgb(L, 0)); c.fillStyle = g; c.fillRect(-0.62, -0.62, 1.24, 1.24); c.restore();
  }
  let metal = (w) => { let q = c.createLinearGradient(-w, 0, w, 0); q.addColorStop(0, 'rgb(104,72,34)'); q.addColorStop(0.35, 'rgb(248,216,150)'); q.addColorStop(0.6, 'rgb(196,146,72)'); q.addColorStop(1, 'rgb(92,62,30)'); return q; };
  if (p.st === 0) {                    // 木の三脚
    for (let [x, q] of [[0, 'rgb(84,54,34)'], [-0.19, 'rgb(150,102,64)'], [0.19, 'rgb(122,80,50)']]) { c.strokeStyle = q; c.lineWidth = 0.034; c.beginPath(); c.moveTo(x * 0.1, b + 0.02); c.lineTo(x, x ? 0.005 : -0.03); c.stroke(); }
  } else if (p.st === 1) {             // 真ちゅうの棒と丸い台
    c.fillStyle = metal(0.018); c.fillRect(-0.013, b - 0.04, 0.026, -b + 0.03); c.fillStyle = metal(0.16); c.beginPath(); c.ellipse(0, 0, 0.155, 0.03, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,240,205,0.35)'; c.beginPath(); c.ellipse(-0.02, -0.008, 0.12, 0.016, 0, 0, 7); c.fill();
  } else {                             // 丸い石の台
    c.fillStyle = metal(0.016); c.fillRect(-0.012, b - 0.04, 0.024, 0.1); let th = Math.min(-0.03, b + 0.045); g = c.createLinearGradient(-0.12, 0, 0.13, 0); g.addColorStop(0, 'rgb(98,104,108)'); g.addColorStop(0.35, 'rgb(206,208,204)'); g.addColorStop(1, 'rgb(84,88,94)'); c.fillStyle = g; c.beginPath(); c.moveTo(-0.045, th); c.quadraticCurveTo(-0.17, th * 0.45, -0.1, 0.012); c.quadraticCurveTo(0, 0.034, 0.1, 0.012); c.quadraticCurveTo(0.17, th * 0.45, 0.045, th); c.closePath(); c.fill();
  }
  c.fillStyle = cssRgb(mixCol(L, [255, 255, 255], 0.5), 0.35 + 0.65 * p.lum); c.beginPath(); c.ellipse(0, b, p.wb * 0.97, 0.036, 0, 0, 7); c.fill();       // かさの下の口
  let lit = [0, 1, 2].map((i) => clampv((p.col[i] * (0.42 + 0.5 * p.lum) * (0.55 + 0.45 * (L[i] / 255))) + 26 * p.lum, 0, 255)), hot = mixCol(lit, L, 0.62 * p.lum), dk = mixCol(lit, [24, 16, 14], 0.42), wm = Math.max(p.wt, p.wb) + p.bu;
  shadePath(c, p); g = c.createLinearGradient(-wm, 0, wm, 0); g.addColorStop(0, cssRgb(dk)); g.addColorStop(0.28, cssRgb(lit)); g.addColorStop(0.5, cssRgb(hot)); g.addColorStop(0.74, cssRgb(lit)); g.addColorStop(1, cssRgb(dk)); c.fillStyle = g; c.fill();
  g = c.createRadialGradient(0, mid + 0.05, 0.01, 0, mid + 0.05, 0.26); g.addColorStop(0, cssRgb(mixCol(L, [255, 255, 240], 0.55), 0.62 * p.lum)); g.addColorStop(1, cssRgb(L, 0)); c.fillStyle = g; c.fill();
  c.strokeStyle = cssRgb(mixCol(lit, [255, 244, 220], 0.35), 0.85); c.lineWidth = 0.009; c.stroke();
}
function drawLamp(p, x, y, s, noGlow, al) { let c = drawingContext; c.save(); c.translate(x, y); c.scale(s, s); if (al !== undefined) c.globalAlpha = al; paintLamp(c, p, noGlow); c.restore(); }   // その場で描く（大きいランプ・動くランプ用）
let lampCache = new Map();             // 小さいランプは 1 度描いた絵を使い回す（たくさん並べても軽い）
function stampLamp(p, x, y, s, al, noGlow) {
  let k = [p.wt, p.wb, p.bu, p.hs, p.ht, p.wm, p.lum].map((v) => Math.round(v * 250)).join() + '|' + p.col.map(Math.round).join() + p.st + (noGlow ? 'n' : '') + Math.round(s), q = lampCache.get(k), d = Math.min(2, pixelDensity());
  if (!q) { if (lampCache.size > 900) lampCache.clear(); q = document.createElement('canvas'); q.width = Math.ceil(1.6 * s * d); q.height = Math.ceil(1.72 * s * d); let c = q.getContext('2d'); c.scale(s * d, s * d); c.translate(0.8, 1.6); paintLamp(c, p, noGlow); lampCache.set(k, q); }
  let c = drawingContext; c.save(); if (al !== undefined) c.globalAlpha = al; c.drawImage(q, x - 0.8 * s, y - 1.6 * s, 1.6 * s, 1.72 * s); c.restore();
}
// ---- デザインの部品表：6 つの項目 × 2〜4 種類 = 648 通り。デザイン d = [形, 高さ, 色, 光, 明るさ, 台] の番号の列
const ATTRS = [['かさの形', ['まるい', 'すそ広がり', 'つつ形']], ['高さ', ['低い', '中くらい', '高い']], ['かさの色', ['生成り', '青磁', 'れんが', '墨']], ['光の色', ['電球色', 'あいだ', '白い光']], ['明るさ', ['ほの暗い', '明るい']], ['台', ['木の三脚', '真ちゅう', '石']]];
const NDES = ATTRS.reduce((s, a) => s * a[1].length, 1);
function desOf(i) { let d = new Array(ATTRS.length); for (let k = ATTRS.length - 1; k >= 0; k--) { let n = ATTRS[k][1].length; d[k] = i % n; i = Math.floor(i / n); } return d; }   // 番号 0〜647 → 部品（けたごとに何進法かがちがう数）
function idxOf(d) { return d.reduce((s, v, k) => s * ATTRS[k][1].length + v, 0); }
function lampOfD(d) {
  let f = [[0.15, 0.31, 0.12], [0.11, 0.4, 0], [0.26, 0.26, 0]][d[0]];
  return { wt: f[0], wb: f[1], bu: f[2], hs: 0.35, ht: [0.62, 0.8, 1][d[1]], col: SHADEC[d[2]], wm: [1, 0.5, 0][d[3]], lum: [0.42, 0.95][d[4]], st: d[5] };
}
function desName(d) { return d.map((v, k) => ATTRS[k][1][v]).join('・'); }
// ---- 植えた答え：ことばごとの、部品の点数（この教材で決めた模型。人についての事実ではない）。項目ごとの合計は 0
const WORD4 = ['落ちついた', '高級な', '親しみやすい', '新しい'];
const PLANT4 = [
  [[0.45, -0.1, -0.35], [0.4, 0, -0.4], [0.35, 0.15, -0.6, 0.1], [0.6, 0, -0.6], [0.5, -0.5], [0.3, -0.3, 0]],
  [[-0.35, 0.05, 0.3], [-0.5, 0.05, 0.45], [-0.25, 0, -0.2, 0.45], [0.25, 0.05, -0.3], [0.3, -0.3], [-0.55, 0.35, 0.2]],
  [[0.5, 0, -0.5], [0.35, 0.1, -0.45], [0.3, -0.05, 0.25, -0.5], [0.45, 0.05, -0.5], [-0.2, 0.2], [0.45, -0.2, -0.25]],
  [[-0.3, -0.25, 0.55], [-0.2, 0, 0.2], [-0.35, 0.4, -0.25, 0.2], [-0.5, 0.05, 0.45], [-0.25, 0.25], [-0.35, 0.1, 0.25]]];   // ★
function sumParts(pw, d) { let s = 0; for (let k = 0; k < d.length; k++) s += pw[k][d[k]]; return s; }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine(), width - 32, height - 16, selfTestResults.every((r) => r.ok) ? OKC : BADC, 14, RIGHT); }
