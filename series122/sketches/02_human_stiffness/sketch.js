// ============================================
// 02 腕の固さに合わせる ─ のみで溝をほる。むずかしい所にくると、人は腕を固める。固い腕は、遅れのあるロボットとけんかして、溝が波うつ。
// ロボットは小さくゆらして、力と動きの関係から腕の固さ K を見積もる。固いと見たら、自分のねばり b を上げる（重さは m = 0.15 b）。
// 重さだけを増やしても足りない：とても重くしても、がまんできる遅れは (人のダンパ B + b) / K で頭打ち。だから、ねばりも上げる。
// 腕の固さとダンパの関係は、この教材で決めた模型。つなぎ目の計算は 00 と同じ（1 ミリ秒きざみ、遅れ 50 ミリ秒）。
// 1 軽いまま　2 合わせる　3 いつも重い　← → 腕の固さ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（木工室：ブナの板、チョークの白、工房の赤 = 人、鉄の青 = ロボット、黄土 = 注意）
const BUNA = [224, 198, 160], BUNAL = [240, 224, 198], BUNAD = [176, 136, 92], CHALK = [252, 250, 243];   // 木の色（中・明・暗）と、白い板
const INK = [48, 38, 32], DIMC = [98, 82, 68], LINEC = [221, 208, 187];     // 文字、小さい文字、線
const AKA = [196, 66, 46], AKAD = [156, 40, 26], AKAL = [246, 214, 203];    // 工房の赤（人）
const TETSU = [58, 98, 138], TETSUD = [30, 66, 104], TETSUL = [206, 220, 232];   // 鉄の青（ロボット）
const OUDO = [220, 156, 44], OUDOD = [136, 86, 8], OKC = [30, 104, 70], BADC = [150, 20, 90];

const LATE02 = 0.05, SOFT02 = 10, HEAVY02 = 60, SAFE02 = 1.35;   // ★ 遅れ（秒）、軽いとき・重いときのねばり、余裕の倍率
const WAY02 = ['軽いまま', '合わせる', 'いつも重い'], WIN02 = 60, PROBE02 = 1.6;   // 見積もりに使う記録の数（10 ミリ秒ごと）、ゆらす力（N）
let way02 = 0, tense02 = 0, visc02 = SOFT02, grip02 = null, rec02 = [], guess02 = 150, clock02 = 0, tick02 = 0, left02 = 0, groove02 = [], push02 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart02(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart02() { clock02 = 0; tick02 = 0; left02 = 0; way02 = 0; tense02 = 0; groove02 = []; push02 = 0; fresh02(); }
function fresh02() { grip02 = gripNew(LATE02); rec02 = []; guess02 = 150; visc02 = way02 === 2 ? HEAVY02 : SOFT02; seedRng(22); }

// ---- 模型：腕の固め方 c（0〜1）→ ばね K とダンパ B
function arm02(c) { let K = 100 + 700 * c; return [K, 0.8 * Math.sqrt(1.2 * K)]; }
function room02(K, B, b) { return gripMargin(0.15 * b, b, K, B).T; }                  // がまんできる遅れ（秒）
function choose02(K) { let B = 0.8 * Math.sqrt(1.2 * K); for (let b = SOFT02; b < HEAVY02; b += 1) if (room02(K, B, b) >= SAFE02 * LATE02) return b; return HEAVY02; }   // 足りるうちで、いちばん軽いねばり
function guessArm02(rec) {               // 力 = 一定 + 時間 + 時間の 2 乗 − K・位置 − B・速さ、に最小二乗で合わせる
  let A = rangeN(5).map(() => [0, 0, 0, 0, 0]), y = [0, 0, 0, 0, 0]; rec.forEach((r, i) => { let q = [1, i / WIN02, (i / WIN02) ** 2, -r[1] * 100, -r[2]]; for (let a = 0; a < 5; a++) { y[a] += q[a] * r[0]; for (let b = 0; b < 5; b++) A[a][b] += q[a] * q[b]; } });
  for (let a = 0; a < 5; a++) A[a][a] += 1e-9; let s = solveLin(A, y); return [s[3] * 100, s[4]];
}
function wiggle02(n) { let t = n * GDT; return PROBE02 * (Math.sin(2 * Math.PI * 4.3 * t) + Math.sin(2 * Math.PI * 7.1 * t)); }   // さぐるための小さなゆらし
function tick02x(s, n, b, c, noise) {   // 1 ミリ秒ぶん。10 ミリ秒ごとに記録を返す
  let [K, B] = arm02(c), xd = 0.012 * Math.sin(n * GDT * 0.9), vd = 0.0108 * Math.cos(n * GDT * 0.9); gripStep(s, 0.15 * b, b, K, B, xd, vd, wiggle02(n), 60); return n % 10 === 0 ? [K * (xd - s.x) + B * (vd - s.v) + noise * randn(), s.x, s.v] : null;
}

function draw() {
  let dt = frameSec(); clock02 += dt; left02 += dt; if (autoOn) { let k = Math.floor(clock02 / 14) % 3; if (k !== way02) { way02 = k; fresh02(); } let u = (clock02 % 14) / 14; tense02 = smooth01((u - 0.25) / 0.15) - smooth01((u - 0.75) / 0.1); }
  let n = 0; while (left02 >= GDT && n++ < 120) { left02 -= GDT; tick02++; let r = tick02x(grip02, tick02, visc02, tense02, 0.05); if (r) { rec02.push(r); if (rec02.length > WIN02) rec02.shift(); push02 += (Math.abs(r[0]) - push02) * 0.01; groove02.push([grip02.x, 0.012 * Math.sin(tick02 * GDT * 0.9)]); if (groove02.length > 640) groove02.shift(); } }
  if (rec02.length === WIN02) { let g = guessArm02(rec02)[0]; guess02 += (clampv(g, 60, 1000) - guess02) * Math.min(1, dt * 5); } let want = way02 === 1 ? choose02(guess02 * 1.05) : way02 === 2 ? HEAVY02 : SOFT02; visc02 += (want - visc02) * Math.min(1, dt * 5);
  let h = height - 130, b = [30, 82, width * 0.6, h]; woodBg(); hudTitle('腕の固さに合わせる', '1 軽いまま　2 合わせる　3 いつも重い　← → 腕の固さ　A 自動　R はじめから　S 画像を保存');
  clipBox(...b, 10, () => scene02(b)); side02(b[0] + b[2] + 20, 82, width - b[2] - 80, h); say('腕の固さの曲線は、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function scene02(b) {
  let [x, y, w, h] = b, cy = y + h * 0.42, tx = x + w * 0.62, k = 3300, ty = cy + grip02.x * k; noStroke(); fill(236, 216, 184); rect(x, y, w, h); plank(x - 4, y + h * 0.16, w + 8, h * 0.52, BUNA);
  let pts = groove02.map((g, i) => [tx - (groove02.length - 1 - i) * 1.35, cy + g[0] * k]).filter((p) => p[0] > x - 10); drawingContext.lineCap = 'round'; stroke(128, 88, 50); strokeWeight(15); polyline(pts); stroke(96, 62, 34); strokeWeight(7); polyline(pts.map((p) => [p[0], p[1] + 2]));
  noFill(); stroke(...CHALK); strokeWeight(2); drawingContext.setLineDash([3, 6]); let line02 = []; for (let i = -500; i < 300; i += 8) line02.push([tx + i * 1.35, cy + 0.012 * Math.sin((tick02 * GDT + i * 0.01) * 0.9) * k]); polyline(line02); drawingContext.setLineDash([]);
  let sx = x + w * 0.3, sy = y + h * 1.04, ex = x + w * 0.56, ey = y + h * 0.86, sw = 40 + 26 * tense02, jit = 1.5 * tense02 * Math.sin(clock02 * 60); stroke(...AKA); strokeCap(ROUND); strokeWeight(sw + 16); line(sx, sy, ex, ey); stroke(236, 196, 160); strokeWeight(sw); line(ex, ey, tx - 8 + jit, ty + 62); noStroke(); fill(214, 160, 124); if (tense02 > 0.15) ellipse((ex + tx) / 2 - 2, (ey + ty + 62) / 2, sw * 1.12, sw * 0.8);
  let e = limb(x + w * 1.02, y + h * 0.03, tx + 16, ty - 44, w * 0.27, -1, 34, TETSU); noStroke(); fill(...TETSUL); ellipse(e[0], e[1], 22, 22); fill(150, 158, 166); beginShape(); vertex(tx - 7, ty - 40); vertex(tx + 7, ty - 40); vertex(tx + 9, ty - 8); vertex(tx, ty + 3); vertex(tx - 9, ty - 8); endShape(CLOSE); fill(...BUNAD); rect(tx - 12, ty - 62, 24, 26, 5); fill(236, 196, 160); ellipse(tx - 4, ty + 42, 54, 46); fill(...BUNAD); rect(tx - 9, ty + 4, 18, 58, 7); fill(236, 196, 160); for (let i = 0; i < 3; i++) rect(tx - 15, ty + 22 + i * 13, 30, 11, 5); fill(...TETSUD); rect(tx - 16, ty - 58, 40, 15, 5);
  let [K, B] = arm02(tense02), bad = room02(K, B, visc02) < LATE02; sayTag(bad ? 'けんかして波うつ' : '落ちついてほれている', x + w * 0.24, y + h * 0.13, bad ? AKAD : TETSUD); sayTag(tense02 > 0.6 ? '腕を固めている' : tense02 > 0.15 ? '少し固い' : '腕は楽', ex - 60, ey - 10, AKAD); drawChips(WAY02, way02, x + 14, y + h - 42);
}
function side02(x, y, w, h) {
  let [K, B] = arm02(tense02); sheet(x, y, w, h, '落ちつく所と、ふるえる所'); let g = { x: x + 46, y: y + 56, w: w - 66, h: h * 0.36, x0: 100, x1: 800, y0: 5, y1: 65 }; plotAxes(g, '人の腕の固さ K（N/m）', 'ロボットのねばり b（N·s/m）', [100, 300, 500, 700], [10, 30, 50]);
  noStroke(); for (let i = 0; i < 28; i++) for (let j = 0; j < 20; j++) { let k = 100 + (i + 0.5) * 25, b = 5 + (j + 0.5) * 3, r = room02(k, 0.8 * Math.sqrt(1.2 * k), b) / LATE02; fill(...(r < 1 ? mixCol([236, 160, 142], AKAL, r) : mixCol([240, 232, 214], TETSUL, (r - 1) * 1.2))); rect(gX(g, k - 12.5), gY(g, b + 1.5), g.w / 28 + 0.7, g.h / 20 + 0.7); }
  let ks = rangeN(29).map((i) => 100 + i * 25); drawCurve(g, ks.map((k) => choose02(k)), TETSUD, 2.5, ks); say('ふるえる', g.x + g.w - 8, g.y + g.h - 12, AKAD, 13, RIGHT); say('落ちつく', g.x + 10, g.y + 20, TETSUD, 13); noStroke(); fill(...INK); ellipse(gX(g, K), gY(g, visc02), 15, 15); fill(...OUDO); ellipse(gX(g, K), gY(g, visc02), 9, 9);
  let yy = g.y + g.h + 62; [['ほんとうの固さ', K, AKA], ['ロボットの見積もり', guess02, TETSU]].forEach((r, i) => { say(r[0], x + 16, yy + i * 26, INK, 13); hbar(x + 146, yy + i * 26 - 11, w - 210, 12, r[1] / 900, r[2]); say(fmtN(r[1], 0), x + w - 16, yy + i * 26, INK, 13, RIGHT); });
  yy += 56; say('ロボットのねばり b', x + 16, yy, INK, 13); hbar(x + 146, yy - 11, w - 210, 12, visc02 / 65, OUDO); say(fmtN(visc02, 0), x + w - 16, yy, INK, 13, RIGHT); yy += 26; say('人の力の平均', x + 16, yy, INK, 13); hbar(x + 146, yy - 11, w - 210, 12, push02 / 20, AKA); say(fmtN(push02, 1) + ' N', x + w - 16, yy, INK, 13, RIGHT);
  yy += 48; drawKnob('tense', x + 20, yy, w - 40, tense02, 0, 1, '腕の固め方', fmtN(tense02 * 100, 0) + ' %'); sayBox('青い線 = 合わせるときに選ぶねばり。固いほど上げる。', x + 16, yy + 32, w - 32, DIMC, 13);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way02 = c; fresh02(); autoOn = false; return false; } if (knobGrab()) { autoOn = false; mouseDragged(); } return false; }
function mouseDragged() { if (knobHeld === 'tense') tense02 = knobValue('tense'); return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('human-stiffness', restart02)) return false; if (key >= '1' && key <= '3') { way02 = +key - 1; fresh02(); autoOn = false; return false; }
  if (key === RIGHT_ARROW) tense02 = Math.min(1, tense02 + 0.1); else if (key === LEFT_ARROW) tense02 = Math.max(0, tense02 - 0.1); else return false; autoOn = false; return false;
}

// やってみよう
// 1. 1（軽いまま）で → を押して腕を固めよう。何 % で溝が波うつ？ 地図の点は、どこにいる？
// 2. 2（合わせる）では、点が青い線にそって動く。3 とくらべて、楽なときの人の力はどうちがう？
// 3. LATE02 を 0.03 にすると、赤い所はどうなる？
// 4. 見積もりのためのゆらし PROBE02 を 0 にすると、何が起きる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let run = (c, b, n, noise) => { rngPush(9); let s = gripNew(LATE02), rec = [], a = 0; for (let i = 1; i <= n; i++) { let r = tick02x(s, i, b, c, noise); if (r) { rec.push(r); if (rec.length > WIN02) rec.shift(); } if (i > n - 1500) a = Math.max(a, Math.abs(s.x)); } rngPop(); return { a, est: guessArm02(rec) }; };
  let cs = [0, 0.3, 0.6, 1], Ks = cs.map((c) => arm02(c)[0]); check('雑音がなければ、腕の固さを言い当てる（ずれ 1.5 N/m 以内）', cs.every((c) => { let e = run(c, 40, 1500, 0).est; return near(e[0], arm02(c)[0], 1.5) && near(e[1], arm02(c)[1], 0.1); })); check('雑音があっても、15 % 以内で当たる', cs.every((c) => Math.abs(run(c, choose02(arm02(c)[0]), 1500, 0.05).est[0] / arm02(c)[0] - 1) < 0.15));
  check('腕が固いほど、がまんできる遅れは短い', [10, 30, 60].every((b) => cs.every((c, i) => !i || room02(...arm02(c), b) < room02(...arm02(cs[i - 1]), b)))); check('重さだけ増やしても (B + b) / K をこえられない', cs.every((c) => { let [K, B] = arm02(c); return [1, 10, 100, 1000].every((m) => gripMargin(m, 10, K, B).T < ((B + 10) / K) * 1.02) || K < 250; }) && near(gripMargin(20000, 10, 800, arm02(1)[1]).T, (10 + arm02(1)[1]) / 800, 1e-4));
  check('軽いまま：楽な腕は落ちつき、固い腕はふるえる', room02(...arm02(0), SOFT02) > LATE02 && room02(...arm02(1), SOFT02) < LATE02 && run(1, SOFT02, 6000, 0).a > 4 * run(0, SOFT02, 6000, 0).a); check('合わせると、どの固さでも余裕がある', Ks.every((K, i) => room02(...arm02(cs[i]), choose02(K)) >= SAFE02 * LATE02)); check('選ぶねばりは、固いほど大きい', Ks.every((K, i) => !i || choose02(K) >= choose02(Ks[i - 1])) && choose02(800) > choose02(100)); check('合わせれば、固い腕でも静か', run(1, choose02(800), 6000, 0).a < 0.03); reportSelfTest();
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
let bgWood = null;
function woodBg() {                      // 作業台：ブナの板を横に並べる（大きさが変わったときだけ描き直す）
  if (!bgWood || bgWood.width !== width || bgWood.height !== height) {
    if (bgWood) bgWood.remove(); bgWood = createGraphics(width, height); let c = bgWood.drawingContext, q = 7; const nx = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < height; y += 92) { c.fillStyle = css(mixCol([238, 222, 196], [230, 210, 180], nx())); c.fillRect(0, y, width, 92); c.strokeStyle = 'rgba(176,136,92,0.13)'; c.lineWidth = 1.2; for (let i = 0; i < 9; i++) { let h = y + 6 + nx() * 80, a = 2 + nx() * 5, p = nx() * 7; c.beginPath(); for (let x = 0; x <= width; x += 24) c.lineTo(x, h + a * Math.sin(x / 170 + p)); c.stroke(); } c.fillStyle = 'rgba(120,86,50,0.22)'; c.fillRect(0, y + 90.5, width, 1.5); }
  }
  image(bgWood, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出し（木のだぼ 2 本 = 人とロボット）と、操作の説明
  noStroke(); fill(...AKA); rect(28, 20, 10, 25, 4); fill(...TETSU); rect(40, 20, 10, 25, 4); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 60, 40);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の白い板（ttl = 見出し）
  noStroke(); fill(90, 60, 30, 50); rect(x + 3, y + 4, w, h, 7); fill(...CHALK); rect(x, y, w, h, 7);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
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
// ---- 連立方程式
function solveLin(m0, b0) {              // 連立 1 次方程式（ガウスの消去法、行の入れかえつき）
  let n = b0.length, m = m0.map((r, i) => r.concat(b0[i]));
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r; [m[c], m[p]] = [m[p], m[c]]; for (let r = 0; r < n; r++) if (r !== c) { let f = m[r][c] / m[c][c]; for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k]; } }
  return m.map((r, i) => r[n] / r[i]);
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(247, 242, 230); rect(g.x, g.y, g.w, g.h, 6);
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
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...CHALK); rect(x, y, w, 28, 14); fill(...(i === sel ? CHALK : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...TETSU); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? AKA : TETSU)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 絵の道具：人・ロボット・板・矢印
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function wallBg(b, floorY) {             // 工房の壁と床。b = 窓、floorY = 床の高さ
  noStroke(); fill(246, 238, 222); rect(b[0], b[1], b[2], b[3]); stroke(228, 214, 190); strokeWeight(1); for (let x = b[0] + 46; x < b[0] + b[2]; x += 46) line(x, b[1], x, floorY); noStroke(); fill(...BUNA); rect(b[0], floorY, b[2], b[1] + b[3] - floorY); fill(...BUNAD, 120); rect(b[0], floorY, b[2], 3);
}
function elbowOf(x0, y0, x1, y1, a, bend) {   // 同じ長さ a の 2 本の腕で (x0, y0) と (x1, y1) をつなぐ、ひじの位置（bend = 曲がる向き ±1）
  let dx = x1 - x0, dy = y1 - y0, d = Math.max(1e-6, Math.hypot(dx, dy)), h = Math.sqrt(Math.max(0, a * a - (d * d) / 4)); return [(x0 + x1) / 2 - (dy / d) * h * bend, (y0 + y1) / 2 + (dx / d) * h * bend];
}
function limb(x0, y0, x1, y1, a, bend, sw, col) { let e = elbowOf(x0, y0, x1, y1, a, bend); noFill(); stroke(...col); strokeWeight(sw); strokeJoin(ROUND); strokeCap(ROUND); beginShape(); vertex(x0, y0); vertex(e[0], e[1]); vertex(x1, y1); endShape(); return e; }
function personSide(x, y, s, hx, hy, dir, lean) {   // 人を横から。(x, y) = 足もと、s = 背の高さ、(hx, hy) = 手、dir = 向き ±1、lean = 前かがみ（ラジアン）
  lean = (lean || 0) * dir; let px = x, py = y - s * 0.47, sx = px + Math.sin(lean) * s * 0.33, sy = py - Math.cos(lean) * s * 0.33, qx = px + Math.sin(lean) * s * 0.46, qy = py - Math.cos(lean) * s * 0.46;
  stroke(92, 78, 72); strokeWeight(s * 0.075); strokeCap(ROUND); line(px, py, x - s * 0.06, y - 4); line(px, py, x + s * 0.06, y - 4); stroke(...AKA); strokeWeight(s * 0.15); line(px, py, sx, sy); noStroke(); fill(236, 196, 160); ellipse(qx, qy, s * 0.14, s * 0.15); fill(86, 62, 50); arc(qx, qy - s * 0.015, s * 0.155, s * 0.15, Math.PI, 2 * Math.PI);
  limb(sx, sy, hx, hy, Math.max(s * 0.2, Math.hypot(hx - sx, hy - sy) / 2 + 0.5), dir, s * 0.055, AKAD); noStroke(); fill(236, 196, 160); ellipse(hx, hy, s * 0.065, s * 0.065);
}
function robotSide(x, y, s, hx, hy, dir, lit) {     // ロボットを横から：台・柱・2 本の腕・灯り。(x, y) = 床の上のまん中、dir = 腕の曲がる向き
  noStroke(); fill(...TETSUD); rect(x - s * 0.17, y - s * 0.12, s * 0.34, s * 0.12, s * 0.03); fill(...TETSU); rect(x - s * 0.075, y - s * 0.62, s * 0.15, s * 0.52, s * 0.03); let sx = x, sy = y - s * 0.6, e = limb(sx, sy, hx, hy, Math.max(s * 0.34, Math.hypot(hx - sx, hy - sy) / 2 + 0.5), dir, s * 0.07, TETSU);
  noStroke(); fill(...TETSUD); rect(x - s * 0.11, y - s * 0.76, s * 0.22, s * 0.17, s * 0.04); fill(...(lit === 0 ? [150, 160, 168] : OUDO)); ellipse(x + (hx > x ? 1 : -1) * s * 0.04, y - s * 0.675, s * 0.07, s * 0.07); fill(...TETSUL); for (let q of [[sx, sy], e]) ellipse(q[0], q[1], s * 0.05, s * 0.05); fill(...TETSUD); rect(hx - s * 0.045, hy - s * 0.03, s * 0.09, s * 0.06, 3);
}
function plank(x, y, w, h, col) {        // 1 枚の木の板（木目つき）
  noStroke(); fill(90, 60, 30, 40); rect(x + 2, y + 3, w, h, 3); fill(...(col || BUNA)); rect(x, y, w, h, 3); let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.strokeStyle = 'rgba(140,98,56,0.32)'; c.lineWidth = 1; let v = w < h, L = v ? h : w, D = v ? w : h, n = Math.max(1, Math.round(D / 9)); for (let i = 0; i < n; i++) { let q = ((i + 0.5) / n) * D; c.beginPath(); for (let u = 0; u <= L; u += 10) { let a = q + 1.6 * Math.sin(u / 28 + i * 1.7); if (v) c.lineTo(x + a, y + u); else c.lineTo(x + u, y + a); } c.stroke(); } c.restore();
}
function sayTag(s, x, y, col, bgc) {      // ふきだしの札。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 18; noStroke(); fill(...(bgc || CHALK)); rect(x - w / 2, y - 30, w, 24, 12); triangle(x - 5, y - 7, x + 5, y - 7, x, y); say(s, x, y - 13, col || INK, 13, CENTER);
}
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
// ---- 人の手とロボットのつなぎ目：m v' + b v = F(t − T)、F = K (xd − x) + B (vd − v)。力がロボットの動きになるまでに、遅れ T がある
const GDT = 0.001;                       // 1 きざみ 1 ミリ秒。1 きざみの間は力を一定とみなして、式をそのまま解く。遅れはきざみの整数倍
function gripNew(T) { return { x: 0, v: 0, f: 0, i: 0, buf: new Float64Array(Math.max(1, Math.round(T / GDT))) }; }
function gripStep(s, m, b, K, B, xd, vd, more, lim) {   // more = ロボットが足す小さな力、lim = 力の上限
  let old = s.buf[s.i], f = K * (xd - s.x) + B * (vd - s.v); if (lim) f = clampv(f, -lim, lim); s.f = f; s.buf[s.i] = f; s.i = (s.i + 1) % s.buf.length;
  let e = Math.exp((-b * GDT) / m), vs = (old + (more || 0)) / b, d = s.v - vs; s.x += vs * GDT + (d * (1 - e) * m) / b; s.v = vs + d * e;
}
function gripMargin(m, b, K, B) {        // ふるえずにがまんできる遅れの上限（秒）。行って返る波の大きさが 1 になる速さ w はただ 1 つ：m² w⁴ + (b² − B²) w² − K² = 0
  let p = b * b - B * B, w = Math.sqrt((-p + Math.sqrt(p * p + 4 * m * m * K * K)) / (2 * m * m)); return { w, T: (Math.PI / 2 + Math.atan2(w * B, K) - Math.atan2(w * m, b)) / w };
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? AKAD : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
