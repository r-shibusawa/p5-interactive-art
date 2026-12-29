// ============================================
// 12 いま声をかけてよい？ ─ 積み木を組む生きものに、鳥が手紙を届ける。作業の途中で声をかけるとじゃまになり、区切りまで待つとじゃまは小さい。
// けれど、待たせすぎると用事に間に合わない。急ぎの手紙はすぐに、のんびりした手紙は区切りまで。
// 「つり合い」の決まり：待たせた損が、途中でじゃまする損の差（1 − 0.1）と同じになったら、もう待たずに届ける。
// 区切りがいつ来るかを知らなくても、あとから全部を知って決めた「いちばん良い届け方」の 2 倍より悪くならない。
// 損の数字は、この教材で決めた模型。1〜4 決まり　← → 急ぎの重み　N 別の 1 分　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（縁側の午後：日に焼けた木、畳のみどり、藍の日かげ、柿の実）
const YUKA = [241, 231, 211];            // 背景（日に焼けた木）
const INK = [40, 46, 70];                // 文字（濃い藍）
const TATAMI = [116, 142, 78], KIGI = [188, 146, 96], AIIRO = [62, 86, 138], KAKI = [214, 102, 46], KUWA = [146, 98, 120], OKC = [52, 116, 74], BADC = [190, 38, 38];
const DIMC = [110, 100, 92], PANEL = [252, 247, 236], LINEC = [214, 199, 170];

const MID12 = 1, EDGE12 = 0.1;           // ★ 途中でじゃまする損と、区切りで声をかける損
const MAIL12 = [['急ぎ', 0.3, 5, BADC], ['ふつう', 9, 0.16, KAKI], ['のんびり', 22, 0.03, TATAMI]];   // ★ [種類, 待ってよい長さ（秒）, 1 秒待たせる損, 色]
const RULE12 = [['すぐに届ける', '待たせないが、じゃまばかり'], ['区切りまで待つ', '待ってよい長さをこえない'], ['つり合い', '待たせた損 = じゃまの損の差 になったら'], ['まとめて届ける', '15 秒ごと（待ってよい長さまで）']], LEN12 = 60;
let rule12 = 2, seed12 = 1, press12 = 1, clock12 = 0, day12 = null, res12 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart12(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart12() { rule12 = 2; seed12 = 1; press12 = 1; clock12 = 6; renew12(); }
function renew12() { day12 = makeDay12(seed12); res12 = [0, 1, 2, 3].map((r) => deliver12(day12, r, press12)); }
function makeDay12(seed) { rngPush(1200 + seed); let cut = [0], mail = []; while (cut[cut.length - 1] < LEN12 + 40) cut.push(cut[cut.length - 1] + 3.5 + 7 * rnd()); for (let i = 0; i < 12; i++) { let u = rnd(); mail.push({ t: ((i + 0.15 + 0.7 * rnd()) * (LEN12 - 6)) / 12, k: u < 0.2 ? 0 : u < 0.65 ? 1 : 2 }); } rngPop(); return { cut, mail }; }   // 作業の区切りの時刻と、12 通の手紙
function nextCut12(day, t) { for (let c of day.cut) if (c >= t) return c; return Infinity; }
function when12(day, m, rule, pr) {      // いつ届けるか。区切りの時刻は、来るまでわからない前提（min で書けるのは、来たらその場で届けるという意味）
  let L = MAIL12[m.k][1], u = MAIL12[m.k][2] * pr, c = nextCut12(day, m.t); if (rule === 0) return m.t; if (rule === 1) return Math.min(c, m.t + L); if (rule === 2) return Math.min(c, m.t + Math.min(L, (MID12 - EDGE12) / u)); return Math.min(m.t + L, Math.ceil(m.t / 15) * 15);
}
function cost12(day, m, t, pr) { let mid = !day.cut.some((c) => Math.abs(c - t) < 1e-9); return { mid, wait: t - m.t, dis: mid ? MID12 : EDGE12, late: MAIL12[m.k][2] * pr * (t - m.t) }; }
function best12(day, m, pr) { let L = MAIL12[m.k][1], c = nextCut12(day, m.t), a = cost12(day, m, m.t, pr), v = a.dis + a.late; if (c <= m.t + L) { let b = cost12(day, m, c, pr); v = Math.min(v, b.dis + b.late); } return v; }   // あとから全部を知って決めたときの、いちばん小さい損
function deliver12(day, rule, pr) { let list = day.mail.map((m) => { let t = when12(day, m, rule, pr), c = cost12(day, m, t, pr); return { m, t, ...c }; }); return { list, mid: list.filter((q) => q.mid).length, dis: sumOf(list.map((q) => q.dis)), late: sumOf(list.map((q) => q.late)), best: sumOf(day.mail.map((m) => best12(day, m, pr))) }; }

function draw() {
  clock12 += Math.min(deltaTime, 100) / 1000; if (clock12 > LEN12 + 2) { clock12 = 0; if (autoOn) { rule12 = (rule12 + 1) % 4; if (rule12 === 0) { seed12++; renew12(); } } } let t = clock12, R = res12[rule12]; if (autoOn && Math.floor(t / 15) !== Math.floor((t - 0.02) / 15) && t > 1) rule12 = [2, 0, 1, 3][Math.floor(t / 15) % 4]; R = res12[rule12];
  yukaBg(); hudTitle('いま声をかけてよい？', '1〜4 決まり　← → 急ぎの重み　N 別の 1 分　A 自動　R はじめから　S 画像を保存'); let x = 40, y = 90, w = width * 0.62, h = height * 0.45, ci = 0; while (day12.cut[ci + 1] <= t) ci++; let a0 = day12.cut[ci], a1 = day12.cut[ci + 1], u = (t - a0) / (a1 - a0), just = R.list.filter((q) => t >= q.t && t - q.t < 1.4), hit = just.some((q) => q.mid), wait = R.list.filter((q) => t >= q.m.t && t < q.t);
  clipBox(x, y, w, h, 16, () => {
    hills(x, y, w, h * 0.72, 1); gradBox(x, y + h * 0.68, w, h * 0.32, [216, 178, 124], [180, 138, 88]); let by = y + h * 0.9, n = 6, done = Math.min(n, Math.floor(u * n + 0.0001)), bx = x + w * 0.42, bs = h * 0.105, sh = hit ? 3 * Math.sin(t * 50) : 0; for (let k = 0; k < Math.min(4, ci); k++) tower12(x + w * (0.05 + 0.055 * k), by - h * 0.13, h * 0.05, 6, ci - 1 - k, 0);
    tower12(bx, by, bs, done, ci, sh); let hold = u * n - done; if (done < n) { let q = smooth01(hold); noStroke(); fill(...mixCol([[214, 120, 70], [120, 146, 84], [84, 108, 160]][(done + ci) % 3], [255, 250, 230], 0.2)); rect(x + w * 0.31 + (bx - x - w * 0.31) * q - bs / 2 + sh, by - bs * (1.4 + done * q + 1.6 * Math.sin(Math.PI * q)) + bs * 0.4, bs, bs * 0.96, 4); } critter(x + w * 0.28 + sh, by, h * 0.42, [232, 186, 134], { look: hit ? [1, -1] : [0.7, 0.2 - 0.1 * done], open: hit ? 0.9 : 0, arm: [0, hit ? 0.9 : 0.4 + 0.3 * Math.sin(hold * Math.PI)], blink: t % 3.7 < 0.12 ? 1 : 0 });
    let px = x + w * 0.62, py = y + h * 0.36; stroke(...mixCol(KIGI, INK, 0.35)); strokeWeight(7); line(px, py + 6, x + w, py - 8); strokeWeight(3); line(px + w * 0.12, py, px + w * 0.16, py - 26); let all = wait.concat(just.map((q) => ({ ...q, go: 1 }))); all.forEach((q) => { let i = q.m.k, slot = wait.indexOf(q), g = q.go ? clampv((t - q.t) / 0.5, 0, 1) : 0, sx = q.go ? px + 40 + (x + w * 0.42 - px - 40) * g : px + 34 + slot * 62, sy = q.go ? py - 20 - 30 * Math.sin(Math.PI * g) + (y + h * 0.4 - py) * g : py - 5 - 2.4 * slot; bird12(sx, sy, h * 0.085, MAIL12[i][3], q.go ? t * 22 : 0, i); if (q.go) say(q.mid ? 'いま！？' : 'ひと休みにどうぞ', sx, sy - 40, q.mid ? BADC : OKC, 16, CENTER); });
    say(ci + 1 + ' つめの積み木　区切りまで ' + fmtN(a1 - t, 0) + ' 秒（鳥は知らない）', x + 16, y + 26, INK, 14); if (wait.length) say('待っている鳥 ' + wait.length + ' 羽', x + w - 16, y + 26, INK, 14, RIGHT);
  }); noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h, 16);
  // ---- 下：4 つの決まりの 1 分間
  let ty = y + h + 38, th = (height - ty - 40) / 4, X = (v) => x + (v / LEN12) * w; say('同じ 1 分を、4 つの決まりで（たて線 = 作業の区切り、○ 手紙が来た → ● 届けた、× = 途中でじゃました）', x, ty - 12, INK, 13);
  res12.forEach((r, k) => { let q = ty + k * th, my = q + th * 0.62, on = k === rule12; if (on) { noStroke(); fill(...KAKI, 32); rect(x - 6, q, w + 12, th - 2, 8); } say((k + 1) + ' ' + RULE12[k][0], x, q + 14, on ? KAKI : DIMC, 13); stroke(...LINEC); strokeWeight(6); line(x, my, x + w, my); stroke(...INK); strokeWeight(1.5); for (let c of day12.cut) if (c <= LEN12) line(X(c), my - 9, X(c), my + 9); r.list.forEach((d) => { let c = MAIL12[d.m.k][3], xa = X(d.m.t), xb = X(d.t); stroke(...c); strokeWeight(3); line(xa, my, xb, my); noFill(); strokeWeight(1.5); ellipse(xa, my, 7, 7); if (d.mid) { strokeWeight(3); line(xb - 5, my - 5, xb + 5, my + 5); line(xb - 5, my + 5, xb + 5, my - 5); } else { noStroke(); fill(...c); ellipse(xb, my, 12, 12); } }); stroke(...KAKI, 160); strokeWeight(1.5); line(X(Math.min(t, LEN12)), q + 2, X(Math.min(t, LEN12)), q + th - 4); });
  // ---- 右：損の内わけ
  let rx = x + w + 40, rw = width - rx - 36; say('1 分の損（小さいほど良い）', rx, y + 16, INK, 15); let mx = Math.max(...res12.map((r) => r.dis + r.late), 1), sp = Math.min(78, (h + 130) / 4); res12.forEach((r, k) => { let q = y + 34 + k * sp, on = k === rule12, a = (r.dis / mx) * (rw - 84), b2 = (r.late / mx) * (rw - 84); panelBox(rx, q, rw, sp - 8, 10); if (on) { noFill(); stroke(...KAKI); strokeWeight(2.5); rect(rx, q, rw, sp - 8, 10); } say((k + 1) + ' ' + RULE12[k][0], rx + 12, q + 22, on ? KAKI : INK, 14); say('途中でじゃま ' + r.mid + ' 回', rx + rw - 12, q + 22, DIMC, 13, RIGHT); noStroke(); fill(...KUWA); rect(rx + 12, q + 32, a, 14, 3); fill(...AIIRO); rect(rx + 12 + a, q + 32, b2, 14, 3); say(fmtN(r.dis + r.late, 1), rx + rw - 12, q + 45, INK, 16, RIGHT); });
  let q = y + 34 + 4 * sp + 14; noStroke(); fill(...KUWA); rect(rx, q - 10, 12, 12, 3); say('じゃまの損', rx + 18, q, INK, 13); fill(...AIIRO); noStroke(); rect(rx + 110, q - 10, 12, 12, 3); say('待たせた損', rx + 128, q, INK, 13); say('あとから知って決めた最小 ' + fmtN(R.best, 1), rx, q + 26, OKC, 14); say('急ぎの重み × ' + fmtN(press12, 2), rx, q + 50, INK, 14); if (q + 74 < height - 70) { let lx = rx; MAIL12.forEach((m) => { noStroke(); fill(...m[3]); ellipse(lx + 6, q + 70, 11, 11); say(m[0], lx + 16, q + 75, INK, 13); lx += 26 + 14 * m[0].length + 14; }); } if (q + 130 < height - 30) sayBox(RULE12[rule12][1] + '。', rx, q + 104, rw, DIMC, 13); autoBadge(); drawSelfTest();
}
function tower12(x, y, s, n, hueNo, sh) { for (let k = 0; k < n; k++) { noStroke(); fill(...[[214, 120, 70], [120, 146, 84], [84, 108, 160]][(k + hueNo) % 3]); rect(x - s / 2 + sh * (k / 6) + 3 * Math.sin(k * 2.3 + hueNo), y - s * (k + 1), s, s * 0.96, 4); fill(255, 255, 255, 50); rect(x - s / 2 + sh * (k / 6) + 3 * Math.sin(k * 2.3 + hueNo), y - s * (k + 1), s, s * 0.24, 4); } }
function bird12(x, y, s, col, fl, k) { noStroke(); fill(...mixCol(col, [255, 250, 236], 0.2)); ellipse(x, y - s * 0.7, s * 1.7, s * 1.35); triangle(x + s * 0.7, y - s * 0.8, x + s * 1.5, y - s * 1.1, x + s * 0.8, y - s * 0.4); fill(...mixCol(col, INK, 0.3)); push(); translate(x + s * 0.1, y - s * 0.75); rotate(fl ? Math.sin(fl) * 0.9 - 0.4 : 0.25); ellipse(s * 0.3, 0, s * 1.1, s * 0.6); pop(); fill(...INK); ellipse(x - s * 0.45, y - s * 0.95, s * 0.16, s * 0.18); fill(230, 170, 60); triangle(x - s * 0.8, y - s * 0.86, x - s * 1.12, y - s * 0.72, x - s * 0.8, y - s * 0.62); fill(255, 252, 244); stroke(...col); strokeWeight(1.5); rect(x - s * 1.7, y - s * 0.72, s * 0.8, s * 0.56, 2); line(x - s * 1.7, y - s * 0.72, x - s * 1.3, y - s * 0.42); line(x - s * 0.9, y - s * 0.72, x - s * 1.3, y - s * 0.42); noStroke(); }
function mousePressed() { let y = 90 + height * 0.45 + 38, k = Math.floor((mouseY - y) / ((height - y - 40) / 4)); if (mouseX > 34 && mouseX < 50 + width * 0.62 && k >= 0 && k < 4) { rule12 = k; autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('gentle_interrupt', restart12)) return false;
  if (key >= '1' && key <= '4') rule12 = +key - 1; else if (key === LEFT_ARROW) { press12 = Math.max(0.25, press12 / 2); renew12(); } else if (key === RIGHT_ARROW) { press12 = Math.min(8, press12 * 2); renew12(); } else if (key === 'n' || key === 'N') { seed12++; clock12 = 0; renew12(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1 と 2 をくらべよう。じゃまの回数と、待たせた長さは、どう入れかわる？
// 2. 急ぎの重みを 8 倍にすると、いちばん良い決まりは変わる？
// 3. ★ MAIL12 に「電話」や「ゲームの知らせ」を足すとしたら、待ってよい長さは？ それを決めるのは、送る人？ 受ける人？
// 4. 作業の区切りを機械に見張られるのは、うれしいことだろうか。どこまでなら知られてよい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let over = true, once = true, mids = [0, 0, 0, 0], bad = 0, n = 0, bal = true, urgent = 0, uOK = true, tot = [0, 0, 0, 0]; for (let s = 1; s <= 60; s++) { let d = makeDay12(s); for (let pr of [0.25, 1, 4]) for (let r = 0; r < 4; r++) { let o = deliver12(d, r, pr); if (o.list.length !== 12) once = false; for (let q of o.list) { n++; if (q.wait > MAIL12[q.m.k][1] + 1e-9 || q.wait < -1e-9) over = false; if (r === 2 && q.dis + q.late > 2 * best12(d, q.m, pr) + 1e-9) bal = false; if (q.dis + q.late < best12(d, q.m, pr) - 1e-9 && r !== 3) bad++; if (q.m.k === 0) { urgent++; if (q.wait > 0.31) uOK = false; } } if (pr === 1) { mids[r] += o.mid; tot[r] += o.dis + o.late; } } }
  check('どの決まりも、待ってよい長さをこえない（' + n + ' 通）', over && once && n === 60 * 3 * 4 * 12); check('区切りまで待つと、途中でじゃまする回数は、すぐ届けるときの 6 割以下', mids[1] < 0.6 * mids[0] && mids[0] > 600); check('つり合いの決まりは、あとから知って決めた最小の 2 倍をこえない（1 通ごと）', bal); check('その最小より小さい損の届け方はなかった（決まり 1〜3）', bad === 0);
  check('急ぎの手紙は、どの決まりでも 0.3 秒以内', uOK && urgent > 200); check('60 回の合計では、つり合いの損は、すぐ届けるより小さい', tot[2] < 0.9 * tot[0]); check('同じ種なら同じ 1 分、ちがう種ならちがう 1 分', JSON.stringify(makeDay12(4)) === JSON.stringify(makeDay12(4)) && JSON.stringify(makeDay12(4)) !== JSON.stringify(makeDay12(5))); reportSelfTest();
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
