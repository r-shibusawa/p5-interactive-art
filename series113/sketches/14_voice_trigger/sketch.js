// ============================================
// 14 声の入り口 ─ 音の「大きさ」と「長さ」だけで、話し始めを見つける。境目 θ より大きい音が、D ミリ秒つづいたら、ガラスの戸が開く。
// 戸を閉める音や机をたたく音は、大きいが短い。D を長くすると、まちがいはへる。長くしすぎると、声の途切れで取りのがす。
// 右の図は ROC 曲線：θ を動かしたときの「まちがって開く割合」と「声で開く割合」。はじめは合成の音の大きさ。M でマイク（録音・送信・ことばの聞きとりはしない）。
// ← → 境目 θ　↑ ↓ 長さ D　Z まわりの音：静か／にぎやか　N 別の合成の音　M マイク 入／切　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（電子部品とガラス：深い青緑の基板、銅の線、乳白のガラス、レモン色の信号）
const MILK = [226, 237, 234], PALE = [222, 240, 236];                    // 背景（乳白のガラス）、暗い所の文字
const INK = [14, 50, 58], BOARD = [10, 56, 62];                          // 文字、基板
const TEAL = [16, 108, 114], COPPER = [184, 92, 44], LEMON = [240, 214, 66], PLUM = [126, 82, 140], SKYB = [56, 122, 178], OKC = [16, 116, 78], BADC = [192, 40, 46];
const DIMC = [76, 100, 104], PANEL = [247, 252, 250], LINEC = [184, 207, 203];

const FS14 = 100;                        // 1 秒に 100 回、大きさ（デシベル）を見る
const FLOOR14 = [-52, -38];              // ★ まわりの音の大きさ（静か・にぎやか）。声や物音の大きさも、この教材で決めた数
const HOLD14 = 0.35, BACK14 = 6;         // 閉じるまで待つ秒、閉じるときは境目より 6 デシベル下（ばたつきを防ぐ）
let theta14 = -34, need14 = 120, busy14 = 0, seed14 = 1, gate14 = null, lev14 = [], clips14 = null, roc14 = null, key14 = '', acc14 = 0, tm14 = 0, clock14 = 0, tape14 = [], pos14 = 0, open14 = 0, evs14 = [];
let micReady = false, micMsg14 = '合成の音', micStream14 = null, micNode14 = null, micBuf14 = null, micAsk14 = 0, micCtx14 = null, micDb14 = -100;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart14(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart14() { if (micStream14 || micMsg14 !== '合成の音') stopMic14(); theta14 = -34; need14 = 120; busy14 = 0; seed14 = 1; clock14 = 0; renew14(); }
function renew14() { clips14 = makeClips14(seed14, 120, busy14); gate14 = newGate14(); lev14 = []; evs14 = []; open14 = 0; tm14 = 0; acc14 = 0; pos14 = 0; tape14 = []; for (let i = 0; i < 12; i++) { let c = clips14[(i * 5 + 1) % clips14.length]; for (let v of c.db) tape14.push([v, c.kind]); } key14 = ''; }
// ---- 合成の音の大きさ。kind：0 = 何もなし、1 = 物音（大きいが短い）、2 = 声（ゆれながら続く）
function makeClips14(seed, n, busy) {
  rngPush(1400 + seed); let out = []; for (let i = 0; i < n; i++) { let kind = i % 2 ? 2 : i % 4 ? 0 : 1, f = FLOOR14[busy], a = [], slow = 0; for (let k = 0; k < 160; k++) { slow = 0.93 * slow + 0.9 * randn(); a.push(f + slow + 1.2 * randn()); }
    let up = (k, v) => { if (k >= 0 && k < 160) a[k] = 10 * Math.log10(Math.pow(10, a[k] / 10) + Math.pow(10, v / 10)); };   // 音の強さどうしを足す
    if (kind === 1) for (let q = 0, m = 1 + rndInt(3); q < m; q++) { let s = 15 + rndInt(120), L = 3 + rndInt(13), v = -20 + 6 * randn(); for (let k = 0; k < L; k++) up(s + k, v - k * 1.2); }
    if (kind === 2) { let s = 20 + rndInt(40), L = 60 + rndInt(50), v = -28 + 7 * randn(), p = rnd() * 6.28, r = 0.2 + 0.1 * rnd(); for (let k = 0; k < L; k++) up(s + k, v + 5 * Math.sin(k * r + p) - 3 + 1.5 * randn() - (k < 4 ? 8 - 2 * k : 0)); } out.push({ kind, db: a }); } rngPop(); return out;
}
// ---- 戸のしくみ：境目より大きい音が need 続いたら開く。境目 − 6 より小さい音が HOLD 続いたら閉じる
function newGate14() { return { on: false, up: 0, down: 0 }; }
function stepGate14(g, db, th, nd) { if (!g.on) { g.up = db > th ? g.up + 1 : 0; if (g.up >= Math.max(1, nd)) { g.on = true; g.down = 0; return 1; } } else { g.down = db < th - BACK14 ? g.down + 1 : 0; if (g.down >= HOLD14 * FS14) { g.on = false; g.up = 0; return -1; } } return 0; }
function score14(db, nd) {               // 1 つの音の点数：「続けて nd 回の中で、いちばん小さい音」の、最大。θ がこれより小さければ、戸は開く
  let w = Math.max(1, nd), best = -1e9, q = [], a = 0; for (let i = 0; i < db.length; i++) { while (q.length > a && db[q[q.length - 1]] >= db[i]) q.pop(); q.push(i); if (q[a] <= i - w) a++; if (i >= w - 1 && db[q[a]] > best) best = db[q[a]]; } return best;   // q = 小さい順の列（窓の中の最小が、いつも先頭）
}
function rocOf14(cl, nd) { let s = cl.map((c) => ({ v: score14(c.db, nd), y: c.kind === 2 })), P = s.filter((q) => q.y).length, N = s.length - P, o = s.slice().sort((a, b) => b.v - a.v), pts = [[0, 0]], tp = 0, fp = 0; for (let i = 0; i < o.length; ) { let v = o[i].v; while (i < o.length && o[i].v === v) { if (o[i].y) tp++; else fp++; i++; } pts.push([fp / N, tp / P]); } let auc = 0; for (let i = 1; i < pts.length; i++) auc += ((pts[i][0] - pts[i - 1][0]) * (pts[i][1] + pts[i - 1][1])) / 2; return { s, pts, auc }; }
function at14(s, th) { let tp = 0, fp = 0, P = 0, N = 0; for (let q of s) { if (q.y) { P++; if (q.v > th) tp++; } else { N++; if (q.v > th) fp++; } } return [fp / N, tp / P]; }
function dbOf14(buf) { let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i]; return Math.max(-90, 10 * Math.log10(s / buf.length + 1e-12)); }   // 波 → 大きさ（デシベル、いっぱいの振れが 0 の側）
function getMicLevel() { return micReady ? clampv((micDb14 + 90) / 90, 0, 1) : 0; }
async function startMic14() {            // 使うのは大きさだけ。録音も送信もしない。スピーカーにもつながない
  let my = ++micAsk14; micMsg14 = 'マイクの許可を待っています…'; try { let st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); if (my !== micAsk14) { st.getTracks().forEach((t) => t.stop()); return; }
    if (!micCtx14) micCtx14 = new (window.AudioContext || window.webkitAudioContext)(); micCtx14.resume(); micStream14 = st; micNode14 = micCtx14.createAnalyser(); micNode14.fftSize = 512; micCtx14.createMediaStreamSource(st).connect(micNode14); micBuf14 = new Float32Array(512); micReady = true; micMsg14 = 'マイク（大きさだけ。録音しない）'; lev14 = []; evs14 = []; gate14 = newGate14(); } catch (e) { if (my === micAsk14) micMsg14 = 'マイクが使えないので、合成の音'; }
}
function stopMic14() { micAsk14++; if (micStream14) micStream14.getTracks().forEach((t) => t.stop()); micStream14 = null; micNode14 = null; micReady = false; micMsg14 = '合成の音'; lev14 = []; gate14 = newGate14(); }

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; clock14 += dt; acc14 += dt; if (autoOn && !micReady) { let v = [120, 0, 120, 300][Math.floor(clock14 / 9) % 4]; if (need14 !== v) need14 = v; }
  while (acc14 >= 1 / FS14) { acc14 -= 1 / FS14; tm14 += 1 / FS14; let db, kind = -1; if (micReady && micNode14) { micNode14.getFloatTimeDomainData(micBuf14); db = micDb14 = dbOf14(micBuf14); } else { let q = tape14[pos14]; pos14 = (pos14 + 1) % tape14.length; db = q[0]; kind = q[1]; } let e = stepGate14(gate14, db, theta14, Math.round((need14 * FS14) / 1000)); if (e === 1) { evs14.push([tm14, kind]); if (evs14.length > 6) evs14.shift(); } lev14.push([db, gate14.on, kind]); if (lev14.length > 420) lev14.shift(); }
  open14 += ((gate14.on ? 1 : 0) - open14) * (1 - Math.exp(-dt / 0.09)); let now = lev14.length ? lev14[lev14.length - 1] : [-60, false, 0];
  milkBg(); hudTitle('声の入り口', '← → 境目 θ　↑ ↓ 長さ D　Z まわりの音　N 別の合成の音　M マイク 入／切　A 自動　R はじめから　S 画像を保存　（大きさと長さだけ。ことばは聞きとらない）');
  let x = 40, y = 90, w = width * 0.6, h = height - 138, gx = x + w * 0.66, H = h * 0.6, Y = (d) => y + 60 + (H - 70) * (1 - clampv((d + 70) / 65, 0, 1));
  boardBox(x, y, w, h, () => {
    let n = lev14.length, bw = (gx - x - 60) / 420; softDot(gx + (x + w - gx) * 0.5, y + H * 0.55, 210, LEMON, 0.06 + 0.8 * open14);
    for (let i = 0; i < n; i += 3) { let q = lev14[i], m = Math.max(q[0], (lev14[i + 1] || q)[0], (lev14[i + 2] || q)[0]), bx = gx - 40 - (n - i) * bw, yy = Y(m), over = m > theta14; noStroke(); fill(...(q[1] ? LEMON : over ? [244, 160, 108] : [130, 186, 186]), q[1] ? 240 : 190); rect(bx, yy, bw * 3 - 1, y + H - yy, 1.5); }
    let ty = Y(theta14); stroke(255, 255, 255, 220); strokeWeight(2); drawingContext.setLineDash([7, 6]); line(x + 20, ty, gx - 20, ty); drawingContext.setLineDash([]); noStroke(); fill(6, 40, 48, 190); rect(x + 20, ty - 27, 156, 22, 6); say('境目 θ ' + fmtN(theta14, 0) + ' デシベル', x + 28, ty - 11, PALE, 13.5); say('音の大きさ（4 秒ぶん）　' + micMsg14, x + 24, y + 32, micReady ? LEMON : PALE, 15);
    // ---- ガラスの戸
    let dw = (x + w - gx - 36) / 2, dy = y + 40, dh = H - 40, s = dw * 0.92 * open14; noStroke(); fill(4, 26, 32, 200); rect(gx - 6, dy - 10, dw * 2 + 24, dh + 20, 10); let cx = gx + dw + 6, cy = dy + dh * 0.52; for (let k = 0; k < 9; k++) { let a = (k / 9) * 2 * Math.PI + tm14 * 0.4, r = 22 + 26 * open14; stroke(...mixCol([40, 90, 96], LEMON, open14)); strokeWeight(4); line(cx + Math.cos(a) * r, cy + Math.sin(a) * r, cx + Math.cos(a) * (r + 10 + 22 * open14), cy + Math.sin(a) * (r + 10 + 22 * open14)); } noStroke(); fill(...mixCol([60, 110, 116], [255, 244, 170], open14)); ellipse(cx, cy, 34, 34);
    clipBox(gx, dy, dw * 2 + 12, dh, 6, () => { for (let d of [0, 1]) { let px = d ? gx + dw + 6 + s : gx - s; noStroke(); fill(206, 232, 228, 120); rect(px, dy, dw + 6, dh, 4); fill(255, 255, 255, 60); rect(px + dw * 0.18, dy + 8, dw * 0.14, dh - 16, 4); stroke(230, 246, 242, 200); strokeWeight(3); noFill(); rect(px + 2, dy + 2, dw + 2, dh - 4, 4); stroke(...COPPER); strokeWeight(6); let hx = d ? px + 14 : px + dw - 8; line(hx, cy - 22, hx, cy + 22); } }); say(gate14.on ? '開いた：聞く用意' : '閉じている', cx, dy + dh + 30, gate14.on ? LEMON : PALE, 17, CENTER);
    let py = y + H + 34, pw = gx - x - 60, fr = gate14.on ? 1 : gate14.up / Math.max(1, (need14 * FS14) / 1000); say('境目より大きい音が続いた長さ', x + 24, py, PALE, 13.5); hbar(x + 24, py + 12, pw, 14, fr, gate14.on ? LEMON : [244, 160, 108]); say(need14 + ' ミリ秒で開く', x + 24 + pw, py, PALE, 13.5, RIGHT);
    let ky = py + 62; say(micReady ? 'マイクの音は、いまの大きさを計算したら、すぐ捨てています' : 'いま流れているもの：' + ['何もない（まわりの音だけ）', '物音（大きいが短い）', '声（ゆれながら続く）'][clampv(now[2], 0, 2)], x + 24, ky, now[2] === 2 || micReady ? LEMON : PALE, 15); say('最近、戸が開いた理由', x + 24, ky + 38, PALE, 13.5); evs14.slice(-5).forEach((q, i) => { let bx = x + 24 + i * 104, ok = q[1] === 2; if (q[1] < 0) ok = true; noStroke(); fill(...(ok ? [70, 140, 132] : COPPER)); rect(bx, ky + 50, 96, 32, 9); say(q[1] < 0 ? 'マイク' : ['まわりの音', '物音', '声'][q[1]], bx + 48, ky + 71, PANEL, 14, CENTER); });
    say('● 声で開いたら成功、ほかで開いたら、まちがい', x + 24, y + h - 18, PALE, 13);
  });
  let nd = Math.round((need14 * FS14) / 1000), kk = [seed14, busy14, nd].join(); if (kk !== key14) { key14 = kk; roc14 = [0, nd].map((v) => rocOf14(clips14, v)); } let R = roc14[1], a = at14(R.s, theta14), rx = x + w + 46, rw = width - rx - 40; say('θ = ' + fmtN(theta14, 0) + ' デシベル　D = ' + need14 + ' ミリ秒', rx, 114, COPPER, 18); say('まわりの音：' + ['静か', 'にぎやか'][busy14] + '（Z）　合成の音 120 こで計算', rx, 138, DIMC, 13);
  [['声で開いた', a[1], OKC], ['声でないのに開いた', a[0], BADC]].forEach((q, i) => { let yy = 170 + i * 42; say(q[0], rx, yy, INK, 14); say(fmtN(q[1] * 100, 0) + ' %', rx + rw, yy, INK, 15, RIGHT); hbar(rx, yy + 8, rw, 10, q[1], q[2]); });
  let gs = Math.min(rw - 44, height * 0.36), g = { x: rx + 36, y: 276, w: gs, h: gs, x0: 0, x1: 1, y0: 0, y1: 1 }; plotAxes(g, '声でないのに開いた割合', '声で開いた割合', [0, 0.5, 1], [0, 0.5, 1]); stroke(...LINEC); strokeWeight(2); line(g.x, g.y + g.h, g.x + g.w, g.y); let C = (r, c, sw) => { stroke(...c); strokeWeight(sw); polyline(r.pts.map((p) => [gX(g, p[0]), gY(g, p[1])])); }; C(roc14[0], SKYB, 2.5); C(R, COPPER, 4); stroke(255); strokeWeight(2.5); fill(...COPPER); ellipse(gX(g, a[0]), gY(g, a[1]), 17, 17);
  legend(rx, g.y + g.h + 54, [[SKYB, '長さを見ない　下の面積 ' + fmtN(roc14[0].auc, 2)], [COPPER, 'D = ' + need14 + ' ミリ秒　下の面積 ' + fmtN(R.auc, 2)]]); if (g.y + g.h + 150 < height - 20) sayBox('どこまで聞いているかを、いつも見せる。使わないときは、入り口で閉じておく。', rx, g.y + g.h + 112, rw, DIMC, 13); autoBadge(); drawSelfTest();
}
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('voice-trigger', restart14)) return false;
  if (key === LEFT_ARROW) theta14 = Math.max(-66, theta14 - 2); else if (key === RIGHT_ARROW) theta14 = Math.min(-8, theta14 + 2); else if (key === UP_ARROW) need14 = Math.min(500, need14 + 20); else if (key === DOWN_ARROW) need14 = Math.max(0, need14 - 20); else if (key === 'z' || key === 'Z') { busy14 = 1 - busy14; renew14(); } else if (key === 'n' || key === 'N') { seed14++; renew14(); } else if (key === 'm' || key === 'M') { if (micReady) stopMic14(); else startMic14(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. D を 0 にすると、物音でも開く。何ミリ秒にすると、物音では開かず、声では開く？
// 2. Z でにぎやかにすると、丸（いまの θ）はどこへ動く？ θ をどう直す？
// 3. M でマイク（まわりの人にひとこと）。手をたたく・ささやく・ふつうに話す。どれで開く？ 息や指の音でも開くなら、だれが、どんなときに便利？
// 4. ★ 開きっぱなしで困る場面と、開かなくて困る場面を 1 つずつ考えよう。声が出しにくい人には、別の入り口も用意したい

// ---- 自己テスト（合成の音だけを使う。マイクは使わない）
function selfTest() {
  selfTestResults = []; let C = makeClips14(9, 200, 0), A = [0, 6, 12].map((d) => rocOf14(C, d)), mono = A.every((r) => r.pts.every((p, i) => !i || (p[0] >= r.pts[i - 1][0] && p[1] >= r.pts[i - 1][1])) && near(r.pts[r.pts.length - 1][0], 1) && near(r.pts[r.pts.length - 1][1], 1)); check('ROC 曲線は (0,0) から (1,1) へ、下がることなく進む', mono);
  let rank = (s) => { let c = 0, n = 0; for (let p of s) if (p.y) for (let q of s) if (!q.y) { n++; c += p.v > q.v ? 1 : p.v === q.v ? 0.5 : 0; } return c / n; }; check('曲線の下の面積 = 声の点数が、声でない音より高い組の割合（同点は半分）', A.every((r) => near(r.auc, rank(r.s), 1e-12))); check('長さ（120 ミリ秒）も見ると、大きさだけより、面積が大きい', A[2].auc > A[0].auc + 0.1 && A[2].auc > 0.8);
  let same = [-45, -34, -25].every((th) => [1, 6, 12].every((d) => C.slice(0, 80).every((c) => { let g = newGate14(), hit = false; for (let v of c.db) if (stepGate14(g, v, th, d) === 1) { hit = true; break; } return hit === score14(c.db, d) > th; }))); check('点数が θ より大きいことと、実際に戸が開くことは、いつも同じ', same);
  let t = [-60, -50, -40, -30, -20, -10].map((th) => at14(A[2].s, th)); check('θ を上げると、声で開く割合も、まちがって開く割合も、ふえない', t.every((v, i) => !i || (v[0] <= t[i - 1][0] && v[1] <= t[i - 1][1]))); let g = newGate14(), first = -1; for (let i = 0; i < 100; i++) if (stepGate14(g, i < 20 ? -60 : -20, -34, 12) === 1 && first < 0) first = i; check('ずっと大きい音なら、始まりから、ちょうど 12 回（120 ミリ秒）めに開く', first === 31);
  let b = new Float32Array(1000); for (let i = 0; i < 1000; i++) b[i] = 0.5 * Math.sin((2 * Math.PI * 10 * i) / 1000); check('大きさの計算：振れ 0.5 の波は 10·log10(0.125) = −9.03 デシベル', near(dbOf14(b), -9.03, 0.01)); let q = newGate14(), n = 0; for (let i = 0; i < 300; i++) if (stepGate14(q, -34 + (i % 2 ? 2 : -3), -34, 1) !== 0) n++; check('境目の近くでふらついても、戸はばたつかない（開くのは 1 回だけ）', n === 1); reportSelfTest();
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
