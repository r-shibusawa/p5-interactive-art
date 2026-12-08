// ============================================
// 12 見えない透かしと来歴 ─ 鍵（数）から ±1 の模様を作り、絵にごく弱く（明るさ ±3 / 255）足す。目では見えない。
// 検出は相関：絵の細かい成分（となり 4 つの平均との差）と模様を掛けて足し、ばらつきで割った点数 z。正しい鍵なら大きく、ちがう鍵なら 0 のまわり（±2 くらい）。
// ノイズを足しても、一部を切り抜いても、画素がたくさん残っていれば検出できる。
// 下は来歴の記録：編集の 1 段ごとに「前の記録のハッシュ + 内容 + 絵のハッシュ」のハッシュを作り、鎖のようにつなぐ。途中を書きかえると、そこで鎖が切れる。
// ※ ここのハッシュは簡単なおもちゃ（FNV）で、本物の電子署名ではない。本物の来歴の記録（C2PA など）は暗号の署名を使う
// ↑↓ ノイズの強さ　← → 切り抜き　クリック 記録を書きかえる　T 書きかえたあとハッシュも計算し直す　R 元にもどす　S 画像を保存
// ============================================

const W12 = 160, AMP12 = 3, KEY12 = 2468, THR12 = 4;   // ★ 絵の大きさ、透かしの強さ（0〜255 の明るさで）、正しい鍵、検出のしきい値
const NOISES12 = [0, 10, 20, 40], CROPS12 = [1, 0.6, 0.35, 0.15];   // ★ ノイズの強さ、切り抜いて残す割合（1 辺の長さ）
let art12, marked12, nIdx12 = 0, cIdx12 = 0, chain12 = [], rehash12 = false, imgBuf12 = {};

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  art12 = makeArt12(1201); marked12 = addMark12(art12, KEY12);
  chain12 = buildChain12();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeArt12(seed) {               // 種から作る作品（白い紙に、やわらかい円と帯）。明るさ 0〜255
  rngPush(seed); let a = new Float64Array(W12 * W12), blobs = [];
  for (let k = 0; k < 7; k++) blobs.push([rndRange(20, 140), rndRange(20, 140), rndRange(12, 40), rndRange(60, 170)]);
  let ang = rndRange(0, Math.PI), fq = rndRange(0.05, 0.12); rngPop();
  for (let y = 0; y < W12; y++) for (let x = 0; x < W12; x++) {
    let v = 236 - 0.25 * y + 18 * Math.sin(fq * (x * Math.cos(ang) + y * Math.sin(ang)));
    for (let [bx, by, r, d] of blobs) { let q = Math.hypot(x - bx, y - by) / r; if (q < 1) v -= d * (1 - q * q); }
    a[y * W12 + x] = clampv(v, 0, 255);
  }
  return a;
}
function markPattern(key) { rngPush(key); let p = new Int8Array(W12 * W12); for (let i = 0; i < p.length; i++) p[i] = rnd() < 0.5 ? -1 : 1; rngPop(); return p; }   // 鍵 → ±1 の模様
function addMark12(img, key) { let p = markPattern(key); return img.map((v, i) => v + AMP12 * p[i]); }   // 0〜255 の外にはみ出してもそのまま（丸めない）
function attack12(img, noise, keep, seed) {   // ノイズを足し、まん中の正方形だけ残す → { 画素, 残った場所 }
  rngPush(seed); let out = new Float64Array(img.length), idx = [], m = Math.round(W12 * keep), o = Math.floor((W12 - m) / 2);
  for (let i = 0; i < img.length; i++) out[i] = img[i] + noise * randn();
  rngPop();
  for (let y = o; y < o + m; y++) for (let x = o; x < o + m; x++) idx.push(y * W12 + x);
  return { px: out, idx };
}
function detect12(px, idx, key) {        // 相関の点数 z。絵のなめらかな部分は相関をじゃまするので、まず「となり 4 つの平均との差」（細かい成分）だけを取り出す
  let p = markPattern(key), inR = new Uint8Array(px.length); for (let i of idx) inR[i] = 1;
  let s = 0, v = 0, n = 0;
  for (let i of idx) {
    let x = i % W12, y = (i - x) / W12; if (x < 1 || y < 1 || x >= W12 - 1 || y >= W12 - 1 || !inR[i - 1] || !inR[i + 1] || !inR[i - W12] || !inR[i + W12]) continue;
    let r = px[i] - (px[i - 1] + px[i + 1] + px[i - W12] + px[i + W12]) / 4; s += r * p[i]; v += r * r; n++;
  }
  return n ? s / Math.sqrt(Math.max(1e-12, v)) : 0;   // 透かしがなければ平均 0、ばらつき 1 くらい
}
function imgHash12(px) { let h = 0x811c9dc5; for (let v of px) { let q = Math.round(v * 16) & 0xffff; h ^= q & 255; h = Math.imul(h, 16777619) >>> 0; h ^= q >>> 8; h = Math.imul(h, 16777619) >>> 0; } return hex8(h); }
function linkHash(prev, desc, ih) { return hex8(strHash(prev + '|' + desc + '|' + ih)); }   // 鎖の 1 つ分のハッシュ
function buildChain12() {                // 編集の記録：作成 → 透かし → 明るさ → 切り抜き → 公開
  let steps = [['作成（種 1201 から生成）', art12], ['透かしを入れる（鍵の番号は秘密）', marked12], ['明るさを少し上げる', marked12.map((v) => v + 6)],
    ['まん中を切り抜く', attack12(marked12, 0, 0.6, 1).px], ['公開する', attack12(marked12, 0, 0.6, 1).px]];
  let out = [], prev = '00000000';
  for (let [desc, px] of steps) { let ih = imgHash12(px), h = linkHash(prev, desc, ih); out.push({ desc, ih, prev, h }); prev = h; }
  return out;
}
function verifyChain(ch) {               // 最初に切れている場所（−1 なら全部 OK）
  let prev = '00000000';
  for (let k = 0; k < ch.length; k++) { let r = ch[k]; if (r.prev !== prev || linkHash(r.prev, r.desc, r.ih) !== r.h) return k; prev = r.h; }
  return -1;
}
function tamper12(ch, k, rehash) {       // k 番目の内容を書きかえる（rehash なら、その記録のハッシュも計算し直す）
  ch[k].desc = ch[k].desc.replace(/（書きかえ）$/, '') + '（書きかえ）';
  if (rehash) ch[k].h = linkHash(ch[k].prev, ch[k].desc, ch[k].ih);
}
function showGray(key, px, x, y, sz, gain, offs) {   // 0〜255 の配列を画面に（gain 倍して offs を足す）
  let im = imgBuf12[key]; if (!im) im = imgBuf12[key] = createImage(W12, W12);
  im.loadPixels(); for (let i = 0; i < px.length; i++) { let v = clampv((px[i] - (offs || 0)) * (gain || 1) + (offs ? 128 : 0), 0, 255); im.pixels[4 * i] = v; im.pixels[4 * i + 1] = v; im.pixels[4 * i + 2] = v; im.pixels[4 * i + 3] = 255; }
  im.updatePixels(); image(im, x, y, sz, sz); noFill(); stroke(...LINEC); rect(x, y, sz, sz);
}

function draw() {
  wallBg();
  hudTitle('見えない透かしと来歴：鍵から作った模様を弱く足し、相関で見つける', '↑↓ ノイズの強さ（' + NOISES12[nIdx12] + '）　← → 切り抜き（1 辺 ' + Math.round(CROPS12[cIdx12] * 100) + '%）　クリック 記録を書きかえる　T 書きかえたあとハッシュも計算し直す（' + (rehash12 ? 'する' : 'しない') + '）　R 元にもどす　S 画像を保存');
  let at = attack12(marked12, NOISES12[nIdx12], CROPS12[cIdx12], 77), sz = 180, y0 = 130;
  if (frameCount % 30 === 1 || !imgBuf12.cache) {
    imgBuf12.cache = { right: detect12(at.px, at.idx, KEY12), plain: detect12(attack12(art12, NOISES12[nIdx12], CROPS12[cIdx12], 77).px, at.idx, KEY12), wrong: [] };
    for (let k = 1; k <= 20; k++) imgBuf12.cache.wrong.push(detect12(at.px, at.idx, KEY12 + 7919 * k));
  }
  let C = imgBuf12.cache;
  note('もとの作品', 30, y0 - 10, INK, 13); showGray('a', art12, 30, y0, sz);
  note('透かし入り（見た目は同じ）', 230, y0 - 10, INK, 13); showGray('m', marked12, 230, y0, sz);
  note('差 × 20（これが透かし）', 430, y0 - 10, INK, 13); showGray('d', marked12.map((v, i) => v - art12[i]), 430, y0, sz, 20, 0.0001);
  note('ノイズ + 切り抜き後', 630, y0 - 10, INK, 13);
  let shown = at.px.slice(), m = Math.round(W12 * CROPS12[cIdx12]), o = Math.floor((W12 - m) / 2);
  for (let y = 0; y < W12; y++) for (let x = 0; x < W12; x++) if (x < o || x >= o + m || y < o || y >= o + m) shown[y * W12 + x] = 245;
  showGray('t', shown, 630, y0, sz);
  // 点数の数直線
  let lx = 840, ly = 150, lw = 380, sc = lw / 64, X = (v) => lx + clampv(v + 4, 0, 64) * sc;
  note('検出の点数 z（正しい鍵 1 つと、ちがう鍵 20 個）', lx, ly - 20, INK, 13);
  stroke(...LINEC); strokeWeight(2); line(lx, ly + 30, lx + lw, ly + 30);
  for (let v of [0, 10, 20, 30, 40, 50, 60]) { stroke(...LINEC); line(X(v), ly + 24, X(v), ly + 36); note(String(v), X(v) - 4, ly + 54, DIMC, 11); }
  stroke(...ORANGE); strokeWeight(1); line(X(THR12), ly, X(THR12), ly + 44);
  for (let w of C.wrong) { noStroke(); fill(...DIMC, 160); circle(X(w), ly + 30, 9); }
  noStroke(); fill(...BLUE); circle(X(C.right), ly + 30, 14); fill(...ORANGE); rect(X(C.plain) - 5, ly + 25, 10, 10);
  let found = C.right > THR12, maxW = Math.max(...C.wrong);
  note('正しい鍵 z = ' + fmtN(C.right, 1) + (found ? '　→ 透かしあり' : '　→ 見つからない'), lx, ly + 84, found ? BLUE : BADC, 15);
  note('ちがう鍵 20 個の最大 ' + fmtN(maxW, 1) + '　透かしなしの絵 ' + fmtN(C.plain, 1) + '（四角）', lx, ly + 106, DIMC, 13);
  note('しきい値 ' + THR12 + '（オレンジの線）。残った画素 ' + at.idx.length + ' 個', lx, ly + 126, DIMC, 13);
  note('ノイズが強いほど、残る画素が少ないほど、点数は下がる（目安 z ≈ 3·√画素数 / 細かい成分のばらつき）', 30, y0 + sz + 26, DIMC, 13);
  // ---- 来歴の鎖
  let bad = verifyChain(chain12), cy = 400, bw = 226;
  note('来歴の記録（ハッシュの鎖）：' + (bad < 0 ? '全部つながっている ✓' : (bad + 1) + ' 番目で切れている ✗'), 30, cy - 14, bad < 0 ? OKC : BADC, 15);
  for (let k = 0; k < chain12.length; k++) {
    let r = chain12[k], x = 30 + k * (bw + 18), broken = bad >= 0 && k >= bad;
    stroke(...(broken ? BADC : LINEC)); strokeWeight(broken ? 2 : 1); fill(...PANEL); rect(x, cy, bw, 150, 6);
    note((k + 1) + '. ' + r.desc, x + 10, cy + 24, r.desc.indexOf('書きかえ') >= 0 ? BADC : INK, 13);
    note('前のハッシュ ' + r.prev, x + 10, cy + 54, DIMC, 12);
    note('絵のハッシュ ' + r.ih, x + 10, cy + 76, DIMC, 12);
    note('この記録 ' + r.h, x + 10, cy + 104, INK, 13);
    let ok = linkHash(r.prev, r.desc, r.ih) === r.h; note(ok ? '計算し直しても同じ ✓' : '計算し直すとちがう ✗', x + 10, cy + 132, ok ? OKC : BADC, 12);
    if (k + 1 < chain12.length) { stroke(...(chain12[k + 1].prev === r.h ? DIMC : BADC)); strokeWeight(2); arrowLine(x + bw + 2, cy + 75, x + bw + 16, cy + 75, 6); }
  }
  note('この記録のハッシュ = ハッシュ（前のハッシュ | 内容 | 絵のハッシュ）。どこかを書きかえると、その記録か、次の記録の「前のハッシュ」と合わなくなる', 30, cy + 178, INK, 13);
  note('T で「ハッシュも計算し直す」にしても、次の記録とつながらなくなる。全部を作り直されると、この仕組みだけでは見破れない → 本物は暗号の署名で、だれが作った記録かを確かめる', 30, cy + 198, DIMC, 13);
  note('※ ここの FNV ハッシュはおもちゃで、わざと同じハッシュを作ることもできる。本物の電子署名ではない', 30, cy + 218, ORANGE, 13);
  drawSelfTest();
}
function mousePressed() {
  for (let k = 0; k < chain12.length; k++) { let x = 30 + k * 244; if (mouseX >= x && mouseX <= x + 226 && mouseY >= 400 && mouseY <= 550) tamper12(chain12, k, rehash12); }
}
function keyPressed() {
  if (key === UP_ARROW) nIdx12 = Math.min(NOISES12.length - 1, nIdx12 + 1);
  if (key === DOWN_ARROW) nIdx12 = Math.max(0, nIdx12 - 1);
  if (key === RIGHT_ARROW) cIdx12 = Math.min(CROPS12.length - 1, cIdx12 + 1);
  if (key === LEFT_ARROW) cIdx12 = Math.max(0, cIdx12 - 1);
  if (key === 't' || key === 'T') rehash12 = !rehash12;
  if (key === 'r' || key === 'R') chain12 = buildChain12();
  if (key === 's' || key === 'S') saveCanvas('watermark', 'png');
  imgBuf12.cache = null;
  return false;
}

// やってみよう
// 1. ノイズ 40・切り抜き 15% にすると、透かしは見つかる？ 正しい鍵とちがう鍵の点がまざるのはどこから？
// 2. ★ AMP12 を 1 にすると？ 10 にすると、差 × 20 の絵と、見た目はどうなる？
// 3. 2 番目の記録を書きかえると、どこが ✗ になる？ T を「する」にして書きかえると？
// 4. 透かしも来歴の記録も、消されたり作り直されたりすることがある。どんなときに役に立ち、どんなときに足りない？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let art = makeArt12(1201), mk = addMark12(art, KEY12), ok = true, details = [];
  for (let [nz, kp] of [[0, 1], [20, 1], [20, 0.5], [40, 0.6]]) {
    let at = attack12(mk, nz, kp, 5), r = detect12(at.px, at.idx, KEY12), w = []; for (let k = 1; k <= 20; k++) w.push(detect12(at.px, at.idx, KEY12 + 7919 * k));
    if (!(r > Math.max(...w) && r > THR12)) ok = false; details.push(fmtN(r, 1) + '>' + fmtN(Math.max(...w), 1));
  }
  check('正しい鍵の点数は、ちがう鍵 20 個のどれよりも大きく、しきい値をこえる（ノイズ・切り抜きの 4 通り：' + details.join('、') + '）', ok);
  let pl = detect12(art, attack12(art, 0, 1, 5).idx, KEY12);
  check('透かしのない絵では、正しい鍵でも点数はしきい値より小さい（' + fmtN(pl, 2) + '）', Math.abs(pl) < THR12);
  let dmax = 0; for (let i = 0; i < art.length; i++) dmax = Math.max(dmax, Math.abs(mk[i] - art[i]));
  check('透かしの差は、どの画素も ±' + AMP12 + ' だけ（0〜255 のうち）', near(dmax, AMP12, 1e-9));
  art12 = art; marked12 = mk;
  let base = buildChain12(), allOk = verifyChain(base) === -1, brk = true;
  for (let k = 0; k < base.length; k++) for (let re of [false, true]) { let c = buildChain12(); tamper12(c, k, re); let b = verifyChain(c); if (!(b === k || (re && b === k + 1) || (re && k === base.length - 1 && b === -1))) brk = false; }
  let lastRe = buildChain12(); tamper12(lastRe, base.length - 1, true);
  check('来歴の鎖：そのままなら全部つながる。どの記録（' + base.length + ' 個）を書きかえても、そこか次で切れる', base.length === 5 && allOk && brk);
  check('最後の記録をハッシュごと作り直されると、この鎖だけでは見破れない（だから本物は暗号の署名を使う）', verifyChain(lastRe) === -1);
  let px2 = mk.slice(); px2[100] += 1;
  check('絵のハッシュは、1 画素だけ変えても変わる。同じ絵なら同じ', imgHash12(mk) !== imgHash12(px2) && imgHash12(mk) === imgHash12(addMark12(makeArt12(1201), KEY12)));
  reportSelfTest();
}

// ==================================================
// ここから下は「生成 AI の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（ギャラリーの白い壁：グラファイトの文字、作品ラベルの青、合図のオレンジ）
const WALL = [245, 243, 239];            // 背景（白い壁）
const INK = [40, 42, 47];                // 文字（グラファイト）
const BLUE = [47, 92, 154], ORANGE = [226, 106, 28], OKC = [38, 128, 84], BADC = [196, 52, 40];
const DIMC = [118, 121, 128], PANEL = [255, 255, 255], LINEC = [214, 209, 200], PAPER = [251, 250, 247];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function wallBg() { background(...WALL); noStroke(); fill(232, 229, 223); rect(0, height - 6, width, 6); }   // 白い壁と、下に床のふち
function progressBar(x, y, w, v, label) {   // 学習の進み具合（0〜1）
  noStroke(); fill(...LINEC); rect(x, y, w, 8, 4); fill(...BLUE); rect(x, y, w * clampv(v, 0, 1), 8, 4);
  if (label) note(label, x, y - 6, DIMC, 12);
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ絵・同じ学習をくり返せる）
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function randnVec(n) { let o = new Float64Array(n); for (let i = 0; i < n; i++) o[i] = randn(); return o; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 文字列のハッシュ（FNV-1a 32 ビット。暗号には使えない、おもちゃのハッシュ）
function strHash(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { let c = s.charCodeAt(i); h ^= c & 255; h = Math.imul(h, 16777619) >>> 0; h ^= c >>> 8; h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
function hex8(h) { return ('00000000' + (h >>> 0).toString(16)).slice(-8); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-8, Math.abs(a) + Math.abs(b)); }
function gradCheckMlp(net, lossFn, picks) {   // 逆伝播の勾配と、差分 (L(w + h) − L(w − h)) / 2h をくらべる → いちばん大きい相対誤差
  let worst = 0;
  for (let [l, k] of picks) {
    let La = net.L[l], w0 = La.W[k], h = 1e-5;
    La.W[k] = w0 + h; let lp = lossFn(); La.W[k] = w0 - h; let lm = lossFn(); La.W[k] = w0;
    let fd = (lp - lm) / (2 * h);
    if (Math.abs(fd) + Math.abs(La.gW[k]) > 1e-7) worst = Math.max(worst, relErr(fd, La.gW[k]));
  }
  return worst;
}
