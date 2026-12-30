// ============================================
// 09 なぞって書く ─ キーを 1 つずつ押さずに、文字を順にひと筆でつなぐ。ことばごとに、線の形がちがう。
// 見分け方：線を 48 点にそろえ、ことばの「手本の線」とくらべる。形（場所と大きさを無視）と、場所（そのままの位置）の 2 つを見る。
// 形が似たことば、まったく同じことば（obasan と obaasan のように、同じキーが続くもの）もある。線も合成で、係数はこの教材で決めた。
// 1〜3 くらべ方　← → ことば　↑ ↓ なぞり方の雑さ　Z 似たことばの手本　キーの上をなぞる 自分で　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（電子部品とガラス：深い青緑の基板、銅の線、乳白のガラス、レモン色の信号）
const MILK = [226, 237, 234], PALE = [222, 240, 236];                    // 背景（乳白のガラス）、暗い所の文字
const INK = [14, 50, 58], BOARD = [10, 56, 62];                          // 文字、基板
const TEAL = [16, 108, 114], COPPER = [184, 92, 44], LEMON = [240, 214, 66], PLUM = [126, 82, 140], SKYB = [56, 122, 178], OKC = [16, 116, 78], BADC = [192, 40, 46];
const DIMC = [76, 100, 104], PANEL = [247, 252, 250], LINEC = [184, 207, 203];

const PTS09 = 48, WAY09 = ['形だけ', '場所だけ', '形と場所'];
const SOFT09 = [0.09, 0.5];              // ★ 形・場所の、ずれのゆるし方（小さいほどきびしい）
let way09 = 2, at09 = 0, rough09 = 0.35, tpl09 = [], stroke09 = null, clock09 = 0, ph09 = 0, rank09 = [], acc09 = null, key09 = '', kr09 = '', twin09 = false, geo09 = null, drag09 = false, seed09 = 1;

function setup() { createCanvas(windowWidth, windowHeight); tpl09 = makeTpl09(VOC.map((v) => v[0])); selfTest(); restart09(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart09() { way09 = 2; at09 = 0; rough09 = 0.35; twin09 = false; clock09 = 0; drag09 = false; seed09 = 1; start09(); }
function route09(w) { let p = []; for (let c of w) { let q = QPOS[c]; if (!p.length || p[p.length - 1][0] !== q[0] || p[p.length - 1][1] !== q[1]) p.push(q); } return p; }   // キーの中心をつなぐ。同じキーが続いたら 1 つにまとめる
function shape09(p) { let c = centerOf(p), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), m = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1e-6); return p.map((q) => [(q[0] - c[0]) / m, (q[1] - c[1]) / m]); }   // 場所と大きさを消す
function makeTpl09(ws) { return ws.map((w) => { let r = resampleN(route09(w), PTS09); return { w, r, s: shape09(r) }; }); }
function rate09(p, tpl, way) { let r = resampleN(p, PTS09), s = shape09(r); return tpl.map((t) => { let a = meanGap(s, t.s), b = meanGap(r, t.r); return { w: t.w, a, b, cost: (way !== 1 ? a / SOFT09[0] : 0) + (way !== 0 ? b / SOFT09[1] : 0) }; }).sort((q, z) => q.cost - z.cost); }
function pen09(w, rough) {               // 合成のなぞり：キーの中心から少しずれ、全体もずれ、角がまるくなる（乱数は呼ぶ側で用意）
  let off = [0.4 * rough * randn(), 0.4 * rough * randn()], k = route09(w).map((q) => [q[0] + off[0] + 0.7 * rough * randn(), q[1] + off[1] + 0.7 * rough * randn()]), p = resampleN(k, 90), n = Math.round(1 + 6 * rough); for (let t = 0; t < n; t++) p = p.map((q, i) => (i && i < p.length - 1 ? [(p[i - 1][0] + 2 * q[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * q[1] + p[i + 1][1]) / 4] : q)); return p;
}
function trial09(seed, n, rough, way, tpl) { rngPush(910 + seed); let top = 0, top3 = 0; for (let i = 0; i < n; i++) { let w = VOC[rndInt(VOC.length)][0], r = rate09(pen09(w, rough), tpl, way); if (same09(r[0].w, w)) top++; if (r.slice(0, 3).some((q) => same09(q.w, w))) top3++; } rngPop(); return [top / n, top3 / n]; }
function more09(k) {                     // 120 本を、1 コマに k 本ずつ（画面を止めないため）
  while (k-- > 0 && acc09.n < 120) { rngPush(91000 + acc09.n * 17); let w = VOC[rndInt(VOC.length)][0], p = pen09(w, rough09); rngPop(); let z = rate09(p, tpl09, 2); [0, 1, 2].forEach((m) => { let c = z.map((q) => [(m !== 1 ? q.a / SOFT09[0] : 0) + (m !== 0 ? q.b / SOFT09[1] : 0), q.w]).sort((a, b) => a[0] - b[0]); if (same09(c[0][1], w)) acc09.top[m]++; if (c.slice(0, 3).some((q) => same09(q[1], w))) acc09.top3[m]++; }); acc09.n++; }
}
function same09(a, b) { return a === b || route09(a).join() === route09(b).join(); }        // 手本の線がまったく同じことばは、区別できないので同じあつかい
const twins09 = {};
function near09(w) { if (twins09[w]) return twins09[w]; let t = tpl09.find((q) => q.w === w), b = null; for (let q of tpl09) { if (q.w === w) continue; let d = meanGap(q.s, t.s); if (!b || d < b.d) b = { w: q.w, d }; } return (twins09[w] = b); }
function start09() { rngPush(9900 + seed09 * 100 + at09); stroke09 = { w: VOC[at09][0], p: pen09(VOC[at09][0], rough09), own: false }; rngPop(); ph09 = 0; rank09 = []; }

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; clock09 += dt; ph09 += dt; let dur = 1.6; if (autoOn && ph09 > dur + 2.4) { at09 = (at09 + 7) % VOC.length; seed09++; start09(); }
  let shown = stroke09.own ? stroke09.p : stroke09.p.slice(0, Math.max(2, Math.floor(90 * clampv(ph09 / dur, 0, 1)))); let kr = [shown.length, way09, seed09, at09, rough09, stroke09.own].join(); if (kr !== kr09 && shown.length > 4 && pathLen(shown) > 0.2) { kr09 = kr; rank09 = rate09(shown, tpl09, way09); } if (key09 !== rough09) { key09 = rough09; acc09 = { n: 0, top: [0, 0, 0], top3: [0, 0, 0] }; } if (acc09.n < 120) more09(4);
  let x = 40, y = 90, w = width * 0.6, h = height - 138, u = Math.min((w - 40) / 10, (h * 0.56) / 3), kx = x + (w - 10 * u) / 2, ky = y + h - 3 * u - 26; geo09 = { u, kx, ky }; let K = (q) => [kx + q[0] * u, ky + q[1] * u], done = stroke09.own ? !drag09 : ph09 > dur, best = rank09[0];
  milkBg(); hudTitle('なぞって書く', '1〜3 くらべ方　← → ことば　↑ ↓ なぞり方の雑さ　Z 似たことばの手本　キーの上をなぞる 自分で　A 自動　R はじめから　S 画像を保存');
  boardBox(x, y, w, h, () => {
    say(stroke09.own ? '自分の線' : 'したいこと：' + stroke09.w, x + 28, y + 40, PALE, 17); say(best && shown.length > 4 ? best.w : '…', x + 28, y + 88, done && best && !stroke09.own && !same09(best.w, stroke09.w) ? [250, 150, 100] : LEMON, 36);
    rank09.slice(0, 5).forEach((q, i) => { let cw = (w - 56) / 5, bx = x + 28 + i * cw, by = y + 110; glassKey(bx, by, cw - 10, 74, i ? 0 : 0.9, 10); say(q.w, bx + cw / 2 - 5, by + 20, INK, 14, CENTER); let t = tpl09.find((z) => z.w === q.w), sc = 30; stroke(...TEAL); strokeWeight(2.5); polyline(t.s.map((p) => [bx + cw / 2 - 5 + p[0] * sc * 1.6, by + 47 + p[1] * sc])); let p0 = t.s[0]; noStroke(); fill(...COPPER); ellipse(bx + cw / 2 - 5 + p0[0] * sc * 1.6, by + 47 + p0[1] * sc, 6, 6); });
    let lit = {}; if (!stroke09.own) for (let c of stroke09.w) lit[c] = 0.35; let tip = shown[shown.length - 1]; lit[nearKey(tip)] = 1; drawKeys(kx, ky, u, lit);
    let ref = stroke09.own ? best && best.w : stroke09.w, tw = ref ? near09(ref) : null; if (twin09 && tw) { stroke(...PLUM, 220); strokeWeight(4); drawingContext.setLineDash([8, 7]); polyline(tpl09.find((q) => q.w === tw.w).r.map(K)); drawingContext.setLineDash([]); } if (ref && done) { stroke(...TEAL, 200); strokeWeight(4); drawingContext.setLineDash([3, 7]); polyline(tpl09.find((q) => q.w === ref).r.map(K)); drawingContext.setLineDash([]); }
    strokeJoin(ROUND); stroke(...COPPER, 90); strokeWeight(16); polyline(shown.map(K)); stroke(...COPPER); strokeWeight(6); polyline(shown.map(K)); let a = K(shown[0]), b = K(tip); noStroke(); fill(255, 255, 255); ellipse(a[0], a[1], 12, 12); fingerAt(b[0], b[1], !done, 1.1);
  });
  let rx = x + w + 46, rw = width - rx - 40; say('くらべ方と、当たる割合（合成の線 120 本）', rx, 114, INK, 14.5); WAY09.forEach((s, i) => { let yy = 144 + i * 44; if (i === way09) { noStroke(); fill(...LEMON, 150); rect(rx - 8, yy - 19, rw + 16, 40, 7); } say(i + 1 + '  ' + s, rx, yy, INK, 15); say('1 番 ' + fmtN((acc09.top[i] / acc09.n) * 100, 0) + ' %　3 番まで ' + fmtN((acc09.top3[i] / acc09.n) * 100, 0) + ' %', rx + rw, yy, INK, 14, RIGHT); hbar(rx, yy + 8, rw, 8, acc09.top[i] / acc09.n, [SKYB, PLUM, COPPER][i]); }); say('なぞり方の雑さ ' + fmtN(rough09, 2), rx, 288, DIMC, 14);
  let yy = 322; say('手本の線がよく似たことば（形）', rx, yy, INK, 14.5); let ref = stroke09.own ? best && best.w : stroke09.w; if (ref) { let a = tpl09.find((q) => q.w === ref), t = near09(ref), b = tpl09.find((q) => q.w === t.w), cx = rx + rw / 2, cy = yy + 82, sc = Math.min(rw * 0.5, 120); panelBox(rx, yy + 14, rw, 140, 12); let D = (s, dx) => s.map((p) => [cx + dx + p[0] * sc, cy + p[1] * sc]); stroke(...TEAL); strokeWeight(4); polyline(D(a.s, 0)); stroke(...PLUM); strokeWeight(4); drawingContext.setLineDash([7, 6]); polyline(D(b.s, 0)); drawingContext.setLineDash([]); say(ref, rx + 14, yy + 38, TEAL, 16); say(t.w, rx + rw - 14, yy + 38, PLUM, 16, RIGHT); say('へだたり ' + fmtN(t.d, 3) + (t.d < 1e-9 ? '：線だけでは区別できない' : ''), rx + 14, yy + 146, DIMC, 13); }
  yy += 186; let q0 = rank09.slice(0, 5), mx = q0.length ? q0[4].cost + 1e-9 : 1; say('ずれの合計（小さいほど似ている）', rx, yy, INK, 14); q0.forEach((q, i) => { let z = yy + 24 + i * 22; if (z > height - 40) return; say(q.w, rx, z, INK, 13.5); noStroke(); fill(...SKYB); let k = (rw - 90) / Math.max(mx, 1); let p1 = way09 !== 1 ? (q.a / SOFT09[0]) * k : 0, p2 = way09 !== 0 ? (q.b / SOFT09[1]) * k : 0; rect(rx + 84, z - 11, p1, 12, 3); fill(...PLUM); rect(rx + 84 + p1, z - 11, p2, 12, 3); });
  if (yy + 162 < height - 30) { say('■ 形', rx, yy + 146, SKYB, 13); say('■ 場所', rx + 52, yy + 146, PLUM, 13); } autoBadge(); drawSelfTest();
}
function pt09() { return [clampv((mouseX - geo09.kx) / geo09.u, 0, 10), clampv((mouseY - geo09.ky) / geo09.u, 0, 3)]; }
function mousePressed() { if (!geo09 || !inBox(mouseX, mouseY, geo09.kx, geo09.ky, 10 * geo09.u, 3 * geo09.u)) return false; autoOn = false; drag09 = true; stroke09 = { w: '', p: [pt09(), pt09()], own: true }; rank09 = []; return false; }
function mouseDragged() { if (drag09) { stroke09.p.push(pt09()); if (stroke09.p.length > 700) stroke09.p.splice(1, 1); } return false; }
function mouseReleased() { drag09 = false; return false; }
function keyPressed() {
  if (commonKey('shape-writing', restart09)) { if (autoOn && stroke09.own) start09(); return false; }
  if (key >= '1' && key <= '3') way09 = +key - 1; else if (key === LEFT_ARROW || key === RIGHT_ARROW) { at09 = (at09 + (key === LEFT_ARROW ? VOC.length - 1 : 1)) % VOC.length; start09(); } else if (key === UP_ARROW || key === DOWN_ARROW) { rough09 = clampv(Math.round((rough09 + (key === UP_ARROW ? 0.05 : -0.05)) * 100) / 100, 0, 1); start09(); } else if (key === 'z' || key === 'Z') twin09 = !twin09; else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. キーの上を s → a → k → u → r → a となぞろう。キーを少し外れても読みとれる？ 書いている途中の候補の変わり方も見よう
// 2. 1（形だけ）にして、キーボードの左上に小さく「sakura」の形を書こう。それでも当たる？ 2 では？
// 3. ← → で、似たことばの組をさがそう。「obasan」と「obaasan」が区別できないのはなぜ？ どう助ける？
// 4. ★ SOFT09 の数を変えて、↑ で雑にしたときの当たる割合を上げられるだろうか

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let tp = tpl09.length ? tpl09 : makeTpl09(VOC.map((v) => v[0])), ok = tp.every((t) => { let r = rate09(route09(t.w), tp, 2); return same09(r[0].w, t.w) && near(r[0].cost, 0, 1e-9); }); check('手本どおりの線なら、どのことばも、ずれ 0 で 1 番になる', ok);
  rngPush(4); let p = pen09('sakura', 0.3), q = pen09('densha', 0.3); rngPop(); let sh = (z) => shape09(resampleN(z, PTS09)), mv = p.map((v) => [v[0] * 0.4 + 3, v[1] * 0.4 - 2]); check('形のくらべ方は、線の場所と大きさを変えても同じ', meanGap(sh(p), sh(mv)) < 1e-9 && meanGap(sh(p), sh(q)) > 0.05); let a = rate09(mv, tp, 0), b = rate09(p, tp, 0); check('だから「形だけ」の順番は、小さく書いても、よそに書いても変わらない', a[0].w === b[0].w && near(a[3].cost, b[3].cost, 1e-6)); check('「場所だけ」は、よそに書くと、ずれが大きくなる', rate09(mv, tp, 1)[0].cost > 2 * rate09(p, tp, 1)[0].cost);
  check('obasan と obaasan は、手本の線がまったく同じ', meanGap(tp.find((t) => t.w === 'obasan').r, tp.find((t) => t.w === 'obaasan').r) === 0); let r = resampleN([[0, 0], [3, 0], [3, 4]], 15), g = []; for (let i = 1; i < 15; i++) g.push(Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1])); check('点のそろえ方：直線の上では、となりとの間が等しい（7 ÷ 14 = 0.5）', g.filter((v) => near(v, 0.5, 1e-9)).length >= 13 && near(pathLen([[0, 0], [3, 0], [3, 4]]), 7, 1e-12));
  let t = [0, 1, 2].map((m) => trial09(5, 90, 0.35, m, tp)[0]), hard = trial09(5, 90, 0.9, 2, tp)[0]; check('両方を見ると、形だけ・場所だけの悪いほうより当たり、雑になぞると、当たりにくい', t[2] > Math.min(t[0], t[1]) + 0.02 && t[2] > 0.8 && hard < t[2] - 0.05); reportSelfTest();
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
// ---- キーボードの配列（1 = キー 1 つの幅）
const QROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'], QOFF = [0, 0.5, 1.5];
const QPOS = {}; QROWS.forEach((r, j) => r.split('').forEach((c, i) => (QPOS[c] = [i + 0.5 + QOFF[j], j + 0.5])));
const QCH = QROWS.join('').split('');
function nearKey(p) { let b = 'q', d = 1e9; for (let c of QCH) { let e = Math.hypot(p[0] - QPOS[c][0], p[1] - QPOS[c][1]); if (e < d) { d = e; b = c; } } return b; }   // いちばん近いキー
function drawKeys(x, y, u, lit) {        // u = キーの幅（画素）、lit = { 文字: 光り方 }
  for (let c of QCH) { let q = QPOS[c]; glassKey(x + (q[0] - 0.5) * u + 3, y + (q[1] - 0.5) * u + 3, u - 6, u - 6, (lit && lit[c]) || 0, 8); say(c, x + q[0] * u, y + q[1] * u + u * 0.13, INK, u * 0.38, CENTER); }
}
// ---- ことばの表：[ローマ字, 出やすさ]（出やすさは、この教材で決めた数）
const VOC = [['sakura', 9], ['sakana', 8], ['sakaya', 1], ['asahi', 5], ['ashita', 9], ['neko', 9], ['niku', 6], ['nori', 3], ['kumo', 5], ['kuma', 5], ['kame', 4], ['kasa', 6], ['kaze', 7], ['mizu', 9], ['mise', 8], ['mono', 6], ['yama', 8], ['yume', 7], ['yuki', 6], ['uta', 6], ['ume', 3], ['umi', 8], ['inu', 9], ['ie', 7], ['tori', 6], ['tera', 3], ['tegami', 5], ['denwa', 6], ['densha', 8], ['hana', 9], ['hashi', 6], ['hoshi', 7], ['michi', 7], ['machi', 8], ['matsu', 4], ['natsu', 6], ['fuyu', 5], ['haru', 7], ['aki', 5], ['obasan', 4], ['obaasan', 4], ['gohan', 9], ['pan', 6], ['ringo', 6], ['mikan', 4], ['kokoro', 6], ['hikari', 5], ['midori', 5], ['garasu', 2], ['oto', 6]];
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
