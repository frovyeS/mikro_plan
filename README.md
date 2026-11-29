# Mikro Plan

Tarayıcıda çalışan mekânsal planlama prototipi. React + Vite ile hazırlanmıştır.

## GitHub Pages üzerinden yayınlama (terminal kullanmadan)

Bu depo, GitHub Actions ile siteyi otomatik derleyip GitHub Pages'e yayımlar. Bilgisayarına Node.js kurman veya terminal açman gerekmez.

1. Bu klasörün **içindeki dosyaları** GitHub deponun ana dizinine yükle. `package.json`, `index.html`, `src/`, `vite.config.js` ve `.github/` aynı seviyede olmalı.
2. GitHub deposunda **Settings → Pages** bölümünü aç.
3. **Build and deployment → Source** alanında **GitHub Actions** seç.
4. Dosyaları kaydet/Commit et. İş akışı, deponun varsayılan dalını kendisi algılar; dal adını elle değiştirmen gerekmez.
5. GitHub **Actions** sekmesinde “Deploy Mikro Plan to GitHub Pages” iş akışının tamamlanmasını bekle.
6. İş akışı başarılı olduğunda **Settings → Pages** bölümünde yayın adresin görünür. Varsayılan dala yaptığın sonraki güncellemelerde site otomatik yeniden yayımlanır.

> Önemli: Yalnızca kaynak dosyaları GitHub'a yüklemek siteyi tek başına yayımlamaz. GitHub Actions, Vite projesini `dist/` klasörüne derler ve bu klasörü Pages'e gönderir. `dist/` klasörünü elle oluşturup yüklemek gerekmez.
...
## Yerel geliştirme (isteğe bağlı)

```bash
npm install
npm run dev
```

## Özellikler
- Parametrik dikdörtgen mekân (cm): genişlik, derinlik, duvar kalınlığı, tavan yüksekliği; net alan ve çevre hesabı
- Duvara tıklayıp tutamaçlarla veya "Mekân çiz" aracıyla boyutlandırma
- 18 mobilya/obje için üstten görünüm SVG plan sembolleri; kütüphaneden dokunarak ekleme veya sürükle-bırak
- Obje seçince taşıma, köşelerden boyutlandırma, tutamaçla döndürme (15° adım), duvara mesafe ölçüleri, klavyeyle ince hareket
- Kapı ve pencere: duvar üzerinde sürükleme, uçlardan genişletme, duvar değiştirme, menteşe ve açılma yönü, denizlik/yükseklik
- Akıllı yakalama (5 cm adım, duvar kenarları), ızgara, katmanlar, mekân dışı obje uyarısı
- Kaydırma, imleç noktasında yakınlaştırma, iki parmakla yakınlaştırma; 2D, 3D ve bölünmüş görünüm
- 3D önizleme bağımlılıksız SVG ile çizilir: döndürme, yakınlaştırma, perspektif/önden/üstten hazır görünümler
- Geri al / yinele (Ctrl/⌘+Z, Shift+Ctrl/⌘+Z), otomatik yerel kayıt
- JSON içe/dışa aktarma, SVG vektör ve PNG görsel dışa aktarma
- Açık/koyu tema (sistem temasını izler), mobilde alt sekmeli panel düzeni

## Klavye kısayolları
V Seç · M Mekân çiz · H Kaydır · K Kapı ekle · P Pencere ekle · R Döndür · Delete Sil · Ctrl/⌘+D Çoğalt · Oklar ince hareket (Shift ile 10 cm) · 0 Sığdır · Boşluk basılıyken sürükle: kaydır

## Veri saklama

Otomatik kayıt tarayıcının `localStorage` alanında, kullanılan cihaz ve tarayıcıda tutulur. Farklı cihazlar arasında otomatik senkronizasyon yapılmaz. Projeyi taşımak için JSON dışa/içe aktarma özelliğini kullan.

## Sınırlamalar

Bu prototip mimari/CAD veya BIM uygulaması değildir. Duvar çizimi ve kapı/pencere sembolleri, 3D önizleme, alan ve plan exportları temel prototip düzeyindedir. Statik, mevzuat, elektrik, tesisat, erişilebilirlik veya yapı güvenliği doğrulaması yapmaz. SVG export temel plan öğelerini içerir; kapı/pencere sembolleri ve ölçülendirme gibi öğelerin export kapsamı sınırlıdır. Bu teslimde gerçek CAD topolojisi, gelişmiş ölçülendirme, PDF export, çok kat, DXF/IFC ve kapsamlı testler bulunmaz.
