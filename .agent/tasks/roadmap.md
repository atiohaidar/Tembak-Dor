
# 🗺️ Emoji Shooter Development Roadmap

Berikut adalah daftar fitur potensial untuk meningkatkan kualitas game "Emoji Shooter".

## 1. 🎵 Audio System (High Priority)
Game terasa "mati" tanpa suara.
- [ ] Buat `AudioManager` class.
- [ ] Tambahkan sound assets (bisa pakai placeholder oscillator/synth bawaan browser).
- [ ] Implementasi SFX: `shoot`, `explosion`, `pickup`, `hit`.
- [ ] Implementasi BGM: Loop background music.

## 2. 👾 New Enemies Implementation
Melengkapi variasi musuh yang sudah ada di config.
- [x] **Tank Enemy**: Musuh besar (👹), HP tebal, jalan lambat.
- [x] **Shooter Enemy**: Musuh (👽) yang bisa menembakkan peluru.
- [ ] Masukkan mereka ke dalam spawning logic di `WaveManager`.

## 3. 🤖 Advanced Boss Mechanics
Membuat Boss fight lebih menantang sesuai desain di `GameConfig`.
- [ ] **Laser Attack**: Boss menembakkan laser lurus.
- [ ] **Summon Attack**: Boss memanggil anak buah (minions).

## 4. 💾 Progression & Polish ✅
- [x] **Local Highscore**: Simpan skor tertinggi di browser.
- [x] **Pause Menu**: Fitur standar game.
- [x] **Mobile Touchpad**: Kontrol mobile dengan visual feedback.
- [x] **Settings Menu**: Volume & haptic controls.
- [x] **Screen Transitions**: Fade in/out effects.
- [x] **Better Game Over**: Statistik lengkap.
- [x] **More Shop Items**: Coin Magnet, Rapid Fire, Big Bullets.
- [x] **Haptic Feedback**: Getar untuk mobile.

## 5. 🔧 Refactoring ✅
- [x] Refactor `MainScene.ts` untuk lebih modular.
- [x] Created `StatsManager.ts` - score, combo, lives, time.
- [x] Created `CollisionManager.ts` - all collision handlers.
- [ ] Pisahkan lebih lanjut jika perlu.

---
**Rekomendasi Langkah Selanjutnya:**
1. **Audio System** - Game terasa lebih hidup dengan suara
2. **Enemy integration ke WaveManager** - Spawn Tank/Shooter variasi


