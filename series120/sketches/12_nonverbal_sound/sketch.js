// ============================================
// 12 ことばでない声 🔊 ─ 短い音の「上がる・下がる・ゆれる・長い」だけで、「はい・困った・終わった・ねえ」は伝わる？ 教わらなくても、どこまで？
// 音は、高さの変わり方の線。聞き手（合成）は、線から「かたむき・ゆれ・長さ」の 3 つを取り出し（少しずれて聞こえる）、自分の思うお手本のうち、いちばん近い意味を答える。
// お手本も、ずれの大きさも、この教材で決めた模型。本当の聞こえ方は、人やことばや経験でちがう。M で音と意味の組をわざと入れかえると、はじめは伝わらず、くり返し聞くうちに追いつく。
// 1〜4 鳴らす　← → かたむき　↑↓ ゆれ　Z X 長さ　グラフをドラッグ：線を描く　M 組を入れかえる　L 聞かせて覚えてもらう　Q 音　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（人形劇の舞台：ビロードの幕、あたたかいスポットライト、象牙色の紙、ミント）
const VELV = [62, 30, 62], VELVD = [38, 18, 42], KAMI = [252, 246, 232];      // 幕の色、かげの幕、象牙色の紙
const INK = [50, 28, 54], DIMC = [104, 82, 100], LINEC = [224, 210, 196], IVO = [246, 234, 212];   // 文字、小さい文字、線、幕の上の文字
const SPOT = [246, 200, 108], SPOTD = [146, 86, 6], MINT = [112, 200, 172], MINTD = [14, 106, 84];   // スポットライト（人）、文字用の茶、ミント（ロボット）、文字用のこいミント
const PLUM = [146, 76, 134], ROSE = [214, 96, 100], ROSED = [170, 44, 56], SORA = [96, 134, 190];   // すもも、ばら、文字用のこいばら、空
const OKC = [150, 226, 196], BADC = [255, 140, 130];

const NAME12 = ['はい', '困った', '終わった', 'ねえ'], TUNE12 = [   // ★ ロボットの 4 つの音：かたむき（半音。上がると正）、ゆれの深さ（半音）、長さ（秒）
  { slope: 6, wob: 0, sec: 0.25 }, { slope: -3, wob: 1.6, sec: 0.9 }, { slope: -8, wob: 0, sec: 0.5 }, { slope: 7, wob: 0.3, sec: 0.75 }];
const HOPE12 = [[5, 0.1, 0.25], [-3, 1, 0.8], [-7, 0.1, 0.5], [6, 0.2, 0.7]], UNIT12 = [2.6, 0.4, 0.17], SHIFT12 = [2, 3, 1, 0];   // 聞き手のお手本 [かたむき, ゆれ, 長さ] と、ずれの大きさ、入れかえた組（意味 → 使う音）
const MID12 = 440, PTS12 = 41, GROW12 = 6; // まん中の高さ（Hz）、線の点の数、6 回聞くと半分なじむ（模型）
let now12, line12, heard12, twist12, times12, clock12, guess12, table12, held12, plot12, grow12;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart12(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart12() { twist12 = false; times12 = 0; clock12 = 0; held12 = false; if (audioCtx) hushAll(); seedRng(132); tell12(0); redo12(); }
function redo12() { rngPush(7); table12 = confuse12(twist12, times12, 1200); rngPop(); if (!grow12) { rngPush(8); grow12 = [false, true].map((w) => [0, 2, 4, 8, 16, 32, 64].map((n) => [n, right12(confuse12(w, n, 500))])); rngPop(); } }

// ---- 音の線と、特ちょう
function draw12(t) { return rangeN(PTS12).map((i) => { let u = i / (PTS12 - 1); return t.slope * (u - 0.5) + t.wob * Math.sin(2 * Math.PI * 6 * u * t.sec); }); }   // 高さの線（半音。1 秒に 6 回ゆれる）
function hz12(semi) { return MID12 * Math.pow(2, semi / 12); }
function traits12(c, sec) {              // 線から [かたむき, ゆれ, 長さ]：直線を当てはめて、傾き × 長さと、残りの大きさ
  let n = c.length, mx = (n - 1) / 2, m = meanOf(c), sxy = 0, sxx = 0; c.forEach((v, i) => { sxy += (i - mx) * (v - m); sxx += (i - mx) ** 2; }); let b = sxy / sxx; return [b * (n - 1), rmsOf(c.map((v, i) => v - m - b * (i - mx))), sec];
}
function hopes12(twist, n) {             // n 回聞いたあとのお手本：はじめの思いこみと、ロボットの本当の音の、あいだ
  let w = n / (n + GROW12); return HOPE12.map((h, k) => { let t = TUNE12[twist ? SHIFT12[k] : k], q = traits12(draw12(t), t.sec); return h.map((v, j) => v * (1 - w) + q[j] * w); });
}
function weigh12(f, hopes) { let e = hopes.map((h) => -h.reduce((s, v, j) => s + ((f[j] - v) / UNIT12[j]) ** 2, 0) / 2), m = Math.max(...e), p = e.map((v) => Math.exp(v - m)), t = sumOf(p); return p.map((v) => v / t); }   // 意味ごとの確率（ずれが正規分布のとき）
function blur12(f) { return f.map((v, j) => v + UNIT12[j] * randn()); }   // 少しずれて聞こえる
function confuse12(twist, n, tries) { let H = hopes12(twist, n), M = NAME12.map(() => [0, 0, 0, 0]); for (let k = 0; k < 4; k++) { let t = TUNE12[twist ? SHIFT12[k] : k], f = traits12(draw12(t), t.sec); for (let i = 0; i < tries; i++) M[k][argMax(weigh12(blur12(f), H))] += 1 / tries; } return M; }   // 伝えたい意味（行）→ 答え（列）
function right12(M) { return meanOf(M.map((r, i) => r[i])); }

function tell12(k) { let t = TUNE12[twist12 ? SHIFT12[k] : k]; now12 = { want: k, slope: t.slope, wob: t.wob, sec: t.sec }; line12 = draw12(now12); utter12(); }
function utter12() { clock12 = 0; heard12 = traits12(line12, now12.sec); let H = hopes12(twist12, times12); guess12 = rangeN(5).map(() => argMax(weigh12(blur12(heard12), H))); playContour(line12.map(hz12), now12.sec, 0.6, 'triangle'); }

function draw() {
  clock12 += frameSec(); if (autoOn && clock12 > 2.4) { let k = (Math.max(0, now12.want) + 1) % 4; if (k === 0) { if (!twist12) twist12 = true; else if (times12 < 20) times12 += 10; else { twist12 = false; times12 = 0; } redo12(); } tell12(k); }
  printBg(); hudTitle('ことばでない声', '1〜4 鳴らす　← → かたむき　↑↓ ゆれ　Z X 長さ　グラフをドラッグ：線を描く　M 組を入れかえる　L 聞かせて覚えてもらう　Q 音　A 自動　R はじめから　S 画像を保存');
  let W = Math.max(440, width * 0.55), H = height - 124, h1 = H * 0.56; stage12(30, 84, W, h1); line12box(30, 84 + h1 + 14, W, H - h1 - 14); board12(W + 46, 84, width - W - 76, H); soundBadge(); autoBadge(); drawSelfTest();
}
function stage12(x, y, w, h) {
  theater(x, y, w, h); let s = h * 0.66, t = clock12, u = clampv(t / now12.sec, 0, 1), sing = t < now12.sec, v = line12[Math.round(u * (PTS12 - 1))], rx = x + w * 0.2, fy = y + h * 0.91; puppet(rx, fy, s, { bot: true, look: [0.6, sing ? -v / 8 : 0], turn: 0.35, nod: sing ? -v / 7 : 0, talk: sing ? 0.8 : 0, lamp: sing ? 1 : 0.1 });
  let a = sing ? 1 : clampv(1.6 - t, 0.25, 1), X = x + w * 0.34, Y = y + h * 0.36; for (let i = 0; i < PTS12; i++) if (i / (PTS12 - 1) <= u) { noStroke(); fill(...SPOT, 255 * a); ellipse(X + i * w * 0.0055 * (0.6 + now12.sec), Y - line12[i] * 5, 6, 6); }
  drawChips(NAME12, now12.want, x + 60, y + 38); say(now12.want < 0 ? 'あなたの音' : '伝えたい意味：' + NAME12[now12.want], x + w * 0.36, y + 92, KAMI, 15);
  for (let i = 0; i < 5; i++) { let px = x + w * (0.44 + 0.115 * i), ps = s * 0.5, ok = guess12[i] === now12.want, on = t > now12.sec + 0.15 + i * 0.08; puppet(px, fy, ps, { col: [SPOT, ROSE, SORA, [222, 186, 210], [214, 200, 150]][i], look: [-0.8, -0.2], turn: -0.4, nod: on && ok ? Math.max(0, Math.sin((t - now12.sec) * 9)) : 0 }); if (on) { bubble(px - 34, fy - ps * 1.24, 68, 26, now12.want < 0 ? [255, 252, 243] : ok ? [206, 238, 224] : [250, 214, 206], 0); sayFit(NAME12[guess12[i]], px, fy - ps * 1.24 + 18, 62, INK, 13, CENTER); } }
  say('合成の聞き手 5 人（人ごとに、少しずれて聞こえる）', x + w * 0.67, y + h - 8, KAMI, 13, CENTER);
}
function line12box(x, y, w, h) {         // 高さの線（ドラッグで描ける）
  sheet(x, y, w, h, '音の線'); let g = { x: x + 60, y: y + 40, w: w * 0.55, h: h - 86, x0: 0, x1: 1.4, y0: -7, y1: 7 }; plotAxes(g, '秒', '', [0, 0.25, 0.5, 0.75, 1, 1.25], [-6, 0, 6]); say('半音', x + 14, g.y + 14, DIMC, 12); plot12 = g; let xs = rangeN(PTS12).map((i) => (i / (PTS12 - 1)) * now12.sec); stroke(...LINEC); strokeWeight(1); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0)); drawCurve(g, line12, PLUM, 4, xs); let f = heard12, m = meanOf(line12), b = f[0]; stroke(...SPOTD); strokeWeight(1.5); drawingContext.setLineDash([5, 5]); line(gX(g, 0), gY(g, m - b / 2), gX(g, now12.sec), gY(g, m + b / 2)); drawingContext.setLineDash([]); if (clock12 < now12.sec) { noStroke(); fill(...ROSE); let i = Math.round((clock12 / now12.sec) * (PTS12 - 1)); ellipse(gX(g, xs[i]), gY(g, line12[i]), 12, 12); }
  let X = g.x + g.w + 26, p = weigh12(f, hopes12(twist12, times12)), bw = x + w - X - 112; sayFit('かたむき ' + fmtN(f[0], 1) + '　ゆれ ' + fmtN(f[1], 1) + '　長さ ' + fmtN(f[2]), X, y + 26, x + w - 12 - X, INK, 14); say('ずれなしで聞いたときの、意味の確率', X, y + 52, DIMC, 13); NAME12.forEach((n, i) => { let Y = y + 66 + i * ((h - 78) / 4); say(n, X, Y + 13, INK, 14); hbar(X + 64, Y + 3, bw, 11, p[i], i === argMax(p) ? MINTD : MINT); say(Math.round(p[i] * 100) + '', x + w - 14, Y + 14, INK, 13, RIGHT); });
}
function board12(x, y, w, h) {
  let X = x + 16, cw = (w - 100) / 4, rh = Math.min(38, h * 0.06), y0 = y + 66; sheet(x, y, w, h, '伝えたい意味（たて）→ 答え（よこ）'); say(twist12 ? '組：入れかえ' : '組：思いどおり', x + w - 16, y + 25, twist12 ? ROSED : MINTD, 14, RIGHT); NAME12.forEach((n, j) => sayFit(n, X + 72 + (j + 0.5) * cw, y0 - 8, cw, DIMC, 13, CENTER)); table12.forEach((r, i) => { say(NAME12[i], X, y0 + i * rh + rh * 0.62, now12.want === i ? INK : DIMC, 14); r.forEach((v, j) => { noStroke(); fill(...mixCol([246, 238, 226], i === j ? MINT : ROSE, v)); rect(X + 72 + j * cw, y0 + i * rh, cw - 4, rh - 4, 4); say(Math.round(v * 100) + '', X + 72 + (j + 0.5) * cw - 2, y0 + i * rh + rh * 0.6, INK, 14, CENTER); }); });
  let y1 = y0 + 4 * rh + 26; say('伝わる割合 ' + Math.round(right12(table12) * 100) + ' %　（でたらめなら 25 %）　聞いた回数 ' + times12, X, y1, INK, 15); let g = { x: X + 34, y: y1 + 44, w: w - 66, h: y + h - 150 - (y1 + 44), x0: 0, x1: 64, y0: 0, y1: 1 }; plotAxes(g, '聞いた回数', '伝わる割合', [0, 16, 32, 48, 64], [0, 0.25, 0.5, 0.75, 1]); grow12.forEach((a, i) => drawCurve(g, a.map((v) => v[1]), i ? ROSE : MINTD, 3, a.map((v) => v[0]))); stroke(170, 150, 160); strokeWeight(1); drawingContext.setLineDash([4, 4]); line(g.x, gY(g, 0.25), g.x + g.w, gY(g, 0.25)); drawingContext.setLineDash([]); noStroke(); fill(...SPOTD); ellipse(gX(g, times12), gY(g, right12(table12)), 11, 11); legend(g.x + g.w * 0.45, gY(g, 0.25) - 48, [[MINTD, '思いどおりの組'], [ROSE, '入れかえた組']]);
  sayBox('思いどおりの組は、はじめから伝わる。入れかえた組は、でたらめより悪いこともある（思いこみがじゃまをする）。大事な知らせは、音だけにせず、光やことばも一緒に。', X, y + h - 82, w - 32, DIMC, 13);
}
function reshape12(ds, dw, dl) { now12 = { want: -1, slope: clampv(now12.slope + ds, -12, 12), wob: clampv(now12.wob + dw, 0, 3), sec: clampv(Math.round((now12.sec + dl) * 100) / 100, 0.1, 1.3) }; line12 = draw12(now12); utter12(); }
function mousePressed() { if (!soundOn) startAudio(); let i = chipHit(); if (i >= 0) { autoOn = false; tell12(i); return false; } held12 = plot12 && inBox(mouseX, mouseY, [plot12.x, plot12.y, plot12.w, plot12.h]); if (held12) { autoOn = false; now12.want = -1; mouseDragged(); } else if (autoOn) utter12(); return false; }
function mouseDragged() { if (!held12) return false; let g = plot12, i = Math.round(((mouseX - g.x) / g.w) * g.x1 / now12.sec * (PTS12 - 1)), v = clampv(g.y1 - ((mouseY - g.y) / g.h) * (g.y1 - g.y0), -7, 7); for (let k = 0; k < PTS12; k++) { let w = Math.exp(-((k - i) ** 2) / 14); line12[k] += (v - line12[k]) * w * 0.8; } heard12 = traits12(line12, now12.sec); return false; }
function mouseReleased() { if (held12) { held12 = false; utter12(); } return false; }
function keyPressed() {
  if (key === 'q' || key === 'Q') { toggleSound(); if (soundOn) utter12(); return false; } if (commonKey('nonverbal-sound', restart12)) return false;
  if (key >= '1' && key <= '4') tell12(+key - 1); else if (key === RIGHT_ARROW || key === LEFT_ARROW) reshape12(key === RIGHT_ARROW ? 1 : -1, 0, 0); else if (key === UP_ARROW || key === DOWN_ARROW) reshape12(0, key === UP_ARROW ? 0.3 : -0.3, 0); else if (key === 'z' || key === 'Z') reshape12(0, 0, -0.1); else if (key === 'x' || key === 'X') reshape12(0, 0, 0.1); else if (key === 'm' || key === 'M') { twist12 = !twist12; times12 = 0; redo12(); tell12(Math.max(0, now12.want)); } else if (key === 'l' || key === 'L') { times12 = Math.min(64, times12 + 4); redo12(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. Q で音を入れて 1〜4 を聞こう。あなたには、どれがどう聞こえる？　表の「合成の聞き手」と同じ？
// 2. グラフをドラッグして、「わかった！」に聞こえる線を描こう。となりの人に、当ててもらおう
// 3. M で組を入れかえると、何 % 伝わる？　L で何回聞いてもらうと、追いつく？
// 4. ★ TUNE12 の 4 つを、たがいにもっとちがう音にして、伝わる割合を上げよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(33); let f = true, one = true, shift = true; for (let i = 0; i < 100; i++) { let t = { slope: rndRange(-10, 10), wob: 0, sec: rndRange(0.2, 1.2) }, c = draw12(t), q = traits12(c, t.sec), p = weigh12(q, HOPE12); if (!near(q[0], t.slope, 1e-9) || !near(q[1], 0, 1e-9)) f = false; if (!near(sumOf(p), 1, 1e-9)) one = false; let z = traits12(c.map((v) => v + 5), t.sec); if (!near(z[0], q[0], 1e-9) || !near(z[1], q[1], 1e-9)) shift = false; }
  check('線からはかったかたむきは、植えたかたむきと同じ（ゆれ 0 のとき）', f); check('意味の確率の合計は 1', one); check('全体を高くしても、かたむきとゆれは変わらない', shift); let w1 = traits12(draw12({ slope: 0, wob: 1, sec: 1 }), 1)[1], w2 = traits12(draw12({ slope: 0, wob: 2, sec: 1 }), 1)[1]; check('ゆれを 2 倍に深くすると、はかったゆれも 2 倍', near(w2, 2 * w1, 1e-9) && w1 > 0.4);
  let A = confuse12(false, 0, 600), B = confuse12(true, 0, 600), C = confuse12(true, 64, 600); check('思いどおりの組は、教わらなくても、でたらめ（25 %）よりずっと伝わる', right12(A) > 0.6 && A.every((r, i) => r[i] > 0.4)); check('入れかえた組は、はじめは伝わらず、64 回聞けば追いつく', right12(B) < 0.3 && right12(C) > 0.6 && right12(C) > right12(B) + 0.3); check('答えの割合は、どの意味でも合計 1', A.concat(B, C).every((r) => near(sumOf(r), 1, 1e-9)));
  check('ずれがなければ、4 つの意味は全部正しく返ってくる', TUNE12.every((t, k) => argMax(weigh12(traits12(draw12(t), t.sec), HOPE12)) === k)); rngPop(); reportSelfTest();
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
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(255, 252, 243); stroke(...LINEC); strokeWeight(1); rect(x, y, w, 28, 14); noStroke(); fill(...(i === sel ? KAMI : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...MINTD); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? INK : MINTD)); ellipse(x + w * u, y, 16, 16);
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
  stroke(...LINEC); strokeWeight(1); fill(255, 252, 243); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 音の道具（Web Audio）。クリックか Q で始まり、Q で切れる。全体の音量は小さく、上限つき
const MASTER = 0.09;                     // ★ 全体の音量（0.12 より大きくしても 0.12 で止まる）
let audioCtx = null, masterOut = null, soundOn = false;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    let lim = audioCtx.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.2;
    masterOut = audioCtx.createGain(); masterOut.gain.value = 0; lim.connect(masterOut); masterOut.connect(audioCtx.destination); masterOut.inlet = lim;
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
  soundOn = true; masterOut.gain.setTargetAtTime(Math.min(0.12, MASTER), audioCtx.currentTime, 0.04);
}
let liveNotes = [];                      // 鳴っている音（R や Q ですぐ止めるため）
function hushAll() { if (!audioCtx) return; for (let n of liveNotes) { try { n.g.gain.cancelScheduledValues(audioCtx.currentTime); n.g.gain.setTargetAtTime(0, audioCtx.currentTime, 0.02); n.o.stop(audioCtx.currentTime + 0.12); } catch (e) {} } liveNotes = []; }
function toggleSound() { if (!soundOn) startAudio(); else { soundOn = false; hushAll(); masterOut.gain.setTargetAtTime(0, audioCtx.currentTime, 0.03); } }
function playContour(hz, sec, vol, type) {   // 高さの列 hz を sec 秒で鳴らす（はじめと終わりはなめらかに）
  if (!soundOn || !audioCtx) return; let t = audioCtx.currentTime + 0.02, o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = type || 'triangle'; vol = Math.min(0.8, vol === undefined ? 0.6 : vol); sec = Math.max(0.08, sec);
  hz.forEach((f, i) => { let q = clampv(f, 80, 2000), at = t + (sec * i) / Math.max(1, hz.length - 1); if (i) o.frequency.linearRampToValueAtTime(q, at); else o.frequency.setValueAtTime(q, at); });
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.03, sec / 3)); g.gain.setValueAtTime(vol, t + sec * 0.7); g.gain.linearRampToValueAtTime(0, t + sec); o.connect(g); g.connect(masterOut.inlet); o.start(t); o.stop(t + sec + 0.05); let me = { o, g }; liveNotes.push(me); o.onended = () => { liveNotes = liveNotes.filter((v) => v !== me); };
}
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? OKC : [214, 194, 208], 13); }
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
