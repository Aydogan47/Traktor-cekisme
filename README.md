# Traktör Çekişme 🚜

Red Hill Friends'in mobil traktör çekişme oyunu. Bu depo **Android için** geliştiriliyor; ilk adım tarayıcıda çalışan prototip, aynı kod Capacitor ile Android uygulamasına (APK / AAB) dönüştürülüyor.

## Nasıl oynanır

- **Ana sayfa:** Yükü seç (◀ ▶), **BAŞLAT**'a bas. Buradan **Lig**, **Garaj** ve **En yüksek rekorlar** ekranlarına gidilir.
- **GAZ** düğmesine basılı tut, traktör kızağı çamurda çeker.
- Motor ısınırsa patlar. Isı çubuğu kızarınca gazı bırak, sonra yine bas. İpucu: gazı kısa kısa bırakıp basmak motoru soğuk tutar.
- Fazla gazda traktör şaha kalkar ve devrilebilir.
- Kızaktaki ağırlık kutusu ilerledikçe öne kayar, çekiş zorlaşır. **100 m tam çekiş.**
- **Duraklatma:** Çekiş sırasında sol üstteki ❚❚ düğmesi (klavyede Esc ya da P). Menüde Devam, Yeniden başla, Garaj, Ana sayfa ve Ses var. Uygulamadan çıkınca oyun kendiliğinden durur.
- **Garaj:** Ucuzdan pahalıya **10 traktör** (Tosun 35'ten Kızıl Tepe Canavarı'na). Altın biriktirdikçe yenisini alırsın; aldığın traktörler arasında istediğini kullanırsın. Motor, Lastik, Ön ağırlık ve Soğutma parçaları bütün traktörlerde geçerlidir. Boya da buradan alınır.
- **Yükler:** Hafif 6 t, Orta 9 t, Ağır 12 t, Çok ağır 16 t, Canavar 22 t. Ağır yük daha çok altın verir.
- **Kızıl Tepe Ligi:** 8 yapay zekâ rakip. Rakibin hayaletini geçersen lig ödülünü alır, sıradakine geçersin. İkiniz de tam çekerseniz hızlı olan kazanır.
- Rekorun telefona kaydedilir; serbest çekişte kendi rekorunun **hayaletine** karşı yarışırsın.

## Android telefonda test

### 1. Tarayıcıdan (en hızlısı)
1. Telefonda **Chrome** ile oyun linkini aç (GitHub Pages linki: `https://<kullanıcı-adı>.github.io/traktor-cekisme/`).
2. İstersen Chrome menüsünden (⋮) **Ana ekrana ekle**'ye bas. Oyun uygulama gibi tam ekran açılır.

### 2. APK olarak kurmak
1. GitHub'da depoda **Releases → Önizleme** sayfasını aç.
2. `traktor-cekisme-test.apk` dosyasını telefona indir ve aç.
3. Android "bilinmeyen kaynaklardan yükleme" izni ister; Chrome için izin ver.

Her `main` dalına yükleme yapıldığında APK ve AAB yeniden derlenir (**Actions → Android derleme**).

## Dosyalar

| Yol | Ne işe yarar |
|---|---|
| `www/index.html` | Oyun sayfası ve arayüz |
| `www/game.js` | Çizim, ses, garaj, hayalet kaydı |
| `www/physics.js` | Traktör fiziği (gaz, patinaj, ısı, şaha kalkma), lig rakipleri ve yapay zekâ sürücü |
| `test/physics.test.js` | Fizik ve lig dengesi testleri (`npm test`) |
| `www/online.js` | Çevrimiçi rekor tablosu için yer tutucu (sonra Firebase) |
| `capacitor.config.json` | Android uygulama ayarları (`com.redhillfriends.traktorcekisme`) |
| `.github/workflows/android.yml` | Debug APK + imzasız AAB derlemesi |
| `.github/workflows/pages.yml` | Web sürümünü GitHub Pages'te yayınlama |

## Henüz yapılmayanlar

- **Play Store:** AAB şu an imzasız. Yüklemeden önce bir imza anahtarı (keystore) oluşturulup GitHub'a gizli anahtar olarak eklenmeli.
- **GitHub Pages:** Depo ayarlarında *Settings → Pages → Source: GitHub Actions* seçili olmalı. Ücretsiz GitHub hesabında Pages yalnızca herkese açık depolarda çalışır.
- **Çevrimiçi rekor ve hayalet yarışı:** `www/online.js` içindeki üç fonksiyon Firebase ile doldurulacak.
- **Canlı yüz yüze yarış:** ikinci aşama.

## Bilgisayarda çalıştırmak

```bash
npm run serve      # http://localhost:8080
npm test           # fizik ve lig dengesi testleri
npm install && npx cap add android && npx cap open android   # Android Studio ile
```
