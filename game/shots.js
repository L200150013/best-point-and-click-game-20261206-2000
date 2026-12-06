// Nada Pasang — pose tangkapan layar: tiap pose mengatur state game yang sama
// yang dipakai pemain sungguhan, lalu mesin menggambar frame itu seperti biasa.
// Piksel screenshot berasal dari kode game sendiri, bukan dari gambar tempelan.
import { LINES } from './scenes.js';

/** Atur `game` ke pose bernama (title, play, bell, win); nama lain jadi title. */
/** Nama pose yang dipakai berkas tangkapan layar, sesuai urutan sampul. */
export const SHOT_NAMES = ['title', 'play', 'bell', 'win'];

export function stageShot(game, name) {
  const st = game.state;
  st.moves = 0;
  st.startedAt = Date.now() - 1000 * 62;
  if (name === 'play') {
    st.screen = 'play';
    st.scene = 'dermaga';
    st.inventory = ['kaca', 'palu'];
    st.selected = 'kaca';
    st.flags.readLog = true;
    st.moves = 7;
    st.dialog = { speaker: 'Oru', text: LINES.oruRemembered };
    return;
  }
  if (name === 'bell') {
    st.screen = 'play';
    st.scene = 'menara';
    st.inventory = ['kunci', 'palu'];
    st.selected = 'palu';
    st.flags.readLog = true;
    st.flags.glassUsed = true;
    st.flags.hasKey = true;
    st.flags.bellUnlocked = true;
    st.bellArmed = true;
    st.bellPresses = ['pendek'];
    st.moves = 14;
    st.dialog = { speaker: 'Nima', text: LINES.bellReady };
    return;
  }
  if (name === 'win') {
    st.screen = 'win';
    st.scene = 'pompa';
    st.inventory = ['kunci', 'tali'];
    st.flags.readLog = true;
    st.flags.glassUsed = true;
    st.flags.hasKey = true;
    st.flags.bellUnlocked = true;
    st.flags.bellDone = true;
    st.flags.ropeUsed = true;
    st.flags.levers = ['kiri', 'tengah', 'kanan'];
    st.flags.doorOpen = true;
    st.moves = 23;
    st.startedAt = Date.now() - 1000 * 214;
    st.wonAt = Date.now();
    return;
  }
  st.screen = 'title';
}
