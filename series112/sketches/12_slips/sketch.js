// ============================================
// 12 うっかりとかんちがい ─ まちがいは、人の不注意だけでなく、画面と手順の作り方で増えたり減ったりする。券売機で 3 つの場面をためす。
// 1 後始末：目的（券）がすんだあとに残る手順は、忘れやすい。先にカードを返せば、忘れようがない。
// 2 似たボタン：見分ける手がかりの差 δ が小さいほど、押しちがえる。押しちがいの割合 = Φ(−δ)。
// 3 確認画面：何も起きない確認が続くと、読まなくなる。読む割合 = r + (1 − r)·ρ^(これまでの回数)。
// どの確率も、この教材で決めた模型。利用者は合成。本物の機械の事故の割合ではない。
// 1〜3 場面　← → 場面の強さ　N 別の人たち　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（製図台：白い紙、黒鉛、朱、うすい水色）
const KAMI = [249, 248, 242];            // 背景（製図用紙）
const INK = [46, 51, 59];                // 文字（黒鉛）
const SHU = [217, 72, 41], MIZU = [160, 212, 225], AOI = [34, 116, 146], KIN = [198, 150, 58], NAMARI = [138, 145, 152], OKC = [30, 118, 88], BADC = [182, 28, 46];
const DIMC = [94, 101, 110], PANEL = [255, 255, 252], LINEC = [205, 217, 222];

const CROWD12 = 400;                       // 合成の利用者（確認画面では、1 人が使う回数）
const KEEP12 = 0.05, FADE12 = 0.93;        // ★ 慣れきっても読む割合 r と、1 回ごとの減り方 ρ
const CASE12 = [
  { name: '後始末を忘れる', knob: 'いそがしさ', word: 'カードの取り忘れ', v: ['券 → カードの順', 'カード → 券の順', '券のあと音で知らせる'], memo: '同じ人、同じ手順の数でも、順番を変えるだけで取り忘れが消える。知らせる音は、効くが 0 にはならない。' },
  { name: '似たボタンを押しちがえる', knob: 'ボタンの似ている度合い', word: '押しちがい', v: ['色も形も同じ', '色を変える', '色を変えて、はなす'], memo: '「買う」と「やめる」を、色だけでなく、形・ことば・場所でも分ける。色が見分けにくい人にも、手がかりが残る。' },
  { name: '確認画面を読まなくなる', knob: 'あぶない操作の割合', word: '止められなかったまちがい', v: ['毎回きく', 'あぶない時だけきく', 'きかずに「もどす」'], memo: '毎回きくと、慣れて読まずに「はい」を押す。あぶない時だけにするか、あとから「もどす」ができるほうが、よく守れる。' }];
let mode12, level12, seed12, clock12, sim12, demo12;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart12(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart12() { mode12 = 0; level12 = [0.5, 0.5, 0.5]; seed12 = 1; demo12 = 0; renew12(); }
function danger12(u) { return 0.02 + 0.16 * u; }                        // あぶない操作の割合
function chance12(m, v, u) {               // 場面 1・2 の、1 回ごとのまちがいの確率
  if (m === 0) { let p = 0.02 + 0.3 * u; return [p, 0, p * 0.3][v]; } let d = [2.4 - 2.0 * u, 2.8 - 1.4 * u, 3.4 - 1.2 * u][v]; return phiCdf(-d);
}
function runs12(m, v, u, seed, n) {        // 合成の n 回：0 = 無事、1 = まちがい、2 = あぶなかったが止まった
  rngPush(1212 + seed * 17 + m * 5 + v); let a = [], bored = 0; for (let i = 0; i < n; i++) { if (m < 2) { a.push(rnd() < chance12(m, v, u) ? 1 : 0); continue; } let bad = rnd() < danger12(u), z = rnd(), read = KEEP12 + (1 - KEEP12) * Math.pow(FADE12, bored); if (v === 2) read = 0.9; a.push(bad ? (z < read ? 2 : 1) : 0); if (!bad && v === 0) bored++; } rngPop(); return a;   // 「もどす」は、気づけば（0.9）直せる
}
function expect12(m, v, u, n) {            // まちがいの数の期待値（式）
  if (m < 2) return n * chance12(m, v, u); let q = danger12(u); if (v === 1) return 0; if (v === 2) return n * q * 0.1; let s = 0, w = 1, g = q + (1 - q) * FADE12; for (let k = 0; k < n; k++) { s += q * (1 - KEEP12) * (1 - w); w *= g; } return s;
}
function renew12() { sim12 = [0, 1, 2].map((v) => runs12(mode12, v, level12[mode12], seed12, CROWD12)); clock12 = 0; }

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; clock12 += dt; if (autoOn && clock12 > 13) { demo12++; mode12 = demo12 % 3; seed12++; renew12(); } let n = Math.min(CROWD12, Math.floor(clock12 * clock12 * 3.2 + clock12 * 2)), C = CASE12[mode12];
  kamiBg(); hudTitle('うっかりとかんちがい', '1〜3 場面　← → 場面の強さ　N 別の人たち　A 自動　R はじめから　S 画像を保存'); say(mode12 + 1 + ' ' + C.name, 40, 112, SHU, 20); say(C.knob + '：' + (mode12 === 2 ? fmtN(danger12(level12[2]) * 100, 0) + ' %' : fmtN(level12[mode12], 1)) + '　　合成の ' + CROWD12 + ' 回のうち ' + n + ' 回目', width - 40, 112, INK, 15, RIGHT);
  let w = (width - 80 - 40) / 3, y = 128, h = height - y - 112; for (let v = 0; v < 3; v++) lane12(v, 40 + v * (w + 20), y, w, h, n); panelBox(40, height - 98, width - 80, 58); sayBox(C.memo, 58, height - 74, width - 116, INK, 14); autoBadge(); drawSelfTest();
}
function lane12(v, x, y, w, h, n) {
  let a = sim12[v], C = CASE12[mode12], bad = 0, sv = 0; for (let i = 0; i < n; i++) { if (a[i] === 1) bad++; if (a[i] === 2) sv++; } panelBox(x, y, w, h); say(C.v[v], x + 16, y + 26, INK, 17); let mh = h * 0.5, i0 = Math.min(CROWD12 - 1, Math.floor(clock12 / 1.7) * 7 % CROWD12), u = (clock12 % 1.7) / 1.7; machine12(v, x + 14, y + 38, w - 28, mh, u, a[i0], i0);
  let gy = y + mh + 54, cols = 32, d = Math.min((w - 30) / cols, (h - mh - 116) / 13); for (let i = 0; i < CROWD12; i++) { noStroke(); fill(...(i >= n ? [232, 237, 239] : a[i] === 1 ? SHU : a[i] === 2 ? OKC : MIZU)); rect(x + 16 + (i % cols) * d, gy + Math.floor(i / cols) * d, d - 2, d - 2, 2); }
  let ty = y + h - 44, ex = expect12(mode12, v, level12[mode12], CROWD12); say(C.word, x + 16, ty, DIMC, 13); say(bad + ' 回', x + w - 16, ty + 2, bad ? SHU : OKC, 24, RIGHT); say('計算では、' + CROWD12 + ' 回で ' + fmtN(ex, 1) + ' 回', x + 16, ty + 26, INK, 13); if (mode12 === 2) say('止めた ' + sv, x + w - 16, ty + 26, OKC, 13, RIGHT);
}
function person12(x, y, s, col) { noStroke(); fill(46, 51, 59, 26); ellipse(x, y + 2, s * 0.6, s * 0.1); stroke(...INK); strokeWeight(1.5); fill(...col); beginShape(); vertex(x - s * 0.2, y); vertex(x - s * 0.16, y - s * 0.55); vertex(x + s * 0.16, y - s * 0.55); vertex(x + s * 0.2, y); endShape(CLOSE); fill(...PANEL); ellipse(x, y - s * 0.72, s * 0.34, s * 0.36); }
function card12(x, y) { stroke(...INK); strokeWeight(1.2); fill(...KIN); rect(x - 17, y - 11, 34, 22, 3); noStroke(); fill(...INK); rect(x - 17, y - 5, 34, 5); }
function machine12(v, x, y, w, h, u, r, i0) {   // 券売機の絵。u = 1 人ぶんの時間 0〜1、r = その人の結果
  let mx = x + w * 0.08, mw = w * 0.5, base = y + h * 0.95; stroke(...INK); strokeWeight(1.6); fill(214, 232, 238); rect(mx, y + h * 0.06, mw, h * 0.89, 10); fill(...PANEL); rect(mx + mw * 0.08, y + h * 0.12, mw * 0.84, h * 0.44, 6); let sx = mx + mw * 0.5, sy = y + h * 0.34, col = [AOI, KIN, NAMARI, OKC][i0 % 4], out = u > 0.82 ? (u - 0.82) / 0.18 : 0, px = x + w * 0.76 + out * w * 0.16;
  if (mode12 === 0) {
    let cs = [mx + mw * 0.28, y + h * 0.68], ts = [mx + mw * 0.72, y + h * 0.68], cardOut = v === 1 ? 0.4 : 0.62, ticket = v === 1 ? 0.68 : 0.4, ok = r === 0; for (let q of [cs, ts]) { stroke(...INK); strokeWeight(1.4); fill(...INK); rect(q[0] - 22, q[1] - 3, 44, 7, 2); } say('カード', cs[0], cs[1] + 42, DIMC, 12, CENTER); say('券', ts[0], ts[1] + 42, DIMC, 12, CENTER); let msg = u < 0.4 ? '行き先を選ぶ' : u < 0.62 ? (v === 1 ? 'カードをお取りください' : '券をお取りください') : v === 1 ? '券をお取りください' : v === 2 ? 'ピピッ カード！' : 'カードをお取りください'; say(msg, sx, sy + 5, u >= 0.62 && v === 2 ? SHU : INK, 13, CENTER);
    let take = (t) => clampv((u - t - 0.08) / 0.12, 0, 1), hx = px - 22, hy = base - h * 0.32; if (u > ticket) { let k = take(ticket); stroke(...INK); strokeWeight(1.2); fill(255, 236, 226); rect(ts[0] + (hx - ts[0]) * k - 13, ts[1] + 4 + (hy - ts[1]) * k, 26, 16, 2); } if (u > cardOut) { let k = ok ? take(cardOut) : 0; card12(cs[0] + (hx - cs[0]) * k, cs[1] + 14 + (hy - cs[1] - 14) * k); if (!ok && u > 0.82) say('忘れた！', cs[0], cs[1] - 12, SHU, 15, CENTER); }
  } else if (mode12 === 1) {
    let bw = mw * 0.33, gap = v === 2 ? mw * 0.1 : 6, c1 = v ? [250, 200, 180] : [224, 236, 240], c2 = [224, 236, 240], by = sy - 16, x1 = sx - gap / 2 - bw, x2 = sx + gap / 2, y2 = v === 2 ? by + h * 0.12 : by; say('買いますか？', sx, by - 12, INK, 13, CENTER); stroke(...INK); strokeWeight(1.3); fill(...c1); rect(x1, by, bw, 32, v ? 16 : 5); fill(...c2); rect(x2, y2, bw, 32, 5); say('買う', x1 + bw / 2, by + 21, INK, 14, CENTER); say('やめる', x2 + bw / 2, y2 + 21, INK, 14, CENTER); let k = minJerk(clampv(u / 0.5, 0, 1)), gx = r ? x2 + bw * 0.4 : x1 + bw * 0.5, gy = (r ? y2 : by) + 30, hx = px - 20 + (gx - px + 20) * k * (1 - out), hy = base - h * 0.32 + (gy - base + h * 0.32) * k * (1 - out); stroke(...col); strokeWeight(7); line(px - 8, base - h * 0.32, hx, hy); if (u > 0.5) say(r ? 'あっ、「やめる」を押した' : '買えた', sx, y + h * 0.76, r ? SHU : OKC, 14, CENTER);
  } else {
    let bad = r > 0, ask = v === 0 || (v === 1 && bad); say(bad ? '全部を消す' : '1 枚を印刷', sx, sy - h * 0.12, bad ? SHU : INK, 14, CENTER); if (ask && u > 0.2 && u < 0.7) { stroke(...INK); strokeWeight(1.4); fill(255, 250, 226); rect(sx - mw * 0.37, sy - 16, mw * 0.74, 46, 6); say(bad ? '本当に消しますか？' : 'よろしいですか？', sx, sy + 2, INK, 12, CENTER); say('はい　いいえ', sx, sy + 21, AOI, 12, CENTER); } else if (v === 2 && u > 0.3) btn(sx - mw * 0.25, sy, mw * 0.5, 28, '← もどす', OKC, bad && r === 2 && u > 0.55, 13); if (u > 0.7) say(!bad ? 'すんだ' : r === 2 ? (v === 2 ? 'もどした' : '気づいて止めた') : '読まずに進んだ…', sx, y + h * 0.76, r === 1 ? SHU : OKC, 14, CENTER);
  }
  person12(px, base, h * 0.6, mixCol(col, [255, 255, 255], 0.45));
}
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('slips', restart12)) return false;
  if (key >= '1' && key <= '3') mode12 = +key - 1; else if (key === LEFT_ARROW) level12[mode12] = Math.max(0, +(level12[mode12] - 0.1).toFixed(1)); else if (key === RIGHT_ARROW) level12[mode12] = Math.min(1, +(level12[mode12] + 0.1).toFixed(1)); else if (key === 'n' || key === 'N') seed12++; else return false;
  autoOn = false; renew12(); return false;
}

// やってみよう
// 1. 1 の場面で「いそがしさ」を 0 と 1 にしよう。順番を変えた機械（まん中）は？
// 2. 3 の場面で、あぶない操作をまれにすると、「毎回きく」はどうなる？
// 3. 身のまわりの機械で、目的のあとに残る手順をさがそう。先にできないかな？
// 4. ★ FADE12（慣れの速さ）を 0.99 にすると、毎回きくのも役に立つ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let n = 40000, ok = true, cnt = (m, v, u, k, N) => runs12(m, v, u, k, N).filter((r) => r === 1).length; for (let m of [0, 1]) for (let v = 0; v < 3; v++) for (let u of [0.2, 0.9]) { let e = expect12(m, v, u, n), c = cnt(m, v, u, 90, n); if (Math.abs(c - e) > 5 * Math.sqrt(e + 1)) ok = false; } check('場面 1・2：4 万回の数は、式の期待値と合う（±5 標準偏差）', ok);
  let s = 0; for (let k = 0; k < 150; k++) s += cnt(2, 0, 0.5, 200 + k, CROWD12) / 150; check('場面 3「毎回きく」：150 回ぶんの平均は、慣れの式の期待値と合う（6 % 以内）', near(s / expect12(2, 0, 0.5, CROWD12), 1, 0.06)); check('カードを先に返す順なら、取り忘れは 0。いそがしくても変わらない', [0, 0.5, 1].every((u) => cnt(0, 1, u, 3, 5000) === 0) && cnt(0, 0, 1, 3, 5000) > 0);
  check('手がかりを足すほど、押しちがいはへる。似ているほど、ふえる', [0, 0.5, 1].every((u) => chance12(1, 0, u) > chance12(1, 1, u) && chance12(1, 1, u) > chance12(1, 2, u)) && [0, 1, 2].every((v) => chance12(1, v, 0.9) > chance12(1, v, 0.1))); check('手がかりの差が 0 なら、押しちがいは五分五分', near(phiCdf(0), 0.5, 1e-12) && near(phiCdf(-1.959964), 0.025, 1e-6)); let miss = (u) => expect12(2, 0, u, CROWD12) / (CROWD12 * danger12(u)); check('「毎回きく」は、あぶない操作がまれなほど、見のがす割合が高い', miss(0) > miss(0.5) && miss(0.5) > miss(1) && miss(0.5) > 0.7); check('見のがす数は「毎回きく」>「もどす」>「あぶない時だけ」', expect12(2, 0, 0.5, 400) > expect12(2, 2, 0.5, 400) && expect12(2, 2, 0.5, 400) > expect12(2, 1, 0.5, 400)); reportSelfTest();
}

// ==================================================
// ここから下は「ふるまいの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 小さな道具
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function argMin(a) { return argMax(a.map((v) => -v)); }
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function smooth01(u) { u = clampv(u, 0, 1); return u * u * (3 - 2 * u); }        // なめらかに 0 → 1
function kamiBg() {                      // 方眼の入った製図用紙
  background(...KAMI); let c = drawingContext; c.save();
  for (let k = 0; k < 2; k++) { c.strokeStyle = k ? 'rgba(120,190,208,0.26)' : 'rgba(120,190,208,0.11)'; c.lineWidth = 1; let d = k ? 100 : 20; c.beginPath(); for (let x = 0; x <= width; x += d) { c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, height); } for (let y = 0; y <= height; y += d) { c.moveTo(0, y + 0.5); c.lineTo(width, y + 0.5); } c.stroke(); }
  c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...SHU); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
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
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 正規分布の下側の確率 Φ(z)（誤差関数の級数と連分数）
function phiCdf(z) {
  let x = Math.abs(z) / Math.SQRT2, e; if (x < 2.5) { let t = x, s = x; for (let n = 1; n < 80; n++) { t *= (-x * x) / n; s += t / (2 * n + 1); } e = (2 / Math.sqrt(Math.PI)) * s; } else { let f = 0; for (let k = 60; k > 0; k--) f = (k / 2) / (x + f); e = 1 - Math.exp(-x * x) / Math.sqrt(Math.PI) / (x + f); }
  return z < 0 ? (1 - e) / 2 : (1 + e) / 2;
}
// ---- 絵の道具：カーソル、窓、ボタン、矢印
function cursorIcon(x, y, s, col, down) {  // 矢印のカーソル。(x, y) = 先。down = 押している
  if (down) { noFill(); stroke(...SHU); strokeWeight(2.5); ellipse(x, y, s * 1.5, s * 1.5); }
  let p = [[0, 0], [0, 1], [0.24, 0.78], [0.42, 1.16], [0.58, 1.08], [0.41, 0.71], [0.72, 0.7]]; stroke(255); strokeWeight(1.6); fill(...(col || INK)); beginShape(); for (let q of p) vertex(x + q[0] * s, y + q[1] * s); endShape(CLOSE);
}
function frameBox(x, y, w, h, title, col) {   // 画面の窓（上に題名の帯）
  noStroke(); fill(46, 51, 59, 22); rect(x + 3, y + 5, w, h, 10); stroke(...INK); strokeWeight(1.6); fill(...PANEL); rect(x, y, w, h, 10);
  noStroke(); fill(...(col || MIZU)); rect(x + 1, y + 1, w - 2, 25, 9, 9, 0, 0); for (let k = 0; k < 3; k++) { fill(255, 255, 255, 210); ellipse(x + 15 + 14 * k, y + 13.5, 8, 8); } say(title, x + 62, y + 18, INK, 13);
}
function btn(x, y, w, h, s, col, on, sz) {    // ボタン。on = 朱でぬる
  stroke(...(on ? SHU : col || AOI)); strokeWeight(on ? 2.4 : 1.6); fill(...(on ? [253, 226, 216] : PANEL)); rect(x, y, w, h, Math.min(8, h / 3)); say(s, x + w / 2, y + h / 2 + (sz || 14) * 0.36, on ? SHU : INK, sz || 14, CENTER);
}
function clipBox(x, y, w, h, f) { let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); f(); c.restore(); }   // f の絵を、枠の中だけに
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた点
function arrowTo(x1, y1, x2, y2, col, sw, s) { let d = Math.hypot(x2 - x1, y2 - y1); if (d < 1e-6) return; let ux = (x2 - x1) / d, uy = (y2 - y1) / d; s = s || 10; stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
function dashed(on) { drawingContext.setLineDash(on || []); }
function minJerk(u) { u = clampv(u, 0, 1); return u * u * u * (10 - 15 * u + 6 * u * u); }   // なめらかな動き（躍度最小）
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? SHU : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
