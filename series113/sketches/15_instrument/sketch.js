// ============================================
// 15 入力で楽器を作る ─ このシリーズの部品をつなぐ：なめらかさ（1€ フィルタ）・速さ・見つめる時間（注視のかわりに、とどまる）・一筆の身ぶり（$1）→ 音と光。
// 「どの動きを、どの音に」を決めるのは、対応の表。1 つずつ（一対一）・たくさんから 1 つ（多対一）・たくさんからたくさん（多対多）で、同じ手が別の楽器になる。
// 音 = 0.5 + 0.5 × Σ 重み × (2 × 動き − 1) ÷ max(1, Σ|重み|)。だから、どんな表でも 0〜1 をはみ出さない。
// マウス 動かす・とどまる　押してなぞる 身ぶり　1〜3 表　← → ます目　↑ ↓ 重み　Q 音 入／切（クリックでも入る）　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（電子部品とガラス：深い青緑の基板、銅の線、乳白のガラス、レモン色の信号）
const MILK = [226, 237, 234], PALE = [222, 240, 236];                    // 背景（乳白のガラス）、暗い所の文字
const INK = [14, 50, 58], BOARD = [10, 56, 62];                          // 文字、基板
const TEAL = [16, 108, 114], COPPER = [184, 92, 44], LEMON = [240, 214, 66], PLUM = [126, 82, 140], SKYB = [56, 122, 178], OKC = [16, 116, 78], BADC = [192, 40, 46];
const DIMC = [76, 100, 104], PANEL = [247, 252, 250], LINEC = [184, 207, 203];

const INS15 = ['横', '縦', '速さ', 'まがり', 'とどまる'], OUTS15 = ['音の高さ', '音の明るさ', '音の大きさ', 'ゆれ', '光の色', '光の広がり'];
const MAPS15 = [                         // ★ 対応の表（行 = 音と光、列 = 手の動き。−1〜1）
  ['一対一', [[1, 0, 0, 0, 0], [0, 1, 0, 0, 0], [0, 0, 1, 0, 0], [0, 0, 0, 1, 0], [1, 0, 0, 0, 0], [0, 0, 0, 0, 1]]],
  ['多対一', [[0.7, 0.3, 0, 0, 0], [0, 0.5, 0.5, 0, 0], [0, 0.3, 0.4, 0, 0.5], [0, 0, 0, 0.5, 0.5], [0.6, 0, 0.4, 0, 0], [0, 0, 0.4, 0.4, 0.4]]],
  ['多対多', [[0.8, 0.2, 0, -0.2, 0], [-0.3, 0.6, 0.4, 0.2, 0], [0.2, 0.2, 0.6, 0, 0.5], [0, -0.3, 0.2, 0.7, 0.4], [0.5, -0.4, 0.3, 0, 0.3], [0.2, 0, 0.5, 0.3, 0.8]]]];
const SCALE15 = { 丸: [0, 2, 4, 7, 9], V: [0, 3, 5, 7, 10], 三角: [0, 2, 3, 7, 8], 波: [0, 2, 5, 7, 10] };   // ★ 身ぶりで変わる音の並び（1 オクターブを 12 に分けた番号）
let map15 = 0, mat15, cell15 = [0, 0], scale15 = '丸', in15 = [0.5, 0.5, 0, 0, 0], out15 = [0.5, 0.5, 0.5, 0.5, 0.5, 0.5], raw15 = [0.5, 0.5], flt15, pos15 = [0.5, 0.5], dir15 = 0, stay15 = 0, spot15 = [0.5, 0.5], tr15 = [], tm15 = 0, acc15 = 0, ges15 = null, gstroke15 = null, msg15 = 0, tplB15 = [], rings15 = [], box15 = [0, 0, 1, 1];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); tplB15 = tpl15(); restart15(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart15() { map15 = 0; mat15 = MAPS15[0][1].map((r) => r.slice()); cell15 = [0, 0]; scale15 = '丸'; tm15 = 0; acc15 = 0; tr15 = []; rings15 = []; ges15 = null; gstroke15 = null; stay15 = 0; in15 = [0.5, 0.5, 0, 0, 0]; flt15 = [euroNew(), euroNew()]; pos15 = [0.5, 0.5]; spot15 = [0.5, 0.5]; }
function mix15(m, f) { return m.map((r) => { let s = 0, a = 0; r.forEach((v, j) => { s += v * (2 * clampv(f[j], 0, 1) - 1); a += Math.abs(v); }); return 0.5 + (0.5 * s) / Math.max(1, a); }); }   // 対応の表 × 手の動き → 音と光（0〜1）
function rawG15(n) { let p = []; if (n === 'V') return [[0, 0], [0.5, 1], [1, 0]]; if (n === '三角') return [[0.5, 0], [0, 1], [1, 1], [0.5, 0]]; for (let i = 0; i <= 48; i++) { let u = i / 48, a = -Math.PI / 2 - u * 2 * Math.PI; p.push(n === '丸' ? [0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)] : [u, 0.5 - 0.28 * Math.sin(u * 4 * Math.PI)]); } return p; }
function tpl15() { let t = []; for (let n in SCALE15) { t.push({ name: n, pts: dollarNorm(rawG15(n), false) }); if (n !== 'V') t.push({ name: n, pts: dollarNorm(rawG15(n).reverse(), false) }); } return t; }   // 逆まわりの手本も足しておく（回転は消さない）
function pitch15(v, sc) { let n = Math.round(clampv(v, 0, 1) * 12), o = Math.floor(n / 5); return 196 * Math.pow(2, o + SCALE15[sc][n % 5] / 12); }   // 0〜1 → 音の並びの中の高さ（ヘルツ）
function auto15(t) {                     // 合成の手：24 秒でひと回り。ただよう → 身ぶり → とどまる
  let c = t % 24, k = Math.floor(c / 6), u = c % 6, base = (q) => [0.5 + 0.34 * Math.sin(0.9 * q) + 0.09 * Math.sin(2.9 * q), 0.5 + 0.28 * Math.sin(1.3 * q + 1) + 0.1 * Math.sin(3.7 * q)]; if (u < 3) return { p: base(k * 6 + u), g: null }; let n = ['V', '波', '三角', '丸'][k], G = rawG15(n), s = [0.32, 0.27]; if (u < 4.6) { let r = resampleN(G, 60), v = smooth01((u - 3) / 1.6) * 59, i = Math.min(58, Math.floor(v)), f = v - i, q = [r[i][0] + (r[i + 1][0] - r[i][0]) * f, r[i][1] + (r[i + 1][1] - r[i][1]) * f]; return { p: [s[0] + q[0] * 0.36, s[1] + q[1] * 0.46], g: u > 3.02 ? n : null }; } let e = G[G.length - 1]; return { p: [s[0] + e[0] * 0.36, s[1] + e[1] * 0.46], g: null };
}
function step15(p, te) {                 // 1/120 秒ごと：なめらかにして、5 つの動きをはかる
  let q = [euroNext(flt15[0], p[0], te, 1.5, 6), euroNext(flt15[1], p[1], te, 1.5, 6)], d = [q[0] - pos15[0], q[1] - pos15[1]], v = Math.hypot(d[0], d[1]) / te, a = v > 0.05 ? Math.atan2(d[1], d[0]) : dir15, w = Math.abs(Math.atan2(Math.sin(a - dir15), Math.cos(a - dir15))) / te; dir15 = a; pos15 = q; let k = (tau) => 1 - Math.exp(-te / tau); if (Math.hypot(q[0] - spot15[0], q[1] - spot15[1]) > 0.035) { spot15 = q.slice(); stay15 = 0; } else stay15 += te;
  in15[0] = clampv(q[0], 0, 1); in15[1] = clampv(1 - q[1], 0, 1); in15[2] += (clampv(v / 1.6, 0, 1) - in15[2]) * k(0.12); in15[3] += (clampv(w / 9, 0, 1) - in15[3]) * k(0.25); in15[4] += (clampv((stay15 - 0.35) / 1.2, 0, 1) - in15[4]) * k(0.1);
}
function finish15(p) { if (p.length < 5 || pathLen(p) < 0.25) return; let r = dollarRank(p, tplB15, false)[0]; if (r.sc < 0.72) { ges15 = { name: '？', sc: r.sc, at: tm15 }; return; } scale15 = r.name; ges15 = { name: r.name, sc: r.sc, at: tm15 }; rings15.push([tm15, pos15.slice()]); }

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; tm15 += dt; acc15 += dt; let x = 40, y = 90, w = width * 0.6, h = height - 138, py = y + h * 0.7; box15 = [x, y, w, h * 0.7]; if (autoOn) map15 !== Math.floor(tm15 / 24) % 3 && set15(Math.floor(tm15 / 24) % 3);
  while (acc15 >= 1 / 120) { acc15 -= 1 / 120; let p; if (autoOn) { let q = auto15(tm15 - acc15); p = q.p; if (q.g) { if (!gstroke15) gstroke15 = []; gstroke15.push(p.slice()); } else if (gstroke15) { finish15(gstroke15); gstroke15 = null; } } else p = [clampv((mouseX - x) / w, 0, 1), clampv((mouseY - y) / (h * 0.7), 0, 1)]; raw15 = p; step15(p, 1 / 120); }
  let t = mix15(mat15, in15), kk = 1 - Math.exp(-dt / 0.06); out15 = out15.map((v, i) => v + (t[i] - v) * kk); tr15.push([pos15[0], pos15[1], out15[4], out15[2]]); if (tr15.length > 160) tr15.shift(); let col = tint15(out15[4]), f0 = pitch15(out15[0], scale15);
  if (audioCtx && soundOn) { let vib = 1 + 0.012 * out15[3] * Math.sin(2 * Math.PI * 5.5 * tm15), b = out15[1], ps = [1, 2, 3, 4, 5].map((n) => [f0 * n * vib, Math.pow(0.12 + 0.6 * b, n - 1)]); if (in15[4] > 0.5) ps.push([f0 * 1.5 * vib, 0.5 * in15[4]]); setBank(ps, 0.12 + 0.4 * out15[2]); }
  milkBg(); hudTitle('入力で楽器を作る', 'マウス 動かす・とどまる　押してなぞる 身ぶり　1〜3 表　← → ます目　↑ ↓ 重み　Q 音 入／切　A 自動　R はじめから　S 画像を保存');
  boardBox(x, y, w, h, () => {
    let P = (q) => [x + q[0] * w, y + q[1] * h * 0.7]; for (let i = 0; i <= 12; i++) { let lx = x + 24 + (i * (w - 48)) / 12, on = Math.round(clampv(out15[0], 0, 1) * 12) === i; if (on) softDot(lx, y + h * 0.35, 90, col, 0.35 + 0.4 * out15[2]); stroke(...(on ? col : [120, 176, 176]), on ? 255 : 70); strokeWeight(on ? 4 : 2); let bend = on ? 7 * out15[2] * Math.sin(tm15 * 38) : 0, pts = []; for (let k = 0; k <= 20; k++) pts.push([lx + bend * Math.sin((k / 20) * Math.PI), y + 24 + (k / 20) * (h * 0.7 - 48)]); polyline(pts); }
    let c = P(pos15), sp = 50 + 210 * out15[5]; softDot(c[0], c[1], sp, col, 0.85); for (let i = 1; i < tr15.length; i++) { let a = P(tr15[i - 1]), b = P(tr15[i]); stroke(...tint15(tr15[i][2]), (200 * i) / tr15.length); strokeWeight(2 + (9 * tr15[i][3] * i) / tr15.length); line(a[0], a[1], b[0], b[1]); }
    rings15 = rings15.filter((r) => tm15 - r[0] < 1.6); rings15.forEach((r) => { let u = (tm15 - r[0]) / 1.6, q = P(r[1]); noFill(); stroke(...LEMON, 255 * (1 - u)); strokeWeight(4); ellipse(q[0], q[1], 60 + 420 * u, 60 + 420 * u); }); if (gstroke15 && gstroke15.length > 1) { stroke(255, 255, 255, 230); strokeWeight(4); drawingContext.setLineDash([9, 7]); polyline(gstroke15.map(P)); drawingContext.setLineDash([]); }
    if (in15[4] > 0.02) { noFill(); stroke(...LEMON); strokeWeight(6); arc(c[0], c[1], 58, 58, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * Math.min(0.9999, in15[4])); } fingerAt(c[0], c[1], !!gstroke15, 1); say((autoOn ? '合成の手' : 'あなたの手') + (gstroke15 ? '：身ぶりを描いている' : in15[4] > 0.3 ? '：とどまっている' : ''), x + 22, y + 30, PALE, 14); if (ges15 && tm15 - ges15.at < 2.4) say(ges15.name === '？' ? '身ぶり：わからない' : '身ぶり「' + ges15.name + '」→ 音の並びを変えた', x + w - 22, y + 30, LEMON, 16, RIGHT);
    // ---- 下：動き（左）→ 音と光（右）を結ぶ線。太さ = 重み
    noStroke(); fill(4, 26, 32, 170); rect(x, py, w, h * 0.3); let ih = (h * 0.3 - 26) / 5, oh = (h * 0.3 - 26) / 6, lx = x + 180, ox = x + w - 250, Yi = (j) => py + 14 + ih * (j + 0.5), Yo = (i) => py + 14 + oh * (i + 0.5); mat15.forEach((r, i) => r.forEach((v, j) => { if (Math.abs(v) < 0.01) return; let on = i === cell15[0] && j === cell15[1], q = drawingContext; q.strokeStyle = css(v > 0 ? LEMON : [244, 140, 96], (on ? 1 : 0.3 + 0.5 * Math.abs(2 * in15[j] - 1))); q.lineWidth = 1 + 7 * Math.abs(v); q.beginPath(); q.moveTo(lx, Yi(j)); q.bezierCurveTo((lx + ox) / 2, Yi(j), (lx + ox) / 2, Yo(i), ox, Yo(i)); q.stroke(); }));
    INS15.forEach((s, j) => { say(s, x + 22, Yi(j) + 5, PALE, 14); hbar(x + 90, Yi(j) - 6, 84, 12, in15[j], [130, 200, 200]); }); OUTS15.forEach((s, i) => { say(s, ox + 14, Yo(i) + 5, PALE, 14); hbar(ox + 104, Yo(i) - 6, 122, 12, out15[i], i > 3 ? col : LEMON); });
  });
  let rx = x + w + 46, rw = width - rx - 40; say(map15 + 1 + '  ' + (mat15.some((r, i) => r.some((v, j) => v !== MAPS15[map15][1][i][j])) ? MAPS15[map15][0] + ' を直した表' : MAPS15[map15][0]), rx, 114, COPPER, 19); say('対応の表（行 = 音と光、列 = 手の動き）', rx, 140, DIMC, 13.5); let cw = (rw - 82) / 5, ch = Math.min(38, (height * 0.34) / 6), my = 176; INS15.forEach((s, j) => say(s, rx + 82 + cw * (j + 0.5), my - 9, DIMC, 12.5, CENTER)); mat15.forEach((r, i) => { say(OUTS15[i], rx, my + ch * (i + 0.62), INK, 13); r.forEach((v, j) => { let on = i === cell15[0] && j === cell15[1]; stroke(...(on ? INK : LINEC)); strokeWeight(on ? 2.5 : 1); fill(...mixCol(PANEL, v >= 0 ? TEAL : COPPER, Math.abs(v))); rect(rx + 82 + cw * j + 2, my + ch * i + 2, cw - 4, ch - 4, 5); if (Math.abs(v) > 0.01) say(fmtN(v, 1), rx + 82 + cw * (j + 0.5), my + ch * (i + 0.62), Math.abs(v) > 0.55 ? PANEL : INK, 13, CENTER); }); });
  let yy = my + 6 * ch + 34; say('音 ' + fmtN(f0, 0) + ' ヘルツ　並び「' + scale15 + '」', rx, yy, INK, 16); Object.keys(SCALE15).forEach((n, k) => { let q = rawG15(n), bx = rx + k * (rw / 4), on = n === scale15; glassKey(bx + 2, yy + 14, rw / 4 - 8, 62, on ? 1 : 0, 9); stroke(...TEAL); strokeWeight(3); polyline(q.map((v) => [bx + rw / 8 - 2 + (v[0] - 0.5) * 32, yy + 38 + (v[1] - 0.5) * 30])); say(n, bx + rw / 8 - 2, yy + 71, INK, 12.5, CENTER); });
  if (yy + 200 < height - 30) sayBox('身ぶりは「出来事」（音の並びを変える）、ほかは「続く値」（いつも音に効く）。一対一は、わかりやすい。多対多は、おぼえるまで時間がかかるが、手ざわりが豊かになることがある。', rx, yy + 108, rw, DIMC, 13); soundBadge(200); autoBadge(); drawSelfTest();
}
function tint15(v) { return v < 0.5 ? mixCol([90, 170, 230], [150, 224, 190], v * 2) : mixCol([150, 224, 190], [250, 170, 90], v * 2 - 1); }   // 0〜1 → 青・緑・だいだい
function set15(k) { map15 = k; mat15 = MAPS15[k][1].map((r) => r.slice()); }
function mouseMoved() { if (frameCount > 5 && inBox(mouseX, mouseY, ...box15) && autoOn) { autoOn = false; gstroke15 = null; } }
function mousePressed() { firstClick(); if (inBox(mouseX, mouseY, ...box15)) { autoOn = false; gstroke15 = [[(mouseX - box15[0]) / box15[2], (mouseY - box15[1]) / box15[3]]]; } return false; }
function mouseDragged() { if (gstroke15 && !autoOn) { gstroke15.push([(mouseX - box15[0]) / box15[2], (mouseY - box15[1]) / box15[3]]); if (gstroke15.length > 600) gstroke15.splice(1, 1); } return false; }
function mouseReleased() { if (gstroke15 && !autoOn) { finish15(gstroke15); gstroke15 = null; } return false; }
function keyPressed() {
  if (commonKey('instrument', restart15)) { gstroke15 = null; return false; } if (key === 'q' || key === 'Q') { toggleSound(); return false; }
  if (key >= '1' && key <= '3') set15(+key - 1); else if (key === LEFT_ARROW || key === RIGHT_ARROW) { let k = (cell15[0] * 5 + cell15[1] + (key === LEFT_ARROW ? 29 : 1)) % 30; cell15 = [Math.floor(k / 5), k % 5]; } else if (key === UP_ARROW || key === DOWN_ARROW) { let [i, j] = cell15; mat15[i][j] = clampv(Math.round((mat15[i][j] + (key === UP_ARROW ? 0.1 : -0.1)) * 10) / 10, -1, 1); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1・2・3 の表で、同じ動きをしてみよう。どれが、すぐわかる？ どれが、あきない？
// 2. 光だけを見て、音を止めて（Q）遊んでみよう。音が聞こえにくい人にも、楽器の様子が伝わる？
// 3. ← → でます目をえらび、↑ ↓ で重みを変えて、自分の楽器を作ろう。重みを − にすると？
// 4. ★ SCALE15 の並びを変えよう。小さな動きしかしない人・大きく動く人のために、どの動きを使う？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let ok = true, z = (n) => { let a = []; for (let i = 0; i < n; i++) a.push(rnd()); return a; }; rngPush(15); for (let t = 0; t < 400; t++) { let m = OUTS15.map(() => z(5).map((v) => 2 * v - 1)), o = mix15(m, z(5).map((v) => 3 * v - 1)); if (!o.every((v) => v >= -1e-12 && v <= 1 + 1e-12)) ok = false; } rngPop(); check('どんな表・どんな動きでも、音と光の値は 0〜1 の中', ok);
  let f = [0.2, 0.9, 0.4, 0.7, 0.1], o = mix15(MAPS15[0][1], f); check('一対一の表では、動きの値が、そのまま出てくる', near(o[0], 0.2) && near(o[1], 0.9) && near(o[2], 0.4) && near(o[3], 0.7) && near(o[5], 0.1)); check('動きがどれもまん中なら、どの表でも、まん中の音', MAPS15.every((m) => mix15(m[1], [0.5, 0.5, 0.5, 0.5, 0.5]).every((v) => near(v, 0.5))));
  let affect = (m) => { let c = 0; for (let j = 0; j < 5; j++) { let a = f.slice(); a[j] += 0.05; let p = mix15(m, a), q = mix15(m, f); c = Math.max(c, p.filter((v, i) => Math.abs(v - q[i]) > 1e-9).length); } return c; }, rows = (m) => Math.max(...m.map((r) => r.filter((v) => v !== 0).length)); check('一対一は、1 つの音に効く動きが 1 つだけ。多対多では、1 つの動きが 4 つ以上の音と光に効く', rows(MAPS15[0][1]) === 1 && rows(MAPS15[2][1]) >= 4 && affect(MAPS15[2][1]) >= 4);
  let T = tpl15(), g = Object.keys(SCALE15).every((n) => { let p = resampleN(rawG15(n), 50).map((q) => [q[0] * 0.3 + 0.2, q[1] * 0.35 + 0.1]); return dollarRank(p, T, false)[0].name === n && dollarRank(p.slice().reverse(), n === 'V' ? T.concat([{ name: 'V', pts: dollarNorm(rawG15('V').reverse(), false) }]) : T, false)[0].name === n; }); check('4 つの身ぶりは、場所と大きさを変えても、逆まわりでも見分けられる', g);
  let up = true, inS = true; for (let n in SCALE15) { let last = 0; for (let i = 0; i <= 12; i++) { let v = pitch15(i / 12, n), s = Math.round(12 * Math.log2(v / 196)); if (v <= last) up = false; last = v; if (!SCALE15[n].includes(((s % 12) + 12) % 12)) inS = false; } } check('音の高さは、右へ行くほど高く、いつも、えらんだ並びの中にある', up && inS && pitch15(9, '丸') < 1000);
  restart15(); for (let i = 0; i < 240; i++) step15([0.3, 0.4], 1 / 120); let a = in15[4], b = in15[2]; for (let i = 0; i < 60; i++) step15([0.3 + i * 0.01, 0.4], 1 / 120); check('とどまると「とどまる」が上がり、動くと下がって「速さ」が上がる', a > 0.8 && b < 0.02 && in15[4] < 0.2 && in15[2] > 0.4); restart15(); reportSelfTest();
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
// ---- 1€ フィルタ（β = 0 なら、ただの一定の低域フィルタ）
function alphaOf(fc, te) { let tau = 1 / (2 * Math.PI * fc); return 1 / (1 + tau / te); }
function euroNew() { return { x: null, raw: 0, dx: 0, fc: 0 }; }
function euroNext(f, x, te, mincut, beta) {   // te = 測る間隔（秒）
  if (f.x === null) { f.x = f.raw = x; f.fc = mincut; return x; }
  let dx = (x - f.raw) / te; f.raw = x; f.dx += alphaOf(1, te) * (dx - f.dx); f.fc = mincut + beta * Math.abs(f.dx); f.x += alphaOf(f.fc, te) * (x - f.x); return f.x;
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
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : audioCtx ? '♪ 音：切（Q で入れる）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? COPPER : DIMC, 13); }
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
