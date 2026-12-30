// ============================================
// 15 まわりの色の印象（📷 おまけ） ─ 景色の色を 5 色にまとめ、面積で重みづけて、3 つの式（活動・重さ・あたたかさ）の値を出す。
// 色をまとめるのは k 平均法（CIELAB の中で、近い色どうしを集める）。色空間とパレットは series84。
// はじめは合成の景色。C を押すとカメラの色を使う（許可が必要。使えないときは合成の景色のまま）。
// カメラでは色だけを 40 × 30 マスにあらくして使う。顔は調べない。映像は保存も送信もしない。
// N 次の景色　C カメラ　F 止める　K 色の数　A 自動　R 最初から　S 画像を保存
// （ことばの場所は、この教材で決めた模型。その場所や、そこにいる人の気持ちを言い当てるものではない）
// ============================================

const GW15 = 40, GH15 = 30, SCN15 = ['海辺', '森', '夕やけ', '雪の町'];
// ★ ことばの場所：[ことば, 活動, 重さ, あたたかさ]（この教材で決めた模型）
const WORD15 = [['しっとり', -0.9, 1.0, -0.2], ['すがすがしい', 0.5, -0.5, -0.9], ['にぎやか', 1.4, 0.2, 0.7], ['ほのぼの', -0.2, -0.5, 0.5], ['ひっそり', -1.1, 0.0, -0.4], ['どっしり', 0.4, 1.6, 0.0], ['あかあか', 0.9, 0.6, 1.0], ['さっぱり', 0.4, -1.1, -0.5], ['きりり', 0.4, 0.8, -0.9]];
let scene15 = 0, kc15 = 5, camOn15 = false, frozen15 = false, auto15 = true, tm15 = 0, cap15 = null, grid15 = [], pal15 = [], show15 = [0, 0, 0], msg15 = '', liveOld15 = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll15();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll15() { scene15 = 0; kc15 = 5; frozen15 = false; auto15 = true; tm15 = 0; msg15 = ''; camOff15(); grid15 = makeScene15(0, 0); pal15 = palette15(grid15, kc15, null); show15 = mix15(pal15); }
function camOff15() { camOn15 = false; if (cap15) { try { let el = cap15.elt, halt = () => { let s = el && el.srcObject; if (s) for (let t of s.getTracks()) t.stop(); }; halt(); if (el) el.addEventListener('loadedmetadata', halt); cap15.remove(); } catch (e) { msg15 = ''; } cap15 = null; } }
function camStart15() { try { cap15 = createCapture(VIDEO, { flipped: true }); cap15.size(160, 120); cap15.hide(); camOn15 = true; msg15 = ''; } catch (e) { cap15 = null; camOn15 = false; msg15 = 'カメラが使えないので、合成の景色で動いています'; } }
function camGrid15() {                   // カメラの色を 40 × 30 マスに。まだ映っていなければ null
  if (!cap15 || !(cap15.width > 0)) return null; let el = cap15.elt; if (!el || !(el.readyState >= 2) || !(el.videoWidth > 0)) return null;
  cap15.loadPixels(); let n = cap15.pixels ? cap15.pixels.length / 4 : 0; if (n < GW15 * GH15) return null; let W = Math.max(1, Math.round(Math.sqrt((n * cap15.width) / cap15.height))), H = Math.floor(n / W), out = [];
  for (let y = 0; y < GH15; y++) for (let x = 0; x < GW15; x++) { let c = [0, 0, 0]; for (let q = 0; q < 4; q++) { let px = Math.min(W - 1, Math.floor(((x + 0.25 + 0.5 * (q % 2)) * W) / GW15)), py = Math.min(H - 1, Math.floor(((y + 0.25 + 0.5 * (q >> 1)) * H) / GH15)), i = 4 * (py * W + px); for (let j = 0; j < 3; j++) c[j] += cap15.pixels[i + j] / 1020; } out.push(rgbToLab(c)); }
  return out;
}
function makeScene15(k, t) {             // 合成の景色：マスごとの Lab。t でゆっくり動く
  rngPush(1500 + k); let o = [], hs = []; for (let i = 0; i < GW15; i++) hs.push(rnd());
  for (let y = 0; y < GH15; y++) for (let x = 0; x < GW15; x++) {
    let u = x / GW15, v = y / GH15, n = 2.2 * randn(), c;
    if (k === 0) c = v < 0.45 ? [86 - 14 * v + n, 26 - 20 * v, 235] : v < 0.72 ? [48 + 26 * (v - 0.45) + 7 * Math.sin(38 * v + 7 * u + 2 * t) + n, 30, 232 - 40 * (v - 0.45)] : [82 + n, 20, 82];
    if (k === 1) { let g = Math.sin(9 * u + 5 * v + 0.6 * t) + Math.sin(17 * u - 11 * v); c = v > 0.82 ? [32 + n, 22, 70] : Math.abs(((u * 7) % 1) - 0.5) < 0.09 && v > 0.3 ? [28 + n, 14, 55] : [42 + 11 * g + n, 32 + 5 * g, 128 - 10 * g]; }
    if (k === 2) { let d = Math.hypot((u - 0.5) * 1.33, v - 0.56); c = d < 0.12 ? [90, 44, 88] : v > 0.68 ? [24 + 10 * Math.max(0, Math.sin(40 * v + 3 * t)) * (Math.abs(u - 0.5) < 0.16 ? 3 : 0.5) + n, 28, 30] : [76 - 60 * Math.abs(v - 0.6) + n, 58 - 20 * Math.abs(v - 0.5), 62 - 60 * (0.6 - v)]; }
    if (k === 3) { let top = 0.42 + 0.3 * hs[Math.floor(x / 5)], roof = v > top - 0.07 && v <= top; c = v > 0.86 ? [94 + 0.4 * n, 3, 250] : roof ? [95, 2, 250] : v > top ? ((x % 5 === 1 || x % 5 === 3) && y % 4 === 1 ? [84, 42, 82] : [50 + 14 * hs[Math.floor(x / 5) + 9] + 0.5 * n, 10, 40 + 240 * hs[Math.floor(x / 5) + 18]]) : [74 + 10 * v + 0.6 * n, 9, 262]; if (v <= top && Math.sin(x * 12.9 + Math.floor(y - 3 * t) * 78.2) > 0.965) c = [96, 1, 250]; }
    o.push(safeLch(clampv(c[0], 6, 97), Math.max(0, c[1]), c[2]));
  }
  rngPop(); return o;
}
function palette15(px, k, old) {         // k 平均法。はじめの中心は、いちばん明るい色から順に「いちばん遠い色」。前の答えがあればそこから
  let cs = []; if (old && old.length === k) cs = old.map((p) => p.lab.slice()); else { cs.push(px[argMax(px.map((q) => q[0]))].slice()); while (cs.length < k) cs.push(px[argMax(px.map((q) => Math.min(...cs.map((c) => deltaE(q, c)))))].slice()); }
  let n = []; for (let it = 0; it < (old ? 3 : 12); it++) { let s = cs.map(() => [0, 0, 0]); n = cs.map(() => 0); for (let q of px) { let b = 0, bd = 1e9; for (let i = 0; i < k; i++) { let d = (q[0] - cs[i][0]) ** 2 + (q[1] - cs[i][1]) ** 2 + (q[2] - cs[i][2]) ** 2; if (d < bd) { bd = d; b = i; } } n[b]++; for (let j = 0; j < 3; j++) s[b][j] += q[j]; } cs = cs.map((c, i) => (n[i] ? s[i].map((v) => v / n[i]) : c)); }
  return cs.map((c, i) => ({ lab: c, area: n[i] / px.length }));
}
function mix15(p) { let v = [0, 0, 0]; for (let q of p) { let o = ouAll(q.lab); for (let i = 0; i < 3; i++) v[i] += q.area * o[i]; } return v; }       // 面積で重みづけた平均
function words15(v) { return WORD15.map((w) => [w[0], Math.hypot(v[0] - w[1], v[1] - w[2], v[2] - w[3])]).sort((a, b) => a[1] - b[1]); }

function draw() {
  glazeBg();
  let dt = Math.min(0.05, deltaTime / 1000), live = null; if (!frozen15) { tm15 += dt; if (auto15 && !camOn15 && tm15 > 6) { tm15 = 0; scene15 = (scene15 + 1) % 4; grid15 = makeScene15(scene15, 0); pal15 = palette15(grid15, kc15, null); } }
  if (!frozen15 && frameCount % 6 === 0) { if (camOn15) live = camGrid15(); grid15 = live || makeScene15(scene15, tm15); let sw = !!live !== liveOld15; liveOld15 = !!live; pal15 = palette15(grid15, kc15, sw || pal15.some((p) => p.area < 0.01) ? null : pal15); msg15 = camOn15 && !live ? 'カメラを待っています（合成の景色を表示中）' : ''; }
  let v = mix15(pal15); for (let i = 0; i < 3; i++) show15[i] += (v[i] - show15[i]) * Math.min(1, dt * 5);
  hudTitle('まわりの色の印象：面積で重みづけた、3 つの式', 'N 次の景色（' + SCN15[scene15] + '）　C カメラ ' + (camOn15 ? 'オン' : 'オフ') + '　F ' + (frozen15 ? '動かす' : '止める') + '　K 色の数 ' + kc15 + '　A 自動' + (auto15 && !camOn15 ? '（動いています）' : '') + '　R 最初から　S 画像を保存');
  let s = Math.min((height - 300) / GH15, (width * 0.5) / GW15), x0 = 44, y0 = 100, w = s * GW15, h = s * GH15; noStroke();
  for (let y = 0; y < GH15; y++) for (let x = 0; x < GW15; x++) { fill(...labCol(grid15[y * GW15 + x])); rect(x0 + x * s, y0 + y * s, s + 0.6, s + 0.6); }
  let ps = pal15.slice().sort((a, b) => b.area - a.area), px = x0, y1 = y0 + h + 34; note('5 つまでの色にまとめる（帯の幅 = 面積）', x0, y1 - 8, INK, 14);
  for (let p of ps) { let q = p.area * w; noStroke(); fill(...labCol(p.lab)); rect(px, y1 + 2, q, 62); if (q > 40) noteC(fmtN(p.area * 100, 0) + ' %', px + q / 2, y1 + 82, DIMC, 13); px += q; }
  note(msg15 || (camOn15 ? 'カメラの色（40 × 30 マス）。顔は調べない。映像は保存も送信もしない' : '合成の景色「' + SCN15[scene15] + '」。C でカメラの色を使う（色だけ。顔は調べない）'), x0, y1 + 112, IRON, 14);
  // ---- 右：3 つの式の値
  let gx = x0 + w + 60, gw = width - gx - 50; note('3 つの式の値（色ごとの値 × 面積 の合計）', gx, 116, INK, 15);
  for (let k = 0; k < 3; k++) { let y = 160 + k * 60; meterBar(gx, y, gw - 60, OUWORDS[k][0], OUWORDS[k][1], show15[k], 2.5, [IRON, INK, COBALT][k]); for (let p of ps) { let o = ouAll(p.lab)[k]; stroke(...DIMC); strokeWeight(1); fill(...labCol(p.lab)); circle(gx + (gw - 60) * clampv(0.5 + o / 5, 0, 1), y + 16, 5 + 16 * Math.sqrt(p.area)); } noteR(fmtN(show15[k], 2), gx + gw, y + 5, INK, 16); }
  // ---- 右下：ことばの地図（横 = あたたかさ、たて = 重さ、大きさ = 活動）
  let wl = words15(show15), g = { x: gx, y: 372, w: gw, h: height - 372 - 112, x0: -1.4, x1: 1.4, y0: 2, y1: -1.6 }; panelBox(g.x, g.y, g.w, g.h); note('軽い ↑', g.x + 8, g.y + 18, DIMC, 12); note('重い ↓', g.x + 8, g.y + g.h - 8, DIMC, 12); noteR('あたたかい →', g.x + g.w - 8, g.y + g.h - 8, DIMC, 12);
  WORD15.forEach((q) => { let on = q[0] === wl[0][0], cx = gX(g, q[3]), cy = gY(g, q[2]); noStroke(); fill(...(on ? IRON : [170, 160, 146])); circle(cx, cy, 8 + 4 * (q[1] + 1.2)); noteC(q[0], cx, cy - 14, on ? INK : DIMC, on ? 17 : 13); }); noFill(); stroke(...COBALT); strokeWeight(3); circle(gX(g, show15[2]), gY(g, show15[1]), 22);
  note('近いことば：「' + wl[0][0] + '」、つぎに「' + wl[1][0] + '」', gx, height - 82, INK, 17); note('○ いまの色　● ことば（点の大きさ = 活動）。ことばの場所は、この教材で決めた模型', gx, height - 58, DIMC, 12); note('式は 1 色の紙の実験から。景色の印象は、色だけでは決まらない', gx, height - 40, DIMC, 12);
  drawSelfTest();
}
function next15() { scene15 = (scene15 + 1) % 4; tm15 = 0; frozen15 = false; if (camOn15) camOff15(); grid15 = makeScene15(scene15, 0); pal15 = palette15(grid15, kc15, null); }
function mousePressed() { auto15 = false; if (!camOn15) next15(); }
function keyPressed() {
  if (key === 'n' || key === 'N') { auto15 = false; next15(); }
  if (key === 'c' || key === 'C') { frozen15 = false; if (camOn15) { camOff15(); msg15 = ''; } else camStart15(); }
  if (key === 'f' || key === 'F') frozen15 = !frozen15;
  if (key === 'k' || key === 'K') { kc15 = kc15 >= 5 ? 2 : kc15 + 1; pal15 = palette15(grid15, kc15, null); }
  if (key === 'a' || key === 'A') { auto15 = !auto15; tm15 = 0; }
  if (key === 'r' || key === 'R') resetAll15();
  if (key === 's' || key === 'S') saveCanvas('webcam_impression', 'png');
  return false;
}

// やってみよう
// 1. N で 4 つの景色をくらべよう。「近いことば」は、あなたの回答と合う？
// 2. C でカメラを使い、部屋・窓の外・好きな色の紙を映してみよう。面積の大きい色と小さい色、どちらが効く？
// 3. K で色の数を 2 にすると、式の値はどれくらい変わる？
// 4. ★ WORD15 に自分のことばを足そう。同じ景色に、となりの人はどんなことばを置く？

// ---- 自己テスト（合成の景色だけを使う）
function selfTest() {
  selfTestResults = [];
  let sc = [0, 1, 2, 3].map((k) => makeScene15(k, 0)), pl = sc.map((g) => palette15(g, 5, null)), v = pl.map(mix15);
  check('どの景色でも、5 色の面積の合計は 1', pl.every((p) => near(sumOf(p.map((q) => q.area)), 1, 1e-12) && p.length === 5 && p.every((q) => q.area > 0)));
  check('合成の景色の色は、すべて画面で出せる色', sc.every((g) => g.length === 1200 && g.every(inGamut)));
  let two = []; for (let i = 0; i < 1200; i++) two.push(i < 300 ? [80, 0, 40] : [30, 0, -30]); let p2 = palette15(two, 2, null), a = ouAll([80, 0, 40]), b = ouAll([30, 0, -30]), m = mix15(p2);
  check('2 色だけの絵（1 : 3）：色と面積をぴったり取り出し、値は 1 : 3 の重みの平均', p2.some((q) => near(q.area, 0.25, 1e-12) && deltaE(q.lab, [80, 0, 40]) < 1e-9) && m.every((t, i) => near(t, 0.25 * a[i] + 0.75 * b[i], 1e-9)));
  check('夕やけは海辺よりあたたかく、雪の町は森より軽い', v[2][2] > v[0][2] + 0.4 && v[3][1] < v[1][1] - 0.4);
  let err = (k) => { let p = palette15(sc[1], k, null); return meanOf(sc[1].map((q) => Math.min(...p.map((c) => deltaE(q, c.lab))))); }; check('色の数を 2 → 5 に増やすと、まとめたときのずれが減る', err(5) < 0.8 * err(2));
  check('ことばの場所そのものを入れると、そのことばがいちばん近い', WORD15.every((w) => { let r = words15([w[1], w[2], w[3]]); return r[0][0] === w[0] && r[0][1] === 0 && r[1][1] > 0.2; })); check('同じ景色なら、いつも同じ 5 色', JSON.stringify(palette15(makeScene15(1, 0), 5, null)) === JSON.stringify(pl[1]));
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
// ---- 1 色の印象の 3 つの式（オウ、ルオら 2004。実験室で色の紙を見た英国と中国の参加者の評価から作られた式）
function ouActivity(q) { return -2.1 + 0.06 * Math.sqrt((q[0] - 50) ** 2 + (q[1] - 3) ** 2 + ((q[2] - 17) / 1.4) ** 2); }   // ＋ 活動的　− おとなしい
function ouWeight(q) {                   // ＋ 重い　− 軽い。無彩色（C* ≒ 0）は色あい h が決まらないので、cos の項を 0 とした（この教材の決めごと）
  let c = chromaOf(q), hue = c < 1e-3 ? 0 : 0.45 * Math.cos(((hueDeg(q) - 100) * Math.PI) / 180);
  return -1.8 + 0.04 * (100 - q[0]) + hue;
}
function ouHeat(q) { return -0.5 + 0.02 * Math.pow(chromaOf(q), 1.07) * Math.cos(((hueDeg(q) - 50) * Math.PI) / 180); }   // ＋ あたたかい　− つめたい
function ouAll(q) { return [ouActivity(q), ouWeight(q), ouHeat(q)]; }
const OUWORDS = [['おとなしい', '活動的', IRON], ['軽い', '重い', INK], ['つめたい', 'あたたかい', COBALT]];
// ---- 印象のものさし（左のことば ─ 右のことば）
function meterBar(x, y, w, lw, rw, v, lim, col) {   // v は −lim〜lim
  noStroke(); fill(...LINEC); rect(x, y - 3, w, 6, 3); fill(...DIMC); rect(x + w / 2 - 1, y - 9, 2, 18);
  let px = x + w * clampv(0.5 + v / (2 * lim), 0, 1); fill(...col); rect(Math.min(px, x + w / 2), y - 3, Math.abs(px - x - w / 2), 6); circle(px, y, 16);
  note(lw, x, y - 14, DIMC, 14); noteR(rw, x + w, y - 14, DIMC, 14);
}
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
