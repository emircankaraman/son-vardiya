# Son Vardiya

**[Tarayıcıda oyna](https://emircankaraman.github.io/son-vardiya/)** · [Oyunu indir](https://github.com/emircankaraman/son-vardiya/releases/latest/download/Son-Vardiya.html) · [Türkçe seslendirme örneği](https://github.com/emircankaraman/son-vardiya/releases/latest/download/Turkce-Seslendirme.mp3) · [Sürüm notları](https://github.com/emircankaraman/son-vardiya/releases) · [MIT lisansı](LICENSE)

Batı rıhtımından son tekne kalkarken bir yardım çağrısı alıyorsun. Karşı kıyıda Derya ve on iki hasta mahsur kalmış. Deniz olarak Ece ve Bora’yla birlikte limandan metroya, hastaneden kuzey burnuna ilerle. Fenerde vereceğin karar, hikâyenin nasıl biteceğini belirleyecek.

Son Vardiya, Three.js ile geliştirilmiş tek oyunculu bir birinci şahıs hayatta kalma oyunudur. Dört bölüm, iki final, Türkçe seslendirme ve altyazılar içerir. Ece ve Bora’yı yapay zekâ yönetir.

![Liman, metro, hastane ve kuzey burnunda oynanış görüntüleri](docs/Oynanis.jpg)

## Oyna

**[Oyunu tarayıcıda aç](https://emircankaraman.github.io/son-vardiya/)** ve **Hikâyeye Başla** düğmesine tıkla. Bilgisayar, klavye, fare ve WebGL 2 destekli güncel bir tarayıcı gerekir. İlk açılışta oyun ve sesler birlikte yüklenir.

### Çevrimdışı oynamak için

1. [Son-Vardiya.html](https://github.com/emircankaraman/son-vardiya/releases/latest/download/Son-Vardiya.html) dosyasını bilgisayarına indir.
2. Dosyayı güncel Chrome veya Edge ile aç. Klavye, fare ve WebGL 2 gerekir.
3. **Hikâyeye Başla** düğmesine tıkla. Sağ alttaki simge tam ekranı açar.

Oyun, sesler ve dokular tek dosyadadır. İndirdikten sonra kurulum veya internet bağlantısı gerekmez.

Görüntü kalitesini Ayarlar menüsünden Düşük, Orta, Yüksek veya Ultra düzeyine getirebilirsin. Düşük ayar yansımaları ve dinamik gölgeleri kapatır. Yüksek ve Ultra ayarları desteklenen cihazlarda ışık parlaması, ortam gölgelemesi, yüksek dinamik aralıklı aydınlatma ve kenar yumuşatma kullanır.

Ara sahneler, telsiz konuşmaları, görev diyalogları ve iki final Türkçe seslendirmelidir. Kadın ve erkek sesleri yerel olarak sentezlendi. Toplam 57 kayıt oyuna gömülü. Bazı kelimelerde sentetik telaffuz duyabilirsin. Türkçe ses paketi gerekmez. Ayarlar menüsündeki **Türkçe seslendirme** sürgüsünü sola çekerek sadece konuşmaları kısabilirsin. Altyazılar açık kalır. **Genel ses düzeyi** tüm sesleri birlikte değiştirir.

Konuşma sırasında müzik ve çatışma sesleri otomatik kısılır. Ece ve Bora’nın çeneleri sesin şiddetine göre hareket eder. Dört bölümde de yüzeylerin kabartısı ve yansıması ışıkla değişir. Yüksek ve Ultra kalitede, yakın plan diyaloglarda arka plan bulanıklaşır ve sisin içindeki ışık hüzmeleri görünür.

| Bölüm | Görev |
| --- | --- |
| 01 · Karanlık Liman | Jeneratörü çalıştır ve son tekneye yetiş. |
| 02 · Son Sefer | Metro hattını aç ve hastaneye giden yolu bul. |
| 03 · Kıyı Hastanesi | Vardiya feribotunun kaydını bul. |
| 04 · Gün Işığı | Kaydı ilet, Dalgakıran’ı durdur ve fenerde kararını ver. |

## 1.1 sürümünde silahlar ve hareket

Sağ fare tuşuyla nişan al. Tuşu bırakmadan **Q** ile solundan, **E** ile sağından bak. Bir sipere yaklaştığında kamera duvara çarpmadan durur. Nişandan çıktığında Q tekrar ilk yardım, E ise etkileşim tuşudur.

**C** ile çömelerek geri tepmeyi azaltabilirsin. Alçak bir engele yaklaşınca ileri giderken **Boşluk** tuşuna bas. Arkada ayak basacak yer varsa engelin üzerinden geçersin.

Taarruz tüfeğinde **B** tuşu otomatik, tekli ve üçlü seri arasında geçiş yapar. Pompalıyı **R** ile tek tek doldurabilirsin. En az bir fişek hazırsa sol tıkla dolumu kesip ateş edebilirsin.

## Kayıt ve tekrar

Bölüm başlangıçları ve önemli görev adımları otomatik kaydedilir. Sürü saldırıları sırasında son kayıt noktası korunur. Öldüğünde son kayıttan başlayabilirsin. Ana menüde Devam Et ile son kayıt yüklenir. Bölümler menüsünde açtığın bölümlerden dilediğini yeniden oynayabilirsin. Bir bölüme baştan başlamak etkin kaydı değiştirir.

Kayıtlar tarayıcının yerel depolamasında tutulur. Web sürümü ve indirilen dosya ayrı kayıtlar kullanır. Aynı dosyayı aynı yerde ve aynı tarayıcı profilinde aç. Gizli mod veya tarayıcı depolama kısıtlamaları kalıcı kaydı engelleyebilir. Hikâye bitince son kayıt kaldırılır ve dört bölüm de seçilebilir kalır.

## Kontroller

| Tuş | İşlev |
| --- | --- |
| W A S D, Shift, Boşluk | Yürü, koş, zıpla |
| C | Çömel veya ayağa kalk |
| W + Boşluk | Alçak engeli aş |
| Sağ fare + Q veya E | Nişan alırken sola veya sağa eğil |
| B | Tüfeğin atış modunu değiştir |
| Fare, sol tuş, sağ tuş | Bak, ateş et, nişan al |
| 1, 2 veya tekerlek | Taarruz tüfeği ve pompalı tüfek arasında geçiş yap |
| R, V, F | Şarjör değiştir veya fişek yükle, düşmanı it, el fenerini aç veya kapat |
| E | Etkileşim, malzeme alma, görev işlemleri |
| E basılı | Yakınında yere düşen ekip arkadaşını kaldır |
| Q | İlk yardım çantası kullan |
| E veya X | Son bölümde ekrana gelen kararı ver |
| Esc veya P | Duraklat |
| Boşluk veya Enter | Ara sahneyi atla |

## Kaynak koddan derleme

Node.js 22 veya üzeri ve npm ile çalıştırabilirsin.

```sh
git clone https://github.com/emircankaraman/son-vardiya.git
cd son-vardiya
npm ci
npm run build
```

Tarayıcıda `dist/Son-Vardiya.html` dosyasını aç. Sunucu gerekmez. Replik kayıtları ve yüzey dokuları depoda hazır gelir.

### Testler

Testler kurulu Google Chrome’u kullanır. Farklı bir Chromium tarayıcısı için `CHROME_PATH` ortam değişkenine çalıştırılabilir dosyanın tam yolunu ver.

- `npm test` oyunu derler, menüleri, ses kayıtlarını, duraklatmayı, hareketleri ve atış modlarını dener.
- `npm run test:story` görevleri, bölüm geçişlerini, iki finali ve kayıt yüklemeyi sınar. Ardından kolay ve normal zorlukta otomatik oynanış testi yapar.

### Kodun düzeni

- `story.js` bölüm akışları, Türkçe diyalog ve sahne kamera konumları.
- `game.js` girişler, bölüm geçişleri, kayıt ve menüler.
- `campaign.js`, `nav.js` görevler, çarpışma ve yapay zekâ.
- `motion.js`, `combat.js`, `impacts.js` oyuncu hareketleri, atış ve isabet efektleri.
- `world.js`, `city.js`, `vehicles.js`, `metro.js`, `hospital.js`, `beacon.js` bölüm modelleri.
- `lens.js`, `textures.js`, `materials.js`, `atmosphere.js` görüntü işleme, yüzeyler, ışık ve alevler.
- `supplies.js` mühimmat sandıkları ve sağlık çantaları.
- `actors.js`, `weapon.js` karakterler, silahlar ve animasyonlar.
- `audio.js`, `ui.js`, `page.html` ses sentezi, arayüz ve altyazılar.

## Katkıda bulunma

Hata bildirirken bölümü, tarayıcını, görüntü ayarını ve hatayı tekrarlamak için gereken adımları [Issues](https://github.com/emircankaraman/son-vardiya/issues) sayfasına yazabilirsin. Kod değişikliği için ilgili testleri çalıştırıp bir pull request açabilirsin.

## Lisans

Oyunun özgün kaynak kodu ve belgeleri [MIT lisansı](LICENSE) ile yayımlanır. Üçüncü taraf bileşenleri kendi lisanslarını korur. Derleme, oyun lisansını, [Three.js](https://github.com/mrdoob/three.js/blob/dev/LICENSE) lisansını ve [Barlow](https://github.com/jpt/barlow) yazı tiplerinin SIL Open Font License bildirimlerini HTML dosyasına ekler.

## Ses ve görüntü kaynakları

`voice/index.json` her repliği bir MP3 dosyasıyla eşleştirir. Kayıtlar [Piper](https://github.com/OHF-Voice/piper1-gpl) ile yerel olarak sentezlendi. Kayıtlarda [İlkiz](https://huggingface.co/ilkeraktuna/piper-tts-tr-ilkiz-medium) ile [Fahrettin ve Fettah](https://huggingface.co/rhasspy/piper-voices/tree/v1.0.0/tr/tr_TR) ses modelleri kullanıldı. Aynı temel sese rolüne göre farklı perde, frekans filtresi ve telsiz efekti uygulandı. Oyunu derlemek için modeller veya Piper gerekmez.

`surfaces/` içinde Poly Haven’ın [Asphalt 02](https://polyhaven.com/a/asphalt_02), [Concrete Wall 007](https://polyhaven.com/a/concrete_wall_007), [Red Brick 03](https://polyhaven.com/a/red_brick_03) ve [Rusty Metal 04](https://polyhaven.com/a/rusty_metal_04) malzemelerinin 1024 × 1024 renk, normal ve birleşik yüzey haritaları bulunur. [Poly Haven varlık lisansı CC0](https://polyhaven.com/license).

Ana menü görseli `cover.png` yerleşik OpenAI ImageGen ile üretildi. Tam üretim istemi `Gorsel.txt` içindedir. Three.js, Barlow ve Barlow Condensed lisansları derlenen HTML'nin sonundadır.
