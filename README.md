# Spor Takip

Antrenman programı, set kaydı ve gelişim takibi. Hesap yok, sunucu yok: **verin yalnız kendi cihazında kalır.**

## Kullanım

| Platform | Nasıl |
|---|---|
| iPhone / iPad | Siteyi Safari'de aç, Paylaş, "Ana Ekrana Ekle". |
| Android | `.apk` dosyasını [Releases](../../releases) sayfasından indir ve kur (bilinmeyen kaynaklardan kuruluma izin ver). Ya da Chrome'da siteyi aç, "Uygulamayı yükle". |
| Windows / Mac | Siteyi Edge ya da Chrome'da aç, adres çubuğundaki "Yükle" simgesi. |

## Verin ve yedek

Veri cihazdaki tarayıcı deposunda tutulur. **Tarayıcı verisini temizlersen ya da uygulamayı silersen kayıtların gider.** Bu yüzden:

- Ayarlar, Yedek bölümünden düzenli olarak yedek dosyası indir (JSON). Dosyayı Dosyalar, Drive ya da bilgisayarına kaydet.
- Yeni cihazda ya da silme sonrasında aynı yerden "Yedekten yükle" ile geri getir.
- Android APK'da veri uygulamanın kendi alanında durur; "tarayıcı geçmişini temizle" ona dokunmaz, yalnız uygulamayı silmek ya da uygulama verisini temizlemek siler.

## Gizlilik

Hangi verinin nerede işlendiği [aydınlatma metninde](public/aydinlatma.html) yazar. Uygulamada da Giriş ekranından ve Ayarlar'dan açılır.

Uygulama çalışırken internete bağlanmaz. Yazı tipleri (IBM Plex Sans, IBM Plex Mono, Space Grotesk) `public/yazi` içinde uygulamayla gelir; lisansları SIL Open Font License 1.1, metinleri aynı klasörde. Tek istisna "Eski siteden aktar" düğmesidir: basıldığında eski siteden veri çeker.

## Güncelleme

- **Web / iOS / Windows:** Uygulama her açılışta yeni sürümü kendiliğinden alır. Bir şey yapman gerekmez.
- **Android APK:** Yeni `.apk`'yı eskisinin üstüne kur. Aynı imzayla kurulursa verin korunur.

## Geliştirme

```
npm install
npm test            # birim testleri
npm run derle       # dist/ üretir
npx cap sync android && cd android && ./gradlew assembleDebug   # APK
```

Kendi kopyanı yayınlamak: repoyu çatalla, Ayarlar > Pages > Kaynak: "GitHub Actions". `main`'e her gönderimde site otomatik yayınlanır.

## Katkı ve lisans

MIT lisansı. Hareket görselleri [free-exercise-db](https://github.com/yuhonas/free-exercise-db) projesinden (Unlicense / kamu malı). İlerleme kuralları ve kaynakları `docs/FORMULLER.md` içindedir.
