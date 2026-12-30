// ============================================
// 15 カメラから育てる 📷 ─ カメラの画像を 80 × 60 の明るさにして、明るい部分（しきい値より明るいマス）に、引きつける点をばらまく。
// 04 の空間コロニゼーションで、下の根もとから枝が育ち、明るい形に向かって伸びていく。顔や手、明るい物をカメラに向けてから、スペースで写す。
// カメラが使えないときは、マウスでドラッグして明るい形を描く（はじめは、用意した形が入っている）
// スペース 今の画像から育て直す / C カメラ ⇔ マウスで描く / ↑↓ 明るさのしきい値 / ← → 点の数 / X 描いた形を消す / S 画像を保存
// ============================================

const GW15 = 80, GH15 = 60;               // ★ 小さくした画像の大きさ
const THS15 = [0.35, 0.5, 0.65, 0.8];     // ★ 「明るい」とみなすしきい値の候補（0〜1）
const NPTS15 = [250, 600, 1200];          // ★ 引きつける点の数の候補
const P15 = { di: 90, dk: 8, D: 5, cap: 4000 };   // ★ 影響の半径、消える半径、1 回に伸びる長さ、枝の点の上限
let cap15 = null, useCam15 = true, thI15 = 1, nI15 = 1, paint15 = null, gray15 = null, sc15 = null, view15 = null, snapN = 0, area15 = null, camFrames = 0;

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  camOpen();
  paint15 = starterShape(GW15, GH15); view15 = createImage(GW15, GH15);
  area15 = { x: 40, y: 100, w: Math.min(width - 470, (height - 140) * 4 / 3), h: 0 }; area15.h = area15.w * 3 / 4;
  regrow15(paint15);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function starterShape(W, H) {             // 用意した形：明るい輪と、2 つの丸（カメラがなくても育つように）
  let g = new Float64Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let u = x / W, v = y / H, r = Math.hypot((u - 0.5) * 1.33, v - 0.38); g[y * W + x] = (Math.abs(r - 0.25) < 0.05 || Math.hypot(u - 0.22, v - 0.25) < 0.08 || Math.hypot(u - 0.8, v - 0.55) < 0.07) ? 0.95 : 0.15; }
  return g;
}
function grabGray() {                     // カメラ → 80 × 60 の明るさ（0〜1）。映像が本当に来ているときだけ
  if (!cap15 || !(cap15.width > 0) || !(cap15.height > 0)) return null;
  let el = cap15.elt; if (!el || !(el.readyState >= 2) || !(el.videoWidth > 0)) return null;
  cap15.loadPixels(); let n = cap15.pixels ? cap15.pixels.length / 4 : 0; if (n < GW15 * GH15) return null;
  let W = Math.max(1, Math.round(Math.sqrt((n * cap15.width) / cap15.height))), H = Math.floor(n / W); if (W * H > n || H < 1) return null;
  let g = new Float64Array(GW15 * GH15);
  for (let y = 0; y < GH15; y++) for (let x = 0; x < GW15; x++) { let q = (Math.min(H - 1, Math.floor(((y + 0.5) * H) / GH15)) * W + Math.min(W - 1, Math.floor(((x + 0.5) * W) / GW15))) * 4; g[y * GW15 + x] = (0.299 * cap15.pixels[q] + 0.587 * cap15.pixels[q + 1] + 0.114 * cap15.pixels[q + 2]) / 255; }   // 明るさ（目の感じ方に合わせた重み）
  return g;
}
function samplePoints(g, W, H, th, n, sd) {   // 明るいマスを選び、その中のランダムな位置に点を置く（種つき）→ 0〜1 の座標
  let on = []; for (let i = 0; i < W * H; i++) if (g[i] > th) on.push(i);
  let r = makeRng(sd), xs = [], ys = [];
  if (!on.length) return [xs, ys, 0];
  for (let k = 0; k < n; k++) { let i = on[rndIntOf(r, on.length)]; xs.push(((i % W) + rndOf(r)) / W); ys.push((((i / W) | 0) + rndOf(r)) / H); }
  return [xs, ys, on.length];
}
function regrow15(g) {                    // この明るさの画像から育て直す
  gray15 = Float64Array.from(g); snapN++;
  let [u, v, nOn] = samplePoints(gray15, GW15, GH15, THS15[thI15], NPTS15[nI15], snapN), A = area15;
  sc15 = makeSC(u.map((t) => A.x + t * A.w), v.map((t) => A.y + t * A.h), [A.x + A.w / 2], [A.y + A.h], P15); sc15.nOn = nOn;
}

// ---- カメラの開始と停止。切りかえると本当にカメラが止まり（ランプも消える）、もどすと開き直す
let camNow = true;   // いまカメラを動かしているか
function camOpen() { try { cap15 = createCapture(VIDEO, { flipped: true }); cap15.size(160, 120); cap15.hide(); } catch (e) { cap15 = null; } }
function camHalt(el) {                  // 映像の流れを止める。許可を待っている間なら、届いたときに止める
  let halt = () => { let s = el && el.srcObject; if (s) for (let t of s.getTracks()) t.stop(); };
  halt(); if (el) { el.addEventListener('loadedmetadata', halt); el.remove(); }
}
function camSync(on) {                  // 使う・使わないが変わったときだけ、開くか止める
  if (on === camNow) return;
  camNow = on; if (on) camOpen(); else if (cap15) camHalt(cap15.elt);
}

function draw() {
  camSync(useCam15);
  paperBoard();
  hudTitle('カメラから育てる 📷：明るい部分に点を置き、根もとから枝がその形に向かって育つ', 'スペース 今の画像から育て直す　C カメラ ⇔ マウスで描く　↑↓ 明るさのしきい値　← → 点の数　X 描いた形を消す　S 画像を保存');
  let live = useCam15 ? grabGray() : null;
  if (live && ++camFrames === 30) regrow15(live);   // カメラの映像が 0.5 秒続いたら、それを写して育てる（最初のコマは暗いことがある）
  if (!live && mouseIsPressed && mouseX > area15.x && mouseX < area15.x + area15.w && mouseY > area15.y && mouseY < area15.y + area15.h) {   // マウスで明るい形を描く
    let cx = ((mouseX - area15.x) / area15.w) * GW15, cy = ((mouseY - area15.y) / area15.h) * GH15;
    for (let y = Math.floor(cy - 3); y <= cy + 3; y++) for (let x = Math.floor(cx - 3); x <= cx + 3; x++) if (x >= 0 && y >= 0 && x < GW15 && y < GH15 && Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < 2.6) paint15[y * GW15 + x] = 0.95;
    if (frameCount % 10 === 0) regrow15(paint15);
  }
  for (let k = 0; k < 2; k++) scStep(sc15);
  let src = live || gray15, A = area15, th = THS15[thI15];   // 下じき：画像（明るいマスはサンゴ色にうすく）
  view15.loadPixels();
  for (let i = 0; i < GW15 * GH15; i++) { let b = src[i], c = b > th ? mixCol(PANEL, CORAL, 0.35) : mixCol(PANEL, INK, 0.25 * (1 - b)); view15.pixels.set([c[0], c[1], c[2], 255], i * 4); }
  view15.updatePixels(); noSmooth(); image(view15, A.x, A.y, A.w, A.h); smooth();
  noStroke(); fill(...LEAF, 150); for (let a = 0; a < sc15.ax.length; a++) if (sc15.alive[a]) circle(sc15.ax[a], sc15.ay[a], 3);
  let w = scThick(sc15); stroke(...INK);
  for (let i = 0; i < sc15.nx.length; i++) { let p = sc15.par[i]; if (p < 0) continue; strokeWeight(Math.min(10, 0.7 + 0.4 * Math.sqrt(w[i]))); line(sc15.nx[p], sc15.ny[p], sc15.nx[i], sc15.ny[i]); }
  noFill(); stroke(...LINEC); strokeWeight(1); rect(A.x, A.y, A.w, A.h);
  let rx = A.x + A.w + 30; panelBox(rx, 100, width - rx - 30, 330);
  [[live ? 'カメラ：動いている（スペースで写す）' : useCam15 ? 'カメラ：まだ映像がない → マウスで描ける' : 'マウスで描くモード（ドラッグ）', live ? LEAF : CORAL, 15],
   [sc15.nOn ? 'しきい値 ' + th + '　明るいマス ' + sc15.nOn + ' / ' + GW15 * GH15 : '明るいマスがない → ↓ でしきい値を下げる', sc15.nOn ? INK : CORAL, 15], ['引きつける点 ' + sc15.ax.length + '　残り ' + sc15.nAlive, LEAF, 15],
   ['枝の点 ' + sc15.nx.length + ' / ' + P15.cap + (sc15.done ? '（止まった）' : ''), INK, 15], ['写した回数 ' + snapN, DIMC, 14],
   ['サンゴ色 = しきい値より明るいマス', DIMC, 13], ['緑の点 = 枝を引っぱる点（明るいマスから）', DIMC, 13], ['影響の半径 ' + P15.di + '　消える半径 ' + P15.dk, DIMC, 13]]
    .forEach(([s, c, z], i) => note(s, rx + 16, 132 + i * 36, c, z));
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') { let g = useCam15 ? grabGray() : null; regrow15(g || paint15); }
  if (key === 'c' || key === 'C') { useCam15 = !useCam15; regrow15(paint15); }
  if (key === 'x' || key === 'X') { paint15 = new Float64Array(GW15 * GH15).fill(0.15); regrow15(paint15); }
  if (key === UP_ARROW) { thI15 = Math.min(THS15.length - 1, thI15 + 1); regrow15(gray15); }
  if (key === DOWN_ARROW) { thI15 = Math.max(0, thI15 - 1); regrow15(gray15); }
  if (key === RIGHT_ARROW) { nI15 = Math.min(NPTS15.length - 1, nI15 + 1); regrow15(gray15); }
  if (key === LEFT_ARROW) { nI15 = Math.max(0, nI15 - 1); regrow15(gray15); }
  if (key === 's' || key === 'S') saveCanvas('webcam_growth', 'png');
  return false;
}

// やってみよう
// 1. 手を広げてカメラに向け、スペースで写そう。枝は指の形に向かって育つ？
// 2. しきい値を上げ下げすると、点の置かれる場所はどう変わる？（暗い部屋では下げる）
// 3. C でマウスのモードにして、X で消してから文字を描こう。文字の形の木が育つ
// 4. 引きつける点のかわりに、明るい部分に向かって 02 の DLA の粒を放すと、どんな形になる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let g = starterShape(GW15, GH15), th = 0.5, [xs, ys, nOn] = samplePoints(g, GW15, GH15, th, 600, 3), [xs2, ys2] = samplePoints(g, GW15, GH15, th, 600, 3);
  let okIn = xs.length === 600 && xs.every((u, k) => g[Math.floor(ys[k] * GH15) * GW15 + Math.floor(u * GW15)] > th);
  check('置いた 600 個の点は、どれもしきい値より明るいマスの中', okIn && nOn > 50);
  check('同じ画像と同じ種 → 同じ点', xs.every((u, k) => u === xs2[k] && ys[k] === ys2[k]));
  let counts = THS15.map((t) => samplePoints(g, GW15, GH15, t, 1, 1)[2]), dark = samplePoints(new Float64Array(GW15 * GH15), GW15, GH15, 0.5, 100, 1);
  check('しきい値を上げると、明るいマスは増えない。真っ暗な画像では点を置かない', counts.every((c, i) => i === 0 || c <= counts[i - 1]) && dark[0].length === 0);
  let s = makeSC(xs.map((u) => u * 400), ys.map((v) => v * 300), [200], [300], P15); for (let k = 0; k < 3000 && !s.done; k++) scStep(s);
  check('枝が届いた点だけが消えた（消える半径の中に枝の点、総当たり）', scKillsOk(s));
  check('枝は明るい形まで届いた：点の半分以上が消えた（' + s.kills.length + ' / 600）', s.kills.length > 300 && s.done);
  reportSelfTest();
}

// ==================================================
// ここから下は「育てる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（標本箱：あたたかいクリーム色の台紙に、こげ茶の文字。サンゴ色（明るめ）と葉の緑（暗め）で明るさを変える）
const BG = [244, 238, 224];              // 台紙（クリーム色）
const INK = [62, 44, 32];                // 文字（こげ茶）
const CORAL = [222, 104, 80], LEAF = [58, 122, 68], OCHRE = [196, 146, 58], SLATE = [78, 110, 140], PLUM = [140, 84, 120];
const DIMC = [128, 108, 90], PANEL = [250, 246, 236], LINEC = [204, 190, 168], GRIDC = [235, 227, 210];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let boardBuf = null;
function paperBoard() {                 // クリーム色の台紙にうすい方眼（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.pixelDensity(1); boardBuf.background(...BG); boardBuf.strokeWeight(1); boardBuf.stroke(...GRIDC);
    for (let x = 0; x < width; x += 32) boardBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 32) boardBuf.line(0, y, width, y);
  }
  image(boardBuf, 0, 0);
}
function hashInts(h, v) { return Math.imul((h ^ (v | 0)) >>> 0, 16777619) >>> 0; }   // 整数を 1 つずつ混ぜるハッシュ（FNV 風）
function hashStart() { return 2166136261; }
function q6(v) { return Math.round(v * 1e6); }   // 小数は 1e-6 に丸めてからハッシュに入れる
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ形が育つ）。r = { s } を 1 つずつ持てば、いくつ育てても混ざらない
function makeRng(s) { return { s: (s >>> 0) || 1 }; }
function rndOf(r) {                    // 0〜1 の一様乱数（mulberry32）
  r.s = (r.s + 0x6d2b79f5) >>> 0;
  let t = r.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndIntOf(r, n) { return Math.min(n - 1, Math.floor(rndOf(r) * n)); }
function rndRangeOf(r, a, b) { return a + (b - a) * rndOf(r); }
// ---- 空間ハッシュ：平面を一辺 cs のマスに分けて、点の番号をマスごとに覚える。近くの点だけを調べれば済む（全部の組を調べない）
function makeHash(cs) { return { cs, m: new Map() }; }
function hashKey(ix, iy) { return (ix + 32768) * 65536 + (iy + 32768); }
function hashAdd(h, x, y, id) {
  let k = hashKey(Math.floor(x / h.cs), Math.floor(y / h.cs)), a = h.m.get(k);
  if (a) a.push(id); else h.m.set(k, [id]);
}
function hashNear(h, x, y, r, fn) {     // (x, y) から r 以内かもしれない点の番号すべてに fn(id) を呼ぶ（距離は呼ぶ側で確かめる）
  let x0 = Math.floor((x - r) / h.cs), x1 = Math.floor((x + r) / h.cs), y0 = Math.floor((y - r) / h.cs), y1 = Math.floor((y + r) / h.cs);
  for (let ix = x0; ix <= x1; ix++) for (let iy = y0; iy <= y1; iy++) { let a = h.m.get(hashKey(ix, iy)); if (a) for (let id of a) fn(id); }
}
function nearestIn(h, xs, ys, x, y, r) {   // r 以内でいちばん近い点 → [番号, 距離]（なければ [-1, Infinity]）
  let best = -1, bd = r;
  hashNear(h, x, y, r, (id) => { let d = Math.hypot(xs[id] - x, ys[id] - y); if (d <= bd && (best < 0 || d < bd || id < best)) { bd = d; best = id; } });
  return best < 0 ? [-1, Infinity] : [best, bd];
}
// ---- 空間コロニゼーション：引きつける点（葉の位置）に向かって枝が伸び、枝の先が近くまで来た点は消える
// p = { di：影響の半径, dk：消える半径, D：1 回に伸びる長さ, cap：枝の点の上限 }
function makeSC(ax, ay, rootX, rootY, p) {
  let st = { ax: ax.slice(), ay: ay.slice(), alive: new Uint8Array(ax.length).fill(1), nAlive: ax.length, nx: [], ny: [], par: [], depth: [], p, h: makeHash(Math.max(4, p.di / 2)), done: false, kills: [], age: 0, idle: 0 };
  for (let i = 0; i < rootX.length; i++) scAdd(st, rootX[i], rootY[i], -1);
  return st;
}
function scAdd(st, x, y, par) { let id = st.nx.length; st.nx.push(x); st.ny.push(y); st.par.push(par); st.depth.push(par < 0 ? 0 : st.depth[par] + 1); hashAdd(st.h, x, y, id); return id; }
function scNearest(st, x, y, r) {        // r 以内でいちばん近い枝の点（空間ハッシュで）
  let best = -1, bd = Infinity, rr = r * r, h = st.h, cs = h.cs;
  let x0 = Math.floor((x - r) / cs), x1 = Math.floor((x + r) / cs), y0 = Math.floor((y - r) / cs), y1 = Math.floor((y + r) / cs);
  for (let ix = x0; ix <= x1; ix++) for (let iy = y0; iy <= y1; iy++) {
    let a = h.m.get(hashKey(ix, iy)); if (!a) continue;
    for (let id of a) { let d2 = (st.nx[id] - x) ** 2 + (st.ny[id] - y) ** 2; if (d2 <= rr && (d2 < bd || (d2 === bd && id < best))) { bd = d2; best = id; } }
  }
  return [best, Math.sqrt(bd)];
}
function scStep(st) {                    // 1 回ぶん育てる → 増えた枝の点の数
  if (st.done) return 0;
  let p = st.p, n0 = st.nx.length, sx = new Float64Array(n0), sy = new Float64Array(n0), cnt = new Int32Array(n0), any = false, killed = 0;
  for (let a = 0; a < st.ax.length; a++) {
    if (!st.alive[a]) continue;
    let [id, d] = scNearest(st, st.ax[a], st.ay[a], p.di);
    if (id < 0) continue;
    if (d <= p.dk) { st.alive[a] = 0; st.nAlive--; killed++; st.kills.push([a, d, n0]); continue; }   // 枝の先が届いた点は消える（記録も残す）
    sx[id] += (st.ax[a] - st.nx[id]) / d; sy[id] += (st.ay[a] - st.ny[id]) / d; cnt[id]++; any = true;
  }
  let added = 0;
  for (let i = 0; i < n0 && st.nx.length < p.cap; i++) {
    if (!cnt[i]) continue;
    let L = Math.hypot(sx[i], sy[i]); if (L < 1e-6) continue;           // 反対向きの点どうしが打ち消したら、伸ばさない
    let x = st.nx[i] + (p.D * sx[i]) / L, y = st.ny[i] + (p.D * sy[i]) / L;
    if (scNearest(st, x, y, p.D * 0.3)[0] >= 0) continue;               // すでに同じ場所に点がある（行ったり来たり）→ 足さない
    scAdd(st, x, y, i); added++;
  }
  if (!any && st.nAlive > 0 && st.nx.length < p.cap) {                  // まだどの点にも届かない → いちばん新しい先端を、点のまん中へ伸ばす（幹）
    let mx = 0, my = 0, c = 0; for (let a = 0; a < st.ax.length; a++) if (st.alive[a]) { mx += st.ax[a]; my += st.ay[a]; c++; }
    let t = st.nx.length - 1, L = Math.hypot(mx / c - st.nx[t], my / c - st.ny[t]);
    if (L > 1e-6) { scAdd(st, st.nx[t] + (p.D * (mx / c - st.nx[t])) / L, st.ny[t] + (p.D * (my / c - st.ny[t])) / L, t); added++; }
  }
  st.age++; st.idle = added || killed ? 0 : st.idle + 1;
  if (st.nAlive === 0 || st.nx.length >= p.cap || st.idle > 20) st.done = true;   // ★ 止まる：点がなくなった・上限・もう伸びない
  return added;
}
function scThick(st) {                   // 枝の太さ：その先にある点の数（パイプのように、先の枝を全部まとめた太さ）
  let w = new Float64Array(st.nx.length).fill(1);
  for (let i = st.nx.length - 1; i >= 0; i--) if (st.par[i] >= 0) w[st.par[i]] += w[i];
  return w;
}
function scHash(st) { let h = hashStart(); for (let i = 0; i < st.nx.length; i++) { h = hashInts(h, q6(st.nx[i])); h = hashInts(h, q6(st.ny[i])); h = hashInts(h, st.par[i]); } return h; }
function scKillsOk(st) {                // 消えた点はどれも、消えたときにあった枝の点のどれかから dk 以内（総当たりで確かめる）。生きている点は今の枝から dk より遠い
  let ok = st.kills.length > 0;
  for (let [a, d, n0] of st.kills) {
    let m = Infinity; for (let i = 0; i < n0; i++) m = Math.min(m, Math.hypot(st.nx[i] - st.ax[a], st.ny[i] - st.ay[a]));
    if (!(m <= st.p.dk + 1e-9) || Math.abs(m - d) > 1e-9) ok = false;
  }
  return ok;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LEAF : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
