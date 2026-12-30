// ============================================
// 15 ロボットのいる町 ─ 24 軒の町に、ロボットがやってきた。1 年を早回しで見よう。使っている家、休んでいる家、まだの家。
// つまみは 4 つ：正直に伝える（失敗しても、信頼がへりにくい）・新しいふるまい（あきを防ぐ。多すぎると覚え直し）・ひとりずつ合わせる（少ないグループの外れをへらす）・決まり（こわい思いをへらす。きつすぎると手間）。
// このブロックの 6 回をまとめた町。家の色と音は、オルゴールのように左から右へ：使っている家だけが鳴る。町の動き方は、この教材で決めた模型。
// 1〜4 つまみをえらぶ　← → 動かす（ドラッグでも）　5〜7 できあいの町　N 別の町　F 早送り　Q 音　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（絵本の町：クリーム色の空、れんが、びんの緑、からし色 = ロボット）
const SKY = [250, 241, 220], PANEL = [255, 251, 241], INK = [60, 46, 42], DIMC = [108, 92, 82], LINEC = [228, 214, 188];   // 空、紙、こげ茶、うすい字、線
const REN = [192, 88, 60], REND = [152, 56, 34], PALR = [246, 216, 200], BIN = [40, 96, 78], BIND = [22, 72, 56], PALG = [208, 224, 208];   // れんが、びんの緑（うすい色つき）
const KARA = [224, 168, 54], KARAD = [138, 90, 8], PALK = [251, 232, 184], SORA = [104, 150, 176], PALS = [212, 228, 234], SUMI = [146, 98, 130], OKC = [30, 100, 70], BADC = [176, 44, 36];   // からし、空の青、すみれ、よい、だめ
const FIVE = [REN, BIN, SORA, SUMI, KARA];   // 見分ける 5 色

const KNOB15 = [['honest', '正直に伝える'], ['fresh', '新しいふるまい'], ['fit', 'ひとりずつ合わせる'], ['rule', '決まり']];
const READY15 = [['置いただけの町', 0.1, 0, 0, 0], ['決まりだらけの町', 0.6, 0.2, 0.3, 1], ['話し合う町', 0.8, 0.5, 0.8, 0.6]];   // ★ できあいの設定
const SIDE15 = [14, 7, 3], MISS15 = [0.05, 0.16, 0.32], YEAR15 = 364, HOUSE15 = 24;      // ★ グループ A・B・C の家の数、合わせないときの外れ、1 年の日数、家の数
const SONG15 = [196.0, 220.0, 261.6, 293.7, 329.6, 392.0, 440.0, 523.3];                 // 五音の音階（Hz）
let set15 = null, sel15 = 0, seed15 = 1, town15 = null, days15 = 0, fast15 = false, clock15 = 0, beat15 = 0, col15 = 0, glow15 = [], scan15 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart15(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart15() { sel15 = 0; seed15 = 1; fast15 = false; clock15 = 0; glow15 = rangeN(HOUSE15).map(() => 0); scan15 = READY15.map(() => ({ n: 0, use: 0, c: 0, oops: 0 })); ready15(0); }
function ready15(i) { let r = READY15[i]; set15 = { honest: r[1], fresh: r[2], fit: r[3], rule: r[4] }; open15(); }
function open15() { town15 = begin15(seed15); days15 = 0; }

const NEXT15 = Array.from({ length: HOUSE15 }, (_, i) => [i % 8 ? i - 1 : -1, i % 8 < 7 ? i + 1 : -1, i - 8, i + 8 < HOUSE15 ? i + 8 : -1].filter((j) => j >= 0));   // となりの家（上下左右）
// ---- 町の模型（1 日ずつ）。st：0 まだ、1 使う、2 休む
function begin15(seed) { let keep = rngState; seedRng(15000 + seed); let G = []; SIDE15.forEach((n, g) => { for (let i = 0; i < n; i++) G.push(g); }); for (let i = G.length - 1; i > 0; i--) { let j = rndInt(i + 1); [G[i], G[j]] = [G[j], G[i]]; } let T = { d: 0, h: G.map((g) => ({ g, st: 0, trust: 0.5, habit: 0, nov: 1, like: 0.08 * randn(), fail: 0 })), oops: 0, hist: [], bad: [] }; T.rng = rngState; rngState = keep; note15(T); return T; }
function note15(T) { let c = [0, 0, 0]; T.h.forEach((a) => c[a.st]++); T.hist.push(c); }
function wish15(a, s, near) { let miss = MISS15[a.g] * (1 - 0.8 * s.fit); return clampv(0.12 + 0.36 * a.trust + 0.34 * a.habit + 0.3 * a.nov - 0.9 * miss - 0.2 * s.rule * s.rule + 0.06 * near + a.like, 0, 1); }   // 使いたさ 0〜1
function day15(T, s) {
  if (T.d >= YEAR15) return; let keep = rngState; rngState = T.rng; T.d++; let using = T.h.filter((a) => a.st === 1).length, scare = using > 0 && rnd() < 0.004 * using * (1 - 0.85 * s.rule); if (scare) { T.oops++; T.bad.push(T.d); }   // 町で、だれかがこわい思いをした日
  T.h.forEach((a, i) => {
    let near = 0; for (let j of NEXT15[i]) if (T.h[j].st === 1) near++; let miss = MISS15[a.g] * (1 - 0.8 * s.fit), good = 1 - miss; if (scare) a.trust *= 0.94;
    if (a.st === 1) { let ok = rnd() < good; a.fail = ok ? 0 : 1; a.trust += ok ? 0.03 * (good - a.trust) + 0.004 * (1 - a.trust) : -0.16 * (1 - 0.8 * s.honest) * a.trust; a.habit += 0.02 * (1 - 0.6 * s.rule) * (1 - miss * 2) * (1 - a.habit); a.nov *= Math.exp(-1 / 25); if (T.d % 42 === i % 42 && s.fresh > 0) { a.nov = Math.min(1, a.nov + 0.7 * s.fresh); a.habit *= 1 - 0.25 * s.fresh * s.fresh; } } else { a.fail = 0; a.habit *= 0.99; a.nov = Math.min(1, a.nov + 0.002); a.trust += 0.004 * (0.5 - a.trust); }
    a.trust = clampv(a.trust, 0, 1); a.habit = clampv(a.habit, 0, 1); a.nov = clampv(a.nov, 0, 1); let w = wish15(a, s, near); a.w = w; if (a.st === 1) { if (rnd() < 0.09 / (1 + Math.exp((w - 0.4) / 0.05))) a.st = 2; } else if (rnd() < (a.st ? 0.035 : 0.012 + 0.012 * near) / (1 + Math.exp((0.5 - w) / 0.05))) a.st = 1;
  }); note15(T); T.rng = rngState; rngState = keep;
}
function year15(seed, s) { let T = begin15(seed); while (T.d < YEAR15) day15(T, s); return T; }
function share15(T, g) { let a = T.h.filter((q) => g === undefined || q.g === g); return a.filter((q) => q.st === 1).length / a.length; }

function draw() {
  let dt = frameSec(); clock15 += dt; if (autoOn) { let c = Math.floor(clock15 / 20) % 3, r = READY15[c]; if (r[1] !== set15.honest || r[4] !== set15.rule) ready15(c); } days15 += dt * (fast15 ? 90 : 20); while (days15 >= 1) { days15--; day15(town15, set15); } { let i = argMax(scan15.map((q) => -q.n)); if (scan15[i].n < 60) { let r = READY15[i], T = year15(700 + scan15[i].n, { honest: r[1], fresh: r[2], fit: r[3], rule: r[4] }), q = scan15[i]; q.n++; q.use += share15(T); q.c += share15(T, 2); q.oops += T.oops; } }
  beat15 += dt; if (beat15 > 0.36) { beat15 = 0; col15 = (col15 + 1) % 8; for (let r = 0; r < 3; r++) { let i = r * 8 + col15, a = town15.h[i]; if (a.st === 1) { glow15[i] = 1; pluck15(SONG15[(col15 * 2 + r * 3) % 8] * [2, 1, 0.5][r], 0.16 + 0.1 * a.habit); } } } glow15 = glow15.map((v) => Math.max(0, v - dt * 2));
  townBg(); hudTitle('ロボットのいる町', '1〜4 つまみをえらぶ　← → 動かす（ドラッグでも）　5〜7 できあいの町　N 別の町　F 早送り　Q 音　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.62, h = height - 124; map15(30, 84, lw, h); side15(48 + lw, 84, W - lw - 18, h); autoBadge(); soundBadge(); drawSelfTest();
}
function map15(x, y, w, h) {              // 丘の町。季節で、空と木の色がかわる
  sheet(x, y, w, h); let T = town15, d = T.d, q = (d / YEAR15) * 4, S = [[[250, 226, 226], [236, 178, 190]], [[204, 230, 238], [54, 118, 84]], [[250, 232, 206], [206, 120, 50]], [[222, 230, 240], [150, 160, 158]]], a = Math.floor(q) % 4, b = (a + 1) % 4, u = smooth01((q % 1) * 3 - 2), sky = mixCol(S[a][0], S[b][0], u), leaf = mixCol(S[a][1], S[b][1], u), snow = clampv(a === 3 ? 1 : a === 2 ? u : 0, 0, 1) * (a === 3 ? 1 - u : 1), t = clock15, rh = (h - 150) / 3, cw = (w - 60) / 8, bot = [];
  clipBox(x + 8, y + 8, w - 16, h - 16, 8, () => {
    noStroke(); fill(...sky); rect(x, y, w, h); let sunx = x + w * (0.1 + 0.8 * ((d % 91) / 91)); fill(...KARA, 150); ellipse(sunx, y + 70 - 26 * Math.sin((Math.PI * (d % 91)) / 91), 44, 44); for (let r = 0; r < 3; r++) { let by = y + 96 + rh * (r + 1), g = mixCol([[196, 212, 172], [178, 200, 156], [160, 188, 140]][r], [240, 242, 244], snow * 0.8); hillBand(x, w, by - rh * 0.42, 9, y + h, g, r * 1.7); noStroke(); fill(...mixCol([232, 212, 172], [236, 238, 242], snow * 0.7)); beginShape(); for (let i = 0; i <= 30; i++) vertex(x + (w * i) / 30, by - 6 + 5 * Math.sin(i / 4 + r)); for (let i = 30; i >= 0; i--) vertex(x + (w * i) / 30, by + 12 + 5 * Math.sin(i / 4 + r)); endShape(CLOSE); for (let i = 0; i < 9; i++) if ((i + r) % 2) treeAt(x + 14 + i * cw, by - 14, rh * 0.42, leaf);
      for (let c = 0; c < 8; c++) { let i = r * 8 + c, m = T.h[i], X = x + 34 + c * cw, lit = m.st === 1 ? 0.55 + 0.45 * glow15[i] : 0; houseFront(X, by - 4, cw * 0.62, rh * 0.72, m.st === 1 ? [252, 236, 204] : m.st === 2 ? [226, 214, 200] : [238, 232, 220], m.st === 1 ? [SORA, KARA, REN][m.g] : mixCol([SORA, KARA, REN][m.g], [200, 192, 180], 0.7), lit); if (glow15[i] > 0) { noFill(); stroke(255, 240, 180, 220 * glow15[i]); strokeWeight(3); ellipse(X + cw * 0.31, by - rh * 0.3, cw * (0.9 + 0.5 * (1 - glow15[i])), cw * (0.9 + 0.5 * (1 - glow15[i]))); noStroke(); } if (m.st === 1) bot.push([X + cw * 0.72, by + 8, rh * 0.36, i, m]); }
    } });
  bot.forEach(([X, Y, s, i, m]) => { let v = Math.sin(t * 0.8 + i * 2); robotSide(X + v * 7, Y - 4 * glow15[i], s, v > 0 ? 1 : -1, 0.4 + 0.6 * glow15[i]); if (m.fail && i % 3 === 0) say('？', X + v * 7 + s * 0.34, Y - s * 0.9, REND, 15, CENTER); }); let hot = T.bad.length && d - T.bad[T.bad.length - 1] < 8 && d < YEAR15; if (hot) sayTag('通りで、ひやっとした日', x + w / 2, y + 108, BADC); let c = T.hist[T.hist.length - 1]; say(['春', '夏', '秋', '冬'][a] + '　' + Math.min(YEAR15, d) + ' 日目', x + 24, y + 38, INK, 19); say('屋根の色 = グループ（青 A 14 軒、からし B 7 軒、れんが C 3 軒）', x + w - 22, y + 36, INK, 13, RIGHT); noStroke(); fill(...PANEL, 225); rect(x + 18, y + h - 44, w - 36, 28, 10); say('使っている ' + c[1] + ' 軒　休んでいる ' + c[2] + ' 軒　まだの家 ' + c[0] + ' 軒　ひやっとした日 ' + T.oops + ' 回' + (d >= YEAR15 ? '　1 年が終わった（N で別の町）' : ''), x + 30, y + h - 25, INK, 14);
}
function side15(x, y, w, h) {
  sheet(x, y, w, h, '町の、4 つのつまみ'); KNOB15.forEach(([id, n], i) => { let Y = y + 66 + i * 48; if (i === sel15) { noStroke(); fill(...PALK); rect(x + 10, Y - 31, w - 20, 44, 6); } drawKnob(id, x + 22, Y, w - 44, set15[id], 0, 1, i + 1 + ' ' + n, fmtN(set15[id], 1)); }); let y1 = y + 268, g = { x: x + 40, y: y1, w: w - 58, h: h * 0.2, x0: 0, x1: YEAR15, y0: 0, y1: HOUSE15 }; plotAxes(g, '日', '24 軒の 1 年', [0, 91, 182, 273, 364], [0, 12, 24]); let H = town15.hist, sx = Math.max(1, Math.floor(H.length / 180)); for (let k = 0; k < 2; k++) { noStroke(); fill(...[BIN, mixCol(BIN, PANEL, 0.62)][k]); beginShape(); for (let i = 0; i < H.length; i += sx) vertex(gX(g, i), gY(g, k ? H[i][1] : 0)); for (let i = Math.floor((H.length - 1) / sx) * sx; i >= 0; i -= sx) vertex(gX(g, i), gY(g, k ? H[i][1] + H[i][2] : H[i][1])); endShape(CLOSE); } town15.bad.forEach((d) => { stroke(...BADC); strokeWeight(2); line(gX(g, d), g.y + g.h - 9, gX(g, d), g.y + g.h); }); noStroke(); say('こい緑 = 使う、うすい緑 = 休む、赤い印 = ひやっとした日', x + 18, g.y + g.h + 50, DIMC, 12);
  let y2 = g.y + g.h + 80; say('できあいの町を、' + scan15[0].n + ' 年分ずつ', x + 18, y2, INK, 14); let cs = [x + 154, x + 154 + (w - 172) / 3, x + 154 + (2 * (w - 172)) / 3], bw = (w - 172) / 3 - 12; ['使う（全部）', '使う（C）', 'ひやっと'].forEach((s, i) => say(s, cs[i], y2 + 24, DIMC, 12)); READY15.forEach((r, i) => { let Y = y2 + 50 + i * 38, q = scan15[i], n = q.n || 1; sayFit(5 + i + ' ' + r[0], x + 18, Y, 130, INK, 13); [q.use / n, q.c / n, q.oops / n / 24].forEach((v, k) => { hbar(cs[k], Y + 4, bw, 9, v, k === 2 ? BADC : k ? REN : BIN); say(k < 2 ? fmtN(100 * v, 0) + ' %' : fmtN(v * 24, 1) + ' 回', cs[k], Y - 2, INK, 13); }); });
}
function pluck15(f, vol) { if (!audioCtx || !soundOn) return; let t = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(0.3, vol), t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.9); o.connect(g); g.connect(masterOut.inlet); o.start(t); o.stop(t + 0.95); }   // オルゴールの 1 音
function mousePressed() { firstClick(); let k = knobGrab(); if (k) { autoOn = false; sel15 = KNOB15.findIndex((q) => q[0] === k); move15(k, knobValue(k)); } return false; }
function mouseDragged() { if (knobHeld) move15(knobHeld, knobValue(knobHeld)); return false; }
function mouseReleased() { knobHeld = null; }
function move15(id, v) { set15 = { ...set15, [id]: Math.round(clampv(v, 0, 1) * 10) / 10 }; }
function keyPressed() {
  if (key === 'q' || key === 'Q') { toggleSound(); return false; } if (commonKey('robot-town', restart15)) return false; let id = KNOB15[sel15][0];
  if (key >= '1' && key <= '4') sel15 = +key - 1; else if (key >= '5' && key <= '7') ready15(+key - 5); else if (key === RIGHT_ARROW) move15(id, set15[id] + 0.1); else if (key === LEFT_ARROW) move15(id, set15[id] - 0.1); else if (key === 'n' || key === 'N') { seed15++; open15(); } else if (key === 'f' || key === 'F') fast15 = !fast15; else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 5・6・7 の町を 1 年ずつ見て、音のちがいを聞こう。にぎやかなのは、いつ？
// 2. 「決まり」だけを 1 にすると、ひやっとした日はへる。使う家は？
// 3. C の 3 軒が使いつづける町にするには、どのつまみが効く？
// 4. 使わない家があるのは、失敗？ ロボットがいなくても困らない町に、何が要る？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let R = READY15.map((r) => ({ honest: r[1], fresh: r[2], fit: r[3], rule: r[4] })), sum = true, inr = true, move = 0; for (let k = 0; k < 6; k++) { let s = k < 3 ? R[k] : { honest: k % 2, fresh: 1 - (k % 2), fit: 1, rule: k === 5 ? 1 : 0 }, T = begin15(k + 1); while (T.d < YEAR15) { day15(T, s); for (let a of T.h) if (!(a.trust >= 0 && a.trust <= 1 && a.habit >= 0 && a.habit <= 1 && a.nov >= 0 && a.nov <= 1 && a.w >= 0 && a.w <= 1)) inr = false; } if (T.hist.some((c) => sumOf(c) !== HOUSE15) || T.hist.length !== YEAR15 + 1) sum = false; if (T.hist[YEAR15][0] < HOUSE15) move++; }
  check('どの日も、使う + 休む + まだ = 24 軒', sum); check('信頼・習慣・めずらしさ・使いたさは、いつも 0〜1', inr); check('どの設定でも、町は動く', move === 6); let f = (s) => { let T = year15(s, R[2]); return intHash([T.h.map((a) => a.trust), T.hist.flat()]); }; check('同じ種なら、同じ 1 年', f(3) === f(3) && f(3) !== f(4)); let avg = (s, k) => { let u = [0, 0, 0]; for (let i = 0; i < k; i++) { let T = year15(100 + i, s); u[0] += share15(T) / k; u[1] += share15(T, 2) / k; u[2] += T.oops / k; } return u; }, A = R.map((s) => avg(s, 12));
  check('話し合う町が、置いただけの町より、長く使われる', A[2][0] > A[0][0] + 0.1); check('決まりを強くすると、ひやっとした日がへる', avg({ ...R[2], rule: 1 }, 12)[2] < avg({ ...R[2], rule: 0 }, 12)[2] * 0.5); check('ひとりずつ合わせると、C の家の使う割合が上がる', avg({ ...R[2], fit: 1 }, 12)[1] > avg({ ...R[2], fit: 0 }, 12)[1] + 0.15); check('決まりだけがきつい町は、話し合う町より使われない', A[1][0] < A[2][0] - 0.1); reportSelfTest();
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
let townPic = null;
function townBg() {                      // 絵本の町のうしろ絵：空、丘、屋根の列（大きさが変わったときだけ描き直す）
  if (!townPic || townPic.width !== width || townPic.height !== height) {
    if (townPic) townPic.remove(); townPic = createGraphics(width, height); let g = townPic, c = g.drawingContext, W = width, H = height, sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, css([252, 246, 230])); sky.addColorStop(1, css([244, 226, 190])); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    g.noStroke(); g.fill(...KARA, 60); g.ellipse(W - 70, 34, 60, 60); for (let i = 0; i < 26; i++) { let x = W * 0.42 + i * W * 0.026, h = 14 + ((i * 7) % 5) * 5, w = W * 0.024; g.fill(...[REN, BIN, KARA, SORA][(i * 3) % 4], 24); g.rect(x, 60 - h, w, h); g.triangle(x - 3, 60 - h, x + w + 3, 60 - h, x + w / 2, 60 - h - 12); }
    g.fill(...BIN, 30); g.beginShape(); g.vertex(0, H); for (let x = 0; x <= W + 20; x += 20) g.vertex(x, H - 34 - 16 * Math.sin(x / 170) - 8 * Math.sin(x / 61)); g.vertex(W, H); g.endShape(CLOSE);
  }
  image(townPic, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出し（小さな家の印）と、操作の説明
  noStroke(); fill(...KARA); rect(31, 31, 20, 15); fill(...REN); triangle(27, 32, 55, 32, 41, 18); fill(...BIN); rect(37, 37, 8, 9); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 64, 41);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 66, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 切り紙のような 1 枚の紙（ttl = 見出し）
  noStroke(); fill(...INK, 30); rect(x + 4, y + 5, w, h, 12); fill(...PANEL); rect(x, y, w, h, 12);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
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
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...BIN); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? REN : BIN)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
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
// ---- 統計の小さな道具（相関、ばらつき、正規分布、ハッシュ）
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
  stroke(...LINEC); strokeWeight(1); fill(250, 243, 228); rect(g.x, g.y, g.w, g.h, 4);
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
// ---- 部屋を上から見る：v = { x, y, k }。(x, y) = 部屋の原点が画面のどこか、k = 1 m が何ピクセルか
function mX(v, x) { return v.x + x * v.k; }
function mY(v, y) { return v.y + y * v.k; }
function unX(v, sx) { return (sx - v.x) / v.k; }                  // 画面 → 部屋（m）
function unY(v, sy) { return (sy - v.y) / v.k; }
function fitView(b, wm, hm) { let k = Math.min(b[2] / wm, b[3] / hm); return { k, x: b[0] + (b[2] - wm * k) / 2, y: b[1] + (b[3] - hm * k) / 2 }; }   // 広さ wm × hm メートルを、窓 b にちょうど入れる
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
// ---- 絵の道具：町の人とロボット。Side = 横から（(x, y) = 足もと、s = 高さ）、Top = 上から（k = 1 m のピクセル数、th = 向き）
function personSide(x, y, s, col, dir, gait) {   // 横から見た人。dir = −1 左向き、1 右向き、0 正面、gait = 足の動き
  let q = gait === undefined || gait === null ? 0 : Math.sin(gait) * s * 0.1, d = dir || 0; col = col || BIN; noStroke(); fill(...INK, 28); ellipse(x, y, s * 0.5, s * 0.08); stroke(...INK); strokeWeight(s * 0.07); line(x - s * 0.045, y - s * 0.3, x - s * 0.055 - q, y - s * 0.03); line(x + s * 0.045, y - s * 0.3, x + s * 0.055 + q, y - s * 0.03);
  noStroke(); fill(...col); quad(x - s * 0.085, y - s * 0.7, x + s * 0.085, y - s * 0.7, x + s * 0.19, y - s * 0.24, x - s * 0.19, y - s * 0.24); fill(...mixCol(col, INK, 0.3)); rect(x - s * 0.1, y - s * 0.715, s * 0.2, s * 0.05, s * 0.02); stroke(...mixCol(col, INK, 0.3)); strokeWeight(s * 0.05); line(x + d * s * 0.03, y - s * 0.62, x + d * s * 0.1 + q * 0.5, y - s * 0.4); noStroke();
  fill(240, 210, 180); ellipse(x, y - s * 0.84, s * 0.25, s * 0.26); fill(84, 60, 50); arc(x - d * s * 0.015, y - s * 0.86, s * 0.28, s * 0.27, Math.PI, 2 * Math.PI); fill(...INK); ellipse(x + d * s * 0.05 - s * 0.035, y - s * 0.83, s * 0.022, s * 0.03); ellipse(x + d * s * 0.05 + s * 0.035, y - s * 0.83, s * 0.022, s * 0.03);
}
function robotSide(x, y, s, dir, lit) {  // 横から見たロボット：からし色のポストのような形に、葉っぱのアンテナ。lit = むねの明かり 0〜1
  let d = dir || 0, w = s * 0.5; if (lit === undefined) lit = 0.6; noStroke(); fill(...INK, 28); ellipse(x, y, s * 0.62, s * 0.08); fill(...INK); ellipse(x - w * 0.28, y - s * 0.06, s * 0.13, s * 0.13); ellipse(x + w * 0.28, y - s * 0.06, s * 0.13, s * 0.13); stroke(...INK); strokeWeight(s * 0.022); line(x, y - s * 0.86, x, y - s * 0.96); noStroke(); fill(...BIN); push(); translate(x, y - s * 0.96); rotate(-0.5); ellipse(s * 0.05, 0, s * 0.12, s * 0.06); pop();
  fill(...KARA); rect(x - w / 2, y - s * 0.86, w, s * 0.76, w * 0.42, w * 0.42, s * 0.05, s * 0.05); fill(...mixCol(KARA, INK, 0.18)); rect(x - w / 2, y - s * 0.4, w, s * 0.035); fill(...PANEL); rect(x - w * 0.36 + d * w * 0.06, y - s * 0.74, w * 0.72, s * 0.27, s * 0.09); fill(...INK); ellipse(x + d * w * 0.14 - w * 0.15, y - s * 0.61, s * 0.045, s * 0.075); ellipse(x + d * w * 0.14 + w * 0.15, y - s * 0.61, s * 0.045, s * 0.075); fill(...mixCol(mixCol(KARA, INK, 0.45), [255, 246, 190], lit)); ellipse(x, y - s * 0.27, s * 0.1, s * 0.1); stroke(...mixCol(KARA, INK, 0.25)); strokeWeight(s * 0.05); line(x - w * 0.5, y - s * 0.36, x - w * 0.62, y - s * 0.22); line(x + w * 0.5, y - s * 0.36, x + w * 0.62, y - s * 0.22); noStroke();
}
function personTop(x, y, th, k, col, gait) {   // 上から見た人
  push(); translate(x, y); noStroke(); fill(...INK, 26); ellipse(0.05 * k, 0.07 * k, 0.5 * k, 0.5 * k); rotate(th); if (gait !== undefined && gait !== null) { let q = Math.sin(gait) * 0.13 * k; fill(...INK); ellipse(q, -0.09 * k, 0.22 * k, 0.1 * k); ellipse(-q, 0.09 * k, 0.22 * k, 0.1 * k); } fill(...(col || BIN)); ellipse(0, 0, 0.3 * k, 0.52 * k); fill(84, 60, 50); ellipse(0, 0, 0.25 * k, 0.25 * k); fill(240, 210, 180); arc(0.02 * k, 0, 0.24 * k, 0.22 * k, -1.1, 1.1, CHORD); pop();
}
function robotTop(x, y, th, k) {         // 上から見たロボット
  push(); translate(x, y); noStroke(); fill(...INK, 26); ellipse(0.05 * k, 0.07 * k, 0.62 * k, 0.62 * k); rotate(th); fill(...INK); rect(-0.2 * k, -0.31 * k, 0.4 * k, 0.62 * k, 0.06 * k); fill(...KARA); rect(-0.26 * k, -0.25 * k, 0.52 * k, 0.5 * k, 0.16 * k); fill(...PANEL); rect(0.04 * k, -0.17 * k, 0.17 * k, 0.34 * k, 0.06 * k); fill(...INK); ellipse(0.14 * k, -0.08 * k, 0.05 * k, 0.07 * k); ellipse(0.14 * k, 0.08 * k, 0.05 * k, 0.07 * k); fill(...BIN); ellipse(-0.1 * k, 0, 0.14 * k, 0.08 * k); pop();
}
function sayTag(s, x, y, col, bgc) {      // ふきだし。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 20; x = clampv(x, w / 2 + 4, width - w / 2 - 4); noStroke(); fill(...INK, 26); rect(x - w / 2 + 2, y - 28, w, 24, 12); fill(...(bgc || [255, 255, 252])); rect(x - w / 2, y - 31, w, 25, 12); triangle(x - 6, y - 8, x + 6, y - 8, x, y); say(s, x, y - 14, col || INK, 13, CENTER);
}
// ---- 町の絵：家と木と丘
function houseFront(x, y, w, h, wall, roofC, lit) {   // (x, y) = 左下のかど。lit = 窓の明かり 0〜1
  noStroke(); fill(...INK, 24); rect(x + 4, y - h * 0.62 + 4, w, h * 0.62); fill(...mixCol(roofC, INK, 0.25)); rect(x + w * 0.7, y - h * 0.98, w * 0.12, h * 0.3); fill(...wall); rect(x, y - h * 0.64, w, h * 0.64); fill(...roofC); triangle(x - w * 0.08, y - h * 0.62, x + w * 1.08, y - h * 0.62, x + w / 2, y - h); fill(...mixCol(roofC, INK, 0.35)); rect(x + w * 0.39, y - h * 0.3, w * 0.22, h * 0.3, w * 0.1, w * 0.1, 0, 0); fill(...mixCol([92, 104, 118], [255, 222, 120], lit || 0)); rect(x + w * 0.1, y - h * 0.5, w * 0.2, h * 0.17, 2); rect(x + w * 0.7, y - h * 0.5, w * 0.2, h * 0.17, 2);
}
function treeAt(x, y, s, col) { noStroke(); fill(...INK, 24); ellipse(x, y, s * 0.6, s * 0.1); fill(122, 84, 58); rect(x - s * 0.05, y - s * 0.4, s * 0.1, s * 0.4); fill(...(col || BIN)); ellipse(x, y - s * 0.66, s * 0.56, s * 0.7); fill(255, 255, 255, 26); ellipse(x - s * 0.08, y - s * 0.74, s * 0.26, s * 0.36); }
function hillBand(x, w, y, amp, base, col, ph) { noStroke(); fill(...col); beginShape(); vertex(x, base); for (let i = 0; i <= 40; i++) vertex(x + (w * i) / 40, y - amp * Math.sin(i / 7 + (ph || 0)) - amp * 0.4 * Math.sin(i / 3.1 + 2 * (ph || 0))); vertex(x + w, base); endShape(CLOSE); }   // 丘
// ---- 音の道具（Web Audio）。クリックか Q で始まり、全体の音量は小さめ。最後にリミッターを通す
const MASTER = 0.08;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null, soundOn = false;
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
let toneBank = null;
function setBank(ps, vol) {              // 鳴りつづける成分の束。周波数と強さは、なめらかに動かす（ps が空なら静かに）
  if (!audioCtx) return; if (!toneBank) toneBank = [];
  while (toneBank.length < ps.length) { let o = audioCtx.createOscillator(), g = audioCtx.createGain(); g.gain.value = 0; o.connect(g); g.connect(masterOut.inlet); o.start(); toneBank.push({ o, g }); }
  let tot = 0, t = audioCtx.currentTime; for (let p of ps) tot += p[1];
  toneBank.forEach((b, i) => { if (i < ps.length) b.o.frequency.setTargetAtTime(Math.min(12000, ps[i][0]), t, 0.02); b.g.gain.setTargetAtTime(i < ps.length ? (Math.min(0.6, vol) * ps[i][1]) / tot : 0, t, 0.04); });
}
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : audioCtx ? '♪ 音：切（Q で入れる）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? INK : DIMC, 13); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? REND : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
