// ============================================
// 09 声の調子 ─ 「あ」に似た音を、高さ・ゆれ・速さ・大きさの 4 つの数から合成する。ことばの意味は使わない。
// 起きぐあい（覚醒）と 快・不快 を 4 つの数に植え、合成した 160 の声から逆にあてる実験。どちらのほうが、あてやすい？
// ↑↓ 覚醒　← → 快・不快　1〜4 見本　B 声のもとの高さ　スペース 鳴らす　Q 音の入・切　A 自動　R 最初から　S 画像を保存
// （音は最初のクリックか Q から。小さめの音量で。気持ち → 声 の対応は、この教材で決めた模型。だれの声も録音しない）
// ============================================

const FSV9 = 16000, DUR9 = 1.7;          // 標本化周波数 [Hz]、長さ [秒]
const PRE9 = [['元気に', 0.7, 0.75], ['いらいらと', -0.7, 0.75], ['やさしく', 0.6, -0.6], ['しょんぼりと', -0.7, -0.6]];   // ★ 見本 [ことば, 快・不快, 覚醒]
const PLANT9 = [                         // ★ 植えた模型：[名前, ふつう, 覚醒の効き目, 快・不快の効き目, 人によるばらつき, 単位]
  ['高さ', 0, 5, 0.6, 2.4, '半音'], ['ゆれの幅', 3.4, 1.5, 0.7, 1.2, '半音'], ['速さ', 4.2, 1.4, 0.1, 0.6, '拍/秒'], ['大きさ', 0, 5, 0, 3, 'dB'],
];
const TUNE9 = [0.2, 0.9, -0.3, 0.5, -0.8, 0.3, -0.5, 1, 0, -1];   // 拍ごとの上がり下がり
let va9 = 0.7, ar9 = 0.75, base9 = 1, pre9 = 0, wav9 = null, now9 = null, tm9 = 0, t0Play9 = -9, res9 = null, handle9 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); res9 = trial9(160, 21); reset9(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset9() { pre9 = 0; va9 = PRE9[0][1]; ar9 = PRE9[0][2]; base9 = 1; tm9 = 0; make9(); }
function cues9(v, a) { return PLANT9.map((p) => p[1] + p[2] * a + p[3] * v); }   // 気持ちの 2 つの数 → 声の 4 つの数
function f0at9(c, base, t) {             // 時刻 t の高さ [Hz]：もとの高さ × 2^(半音/12)。拍ごとの上がり下がり + 細かいふるえ
  let k = t * c[2], i = Math.floor(k), u = easeT(k - i), m = mixv(TUNE9[i % 10], TUNE9[(i + 1) % 10], u); return base * Math.pow(2, (c[0] + 0.5 * c[1] * m + 0.12 * Math.sin(2 * Math.PI * 5.5 * t)) / 12);
}
function env9(c, t) { let u = (t * c[2]) % 1, last = Math.floor(DUR9 * c[2]) / c[2]; return t >= last ? 0 : Math.pow(Math.sin(Math.PI * u), 0.6); }   // 1 拍ごとの音の山
function formant9(f) { return 1 / (1 + ((f - 750) / 110) ** 2) + 0.6 / (1 + ((f - 1200) / 130) ** 2) + 0.25 / (1 + ((f - 2600) / 200) ** 2) + 0.03; }   // 「あ」に似た響き（のどと口の共鳴）
function synth9(c, base) {               // 倍音の足し算で、声に似た波を作る
  let n = Math.round(FSV9 * DUR9), x = new Float32Array(n), ph = 0, amp = Math.pow(10, (c[3] - 8) / 20), g = []; for (let f = 0; f <= 3600; f += 10) g.push(formant9(f));
  for (let i = 0; i < n; i++) { let t = i / FSV9, f = f0at9(c, base, t), e = env9(c, t); ph += f / FSV9; if (ph > 1) ph -= 1; if (e < 1e-4) continue; let s = 0; for (let h = 1; h * f < 3500; h++) s += (g[Math.round((h * f) / 10)] / Math.sqrt(h)) * Math.sin(2 * Math.PI * h * ph); x[i] = 0.35 * amp * e * s; }
  return x;
}
function pitchOf9(x, i0) {               // 波だけから高さをはかる（自己相関：自分をずらして、いちばんよく重なる周期）
  let n = 700, best = 0, bl = 0, r = []; for (let l = 36; l <= 230; l++) { let s = 0, a = 0, b = 0; for (let i = 0; i < n; i++) { let p = x[i0 + i], q = x[i0 + i + l]; s += p * q; a += p * p; b += q * q; } let v = s / Math.sqrt(a * b + 1e-12); r[l] = v; if (v > best + 0.02) { best = v; bl = l; } }
  let a = r[bl - 1] || 0, b = r[bl], c = r[bl + 1] || 0, d = a - 2 * b + c; return FSV9 / (bl + (d ? (0.5 * (a - c)) / d : 0));
}
function beatsOf9(x) { let w = 320, e = [], c = 0; for (let i = 0; i + w <= x.length; i += w / 2) { let s = 0; for (let k = 0; k < w; k++) s += x[i + k] * x[i + k]; e.push(Math.sqrt(s / w)); } let m = Math.max(...e) * 0.4, up = false; for (let v of e) { if (v > m && !up) { c++; up = true; } if (v < m * 0.75) up = false; } return c; }   // 音の山を数える
function trial9(n, seed) {               // 合成実験：n の声で重みを学び、別の n の声であてる
  rngPush(seed); let mk = () => { let v = rndRange(-1, 1), a = rndRange(-1, 1); return { v, a, x: [1].concat(cues9(v, a).map((c, k) => c + PLANT9[k][4] * randn())) }; }, tr = [], te = []; for (let i = 0; i < n; i++) tr.push(mk()); for (let i = 0; i < n; i++) te.push(mk()); rngPop();
  let X = tr.map((e) => e.x), wa = lsFit(X, tr.map((e) => e.a)), wv = lsFit(X, tr.map((e) => e.v)), pr = (w, e) => sumOf(w.map((q, i) => q * e.x[i])); for (let e of te) { e.pa = pr(wa, e); e.pv = pr(wv, e); }
  return { te, ra: corrOf(te.map((e) => e.a), te.map((e) => e.pa)), rv: corrOf(te.map((e) => e.v), te.map((e) => e.pv)) };
}
function baseHz9() { return [120, 170, 230][base9]; }
function make9() { now9 = cues9(va9, ar9); wav9 = synth9(now9, baseHz9()); t0Play9 = nowS(); fadeOut(handle9); handle9 = playBuf(wav9, FSV9, nowS(), 0.7); }

function draw() {
  duskBg(); if (autoOn) { tm9 += frameDt(); if (tm9 > 4) { tm9 = 0; pre9 = (pre9 + 1) % 4; va9 = PRE9[pre9][1]; ar9 = PRE9[pre9][2]; make9(); } }
  hudTitle('声の調子：何が声に出やすく、何が出にくい？', '↑↓ 覚醒 ' + fmtN(ar9, 1) + '　← → 快・不快 ' + fmtN(va9, 1) + '　1〜4 見本　B 声のもとの高さ ' + baseHz9() + ' Hz　スペース 鳴らす　Q 音　A 自動　R 最初から　S 保存');
  let x0 = 40, w = width - 80, y0 = 104, h = height * 0.4, el = nowS() - t0Play9, Yp = (f) => y0 + h * 0.86 - (h * 0.72 * Math.log2(f / 80)) / Math.log2(500 / 80), Xp = (t) => x0 + 130 + (t / DUR9) * (w - 160); panelBox(x0, y0, w, h);
  let col = moodCol(va9), loud = Math.pow(10, now9[3] / 20); for (let f of [100, 200, 400]) { stroke(...LINEC, 130); strokeWeight(1); line(Xp(0), Yp(f), Xp(DUR9), Yp(f)); noteR(f + ' Hz', Xp(0) - 8, Yp(f) + 4, DIMC, 12); }
  noStroke(); for (let t = 0; t < DUR9; t += 0.004) { let e = env9(now9, t); if (e < 0.03) continue; let on = t < el; fill(...(on ? col : LINEC), on ? 190 : 120); ellipse(Xp(t), Yp(f0at9(now9, baseHz9(), t)), 5, 6 + 44 * e * loud); }   // リボン：高さ = 声の高さ、太さ = 大きさ
  if (el < DUR9) glowAt(Xp(el), Yp(f0at9(now9, baseHz9(), el)), 60, CREAM, 0.7);
  stroke(...DIMC); strokeWeight(1); noFill(); beginShape(); for (let i = 0; i < wav9.length; i += 24) vertex(Xp(i / FSV9), y0 + h - 22 + wav9[i] * 40); endShape(); note('波', x0 + 90, y0 + h - 18, DIMC, 12);
  lampCritter(x0 + 48, y0 + h * 0.5, 62, va9, ar9, millis() / 1000); let nm = PRE9.findIndex((p) => p[1] === va9 && p[2] === ar9); note(nm >= 0 ? '見本 ' + (nm + 1) + '「' + PRE9[nm][0] + '」の声' : '自分で決めた声', x0 + 150, y0 + 28, CREAM, 18); noteR('リボンの高さ = 声の高さ、太さ = 大きさ', x0 + w - 16, y0 + 26, DIMC, 13);
  // ---- 左下：4 つの数
  let y1 = y0 + h + 40, lw = width * 0.33; note('声の 4 つの数', x0, y1 - 4, CREAM, 14); note('■ 覚醒の効き目', x0 + 110, y1 - 4, CORAL, 14); note('■ 快・不快の効き目', x0 + 226, y1 - 4, LILAC, 14);
  PLANT9.forEach((p, k) => { let y = y1 + 14 + k * 46, mid = x0 + 90 + (lw - 170) / 2, u = (lw - 170) / 2 / (Math.abs(p[2]) + Math.abs(p[3])); note(p[0], x0, y + 18, CREAM, 15); noStroke(); fill(...LINEC); rect(mid - (lw - 170) / 2, y + 9, lw - 170, 3); let a = p[2] * ar9 * u, v = p[3] * va9 * u; fill(...CORAL); rect(Math.min(mid, mid + a), y, Math.max(1, Math.abs(a)), 13, 3); fill(...LILAC); rect(Math.min(mid, mid + v), y + 15, Math.max(1, Math.abs(v)), 9, 3); noteR(fmtN(k === 0 ? baseHz9() * Math.pow(2, now9[0] / 12) : now9[k], k === 0 ? 0 : 1) + (k === 0 ? ' Hz' : ' ' + p[5]), x0 + lw, y + 17, DIMC, 13); });
  note('「元気に」と「いらいらと」は、とてもよく似た数になる', x0, y1 + 214, AMBERC, 14); if (height > 780) note('声のもとの高さは人でちがう。1 回の声だけでは比べられない', x0, y1 + 236, DIMC, 13);
  // ---- 右下：あてる実験
  let bx = x0 + lw + 90, sz = Math.min(height - y1 - 90, (width - bx - 90) / 2); [['覚醒', 'a', 'pa', res9.ra, CORAL], ['快・不快', 'v', 'pv', res9.rv, LILAC]].forEach((q, k) => {
    let g = { x: bx + k * (sz + 80), y: y1 + 16, w: sz, h: sz - 10, x0: -1.1, x1: 1.1, y0: -1.1, y1: 1.1 }; plotAxes(g, '植えた値', q[0] + 'をあてる　相関 ' + fmtN(q[3], 2), [-1, 0, 1], [-1, 0, 1]); stroke(...DIMC); strokeWeight(1); line(gX(g, -1), gY(g, -1), gX(g, 1), gY(g, 1)); noStroke(); fill(...q[4], 190); for (let e of res9.te) circle(gX(g, e[q[1]]), gY(g, clampv(e[q[2]], -1.08, 1.08)), 6);
  });
  noteR('合成の声 160 で学び、別の 160 であてた', width - 40, y1 - 24 + 14, DIMC, 13); autoBadge(); soundBadge(230); drawSelfTest();
}
function mousePressed() { let first = !audioCtx; firstClick(); if (first || autoOn === false) make9(); }
function keyPressed() {
  if (key === 'q' || key === 'Q') { toggleSound(); if (soundOn) make9(); return false; }
  if (commonKey('voice_prosody', reset9)) return false;
  let go = false; if (/^[1-4]$/.test(key)) { pre9 = +key - 1; va9 = PRE9[pre9][1]; ar9 = PRE9[pre9][2]; go = true; }
  if (key === LEFT_ARROW) { va9 = clampv(Math.round(va9 * 10 - 2) / 10, -1, 1); go = true; }
  if (key === RIGHT_ARROW) { va9 = clampv(Math.round(va9 * 10 + 2) / 10, -1, 1); go = true; }
  if (key === UP_ARROW) { ar9 = clampv(Math.round(ar9 * 10 + 2) / 10, -1, 1); go = true; }
  if (key === DOWN_ARROW) { ar9 = clampv(Math.round(ar9 * 10 - 2) / 10, -1, 1); go = true; }
  if (key === 'b' || key === 'B') { base9 = (base9 + 1) % 3; go = true; }
  if (key === ' ') go = true;
  if (go) { autoOn = false; make9(); }
  return false;
}

// やってみよう
// 1. 1（元気に）と 2（いらいらと）を聞きくらべよう。目をとじても、どちらか分かる？
// 2. ↑↓ で覚醒だけ、← → で快・不快だけを動かそう。4 つの数は、どちらで大きく動く？
// 3. B で声のもとの高さをかえよう。「高い声 = 起きぐあいが高い」と決めると、何をまちがえる？
// 4. ★ PLANT9 の「快・不快の効き目」を大きくすると、右の散らばりはどう変わる？　それは本当の人にも言える？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let flat = [0, 0, 4, 0], x = synth9(flat, 200), i0 = Math.round(FSV9 * 0.09), hz = pitchOf9(x, i0), y = synth9([12, 0, 4, 0], 110);
  check('合成した波の高さを、波だけからはかり直すと 200 Hz（誤差 2 % 以内）', Math.abs(hz / 200 - 1) < 0.02); check('12 半音上げると、はかった高さは 2 倍（110 → 220 Hz）', Math.abs(pitchOf9(y, i0) / 220 - 1) < 0.02);
  let c = cues9(0, 0.75), z = synth9(c, 170); check('音の山を数えると、植えた速さ × 時間（端数は切り捨て）になる', beatsOf9(z) === Math.floor(DUR9 * c[2]) && beatsOf9(x) === Math.floor(DUR9 * 4) && beatsOf9(x) >= 5);
  let q = synth9([0, 0, 4, 6], 200); check('大きさを 6 dB 上げると、波の大きさは 10^(6/20) ≒ 2 倍', near(rmsOf(q) / rmsOf(x), Math.pow(10, 0.3), 1e-3) && Math.max(...z.map(Math.abs)) < 1);
  let r = trial9(160, 21), r2 = trial9(160, 22); check('覚醒は、快・不快よりずっとよくあたる（別の声でためした相関の差が 0.25 より大きい、種 2 つ）', r.ra > r.rv + 0.25 && r2.ra > r2.rv + 0.25);
  check('覚醒の相関は 0.85 より上。快・不快も、でたらめ（0）よりは上', r.ra > 0.85 && r.rv > 0.1 && r.te.length === 160);
  let d = (p, s) => Math.sqrt(sumOf(cues9(p[1], p[2]).map((v, k) => ((v - cues9(s[1], s[2])[k]) / PLANT9[k][4]) ** 2))); check('「元気に」と「いらいらと」の声の差は、「元気に」と「やさしく」の差の半分より小さい', d(PRE9[0], PRE9[1]) < 0.5 * d(PRE9[0], PRE9[2]) && d(PRE9[0], PRE9[1]) > 0);
  reportSelfTest();
}

// ==================================================
// ここから下は「感情の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夕暮れと灯り：すみれ色の空、こはく・さんご・うすい空色）
const NIGHT = [30, 24, 54], DUSK = [74, 48, 92];         // 背景の上と下
const CREAM = [250, 241, 228];           // 文字
const AMBERC = [255, 192, 96], CORAL = [255, 134, 116], SKYC = [150, 204, 242], LILAC = [190, 160, 232], OKC = [150, 224, 180], BADC = [255, 110, 110];
const DIMC = [196, 184, 210], PANEL = [44, 35, 72], LINEC = [100, 86, 130];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function mixCol(p, q, t) { t = clampv(t, 0, 1); return [0, 1, 2].map((i) => mixv(p[i], q[i], t)); }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...CREAM); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL, 225); rect(x, y, w, h, 10); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function duskBg() {                      // 夕暮れの空（たてのグラデーション）
  let c = drawingContext, g = c.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, 'rgb(' + NIGHT + ')'); g.addColorStop(1, 'rgb(' + DUSK + ')'); c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function glowAt(x, y, r, col, a) {       // ぼんやり光る円（a は 0〜1）
  if (!(r > 0.5) || !(a > 0)) return; let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r), s = col.map((v) => Math.round(v)).join(',');
  g.addColorStop(0, 'rgba(' + s + ',' + clampv(a, 0, 1).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + s + ',0)'); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore();   // save / restore：p5 の塗りの設定をこわさない
}
function moodCol(v) { return v >= 0 ? mixCol([222, 210, 226], AMBERC, v) : mixCol([222, 210, 226], SKYC, -v); }   // −1（空色）〜 +1（こはく色）。色の意味は、この教材の決めごと
// ---- 灯りの生きもの（ちょうちんのような体。顔の表情ではなく、灯りの色・明るさ・体ののびで気分を表す：この教材の決めごと）
function lampCritter(x, y, s, v, a, t, col) {   // s 大きさ、v 快・不快（−1〜1）、a 覚醒（−1〜1）、t 時刻
  let k = 0.5 + 0.5 * clampv(a, -1, 1), hop = Math.abs(Math.sin(t * (1.5 + 2 * k))) * s * 0.16 * k, st = 1 + 0.12 * (k - 0.5) + 0.03 * Math.sin(t * (1.5 + 3 * k)), c = col || moodCol(clampv(v, -1, 1));
  let yy = y - hop; glowAt(x, yy, s * (1.1 + 0.7 * k), c, 0.25 + 0.35 * k);
  noStroke(); fill(16, 12, 34, 90); ellipse(x, y + s * 0.56, s * (0.8 - 0.2 * (hop / s)), s * 0.12);
  fill(...mixCol(c, [255, 255, 255], 0.15)); ellipse(x, yy, s * 0.86 / st, s * st);
  stroke(...mixCol(c, NIGHT, 0.35)); strokeWeight(Math.max(1, s * 0.012)); noFill();
  for (let i = -1; i <= 1; i++) ellipse(x, yy, (s * 0.86 / st) * Math.abs(i * 0.5 + 0.001), s * st * 0.98);
  noStroke(); fill(...mixCol(c, NIGHT, 0.6)); rect(x - s * 0.17, yy - s * st * 0.55, s * 0.34, s * 0.09, 3); rect(x - s * 0.15, yy + s * st * 0.46, s * 0.3, s * 0.08, 3);
  fill(40, 28, 56); circle(x - s * 0.14, yy - s * 0.02, s * 0.075); circle(x + s * 0.14, yy - s * 0.02, s * 0.075);
}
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
// ---- 統計の小さな道具
function rmsOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return a.length ? Math.sqrt(s / a.length) : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
function solveLin(a, b) {               // 連立一次方程式（部分ピボットつきの消去法）
  let n = b.length, m = a.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    [m[c], m[p]] = [m[p], m[c]]; if (Math.abs(m[c][c]) < 1e-12) return new Array(n).fill(0);
    for (let r = 0; r < n; r++) if (r !== c) { let f = m[r][c] / m[c][c]; for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k]; }
  }
  return m.map((r, i) => r[n] / r[i]);
}
function lsFit(X, y) {                   // 最小二乗法：X·w ≒ y の w（正規方程式）
  let p = X[0].length, A = [], b = [];
  for (let i = 0; i < p; i++) { A.push([]); for (let j = 0; j < p; j++) { let s = 0; for (let r of X) s += r[i] * r[j]; A[i].push(s); } let t = 0; X.forEach((r, k) => (t += r[i] * y[k])); b.push(t); }
  return solveLin(A, b);
}
function eigSym(m) {                     // 対称行列の固有値と固有ベクトル（ヤコビ法）→ 大きい順の [{ val, vec }, …]
  let n = m.length, a = m.map((r) => r.slice()), v = a.map((r, i) => r.map((_, j) => (i === j ? 1 : 0)));
  for (let sw = 0; sw < 60; sw++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j]; if (off < 1e-20) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-15) continue;
      let th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { let x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  return a.map((r, i) => ({ val: r[i], vec: v.map((u) => u[i]) })).sort((p, q) => q.val - p.val);
}
function normCdf(z) {                    // 標準正規分布の累積確率（誤差 1.5e-7 以下の近似式）
  let t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989422804 * Math.exp((-z * z) / 2), p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - p : p;
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { note(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', 30, height - 14, autoOn ? AMBERC : DIMC, 13); }
function frameDt() { return Math.min(0.05, deltaTime / 1000); }                    // 1 コマの時間 [秒]
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL, 225); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...CREAM); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...CREAM); text(s, x + 26, y); y += 20; }
}
// ---- 音の道具（Web Audio）。クリックか Q で始まり、全体の音量は小さめ。最後にリミッターを通す
const MASTER = 0.08;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null, soundOn = false;
function nowS() { return performance.now() / 1000; }
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    let lim = audioCtx.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.2;
    masterOut = audioCtx.createGain(); masterOut.gain.value = 0; lim.connect(masterOut); masterOut.connect(audioCtx.destination); masterOut.inlet = lim;
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
  soundOn = true; masterOut.gain.setTargetAtTime(Math.min(0.1, MASTER), audioCtx.currentTime, 0.05);
}
function firstClick() { if (!audioCtx) startAudio(); }          // 最初のクリックで音が入る
function toggleSound() { if (!soundOn) startAudio(); else { soundOn = false; masterOut.gain.setTargetAtTime(0, audioCtx.currentTime, 0.04); } }
function whenAt(te) { return audioCtx.currentTime + Math.max(0, te - nowS()) + 0.03; }   // 画面の時刻 te [秒] → 音の時刻
function playBuf(x, fs, te, vol, looped) {   // 計算した波 x をそのまま鳴らす → 止めるための { src, g }
  if (!soundOn) return null; let b = audioCtx.createBuffer(1, x.length, fs), d = b.getChannelData(0), t = whenAt(te); for (let i = 0; i < x.length; i++) d[i] = x[i];
  let src = audioCtx.createBufferSource(), g = audioCtx.createGain(); src.buffer = b; src.loop = !!looped; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(0.8, vol), t + (looped ? 0.08 : 0.002)); src.connect(g); g.connect(masterOut.inlet); src.start(t); return { src, g };
}
function fadeOut(h) { if (!h) return; let t = audioCtx.currentTime; h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, 0.04); h.src.stop(t + 0.35); }
function soundBadge(x, y) { note(soundOn ? '♪ 音：入（Q で切る）' : audioCtx ? '♪ 音：切（Q で入れる）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? AMBERC : DIMC, 13); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
