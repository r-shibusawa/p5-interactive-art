// ============================================
// 02 カーソルの加速 ─ 小さな机の上の手で、大きな画面を動かす。手の動き（ミリ）に「倍率」をかけて、カーソルの動き（画素）にする。
// 倍率が一定なら、手がもとの場所にもどればカーソルももどる。手の速さで倍率が変わる「加速」では、行きと帰りの速さがちがうと、もどらない（道すじ依存）。
// そのかわり、加速には「ゆっくりなら細かく、速ければ遠くへ」という得がある。倍率の曲線は、この教材で決めた模型。
// ← → 速いときの倍率　↑ ↓ 遅いときの倍率　Z 帰りの速さ（遅い／行きと同じ）　パッドの上でマウス 自分の手で　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（電子部品とガラス：深い青緑の基板、銅の線、乳白のガラス、レモン色の信号）
const MILK = [226, 237, 234], PALE = [222, 240, 236];                    // 背景（乳白のガラス）、暗い所の文字
const INK = [14, 50, 58], BOARD = [10, 56, 62];                          // 文字、基板
const TEAL = [16, 108, 114], COPPER = [184, 92, 44], LEMON = [240, 214, 66], PLUM = [126, 82, 140], SKYB = [56, 122, 178], OKC = [16, 116, 78], BADC = [192, 40, 46];
const DIMC = [76, 100, 104], PANEL = [247, 252, 250], LINEC = [184, 207, 203];

const FLAT02 = 6;                        // ★ 一定の倍率（画素 / ミリ）
const VLO02 = 40, VHI02 = 260;           // ★ 倍率が上がりはじめる速さ と、上がりきる速さ（ミリ / 秒）
const SCR02 = [1600, 900], DESK02 = [160, 90];   // 画面（画素）と、机の上のパッド（ミリ）
let glo02 = 2, ghi02 = 11, slow02 = true, hand02, cur02, spd02 = 0, lap02 = 0, wait02 = 0, laps02 = [], tr02 = [], pad02 = [0, 0, 1, 1], last02 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart02(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart02() { glo02 = 2; ghi02 = 11; slow02 = true; laps02 = []; home02(); }
function home02() { hand02 = [36, 26]; cur02 = [[330, 240], [330, 240]]; lap02 = 0; wait02 = 0; spd02 = 0; tr02 = []; last02 = null; }
function gain02(v, lo, hi) { return lo + (hi - lo) * smooth01((v - VLO02) / (VHI02 - VLO02)); }   // 手の速さ → 倍率
function moveBy02(c, d, dt, lo, hi, edge) {   // 手が d（ミリ）動いた → [一定, 加速] の 2 つのカーソルを動かす
  let v = Math.hypot(d[0], d[1]) / Math.max(1e-6, dt), g = [FLAT02, gain02(v, lo, hi)]; return c.map((p, k) => [0, 1].map((j) => { let q = p[j] + g[k] * d[j]; return edge ? clampv(q, 0, SCR02[j]) : q; }));
}
// ---- 自動の手：長方形を 1 周する。[向き, 長さ（ミリ）, 速さ（ミリ / 秒）]
function loop02(slow) { let b = slow ? 60 : 280; return [[1, 0, 84, 280], [0, 1, 42, 130], [-1, 0, 84, b], [0, -1, 42, 130]]; }
function at02(t, slow) { let p = [36, 26]; for (let s of loop02(slow)) { let T = s[2] / s[3], u = clampv(t / T, 0, 1); p = [p[0] + s[0] * s[2] * u, p[1] + s[1] * s[2] * u]; t -= T; if (t <= 0) return { p, end: false }; } return { p, end: true }; }
function lapGap02(slow, lo, hi) { let c = [[0, 0], [0, 0]], dt = 1 / 240, a = at02(0, slow).p, t = 0, e = false; while (!e) { t += dt; let q = at02(t, slow); c = moveBy02(c, [q.p[0] - a[0], q.p[1] - a[1]], dt, lo, hi, false); a = q.p; e = q.end; } return c.map((p) => Math.hypot(p[0], p[1])); }

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000, x = 40, y = 90, w = width * 0.6, h = height - 138;
  let sw = Math.min(w - 60, (h * 0.56 * 16) / 9), sh = (sw * 9) / 16, sx = x + (w - sw) / 2, sy = y + 26, dw = Math.min(w * 0.52, ((h - sh - 104) * 16) / 9), dh = (dw * 9) / 16, dx = x + (w - dw) / 2, dy = y + h - dh - 34; pad02 = [dx, dy, dw, dh];
  if (autoOn) {
    if (wait02 > 0) { wait02 -= dt; spd02 = 0; if (wait02 <= 0) home02(); } else { let n = Math.max(1, Math.round(dt * 240)); for (let i = 0; i < n; i++) { let a = at02(lap02, slow02).p; lap02 += dt / n; let q = at02(lap02, slow02), d = [q.p[0] - a[0], q.p[1] - a[1]]; hand02 = q.p; spd02 = Math.hypot(d[0], d[1]) / (dt / n); cur02 = moveBy02(cur02, d, dt / n, glo02, ghi02, false); if (q.end) { laps02.push(cur02.map((p) => Math.hypot(p[0] - 330, p[1] - 240))); if (laps02.length > 5) laps02.shift(); wait02 = 2.6; break; } } tr02.push([hand02, cur02[0], cur02[1]]); }
  } else if (inBox(mouseX, mouseY, ...pad02)) { let q = [((mouseX - dx) / dw) * DESK02[0], ((mouseY - dy) / dh) * DESK02[1]]; if (last02) { let d = [q[0] - last02[0], q[1] - last02[1]]; spd02 += (Math.hypot(d[0], d[1]) / dt - spd02) * 0.4; cur02 = moveBy02(cur02, d, dt, glo02, ghi02, true); } last02 = q; hand02 = q; tr02.push([hand02, cur02[0], cur02[1]]); if (tr02.length > 400) tr02.shift(); } else { last02 = null; spd02 = 0; }
  milkBg(); hudTitle('カーソルの加速', '← → 速いときの倍率　↑ ↓ 遅いときの倍率　Z 帰りの速さ　パッドの上でマウス 自分の手で　A 自動　R はじめから　S 画像を保存');
  boardBox(x, y, w, h, () => {
    let S = (p) => [sx + (clampv(p[0], 0, SCR02[0]) / SCR02[0]) * sw, sy + (clampv(p[1], 0, SCR02[1]) / SCR02[1]) * sh], D = (p) => [dx + (p[0] / DESK02[0]) * dw, dy + (p[1] / DESK02[1]) * dh];
    noStroke(); fill(4, 26, 32); rect(sx - 9, sy - 9, sw + 18, sh + 18, 12); let c = drawingContext, g = c.createLinearGradient(sx, sy, sx + sw, sy + sh); g.addColorStop(0, 'rgb(214,234,230)'); g.addColorStop(1, 'rgb(166,200,196)'); c.fillStyle = g; c.fillRect(sx, sy, sw, sh); fill(4, 26, 32); rect(sx + sw / 2 - 40, sy + sh + 9, 80, 5);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) glassKey(sx + sw * (0.06 + 0.19 * i), sy + sh * (0.1 + 0.3 * j), sw * 0.1, sh * 0.16, 0, 8);
    let home = S([330, 240]); noFill(); stroke(...INK); strokeWeight(2); drawingContext.setLineDash([4, 4]); ellipse(home[0], home[1], 28, 28); drawingContext.setLineDash([]); say('出発点', home[0], home[1] - 20, INK, 13, CENTER);
    [[1, SKYB], [2, COPPER]].forEach(([k, col]) => { stroke(...col, 170); strokeWeight(k === 1 ? 5 : 3); polyline(tr02.map((q) => S(q[k]))); }); let a = S(cur02[0]), b = S(cur02[1]); if (wait02 > 0) { stroke(...BADC); strokeWeight(2); drawingContext.setLineDash([6, 5]); line(home[0], home[1], b[0], b[1]); drawingContext.setLineDash([]); say('ずれ ' + fmtN(laps02[laps02.length - 1][1], 0) + ' 画素', (home[0] + b[0]) / 2, (home[1] + b[1]) / 2 + 24, BADC, 17, CENTER); }
    arrowCur(a[0], a[1], 1.5, SKYB); arrowCur(b[0], b[1], 1.5, COPPER);
    noStroke(); fill(222, 240, 236, 40); stroke(222, 240, 236, 130); strokeWeight(1.5); rect(dx, dy, dw, dh, 12); say('机の上のパッド（' + DESK02[0] + ' × ' + DESK02[1] + ' ミリ）', dx, dy - 9, PALE, 13); stroke(...LEMON, 170); strokeWeight(3); polyline(tr02.map((q) => D(q[0]))); let m = D(hand02); if (spd02 > 5) softDot(m[0], m[1], 30 + spd02 * 0.12, LEMON, 0.7); noStroke(); fill(236, 244, 242); ellipse(m[0], m[1], 24, 36); stroke(...DIMC); strokeWeight(1.5); line(m[0] - 11, m[1] - 5, m[0] + 11, m[1] - 5); line(m[0], m[1] - 18, m[0], m[1] - 5);
    say('手の速さ', x + 24, dy + 22, PALE, 13); say(fmtN(spd02, 0) + ' ミリ/秒', x + 24, dy + 46, LEMON, 18); say(autoOn ? (wait02 > 0 ? '手はもとの場所に' : slow02 ? '行きは速く、帰りは遅く' : '行きも帰りも同じ速さ') : '自分の手', x + 24, dy + 74, PALE, 13); say('青：倍率が一定', dx + dw + 18, dy + 22, [150, 200, 240], 14); say('銅：速さで変わる', dx + dw + 18, dy + 46, [244, 166, 116], 14);
  });
  // ---- 右：倍率の曲線、1 周のずれ、得と損
  let rx = x + w + 46, rw = width - rx - 40, g = { x: rx + 30, y: 122, w: rw - 36, h: height * 0.25, x0: 0, x1: 360, y0: 0, y1: 20 }, xs = [], cv = []; for (let i = 0; i <= 72; i++) { xs.push(i * 5); cv.push(gain02(i * 5, glo02, ghi02)); } plotAxes(g, '手の速さ［ミリ / 秒］', '倍率［画素 / ミリ］', [0, 100, 200, 300], [0, 10, 20]); drawCurve(g, xs.map(() => FLAT02), SKYB, 3, xs); drawCurve(g, cv, COPPER, 3.5, xs); let v = Math.min(360, spd02); noStroke(); fill(...SKYB); ellipse(gX(g, v), gY(g, FLAT02), 11, 11); fill(...COPPER); ellipse(gX(g, v), gY(g, gain02(v, glo02, ghi02)), 14, 14);
  let yy = g.y + g.h + 62; say('1 周してもどったときの、カーソルのずれ', rx, yy, INK, 14.5); if (!laps02.length) say('1 周めを待っています…', rx, yy + 26, DIMC, 13); laps02.slice(-4).forEach((q, i) => { [0, 1].forEach((k) => { let ww = (rw - 80) * clampv(q[k] / 900, 0, 1); noStroke(); fill(...(k ? COPPER : SKYB)); rect(rx, yy + 12 + i * 26 + k * 11, Math.max(2, ww), 9, 3); say(fmtN(q[k], 0), rx + Math.max(2, ww) + 6, yy + 21 + i * 26 + k * 11, INK, 12); }); });
  let ty = yy + 152; say('くらべる', rx, ty, INK, 14.5); say('一定', rx + rw - 100, ty, SKYB, 14, RIGHT); say('加速', rx + rw - 6, ty, COPPER, 14, RIGHT);
  [['画面を横切る手の動き', SCR02[0] / FLAT02, SCR02[0] / ghi02, ' ミリ'], ['手を 0.1 ミリ動かすと', 0.1 * FLAT02, 0.1 * glo02, ' 画素']].forEach((q, i) => { say(q[0], rx, ty + 28 + i * 26, DIMC, 13.5); say(fmtN(q[1], i ? 1 : 0) + q[3], rx + rw - 100, ty + 28 + i * 26, INK, 14, RIGHT); say(fmtN(q[2], i ? 1 : 0) + q[3], rx + rw - 6, ty + 28 + i * 26, INK, 14, RIGHT); });
  if (ty + 160 < height - 26) sayBox('加速は、遠くへも細かくも動ける。代わりに「手のここが画面のここ」という決まった対応がなくなる。画面を見ながら直すので、ふだんは気づきにくい。', rx, ty + 88, rw, DIMC, 13); autoBadge(); drawSelfTest();
}
function mouseMoved() { if (frameCount > 5 && inBox(mouseX, mouseY, ...pad02) && autoOn) { autoOn = false; home02(); } }
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('pointer-gain', restart02)) { if (autoOn) home02(); return false; }
  if (key === LEFT_ARROW) ghi02 = Math.max(glo02, ghi02 - 1); else if (key === RIGHT_ARROW) ghi02 = Math.min(20, ghi02 + 1); else if (key === UP_ARROW) glo02 = Math.min(ghi02, glo02 + 0.5); else if (key === DOWN_ARROW) glo02 = Math.max(0.5, glo02 - 0.5); else if (key === 'z' || key === 'Z') slow02 = !slow02; else return false;
  home02(); return false;
}

// やってみよう
// 1. Z で、行きと帰りを同じ速さにすると、加速があってもカーソルは出発点にもどる。なぜ？
// 2. ← → と ↑ ↓ で、速いときと遅いときの倍率を同じにすると、ずれはどうなる？
// 3. パッドの上で、速く右へ、ゆっくり左へ。手を同じ所にもどしたとき、2 つの矢印はどこ？
// 4. ★ パッドの幅は 160 ミリ。一定の倍率だけで画面（1600 画素）を横切るには、いくつ必要？ そのとき、細かい動きはどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let a = lapGap02(true, 2, 11), b = lapGap02(false, 2, 11); check('倍率が一定なら、閉じた道を回った手と同じように、カーソルももどる', a[0] < 1e-6 && b[0] < 1e-6);
  check('加速ありで、行きと帰りの速さがちがうと、もどらない（ずれ = 長さ × 倍率の差）', near(a[1], 84 * (gain02(280, 2, 11) - gain02(60, 2, 11)), 12) && a[1] > 300); check('加速があっても、向かい合う辺の速さが同じなら、もどる', b[1] < 6);
  let ok = true; for (let v = 0; v < 600; v += 7) if (gain02(v + 7, 2, 11) < gain02(v, 2, 11) || gain02(v, 2, 11) < 2 || gain02(v, 2, 11) > 11) ok = false; check('倍率は、速いほど大きく（減らない）、決めた 2 つの値のあいだ', ok);
  let go = (n) => { let c = [[0, 0], [0, 0]]; for (let i = 0; i < n; i++) c = moveBy02(c, [50 / n, 0], 0.25 / n, 2, 11, false); return c[1][0]; }; check('同じ速さで動くなら、細かく測っても粗く測っても、進む距離は同じ', near(go(5), go(500), 1e-6) && near(go(5), 50 * gain02(200, 2, 11), 1e-6)); check('2 つの倍率をそろえると、加速は消えて、ずれは 0', lapGap02(true, 6, 6)[1] < 1e-6);
  let e = [[1590, 0], [1590, 0]]; e = moveBy02(e, [20, 0], 0.1, 2, 11, true); e = moveBy02(e, [-20, 0], 0.1, 2, 11, true); check('画面の端で止められると、倍率が一定でも、もとの場所にもどらない', e[0][0] === 1600 - 20 * FLAT02 && e[0][0] !== 1590); reportSelfTest();
}

// ==================================================
// ここから下は「入力の道具」（中身は読まなくても OK。消さないでね）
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
function milkBg() {                      // 乳白のガラスの机
  background(...MILK); let c = drawingContext, g = c.createLinearGradient(0, 0, width, height); g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(0.5, 'rgba(232,242,239,0.2)'); g.addColorStop(1, 'rgba(176,204,200,0.55)');
  c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...COPPER); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
// ---- 絵の道具：基板・指・矢印
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function boardBox(x, y, w, h, f) {       // 基板（銅の配線と、はんだの点）。f = その上に描く絵
  let c = drawingContext; clipBox(x, y, w, h, 16, () => {
    let g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, 'rgb(16,76,82)'); g.addColorStop(1, 'rgb(6,40,48)'); c.fillStyle = g; c.fillRect(x, y, w, h);
    c.strokeStyle = 'rgba(206,132,82,0.17)'; c.lineWidth = 3; c.lineJoin = 'round'; let e = 26;
    for (let i = 0; i < 9; i++) { let a = x + w * ((i * 0.618 + 0.05) % 1), b = y + h * ((i * 0.382 + 0.12) % 1), d = i % 2 ? 1 : -1; c.beginPath(); c.moveTo(x - 5, b); c.lineTo(a, b); c.lineTo(a + e * 1.5, b + d * e * 1.5); c.lineTo(a + e * 1.5, d > 0 ? y + h + 5 : y - 5); c.stroke(); c.beginPath(); c.arc(a, b, 6, 0, 7); c.fillStyle = 'rgba(206,132,82,0.24)'; c.fill(); }
    if (f) f();
  });
  noFill(); stroke(...LINEC); strokeWeight(1.5); rect(x, y, w, h, 16);
}
function glassKey(x, y, w, h, on, r) {   // ガラスのボタン（on = 光り方 0〜1）
  if (on > 0.02) { let c = drawingContext; c.save(); c.shadowColor = css(LEMON, 0.9 * on); c.shadowBlur = 18 * on; noStroke(); fill(...LEMON, 255 * on); rect(x, y, w, h, r || 9); c.restore(); }
  noStroke(); fill(...mixCol([206, 228, 224], LEMON, on || 0), 236); rect(x, y, w, h, r || 9); fill(255, 255, 255, 110); rect(x + 3, y + 3, w - 6, Math.max(2, h * 0.3), (r || 9) - 2);
}
function fingerAt(x, y, down, s) {       // ガラスごしに見る指先（down = 押している）
  s = s || 1; if (down) { softDot(x, y, 46 * s, LEMON, 0.75); noFill(); stroke(...LEMON); strokeWeight(2.5); ellipse(x, y, 42 * s, 42 * s); }
  noStroke(); fill(0, 20, 24, 60); ellipse(x + 3, y + (down ? 2 : 8), 28 * s, 30 * s); fill(238, 196, 160, down ? 245 : 190); ellipse(x, y, 27 * s, 30 * s); fill(255, 236, 220, 170); ellipse(x, y - 5 * s, 15 * s, 13 * s);
}
function arrowCur(x, y, s, col) {        // 矢印のカーソル（先が (x, y)）
  let p = [[0, 0], [0, 17], [4, 13.4], [7, 19.6], [9.8, 18.3], [6.9, 12.3], [12.3, 12]]; stroke(...INK); strokeWeight(1.6); fill(...(col || [255, 255, 255])); beginShape(); for (let q of p) vertex(x + q[0] * s, y + q[1] * s); endShape(CLOSE);
}
function inBox(px, py, x, y, w, h) { return px >= x && px <= x + w && py >= y && py <= y + h; }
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
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 40, height - 14, autoOn ? COPPER : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? 30 : x, y === undefined ? height - 14 : y); }
