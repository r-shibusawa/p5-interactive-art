// ============================================
// 08 キュッとすべる ─ ばねで引かれる箱。ゆっくり引くと「くっつく → すべる」をくり返し、速く引くとなめらかにすべる。
//   くっつき：ばねの力が、静止摩擦 μs·N をこえるまで動かない
//   すべり　：m·x″ = k·(のび) + c·(V − v) − N·μ(v)、　μ(v) = μk + (μs − μk)·e^(−v/vs)（すべり出すと、摩擦がへる）
// 指でこすったグラスや、床のくつの「キュッ」も、こうしたくっつきとすべりのくり返しで起きる。
// 状態を「くっつき／すべり」に分け、すべりの間は RK4（ルンゲ–クッタ法、1/2000 秒ごと）で解く。
// ← → 引く速さ　↑↓ 摩擦の差（μs）　Z X ばねのかたさ　A 自動　R はじめから　Q 音　S 画像を保存
// ============================================

const M08 = 0.5, G08 = 9.8, MUK08 = 0.35, VS08 = 0.05, C08 = 4, HS08 = 1 / 2000;   // 重さ [kg]、重力、動摩擦、摩擦が下がる速さ [m/s]、ねばり [N·s/m]、時間のきざみ
const VMAP08 = Array.from({ length: 30 }, (v, i) => 0.01 + i * 0.009);
let pull08 = 0.04, mus08 = 0.6, k08 = 200, sim08, trace08 = [], left08 = 0, clock08 = 0, map08 = [], job08 = 0, stripe08 = 0, puff08 = 0, tSamp08 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart08(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart08() { pull08 = 0.04; mus08 = 0.6; k08 = 200; clock08 = 0; stripe08 = 0; puff08 = 0; remap08(); sim08 = start08(false); trace08 = []; }
function remap08() { map08 = []; job08 = 0; }
function par08() { return { mu: mus08, k: k08 }; }
function fric08(v, p) { return M08 * G08 * (MUK08 + (p.mu - MUK08) * Math.exp(-v / VS08)); }      // すべっているときの摩擦力（速いほど小さい）
function vCrit08(p) { let q = (M08 * G08 * (p.mu - MUK08)) / (VS08 * C08); return q > 1 ? VS08 * Math.log(q) : 0; }   // なめらかなすべりが、小さなゆれに負けなくなる速さ：摩擦の下がり方 = ねばり c
function start08(sliding, V, p) { return sliding ? { e: fric08(V, p) / p.k, v: V * 1.02, st: false, n: 0 } : { e: 0, v: 0, st: true, n: 0 }; }   // e = ばねののび、v = 箱の速さ、st = くっついている、n = すべり出した回数
function step08(s, V, p) {
  let h = HS08, N = M08 * G08; if (s.st) { s.e += V * h; s.v = 0; if (p.k * s.e + C08 * V > p.mu * N) { s.st = false; s.n++; } return; }
  let ac = (e, v) => (p.k * e + C08 * (V - v) - fric08(Math.max(0, v), p)) / M08, e = s.e, v = s.v, a1 = V - v, b1 = ac(e, v), a2 = V - v - (h / 2) * b1, b2 = ac(e + (h / 2) * a1, v + (h / 2) * b1), a3 = V - v - (h / 2) * b2, b3 = ac(e + (h / 2) * a2, v + (h / 2) * b2), a4 = V - v - h * b3, b4 = ac(e + h * a3, v + h * b3);
  s.e += (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4); s.v += (h / 6) * (b1 + 2 * b2 + 2 * b3 + b4); if (s.v <= 0) { s.v = 0; s.st = true; }
}
function swing08(V, p, sliding, T) {     // T 秒動かし、後半の「速さのゆれ幅 ÷ 引く速さ」と、くっついていた割合
  let s = start08(sliding, V, p), n = Math.round(T / HS08), lo = 1e9, hi = 0, st = 0, m = 0, e = 0; for (let i = 0; i < n; i++) { step08(s, V, p); if (i > n * 0.6) { lo = Math.min(lo, s.v); hi = Math.max(hi, s.v); st += s.st ? 1 : 0; e += s.e; m++; } } return { amp: hi - lo, stick: st / m, ext: e / m, n: s.n };
}

function draw() {
  linenBg(); let dt = Math.min(0.05, deltaTime / 1000), p = par08(); if (autoOn) { clock08 += dt; let q = clock08 % 18; pull08 = q < 6 ? 0.04 : q < 10 ? 0.09 : q < 14 ? 0.2 : mixv(0.2, 0.04, (q - 14) / 4); }
  left08 += dt; while (left08 >= HS08) { let was = sim08.n; step08(sim08, pull08, p); left08 -= HS08; stripe08 += sim08.v * HS08; tSamp08 += HS08; if (sim08.n > was) { puff08 = 1; if (soundOn) playTone([[1150, 1], [1730, 0.5], [2480, 0.25]], nowS(), 0.11, 0.012, clampv(0.12 + p.mu * 0.3, 0, 0.35)); } if (tSamp08 >= 0.01) { tSamp08 -= 0.01; trace08.push([p.k * sim08.e, sim08.v, sim08.st]); if (trace08.length > 600) trace08.shift(); } } puff08 *= Math.exp(-dt * 6);
  if (job08 < 2 * VMAP08.length) { let i = job08 >> 1, r = swing08(VMAP08[i], p, job08 % 2 === 1, 7); if (!map08[i]) map08[i] = []; map08[i][job08 % 2] = r.amp; job08++; }
  hudTitle('キュッとすべる：くっつきと、すべりのくり返し', '← → 引く速さ ' + fmtN(100 * pull08, 1) + ' cm/s　↑↓ 静止摩擦 μs ' + fmtN(mus08, 2) + '　Z X ばねのかたさ ' + k08 + ' N/m　A 自動　R はじめから　Q 音　S 画像を保存');
  // ---- 上：ばねで引かれる箱（箱といっしょに動く目で見る）
  let x0 = 30, y0 = 98, w = width - 60, h = height * 0.3, fl = y0 + h * 0.74, c = drawingContext; panelBox(x0, y0, w, h, 14); push(); c.beginPath(); c.roundRect(x0, y0, w, h, 14); c.clip(); noStroke(); fill(206, 188, 158); rect(x0, fl, w, h); fill(176, 150, 116); let sc = 900; for (let i = -1; i < 16; i++) rect(x0 + (((i * 110 - stripe08 * sc) % 1760) + 1760) % 1760 - 110, fl, 46, h);
  let bx = x0 + w * 0.3, bs = h * 0.46, hook = bx + bs + 210 + sim08.e * sc * 6, sh = sim08.st ? 0 : 2 * Math.sin(frameCount * 1.9); for (let k = 0; k < 5; k++) { fill(...TERRA, 120 * puff08); circle(bx - 14 - k * 22 * (1.2 - puff08), fl - 8 - k * 5, 16 * puff08 * (1 - k * 0.12)); }
  fill(...(sim08.st ? SLATE : TERRA)); rect(bx + sh, fl - bs, bs, bs, 8); fill(255, 255, 255, 40); rect(bx + sh + 8, fl - bs + 8, bs - 16, 10, 5); say(sim08.st ? 'くっつき' : 'すべり', bx + bs / 2 + sh, fl - bs / 2 + 7, [255, 255, 255], 20, CENTER); stroke(...INK); strokeWeight(3); noFill(); let sx = bx + bs + sh, sy = fl - bs * 0.5, L = hook - sx; beginShape(); for (let i = 0; i <= 80; i++) { let u = i / 80, q = clampv((u - 0.1) / 0.8, 0, 1); vertex(sx + L * u, sy + 13 * Math.sin(q * 12 * 2 * Math.PI) * (q > 0 && q < 1 ? 1 : 0)); } endShape(); noStroke(); fill(...DEEPG); rect(hook, sy - 26, 22, 52, 6); stroke(...DEEPG); strokeWeight(4); let al = 40 + pull08 * 500; line(hook + 34, sy, hook + 34 + al, sy); line(hook + 34 + al, sy, hook + 22 + al, sy - 9); line(hook + 34 + al, sy, hook + 22 + al, sy + 9); pop();
  say('同じ速さ V で引く', hook + 34, sy - 22, DEEPG, 14); say('ばねの力 ' + fmtN(k08 * sim08.e, 2) + ' N　箱の速さ ' + fmtN(100 * sim08.v, 1) + ' cm/s', x0 + 16, y0 + 28, INK, 15); say('ばねののびは大げさに描いている', x0 + w - 14, y0 + h - 12, INK, 12, RIGHT);
  // ---- 左下：ばねの力と、箱の速さの記録
  let y1 = y0 + h + 44, gh = (height - y1 - 172) / 2, lw = w * 0.52, g1 = { x: x0 + 34, y: y1, w: lw - 34, h: gh, x0: 0, x1: 6, y0: 0, y1: 4.8 }, g2 = { x: x0 + 34, y: y1 + gh + 58, w: lw - 34, h: gh, x0: 0, x1: 6, y0: 0, y1: 0.45 }, cap = mus08 * M08 * G08;
  plotAxes(g1, '', 'ばねの力 [N]（この 6 秒）　点線：静止摩擦の限界 μs·N', [], [0, 2, 4]); plotAxes(g2, '時間 [秒]', '箱の速さ [m/s]　青線：引く速さ V', [0, 2, 4, 6], [0, 0.2, 0.4]); stroke(...DIMC); strokeWeight(1.5); drawingContext.setLineDash([5, 5]); line(g1.x, gY(g1, cap), g1.x + g1.w, gY(g1, cap)); drawingContext.setLineDash([]); stroke(...DEEPG); line(g2.x, gY(g2, pull08), g2.x + g2.w, gY(g2, pull08)); let xs = trace08.map((v, i) => 6 - (trace08.length - 1 - i) * 0.01); drawCurve(g1, trace08.map((v) => v[0]), SLATE, 2.5, xs); drawCurve(g2, trace08.map((v) => v[1]), TERRA, 2.5, xs);
  // ---- 右下：引く速さと、速さのゆれ幅（箱を止めてから／すべらせてから）
  let g3 = { x: x0 + lw + 60, y: y1, w: w - lw - 60, h: height - y1 - 114 - 58, x0: 0, x1: 28, y0: 0, y1: 0.5 }, vc = 100 * vCrit08(p); plotAxes(g3, '引く速さ V [cm/s]', '速さのゆれ幅 [m/s]：0 なら、なめらかなすべり', [0, 5, 10, 15, 20, 25], [0, 0.2, 0.4]);
  for (let [k, col] of [[0, TERRA], [1, DEEPG]]) { let a = [], b = []; map08.forEach((r, i) => { if (r && r[k] !== undefined) { a.push(100 * VMAP08[i]); b.push(r[k]); } }); drawCurve(g3, b, col, k ? 2.5 : 4, a); noStroke(); fill(...col); b.forEach((v, i) => circle(gX(g3, a[i]), gY(g3, v), k ? 6 : 9)); } stroke(...SLATE); strokeWeight(1.5); drawingContext.setLineDash([4, 5]); line(gX(g3, vc), g3.y, gX(g3, vc), g3.y + g3.h); drawingContext.setLineDash([]); say('式の境目 ' + fmtN(vc, 1), gX(g3, vc) + 6, g3.y + 20, SLATE, 13); stroke(...INK); strokeWeight(2); line(gX(g3, 100 * pull08), g3.y, gX(g3, 100 * pull08), g3.y + g3.h); legend(g3.x + g3.w - 210, g3.y + 16, [[TERRA, '止まった箱から始める'], [DEEPG, 'すべっている箱から始める'], [INK, '今の速さ']]);
  say('2 本の線がちがう所では、始め方で結果が変わる：一度キュッと鳴り出すと、少し速くしても止まらない', x0, height - 40, DIMC, 13); soundBadge(); autoBadge(); drawSelfTest();
}
function mousePressed() { if (audioCtx) autoOn = !autoOn; firstClick(); return false; }
function keyPressed() {
  if (commonKey('stick_slip', restart08)) return false; let k = key.length === 1 ? key.toLowerCase() : key; if (k === 'q') { toggleSound(); return false; }
  if (k === LEFT_ARROW) pull08 = Math.max(0.01, pull08 - 0.01); else if (k === RIGHT_ARROW) pull08 = Math.min(0.27, pull08 + 0.01); else if (k === UP_ARROW) { mus08 = Math.min(0.9, mus08 + 0.05); remap08(); } else if (k === DOWN_ARROW) { mus08 = Math.max(0.4, mus08 - 0.05); remap08(); } else if (k === 'z') { k08 = Math.max(100, k08 - 50); remap08(); } else if (k === 'x') { k08 = Math.min(500, k08 + 50); remap08(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. ゆっくりから → で速くしていこう。ギクシャクが消えるのは何 cm/s？　そこから ← でもどすと、同じ速さでまた始まる？
// 2. ↓ で静止摩擦を動摩擦（0.35）に近づけよう。油をさすと音が止まるのはなぜ？
// 3. Z X でばねのかたさを変えると、くり返しの速さはどうなる？　音の高さなら？
// 4. ★ 弦楽器の弓に松やにをぬるのはなぜ？　C08（ねばり）や VS08 を変えて考えよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let p = { mu: 0.6, k: 200 }, lo = [0.02, 0.05].map((V) => swing08(V, p, false, 6)), hi = [0.18, 0.26].map((V) => swing08(V, p, false, 6)), vc = vCrit08(p);
  check('ゆっくり引くと、くっつきとすべりをくり返す', lo.every((r) => r.stick > 0.2 && r.stick < 1 && r.n >= 4)); check('速く引くと、1 回すべり出したあとは、なめらかにすべりつづける', hi.every((r) => r.stick === 0 && r.amp < 0.002 && r.n === 1));
  check('なめらかなすべりの、ばねののび = 摩擦力 ÷ ばね定数', near(hi[1].ext, fric08(0.26, p) / 200, 1e-4)); let a = 0.03, b = 0.2; for (let i = 0; i < 9; i++) { let m = (a + b) / 2; if (swing08(m, p, true, 12).amp > 0.004) a = m; else b = m; } check('すべりが小さなゆれに負けなくなる速さ：実験と式が 15 % 以内で合う', near((a + b) / 2 / vc, 1, 0.15));
  let mid = vc * 1.2, q1 = swing08(mid, p, false, 8), q2 = swing08(mid, p, true, 14); check('境目の少し上では、始め方で結果がちがう（止まった箱からはギクシャク、すべる箱からはなめらか）', q1.stick > 0.02 && q2.amp < 0.01);
  let s = start08(false), top = 0; for (let i = 0; i < 8000; i++) { let was = s.st; step08(s, 0.03, p); if (was && !s.st) top = Math.max(top, (p.k * s.e + C08 * 0.03) / (0.6 * M08 * G08)); } check('すべり出すのは、引く力がちょうど静止摩擦の限界に来たとき', top >= 1 && top < 1.01);
  check('静止摩擦を動摩擦と同じにすると、ゆっくりでもギクシャクしない', swing08(0.03, { mu: 0.35, k: 200 }, false, 10).amp < 0.003); reportSelfTest();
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
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? DEEPG : DIMC, 13); }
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
