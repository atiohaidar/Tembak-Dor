
# 🗺️ Emoji Shooter Development Roadmap

Berikut adalah daftar fitur potensial untuk meningkatkan kualitas game "Emoji Shooter".

## 1. 🎵 Audio System (High Priority)
Game terasa "mati" tanpa suara.
- [ ] Buat `AudioManager` class.
- [ ] Tambahkan sound assets (bisa pakai placeholder oscillator/synth bawaan browser jika tidak ada file mp3, atau saya bantu generate link placeholder).
- [ ] Implementasi SFX: `shoot`, `explosion`, `pickup`, `hit`.
- [ ] Implementasi BGM: Loop background music.

## 2. 👾 New Enemies Implementation
Melengkapi variasi musuh yang sudah ada di config.
- [ ] **Tank Enemy**: Musuh besar (👹), HP tebal, jalan lambat.
- [ ] **Shooter Enemy**: Musuh (👽) yang bisa menembakkan peluru ke arah player.
- [ ] Masukkan mereka ke dalam spawning logic di `WaveManager`.

## 3. 🤖 Advanced Boss Mechanics
Membuat Boss fight lebih menantang sesuai desain di `GameConfig`.
- [ ] **Laser Attack**: Boss menembakkan laser lurus yang memberi damage besar.
- [ ] **Summon Attack**: Boss memanggil anak buah (minions) untuk mengganggu player.

## 4. 💾 Progression & Polish
- [ ] **Local Highscore**: Simpan skor tertinggi di browser.
- [ ] **Pause Menu**: Fitur standar game.
- [ ] **Mobile Touchpad**: Perbaiki kontrol mobile jika perlu.

---
**Rekomendasi Langkah Selanjutnya:**
Saya sarankan kita mulai dari **No. 2 (New Enemies)** karena strukturnya sudah ada di Config, atau **No. 3 (Boss Mechanics)** untuk membuat ending wave lebih epik.
