# Nada Pasang

[![make.fun](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/c/best-point-and-click-game-20261206-2000)
[![Rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/L200150013/best-point-and-click-game-20261206-2000/rank.svg)](https://make.fun/c/best-point-and-click-game-20261206-2000)
[![Reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/L200150013/best-point-and-click-game-20261206-2000/reward.svg)](https://make.fun/c/best-point-and-click-game-20261206-2000)

Game point-and-click orisinal di mercusuar terakhir di ujung tanjung.
Nima, penjaga baru berjubah hujan, harus menyalakan kembali lampu mercusuar
sebelum air pasang terbesar tahun ini mencapai pintu — dengan bantuan Oru,
penjaga tua yang mengingat apakah Nima sudah membaca buku log Kapten.

## Cara main

- **Klik hotspot** yang berdenyut untuk menjelajah, bicara, dan memeriksa benda.
- **Klik benda** untuk mengambilnya ke kantong.
- **Pilih benda di kantong**, lalu klik hotspot untuk memakainya di sana.
- **M** mematikan/menyalakan suara.

## Tiga teka-teki berantai

1. **Dermaga** — Kaca Biru mengungkap pola garam Peta Pasang dan Kunci Lonceng.
2. **Menara** — Kunci membuka Lonceng Kaca; bunyikan dengan Palu mengikuti ritme
   dayung: dua ketuk pendek, satu ketukan panjang (tahan klik).
3. **Ruang Pompa** — Tali Tambat merakit Katrol; lalu tarik tuas kiri, tengah,
   kanan sesuai catatan Kapten, dan buka Pintu Banjir.

## Menjalankan

Sajikan `game/` dari server statis apa pun, lalu buka `game/index.html`
di desktop Chrome. Contoh dengan Python:

```sh
cd game && python3 -m http.server 8000
```

Tangkapan layar dibuat dari kode game sendiri lewat `?shot=title|play|bell|win`.

## Menyerahkan

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` menyalin `game/` dan `screenshots/` ke direktori output dan menulis
`dossier.json` dengan pustaka `vendor/makefun-game.ts` dari kit.

## Lisensi

MIT — lihat `LICENSE`.
