// ============================================
// 13 体に貼るメニュー ─ 頭にかぶる表示では、メニューをどこにでも貼れる。頭に固定する、手首に貼る、部屋の壁に貼る、少し遅れてついてこさせる。
// 頭に固定：いつも見えるが、いつも視界をふさぐ。部屋に貼る：じゃまにならないが、首を回してさがす。手首：使うときだけ出せるが、腕を上げる。
// 庭の仕事（鉢を見る → メニューを読む → 次の鉢）を合成して、首を回した量・見えている時間・仕事中に視界をふさぐ時間をくらべる。
// 角度の式は正確。目だけで見られる範囲や仕事の流れは、この教材で決めた模型。
// 1〜4 貼る場所　← → 壁のメニューの向き　W 仕事の広さ　N 別の仕事　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夕方の温室：苔、素焼きの鉢、すみれ色の夕やみ、あたたかいガラスの光）
const NIGHT = [38, 32, 52], PANEL = [54, 46, 70], LINEC = [92, 80, 110];   // 背景・板・線
const INK = [250, 240, 220], DIMC = [198, 186, 204];                       // 文字・小さい文字
const MOSS = [150, 180, 96], TERRA = [226, 124, 84], DUSK = [164, 142, 214], GLASS = [250, 206, 128], SKYB = [126, 178, 200], OKC = [158, 208, 128], BADC = [255, 130, 108];

const PLACES13 = ['頭に固定', '手首に貼る', '部屋の壁に貼る', '遅れてついてくる'];
const EYE13 = 15, VIEW13 = 30, SLACK13 = 25, HOLD13 = 12;   // ★ 目だけで見られる角度、見えている範囲（片側）、ついてくるまでのゆとり、頭に固定するときの視線からのずれ [度]
const STEP13 = 4.4;                       // 1 つの仕事の長さ [秒]
let place13 = 0, wall13 = 0, wide13 = 1, seed13 = 1, jobs13 = [], tm13 = 0, clock13 = 0, sum13 = null, lazy13 = 0, yaw13 = 0, wasJob13 = -1;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart13(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart13() { place13 = 0; wall13 = 0; wide13 = 1; seed13 = 1; tm13 = 0; clock13 = 0; make13(); }
function make13() { jobs13 = plan13(seed13, [40, 90, 150][wide13], 24); sum13 = PLACES13.map((_, k) => tally13(k, jobs13, wall13)); lazy13 = 0; yaw13 = 0; wasJob13 = -1; }
function wrap13(d) { return d - 360 * Math.round(d / 360); }
function plan13(seed, wide, n) { rngPush(1300 + seed); let o = []; for (let i = 0; i < n; i++) o.push(Math.round(rndRange(-wide, wide))); rngPop(); return o; }   // 見る鉢の向き [度] の列
function lazyStep13(m, yaw) { let d = wrap13(yaw - m); return Math.abs(d) <= SLACK13 ? m : wrap13(yaw - Math.sign(d) * SLACK13); }                                    // ゆとりの中なら動かない。こえた分だけついてくる
function where13(k, yaw, wall, m) { return k === 0 ? wrap13(yaw + HOLD13) : k === 1 ? wrap13(yaw * 0.75 + 12) : k === 2 ? wall : m; }                            // メニューの向き（部屋から見た角度）。体は首の 3/4 だけ回り、手首はその右前
function neck13(menu, yaw) { return Math.max(0, Math.abs(wrap13(menu - yaw)) - EYE13); }                                                                    // メニューを読むために、首をどれだけ回すか（目で届く分は引く）
function tally13(k, jobs, wall) {         // 仕事をひと通り：首の回転 [度／1 回]、仕事中に見えている割合、仕事中に視界をふさぐ割合
  let m = 0, turn = 0, see = 0, block = 0; for (let yaw of jobs) { m = lazyStep13(m, yaw); let me = where13(k, yaw, wall, m), d = Math.abs(wrap13(me - yaw)), hold = k === 0 ? 0 : neck13(me, yaw); turn += 2 * hold; if (k !== 1 && d <= VIEW13) { see++; block++; } } return { turn: turn / jobs.length, see: see / jobs.length, block: block / jobs.length };   // 頭に固定なら、首を回しても近づかない（目だけで読む）。手首のメニューは、仕事中は下ろしている
}

function draw() {
  let dt = frameDt(); tm13 += dt; if (autoOn) { let a = Math.floor(clock13 / (STEP13 * 2)); clock13 += dt; let c = Math.floor(clock13 / (STEP13 * 2)); if (a !== c) place13 = c % 4; } let j = Math.floor(tm13 / STEP13) % jobs13.length, u = (tm13 / STEP13) % 1, target13 = jobs13[j], prev = jobs13[(j + jobs13.length - 1) % jobs13.length]; if (j !== wasJob13) { wasJob13 = j; } let reading = u > 0.5 && u < 0.86, raise = smooth01((u - 0.44) / 0.08) * (1 - smooth01((u - 0.86) / 0.06));
  let base = prev + wrap13(target13 - prev) * smooth01(u / 0.22); lazy13 = lazyStep13(lazy13, base); let menu = where13(place13, base, wall13, lazy13), nk = place13 === 0 ? 0 : neck13(menu, base) * Math.sign(wrap13(menu - base)), look = smooth01((u - 0.48) / 0.1) * (1 - smooth01((u - 0.82) / 0.1)); yaw13 = base + nk * look; if (place13 === 0) menu = wrap13(yaw13 + HOLD13);
  houseBg(); hudTitle('体に貼るメニュー', '1〜4 貼る場所　← → 壁のメニューの向き　W 仕事の広さ　N 別の仕事　A 自動　R はじめから　S 画像を保存');
  let x = 40, y = 88, w = width * 0.56, h = height - 138, cx = x + w / 2, cy = y + h * 0.44, r = Math.min(w * 0.36, h * 0.28), A = (d) => ((d - 90) * Math.PI) / 180, P = (d, q) => [cx + Math.cos(A(d)) * q, cy + Math.sin(A(d)) * q], shown = place13 !== 1 || raise > 0.05, seen = Math.abs(wrap13(menu - yaw13)) <= VIEW13 && shown;
  clipBox(x, y, w, h, 16, () => { gradBox(x, y, w, h, [126, 90, 86], [84, 62, 78]); noStroke(); fill(...GLASS, 60); arc(cx, cy, r * 2.5, r * 2.5, A(yaw13 - VIEW13), A(yaw13 + VIEW13), PIE); fill(...GLASS, 60); arc(cx, cy, r * 2.5, r * 2.5, A(yaw13 - EYE13), A(yaw13 + EYE13), PIE); noFill(); stroke(...INK, 40); strokeWeight(1.5); circle(cx, cy, 2 * r); for (let d = -150; d <= 180; d += 30) { let q = P(d, r * 1.16); potPlant(q[0], q[1] + 20, 48, Math.abs(d / 30) % 3, 0); } let t0 = P(target13, r * 1.0); noStroke(); fill(...(reading ? DIMC : BADC)); circle(t0[0], t0[1], 16); say('見る鉢', t0[0], t0[1] - 13, INK, 13, CENTER);
    let wl = P(wall13, r * 1.38); if (place13 === 2) { let e = P(wall13, r * 1.3); stroke(...DUSK, 120); strokeWeight(1.5); line(cx, cy, e[0], e[1]); } if (place13 === 3) { noFill(); stroke(...MOSS); strokeWeight(5); arc(cx, cy, r * 1.36, r * 1.36, A(base - SLACK13), A(base + SLACK13)); } topWalker(cx, cy, A(yaw13), 62, TERRA, true); let md = place13 === 0 ? r * 0.6 : place13 === 1 ? r * 0.42 : place13 === 2 ? r * 0.9 : r * 0.68, q = P(menu, md); if (place13 === 1) { let s = P(base * 0.75 + 60, 26), e = P(menu, md * (0.5 + 0.5 * raise)); stroke(...mixCol(TERRA, INK, 0.3)); strokeWeight(11); line(s[0], s[1], e[0], e[1]); } if (shown) { stroke(...DUSK, 160); strokeWeight(1.5); line(cx, cy, q[0], q[1]); card13(q[0], q[1], A(menu), seen, reading); }
    // ---- 下：見えている範囲の帯（まん中が視線）
    let by = y + h * 0.865, bw = w - 60, bx = x + 30, B = (d) => bx + bw / 2 + (d / 60) * (bw / 2); say('視線から見たメニューの向き（まん中 = いま見ている所）', bx, by - 18, INK, 14); noStroke(); fill(...NIGHT, 190); rect(bx, by, bw, 44, 8); fill(...GLASS, 45); rect(B(-VIEW13), by, B(VIEW13) - B(-VIEW13), 44); fill(...GLASS, 70); rect(B(-EYE13), by, B(EYE13) - B(-EYE13), 44); say('目だけで見える', B(0), by + 62, DIMC, 12, CENTER); say('ここまで視界', B(VIEW13), by + 62, DIMC, 12, CENTER); let rd = wrap13(menu - yaw13); if (shown) { noStroke(); fill(...(seen ? DUSK : BADC)); let mxp = clampv(B(rd), bx + 16, bx + bw - 16); rect(mxp - 15, by + 7, 30, 30, 6); say(fmtN(rd, 0) + ' 度', clampv(mxp, bx + 30, bx + bw - 30), by + (Math.abs(rd) > 60 ? 62 : -4) , INK, 13, CENTER); } }); frameBox(x, y, w, h);
  noStroke(); fill(...NIGHT, 215); rect(x + 14, y + 12, 318, 32, 9); say(PLACES13[place13] + '：' + (reading ? 'メニューを読んでいる' : '鉢を見ている') + (shown ? (seen ? '（見えている）' : '（見えない）') : '（下ろしている）'), x + 26, y + 33, INK, 14);
  // ---- 右：成績
  let rx = x + w + 44, rw = width - rx - 36, yy = 112; say('合成の仕事 24 回のまとめ（鉢の向き ±' + [40, 90, 150][wide13] + ' 度）', rx, yy, INK, 15); let sec = (ttl, note, f, mx, unit, col) => { yy += 32; say(ttl, rx, yy, INK, 14); say(note, rx + rw, yy, DIMC, 12, RIGHT); PLACES13.forEach((q, k) => { yy += 26; let v = f(sum13[k]); say(q, rx, yy, k === place13 ? GLASS : DIMC, 13); hbar(rx + 124, yy - 10, rw - 190, 10, v / mx, k === place13 ? GLASS : col); say(fmtN(v * (unit === '%' ? 100 : 1), 0) + ' ' + unit, rx + rw, yy, INK, 13, RIGHT); }); yy += 8; }; let mt = Math.max(30, ...sum13.map((s) => s.turn));
  sec('1 回読むのに首を回した量（行きと帰り）', '少ないほど楽', (s) => s.turn, mt, '度', TERRA); sec('仕事中、メニューが視界に入っている', '多いほど見失わない', (s) => s.see, 1, '%', MOSS); if (yy + 74 < height - 40) { yy += 24; sayBox(['いつも見えて首も回さないが、仕事中もずっと視界をふさぐ。目だけで読むので、少しはしに置く。', '仕事中は消えていて、使うときに出す。長く腕を上げていると疲れる。', '場所を覚えられて、ほかの人とも指させる。背中側だと、首では足りない。', '小さく見回すあいだは止まっていて、大きく向きを変えるとついてくる。'][place13], rx, yy, rw, DIMC, 14); yy += 62; }
  if (yy + 110 < height - 36) { let g = { x: rx + 30, y: yy + 14, w: rw - 30, h: height - yy - 100, x0: 0, x1: 180, y0: 0, y1: 170 }, xs = []; for (let d = 0; d <= 180; d += 3) xs.push(d); plotAxes(g, '鉢とメニュー（壁）のはなれ方 [度]', '首を回す角度', [0, 90, 180], [0, 80, 160]); drawCurve(g, xs.map((d) => neck13(d, 0)), DUSK, 3, xs); } autoBadge(); drawSelfTest();
}
function card13(x, y, a, seen, on) { push(); translate(x, y); rotate(a + Math.PI / 2); noStroke(); fill(...(seen ? DUSK : [110, 90, 120]), 240); rect(-30, -13, 60, 26, 6); for (let i = 0; i < 3; i++) { fill(...(on && i === 1 ? GLASS : INK), on ? 255 : 170); rect(-24 + i * 17, -7, 13, 14, 3); } pop(); }
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('body_menu', restart13)) return false;
  if (/^[1-4]$/.test(key)) place13 = +key - 1; else if (key === LEFT_ARROW) { wall13 = wrap13(wall13 - 15); make13(); } else if (key === RIGHT_ARROW) { wall13 = wrap13(wall13 + 15); make13(); } else if (key === 'w' || key === 'W') { wide13 = (wide13 + 1) % 3; make13(); } else if (key === 'n' || key === 'N') { seed13++; make13(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1〜4 をくらべよう。料理をしながら作り方を読むなら、どれ？ 地図を見ながら歩くなら？
// 2. W で仕事の広さを ±150 度にしよう。壁のメニューの成績はどう変わる？
// 3. 仕事が広いとき、← → で壁のメニューをどこへ向けても、よくならないのはなぜ？
// 4. ★ SLACK13 を 5 にすると、メニューはぴったりついてくる。落ち着いて見えるだろうか
// 5. 首を回しにくい人、片手がふさがっている人には、どの貼り方がよい？ 選べるようにするには？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let ys = []; for (let d = -180; d < 180; d += 7) ys.push(d); check('頭に固定：首がどこを向いても、視線から見た角度は同じ（' + HOLD13 + ' 度）', ys.every((q) => near(wrap13(where13(0, q, 0, 0) - q), HOLD13, 1e-9)));
  check('部屋に固定：部屋の中の向きは変わらず、視線から見ると首と逆に同じだけ動く', ys.every((q) => where13(2, q, 30, 0) === 30 && near(wrap13(wrap13(30 - q) + q - 30), 0, 1e-9))); let m = 0, ok = true; rngPush(13); for (let i = 0; i < 300; i++) { let q = rndRange(-180, 180); m = lazyStep13(m, q); if (Math.abs(wrap13(q - m)) > SLACK13 + 1e-9) ok = false; } rngPop(); check('遅れてついてくる：視線から ' + SLACK13 + ' 度より遠くへは行かない', ok); check('ゆとりの中で見回すあいだは、1 度も動かない', [0, 10, -20, 24, -25].every((q) => lazyStep13(0, q) === 0) && near(lazyStep13(0, 40), 15, 1e-9) && near(lazyStep13(170, -150), -175, 1e-9));
  check('首を回す量：目で届く範囲なら 0、180 度をまたぐときは近いほうへ', neck13(10, 0) === 0 && near(neck13(60, 0), 45) && near(neck13(-170, 170), 5)); let j = plan13(1, 90, 200), s = [0, 1, 2, 3].map((k) => tally13(k, j, 0)); check('広い仕事：首の回転は 頭 0、ついてくる ≦ 2 × ' + (SLACK13 - EYE13) + ' 度、壁がいちばん多い', s[0].turn === 0 && s[3].turn <= 20 && s[2].turn > s[3].turn && s[2].turn > s[1].turn && s[0].see === 1);
  let n = plan13(1, 12, 100), t = tally13(2, n, 0); check('鉢がどれも壁のメニューの近くなら、壁でも首は回さない。全体を同じだけ回しても成績は同じ', t.turn === 0 && t.see === 1 && near(tally13(2, j.map((v) => wrap13(v + 70)), 70).turn, s[2].turn, 1e-9)); reportSelfTest();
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
