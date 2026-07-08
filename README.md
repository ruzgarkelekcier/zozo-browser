# Zozo Browser 🎮

**Opera GX** ruhunda, Umut'a ait kişisel web tarayıcısı. Google Chrome ile
**aynı motoru** (Chromium) kullanır; üzerine oyuncu tarzı, neon temalı kendi
arayüzü kurulmuştur. [Electron](https://www.electronjs.org/) ile yapılmıştır.

Kurup çalıştırdığında tıpkı Opera gibi **tek parça** açılır — hiçbir `.bat`
dosyası yok.

## Özellikler
- 🎮 Opera GX tarzı koyu/neon arayüz + sol araç çubuğu
- 🎨 **Canlı vurgu rengi** değiştirme (8 renk) — ayarlardan anında
- 🌐 Gerçek Chromium motoru — tüm modern siteler açılır
- 🗂️ Çoklu sekme (aç/kapat/geçiş)
- ⚡ Hız kadranlı (speed dial) başlangıç sayfası + büyük arama
- 🔎 Adres çubuğu: URL → git, kelime → Google'da ara
- 🔍 Sayfada bul (Ctrl+F), yakınlaştırma (Ctrl +/−/0)
- 🌍 **7 dilli arayüz**: Türkçe, English, Deutsch, Español, Français, Русский, العربية
- ⌨️ Kısayollar: `Ctrl+T` yeni sekme, `Ctrl+W` kapat, `Ctrl+L` adres, `F5` yenile

---

## Gerçek Setup.exe nasıl elde edilir? (GitHub'da otomatik — önerilen)

Kendi bilgisayarına hiçbir şey kurmadan, GitHub'ın Windows sunucuları senin
için gerçek `Zozo Setup.exe` üretir:

1. [github.com](https://github.com) üzerinde ücretsiz hesap aç.
2. Yeni bir depo (repository) oluştur, adı `zozo-browser` olsun.
3. Bu klasördeki tüm dosyaları o depoya yükle (sürükle-bırak da olur).
4. Depoda **Actions** sekmesine gir → "Zozo Windows Setup üret" iş akışı
   otomatik çalışır (~3-5 dk).
5. Bitince en alttaki **Artifacts → Zozo-Windows-Setup** dosyasını indir.
   İçinde:
   - **Zozo Setup 1.0.0.exe** → çift tıkla, kurulur, Başlat menüsü + masaüstü
     kısayolu oluşur. Tıpkı Opera gibi.
   - **Zozo-Portable-1.0.0.exe** → kurulum istemeyen tek dosya (USB'ye at, taşı).

> Windows imzasız uygulama uyarısı verirse: **Ek bilgi → Yine de çalıştır**.

---

## Alternatif: kendi bilgisayarında derle
Node.js ([nodejs.org](https://nodejs.org) LTS) kuruluysa:
```bash
npm install
npm start        # tarayıcıyı çalıştır
npm run dist     # Windows Setup.exe üret -> release/ klasörü
```

## Güncelleme
- Web içeriği **her zaman canlıdır** — açtığın siteler daima günceldir.
- Tarayıcı **motorunu** güncellemek için `package.json` içindeki `electron`
  sürümünü yükselt ve yeniden derle (GitHub Actions'ı tekrar çalıştır).

## Kişiselleştirme
- Renk/dil: uygulama içi **⚙ Ayarlar**.
- İsim/ikon: `package.json` (`productName`) ve `build/icon.ico`.
- Hız kadranı kısayolları: `ui/start.html` içindeki `DIALS` listesi.
- Ana sayfa/tema renkleri: `ui/chrome.html` üstündeki `:root`.

## Dosya yapısı
```
zozo-browser/
├─ main.js               # ana süreç: pencere, sekmeler, navigasyon, zoom, bul
├─ preload.js            # güvenli köprü (arayüz <-> ana süreç)
├─ ui/
│  ├─ chrome.html        # Opera GX arayüzü (kenar çubuğu + sekmeler + araç çubuğu)
│  ├─ renderer.js        # arayüz mantığı + 7 dil + tema
│  ├─ start.html         # hız kadranlı başlangıç sayfası
│  └─ tab-preload.js     # iç sayfa köprüsü
├─ build/icon.ico        # uygulama ikonu
├─ .github/workflows/build-windows.yml   # otomatik Setup.exe üretimi
└─ package.json
```
