// ============================================
// 14 気分の地図をたどる音楽 ─ 「快さ × 覚醒」の平面に引いた道を、光の点がたどる。場所に合わせて、速さ・調・音の密度・明るさが変わる自動演奏。
// 速さ = 100·2^(0.7·覚醒) 拍/分、密度 = 0.55 + 0.35·覚醒、倍音の強さ = 0.45 + 0.3·覚醒、長調の割合 = 0.5 + 0.5·快さ（1 小節ごとにくじ）。
// 平面と音の結びつきは、この教材で決めた模型。だれかの気分をはかったり、変えたりするものではない。
// ドラッグ 自分の道をかく　1〜4 用意した道　N でたらめな道　↑↓ 進む速さ　A 自動　R はじめから　Q 音　S 画像を保存
// ============================================

const NP14 = 240;                        // 道の点の数（等しい長さの間かくで並べる）
const CHORD14 = [0, 5, 3, 4];            // ★ 和音の根音（音階の 1・6・4・5 番目）。1 小節ごとに進む
const MAJ14 = [0, 2, 4, 5, 7, 9, 11], MIN14 = [0, 2, 3, 5, 7, 8, 10];
let path14 = [], pos14 = 0, pace14 = 1, tick14 = 0, last14 = -1, bar14 = { maj: true, root: 0 }, deg14 = 4, blooms14 = [], draft14 = null, which14 = 0, seed14 = 0, field14 = null, tNext14 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest(); paint14(); restart14();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart14() { which14 = 0; pace14 = 1; pos14 = 0; tick14 = 0; last14 = -1; deg14 = 4; seed14 = 0; blooms14 = []; draft14 = null; path14 = preset14(0); seedRng(1400); tNext14 = nowS() + 45; }
function preset14(i) {                   // 用意した道：大きな輪、8 の字、夕方から朝へ、うずまき
  let o = []; for (let k = 0; k < 400; k++) { let a = (2 * Math.PI * k) / 400; o.push(i === 0 ? [0.72 * Math.cos(a), 0.68 * Math.sin(a) + 0.08 * Math.sin(3 * a)] : i === 1 ? [0.78 * Math.sin(a), 0.62 * Math.sin(2 * a)] : i === 2 ? [0.15 + 0.62 * Math.cos(a) - 0.2 * Math.cos(2 * a), -0.35 + 0.48 * Math.sin(a) + 0.12 * Math.sin(2 * a)] : [(0.45 + 0.32 * Math.cos(5 * a)) * Math.cos(a), (0.45 + 0.32 * Math.cos(5 * a)) * Math.sin(a)]); } return even14(o);
}
function wander14(seed) { let c = []; rngPush(14000 + seed); for (let k = 1; k <= 4; k++) c.push([randn() / k, randn() / k, randn() / k, randn() / k]); rngPop(); let o = []; for (let q = 0; q < 400; q++) { let a = (2 * Math.PI * q) / 400, x = 0, y = 0; c.forEach((v, i) => { let b = (i + 1) * a; x += v[0] * Math.cos(b) + v[1] * Math.sin(b); y += v[2] * Math.cos(b) + v[3] * Math.sin(b); }); o.push([0.85 * Math.tanh(0.8 * x), 0.85 * Math.tanh(0.8 * y)]); } return even14(o); }
function even14(p) {                     // 閉じた道を、同じ長さの間かくの NP14 点に並べなおす
  let n = p.length, L = [0]; for (let i = 0; i < n; i++) L.push(L[i] + Math.hypot(p[(i + 1) % n][0] - p[i][0], p[(i + 1) % n][1] - p[i][1])); let tot = L[n], o = [], j = 0; if (!(tot > 1e-6)) return p.slice(0, 1).concat(new Array(NP14 - 1).fill(p[0]));
  for (let k = 0; k < NP14; k++) { let s = (tot * k) / NP14; while (j < n - 1 && L[j + 1] < s) j++; let f = (s - L[j]) / Math.max(1e-12, L[j + 1] - L[j]), a = p[j], b = p[(j + 1) % n]; o.push([clampv(a[0] + (b[0] - a[0]) * f, -0.95, 0.95), clampv(a[1] + (b[1] - a[1]) * f, -0.95, 0.95)]); } return o;
}
function soft14(p, times) { let q = p; for (let r = 0; r < times; r++) q = q.map((_, i) => { let a = q[(i + q.length - 1) % q.length], b = q[i], c = q[(i + 1) % q.length]; return [(a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4]; }); return q; }   // 手がきの角をまるめる
function at14(path, s) { let q = (((s % 1) + 1) % 1) * path.length, i = Math.floor(q), f = q - i, a = path[i % path.length], b = path[(i + 1) % path.length]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
function music14(p) { return { bpm: 100 * Math.pow(2, 0.7 * p[1]), dens: 0.55 + 0.35 * p[1], brt: 0.45 + 0.3 * p[1], major: 0.5 + 0.5 * p[0] }; }    // 場所 → 演奏のしかた（模型）
function moodCol14(p) { let a = mixCol([84, 110, 160], [236, 190, 110], (p[0] + 1) / 2), b = mixCol([190, 60, 100], [255, 140, 120], (p[0] + 1) / 2); return mixCol(a, b, clampv((p[1] + 0.6) / 1.7, 0, 1)); }
function paint14() { field14 = createImage(48, 48); field14.loadPixels(); for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { let c = mixCol(HALL, moodCol14([(x / 47) * 2 - 1, 1 - (y / 47) * 2]), 0.5), i = 4 * (y * 48 + x); for (let k = 0; k < 3; k++) field14.pixels[i + k] = c[k]; field14.pixels[i + 3] = 255; } field14.updatePixels(); }
function area14() { let h = height - 176; return { x: 40, y: 92, w: Math.min(width * 0.6, h * 1.35), h }; }
function toXY14(p) { let a = area14(); return [a.x + ((p[0] + 1) / 2) * a.w, a.y + ((1 - p[1]) / 2) * a.h]; }

function play14(p, m) {                  // 8 分音符 1 つぶん：小節の頭で和音、くじで旋律
  let k = last14 % 8, te = nowS(), dur = 60 / m.bpm / 2, sc = bar14.maj ? MAJ14 : MIN14, f = (d) => 440 * Math.pow(2, (60 + 12 * Math.floor(d / 7) + sc[((d % 7) + 7) % 7] - 69) / 12), tone = (d) => partialsOf(f(d), 6, 2, m.brt);
  if (k === 0) { bar14 = { maj: rnd() < m.major, root: CHORD14[Math.floor(last14 / 8) % 4] }; sc = bar14.maj ? MAJ14 : MIN14; for (let d of [0, 2, 4]) playTone(partialsOf(f(bar14.root + d - 7), 4, 2, 0.35), te, dur * 8, 0.12, 0.17); playTone([[f(bar14.root - 14), 1]], te, dur * 6, 0.03, 0.22); }
  let u = rnd(), v = rnd(), w = rnd(); if (u < m.dens || k === 0) { let near = [0, 2, 4, 7, 9, 11].map((d) => bar14.root + d).sort((a, b) => Math.abs(a - deg14) - Math.abs(b - deg14)); deg14 = clampv(k % 2 === 0 ? near[v < 0.55 ? 1 : v < 0.8 ? 0 : 2] : deg14 + (v < 0.5 ? 1 : -1), -2, 13); playTone(tone(deg14), te, dur * 1.7, 0.012, 0.4); let q = toXY14(p); blooms14.push({ x: q[0], y: q[1], t: 0, r: 13 + 24 * (0.4 + 0.6 * w) * (0.7 + 0.5 * p[1]), n: 5 + (((deg14 % 7) + 7) % 7), c: moodCol14(p), a: w * 6.28, maj: bar14.maj, d: 26 * (v - 0.5) }); if (blooms14.length > 150) blooms14.shift(); }
}
function draw() {
  hallBg(); let a = area14(), dt = Math.min(deltaTime, 100) / 1000;
  hudTitle('気分の地図をたどる音楽', 'ドラッグ 道をかく　1〜4 用意した道　N でたらめな道　↑↓ 進む速さ　A 自動　R はじめから　Q 音　S 画像を保存');
  if (autoOn && nowS() > tNext14) { which14 = (which14 + 1) % 4; path14 = preset14(which14); tNext14 = nowS() + 45; }
  pos14 = (pos14 + (dt * pace14) / 45) % 1; let p = at14(path14, pos14), m = music14(p); tick14 += (dt * m.bpm) / 30; let k = Math.floor(tick14); if (k !== last14) { last14 = k; play14(p, m); }
  let c = drawingContext; c.save(); c.beginPath(); c.roundRect(a.x, a.y, a.w, a.h, 18); c.clip(); c.imageSmoothingEnabled = true; image(field14, a.x, a.y, a.w, a.h); stroke(...INK, 40); strokeWeight(1); line(a.x, a.y + a.h / 2, a.x + a.w, a.y + a.h / 2); line(a.x + a.w / 2, a.y, a.x + a.w / 2, a.y + a.h);
  say('快い →', a.x + a.w - 16, a.y + a.h / 2 - 9, INK, 14, RIGHT); say('← 不快', a.x + 16, a.y + a.h / 2 - 9, INK, 14); say('↑ 高ぶる', a.x + a.w / 2 + 10, a.y + 24, INK, 14); say('↓ 静か', a.x + a.w / 2 + 10, a.y + a.h - 14, INK, 14);
  let sh = draft14 && draft14.length > 1 ? draft14 : path14.concat([path14[0]]), pts = sh.map(toXY14); stroke(...INK, 50); strokeWeight(9); strokeJoin(ROUND); polyline(pts); stroke(...INK, 190); strokeWeight(1.6); polyline(pts);
  for (let b of blooms14) { b.t += dt; let g = 1 - Math.exp(-b.t * 5), al = Math.exp(-b.t / 14); c.save(); c.translate(b.x + b.d, b.y + b.d * 0.7); c.rotate(b.a + b.t * 0.05); c.fillStyle = `rgba(${mixCol(b.c, INK, 0.25).map(Math.round)},${0.5 * al})`; for (let q = 0; q < b.n; q++) { c.rotate((2 * Math.PI) / b.n); c.beginPath(); if (b.maj) c.ellipse(b.r * g * 0.55, 0, b.r * g * 0.5, b.r * g * 0.2, 0, 0, 7); else { c.moveTo(b.r * 0.15 * g, 0); c.lineTo(b.r * g * 0.55, -b.r * g * 0.13); c.lineTo(b.r * g * 1.05, 0); c.lineTo(b.r * g * 0.55, b.r * g * 0.13); c.closePath(); } c.fill(); } c.fillStyle = `rgba(255,240,210,${0.8 * al})`; c.beginPath(); c.arc(0, 0, 2.6, 0, 7); c.fill(); c.restore(); }
  let q = toXY14(p); glowDot(q[0], q[1], 10, INK, 100); c.restore();
  // ---- 右：いまの演奏のしかた
  let rx = a.x + a.w + 36, rw = width - rx - 36, y = 122, col = moodCol14(p); say('快さ ' + fmtN(p[0]) + '　覚醒 ' + fmtN(p[1]), rx, y, col, 20);
  [['速さ', (m.bpm - 60) / 105, fmtN(m.bpm, 0) + ' 拍/分', ROSE], ['音の密度', m.dens, fmtN(100 * m.dens, 0) + ' %', BRASS], ['倍音の強さ（明るさ）', m.brt, fmtN(m.brt), MIST], ['長調の割合', m.major, fmtN(100 * m.major, 0) + ' %', PLUM]].forEach(([nm, v, s, cc], i) => { let yy = y + 44 + i * 50; say(nm, rx, yy, DIMC, 14); say(s, rx + rw, yy, INK, 14, RIGHT); hbar(rx, yy + 9, rw, 12, v, cc); });
  say('この小節：' + (bar14.maj ? '長調（まるい花びら）' : '短調（とがった花びら）'), rx, y + 262, INK, 15);
  // 道に沿った 4 つの値（1 周ぶん）
  let g = { x: rx, y: y + 300, w: rw, h: height * 0.2, x0: 0, x1: 1, y0: 0, y1: 1 }; panelBox(g.x, g.y, g.w, g.h, 10); [[(e) => (e.bpm - 60) / 105, ROSE], [(e) => e.dens, BRASS], [(e) => e.brt, MIST], [(e) => e.major, PLUM]].forEach(([f, cc]) => { let xs = [], ys = []; for (let i = 0; i <= 120; i++) { xs.push(i / 120); ys.push(f(music14(at14(path14, i / 120)))); } drawCurve(g, ys, cc, 2, xs); }); stroke(...INK); strokeWeight(1.5); line(gX(g, pos14), g.y, gX(g, pos14), g.y + g.h);
  say('道 1 周ぶんの変わり方（なめらかにつながる）', rx, g.y + g.h + 20, DIMC, 13); sayBox('道：' + (draft14 ? 'かいている' : which14 < 0 ? '自分の道' : ['大きな輪', '8 の字', '夕方から朝へ', '花の形', 'でたらめな道'][which14]) + '　進む速さ × ' + fmtN(pace14, 1) + '。音の場所の意味は、聞く人によって変わる', rx, g.y + g.h + 46, rw, DIMC, 13); soundBadge(); autoBadge(); drawSelfTest();
}
function from14() { let a = area14(); return [clampv(((mouseX - a.x) / a.w) * 2 - 1, -0.95, 0.95), clampv(1 - ((mouseY - a.y) / a.h) * 2, -0.95, 0.95)]; }
function mousePressed() { firstClick(); let a = area14(); draft14 = mouseX > a.x && mouseX < a.x + a.w && mouseY > a.y && mouseY < a.y + a.h ? [from14()] : null; return false; }
function mouseDragged() { if (draft14 && draft14.length < 1500) draft14.push(from14()); return false; }
function mouseReleased() { if (draft14 && draft14.length > 6) { let e = even14(soft14(even14(draft14), 12)), L = 0; for (let i = 0; i < NP14; i++) L += Math.hypot(e[(i + 1) % NP14][0] - e[i][0], e[(i + 1) % NP14][1] - e[i][1]); if (L > 0.3) { path14 = e; which14 = -1; pos14 = 0; autoOn = false; } } draft14 = null; return false; }
function keyPressed() {
  if (commonKey('mood_path', restart14)) return false;
  if (key >= '1' && key <= '4') { which14 = +key - 1; path14 = preset14(which14); pos14 = 0; } else if (key === 'n' || key === 'N') { path14 = wander14(++seed14); which14 = 4; pos14 = 0; } else if (key === UP_ARROW) pace14 = Math.min(6, pace14 * 1.3); else if (key === DOWN_ARROW) pace14 = Math.max(0.3, pace14 / 1.3); else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 右上（快く、高ぶる）と左下（不快で、静か）では、花の形と数はどうちがう？
// 2. 映画の一場面を思いうかべて、その気分の動きをドラッグでかいてみよう。1 周で物語になる？
// 3. ★ music14 の「快さ」と「長調」の結びつきを逆にすると、どう聞こえる？ この結びつきは、だれにでも当てはまる？
// 4. ★ CHORD14 を [0, 3, 4, 3] に変えよう。同じ道でも、聞こえる物語は変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let ps = [0, 1, 2, 3].map(preset14).concat([1, 2, 3].map(wander14));
  check('どの道も、平面の中（−0.95〜0.95）にある 240 点', ps.every((p) => p.length === NP14 && p.every((q) => Math.abs(q[0]) <= 0.95 && Math.abs(q[1]) <= 0.95)));
  let gaps = ps.map((p) => p.map((q, i) => { let r = p[(i + 1) % NP14]; return Math.hypot(r[0] - q[0], r[1] - q[1]); })); check('道は閉じていて、点の間かくはほぼ等しい（いちばん長い所でも平均の 1.2 倍以下）', gaps.every((g) => Math.max(...g) < 1.2 * meanOf(g) && meanOf(g) > 0.005));
  let jump = 0, ok = true; for (let p of ps) for (let i = 0; i < 2000; i++) { let a = music14(at14(p, i / 2000)), b = music14(at14(p, (i + 1) / 2000)); jump = Math.max(jump, Math.abs(a.bpm / b.bpm - 1), Math.abs(a.dens - b.dens), Math.abs(a.major - b.major)); if (!(a.bpm >= 60 && a.bpm <= 165 && a.dens > 0.15 && a.dens < 0.95 && a.brt > 0.1 && a.brt < 0.8 && a.major >= 0 && a.major <= 1)) ok = false; }
  check('演奏の 4 つの値は、いつも決めた範囲の中', ok); check('道を 1/2000 周進むごとの変化は 1 % 以下（とぎれない。1 周のつぎ目も）', jump < 0.01 && jump > 1e-5);
  let hi = music14([0, 0.9]), lo = music14([0, -0.9]); check('覚醒が高いほど、速く・密で・明るい。快さが高いほど長調が多い', hi.bpm > 2 * lo.bpm && hi.dens > lo.dens + 0.5 && hi.brt > lo.brt + 0.4 && music14([0.9, 0]).major > music14([-0.9, 0]).major + 0.8);
  let ev = (v) => { let t = 0, d = 60 / music14([0, v]).bpm / 2, n = 0; while (t < 60) { n++; t += d; } return n; }; check('覚醒 +0.7 での 1 分間の 8 分音符の数は、−0.7 のときの 2^0.98 倍（±2 %）', near(ev(0.7) / ev(-0.7) / Math.pow(2, 0.98), 1, 0.02));
  check('でたらめな道は種で決まる', JSON.stringify(wander14(5)) === JSON.stringify(wander14(5)) && JSON.stringify(wander14(5)) !== JSON.stringify(wander14(6)));
  reportSelfTest();
}

// ==================================================
// ここから下は「音の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜のホール：なすび色の暗がり、真ちゅう、ばら色、うすい霧の色）
const HALL = [22, 13, 27];               // 背景（なすび色の暗がり）
const INK = [246, 237, 226];             // 文字（オフホワイト）
const BRASS = [224, 180, 100], ROSE = [236, 126, 152], MIST = [160, 194, 214], PLUM = [150, 104, 172], OKC = [150, 212, 172], BADC = [255, 96, 96];
const DIMC = [180, 164, 184], PANEL = [36, 23, 43], LINEC = [84, 62, 92];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hallBg() {                      // 舞台のあかりのような、まるくやわらかい背景
  background(...HALL);
  let c = drawingContext, g = c.createRadialGradient(width * 0.5, height * 1.05, 40, width * 0.5, height * 1.05, Math.max(width, height) * 0.85);
  g.addColorStop(0, 'rgba(112,52,86,0.42)'); g.addColorStop(0.5, 'rgba(62,32,66,0.25)'); g.addColorStop(1, 'rgba(22,13,27,0)');
  c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(PANEL[0], PANEL[1], PANEL[2], 215); rect(x, y, w, h, r === undefined ? 14 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function glowDot(x, y, r, col, a) {      // ぼんやり光る点
  noStroke(); for (let k = 3; k >= 1; k--) { fill(col[0], col[1], col[2], (a === undefined ? 40 : a) / k); ellipse(x, y, r * (2 + k * 1.1), r * (2 + k * 1.1)); }
  fill(...col); ellipse(x, y, r * 2, r * 2);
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
// ---- 2 つの純音のぶつかり（プロンプとレヴェルトのデータを、式で近似したもの）
function pairRough(f1, f2, a1, a2) { let x = (0.24 * Math.abs(f2 - f1)) / (0.0207 * Math.min(f1, f2) + 18.96); return Math.min(a1, a2) * 5 * (Math.exp(-3.51 * x) - Math.exp(-5.75 * x)); }
function partialsOf(f0, n, oct, roll) {  // 倍音 k = 1..n。oct = 2 なら k·f0（ふつうの倍音）、2.1 なら引きのばした倍音。強さは roll^(k−1)
  let o = []; for (let k = 1; k <= n; k++) o.push([f0 * Math.pow(oct, Math.log2(k)), Math.pow(roll, k - 1)]); return o;
}
function roughSum(ps) { let s = 0; for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) s += pairRough(ps[i][0], ps[j][0], ps[i][1], ps[j][1]); return s; }
function roughCurve(n, oct, roll, hi, stepC) {   // 音程 0〜hi セントの、ぶつかりの合計
  let c = [], a = partialsOf(261.6, n, oct, roll); for (let q = 0; q <= hi; q += stepC) c.push(roughSum(a.concat(partialsOf(261.6 * Math.pow(2, q / 1200), n, oct, roll)))); return c;
}
function valleysOf(c) { let m = []; for (let i = 1; i < c.length - 1; i++) if (c[i] < c[i - 1] && c[i] <= c[i + 1]) m.push(i); return m; }   // 谷（両どなりより低い所）の番号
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
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : audioCtx ? '♪ 音：切（Q で入れる）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? BRASS : DIMC, 13); }
// ---- 共通のキー：A 自動　R はじめから　Q 音　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'q' || key === 'Q') { toggleSound(); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? ROSE : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
