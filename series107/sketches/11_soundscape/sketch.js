// ============================================
// 11 音の風景 ─ 水・風・鳥・車・人の声（すべて計算で作った音）を混ぜ、8 つの評価から「快さ × 出来事の多さ」の 2 本の軸へ。
// 快さ P = [(快い − わずらわしい) + cos45°·(おだやか − 雑然) + cos45°·(活気 − 単調)] ÷ (4 + √32)
// 出来事 E = [(出来事が多い − 少ない) + cos45°·(雑然 − おだやか) + cos45°·(活気 − 単調)] ÷ (4 + √32)　（ISO/TS 12913-3 の式。評価は 1〜5）
// 音の量 → 8 つの評価 は、この教材で決めた模型。1〜5 音をえらぶ　↑↓ その音の量　← → 前・次の風景　A 自動　R はじめから　Q 音　S 画像を保存
// ============================================

const ATT11 = ['快い', 'わずらわしい', 'おだやか', '雑然', '活気がある', '単調', '出来事が多い', '出来事が少ない'];
const BASE11 = [3, 1.8, 3.9, 1.4, 1.5, 3.4, 1.5, 4];            // 何も鳴っていないときの評価
const GAIN11 = [                         // ★ 音の量が 0 → 1 になったときの、8 つの評価の変化（この教材で決めた模型）
  [1.4, -0.6, 0.8, -0.3, 0.3, 0, 0.3, -0.3], [0.5, -0.2, 0.5, 0, 0, 0.4, 0.1, 0], [1.5, -0.7, 0.2, -0.1, 1.6, -1.4, 1.2, -1], [-2, 2.4, -2, 2.2, -0.3, 0.8, 1.4, -1.2], [0.1, 0.5, -1.6, 1.1, 1.8, -1.4, 2, -1.8],
];
const SCENE11 = [['夜の川辺', [0.8, 0.35, 0.1, 0, 0]], ['朝の公園', [0.35, 0.3, 0.9, 0.1, 0.25]], ['にぎわう広場', [0.2, 0.1, 0.35, 0.2, 0.95]], ['大通り', [0, 0.1, 0, 1, 0.35]], ['しずかな丘', [0, 0.6, 0.05, 0, 0]]];
let lev11 = [], goal11 = [], sel11 = 0, scene11 = 0, tNext11 = 0, pan11 = [], node11 = null, build11 = 0, wav11 = [], hill11 = [], win11 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest(); rngPush(111); for (let i = 0; i < 60; i++) win11.push([rnd(), rnd(), rnd(), rnd()]); rngPop(); restart11();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart11() { scene11 = 0; sel11 = 0; goal11 = SCENE11[0][1].slice(); lev11 = goal11.slice(); pan11 = panel11(3); tNext11 = nowS() + 5; }
function rate11(lv) { return BASE11.map((b, k) => clampv(b + sumOf(lv.map((l, s) => l * GAIN11[s][k])), 1, 5)); }
function axes11(r) { let c = Math.SQRT1_2, d = 4 + Math.sqrt(32), [p, a, ca, ch, v, m, e, u] = r; return [((p - a) + c * (ca - ch) + c * (v - m)) / d, ((e - u) + c * (ch - ca) + c * (v - m)) / d]; }
function panel11(seed) { let o = []; rngPush(1100 + seed); for (let i = 0; i < 30; i++) o.push(ATT11.map(() => 0.6 * randn())); rngPop(); return o; }     // 30 人：評価ごとの、その人のくせ
function people11(r, pan) { return pan.map((d) => axes11(r.map((v, k) => clampv(Math.round(v + d[k]), 1, 5)))); }    // 1 人ずつ 1〜5 の整数で答えて、2 本の軸に

function draw() {
  hallBg();
  hudTitle('音の風景', '1〜5 音をえらぶ（水・風・鳥・車・人の声）　↑↓ 音の量　← → 風景　A 自動　R はじめから　Q 音　S 画像を保存');
  if (autoOn && nowS() > tNext11) { scene11 = (scene11 + 1) % 5; goal11 = SCENE11[scene11][1].slice(); tNext11 = nowS() + 6; } lev11.forEach((v, i) => (lev11[i] += (goal11[i] - v) * (1 - Math.exp(-deltaTime / 700)))); mixer11();
  let r = rate11(lev11), pe = axes11(r); land11(30, 88, width * 0.57, height * 0.52);
  // ---- 左下：5 つの音の量
  let y0 = 88 + height * 0.52 + 26, w = width * 0.57, bw = w / 5; for (let i = 0; i < 5; i++) { let x = 30 + i * bw, on = i === sel11; panelBox(x, y0, bw - 10, 70, 10); if (on) { noFill(); stroke(...BRASS); strokeWeight(2); rect(x, y0, bw - 10, 70, 10); } say((i + 1) + '  ' + AMB_N[i], x + 14, y0 + 26, on ? INK : DIMC, 15); hbar(x + 14, y0 + 44, bw - 38, 11, lev11[i], [MIST, OKC, BRASS, ROSE, PLUM][i]); }
  let ty = y0 + 104; say('8 つの評価（1〜5、模型の平均）', 30, ty, INK, 14); r.forEach((v, k) => { let x = 30 + (k % 4) * (w / 4), y = ty + 28 + Math.floor(k / 4) * 32; say(ATT11[k], x, y, DIMC, 13); hbar(x, y + 7, w / 4 - 46, 7, (v - 1) / 4, k % 2 ? PLUM : BRASS); say(fmtN(v, 1), x + w / 4 - 38, y + 14, INK, 12); });
  // ---- 右：2 本の軸の平面。1〜5 の答えで届く範囲は八角形
  let cx = 30 + w + (width - 60 - w) / 2 + 14, R = Math.min((width - 100 - w) / 2, height * 0.3), cy = 112 + R, P = (q) => [cx + q[0] * R, cy - q[1] * R], c = drawingContext, g = c.createRadialGradient(cx, cy, 4, cx, cy, R * 1.05); g.addColorStop(0, 'rgba(36,23,43,0.95)'); g.addColorStop(1, 'rgba(150,104,172,0.35)');
  let k1 = Math.SQRT2 - 1, oct = [[1, k1], [k1, 1], [-k1, 1], [-1, k1], [-1, -k1], [-k1, -1], [k1, -1], [1, -k1]].map(P); c.save(); c.fillStyle = g; c.beginPath(); oct.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.closePath(); c.fill(); c.restore(); noFill(); stroke(...LINEC); strokeWeight(1.5); beginShape(); for (let q of oct) vertex(...q); endShape(CLOSE); line(cx - R, cy, cx + R, cy); line(cx, cy - R, cx, cy + R);
  stroke(LINEC[0], LINEC[1], LINEC[2], 110); let q7 = R * Math.SQRT1_2; line(cx - q7, cy - q7, cx + q7, cy + q7); line(cx - q7, cy + q7, cx + q7, cy - q7);
  say('快い →', cx + R - 4, cy - 8, DIMC, 13, RIGHT); say('← わずらわしい', cx - R + 4, cy - 8, DIMC, 13); say('↑ 出来事が多い', cx + 6, cy - R + 18, DIMC, 13); say('↓ 少ない', cx + 6, cy + R - 8, DIMC, 13); [['活気', 1, -1, BRASS], ['雑然', -1, -1, ROSE], ['単調', -1, 1, PLUM], ['おだやか', 1, 1, MIST]].forEach(([nm, a, b, col]) => say(nm, cx + a * R * 0.86, cy + b * R * 0.9 + 5, col, 16, CENTER));
  SCENE11.forEach((s, i) => { let q = P(axes11(rate11(s[1]))); noFill(); stroke(...DIMC, 150); strokeWeight(1.5); ellipse(q[0], q[1], 13, 13); say(s[0], q[0] + 11, q[1] + 16, DIMC, 11); }); let pp = people11(r, pan11); for (let q of pp) { let a = P(q); noStroke(); fill(...INK, 90); ellipse(a[0], a[1], 6, 6); } let a = P(pe); glowDot(a[0], a[1], 10, ROSE, 90);
  let yy = cy + R + 34; say(SCENE11[scene11][0] + (autoOn ? '' : ' から変えた風景'), cx - R, yy, INK, 18); say('快さ ' + fmtN(pe[0]) + '　出来事の多さ ' + fmtN(pe[1]), cx - R, yy + 28, ROSE, 17); say('30 人の平均　' + fmtN(meanOf(pp.map((q) => q[0]))) + '、' + fmtN(meanOf(pp.map((q) => q[1]))), cx - R, yy + 52, DIMC, 13);
  sayBox('小さな点 = 合成の評価者 1 人ずつ。八角形 = 1〜5 の答えで届く範囲。大きければ悪い、静かなら良い、とは限らない', cx - R, yy + 80, 2 * R, DIMC, 13);
  soundBadge(); autoBadge(); drawSelfTest();
}
function mixer11() {                     // 音：5 つの波を 1 コマに 1 つずつ計算してから、くり返し鳴らす。量は音の大きさの倍率
  if (!soundOn) return; if (!node11) node11 = []; if (build11 < 5) { let fs = 16000, x = ambWave(build11, fs, fs * [3, 5, 4, 6, 4][build11], 0); node11.push(playBuf(x, fs, nowS(), 0.0001, true)); build11++; }
  node11.forEach((h, i) => { if (h) h.g.gain.setTargetAtTime(Math.pow(lev11[i], 1.5) * [0.6, 0.7, 0.35, 0.8, 0.5][i], audioCtx.currentTime + 0.1, 0.1); });
}
function land11(x0, y0, w, h) {          // 音の量で動く、夜明けの風景
  let c = drawingContext, t = millis() / 1000, [wa, wi, bi, ca, vo] = lev11; c.save(); c.beginPath(); c.roundRect(x0, y0, w, h, 16); c.clip(); let g = c.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, '#2a1a3c'); g.addColorStop(0.5, '#8a4a6c'); g.addColorStop(0.72, '#dc9a80'); c.fillStyle = g; c.fillRect(x0, y0, w, h);
  noStroke(); for (let q = 3; q >= 0; q--) { fill(255, 226, 178, q ? 26 : 235); ellipse(x0 + w * 0.72, y0 + h * 0.4, 54 + q * 46, 54 + q * 46); }
  let hill = (b, a, f, s, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x0, y0 + h); for (let i = 0; i <= 80; i++) { let u = i / 80; c.lineTo(x0 + w * u, y0 + h * (b - a * Math.sin(u * f + s) - a * 0.4 * Math.sin(u * f * 2.3 + s * 2))); } c.lineTo(x0 + w, y0 + h); c.fill(); }; hill(0.55, 0.06, 5, 0.5, 'rgba(110,60,96,0.75)');
  let nW = 26; for (let i = 0; i < nW; i++) { let q = win11[i], bx = x0 + w * (0.36 + 0.26 * q[0]), bh = h * (0.06 + 0.17 * q[1]), by = y0 + h * 0.62 - bh; fill(64, 36, 70, 230); rect(bx, by, w * 0.024, bh + 10); if (q[2] < 0.35 + 0.6 * vo) { fill(255, 214, 140, 120 + 120 * vo); rect(bx + 4, by + 7, 4, 5); if (q[3] > 0.4) rect(bx + 11, by + 16, 4, 5); } }   // 町と窓あかり
  hill(0.66, 0.045, 7, 2.2, '#5a3258'); for (let i = 0; i < 9; i++) { let bx = x0 + w * (0.04 + 0.034 * i + (i > 5 ? 0.62 : 0)), by = y0 + h * (0.7 - 0.02 * (i % 3)), hh = h * (0.15 + 0.05 * win11[i][1]), sw = (4 + 26 * wi) * Math.sin(t * (0.7 + 0.8 * wi) + i * 0.8); c.strokeStyle = '#341d38'; c.lineWidth = 5; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx, by - hh * 0.6, bx + sw, by - hh); c.stroke(); noStroke(); for (let k = 0; k < 4; k++) { fill(70 + 14 * k, 60 + 16 * k, 84, 225); ellipse(bx + sw * (0.75 + 0.1 * k) + (k - 1.5) * 9, by - hh + (k % 2) * 9, 38 - 3 * k, 34 - 3 * k); } }   // 風にゆれる木
  c.fillStyle = '#3a2440'; c.fillRect(x0, y0 + h * 0.74, w, h * 0.07); stroke(255, 230, 190, 60); strokeWeight(1); for (let i = 0; i < 20; i++) line(x0 + (w * i) / 20, y0 + h * 0.775, x0 + (w * (i + 0.5)) / 20, y0 + h * 0.775);
  for (let i = 0; i < Math.round(9 * ca); i++) { let d = i % 2 ? 1 : -1, u = ((((win11[i][0] + d * t * (0.07 + 0.05 * win11[i][1])) % 1.2) + 1.2) % 1.2) - 0.1, px = x0 + w * u, py = y0 + h * (d > 0 ? 0.792 : 0.757), gr = c.createLinearGradient(px, 0, px - d * 90, 0); gr.addColorStop(0, d > 0 ? 'rgba(255,240,200,0.95)' : 'rgba(255,90,90,0.95)'); gr.addColorStop(1, 'rgba(255,200,160,0)'); c.strokeStyle = gr; c.lineWidth = 5; c.beginPath(); c.moveTo(px, py); c.lineTo(px - d * 90, py); c.stroke(); }   // 車の灯り
  g = c.createLinearGradient(0, y0 + h * 0.81, 0, y0 + h); g.addColorStop(0, '#6d5a86'); g.addColorStop(1, '#2c2444'); c.fillStyle = g; c.fillRect(x0, y0 + h * 0.81, w, h * 0.2); noFill(); for (let i = 0; i < 9; i++) { stroke(200, 220, 236, 40 + 150 * wa); strokeWeight(1 + 1.2 * wa); let pts = []; for (let u = 0; u <= 1.001; u += 0.025) pts.push([x0 + w * u, y0 + h * (0.835 + 0.019 * i) + (1 + 7 * wa) * Math.sin(u * (18 + i * 2) + t * (0.6 + 1.8 * wa) + i) * (0.4 + i * 0.09)]); polyline(pts); }   // 川
  for (let i = 0; i < Math.round(12 * bi); i++) { let u = ((win11[i + 12][0] + t * 0.03 * (0.6 + win11[i + 12][1])) % 1.1) - 0.05, px = x0 + w * u, py = y0 + h * (0.12 + 0.3 * win11[i + 12][2]) + 10 * Math.sin(t * 0.9 + i), f = 7 * Math.sin(t * 6 + i * 2); noFill(); stroke(40, 20, 44); strokeWeight(2.5); arc(px - 9, py, 18, 10 + f, Math.PI, 2 * Math.PI); arc(px + 9, py, 18, 10 + f, Math.PI, 2 * Math.PI); }   // 鳥
  for (let i = 0; i < Math.round(10 * vo); i++) { let px = x0 + w * (0.3 + 0.045 * i), py = y0 + h * 0.735, b = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.7); noStroke(); fill(34, 18, 38); ellipse(px, py - 25, 11, 12); rect(px - 5, py - 19, 10, 20, 4); noFill(); stroke(255, 224, 170, 150 * b); strokeWeight(1.5); arc(px + 9, py - 26, 12 + 9 * b, 12 + 9 * b, -0.8, 0.8); }   // 話す人
  c.restore();
}
function mousePressed() { firstClick(); let y0 = 88 + height * 0.52 + 26, bw = (width * 0.57) / 5, i = Math.floor((mouseX - 30) / bw); if (mouseY > y0 && mouseY < y0 + 70 && i >= 0 && i < 5) { sel11 = i; goal11[i] = clampv((mouseX - 30 - i * bw - 14) / (bw - 38), 0, 1); autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('soundscape', restart11)) return false;
  if (key >= '1' && key <= '5') sel11 = +key - 1; else if (key === UP_ARROW || key === DOWN_ARROW) goal11[sel11] = clampv(goal11[sel11] + (key === UP_ARROW ? 0.1 : -0.1), 0, 1); else if (key === LEFT_ARROW || key === RIGHT_ARROW) { scene11 = (scene11 + (key === RIGHT_ARROW ? 1 : 4)) % 5; goal11 = SCENE11[scene11][1].slice(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 「大通り」に水の音を足すと、点はどちらへ動く？ 車の音の量は変えていないのに、なぜ？（模型の表 GAIN11 を見る）
// 2. 「活気」の角にいちばん近づく混ぜ方をさがそう。「おだやか」の角は？
// 3. ★ GAIN11 の「人の声」の行は、お祭りの日と試験の前の日で同じだろうか。場面に合わせて書きかえよう
// 4. 目をとじて 1 分間、いまいる場所の音を数えよう。8 つのことばで評価すると、点はどこに来る？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let H = Math.SQRT1_2, D = 4 + Math.sqrt(32);
  let a = axes11([5, 1, 5, 1, 5, 1, 3, 3]), b = axes11([1, 5, 1, 5, 1, 5, 3, 3]); check('快い側に全部かたよると P = 1、反対なら −1（出来事はどちらも 0）', near(a[0], 1, 1e-12) && near(b[0], -1, 1e-12) && near(a[1], 0, 1e-12) && near(b[1], 0, 1e-12));
  let v = axes11([5, 1, 3, 3, 5, 1, 5, 1]); check('「活気」のかど：P = E = (4 + 4·cos45°) ÷ (4 + √32) ≒ 0.71（1 にはならない）', near(v[0], (4 + 4 * H) / D, 1e-12) && near(v[1], v[0], 1e-12) && near(v[0], H, 1e-9));
  let h = axes11([4, 2, 3, 2, 4, 3, 5, 1]); check('手計算：P = (2 + 1.414) ÷ 9.657 = 0.354、E = (4 + 0) ÷ 9.657 = 0.414', near(h[0], 0.3536, 5e-4) && near(h[1], 0.4142, 5e-4));
  let ok = true, mx = 0; for (let m = 0; m < 256; m++) { let r = axes11([0, 1, 2, 3, 4, 5, 6, 7].map((k) => ((m >> k) & 1 ? 5 : 1))); mx = Math.max(mx, Math.abs(r[0]), Math.abs(r[1])); if (Math.abs(r[0]) + Math.abs(r[1]) > Math.SQRT2 + 1e-9) ok = false; } check('1〜5 のどんな答えでも −1〜1 の中で、|P| + |E| ≤ √2（届く範囲は八角形）', ok && near(mx, 1, 1e-12));
  let P = (l) => axes11(rate11(l)); check('模型：車だけ ≪ 水だけ（快さ）、人の声を増やすと出来事が増える', P([1, 0, 0, 0, 0])[0] > P([0, 0, 0, 1, 0])[0] + 0.5 && P([0, 0, 0, 0, 1])[1] > P([0, 0, 0, 0, 0])[1] + 0.5);
  check('大通りに水の音を足すと、模型の快さは上がる', P([1, 0.1, 0, 1, 0.35])[0] > P(SCENE11[3][1])[0] + 0.05); let pp = people11(rate11(SCENE11[1][1]), panel11(3)); check('30 人の平均は模型の点から 0.12 以内', near(meanOf(pp.map((q) => q[0])), P(SCENE11[1][1])[0], 0.12) && near(meanOf(pp.map((q) => q[1])), P(SCENE11[1][1])[1], 0.12) && new Set(pp.map((q) => fmtN(q[0], 3))).size > 5);
  check('合成の音は、同じ種なら同じ波で、どれも無音ではない', [0, 1, 2, 3, 4].every((k) => { let x = ambWave(k, 8000, 8000, 0), m = 0; for (let q of x) m = Math.max(m, Math.abs(q)); return m > 0.05 && m < 3 && intHash11(x) === intHash11(ambWave(k, 8000, 8000, 0)); }));
  reportSelfTest();
}
function intHash11(x) { let h = 0; for (let v of x) h = (Math.imul(h, 31) + Math.round(v * 1e5)) | 0; return h; }

// ==================================================
// ここから下は「音の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜のホール：なすび色の暗がり、真ちゅう、ばら色、うすい霧の色）
const HALL = [22, 13, 27];               // 背景（なすび色の暗がり）
const INK = [246, 237, 226];             // 文字（オフホワイト）
const BRASS = [224, 180, 100], ROSE = [236, 126, 152], MIST = [160, 194, 214], PLUM = [150, 104, 172], OKC = [150, 212, 172], BADC = [255, 96, 96];
const DIMC = [180, 164, 184], PANEL = [36, 23, 43], LINEC = [84, 62, 92];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hallBg() {                      // 舞台のあかりのような、まるくやわらかい背景
  background(...HALL);
  let c = drawingContext, g = c.createRadialGradient(width * 0.5, height * 1.05, 40, width * 0.5, height * 1.05, Math.max(width, height) * 0.85);
  g.addColorStop(0, 'rgba(112,52,86,0.42)'); g.addColorStop(0.5, 'rgba(62,32,66,0.25)'); g.addColorStop(1, 'rgba(22,13,27,0)');
  c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(PANEL[0], PANEL[1], PANEL[2], 215); rect(x, y, w, h, r === undefined ? 14 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function glowDot(x, y, r, col, a) {      // ぼんやり光る点
  noStroke(); for (let k = 3; k >= 1; k--) { fill(col[0], col[1], col[2], (a === undefined ? 40 : a) / k); ellipse(x, y, r * (2 + k * 1.1), r * (2 + k * 1.1)); }
  fill(...col); ellipse(x, y, r * 2, r * 2);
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
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h, 6);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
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
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- まわりの音を計算で作る：0 水 1 風 2 鳥 3 車 4 人の声（ことばのない、声のような音）。くり返してもつぎ目が目立たない n 点の波
const AMB_N = ['水', '風', '鳥', '車', '人の声'];
function ambWave(kind, fs, n, seed) {
  let f = Math.floor(n / 8), m = n + f, x = new Float64Array(m), a = 0, b = 0, c = 0; rngPush(9000 + 31 * kind + (seed || 0)); let T = (2 * Math.PI) / n, ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
  if (kind === 2) for (let q = 0; q < 7; q++) {               // さえずり：短く上がり下がりする純音
    let t0 = Math.floor(rnd() * n * 0.85), L = Math.floor(fs * (0.06 + 0.08 * rnd())), f0 = 2400 + 1600 * rnd(), rep = 1 + rndInt(3), p = 0; for (let r = 0; r < rep; r++) for (let i = 0; i < L; i++) { let k = t0 + Math.floor(r * L * 1.35) + i; p += (2 * Math.PI * (f0 + 900 * Math.sin((Math.PI * i) / L))) / fs; if (k < m) x[k] += 0.7 * Math.sin(p) * Math.pow(Math.sin((Math.PI * i) / L), 2); }
  } else if (kind === 4) {                                    // 声のような音：揺れる倍音に、2 つの共鳴の山をかけ、音節ごとに区切る
    for (let w = 0; w < 3; w++) { let f0 = 110 + 60 * w + 20 * rnd(), p = 0, syl = 0, amp = 0, F1 = 500, F2 = 1500, next = 0; for (let i = 0; i < m; i++) { if (i >= next) { next = i + Math.floor(fs * (0.14 + 0.16 * rnd())); syl = rnd() < 0.72 ? 1 : 0; F1 = 300 + 500 * rnd(); F2 = 900 + 1400 * rnd(); f0 *= 0.97 + 0.06 * rnd(); } amp += (syl - amp) * 0.004; p += (2 * Math.PI * f0) / fs; if (amp > 0.01) { let v = 0; for (let h = 1; h <= 14; h++) { let q = h * f0; v += (Math.exp(-Math.pow((q - F1) / 170, 2)) + 0.6 * Math.exp(-Math.pow((q - F2) / 260, 2)) + 0.05) * Math.sin(h * p) / Math.sqrt(h); } x[i] += 0.28 * amp * v; } } }
  } else for (let i = 0; i < m; i++) {
    let w = 2 * rnd() - 1;
    if (kind === 0) { a += 0.55 * (w - a); b += 0.06 * (w - b); x[i] = (a - b) * (0.42 + 0.12 * Math.sin(5 * T * i + ph[0]) + 0.1 * Math.sin(13 * T * i + ph[1]) + 0.08 * Math.sin(29 * T * i + ph[2])); }
    if (kind === 1) { let g = 0.55 + 0.45 * Math.sin(T * i + ph[0]) * Math.sin(2 * T * i + ph[1]); a += (0.02 + 0.05 * g) * (w - a); x[i] = 1.9 * a * g; }
    if (kind === 3) { a += 0.03 * (w - a); b += 0.03 * (a - b); c += 0.25 * (w - c); let g = Math.exp(-Math.pow(((i % n) / n - 0.5) / 0.22, 2)); x[i] = 5.5 * b * (0.5 + 0.7 * g) + 0.16 * c * g + 0.09 * Math.sin((2 * Math.PI * 62 * i) / fs); }
  }
  rngPop(); let o = new Float64Array(n); for (let i = 0; i < n; i++) o[i] = i < f ? x[i] * (i / f) + x[n + i] * (1 - i / f) : x[i]; return o;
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
function playTone(ps, te, dur, atk, vol) {   // ps = [[周波数, 強さ], …] を時刻 te から dur 秒。atk 秒で立ち上がり、最後は 0 へ
  if (!soundOn || !ps.length) return; let t = whenAt(te), g = audioCtx.createGain(), tot = 0; for (let p of ps) tot += p[1];
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(0.6, vol), t + atk); g.gain.setTargetAtTime(Math.min(0.6, vol) * 0.5, t + atk, dur * 0.3); g.gain.setTargetAtTime(0, t + Math.max(atk, dur * 0.8), dur * 0.06 + 0.01); g.connect(masterOut.inlet);
  for (let p of ps) { if (p[0] > 9000) continue; let o = audioCtx.createOscillator(), a = audioCtx.createGain(); o.frequency.value = p[0]; a.gain.value = p[1] / tot; o.connect(a); a.connect(g); o.start(t); o.stop(t + dur * 1.4 + 0.1); }
}
function playBuf(x, fs, te, vol, looped) {   // 計算した波 x をそのまま鳴らす → 止めるための { src, g }
  if (!soundOn) return null; let b = audioCtx.createBuffer(1, x.length, fs), d = b.getChannelData(0), t = whenAt(te); for (let i = 0; i < x.length; i++) d[i] = x[i];
  let src = audioCtx.createBufferSource(), g = audioCtx.createGain(); src.buffer = b; src.loop = !!looped; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(0.8, vol), t + (looped ? 0.08 : 0.002)); src.connect(g); g.connect(masterOut.inlet); src.start(t); return { src, g };
}
function fadeOut(h) { if (!h) return; let t = audioCtx.currentTime; h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, 0.04); h.src.stop(t + 0.35); }
let toneBank = null;
function setBank(ps, vol) {              // 鳴りつづける成分の束。周波数と強さは、なめらかに動かす（ps が空なら静かに）
  if (!audioCtx) return; if (!toneBank) toneBank = [];
  while (toneBank.length < ps.length) { let o = audioCtx.createOscillator(), g = audioCtx.createGain(); g.gain.value = 0; o.connect(g); g.connect(masterOut.inlet); o.start(); toneBank.push({ o, g }); }
  let tot = 0, t = audioCtx.currentTime; for (let p of ps) tot += p[1];
  toneBank.forEach((b, i) => { if (i < ps.length) b.o.frequency.setTargetAtTime(Math.min(12000, ps[i][0]), t, 0.02); b.g.gain.setTargetAtTime(i < ps.length ? (Math.min(0.6, vol) * ps[i][1]) / tot : 0, t, 0.04); });
}
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : audioCtx ? '♪ 音：切（Q で入れる）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? BRASS : DIMC, 13); }
// ---- 共通のキー：A 自動　R はじめから　Q 音　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'q' || key === 'Q') { toggleSound(); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? ROSE : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
