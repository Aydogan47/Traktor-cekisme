# Traktör Çekişme 🚜

Stark Game Solutions'ın mobil traktör çekişme oyunu. Bu depo **Android için** geliştiriliyor; ilk adım tarayıcıda çalışan prototip, aynı kod Capacitor ile Android uygulamasına (APK / AAB) dönüştürülüyor.

## Nasıl oynanır

- **GAZ** düğmesine basılı tut, traktör römorku çamurda çeker.
- **Mükemmel Kalkış:** 3-2-1 geri sayımında gazı pompalayarak devir ibresini yeşil bölgede tutarsan kalkış ivmesi + ekstra 15 altın kazanırsın.
- **🔥 Turbo (NOS):** Zor metrelerde ekstra güç ve tutuş patlaması için Turbo düğmesine bas (klavyede `Shift` / `W` / `↑`).
- Motor ısınırsa patlar. Isı çubuğu kızarınca gazı bırak, sonra yine bas.
- Fazla gazda traktör şaha kalkar ve devrilebilir.
- **5 Pist / Hava Koşulu:** Güneşli, Gün Batımı, Yağmurlu (şimşekli, kaygan çamur), Gece Arenası (projektörler ve farlar) ve **❄️ Karlı Kış Pisti** (buzlu zemin, süper soğutma, `x1.4` altın).
- **🪙 Altın Bonus Kapısı & 😎 Kurtarma Bonusu:** Serbest çekişte pistte çıkan altın kapıdan geçince anında ekstra altın kazanırsın; şaha kalkınca devrilmeden son anda gazı bırakıp kurtarırsan **+25 🪙 Kurtarma Bonusu** alırsın.
- Römorktaki ağırlık kutusu ilerledikçe öne kayar, çekiş zorlaşır. **100 m tam çekiş.**
- Kazandığın paralarla garajda **12 traktör** (500 beygir Altın Efsane'ye kadar), **5 parça yükseltmesi** (Motor, Lastik, Ön ağırlık, Soğutma, Turbo), **boya**, **jant rengi**, **korna sesi** (📯 / `H`) ve kaputta görünen **özel plaka** özelleştirirsin.
- **🏅 29 Kalıcı Görev + 📅 Günlük 3 Görev + 🎁 5 Günlük Giriş Serisi:** Her gün yenilenen görevler, ilerleme çubukları, sürücü rütbesi ve arkadaşa tek dokunuşla **📤 Skor Paylaşma**.
- Rekorun telefona kaydedilir. Sonraki turlarda kendi rekorunun **hayaletine** veya **Kızıl Tepe Ligi** rakiplerine karşı yarışırsın.

### 2 kişilik VS (tek telefon)

Ana sayfada **VS** kartına basıp iki moddan birini seç:

1. **⛓️ Kafa Kafaya Halat Çekişme (Tug of War):** İki traktör tek zincirle birbirine bağlı! Kırmızı alttan, Mavi üstten (ters dönmüş kontrollerle) kendi tarafına çeker; motoru patlatan ya da devrilen turu kaybeder. **3 turun 2'sini alan şampiyon!**
2. **⚡ 60 Saniye Puan Yarışı:** Ekran ikiye bölünür, iki arkadaş aynı traktör ve yükle 60 saniyede en yüksek puanı toplar. Her metre 10 puan, tam çekiş +250 puan (devrilme/patlamada yarıya iner).

- İki modda da her oyuncunun kendi **GAZ** ve **🔥 NOS** düğmesi vardır.
- Bilgisayarda: Kırmızı `A` (gaz) + `S` (turbo), Mavi `L` (gaz) + `K` (turbo).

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
| `www/physics.js` | Traktör fiziği (gaz, patinaj, ısı, şaha kalkma) |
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
npm install && npx cap add android && npx cap open android   # Android Studio ile
```
