// ============================================
// 15 影であそぶ部屋 📷 ─ 動きのあった「場所」と「量」だけで、障子の影絵が応える。草は近くの動きになびき、鳥は飛び立ち、静かになるともどってくる。
// 使うのは、画面を 16 × 12 マスに分けた、明るさの変わり方だけ。人の形・顔・だれなのかは調べない。映像は画面に出さず、保存も送信もしない。
// はじめは合成の動き（ただよう光の玉）で動く。C を押して許可したときだけカメラを使い、使えなければ合成の動きのまま続ける。
// 草は、もとにもどろうとするばね：θ″ = −ω²·θ − c·θ′ + 動き。RK4、刻み 1/60 秒。
// C カメラ　マウス 動かした所が動きになる　↑↓ 応えやすさ　N 別の動き　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夕方の温室：苔、素焼きの鉢、すみれ色の夕やみ、あたたかいガラスの光）
const NIGHT = [38, 32, 52], PANEL = [54, 46, 70], LINEC = [92, 80, 110];   // 背景・板・線
const INK = [250, 240, 220], DIMC = [198, 186, 204];                       // 文字・小さい文字
const MOSS = [150, 180, 96], TERRA = [226, 124, 84], DUSK = [164, 142, 214], GLASS = [250, 206, 128], SKYB = [126, 178, 200], OKC = [158, 208, 128], BADC = [255, 130, 108];

const GW15 = 16, GH15 = 12, READ15 = 1 / 15;   // マスの数、明るさをくらべる間隔 [秒]
const SOFT15 = 0.03;                     // ★ これより小さい変わり方は、カメラのざらつきとみなして 0 にする
const OM15 = 5, DAMP15 = 1.6, DT15 = 1 / 60;   // ★ 草のばねの速さ [1/秒] と、ゆれのおさまりやすさ
const BLOCK15 = ['ふるまい', '入力', '画面', 'からだ・空間', 'はかる', 'だれでも・みんなで', 'AI と組む'];
let tm15 = 0, acc15 = 0, simA15 = 0, old15 = null, cells15 = new Float64Array(GW15 * GH15), glow15 = new Float64Array(GW15 * GH15), amt15 = 0, spot15 = null, sens15 = 1, seed15 = 1, grass15 = [], birds15 = [], camOn15 = false, cap15 = null, live15 = false, msg15 = '', mouse15 = null, bloom15 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart15(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart15() { camOff15(); tm15 = 0; acc15 = 0; simA15 = 0; old15 = null; cells15.fill(0); glow15.fill(0); amt15 = 0; spot15 = null; sens15 = 1; seed15 = 1; mouse15 = null; bloom15 = 0; msg15 = ''; seedRng(1515); grass15 = []; for (let i = 0; i < 74; i++) grass15.push({ x: (i + 0.2 + 0.6 * rnd()) / 74, len: 0.2 + 0.3 * rnd(), y: [0, 0], k: rndInt(4), om: OM15 * (0.8 + 0.4 * rnd()) }); birds15 = []; for (let i = 0; i < 7; i++) birds15.push({ hx: 0.16 + 0.112 * i, hy: 0.3 + 0.035 * Math.sin(i * 1.9), x: 0.16 + 0.112 * i, y: 0.3 + 0.035 * Math.sin(i * 1.9), vx: 0, vy: 0, up: 0, ph: rnd() * 6, d: rnd() < 0.5 ? -1 : 1 }); }
function stopCam15(el) { let s = el && el.srcObject; if (s) for (let t of s.getTracks()) t.stop(); }
function camOff15() { camOn15 = false; live15 = false; if (cap15) { try { let el = cap15.elt; stopCam15(el); el.addEventListener('loadedmetadata', () => stopCam15(el)); cap15.remove(); }   // 許可を待つ間に切ったときも、あとから届いた映像をすぐ止める
 catch (e) { msg15 = ''; } cap15 = null; } }
function camStart15() { try { cap15 = createCapture(VIDEO, { flipped: true }); cap15.size(160, 120); cap15.hide(); camOn15 = true; old15 = null; } catch (e) { cap15 = null; camOn15 = false; msg15 = 'カメラが使えないので、合成の動きで続けます'; } }
function camGrid15() {                    // カメラ → 16 × 12 の明るさ（0〜1）。まだ映っていなければ null
  if (!cap15 || !(cap15.width > 0)) return null; let el = cap15.elt; if (!el || !(el.readyState >= 2) || !(el.videoWidth > 0)) return null; cap15.loadPixels(); let n = cap15.pixels ? cap15.pixels.length / 4 : 0; if (n < 400) return null; let W = Math.max(1, Math.round(Math.sqrt((n * cap15.width) / cap15.height))), H = Math.floor(n / W), o = new Float64Array(GW15 * GH15);
  for (let y = 0; y < GH15; y++) for (let x = 0; x < GW15; x++) { let s = 0; for (let q = 0; q < 16; q++) { let px = Math.min(W - 1, Math.floor(((x + (0.5 + (q % 4)) / 4) * W) / GW15)), py = Math.min(H - 1, Math.floor(((y + (0.5 + (q >> 2)) / 4) * H) / GH15)), i = 4 * (py * W + px); s += cap15.pixels[i] + cap15.pixels[i + 1] + cap15.pixels[i + 2]; } o[y * GW15 + x] = s / 12240; } return o;
}
function ball15(t, seed, k) { let a = t * (0.5 + 0.13 * k) + seed * 1.9 + k * 2.4, on = (t + k * 5 + seed * 2) % 13 < 9; return { x: 0.5 + 0.42 * Math.sin(a), y: 0.52 + 0.3 * Math.sin(a * 1.7 + k), on }; }   // 合成の動き：ただよう 2 つの光の玉。ときどき休む
function light15(t, seed) { let o = new Float64Array(GW15 * GH15).fill(0.3); for (let k = 0; k < 2; k++) { let b = ball15(t, seed, k); if (!b.on) continue; for (let y = 0; y < GH15; y++) for (let x = 0; x < GW15; x++) { let d = Math.hypot((x + 0.5) / GW15 - b.x, ((y + 0.5) / GH15 - b.y) * 0.75); o[y * GW15 + x] += 0.6 * Math.exp((-d * d) / 0.008); } } return o; }
function change15(a, b, out, s) { for (let i = 0; i < out.length; i++) { let d = Math.abs(a[i] - b[i]); out[i] = d > SOFT15 ? clampv((d - SOFT15) * 6 * s, 0, 1) : 0; } return out; }   // マスごとの動き（0〜1）
function centre15(c) { let s = 0, x = 0, y = 0; for (let i = 0; i < c.length; i++) { s += c[i]; x += c[i] * ((i % GW15) + 0.5); y += c[i] * (Math.floor(i / GW15) + 0.5); } return s > 0.05 ? { x: x / s / GW15, y: y / s / GH15, amt: clampv(s / 12, 0, 1) } : null; }   // 動きのまん中と量
function near15(c, x, y, r) { let s = 0; for (let i = 0; i < c.length; i++) if (c[i] > 0) { let d = Math.hypot(((i % GW15) + 0.5) / GW15 - x, (Math.floor(i / GW15) + 0.5) / GH15 - y); if (d < r) s += c[i] * (1 - d / r); } return s; }   // (x, y) の近くの動き
function push15(c, x) { let s = 0; for (let i = 0; i < c.length; i++) if (c[i] > 0) { let d = ((i % GW15) + 0.5) / GW15 - x; if (Math.abs(d) < 0.16) s -= c[i] * Math.sign(d) * Math.sin((Math.PI * Math.abs(d)) / 0.16); } return clampv(s, -4, 4); }   // 草を押す力：動きから遠ざかる向き

function draw() {
  let dt = frameDt(); tm15 += dt; acc15 += dt; if (acc15 >= READ15) { acc15 = Math.min(acc15 - READ15, READ15); let g = camOn15 ? camGrid15() : null, isLive = !!g; if (!g) g = light15(tm15, seed15); if (isLive !== live15) { old15 = null; live15 = isLive; } if (old15) change15(old15, g, cells15, sens15); else cells15.fill(0); old15 = g; if (!live15 && mouse15 && !autoOn) { cells15.fill(0); let v = Math.min(1, Math.hypot(mouse15.dx, mouse15.dy) * 14 * sens15); for (let i = 0; i < cells15.length; i++) { let d = Math.hypot(((i % GW15) + 0.5) / GW15 - mouse15.x, (Math.floor(i / GW15) + 0.5) / GH15 - mouse15.y); cells15[i] = v * Math.max(0, 1 - d / 0.13); } mouse15.dx = 0; mouse15.dy = 0; } spot15 = centre15(cells15); msg15 = camOn15 && !isLive ? 'カメラを待っています（合成の動きを使用中）' : camOn15 ? '' : msg15; }
  for (let i = 0; i < glow15.length; i++) glow15[i] += (1 - Math.exp(-dt / (cells15[i] > glow15[i] ? 0.08 : 0.7))) * (cells15[i] - glow15[i]); amt15 += (1 - Math.exp(-dt / 0.8)) * ((spot15 ? spot15.amt : 0) - amt15); bloom15 += (1 - Math.exp(-dt / 6)) * (clampv(1 - 1.6 * amt15, 0, 1) - bloom15); simA15 += dt; let n = 0; while (simA15 >= DT15 && n++ < 5) { simA15 -= DT15; if (n === 1) for (let q of grass15) q.f = 9 * push15(glow15, q.x) + 0.7 * Math.sin(tm15 * 0.9 + q.x * 7); for (let q of grass15) q.y = blade15(q.y, q.f, q.om, DT15); for (let b of birds15) fly15(b, near15(glow15, b.x, b.y, 0.2), DT15); } if (simA15 > DT15) simA15 = 0;
  room15(); let W = width, H = height; noStroke(); fill(...NIGHT, 220); rect(0, 0, W, 78); say('影であそぶ部屋 📷', 30, 36, INK, 23); say('C カメラ ' + (camOn15 ? 'オン（押すと切る）' : 'オフ') + '　マウス 動きを作る　↑↓ 応えやすさ ' + fmtN(sens15, 1) + '　N 別の動き　A 自動　R はじめから　S 画像を保存', 30, 62, DIMC, 14);
  // ---- 右下：使っている数だけを、かくさず見せる
  let pw = 306, ph = 214, px = W - pw - 34, py = H - ph - 78; noStroke(); fill(...PANEL, 238); rect(px, py, pw, ph, 14); let gw = 128, gh = 96; say(live15 ? 'カメラの動き（16 × 12）' : autoOn || !mouse15 ? '合成の動き（16 × 12）' : 'マウスの動き（16 × 12）', px + 14, py + 24, INK, 13); for (let i = 0; i < glow15.length; i++) { fill(...mixCol([40, 34, 54], GLASS, cells15[i])); rect(px + 14 + ((i % GW15) * gw) / GW15, py + 36 + (Math.floor(i / GW15) * gh) / GH15, gw / GW15 - 1, gh / GH15 - 1); } if (spot15) { noFill(); stroke(...BADC); strokeWeight(2.5); circle(px + 14 + spot15.x * gw, py + 36 + spot15.y * gh, 12); } let tx = px + 156; say('使う', tx, py + 50, OKC, 13); say('動きの場所と量', tx, py + 69, INK, 13); say('使わない', tx, py + 96, BADC, 13); say('顔・人の形・名前', tx, py + 115, INK, 13); say('映像は出さない', tx, py + 134, DIMC, 12); say('動きの量', px + 14, py + 160, DIMC, 13); hbar(px + 84, py + 150, pw - 100, 11, amt15, GLASS); say(msg15 || (amt15 > 0.18 ? '草がなびき、鳥が飛び立っています' : bloom15 > 0.7 ? '静かなので、花が開きました' : 'だんだん静かになってきました'), px + 14, py + 192, INK, 13);
  let bw = (W - 60) / 7, by = H - 62; BLOCK15.forEach((s, i) => { let on = i === 3; noStroke(); fill(...(on ? TERRA : PANEL), 240); rect(30 + i * bw + 3, by, bw - 6, 26, 13); say(112 + i + ' ' + s, 30 + i * bw + bw / 2, by + 18, on ? NIGHT : INK, 12, CENTER); }); autoBadge(); drawSelfTest();
}
function blade15(y, f, om, h) { return rk4((t, q) => [q[1], -om * om * q[0] - DAMP15 * q[1] + f], y, 0, h); }   // 草 1 本：[傾き, 傾く速さ]
function fly15(b, near, h) {              // 鳥：近くで動きがあると飛び立ち、静かになると枝へもどる（刻み h の半陰的オイラー法）
  if (near > 0.5) b.up = 2.6; else b.up = Math.max(0, b.up - h); let gx = b.up > 0 ? 0.5 + 0.44 * Math.sin(b.ph + b.up * 1.3) : b.hx, gy = b.up > 0 ? 0.1 + 0.05 * Math.sin(b.ph * 2 + b.up) : b.hy, k = b.up > 0 ? 5 : 3.2; b.vx += h * (k * (gx - b.x) - 2.6 * b.vx); b.vy += h * (k * (gy - b.y) - 2.6 * b.vy); b.x += h * b.vx; b.y += h * b.vy; if (Math.abs(b.vx) > 0.03) b.d = Math.sign(b.vx);
}
function room15() {                      // 夕方の障子と、影絵の草・木・鳥
  let W = width, H = height, y0 = 78, h = H - 78, fl = y0 + h * 0.88, ik = [48, 34, 52], c = drawingContext; gradBox(0, y0, W, h, [252, 206, 138], [222, 128, 92]); softDot(W * 0.66, y0 + h * 0.34, h * 0.62, [255, 244, 206], 0.95); noStroke(); fill(255, 236, 190); circle(W * 0.66, y0 + h * 0.34, h * 0.2);
  for (let i = 0; i < glow15.length; i++) if (glow15[i] > 0.02) softDot((((i % GW15) + 0.5) / GW15) * W, y0 + ((Math.floor(i / GW15) + 0.5) / GH15) * h * 0.92, h * 0.13, [255, 252, 226], 0.4 * glow15[i]);
  c.save(); c.fillStyle = 'rgba(150,88,86,0.5)'; c.beginPath(); c.moveTo(0, fl); for (let i = 0; i <= 50; i++) { let u = i / 50; c.lineTo(W * u, y0 + h * (0.62 - 0.07 * Math.sin(u * 7) - 0.03 * Math.sin(u * 23))); } c.lineTo(W, fl); c.fill(); c.restore();
  stroke(...ik); noFill(); strokeWeight(h * 0.022); bezier(W * 0.02, y0 + h * 0.5, W * 0.2, y0 + h * 0.3, W * 0.5, y0 + h * 0.42, W * 0.98, y0 + h * 0.31); strokeWeight(h * 0.05); line(W * 0.02, fl, W * 0.025, y0 + h * 0.44); for (let i = 0; i < 9; i++) { let u = 0.08 + i * 0.1, bx = W * u, by = y0 + h * (0.42 - 0.03 * Math.sin(u * 6)), up = i % 2 ? 1 : -1; strokeWeight(3); line(bx, by, bx + 26, by + up * 40); noStroke(); fill(...ik); for (let k = 0; k < 4; k++) ellipse(bx + 8 + k * 8, by + up * (12 + k * 11), 24, 11); stroke(...ik); }
  for (let b of birds15) { let x = b.x * W, y = y0 + b.y * h, f = Math.hypot(b.vx, b.vy) > 0.05 ? Math.sin(tm15 * 11 + b.ph) : 0, s = h * 0.03; push(); translate(x, y); scale(b.d, 1); noStroke(); fill(...ik); ellipse(0, 0, s * 2, s * 1.25); circle(s * 0.95, -s * 0.55, s * 0.95); poly([[s * 1.35, -s * 0.7], [s * 1.95, -s * 0.5], [s * 1.35, -s * 0.35]]); poly([[-s * 0.7, 0], [-s * 2, -s * 0.2], [-s * 1.8, s * 0.35]]); if (f !== 0) { poly([[-s * 0.6, -s * 0.2], [s * 0.4, -s * 0.2], [-s * 0.4, -s * 0.2 - 1.7 * s * f]]); poly([[-s * 0.5, -s * 0.1], [s * 0.5, -s * 0.1], [s * 0.2, -s * 0.1 - 1.4 * s * f]]); } pop(); }
  noFill(); for (let q of grass15) { let gx = q.x * W, L = q.len * h * 0.95, a = clampv(q.y[0], -1.2, 1.2), tx = gx + Math.sin(a) * L, ty = fl - Math.cos(a) * L; stroke(...ik); strokeWeight(3.5); noFill(); bezier(gx, fl, gx, fl - L * 0.4, gx + Math.sin(a * 0.5) * L * 0.7, fl - Math.cos(a * 0.5) * L * 0.75, tx, ty); noStroke(); fill(...ik); if (q.k === 0) { for (let k = 0; k < 6; k++) { let an = a + (k - 2.5) * 0.5 * (0.25 + 0.75 * bloom15), r = h * 0.03; push(); translate(tx, ty); rotate(an); ellipse(0, -r * 0.7, r * 0.55, r * 1.4); pop(); } } else if (q.k === 1) { push(); translate(tx, ty); rotate(a); ellipse(0, 0, h * 0.014, h * 0.07); pop(); } }
  noStroke(); fill(...ik); rect(0, fl - 3, W, H - fl + 3); stroke(...mixCol(ik, NIGHT, 0.4)); strokeWeight(9); for (let i = 0; i <= 4; i++) line((W * i) / 4, y0, (W * i) / 4, fl); strokeWeight(3); for (let i = 1; i < 12; i++) if (i % 3) line((W * i) / 12, y0, (W * i) / 12, fl); for (let i = 1; i < 5; i++) line(0, y0 + ((fl - y0) * i) / 5, W, y0 + ((fl - y0) * i) / 5);
}
function mouseMoved() { if (frameCount < 6 || camOn15) return; let x = mouseX / width, y = clampv((mouseY - 78) / (height - 78), 0, 1); if (mouse15) { mouse15.dx += x - mouse15.x; mouse15.dy += y - mouse15.y; mouse15.x = x; mouse15.y = y; } else mouse15 = { x, y, dx: 0, dy: 0 }; autoOn = false; }
function mouseDragged() { mouseMoved(); return false; }
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('shadow_play', restart15)) return false;
  if (key === 'c' || key === 'C') { if (camOn15) { camOff15(); old15 = null; msg15 = ''; } else camStart15(); return false; }
  if (key === UP_ARROW) sens15 = Math.min(3, Math.round(sens15 * 10 + 2) / 10); else if (key === DOWN_ARROW) sens15 = Math.max(0, Math.round(sens15 * 10 - 2) / 10); else if (key === 'n' || key === 'N') { seed15++; old15 = null; } return false;
}

// やってみよう
// 1. マウスをゆっくり・すばやく動かそう。鳥が飛び立つのは、どんな動き？ 止まっていると、何が起きる？
// 2. カメラで試すなら、まわりの人にひとこと言ってから。どこに立てば、草だけを動かせる？
// 3. ★ SOFT15 を 0 にすると、だれもいなくても草がゆれるのはなぜ？
// 4. 16 × 12 マスの「動き」だけで、何が分からないままになっている？ それは、足りない所？ それとも、よい所？
// 5. 大きく動けない人も楽しめるように、↑↓ の応えやすさのほかに、どんな工夫ができる？

// ---- 自己テスト（合成の動きだけを使う）
function selfTest() {
  selfTestResults = []; let mk = () => new Float64Array(GW15 * GH15), a = light15(2, 1), b = light15(2 + READ15, 1), c = change15(a, b, mk(), 1); check('明るさが同じなら、動きはどのマスも 0。まん中もない', change15(a, a, mk(), 1).every((v) => v === 0) && centre15(mk()) === null); check('動きはいつも 0〜1。応えやすさ 0 なら何も起きない', c.every((v) => v >= 0 && v <= 1) && c.some((v) => v > 0.1) && change15(a, b, mk(), 0).every((v) => v === 0)); check('カメラのざらつきほどの小さな変わり方は、数えない', change15(a, a.map((v, i) => v + (i % 2 ? 0.012 : -0.012)), mk(), 3).every((v) => v === 0));
  let one = mk(); one[5 * GW15 + 3] = 1; let q = centre15(one); check('1 マスだけ動けば、動きのまん中はそのマス。草は、動きから遠ざかる向きに押される', near(q.x, 3.5 / GW15, 1e-9) && near(q.y, 5.5 / GH15, 1e-9) && push15(one, q.x + 0.08) > 0.5 && push15(one, q.x - 0.08) < -0.5 && push15(one, q.x + 0.3) === 0);
  let same = [1, 5, 9.3].every((t) => light15(t, 2).every((v, i) => near(v, light15(t, 2)[i], 0))); check('合成の動きは、いつも同じ（ちがう種ならちがう）', same && light15(3, 1).some((v, i) => Math.abs(v - light15(3, 2)[i]) > 0.05)); let y = [0.6, 0], T = 0; for (let i = 0; i < 90; i++) { y = blade15(y, 0, OM15, DT15); T += DT15; } let g = DAMP15 / 2, w = Math.sqrt(OM15 * OM15 - g * g); check('草のゆれは、減っていく振動の式と合う（1.5 秒後）', near(y[0], 0.6 * Math.exp(-g * T) * (Math.cos(w * T) + (g / w) * Math.sin(w * T)), 1e-5));
  let r = { hx: 0.3, hy: 0.3, x: 0.3, y: 0.3, vx: 0, vy: 0, up: 0, ph: 1, d: 1 }; for (let i = 0; i < 120; i++) fly15(r, 1, DT15); let hi = r.y; for (let i = 0; i < 900; i++) fly15(r, 0, DT15); check('鳥は、動きがあると飛び立ち、静かになると枝にもどる', hi < 0.2 && near(r.x, 0.3, 0.01) && near(r.y, 0.3, 0.01)); reportSelfTest();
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
