// ============================================
// 02 すきとおる感じ ─ 光が中に入って、にじんで出てくると、影がやわらぐ。ろうそく・ゼリー・石を、同じ浮き彫りでくらべる。
//   出てくる光 = (1 − すきとおり) × あたった光 + すきとおり × ぼかした光
// ぼかしの広さ σ（光が横へ進む長さ）は、赤・緑・青でちがう。だから、影のふちに色がつく。
// ほんとうの光は中で何度もはね返る。ここでは「ぼかし」1 回で置きかえた模型（数字はこの教材で決めた）。
// 1〜3 えらぶ　← → にじむ長さ　↑↓ すきとおり　マウスを押す：あかりの向き　A 自動　R はじめから　S 画像を保存
// ============================================

const N02 = 160, MM02 = 40;              // 1 辺の画素の数と、本物の長さ [mm]
const MAT02 = [                          // ★ 名前、地の色、σ [mm]（赤・緑・青）、すきとおり、つや
  { n: 'ろうそく', c: [0.98, 0.8, 0.52], s: [2.8, 1.7, 0.8], t: 0.88, k: 0.12 }, { n: 'ゼリー', c: [0.42, 0.78, 0.84], s: [1.2, 2.6, 3.4], t: 0.95, k: 0.75 }, { n: '石', c: [0.7, 0.68, 0.64], s: [0.25, 0.25, 0.25], t: 0.25, k: 0.05 }];
let sel02 = 0, mul02 = 1, tra02 = null, az02 = 2.6, clock02 = 0, hgt02, nor02, lit02, out02, bufs02 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest(); hgt02 = relief02(); nor02 = slopes02(hgt02); lit02 = new Float64Array(N02 * N02); out02 = MAT02.map(() => [0, 1, 2].map(() => new Float64Array(N02 * N02))); for (let i = 0; i < 3; i++) bufs02.push(makeBuf(N02, N02)); restart02();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart02() { sel02 = 0; mul02 = 1; tra02 = MAT02.map((m) => m.t); az02 = 2.6; clock02 = 0; }
function relief02() {                    // 浮き彫りの高さ [画素]：花の形。はしは平ら（上下左右がつながる）
  let H = new Float64Array(N02 * N02), S = (e, x) => easeT((x + e) / (2 * e)); for (let j = 0; j < N02; j++) for (let i = 0; i < N02; i++) {
    let x = (i + 0.5) / N02 - 0.5, y = (j + 0.5) / N02 - 0.5, r = Math.hypot(x, y), a = Math.atan2(y, x), v = 0; for (let k = 0; k < 2; k++) { let q = Math.abs(Math.cos((k ? 4 : 4) * a + k * Math.PI / 2)), R = (k ? 0.23 : 0.37) * (0.52 + 0.48 * Math.pow(q, 0.7)); v = Math.max(v, (k ? 11 : 7) * S(0.018, R - r) - (k ? 1.5 : 1.5) * S(0.01, 0.012 - Math.abs(r * Math.sin(((((k ? 4 : 4) * a + k * Math.PI / 2) % Math.PI) + Math.PI) % Math.PI) / 4)) * S(0.02, R * 0.8 - r)); }
    v = Math.max(v, 14 * S(0.02, 0.07 - r), 6 * S(0.012, 0.016 - Math.abs(r - 0.42))); H[j * N02 + i] = v;
  } return H;
}
function slopes02(H) { let G = new Float64Array(3 * N02 * N02), n = N02; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let a = (H[j * n + ((i + 1) % n)] - H[j * n + ((i + n - 1) % n)]) / 2, b = (H[((j + 1) % n) * n + i] - H[((j + n - 1) % n) * n + i]) / 2, q = 1 / Math.sqrt(a * a + b * b + 1), o = 3 * (j * n + i); G[o] = -a * q; G[o + 1] = -b * q; G[o + 2] = q; } return G; }
function light02(H, G, L, E) {           // あたった光：かたむき（ランバート）× 影（光の向きへたどって、じゃまがあるか）
  let n = N02, hl = Math.hypot(L[0], L[1]) || 1e-6, dx = (L[0] / hl) * 1.5, dy = (L[1] / hl) * 1.5, rise = (L[2] / hl) * 1.5;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let o = j * n + i, d = G[3 * o] * L[0] + G[3 * o + 1] * L[1] + G[3 * o + 2] * L[2], f = 1; if (d <= 0) { E[o] = 0; continue; }
    for (let k = 1, x = i + 0.5, y = j + 0.5, z = H[o] + 0.3; k <= 20; k++) { x += dx; y += dy; z += rise; if (z > 14) break; let q = H[(((y | 0) + n) % n) * n + (((x | 0) + n) % n)] - z; if (q > 0) { f = 0; break; } else f = Math.min(f, 0.35 - q / (0.12 * k + 0.6)); } E[o] = d * clampv(f, 0, 1);
  }
}
function boxOf02(s) {                    // ぼかし 1 回分：はしの重みが a の「平らな窓」。分散がちょうど σ²/3 になる r と a
  let v = (s * s) / 3, r = Math.floor((Math.sqrt(12 * v + 1) - 1) / 2), a = ((2 * r + 1) * (v - (r * (r + 1)) / 3)) / (2 * ((r + 1) * (r + 1) - v)); return { r, a, z: 2 * r + 1 + 2 * a };
}
function blur02(src, n, s, dst) {        // はしがつながった板を、幅 σ [画素] でぼかす（平らな窓を、横に 3 回・たてに 3 回）
  let { r, a, z } = boxOf02(s), p = Float64Array.from(src), q = new Float64Array(n * n), R = r + 1, e = new Float64Array(n + 2 * R + 1);
  for (let pass = 0; pass < 6; pass++) {
    let st = pass < 3 ? 1 : n, ro = pass < 3 ? n : 1;
    for (let l = 0; l < n; l++) {        // 1 列を取り出し、両はしにつながりの分を足して、足し算の窓をすべらせる
      let b = l * ro; for (let i = 0; i < n; i++) e[i + R] = p[b + i * st]; for (let i = 0; i < R; i++) { e[i] = e[i + n]; e[n + R + i] = e[R + i]; }
      let c = 0; for (let i = 1; i <= 2 * r + 1; i++) c += e[i]; for (let i = 0; i < n; i++) { q[b + i * st] = (c + a * (e[i] + e[i + 2 * R])) / z; c += e[i + 2 * R] - e[i + 1]; }
    } let t = p; p = q; q = t;
  }
  dst.set(p); return dst;
}
function glow02(E, s, t, dst) { blur02(E, N02, Math.max(0.05, s), dst); for (let o = 0; o < dst.length; o++) dst[o] = (1 - t) * E[o] + t * dst[o]; return dst; }
function contrast02(a) { return Math.sqrt(varOf(a)) / meanOf(a); }       // 明暗の差：ばらつき ÷ 平均

function draw() {
  linenBg(); let dt = Math.min(0.05, deltaTime / 1000), el = 0.42; if (autoOn) { clock02 += dt; az02 += dt * 0.4; sel02 = Math.floor(clock02 / 6) % 3; mul02 = 1; }
  if (mouseIsPressed) az02 = Math.atan2(mouseY - height * 0.4, mouseX - width / 2); let L = lightAt(az02, el), px = N02 / MM02; light02(hgt02, nor02, L, lit02);
  hudTitle('すきとおる感じ：影がやわらぐと、中に光が入って見える', '1〜3 えらぶ（' + MAT02[sel02].n + '）　← → にじむ長さ ×' + fmtN(mul02, 2) + '　↑↓ すきとおり ' + fmtN(tra02[sel02], 2) + '　マウスを押す：あかりの向き　A 自動　R はじめから　S 画像を保存');
  let sz = Math.min((width - 60 - 2 * 28) / 3, height - 400), gap = (width - 60 - 3 * sz) / 2, Hv = halfVec(L), y0 = 100;
  MAT02.forEach((m, k) => {
    let b = bufs02[k], o3 = out02[k]; for (let c = 0; c < 3; c++) if (c && m.s[c] === m.s[0]) o3[c].set(o3[0]); else glow02(lit02, m.s[c] * px * (k === sel02 ? mul02 : 1), tra02[k], o3[c]);
    for (let o = 0; o < N02 * N02; o++) { let s = m.k * specPart(nor02[3 * o], nor02[3 * o + 1], nor02[3 * o + 2], Hv, 60) * (lit02[o] > 0 ? 1 : 0); setPix(b, o, m.c[0] * (0.05 + 1.75 * o3[0][o]) + s, m.c[1] * (0.05 + 1.75 * o3[1][o]) + s, m.c[2] * (0.05 + 1.75 * o3[2][o]) + s); }
    let x = 30 + k * (sz + gap); showBuf(b, x, y0, sz, sz, false, 14); if (k === sel02) { noFill(); stroke(...DEEPG); strokeWeight(4); rect(x - 2, y0 - 2, sz + 4, sz + 4, 16); } say(k + 1 + ' ' + m.n, x, y0 + sz + 26, k === sel02 ? INK : DIMC, 18); say('明暗の差 ' + fmtN(contrast02(o3[1]), 2), x + sz, y0 + sz + 26, TERRA, 14, RIGHT); say(m.s[0] === m.s[2] ? 'σ どの色も ' + m.s[0] + ' mm' : 'σ 赤 ' + m.s[0] + '　緑 ' + m.s[1] + '　青 ' + m.s[2] + ' mm', x + 90, y0 + sz + 26, DIMC, 13);
    if (k === sel02) { stroke(...DEEPG, 170); strokeWeight(1.5); drawingContext.setLineDash([5, 6]); line(x, y0 + sz * 0.36, x + sz, y0 + sz * 0.36); drawingContext.setLineDash([]); }
  });
  let gy = y0 + sz + 74, g = { x: 60, y: gy, w: width * 0.58, h: height - gy - 64, x0: 0, x1: MM02, y0: 0, y1: 1.05 }, row = Math.round(N02 * 0.36) * N02, cut = (a) => Array.from(a.slice(row, row + N02)), xs = cut(lit02).map((v, i) => ((i + 0.5) * MM02) / N02);
  plotAxes(g, '点線にそった場所 [mm]', '明るさ：灰色 = あたった光、色の線 = 出てきた光（赤・緑・青）', [0, 10, 20, 30, 40], [0, 0.5, 1]); noStroke(); fill(...SLATE, 60); beginShape(); vertex(g.x, g.y + g.h); cut(lit02).forEach((v, i) => vertex(gX(g, xs[i]), gY(g, v))); vertex(g.x + g.w, g.y + g.h); endShape(CLOSE);
  [[196, 70, 50], [70, 140, 84], [52, 104, 178]].forEach((c, i) => drawCurve(g, cut(out02[sel02][i]), c, 2.5, xs));
  let tx = g.x + g.w + 40, tw = width - tx - 36; say('あたった光の明暗の差 ' + fmtN(contrast02(lit02), 2) + ' → ' + fmtN(contrast02(out02[sel02][1]), 2), tx, gy + 8, INK, 16); say('明るさの平均 ' + fmtN(meanOf(lit02), 3) + ' → ' + fmtN(meanOf(out02[sel02][1]), 3) + '（変わらない）', tx, gy + 34, INK, 15);
  sayBox('光は消えずに、横へ広がるだけ。だから平均は同じで、明暗の差だけがへる。広がる長さが色でちがうと、影のふちが色づく（ろうそくは赤が遠くまで届く）', tx, gy + 64, tw, DIMC, 14);
  autoBadge(); drawSelfTest();
}
function mousePressed() { autoOn = false; return false; }
function keyPressed() {
  if (commonKey('translucency', restart02)) return false;
  if (key >= '1' && key <= '3') sel02 = +key - 1; else if (key === LEFT_ARROW) mul02 = Math.max(0.1, mul02 - 0.1); else if (key === RIGHT_ARROW) mul02 = Math.min(2.5, mul02 + 0.1);
  else if (key === UP_ARROW) tra02[sel02] = Math.min(1, tra02[sel02] + 0.05); else if (key === DOWN_ARROW) tra02[sel02] = Math.max(0, tra02[sel02] - 0.05); else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 3 の石をえらんで、↑ と → を押していこう。石はいつ、石でなくなる？
// 2. ろうそくのにじむ長さを 0.1 倍にすると、同じ色なのに、何に見える？　プラスチック？　紙？
// 3. 影のふちの色を見よう。赤・緑・青の 3 本の線は、どこでいちばんはなれる？
// 4. ★ MAT02 の数字を変えて、牛乳・大理石・ほお を作ってみよう（色も変える）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let H = relief02(), G = slopes02(H), E = new Float64Array(N02 * N02), a = new Float64Array(N02 * N02), b = new Float64Array(N02 * N02); light02(H, G, lightAt(2.6, 0.42), E);
  check('あたった光は 0 以上で、影の画素も明るい画素もある', E.every((v) => v >= 0) && E.filter((v) => v === 0).length > 200 && E.filter((v) => v > 0.3).length > 5000);
  blur02(E, N02, 4, a); blur02(E, N02, 10, b); check('ぼかしても、明るさの平均は変わらない（はしがつながった板）', near(meanOf(a), meanOf(E), 1e-9) && near(meanOf(b), meanOf(E), 1e-9) && meanOf(E) > 0.1);
  check('広くぼかすほど、明暗の差がへる', contrast02(E) > contrast02(a) * 1.05 && contrast02(a) > contrast02(b) * 1.05);
  let one = new Float64Array(N02 * N02), vs = []; one[80 * N02 + 80] = 1; for (let s of [1.3, 4, 9.5]) { blur02(one, N02, s, b); let v = 0; for (let i = 0; i < N02; i++) for (let j = 0; j < N02; j++) v += b[j * N02 + i] * (i - 80) * (i - 80); vs.push(v / (s * s)); } check('1 点の光は、分散 σ² に広がる（3 つの σ）', vs.every((v) => near(v, 1, 1e-6)));
  let st = new Float64Array(N02 * N02), s = 6; for (let o = 0; o < st.length; o++) st[o] = o % N02 >= 40 && o % N02 < 120 ? 1 : 0; blur02(st, N02, s, b); let at = (q) => { for (let i = 10; i < 80; i++) if (b[i] >= q) return i - (b[i] - q) / (b[i] - b[i - 1]); return NaN; }; check('くっきりした影のふちは、10 % → 90 % が約 2.6σ の坂になる', near((at(0.9) - at(0.1)) / s, 2.63, 0.06));
  glow02(E, 5, 0, a); check('すきとおり 0 なら、あたった光のまま', a.every((v, i) => near(v, E[i], 1e-9))); let ks = [0.2, 0.5, 0.9].map((t) => contrast02(glow02(E, 8, t, a))); check('すきとおりを上げるほど、明暗の差がへる', ks[0] > ks[1] && ks[1] > ks[2]);
  reportSelfTest();
}

// ==================================================
// ここから下は「質感の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（布と石：生成りの麻、石板のねずみ色、素焼きの赤茶、うす青の釉薬）
const LINEN = [233, 226, 212];           // 背景（生成りの麻）
const INK = [46, 54, 64];                // 文字（石板の濃いねずみ色）
const TERRA = [178, 88, 56], GLAZE = [132, 176, 190], DEEPG = [40, 108, 128], SLATE = [98, 112, 126], OCHRE = [192, 144, 70], OKC = [46, 112, 92], BADC = [186, 40, 40];
const DIMC = [104, 99, 92], PANEL = [248, 244, 236], LINEC = [208, 198, 181];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [mixv(a[0], b[0], t), mixv(a[1], b[1], t), mixv(a[2], b[2], t)]; }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
let linenTile = null;
function linenBg() {                     // 織り目のうっすら見える麻の地
  if (!linenTile) {
    let c = document.createElement('canvas'); c.width = c.height = 8; let k = c.getContext('2d'); k.fillStyle = `rgb(${LINEN})`; k.fillRect(0, 0, 8, 8);
    k.fillStyle = 'rgba(255,252,244,0.45)'; k.fillRect(0, 0, 4, 1); k.fillRect(4, 4, 4, 1); k.fillStyle = 'rgba(120,100,70,0.07)'; k.fillRect(4, 0, 1, 4); k.fillRect(0, 4, 1, 4);
    linenTile = drawingContext.createPattern(c, 'repeat');
  }
  background(...LINEN); drawingContext.save(); drawingContext.fillStyle = linenTile; drawingContext.fillRect(0, 0, width, height); drawingContext.restore();
}
function hudTitle(t, sub) {              // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 10 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function knobRow(x, y, w, name, frac, valText, on, col) {   // つまみ 1 本：名前、棒、値
  say(name, x, y, on ? INK : DIMC, 15); let c = on ? col || TERRA : SLATE; noStroke(); fill(...LINEC); rect(x + 92, y - 8, w - 160, 6, 3); fill(...c); rect(x + 92, y - 8, (w - 160) * clampv(frac, 0, 1), 6, 3); circle(x + 92 + (w - 160) * clampv(frac, 0, 1), y - 5, on ? 18 : 12); say(valText, x + w, y, on ? INK : DIMC, 14, RIGHT);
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
function skewOf(a) { let m = meanOf(a), v = 0, t = 0; for (let i = 0; i < a.length; i++) { let d = a[i] - m; v += d * d; t += d * d * d; } v /= a.length; t /= a.length; return v > 1e-18 ? t / Math.pow(v, 1.5) : 0; }   // ゆがみ（歪度）：右に長いすそなら ＋
// ---- 小さな画素の板（w × h）。計算した色を入れて、画面には引きのばして描く
function makeBuf(w, h) { let c = document.createElement('canvas'); c.width = w; c.height = h; let k = c.getContext('2d'), im = k.createImageData(w, h); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; return { c, k, im, w, h }; }
function setPix(b, i, r, g, bl) { let d = b.im.data; i *= 4; d[i] = toByte(r); d[i + 1] = toByte(g); d[i + 2] = toByte(bl); }     // 光の量（0〜1）を画面の値へ
const GAMTAB = new Uint8Array(4097); for (let i = 0; i <= 4096; i++) GAMTAB[i] = Math.round(255 * Math.pow(i / 4096, 1 / 2.2));
function toByte(v) { return GAMTAB[v <= 0 || v !== v ? 0 : v >= 1 ? 4096 : (v * 4096) | 0]; }
function showBuf(b, x, y, w, h, crisp, r) {
  b.k.putImageData(b.im, 0, 0); let c = drawingContext; c.save(); if (r) { c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); } c.imageSmoothingEnabled = !crisp; c.imageSmoothingQuality = 'high'; c.drawImage(b.c, x, y, w, h); c.restore();
}
// ---- でこぼこの面と光。面の高さは、向きのちがう波の足し算（はしとはしがつながる）
function bumpWaves(seed, n, kLo, kHi, asp) {   // 波の [横の回数, たての回数, ずれ, 高さ]
  rngPush(seed); let w = []; while (w.length < n) { let a = 2 * Math.PI * rnd(), k = rndRange(kLo, kHi), kx = Math.round(k * Math.cos(a) * asp), ky = Math.round(k * Math.sin(a)), ph = 2 * Math.PI * rnd(); if (kx || ky) w.push([kx, ky, ph, 1 / Math.hypot(kx / asp, ky)]); } rngPop(); return w;
}
function bumpNormals(waves, W, H, amp, asp) {  // 面の傾き → 上向きの法線（長さ 1）を 3 つずつ。amp = 傾きの大きさ
  let N = new Float32Array(3 * W * H), gx = new Float64Array(W * H), gy = new Float64Array(W * H), sc = (amp * Math.SQRT2) / Math.sqrt(waves.length);
  for (let w of waves) {
    let cx = new Float64Array(W), sx = new Float64Array(W); for (let i = 0; i < W; i++) { let p = (2 * Math.PI * w[0] * i) / W; cx[i] = Math.cos(p); sx[i] = Math.sin(p); }
    let ax = (w[3] * w[0]) / asp, ay = w[3] * w[1];
    for (let j = 0; j < H; j++) { let q = (2 * Math.PI * w[1] * j) / H + w[2], c = Math.cos(q), s = Math.sin(q); for (let i = 0, o = j * W; i < W; i++, o++) { let v = cx[i] * c - sx[i] * s; gx[o] += ax * v; gy[o] += ay * v; } }
  }
  for (let o = 0; o < W * H; o++) { let a = -gx[o] * sc, b = -gy[o] * sc, n = 1 / Math.sqrt(a * a + b * b + 1); N[3 * o] = a * n; N[3 * o + 1] = b * n; N[3 * o + 2] = n; } return N;
}
function unit3(v) { let n = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / n, v[1] / n, v[2] / n]; }
function halfVec(L) { return unit3([L[0], L[1], L[2] + 1]); }             // 光の向き L と目の向き (0, 0, 1) のまん中
function lightAt(az, el) { return [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)]; }   // 方位 az、高さ el [ラジアン]
function diffPart(nx, ny, nz, L) { let v = nx * L[0] + ny * L[1] + nz * L[2]; return v > 0 ? v : 0; }           // 拡散：どこから見ても同じ明るさ（ランバート）
function specPart(nx, ny, nz, Hv, p) { let v = nx * Hv[0] + ny * Hv[1] + nz * Hv[2]; return v > 0 ? Math.pow(v, p) : 0; }   // 鏡面：鏡の向きの近くだけ光る（p が大きいほど鋭い）
function rimPart(nz) { let v = 1 - Math.max(0, Math.min(1, nz)); return v * v * v; }                              // ふち：横を向いた面ほど明るい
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
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? TERRA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
