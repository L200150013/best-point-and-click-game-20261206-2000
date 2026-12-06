// Nada Pasang — mesin game: state, input klik, teka-teki, dan gambar kanvas.
// Satu-satunya berkas yang tahu cara menggambar; data dunia tinggal di scenes.js,
// bunyi di audio.js, dan pose tangkapan layar di shots.js.
import { ITEMS, SCENES, LEVER_ORDER, LINES, hintFor } from './scenes.js';
import { ensureAudio, sfx, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

export const W = 1280;
export const H = 720;
const SCENE_H = 548;
const DIALOG_Y = 556;
const DIALOG_H = 76;
const INV_Y = 640;
const INV_H = 80;

/** Keadaan baru dari awal permainan. */
export function freshState() {
  return {
    screen: 'title',
    scene: 'dermaga',
    inventory: [],
    selected: null,
    flags: {
      readLog: false,
      glassUsed: false,
      hasKey: false,
      bellUnlocked: false,
      bellDone: false,
      ropeUsed: false,
      levers: [],
      doorOpen: false,
    },
    dialog: null,
    moves: 0,
    startedAt: 0,
    wonAt: 0,
    bellPresses: [],
    bellArmed: false,
    hover: null,
    pulse: 0,
  };
}

export const game = { state: freshState() };

/** Potong teks menjadi baris-baris yang muat dalam lebar piksel tertentu. */
export function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : line + ' ' + word;
    if (ctx.measureText(test).width <= maxWidth || line === '') line = test;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

function pointIn(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function hasItem(id) {
  return game.state.inventory.includes(id);
}

function addItem(id) {
  if (!hasItem(id)) game.state.inventory.push(id);
}

function say(speaker, text) {
  game.state.dialog = { speaker, text };
  const status = document.getElementById('status');
  if (status) status.textContent = speaker + ': ' + text;
}

/** Jalankan aksi sebuah hotspot yang diklik pemain. */
function actOn(hot) {
  const st = game.state;
  st.moves += 1;
  ensureAudio();
  if (hot.kind === 'nav') {
    st.scene = hot.to;
    st.dialog = null;
    st.bellArmed = false;
    sfx.click();
    return;
  }
  if (hot.kind === 'take') {
    if (hasItem(hot.item)) {
      say('Nima', 'Sudah ada di kantongku.');
      return;
    }
    addItem(hot.item);
    say('Nima', ITEMS[hot.item].name + ' masuk kantong. ' + ITEMS[hot.item].blurb);
    sfx.pickup();
    return;
  }
  if (hot.kind === 'talk') {
    if (!st.flags.readLog) {
      say('Oru', LINES.oruFresh);
    } else if (!st.flags.hasKey) {
      say('Oru', LINES.oruRemembered);
    } else {
      say('Oru', LINES.oruAfterKey);
    }
    sfx.click();
    return;
  }
  if (hot.kind === 'info') {
    if (hot.id === 'logbook') {
      if (!st.flags.readLog) {
        st.flags.readLog = true;
        say('Buku Log', LINES.logbook);
      } else {
        say('Buku Log', LINES.logbookAgain);
      }
    } else if (hot.id === 'jendela') {
      say('Nima', LINES.window);
    }
    sfx.click();
    return;
  }
  if (hot.kind === 'puzzle') {
    runPuzzle(hot);
  }
}

/** Satu teka-teki, dipilih dari id hotspotnya. */
function runPuzzle(hot) {
  const st = game.state;
  switch (hot.id) {
    case 'peta': {
      if (st.flags.glassUsed) {
        say('Nima', 'Pola garamnya sudah terungkap — kuncinya sudah di tanganku.');
        sfx.click();
      } else if (st.selected === 'kaca') {
        st.flags.glassUsed = true;
        st.flags.hasKey = true;
        addItem('kunci');
        say('Nima', LINES.mapRevealed);
        sfx.unlock();
      } else {
        say('Nima', LINES.mapPlain);
        sfx.click();
      }
      break;
    }
    case 'lonceng': {
      if (!st.flags.bellUnlocked) {
        if (st.selected === 'kunci') {
          st.flags.bellUnlocked = true;
          say('Nima', LINES.bellUnlocked);
          sfx.unlock();
        } else {
          say('Nima', LINES.bellLocked);
          sfx.click();
        }
      } else if (st.flags.bellDone) {
        say('Nima', 'Lonceng sudah berbunyi dengan benar — mekanismenya hidup.');
        sfx.click();
      } else if (st.selected === 'palu' || st.bellArmed) {
        st.bellArmed = true;
        st.bellPresses = [];
        say('Nima', LINES.bellReady);
        sfx.click();
      } else {
        say('Nima', 'Lonceng itu butuh palu untuk dibunyikan.');
        sfx.click();
      }
      break;
    }
    case 'katrol': {
      if (st.flags.ropeUsed) {
        say('Nima', 'Katrol sudah terakit rapi dengan tali tambat.');
        sfx.click();
      } else if (st.selected === 'tali') {
        st.flags.ropeUsed = true;
        say('Nima', LINES.pulleyDone);
        sfx.unlock();
      } else {
        say('Nima', LINES.pulleyNoRope);
        sfx.click();
      }
      break;
    }
    case 'tuasKiri':
    case 'tuasTengah':
    case 'tuasKanan': {
      const name = hot.id.replace('tuas', '').toLowerCase();
      if (!st.flags.ropeUsed) {
        say('Nima', LINES.leverStuck);
        sfx.clunk();
        break;
      }
      if (st.flags.doorOpen) {
        say('Nima', 'Semua tuas sudah pada tempatnya.');
        sfx.click();
        break;
      }
      st.flags.levers.push(name);
      const want = LEVER_ORDER[st.flags.levers.length - 1];
      if (name !== want) {
        st.flags.levers = [];
        say('Nima', LINES.leverReset);
        sfx.wrong();
      } else if (st.flags.levers.length === LEVER_ORDER.length) {
        say('Nima', 'Ketiga tuas terkunci berurutan — mekanisme pompa berderak hidup!');
        sfx.unlock();
      } else {
        say('Nima', LINES.leverGood);
        sfx.clunk();
      }
      break;
    }
    case 'pintu': {
      if (st.flags.doorOpen) {
        say('Nima', 'Pintu sudah terbuka — cahaya lampu menyapu laut.');
        sfx.click();
      } else if (st.flags.levers.length === LEVER_ORDER.length) {
        st.flags.doorOpen = true;
        winGame();
      } else {
        say('Nima', LINES.doorLocked);
        sfx.clunk();
      }
      break;
    }
    default:
      sfx.click();
  }
}

/** Menang: lampu menyala, layar akhir tampil. */
function winGame() {
  const st = game.state;
  st.wonAt = Date.now();
  st.screen = 'win';
  st.dialog = null;
  say('Oru', LINES.doorOpen);
  sfx.win();
}

/** Ubah koordinat layar menjadi koordinat logis kanvas 1280x720. */
function toLogical(canvas, clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((clientX - r.left) / r.width) * W,
    y: ((clientY - r.top) / r.height) * H,
  };
}

function inventorySlot(index) {
  return { x: 110 + index * 92, y: INV_Y + 12, w: 80, h: 56 };
}

function restartButton() {
  return { x: W / 2 - 130, y: 520, w: 260, h: 56 };
}

function startButton() {
  return { x: W / 2 - 150, y: 500, w: 300, h: 60 };
}

/** Klik utama: judul, menang, kantong, lalu hotspot. */
function onClick(canvas, clientX, clientY) {
  const st = game.state;
  const p = toLogical(canvas, clientX, clientY);
  ensureAudio();
  if (st.screen === 'title') {
    if (pointIn(p.x, p.y, startButton())) {
      st.screen = 'play';
      st.startedAt = Date.now();
      say('Nima', LINES.objective);
      sfx.pickup();
    }
    return;
  }
  if (st.screen === 'win') {
    if (pointIn(p.x, p.y, restartButton())) {
      game.state = freshState();
      game.state.screen = 'play';
      game.state.startedAt = Date.now();
      say('Nima', LINES.objective);
      sfx.pickup();
    }
    return;
  }
  for (let i = 0; i < st.inventory.length; i += 1) {
    if (pointIn(p.x, p.y, inventorySlot(i))) {
      const id = st.inventory[i];
      st.selected = st.selected === id ? null : id;
      say('Nima', st.selected ? ITEMS[id].name + ' dipilih. ' + ITEMS[id].blurb : ITEMS[id].name + ' disimpan.');
      sfx.click();
      return;
    }
  }
  for (const hot of SCENES[st.scene].hotspots) {
    if (pointIn(p.x, p.y, hot)) {
      actOn(hot);
      return;
    }
  }
  st.selected = null;
}

/** Tekan-tahan pada lonceng: durasi menentukan pendek atau panjang. */
let pressStart = 0;
let pressHot = null;

function onPressDown(canvas, clientX, clientY) {
  const st = game.state;
  if (st.screen !== 'play' || !st.bellArmed || st.flags.bellDone) return;
  const p = toLogical(canvas, clientX, clientY);
  const bell = SCENES[st.scene].hotspots.find((h) => h.id === 'lonceng');
  if (bell && pointIn(p.x, p.y, bell)) {
    pressStart = Date.now();
    pressHot = bell;
  }
}

function onPressUp(canvas, clientX, clientY) {
  const st = game.state;
  if (!pressHot) return;
  pressHot = null;
  const held = Date.now() - pressStart;
  const kind = held >= 300 ? 'panjang' : 'pendek';
  st.bellPresses.push(kind);
  if (kind === 'panjang') sfx.bellLong();
  else sfx.bellShort();
  const want = ['pendek', 'pendek', 'panjang'];
  const ok = st.bellPresses.every((v, i) => v === want[i]);
  if (!ok) {
    st.bellPresses = [];
    st.bellArmed = false;
    say('Nima', LINES.bellWrong);
    sfx.wrong();
    return;
  }
  if (st.bellPresses.length === want.length) {
    st.flags.bellDone = true;
    st.bellArmed = false;
    st.bellPresses = [];
    say('Nima', LINES.bellDone);
    sfx.win();
  } else {
    say('Nima', 'Ketukan ' + st.bellPresses.length + ' dari 3: ' + kind + '. Lanjutkan ritmenya.');
  }
}

/** Pasang semua pendengar input pada kanvas. */
export function bindInput(canvas) {
  canvas.addEventListener('click', (e) => onClick(canvas, e.clientX, e.clientY));
  canvas.addEventListener('mousedown', (e) => onPressDown(canvas, e.clientX, e.clientY));
  canvas.addEventListener('mouseup', (e) => onPressUp(canvas, e.clientX, e.clientY));
  canvas.addEventListener('mousemove', (e) => {
    const st = game.state;
    if (st.screen !== 'play') {
      st.hover = null;
      return;
    }
    const p = toLogical(canvas, e.clientX, e.clientY);
    st.hover = null;
    for (const hot of SCENES[st.scene].hotspots) {
      if (pointIn(p.x, p.y, hot)) {
        st.hover = hot.id;
        break;
      }
    }
    for (let i = 0; i < st.inventory.length; i += 1) {
      if (pointIn(p.x, p.y, inventorySlot(i))) st.hover = 'inv' + i;
    }
  });
  canvas.addEventListener('mouseleave', () => {
    game.state.hover = null;
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'm' || e.key === 'M') toggleMute();
  });
}

/* ---------------- Gambar ---------------- */

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function chip(ctx, x, y, text, hot) {
  ctx.font = 'bold 15px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 22;
  ctx.fillStyle = hot ? 'rgba(255, 209, 102, 0.95)' : 'rgba(10, 20, 38, 0.82)';
  roundRect(ctx, x - w / 2, y, w, 26, 13);
  ctx.fill();
  ctx.fillStyle = hot ? '#1a2a44' : '#ffe9a8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 14);
}

/** Ikon kecil tiap benda di kantong, digambar dari bentuk, bukan gambar luar. */
function drawGlyph(ctx, glyph, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineWidth = 3;
  if (glyph === 'glass') {
    ctx.fillStyle = '#7fd4ff';
    ctx.strokeStyle = '#e8f7ff';
    ctx.beginPath();
    ctx.moveTo(-0.5 * s, -0.4 * s);
    ctx.lineTo(0.5 * s, -0.4 * s);
    ctx.lineTo(0.3 * s, 0.45 * s);
    ctx.lineTo(-0.3 * s, 0.45 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (glyph === 'hammer') {
    ctx.strokeStyle = '#d9a066';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, -0.4 * s);
    ctx.lineTo(0.35 * s, 0.4 * s);
    ctx.stroke();
    ctx.fillStyle = '#8a6b4f';
    ctx.fillRect(-0.45 * s, -0.55 * s, 0.9 * s, 0.3 * s);
  } else if (glyph === 'key') {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-0.2 * s, 0, 0.28 * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0.05 * s, 0);
    ctx.lineTo(0.55 * s, 0);
    ctx.moveTo(0.4 * s, 0);
    ctx.lineTo(0.4 * s, 0.2 * s);
    ctx.moveTo(0.55 * s, 0);
    ctx.lineTo(0.55 * s, 0.2 * s);
    ctx.stroke();
  } else if (glyph === 'rope') {
    ctx.strokeStyle = '#e8dcc3';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i <= 10; i += 1) {
      const x = -0.5 * s + (i / 10) * s;
      const y = Math.sin((i / 10) * Math.PI * 2) * 0.25 * s;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Nima, penjaga baru berjubah hujan kuning. */
function drawNima(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.quadraticCurveTo(26, -46, 24, -6);
  ctx.lineTo(18, 26);
  ctx.lineTo(-18, 26);
  ctx.lineTo(-24, -6);
  ctx.quadraticCurveTo(-26, -46, 0, -52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f6d488';
  ctx.beginPath();
  ctx.arc(0, -58, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(0, -60, 15, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22314d';
  ctx.beginPath();
  ctx.arc(-5, -58, 2, 0, Math.PI * 2);
  ctx.arc(5, -58, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Oru, penjaga tua bertopi kerang. */
function drawOru(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#5b7a99';
  ctx.beginPath();
  ctx.moveTo(0, -50);
  ctx.quadraticCurveTo(28, -44, 26, 0);
  ctx.lineTo(20, 28);
  ctx.lineTo(-20, 28);
  ctx.lineTo(-26, 0);
  ctx.quadraticCurveTo(-28, -44, 0, -50);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8c9a0';
  ctx.beginPath();
  ctx.arc(0, -56, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#dfe9f2';
  ctx.beginPath();
  ctx.arc(0, -64, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9d6e2';
  ctx.beginPath();
  ctx.arc(0, -70, 14, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22314d';
  ctx.beginPath();
  ctx.arc(-5, -56, 2, 0, Math.PI * 2);
  ctx.arc(5, -56, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8c9a0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-14, -52);
  ctx.quadraticCurveTo(0, -44, 14, -52);
  ctx.stroke();
  ctx.restore();
}

/** Latar Dermaga: laut malam, mercusuar di kejauhan, papan kayu. */
function paintDermaga(ctx, st) {
  const grad = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  grad.addColorStop(0, '#1b2f52');
  grad.addColorStop(1, '#0e1a30');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, SCENE_H);
  ctx.fillStyle = '#f6d488';
  for (const [sx, sy, sr] of [[180, 70, 2], [420, 46, 1.6], [700, 84, 2], [980, 52, 1.6], [1160, 96, 2]]) {
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#16324a';
  ctx.fillRect(0, 330, W, SCENE_H - 330);
  ctx.strokeStyle = 'rgba(127, 212, 255, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(60 + i * 230, 360 + i * 22);
    ctx.lineTo(260 + i * 230, 360 + i * 22);
    ctx.stroke();
  }
  // Mercusuar di kejauhan, lampunya menyapu laut.
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(1150, 330);
  ctx.lineTo(1170, 130);
  ctx.lineTo(1200, 130);
  ctx.lineTo(1220, 330);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = st.flags.bellDone ? '#ffd166' : '#5b6b7a';
  ctx.fillRect(1162, 104, 46, 28);
  const beam = ctx.createLinearGradient(1160, 118, 700, 118);
  beam.addColorStop(0, 'rgba(255, 209, 102, 0.45)');
  beam.addColorStop(1, 'rgba(255, 209, 102, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(1162, 112);
  ctx.lineTo(700, 60);
  ctx.lineTo(700, 170);
  ctx.lineTo(1162, 126);
  ctx.closePath();
  ctx.fill();
  // Papan dermaga di depan.
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(0, 470, W, SCENE_H - 470);
  ctx.strokeStyle = '#54371f';
  ctx.lineWidth = 3;
  for (let x = 0; x < W; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, 470);
    ctx.lineTo(x, SCENE_H);
    ctx.stroke();
  }
  // Meja buku log, peta, dan Oru.
  ctx.fillStyle = '#7a5a38';
  ctx.fillRect(110, 400, 170, 14);
  ctx.fillRect(120, 414, 10, 56);
  ctx.fillRect(260, 414, 10, 56);
  ctx.fillStyle = '#f2ead8';
  ctx.fillRect(130, 372, 130, 30);
  ctx.strokeStyle = '#8a7a5a';
  ctx.strokeRect(130, 372, 130, 30);
  ctx.fillStyle = '#d8c9a3';
  ctx.fillRect(560, 260, 220, 170);
  ctx.strokeStyle = '#8a7a5a';
  ctx.lineWidth = 4;
  ctx.strokeRect(560, 260, 220, 170);
  ctx.strokeStyle = st.flags.glassUsed ? '#7fd4ff' : '#b09a6a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(600, 400);
  ctx.quadraticCurveTo(660, 300, 740, 360);
  ctx.quadraticCurveTo(700, 300, 640, 300);
  ctx.stroke();
  if (st.flags.glassUsed) {
    ctx.fillStyle = 'rgba(127, 212, 255, 0.5)';
    ctx.beginPath();
    ctx.arc(670, 345, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!hasItem('kaca')) {
    ctx.fillStyle = '#7fd4ff';
    ctx.beginPath();
    ctx.moveTo(360, 440);
    ctx.lineTo(410, 440);
    ctx.lineTo(398, 500);
    ctx.lineTo(372, 500);
    ctx.closePath();
    ctx.fill();
  }
  drawOru(ctx, 935, 470, 1.5);
  drawNima(ctx, 90, 520, 1.1);
}

/** Latar Menara: dinding batu bundar, lonceng kaca, jendela badai. */
function paintMenara(ctx, st) {
  const grad = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  grad.addColorStop(0, '#241a3d');
  grad.addColorStop(1, '#120d24');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, SCENE_H);
  ctx.fillStyle = '#2e2447';
  for (let y = 60; y < SCENE_H; y += 64) {
    ctx.fillRect(0, y, W, 3);
  }
  ctx.fillStyle = '#3a2f5c';
  ctx.fillRect(0, 0, 46, SCENE_H);
  ctx.fillRect(W - 46, 0, 46, SCENE_H);
  // Jendela badai: hujan dan ombak di luar.
  ctx.fillStyle = '#16283e';
  ctx.fillRect(880, 170, 180, 160);
  ctx.strokeStyle = '#7fd4ff';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i += 1) {
    ctx.beginPath();
    ctx.moveTo(900 + i * 28, 190);
    ctx.lineTo(890 + i * 28, 310);
    ctx.stroke();
  }
  ctx.fillStyle = '#16324a';
  ctx.fillRect(880, 290, 180, 40);
  // Lonceng kaca di tengah, tergantung pada balok.
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(500, 110, 280, 18);
  ctx.strokeStyle = '#8a6b4f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(640, 128);
  ctx.lineTo(640, 150);
  ctx.stroke();
  const glow = st.flags.bellDone ? 0.9 : 0.25;
  ctx.fillStyle = 'rgba(127, 212, 255, ' + glow + ')';
  ctx.beginPath();
  ctx.moveTo(600, 150);
  ctx.quadraticCurveTo(640, 140, 680, 150);
  ctx.lineTo(700, 320);
  ctx.quadraticCurveTo(640, 340, 580, 320);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8f7ff';
  ctx.beginPath();
  ctx.arc(640, 330, 12, 0, Math.PI * 2);
  ctx.fill();
  // Titik ritme: tiga bulatan yang terisi tiap ketukan benar.
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(590 + i * 50, 380, 12, 0, Math.PI * 2);
    ctx.fillStyle = i < st.bellPresses.length ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.fill();
  }
  if (!hasItem('palu')) {
    drawGlyph(ctx, 'hammer', 210, 470, 34);
  }
  drawNima(ctx, 90, 512, 1.1);
  drawOru(ctx, 1150, 500, 1.2);
}

/** Latar Ruang Pompa: dinding basah, katrol, tiga tuas, pintu banjir. */
function paintPompa(ctx, st) {
  const grad = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  grad.addColorStop(0, '#1c2b26');
  grad.addColorStop(1, '#0d1713');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, SCENE_H);
  ctx.fillStyle = 'rgba(127, 212, 255, 0.12)';
  for (let i = 0; i < 8; i += 1) {
    ctx.fillRect(120 + i * 150, 40 + (i % 3) * 120, 6, 90);
  }
  ctx.fillStyle = '#14332a';
  ctx.fillRect(0, 470, W, SCENE_H - 470);
  // Katrol di langit-langit.
  ctx.strokeStyle = '#8a6b4f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(520, 210, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(520, 164);
  ctx.lineTo(520, 120);
  ctx.stroke();
  if (st.flags.ropeUsed) {
    ctx.strokeStyle = '#e8dcc3';
    ctx.beginPath();
    ctx.moveTo(474, 210);
    ctx.lineTo(474, 330);
    ctx.moveTo(566, 210);
    ctx.lineTo(566, 330);
    ctx.stroke();
  }
  if (!hasItem('tali')) {
    drawGlyph(ctx, 'rope', 200, 430, 34);
  }
  // Tiga tuas.
  const levers = [
    { x: 745, name: 'kiri' },
    { x: 855, name: 'tengah' },
    { x: 965, name: 'kanan' },
  ];
  for (const lv of levers) {
    const pulled = st.flags.levers.includes(lv.name);
    ctx.fillStyle = '#3a3f4a';
    ctx.fillRect(lv.x - 22, 330, 44, 80);
    ctx.strokeStyle = pulled ? '#ffd166' : '#c9d6e2';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(lv.x, 330);
    ctx.lineTo(lv.x + (pulled ? 26 : -26), 250);
    ctx.stroke();
    ctx.fillStyle = pulled ? '#ffd166' : '#e05a4e';
    ctx.beginPath();
    ctx.arc(lv.x + (pulled ? 26 : -26), 250, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  // Pintu banjir.
  ctx.fillStyle = st.flags.doorOpen ? '#2a4a3a' : '#4a3a2a';
  ctx.fillRect(1080, 220, 150, 260);
  ctx.strokeStyle = '#8a6b4f';
  ctx.lineWidth = 5;
  ctx.strokeRect(1080, 220, 150, 260);
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(1155, 220);
  ctx.lineTo(1155, 480);
  ctx.stroke();
  if (st.flags.doorOpen) {
    ctx.fillStyle = 'rgba(255, 209, 102, 0.75)';
    ctx.beginPath();
    ctx.moveTo(1155, 260);
    ctx.lineTo(1230, 260);
    ctx.lineTo(1230, 440);
    ctx.lineTo(1155, 440);
    ctx.closePath();
    ctx.fill();
  }
  drawNima(ctx, 90, 512, 1.1);
}

/** Cincin berdenyut + label di atas tiap hotspot yang masih relevan. */
function drawHotspots(ctx, st) {
  const t = st.pulse;
  for (const hot of SCENES[st.scene].hotspots) {
    if (hot.kind === 'take' && hasItem(hot.item)) continue;
    const cx = hot.x + hot.w / 2;
    const cy = hot.y + hot.h / 2;
    const r = 12 + Math.sin(t * 3 + hot.x) * 3;
    const isHover = st.hover === hot.id;
    ctx.strokeStyle = isHover ? '#ffd166' : 'rgba(255, 233, 168, 0.85)';
    ctx.lineWidth = isHover ? 4 : 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = isHover ? '#ffd166' : '#ffe9a8';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    chip(ctx, cx, hot.y - 34, hot.label, isHover);
  }
}

/** Bar dialog di atas kantong: pembicara + kalimat yang dibungkus. */
function drawDialog(ctx, st) {
  ctx.fillStyle = 'rgba(8, 16, 32, 0.92)';
  ctx.fillRect(0, DIALOG_Y, W, DIALOG_H);
  ctx.strokeStyle = '#2a3f5f';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, DIALOG_Y + 1, W - 2, DIALOG_H - 2);
  const text = st.dialog ? st.dialog.text : LINES.objective;
  const speaker = st.dialog ? st.dialog.speaker : 'Tujuan';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(speaker, 24, DIALOG_Y + 26);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#eef3fa';
  const lines = wrapText(ctx, text, W - 48);
  lines.slice(0, 2).forEach((line, i) => {
    ctx.fillText(line, 24, DIALOG_Y + 50 + i * 20);
  });
}

/** Kantong di kiri + panel hint di kanan; hint selalu dibungkus sampai habis. */
function drawInventory(ctx, st) {
  ctx.fillStyle = '#0a1426';
  ctx.fillRect(0, INV_Y, W, INV_H);
  ctx.strokeStyle = '#2a3f5f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, INV_Y);
  ctx.lineTo(W, INV_Y);
  ctx.stroke();
  ctx.fillStyle = '#9fb4d0';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('KANTONG', 24, INV_Y + 36);
  for (let i = 0; i < 4; i += 1) {
    const slot = inventorySlot(i);
    const id = st.inventory[i];
    const isHover = st.hover === 'inv' + i;
    ctx.fillStyle = st.selected === id ? 'rgba(255, 209, 102, 0.35)' : 'rgba(255,255,255,0.07)';
    roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 8);
    ctx.fill();
    ctx.strokeStyle = st.selected === id ? '#ffd166' : isHover ? '#ffe9a8' : '#3a4f6e';
    ctx.lineWidth = st.selected === id ? 3 : 1.5;
    roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 8);
    ctx.stroke();
    if (id) {
      drawGlyph(ctx, ITEMS[id].glyph, slot.x + 40, slot.y + 17, 17);
      ctx.textAlign = 'center';
      ctx.font = '11px system-ui, sans-serif';
      const words = ITEMS[id].name.split(' ');
      ctx.fillStyle = '#eef3fa';
      ctx.fillText(words[0], slot.x + 40, slot.y + 40);
      ctx.fillStyle = '#9fb4d0';
      ctx.fillText(words.slice(1).join(' '), slot.x + 40, slot.y + 53);
      ctx.textAlign = 'left';
    }
  }
  // Panel hint: lebar tetap, teks dibungkus ke baris-baris pendek, tidak pernah dipotong.
  const hintX = 480;
  const hintW = W - hintX - 24;
  ctx.fillStyle = 'rgba(255, 209, 102, 0.12)';
  roundRect(ctx, hintX, INV_Y + 8, hintW, INV_H - 16, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.5)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, hintX, INV_Y + 8, hintW, INV_H - 16, 8);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('PETUNJUK', hintX + 14, INV_Y + 24);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  const hint = hintFor(st.scene, st.flags);
  const lines = wrapText(ctx, hint, hintW - 28);
  lines.slice(0, 3).forEach((line, i) => {
    ctx.fillText(line, hintX + 14, INV_Y + 44 + i * 17);
  });
}

/** HUD kecil: ruang, langkah, dan waktu berjalan. */
function drawHud(ctx, st) {
  ctx.fillStyle = 'rgba(8, 16, 32, 0.8)';
  roundRect(ctx, 16, 12, 330, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#eef3fa';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const elapsed = st.startedAt ? Math.max(0, Math.floor((Date.now() - st.startedAt) / 1000)) : 0;
  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const ss = String(elapsed % 60).padStart(2, '0');
  ctx.fillText(SCENES[st.scene].name + '   ·   ' + st.moves + ' langkah   ·   ' + mm + ':' + ss, 30, 34);
}

/** Layar judul: mercusuar, judul besar, tombol mulai, dan cara main. */
function drawTitle(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#1b2f52');
  grad.addColorStop(0.6, '#0e1a30');
  grad.addColorStop(1, '#0a1426');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#f6d488';
  for (const [sx, sy, sr] of [[140, 90, 2], [300, 60, 1.6], [900, 70, 2], [1120, 110, 1.6], [640, 50, 2]]) {
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(1120, 560);
  ctx.lineTo(1140, 300);
  ctx.lineTo(1180, 300);
  ctx.lineTo(1200, 560);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(1132, 272, 76, 28);
  const beam = ctx.createLinearGradient(1132, 286, 500, 286);
  beam.addColorStop(0, 'rgba(255, 209, 102, 0.5)');
  beam.addColorStop(1, 'rgba(255, 209, 102, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(1132, 278);
  ctx.lineTo(500, 240);
  ctx.lineTo(500, 330);
  ctx.lineTo(1132, 294);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#16324a';
  ctx.fillRect(0, 560, W, H - 560);
  drawNima(ctx, 300, 620, 1.6);
  drawOru(ctx, 880, 620, 1.6);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 72px Georgia, serif';
  ctx.fillText(LINES.title, W / 2, 130);
  ctx.fillStyle = '#eef3fa';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(LINES.subtitle, W / 2, 175);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#c9d6e2';
  const howto = wrapText(ctx, 'Klik hotspot untuk menjelajah · Klik benda untuk mengambil · Pilih benda di kantong lalu klik hotspot untuk memakainya', 880);
  howto.forEach((line, i) => ctx.fillText(line, W / 2, 420 + i * 24));
  ctx.fillText('Teka-teki: kaca biru, lonceng kaca, dan tiga tuas pompa · Tekan M untuk bisu', W / 2, 420 + howto.length * 24);
  const btn = startButton();
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 12);
  ctx.fill();
  ctx.fillStyle = '#1a2a44';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(LINES.start, W / 2, btn.y + 38);
}

/** Layar menang: cahaya lampu, statistik, tombol main lagi. */
function drawWin(ctx, st) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#3a2f10');
  grad.addColorStop(0.6, '#1b2f52');
  grad.addColorStop(1, '#0a1426');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(560, 560);
  ctx.lineTo(600, 320);
  ctx.lineTo(680, 320);
  ctx.lineTo(720, 560);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(592, 288, 96, 32);
  const beam = ctx.createLinearGradient(600, 304, 100, 304);
  beam.addColorStop(0, 'rgba(255, 209, 102, 0.55)');
  beam.addColorStop(1, 'rgba(255, 209, 102, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(592, 296);
  ctx.lineTo(100, 262);
  ctx.lineTo(100, 340);
  ctx.lineTo(592, 312);
  ctx.closePath();
  ctx.fill();
  const beam2 = ctx.createLinearGradient(680, 304, 1180, 304);
  beam2.addColorStop(0, 'rgba(255, 209, 102, 0.55)');
  beam2.addColorStop(1, 'rgba(255, 209, 102, 0)');
  ctx.fillStyle = beam2;
  ctx.beginPath();
  ctx.moveTo(688, 296);
  ctx.lineTo(1180, 262);
  ctx.lineTo(1180, 340);
  ctx.lineTo(688, 312);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#16324a';
  ctx.fillRect(0, 560, W, H - 560);
  drawNima(ctx, 420, 620, 1.6);
  drawOru(ctx, 860, 620, 1.6);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText(LINES.winTitle, W / 2, 120);
  ctx.fillStyle = '#eef3fa';
  ctx.font = '20px system-ui, sans-serif';
  const lines = wrapText(ctx, LINES.winText, 900);
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 170 + i * 28));
  const secs = Math.max(0, Math.floor(((st.wonAt || Date.now()) - st.startedAt) / 1000));
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Selesai dalam ' + st.moves + ' langkah · ' + Math.floor(secs / 60) + ' menit ' + (secs % 60) + ' detik', W / 2, 250);
  const btn = restartButton();
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 12);
  ctx.fill();
  ctx.fillStyle = '#1a2a44';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(LINES.restart, W / 2, btn.y + 38);
}

/** Satu frame: pilih layar lalu gambar. */
function draw(ctx) {
  const st = game.state;
  ctx.clearRect(0, 0, W, H);
  if (st.screen === 'title') {
    drawTitle(ctx);
    return;
  }
  if (st.screen === 'win') {
    drawWin(ctx, st);
    return;
  }
  if (st.scene === 'dermaga') paintDermaga(ctx, st);
  else if (st.scene === 'menara') paintMenara(ctx, st);
  else paintPompa(ctx, st);
  drawHotspots(ctx, st);
  drawDialog(ctx, st);
  drawInventory(ctx, st);
  drawHud(ctx, st);
}

/** Loop animasi: denyut hotspot + gambar ulang. */
function loop(canvas, ctx) {
  game.state.pulse += 1 / 60;
  draw(ctx);
  requestAnimationFrame(() => loop(canvas, ctx));
}

/** Boot: pasang input, terapkan pose tangkapan layar bila ada, lalu jalan. */
function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  bindInput(canvas);
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (shot) stageShot(game, shot);
  loop(canvas, ctx);
}

boot();
