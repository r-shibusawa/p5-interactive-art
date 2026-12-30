// ============================================
// 08 固い壁の作り方 ─ 力を返す装置（力覚デバイス）で、手に「壁」を感じさせる。壁に x だけめりこんだら、ばねの力 K·x で押し返す。
// 計算は T 秒に 1 回。力は次の計算まで同じ値のままなので、もどるときに少し強く押しすぎる。その分のエネルギーがわき出し、装置の摩擦 b が吸い取れないと震える。
// b ＞ K·T/2 + |B| なら、どんな手の動きでも、壁はエネルギーを生まない（|B| = 計算で足す粘り。B が小さいときの条件）。これは「震えない」ための安全側の条件。
// 手の動き：m·v′ = f − b·v + F。力 F が一定の間は正確な式で解く（1 回の計算の間隔 T ごと。近似の刻みによる誤差はない）。数字は、この教材で決めた装置。
// ← → 固さ K　↑↓ 1 秒の計算の回数　B 装置の摩擦　V 計算で足す粘り　クリック 図の点をえらぶ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夕方の温室：苔、素焼きの鉢、すみれ色の夕やみ、あたたかいガラスの光）
const NIGHT = [38, 32, 52], PANEL = [54, 46, 70], LINEC = [92, 80, 110];   // 背景・板・線
const INK = [250, 240, 220], DIMC = [198, 186, 204];                       // 文字・小さい文字
const MOSS = [150, 180, 96], TERRA = [226, 124, 84], DUSK = [164, 142, 214], GLASS = [250, 206, 128], SKYB = [126, 178, 200], OKC = [158, 208, 128], BADC = [255, 130, 108];

const MASS08 = 0.1, PUSH08 = 1;           // 手もとの棒の重さ [kg]、手が押しつづける力 [N]
const HZS08 = [100, 200, 300, 500, 700, 1000], BS08 = [0.3, 0.6, 1, 2], VS08 = [0, 0.2, 0.4];   // ★ 計算の回数 [回/秒]、装置の摩擦 b [N·秒/m]、計算で足す粘り B
const KMAX08 = 1200;
let k08 = 300, hz08 = 3, b08 = 1, v08 = 0, st08 = null, tm08 = 0, clock08 = 0, hist08 = [], map08 = [], mapI08 = 0, slow08 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart08(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart08() { k08 = 300; hz08 = 3; b08 = 1; v08 = 0; tm08 = 0; clock08 = 0; begin08(); }
function begin08() { st08 = fresh08(); hist08 = []; slow08 = 0; map08 = []; mapI08 = 0; }
function fresh08() { return { x: -0.01, v: 0, xp: -0.01, F: 0, E: 0 }; }                      // 壁の 1 cm 手前から。x ＞ 0 が壁の中
function limit08(b, B, T) { return Math.max(0, (2 * (b - Math.abs(B))) / T); }                 // 条件 b = K·T/2 + |B| を K について解いた、安全な固さの上限
function force08(x, xp, K, B, T) { return x > 0 ? -K * x - (B * (x - xp)) / T : 0; }            // 壁が返す力。壁の外では 0
function free08(x, v, F, m, b, h) {       // 力 F が一定の h 秒間の、正確な動き。W = 力 F が手にした仕事、D = 摩擦が吸い取った分
  let vi = F / b, e = Math.exp((-b * h) / m), x2 = x + vi * h + ((v - vi) * m * (1 - e)) / b, v2 = vi + (v - vi) * e; return [x2, v2, x2 - x];
}
function tick08(s, K, B, b, T, f) {       // 1 回の計算：はかる → 力を決める → T 秒そのまま。E = 壁がした仕事 − 摩擦が吸い取った分（＋ なら、わき出している）
  s.F = force08(s.x, s.xp, K, B, T); s.xp = s.x; let q = free08(s.x, s.v, s.F + f, MASS08, b, T), dK = 0.5 * MASS08 * (q[1] * q[1] - s.v * s.v); s.E += dK - f * q[2]; s.x = q[0]; s.v = q[1]; return s;   // 運動エネルギーの増え = 手の仕事 + 壁の仕事 − 摩擦、から E を出す
}
function shaking08(K, B, b, T) {           // 24 秒計算して、震えが小さくなっていかないか、壁に当たったとき（0.45 m/秒）より速くはねていれば「震えつづける」
  let s = fresh08(), n = Math.ceil(24 / T), a = 0, z = 0; for (let i = 0; i < n; i++) { tick08(s, K, B, b, T, PUSH08); let v = Math.abs(s.v); if (i > n * 0.5 && i < n * 0.6) a = Math.max(a, v); if (i > n * 0.9) z = Math.max(z, v); if (Math.abs(s.x) > 5 || s.x !== s.x) return true; } return z > 0.5 || (z > 0.002 && z > 0.98 * a);
}
function dig08(path, n, K, B, b, T) {     // 決めた動き path(時刻) を装置にさせたとき、わき出したエネルギーの最大値（壁の外の path(0) から始める）
  let E = 0, mx = 0, xp = path(0), x = xp, M = 16; for (let i = 0; i < n; i++) { let F = force08(x, xp, K, B, T), a = x; xp = x; for (let j = 1; j <= M; j++) { let c = path((i + j / M) * T), d = c - a; E += F * d - (b * d * d * M) / T; a = c; } x = a; mx = Math.max(mx, E); } return mx;
}

function draw() {
  let dt = frameDt(); tm08 += dt; if (autoOn) { let a = Math.floor(clock08 / 7); clock08 += dt; let c = Math.floor(clock08 / 7); if (a !== c) { let p = [[300, 3, 1, 0], [900, 3, 1, 0], [900, 5, 1, 0], [900, 5, 0, 0], [900, 3, 2, 2]][c % 5]; k08 = p[0]; hz08 = p[1]; b08 = p[2]; v08 = p[3]; begin08(); } }
  let T = 1 / HZS08[hz08], b = BS08[b08], B = VS08[v08], lim = limit08(b, B, T), safe = k08 < lim; slow08 += dt * 0.25; let n = 0; while (slow08 >= T && n++ < 60) { slow08 -= T; tick08(st08, k08, B, b, T, PUSH08); if (Math.abs(st08.x) > 1) st08 = fresh08(); hist08.push([st08.x * 1000, st08.F, st08.E * 1000]); if (hist08.length > 260) hist08.shift(); } if (st08.t === undefined) st08.t = 0; st08.t += dt; if (st08.t > 7 && !autoOn) st08 = fresh08();
  houseBg(); hudTitle('固い壁の作り方', '← → 固さ K　↑↓ 計算の回数　B 装置の摩擦　V 計算で足す粘り　クリック 図の点をえらぶ　A 自動　R はじめから　S 画像を保存');
  // ---- 左上：装置と、仮想の壁
  let x = 40, y = 88, w = width * 0.55, h = (height - 130) * 0.5, wx = x + w * 0.56, mm = w * 0.022, amp = Math.max(...hist08.slice(-40).map((q) => Math.abs(q[1])), 0.001), hx = clampv(st08.x * 1000 * mm, -w * 0.3, w * 0.36), cy = y + h * 0.54; clipBox(x, y, w, h, 16, () => {
    glassHouse(x, y, w, h, 0.82); noStroke(); fill(...DUSK, 95); rect(wx, y, w, h); stroke(...(safe ? MOSS : BADC)); strokeWeight(5); line(wx, y, wx, y + h); say('仮想の壁（目に見えるだけで、そこに物はない）', wx + 14, y + h - 14, INK, 12);
    let px = wx + hx, bx = x + w * 0.1, by = y + h * 0.88; noStroke(); fill(...LINEC); rect(bx - 46, by - 20, 92, 40, 10); stroke(...DIMC); strokeWeight(13); let ex = (bx + px - 24) / 2 - 10, ey = cy - h * 0.24; line(bx, by - 10, ex, ey); line(ex, ey, px - 24, cy); noStroke(); fill(...GLASS); circle(bx, by - 10, 22); circle(ex, ey, 20); stroke(...INK); strokeWeight(12); line(px - 24, cy, px - 6, cy); noStroke(); fill(...TERRA); circle(px - 8, cy, 26); handIcon(px - 34, cy + 10, 66, 1.1, [232, 186, 156], 0.75); if (st08.F < -0.02) arrowTo(px + 60 + 14 * clampv(-st08.F, 0, 5), cy, px + 24, cy, BADC, 5); say('めりこみ ' + fmtN(Math.max(0, st08.x * 1000), 1) + ' mm　返す力 ' + fmtN(Math.abs(st08.F), 1) + ' N', wx + 14, y + 26, INK, 14); say('（時間は 1/4 の速さ）', x + 14, y + 26, DIMC, 13); }); frameBox(x, y, w, h);
  // ---- 左下：深さと、階段の力
  let gy = y + h + 48, gh = height - gy - 76, g = { x: x + 40, y: gy, w: w * 0.52 - 40, h: gh, x0: 0, x1: 260 * T * 1000, y0: -6, y1: 12 }; g.x1 = 260 * T * 1000; plotAxes(g, '時間 [ミリ秒]', '深さ [mm]（0 が壁の面）', [0, g.x1 / 2, g.x1].map((v) => Math.round(v)), [-5, 0, 5, 10]); stroke(...DUSK); strokeWeight(1.5); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0)); drawCurve(g, hist08.map((q) => q[0]), GLASS, 2.5, hist08.map((_, i) => i * T * 1000));
  let emx = Math.max(2, ...hist08.map((q) => Math.abs(q[2]))), g3 = { x: x + w * 0.52 + 56, y: gy, w: w * 0.48 - 56, h: gh, x0: 0, x1: g.x1, y0: -emx * 1.1, y1: emx * 0.6 }; plotAxes(g3, '時間 [ミリ秒]', '壁の仕事 − 摩擦で消えた分 [mJ]', [0, Math.round(g.x1 / 2)], [0]); stroke(...DIMC); strokeWeight(1); line(g3.x, gY(g3, 0), g3.x + g3.w, gY(g3, 0)); drawCurve(g3, hist08.map((q) => q[2]), safe ? MOSS : BADC, 2.5, hist08.map((_, i) => i * T * 1000));
  // ---- 右：条件の図
  let rx = x + w + 74, rw = width - rx - 36, g2 = { x: rx, y: 122, w: rw, h: (height - 130) * 0.5, x0: 0, x1: HZS08.length, y0: 0, y1: KMAX08 }; plotAxes(g2, '1 秒の計算の回数', '固さ K [N/m]', [], [0, 400, 800, 1200]); let nk = 24, cw = rw / HZS08.length, ch = g2.h / nk; for (let i = 0; i < 3 && mapI08 < HZS08.length * nk; i++, mapI08++) { let c = Math.floor(mapI08 / nk), r = mapI08 % nk; map08[mapI08] = shaking08(((r + 0.5) / nk) * KMAX08, B, b, 1 / HZS08[c]); }
  noStroke(); for (let i = 0; i < mapI08; i++) { let c = Math.floor(i / nk), r = i % nk, K = ((r + 0.5) / nk) * KMAX08, ok = K < limit08(b, B, 1 / HZS08[c]); fill(...(map08[i] ? BADC : ok ? MOSS : GLASS), map08[i] ? 190 : 150); rect(g2.x + c * cw + 1, g2.y + g2.h - (r + 1) * ch, cw - 2, ch - 1); } HZS08.forEach((q, i) => { say(q, g2.x + (i + 0.5) * cw, g2.y + g2.h + 16, DIMC, 12, CENTER); stroke(255); strokeWeight(3); let yy = gY(g2, limit08(b, B, 1 / q)); if (limit08(b, B, 1 / q) <= KMAX08) line(g2.x + i * cw, yy, g2.x + (i + 1) * cw, yy); }); noFill(); stroke(...NIGHT); strokeWeight(6); circle(g2.x + (hz08 + 0.5) * cw, gY(g2, k08), 16); stroke(255); strokeWeight(3); circle(g2.x + (hz08 + 0.5) * cw, gY(g2, k08), 16);
  let yy = g2.y + g2.h + 58; [['条件を満たす：どんな動きでも、わき出さない', MOSS], ['条件の外。でも、この押し方では震えない', GLASS], ['計算してみると、震えつづける', BADC]].forEach((q, i) => { noStroke(); fill(...q[1]); rect(rx, yy - 11 + i * 24, 15, 15, 3); say(q[0], rx + 24, yy + 2 + i * 24, INK, 13); }); say('白い線 = 条件の境目 K = 2(b − |B|) ÷ T', rx, yy + 76, DIMC, 13);
  yy += 108; say('K = ' + k08 + '　T = ' + fmtN(T * 1000, 1) + ' ミリ秒　B = ' + fmtN(B, 1), rx, yy, INK, 15); say('装置の摩擦 b = ' + fmtN(b, 1) + (safe ? '　＞　' : '　≦　') + 'K·T/2 + |B| = ' + fmtN((k08 * T) / 2 + B, 2), rx, yy + 26, safe ? MOSS : BADC, 15); if (yy + 56 < height - 32) say(safe ? '条件を満たしている' : '条件の外。もっと速く計算するか、壁をやわらかく', rx, yy + 52, DIMC, 13); autoBadge(); drawSelfTest();
}
function mousePressed() { let rx = 40 + width * 0.55 + 74, rw = width - rx - 36, gh = (height - 130) * 0.5; if (mouseX > rx && mouseX < rx + rw && mouseY > 122 && mouseY < 122 + gh) { hz08 = Math.min(5, Math.floor(((mouseX - rx) / rw) * 6)); k08 = clampv(Math.round(((122 + gh - mouseY) / gh) * 24) * 50, 50, 1200); autoOn = false; begin08(); } return false; }
function keyPressed() {
  if (commonKey('virtual_wall', restart08)) return false;
  if (key === LEFT_ARROW) k08 = Math.max(50, k08 - 50); else if (key === RIGHT_ARROW) k08 = Math.min(1200, k08 + 50); else if (key === UP_ARROW) hz08 = Math.min(5, hz08 + 1); else if (key === DOWN_ARROW) hz08 = Math.max(0, hz08 - 1); else if (key === 'b' || key === 'B') b08 = (b08 + 1) % BS08.length; else if (key === 'v' || key === 'V') v08 = (v08 + 1) % VS08.length; else return false;
  autoOn = false; begin08(); return false;
}

// やってみよう
// 1. K を上げて、壁を固くしよう。どこで震えはじめる？ 白い線とくらべると？
// 2. 同じ K のまま、↑ で計算の回数をふやそう。固い壁を作れるのは、なぜ計算の速い機械？
// 3. V で「計算で足す粘り」を入れると、白い線（どんな動きでも安全）は下がるのに、赤（この押し方で震える）は上へ逃げる。なぜ、保証と実際がちがう？
// 4. ★ MASS08 を 1 にしよう。震えはじめる固さは変わる？ 白い線は？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let a = free08(0.01, 0.2, -0.7, 0.1, 1, 0.01), c = [0.01, 0.2]; for (let i = 0; i < 100; i++) c = rk4((t, y) => [y[1], (-0.7 - y[1]) / 0.1], c, 0, 0.0001); check('力が一定の間の正確な式は、細かい RK4 と合う', near(a[0], c[0], 1e-10) && near(a[1], c[1], 1e-9));
  let gen = (q, K, B, T, n) => { rngPush(8); let w = 0; for (let s = 0; s < n; s++) { let A = 0.004, of = 0.012 + 0.02 * rnd(), wv = [0, 1, 2].map(() => [0.004 * rnd(), (rnd() * 1.2 * Math.PI) / T, 6.28 * rnd()]), zig = s % 2; let p = (t) => { let u = Math.min(1, t / (50 * T)), ph = (t / T) % 2, tri = ph < 1 ? ph : 2 - ph; return -0.02 * (1 - u) + u * (of + (zig ? A * (tri * 2 - 1) : sumOf(wv.map((v) => v[0] * Math.sin(v[1] * t + v[2]))))); }; w = Math.max(w, dig08(p, 160, K, B, q * ((K * T) / 2 + Math.abs(B)), T)); } rngPop(); return w; };
  let sets = [[1000, 0, 0.001], [500, 0.5, 0.004], [300, 0.2, 0.01]]; check('条件を満たすと、どんな手の動き（1 回ごとの細かい往復も）でも、エネルギーはわき出さない', sets.every((s) => gen(1.03, ...s, 40) < 1e-9)); check('条件の 0.8 倍の摩擦しかないと、わき出す動きが見つかる', sets.every((s) => gen(0.8, ...s, 40) > 1e-4));
  let run = (K, B, b, T, n) => { let s = fresh08(), m = -9; for (let i = 0; i < n; i++) { tick08(s, K, B, b, T, PUSH08); m = Math.max(m, s.E); } return [s, m]; }; let r = run(300, 0, 1, 0.002, 6000); check('条件の中（K = 300、500 回/秒）：わき出しは 0 以下で、深さは 押す力 ÷ K に落ち着く', r[1] < 1e-12 && near(r[0].x, PUSH08 / 300, 1e-6) && Math.abs(r[0].v) < 1e-6);
  check('はっきり外れると震えつづけ、計算を速くすると止まる。条件の中では、どの設定でも止まる', [100, 300, 700].every((q) => [0, 0.2].every((B) => !shaking08(0.8 * limit08(0.6, B, 1 / q), B, 0.6, 1 / q))) && shaking08(1100, 0, 0.3, 0.005) && shaking08(1125, 0, 0.6, 0.01) && !shaking08(275, 0.2, 0.6, 0.005) && !shaking08(1100, 0, 1, 0.001) && run(1100, 0, 0.3, 0.005, 2000)[1] > 1e-3); check('安全な固さの上限は、計算の回数と、b − |B| に比例する', near(limit08(1, 0, 0.001), 2000, 1e-9) && near(limit08(1, 0, 0.0005) / limit08(1, 0, 0.001), 2, 1e-9) && near(limit08(1, 0.4, 0.001), 1200, 1e-9) && limit08(0.3, 0.4, 0.001) === 0); check('壁の外では、力は 0', force08(-0.001, 0.002, 900, 0.4, 0.001) === 0 && force08(0.002, 0.002, 900, 0, 0.001) < 0); reportSelfTest();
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
