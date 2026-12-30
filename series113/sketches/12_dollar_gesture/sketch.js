// ============================================
// 12 一筆の身ぶり ─ $1 認識器：① 線を 64 点にそろえる ② 始点の向きが同じになるように回す ③ 正方形の大きさにそろえる ④ 手本とくらべる。学習はいらず、手本は 1 つずつでよい。
// 回転を消すので、向きだけがちがう形（V と く）は区別できない。描き始めや描く向きがちがうと、別の形になる。
// Z で ② をやめると、V と く は分かれるが、かたむけて描くと弱くなる。身ぶりの線は合成で、板の上に自分で描くこともできる。
// 板をなぞる 自分で描く　T いまの線を手本に足す　← → 線の雑さ　Z 回転を消す／消さない　N 次の形　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（電子部品とガラス：深い青緑の基板、銅の線、乳白のガラス、レモン色の信号）
const MILK = [226, 237, 234], PALE = [222, 240, 236];                    // 背景（乳白のガラス）、暗い所の文字
const INK = [14, 50, 58], BOARD = [10, 56, 62];                          // 文字、基板
const TEAL = [16, 108, 114], COPPER = [184, 92, 44], LEMON = [240, 214, 66], PLUM = [126, 82, 140], SKYB = [56, 122, 178], OKC = [16, 116, 78], BADC = [192, 40, 46];
const DIMC = [76, 100, 104], PANEL = [247, 252, 250], LINEC = [184, 207, 203];

const SHAPES12 = ['丸', '三角', '四角', 'V', 'く', 'チェック', '星', 'らせん', '波'];   // ★ 手本の形（raw12 に足せる）
let spin12 = true, rough12 = 0.05, tpl12 = [], stroke12 = null, rank12 = [], at12 = 0, seed12 = 1, ph12 = 0, conf12 = [], base12 = [], drag12 = false, box12 = [0, 0, 1, 1], mine12 = [], hits12 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart12(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart12() { spin12 = true; rough12 = 0.05; at12 = 0; seed12 = 1; mine12 = []; drag12 = false; remake12(); next12(); }
function raw12(name) {                   // 手本の線（0〜1 の四角の中、y は下向き）
  let p = [], P = { 三角: [[0.5, 0], [0, 1], [1, 1], [0.5, 0]], 四角: [[0, 0], [0, 1], [1, 1], [1, 0], [0, 0]], V: [[0, 0], [0.5, 1], [1, 0]], く: [[1, 0], [0, 0.5], [1, 1]], チェック: [[0, 0.6], [0.35, 1], [1, 0]] }[name]; if (P) return P.map((q) => q.slice());
  if (name === '丸') for (let i = 0; i <= 48; i++) { let a = -Math.PI / 2 - (i / 48) * 2 * Math.PI; p.push([0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)]); }
  if (name === '星') for (let i = 0; i <= 5; i++) { let a = -Math.PI / 2 + ((i * 2) / 5) * 2 * Math.PI; p.push([0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)]); }
  if (name === 'らせん') for (let i = 0; i <= 80; i++) { let a = (i / 80) * 4.5 * Math.PI, r = (0.5 * i) / 80; p.push([0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)]); }
  if (name === '波') for (let i = 0; i <= 60; i++) p.push([i / 60, 0.5 - 0.28 * Math.sin((i / 60) * 4 * Math.PI)]); return p;
}
function tplOf12(spin, own) { return SHAPES12.map((n) => ({ name: n, pts: dollarNorm(raw12(n), spin) })).concat(own.map((q, i) => ({ name: '自分 ' + (i + 1), pts: dollarNorm(q, spin) }))); }
function draw12(name, rough, tilt) {     // 合成の身ぶり：少し回り、のび、角がまるくなり、ゆっくりゆれる（乱数は呼ぶ側で用意）
  let p = resampleN(raw12(name), 90), a = tilt * randn(), s = 1 + 1.5 * rough * randn(), f = [randn(), randn(), randn(), randn()]; p = turnPts(p, a, [0.5, 0.5]).map((q, i) => [q[0] * s + rough * (f[0] * Math.sin(i / 9 + 2 * f[1]) + 0.25 * randn()), q[1] / s + rough * (f[2] * Math.sin(i / 8 + 2 * f[3]) + 0.25 * randn())]);
  for (let k = 0; k < 4; k++) p = p.map((q, i) => (i && i < 89 ? [(p[i - 1][0] + 2 * q[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * q[1] + p[i + 1][1]) / 4] : q)); return p;
}
function row12(i, spin, rough, n, seed, T) { let r = SHAPES12.map(() => 0); rngPush(1200 + seed * 20 + i); for (let k = 0; k < n; k++) r[SHAPES12.indexOf(dollarRank(draw12(SHAPES12[i], rough, 0.2), T, spin)[0].name)]++; rngPop(); return r; }
function table12(spin, rough, n, seed) { let T = tplOf12(spin, []); return SHAPES12.map((_, i) => row12(i, spin, rough, n, seed, T)); }
function remake12() { tpl12 = tplOf12(spin12, mine12); conf12 = []; base12 = tplOf12(spin12, []); }   // 表は、1 コマに 1 行ずつ計算する
function next12() { rngPush(12000 + seed12 * 50 + at12); let p = draw12(SHAPES12[at12], rough12, 0.25), k = 0.55 + 0.35 * rnd(), ox = 0.08 + (0.84 - k) * rnd(), oy = 0.06 + (0.86 - k) * rnd(); rngPop(); stroke12 = { want: SHAPES12[at12], p: p.map((q) => [ox + q[0] * k, oy + q[1] * k]), own: false }; ph12 = 0; rank12 = dollarRank(stroke12.p, tpl12, spin12); }

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; ph12 += dt; if (autoOn && ph12 > 5.4) { at12 = (at12 + 1) % SHAPES12.length; if (at12 === 0) { seed12++; spin12 = !spin12; remake12(); } next12(); }
  if (conf12.length < SHAPES12.length) conf12.push(row12(conf12.length, spin12, rough12, 10, 1, base12)); let x = 40, y = 90, w = width * 0.6, h = height - 138, bh = h * 0.52, bx = x + 22, bw = w - 44, by = y + 22, k = Math.min(bw, bh); box12 = [bx, by, bw, bh, k]; let P = (q) => [bx + bw / 2 + (q[0] - 0.5) * k, by + bh / 2 + (q[1] - 0.5) * k], own = stroke12.own, sh = own ? stroke12.p : stroke12.p.slice(0, Math.max(2, Math.floor((90 * ph12) / 1.5))), done = own ? !drag12 : ph12 > 1.5, best = rank12[0];
  milkBg(); hudTitle('一筆の身ぶり（$1 認識器）', '板をなぞる 自分で描く　T いまの線を手本に足す　← → 線の雑さ　Z 回転を消す／消さない　N 次の形　A 自動　R はじめから　S 画像を保存');
  boardBox(x, y, w, h, () => {
    noStroke(); fill(222, 240, 236, 30); stroke(222, 240, 236, 90); strokeWeight(1.5); rect(bx, by, bw, bh, 14); say(own ? '自分の線' : '合成の線：' + stroke12.want, bx + 16, by + 28, PALE, 15); if (done && best) { say(best.name, bx + bw - 18, by + 44, LEMON, 32, RIGHT); say('点数 ' + fmtN(best.sc, 2), bx + bw - 18, by + 68, PALE, 14, RIGHT); }
    strokeJoin(ROUND); stroke(...LEMON, 60); strokeWeight(18); polyline(sh.map(P)); stroke(...LEMON); strokeWeight(6); polyline(sh.map(P)); let a = P(sh[0]), b = P(sh[sh.length - 1]); noStroke(); fill(...COPPER); ellipse(a[0], a[1], 15, 15); if (!done) fingerAt(b[0], b[1], true, 1.2);
    // ---- 4 つの段階
    if (sh.length > 4 && pathLen(sh) > 0.02) { let q = resampleN(sh, DPTS), c = centerOf(q), r = spin12 ? turnPts(q, -Math.atan2(q[0][1] - c[1], q[0][0] - c[0]), c) : q, n = dollarNorm(sh, spin12), t = tpl12.find((v) => v.name === (best ? best.name : '丸')), cw = (w - 44) / 4, sy = by + bh + 34; let ext = (z) => { let xs = z.map((v) => v[0]), ys = z.map((v) => v[1]), m = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1e-6), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2; return z.map((v) => [(v[0] - cx) / m, (v[1] - cy) / m]); }, vis = done || own ? 4 : 1;
      [['① 64 点にそろえる', q], [spin12 ? '② 始点を右へ回す' : '② 回さない', r], ['③ 正方形にそろえる', n], ['④ 手本とくらべる', n]].forEach(([s, z], i) => { let cx = bx + cw * (i + 0.5), cy = sy + 58, sc = 74; say(s, cx, sy - 8, i < vis ? PALE : [110, 150, 150], 13, CENTER); noStroke(); fill(222, 240, 236, 24); rect(cx - cw / 2 + 6, sy, cw - 12, 116, 10); if (i >= vis) return; let D = (v) => [cx + v[0] * sc, cy + v[1] * sc], e = i < 2 ? ext(z) : z.map((v) => [v[0] / DBOX, v[1] / DBOX]); if (i === 3 && t) { stroke(244, 160, 108); strokeWeight(4); polyline(t.pts.map((v) => D([v[0] / DBOX, v[1] / DBOX]))); } noStroke(); fill(...LEMON); e.forEach((v) => { let p = D(v); ellipse(p[0], p[1], 4, 4); }); fill(...COPPER); let p0 = D(e[0]); ellipse(p0[0], p0[1], 10, 10); }); }
    let ty = by + bh + 176, n = tpl12.length, tw = Math.min(80, (w - 44) / n); if (ty + 60 < y + h) { say('手本', bx, ty - 2, PALE, 13); let raws = SHAPES12.map(raw12).concat(mine12); raws.forEach((z, i) => { let cx = bx + tw * (i + 0.5), cy = ty + 40, on = done && best && best.name === tpl12[i].name, xs = z.map((v) => v[0]), ys = z.map((v) => v[1]), m = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)), mx = (Math.max(...xs) + Math.min(...xs)) / 2, my = (Math.max(...ys) + Math.min(...ys)) / 2; glassKey(cx - tw / 2 + 3, ty + 8, tw - 6, 66, on ? 1 : 0, 8); stroke(...TEAL); strokeWeight(3); polyline(z.map((v) => [cx + ((v[0] - mx) / m) * tw * 0.5, cy + ((v[1] - my) / m) * Math.min(40, tw * 0.5)])); noStroke(); fill(...COPPER); ellipse(cx + ((z[0][0] - mx) / m) * tw * 0.5, cy + ((z[0][1] - my) / m) * Math.min(40, tw * 0.5), 6, 6); }); }
  });
  let rx = x + w + 46, rw = width - rx - 40; say('回転を' + (spin12 ? '消す（$1 のもとの形）' : '消さない（±45° だけ合わせる）'), rx, 114, COPPER, 17); say('点数 = 1 − へだたり ÷（対角線の半分）', rx, 138, DIMC, 13); rank12.slice(0, 6).forEach((q, i) => { let yy = 168 + i * 27; if (yy > 320) return; say(q.name, rx, yy, i ? INK : COPPER, 14.5); hbar(rx + 84, yy - 10, rw - 134, 11, done ? q.sc : 0, i ? TEAL : COPPER); say(done ? fmtN(q.sc, 2) : '…', rx + rw, yy, INK, 14, RIGHT); });
  let my = 356, c = Math.min((rw - 78) / 9, (height - my - 110) / 9, 32), tot = 0, good = 0; say('合成の線 ' + SHAPES12.length + ' 種 × 10 本：描いた形（行）→ 答え（列）', rx, my - 24, INK, 13.5); conf12.forEach((r, i) => { say(SHAPES12[i], rx, my + c * (i + 0.68), DIMC, 12.5); say(SHAPES12[i][0], rx + 74 + c * (i + 0.5), my - 5, DIMC, 12, CENTER); r.forEach((v, j) => { tot += v; if (i === j) good += v; noStroke(); fill(...mixCol(PANEL, i === j ? TEAL : COPPER, v / 10)); rect(rx + 74 + c * j, my + c * i, c - 2, c - 2, 4); if (v && c > 15) say(v, rx + 73 + c * (j + 0.5), my + c * (i + 0.68), v > 5 ? PANEL : INK, 12, CENTER); }); });
  let yy = my + 9 * c + 30; say('当たり ' + fmtN((good / Math.max(1, tot)) * 100, 0) + ' %　線の雑さ ' + fmtN(rough12, 2), rx, yy, INK, 15); if (yy + 34 < height - 24) say(spin12 ? 'V と く は、回すと同じ線になる' : '大きくかたむけた線には弱い', rx, yy + 25, DIMC, 13.5); autoBadge(); drawSelfTest();
}
function pt12() { let [bx, by, bw, bh, k] = box12; return [0.5 + (clampv(mouseX, bx, bx + bw) - bx - bw / 2) / k, 0.5 + (clampv(mouseY, by, by + bh) - by - bh / 2) / k]; }
function mousePressed() { if (!inBox(mouseX, mouseY, ...box12.slice(0, 4))) return false; autoOn = false; drag12 = true; stroke12 = { want: '', p: [pt12(), pt12()], own: true }; rank12 = []; return false; }
function mouseDragged() { if (drag12) { stroke12.p.push(pt12()); if (stroke12.p.length > 600) stroke12.p.splice(1, 1); } return false; }
function mouseReleased() { if (drag12) { drag12 = false; if (pathLen(stroke12.p) > 0.05) rank12 = dollarRank(stroke12.p, tpl12, spin12); else { next12(); } } return false; }
function keyPressed() {
  if (commonKey('dollar-gesture', restart12)) { if (autoOn && stroke12.own) next12(); return false; }
  if (key === 'z' || key === 'Z') spin12 = !spin12; else if (key === LEFT_ARROW) rough12 = Math.max(0, Math.round((rough12 - 0.01) * 100) / 100); else if (key === RIGHT_ARROW) rough12 = Math.min(0.2, Math.round((rough12 + 0.01) * 100) / 100); else if (key === 'n' || key === 'N') { at12 = (at12 + 1) % SHAPES12.length; next12(); autoOn = false; return false; } else if ((key === 't' || key === 'T') && stroke12 && pathLen(stroke12.p) > 0.05) { mine12.push(stroke12.p.map((q) => q.slice())); if (mine12.length > 3) mine12.shift(); } else return false;
  autoOn = false; remake12(); rank12 = dollarRank(stroke12.p, tpl12, spin12); return false;
}

// やってみよう
// 1. 板に「丸」を描こう。右まわりと左まわりで、点数はどうちがう？（手本は左まわり）
// 2. 「く」を描くと V になることがある。Z を押すと？ 代わりに、何が弱くなる？
// 3. 自分だけの形を描いて T。もう一度描いて、当たるか試そう。となりの人が描いても当たる？
// 4. ★ 「ロケットを飛ばす」「音を止める」を身ぶりにするなら、どんな形が、おぼえやすく、まぎらわしくない？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let T = tplOf12(true, []), U = tplOf12(false, []), one = (p, t, s) => dollarRank(p, t, s)[0]; check('手本そのものを描けば、点数はほぼ 1 で 1 番（V と く は、どちらかになる）', SHAPES12.every((n) => { let r = one(raw12(n), T, true); return r.sc > 0.99 && (r.name === n || 'Vく'.includes(n)); }));
  let far = SHAPES12.every((n) => { let p = raw12(n), a = dollarNorm(p, true), b = dollarNorm(turnPts(p, 2.1, [3, -1]).map((q) => [q[0] * 37 + 500, q[1] * 37 - 80]), true); return meanGap(a, b) < 1e-6 * DBOX; }); check('回す・大きさを変える・動かす、のどれをしても、そろえた 64 点は同じ', far);
  let slow = []; for (let i = 0; i <= 200; i++) { let u = (i / 200) ** 2, p = raw12('V'), v = u * 2, j = Math.min(1, Math.floor(v)); slow.push([p[j][0] + (p[j + 1][0] - p[j][0]) * (v - j), p[j][1] + (p[j + 1][1] - p[j][1]) * (v - j)]); } check('描く速さ（点の混みぐあい）を変えても、ほとんど同じ', one(slow, U, false).name === 'V' && one(slow, U, false).sc > 0.98);
  let v = dollarRank(raw12('く'), T, true), z = dollarRank(raw12('く'), U, false); check('回転を消すと、V と く の点数の差は 0.01 より小さい。消さなければ、はっきり分かれる', Math.abs(v.find((q) => q.name === 'V').sc - v.find((q) => q.name === 'く').sc) < 0.01 && z[0].name === 'く' && z[0].sc - z.find((q) => q.name === 'V').sc > 0.1);
  let rev = raw12('チェック').reverse(), rs = dollarRank(rev, T, true).find((q) => q.name === 'チェック').sc; check('描く向きを逆にすると、同じ見た目でも、点数が下がる（向きは無視しない）', rs < 0.95); let m = table12(false, 0.04, 6, 7), g = m.reduce((s, r, i) => s + r[i], 0); check('少し雑な合成の線（54 本）でも、9 割以上当たる（回転を消さないとき）', g >= 49 && m.every((r) => sumOf(r) === 6));
  let a = dollarNorm(raw12('星'), true); check('そろえた線は 64 点で、大きさ 250 の正方形、重心は 0', a.length === 64 && near(Math.max(...a.map((q) => q[0])) - Math.min(...a.map((q) => q[0])), 250, 1e-6) && near(centerOf(a)[0], 0, 1e-9) && near(centerOf(a)[1], 0, 1e-9)); reportSelfTest();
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
// ---- 線の道具：長さ・等しい間隔の点・重心
function pathLen(p) { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; }
function resampleN(p, n) {               // 折れ線を、道のりが等しい n 点に置きかえる（描いた速さは消える）
  let tot = pathLen(p), out = [p[0].slice(0, 2)], acc = 0, j = 1; if (tot <= 0) { while (out.length < n) out.push(p[0].slice(0, 2)); return out; }
  for (let i = 1; i < n - 1; i++) { let goal = (tot * i) / (n - 1), d; while (j < p.length - 1 && acc + (d = Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1])) < goal) { acc += d; j++; } d = Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]); let u = d > 0 ? clampv((goal - acc) / d, 0, 1) : 0; out.push([p[j - 1][0] + (p[j][0] - p[j - 1][0]) * u, p[j - 1][1] + (p[j][1] - p[j - 1][1]) * u]); }
  out.push(p[p.length - 1].slice(0, 2)); return out;
}
function centerOf(p) { return [meanOf(p.map((q) => q[0])), meanOf(p.map((q) => q[1]))]; }
function turnPts(p, a, c) { let cs = Math.cos(a), sn = Math.sin(a); return p.map((q) => [c[0] + (q[0] - c[0]) * cs - (q[1] - c[1]) * sn, c[1] + (q[0] - c[0]) * sn + (q[1] - c[1]) * cs]); }   // 点 c のまわりに a だけ回す
function meanGap(p, q) { let s = 0; for (let i = 0; i < p.length; i++) s += Math.hypot(p[i][0] - q[i][0], p[i][1] - q[i][1]); return s / p.length; }   // 同じ番号の点どうしの、へだたりの平均
// ---- $1 認識器：点をそろえる → 回す → 大きさをそろえる → 比べる
const DBOX = 250, DPTS = 64;
function dollarNorm(p, spin) {           // spin = true なら、重心から見た始点の向きが 0 になるように回す
  let q = resampleN(p, DPTS), c = centerOf(q); if (spin) q = turnPts(q, -Math.atan2(q[0][1] - c[1], q[0][0] - c[0]), c);
  let xs = q.map((v) => v[0]), ys = q.map((v) => v[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys), m = Math.max(w, h, 1e-9); w = Math.max(w, m * 0.02); h = Math.max(h, m * 0.02); q = q.map((v) => [(v[0] * DBOX) / w, (v[1] * DBOX) / h]); c = centerOf(q); return q.map((v) => [v[0] - c[0], v[1] - c[1]]);
}
function dollarDist(p, t) {              // いちばん合う角度（±45°、2° まで）を黄金分割でさがしたときの、へだたり
  let g = (Math.sqrt(5) - 1) / 2, a = -Math.PI / 4, b = Math.PI / 4, f = (r) => meanGap(turnPts(p, r, [0, 0]), t), x1 = g * a + (1 - g) * b, x2 = (1 - g) * a + g * b, f1 = f(x1), f2 = f(x2);
  while (Math.abs(b - a) > Math.PI / 90) { if (f1 < f2) { b = x2; x2 = x1; f2 = f1; x1 = g * a + (1 - g) * b; f1 = f(x1); } else { a = x1; x1 = x2; f1 = f2; x2 = (1 - g) * a + g * b; f2 = f(x2); } } return Math.min(f1, f2);
}
function dollarRank(p, tpl, spin) {      // tpl = [{ name, pts: そろえた点 }] → 点数の高い順
  let q = dollarNorm(p, spin); return tpl.map((t) => ({ name: t.name, sc: 1 - dollarDist(q, t.pts) / (0.5 * Math.sqrt(2) * DBOX) })).sort((a, b) => b.sc - a.sc);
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
