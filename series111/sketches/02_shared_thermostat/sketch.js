// ============================================
// 02 みんなの温度 ─ 好みの温度がちがう 9 人が、1 つの設定を決める。平均・中央値・投票・「がまんの最大」を小さく、の 4 つの決め方。
// 「平均」は、がまんの 2 乗の合計を最小に。「中央値」は、がまんの合計を最小に。「まん中（最高と最低の間）」は、いちばんがまんする人のがまんを最小に。
// 席ごとの小さな風（−2 °C まで）と足もとの暖かさ（+2 °C まで）があれば、だれも損をせずに、全員のがまんが減る。
// 好みは種つきの乱数で作った合成の 9 人（グループ A・B・C は、好みを作るためだけの印）。
// 1〜4 決め方　← → 手で動かす　Z 席ごとの風　E 1 人が大げさに言う　N 別の 9 人　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（縁側の午後：日に焼けた木、畳のみどり、藍の日かげ、柿の実）
const YUKA = [241, 231, 211];            // 背景（日に焼けた木）
const INK = [40, 46, 70];                // 文字（濃い藍）
const TATAMI = [116, 142, 78], KIGI = [188, 146, 96], AIIRO = [62, 86, 138], KAKI = [214, 102, 46], KUWA = [146, 98, 120], OKC = [52, 116, 74], BADC = [190, 38, 38];
const DIMC = [110, 100, 92], PANEL = [252, 247, 236], LINEC = [214, 199, 170];

const RULE02 = [['平均', '2 乗の合計が最小'], ['中央値', '合計が最小。2 択の多数決でも、いつも勝つ'], ['1 度きざみの投票', 'いちばん票の多い温度'], ['最高と最低のまん中', 'いちばん大きながまんが最小']];
const GRP02 = [[25.5, TATAMI], [23, KIGI], [20, KUWA]];   // ★ グループの好みの中心 [°C] と印の色
const REACH02 = 2;                       // ★ 席ごとの調節で変えられる温度 [°C]
let want02 = [], rule02 = 0, seat02 = false, loud02 = false, set02 = 23, shown02 = 23, seed02 = 1, clock02 = 0, t02 = 0, hand02 = false;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart02(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart02() { seed02 = 1; want02 = crowd02(1); rule02 = 0; seat02 = false; loud02 = false; hand02 = false; clock02 = 0; t02 = 0; set02 = shown02 = decide02(0, want02); }
function crowd02(seed) { rngPush(200 + seed); let o = []; for (let i = 0; i < 9; i++) { let g = i < 4 ? 0 : i < 7 ? 1 : 2; o.push({ g, t: clampv(GRP02[g][0] + 1.1 * randn(), 16, 30) }); } rngPop(); return o.map((q) => ({ g: q.g, t: Math.round(q.t * 10) / 10 })); }
function voiced02(w, loud) { let v = w.map((q) => q.t); if (loud) { let k = argMin(v); v[k] = 14; } return v; }      // 申告：E のとき、いちばん低い温度が好きな人が「14 °C がいい」と大げさに言う
function median02(v) { let s = v.slice().sort((a, b) => a - b), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }
function vote02(v) { let c = {}; for (let q of v) { let k = Math.round(q); c[k] = (c[k] || 0) + 1; } let ks = Object.keys(c).map(Number).sort((a, b) => a - b); return ks[argMax(ks.map((k) => c[k]))]; }   // 同じ票数なら低いほう
function decide02(rule, w, loud) { let v = voiced02(w, loud); return rule === 0 ? meanOf(v) : rule === 1 ? median02(v) : rule === 2 ? vote02(v) : (Math.max(...v) + Math.min(...v)) / 2; }
function endure02(t, want, seat) { let d = t - want; return seat ? Math.sign(d) * Math.max(0, Math.abs(d) - REACH02) : d; }   // がまん（+ 暑い、− 寒い）[°C]
function duel02(v, a, b) { let n = 0; for (let q of v) n += Math.abs(q - a) < Math.abs(q - b) ? 1 : Math.abs(q - a) > Math.abs(q - b) ? -1 : 0; return n; }   // 2 択の多数決：a の票 − b の票

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; t02 += dt; if (autoOn) { clock02 += dt; let k = Math.floor(clock02 / 4) % 6; hand02 = false; rule02 = Math.min(3, k); if (k === 5) rule02 = 0; seat02 = k === 5; loud02 = false; if (k === 4) { rule02 = 0; loud02 = true; } }
  if (!hand02) set02 = decide02(rule02, want02, loud02); shown02 += (set02 - shown02) * (1 - Math.exp(-dt / 0.35));
  yukaBg(); hudTitle('みんなの温度', '1〜4 決め方　← → 手で動かす　Z 席ごとの風　E 1 人が大げさに言う　N 別の 9 人　A 自動　R はじめから　S 画像を保存');
  let x = 40, y = 90, w = width * 0.62, h = height * 0.62, d = want02.map((q) => endure02(shown02, q.t, seat02)), worst = argMax(d.map(Math.abs));
  clipBox(x, y, w, h, 16, () => {
    gradBox(x, y, w, h * 0.55, [246, 234, 208], [236, 216, 176]); gradBox(x, y + h * 0.5, w, h * 0.5, mixCol(TATAMI, [240, 236, 190], 0.5), mixCol(TATAMI, [230, 214, 160], 0.2)); hills(x + w * 0.06, y + h * 0.07, w * 0.3, h * 0.33, 1); noFill(); stroke(...KIGI); strokeWeight(7); rect(x + w * 0.06, y + h * 0.07, w * 0.3, h * 0.33);
    let ac = [x + w * 0.72, y + h * 0.1]; noStroke(); fill(255, 252, 244); rect(ac[0] - w * 0.13, ac[1] - 18, w * 0.26, 44, 10); fill(...DIMC); rect(ac[0] - w * 0.11, ac[1] + 14, w * 0.22, 4, 2); say(fmtN(shown02, 1) + ' °C', ac[0], ac[1] + 9, KAKI, 24, CENTER);
    for (let i = 0; i < 12; i++) { let u = (t02 * 0.3 + i / 12) % 1; stroke(...AIIRO, 80 * (1 - u)); strokeWeight(2); noFill(); line(ac[0] + (i - 5.5) * w * 0.018, ac[1] + 30 + u * h * 0.2, ac[0] + (i - 5.5) * w * 0.022, ac[1] + 44 + u * h * 0.2); }
    want02.forEach((q, i) => { let back = i % 2, cx = x + w * (0.07 + (0.86 * (i + 0.5)) / 9), cy = y + h * (back ? 0.72 : 0.93), s = h * 0.27, e = d[i], a = Math.min(1, Math.abs(e) / 5), c = mixCol([238, 214, 168], e > 0 ? [224, 84, 44] : [70, 122, 190], a), sh = e < -2.5 ? Math.sin(t02 * 34 + i) * 1.6 : 0;
      if (seat02) { let raw = shown02 - q.t; if (raw > 0.3) { noFill(); stroke(...AIIRO, 150); strokeWeight(2); for (let k = 0; k < 3; k++) { let u = (t02 * 0.9 + k / 3) % 1; line(cx - s * 0.75 + u * s * 0.25, cy - s * (0.3 + 0.2 * k), cx - s * 0.62 + u * s * 0.25, cy - s * (0.3 + 0.2 * k)); } } else if (raw < -0.3) softDot(cx, cy, s * 0.6, [255, 140, 60], 0.75); }
      critter(cx + sh, cy, s, c, { look: [(ac[0] - cx) / w, -0.8], blink: (t02 + i * 0.7) % 4 < 0.12 ? 1 : 0, sq: a * 0.12, arm: e > 2.5 ? [0.5 + 0.4 * Math.sin(t02 * 10), 0] : [0, 0] }); noStroke(); fill(...GRP02[q.g][1]); ellipse(cx, cy + 9, 12, 7); if (i === worst && Math.abs(e) > 0.2) say('▼ ' + fmtN(Math.abs(e), 1) + ' °C', cx, cy - s - 10, e > 0 ? KAKI : AIIRO, 16, CENTER); });
  }); noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h, 16);
  // ---- 下：好みの物差しと、いまの設定
  let g = { x: x + 20, w: w - 40, x0: 14, x1: 30 }, by = y + h + 74; stroke(...INK); strokeWeight(2); line(g.x, by, g.x + g.w, by); for (let v = 14; v <= 30; v += 2) { stroke(...INK); strokeWeight(1); line(gX(g, v), by, gX(g, v), by + 7); say(v, gX(g, v), by + 24, DIMC, 13, CENTER); } say('好みの温度（丸 1 つが 1 人。色はグループ）と、4 つの決め方', x, y + h + 26, INK, 14);
  let used = {}; want02.forEach((q) => { let k = Math.round(q.t * 2); used[k] = (used[k] || 0) + 1; noStroke(); fill(...GRP02[q.g][1]); ellipse(gX(g, q.t), by - 11 - 12 * (used[k] - 1), 14, 14); }); stroke(...KAKI); strokeWeight(3); line(gX(g, shown02), by - 38, gX(g, shown02), by + 10);
  if (loud02) { let v = voiced02(want02, true), k = argMin(want02.map((q) => q.t)); stroke(...BADC); strokeWeight(1.5); line(gX(g, want02[k].t), by - 11, gX(g, v[k]), by - 11); say('「14 °C がいい！」', gX(g, 14) - 6, by - 22, BADC, 13); }
  // ---- 右：決め方の表
  let rx = x + w + 30, rw = width - rx - 36, rh = Math.min(74, (h - 40) / 4); say('決め方と、それが最小にするもの', rx, y + 16, INK, 14); RULE02.forEach((r, i) => { let q = y + 28 + i * rh, on = !hand02 && i === rule02; panelBox(rx, q, rw, rh - 8, 10); if (on) { noFill(); stroke(...KAKI); strokeWeight(2.5); rect(rx, q, rw, rh - 8, 10); } say((i + 1) + ' ' + r[0], rx + 12, q + 24, on ? KAKI : INK, 15); say(fmtN(decide02(i, want02, loud02), 1) + ' °C', rx + rw - 12, q + 24, on ? KAKI : INK, 17, RIGHT); sayBox(r[1], rx + 12, q + 44, rw - 20, DIMC, 12); });
  let q = y + 28 + 4 * rh + 14, ab = d.map(Math.abs), rows = [['がまんの合計', sumOf(ab), 30], ['がまんの 2 乗の合計', sumOf(ab.map((v) => v * v)), 120], ['いちばん大きながまん', Math.max(...ab), 8]]; let sp = Math.min(48, (height - 118 - q) / 3); rows.forEach((r, i) => { let yy = q + i * sp; say(r[0], rx, yy + 12, INK, 14); say(fmtN(r[1], 1), rx + rw, yy + 12, INK, 17, RIGHT); hbar(rx, yy + 20, rw, 9, r[1] / r[2], [AIIRO, KUWA, KAKI][i]); });
  sayBox(seat02 ? '席ごとの調節あり：部屋の設定は同じでも、だれのがまんも増えず、多くの人は減る。' : loud02 ? '1 人が大げさに言うと、平均は ' + fmtN(decide02(0, want02, true) - decide02(0, want02), 1) + ' °C 動く。中央値は ' + fmtN(decide02(1, want02, true) - decide02(1, want02), 1) + ' °C。' : 'どの決め方にも、がまんする人がいる。「正しい平均」ではなく「だれが、どれだけがまんするか」を見よう。', rx, height - 84, rw, DIMC, 13);
  autoBadge(); drawSelfTest();
}
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('shared_thermostat', restart02)) return false;
  if (key >= '1' && key <= '4') { rule02 = +key - 1; hand02 = false; } else if (key === LEFT_ARROW || key === RIGHT_ARROW) { set02 = clampv(Math.round(set02 * 2) / 2 + (key === RIGHT_ARROW ? 0.5 : -0.5), 14, 30); hand02 = true; } else if (key === 'z' || key === 'Z') seat02 = !seat02; else if (key === 'e' || key === 'E') loud02 = !loud02; else if (key === 'n' || key === 'N') { seed02++; want02 = crowd02(seed02); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. ← → で、がまんの合計がいちばん小さい温度をさがそう。中央値と同じになる？
// 2. E を押すと、平均と中央値のどちらが動く？ 正直に言うのが損になる決め方は、どれだろう
// 3. Z の席ごとの風で、がまんはどれだけ減る？ 「1 つの正解」をさがすより、選べるようにするという考え方
// 4. ★ GRP02 の中心を [22.5, 23, 23.5] に近づけると、4 つの決め方のちがいは残る？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let ok = [1, 1, 1], med = true, duel = true, seat = true, less = 0, same = true, shift = true;
  for (let s = 1; s <= 30; s++) {
    let w = crowd02(s), v = w.map((q) => q.t), f = [(t) => sumOf(v.map((q) => (q - t) * (q - t))), (t) => sumOf(v.map((q) => Math.abs(q - t))), (t) => Math.max(...v.map((q) => Math.abs(q - t)))], at = [decide02(0, w), decide02(1, w), decide02(3, w)];
    for (let k = 0; k < 3; k++) { let best = 1e9; for (let i = 0; i <= 1600; i++) best = Math.min(best, f[k](14 + i / 100)); if (f[k](at[k]) > best + 1e-6 || best < 0.1) ok[k] = 0; }
    for (let i = 0; i <= 64; i++) { let t = 14 + i / 4; if (Math.abs(t - at[1]) > 1e-9 && duel02(v, at[1], t) <= 0) duel = false; }
    v.forEach((q) => { let a = Math.abs(endure02(at[0], q, false)), b = Math.abs(endure02(at[0], q, true)); if (b > a) seat = false; if (b < a) less++; });
    if (decide02(1, w, true) !== at[1]) med = false; if (!near(decide02(0, w, true) - at[0], (14 - Math.min(...v)) / 9, 1e-9) || at[0] - decide02(0, w, true) < 0.2) shift = false; if (JSON.stringify(crowd02(s)) !== JSON.stringify(w)) same = false;
  }
  check('平均は「2 乗の合計」を最小にする（30 組で総当たりとくらべる）', ok[0]); check('中央値は「がまんの合計」を最小にする（総当たり）', ok[1]); check('まん中は「いちばん大きながまん」を最小にする（総当たり）', ok[2]);
  check('2 択の多数決では、中央値がほかのどの温度にも勝つ', duel); check('1 人が大げさに言うと、平均は（ずれ ÷ 9）動き、中央値は動かない', med && shift);
  check('席ごとの調節で、だれのがまんも増えない。半分以上の人は減る', seat && less > 135); check('同じ種なら同じ 9 人、ちがう種ならちがう 9 人', same && JSON.stringify(crowd02(1)) !== JSON.stringify(crowd02(2)));
  reportSelfTest();
}

// ==================================================
// ここから下は「心地よさの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 小さな道具
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function argMin(a) { return argMax(a.map((v) => -v)); }
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function smooth01(u) { u = clampv(u, 0, 1); return u * u * (3 - 2 * u); }        // なめらかに 0 → 1
function yukaBg() {                      // 縁側の床板と、斜めに入る日ざし
  background(...YUKA); let c = drawingContext; c.save();
  let g = c.createLinearGradient(0, 0, width, height); g.addColorStop(0, 'rgba(255,248,226,0.95)'); g.addColorStop(0.55, 'rgba(244,230,200,0.3)'); g.addColorStop(1, 'rgba(206,182,142,0.55)'); c.fillStyle = g; c.fillRect(0, 0, width, height);
  c.strokeStyle = 'rgba(170,134,88,0.13)'; c.lineWidth = 1; for (let y = 46; y < height; y += 62) { c.beginPath(); c.moveTo(0, y); c.lineTo(width, y); c.stroke(); }
  c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...KAKI); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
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
// ---- 絵の道具：生きもの・庭・部屋
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function critter(x, y, s, col, o) {      // まるい生きもの。(x, y) = 足もと、s = 体の高さ。o = { look: 目の向き, blink: まばたき 0〜1, sq: つぶれ, open: 口, arm: [左, 右] の手の上がり }
  o = o || {}; let sq = o.sq || 0, w = s * 0.86 * (1 + sq * 0.5), h = s * (1 - sq), lx = clampv((o.look || [0, 0])[0], -1, 1), ly = clampv((o.look || [0, 0])[1], -1, 1), c = drawingContext, dk = mixCol(col, INK, 0.45), lt = mixCol(col, [255, 250, 236], 0.45);
  noStroke(); fill(60, 50, 60, 36); ellipse(x, y + s * 0.02, w * 1.15, s * 0.13);
  fill(...dk); ellipse(x - w * 0.24, y - s * 0.02, w * 0.26, s * 0.1); ellipse(x + w * 0.24, y - s * 0.02, w * 0.26, s * 0.1);
  for (let d of [-1, 1]) { let u = clampv((o.arm || [0, 0])[d < 0 ? 0 : 1], -1, 1.2); stroke(...mixCol(col, INK, 0.18)); strokeWeight(s * 0.1); line(x + d * w * 0.42, y - h * 0.42, x + d * w * (0.6 - 0.05 * u), y - h * (0.3 + 0.42 * u)); }
  let g = c.createLinearGradient(x - w * 0.3, y - h, x + w * 0.3, y); g.addColorStop(0, css(lt)); g.addColorStop(1, css(col)); c.save(); c.fillStyle = g; c.beginPath();
  c.moveTo(x - w * 0.5, y - h * 0.28); c.bezierCurveTo(x - w * 0.52, y - h * 0.82, x - w * 0.3, y - h, x, y - h); c.bezierCurveTo(x + w * 0.3, y - h, x + w * 0.52, y - h * 0.82, x + w * 0.5, y - h * 0.28); c.bezierCurveTo(x + w * 0.46, y + h * 0.03, x - w * 0.46, y + h * 0.03, x - w * 0.5, y - h * 0.28); c.fill(); c.restore();
  noStroke(); fill(255, 250, 238, 120); ellipse(x, y - h * 0.24, w * 0.56, h * 0.36);
  let ex = x + lx * w * 0.09, ey = y - h * (0.66 - ly * 0.05), b = 1 - clampv(o.blink || 0, 0, 0.92); fill(...INK); ellipse(ex - w * 0.16, ey, s * 0.075, s * 0.095 * b); ellipse(ex + w * 0.16, ey, s * 0.075, s * 0.095 * b);
  if (b > 0.5) { fill(255); ellipse(ex - w * 0.15, ey - s * 0.02, s * 0.024, s * 0.024); ellipse(ex + w * 0.17, ey - s * 0.02, s * 0.024, s * 0.024); }
  let m = clampv(o.open || 0, 0, 1); if (m > 0.05) { fill(...mixCol(KAKI, INK, 0.35)); ellipse(ex, ey + s * 0.13, s * (0.06 + 0.04 * m), s * 0.09 * m); } else { noFill(); stroke(...INK); strokeWeight(Math.max(1.2, s * 0.014)); line(ex - s * 0.022, ey + s * 0.125, ex + s * 0.022, ey + s * 0.125); }
}
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function gradBox(x, y, w, h, a, b) { let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css(a)); g.addColorStop(1, css(b)); c.save(); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore(); }   // 上から下へ色の変わる四角
function hills(x, y, w, h, lit) {        // 庭のむこうの山と木（lit = 明るさ 0〜1）
  let k = (c) => mixCol([44, 52, 86], c, lit); gradBox(x, y, w, h, k([188, 214, 220]), k([246, 232, 200])); let c = drawingContext;
  for (let q = 0; q < 3; q++) { c.save(); c.fillStyle = css(k([[150, 178, 168], [126, 156, 112], [98, 128, 74]][q])); c.beginPath(); c.moveTo(x, y + h); for (let i = 0; i <= 40; i++) { let u = i / 40; c.lineTo(x + w * u, y + h * (0.52 + q * 0.15 - 0.1 * Math.sin(u * (5 + 3 * q) + q * 2.1) - 0.04 * Math.sin(u * 17 + q))); } c.lineTo(x + w, y + h); c.fill(); c.restore(); }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? KAKI : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
