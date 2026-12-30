// ============================================
// 15 気配に応える部屋 📷 ─ 「動きの量」という 1 つの数だけに、光・風・葉が、ゆっくり応える縁側。感性情報工学のブロックのまとめ。
// 動きの量 = 32 × 24 マスにあらくした明るさの、前のコマとの差の平均。顔も、気持ちも、だれなのかも、調べない。映像は保存も送信もしない。
// ゆっくり応える = 1 次の遅れ：y ← y + (1 − e^(−Δt/τ))·(動きの量 − y)。急に動いても、τ 秒かけて変わる（コマの速さによらない）。
// はじめは合成の人影の動き。C を押して許可したときだけカメラを使う。使えないときは、合成の動きのまま。
// C カメラ　↑↓ 応える速さ τ　← → 応える強さ　N 別の人影　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（縁側の午後：日に焼けた木、畳のみどり、藍の日かげ、柿の実）
const YUKA = [241, 231, 211];            // 背景（日に焼けた木）
const INK = [40, 46, 70];                // 文字（濃い藍）
const TATAMI = [116, 142, 78], KIGI = [188, 146, 96], AIIRO = [62, 86, 138], KAKI = [214, 102, 46], KUWA = [146, 98, 120], OKC = [52, 116, 74], BADC = [190, 38, 38];
const DIMC = [110, 100, 92], PANEL = [252, 247, 236], LINEC = [214, 199, 170];

const GW15 = 32, GH15 = 24, STEP15 = 1 / 15;     // マスの数と、差をとる間隔 [秒]
const SOFT15 = 0.03;                     // ★ これより小さい差は、カメラのざらつきとみなして 0 にする
const BLOCK15 = ['はかる', '読み解く', '見る', '聞く', '触れる・ことば', '感情', 'つくる', 'かかわる'];
let tau15 = 1.5, amp15 = 1, seed15 = 1, tm15 = 0, acc15 = 0, old15 = null, raw15 = 0, y15 = 0, hist15 = [], leaf15 = [], camOn15 = false, cap15 = null, live15 = false, msg15 = '', sway15 = 0, clock15 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart15(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart15() { camOff15(); tau15 = 1.5; amp15 = 1; seed15 = 1; tm15 = 0; acc15 = 0; clock15 = 0; old15 = null; raw15 = 0; y15 = 0; hist15 = []; sway15 = 0; msg15 = ''; seedRng(1515); leaf15 = []; for (let i = 0; i < 46; i++) leaf15.push({ x: rnd(), y: rnd(), vx: 0, vy: 0, a: rnd() * 6.28, s: 0.7 + 0.7 * rnd(), c: rnd(), down: rnd() < 0.7 }); }
function camOff15() { camOn15 = false; live15 = false; if (cap15) { try { let el = cap15.elt, halt = () => { let s = el && el.srcObject; if (s) for (let t of s.getTracks()) t.stop(); }; halt(); if (el) el.addEventListener('loadedmetadata', halt); cap15.remove(); } catch (e) { msg15 = ''; } cap15 = null; } }
function camStart15() { try { cap15 = createCapture(VIDEO, { flipped: true }); cap15.size(160, 120); cap15.hide(); camOn15 = true; old15 = null; } catch (e) { cap15 = null; camOn15 = false; msg15 = 'カメラが使えないので、合成の動きで続けます'; } }
function camGrid15() {                   // カメラ → 32 × 24 の明るさ（0〜1）。まだ映っていなければ null
  if (!cap15 || !(cap15.width > 0)) return null; let el = cap15.elt; if (!el || !(el.readyState >= 2) || !(el.videoWidth > 0)) return null; cap15.loadPixels(); let n = cap15.pixels ? cap15.pixels.length / 4 : 0; if (n < GW15 * GH15) return null; let W = Math.max(1, Math.round(Math.sqrt((n * cap15.width) / cap15.height))), H = Math.floor(n / W), o = new Float64Array(GW15 * GH15);
  for (let y = 0; y < GH15; y++) for (let x = 0; x < GW15; x++) { let s = 0; for (let q = 0; q < 4; q++) { let px = Math.min(W - 1, Math.floor(((x + 0.25 + 0.5 * (q % 2)) * W) / GW15)), py = Math.min(H - 1, Math.floor(((y + 0.25 + 0.5 * (q >> 1)) * H) / GH15)), i = 4 * (py * W + px); s += cap15.pixels[i] + cap15.pixels[i + 1] + cap15.pixels[i + 2]; } o[y * GW15 + x] = s / 3060; } return o;
}
function walk15(t, seed) { let u = (t / 11 + (seed - 1) * 0.37) % 1, act = u < 0.62 ? 1 : 0, p = u < 0.62 ? smooth01(u / 0.31) - smooth01((u - 0.31) / 0.31) : 0; return { x: -0.2 + 1.0 * p, bob: act * 0.03 * Math.sin(t * 7), wave: act * Math.max(0, Math.sin(t * 0.9 + seed)) }; }   // 合成の人影の動き：来て、帰って、しばらくだれもいない
function shade15(t, seed) {              // 合成の人影を 32 × 24 の明るさにする（まるい頭と体と手だけ。顔はない）
  let w = walk15(t, seed), o = new Float64Array(GW15 * GH15), soft = (d) => clampv(0.5 - d * 14, 0, 1); for (let y = 0; y < GH15; y++) for (let x = 0; x < GW15; x++) { let u = (x + 0.5) / GW15, v = (y + 0.5) / GH15, hd = Math.hypot(u - w.x, (v - 0.3 - w.bob) * 0.8) - 0.085, bd = Math.hypot((u - w.x) * 0.75, (v - 0.82 - w.bob) * 0.45) - 0.12, ax = w.x + 0.17, ay = 0.52 - 0.25 * w.wave * Math.abs(Math.sin(t * 5)), ar = Math.hypot(u - ax, (v - ay) * 0.8) - 0.045; o[y * GW15 + x] = 0.78 - 0.55 * Math.max(soft(hd), soft(bd), soft(ar)); } return o;
}
function motion15(a, b) { if (!a || !b) return 0; let s = 0; for (let i = 0; i < a.length; i++) { let d = Math.abs(a[i] - b[i]); if (d > SOFT15) s += d - SOFT15; } return clampv((s / a.length) * 48, 0, 1); }   // 動きの量（0〜1）
function ease15(y, goal, dt, tau) { return y + (1 - Math.exp(-dt / tau)) * (goal - y); }

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; tm15 += dt; acc15 += dt; if (autoOn) { clock15 += dt; tau15 = [1.5, 4, 0.3][Math.floor(clock15 / 22) % 3]; }
  if (acc15 >= STEP15) { acc15 = Math.min(acc15 - STEP15, STEP15); let g = camOn15 ? camGrid15() : null, isLive = !!g; if (!g) g = shade15(tm15, seed15); if (isLive !== live15) { old15 = null; live15 = isLive; } if (old15) raw15 = motion15(old15, g); old15 = g; msg15 = camOn15 && !isLive ? 'カメラを待っています（合成の動きを使用中）' : ''; }
  y15 = ease15(y15, clampv(raw15 * amp15, 0, 1), dt, tau15); sway15 += dt * (0.5 + 2.2 * y15); hist15.push([tm15, raw15, y15]); while (hist15.length && tm15 - hist15[0][0] > 14) hist15.shift();
  for (let L of leaf15) { let wind = 0.02 + 0.3 * y15 * (0.6 + 0.4 * Math.sin(sway15 * 1.3 + L.y * 5)); if (L.down) { if (y15 > 0.35 && rnd() < 0.5 * dt * y15) { L.down = false; L.vy = -0.12 - 0.12 * rnd(); L.y = 0.93; } continue; } L.vx += dt * (2.2 * (wind - L.vx)); L.vy += dt * (1.6 * (0.07 - 0.12 * y15 * Math.sin(sway15 * 2 + L.s * 9) - L.vy)); L.x += dt * L.vx; L.y += dt * L.vy; L.a += dt * (1 + 5 * y15) * (L.c - 0.5) * 4; if (L.x > 1.05) { L.x = -0.05; L.y = 0.1 + 0.6 * rnd(); } if (L.y > 0.93) { L.y = 0.93; L.down = true; } if (L.y < 0.03) L.vy = 0.05; }
  scene15(); let W = width, H = height; noStroke(); fill(28, 34, 58, 120); rect(0, 0, W, 78); say('気配に応える部屋 📷', 30, 36, [255, 248, 230], 23); say('C カメラ ' + (camOn15 ? 'オン（押すと切る）' : 'オフ') + '　↑↓ 応える速さ τ　← → 応える強さ　N 別の人影　A 自動　R はじめから　S 画像を保存', 30, 62, [236, 226, 206], 14);
  // ---- 左下：使っている数だけを、かくさず見せる
  let px = 30, pw = Math.min(330, W * 0.28), ph = 232, py = H - ph - 72; noStroke(); fill(...PANEL, 232); rect(px, py, pw, ph, 14); let gw = 92, gh = 69; if (old15) for (let y = 0; y < GH15; y++) for (let x = 0; x < GW15; x++) { let v = old15[y * GW15 + x]; fill(...mixCol(AIIRO, [250, 244, 226], v)); rect(px + 14 + (x * gw) / GW15, py + 30 + (y * gh) / GH15, gw / GW15 + 0.6, gh / GH15 + 0.6); } say(live15 ? 'カメラの明るさ（32 × 24）' : '合成の人影（32 × 24）', px + 14, py + 21, INK, 12); let tx = px + 118; say('使う：動きの量だけ', tx, py + 46, INK, 13); say('使わない：顔・気持ち・名前', tx, py + 67, DIMC, 12); say('保存も送信もしない', tx, py + 88, DIMC, 12);
  let g = { x: px + 14, y: py + 116, w: pw - 28, h: 58, x0: tm15 - 14, x1: tm15, y0: 0, y1: 1 }; noStroke(); fill(255, 252, 244); rect(g.x, g.y, g.w, g.h, 6); let every = Math.max(1, Math.floor(hist15.length / 200)), hs = hist15.filter((_, i) => i % every === 0); stroke(...KIGI); strokeWeight(1.5); polyline(hs.map((q) => [gX(g, q[0]), gY(g, q[1])])); stroke(...KAKI); strokeWeight(3); polyline(hs.map((q) => [gX(g, q[0]), gY(g, q[2])])); say('動きの量', px + 14, py + 194, mixCol(KIGI, INK, 0.25), 13); say('部屋の応え（τ = ' + fmtN(tau15, 1) + ' 秒、強さ ' + fmtN(amp15, 1) + '）', px + 78, py + 194, KAKI, 13); say(msg15 || (y15 > 0.3 ? 'だれかの気配に、風と光が応えています' : 'しずかな縁側'), px + 14, py + 218, INK, 13);
  // ---- 下：ブロックの 8 つ
  let bw = (W - 60) / 8, by = H - 58; BLOCK15.forEach((s, i) => { let on = i === 7; noStroke(); fill(...(on ? KAKI : PANEL), on ? 240 : 205); rect(30 + i * bw + 3, by, bw - 6, 26, 13); say(104 + i + ' ' + s, 30 + i * bw + bw / 2, by + 18, on ? [255, 250, 236] : INK, 12, CENTER); }); noStroke(); fill(...PANEL, 215); rect(W - 400, H - 28, 374, 22, 8); autoBadge(); drawSelfTest();
}
function scene15() {                     // 縁側・庭の木・光（y15 で明るく、風が強く）
  let W = width, H = height, L = y15, c = drawingContext, fl = H * 0.74, k = (a, b) => mixCol(a, b, 0.25 + 0.75 * L); gradBox(0, 0, W, fl, k([120, 138, 160], [250, 214, 160]), k([206, 196, 178], [255, 238, 200])); softDot(W * 0.7, H * 0.26, H * (0.3 + 0.35 * L), [255, 232, 170], 0.35 + 0.5 * L);
  for (let q = 0; q < 3; q++) { c.save(); c.fillStyle = css(k([[112, 134, 146], [92, 116, 108], [70, 96, 78]][q], [[164, 186, 160], [136, 164, 108], [104, 134, 72]][q])); c.beginPath(); c.moveTo(0, fl); for (let i = 0; i <= 50; i++) { let u = i / 50; c.lineTo(W * u, H * (0.42 + q * 0.1 - 0.05 * Math.sin(u * (4 + 3 * q) + q * 2.1) - 0.02 * Math.sin(u * 15 + q))); } c.lineTo(W, fl); c.fill(); c.restore(); }
  let bx = W * 0.73, by = fl + 4, sw = 0.012 + 0.05 * L, limb = (x, y, a, len, wd, d) => { let s = a + sw * d * Math.sin(sway15 * 1.4 + d * 0.8 + x * 0.004), x2 = x + len * Math.sin(s), y2 = y - len * Math.cos(s); stroke(...k([70, 58, 62], [120, 84, 58])); strokeWeight(wd); line(x, y, x2, y2); if (d < 6) { limb(x2, y2, s - 0.42, len * 0.75, wd * 0.66, d + 1); limb(x2, y2, s + 0.36, len * 0.79, wd * 0.66, d + 1); } if (d >= 5) { noStroke(); let t = (Math.sin(x2 * 0.13 + d) + 1) / 2; fill(...mixCol(k([150, 98, 62], [226, 116, 52]), k([146, 132, 66], [238, 184, 80]), t), 215); ellipse(x2, y2, H * 0.036, H * 0.024); ellipse(x2 + 7, y2 - 7, H * 0.026, H * 0.02); } }; limb(bx, by, 0.03, H * 0.165, H * 0.034, 0);
  gradBox(0, fl, W, H - fl, k([134, 108, 84], [226, 184, 124]), k([98, 78, 66], [186, 138, 86])); stroke(...k([88, 70, 60], [160, 118, 74]), 150); strokeWeight(1.5); for (let i = 1; i < 6; i++) line(0, fl + ((H - fl) * i * i) / 36, W, fl + ((H - fl) * i * i) / 36); c.save(); c.fillStyle = css([255, 240, 196], 0.08 + 0.32 * L); c.beginPath(); c.moveTo(W * 0.42, fl); c.lineTo(W * 0.98, fl); c.lineTo(W * 0.72, H); c.lineTo(W * 0.02, H); c.fill(); c.restore();
  noStroke(); fill(...k([84, 66, 58], [140, 100, 68])); rect(W * 0.385, 0, 18, fl + 10); rect(W * 0.965, 0, 18, fl + 10); fill(...k([92, 74, 64], [150, 110, 74])); rect(0, 78, W, 16); let lx = W * 0.47, ly = 94 + H * 0.17, a = 0.02 * Math.sin(sway15) + 0.1 * L * Math.sin(sway15 * 1.9); stroke(...INK); strokeWeight(1.5); let ex = lx + (ly - 94) * Math.sin(a); line(lx, 94, ex, ly - 28); softDot(ex, ly, 60 + 130 * L, [255, 204, 120], 0.25 + 0.6 * L); noStroke(); fill(...mixCol([214, 196, 160], [255, 226, 150], L)); ellipse(ex, ly, 62, 70); stroke(...KAKI, 90); strokeWeight(1); noFill(); for (let i = 1; i < 4; i++) ellipse(ex, ly, 62, (70 * i) / 4);
  critter(W * 0.58, H * 0.9, H * 0.17, k([170, 146, 126], [236, 190, 140]), { look: [clampv((walk15(tm15, seed15).x - 0.4) * 1.5, -1, 1) * (live15 ? 0 : 1), -0.2], blink: tm15 % 4 < 0.12 ? 1 : 0 }); for (let q of leaf15) { push(); translate(q.x * W, 94 + q.y * (H * 0.93 - 94)); rotate(q.a); noStroke(); fill(...mixCol([214, 102, 46], [230, 176, 74], q.c), 235); ellipse(0, 0, 21 * q.s, 11 * q.s); stroke(150, 70, 40, 160); strokeWeight(1); line(-9 * q.s, 0, 11 * q.s, 0); pop(); }
}
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('responsive_space', restart15)) return false;
  if (key === 'c' || key === 'C') { if (camOn15) { camOff15(); old15 = null; msg15 = ''; } else camStart15(); return false; }
  if (key === UP_ARROW) tau15 = Math.max(0.1, Math.round((tau15 / 1.4) * 100) / 100); else if (key === DOWN_ARROW) tau15 = Math.min(12, Math.round(tau15 * 1.4 * 100) / 100); else if (key === LEFT_ARROW) amp15 = Math.max(0, Math.round((amp15 - 0.2) * 10) / 10); else if (key === RIGHT_ARROW) amp15 = Math.min(3, Math.round((amp15 + 0.2) * 10) / 10); else if (key === 'n' || key === 'N') { seed15++; old15 = null; } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. τ を 0.1 秒と 10 秒にして、部屋の感じをくらべよう。すばやい応えと、ゆっくりした応え、どちらが「生きている」？
// 2. カメラで試すなら、まわりの人にひとこと言ってから。手を 1 回ふると、部屋は何秒かけて静まる？
// 3. ★ 応えを逆にして、動かないほど明るくなる部屋にしてみよう。どんな場所に合う？
// 4. この部屋に「笑っていたら明るく」を足さないのは、なぜだろう。だれの心地よさか、同意はあるか、だましていないか

// ---- 自己テスト（合成の動きだけを使う）
function selfTest() {
  selfTestResults = []; let run = (tau, dt, f, T) => { let y = 0, o = []; for (let i = 0; i * dt < T; i++) { y = ease15(y, f((i + 0.5) * dt), dt, tau); o.push([(i + 1) * dt, y]); } return o; }, at = (o, v) => o.find((q) => q[1] >= v)[0], step = (t) => 1; check('急に動きだすと、部屋の応えは τ 秒で 63 % になる（τ = 0.3・1.5・4）', [0.3, 1.5, 4].every((k) => near(at(run(k, 1 / 60, step, 30), 1 - Math.exp(-1)), k, 0.02)));
  check('少しずつ増える動きには、ちょうど τ 秒遅れてついていく', [0.3, 1.5].every((k) => { let o = run(k, 1 / 120, (t) => t / 100, 20), q = o[o.length - 1]; return near(q[0] - q[1] * 100, k, 0.01); })); let a = run(1.5, 1 / 60, step, 3), b = run(1.5, 1 / 20, step, 3); check('コマの速さが 60 でも 20 でも、3 秒後の応えは同じ', near(a[a.length - 1][1], b[b.length - 1][1], 1e-9) && a.length > 2 * b.length);
  let still = shade15(8, 1), m = []; for (let i = 0; i < 165; i++) m.push(motion15(shade15(i * STEP15, 1), shade15((i + 1) * STEP15, 1))); check('同じ画像なら動きの量は 0。人影が動くと 0 より大きく、いつも 0〜1', motion15(still, still) === 0 && Math.max(...m) > 0.3 && m.every((v) => v >= 0 && v <= 1)); check('だれもいない時間は、動きの量が 0', m.length > 160 && m.slice(Math.ceil((0.64 * 11) / STEP15), Math.floor((0.97 * 11) / STEP15)).every((v) => v === 0)); let nz = shade15(2, 1).map((v, i) => v + (i % 2 ? 0.01 : -0.01)); check('カメラのざらつきほどの小さな差は、数えない', motion15(shade15(2, 1), nz) === 0);
  check('合成の動きは、いつも同じ（ちがう種ならちがう）', near(shade15(3.3, 1)[300], shade15(3.3, 1)[300], 0) && shade15(3.3, 1).some((v, i) => Math.abs(v - shade15(3.3, 2)[i]) > 0.1)); reportSelfTest();
}

// ==================================================
// ここから下は「心地よさの道具」（中身は読まなくても OK。消さないでね）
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
function yukaBg() {                      // 縁側の床板と、斜めに入る日ざし
  background(...YUKA); let c = drawingContext; c.save();
  let g = c.createLinearGradient(0, 0, width, height); g.addColorStop(0, 'rgba(255,248,226,0.95)'); g.addColorStop(0.55, 'rgba(244,230,200,0.3)'); g.addColorStop(1, 'rgba(206,182,142,0.55)'); c.fillStyle = g; c.fillRect(0, 0, width, height);
  c.strokeStyle = 'rgba(170,134,88,0.13)'; c.lineWidth = 1; for (let y = 46; y < height; y += 62) { c.beginPath(); c.moveTo(0, y); c.lineTo(width, y); c.stroke(); }
  c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...KAKI); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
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
// ---- 絵の道具：生きもの・庭・部屋
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function critter(x, y, s, col, o) {      // まるい生きもの。(x, y) = 足もと、s = 体の高さ。o = { look: 目の向き, blink: まばたき 0〜1, sq: つぶれ, open: 口, arm: [左, 右] の手の上がり }
  o = o || {}; let sq = o.sq || 0, w = s * 0.86 * (1 + sq * 0.5), h = s * (1 - sq), lx = clampv((o.look || [0, 0])[0], -1, 1), ly = clampv((o.look || [0, 0])[1], -1, 1), c = drawingContext, dk = mixCol(col, INK, 0.45), lt = mixCol(col, [255, 250, 236], 0.45);
  noStroke(); fill(60, 50, 60, 36); ellipse(x, y + s * 0.02, w * 1.15, s * 0.13);
  fill(...dk); ellipse(x - w * 0.24, y - s * 0.02, w * 0.26, s * 0.1); ellipse(x + w * 0.24, y - s * 0.02, w * 0.26, s * 0.1);
  for (let d of [-1, 1]) { let u = clampv((o.arm || [0, 0])[d < 0 ? 0 : 1], -1, 1.2); stroke(...mixCol(col, INK, 0.18)); strokeWeight(s * 0.1); line(x + d * w * 0.42, y - h * 0.42, x + d * w * (0.6 - 0.05 * u), y - h * (0.3 + 0.42 * u)); }
  let g = c.createLinearGradient(x - w * 0.3, y - h, x + w * 0.3, y); g.addColorStop(0, css(lt)); g.addColorStop(1, css(col)); c.save(); c.fillStyle = g; c.beginPath();
  c.moveTo(x - w * 0.5, y - h * 0.28); c.bezierCurveTo(x - w * 0.52, y - h * 0.82, x - w * 0.3, y - h, x, y - h); c.bezierCurveTo(x + w * 0.3, y - h, x + w * 0.52, y - h * 0.82, x + w * 0.5, y - h * 0.28); c.bezierCurveTo(x + w * 0.46, y + h * 0.03, x - w * 0.46, y + h * 0.03, x - w * 0.5, y - h * 0.28); c.fill(); c.restore();
  noStroke(); fill(255, 250, 238, 120); ellipse(x, y - h * 0.24, w * 0.56, h * 0.36);
  let ex = x + lx * w * 0.09, ey = y - h * (0.66 - ly * 0.05), b = 1 - clampv(o.blink || 0, 0, 0.92); fill(...INK); ellipse(ex - w * 0.16, ey, s * 0.075, s * 0.095 * b); ellipse(ex + w * 0.16, ey, s * 0.075, s * 0.095 * b);
  if (b > 0.5) { fill(255); ellipse(ex - w * 0.15, ey - s * 0.02, s * 0.024, s * 0.024); ellipse(ex + w * 0.17, ey - s * 0.02, s * 0.024, s * 0.024); }
  let m = clampv(o.open || 0, 0, 1); if (m > 0.05) { fill(...mixCol(KAKI, INK, 0.35)); ellipse(ex, ey + s * 0.13, s * (0.06 + 0.04 * m), s * 0.09 * m); } else { noFill(); stroke(...INK); strokeWeight(Math.max(1.2, s * 0.014)); line(ex - s * 0.022, ey + s * 0.125, ex + s * 0.022, ey + s * 0.125); }
}
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function gradBox(x, y, w, h, a, b) { let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css(a)); g.addColorStop(1, css(b)); c.save(); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore(); }   // 上から下へ色の変わる四角
function hills(x, y, w, h, lit) {        // 庭のむこうの山と木（lit = 明るさ 0〜1）
  let k = (c) => mixCol([44, 52, 86], c, lit); gradBox(x, y, w, h, k([188, 214, 220]), k([246, 232, 200])); let c = drawingContext;
  for (let q = 0; q < 3; q++) { c.save(); c.fillStyle = css(k([[150, 178, 168], [126, 156, 112], [98, 128, 74]][q])); c.beginPath(); c.moveTo(x, y + h); for (let i = 0; i <= 40; i++) { let u = i / 40; c.lineTo(x + w * u, y + h * (0.52 + q * 0.15 - 0.1 * Math.sin(u * (5 + 3 * q) + q * 2.1) - 0.04 * Math.sin(u * 17 + q))); } c.lineTo(x + w, y + h); c.fill(); c.restore(); }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? KAKI : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
