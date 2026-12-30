// ============================================
// 06 両手でつかむ ─ 2 本の指（または両手）で、絵を動かす・回す・大きくする。つかんだ 2 点が、指にぴったりついてくるような動きは 1 つに決まる。
// 位置を複素数 z で書くと、動きは z → a·z + b。a の大きさが倍率、a の角度が回転、b が移動。2 点から a = (q₂ − q₁) ÷ (p₂ − p₁)。
// 指が 3 本以上だと、ぴったりの動きはふつう無い。そこで、ずれの 2 乗の合計がいちばん小さくなる a と b を選ぶ（最小二乗法）。
// 白い輪 = 指　四角 = 絵の上の、つかんだ所。はじめは合成の指が動く。
// 2〜5 指の数　マウス 指を動かす　J 指のずれ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夕方の温室：苔、素焼きの鉢、すみれ色の夕やみ、あたたかいガラスの光）
const NIGHT = [38, 32, 52], PANEL = [54, 46, 70], LINEC = [92, 80, 110];   // 背景・板・線
const INK = [250, 240, 220], DIMC = [198, 186, 204];                       // 文字・小さい文字
const MOSS = [150, 180, 96], TERRA = [226, 124, 84], DUSK = [164, 142, 214], GLASS = [250, 206, 128], SKYB = [126, 178, 200], OKC = [158, 208, 128], BADC = [255, 130, 108];

const GRIPS06 = [[-0.62, 0.1], [0.62, -0.12], [0.05, 0.66], [-0.3, -0.62], [0.5, 0.55]];   // 絵の上の、つかむ所（絵の中心が 0、半分の幅が 1）
const LOOSE06 = 0.12;                    // ★ J を入れたときの、指のずれの大きさ
let nf06 = 2, loose06 = false, fingers06 = [], hold06 = -1, tm06 = 0, clock06 = 0, trail06 = [], fit06 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart06(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart06() { nf06 = 2; loose06 = false; hold06 = -1; tm06 = 0; clock06 = 0; trail06 = []; fingers06 = GRIPS06.map((g) => g.slice()); }
function mul06(a, b) { return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; }          // 複素数のかけ算
function div06(a, b) { let d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }
function put06(m, p) { let q = mul06(m.a, p); return [q[0] + m.b[0], q[1] + m.b[1]]; }           // 動きを点に使う
function two06(p1, p2, q1, q2) { let a = div06([q2[0] - q1[0], q2[1] - q1[1]], [p2[0] - p1[0], p2[1] - p1[1]]), c = mul06(a, p1); return { a, b: [q1[0] - c[0], q1[1] - c[1]] }; }   // 2 点から決まる動き
function best06(ps, qs) {                // 最小二乗法：Σ |a·p + b − q|² を最小にする a と b
  let mp = [0, 1].map((k) => meanOf(ps.map((p) => p[k]))), mq = [0, 1].map((k) => meanOf(qs.map((q) => q[k]))), re = 0, im = 0, d = 0;
  ps.forEach((p, i) => { let u = [p[0] - mp[0], p[1] - mp[1]], v = [qs[i][0] - mq[0], qs[i][1] - mq[1]]; re += u[0] * v[0] + u[1] * v[1]; im += u[0] * v[1] - u[1] * v[0]; d += u[0] * u[0] + u[1] * u[1]; }); let a = d > 1e-12 ? [re / d, im / d] : [1, 0], c = mul06(a, mp); return { a, b: [mq[0] - c[0], mq[1] - c[1]] };
}
function left06(m, ps, qs) { return sumOf(ps.map((p, i) => { let q = put06(m, p); return (q[0] - qs[i][0]) ** 2 + (q[1] - qs[i][1]) ** 2; })); }   // 残ったずれの 2 乗の合計
function auto06(t) { let s = 0.78 + 0.28 * Math.sin(t * 0.7), r = 0.8 * Math.sin(t * 0.43); return { a: [s * Math.cos(r), s * Math.sin(r)], b: [0.5 * Math.sin(t * 0.31), 0.18 * Math.sin(t * 0.52 + 1)] }; }   // 合成の指の、ゆっくりした動き

function draw() {
  let dt = frameDt(); tm06 += dt; if (autoOn) { clock06 += dt; let c = Math.floor(clock06 / 8) % 4; nf06 = [2, 3, 5, 4][c]; loose06 = c >= 1; let m = auto06(tm06); fingers06 = GRIPS06.map((g, i) => { let q = put06(m, g); return loose06 ? [q[0] + LOOSE06 * Math.sin(tm06 * 1.1 + i * 2.1), q[1] + LOOSE06 * Math.cos(tm06 * 0.9 + i * 1.7)] : q; }); }
  let ps = GRIPS06.slice(0, nf06), qs = fingers06.slice(0, nf06), m = best06(ps, qs), s = Math.hypot(...m.a), ang = Math.atan2(m.a[1], m.a[0]), rest = Math.sqrt(left06(m, ps, qs) / nf06); fit06 = m;
  let x = 40, y = 88, w = width * 0.62, h = height - 138, cx = x + w / 2, cy = y + h / 2, k = Math.min(w, h) * 0.3, P = (q) => [cx + q[0] * k, cy + q[1] * k];
  houseBg(); hudTitle('両手でつかむ', '2〜5 指の数　マウス 指を動かす　J 指のずれ ' + (loose06 ? '入' : '切') + '　A 自動　R はじめから　S 画像を保存');
  clipBox(x, y, w, h, 16, () => { gradBox(x, y, w, h, [132, 94, 84], [92, 66, 78]); stroke(60, 44, 60, 80); strokeWeight(1.5); for (let i = 1; i < 9; i++) line(x, y + (h * i) / 9, x + w, y + (h * i) / 9); noFill(); stroke(...INK, 90); strokeWeight(1.5); dashed(true); rect(cx - k, cy - k, 2 * k, 2 * k, 10); dashed(false);
    push(); let c = P(m.b); translate(c[0], c[1]); rotate(ang); scale(s); glass06(k); pop();
    ps.forEach((p, i) => { let g = P(put06(m, p)), q = P(qs[i]); stroke(...BADC); strokeWeight(3); line(g[0], g[1], q[0], q[1]); push(); translate(g[0], g[1]); rotate(ang); noFill(); stroke(...INK); strokeWeight(2.5); rect(-9, -9, 18, 18); pop(); });
    qs.forEach((q, i) => { let p = P(q); softDot(p[0], p[1], 46, GLASS, 0.45); noFill(); stroke(255); strokeWeight(3); circle(p[0], p[1], 40); say(i + 1, p[0] + 25, p[1] - 14, INK, 15); if (nf06 === 2) handIcon(p[0] + (i ? 44 : -44), p[1] + 50, 74, i ? -0.6 : 0.6, [232, 186, 156], 0.55); });
  }); frameBox(x, y, w, h);
  // ---- 右：分けて読む
  let rx = x + w + 40, rw = width - rx - 36, yy = 112, dial = (n, v, f, col) => { say(n, rx, yy, DIMC, 14); say(v, rx + rw, yy, INK, 18, RIGHT); hbar(rx, yy + 11, rw, 9, f, col); yy += 50; }; dial('倍率 |a|', '× ' + fmtN(s, 2), s / 1.6, MOSS); dial('回した角度', fmtN(ang * 57.2958, 0) + ' 度', (ang + Math.PI) / (2 * Math.PI), DUSK); dial('移動 b', '(' + fmtN(m.b[0], 2) + ', ' + fmtN(-m.b[1], 2) + ')', Math.hypot(...m.b) / 1.2, GLASS); dial('指とのずれ（2 乗平均の平方根）', fmtN(rest, 3), rest / 0.2, BADC);
  say('決める数は 4 つ：倍率・角度・横・縦', rx, yy + 4, INK, 15); say('指が 1 本くれる数は 2 つ（横・縦）', rx, yy + 28, DIMC, 13); yy += 44; let cw = rw / 10; for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { noStroke(); let on = i < nf06, used = i * 2 + j < 4; fill(...(on ? (used ? MOSS : BADC) : LINEC)); rect(rx + (i * 2 + j) * cw + 2, yy, cw - 4, 20, 4); } say(nf06 === 2 ? '2 本：4 つの式で、ぴったり 1 つに決まる' : nf06 + ' 本：' + nf06 * 2 + ' の式。多すぎるので、いちばん近いものを選ぶ', rx, yy + 44, nf06 === 2 ? MOSS : TERRA, 14);
  yy += 78; if (yy + 150 < height - 30) { say('ずれの大きさを、倍率と角度を変えてさがす', rx, yy, INK, 14); yy += 12; let n = 22, sz = Math.min(rw * 0.62, height - yy - 58), cs = sz / n, mc = [0, 1].map((j) => meanOf(ps.map((p) => p[j]))), mq = [0, 1].map((j) => meanOf(qs.map((p) => p[j]))); noStroke(); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let ss = s + ((i + 0.5) / n - 0.5) * 1.0, aa = ang + ((j + 0.5) / n - 0.5) * 2, a = [ss * Math.cos(aa), ss * Math.sin(aa)], c = mul06(a, mc), v = left06({ a, b: [mq[0] - c[0], mq[1] - c[1]] }, ps, qs) / nf06; fill(...mixCol(GLASS, [70, 50, 96], Math.sqrt(v) * 2.2)); rect(rx + i * cs, yy + j * cs, cs + 0.6, cs + 0.6); } stroke(...NIGHT); strokeWeight(2.5); noFill(); circle(rx + sz / 2, yy + sz / 2, 12); say('横：倍率 ±0.5', rx + sz + 12, yy + 18, DIMC, 13); say('縦：角度 ±1 ラジアン', rx + sz + 12, yy + 40, DIMC, 13); say('○ 式で出した答え', rx + sz + 12, yy + 66, GLASS, 13); } autoBadge(); drawSelfTest();
}
function glass06(k) {                    // ステンドグラスの蝶の絵（中心が 0、半分の幅が k）
  noStroke(); fill(...NIGHT); rect(-k, -k, 2 * k, 2 * k, 10); let cs = [DUSK, SKYB, MOSS, TERRA, GLASS]; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { fill(...mixCol(cs[(i * 2 + j * 3) % 5], NIGHT, 0.45)); rect(-k + 8 + ((2 * k - 16) * i) / 6 + 2, -k + 8 + ((2 * k - 16) * j) / 6 + 2, (2 * k - 16) / 6 - 4, (2 * k - 16) / 6 - 4, 4); }
  for (let d of [-1, 1]) { push(); scale(d, 1); stroke(...NIGHT); strokeWeight(5); fill(...TERRA); poly([[4, -k * 0.1], [k * 0.25, -k * 0.62], [k * 0.72, -k * 0.7], [k * 0.78, -k * 0.3], [k * 0.45, k * 0.05]]); fill(...GLASS); poly([[4, 0], [k * 0.45, k * 0.05], [k * 0.62, k * 0.4], [k * 0.34, k * 0.66], [k * 0.08, k * 0.32]]); fill(...DUSK); circle(k * 0.52, -k * 0.42, k * 0.22); fill(...MOSS); circle(k * 0.38, k * 0.34, k * 0.16); noFill(); stroke(...INK); strokeWeight(3); line(4, -k * 0.38, k * 0.16, -k * 0.7); pop(); } stroke(...NIGHT); strokeWeight(4); fill(...INK); ellipse(0, -k * 0.02, k * 0.13, k * 0.74);
}
function mousePressed() {
  let w = width * 0.62, h = height - 138, k = Math.min(w, h) * 0.3, q = [(mouseX - 40 - w / 2) / k, (mouseY - 88 - h / 2) / k], d = fingers06.slice(0, nf06).map((f) => Math.hypot(f[0] - q[0], f[1] - q[1])), i = argMin(d); if (d[i] < 0.35) { hold06 = i; autoOn = false; } return false;
}
function mouseDragged() { if (hold06 >= 0) { let w = width * 0.62, h = height - 138, k = Math.min(w, h) * 0.3; fingers06[hold06] = [clampv((mouseX - 40 - w / 2) / k, -w / 2 / k, w / 2 / k), clampv((mouseY - 88 - h / 2) / k, -h / 2 / k, h / 2 / k)]; } return false; }
function mouseReleased() { hold06 = -1; return false; }
function keyPressed() {
  if (commonKey('bimanual', restart06)) return false;
  if (/^[2-5]$/.test(key)) nf06 = +key; else if (key === 'j' || key === 'J') { loose06 = !loose06; let m = fit06 || { a: [1, 0], b: [0, 0] }; fingers06 = GRIPS06.map((g, i) => { let q = put06(m, g); return loose06 ? [q[0] + LOOSE06 * Math.sin(i * 2.1 + 1), q[1] + LOOSE06 * Math.cos(i * 1.7)] : q; }); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. A で止めて、指 1 をゆっくり動かそう。指 2 がつかんでいる所は、動く？
// 2. 指を近づけてから、少しだけ動かそう。倍率と角度が急に変わるのはなぜ？
// 3. 3 を押して、指を 1 本だけ遠くへ動かそう。絵はどの指にも少しずつ合わせる
// 4. ★ a の大きさをいつも 1 にすると（大きさが変わらない）、2 本の指にぴったり合う？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(606); let pt = () => [rndRange(-1, 1), rndRange(-1, 1)], ok2 = true, ex = true, same = true, mn = true, inv = true;
  for (let t = 0; t < 30; t++) { let p = [0, 0, 0, 0, 0].map(pt), tr = { a: [rndRange(-1.5, 1.5), rndRange(0.2, 1.5)], b: pt() }, q2 = [pt(), pt()], m2 = two06(p[0], p[1], q2[0], q2[1]); if (Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) < 0.1) continue; [0, 1].forEach((i) => { let r = put06(m2, p[i]); if (!near(r[0], q2[i][0], 1e-9) || !near(r[1], q2[i][1], 1e-9)) ok2 = false; });
    let l2 = best06(p.slice(0, 2), q2); if (!near(l2.a[0], m2.a[0], 1e-9) || !near(l2.b[1], m2.b[1], 1e-9)) same = false; let q = p.map((v) => put06(tr, v)), f = best06(p, q); if (!near(f.a[0], tr.a[0], 1e-9) || !near(f.a[1], tr.a[1], 1e-9) || !near(f.b[0], tr.b[0], 1e-9)) ex = false;
    let qn = q.map((v) => [v[0] + 0.2 * randn(), v[1] + 0.2 * randn()]), g = best06(p, qn), e0 = left06(g, p, qn); for (let j = 0; j < 8; j++) { let h = { a: [g.a[0] + rndRange(-0.1, 0.1), g.a[1] + rndRange(-0.1, 0.1)], b: [g.b[0] + rndRange(-0.1, 0.1), g.b[1] + rndRange(-0.1, 0.1)] }; if (left06(h, p, qn) < e0 - 1e-12) mn = false; }
    let mv = { a: [Math.cos(t), Math.sin(t)], b: [3, -2] }, qm = qn.map((v) => put06(mv, v)), pm = p.map((v) => put06(tr, v)), qb = qn.map((v) => [2 * v[0], 2 * v[1]]); if (!near(left06(best06(p, qm), p, qm), e0, 1e-8) || !near(left06(best06(pm, qn), pm, qn), e0, 1e-8) || !near(left06(best06(p, qb), p, qb), 4 * e0, 1e-8) || e0 < 1e-6) inv = false; } rngPop();
  check('2 点から決めた動きは、2 本の指にぴったり合う', ok2); check('指が 2 本なら、最小二乗法も同じ答え', same); check('ずれのない 5 本の指からは、植えた動きがそのままもどる', ex); check('最小二乗法の答えを少し動かすと、ずれは必ず同じか大きい', mn);
  check('残るずれは、指の側をまとめて回す・動かす、または絵の側を回す・動かす・大きくしても同じ。指の側を 2 倍にすると 4 倍', inv); let r = two06([0, 0], [1, 0], [2, 1], [2, 3]); check('手で計算できる例：90 度回して 2 倍、(2, 1) へ動かす', near(r.a[0], 0) && near(r.a[1], 2) && near(r.b[0], 2) && near(r.b[1], 1)); reportSelfTest();
}

// ==================================================
// ここから下は「空間の道具」（中身は読まなくても OK。消さないでね）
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
function houseBg() {                     // すみれ色の夕やみと、温室の骨組み
  background(...NIGHT); let c = drawingContext, g = c.createLinearGradient(0, 0, width, height); c.save(); g.addColorStop(0, 'rgba(84,66,104,0.55)'); g.addColorStop(0.5, 'rgba(46,38,62,0.1)'); g.addColorStop(1, 'rgba(120,74,70,0.4)'); c.fillStyle = g; c.fillRect(0, 0, width, height);
  c.strokeStyle = 'rgba(250,206,128,0.05)'; c.lineWidth = 2; for (let x = -height; x < width; x += 150) { c.beginPath(); c.moveTo(x, height); c.lineTo(x + height * 0.6, 0); c.stroke(); } c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...TERRA); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function frameDt() { return Math.min(deltaTime, 100) / 1000; }               // 1 コマの時間 [秒]（止まっていたあとでも 0.1 秒まで）
function wrapPi(a) { return a - 2 * Math.PI * Math.round(a / (2 * Math.PI)); }   // 角度を −π〜π に
function rk4(f, y, t, h) {              // ルンゲ–クッタ法（RK4）の 1 歩。y は数の配列、f(t, y) が傾き
  let ad = (a, b, k) => a.map((v, i) => v + b[i] * k), k1 = f(t, y), k2 = f(t + h / 2, ad(y, k1, h / 2)), k3 = f(t + h / 2, ad(y, k2, h / 2)), k4 = f(t + h, ad(y, k3, h));
  return y.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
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
// ---- 絵の道具：温室・鉢植え・人・手
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function clipBox(x, y, w, h, r, f) { let c = drawingContext; push(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function gradBox(x, y, w, h, a, b) { let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css(a)); g.addColorStop(1, css(b)); c.save(); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore(); }   // 上から下へ色の変わる四角
function frameBox(x, y, w, h) { noFill(); stroke(...LINEC); strokeWeight(1.5); rect(x, y, w, h, 16); }
function poly(pts) { beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(CLOSE); }
function glassHouse(x, y, w, h, fl) {    // 夕空、遠くの木、温室の骨組み、床（fl = 床の高さ 0〜1）
  let c = drawingContext, gy = y + h * fl; gradBox(x, y, w, gy - y, [104, 82, 138], [246, 172, 120]); softDot(x + w * 0.72, y + h * fl * 0.72, h * 0.5, [255, 220, 150], 0.75);
  for (let q = 0; q < 3; q++) { c.save(); c.fillStyle = css([[150, 112, 134], [104, 92, 104], [70, 82, 74]][q]); c.beginPath(); c.moveTo(x, gy); for (let i = 0; i <= 50; i++) { let u = i / 50; c.lineTo(x + w * u, gy - h * (0.2 - 0.055 * q + 0.05 * Math.sin(u * (6 + 5 * q) + q * 2) + 0.02 * Math.sin(u * 41 + q))); } c.lineTo(x + w, gy); c.fill(); c.restore(); }
  stroke(66, 54, 74); strokeWeight(4); for (let i = 0; i <= 6; i++) line(x + (w * i) / 6, y, x + (w * i) / 6, gy); strokeWeight(3); line(x, y + h * fl * 0.42, x + w, y + h * fl * 0.42); stroke(255, 236, 190, 60); strokeWeight(1); for (let i = 0; i <= 6; i++) line(x + (w * i) / 6 + 3, y, x + (w * i) / 6 + 3, gy);
  gradBox(x, gy, w, y + h - gy, [142, 92, 78], [82, 58, 72]); stroke(60, 44, 60, 90); strokeWeight(1.5); for (let i = 1; i < 6; i++) { let yy = gy + ((y + h - gy) * i * i) / 36; line(x, yy, x + w, yy); } for (let i = -8; i <= 8; i++) line(x + w / 2 + i * w * 0.07, gy, x + w / 2 + i * w * 0.2, y + h);
}
function potPlant(x, y, s, kind, sway) { // 鉢植え。(x, y) = 鉢の底のまん中、s = 高さ。kind 0 = 広い葉、1 = 細い葉、2 = 花
  let ph = s * 0.3, pw = s * 0.36, ty = y - ph; noStroke(); fill(20, 14, 30, 70); ellipse(x, y, pw * 1.3, s * 0.07); stroke(...mixCol(MOSS, [40, 60, 50], 0.35)); noFill();
  for (let i = 0; i < 7; i++) { let u = (i - 3) / 3, a = u * 0.95 + (sway || 0) * (1 - 0.4 * Math.abs(u)), L = s * (0.68 - 0.16 * Math.abs(u) + 0.05 * Math.sin(i * 2.7)), tx = x + Math.sin(a) * L, tt = ty - Math.cos(a) * L, mx = x + Math.sin(a * 0.4) * L * 0.55, my = ty - L * 0.55; noFill(); stroke(...mixCol(MOSS, [40, 60, 50], 0.4)); strokeWeight(Math.max(1.5, s * 0.014)); bezier(x, ty, x, ty - L * 0.3, mx, my, tx, tt);
    let col = mixCol(MOSS, i % 2 ? [92, 140, 96] : [196, 206, 116], 0.4); noStroke(); fill(...col); push(); translate(tx, tt); rotate(a); if (kind === 1) ellipse(0, s * 0.1, s * 0.055, s * 0.36); else ellipse(0, s * 0.05, s * 0.15, s * 0.25); pop();
    if (kind === 2) { fill(...(i % 2 ? GLASS : TERRA)); for (let k = 0; k < 5; k++) circle(tx + Math.cos(k * 1.257) * s * 0.04, tt + Math.sin(k * 1.257) * s * 0.04, s * 0.055); fill(255, 246, 214); circle(tx, tt, s * 0.04); } }
  noStroke(); fill(...TERRA); poly([[x - pw / 2, ty], [x + pw / 2, ty], [x + pw * 0.36, y], [x - pw * 0.36, y]]); fill(...mixCol(TERRA, [255, 220, 180], 0.25)); rect(x - pw * 0.56, ty - s * 0.03, pw * 1.12, s * 0.075, s * 0.015); fill(90, 40, 40, 60); poly([[x + pw * 0.1, ty + s * 0.045], [x + pw / 2, ty + s * 0.045], [x + pw * 0.36, y], [x + pw * 0.12, y]]);
}
function topWalker(x, y, a, s, col, gear) {   // 上から見た人。a = 向き（右が 0）、gear = 頭にかぶる表示
  push(); translate(x, y); rotate(a); noStroke(); fill(10, 8, 20, 70); ellipse(-s * 0.04, s * 0.06, s * 0.62, s * 1.05); fill(...mixCol(col, NIGHT, 0.25)); ellipse(0, 0, s * 0.46, s); fill(...mixCol(col, [255, 240, 210], 0.35)); circle(s * 0.03, 0, s * 0.5); if (gear) { fill(...INK); rect(s * 0.16, -s * 0.2, s * 0.16, s * 0.4, s * 0.06); } else { fill(...mixCol(col, NIGHT, 0.55)); arc(s * 0.0, 0, s * 0.5, s * 0.5, Math.PI / 2, (3 * Math.PI) / 2); } pop();
}
function stander(x, y, s, col, o) {      // 横や前から見た人（顔は描かない）。(x, y) = 足もと、s = 身長。o = { dir: 1 右 / −1 左 / 0 後ろ姿, gear, hand: [手の x, y], seat: 車いす }
  o = o || {}; let d = o.dir === undefined ? 1 : o.dir, dk = mixCol(col, NIGHT, 0.35), top = y - s, hr = s * 0.075; noStroke(); fill(10, 8, 20, 80); ellipse(x, y, s * 0.34, s * 0.05);
  if (o.seat) { noFill(); stroke(...DIMC); strokeWeight(s * 0.022); circle(x, y - s * 0.2, s * 0.4); line(x - s * 0.14, y - s * 0.42, x + s * 0.14, y - s * 0.42); stroke(...dk); strokeWeight(s * 0.09); line(x - s * 0.05, y - s * 0.42, x + s * 0.1, y - s * 0.38); } else { stroke(...dk); strokeWeight(s * 0.075); line(x - s * 0.04, y - s * 0.46, x - s * 0.05, y - s * 0.04); line(x + s * 0.04, y - s * 0.46, x + s * 0.05, y - s * 0.04); }
  noStroke(); fill(...col); rect(x - s * 0.1, top + s * 0.17, s * 0.2, s * 0.37, s * 0.08); if (o.hand) { stroke(...mixCol(col, INK, 0.18)); strokeWeight(s * 0.055); line(x + d * s * 0.05, top + s * 0.23, o.hand[0], o.hand[1]); noStroke(); fill(...mixCol(col, INK, 0.5)); circle(o.hand[0], o.hand[1], s * 0.07); }
  noStroke(); fill(...mixCol(col, INK, 0.45)); circle(x, top + hr, hr * 2); if (o.gear) { fill(...INK); rect(x + (d > 0 ? hr * 0.2 : -hr * 1.3), top + hr * 0.55, hr * 1.1, hr * 0.85, hr * 0.3); }
}
function handIcon(x, y, s, a, col, grab) {   // 手（指は上向き、a だけ回す）。grab = にぎり具合 0〜1
  push(); translate(x, y); rotate(a || 0); let L = 1 - 0.6 * (grab || 0); stroke(...mixCol(col, NIGHT, 0.35)); strokeWeight(s * 0.19); for (let i = 0; i < 4; i++) line((i - 1.5) * s * 0.17, -s * 0.12, (i - 1.5) * s * (0.17 + 0.05 * L), -s * (0.2 + L * (0.42 - 0.05 * Math.abs(i - 1.3)))); line(-s * 0.26, s * 0.1, -s * (0.32 + 0.2 * L), -s * 0.12); stroke(...col); strokeWeight(s * 0.15); for (let i = 0; i < 4; i++) line((i - 1.5) * s * 0.17, -s * 0.12, (i - 1.5) * s * (0.17 + 0.05 * L), -s * (0.2 + L * (0.42 - 0.05 * Math.abs(i - 1.3)))); line(-s * 0.26, s * 0.1, -s * (0.32 + 0.2 * L), -s * 0.12);
  noStroke(); fill(...col); rect(-s * 0.35, -s * 0.2, s * 0.7, s * 0.56, s * 0.2); pop();
}
function arrowTo(x1, y1, x2, y2, col, w) { let a = Math.atan2(y2 - y1, x2 - x1), k = 5 + 2 * w; stroke(...col); strokeWeight(w); line(x1, y1, x2, y2); noStroke(); fill(...col); poly([[x2 + Math.cos(a) * k, y2 + Math.sin(a) * k], [x2 + Math.cos(a + 2.3) * k, y2 + Math.sin(a + 2.3) * k], [x2 + Math.cos(a - 2.3) * k, y2 + Math.sin(a - 2.3) * k]]); }
function dashed(on) { drawingContext.setLineDash(on ? [6, 6] : []); }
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
