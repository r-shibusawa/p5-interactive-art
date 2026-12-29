// ============================================
// 12 ごちゃごちゃ感 ─ 棚の「ごちゃごちゃ」を 5 つの量で数え、片づけの 1 手ごとに下がるようすを見る。
//   傾き（まっすぐからのずれ）・段差（となりとの高さの差）・色のちがい（となりとの ΔE）・線の多さ（輪郭の長さ）・小物の数
// 5 つの量に重みをかけて足した「ごちゃごちゃ度」（はじめの棚 = 100）は、この教材で決めた模型。
// 0〜4 どこまで片づけるか（1 まっすぐに 2 色で棚を分ける 3 高さの順 4 小物をかごへ）
// N 別の棚　B まっ白な棚とくらべる　A 自動　R 最初から　S 画像を保存
// （片づいた部屋が、だれにとっても落ち着く部屋とはかぎらない）
// ============================================

const W12 = [['傾き', 0.2], ['段差', 0.2], ['色のちがい', 0.3], ['線の多さ', 0.15], ['小物の数', 0.15]];   // ★ [量, 重み]（合計 1）
const STEP12 = ['ちらかった棚', '1 まっすぐに', '2 色で棚を分ける', '3 高さの順に', '4 小物をかごへ'];
const NS12 = 4, NI12 = 11, SW12 = 100;   // 4 段、1 段に 11 個、棚の幅 100
let lev12 = 0, seed12 = 1, plain12 = false, auto12 = true, tm12 = 0, stages12 = [], cur12 = [], base12 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll12();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll12() { seed12 = 1; lev12 = 0; plain12 = false; auto12 = true; tm12 = 0; reshelf12(); }
function reshelf12() { stages12 = tidy12(makeShelf12(seed12)); base12 = raw12(stages12[0]); cur12 = stages12[lev12].map((o) => ({ ...o })); }
function makeShelf12(seed) {             // 品物：id、種類（0 本、1 びん、2 小物）、幅、高さ、色、傾き。段 s と順番 k
  rngPush(1200 + seed); let o = [], hues = [30, 80, 165, 285];
  for (let i = 0; i < NS12 * NI12; i++) {
    let u = rnd(), type = u < 0.55 ? 0 : u < 0.78 ? 1 : 2, w = type === 0 ? rndRange(4, 7) : type === 1 ? rndRange(6, 8.5) : rndRange(4, 6), h = type === 0 ? rndRange(13, 21) : type === 1 ? rndRange(9, 16) : rndRange(4, 7);
    let hu = hues[rndInt(4)] + 14 * randn(), lab = safeLch(rndRange(34, 82), rndRange(14, 52), hu), tilt = type === 0 ? 7 * randn() : 0.8 * randn(); o.push({ id: i, type, w, h, lab, hu: hueDeg(lab), tilt: clampv(tilt, -14, 14), s: Math.floor(i / NI12), k: i % NI12, hid: 0 });
  }
  rngPop(); return place12(o);
}
function place12(items) {                // 順番から横の位置を決める（あきは、品物のあいだに等しく）
  let o = items.map((q) => ({ ...q }));
  for (let s = 0; s < NS12; s++) { let r = o.filter((q) => q.s === s && !q.hid).sort((a, b) => a.k - b.k), bas = o.some((q) => q.s === s && q.hid) ? 17 : 0, free = SW12 - bas - sumOf(r.map((q) => q.w)), gap = clampv(free / (r.length + 1), 0.2, 2.2), x = gap; for (let q of r) { q.x = x + q.w / 2; x += q.w + gap; } for (let q of o) if (q.s === s && q.hid) q.x = SW12 - 9; }
  return o;
}
function tidy12(o0) {                    // 5 段階：[はじめ, まっすぐ, 色で分ける, 高さの順, 小物をかごへ]
  let a = place12(o0.map((q) => ({ ...q, tilt: 0 }))), by = a.map((q) => ({ ...q })).sort((p, q) => p.hu - q.hu || p.id - q.id); by.forEach((q, i) => { q.s = Math.floor(i / NI12); q.k = i % NI12; }); let b = place12(by.sort((p, q) => p.id - q.id));
  let c = b.map((q) => ({ ...q })); for (let s = 0; s < NS12; s++) c.filter((q) => q.s === s).sort((p, q) => q.h - p.h || p.id - q.id).forEach((q, i) => (q.k = i)); c = place12(c);
  let d = place12(c.map((q) => ({ ...q, hid: q.type === 2 ? 1 : 0 }))); return [o0, a, b, c, d];
}
function raw12(o) {                      // 5 つの量をそのまま数える
  let t = 0, st = 0, c = 0, nc = 0, ln12 = 0, vis = o.filter((q) => !q.hid);
  for (let s = 0; s < NS12; s++) { let r = vis.filter((q) => q.s === s).sort((a, b) => a.k - b.k); for (let i = 1; i < r.length; i++) { st += Math.abs(r[i].h - r[i - 1].h); c += deltaE(r[i].lab, r[i - 1].lab); nc++; } if (o.some((q) => q.s === s && q.hid)) ln12 += 2 * (16 + 9); }
  for (let q of vis) { t += Math.abs(q.tilt); ln12 += 2 * (q.w + q.h); } return [t / o.length, st, nc ? c / nc : 0, ln12, vis.filter((q) => q.type === 2).length];
}
function clutter12(o, b) { let r = raw12(o), v = r.map((q, i) => (b[i] > 0 ? q / b[i] : 0)); return { raw: r, v, total: 100 * sumOf(v.map((q, i) => q * W12[i][1])) }; }   // はじめの棚を 100 とする

function draw() {
  glazeBg();
  let dt = Math.min(0.05, deltaTime / 1000);
  if (auto12) { tm12 += dt; if (tm12 > 2.8) { tm12 = 0; lev12 = (lev12 + 1) % 5; if (lev12 === 0) { seed12++; reshelf12(); } } }
  let T = stages12[lev12], f = Math.min(1, dt * 4.5); cur12.forEach((q, i) => { let g = T[i]; q.x += (g.x - q.x) * f; q.tilt += (g.tilt - q.tilt) * f; q.yy = q.yy === undefined ? g.s : q.yy + (g.s - q.yy) * f; q.fade = (q.fade || 0) + (g.hid - (q.fade || 0)) * f; });
  hudTitle('ごちゃごちゃ感：数えて、片づけて、くらべる', '0〜4 どこまで片づけるか（' + STEP12[lev12] + '）　N 別の棚　B 色をなくす' + (plain12 ? '（いま白黒）' : '') + '　A 自動' + (auto12 ? '（動いています）' : '') + '　R 最初から　S 画像を保存');
  // ---- 棚
  let x0 = 46, y0 = 100, bw = width * 0.52, bh = height - 160, k = (bw - 24) / SW12, sh = (bh - 12) / NS12, kh = Math.min(k, (sh - 26) / 21); noStroke(); fill(176, 140, 104); rect(x0, y0, bw, bh, 6); fill(246, 240, 228); for (let s = 0; s < NS12; s++) rect(x0 + 12, y0 + 12 + s * sh, bw - 24, sh - 12);
  for (let q of cur12) {
    if (q.fade > 0.97) continue; let px = x0 + 12 + q.x * k, py = y0 + (q.yy + 1) * sh, w = q.w * k, h = q.h * kh, c = labCol(plain12 ? [q.lab[0], 0, 0] : q.lab), al = 255 * (1 - q.fade), dk = c.map((v) => v * 0.72);
    push(); translate(px, py); rotate((q.tilt * Math.PI) / 180); noStroke(); fill(...c, al);
    if (q.type === 0) { rect(-w / 2, -h, w, h, 2); fill(...dk, al); rect(-w / 2, -h * 0.86, w, h * 0.05); rect(-w / 2, -h * 0.2, w, h * 0.04); fill(250, 247, 240, al * 0.8); rect(-w * 0.2, -h * 0.72, w * 0.4, h * 0.36); }
    else if (q.type === 1) { rect(-w / 2, -h * 0.76, w, h * 0.76, 7); rect(-w * 0.27, -h, w * 0.54, h * 0.3, 3); fill(255, 255, 255, al * 0.35); rect(-w * 0.36, -h * 0.62, w * 0.14, h * 0.46, 4); }
    else { circle(0, -h / 2, Math.min(w, h)); fill(...dk, al); circle(0, -h / 2, Math.min(w, h) * 0.36); }
    pop();
  }
  for (let s = 0; s < NS12; s++) { let a = T.some((q) => q.s === s && q.hid), m = cur12.filter((q, i) => T[i].s === s && T[i].hid), al = a ? 255 * Math.max(0, ...m.map((q) => q.fade)) : 0; if (al > 2) { let px = x0 + 12 + (SW12 - 17) * k, py = y0 + (s + 1) * sh, w = 16 * k, h = 9 * kh; noStroke(); fill(206, 184, 146, al); rect(px, py - h, w, h, 3, 3, 9, 9); stroke(176, 150, 110, al); strokeWeight(1.2); for (let i = 1; i < 4; i++) line(px + 4, py - (h * i) / 4, px + w - 4, py - (h * i) / 4); } }
  // ---- 右：5 つの量と、ごちゃごちゃ度
  let gx = x0 + bw + 60, w = width - gx - 46, now = clutter12(T, base12); note('5 つの量（はじめの棚を 1 として）', gx, 118, INK, 16); let un = ['° 平均', ' cm 合計', ' ΔE 平均', ' cm 合計', ' 個'];
  W12.forEach((q, i) => { let y = 152 + i * 44; note(q[0], gx, y, INK, 14); noteR(fmtN(now.raw[i], i === 4 ? 0 : 1) + un[i] + '　× 重み ' + q[1], gx + w, y, DIMC, 13); noStroke(); fill(...LINEC); rect(gx, y + 8, w, 11, 5); fill(...[IRON, AMBERC, COBALT, CELADON, DIMC][i]); rect(gx, y + 8, Math.max(3, (w * clampv(now.v[i], 0, 1.25)) / 1.25), 11, 5); });
  let y = 416; note('ごちゃごちゃ度', gx, y, INK, 18); note(fmtN(now.total, 0), gx + 150, y + 6, IRON, 44); note('/ 100', gx + 150 + (now.total > 99.5 ? 84 : 58), y + 4, DIMC, 16);
  let g = { x: gx + 34, y: y + 52, w: w - 44, h: height - y - 52 - 130, x0: -0.6, x1: 4.6, y0: 0, y1: 118 }; plotAxes(g, '', '片づけの 1 手ごとに', [], [0, 50, 100]); let cw = g.w / 5.2;
  stages12.forEach((o, i) => { let c = clutter12(o, base12), b = 0; W12.forEach((q, j) => { let v = 100 * c.v[j] * q[1], a = gY(g, b), z = gY(g, b + v); noStroke(); fill(...[IRON, AMBERC, COBALT, CELADON, DIMC][j], i === lev12 ? 255 : 110); rect(gX(g, i) - cw * 0.34, z, cw * 0.68, a - z); b += v; }); noteC(fmtN(c.total, 0), gX(g, i), gY(g, b) - 6, i === lev12 ? IRON : DIMC, 14); noteC(['はじめ', 'まっすぐ', '色で分ける', '高さの順', 'かごへ'][i], gX(g, i), g.y + g.h + 20, i === lev12 ? INK : DIMC, 12); });
  note('重みと合計の式は、この教材で決めた模型。', gx, height - 78); note('「ちらかっているほうが落ち着く」人もいる。低いほど良い、ではない', gx, height - 58);
  drawSelfTest();
}
function mousePressed() { auto12 = false; lev12 = (lev12 + 1) % 5; }
function keyPressed() {
  if (key >= '0' && key <= '4') { lev12 = +key; auto12 = false; }
  if (key === 'n' || key === 'N') { seed12++; reshelf12(); }
  if (key === 'b' || key === 'B') plain12 = !plain12;
  if (key === 'a' || key === 'A') { auto12 = !auto12; tm12 = 0; }
  if (key === 'r' || key === 'R') resetAll12();
  if (key === 's' || key === 'S') saveCanvas('visual_clutter', 'png');
  return false;
}

// やってみよう
// 1. 0 → 4 と進めて、合計がいちばん下がる 1 手を見つけよう。N で別の棚にしても同じ？
// 2. B で色をなくすと、目で感じるごちゃごちゃ感はどう変わる？
// 3. 小物が 1 個だけの段に、かごを置くとどうなる？　（かごの輪郭のほうが長いので「線の多さ」は増えることがある）
// 4. ★ W12 の重みを変えて（合計は 1 に）、あなたの感じ方に近い順番になるようにしよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let down = true, each = [true, true, true, true], keep = true, inside = true, same = true, minStep = true;
  for (let s = 1; s <= 25; s++) {
    let st = tidy12(makeShelf12(s)), b = raw12(st[0]), t = st.map((o) => clutter12(o, b).total); for (let i = 1; i < 5; i++) if (!(t[i] < t[i - 1])) down = false; if (!near(t[0], 100, 1e-9)) same = false;
    let r = st.map(raw12); if (r[1][0] !== 0 || !(b[0] > 1)) each[0] = false; if (!(r[2][2] < r[1][2])) each[1] = false; if (!(r[3][1] < 0.5 * r[2][1])) each[2] = false; if (r[4][4] !== 0 || !(r[0][4] > 0)) each[3] = false;
    for (let o of st) { if (o.length !== 44 || new Set(o.map((q) => q.id)).size !== 44) keep = false; for (let q of o) if (!q.hid && !(q.x - q.w / 2 >= 0 && q.x + q.w / 2 <= SW12)) inside = false; }
    for (let k = 0; k < NS12; k++) { let h = st[3].filter((q) => q.s === k).map((q) => q.h), so = st[3].filter((q) => q.s === k).sort((a, c) => a.k - c.k), sum12 = 0; for (let i = 1; i < so.length; i++) sum12 += Math.abs(so[i].h - so[i - 1].h); if (!near(sum12, Math.max(...h) - Math.min(...h), 1e-9)) minStep = false; }
  }
  check('25 の棚で、片づけの 1 手ごとにごちゃごちゃ度が必ず下がる（はじめは 100）', down && same); check('まっすぐにすると傾きは 0 になる', each[0]);
  check('色で棚を分けると、となりとの色の差が減る', each[1]); check('高さの順にすると段差の合計は「最大 − 最小」になる（これより小さくできない）', minStep && each[2]);
  check('かごに入れると、見える小物は 0 個になる', each[3]); check('片づけても品物は 44 個のまま、棚からはみ出さない', keep && inside); check('重みの合計は 1', near(sumOf(W12.map((q) => q[1])), 1, 1e-12));
  reportSelfTest();
}

// ==================================================
// ここから下は「印象の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（釉薬：灰白の地、鉄の茶色の文字、青磁とコバルト）
const ASHW = [238, 234, 224];            // 背景（灰白の釉薬）
const INK = [58, 42, 34];                // 文字（濃い鉄の茶色）
const CELADON = [92, 142, 124], COBALT = [40, 82, 150], IRON = [166, 88, 48], AMBERC = [196, 148, 62], OKC = [46, 118, 86], BADC = [190, 40, 40];
const DIMC = [112, 97, 85], PANEL = [249, 246, 239], LINEC = [208, 200, 185];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function glazeBg() { background(...ASHW); }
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
// ---- 色の計算：sRGB（0〜1）↔ XYZ（D65）↔ CIELAB。画面で出せない色は切りつめず、そのまま返す（inGamut で調べる）
const RGB2XYZ = [[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.072175], [0.0193339, 0.119192, 0.9503041]];
const XYZW = RGB2XYZ.map((r) => r[0] + r[1] + r[2]);                             // 白 (1, 1, 1) の XYZ
const XYZ2RGB = (function (m) {                                                  // 3 × 3 の逆行列（余因子）
  let c = (i, j) => { let a = (i + 1) % 3, b = (i + 2) % 3, p = (j + 1) % 3, q = (j + 2) % 3; return m[a][p] * m[b][q] - m[a][q] * m[b][p]; };
  let det = m[0][0] * c(0, 0) + m[0][1] * c(0, 1) + m[0][2] * c(0, 2);
  return [0, 1, 2].map((i) => [0, 1, 2].map((j) => c(j, i) / det));
})(RGB2XYZ);
function toLin(v) { return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
function fromLin(v) { return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; }
function rgbToLab(c) {                   // [r, g, b]（0〜1）→ [L*, a*, b*]
  let l = c.map(toLin), f = RGB2XYZ.map((r, i) => { let t = (r[0] * l[0] + r[1] * l[1] + r[2] * l[2]) / XYZW[i]; return t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116; });
  return [116 * f[1] - 16, 500 * (f[0] - f[1]), 200 * (f[1] - f[2])];
}
function labToRgb(q) {                   // [L*, a*, b*] → [r, g, b]。0〜1 の外なら、画面で出せない色
  let fy = (q[0] + 16) / 116, x = [fy + q[1] / 500, fy, fy - q[2] / 200].map((f, i) => (f > 6 / 29 ? f * f * f : (116 * f - 16) / (24389 / 27)) * XYZW[i]);
  return XYZ2RGB.map((r) => fromLin(r[0] * x[0] + r[1] * x[1] + r[2] * x[2]));
}
function inGamut(q) { let c = labToRgb(q); return c.every((v) => v >= -1e-6 && v <= 1 + 1e-6); }
function chromaOf(q) { return Math.hypot(q[1], q[2]); }                          // あざやかさ C*
function hueDeg(q) { let h = (Math.atan2(q[2], q[1]) * 180) / Math.PI; return h < 0 ? h + 360 : h; }   // 色あい h [度]
function lchLab(l, c, h) { return [l, c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)]; }
function safeLch(l, c, h) {              // 出せない色なら、明るさと色あいはそのままで、あざやかさだけを下げる（二分法）
  let q = lchLab(l, c, h); if (inGamut(q)) return q;
  let lo = 0, hi = c; for (let k = 0; k < 24; k++) { let m = (lo + hi) / 2; if (inGamut(lchLab(l, m, h))) lo = m; else hi = m; }
  return lchLab(l, lo, h);
}
function labCol(q) { return labToRgb(q).map((v) => 255 * clampv(v, 0, 1)); }     // fill 用の [r, g, b]（0〜255）
function deltaE(p, q) { return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }   // 色の差（CIE 1976）
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
