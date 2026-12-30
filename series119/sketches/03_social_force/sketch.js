// ============================================
// 03 人の流れ ─ 右へ行く人と、左へ行く人。列になれとは、だれも言わない。行きたい速さへもどる力と、近い人から押される力だけで、列が生まれる。
// 力の形は、社会力モデル（ヘルビングとモルナー 1995）を、円形にした簡単な形。論文の、進む向きに長い押し方とはちがう。押す強さは、この教材で決めた数。
// 下の絵は、通路の「横の位置」を、時間の順に並べたもの。色が帯になれば、列ができたしるし。混みすぎや、ゆらぎが大きいと、列にならないこともある。
// 1 向かい合う　2 一方向　← → 人数　↑↓ ゆらぎ　N 別のはじまり　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（朝の駅前：うすいコンクリート、洗った空、だいだいのロボット、街路樹）
const CONC = [230, 230, 224], SKYW = [196, 222, 240], PANEL = [252, 252, 249];   // 広場の床、朝の空、白い板
const INK = [38, 50, 66], DIMC = [88, 98, 108], LINEC = [207, 211, 208];     // 文字、小さい文字、線
const ORNG = [238, 110, 30], ORND = [178, 72, 8];                            // ロボットのだいだいと、文字用のこいだいだい
const LEAF = [92, 150, 90], LEAFD = [48, 104, 58], SORA = [66, 128, 182], SORAD = [36, 92, 148], UME = [198, 74, 112], UMED = [160, 40, 80], YAMA = [230, 176, 50];
const OKC = [30, 108, 66], BADC = [180, 32, 40];

const LEN03 = 14, WID03 = 4;             // 通路の長さと幅（m）。右のはしは、左のはしにつながっている
const DT03 = 1 / 60;                     // 固定のきざみ（秒）。先に速さ、次に位置を進める（半陰的オイラー法）
let way03 = 0, many03 = 44, shake03 = 0.3, seed03 = 1, pack03 = null, left03 = 0, clock03 = 0, stripe03 = [], order03 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart03(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart03() { way03 = 0; many03 = 44; shake03 = 0.3; seed03 = 1; clock03 = 0; fresh03(); }
function fresh03() { pack03 = makeCrowd03(many03, seed03, way03); left03 = 0; stripe03 = []; order03 = []; }

// ---- 人の集まりと、1 きざみ
function makeCrowd03(n, seed, way) {
  rngPush(seed * 77 + n); let a = []; for (let i = 0; i < n; i++) { let q; for (let t = 0; t < 200; t++) { q = { x: rnd() * LEN03, y: 0.35 + rnd() * (WID03 - 0.7) }; if (a.every((p) => Math.hypot(wrap03(p.x - q.x), p.y - q.y) > 0.45)) break; } q.dir = way === 1 ? 1 : i % 2 ? 1 : -1; q.v0 = 1.1 + 0.35 * rnd(); q.vx = q.dir * q.v0; q.vy = 0; q.gait = rnd() * 6; a.push(q); }
  let st = rngState; rngPop(); return { a, st, t: 0 };
}
function wrap03(d) { return d - LEN03 * Math.round(d / LEN03); }
function pairForces03(a) {               // 人どうしの力だけ（合計はいつも 0）
  let n = a.length, fx = new Float64Array(n), fy = new Float64Array(n); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { let dx = wrap03(a[i].x - a[j].x), dy = a[i].y - a[j].y; if (dx * dx + dy * dy > 4.8) continue; let f = pairPush(dx, dy, 0, 0, 0.5); fx[i] += f[0]; fy[i] += f[1]; fx[j] -= f[0]; fy[j] -= f[1]; } return [fx, fy];
}
function step03(c, dt, shake) {
  let a = c.a, [fx, fy] = pairForces03(a); rngSaved.push(rngState); rngState = c.st;
  a.forEach((p, i) => { let ax = (p.dir * p.v0 - p.vx) / TAU0 + fx[i], ay = -p.vy / TAU0 + fy[i] + PUSHA * (Math.exp((0.25 - p.y) / PUSHB) - Math.exp((0.25 - WID03 + p.y) / PUSHB)); if (shake > 0) { ax += (shake * randn()) / Math.sqrt(dt); ay += (shake * randn()) / Math.sqrt(dt); }   // 行きたい速さ + 人 + 壁 + ゆらぎ
    p.vx += ax * dt; p.vy += ay * dt; let s = Math.hypot(p.vx, p.vy); if (s > 2) { p.vx *= 2 / s; p.vy *= 2 / s; } p.x = (p.x + p.vx * dt + LEN03) % LEN03; p.y = clampv(p.y + p.vy * dt, 0.22, WID03 - 0.22); p.gait += s * dt * 6; }); c.st = rngState; rngPop(); c.t += dt;
}
function lanes03(a) {                    // 列の度合い：横の位置が近い人（0.35 m 以内）の向きが、そろっているほど 1 に近い
  let s = 0; for (let p of a) { let m = 0, u = 0; for (let q of a) if (q !== p && Math.abs(q.y - p.y) < 0.35) { m++; u += q.dir === p.dir ? 1 : -1; } s += m ? (u / m) * (u / m) : 1; } return a.length ? s / a.length : 0;
}
function flow03(a) { return meanOf(a.map((p) => (p.dir * p.vx) / p.v0)); }   // 行きたい速さの何割で進めているか

function draw() {
  let dt = frameSec(); clock03 += dt; if (autoOn && pack03.t > 42) { seed03++; shake03 = shake03 > 1 ? 0.3 : seed03 % 3 === 0 ? 1.4 : 0.3; way03 = seed03 % 5 === 4 ? 1 : 0; fresh03(); }
  left03 = Math.min(left03 + dt, 0.1); while (left03 >= DT03) { step03(pack03, DT03, shake03); left03 -= DT03; let k = Math.round(pack03.t * 60); if (k % 12 === 0) { stripe03.push(slice03(pack03.a)); order03.push([lanes03(pack03.a), flow03(pack03.a)]); if (stripe03.length > 210) { stripe03.shift(); order03.shift(); } } }
  asaBg(); hudTitle('人の流れ', '1 向かい合う　2 一方向　← → 人数　↑↓ ゆらぎ　N 別のはじまり　A 自動　R はじめから　S 画像を保存'); drawChips(['向かい合う', '一方向'], way03, 30, 80);
  let w = width - 60, k = Math.min(w / LEN03, (height * 0.5) / WID03), h1 = k * WID03, b = [30, 118, w, h1]; clipBox(...b, 10, () => hall03(b, { x: 30 + (w - k * LEN03) / 2, y: 118, k })); let y2 = 118 + h1 + 14, h2 = height - 44 - y2; kymo03(30, y2, w * 0.45, h2); graph03(30 + w * 0.45 + 14, y2, w * 0.55 - 14, h2);
  say('円形にした簡単な形の力。押す強さ・とどく長さ・ゆらぎは、この教材で決めた数', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function slice03(a) { let r = new Float32Array(40), l = new Float32Array(40); for (let p of a) for (let j = 0; j < 40; j++) { let d = ((j + 0.5) / 40) * WID03 - p.y, g = Math.exp((-d * d) / 0.045); if (p.dir > 0) r[j] += g; else l[j] += g; } return [r, l]; }
function hall03(b, v) {
  floorTiles(b, v); noStroke(); fill(176, 186, 190); rect(b[0], b[1], b[2], 5); rect(b[0], b[1] + b[3] - 5, b[2], 5); let L = pack03.a.slice().sort((p, q) => p.y - q.y); for (let p of L) for (let off of [-LEN03, 0, LEN03]) { if (p.x + off < -0.6 || p.x + off > LEN03 + 0.6) continue; personTop(v, p.x + off, p.y, Math.atan2(p.vy * 0.6, p.vx + p.dir * 0.4), p.dir > 0 ? SORA : UME, p.gait); }
}
function kymo03(x, y, w, h) {
  sheet(x, y, w, h, '横の位置 × 時間（約 40 秒ぶん）'); let b = [x + 44, y + 36, w - 60, h - 62], n = 210; noStroke(); fill(244, 246, 244); rect(...b); heatMap('k03', b, n, 40, (i, j) => { let s = stripe03[i]; if (!s) return [244, 246, 244, 255]; let r = s[0][j], l = s[1][j], t = r + l, m = t > 0 ? r / t : 0.5, c = mixCol(UME, SORA, m); return [c[0], c[1], c[2], 245 * clampv(t * 0.75, 0, 1)]; });
  say('上', x + 18, b[1] + 14, DIMC, 13); say('下', x + 18, b[1] + b[3] - 4, DIMC, 13); say('時間 →', b[0] + b[2], y + h - 9, DIMC, 13, RIGHT); fill(...SORA); ellipse(b[0] + 6, y + h - 14, 10, 10); say('右へ', b[0] + 16, y + h - 9, INK, 13); fill(...UME); ellipse(b[0] + 66, y + h - 14, 10, 10); say('左へ', b[0] + 76, y + h - 9, INK, 13);
}
function graph03(x, y, w, h) {
  sheet(x, y, w, h, '列の度合いと、進みやすさ'); let g = { x: x + 42, y: y + 54, w: w * 0.56, h: h - 104, x0: 0, x1: 42, y0: 0, y1: 1 }; plotAxes(g, '時間（秒）', '', [0, 10, 20, 30, 40], [0, 0.5, 1]); let ts = order03.map((q, i) => i * 0.2); drawCurve(g, order03.map((q) => q[0]), LEAFD, 3.5, ts); drawCurve(g, order03.map((q) => q[1]), ORNG, 2, ts); let q = order03[order03.length - 1] || [0, 0], x2 = g.x + g.w + 24, w2 = x + w - 20 - x2;
  stroke(...LEAFD); strokeWeight(3.5); line(g.x + 4, y + 43, g.x + 24, y + 43); say('列の度合い ' + fmtN(q[0]), g.x + 30, y + 48, LEAFD, 13); stroke(...ORNG); strokeWeight(2); line(g.x + 150, y + 43, g.x + 170, y + 43); say('速さの割合 ' + fmtN(q[1]), g.x + 176, y + 48, ORND, 13);
  drawKnob('many', x2, y + 74, w2, many03, 10, 60, '人数', many03 + ' 人'); drawKnob('shake', x2, y + 124, w2, shake03, 0, 1.6, 'ゆらぎ', fmtN(shake03, 1)); if (h > 200) sayBox('ばらばらでも、同じ向きの人の後ろは押されにくい。だから、列が残る。', x2, y + 138, w2, DIMC, 13);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way03 = c; autoOn = false; fresh03(); } else if (knobGrab()) { autoOn = false; mouseDragged(); } return false; }
function mouseDragged() { if (knobHeld === 'many') { let n = Math.round(knobValue('many') / 2) * 2; if (n !== many03) { many03 = n; fresh03(); } } else if (knobHeld === 'shake') shake03 = knobValue('shake'); return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('social-force', restart03)) return false; if (key === '1' || key === '2') { way03 = +key - 1; fresh03(); } else if (key === RIGHT_ARROW) { many03 = Math.min(60, many03 + 4); fresh03(); } else if (key === LEFT_ARROW) { many03 = Math.max(10, many03 - 4); fresh03(); } else if (key === UP_ARROW) shake03 = Math.min(1.6, shake03 + 0.1); else if (key === DOWN_ARROW) shake03 = Math.max(0, shake03 - 0.1); else if (key === 'n' || key === 'N') { seed03++; fresh03(); } else return false; autoOn = false; return false;
}

// やってみよう
// 1. 下の絵が、まだら → 帯 に変わるまで、何秒かかる？ N で何度もためそう
// 2. ↑ でゆらぎを 1.4 に。帯はどうなる？ 速さは？
// 3. 人数を 60 にすると？ 列は太くなる？ 数がふえる？
// 4. ロボットがこの通路を通るなら、どの列に入る？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let one = { a: [{ x: 1, y: 2, vx: 0, vy: 0, dir: 1, v0: 1.3, gait: 0 }], st: 1, t: 0 }, ok = true; for (let i = 0; i < 120; i++) { step03(one, DT03, 0); if (Math.abs(one.a[0].vx - 1.3 * (1 - Math.exp(-one.t / TAU0))) > 0.02) ok = false; }
  check('ひとりなら、時定数 τ で行きたい速さに近づく', ok && near(one.a[0].vx, 1.3 * (1 - Math.exp(-2 / TAU0)), 0.01)); let c = makeCrowd03(40, 3, 0), f = pairForces03(c.a); check('人どうしの力の合計は 0（押す力と、押し返す力は同じ）', Math.abs(sumOf(f[0])) < 1e-9 && Math.abs(sumOf(f[1])) < 1e-9 && rmsOf(f[0]) > 0.1); let p = pairPush(0, 0, 0.4, 0.3, 0.5), q = pairPush(0.4, 0.3, 0, 0, 0.5); check('a と b を入れかえると、力はちょうど逆向き', near(p[0], -q[0], 1e-12) && near(p[1], -q[1], 1e-12) && p[0] < 0);
  let go = (seed, sh) => { let d = makeCrowd03(36, seed, 0), s0 = lanes03(d.a), s1 = 0, k = 0; for (let i = 0; i < 1200; i++) { step03(d, DT03, sh); if (i >= 600 && i % 20 === 0) { s1 += lanes03(d.a); k++; } } return [s0, s1 / k, d]; }, r = [1, 2, 3].map((s) => go(s, 0.3)), z = go(1, 1.6);
  check('向かい合う流れが列になる：3 通りの平均で、度合いが 0.35 より多く上がる', meanOf(r.map((u) => u[1] - u[0])) > 0.35 && r.every((u) => u[1] > u[0])); check('ゆらぎが大きいと、列の度合いは低いまま', z[1] < 0.45 && z[1] < meanOf(r.map((u) => u[1])) - 0.25); check('だれも通路の外に出ず、値もこわれない', r.concat([z]).every((u) => u[2].a.length === 36 && u[2].a.every((m) => m.y > 0.2 && m.y < WID03 - 0.2 && m.x >= 0 && m.x < LEN03 && m.vx === m.vx)));
  check('全員が同じ向きなら、度合いは 1', near(lanes03(makeCrowd03(20, 1, 1).a), 1)); let g1 = makeCrowd03(12, 9, 0), g2 = makeCrowd03(12, 9, 0); for (let i = 0; i < 60; i++) { step03(g1, DT03, 0.5); step03(g2, DT03, 0.5); } check('同じ種なら同じ動き', intHash([g1.a.map((m) => m.x)]) === intHash([g2.a.map((m) => m.x)])); reportSelfTest();
}

// ==================================================
// ここから下は「画面の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 小さな道具
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function rangeN(n) { return Array.from({ length: n }, (_, i) => i); }            // 0, 1, …, n − 1
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function smooth01(u) { u = clampv(u, 0, 1); return u * u * (3 - 2 * u); }        // なめらかに 0 → 1
function frameSec() { return Math.min(deltaTime || 16, 100) / 1000; }            // 前のコマからの秒（長くても 0.1 秒）
function angDiff(a, b) { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d <= -Math.PI) d += 2 * Math.PI; return d; }   // 向きの差（−π〜π）
function asaBg() {                       // 朝の広場：左上から空の色がうすくかかる
  background(...CONC); let c = drawingContext, g = c.createLinearGradient(0, 0, width * 0.5, height * 0.8); g.addColorStop(0, css(SKYW, 1)); g.addColorStop(1, css(SKYW, 0)); c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出し（駅の案内板のように）と、操作の説明
  noStroke(); fill(...ORNG); ellipse(38, 32, 18, 18); fill(...PANEL); ellipse(38, 32, 8, 8); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 56, 40);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の白い板（ttl = 見出し）
  noStroke(); fill(60, 80, 100, 34); rect(x + 3, y + 4, w, h, 10); fill(...PANEL); rect(x, y, w, h, 10);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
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
// ---- 統計の小さな道具（相関、ばらつき、ハッシュ）
function rmsOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return a.length ? Math.sqrt(s / a.length) : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
function normCdf(z) {                 // 標準正規分布の、z より下の確率（誤差関数の近似。誤差は 1e-7 くらい）
  let t = 1 / (1 + 0.5 * Math.abs(z) / Math.SQRT2), x = Math.abs(z) / Math.SQRT2;
  let e = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return z >= 0 ? 1 - e / 2 : e / 2;
}
function normInv(p) { let a = -8, b = 8; for (let i = 0; i < 60; i++) { let m = (a + b) / 2; if (normCdf(m) < p) a = m; else b = m; } return (a + b) / 2; }   // その逆（2 分探索）
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(244, 246, 244); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...PANEL); rect(x, y, w, 28, 14); fill(...(i === sel ? PANEL : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...SORA); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? ORNG : SORA)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 広場を上から見る：v = { x, y, k }。(x, y) = 広場の原点が画面のどこか、k = 1 m が何ピクセルか
function mX(v, x) { return v.x + x * v.k; }
function mY(v, y) { return v.y + y * v.k; }
function unX(v, sx) { return (sx - v.x) / v.k; }                  // 画面 → 広場（m）
function unY(v, sy) { return (sy - v.y) / v.k; }
function fitView(b, wm, hm) { let k = Math.min(b[2] / wm, b[3] / hm); return { k, x: b[0] + (b[2] - wm * k) / 2, y: b[1] + (b[3] - hm * k) / 2 }; }   // 広さ wm × hm メートルを、窓 b にちょうど入れる
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function floorTiles(b, v, col) {         // 1 m ごとの敷石
  noStroke(); fill(...(col || [238, 238, 232])); rect(b[0], b[1], b[2], b[3]); let c = drawingContext; c.save(); c.strokeStyle = 'rgba(120,130,135,0.16)'; c.lineWidth = 1; c.beginPath();
  for (let i = Math.ceil(unX(v, b[0])); mX(v, i) < b[0] + b[2]; i++) { c.moveTo(mX(v, i), b[1]); c.lineTo(mX(v, i), b[1] + b[3]); }
  for (let j = Math.ceil(unY(v, b[1])); mY(v, j) < b[1] + b[3]; j++) { c.moveTo(b[0], mY(v, j)); c.lineTo(b[0] + b[2], mY(v, j)); } c.stroke(); c.restore();
}
// ---- 絵の道具：人・ロボット・木（上から見た形）。th = 向き（ラジアン）
const FUKU = [[92, 126, 160], [150, 120, 160], [196, 150, 96], [108, 150, 134], [172, 108, 104], [120, 128, 140], [206, 180, 110], [88, 110, 118]];   // 服の色（色に意味はない）
function dropShade(v, x, y, r) { let c = drawingContext; c.save(); c.strokeStyle = 'rgba(52,76,108,0.17)'; c.lineCap = 'round'; c.lineWidth = r * 1.7 * v.k; c.beginPath(); c.moveTo(mX(v, x), mY(v, y)); c.lineTo(mX(v, x) + r * 2.6 * v.k, mY(v, y) + r * 1.7 * v.k); c.stroke(); c.restore(); }   // 朝の長い影
function personTop(v, x, y, th, col, gait, sz) {   // 人：足・肩・頭。明るい三角が前
  let k = v.k * (sz || 1); dropShade(v, x, y, 0.17 * (sz || 1)); push(); translate(mX(v, x), mY(v, y)); rotate(th); noStroke();
  if (gait !== undefined && gait !== null) { let q = Math.sin(gait) * 0.13 * k; fill(70, 76, 86); ellipse(q, -0.09 * k, 0.24 * k, 0.1 * k); ellipse(-q, 0.09 * k, 0.24 * k, 0.1 * k); }
  fill(...(col || FUKU[0])); ellipse(0, 0, 0.27 * k, 0.5 * k); fill(74, 62, 58); ellipse(0.01 * k, 0, 0.23 * k, 0.22 * k); fill(255, 240, 214); triangle(0.2 * k, 0, 0.09 * k, -0.06 * k, 0.09 * k, 0.06 * k); pop();
}
function robotTop(v, x, y, th, lit, sz) { // ロボット：まるい体と、前の 2 つの灯り。lit = 灯りの明るさ 0〜1
  let k = v.k * (sz || 1); dropShade(v, x, y, 0.24 * (sz || 1)); push(); translate(mX(v, x), mY(v, y)); rotate(th); noStroke(); fill(60, 66, 76); rect(-0.14 * k, -0.31 * k, 0.28 * k, 0.62 * k, 0.05 * k);
  fill(...ORNG); ellipse(0, 0, 0.56 * k, 0.56 * k); fill(255, 246, 232); ellipse(-0.03 * k, 0, 0.36 * k, 0.36 * k); fill(...INK); rect(0.06 * k, -0.15 * k, 0.12 * k, 0.3 * k, 0.05 * k); fill(...mixCol([120, 160, 170], [150, 240, 255], lit === undefined ? 1 : lit)); ellipse(0.12 * k, -0.075 * k, 0.07 * k, 0.07 * k); ellipse(0.12 * k, 0.075 * k, 0.07 * k, 0.07 * k); pop();
}
function treeTop(v, x, y, r) {            // 街路樹
  let k = v.k; dropShade(v, x, y, r * 0.6); noStroke(); for (let i = 0; i < 9; i++) { let a = i * 2.4 + x * 3, q = r * (0.25 + 0.5 * ((i * 0.37 + y) % 1)); fill(...mixCol(LEAF, i % 2 ? [150, 188, 110] : LEAFD, 0.35), 225); ellipse(mX(v, x + q * Math.cos(a)), mY(v, y + q * Math.sin(a)), r * 1.05 * k, r * 1.0 * k); }
}
function benchTop(v, x, y, w, h) { noStroke(); fill(52, 76, 108, 40); rect(mX(v, x) + 5, mY(v, y) + 4, w * v.k, h * v.k, 4); fill(188, 152, 108); rect(mX(v, x), mY(v, y), w * v.k, h * v.k, 4); stroke(150, 116, 78); strokeWeight(1); if (w > h) line(mX(v, x), mY(v, y + h / 2), mX(v, x + w), mY(v, y + h / 2)); else line(mX(v, x + w / 2), mY(v, y), mX(v, x + w / 2), mY(v, y + h)); noStroke(); }
function sayTag(s, x, y, col, bgc) {      // ふきだしの札。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 18; noStroke(); fill(...(bgc || PANEL)); rect(x - w / 2, y - 30, w, 24, 12); triangle(x - 5, y - 7, x + 5, y - 7, x, y); say(s, x, y - 13, col || INK, 13, CENTER);
}
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
// ---- 地図の色ぬり：小さな画像に計算して、なめらかに引きのばす
let heatImgs = {};
function heatMap(id, b, nx, ny, colAt) {  // 窓 b を nx × ny に分け、colAt(i, j) = [赤, 緑, 青, こさ 0〜255] でぬる
  let im = heatImgs[id]; if (!im || im.width !== nx || im.height !== ny) im = heatImgs[id] = createImage(nx, ny); im.loadPixels(); let p = im.pixels;
  for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++, q += 4) { let c = colAt(i, j); p[q] = c[0]; p[q + 1] = c[1]; p[q + 2] = c[2]; p[q + 3] = c[3]; } im.updatePixels(); image(im, b[0], b[1], b[2], b[3]);
}
function heatCol(u) { u = clampv(u, 0, 1); return u < 0.5 ? [244 - 20 * u, 190 - 90 * u, 150 + 10 * u, 300 * u] : [244 - 60 * u, 178 - 130 * (u - 0.1), 160 - 40 * u, 130 + 80 * u]; }   // 不快さ 0〜1 の色（うすい桃 → 梅）
// ---- 人の流れの力（円形にした簡単な形）：行きたい速さへもどる力 (v0·e − v)/τ と、近い人から押される力 A·exp((r − d)/B)
const TAU0 = 0.5, PUSHA = 2.0, PUSHB = 0.4;   // ★ もどる時間 τ（秒）、押す強さ A（m/s²）と、とどく長さ B（m）。A と B は、この教材で決めた数
function pairPush(ax, ay, bx, by, r) { let dx = ax - bx, dy = ay - by, d = Math.hypot(dx, dy); if (d < 1e-6) return [PUSHA * Math.exp(r / PUSHB), 0]; let f = PUSHA * Math.exp((r - d) / PUSHB); return [(f * dx) / d, (f * dy) / d]; }   // a が b から受ける力。入れかえると、ちょうど逆向き
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? ORND : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
