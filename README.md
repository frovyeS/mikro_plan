# Mikro Plan

Tarayıcıda çalışan mekân planlayıcı. Duvar çizin, kapı ve pencere yerleştirin, 300'den fazla eşyayla döşeyin, planı 2D ve 3D görün, A4 ölçekli çıktı ya da metraj listesi alın. Kurulum, hesap ya da sunucu gerekmez; veriler yalnızca sizin tarayıcınızda durur.

## Neler var

- **Duvar çizimi:** Köşe köşe duvar, sürükleyerek dikdörtgen oda, sayı yazıp Enter ile tam uzunlukta duvar. Köşeler birbirine bağlı kalır; kapalı alanlar oda olarak otomatik bulunur ve m² hesaplanır.
- **310 eşya, 21 kategori:** Oturma, yatak odası, mutfak, beyaz eşya, banyo, ofis, bahçe, kafe, garaj ve daha fazlası. Arama kutusu eşya, kapı, pencere ve şablonları birlikte arar; büyük küçük harf ve Türkçe karakter fark etmez. Favoriler ve son kullanılanlar hazır durur.
- **Gerçekten işe yarayan kapı ve pencereler:** 26 tip (15 kapı, 11 pencere). İmleç duvarın hangi tarafındaysa kapı o yöne açılır. Seçince köşelere, duvar ortasına ve menteşeye olan mesafeler görünür, yazarak değiştirilir. Açılma alanı eşyaya çarparsa ya da geçişi eşya kapatırsa plan kontrolü uyarır.
- **Şablonlar çiziminizi silmez:** 16 hazır şablon (oda, daire, ofis, kafe, garaj). Plan boş değilse "Planıma ekle" ile şablon, imleçte önizlenerek istediğiniz yere konur ya da "Ayrı plan olarak aç" ile açılır; önceki planınız Projelerim'e yedeklenir. İstediğiniz parçayı "Şablonlarım"a kaydedebilirsiniz.
- **2D, 3D ve yan yana görünüm:** Perspektif, üstten ve önden bakış; akıllı duvar kesme; evin içinde gezme (WASD ya da ok tuşları); PNG görüntü alma.
- **Çıktılar:** Standart ölçekte (1:20 ile 1:2000 arası) tek sayfa A4 yazdırma ya da PDF, PNG, SVG, metraj listesi (CSV) ve proje dosyası (JSON).
- **Güvenli saklama:** Otomatik kayıt, geri alma, Projelerim ve otomatik yedekler. Eski sürümde kaydedilen planlar yeni sürümde otomatik açılır; eski kayıt silinmez.
- **Mobil uyumlu:** Dokunmatik araç çubuğu, alttan açılan kütüphane ve özellik panelleri, iki parmakla yakınlaştırma.

## GitHub Pages ile yayın

Derleme, npm ya da GitHub Actions gerekmez.

1. Bu klasördeki dosyaları (index.html ve src klasörü) deponun ana dizinine yükleyin.
2. Depoda **Settings → Pages → Build and deployment → Source: Deploy from a branch** seçin.
3. Branch olarak **main**, klasör olarak **/ (root)** seçip Save'e basın.
4. Birkaç dakika sonra sayfayı Ctrl+F5 ile yenileyin.

React ve Babel jsdelivr üzerinden sabit sürümle yüklenir, bu yüzden sayfayı açan kişinin internet bağlantısı olmalıdır. Dosyaları güncellerken index.html içindeki `?v=3` numarasını artırın; tarayıcılar eski dosyayı önbellekten kullanmaz.

## Klavye kısayolları

| Tuş | İş |
| --- | --- |
| V, W, M, K, P, O, T, H | Seç, duvar, oda, kapı, pencere, ölçü, yazı, kaydır |
| / | Aramaya git |
| Ctrl Z, Ctrl Shift Z | Geri al, yinele |
| Ctrl C, Ctrl V, Ctrl D | Kopyala, yapıştır, çoğalt |
| R, F | Döndür, aynala (kapıda menteşe tarafı) |
| Delete | Sil |
| 0 | Plana sığdır |
| Sayı, Enter | Duvarı tam uzunlukta çiz |
| Shift | Duvarı düz tut, art arda eşya ekle |
| Alt | Yakalamayı geçici kapat |
| Boşluk sürükle | Planı kaydır |

Tamamı uygulamada üst çubuktaki ? düğmesinde.

## Dosya yapısı

```
index.html            açılış ekranı, React ve Babel, dosya sırası
src/geometry.js       çizim matematiği
src/shapes-*.js       eşya çizimleri (2D ve 3D parçalar)
src/catalog.js        eşya kataloğu ve arama
src/openings.js       kapı ve pencere tipleri
src/model.js          plan modeli, odalar, kontroller, metraj
src/templates.js      hazır şablonlar
src/mesh3d.js         3D ağ üretimi
src/*.jsx             arayüz (2D tuval, 3D sahne, kütüphane, panel, diyaloglar)
src/style.css         tasarım sistemi (açık ve koyu tema)
```

Hesap ve katalog dosyaları arayüzden bağımsızdır; Node ile de yüklenip denenebilir.

## Bilmeniz gerekenler

Mikro Plan ön planlama aracıdır. Mimari, statik ya da mevzuat onayı yerine geçmez. Planlar yalnızca bu tarayıcıda saklanır; tarayıcı verilerini temizlerseniz silinir. Önemli planları Dosya menüsünden JSON olarak indirin.
