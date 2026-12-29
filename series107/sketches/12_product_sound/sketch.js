// ============================================
// 12 もののたてる音 ─ ドアやボタンの音を「だんだん消える振動」の和で作り、高さと減衰で「しっかり」「安っぽい」の印象を変える。
// 音 = Σ aₖ·e^(−t/τₖ)·sin(2π·fₖ·t)、τₖ = τ·√(f₁/fₖ)（高い成分ほど早く消える）。カチャつき = 少しおくれて来る、小さな高い音。
// 印象は、この教材で決めた模型：低く、短く消え、カチャつかないほど「しっかり」。高く、余韻が長く、カチャつくほど「安っぽい」。
// ← → 高さ　↑↓ 余韻の長さ　C カチャつき　1〜3 もの　スペース・クリック 鳴らす（地図の上なら場所をえらぶ）　A 自動　R はじめから　Q 音　S 画像を保存
// ============================================

const FS12 = 22050;
const OBJ12 = [                          // ★ もの：[名前, 成分の高さの比, 成分の強さ, はじめの f₁, はじめの τ]
  ['ドア', [1, 1.62, 2.43, 3.35, 4.7], [1, 0.7, 0.5, 0.3, 0.2], 110, 0.05], ['ボタン', [1, 2.76, 5.4], [1, 0.5, 0.22], 900, 0.018], ['びんのふた', [1, 1.5, 2.2, 2.9, 4.1], [1, 0.8, 0.7, 0.5, 0.35], 520, 0.12],
];
const FLO12 = 60, FHI12 = 2400, TLO12 = 0.01, THI12 = 0.5;
let obj12 = 0, f12 = 110, tau12 = 0.05, rat12 = 0, wave12 = null, dec12 = 0, hit12 = 0, tNext12 = 0, nAuto12 = 0, img12 = null, pan12 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest(); pan12 = panel12(4); paint12(); restart12();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart12() { nAuto12 = 0; choose12(0); strike12(); }
function choose12(i) { obj12 = i; f12 = OBJ12[i][3]; tau12 = OBJ12[i][4]; rat12 = 0; }
function synth12(o, f1, tau, rat) {      // 設計図 → 波（長さは余韻の 7 倍か 0.25 秒の長いほう）
  let n = Math.ceil(FS12 * Math.min(1.6, Math.max(0.25, 7 * tau))), x = new Float64Array(n), tot = sumOf(o[2]); rngPush(1200);
  o[1].forEach((r, k) => { let f = f1 * r, tk = tau * Math.sqrt(1 / r), a = o[2][k] / tot; if (f < 9000) for (let i = 0; i < n; i++) { let t = i / FS12; if (t > tk * 12) break; x[i] += a * Math.exp(-t / tk) * Math.sin(2 * Math.PI * f * t); } });
  if (rat > 0) for (let q = 0; q < 3; q++) { let i0 = Math.floor((0.035 + 0.028 * q + 0.01 * rnd()) * FS12), f = 2600 + 1800 * rnd(); for (let i = i0; i < Math.min(n, i0 + 0.05 * FS12); i++) { let t = (i - i0) / FS12; x[i] += 0.35 * rat * Math.exp(-t / 0.008) * Math.sin(2 * Math.PI * f * t); } }
  rngPop(); return x;
}
function decayOf12(x, f1) {              // 波から余韻の時間 τ をはかる：1 周期ごとの最大値の対数に直線をあてはめる
  let per = Math.max(4, Math.round(FS12 / f1)), ts = [], ys = [], mx = 0; for (let i = 0; i + per <= x.length; i += per) { let m = 0; for (let j = i; j < i + per; j++) m = Math.max(m, Math.abs(x[j])); mx = Math.max(mx, m); if (m < mx * 0.02) break; ts.push((i + per / 2) / FS12); ys.push(Math.log(m)); }
  if (ts.length < 3) return 0; let a = meanOf(ts), b = meanOf(ys), p = 0, q = 0; ts.forEach((t, i) => { p += (t - a) * (ys[i] - b); q += (t - a) * (t - a); }); return p < 0 ? -q / p : 0;
}
function feel12(f1, tau, rat) {          // 模型：[しっかり, 安っぽい]（0〜1）
  let lo = clampv(-Math.log2(f1 / 380) / 2.66, -1, 1), dr = clampv(Math.log2(tau / 0.07) / 2.83, -1, 1); return [clampv(0.5 + 0.34 * lo - 0.22 * dr - 0.3 * rat, 0, 1), clampv(0.42 - 0.3 * lo + 0.2 * dr + 0.34 * rat, 0, 1)];
}
function panel12(seed) { let o = []; rngPush(1250 + seed); for (let i = 0; i < 30; i++) o.push([0.1 * randn(), 0.1 * randn()]); rngPop(); return o; }
function strike12() { wave12 = synth12(OBJ12[obj12], f12, tau12, rat12); dec12 = decayOf12(wave12, f12); hit12 = nowS(); tNext12 = hit12 + 2.1; playBuf(wave12, FS12, hit12, 0.8, false); }
function paint12() { img12 = createImage(60, 40); img12.loadPixels(); for (let y = 0; y < 40; y++) for (let x = 0; x < 60; x++) { let v = feel12(FLO12 * Math.pow(FHI12 / FLO12, x / 59), THI12 * Math.pow(TLO12 / THI12, y / 39), 0), c = mixCol(mixCol([58, 34, 70], [224, 180, 100], v[0]), [226, 110, 140], clampv((v[1] - 0.4) * 1.3, 0, 1)), i = 4 * (y * 60 + x); for (let k = 0; k < 3; k++) img12.pixels[i + k] = c[k]; img12.pixels[i + 3] = 255; } img12.updatePixels(); }
function map12() { let x = width * 0.54; return { x, y: 118, w: width - x - 40, h: height * 0.36 }; }

function draw() {
  hallBg(); let m = map12(), now = nowS();
  hudTitle('もののたてる音', '← → 高さ　↑↓ 余韻　C カチャつき　1 ドア 2 ボタン 3 びんのふた　スペース・クリック 鳴らす　A 自動　R はじめから　Q 音　S 画像を保存');
  if (autoOn && now > tNext12) { nAuto12++; let k = nAuto12 % 5, i = Math.floor(nAuto12 / 5) % 3; if (k === 0) choose12(i); else { f12 = clampv(OBJ12[i][3] * [1, 1, 3.2, 3.2, 0.7][k], FLO12, FHI12); tau12 = clampv(OBJ12[i][4] * [1, 4, 1, 4, 0.7][k], TLO12, THI12); rat12 = k === 3 ? 1 : 0; } strike12(); }
  let t = now - hit12, v = feel12(f12, tau12, rat12), col = mixCol(BRASS, ROSE, clampv(v[1] - v[0] + 0.5, 0, 1)); thing12(width * 0.25, height * 0.385, Math.min(width * 0.17, height * 0.25), t, col);
  // ---- 左下：波（余韻の形）
  let g = { x: 50, y: height * 0.74, w: width * 0.44, h: height * 0.16, x0: 0, x1: 0.6, y0: -0.8, y1: 0.8 }; plotAxes(g, '時間 [秒]', '音の波と、余韻の輪かく', [0, 0.2, 0.4, 0.6], []); let n = Math.min(wave12.length, Math.floor(0.6 * FS12)), up = [], bin = 24; stroke(...col, 210); strokeWeight(1);
  for (let i = 0; i < n; i += bin) { let a = 9, b = -9; for (let j = i; j < Math.min(n, i + bin); j++) { a = Math.min(a, wave12[j]); b = Math.max(b, wave12[j]); } let px = gX(g, i / FS12); line(px, gY(g, a), px, gY(g, b)); } for (let q = 0; q <= 0.6; q += 0.005) up.push([gX(g, q), gY(g, 0.72 * Math.exp(-q / tau12))]); stroke(...INK, 170); strokeWeight(1.5); polyline(up);
  if (t < 0.6 * 1.6) { stroke(...ROSE); let px = gX(g, t / 1.6); line(px, g.y, px, g.y + g.h); }
  // ---- 右上：高さ × 余韻 の地図
  let c = drawingContext; c.save(); c.beginPath(); c.roundRect(m.x, m.y, m.w, m.h, 12); c.clip(); image(img12, m.x, m.y, m.w, m.h); c.restore(); let X = (f) => m.x + (m.w * Math.log(f / FLO12)) / Math.log(FHI12 / FLO12), Y = (q) => m.y + m.h * (1 - Math.log(q / TLO12) / Math.log(THI12 / TLO12));
  say('長い余韻 ↑', m.x + 14, m.y + 24, HALL, 14); say('高い →', m.x + m.w - 14, m.y + m.h - 14, HALL, 14, RIGHT); say('しっかり', X(95), Y(0.02), HALL, 20, CENTER); say('安っぽい', X(1500), Y(0.25), HALL, 20, CENTER); for (let f of [100, 300, 1000]) say(f + ' Hz', X(f), m.y + m.h + 18, DIMC, 12, CENTER); for (let q of [0.02, 0.1, 0.4]) say(q * 1000 + ' ms', m.x - 8, Y(q) + 4, DIMC, 12, RIGHT);
  OBJ12.forEach((o, i) => { noFill(); stroke(...HALL, 180); strokeWeight(1.5); ellipse(X(o[3]), Y(o[4]), 14, 14); say(o[0], X(o[3]) + 12, Y(o[4]) + 5, HALL, 12); }); glowDot(X(f12), Y(tau12), 9, INK, 80); say('この教材で決めた模型の地図（金色 = しっかり、ばら色 = 安っぽい）', m.x, m.y - 10, DIMC, 13);
  // ---- 右下：印象の棒と、30 人の合成の評価
  let y = m.y + m.h + 62; [['しっかりしている', v[0], BRASS, 0], ['安っぽい', v[1], ROSE, 1]].forEach(([nm, q, cc, k], i) => { let yy = y + i * 58, bx = m.x + 140, bw = m.w - 200; say(nm, m.x, yy, INK, 16); hbar(bx, yy - 13, bw, 16, q, cc); for (let p of pan12) { noStroke(); fill(...DIMC, 150); ellipse(bx + bw * clampv(q + p[k], 0, 1), yy + 18 + (p[1 - k] * 40) % 6, 5, 5); } say(fmtN(q), m.x + m.w, yy, INK, 15, RIGHT); });
  say(OBJ12[obj12][0] + '　高さ f₁ = ' + fmtN(f12, 0) + ' Hz　余韻 τ = ' + fmtN(tau12 * 1000, 0) + ' ms　カチャつき ' + (rat12 ? 'あり' : 'なし'), m.x, y + 126, INK, 15); say('波からはかった余韻 ' + fmtN(dec12 * 1000, 0) + ' ms（いろいろな成分をまとめた値）', m.x, y + 150, DIMC, 13);
  sayBox('小さな点 = 合成の評価者 30 人。「しっかり」と「安っぽい」の感じ方は、ものや場面、人によって変わる。軽い音が合うものもある。', m.x, y + 178, m.w, DIMC, 13); soundBadge(); autoBadge(); drawSelfTest();
}
function thing12(cx, cy, R, t, col) {     // もの：打った瞬間から、余韻の長さに合わせて波紋がひろがり、ゆれが消えていく（スローモーション）
  let e = Math.exp(-t / Math.max(0.25, tau12 * 5)), wob = 5 * e * Math.sin(t * (9 + 3 * Math.log2(f12 / 60))), c = drawingContext; for (let k = 0; k < 5; k++) { let r = R * (1.05 + (t * 0.7 - k * 0.1)); if (t * 0.7 - k * 0.1 > 0 && cy - r > 78) { noFill(); stroke(...col, 150 * e * (1 - k * 0.17)); strokeWeight(3 - k * 0.4); ellipse(cx, cy, 2 * r, 2 * r); } }
  let gr = (x0, y0, x1, y1, a, b) => { let g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }; c.save(); c.shadowColor = `rgba(${col.map(Math.round)},${0.25 + 0.6 * e})`; c.shadowBlur = 18 + 40 * e;
  if (obj12 === 0) { let w = R * 1.05, h = R * 1.9; c.fillStyle = gr(cx - w / 2, 0, cx + w / 2, 0, '#6d3b4c', '#a35c60'); c.beginPath(); c.roundRect(cx - w / 2 + wob, cy - h / 2, w, h, 10); c.fill(); c.shadowBlur = 0; c.strokeStyle = 'rgba(40,18,32,0.55)'; c.lineWidth = 4; for (let q of [-1, 1]) { c.beginPath(); c.roundRect(cx - w * 0.36 + wob, cy + (q < 0 ? -h * 0.43 : h * 0.06), w * 0.72, h * 0.37, 8); c.stroke(); } c.fillStyle = '#f0cd86'; c.beginPath(); c.arc(cx + w * 0.38 + wob, cy + h * 0.015, 11, 0, 7); c.fill(); }
  else if (obj12 === 1) { let w = R * 1.3, d = 16 * Math.exp(-t / 0.12); c.fillStyle = '#3c2546'; c.beginPath(); c.roundRect(cx - w * 0.62, cy - w * 0.52, w * 1.24, w * 1.16, 34); c.fill(); c.shadowBlur = 0; c.fillStyle = '#8a5a34'; c.beginPath(); c.roundRect(cx - w * 0.42, cy - w * 0.34 + 14, w * 0.84, w * 0.78, 28); c.fill(); c.fillStyle = gr(0, cy - w * 0.4, 0, cy + w * 0.4, '#f6d999', '#cf9a52'); c.beginPath(); c.roundRect(cx - w * 0.42, cy - w * 0.4 + d, w * 0.84, w * 0.78, 28); c.fill(); c.strokeStyle = 'rgba(70,36,40,0.7)'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.arc(cx, cy + d - 2, w * 0.17, -0.9, Math.PI + 0.9); c.moveTo(cx, cy - w * 0.21 + d); c.lineTo(cx, cy - w * 0.05 + d); c.stroke(); }
  else { let w = R * 0.95, lift = 26 * Math.exp(-t / 0.1); c.fillStyle = gr(cx - w / 2, 0, cx + w / 2, 0, 'rgba(160,194,214,0.6)', 'rgba(160,194,214,0.22)'); c.beginPath(); c.roundRect(cx - w * 0.55, cy - R * 0.5, w * 1.1, R * 1.4, 30); c.fill(); c.shadowBlur = 0; c.fillStyle = 'rgba(224,150,110,0.75)'; c.beginPath(); c.roundRect(cx - w * 0.5, cy + R * 0.02, w, R * 0.83, 24); c.fill(); c.translate(cx, cy - R * 0.62 - lift); c.rotate(wob * 0.012); c.fillStyle = gr(-w / 2, 0, w / 2, 0, '#c79048', '#f3d391'); c.beginPath(); c.roundRect(-w * 0.52, -R * 0.13, w * 1.04, R * 0.28, 8); c.fill(); }
  c.restore(); say(OBJ12[obj12][0], cx, cy + R * 1.18, INK, 20, CENTER);
}
function mousePressed() { firstClick(); let m = map12(); if (mouseX > m.x && mouseX < m.x + m.w && mouseY > m.y && mouseY < m.y + m.h) { autoOn = false; f12 = FLO12 * Math.pow(FHI12 / FLO12, (mouseX - m.x) / m.w); tau12 = TLO12 * Math.pow(THI12 / TLO12, 1 - (mouseY - m.y) / m.h); } strike12(); return false; }
function keyPressed() {
  if (commonKey('product_sound', restart12)) return false;
  if (key === LEFT_ARROW || key === RIGHT_ARROW) f12 = clampv(f12 * (key === RIGHT_ARROW ? 1.15 : 1 / 1.15), FLO12, FHI12); else if (key === UP_ARROW || key === DOWN_ARROW) tau12 = clampv(tau12 * (key === UP_ARROW ? 1.2 : 1 / 1.2), TLO12, THI12);
  else if (key === 'c' || key === 'C') rat12 = 1 - rat12; else if (key >= '1' && key <= '3') choose12(+key - 1); else if (key !== ' ') return false; autoOn = false; strike12(); return false;
}

// やってみよう
// 1. ドアの高さはそのままで、余韻だけを長くしよう。どんな大きさ・材料のドアに聞こえる？
// 2. C のカチャつきは、小さな音なのに印象を大きく変える。本物のドアでは、何がカチャつくのだろう
// 3. ★ OBJ12 に「コップ」や「引き出し」を足そう。成分の高さの比を変えると、材料の感じが変わる
// 4. 「しっかり」が合わないものは？（玩具、非常口、のれん…）合うことばを考えて、feel12 を書きかえよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let one = ['', [1], [1], 0, 0], ok = true, vals = []; for (let [f, q] of [[200, 0.05], [200, 0.2], [900, 0.03], [440, 0.12]]) { let d = decayOf12(synth12(one, f, q, 0), f); vals.push(fmtN(d * 1000, 0)); if (Math.abs(d / q - 1) > 0.05) ok = false; }
  check('成分 1 つの音からはかった余韻は、設計の 50・200・30・120 ms と ±5 % で一致（' + vals.join('、') + '）', ok);
  let x = synth12(OBJ12[0], 110, 0.05, 0), en = (a, b) => { let s = 0; for (let i = Math.floor(a * FS12); i < b * FS12; i++) s += x[i] * x[i]; return s; }; check('ドアの音は、あとになるほど小さい（はじめの 50 ms > 次の 50 ms > その次）', en(0, 0.05) > en(0.05, 0.1) && en(0.05, 0.1) > en(0.1, 0.15) && en(0, 0.05) > 1);
  check('高い成分ほど早く消える（2.25 倍の高さなら、余韻は 1/1.5）', near(decayOf12(synth12(['', [2.25], [1], 0, 0], 200, 0.09, 0), 450), 0.06, 0.003) && near(decayOf12(synth12(one, 200, 0.09, 0), 200), 0.09, 0.0045));
  let mono = true; for (let i = 0; i < 12; i++) { let f = 80 * Math.pow(1.25, i), a = feel12(f, 0.08, 0), b = feel12(f * 1.25, 0.08, 0), c = feel12(f, 0.12, 0); if (b[0] > a[0] + 1e-12 || b[1] < a[1] - 1e-12 || c[0] > a[0] + 1e-12 || c[1] < a[1] - 1e-12) mono = false; } check('模型：高くする・余韻をのばすと「しっかり」は上がらず、「安っぽい」は下がらない', mono);
  let r0 = feel12(200, 0.05, 0), r1 = feel12(200, 0.05, 1), h = feel12(1600, 0.05, 0); check('カチャつきと高さは、どちらも「しっかり」を 0.2 以上下げる', r0[0] - r1[0] > 0.2 && r0[0] - h[0] > 0.2);
  let q = synth12(OBJ12[2], 520, 0.12, 1), q0 = synth12(OBJ12[2], 520, 0.12, 0), pk = 0, df = 0; q.forEach((v, i) => { pk = Math.max(pk, Math.abs(v)); df = Math.max(df, Math.abs(v - q0[i])); }); check('波の大きさは 1.4 以下で、カチャつきは 0.035 秒より後にだけ足される', pk < 1.4 && df > 0.1 && q.slice(0, Math.floor(0.034 * FS12)).every((v, i) => v === q0[i]));
  reportSelfTest();
}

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
