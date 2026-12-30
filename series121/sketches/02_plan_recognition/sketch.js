// ============================================
// 02 次の手順は？ ─ お茶のしたくを見て、「何を作っているか」と「次に何をするか」を同時に推定する。とばした手順にも気づく。
// 4 つの献立は、手順と「これが先」のつながりでできた小さな図。人は、いまできる手順から 1 つを同じ確率で選び、ときどき（確率 e で）うっかりとばす（模型）。
// ありうる進み方を全部おぼえておき、見た手順に合わないものを消していく。「先にするはずの手順」が見えないまま先へ進んだら、とばした、とわかる。
// 1〜9 か クリック 手順をする　F 終わる　← → とばす確率 e　N 別の人　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（障子と影：紙の白、うすずみ、柿色 = ロボット、青ねずみ = 人）
const WASHI = [233, 230, 222], PANEL = [252, 250, 245], INK = [44, 46, 58], DIMC = [94, 95, 106], LINEC = [213, 209, 199];   // 障子紙、白い紙、すみ、うすずみ、線
const KAKI = [228, 130, 68], KAKID = [162, 74, 20], PALK = [249, 222, 200], AOI = [88, 114, 150], AOID = [48, 74, 112], PALA = [212, 221, 234];   // 柿（ロボット）と、青ねずみ（人）
const KOKE = [120, 144, 100], SUMIRE = [146, 108, 140], KARASHI = [196, 158, 78], KAGE = [66, 72, 94], KIR = [196, 164, 124], OKC = [40, 108, 78], BADC = [178, 46, 46];   // こけ、すみれ、からし、影、木、よい、だめ
const FIVE = [KAKI, AOI, KOKE, SUMIRE, KARASHI];   // 行き先や品を見分ける 5 色

const ACT02 = ['水をくむ', '火にかける', '急須を出す', '茶葉を入れる', 'お湯をそそぐ', '湯のみを出す', '牛乳を入れる', 'こし器を出す', '粉を入れる'];
const MENU02 = [                         // ★ 献立：[手順, 先にする手順の一覧]
  { nm: '緑茶', steps: [[0, []], [1, [0]], [2, []], [3, [2]], [5, []], [4, [1, 3]]] },
  { nm: 'ミルクティー', steps: [[0, []], [1, [0]], [2, []], [3, [2]], [5, []], [4, [1, 3]], [6, [4, 5]]] },
  { nm: 'コーヒー', steps: [[0, []], [1, [0]], [7, []], [8, [7]], [5, []], [4, [1, 8, 5]]] },
  { nm: 'さ湯', steps: [[0, []], [1, [0]], [5, []], [4, [1, 5]]] },
];
const SKIP02 = 0.06, PACE02 = 1.7;       // ★ とばす確率 e（模型）と、1 手順の時間（秒）
let skip02 = SKIP02, seed02 = 1, show02 = { did: [], todo: [], menu: 0, ended: false }, mind02 = null, tick02 = 0, handX02 = 0.5;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart02(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart02() { skip02 = SKIP02; seed02 = 1; begin02(true); }
function begin02(play) {                 // play = 合成の人が、1 つの献立を作る
  seedRng(910 + seed02); let menu = seed02 === 1 ? 1 : rndInt(4), run = perform02(MENU02[menu], seed02 % 2 ? 0 : 0.05); if (seed02 % 2) { let c = run.done.slice(0, -1); run = { done: run.done.slice(), skipped: [] }; let k = c.indexOf(c.includes(3) ? 3 : 1); if (k >= 0) { run.skipped = [run.done[k]]; run.done.splice(k, 1); } }
  show02 = { did: [], todo: play ? run.done.slice() : [], menu: play ? menu : -1, ended: false }; mind02 = start02(); tick02 = 0;
}

// ---- 献立の図をたどる計算。状態 = 献立ごとの「すんだ手順」と「とばした手順」（番号の 2 進数の旗）
function ready02(m, past) { return m.steps.filter(([s, pre]) => !(past & (1 << s)) && pre.every((q) => past & (1 << q))).map((q) => q[0]); }   // いまできる手順
function start02() { return MENU02.map(() => new Map([['0,0', 1 / MENU02.length]])); }
function silent02(m, states, e) {        // だまってとばすぶんを広げる：見える手順をするか終わるかの、直前までの重み
  let q = new Map(states), order = [...q.keys()], i = 0, bits = (v) => { let n = 0; while (v) { n += v & 1; v >>= 1; } return n; }; order.sort((a, b) => bits(+a.split(',')[0]) - bits(+b.split(',')[0]));
  let todo = new Map(); for (let k of order) { let n = bits(+k.split(',')[0]); if (!todo.has(n)) todo.set(n, new Set()); todo.get(n).add(k); }
  for (let n = 0; n <= 9; n++) for (let k of todo.get(n) || []) { let [past, sk] = k.split(',').map(Number), r = ready02(m, past), p = q.get(k); if (e > 0) for (let s of r) { let k2 = (past | (1 << s)) + ',' + (sk | (1 << s)); q.set(k2, (q.get(k2) || 0) + (p * e) / r.length); if (!todo.has(n + 1)) todo.set(n + 1, new Set()); todo.get(n + 1).add(k2); } }
  return q;
}
function watch02(mind, act, e) {         // 手順 act を見た（act = −1 は「終わった」）。合わない進み方の重みは 0。返り値は直したあとの状態（どれにも合わなければ null）
  let tot = 0, out = MENU02.map((m, i) => { let q = silent02(m, mind[i], e), n = new Map(); for (let [k, p] of q) { let [past, sk] = k.split(',').map(Number), r = ready02(m, past), w = 0, key2 = k; if (act < 0) w = r.length ? 0 : p; else if (r.includes(act)) { w = (p * (1 - e)) / r.length; key2 = (past | (1 << act)) + ',' + sk; } if (w > 0) { n.set(key2, (n.get(key2) || 0) + w); tot += w; } } return n; });
  if (!(tot > 0)) return null; for (let n of out) for (let [k, p] of n) n.set(k, p / tot); out.like = tot; return out;
}
function menuProb02(mind) { return mind.map((n) => sumOf([...n.values()])); }
function skipProb02(mind) { return ACT02.map((_, s) => { let t = 0; for (let n of mind) for (let [k, p] of n) if (+k.split(',')[1] & (1 << s)) t += p; return t; }); }
function nextProb02(mind, e) { return rangeN(10).map((s) => { let q = watch02(mind, s === 9 ? -1 : s, e); return q ? q.like : 0; }); }   // 0〜8 次の手順、9 終わり
function perform02(m, e) { let past = 0, done = [], skipped = []; for (;;) { let r = ready02(m, past); if (!r.length) return { done, skipped }; let s = r[rndInt(r.length)]; past |= 1 << s; if (rnd() < e) skipped.push(s); else done.push(s); } }
function do02(s) { if (show02.ended) begin02(false); if (s >= 0 && show02.did.includes(s)) return; let q = watch02(mind02, s, Math.max(skip02, 0.002)); if (s < 0) show02.ended = true; else show02.did.push(s); show02.lost = !q; if (q) mind02 = q; }

function draw() {
  tick02 += frameSec(); if (autoOn || show02.todo.length) { if (tick02 > PACE02 * (show02.ended ? 2.4 : 1)) { tick02 = 0; if (show02.ended) { if (autoOn) { seed02++; begin02(true); } } else if (show02.todo.length) do02(show02.todo.shift()); else if (autoOn) do02(-1); } }
  shojiBg(); hudTitle('次の手順は？', '1〜9 か クリック 手順をする　F 終わる　← → とばす確率 e　N 別の人　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, h = height - 124, h1 = h * 0.47, pn = nextProb02(mind02, Math.max(skip02, 0.002)), ps = skipProb02(mind02); bench02(30, 84, W, h1, pn, ps); plans02(30, 100 + h1, W * 0.66, h - h1 - 16, ps); side02(48 + W * 0.66, 100 + h1, W * 0.34 - 18, h - h1 - 16, pn, ps); autoBadge(); drawSelfTest();
}
let bench02box = [];
function tool02(i, X, Y, s, on) {         // 台所の道具。on = もう使った
  noStroke(); let c = on ? AOI : [150, 150, 154]; fill(...KAGE, 30); ellipse(X, Y, s * 0.9, s * 0.12); fill(...c);
  if (i === 0) { rect(X - s * 0.4, Y - s * 0.1, s * 0.8, s * 0.1, 3); stroke(...c); strokeWeight(s * 0.09); noFill(); beginShape(); vertex(X - s * 0.2, Y - s * 0.1); vertex(X - s * 0.2, Y - s * 0.72); vertex(X + s * 0.14, Y - s * 0.72); vertex(X + s * 0.14, Y - s * 0.56); endShape(); noStroke(); if (on) { fill(140, 180, 214); ellipse(X + s * 0.14, Y - s * 0.34, s * 0.07, s * 0.24); } }
  else if (i === 1) { rect(X - s * 0.36, Y - s * 0.12, s * 0.72, s * 0.12, 3); rect(X - s * 0.26, Y - s * 0.56, s * 0.52, s * 0.4, s * 0.12); triangle(X + s * 0.24, Y - s * 0.4, X + s * 0.24, Y - s * 0.26, X + s * 0.42, Y - s * 0.52); noFill(); stroke(...c); strokeWeight(s * 0.05); arc(X, Y - s * 0.54, s * 0.4, s * 0.4, Math.PI, 2 * Math.PI); if (on) { noStroke(); fill(...KAKI); for (let k = -1; k <= 1; k++) triangle(X + k * s * 0.13 - s * 0.05, Y - s * 0.1, X + k * s * 0.13 + s * 0.05, Y - s * 0.1, X + k * s * 0.13, Y - s * 0.2); } }
  else if (i === 2) { ellipse(X, Y - s * 0.22, s * 0.56, s * 0.44); rect(X - s * 0.07, Y - s * 0.52, s * 0.14, s * 0.1, 3); triangle(X + s * 0.2, Y - s * 0.16, X + s * 0.2, Y - s * 0.32, X + s * 0.46, Y - s * 0.42); rect(X - s * 0.5, Y - s * 0.3, s * 0.26, s * 0.08, 3); }
  else if (i === 3) { rect(X - s * 0.2, Y - s * 0.56, s * 0.4, s * 0.56, 4); fill(...(on ? KOKE : [190, 190, 186])); rect(X - s * 0.2, Y - s * 0.4, s * 0.4, s * 0.22); fill(...PANEL); ellipse(X, Y - s * 0.29, s * 0.12, s * 0.16); }
  else if (i === 4) { rect(X - s * 0.1, Y - s * 0.24, s * 0.2, s * 0.06); noFill(); stroke(...(on ? [120, 168, 208] : c)); strokeWeight(s * 0.06); for (let k = -1; k <= 1; k++) line(X + k * s * 0.11, Y - s * 0.74, X + k * s * 0.09, Y - s * 0.32); noStroke(); fill(...c); arc(X, Y - s * 0.22, s * 0.56, s * 0.4, 0, Math.PI); }
  else if (i === 5) { rect(X - s * 0.18, Y - s * 0.42, s * 0.36, s * 0.4, s * 0.06); fill(...PANEL); rect(X - s * 0.18, Y - s * 0.32, s * 0.36, s * 0.05); }
  else if (i === 6) { beginShape(); vertex(X - s * 0.18, Y); vertex(X + s * 0.18, Y); vertex(X + s * 0.18, Y - s * 0.46); vertex(X, Y - s * 0.66); vertex(X - s * 0.18, Y - s * 0.46); endShape(CLOSE); fill(...PANEL); ellipse(X, Y - s * 0.22, s * 0.2, s * 0.2); }
  else if (i === 7) { triangle(X - s * 0.32, Y - s * 0.5, X + s * 0.32, Y - s * 0.5, X, Y - s * 0.12); rect(X - s * 0.2, Y - s * 0.1, s * 0.4, s * 0.1, 3); } else { rect(X - s * 0.24, Y - s * 0.5, s * 0.48, s * 0.5, s * 0.1); fill(...(on ? [120, 84, 60] : [184, 184, 182])); ellipse(X, Y - s * 0.26, s * 0.24, s * 0.24); }
}
function bench02(x, y, w, h, pn, ps) {
  sheet(x, y, w, h, 'お茶のしたく（影のこさ = 次にさわると思う確率）'); let top = y + h * 0.6, cw = (w - 190) / 9, s = Math.min(cw * 0.72, h * 0.3); bench02box = []; let last = show02.did[show02.did.length - 1], aim = last === undefined ? 0.5 : (last + 0.5) / 9; handX02 += (aim - handX02) * Math.min(1, frameSec() * 7);
  let px = x + 20 + handX02 * 9 * cw; personSide(px, top + h * 0.2, h * 0.68, AOI, 0, null); noStroke(); fill(...KIR); rect(x + 14, top, w - 28, h * 0.4 - 14, 3); fill(...mixCol(KIR, INK, 0.2)); rect(x + 14, top, w - 28, 7);
  ACT02.forEach((n, i) => { let X = x + 20 + (i + 0.5) * cw, on = show02.did.includes(i), b = [X - cw / 2 + 3, y + 36, cw - 6, h - 46]; bench02box.push(b); if (pn[i] > 0.01 && !show02.ended) { noStroke(); fill(...KAGE, 15 + 165 * pn[i]); ellipse(X, top + 6, cw * 0.94, h * 0.16 * (0.4 + pn[i])); fill(...KAKI, 255 * Math.min(1, pn[i] * 1.6)); rect(X - cw * 0.32 * pn[i], y + h - 26, cw * 0.64 * pn[i], 6, 3); } tool02(i, X, top + 5, s, on); say((i + 1) + ' ' + n, X, top + h * 0.17, INK, 13, CENTER); if (ps[i] > 0.6) { noFill(); stroke(...BADC); strokeWeight(3); ellipse(X, top - s * 0.3, s * 1.2, s * 1.2); say('とばした？', X, top - s * 0.98, BADC, 14, CENTER); } else if (pn[i] > 0.01 && !show02.ended) say(Math.round(pn[i] * 100) + ' %', X, y + h - 34, KAKID, 13, CENTER); });
  let rx = x + w - 84, ry = top + h * 0.3; robotSide(rx, ry, h * 0.42, -1, 0.8); let miss = argMax(ps), pr = menuProb02(mind02), nx = argMax(pn), t = show02.lost ? '知らない作り方です' : ps[miss] > 0.6 ? '「' + ACT02[miss] + '」は？' : show02.ended ? MENU02[argMax(pr)].nm + 'ですね' : pn[nx] > 0.45 ? (nx === 9 ? 'これで終わり？' : '次は「' + ACT02[nx] + '」') : 'まだわかりません'; sayTag(t, rx - 34, ry - h * 0.44, ps[miss] > 0.6 ? BADC : INK, PALK);
}
function plans02(x, y, w, h, ps) {       // 4 つの献立の図
  sheet(x, y, w, h, '献立の図（矢印 = 先にすること）'); let pr = menuProb02(mind02), rh = (h - 44) / 4;
  MENU02.forEach((m, r) => { let Y = y + 38 + rh * (r + 0.5), a = 0.25 + 0.75 * Math.min(1, pr[r] * 2), lev = {}; for (let [s, pre] of m.steps) lev[s] = pre.length ? 1 + Math.max(...pre.map((q) => lev[q])) : 0; let col = {}, cnt = {}; for (let [s] of m.steps) { cnt[lev[s]] = (cnt[lev[s]] || 0) + 1; } let used = {}; for (let [s] of m.steps) { let L = lev[s], k = (used[L] = (used[L] || 0) + 1); col[s] = [x + 236 + (L * (w - 306)) / 3, Y + (k - (cnt[L] + 1) / 2) * rh * 0.32]; }
    noStroke(); fill(...PALA, 160 * pr[r]); rect(x + 8, Y - rh / 2 + 2, w - 16, rh - 4, 4); say(m.nm, x + 18, Y - 2, INK, 15); hbar(x + 18, Y + 8, 88, 8, pr[r], AOI); say(Math.round(pr[r] * 100) + ' %', x + 112, Y + 17, INK, 13);
    for (let [s, pre] of m.steps) for (let q of pre) arrowTo(col[q][0] + 50, col[q][1], col[s][0] - 52, col[s][1], mixCol(PANEL, DIMC, a * 0.8), 1.4, 8);
    for (let [s] of m.steps) { let on = show02.did.includes(s), miss = ps[s] > 0.6 && !on, [X, YY] = col[s]; stroke(...mixCol(PANEL, miss ? BADC : INK, a)); strokeWeight(miss ? 2.5 : 1); fill(...mixCol(PANEL, on ? AOI : miss ? [250, 214, 210] : PANEL, a)); let bh = Math.min(24, rh * 0.3); rect(X - 50, YY - bh / 2, 100, bh, 4); say(ACT02[s], X, YY + 4.5, on ? PANEL : mixCol(PANEL, miss ? BADC : INK, Math.max(a, 0.6)), 12, CENTER); } });
}
function side02(x, y, w, h, pn, ps) {
  sheet(x, y, w, h, 'ロボットの推定'); let pr = menuProb02(mind02), bits = (p) => -sumOf(p.map((v) => (v > 0 ? v * Math.log2(v) : 0))); say('作っているもの', x + 18, y + 52, DIMC, 13); beliefBars(x + 18, y + 62, w - 36, h * 0.24, pr, ['緑茶', 'ミルクティー', 'コーヒー', 'さ湯'], FIVE, show02.menu);
  let y2 = y + 62 + h * 0.24 + 44; say('献立のわからなさ ' + fmtN(bits(pr)) + ' ビット', x + 18, y2, INK, 14); say('次の手順のわからなさ ' + fmtN(show02.ended ? 0 : bits(pn)) + ' ビット', x + 18, y2 + 22, INK, 14); say('太いわく = 本当', x + w - 18, y2, DIMC, 12, RIGHT); drawKnob('skip', x + 22, y2 + 64, w - 44, skip02, 0, 0.3, 'とばす確率 e（推定に入れる数）', fmtN(skip02, 2)); if (y2 + 100 < y + h) say('見た手順：' + show02.did.length + '　とばしたと思う数：' + fmtN(sumOf(ps), 1), x + 18, y2 + 94, DIMC, 13);
}
function mousePressed() { if (knobGrab()) { autoOn = false; skip02 = knobValue('skip'); redo02(); return false; } let i = bench02box.findIndex((b) => inBox(mouseX, mouseY, b)); if (i >= 0) { hand02(); do02(i); } return false; }
function mouseDragged() { if (knobHeld) { skip02 = knobValue('skip'); redo02(); } return false; }
function mouseReleased() { knobHeld = null; }
function hand02() { if (show02.todo.length || autoOn) begin02(false); autoOn = false; }   // 自分で動かすときは、まっさらな台所から
function redo02() { let d = show02.did, e = show02.ended; mind02 = start02(); for (let s of d) mind02 = watch02(mind02, s, Math.max(skip02, 0.002)) || mind02; if (e) mind02 = watch02(mind02, -1, Math.max(skip02, 0.002)) || mind02; }   // e を変えたら、見た手順を初めから考え直す
function keyPressed() {
  if (commonKey('plan-recognition', restart02)) return false;
  if (key >= '1' && key <= '9') { hand02(); do02(+key - 1); } else if (key === 'f' || key === 'F') { if (!show02.todo.length && !show02.ended) do02(-1); else { show02.todo = []; show02.ended = true; } } else if (key === RIGHT_ARROW) { skip02 = Math.min(0.3, skip02 + 0.02); redo02(); } else if (key === LEFT_ARROW) { skip02 = Math.max(0, skip02 - 0.02); redo02(); } else if (key === 'n' || key === 'N') { seed02++; begin02(true); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1 → 2 → 3 とすると、まだ 2 つの献立が残る。どの手順で 1 つに決まる？
// 2. 急須を出して（3）、茶葉を入れずにお湯をそそいで（5）みよう。ロボットは何と言う？
// 3. e を 0 に近づけると、図に合わない作り方をした人は「知らない作り方」になる。本当の台所では、どちらがよい？
// 4. MENU02 に、自分の家の作り方を 1 つ足してみよう。先にする手順の決まりは、本当に必要？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(77); let e = 0.12, all = MENU02.map((m) => { let out = []; let go = (past, seq, sk, p) => { let r = ready02(m, past); if (!r.length) { out.push([seq, sk, p]); return; } for (let s of r) { go(past | (1 << s), seq.concat(s), sk, (p * (1 - e)) / r.length); go(past | (1 << s), seq, sk | (1 << s), (p * e) / r.length); } }; go(0, [], 0, 0.25); return out; });
  check('それぞれの献立の、進み方の確率を全部足すと 1', all.every((a) => near(sumOf(a.map((q) => q[2])), 0.25, 1e-9))); let same = true, sk = true, tested = 0;
  for (let r = 0; r < 8; r++) { let run = perform02(MENU02[r % 4], 0.15), mind = start02(); for (let s of run.done) mind = watch02(mind, s, e); mind = watch02(mind, -1, e); let k = run.done.join(), hit = all.map((a) => a.filter((q) => q[0].join() === k)), z = sumOf(hit.map((a) => sumOf(a.map((q) => q[2])))), pr = menuProb02(mind), ps = skipProb02(mind); tested++; if (!hit.every((a, i) => near(sumOf(a.map((q) => q[2])) / z, pr[i], 1e-9))) same = false; for (let s = 0; s < 9; s++) if (!near(sumOf(hit.map((a) => sumOf(a.filter((q) => q[1] & (1 << s)).map((q) => q[2])))) / z, ps[s], 1e-9)) sk = false; }
  check('献立の推定 = 進み方の全列挙の答え（8 回ぶん）', same && tested === 8); check('とばした手順の推定も、全列挙と同じ', sk);
  let see = (L) => { let m = start02(); for (let s of L) m = watch02(m, s, 0.05); return m; }, a = see([0, 1]), pn = nextProb02(a, 0.05); check('次の手順の確率は、「終わり」も入れて足すと 1', near(sumOf(pn), 1, 1e-9)); let b = see([0, 1, 2, 4]); check('茶葉を見ないままお湯をそそいだら、とばしたとわかる', near(skipProb02(b)[3], 1, 1e-9) && skipProb02(b)[0] < 1e-9);
  check('ミルクを見たら、ミルクティーに決まる', near(menuProb02(see([0, 1, 5, 6]))[1], 1, 1e-9)); let n0 = watch02(see([]), 1, 0); check('とばさない人（e = 0）と決めると、水なしで火にかける人は説明できない', n0 === null && watch02(start02(), 1, 0.05) !== null);
  let win = 0; for (let r = 0; r < 60; r++) { let m = start02(), g = r % 4; for (let s of perform02(MENU02[g], 0).done) m = watch02(m, s, 0.05); m = watch02(m, -1, 0.05); if (argMax(menuProb02(m)) === g) win++; } check('とばさなかった人の献立は、最後にはかならず当たる', win === 60); rngPop(); reportSelfTest();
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
let shojiPic = null;
function shojiBg() {                     // 障子ごしの光：紙、組子の影、枝の影（大きさが変わったときだけ描き直す）
  if (!shojiPic || shojiPic.width !== width || shojiPic.height !== height) {
    if (shojiPic) shojiPic.remove(); shojiPic = createGraphics(width, height); shojiPic.background(...WASHI); let c = shojiPic.drawingContext, W = width, H = height, g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,252,242,0.9)'); g.addColorStop(1, 'rgba(196,200,210,0.55)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(66,72,94,0.075)'; for (let x = W * 0.045; x < W; x += W / 11) c.fillRect(x, 0, 7, H); for (let y = 24; y < H; y += H / 5.6) c.fillRect(0, y, W, 6);
    let twig = (x, y, a, L, w) => { if (L < 24) return; let X = x + L * Math.cos(a), Y = y + L * Math.sin(a); c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); if (L < 30) { c.beginPath(); c.ellipse(X, Y, 17, 6, a + 0.5, 0, 7); c.fill(); } twig(X, Y, a + 0.5, L * 0.66, w * 0.66); twig(X, Y, a - 0.32, L * 0.8, w * 0.66); };
    c.strokeStyle = c.fillStyle = 'rgba(66,72,94,0.055)'; c.lineCap = 'round'; twig(W + 10, H * 0.02, 2.75, W * 0.12, 13);
  }
  image(shojiPic, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出し（小さな障子の印）と、操作の説明
  noStroke(); fill(...INK); rect(28, 20, 22, 26, 2); fill(...PANEL); for (let i = 0; i < 4; i++) rect(30.5 + (i % 2) * 9, 22.5 + (i >> 1) * 11, 8, 10); fill(...KAKI); rect(39.5, 33.5, 8, 10); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 60, 41);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 66, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の白い紙と、やわらかい影（ttl = 見出し）
  noStroke(); fill(...KAGE, 22); rect(x + 7, y + 8, w, h, 4); fill(...KAGE, 26); rect(x + 3, y + 4, w, h, 4); fill(...PANEL); rect(x, y, w, h, 4);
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
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...PANEL); rect(x, y, w, 28, 4); fill(...(i === sel ? PANEL : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...AOI); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? KAKI : AOI)); ellipse(x + w * u, y, 16, 16);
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
// ---- 絵の道具：人（青ねずみ）とロボット（あんどんの形）。Top = 上から、Side = 横から。th = 向き（ラジアン）
function castShade(x, y, r) { let c = drawingContext; c.save(); c.strokeStyle = css(KAGE, 0.2); c.lineCap = 'round'; c.lineWidth = r * 1.7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + r * 2.6, y + r * 1.8); c.stroke(); c.restore(); }
function personTop(x, y, th, k, col, gait) {   // 上から見た人。(x, y) = 画面の場所、k = 1 m のピクセル数、gait = 足の動き
  castShade(x, y, 0.18 * k); push(); translate(x, y); rotate(th); noStroke(); if (gait !== undefined && gait !== null) { let q = Math.sin(gait) * 0.14 * k; fill(...INK); ellipse(q, -0.09 * k, 0.24 * k, 0.1 * k); ellipse(-q, 0.09 * k, 0.24 * k, 0.1 * k); }
  fill(...(col || AOI)); ellipse(0, 0, 0.29 * k, 0.54 * k); fill(56, 52, 56); ellipse(0.01 * k, 0, 0.25 * k, 0.24 * k); fill(...PANEL); triangle(0.22 * k, 0, 0.1 * k, -0.06 * k, 0.1 * k, 0.06 * k); pop();
}
function robotTop(x, y, th, k, lit) {    // 上から見たロボット：四角いあんどん。lit = 明かりの強さ 0〜1
  castShade(x, y, 0.25 * k); if (lit === undefined) lit = 0.7; let c = drawingContext; c.save(); let g = c.createRadialGradient(x, y, 0.1 * k, x, y, 0.62 * k); g.addColorStop(0, 'rgba(255,190,110,' + 0.6 * lit + ')'); g.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 0.62 * k, 0, 7); c.fill(); c.restore();
  push(); translate(x, y); rotate(th); noStroke(); fill(...INK); rect(-0.27 * k, -0.27 * k, 0.54 * k, 0.54 * k, 0.09 * k); fill(...mixCol(KAKI, [255, 214, 150], lit * 0.5)); rect(-0.22 * k, -0.22 * k, 0.44 * k, 0.44 * k, 0.05 * k); fill(...INK); rect(-0.22 * k, -0.02 * k, 0.3 * k, 0.04 * k); rect(0.08 * k, -0.22 * k, 0.05 * k, 0.44 * k); fill(255, 250, 230); ellipse(0.17 * k, -0.1 * k, 0.07 * k, 0.1 * k); ellipse(0.17 * k, 0.1 * k, 0.07 * k, 0.1 * k); pop();
}
function personSide(x, y, s, col, dir, gait) {   // 横から見た人。(x, y) = 足もと、s = 高さ、dir = −1 左向き、1 右向き、0 正面、2 うしろ姿
  let q = gait === undefined || gait === null ? 0 : Math.sin(gait) * s * 0.11, back = dir === 2, d = back ? 0 : dir || 0; noStroke(); fill(...KAGE, 34); ellipse(x, y, s * 0.5, s * 0.08); stroke(...INK); strokeWeight(s * 0.075); line(x - s * 0.03, y - s * 0.36, x - s * 0.05 - q, y - s * 0.03); line(x + s * 0.03, y - s * 0.36, x + s * 0.05 + q, y - s * 0.03); noStroke();
  fill(...(col || AOI)); beginShape(); vertex(x - s * 0.1, y - s * 0.76); vertex(x + s * 0.1, y - s * 0.76); vertex(x + s * 0.16, y - s * 0.28); vertex(x - s * 0.16, y - s * 0.28); endShape(CLOSE); stroke(...mixCol(col || AOI, INK, 0.25)); strokeWeight(s * 0.06); line(x + d * s * 0.02, y - s * 0.68, x + d * s * 0.09 + q * 0.6, y - s * 0.4); noStroke();
  fill(238, 208, 182); ellipse(x, y - s * 0.87, s * 0.2, s * 0.23); fill(56, 52, 56); if (back) ellipse(x, y - s * 0.88, s * 0.22, s * 0.23); arc(x - d * s * 0.012, y - s * 0.885, s * 0.22, s * 0.23, Math.PI, 2 * Math.PI); if (d) triangle(x - d * s * 0.108, y - s * 0.885, x - d * s * 0.108, y - s * 0.78, x - d * s * 0.01, y - s * 0.885);
}
function robotSide(x, y, s, dir, lit) {  // 横から見たロボット：車のついた、あんどん
  let d = dir || 0, w = s * 0.46; if (lit === undefined) lit = 0.7; noStroke(); fill(...KAGE, 34); ellipse(x, y, s * 0.6, s * 0.08); let c = drawingContext; c.save(); let g = c.createRadialGradient(x, y - s * 0.5, s * 0.1, x, y - s * 0.5, s * 0.75); g.addColorStop(0, 'rgba(255,186,104,' + 0.5 * lit + ')'); g.addColorStop(1, 'rgba(255,186,104,0)'); c.fillStyle = g; c.fillRect(x - s, y - s * 1.3, s * 2, s * 1.4); c.restore();
  fill(...INK); ellipse(x - w * 0.3, y - s * 0.05, s * 0.12, s * 0.12); ellipse(x + w * 0.3, y - s * 0.05, s * 0.12, s * 0.12); rect(x - w * 0.56, y - s * 0.16, w * 1.12, s * 0.08, 3); rect(x - w * 0.5, y - s * 0.86, w, s * 0.72, 4); rect(x - w * 0.6, y - s * 0.9, w * 1.2, s * 0.07, 3); fill(...mixCol(KAKI, [255, 216, 156], lit * 0.75)); rect(x - w * 0.42, y - s * 0.81, w * 0.84, s * 0.62, 2);
  stroke(...INK, 120); strokeWeight(1.2); line(x - w * 0.42, y - s * 0.4, x + w * 0.42, y - s * 0.4); line(x - w * 0.14, y - s * 0.4, x - w * 0.14, y - s * 0.19); line(x + w * 0.14, y - s * 0.4, x + w * 0.14, y - s * 0.19); noStroke(); fill(...INK); ellipse(x + d * w * 0.16 - w * 0.16, y - s * 0.6, s * 0.05, s * 0.1); ellipse(x + d * w * 0.16 + w * 0.16, y - s * 0.6, s * 0.05, s * 0.1);
}
function sayTag(s, x, y, col, bgc) {      // ふきだしの札。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 18; x = clampv(x, w / 2 + 4, width - w / 2 - 4); noStroke(); fill(...(bgc || PANEL)); rect(x - w / 2, y - 30, w, 24, 4); triangle(x - 5, y - 7, x + 5, y - 7, x, y); say(s, x, y - 13, col || INK, 13, CENTER);
}
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
function beliefBars(x, y, w, h, b, names, cols, mark) {   // 推定（確率）を影の柱で。mark = 本当の番号
  let n = b.length, bw = w / n; for (let i = 0; i < n; i++) { noStroke(); fill(...KAGE, 20); rect(x + i * bw + 3, y, bw - 6, h, 2); fill(...cols[i % cols.length]); let hh = Math.max(2, h * b[i]); rect(x + i * bw + 3, y + h - hh, bw - 6, hh, 2); say(names[i], x + (i + 0.5) * bw, y + h + 16, i === mark ? INK : DIMC, 12, CENTER); if (i === mark) { noFill(); stroke(...INK); strokeWeight(1.6); rect(x + i * bw + 3, y, bw - 6, h, 2); } }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? KAKID : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
