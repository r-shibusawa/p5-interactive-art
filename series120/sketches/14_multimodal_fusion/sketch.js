// ============================================
// 14 合わせ技 ─ 「あの青いの」と言いながら、指さして、ちらっと見る。指・ことば・目を、確率でかけ合わせると、1 つずつより、ずっと当たる。
// 机の上の 9 つの物から、どれのことかを当てる。物ごとに、指の角度・目の角度・聞こえた色のありそうさをかけ、合計が 1 になるようにする。割れたり、食い違ったりしたら、聞き返す。
// 落とし穴：体がゆれると、指も目も同じ方へずれる（相関 ρ）。それを別々の証拠としてかけると、同じ証拠を 2 度数えて、自信だけが大きくなる。ずれも割合も、この教材で決めた模型。
// 1〜3 指・目・ことばを切る　← → ずれの大きさ　↑↓ 指と目の相関 ρ　M 相関を計算に入れる　C わざと食い違わせる　N もう 1 度　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（人形劇の舞台：ビロードの幕、あたたかいスポットライト、象牙色の紙、ミント）
const VELV = [62, 30, 62], VELVD = [38, 18, 42], KAMI = [252, 246, 232];      // 幕の色、かげの幕、象牙色の紙
const INK = [50, 28, 54], DIMC = [104, 82, 100], LINEC = [224, 210, 196], IVO = [246, 234, 212];   // 文字、小さい文字、線、幕の上の文字
const SPOT = [246, 200, 108], SPOTD = [146, 86, 6], MINT = [112, 200, 172], MINTD = [14, 106, 84];   // スポットライト（人）、文字用の茶、ミント（ロボット）、文字用のこいミント
const PLUM = [146, 76, 134], ROSE = [214, 96, 100], ROSED = [170, 44, 56], SORA = [96, 134, 190];   // すもも、ばら、文字用のこいばら、空
const OKC = [150, 226, 196], BADC = [255, 140, 130];

const TINT14 = [['青いの', [96, 134, 190]], ['ばら色の', [214, 96, 100]], ['黄色いの', [246, 200, 108]]], CUE14 = ['指', '目', 'ことば'];
const N14 = 9, EYE14 = 1.4, HEAR14 = 0.88, ASK14 = 0.55, CLASH14 = 0.3;   // ★ 物の数、目のずれ（指の何倍か）、色が正しく聞こえる割合、聞き返す境目（確率と、合いぐあい）
let on14, err14, rho14, fair14, clash14, seed14, item14, want14, cue14, post14, clock14, calib14, spot14 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart14(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart14() { on14 = [true, true, true]; err14 = 9; rho14 = 0.8; fair14 = false; clash14 = false; seed14 = 1; clock14 = 0; item14 = lay14(5); calib14 = null; seedRng(134); ask14(3); }

// ---- 計算
function lay14(seed) { rngPush(seed * 23 + 14); let a = rangeN(N14).map((i) => ({ deg: -52 + i * 13 + rndRange(-3, 3), far: i % 2 ? rndRange(0.88, 1) : rndRange(0.6, 0.74), tint: i % 3, kind: rndInt(4) })); for (let i = N14 - 1; i > 0; i--) { let j = rndInt(i + 1), t = a[i].tint; a[i].tint = a[j].tint; a[j].tint = t; } rngPop(); return a; }
function sense14(k, err, rho, eyeAt) {   // 1 回の合図：指と目の角度（ずれの相関 ρ）と、聞こえた色
  let z = randn(), e = randn(), u = rnd(), t = item14[k].tint; return { hand: item14[k].deg + err * z, eye: item14[eyeAt === undefined ? k : eyeAt].deg + EYE14 * err * (rho * z + Math.sqrt(1 - rho * rho) * e), word: u < HEAR14 ? t : (t + (u < HEAR14 + (1 - HEAR14) / 2 ? 1 : 2)) % 3 };
}
function toProb14(e) { let m = Math.max(...e), p = e.map((v) => Math.exp(v - m)), t = sumOf(p); return p.map((v) => v / t); }   // 対数のありそうさ → 合計 1 の確率
function logs14(c, err) { return [item14.map((o) => -(((c.hand - o.deg) / err) ** 2) / 2), item14.map((o) => -(((c.eye - o.deg) / (EYE14 * err)) ** 2) / 2), item14.map((o) => Math.log(o.tint === c.word ? HEAR14 : (1 - HEAR14) / 2))]; }
function fuse14(c, err, on, rho) {       // かけ合わせる。rho = 計算に入れる相関（0 なら、別々の証拠としてかける）
  let L = logs14(c, err), pair = on[0] && on[1] && rho > 0, e = item14.map((o, i) => { let s = 0; if (pair) { let a = (c.hand - o.deg) / err, b = (c.eye - o.deg) / (EYE14 * err); s = -(a * a - 2 * rho * a * b + b * b) / (2 * (1 - rho * rho)); } else { if (on[0]) s += L[0][i]; if (on[1]) s += L[1][i]; } return s + (on[2] ? L[2][i] : 0); }); return toProb14(e);
}
function agree14(p, q) { let s = 0; p.forEach((v, i) => (s += Math.sqrt(v * q[i]))); return s; }   // 2 つの確率の合いぐあい（1 = 同じ、0 = 重ならない）
function judge14(c, err, on, rho) {      // 答えと、聞き返すかどうか
  let p = fuse14(c, err, on, rho), one = logs14(c, err).map(toProb14), worst = 1; for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (on[i] && on[j]) worst = Math.min(worst, agree14(one[i], one[j])); let best = argMax(p); return { p, one, best, worst, back: p[best] < ASK14 || worst < CLASH14 };
}
function test14(err, on, rho, used, n) { let sure = 0, ok = 0; for (let i = 0; i < n; i++) { let k = i % N14, p = fuse14(sense14(k, err, rho), err, on, used), b = argMax(p); sure += p[b]; ok += b === k ? 1 : 0; } return { sure: sure / n, ok: ok / n }; }
function ask14(k) { want14 = k; clock14 = 0; let other = (k + 4) % N14; cue14 = sense14(k, err14, rho14, clash14 ? other : undefined); post14 = judge14(cue14, err14, on14, fair14 ? rho14 : 0); }

function draw() {
  clock14 += frameSec(); if (autoOn && clock14 > 3.6) { let q = Math.floor(seed14++ / 2) % 5; clash14 = q === 3; on14 = [true, q !== 1, q !== 2]; fair14 = seed14 % 2 === 0; ask14(rndInt(N14)); }
  if (!calib14) { rngPush(66); calib14 = [[true, false, false], [false, true, false], [false, false, true], [true, true, true]].map((o) => test14(err14, o, rho14, 0, 1800)); calib14.push(test14(err14, [true, true, true], rho14, rho14, 1800)); rngPop(); }
  printBg(); hudTitle('合わせ技', '1〜3 指・目・ことばを切る　← → ずれの大きさ　↑↓ 指と目の相関 ρ　M 相関を計算に入れる　C わざと食い違わせる　N もう 1 度　A 自動　R はじめから　S 画像を保存');
  let W = Math.max(440, width * 0.55), H = height - 124; desk14(30, 84, W, H); bars14(W + 46, 84, width - W - 76, H * 0.54); trust14(W + 46, 84 + H * 0.54 + 14, width - W - 76, H * 0.46 - 14); autoBadge(); drawSelfTest();
}
function desk14(x, y, w, h) {
  theater(x, y, w, h, 0.56); let ox = x + w * 0.45, oy = y + h * 0.86, R = Math.min(w * 0.46, h * 0.68), D = Math.PI / 180, at = (deg, r) => [ox + R * 1.06 * r * Math.sin(deg * D), oy - R * r * Math.cos(deg * D) * 0.95], t = clock14, g = smooth01((t - 0.3) / 0.6), v = post14, go = t > 1.4;
  let fan = (deg, sd, col, a) => { noStroke(); fill(...col, a * g); beginShape(); vertex(ox, oy); for (let i = -8; i <= 8; i++) vertex(...at(deg + (sd * i) / 8, 1.12)); endShape(CLOSE); }; if (on14[0]) fan(cue14.hand, err14, ROSE, 66); if (on14[1]) fan(cue14.eye, EYE14 * err14, SORA, 66);
  spot14 = item14.map((o, i) => { let p = at(o.deg, o.far), q = go ? v.p[i] : 0; if (q > 0.02) glow(p[0], p[1], 24 + 36 * q, MINT, q); if (i === want14) { noFill(); stroke(...SPOT); strokeWeight(3); ellipse(p[0], p[1], 52, 52); } toy(o.kind, p[0], p[1], 15, TINT14[o.tint][1]); if (go && q > 0.03) { noStroke(); fill(...KAMI); rect(p[0] - 21, p[1] + 26, 42, 20, 10); say(Math.round(q * 100) + ' %', p[0], p[1] + 41, INK, 13, CENTER); } return p; });
  let tp = at(cue14.hand, 0.3), s = h * 0.3; stroke(...mixCol(SPOT, INK, 0.45)); strokeWeight(11); if (on14[0]) { line(ox + 16, oy, tp[0], tp[1]); noStroke(); fill(250, 226, 178); ellipse(tp[0], tp[1], 17, 17); } headTop(ox, oy, 30, (cue14.eye * 0.6 - 90) * D, (on14[1] ? cue14.eye : 0) * D - Math.PI / 2, SPOT); if (on14[2]) { bubble(ox - 178, oy - 24, 128, 40, [255, 252, 243], 0); say('「' + TINT14[cue14.word][0] + '」', ox - 114, oy + 2, INK, 17, CENTER); }
  puppet(x + w - 98, y + h * 0.985, s, { bot: true, look: [-0.7, -0.5], turn: -0.4, lamp: go ? 1 : 0.1, lampCol: go && v.back ? SPOT : MINT, talk: go && t < 2.2 ? Math.abs(Math.sin(t * 15)) : 0 }); if (go) { let ok = v.best === want14, m = v.back ? (v.worst < CLASH14 ? '指とことばと目が、合いません。どれですか？' : 'どれか、もう 1 度教えてください') : ok ? 'これですね（' + Math.round(v.p[v.best] * 100) + ' %）' : 'これですね？　…ちがった'; bubble(x + w - 372, y + 44, 316, 38, v.back ? [255, 238, 196] : ok ? [206, 238, 224] : [250, 214, 206], 0); sayFit(m, x + w - 214, y + 69, 300, INK, 16, CENTER); }
  say('ばら色の扇：指　青い扇：目　黄色い輪：ほんとうに伝えたい物', x + 58, y + h - 12, KAMI, 13); if (clash14) say('わざと、目だけ別の物を見ている', x + 60, y + 68, SPOT, 14);
}
function bars14(x, y, w, h) {
  let v = post14, X = x + 70, cw = (w - 86) / N14, rows = [...CUE14, '合わせる'], rh = (h - 76) / 4; sheet(x, y, w, h, '物ごとの確率'); say('いちばん低い合いぐあい ' + fmtN(v.worst) + (v.worst < CLASH14 ? '（食い違い）' : ''), x + w - 16, y + 25, v.worst < CLASH14 ? ROSED : DIMC, 14, RIGHT);
  rows.forEach((n, r) => { let Y = y + 40 + r * rh, p = r < 3 ? v.one[r] : v.p, off = r < 3 && !on14[r], bh = rh - 12; if (r === 3) { noStroke(); fill(230, 246, 238); rect(x + 8, Y - 2, w - 16, rh - 2, 6); } say((r < 3 ? r + 1 + ' ' : '') + n, x + 14, Y + bh * 0.6, off ? [170, 150, 162] : INK, 14); p.forEach((q, i) => { noStroke(); fill(244, 235, 222); rect(X + i * cw, Y, cw - 4, bh, 3); if (!off) { fill(...(r === 3 ? MINTD : [ROSE, SORA, SPOT][r])); rect(X + i * cw, Y + bh * (1 - q), cw - 4, bh * q, 3); } }); if (off) say('切ってある', X + cw * 4.5, Y + bh * 0.62, [150, 130, 142], 13, CENTER); });
  item14.forEach((o, i) => { let cx = X + i * cw + cw / 2 - 2; if (i === want14) { noStroke(); fill(255, 232, 178); ellipse(cx, y + h - 20, 28, 28); } toy(o.kind, cx, y + h - 20, 8, TINT14[o.tint][1]); });
}
function trust14(x, y, w, h) {
  sheet(x, y, w, h, '自信と、当たり（同じ設定で 1800 回）'); let X = x + 150, bw = w - 226, rh = (h - 116) / 5, names = ['指だけ', '目だけ', 'ことばだけ', '別々としてかける', '相関も入れる']; calib14.forEach((r, i) => { let Y = y + 42 + i * rh, on = i > 2 && (i === 4) === fair14; if (on) { noStroke(); fill(255, 246, 222); rect(x + 8, Y - 3, w - 16, rh, 6); } say(names[i], x + 14, Y + rh * 0.55, INK, 13); hbar(X, Y + rh * 0.12, bw, rh * 0.26, r.sure, SPOT); hbar(X, Y + rh * 0.48, bw, rh * 0.26, r.ok, MINTD); let d = r.sure - r.ok; say((d >= 0 ? '+' : '') + fmtN(d * 100, 0), x + w - 14, Y + rh * 0.58, Math.abs(d) > 0.05 ? ROSED : DIMC, 14, RIGHT); });
  say('黄色：自信の平均　ミント：当たった割合　右：その差（%）', x + 14, y + h - 58, DIMC, 13); say('ずれ ' + err14 + ' 度　指と目の相関 ρ = ' + fmtN(rho14, 1) + '　' + (fair14 ? '相関も計算に入れている' : '別々の証拠としてかけている'), x + 14, y + h - 36, INK, 13); say('同じ理由でまちがう証拠は、いくつ集めても 1 つぶんに近い。', x + 14, y + h - 14, DIMC, 13);
}
function mousePressed() { let i = spot14.findIndex((p) => Math.hypot(mouseX - p[0], mouseY - p[1]) < 28); if (i >= 0) { autoOn = false; ask14(i); } return false; }
function keyPressed() {
  if (commonKey('multimodal-fusion', restart14)) return false;
  if (key >= '1' && key <= '3') { on14[+key - 1] = !on14[+key - 1]; if (!on14.some((v) => v)) on14[+key - 1] = true; } else if (key === RIGHT_ARROW || key === LEFT_ARROW) { err14 = clampv(err14 + (key === RIGHT_ARROW ? 1 : -1), 2, 25); calib14 = null; } else if (key === UP_ARROW || key === DOWN_ARROW) { rho14 = clampv(Math.round((rho14 + (key === UP_ARROW ? 0.1 : -0.1)) * 10) / 10, 0, 0.9); calib14 = null; } else if (key === 'm' || key === 'M') fair14 = !fair14; else if (key === 'c' || key === 'C') clash14 = !clash14; else if (key !== 'n' && key !== 'N') return false;
  autoOn = false; if (key === 'm' || key === 'M' || (key >= '1' && key <= '3')) post14 = judge14(cue14, err14, on14, fair14 ? rho14 : 0); else ask14(want14); return false;
}

// やってみよう
// 1. 1〜3 で 1 つずつ切ろう。どれを切ると、いちばん困る？
// 2. ↑ で ρ を 0.9 にすると、「別々としてかける」の自信と当たりの差は？　↓ で 0 にすると？
// 3. C で目だけ別の物を見ると、ロボットは何と言う？　ずれが大きいときは、気づける？
// 4. ★ ASK14（聞き返す境目）を 0.9 にすると、安全？　それとも、うるさい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(91); item14 = lay14(5); let one = true, prod = true, order = true, all = [true, true, true];
  for (let i = 0; i < 200; i++) { let c = sense14(i % N14, 8, 0.3), p = fuse14(c, 8, all, 0), L = logs14(c, 8).map(toProb14), q = item14.map((_, k) => L[0][k] * L[1][k] * L[2][k]), t = sumOf(q); if (!near(sumOf(p), 1, 1e-9)) one = false; if (p.some((v, k) => !near(v, q[k] / t, 1e-9))) prod = false; let z = fuse14(c, 8, all, 1e-9); if (z.some((v, k) => !near(v, p[k], 1e-6)) || !near(agree14(L[0], L[1]), agree14(L[1], L[0]), 1e-12) || agree14(L[0], L[2]) > 1 + 1e-9 || !near(agree14(L[0], L[0]), 1, 1e-9)) order = false; }
  check('合わせた確率の合計は 1', one); check('合わせた確率 = 1 つずつの確率のかけ算を、合計 1 にしたもの', prod); check('相関 0 の式は、別々にかけた答えと同じ。合いぐあいは 0〜1 で、同じ確率どうしなら 1', order);
  let S = [0, 1, 2].map((k) => test14(9, all.map((_, j) => j === k), 0, 0, 3000).ok), A = test14(9, all, 0, 0, 6000); check('3 つ合わせると、どの 1 つよりも当たる', S.every((v) => A.ok > v + 0.05)); check('ほんとうに別々のずれなら、自信の平均 = 当たった割合（±3 %）', near(A.sure, A.ok, 0.03)); let B = test14(9, all, 0.9, 0, 6000), C = test14(9, all, 0.9, 0.9, 6000); check('同じ理由でずれる指と目を別々にかけると、自信だけが大きくなる', B.sure > B.ok + 0.06); check('相関も計算に入れると、自信と当たりがまた合う（±3 %）', near(C.sure, C.ok, 0.03) && C.ok >= B.ok - 0.02);
  let c0 = 0, c1 = 0, n = 400; for (let i = 0; i < n; i++) { let k = i % N14; if (judge14(sense14(k, 5, 0), 5, all, 0).worst < CLASH14) c0++; if (judge14(sense14(k, 5, 0, (k + 4) % N14), 5, all, 0).worst < CLASH14) c1++; } check('目だけ別の物を見ていると、食い違いに気づく割合がずっと高い', c1 / n > c0 / n + 0.4); rngPop(); reportSelfTest();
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
let bgPrint = null;
function printBg() {                    // うしろの幕：たてのひだ（大きさが変わったときだけ描き直す）
  if (!bgPrint || bgPrint.width !== width || bgPrint.height !== height) {
    if (bgPrint) bgPrint.remove(); bgPrint = createGraphics(width, height); drapes(bgPrint.drawingContext, 0, 0, width, height, VELVD, [54, 26, 56], 46);
  }
  image(bgPrint, 0, 0);
}
function drapes(c, x, y, w, h, dark, lite, fold) {   // 幕のひだ：こい色とうすい色を、なめらかにくり返す
  let g = c.createLinearGradient(x, 0, x + w, 0), n = Math.max(2, Math.round(w / fold)); for (let i = 0; i <= n * 4; i++) g.addColorStop(i / (n * 4), css(mixCol(dark, lite, 0.5 + 0.5 * Math.sin((i * Math.PI) / 2 + 0.6))));
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...SPOT); rect(0, 16, 14, 30, 0, 6, 6, 0); textWrap(CHAR); fill(...IVO); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41); fill(214, 194, 208); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(20, 6, 24, 110); rect(x + 3, y + 5, w, h, 10); fill(...KAMI); rect(x, y, w, h, 10);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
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
// ---- 絵の道具：舞台、人形（人とロボット）、ふきだし、上から見た頭
let theaterG = null;
function theater(x, y, w, h, floorAt) {  // 小さな舞台：うしろの壁、木の床、両わきの幕、上のかざり幕。floorAt = 床の線の高さ（0〜1）
  w = Math.round(w); h = Math.round(h); floorAt = floorAt || 0.74;
  if (!theaterG || theaterG.width !== w || theaterG.height !== h) {
    if (theaterG) theaterG.remove(); theaterG = createGraphics(w, h); let c = theaterG.drawingContext, f = h * floorAt;
    c.beginPath(); c.roundRect(0, 0, w, h, 12); c.clip(); let g = c.createRadialGradient(w / 2, h * 0.5, 20, w / 2, h * 0.5, w * 0.62); g.addColorStop(0, 'rgb(142,92,132)'); g.addColorStop(1, 'rgb(76,40,78)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    g = c.createLinearGradient(0, f, 0, h); g.addColorStop(0, 'rgb(138,92,70)'); g.addColorStop(1, 'rgb(182,128,90)'); c.fillStyle = g; c.fillRect(0, f, w, h - f);
    c.strokeStyle = 'rgba(80,40,40,0.35)'; c.lineWidth = 1.5; for (let i = -14; i <= 14; i++) { c.beginPath(); c.moveTo(w / 2 + (i * w) / 22, f); c.lineTo(w / 2 + (i * w) / 11, h); c.stroke(); }
    g = c.createRadialGradient(w / 2, f + (h - f) * 0.5, 10, w / 2, f + (h - f) * 0.5, w * 0.42); g.addColorStop(0, 'rgba(255,220,150,0.38)'); g.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    let cw = Math.min(46, w * 0.07); drapes(c, 0, 0, cw, h, [96, 30, 62], [154, 58, 92], 18); drapes(c, w - cw, 0, cw, h, [96, 30, 62], [154, 58, 92], 18);
    let n = Math.round(w / 74), d = w / n; for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? 'rgb(150,54,88)' : 'rgb(132,44,78)'; c.beginPath(); c.moveTo(i * d, 0); c.lineTo((i + 1) * d, 0); c.quadraticCurveTo((i + 0.5) * d, 44, i * d, 0); c.fill(); c.strokeStyle = 'rgb(236,190,104)'; c.lineWidth = 2; c.beginPath(); c.moveTo(i * d, 1); c.quadraticCurveTo((i + 0.5) * d, 44, (i + 1) * d, 1); c.stroke(); }
  }
  image(theaterG, x, y);
}
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function glow(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill(); c.restore(); }   // やわらかい光
function limb(x, y, a1, a2, len, col, sw) {   // うで：肩 (x, y) から 2 本の棒。角度は画面の向き（0 = 右、π/2 = 下）。手の場所を返す
  let ex = x + len * Math.cos(a1), ey = y + len * Math.sin(a1), hx = ex + len * Math.cos(a2), hy = ey + len * Math.sin(a2); noFill(); stroke(...col); strokeWeight(sw); line(x, y, ex, ey); line(ex, ey, hx, hy); return [hx, hy];
}
function puppet(x, y, s, o) {            // 人形。(x, y) = 足もと、s = 高さ。o = { bot: ロボットか, look: 目 [−1〜1, −1〜1], turn: 首の左右 −1〜1, nod: 首の上下 −1〜1, armL, armR: [上うで, 前うで] の角度, talk: 口 0〜1, lamp: 光 0〜1, finger: 指を出す手 'L'・'R', col: 服の色, noArms: うでを描かない }
  o = o || {}; let bot = !!o.bot, look = o.look || [0, 0], turn = clampv(o.turn || 0, -1, 1), nod = clampv(o.nod || 0, -1, 1), col = o.col || (bot ? MINT : SPOT), skin = bot ? [234, 240, 232] : [250, 226, 178], dk = mixCol(col, INK, 0.45);
  let hw = s * 0.19, hy = y - s * 0.77 + nod * s * 0.02, hx = x + turn * s * 0.025, sy = y - s * 0.52, sw = s * 0.052;
  noStroke(); fill(30, 10, 30, 60); ellipse(x, y, s * 0.52, s * 0.07);
  let aL = o.armL || [2.2, 1.75], aR = o.armR || [0.94, 1.39], hands = [];
  let arm = (i) => { if (o.noArms) { hands[i] = [x, sy]; return; } let a = i ? aR : aL, h = limb(x + (i ? 1 : -1) * s * 0.1, sy, a[0], a[1], s * 0.17, dk, sw); hands[i] = h; noStroke(); fill(...skin); ellipse(h[0], h[1], s * 0.085, s * 0.085); if (o.finger === (i ? 'R' : 'L')) { stroke(...skin); strokeWeight(s * 0.026); line(h[0], h[1], h[0] + s * 0.085 * Math.cos(a[1]), h[1] + s * 0.085 * Math.sin(a[1])); } };
  let front = [aL, aR].map((a) => Math.sin(a[0]) + Math.sin(a[1]) < 0.9); front.forEach((f, i) => { if (!f) arm(i); });   // 上げた手は、体より手前に描く
  noStroke(); fill(...col); beginShape(); vertex(x - s * 0.1, y - s * 0.57); vertex(x + s * 0.1, y - s * 0.57); vertex(x + s * 0.21, y - s * 0.03); for (let i = 0; i <= 10; i++) vertex(x + s * (0.21 - 0.042 * i), y - s * (i % 2 ? 0 : 0.03)); vertex(x - s * 0.21, y - s * 0.03); endShape(CLOSE);
  fill(...mixCol(col, KAMI, 0.75)); for (let i = -2; i <= 2; i++) ellipse(x + i * s * 0.045, y - s * 0.555, s * 0.06, s * 0.06); fill(...dk); ellipse(x, y - s * 0.4, s * 0.026, s * 0.026); ellipse(x, y - s * 0.3, s * 0.026, s * 0.026);
  if (bot) { stroke(...dk); strokeWeight(s * 0.014); line(hx, hy - s * 0.15, hx, hy - s * 0.215); if (o.lamp) glow(hx, hy - s * 0.23, s * 0.16, o.lampCol || SPOT, 0.75 * o.lamp); noStroke(); fill(...mixCol([120, 96, 116], o.lampCol || SPOT, o.lamp || 0)); ellipse(hx, hy - s * 0.23, s * 0.055, s * 0.055); fill(...dk); rect(hx - hw - s * 0.025, hy - s * 0.05, s * 0.05, s * 0.1, 3); rect(hx + hw - s * 0.025, hy - s * 0.05, s * 0.05, s * 0.1, 3); fill(...skin); rect(hx - hw, hy - s * 0.155, hw * 2, s * 0.31, s * 0.09); }
  else { noStroke(); fill(...mixCol(col, INK, 0.62)); ellipse(hx, hy - s * 0.02, hw * 2.16, s * 0.37); fill(...skin); ellipse(hx + turn * s * 0.012, hy + s * 0.022, hw * 1.9, s * 0.305); }
  let fx = hx + turn * s * 0.075, fy = hy + nod * s * 0.045, eyes = [];
  for (let k of [-1, 1]) { let ex = fx + k * s * 0.075 * (1 - 0.18 * Math.abs(turn)), ey = fy - s * 0.012, er = s * 0.052; noStroke(); fill(255); stroke(...dk); strokeWeight(Math.max(1, s * 0.008)); ellipse(ex, ey, er * 2, er * 2.1); noStroke(); fill(...INK); ellipse(ex + clampv(look[0], -1, 1) * er * 0.5, ey + clampv(look[1], -1, 1) * er * 0.5, er * 1.05, er * 1.05); fill(255); ellipse(ex + clampv(look[0], -1, 1) * er * 0.5 - er * 0.18, ey + clampv(look[1], -1, 1) * er * 0.5 - er * 0.2, er * 0.3, er * 0.3); eyes.push([ex, ey]); }
  let t = clampv(o.talk || 0, 0, 1); noStroke(); if (bot) { for (let k = -2; k <= 2; k++) { fill(...mixCol([190, 196, 190], MINTD, t * (1 - Math.abs(k) * 0.2))); rect(fx + k * s * 0.024 - s * 0.008, fy + s * 0.082 - s * 0.012 - t * s * 0.014 * (2 - Math.abs(k)), s * 0.016, s * 0.024 + t * s * 0.028 * (2 - Math.abs(k)), 2); } }
  else { fill(...ROSED); ellipse(fx, fy + s * 0.092, s * 0.06, s * (0.014 + 0.05 * t)); fill(...ROSE, 90); ellipse(fx - s * 0.115, fy + s * 0.06, s * 0.05, s * 0.034); ellipse(fx + s * 0.115, fy + s * 0.06, s * 0.05, s * 0.034); }
  front.forEach((f, i) => { if (f) arm(i); });
  return { eye: [(eyes[0][0] + eyes[1][0]) / 2, eyes[0][1]], handL: hands[0], handR: hands[1], head: [hx, hy] };
}
function headTop(x, y, r, headA, eyeA, col) {   // 上から見た頭：鼻の向き = 首、黒目の向き = 目（角度は画面の向き）
  push(); translate(x, y); noStroke(); fill(30, 10, 30, 60); ellipse(2, 4, r * 3.1, r * 2.2); push(); rotate(headA); fill(...mixCol(col, INK, 0.35)); rect(-r * 0.75, -r * 1.5, r * 1.2, r * 3, r * 0.6); fill(...col); ellipse(0, 0, r * 2, r * 2); triangle(r * 0.88, -r * 0.28, r * 0.88, r * 0.28, r * 1.32, 0); pop();
  for (let k of [-1, 1]) { let ex = r * 0.62 * Math.cos(headA) - k * r * 0.45 * Math.sin(headA), ey = r * 0.62 * Math.sin(headA) + k * r * 0.45 * Math.cos(headA); fill(255); ellipse(ex, ey, r * 0.62, r * 0.62); fill(...INK); ellipse(ex + r * 0.15 * Math.cos(eyeA), ey + r * 0.15 * Math.sin(eyeA), r * 0.32, r * 0.32); } pop();
}
function bubble(x, y, w, h, col, side) { noStroke(); fill(...col); rect(x, y, w, h, 12); if (side < 0) triangle(x + w * 0.2, y + h - 2, x + w * 0.36, y + h - 2, x + w * 0.16, y + h + 13); if (side > 0) triangle(x + w * 0.64, y + h - 2, x + w * 0.8, y + h - 2, x + w * 0.84, y + h + 13); }   // ふきだし（side = しっぽ：−1 左下、1 右下）
function toy(kind, x, y, r, col) {       // 小さな物：0 丸　1 四角　2 三角　3 星
  stroke(...mixCol(col, INK, 0.5)); strokeWeight(Math.max(1, r * 0.1)); fill(...col); if (kind === 0) ellipse(x, y, r * 2, r * 2); else if (kind === 1) rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76, r * 0.16); else if (kind === 2) triangle(x, y - r, x + r, y + r * 0.8, x - r, y + r * 0.8); else { beginShape(); for (let i = 0; i < 10; i++) { let q = i % 2 ? r * 0.48 : r * 1.08; vertex(x + q * Math.sin((i * Math.PI) / 5), y - q * Math.cos((i * Math.PI) / 5)); } endShape(CLOSE); }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? SPOT : [214, 194, 208], 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
