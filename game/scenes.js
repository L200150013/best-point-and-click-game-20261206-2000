// Nada Pasang — data dunia: benda bawaan, tiga ruang mercusuar, dan teka-teki berantainya.
// Semua perilaku (klik, pakai, bicara) didefinisikan di engine.js; berkas ini hanya datanya.

/** Benda yang bisa masuk kantong Nima. `glyph` menamai bentuk yang digambar engine. */
export const ITEMS = {
  kaca: { name: 'Kaca Biru', glyph: 'glass', blurb: 'Kaca biru tua, dingin di tangan.' },
  palu: { name: 'Palu Kayu', glyph: 'hammer', blurb: 'Palu kecil untuk membunyikan lonceng.' },
  kunci: { name: 'Kunci Lonceng', glyph: 'key', blurb: 'Kunci kuningan berukir ombak.' },
  tali: { name: 'Tali Tambat', glyph: 'rope', blurb: 'Tali tambat yang kuat, ujungnya simpul pelaut.' },
};

/** Urutan tuas yang benar menurut catatan Kapten di buku log. */
export const LEVER_ORDER = ['kiri', 'tengah', 'kanan'];

/** Tiga ruang yang bisa dijelajahi Nima. */
export const SCENES = {
  dermaga: {
    name: 'Dermaga',
    sky: ['#1b2f52', '#0e1a30'],
    sea: '#16324a',
    hint: 'Klik benda yang bersinar. Benda di kantong bisa dipilih lalu dipakai pada hotspot.',
    hotspots: [
      { id: 'logbook', x: 120, y: 300, w: 150, h: 110, label: 'Buku Log', kind: 'info' },
      { id: 'kaca', x: 330, y: 430, w: 110, h: 90, label: 'Kaca Biru', kind: 'take', item: 'kaca' },
      { id: 'peta', x: 560, y: 260, w: 220, h: 170, label: 'Peta Pasang', kind: 'puzzle' },
      { id: 'oru', x: 860, y: 240, w: 150, h: 260, label: 'Oru si Penjaga', kind: 'talk' },
      { id: 'navMenara', x: 1120, y: 120, w: 130, h: 200, label: 'Naik ke Menara', kind: 'nav', to: 'menara' },
    ],
  },
  menara: {
    name: 'Menara Lampu',
    sky: ['#241a3d', '#120d24'],
    sea: '#1a2b45',
    hint: 'Lonceng kaca menjawab ritme dayung: dua ketuk pendek, satu ketuk panjang.',
    hotspots: [
      { id: 'palu', x: 150, y: 430, w: 120, h: 90, label: 'Palu Kayu', kind: 'take', item: 'palu' },
      { id: 'lonceng', x: 520, y: 130, w: 240, h: 220, label: 'Lonceng Kaca', kind: 'puzzle' },
      { id: 'jendela', x: 880, y: 170, w: 180, h: 160, label: 'Jendela Badai', kind: 'info' },
      { id: 'navDermaga', x: 60, y: 120, w: 130, h: 200, label: 'Turun ke Dermaga', kind: 'nav', to: 'dermaga' },
      { id: 'navPompa', x: 1090, y: 380, w: 130, h: 150, label: 'Turun ke Ruang Pompa', kind: 'nav', to: 'pompa' },
    ],
  },
  pompa: {
    name: 'Ruang Pompa',
    sky: ['#1c2b26', '#0d1713'],
    sea: '#14332a',
    hint: 'Katrol butuh tali sebelum tuas mau bergerak. Urutan tuas ada di buku log.',
    hotspots: [
      { id: 'tali', x: 140, y: 380, w: 120, h: 100, label: 'Tali Tambat', kind: 'take', item: 'tali' },
      { id: 'katrol', x: 420, y: 150, w: 200, h: 170, label: 'Katrol Tua', kind: 'puzzle' },
      { id: 'tuasKiri', x: 700, y: 250, w: 90, h: 160, label: 'Tuas Kiri', kind: 'puzzle' },
      { id: 'tuasTengah', x: 810, y: 250, w: 90, h: 160, label: 'Tuas Tengah', kind: 'puzzle' },
      { id: 'tuasKanan', x: 920, y: 250, w: 90, h: 160, label: 'Tuas Kanan', kind: 'puzzle' },
      { id: 'pintu', x: 1080, y: 220, w: 150, h: 260, label: 'Pintu Banjir', kind: 'puzzle' },
      { id: 'navMenara', x: 60, y: 120, w: 130, h: 200, label: 'Naik ke Menara', kind: 'nav', to: 'menara' },
    ],
  },
};

/** Semua kalimat yang diucapkan atau dibaca di game. */
export const LINES = {
  title: 'Nada Pasang',
  subtitle: 'Mercusuar terakhir di ujung tanjung — dan malam pasang terbesar tahun ini.',
  objective: 'Tujuan: nyalakan kembali lampu mercusuar sebelum air pasang mencapai pintu.',
  logbook:
    'Buku log Kapten berbunyi: "Pasang membaca garam. Kaca biru menunjukkan jalannya. ' +
    'Lonceng menjawab dayung: dua pendek, satu panjang. Tuas pompa: kiri, tengah, kanan."',
  logbookAgain: 'Catatan Kapten sudah kau hafal: kaca biru, lonceng dua-pendek-satu-panjang, tuas kiri-tengah-kanan.',
  oruFresh:
    'Oru: "Penjaga baru, ya? Baca dulu buku log di meja itu. Mercusuar ini tidak suka orang yang terburu-buru."',
  oruRemembered:
    'Oru: "Kau sudah membaca buku log Kapten. Bagus. Kalau begitu, ambil peta pasang itu — ' +
    'kaca biru akan menunjukkan di mana kunci lonceng bersembunyi."',
  oruAfterKey:
    'Oru: "Kunci itu membuka lonceng di menara. Ingat ritmenya: dua pendek, satu panjang, seperti dayung."',
  mapPlain: 'Peta pasang itu kusam — pola garamnya tak terbaca tanpa kaca biru.',
  mapRevealed:
    'Melalui kaca biru, pola garam menyala: sebuah kunci kuningan tersembunyi di balik peta! Kunci Lonceng didapat.',
  bellLocked: 'Lonceng kaca terkunci rapat. Butuh Kunci Lonceng untuk membukanya.',
  bellUnlocked: 'Kunci berputar. Lonceng kaca kini bebas berbunyi — ambil palu dan ketuk ritme dayung.',
  bellReady: 'Ketuk lonceng dengan palu: dua ketuk pendek, lalu satu ketukan panjang (tahan klik).',
  bellWrong: 'Ritmenya salah. Lonceng hanya berdenting pelan. Coba lagi: dua pendek, satu panjang.',
  bellDone: 'Dentang terakhir menggema ke seluruh tanjung — mekanisme lampu berderak hidup!',
  window: 'Dari jendela, ombak menghantam karang. Pasang naik — lampu harus menyala malam ini.',
  pulleyNoRope: 'Katrol tua itu macet; talinya putus. Butuh Tali Tambat untuk merakitnya.',
  pulleyDone: 'Tali terpasang rapi di katrol. Tuas pompa kini bisa digerakkan.',
  leverStuck: 'Tuas itu tidak bergerak — katrolnya belum dirakit.',
  leverGood: 'Klik! Tuas bergerak pada tempatnya.',
  leverReset: 'Urutan salah — tuas-tuas kembali ke posisi awal. Ingat catatan Kapten.',
  doorLocked: 'Pintu banjir terkunci dari dalam mekanisme pompa. Selesaikan urutan tuas dulu.',
  doorOpen: 'Pintu banjir terbuka! Air surut, lampu mercusuar menyala — tanjung selamat.',
  winTitle: 'Lampu Menyala!',
  winText: 'Cahaya mercusuar menyapu laut. Kapal-kapal menemukan jalan pulang, dan Oru tersenyum dari dermaga.',
  restart: 'Main Lagi',
  start: 'Mulai Menjelajah',
};

/** Teks bantuan yang selalu tampil utuh di panel kanan bawah (dibungkus, tidak pernah dipotong). */
export function hintFor(sceneId, flags) {
  if (sceneId === 'dermaga' && !flags.readLog) return 'Mulailah dari Buku Log di meja — Kapten meninggalkan petunjuk di sana.';
  if (sceneId === 'dermaga' && !flags.glassUsed) return 'Pakai Kaca Biru pada Peta Pasang untuk mengungkap pola garamnya.';
  if (sceneId === 'menara' && !flags.bellDone) return 'Lonceng kaca menjawab ritme dayung: dua ketuk pendek, satu ketuk panjang.';
  if (sceneId === 'pompa' && !flags.ropeUsed) return 'Pasang Tali Tambat pada Katrol Tua sebelum menyentuh tuas.';
  if (sceneId === 'pompa' && !flags.doorOpen) return 'Tuas pompa mengikuti catatan Kapten: kiri, tengah, kanan.';
  return SCENES[sceneId].hint;
}
