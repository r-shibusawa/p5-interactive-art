// ============================================
// 14 足音のリズム 🔊 ─ 04 の中枢パターン生成器（結合した 4 つの位相の振動子）で四つ足を歩かせ、足が地面に着くたびに、脚ごとにちがう音を鳴らす
// 歩く（walk）：4 つの足音が等間隔（タ・タ・タ・タ）。速歩（trot）：対角の 2 本が同時（タン・タン）。駆ける（gallop）：かたまって（タタ・タタ）
// 足が着く瞬間 = 位相が 1 周して 0 をこえた瞬間（そこから duty の間は地面に着いている）
// クリックまたはキー 音を出す（最初の 1 回）/ 1 歩く 2 速歩 3 駆ける / ↑↓ 速さ / ← → 結合の強さ K / M 音を消す ⇔ 出す / R ばらばらの位相から
// 音量は控えめ（MASTER は 0.2 以下）
// ============================================

const NOTE_HZ = [523.25, 392.0, 293.66, 220.0];   // ★ 脚ごとの音の高さ（左前・右前・左後・右後）
const LIMB_COL14 = [[28, 84, 170], [198, 42, 38], [36, 128, 68], [214, 116, 16]];   // 脚の色
let gait14 = 0, speed14 = 1, kc14 = 2, th14 = [0, 0, 0, 0], prevU = [0, 0, 0, 0], roll = [], mute = false, t14 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { seedRng(14); th14 = [0, 1, 2, 3].map(() => rnd() * 2 * Math.PI); prevU = th14.map(unitPhase); roll = []; t14 = 0; }
function unitPhase(t) { return (((t / (2 * Math.PI)) % 1) + 1) % 1; }
function stepCpg(th, prev, gi, spd, K, dt, onTouch) {   // ★ CPG を dt 進めて、足が着いた脚を onTouch(i) で知らせる
  let G = GAIT_LIST[gi], nt = cpgStep(th, 2 * Math.PI * G.hz * spd, K, G.psi, dt);
  for (let i = 0; i < 4; i++) { let u = unitPhase(nt[i]); if (u < prev[i] - 0.5) onTouch(i); prev[i] = u; }   // 位相が 1 → 0 にもどった = 着地
  return nt;
}

function draw() {
  gymFloor();
  let G = GAIT_LIST[gait14];
  hudTitle('足音のリズム：CPG の 4 本の脚が地面に着くたびに、脚ごとにちがう音', 'クリックまたはキー 音を出す　1 歩く　2 速歩　3 駆ける　↑↓ 速さ　← → 結合の強さ K　M 音を消す ⇔ 出す　R ばらばらの位相から　（音量は控えめ）');
  for (let k = 0; k < 4; k++) {
    t14 += 1 / 240;
    th14 = stepCpg(th14, prevU, gait14, speed14, kc14, 1 / 240, (i) => {
      roll.push([t14, i]); if (!mute) playTone(NOTE_HZ[i], 0.25, 0.18, i < 2 ? 'triangle' : 'sine');
    });
  }
  while (roll.length && roll[0][0] < t14 - 4) roll.shift();
  // ---- 四つ足（04 と同じ描き方）
  let bx = 330, by = 260;
  stroke(...INK); strokeWeight(3); fill(...PANEL); rect(bx - 150, by - 40, 300, 50, 18);
  noStroke(); fill(...INK); circle(bx + 175, by - 45, 46);
  for (let i of [1, 3, 0, 2]) {
    let hipX = bx + (i < 2 ? 110 : -110), u = unitPhase(th14[i]), st = u < G.duty;
    let s = st ? 0.5 - u / G.duty : -0.5 + (u - G.duty) / (1 - G.duty), lift = st ? 0 : Math.sin((Math.PI * (u - G.duty)) / (1 - G.duty)) * 30;
    let fx = hipX + s * 90, fy = by + 120 - lift, kx = (hipX + fx) / 2 + (i < 2 ? -14 : 14), ky = by + 60 - lift / 2;
    stroke(...LIMB_COL14[i], i % 2 ? 110 : 255); strokeWeight(i % 2 ? 6 : 8); line(hipX, by, kx, ky); line(kx, ky, fx, fy);
    let just = roll.length && roll.some((r) => r[1] === i && t14 - r[0] < 0.12);
    noStroke(); fill(...(st ? LRED : LIMB_COL14[i]), i % 2 ? 110 : 255); circle(fx, fy, just ? 26 : 14);
  }
  stroke(...INK); strokeWeight(2); line(60, by + 127, 620, by + 127);
  // ---- 楽譜（ピアノロール）：最近 4 秒の足音
  let gx = 60, gy = 470, gw = 1160, rh = 46;
  note('足音の楽譜（最近 4 秒、右が今）　● = 足が着いた瞬間 = 音', gx, gy - 14, INK, 15);
  for (let i = 0; i < 4; i++) {
    stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(gx + 70, gy + i * rh, gw - 70, rh - 6, 4);
    note(LIMB_NAMES[i] + '（' + Math.round(NOTE_HZ[i]) + ' Hz）', gx - 40, gy + i * rh + 26, LIMB_COL14[i], 13);
  }
  for (let [t, i] of roll) { let x = gx + 70 + ((t - (t14 - 4)) / 4) * (gw - 70); noStroke(); fill(...LIMB_COL14[i]); circle(x, gy + i * rh + (rh - 6) / 2, 16); }
  // ---- 数字
  panelBox(700, 110, 540, 220);
  note('いまの歩き方：' + G.name, 716, 140, INK, 18);
  note('リズム ' + fmtN(G.hz * speed14, 2) + ' 周/秒　結合の強さ K = ' + kc14 + '　位相差のずれ ' + fmtN(cpgErr(th14, G.psi), 3) + ' rad', 716, 170, INK, 14);
  let order = roll.slice(-4).map((r) => LIMB_NAMES[r[1]]).join(' → ');
  note('最近の足音の順：' + (order || '（まだ）'), 716, 198, CBLUE, 14);
  note('ずらし ψ（1 周 = 1）：' + G.psi.map((v, i) => LIMB_NAMES[i] + ' ' + v).join('、'), 716, 226, DIMC, 13);
  note(audioCtx && audioCtx.state === 'running' ? (mute ? '音を消しています（M）' : '音が出ています（音量は控えめ）') : 'クリックすると音が出ます', 716, 262, audioCtx && audioCtx.state === 'running' && !mute ? CGREEN : CORNG, 15);
  note('速歩では左前と右後・右前と左後が同時 → 2 つの音が重なる', 716, 296, DIMC, 13);
  drawSelfTest();
}
function mousePressed() { startAudio(); }
function keyPressed() {
  startAudio();
  if (key === '1' || key === '2' || key === '3') gait14 = +key - 1;
  if (key === UP_ARROW) speed14 = Math.min(2, Math.round((speed14 + 0.1) * 10) / 10);
  if (key === DOWN_ARROW) speed14 = Math.max(0.4, Math.round((speed14 - 0.1) * 10) / 10);
  if (key === RIGHT_ARROW) kc14 = Math.min(6, kc14 + 0.5);
  if (key === LEFT_ARROW) kc14 = Math.max(0, kc14 - 0.5);
  if (key === 'm' || key === 'M') mute = !mute;
  if (key === 'r' || key === 'R') restart();
  return false;
}

// やってみよう
// 1. 1・2・3 を切りかえて、目をつぶって聞いてみよう。音だけで歩き方がわかる？
// 2. ← で K = 0 にして R。足音はばらばらのまま。K を上げると、何秒でそろったリズムになる？
// 3. ★ NOTE_HZ を「ド・ミ・ソ・ド」に変えると、歩くたびに和音のメロディに
// 4. ★ GAIT_LIST の walk の ψ を変えて、自分だけの歩き方（とリズム）を作ろう

// ---- 自己テスト（音は鳴らさない）
function selfTest() {
  selfTestResults = [];
  let run = (gi, secs) => { let th = [0, 1, 2, 3], prev = th.map(unitPhase), ev = [], t = 0; for (let k = 0; k < secs * 240; k++) { t += 1 / 240; th = stepCpg(th, prev, gi, 1, 2, 1 / 240, (i) => ev.push([t, i])); } return ev; };
  let w = run(0, 12), last = w.filter((e) => e[0] > 9);
  let cnt = [0, 1, 2, 3].map((i) => last.filter((e) => e[1] === i).length);
  check('歩く：そろったあと（9〜12 秒、3 周）、どの脚も 1 周に 1 回だけ着地（各 3 回）', cnt.every((c) => c === 3));
  let seq = last.slice(0, 4).map((e) => e[1]), start = seq.indexOf(0), rot = seq.slice(start).concat(seq.slice(0, start));
  check('歩く：着地の順は 左前 → 左後 → 右前 → 右後（ψ が大きい脚ほど先に 1 周する）', rot.join() === '0,2,1,3');
  let gaps = []; for (let k = 1; k < 4; k++) gaps.push(last[k][0] - last[k - 1][0]);
  check('歩く：足音は等間隔（1/4 周ずつ、誤差 < 0.02 秒）', gaps.every((g) => Math.abs(g - 1 / (4 * GAIT_LIST[0].hz)) < 0.02));
  let tr = run(1, 12).filter((e) => e[0] > 9), lf = tr.filter((e) => e[1] === 0), rh = tr.filter((e) => e[1] === 3);
  check('速歩：対角の脚（左前と右後）は同時に着地（差 < 0.02 秒）', lf.length >= 3 && lf.every((e, k) => rh[k] && Math.abs(rh[k][0] - e[0]) < 0.02));
  reportSelfTest();
}

// ==================================================
// ここから下は「歩く・つかむの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（体育館：明るい木の床、こげ茶の文字、コートの青い線と赤い線）
const BG = [238, 218, 182];              // 背景（体育館の床）
const INK = [62, 40, 24];                // 文字（こげ茶）
const CBLUE = [28, 84, 170], LRED = [198, 42, 38], CGREEN = [36, 128, 68], CORNG = [214, 116, 16], CPURP = [118, 64, 160];
const DIMC = [118, 92, 66], PANEL = [250, 240, 220], LINEC = [196, 166, 124], PLANK = [228, 204, 162];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function wrapPi(a) { a = a % (2 * Math.PI); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; return a; }   // −π〜π に
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let floorBuf = null;
function gymFloor() {                   // 体育館の床板（一度だけ描いて使い回す）
  if (!floorBuf || floorBuf.width !== width || floorBuf.height !== height) {
    floorBuf = createGraphics(width, height); floorBuf.background(...BG); floorBuf.noStroke();
    for (let r = 0; r * 36 < height; r++) {
      let off = (r * 157) % 420;
      for (let x = -off; x < width; x += 420) {
        let k = Math.sin(r * 12.9 + x * 0.037) * 0.5 + 0.5;    // 板ごとに少しだけ色をかえる（乱数は使わない）
        floorBuf.fill(BG[0] - 4 * k, BG[1] - 4 * k, BG[2] - 5 * k); floorBuf.rect(x, r * 36, 420, 36);
        floorBuf.fill(...PLANK); floorBuf.rect(x, r * 36, 2, 36);
      }
      floorBuf.fill(...PLANK); floorBuf.rect(0, r * 36, width, 1);
    }
  }
  image(floorBuf, 0, 0);
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
// ---- 4 次のルンゲ–クッタ法：s' = f(s) を dt だけ進める（s は数の配列）
function rk4(f, s, dt) {
  let n = s.length, add = (a, b, h) => { let o = new Array(n); for (let i = 0; i < n; i++) o[i] = a[i] + h * b[i]; return o; };
  let k1 = f(s), k2 = f(add(s, k1, dt / 2)), k3 = f(add(s, k2, dt / 2)), k4 = f(add(s, k3, dt));
  let o = new Array(n); for (let i = 0; i < n; i++) o[i] = s[i] + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return o;
}
// ---- 中枢パターン生成器（CPG）：4 本の脚それぞれの位相の振動子 θ_i を結合する（蔵本モデルの形）
// θ_i' = ω + K Σ_j sin(θ_j − θ_i − (ψ_j − ψ_i))。ψ = 歩き方ごとの「ずらし」（1 周 = 1）。結合が位相差を ψ の差にそろえる
const LIMB_NAMES = ['左前', '右前', '左後', '右後'];
const GAIT_LIST = [                     // ★ 歩き方ごとの位相のずらし（左前, 右前, 左後, 右後）。1 周を 1 として
  { name: '歩く（walk）', psi: [0, 0.5, 0.75, 0.25], duty: 0.75, hz: 1.0 },
  { name: '速歩（trot）', psi: [0, 0.5, 0.5, 0], duty: 0.5, hz: 1.6 },
  { name: '駆ける（gallop）', psi: [0, 0.1, 0.6, 0.7], duty: 0.35, hz: 2.4 },
];
function cpgDeriv(th, om, K, psi) {
  let n = th.length, d = new Array(n);
  for (let i = 0; i < n; i++) { let s = om; for (let j = 0; j < n; j++) if (j !== i) s += K * Math.sin(th[j] - th[i] - 2 * Math.PI * (psi[j] - psi[i])); d[i] = s; }
  return d;
}
function cpgStep(th, om, K, psi, dt) { return rk4((q) => cpgDeriv(q, om, K, psi), th, dt); }
function cpgErr(th, psi) {             // 位相差のずれ（ラジアン）のいちばん大きいもの（左前を基準に）
  let e = 0; for (let i = 1; i < th.length; i++) e = Math.max(e, Math.abs(wrapPi(th[i] - th[0] - 2 * Math.PI * (psi[i] - psi[0]))));
  return e;
}
function inStance(th, duty) { let u = (((th / (2 * Math.PI)) % 1) + 1) % 1; return u < duty; }   // 位相の最初の duty の間、足が地面に着く
// ---- 音の道具（Web Audio）。全体の音量 MASTER は 0.2 以下
const MASTER = 0.12;                   // ★ 全体の音量（0.2 以下にしておく）
let audioCtx = null, masterOut = null;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    masterOut = audioCtx.createGain(); masterOut.gain.value = Math.min(0.2, MASTER); masterOut.connect(audioCtx.destination);
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
}
function playTone(freq, vol, dur, wave, delay) {   // 1 つの音：すぐ立ち上がって指数的に消える
  if (!audioCtx || audioCtx.state !== 'running') return;
  let now = audioCtx.currentTime + (delay || 0), gn = audioCtx.createGain(), v = clampv(vol, 0.001, 1);
  gn.gain.setValueAtTime(0.0005, now); gn.gain.exponentialRampToValueAtTime(v, now + 0.01); gn.gain.exponentialRampToValueAtTime(0.0005, now + dur); gn.connect(masterOut);
  let o = audioCtx.createOscillator(); o.type = wave || 'triangle'; o.frequency.setValueAtTime(clampv(freq, 30, 8000), now);
  o.connect(gn); o.start(now); o.stop(now + dur + 0.05);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? CGREEN : LRED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
