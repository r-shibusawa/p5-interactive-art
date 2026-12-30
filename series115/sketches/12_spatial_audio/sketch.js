// ============================================
// 12 音で場所を知らせる 🔊 ─ 右から来た音は、右の耳に少し早く、少し大きくとどく。その時間差と大きさの差をまねると、イヤホンの中に「向き」ができる。
// 時間差は、頭をまるい球とみなした近似の式：(半径 ÷ 音の速さ) × (角度 + sin 角度)。最大で約 0.66 ミリ秒。大きさの差の曲線は、この教材で決めた模型。
// ただし、前 30 度と後ろ 30 度（真横をはさんで反対側）は、時間差も大きさの差も同じ。区別できない。頭を少し回すと、前の鳥と後ろの鳥で変わり方が逆になり、分かる。
// 本物の耳では、耳たぶの形による音色のちがいも手がかりになる（ここでは入れていない）。
// クリックか Q 音の入・切（小さめの音量、できればイヤホンで）　← → 頭を回す　↑↓ 鳥を動かす　スペース もう一度鳴く　1〜3 手がかり　N 別の鳥　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夕方の温室：苔、素焼きの鉢、すみれ色の夕やみ、あたたかいガラスの光）
const NIGHT = [38, 32, 52], PANEL = [54, 46, 70], LINEC = [92, 80, 110];   // 背景・板・線
const INK = [250, 240, 220], DIMC = [198, 186, 204];                       // 文字・小さい文字
const MOSS = [150, 180, 96], TERRA = [226, 124, 84], DUSK = [164, 142, 214], GLASS = [250, 206, 128], SKYB = [126, 178, 200], OKC = [158, 208, 128], BADC = [255, 130, 108];

const HEAD12 = 0.0875, AIR12 = 343;       // 頭の半径 [m]、音の速さ [m/秒]
const LEVEL12 = 8;                        // ★ 真横での大きさの差 [dB]（この教材で決めた数）
const CUES12 = ['時間差だけ', '大きさの差だけ', '両方'], FS12 = 44100, LONG12 = 0.75;
const NTIME12 = 0.03, NLEV12 = 0.6;       // 耳が聞きとる時間差 [ミリ秒]・大きさ [dB] のばらつき（この教材で決めた数）
let bird12 = 0.6, turn12 = 0, goal12 = 0, cue12 = 2, seed12 = 1, tm12 = 0, clock12 = 0, heard12 = [], ring12 = 9, ph12 = -1;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart12(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart12() { bird12 = 0.6; turn12 = 0; goal12 = 0; cue12 = 2; seed12 = 1; tm12 = 0; clock12 = 0; ph12 = -1; heard12 = []; ring12 = 9; }
function side12(a) { return Math.asin(clampv(Math.sin(a), -1, 1)); }                                       // 頭から見た角度 → 左右のかたより（−90〜90 度）。前と後ろの区別は消える
function itd12(a) { let b = side12(a); return (HEAD12 / AIR12) * (b + Math.sin(b)); }                      // 左右の時間差 [秒]。＋ = 右の耳が早い
function ild12(a) { return LEVEL12 * Math.sin(a); }                                                        // 左右の大きさの差 [dB]。＋ = 右の耳が大きい
function song12(t) {                      // 合成の鳥の声：2 つの短い音。1 つの式なので、どんな細かい時間のずれも正確に作れる
  let s = 0; for (let n of [[0.03, 0.26, 760], [0.36, 0.3, 600]]) { let u = (t - n[0]) / n[1]; if (u <= 0 || u >= 1) continue; let e = Math.pow(Math.sin(Math.PI * Math.min(1, u * 6) * 0.5), 2) * Math.pow(1 - u, 1.2) * Math.min(1, (1 - u) * 8), p = 2 * Math.PI * n[2] * (t - n[0]); s += e * (Math.sin(p) + 0.35 * Math.sin(2 * p) + 0.12 * Math.sin(3 * p)); } return 0.5 * s;
}
function ears12(a, cue, fs) {             // 左右の耳の波を作る
  let n = Math.round(LONG12 * fs), L = new Float32Array(n), R = new Float32Array(n), d = cue === 1 ? 0 : itd12(a) / 2, g = Math.pow(10, (cue === 0 ? 0 : ild12(a)) / 40), m = Math.max(g, 1 / g); for (let i = 0; i < n; i++) { let t = i / fs; L[i] = song12(t - d - 0.001) / g / m; R[i] = song12(t + d - 0.001) * (g / m); } return [L, R];
}
function guess12(list, cue) {             // 聞いた記録 [{ turn, t, l }] から、10 度ごと 36 方向のそれぞれが、どれくらいありそうか（足すと 1）
  let ll = []; for (let i = 0; i < 36; i++) { let th = (i * Math.PI) / 18, s = 0; for (let h of list) { let a = th - h.turn; if (cue !== 1) s -= 0.5 * ((h.t - itd12(a) * 1000) / (NTIME12 * 1.6)) ** 2; if (cue !== 0) s -= 0.5 * ((h.l - ild12(a)) / (NLEV12 * 1.6)) ** 2; } ll.push(s); } let m = Math.max(...ll), p = ll.map((v) => Math.exp(v - m)), z = sumOf(p); return p.map((v) => v / z);
}
function listen12(th, turn, list) { list.push({ turn, t: itd12(th - turn) * 1000 + NTIME12 * randn(), l: ild12(th - turn) + NLEV12 * randn() }); if (list.length > 6) list.shift(); }
function chirp12() { rngPush(1200 + seed12 * 31 + heard12.length + Math.round(turn12 * 50)); listen12(bird12, turn12, heard12); rngPop(); ring12 = 0; if (soundOn) { let e = ears12(bird12 - turn12, cue12, FS12); playEars(e[0], e[1], FS12, 0.7); } }
function newBird12() { rngPush(1700 + seed12); bird12 = (rndInt(36) * Math.PI) / 18; if (Math.abs(Math.cos(bird12)) < 0.3) bird12 += 0.6; rngPop(); heard12 = []; }

function draw() {
  let dt = frameDt(); tm12 += dt; ring12 += dt; if (autoOn) { clock12 += dt; let u = clock12 % 10, p = u < 1 ? 0 : u < 3.6 ? 1 : u < 6.5 ? 2 : 3; if (p !== ph12) { if (p === 0) { seed12 = Math.floor(clock12 / 10) + 1; if (seed12 > 1) newBird12(); heard12 = []; goal12 = 0; } if (p === 1) chirp12(); if (p === 2) goal12 = 0.45; if (p === 3) chirp12(); ph12 = p; } } turn12 += clampv(goal12 - turn12, -0.5 * dt, 0.5 * dt); let rel = bird12 - turn12, pr = guess12(heard12, cue12);
  houseBg(); hudTitle('音で場所を知らせる 🔊', 'クリックか Q 音　← → 頭を回す　↑↓ 鳥を動かす　スペース もう一度鳴く　1〜3 手がかり　N 別の鳥　A 自動　R はじめから　S 画像を保存');
  let x = 40, y = 88, w = width * 0.52, h = height - 138, cx = x + w / 2, cy = y + h * 0.52, r = Math.min(w, h) * 0.37, P = (a, q) => [cx + Math.sin(a) * q, cy - Math.cos(a) * q]; clipBox(x, y, w, h, 16, () => {
    gradBox(x, y, w, h, [74, 84, 98], [58, 74, 72]); softDot(cx, cy, r * 1.7, GLASS, 0.18); noStroke(); for (let i = 0; i < 36; i++) { let a = (i * Math.PI) / 18, v = heard12.length ? pr[i] : 1 / 36, q = P(a, r * 1.16); fill(...mixCol([70, 78, 96], GLASS, Math.min(1, v * 3.2)), 235); circle(q[0], q[1], 13 + 30 * Math.sqrt(Math.min(1, v * 1.6))); } for (let i = 0; i < 12; i++) { let q = P((i * Math.PI) / 6 + 0.26, r * 0.93); potPlant(q[0], q[1] + 18, 52, i % 3, 0); }
    noFill(); if (ring12 < 1.2) for (let k = 0; k < 3; k++) { let u = ring12 - k * 0.16; if (u > 0 && u < 0.9) { let q = P(bird12, r * 0.78); stroke(...GLASS, 200 * (1 - u / 0.9)); strokeWeight(3); circle(q[0], q[1], 40 + 2 * r * u); } } let b = P(bird12, r * 0.78); say('前', P(turn12, r * 0.33)[0], P(turn12, r * 0.33)[1] + 5, INK, 14, CENTER); stroke(...INK, 100); strokeWeight(1.5); dashed(true); let e0 = P(turn12 + Math.PI / 2, r * 0.62), e1 = P(turn12 - Math.PI / 2, r * 0.62); line(e0[0], e0[1], e1[0], e1[1]); dashed(false);
    let ea = P(turn12 + Math.PI / 2, 24), eb = P(turn12 - Math.PI / 2, 24), mir = P(2 * turn12 + Math.PI - bird12, r * 0.78); stroke(...SKYB); strokeWeight(2); line(b[0], b[1], ea[0], ea[1]); stroke(...TERRA); line(b[0], b[1], eb[0], eb[1]); topWalker(cx, cy, turn12 - Math.PI / 2, 74, DUSK); noStroke(); fill(...SKYB); circle(ea[0], ea[1], 11); fill(...TERRA); circle(eb[0], eb[1], 11);
    noFill(); stroke(...INK, 200); strokeWeight(1.5); dashed(true); circle(mir[0], mir[1], 40); dashed(false); say('同じに聞こえる所', mir[0], mir[1] + 36, INK, 12, CENTER); bird12d(b[0], b[1], ring12 < 0.7); noStroke(); fill(...NIGHT, 215); rect(x + 14, y + 12, 380, 32, 9); say(heard12.length === 0 ? 'これから鳥が鳴く。どこから聞こえる？' : Math.max(...pr) > 0.55 ? '頭を回して聞いたので、前と後ろが分かった' : heard12.length === 1 ? '1 回聞いただけ：前か後ろか、2 つの答えが残る' : '答えがまだしぼれない。頭を回して、もう一度', x + 26, y + 33, INK, 14); }); frameBox(x, y, w, h);
  // ---- 右上：2 つの耳にとどく波
  let rx = x + w + 48, rw = width - rx - 36, d = cue12 === 1 ? 0 : itd12(rel) * 1000, lv = cue12 === 0 ? 0 : ild12(rel); say('2 つの耳にとどく波（音の出だし 6 ミリ秒）　手がかり：' + CUES12[cue12], rx, 108, INK, 14); panelBox(rx, 120, rw, 150); [['左の耳', TERRA, 1, 160], ['右の耳', SKYB, -1, 228]].forEach((q) => { let pts = []; for (let i = 0; i <= 240; i++) { let t = 0.076 + (i / 240) * 0.006; pts.push([rx + 70 + (i / 240) * (rw - 84), q[3] - 34 * song12(t - (q[2] * d) / 2000) * 1.6 * Math.pow(10, (-q[2] * lv) / 40)]); } stroke(...q[1]); strokeWeight(2.5); polyline(pts); say(q[0], rx + 12, q[3] + 5, q[1], 13); });
  let far = (v) => (Math.abs(v) < 1e-6 ? '同じ' : v > 0 ? '右' : '左'); say('時間差 ' + fmtN(Math.abs(d), 2) + ' ミリ秒（' + far(d) + (Math.abs(d) < 1e-6 ? '' : 'が早い') + '）　大きさの差 ' + fmtN(Math.abs(lv), 1) + ' dB（' + far(lv) + (Math.abs(lv) < 1e-6 ? '' : 'が大きい') + '）', rx, 294, INK, 14);
  // ---- 右中：角度と時間差のグラフ
  let as = []; for (let a = -180; a <= 180; a += 3) as.push(a); let g = { x: rx + 30, y: 336, w: rw - 30, h: Math.max(110, height * 0.24), x0: -180, x1: 180, y0: -0.75, y1: 0.75 }, deg = (wrapPi(rel) * 180) / Math.PI, md = (wrapPi(Math.PI - rel) * 180) / Math.PI; plotAxes(g, '頭から見た角度 [度]（0 が前、±180 が後ろ）', '左右の時間差 [ミリ秒]', [-180, -90, 0, 90, 180], [-0.66, 0, 0.66]); stroke(...LINEC); strokeWeight(1); line(gX(g, 0), g.y, gX(g, 0), g.y + g.h); drawCurve(g, as.map((a) => itd12((a * Math.PI) / 180) * 1000), GLASS, 3.5, as); let yv = gY(g, itd12(rel) * 1000); stroke(...INK, 170); strokeWeight(1.5); dashed(true); line(g.x, yv, g.x + g.w, yv); dashed(false); noStroke(); fill(...INK); circle(gX(g, deg), yv, 13); noFill(); stroke(...INK); strokeWeight(2); circle(gX(g, md), yv, 13);
  // ---- 右下：聞いた記録
  let yy = g.y + g.h + 66, half = [0, 0]; pr.forEach((p, i) => { let c = Math.cos((i * Math.PI) / 18); if (c > 1e-9) half[0] += p; else if (c < -1e-9) half[1] += p; else { half[0] += p / 2; half[1] += p / 2; } }); say('聞いた回数 ' + heard12.length + '　はじめの正面から見て、前にいるか後ろにいるか', rx, yy, INK, 14); if (!heard12.length) half = [0.5, 0.5]; [['前', half[0], GLASS], ['後ろ', half[1], DUSK]].forEach((q, i) => { say(q[0], rx, yy + 28 + i * 26, DIMC, 14); hbar(rx + 44, yy + 18 + i * 26, rw - 110, 11, q[1], q[2]); say(fmtN(q[1] * 100, 0) + ' %', rx + rw, yy + 28 + i * 26, INK, 14, RIGHT); }); if (yy + 90 < height - 34) say('頭を回した角度 ' + fmtN((turn12 * 180) / Math.PI, 0) + ' 度', rx, yy + 84, DIMC, 13); soundBadge(); autoBadge(); drawSelfTest();
}
function bird12d(x, y, sing) { push(); translate(x, y); noStroke(); softDot(0, 0, 46, GLASS, 0.6); fill(...TERRA); ellipse(0, 4, 40, 30); fill(...mixCol(TERRA, INK, 0.45)); ellipse(-2, 9, 24, 15); fill(...TERRA); circle(13, -9, 22); fill(...mixCol(TERRA, NIGHT, 0.4)); push(); rotate(0.3); ellipse(-8, 2, 24, 13); pop(); poly([[-18, 2], [-36, -4], [-34, 8]]); fill(...GLASS); let o = sing ? 4 + 3 * Math.sin(tm12 * 20) : 0; poly([[22, -12], [34, -9 - o], [23, -8]]); poly([[22, -8], [32, -6 + o], [22, -4]]); fill(...NIGHT); circle(16, -11, 4.5); pop(); }
function mousePressed() { if (!audioCtx) { startAudio(); chirp12(); } return false; }
function keyPressed() {
  if (key === 'q' || key === 'Q') { toggleSound(); if (soundOn) chirp12(); return false; } if (commonKey('spatial_audio', restart12)) return false;
  if (key === LEFT_ARROW) goal12 = Math.max(-1.6, goal12 - 0.15); else if (key === RIGHT_ARROW) goal12 = Math.min(1.6, goal12 + 0.15); else if (key === UP_ARROW) { bird12 = wrapPi(bird12 - Math.PI / 18); heard12 = []; } else if (key === DOWN_ARROW) { bird12 = wrapPi(bird12 + Math.PI / 18); heard12 = []; } else if (key === ' ') chirp12(); else if (/^[1-3]$/.test(key)) { cue12 = +key - 1; heard12 = []; } else if (key === 'n' || key === 'N') { seed12++; newBird12(); chirp12(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 音を入れて（小さめから）、目をとじて N。左右は分かる？ 前か後ろかは？
// 2. スペースで聞いて、→ で頭を回して、もう一度スペース。黄色い丸は、いくつ残る？
// 3. 1（時間差だけ）と 2（大きさの差だけ）を聞きくらべよう。どちらが「外」から聞こえる？
// 4. ★ HEAD12 を 0.2 にすると（大きな頭）、グラフはどう変わる？
// 5. 音が聞こえない人・片方の耳で聞く人にも場所を知らせるには、何をいっしょに使う？（光、振動、文字）

// ---- 自己テスト（音は鳴らさない）
function selfTest() {
  selfTestResults = []; let as = []; for (let i = 0; i < 72; i++) as.push((i * Math.PI) / 36); check('前と後ろの鏡の位置（真横をはさんで反対）では、時間差も大きさの差も同じ', as.every((a) => near(itd12(a), itd12(Math.PI - a), 1e-12) && near(ild12(a), ild12(Math.PI - a), 1e-9)));
  check('頭を 20 度回すと、前と後ろで時間差の変わる向きが逆になる', [0.3, 0.6, 1].every((a) => { let d = 0.35, f = itd12(a - d) - itd12(a), b = itd12(Math.PI - a - d) - itd12(Math.PI - a); return f < -2e-5 && (a < 0.9 ? b > 2e-5 : b > f + 2e-5); })); check('時間差は最大 0.66 ミリ秒、正面と真後ろで 0、左右で符号が逆', as.every((a) => Math.abs(itd12(a)) < 0.00066 && near(itd12(a), -itd12(-a), 1e-12)) && near(itd12(0), 0) && near(itd12(Math.PI), 0, 1e-12) && itd12(Math.PI / 2) > 0.00065); check('大きさの差は ±' + LEVEL12 + ' dB をこえない', as.every((a) => Math.abs(ild12(a)) <= LEVEL12 + 1e-9) && near(ild12(Math.PI / 2), LEVEL12, 1e-9));
  let e = ears12(1.1, 0, FS12), best = -1, at = 0; for (let k = -30; k <= 30; k++) { let s = 0, z = 0; for (let i = 1200; i < 5000; i++) { s += e[1][i] * e[0][i + k]; z += e[0][i + k] ** 2; } s /= Math.sqrt(z); if (s > best) { best = s; at = k; } } check('作った 2 つの波をずらして重ねると、植えた時間差がもどる（1 標本以内）', near(at / FS12, itd12(1.1), 1 / FS12) && at > 10); let q = ears12(1.1, 2, FS12), pw = (v) => Math.sqrt(sumOf(Array.from(v, (z) => z * z))); check('2 つの波の大きさの比も、式のとおり。大きさは 1 をこえない', near(20 * Math.log10(pw(q[1]) / pw(q[0])), ild12(1.1), 0.05) && q[0].every((v) => Math.abs(v) < 1) && q[1].every((v) => Math.abs(v) < 1));
  rngPush(12); let amb = 0, ok = 0; for (let t = 0; t < 40; t++) { let i = [2, 3, 4, 14, 15, 16, 20, 21, 32, 33][t % 10], th = (i * Math.PI) / 18, l = []; listen12(th, 0, l); let p = guess12(l, 2), f = sumOf(p.filter((_, k) => Math.cos((k * Math.PI) / 18) > 0)); if (near(f, 0.5, 0.02)) amb++; listen12(th, 0.45, l); p = guess12(l, 2); if (Math.cos((argMax(p) * Math.PI) / 18) * Math.cos(th) > 0) ok++; } rngPop(); check('1 回聞いただけでは前と後ろが半々。頭を回してもう 1 回聞くと、40 回とも前後が当たる', amb === 40 && ok === 40); reportSelfTest();
}

// ==================================================
// ここから下は「空間の道具」（中身は読まなくても OK。消さないでね）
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
function houseBg() {                     // すみれ色の夕やみと、温室の骨組み
  background(...NIGHT); let c = drawingContext, g = c.createLinearGradient(0, 0, width, height); c.save(); g.addColorStop(0, 'rgba(84,66,104,0.55)'); g.addColorStop(0.5, 'rgba(46,38,62,0.1)'); g.addColorStop(1, 'rgba(120,74,70,0.4)'); c.fillStyle = g; c.fillRect(0, 0, width, height);
  c.strokeStyle = 'rgba(250,206,128,0.05)'; c.lineWidth = 2; for (let x = -height; x < width; x += 150) { c.beginPath(); c.moveTo(x, height); c.lineTo(x + height * 0.6, 0); c.stroke(); } c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...TERRA); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function frameDt() { return Math.min(deltaTime, 100) / 1000; }               // 1 コマの時間 [秒]（止まっていたあとでも 0.1 秒まで）
function wrapPi(a) { return a - 2 * Math.PI * Math.round(a / (2 * Math.PI)); }   // 角度を −π〜π に
function rk4(f, y, t, h) {              // ルンゲ–クッタ法（RK4）の 1 歩。y は数の配列、f(t, y) が傾き
  let ad = (a, b, k) => a.map((v, i) => v + b[i] * k), k1 = f(t, y), k2 = f(t + h / 2, ad(y, k1, h / 2)), k3 = f(t + h / 2, ad(y, k2, h / 2)), k4 = f(t + h, ad(y, k3, h));
  return y.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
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
// ---- 絵の道具：温室・鉢植え・人・手
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function clipBox(x, y, w, h, r, f) { let c = drawingContext; push(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function gradBox(x, y, w, h, a, b) { let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css(a)); g.addColorStop(1, css(b)); c.save(); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore(); }   // 上から下へ色の変わる四角
function frameBox(x, y, w, h) { noFill(); stroke(...LINEC); strokeWeight(1.5); rect(x, y, w, h, 16); }
function poly(pts) { beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(CLOSE); }
function glassHouse(x, y, w, h, fl) {    // 夕空、遠くの木、温室の骨組み、床（fl = 床の高さ 0〜1）
  let c = drawingContext, gy = y + h * fl; gradBox(x, y, w, gy - y, [104, 82, 138], [246, 172, 120]); softDot(x + w * 0.72, y + h * fl * 0.72, h * 0.5, [255, 220, 150], 0.75);
  for (let q = 0; q < 3; q++) { c.save(); c.fillStyle = css([[150, 112, 134], [104, 92, 104], [70, 82, 74]][q]); c.beginPath(); c.moveTo(x, gy); for (let i = 0; i <= 50; i++) { let u = i / 50; c.lineTo(x + w * u, gy - h * (0.2 - 0.055 * q + 0.05 * Math.sin(u * (6 + 5 * q) + q * 2) + 0.02 * Math.sin(u * 41 + q))); } c.lineTo(x + w, gy); c.fill(); c.restore(); }
  stroke(66, 54, 74); strokeWeight(4); for (let i = 0; i <= 6; i++) line(x + (w * i) / 6, y, x + (w * i) / 6, gy); strokeWeight(3); line(x, y + h * fl * 0.42, x + w, y + h * fl * 0.42); stroke(255, 236, 190, 60); strokeWeight(1); for (let i = 0; i <= 6; i++) line(x + (w * i) / 6 + 3, y, x + (w * i) / 6 + 3, gy);
  gradBox(x, gy, w, y + h - gy, [142, 92, 78], [82, 58, 72]); stroke(60, 44, 60, 90); strokeWeight(1.5); for (let i = 1; i < 6; i++) { let yy = gy + ((y + h - gy) * i * i) / 36; line(x, yy, x + w, yy); } for (let i = -8; i <= 8; i++) line(x + w / 2 + i * w * 0.07, gy, x + w / 2 + i * w * 0.2, y + h);
}
function potPlant(x, y, s, kind, sway) { // 鉢植え。(x, y) = 鉢の底のまん中、s = 高さ。kind 0 = 広い葉、1 = 細い葉、2 = 花
  let ph = s * 0.3, pw = s * 0.36, ty = y - ph; noStroke(); fill(20, 14, 30, 70); ellipse(x, y, pw * 1.3, s * 0.07); stroke(...mixCol(MOSS, [40, 60, 50], 0.35)); noFill();
  for (let i = 0; i < 7; i++) { let u = (i - 3) / 3, a = u * 0.95 + (sway || 0) * (1 - 0.4 * Math.abs(u)), L = s * (0.68 - 0.16 * Math.abs(u) + 0.05 * Math.sin(i * 2.7)), tx = x + Math.sin(a) * L, tt = ty - Math.cos(a) * L, mx = x + Math.sin(a * 0.4) * L * 0.55, my = ty - L * 0.55; noFill(); stroke(...mixCol(MOSS, [40, 60, 50], 0.4)); strokeWeight(Math.max(1.5, s * 0.014)); bezier(x, ty, x, ty - L * 0.3, mx, my, tx, tt);
    let col = mixCol(MOSS, i % 2 ? [92, 140, 96] : [196, 206, 116], 0.4); noStroke(); fill(...col); push(); translate(tx, tt); rotate(a); if (kind === 1) ellipse(0, s * 0.1, s * 0.055, s * 0.36); else ellipse(0, s * 0.05, s * 0.15, s * 0.25); pop();
    if (kind === 2) { fill(...(i % 2 ? GLASS : TERRA)); for (let k = 0; k < 5; k++) circle(tx + Math.cos(k * 1.257) * s * 0.04, tt + Math.sin(k * 1.257) * s * 0.04, s * 0.055); fill(255, 246, 214); circle(tx, tt, s * 0.04); } }
  noStroke(); fill(...TERRA); poly([[x - pw / 2, ty], [x + pw / 2, ty], [x + pw * 0.36, y], [x - pw * 0.36, y]]); fill(...mixCol(TERRA, [255, 220, 180], 0.25)); rect(x - pw * 0.56, ty - s * 0.03, pw * 1.12, s * 0.075, s * 0.015); fill(90, 40, 40, 60); poly([[x + pw * 0.1, ty + s * 0.045], [x + pw / 2, ty + s * 0.045], [x + pw * 0.36, y], [x + pw * 0.12, y]]);
}
function topWalker(x, y, a, s, col, gear) {   // 上から見た人。a = 向き（右が 0）、gear = 頭にかぶる表示
  push(); translate(x, y); rotate(a); noStroke(); fill(10, 8, 20, 70); ellipse(-s * 0.04, s * 0.06, s * 0.62, s * 1.05); fill(...mixCol(col, NIGHT, 0.25)); ellipse(0, 0, s * 0.46, s); fill(...mixCol(col, [255, 240, 210], 0.35)); circle(s * 0.03, 0, s * 0.5); if (gear) { fill(...INK); rect(s * 0.16, -s * 0.2, s * 0.16, s * 0.4, s * 0.06); } else { fill(...mixCol(col, NIGHT, 0.55)); arc(s * 0.0, 0, s * 0.5, s * 0.5, Math.PI / 2, (3 * Math.PI) / 2); } pop();
}
function stander(x, y, s, col, o) {      // 横や前から見た人（顔は描かない）。(x, y) = 足もと、s = 身長。o = { dir: 1 右 / −1 左 / 0 後ろ姿, gear, hand: [手の x, y], seat: 車いす }
  o = o || {}; let d = o.dir === undefined ? 1 : o.dir, dk = mixCol(col, NIGHT, 0.35), top = y - s, hr = s * 0.075; noStroke(); fill(10, 8, 20, 80); ellipse(x, y, s * 0.34, s * 0.05);
  if (o.seat) { noFill(); stroke(...DIMC); strokeWeight(s * 0.022); circle(x, y - s * 0.2, s * 0.4); line(x - s * 0.14, y - s * 0.42, x + s * 0.14, y - s * 0.42); stroke(...dk); strokeWeight(s * 0.09); line(x - s * 0.05, y - s * 0.42, x + s * 0.1, y - s * 0.38); } else { stroke(...dk); strokeWeight(s * 0.075); line(x - s * 0.04, y - s * 0.46, x - s * 0.05, y - s * 0.04); line(x + s * 0.04, y - s * 0.46, x + s * 0.05, y - s * 0.04); }
  noStroke(); fill(...col); rect(x - s * 0.1, top + s * 0.17, s * 0.2, s * 0.37, s * 0.08); if (o.hand) { stroke(...mixCol(col, INK, 0.18)); strokeWeight(s * 0.055); line(x + d * s * 0.05, top + s * 0.23, o.hand[0], o.hand[1]); noStroke(); fill(...mixCol(col, INK, 0.5)); circle(o.hand[0], o.hand[1], s * 0.07); }
  noStroke(); fill(...mixCol(col, INK, 0.45)); circle(x, top + hr, hr * 2); if (o.gear) { fill(...INK); rect(x + (d > 0 ? hr * 0.2 : -hr * 1.3), top + hr * 0.55, hr * 1.1, hr * 0.85, hr * 0.3); }
}
function handIcon(x, y, s, a, col, grab) {   // 手（指は上向き、a だけ回す）。grab = にぎり具合 0〜1
  push(); translate(x, y); rotate(a || 0); let L = 1 - 0.6 * (grab || 0); stroke(...mixCol(col, NIGHT, 0.35)); strokeWeight(s * 0.19); for (let i = 0; i < 4; i++) line((i - 1.5) * s * 0.17, -s * 0.12, (i - 1.5) * s * (0.17 + 0.05 * L), -s * (0.2 + L * (0.42 - 0.05 * Math.abs(i - 1.3)))); line(-s * 0.26, s * 0.1, -s * (0.32 + 0.2 * L), -s * 0.12); stroke(...col); strokeWeight(s * 0.15); for (let i = 0; i < 4; i++) line((i - 1.5) * s * 0.17, -s * 0.12, (i - 1.5) * s * (0.17 + 0.05 * L), -s * (0.2 + L * (0.42 - 0.05 * Math.abs(i - 1.3)))); line(-s * 0.26, s * 0.1, -s * (0.32 + 0.2 * L), -s * 0.12);
  noStroke(); fill(...col); rect(-s * 0.35, -s * 0.2, s * 0.7, s * 0.56, s * 0.2); pop();
}
function arrowTo(x1, y1, x2, y2, col, w) { let a = Math.atan2(y2 - y1, x2 - x1), k = 5 + 2 * w; stroke(...col); strokeWeight(w); line(x1, y1, x2, y2); noStroke(); fill(...col); poly([[x2 + Math.cos(a) * k, y2 + Math.sin(a) * k], [x2 + Math.cos(a + 2.3) * k, y2 + Math.sin(a + 2.3) * k], [x2 + Math.cos(a - 2.3) * k, y2 + Math.sin(a - 2.3) * k]]); }
function dashed(on) { drawingContext.setLineDash(on ? [6, 6] : []); }
// ---- 音の道具（Web Audio、左右 2 つの耳）。クリックか Q で始まり、全体の音量は小さめ。最後にリミッターを通す
const MASTER = 0.07;                   // ★ 全体の音量（0.1 以下にしておく）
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
function toggleSound() { if (!soundOn) startAudio(); else { soundOn = false; masterOut.gain.setTargetAtTime(0, audioCtx.currentTime, 0.04); } }
function playEars(xl, xr, fs, vol) {     // 左の耳の波 xl と右の耳の波 xr を、2 チャンネルのまま鳴らす
  if (!soundOn || !audioCtx) return; let b = audioCtx.createBuffer(2, xl.length, fs), t = audioCtx.currentTime + 0.02, s = audioCtx.createBufferSource(), g = audioCtx.createGain(); b.getChannelData(0).set(xl); b.getChannelData(1).set(xr); s.buffer = b; g.gain.value = Math.min(0.8, vol); s.connect(g); g.connect(masterOut.inlet); s.start(t);
}
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : audioCtx ? '♪ 音：切（Q で入れる）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? TERRA : DIMC, 13); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? TERRA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
