// ============================================
// 09 考える層と動く層 ─ 大きなモデルは考えるのに時間がかかるので、ゆっくり（数回/秒）「次のサブ目標」を決める上の層と、
// 速く（60 回/秒）サブ目標へ手を動かす下の層に分ける。ベルトコンベアで流れてくるブロックをつかんで箱へ入れる。
// 上の層が遅い・見た情報が古い（遅れ）と、手は「もういない場所」へ向かってしまう。流れる速さを見て先回りする（予測）と救える
// （上の層を「何をするか」の記号の列で計画する方法は、シリーズ 69 の論理へ）
// ↑↓ 上の層の回数（回/秒）/ ← → 流れる速さ / L 上の層の遅れ 0 ⇔ 0.3 秒 / P 先回り（予測）あり ⇔ なし / スペース やり直し
// ============================================

const HZ_LIST = [1, 2, 5, 10, 30, 60];   // ★ 上の層が 1 秒に何回考えるか
const SPEEDS = [0, 0.1, 0.2, 0.3];       // ★ ベルトの速さ（机の幅 / 秒）
const VMAX9 = 0.6, KP9 = 0.25;           // ★ 下の層：手の最大の速さ（/秒）と、サブ目標へ寄せる強さ（1 コマあたり）
const BOX9 = [0.5, 0.82], BELT_Y = 0.35, CATCH_R = 0.03;
let hzIdx = 2, spIdx = 2, lagOn = false, predOn = false, sim9 = null, trace9 = [], ticks9 = [], bars9 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  reset9(); bars9 = evalRates();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function newSim(hz, sp, lag, pred) {
  return { hz, sp, lag: lag ? 18 : 0, pred, t: 0, bx: 0.05, by: BELT_Y, held: false, ex: 0.5, ey: 0.1, sub: [0.5, 0.1], obs: [], ticks: 0, delivered: [], spawnT: 0, waitT: -1 };
}
function planTick(s) {                    // 上の層：見た情報（遅れの分だけ古い）からサブ目標を決める
  let k = Math.max(0, s.obs.length - 1 - s.lag), o = s.obs[k] || [s.bx, s.by], prev = s.obs[Math.max(0, k - 1)] || o;
  s.ticks++;
  if (s.held) { s.sub = BOX9.slice(); return; }
  if (!s.pred) { s.sub = [o[0], o[1]]; return; }
  let vx = (o[0] - prev[0]) * 60, tArr = Math.hypot(o[0] - s.ex, o[1] - s.ey) / VMAX9 + s.lag / 60;   // 先回り：手が着くまでの時間 × 速さ
  s.sub = [clampv(o[0] + vx * tArr, 0, 1), o[1]];
}
function lowStep(s) {                     // 下の層：サブ目標へ寄せる（速さに上限）。着いたら つかむ / はなす
  let dx = (s.sub[0] - s.ex) * KP9, dy = (s.sub[1] - s.ey) * KP9, L = Math.hypot(dx, dy), m = VMAX9 / 60;
  if (L > m) { dx *= m / L; dy *= m / L; }
  s.ex += dx; s.ey += dy;
  if (!s.held && s.waitT < 0 && Math.hypot(s.bx - s.ex, s.by - s.ey) < CATCH_R) s.held = true;
  if (s.held) { s.bx = s.ex; s.by = s.ey; if (Math.hypot(BOX9[0] - s.ex, BOX9[1] - s.ey) < CATCH_R) { s.held = false; s.delivered.push(s.t - s.spawnT); s.waitT = 30; } }
}
function step9(s) {                       // 1 コマ（1/60 秒）
  if (s.waitT > 0 && --s.waitT === 0) { s.waitT = -1; s.bx = 0.05; s.by = BELT_Y; s.spawnT = s.t; }
  if (!s.held && s.waitT < 0) { s.bx += SPEEDS[s.sp] / 60; if (s.bx > 0.98) s.bx -= 0.93; }   // ベルトの端まで行ったら、はじめに戻る
  s.obs.push([s.bx, s.by]); if (s.obs.length > 40) s.obs.shift();
  if (s.t % Math.round(60 / HZ_LIST[s.hz]) === 0) planTick(s);
  lowStep(s); s.t++;
}
function firstDelivery(hz, sp, lag, pred, maxT) { let s = newSim(hz, sp, lag, pred); for (let k = 0; k < maxT; k++) { step9(s); if (s.delivered.length) return s.delivered[0] / 60; } return Infinity; }
function evalRates() { return HZ_LIST.map((h, i) => firstDelivery(i, spIdx, lagOn, predOn, 1800)); }   // 上の層の回数ごとに、最初の 1 個を箱に入れるまでの秒数
function reset9() { sim9 = newSim(hzIdx, spIdx, lagOn, predOn); trace9 = []; ticks9 = []; }

function draw() {
  whiteboard();
  hudTitle('考える層と動く層：ゆっくり決める上の層と、速く動く下の層', '↑↓ 上の層の回数（回/秒）　← → 流れる速さ　L 上の層の遅れ 0 ⇔ 0.3 秒　P 先回り（予測）あり ⇔ なし　スペース やり直し');
  let tk = sim9.ticks; step9(sim9); if (sim9.ticks > tk) ticks9.push(sim9.t);
  trace9.push([sim9.t, Math.hypot(sim9.sub[0] - sim9.bx, sim9.sub[1] - sim9.by), sim9.held]); if (trace9.length > 600) trace9.shift();
  // ---- 机とベルト
  let vw = { x: 30, y: 130, s: 480 }; noStroke(); fill(...TABLE_RGB); rect(vw.x, vw.y, vw.s, vw.s, 6);
  fill(190, 180, 160); rect(vw.x, tY(vw, BELT_Y) - 22, vw.s, 44);
  stroke(160, 150, 130); strokeWeight(2); for (let x = (sim9.t * SPEEDS[spIdx] / 60) % 0.08; x < 1; x += 0.08) line(tX(vw, x), tY(vw, BELT_Y) - 22, tX(vw, x), tY(vw, BELT_Y) + 22);
  stroke(...COLRGB[3]); strokeWeight(8); noFill(); rect(tX(vw, BOX9[0]) - 34, tY(vw, BOX9[1]) - 34, 68, 68, 4);
  drawArm(vw, sim9.ex, sim9.ey, sim9.held);
  if (sim9.waitT < 0 || sim9.held) { noStroke(); fill(...COLRGB[0]); rect(tX(vw, sim9.bx) - 14, tY(vw, sim9.by) - 14, 28, 28, 3); }
  stroke(...MORNG); strokeWeight(3); let sx = tX(vw, sim9.sub[0]), sy = tY(vw, sim9.sub[1]); line(sx - 10, sy - 10, sx + 10, sy + 10); line(sx - 10, sy + 10, sx + 10, sy - 10);
  stroke(...INK); strokeWeight(2); noFill(); circle(tX(vw, sim9.ex), tY(vw, sim9.ey), 16);
  note('オレンジの × = 上の層が決めたサブ目標（' + HZ_LIST[hzIdx] + ' 回/秒で更新）、黒い丸 = 手先（60 回/秒で動く）', 30, 640, INK, 13);
  note('上の層：' + HZ_LIST[hzIdx] + ' 回/秒、遅れ ' + (lagOn ? '0.3' : '0') + ' 秒、先回り ' + (predOn ? 'あり' : 'なし') + '　ベルト ' + SPEEDS[spIdx] + ' /秒　箱に入れた数 ' + sim9.delivered.length, 30, 112, INK, 15);
  // ---- サブ目標とブロックのずれ
  let g = { x: 600, y: 140, w: 620, h: 180, x0: sim9.t - 600, x1: sim9.t, y0: 0, y1: 0.5 };
  plotAxes(g, '時刻（最後の 10 秒）', 'サブ目標とブロックのずれ（つかむ前）', [], [0, 0.25, 0.5]);
  stroke(...MORNG, 120); strokeWeight(1); for (let t of ticks9) if (t > g.x0) line(gX(g, t), g.y, gX(g, t), g.y + g.h);
  stroke(...MRED); strokeWeight(2); let pts = []; for (let p of trace9) { if (p[2]) { polyline(pts); pts = []; continue; } pts.push([gX(g, p[0]), gY(g, Math.min(0.5, p[1]))]); } polyline(pts);
  note('縦の細い線 = 上の層が考えたとき。そのあいだ、サブ目標は止まったまま', 600, 352, DIMC, 13);
  // ---- 回数ごとの、最初の 1 個にかかった秒数
  let g2 = { x: 640, y: 430, w: 580, h: 220 }, mx = 30;
  note('上の層の回数ごとの、最初の 1 個を箱に入れるまでの秒数', 600, 392, INK, 14); note('（今の速さ・遅れ・先回りで、それぞれシミュレーションした結果）', 600, 410, DIMC, 12);
  stroke(...LINEC); fill(255); rect(g2.x, g2.y, g2.w, g2.h);
  for (let i = 0; i < HZ_LIST.length; i++) {
    let v = bars9[i], bw = g2.w / HZ_LIST.length, x = g2.x + i * bw + 12, h = isFinite(v) ? g2.h * Math.min(v, mx) / mx : g2.h;
    noStroke(); fill(...(i === hzIdx ? MBLUE : [150, 170, 210])); rect(x, g2.y + g2.h - h, bw - 24, h, 3);
    note(isFinite(v) ? fmtN(v, 1) + ' 秒' : '30 秒で無理', x, g2.y + g2.h - h - 6, INK, 12); note(HZ_LIST[i] + ' 回/秒', x + 4, g2.y + g2.h + 18, DIMC, 12);
  }
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) hzIdx = Math.min(HZ_LIST.length - 1, hzIdx + 1);
  if (key === DOWN_ARROW) hzIdx = Math.max(0, hzIdx - 1);
  if (key === RIGHT_ARROW) spIdx = Math.min(SPEEDS.length - 1, spIdx + 1);
  if (key === LEFT_ARROW) spIdx = Math.max(0, spIdx - 1);
  if (key === 'l' || key === 'L') lagOn = !lagOn;
  if (key === 'p' || key === 'P') predOn = !predOn;
  if ([UP_ARROW, DOWN_ARROW, LEFT_ARROW, RIGHT_ARROW, ' ', 'l', 'L', 'p', 'P'].includes(key)) { reset9(); bars9 = evalRates(); }
  return false;
}

// やってみよう
// 1. ベルトを止める（← で 0）と、上の層が 1 回/秒でも困らないのはなぜ？
// 2. 速さ 0.2 で、上の層を 1 → 60 回/秒に上げていくと、かかる時間はどう変わる？
// 3. L で遅れを入れると、60 回/秒でも追いかけっこになる。P の先回りでどれだけ救える？
// 4. 本物では、上の層（大きなモデル）は 1 秒に数回、下の層は 1 秒に数十〜数百回。なぜ分けるのか考えよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let s = newSim(0, 0, false, false); s.sub = [0.8, 0.6]; s.bx = -5; for (let k = 0; k < 240; k++) lowStep(s);
  check('下の層：止まったサブ目標へ、240 コマで 1e-6 以内に着く（速さの上限つき）', Math.hypot(s.ex - 0.8, s.ey - 0.6) < 1e-6);
  let cnt = HZ_LIST.map((h, i) => { let q = newSim(i, 0, false, false); for (let k = 0; k < 120; k++) step9(q); return q.ticks; });
  check('上の層は 2 秒（120 コマ）で、回数/秒 × 2 回だけ考える', cnt.every((c, i) => c === HZ_LIST[i] * 2));
  let still = HZ_LIST.map((h, i) => firstDelivery(i, 0, false, false, 1800));
  check('ベルトが止まっていれば、どの回数でも 30 秒以内に箱に入る', still.every((v) => isFinite(v)));
  let fast = firstDelivery(5, 2, false, false, 1800), slow = firstDelivery(0, 2, false, false, 1800);
  check('ベルトが動くと、60 回/秒の上の層は 1 回/秒より早く入れられる', fast < slow);
  let lagNo = firstDelivery(5, 3, true, false, 1800), lagPred = firstDelivery(5, 3, true, true, 1800);
  check('遅れ 0.3 秒・速さ 0.3：先回りすると、しないより早い（か同じ）', lagPred <= lagNo);
  reportSelfTest();
}

// ==================================================
// ここから下は「VLA の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（研究室のホワイトボード：白い板、黒っぽいマーカー、青・赤・緑のマーカー）
const BG = [250, 250, 246];              // 背景（ホワイトボード）
const INK = [38, 42, 50];                // 文字（黒っぽいマーカー）
const MBLUE = [30, 86, 196], MRED = [210, 52, 44], MGREEN = [46, 160, 86], MORNG = [226, 128, 24], MPURP = [126, 70, 176];
const DIMC = [112, 118, 128], PANEL = [240, 242, 246], LINEC = [196, 202, 212], GRIDC = [236, 239, 244];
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
function whiteboard() {                 // ホワイトボードの薄い方眼（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.background(...BG); boardBuf.strokeWeight(1); boardBuf.stroke(...GRIDC);
    for (let x = 0; x < width; x += 40) boardBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 40) boardBuf.line(0, y, width, y);
  }
  image(boardBuf, 0, 0);
}
function heatCol(v) {                   // 0〜1 → 白 → 青（注意の重みの色）
  v = clampv(v, 0, 1); return [250 - 220 * v, 250 - 164 * v, 246 - 50 * v];
}
function divCol(v) {                    // −1〜1 → 赤 ・ 白 ・ 青（符号のある数）
  v = clampv(v, -1, 1); return v >= 0 ? [250 - 220 * v, 250 - 164 * v, 246 - 50 * v] : [250 + 40 * v, 250 + 198 * v, 246 + 202 * v];
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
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
function shuffleArr(a) { for (let i = a.length - 1; i > 0; i--) { let j = rndInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 小さな語彙（この教材のために作った 32 語）。番号 = 配列の位置
const VOCAB = ['<始>', '<?>', '<終>',
  '赤い', '緑の', '黄色い', '青い', '紫の',                   // 色（ブロックは赤・緑・黄、箱は青・紫）
  'ブロック', '箱', 'もの', '机', '全部',                      // もの
  '左', '右', 'まん中',                                         // 場所
  'を', 'に', 'へ', 'の', 'と', '、', '。',                    // つなぎ
  'つかんで', '入れて', '置いて', '押して', '運んで', '片づけて', // 動き
  'まず', '次に', 'それから'];                                   // 順番
const UNK_ID = 1;
function wordId(w) { let i = VOCAB.indexOf(w); return i < 0 ? UNK_ID : i; }
function toIds(s) {                    // 文 → 番号の列（いちばん長く一致する語から取る「最長一致」）。知らない文字は <?> 1 つにまとめる
  let out = [], i = 0, unk = false;
  while (i < s.length) {
    if (s[i] === ' ') { i++; continue; }
    let best = -1, bl = 0;
    for (let k = 3; k < VOCAB.length; k++) { let w = VOCAB[k]; if (w.length > bl && s.startsWith(w, i)) { best = k; bl = w.length; } }
    if (best < 0) { if (!unk) out.push(UNK_ID); unk = true; i++; } else { out.push(best); unk = false; i += bl; }
  }
  return out;
}
function fromIds(ids) { return ids.map((k) => VOCAB[k] === undefined ? '<?>' : VOCAB[k]).join(''); }
const COLNAME = ['赤い', '緑の', '黄色い', '青い', '紫の'];            // 色の番号 0〜4（0〜2 = ブロック、3・4 = 箱）
const COLRGB = [[214, 52, 44], [52, 164, 80], [236, 196, 36], [40, 92, 214], [140, 70, 184]];
const TABLE_RGB = [226, 210, 180];       // 机の色
// ---- 2D の「つかんで運ぶ」シミュレータ。机は 0〜1 の正方形（y は奥が 1）。ロボットの手先（ex, ey）が動き、ブロックをつかんで箱へ
// ブロック b = { col（0 赤・1 緑・2 黄）, x, y, inBox（入った箱の番号、なければ −1）}、箱 = { col（3 青・4 紫）, x, y }
const VMAX = 0.035, GRAB_R = 0.07, BOX_R = 0.1;   // ★ 1 歩で動ける距離、つかめる距離、箱に入ったとみなす距離
function worldNew(blocks, boxes) {
  return { blocks: blocks.map((b) => ({ col: b.col, x: b.x, y: b.y, inBox: -1 })), boxes: boxes.map((b) => ({ col: b.col, x: b.x, y: b.y })), ex: 0.5, ey: 0.08, held: -1, t: 0 };
}
function worldRand(nb, nx) {           // ランダムな場面（ブロック nb 個、箱 nx 個。箱は左右に 1 つずつ、重ならないように置く）
  let pts = [], tries = 0;
  let free = (x, y, r) => pts.every((p) => Math.hypot(p[0] - x, p[1] - y) > r + p[2]);
  let boxes = [], blocks = [], side = rnd() < 0.5 ? 0 : 1;
  for (let i = 0; i < nx; i++) {
    let x, y; do { x = (i % 2 === side ? 0.1 : 0.62) + rnd() * 0.28; y = 0.55 + rnd() * 0.35; tries++; } while (!free(x, y, 0.1) && tries < 500);
    pts.push([x, y, 0.1]); boxes.push({ col: 3 + (i % 2), x, y });
  }
  let cols = shuffleArr([0, 1, 2]).slice(0, nb);
  for (let i = 0; i < nb; i++) {
    let x, y; do { x = 0.08 + rnd() * 0.84; y = 0.12 + rnd() * 0.4; tries++; } while (!free(x, y, 0.06) && tries < 900);
    pts.push([x, y, 0.06]); blocks.push({ col: cols[i], x, y });
  }
  blocks.sort((a, b) => a.col - b.col);
  return worldNew(blocks, boxes);
}
function worldCopy(w) { return { blocks: w.blocks.map((b) => Object.assign({}, b)), boxes: w.boxes.map((b) => Object.assign({}, b)), ex: w.ex, ey: w.ey, held: w.held, t: w.t }; }
function blockOf(w, col) { for (let i = 0; i < w.blocks.length; i++) if (w.blocks[i].col === col) return i; return -1; }
function boxOf(w, col) { for (let i = 0; i < w.boxes.length; i++) if (w.boxes[i].col === col) return i; return -1; }
function worldStep(w, a) {             // 行動 a = [vx, vy, g]：手先を動かす（速さに上限）、g > 0.5 なら閉じる（つかむ）、≤ 0.5 なら開く（はなす）
  let vx = clampv(a[0], -1, 1) * VMAX, vy = clampv(a[1], -1, 1) * VMAX, L = Math.hypot(vx, vy);
  if (L > VMAX) { vx *= VMAX / L; vy *= VMAX / L; }
  w.ex = clampv(w.ex + vx, 0, 1); w.ey = clampv(w.ey + vy, 0, 1); w.t++;
  if (w.held >= 0) { let b = w.blocks[w.held]; b.x = w.ex; b.y = w.ey; }
  if (a[2] > 0.5 && w.held < 0) {
    let best = -1, bd = GRAB_R;
    for (let i = 0; i < w.blocks.length; i++) { let b = w.blocks[i], d = Math.hypot(b.x - w.ex, b.y - w.ey); if (b.inBox < 0 && d < bd) { bd = d; best = i; } }
    if (best >= 0) { w.held = best; w.blocks[best].x = w.ex; w.blocks[best].y = w.ey; }
  } else if (a[2] <= 0.5 && w.held >= 0) {
    let b = w.blocks[w.held]; w.held = -1;
    for (let k = 0; k < w.boxes.length; k++) if (Math.hypot(w.boxes[k].x - b.x, w.boxes[k].y - b.y) < BOX_R) b.inBox = k;
  }
}
function moveToward(w, tx, ty) {       // 目標の点へ向かう速度（−1〜1 に正規化）
  let dx = tx - w.ex, dy = ty - w.ey, L = Math.hypot(dx, dy) / VMAX;
  return L > 1 ? [dx / VMAX / L, dy / VMAX / L] : [dx / VMAX, dy / VMAX];
}
function expertAct(w, bi, xi) {        // お手本（スクリプトの専門家）：ブロック bi を箱 xi へ。戻り値 [vx, vy, g]
  let b = w.blocks[bi], x = w.boxes[xi];
  if (b.inBox === xi) return [0, 0, 0];
  if (w.held >= 0 && w.held !== bi) return [0, 0, 0];             // ちがう物を持っていたら、はなす
  if (w.held !== bi) { let v = moveToward(w, b.x, b.y); return [v[0], v[1], Math.hypot(b.x - w.ex, b.y - w.ey) < 0.05 ? 1 : 0]; }
  let v = moveToward(w, x.x, x.y); return [v[0], v[1], Math.hypot(x.x - w.ex, x.y - w.ey) < 0.05 ? 0 : 1];
}
function sceneItems(w) {               // 画像を作るための物の一覧
  let out = w.boxes.map((b) => ({ kind: 1, col: b.col, x: b.x, y: b.y }));
  for (let b of w.blocks) out.push({ kind: 0, col: b.col, x: b.x, y: b.y });
  out.push({ kind: 2, col: 0, x: w.ex, y: w.ey });
  return out;
}
// ---- 机と腕を描く。vw = { x, y, s }（机の左上と 1 辺の画素数）
function tX(vw, x) { return vw.x + x * vw.s; }
function tY(vw, y) { return vw.y + (1 - y) * vw.s; }
function drawTable(vw, w, opt) {
  opt = opt || {};
  noStroke(); fill(...TABLE_RGB); rect(vw.x, vw.y, vw.s, vw.s, 6);
  for (let x of w.boxes) { stroke(...COLRGB[x.col]); strokeWeight(vw.s * 0.018); noFill(); rect(tX(vw, x.x) - vw.s * 0.07, tY(vw, x.y) - vw.s * 0.07, vw.s * 0.14, vw.s * 0.14, 4); }
  if (!opt.noArm) drawArm(vw, w.ex, w.ey, w.held >= 0);
  for (let b of w.blocks) { noStroke(); fill(...COLRGB[b.col]); let r = vw.s * 0.035; rect(tX(vw, b.x) - r, tY(vw, b.y) - r, 2 * r, 2 * r, 2); }
  if (!opt.noArm) { stroke(...INK); strokeWeight(2); noFill(); let g = vw.s * (w.held >= 0 ? 0.045 : 0.06); line(tX(vw, w.ex) - g, tY(vw, w.ey) - 6, tX(vw, w.ex) - g, tY(vw, w.ey) + 6); line(tX(vw, w.ex) + g, tY(vw, w.ey) - 6, tX(vw, w.ex) + g, tY(vw, w.ey) + 6); }
}
function drawArm(vw, ex, ey, closed) {  // 机の手前のまん中に根元がある 2 関節の腕（絵のための逆運動学。肘は外側に曲げる）
  let bx = 0.5, by = -0.12, L1 = 0.68, L2 = 0.62, dx = ex - bx, dy = ey - by, d = clampv(Math.hypot(dx, dy), 0.08, L1 + L2 - 1e-6);
  let c = clampv((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1), q2 = (ex < bx ? 1 : -1) * Math.acos(c), q1 = Math.atan2(dy, dx) - Math.atan2(L2 * Math.sin(q2), L1 + L2 * Math.cos(q2));
  let mx = bx + L1 * Math.cos(q1), my = by + L1 * Math.sin(q1);
  stroke(120, 126, 138, 200); strokeWeight(vw.s * 0.04); line(tX(vw, bx), tY(vw, by), tX(vw, mx), tY(vw, my)); strokeWeight(vw.s * 0.03); line(tX(vw, mx), tY(vw, my), tX(vw, ex), tY(vw, ey));
  noStroke(); fill(...INK); circle(tX(vw, bx), tY(vw, by), vw.s * 0.07); circle(tX(vw, mx), tY(vw, my), vw.s * 0.035);
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(255); rect(g.x, g.y, g.w, g.h);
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function lossPlot(g, hist, col, label) { // 学習曲線（縦は対数）
  let lo = Infinity, hi = -Infinity; for (let v of hist) if (v > 0 && isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  if (!(hi > 0)) { lo = 0.01; hi = 1; }
  let L0 = Math.floor(Math.log10(lo)), L1 = Math.max(L0 + 1, Math.ceil(Math.log10(hi))), gg = Object.assign({}, g, { x0: 0, x1: Math.max(10, hist.length), y0: L0, y1: L1 });
  plotAxes(gg, '学習の回数', label || '損失（対数）', [0, gg.x1], []);
  noStroke(); fill(...DIMC); textSize(11); textAlign(RIGHT, CENTER); for (let e = L0; e <= L1; e++) text('1e' + e, g.x - 4, gY(gg, e));
  drawCurve(gg, hist.map((v) => Math.log10(Math.max(v, 1e-12))), col, 2);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MGREEN : MRED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
