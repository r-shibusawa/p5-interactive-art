// ============================================
// 13 規則を進化させる（L システム）─ 「F を ○○ に書きかえる」という規則そのものを遺伝子にする。F = 前へ進む、+ − = 曲がる、[ ] = 枝の始まりと終わり。
// 'F' から書きかえを数回くり返した文字列をカメ（タートル）が描くと、植物のような形になる。真ん中が親、まわりは規則を少し変えた子。
// 変異：文字を変える・足す・消す・新しい枝 [+F] を足す・曲がる角度を変える。そのあと、かっこの対がそろうように直す。
// L システムそのもの（決まった規則で木を描く）はシリーズ 2 の 03 へ。ここでは規則を「選んで育てる」
// クリック 子を選ぶ / ← → 変異の確率 / Z 1 つ前の親へ / N 最初から（種） / S 保存
// ============================================

const MAXLEN13 = 24;                     // ★ 規則の長さの上限
const MAXF13 = 3000;                     // ★ 描く F の数の上限（書きかえの回数をこれで決める）
let rate13 = 0.15, seed13 = 1, gen13 = 0, par13 = null, kids13 = [], hist13 = [], cells13 = [], buf13 = null, dirty13 = true;

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  cells13 = cellsOf(9, 3, 40, 100, 600, 600, 10);
  buf13 = makeBuf(600, 600);
  restart13();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function rewrite(ax, rule, n) { let s = ax; for (let k = 0; k < n; k++) { let o = ''; for (let ch of s) o += ch === 'F' ? rule : ch; s = o; } return s; }
function countF(s) { let c = 0; for (let ch of s) if (ch === 'F') c++; return c; }
function itersFor(rule) { let k = countF(rule); if (k <= 1) return 5; return Math.max(1, Math.min(5, Math.floor(Math.log(MAXF13) / Math.log(k)))); }
function repair(s) {                    // 対のない ] と閉じていない [ を消す、空の [] を消す、F がなければ F
  let out = [], open = [];
  for (let ch of s) { if (ch === '[') { open.push(out.length); out.push(ch); } else if (ch === ']') { if (open.length) { open.pop(); out.push(ch); } } else out.push(ch); }
  while (open.length) out.splice(open.pop(), 1);
  let r = out.join(''), prev = ''; while (prev !== r) { prev = r; r = r.replace(/\[\]/g, ''); }
  return r.includes('F') ? r : 'F' + r;
}
function mutateRule(ge, rate) {         // 1 文字ごとに確率 rate で：取りかえ・後ろに足す・消す・新しい枝。角度も確率 rate でずらす
  let out = '';
  for (let ch of ge.rule) {
    if (rnd() >= rate) { out += ch; continue; }
    let u = rnd(), br = ch === '[' || ch === ']';
    if (u < 0.3) out += br ? ch : 'F+-'[rndInt(3)];             // 取りかえ
    else if (u < 0.55) out += ch + 'F+-'[rndInt(3)];            // 後ろに 1 文字足す
    else if (u < 0.85) out += br ? ch : '';                     // 消す
    else out += ch + '[' + '+-'[rndInt(2)] + 'F]';              // 新しい枝
  }
  let ang = ge.ang; if (rnd() < rate) ang = Math.round(clampv(ang + 8 * randn(), 5, 90));
  let r = repair(out);
  while (r.length > MAXLEN13) { let idx = []; for (let i = 0; i < r.length; i++) if (r[i] !== '[' && r[i] !== ']') idx.push(i); let k = idx[rndInt(idx.length)]; r = repair(r.slice(0, k) + r.slice(k + 1)); }   // 長すぎたら、かっこ以外を消して縮める
  return { rule: r, ang };
}
function turtle(s, ang) {               // 線分のリスト [x1, y1, x2, y2, 枝の深さ]。上向きに出発
  let x = 0, y = 0, a = -Math.PI / 2, st = [], out = [], da = (ang * Math.PI) / 180;
  for (let ch of s) {
    if (ch === 'F') { let nx = x + Math.cos(a), ny = y + Math.sin(a); out.push([x, y, nx, ny, st.length]); x = nx; y = ny; }
    else if (ch === '+') a += da; else if (ch === '-') a -= da;
    else if (ch === '[') st.push([x, y, a]); else if (ch === ']' && st.length) [x, y, a] = st.pop();
  }
  return { segs: out, end: [x, y] };
}
function restart13() { par13 = { rule: 'F[+F]F', ang: 22 }; rngPush(seed13); for (let k = 0; k < 3; k++) par13 = mutateRule(par13, 0.3); rngPop(); hist13 = []; gen13 = 0; breed13(); }
function breed13() { rngPush(seed13 * 7919 + gen13 + 1); kids13 = []; for (let i = 0; i < 9; i++) kids13.push(i === 4 ? { rule: par13.rule, ang: par13.ang } : mutateRule(par13, rate13)); rngPop(); dirty13 = true; }
function drawPlant(g, ge, c) {          // 形全体がマス c に収まるように描く
  let t = turtle(rewrite('F', ge.rule, itersFor(ge.rule)), ge.ang), x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, dm = 1;
  for (let s of t.segs) { x0 = Math.min(x0, s[0], s[2]); x1 = Math.max(x1, s[0], s[2]); y0 = Math.min(y0, s[1], s[3]); y1 = Math.max(y1, s[1], s[3]); dm = Math.max(dm, s[4]); }
  let sc = (0.88 * c.w) / Math.max(1e-6, x1 - x0, y1 - y0), ox = c.x + c.w / 2 - (sc * (x0 + x1)) / 2, oy = c.y + c.h * 0.94 - sc * y1;
  g.strokeWeight(1);
  for (let s of t.segs) { let u = s[4] / dm, col = u < 0.5 ? [SUN, ORC] : [ORC, MINT], v = u < 0.5 ? u * 2 : u * 2 - 1; g.stroke(col[0][0] * (1 - v) + col[1][0] * v, col[0][1] * (1 - v) + col[1][1] * v, col[0][2] * (1 - v) + col[1][2] * v, 200); g.line(ox + sc * s[0], oy + sc * s[1], ox + sc * s[2], oy + sc * s[3]); }
}

function draw() {
  greenBoard();
  hudTitle('規則を進化させる：L システムの書きかえ規則を遺伝子にして、選んで育てる', 'クリック 子を選ぶ　← → 変異の確率　Z 1 つ前の親へ　N 最初から（種）　S 保存');
  if (dirty13) {                                 // 世代が変わったときだけ、9 つの形を描き直す
    buf13.clear(); buf13.noStroke();
    for (let i = 0; i < 9; i++) { let c = cells13[i], cc = { x: c.x - 40, y: c.y - 100, w: c.w, h: c.h }; buf13.fill(...PANEL); buf13.rect(cc.x, cc.y, cc.w, cc.h, 8); drawPlant(buf13, kids13[i], cc); }
    dirty13 = false;
  }
  image(buf13, 40, 100);
  let hov = cellAt(cells13, mouseX, mouseY);
  for (let i = 0; i < 9; i++) { let c = cells13[i]; if (i === 4) frameSel(c.x, c.y, c.w, c.h, SUN, 3); else if (i === hov) frameSel(c.x, c.y, c.w, c.h, ORC, 2); }
  let px = 690, show = hov >= 0 ? kids13[hov] : par13;
  panelBox(px, 100, 550, 200);
  note('規則（' + (hov >= 0 && hov !== 4 ? 'マウスの子' : '親') + '）', px + 16, 128, INK, 15);
  note('F → ' + show.rule, px + 16, 164, SUN, 22);
  note('角度 ' + show.ang + '°　書きかえ ' + itersFor(show.rule) + ' 回　→ F が ' + Math.pow(Math.max(1, countF(show.rule)), itersFor(show.rule)) + ' 本', px + 16, 198, INK, 15);
  let s2 = rewrite('F', show.rule, 1), s3 = rewrite('F', show.rule, 2);
  note('1 回目：' + s2, px + 16, 230, DIMC, 13);
  note('2 回目：' + (s3.length > 66 ? s3.slice(0, 66) + '…（' + s3.length + ' 文字）' : s3), px + 16, 252, DIMC, 13);
  note('F = 前へ　+ − = 曲がる　[ ] = 枝（今の位置と向きを覚えて、] でもどる）', px + 16, 282, DIMC, 13);
  note('世代 ' + gen13 + '　種 ' + seed13 + '　変異の確率 ' + fmtN(rate13, 2) + '（1 文字あたり）', px, 336, INK, 15);
  note('これまでの親（左が古い）', px, 372, INK, 14);
  let hs = hist13.slice(-6).concat([par13]);
  for (let k = 0; k < hs.length; k++) note('F → ' + hs[k].rule + '　' + hs[k].ang + '°', px, 398 + k * 22, k === hs.length - 1 ? SUN : DIMC, 13);
  note('規則が 1 文字変わるだけで、形全体が変わる（書きかえを何回もくり返すから）', px, 572, DIMC, 13);
  note('「植物らしさ」を点数にするのは難しい → 人が選ぶ進化が向いている', px, 594, DIMC, 13);
  drawSelfTest();
}
function mousePressed() { let i = cellAt(cells13, mouseX, mouseY); if (i >= 0 && i !== 4) { hist13.push(par13); par13 = kids13[i]; gen13++; breed13(); } }
function keyPressed() {
  if (key === RIGHT_ARROW) { rate13 = clampv(rate13 + 0.05, 0.05, 0.6); breed13(); }
  if (key === LEFT_ARROW) { rate13 = clampv(rate13 - 0.05, 0.05, 0.6); breed13(); }
  if ((key === 'z' || key === 'Z') && hist13.length) { par13 = hist13.pop(); gen13++; breed13(); }
  if (key === 'n' || key === 'N') { seed13++; restart13(); }
  if (key === 's' || key === 'S') saveCanvas('lsystem_evolution', 'png');
  return false;
}

// やってみよう
// 1. 「草」「低い木」「海藻」など目標を決めて、何世代で近づけるかためそう
// 2. 同じ規則のまま角度だけ変わった子をくらべよう。角度だけで形はどれくらい変わる？
// 3. ★ MAXLEN13 を 40 にすると、どんな形が出てくる？
// 4. 規則を 2 つ（F と、新しい文字 X）にするには、rewrite と mutateRule をどう変える？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let s3 = rewrite('F', 'F[+F]F[-F]F', 3);
  check('既知の規則 F → F[+F]F[-F]F を 3 回：長さ 311、F は 5³ = 125 本', s3.length === 311 && countF(s3) === 125);
  let t = turtle('F+F+F+F', 90);
  check('カメ：F+F+F+F（90°）は正方形を描いて出発点にもどる', near(t.end[0], 0, 1e-12) && near(t.end[1], 0, 1e-12) && t.segs.length === 4);
  rngPush(131); let ge = { rule: 'F[+F]F', ang: 22 }, ok = true, diff = 0;
  for (let k = 0; k < 500; k++) {
    let c = mutateRule(ge, 0.3); if (c.rule !== ge.rule) diff++; ge = c;
    let d = 0; for (let ch of ge.rule) { if (ch === '[') d++; if (ch === ']') d--; if (d < 0) ok = false; }
    if (d !== 0 || !ge.rule.includes('F') || ge.rule.length > MAXLEN13 || ge.rule.includes('[]') || ge.ang < 5 || ge.ang > 90) ok = false;
  }
  rngPop();
  check('500 回変異させても、かっこの対はそろい、F があり、長さ ' + MAXLEN13 + ' 以下（変わった回数 ' + diff + '）', ok && diff > 100);
  rngPush(132); let same = 0, g0 = { rule: 'FF-[-F+F]+[+F-F]', ang: 25 }; for (let k = 0; k < 50; k++) { let c = mutateRule(g0, 0); if (c.rule === g0.rule && c.ang === g0.ang) same++; } rngPop();
  check('変異の確率 0 なら規則も角度も元のまま（50 回中 ' + same + ' 回）', same === 50 && repair(g0.rule) === g0.rule);
  let run = (s) => { rngPush(s); let g = { rule: 'F[+F]F', ang: 22 }; for (let k = 0; k < 10; k++) g = mutateRule(g, 0.3); rngPop(); return hashQ(g.rule + '|' + g.ang); };
  check('同じ種 → 10 回変異させた規則の指紋が一致、ちがう種 → ちがう', run(5) === run(5) && run(5) !== run(6));
  reportSelfTest();
}

// ==================================================
// ここから下は「進化の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（温室：深い緑の地、ミントの白い文字、蘭の紫とひまわりの黄色）
const BG = [14, 26, 20];                 // 背景（深い緑）
const INK = [232, 246, 236];             // 文字（ミントがかった白）
const ORC = [214, 130, 232], SUN = [255, 204, 64], MINT = [120, 220, 170], CORAL = [255, 120, 100], SKY = [120, 186, 250];
const DIMC = [146, 176, 158], PANEL = [22, 40, 31], LINEC = [52, 84, 66], GRIDC = [20, 36, 28];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let boardBuf = null;
function greenBoard() {                 // 深い緑の地にうすい点（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.pixelDensity(1); boardBuf.background(...BG); boardBuf.noStroke(); boardBuf.fill(...GRIDC);
    for (let x = 20; x < width; x += 40) for (let y = 20; y < height; y += 40) boardBuf.circle(x, y, 3);
  }
  image(boardBuf, 0, 0);
}
function frameSel(x, y, w, h, col, sw) { noFill(); stroke(...col); strokeWeight(sw || 3); rect(x - 2, y - 2, w + 4, h + 4, 6); }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ作品をもう一度つくれる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 数の列の「指紋」：1e-6 に丸めた整数で FNV-1a ハッシュ（同じ遺伝子なら同じ指紋）
function hashQ(arr) {
  let h = 2166136261 >>> 0;
  let feed = (v) => {
    if (Array.isArray(v) || ArrayBuffer.isView(v)) { for (let u of v) feed(u); h = Math.imul(h ^ 59, 16777619) >>> 0; return; }
    if (typeof v === 'string') { for (let i = 0; i < v.length; i++) h = Math.imul(h ^ v.charCodeAt(i), 16777619) >>> 0; return; }
    let q = Math.round(v * 1e6);
    for (let k = 0; k < 4; k++) { h = Math.imul(h ^ (((q % 256) + 256) % 256), 16777619) >>> 0; q = Math.floor(q / 256); }
  };
  feed(arr); return ('0000000' + h.toString(16)).slice(-8);
}
// ---- 子どもを並べるマス目：n 個を cols 列に。クリックした位置 → 何番目か
function cellsOf(n, cols, x, y, w, h, gap) {
  let rows = Math.ceil(n / cols), cw = (w - gap * (cols - 1)) / cols, ch = (h - gap * (rows - 1)) / rows, s = Math.min(cw, ch), out = [];
  for (let i = 0; i < n; i++) out.push({ x: x + (i % cols) * (s + gap), y: y + Math.floor(i / cols) * (s + gap), w: s, h: s });
  return out;
}
function cellAt(cs, mx, my) { for (let i = 0; i < cs.length; i++) { let c = cs[i]; if (mx >= c.x && mx < c.x + c.w && my >= c.y && my < c.y + c.h) return i; } return -1; }
// ---- 色の道具：t（0〜1）→ やわらかい色（コサインの配色）、HSV → RGB（どちらも 0〜1）
function cosPal(t, ph) { let a = 2 * Math.PI * (0.75 * t + ph); return [0.52 + 0.43 * Math.cos(a), 0.52 + 0.43 * Math.cos(a - 1.0), 0.52 + 0.43 * Math.cos(a - 2.0)]; }   // 位相を少しずつずらした 3 本の波
function hsv2rgb(h, s, v) {
  h = ((h % 1) + 1) % 1; let i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
  return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6];
}
function putRGB(g, rgb, w, h) {         // 0〜1 の RGB 配列（w×h×3）→ 画像バッファ g（w×h）
  g.loadPixels(); let px = g.pixels;
  for (let i = 0; i < w * h; i++) { px[4 * i] = 255 * clampv(rgb[3 * i], 0, 1); px[4 * i + 1] = 255 * clampv(rgb[3 * i + 1], 0, 1); px[4 * i + 2] = 255 * clampv(rgb[3 * i + 2], 0, 1); px[4 * i + 3] = 255; }
  g.updatePixels();
}
function makeBuf(w, h) { let g = createGraphics(w, h); g.pixelDensity(1); return g; }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-6, Math.abs(a) + Math.abs(b)); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
