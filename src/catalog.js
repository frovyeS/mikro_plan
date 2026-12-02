/* Mikro Plan · eşya kataloğu ve arama
   Yeni eşya eklemek için: a(kategori, kimlik, ad, genişlik, derinlik, yükseklik, aile, ayar, arama sözcükleri, bayrak)
   Bayraklar: flat = yerde serili (en altta), high = tavanda/yüksekte (en üstte, çakışma sayılmaz),
   wall = arkası duvara yaslanır, onwall = duvara monte (duvarla çakışma sayılmaz) */
(function (root) {
'use strict';
const MP = root.MP;
const F = MP.families;

const CATS = [
  ['oturma', 'Oturma'], ['yatak', 'Yatak odası'], ['yemek', 'Yemek'], ['mutfak', 'Mutfak'], ['beyaz', 'Beyaz eşya'], ['banyo', 'Banyo'],
  ['depo', 'Dolap ve raf'], ['antre', 'Antre'], ['calisma', 'Ofis'], ['cocuk', 'Çocuk'], ['elektronik', 'Elektronik'], ['isitma', 'Isıtma, soğutma'],
  ['dekor', 'Dekor'], ['aydinlatma', 'Aydınlatma'], ['bahce', 'Bahçe, balkon'], ['spor', 'Spor, hobi'], ['ticari', 'Kafe, mağaza'],
  ['arac', 'Araç, garaj'], ['yapi', 'Yapı'], ['tesisat', 'Elektrik, tesisat'], ['insan', 'İnsan, erişim'],
].map(([id, name]) => ({ id, name }));

const CATALOG = [], BY_KIND = {};
function a(cat, kind, name, w, h, z, fam, o, tags, flags) {
  if (BY_KIND[kind] || !F[fam]) throw new Error('Katalog hatası: ' + kind);
  const fl = {};
  String(flags || '').split(' ').filter(Boolean).forEach((f) => { fl[f] = true; });
  const d = { kind, name, cat, w, h, z, fam, o: o || {}, tags: tags || '', color: (o && o.color) || 'fabric', ...fl };
  CATALOG.push(d); BY_KIND[kind] = d;
}

/* oturma */
a('oturma', 'sofa', 'Üçlü kanepe', 210, 90, 85, 'sofa', { seats: 3 }, 'koltuk üçlü sofa oturma grubu', 'wall');
a('oturma', 'sofa2', 'İkili kanepe', 160, 88, 85, 'sofa', { seats: 2 }, 'koltuk ikili sofa love seat', 'wall');
a('oturma', 'sofa4', 'Dörtlü kanepe', 260, 95, 85, 'sofa', { seats: 4 }, 'koltuk dörtlü sofa büyük', 'wall');
a('oturma', 'chesterfield', 'Chester kanepe', 215, 92, 78, 'sofa', { seats: 3, arm: 22, round: true, tufted: true, color: 'wood2' }, 'chester deri kapitone koltuk klasik', 'wall');
a('oturma', 'modularsofa', 'Kolsuz modül kanepe', 90, 90, 80, 'sofa', { seats: 1, noArm: true }, 'modüler kolsuz koltuk parça', 'wall');
a('oturma', 'lsofa', 'L köşe koltuk', 260, 180, 85, 'lsofa', null, 'köşe takımı l koltuk şezlonglu kanepe corner sofa', 'wall');
a('oturma', 'lsofa_big', 'Büyük köşe takımı', 320, 230, 85, 'lsofa', { color: 'sand' }, 'köşe takımı l koltuk geniş', 'wall');
a('oturma', 'usofa', 'U köşe takımı', 340, 200, 85, 'usofa', null, 'u koltuk köşe takımı geniş oturma', 'wall');
a('oturma', 'sofabed', 'Çekyat', 200, 90, 85, 'sofabed', { color: 'fabric2' }, 'yataklı kanepe açılır koltuk kanepe yatak çekyat', 'wall');
a('oturma', 'armchair', 'Tekli koltuk', 85, 85, 80, 'sofa', { seats: 1 }, 'berjer tekli tek kişilik', '');
a('oturma', 'wingchair', 'Berjer', 78, 82, 105, 'sofa', { seats: 1, arm: 13, round: true, color: 'sand' }, 'berjer koltuk kulaklı okuma', '');
a('oturma', 'recliner', 'Baba koltuğu', 95, 100, 100, 'sofa', { seats: 1, arm: 20, round: true, color: 'wood2' }, 'tv koltuğu masajlı yatar dinlenme', '');
a('oturma', 'rocking', 'Sallanan sandalye', 70, 100, 95, 'rocking', null, 'sallanan koltuk dinlenme', '');
a('oturma', 'beanbag', 'Armut koltuk', 90, 90, 70, 'round', { soft: true, color: 'red' }, 'puf armut minder', '');
a('oturma', 'pouf', 'Yuvarlak puf', 55, 55, 42, 'round', { color: 'sand' }, 'puf tabure oturak', '');
a('oturma', 'ottoman', 'Kare puf', 70, 70, 42, 'bench', { cushions: 1, color: 'fabric2' }, 'puf ayaklık sehpa ottoman', '');
a('oturma', 'bench', 'Bank', 140, 45, 46, 'bench', { color: 'sand' }, 'oturak bench sedir', '');
a('oturma', 'sedir', 'Sedir', 200, 75, 45, 'bench', { cushions: 3, color: 'red' }, 'divan sedir köy odası', 'wall');
a('oturma', 'coffee', 'Orta sehpa', 100, 55, 42, 'table', { top: 'wood' }, 'sehpa orta masa coffee table', '');
a('oturma', 'coffee_round', 'Yuvarlak sehpa', 80, 80, 42, 'table', { round: true, top: 'marble' }, 'sehpa yuvarlak orta', '');
a('oturma', 'coffee_big', 'Kare büyük sehpa', 100, 100, 38, 'table', { top: 'wood2' }, 'sehpa kare orta', '');
a('oturma', 'nesting', 'Zigon sehpa', 80, 65, 55, 'nesting', null, 'zigon yan sehpa takımı iç içe', '');
a('oturma', 'sidetable', 'Yan sehpa', 45, 45, 55, 'table', { round: true, top: 'wood' }, 'sehpa yan küçük lamba', '');
a('oturma', 'console', 'Dresuar konsol', 140, 38, 80, 'cabinet', { drawers: 2, cols: 3, legs: true, top: 'wood', color: 'cream' }, 'konsol dresuar büfe', 'wall');

/* yatak odası */
a('yatak', 'bed', 'Çift kişilik yatak', 160, 200, 55, 'bed', { color: 'fabric' }, 'yatak çift karyola baza 160x200', 'wall');
a('yatak', 'bed_queen', 'Yatak 140 cm', 140, 200, 55, 'bed', { color: 'sand' }, 'yatak 140x200 karyola baza', 'wall');
a('yatak', 'bed_king', 'King yatak', 180, 200, 55, 'bed', { color: 'fabric2' }, 'yatak büyük 180x200 king karyola', 'wall');
a('yatak', 'bed_superking', 'Süper king yatak', 200, 210, 55, 'bed', { color: 'cream' }, 'yatak en büyük 200x200', 'wall');
a('yatak', 'bed_single', 'Tek kişilik yatak', 90, 200, 50, 'bed', { color: 'fabric' }, 'yatak tek 90x190 karyola baza', 'wall');
a('yatak', 'bed_120', 'Yatak 120 cm', 120, 200, 52, 'bed', { pillows: 1, color: 'green' }, 'yatak bir buçuk kişilik 120x200', 'wall');
a('yatak', 'bedset', 'Yatak ve komodin takımı', 262, 205, 55, 'bedset', { color: 'sand' }, 'yatak odası takımı komodinli', 'wall');
a('yatak', 'roundbed', 'Yuvarlak yatak', 220, 220, 55, 'roundbed', { color: 'fabric2' }, 'yatak yuvarlak daire', '');
a('yatak', 'daybed', 'Divan yatak', 200, 90, 80, 'sofa', { seats: 1, arm: 8, color: 'cream' }, 'divan gündüz yatağı daybed', 'wall');
a('yatak', 'nightstand', 'Komodin', 45, 40, 50, 'cabinet', { drawers: 2, legs: true, top: 'wood', color: 'wood' }, 'komodin başucu', 'wall');
a('yatak', 'wardrobe', 'Gardırop', 120, 60, 210, 'cabinet', { doors: 2, cross: true, color: 'cream' }, 'dolap gardrop elbise kıyafet', 'wall');
a('yatak', 'wardrobe3', 'Üç kapaklı gardırop', 150, 60, 210, 'cabinet', { doors: 3, cross: true, color: 'cream' }, 'dolap gardrop elbise', 'wall');
a('yatak', 'wardrobe_big', 'Altı kapaklı gardırop', 270, 60, 220, 'cabinet', { doors: 6, cross: true, color: 'white' }, 'dolap gardrop büyük elbise', 'wall');
a('yatak', 'wardrobe_slide', 'Sürgülü dolap', 200, 65, 220, 'cabinet', { sliding: true, doors: 3, color: 'wood' }, 'dolap sürme kapaklı gardrop ray', 'wall');
a('yatak', 'wardrobe_corner', 'Köşe gardırop', 110, 110, 210, 'cornercab', { d: 60, color: 'cream' }, 'dolap köşe gardrop', 'wall');
a('yatak', 'dresser', 'Şifonyer', 100, 48, 90, 'cabinet', { drawers: 4, legs: true, top: 'wood', color: 'cream' }, 'şifonyer çekmeceli dolap', 'wall');
a('yatak', 'vanity', 'Makyaj masası', 100, 45, 76, 'desk', { chair: false, monitor: false, drawers: true, top: 'cream' }, 'tuvalet masası makyaj ayna', 'wall');
a('yatak', 'blanketbox', 'Yatak ucu sandığı', 130, 42, 45, 'bench', { cushions: 2, color: 'fabric2' }, 'puf sandık bench yatak ucu', '');
a('yatak', 'valet', 'Dilsiz uşak', 45, 40, 115, 'coatrack', null, 'askı elbise ceket', '');

/* yemek */
a('yemek', 'table', 'Dikdörtgen masa', 120, 80, 75, 'table', {}, 'masa yemek mutfak masası', '');
a('yemek', 'table_sq', 'Kare masa', 80, 80, 75, 'table', {}, 'masa kare küçük', '');
a('yemek', 'table_long', 'Uzun yemek masası', 200, 95, 75, 'table', {}, 'masa yemek büyük uzun', '');
a('yemek', 'table_rnd', 'Yuvarlak masa', 100, 100, 75, 'table', { round: true }, 'masa daire yuvarlak', '');
a('yemek', 'dining2', '2 kişilik yemek takımı', 70, 140, 90, 'table', { chairs: 2, th: 75 }, 'masa sandalye takım iki kişilik', '');
a('yemek', 'dining4', '4 kişilik yemek takımı', 130, 150, 90, 'table', { chairs: 4, th: 75 }, 'masa sandalye takım dört kişilik', '');
a('yemek', 'dining6', '6 kişilik yemek takımı', 220, 170, 90, 'table', { chairs: 6, th: 75 }, 'masa sandalye takım altı kişilik', '');
a('yemek', 'dining8', '8 kişilik yemek takımı', 280, 180, 90, 'table', { chairs: 8, th: 75, top: 'wood2' }, 'masa sandalye takım sekiz kişilik', '');
a('yemek', 'dining4r', 'Yuvarlak masa, 4 sandalye', 165, 165, 90, 'table', { round: true, chairs: 4, th: 75 }, 'yuvarlak yemek takımı masa', '');
a('yemek', 'dining6r', 'Yuvarlak masa, 6 sandalye', 200, 200, 90, 'table', { round: true, chairs: 6, th: 75 }, 'yuvarlak yemek takımı masa', '');
a('yemek', 'chair', 'Sandalye', 45, 48, 92, 'chair', null, 'sandalye iskemle oturak', '');
a('yemek', 'stool', 'Tabure', 36, 36, 46, 'stool', { color: 'wood' }, 'tabure oturak', '');
a('yemek', 'barstool', 'Bar taburesi', 40, 40, 78, 'stool', { color: 'dark' }, 'bar sandalyesi yüksek tabure', '');
a('yemek', 'buffet', 'Büfe', 160, 45, 85, 'cabinet', { doors: 4, legs: true, top: 'wood', color: 'wood2' }, 'büfe konsol servis dolabı', 'wall');
a('yemek', 'display', 'Vitrin', 100, 42, 190, 'cabinet', { doors: 2, glass: true, color: 'wood2' }, 'vitrin camlı dolap gümüşlük', 'wall');
a('yemek', 'servingcart', 'Servis arabası', 75, 45, 80, 'shelf', { cols: 1, c: 'gold', empty: true }, 'servis arabası tekerlekli', '');

/* mutfak */
a('mutfak', 'counter', 'Tezgâh ve alt dolap', 120, 60, 90, 'counter', { color: 'cream' }, 'tezgah mutfak dolabı alt dolap', 'wall');
a('mutfak', 'counter60', 'Alt dolap 60', 60, 60, 90, 'counter', { color: 'cream' }, 'tezgah modül mutfak dolabı', 'wall');
a('mutfak', 'counter_drawer', 'Çekmeceli alt dolap', 60, 60, 90, 'cabinet', { drawers: 4, top: 'marble', color: 'cream' }, 'tezgah çekmece kaşıklık mutfak', 'wall');
a('mutfak', 'counter_corner', 'Köşe tezgâh', 100, 100, 90, 'cornercab', { d: 60, top: 'marble', color: 'cream' }, 'köşe dolap l tezgah mutfak', 'wall');
a('mutfak', 'ksink', 'Evyeli tezgâh', 100, 60, 90, 'counter', { sink: 1, drain: true, color: 'cream' }, 'evye lavabo mutfak bulaşık tezgah', 'wall');
a('mutfak', 'ksink2', 'Çift gözlü evyeli tezgâh', 120, 60, 90, 'counter', { sink: 2, color: 'cream' }, 'evye iki göz lavabo mutfak', 'wall');
a('mutfak', 'khob', 'Ocaklı tezgâh', 80, 60, 90, 'counter', { hob: 4, color: 'cream' }, 'set üstü ocak tezgah mutfak', 'wall');
a('mutfak', 'khob5', 'Beş gözlü ocaklı tezgâh', 100, 60, 90, 'counter', { hob: 5, color: 'cream' }, 'set üstü ocak wok tezgah', 'wall');
a('mutfak', 'hob', 'Set üstü ocak', 60, 52, 91, 'hob', {}, 'ocak ankastre set üstü gaz', 'wall');
a('mutfak', 'hob_ind', 'İndüksiyonlu ocak', 60, 52, 91, 'hob', { glass: true }, 'ocak elektrikli cam indüksiyon', 'wall');
a('mutfak', 'wallcab', 'Üst dolap', 120, 35, 220, 'cabinet', { elev: 148, color: 'cream' }, 'asma dolap mutfak üst', 'high wall');
a('mutfak', 'tallcab', 'Boy dolabı', 60, 60, 220, 'cabinet', { doors: 1, color: 'cream' }, 'kiler boy dolap erzak mutfak', 'wall');
a('mutfak', 'pantry', 'Kiler rafı', 90, 40, 200, 'shelf', { cols: 2, c: 'steel' }, 'kiler erzak raf', 'wall');
a('mutfak', 'hood', 'Davlumbaz', 60, 50, 250, 'hood', {}, 'aspiratör davlumbaz', 'high wall onwall');
a('mutfak', 'island', 'Mutfak adası', 160, 90, 90, 'island', { color: 'fabric2' }, 'ada tezgah orta', '');
a('mutfak', 'island_bar', 'Tabureli ada', 180, 110, 90, 'island', { stools: 3, color: 'cream' }, 'ada bar tezgah tabure amerikan mutfak', '');
a('mutfak', 'barcounter_k', 'Amerikan bar', 160, 85, 105, 'barcounter', { color: 'wood' }, 'bar tezgahı amerikan mutfak tabureli', '');
a('mutfak', 'trash', 'Çöp kovası', 35, 35, 55, 'basket', { color: 'steel' }, 'çöp kutusu', '');

/* beyaz eşya */
a('beyaz', 'fridge', 'Buzdolabı', 70, 70, 185, 'fridge', { color: 'steel' }, 'buzdolabı no frost kombi tipi soğutucu', 'wall');
a('beyaz', 'fridge_sbs', 'Gardırop tipi buzdolabı', 92, 75, 180, 'fridge', { sbs: true, color: 'steel' }, 'buzdolabı çift kapılı side by side', 'wall');
a('beyaz', 'fridge_mini', 'Mini buzdolabı', 50, 50, 85, 'fridge', { mini: true, color: 'white' }, 'büro tipi küçük buzdolabı', 'wall');
a('beyaz', 'freezer', 'Derin dondurucu', 95, 65, 85, 'appliance', { g: 'freezer' }, 'dondurucu sandık tipi', 'wall');
a('beyaz', 'stove', 'Fırınlı ocak', 60, 60, 90, 'stove', {}, 'ocak fırın solo set', 'wall');
a('beyaz', 'stove5', 'Geniş fırınlı ocak', 90, 60, 90, 'stove', { count: 5 }, 'ocak 90 lık beş gözlü', 'wall');
a('beyaz', 'oven', 'Ankastre fırın dolabı', 60, 60, 90, 'appliance', { g: 'oven', c: 'steel' }, 'fırın ankastre', 'wall');
a('beyaz', 'microwave', 'Mikrodalga', 50, 38, 118, 'appliance', { g: 'micro', c: 'dark', elev: 90 }, 'mikrodalga fırın', 'high wall');
a('beyaz', 'dishwasher', 'Bulaşık makinesi', 60, 60, 85, 'appliance', { g: 'dish' }, 'bulaşık makinası', 'wall');
a('beyaz', 'dishwasher45', 'Dar bulaşık makinesi', 45, 60, 85, 'appliance', { g: 'dish' }, 'bulaşık makinası 45', 'wall');
a('beyaz', 'washer', 'Çamaşır makinesi', 60, 60, 85, 'appliance', { g: 'washer' }, 'çamaşır makinası', 'wall');
a('beyaz', 'dryer', 'Kurutma makinesi', 60, 60, 85, 'appliance', { g: 'dryer' }, 'kurutma makinası çamaşır', 'wall');
a('beyaz', 'washtower', 'Üst üste çamaşır ve kurutma', 60, 62, 170, 'appliance', { g: 'washer' }, 'çamaşır kurutma kulesi', 'wall');
a('beyaz', 'coffeemachine', 'Kahve makinesi', 35, 30, 125, 'appliance', { g: 'coffee', c: 'dark', elev: 90 }, 'kahve espresso makinası türk kahvesi', 'high');
a('beyaz', 'waterdispenser', 'Su sebili', 36, 36, 115, 'waterdisp', null, 'sebil damacana su', 'wall');
a('beyaz', 'ironboard', 'Ütü masası', 120, 38, 88, 'table', { round: false, rx: 16, top: 'fabric' }, 'ütü masası', '');
a('beyaz', 'dryrack', 'Çamaşır askılığı', 150, 60, 95, 'clothrack', null, 'çamaşırlık kurutmalık', '');
a('beyaz', 'robot', 'Robot süpürge', 35, 35, 10, 'smallapp', { c: 'dark' }, 'süpürge robot', '');

/* banyo */
a('banyo', 'toilet', 'Klozet', 40, 68, 80, 'toilet', {}, 'wc tuvalet klozet rezervuar', 'wall');
a('banyo', 'toilet_wall', 'Asma klozet', 38, 62, 82, 'toilet', { wall: true }, 'wc tuvalet gömme rezervuar', 'wall');
a('banyo', 'toilet_tr', 'Alaturka tuvalet', 55, 65, 14, 'toilet', { turkish: true }, 'wc hela taşı alaturka helataşı', 'wall');
a('banyo', 'bidet', 'Bide', 38, 56, 40, 'bidet', null, 'bide taharet', 'wall');
a('banyo', 'urinal', 'Pisuvar', 38, 34, 115, 'urinal', null, 'pisuar erkek wc', 'wall onwall');
a('banyo', 'sink', 'Lavabo', 60, 50, 86, 'sink', {}, 'lavabo el yıkama', 'wall');
a('banyo', 'sink_small', 'Küçük lavabo', 40, 30, 86, 'sink', {}, 'lavabo mini wc', 'wall');
a('banyo', 'sink_pedestal', 'Ayaklı lavabo', 60, 48, 86, 'sink', { style: 'pedestal' }, 'lavabo ayaklı', 'wall');
a('banyo', 'sink_vanity', 'Dolaplı lavabo', 80, 50, 86, 'sink', { style: 'vanity', color: 'wood' }, 'lavabo dolabı banyo dolabı hilton', 'wall');
a('banyo', 'sink_bowl', 'Çanak lavabo', 90, 48, 88, 'sink', { style: 'bowl', color: 'wood2' }, 'lavabo tezgah üstü çanak', 'wall');
a('banyo', 'sink_double', 'Çift lavabo', 140, 52, 86, 'sink', { double: true, color: 'cream' }, 'lavabo ikili banyo dolabı', 'wall');
a('banyo', 'shower', 'Kare duşakabin', 90, 90, 200, 'shower', {}, 'duş teknesi duşakabin', 'wall');
a('banyo', 'shower_rect', 'Dikdörtgen duşakabin', 120, 80, 200, 'shower', {}, 'duş teknesi duşakabin geniş', 'wall');
a('banyo', 'shower_quarter', 'Oval köşe duşakabin', 90, 90, 200, 'shower', { style: 'quarter' }, 'duş çeyrek daire köşe duşakabin', 'wall');
a('banyo', 'shower_walkin', 'Walk-in duş', 140, 90, 205, 'shower', { style: 'walkin' }, 'duş açık cam panel', 'wall');
a('banyo', 'bath', 'Küvet', 170, 75, 57, 'bath', {}, 'küvet banyo', 'wall');
a('banyo', 'bath_oval', 'Oval bağımsız küvet', 175, 85, 60, 'bath', { style: 'oval' }, 'küvet oval ayaklı', '');
a('banyo', 'bath_corner', 'Köşe küvet', 140, 140, 58, 'bath', { style: 'corner' }, 'küvet köşe', 'wall');
a('banyo', 'jacuzzi', 'Jakuzi', 190, 190, 65, 'jacuzzi', null, 'jakuzi spa havuz masaj', '');
a('banyo', 'towelrail', 'Havlupan', 50, 10, 150, 'towelrail', null, 'havlu radyatör havluluk', 'wall onwall');
a('banyo', 'bathcab', 'Banyo boy dolabı', 40, 35, 180, 'cabinet', { doors: 1, color: 'white' }, 'banyo dolabı havlu', 'wall');
a('banyo', 'mirrorcab', 'Aynalı üst dolap', 70, 15, 195, 'cabinet', { elev: 125, doors: 2, color: 'white' }, 'banyo aynası dolap', 'high wall onwall');
a('banyo', 'laundry', 'Kirli sepeti', 45, 35, 60, 'basket', { color: 'sand' }, 'çamaşır sepeti', '');
a('banyo', 'bathmat', 'Banyo paspası', 70, 45, 2, 'rug', { color: 'water' }, 'paspas klozet takımı', 'flat');

/* dolap ve raf */
a('depo', 'shelf', 'Kitaplık', 90, 32, 180, 'shelf', {}, 'kitaplık raf kitap', 'wall');
a('depo', 'shelf_wide', 'Geniş kitaplık', 180, 35, 200, 'shelf', { cols: 4, c: 'wood2' }, 'kütüphane raf kitap büyük', 'wall');
a('depo', 'cubes', 'Kare gözlü raf', 150, 40, 150, 'shelf', { cols: 4, c: 'white' }, 'modüler raf küp kallax', 'wall');
a('depo', 'rack', 'Depo rafı', 120, 50, 200, 'shelf', { cols: 2, c: 'steel', goods: ['sand', 'wood', 'cream'] }, 'metal raf depo ardiye stok', 'wall');
a('depo', 'sideboard', 'Alçak dolap', 180, 45, 70, 'cabinet', { doors: 4, legs: true, color: 'wood' }, 'büfe konsol alçak dolap', 'wall');
a('depo', 'drawerunit', 'Çekmece ünitesi', 60, 45, 100, 'cabinet', { drawers: 5, color: 'white' }, 'çekmeceli dolap keson', 'wall');
a('depo', 'cupboard', 'Çok amaçlı dolap', 80, 45, 190, 'cabinet', { doors: 2, color: 'white' }, 'dolap ardiye kiler', 'wall');
a('depo', 'chest', 'Sandık', 100, 50, 52, 'toybox', { color: 'wood2' }, 'sandık çeyiz kutu', 'wall');
a('depo', 'safe', 'Çelik kasa', 50, 45, 60, 'custom', { color: 'dark' }, 'kasa para güvenlik', 'wall');

/* antre */
a('antre', 'shoecab', 'Ayakkabılık', 90, 35, 105, 'cabinet', { doors: 2, legs: true, top: 'wood', color: 'white' }, 'ayakkabı dolabı portmanto', 'wall');
a('antre', 'portmanteau', 'Portmanto', 120, 38, 205, 'cabinet', { doors: 2, color: 'wood' }, 'portmanto vestiyer askılık dolap', 'wall');
a('antre', 'coatrack', 'Ayaklı askılık', 45, 45, 175, 'coatrack', null, 'portmanto vestiyer ceket askısı', '');
a('antre', 'hallbench', 'Antre bankı', 90, 35, 46, 'bench', { cushions: 1, color: 'sand' }, 'puf ayakkabı oturağı', 'wall');
a('antre', 'umbrella', 'Şemsiyelik', 25, 25, 55, 'basket', { color: 'dark' }, 'şemsiye', '');
a('antre', 'doormat', 'Kapı paspası', 80, 50, 2, 'rug', { color: 'wood2' }, 'paspas giriş', 'flat');

/* ofis */
a('calisma', 'desk', 'Çalışma masası ve koltuk', 140, 120, 115, 'desk', {}, 'çalışma masası bilgisayar ofis büro', 'wall');
a('calisma', 'desk_plain', 'Düz çalışma masası', 120, 60, 75, 'desk', { chair: false, monitor: false }, 'masa ders çalışma', 'wall');
a('calisma', 'desk_dual', 'Çift ekranlı masa', 160, 125, 115, 'desk', { dual: true, top: 'dark' }, 'oyuncu masası yazılımcı iki monitör', 'wall');
a('calisma', 'desk_exec', 'Makam masası', 180, 140, 115, 'desk', { drawers: true, top: 'wood2' }, 'müdür masası yönetici', '');
a('calisma', 'ldesk', 'L çalışma masası', 160, 150, 115, 'ldesk', null, 'köşe masa ofis l', 'wall');
a('calisma', 'workstation', '4 kişilik çalışma adası', 280, 250, 118, 'workstation', null, 'ofis workstation çağrı merkezi dörtlü', '');
a('calisma', 'officechair', 'Ofis koltuğu', 62, 62, 100, 'officechair', { color: 'dark' }, 'döner sandalye çalışma koltuğu oyuncu', '');
a('calisma', 'guestchair', 'Misafir koltuğu', 65, 65, 78, 'sofa', { seats: 1, arm: 8, color: 'dark' }, 'bekleme sandalyesi', '');
a('calisma', 'waiting', 'Üçlü bekleme koltuğu', 180, 62, 80, 'sofa', { seats: 3, arm: 6, color: 'dark' }, 'bekleme salonu', 'wall');
a('calisma', 'meeting4', '4 kişilik toplantı masası', 180, 180, 90, 'table', { chairs: 4, th: 75, round: true, top: 'wood2' }, 'toplantı masası yuvarlak', '');
a('calisma', 'meeting8', '8 kişilik toplantı masası', 300, 190, 90, 'table', { chairs: 8, th: 75, rx: 26, top: 'wood2' }, 'toplantı odası konferans', '');
a('calisma', 'meeting12', '12 kişilik toplantı masası', 450, 200, 90, 'table', { chairs: 12, th: 75, rx: 40, top: 'wood2' }, 'toplantı konferans büyük', '');
a('calisma', 'reception', 'Karşılama bankosu', 260, 150, 110, 'reception', { color: 'wood' }, 'resepsiyon danışma banko sekreter', '');
a('calisma', 'filing', 'Dosya dolabı', 47, 62, 132, 'cabinet', { drawers: 4, color: 'steel' }, 'arşiv evrak dolabı çekmeceli', 'wall');
a('calisma', 'officecab', 'Klasör dolabı', 90, 42, 190, 'shelf', { cols: 2, c: 'cream', goods: ['red', 'fabric', 'dark', 'green'] }, 'arşiv klasör raf', 'wall');
a('calisma', 'whiteboard', 'Yazı tahtası', 180, 8, 195, 'thinwall', { kind: 'board', elev: 90, frame: 'steel', face: 'white' }, 'beyaz tahta sunum', 'wall onwall high');
a('calisma', 'copier', 'Fotokopi makinesi', 65, 70, 110, 'copier', null, 'yazıcı fotokopi çok fonksiyonlu', 'wall');
a('calisma', 'screen', 'Projeksiyon perdesi', 240, 10, 230, 'thinwall', { elev: 90, frame: 'dark', face: 'white' }, 'perde sunum sinema', 'wall onwall high');

/* çocuk */
a('cocuk', 'crib', 'Bebek beşiği', 70, 130, 95, 'crib', null, 'beşik bebek yatağı park yatak', 'wall');
a('cocuk', 'bunk', 'Ranza', 95, 200, 170, 'bunk', { color: 'green' }, 'ranza iki katlı yatak', 'wall');
a('cocuk', 'kidbed', 'Çocuk yatağı', 90, 170, 50, 'bed', { pillows: 1, color: 'red' }, 'genç yatağı çocuk karyola', 'wall');
a('cocuk', 'kiddesk', 'Çocuk çalışma masası', 100, 105, 100, 'desk', { top: 'cream' }, 'ders masası öğrenci', 'wall');
a('cocuk', 'kidtable', 'Çocuk masası ve sandalyeleri', 110, 110, 62, 'table', { round: true, chairs: 4, th: 50, top: 'sand' }, 'oyun masası anaokulu', '');
a('cocuk', 'toybox', 'Oyuncak kutusu', 80, 40, 45, 'toybox', { color: 'red' }, 'oyuncak sandığı', 'wall');
a('cocuk', 'toyshelf', 'Oyuncak rafı', 100, 35, 90, 'shelf', { cols: 3, c: 'white', goods: ['red', 'gold', 'green', 'fabric'] }, 'oyuncak kitap rafı', 'wall');
a('cocuk', 'playmat', 'Oyun halısı', 180, 180, 2, 'playmat', null, 'oyun matı puzzle', 'flat');
a('cocuk', 'tent', 'Oyun çadırı', 110, 110, 130, 'tent', { color: 'gold' }, 'çadır tipi', '');
a('cocuk', 'highchair', 'Mama sandalyesi', 55, 70, 98, 'highchair', { color: 'green' }, 'bebek sandalyesi', '');
a('cocuk', 'changing', 'Alt değiştirme ünitesi', 80, 60, 95, 'changing', { color: 'white' }, 'bebek bakım şifonyer', 'wall');
a('cocuk', 'stroller', 'Bebek arabası', 60, 100, 105, 'stroller', { color: 'fabric' }, 'puset', '');

/* elektronik */
a('elektronik', 'tv', 'TV ünitesi ve televizyon', 180, 42, 130, 'tvunit', { color: 'wood' }, 'televizyon tv sehpası ünite', 'wall');
a('elektronik', 'tvwall55', 'Duvar TV 55 inç', 124, 7, 180, 'tvwall', {}, 'televizyon asma 55', 'wall onwall high');
a('elektronik', 'tvwall75', 'Duvar TV 75 inç', 168, 7, 195, 'tvwall', {}, 'televizyon asma 75 büyük', 'wall onwall high');
a('elektronik', 'monitor', 'Monitör', 62, 24, 130, 'monitor', null, 'ekran bilgisayar', 'high');
a('elektronik', 'laptop', 'Dizüstü bilgisayar', 36, 26, 100, 'laptop', null, 'laptop notebook', 'high');
a('elektronik', 'pc', 'Bilgisayar kasası', 22, 48, 48, 'pctower', null, 'masaüstü pc kasa', '');
a('elektronik', 'speaker', 'Kule hoparlör', 28, 32, 105, 'speaker', null, 'hoparlör ses sistemi', '');
a('elektronik', 'subwoofer', 'Subwoofer', 40, 40, 45, 'speaker', null, 'bas hoparlör ses', '');
a('elektronik', 'soundbar', 'Soundbar', 100, 12, 10, 'device', {}, 'ses çubuğu hoparlör', 'high');
a('elektronik', 'console_game', 'Oyun konsolu', 35, 28, 60, 'device', { elev: 50 }, 'playstation xbox oyun', 'high');
a('elektronik', 'printer', 'Yazıcı', 45, 38, 100, 'device', { elev: 75, c: 'cream' }, 'printer', 'high');
a('elektronik', 'projector', 'Tavan projeksiyonu', 38, 32, 255, 'device', { elev: 240, c: 'white' }, 'projektör sinema', 'high');
a('elektronik', 'router', 'Modem', 25, 18, 82, 'device', { elev: 75, c: 'white' }, 'router wifi internet', 'high');
a('elektronik', 'server', 'Sunucu kabini', 60, 90, 200, 'cabinet', { doors: 1, color: 'dark' }, 'server rack sistem odası', 'wall');

/* ısıtma, soğutma */
a('isitma', 'radiator', 'Panel radyatör', 100, 12, 70, 'radiator', null, 'petek kalorifer ısıtıcı', 'wall onwall');
a('isitma', 'radiator_s', 'Küçük radyatör', 60, 12, 70, 'radiator', null, 'petek kalorifer', 'wall onwall');
a('isitma', 'combi', 'Kombi', 42, 32, 210, 'appliance', { elev: 135, c: 'white', g: 'oven' }, 'kombi doğalgaz kazan', 'wall onwall high');
a('isitma', 'waterheater', 'Termosifon', 45, 45, 190, 'waterheater', null, 'şofben su ısıtıcı boyler', 'wall onwall high');
a('isitma', 'ac', 'Duvar tipi klima', 90, 24, 250, 'ac', null, 'klima split iç ünite', 'wall onwall high');
a('isitma', 'ac_floor', 'Salon tipi klima', 55, 36, 180, 'acfloor', null, 'klima ayaklı', 'wall');
a('isitma', 'ac_out', 'Klima dış ünite', 85, 34, 62, 'acout', null, 'klima motoru dış', 'wall');
a('isitma', 'stove_heat', 'Soba', 55, 50, 95, 'stoveheat', null, 'soba odun kömür kuzine', '');
a('isitma', 'fireplace', 'Şömine', 140, 55, 120, 'fireplace', null, 'şömine ateş', 'wall');
a('isitma', 'fan', 'Vantilatör', 45, 45, 130, 'fan', null, 'pervane serinletici', '');
a('isitma', 'airpurifier', 'Hava temizleyici', 30, 30, 70, 'smallapp', { c: 'white' }, 'nem alma hava temizleme', '');

/* dekor */
a('dekor', 'rug', 'Halı', 230, 160, 2, 'rug', { color: 'rug' }, 'halı kilim', 'flat');
a('dekor', 'rug_big', 'Büyük salon halısı', 300, 200, 2, 'rug', { pattern: true, fringe: true, color: 'rug' }, 'halı büyük desenli salon', 'flat');
a('dekor', 'rug_round', 'Yuvarlak halı', 160, 160, 2, 'rug', { shape: 'round', color: 'sand' }, 'halı daire yuvarlak', 'flat');
a('dekor', 'rug_runner', 'Yolluk', 300, 80, 2, 'rug', { fringe: true, color: 'terracotta' }, 'halı koridor yolluk', 'flat');
a('dekor', 'kilim', 'Kilim', 180, 120, 2, 'rug', { pattern: true, fringe: true, color: 'red' }, 'kilim desenli', 'flat');
a('dekor', 'plant', 'Salon bitkisi', 55, 55, 110, 'plant', {}, 'bitki çiçek saksı yeşil', '');
a('dekor', 'plant_small', 'Küçük saksı', 30, 30, 45, 'plant', {}, 'bitki çiçek saksı', '');
a('dekor', 'plant_palm', 'Palmiye', 90, 90, 180, 'plant', { style: 'palm' }, 'bitki palmiye areka büyük', '');
a('dekor', 'plant_flower', 'Çiçekli saksı', 40, 40, 60, 'plant', { style: 'flower' }, 'çiçek saksı orkide', '');
a('dekor', 'cactus', 'Kaktüs', 36, 36, 80, 'plant', { style: 'cactus' }, 'kaktüs saksı bitki', '');
a('dekor', 'vase', 'Vazo', 30, 30, 60, 'vase', null, 'vazo dekor küp', '');
a('dekor', 'mirror_full', 'Boy aynası', 60, 8, 185, 'thinwall', { kind: 'mirror', elev: 10, face: 'mirror', frame: 'gold' }, 'ayna boy', 'wall onwall');
a('dekor', 'mirror_wall', 'Duvar aynası', 80, 5, 185, 'thinwall', { kind: 'mirror', elev: 105, face: 'mirror', frame: 'wood2' }, 'ayna banyo lavabo', 'wall onwall high');
a('dekor', 'art', 'Tablo', 100, 5, 185, 'thinwall', { kind: 'art', elev: 125, face: 'fabric', frame: 'dark' }, 'resim tablo çerçeve poster', 'wall onwall high');
a('dekor', 'art_set', 'Büyük tuval', 160, 5, 200, 'thinwall', { kind: 'art', elev: 110, face: 'sand', frame: 'gold' }, 'resim tablo duvar dekoru', 'wall onwall high');
a('dekor', 'wallclock', 'Duvar saati', 36, 8, 200, 'clock', null, 'saat', 'wall onwall high');
a('dekor', 'curtain', 'Perde', 180, 16, 250, 'curtain', { color: 'cream' }, 'perde tül fon', 'wall onwall high');
a('dekor', 'screendiv', 'Paravan', 160, 35, 175, 'divider', null, 'paravan bölme seperatör', '');
a('dekor', 'aquarium', 'Akvaryum', 100, 40, 125, 'aquarium', null, 'balık akvaryum', 'wall');
a('dekor', 'piano', 'Duvar piyanosu', 150, 62, 120, 'piano', {}, 'piyano müzik', 'wall');
a('dekor', 'grandpiano', 'Kuyruklu piyano', 150, 180, 100, 'piano', { grand: true }, 'piyano kuyruklu müzik', '');
a('dekor', 'guitar', 'Gitar standı', 40, 40, 100, 'guitar', null, 'gitar bağlama saz müzik', '');
a('dekor', 'catbed', 'Evcil hayvan yatağı', 65, 55, 22, 'round', { soft: true, color: 'sand' }, 'kedi köpek yatağı', '');
a('dekor', 'cattree', 'Kedi tırmanma ağacı', 60, 60, 140, 'coatrack', null, 'kedi tırmalama', '');

/* aydınlatma */
a('aydinlatma', 'floorlamp', 'Lambader', 45, 45, 165, 'lamp', {}, 'lamba ayaklı aydınlatma lambader', '');
a('aydinlatma', 'arclamp', 'Yay lambader', 55, 170, 200, 'lamp', { style: 'arc' }, 'lamba yaylı lambader', '');
a('aydinlatma', 'tablelamp', 'Abajur', 30, 30, 100, 'lamp', { style: 'table' }, 'masa lambası abajur', 'high');
a('aydinlatma', 'ceilinglamp', 'Plafonyer', 45, 45, 272, 'ceillamp', {}, 'tavan lambası ampul aydınlatma', 'high onwall');
a('aydinlatma', 'pendant', 'Sarkıt lamba', 45, 45, 272, 'ceillamp', { style: 'pendant', drop: 170 }, 'sarkıt avize masa üstü', 'high onwall');
a('aydinlatma', 'chandelier', 'Avize', 75, 75, 272, 'ceillamp', { style: 'chandelier', drop: 215 }, 'avize kristal tavan', 'high onwall');
a('aydinlatma', 'spotrail', 'Raylı spot', 120, 14, 272, 'ceillamp', { style: 'spot' }, 'spot ray aydınlatma', 'high onwall');
a('aydinlatma', 'ceilingfan', 'Tavan vantilatörü', 130, 130, 272, 'ceillamp', { style: 'fan', drop: 245 }, 'tavan pervanesi vantilatör', 'high onwall');
a('aydinlatma', 'sconce', 'Aplik', 24, 16, 195, 'walllamp', null, 'duvar lambası aplik', 'wall onwall high');

/* bahçe, balkon */
a('bahce', 'patio4', 'Bahçe masa takımı', 170, 170, 90, 'table', { round: true, chairs: 4, th: 72, top: 'white' }, 'balkon masa sandalye bahçe takımı', '');
a('bahce', 'bistro', 'Balkon bistro takımı', 65, 130, 90, 'table', { round: false, rx: 30, chairs: 2, th: 72, top: 'dark' }, 'balkon küçük masa sandalye', '');
a('bahce', 'gardensofa', 'Bahçe kanepesi', 180, 80, 75, 'sofa', { seats: 3, arm: 10, color: 'wood' }, 'balkon koltuk rattan bahçe', '');
a('bahce', 'lounger', 'Şezlong', 70, 195, 70, 'lounger', { color: 'cream' }, 'şezlong güneşlenme havuz', '');
a('bahce', 'parasol', 'Güneş şemsiyesi', 220, 220, 230, 'parasol', { color: 'red' }, 'şemsiye gölgelik', 'high onwall');
a('bahce', 'swing', 'Bahçe salıncağı', 190, 120, 180, 'swing', { color: 'green' }, 'salıncak', '');
a('bahce', 'bbq', 'Mangal', 110, 55, 95, 'bbq', null, 'mangal barbekü ızgara', '');
a('bahce', 'hammock', 'Hamak', 300, 110, 110, 'hammock', { color: 'gold' }, 'hamak', '');
a('bahce', 'gazebo', 'Kamelya', 300, 300, 260, 'gazebo', null, 'kamelya çardak pergola gazebo', 'high onwall');
a('bahce', 'planter', 'Saksılık', 120, 35, 70, 'planter', { color: 'wood2' }, 'çiçeklik saksı balkon', '');
a('bahce', 'tree', 'Ağaç', 220, 220, 350, 'tree', {}, 'ağaç meyve bahçe', '');
a('bahce', 'pine', 'Çam ağacı', 160, 160, 320, 'tree', { pine: true }, 'çam ağaç yılbaşı', '');
a('bahce', 'bush', 'Çalı', 80, 80, 70, 'plant', {}, 'çalı bitki bahçe', '');
a('bahce', 'grass', 'Çim alan', 300, 200, 2, 'grass', null, 'çim yeşil alan bahçe zemin', 'flat');
a('bahce', 'pool', 'Havuz', 500, 300, 10, 'pool', {}, 'yüzme havuzu', 'flat');
a('bahce', 'pool_round', 'Şişme yuvarlak havuz', 220, 220, 55, 'pool', { round: true }, 'havuz şişme yuvarlak', '');
a('bahce', 'fountain', 'Süs havuzu', 150, 150, 120, 'fountain', null, 'fıskiye çeşme süs havuzu', '');
a('bahce', 'fence', 'Çit', 200, 8, 100, 'fence', null, 'çit korkuluk bahçe', '');

/* spor, hobi */
a('spor', 'treadmill', 'Koşu bandı', 80, 175, 135, 'treadmill', null, 'koşu bandı fitness kondisyon', '');
a('spor', 'exbike', 'Kondisyon bisikleti', 55, 110, 120, 'bike', null, 'bisiklet fitness spinning', '');
a('spor', 'benchpress', 'Ağırlık sehpası', 160, 150, 105, 'benchpress', null, 'bench press halter ağırlık', '');
a('spor', 'dumbbells', 'Dambıl rafı', 140, 50, 70, 'dumbbells', null, 'ağırlık dambıl fitness', 'wall');
a('spor', 'punchbag', 'Kum torbası', 55, 55, 270, 'punchbag', null, 'boks torbası', '');
a('spor', 'yogamat', 'Yoga matı', 65, 180, 8, 'yogamat', { color: 'green' }, 'yoga pilates mat minder', 'flat');
a('spor', 'pingpong', 'Masa tenisi masası', 274, 153, 76, 'pingpong', { color: 'fabric' }, 'pinpon tenis masası', '');
a('spor', 'billiard', 'Bilardo masası', 260, 145, 82, 'billiard', null, 'bilardo', '');
a('spor', 'foosball', 'Langırt', 135, 100, 92, 'foosball', null, 'langırt masa futbolu', '');
a('spor', 'easel', 'Resim şövalesi', 70, 70, 175, 'easel', null, 'şövale resim atölye', '');
a('spor', 'sewing', 'Dikiş masası', 110, 55, 105, 'sewing', null, 'dikiş makinesi terzi', 'wall');
a('spor', 'drum', 'Davul seti', 160, 120, 100, 'table', { round: true, chairs: 5, th: 65, top: 'red' }, 'davul bateri müzik', '');

/* kafe, mağaza */
a('ticari', 'booth', 'Loca oturma grubu', 140, 180, 100, 'booth', { color: 'red' }, 'kafe restoran locası sedirli masa', '');
a('ticari', 'cafe2', 'Kafe masası, 2 sandalye', 70, 150, 90, 'table', { round: true, chairs: 2, th: 74, top: 'marble' }, 'kafe restoran masa bistro', '');
a('ticari', 'cafe4', 'Kafe masası, 4 sandalye', 150, 150, 90, 'table', { chairs: 4, th: 74, ends: false, top: 'wood2' }, 'kafe restoran masa', '');
a('ticari', 'barcounter', 'Bar tezgâhı', 300, 105, 110, 'barcounter', { color: 'wood2' }, 'bar kafe tezgah', '');
a('ticari', 'cashdesk', 'Kasa bankosu', 160, 70, 100, 'cashdesk', { color: 'wood' }, 'kasa ödeme banko market', '');
a('ticari', 'pastrycase', 'Teşhir vitrini', 150, 75, 130, 'vitrine', null, 'pastane vitrini soğutuculu teşhir şarküteri', '');
a('ticari', 'drinkfridge', 'İçecek dolabı', 70, 68, 200, 'vitrine', null, 'meşrubat soğutucu şişe dolabı', 'wall');
a('ticari', 'gondola', 'Market reyonu', 200, 90, 160, 'gondola', null, 'raf reyon market gondol', '');
a('ticari', 'wallshelf_shop', 'Duvar reyonu', 120, 45, 220, 'shelf', { cols: 2, c: 'white', goods: ['red', 'gold', 'green', 'fabric'] }, 'mağaza rafı market', 'wall');
a('ticari', 'clothrack', 'Konfeksiyon askılığı', 150, 55, 165, 'clothrack', null, 'mağaza elbise askısı butik', '');
a('ticari', 'mannequin', 'Vitrin mankeni', 50, 35, 180, 'mannequin', null, 'manken butik', '');
a('ticari', 'fittingroom', 'Deneme kabini', 120, 120, 210, 'shower', {}, 'soyunma kabini prova', 'wall');
a('ticari', 'vending', 'Otomat', 90, 80, 185, 'vending', { color: 'red' }, 'içecek yiyecek otomatı', 'wall');
a('ticari', 'atm', 'ATM', 60, 70, 150, 'vending', { color: 'fabric' }, 'bankamatik para', 'wall');
a('ticari', 'barberchair', 'Berber koltuğu', 70, 95, 110, 'officechair', { color: 'red' }, 'kuaför berber koltuk', '');
a('ticari', 'massagebed', 'Muayene yatağı', 70, 195, 70, 'lounger', { color: 'water' }, 'sedye muayene masaj klinik', '');
a('ticari', 'schooldesk', 'Okul sırası', 120, 90, 90, 'table', { chairs: 2, th: 72, top: 'sand' }, 'sıra sınıf dershane okul', '');
a('ticari', 'blackboard', 'Sınıf tahtası', 300, 8, 220, 'thinwall', { kind: 'board', elev: 90, frame: 'wood', face: 'felt' }, 'kara tahta sınıf', 'wall onwall high');

/* araç, garaj */
a('arac', 'car', 'Sedan otomobil', 180, 460, 145, 'car', { color: 'fabric' }, 'araba otomobil araç', '');
a('arac', 'car_hatch', 'Hatchback otomobil', 175, 405, 148, 'car', { type: 'hatch', color: 'red' }, 'araba küçük araç', '');
a('arac', 'car_suv', 'SUV', 195, 475, 175, 'car', { type: 'suv', color: 'dark' }, 'araba jip arazi aracı', '');
a('arac', 'car_pickup', 'Pikap', 195, 520, 180, 'car', { type: 'pickup', color: 'white' }, 'kamyonet pickup araç', '');
a('arac', 'motorcycle', 'Motosiklet', 75, 205, 110, 'moto', { color: 'red' }, 'motor motorsiklet scooter', '');
a('arac', 'bicycle', 'Bisiklet', 60, 175, 105, 'bicycle', { color: 'green' }, 'bisiklet', '');
a('arac', 'workbench', 'Tamir tezgâhı', 180, 70, 90, 'workbench', null, 'atölye tezgahı marangoz', 'wall');
a('arac', 'toolcab', 'Takım dolabı', 70, 46, 100, 'cabinet', { drawers: 6, top: 'dark', color: 'red' }, 'alet takım arabası', 'wall');
a('arac', 'tires', 'Lastik istifi', 65, 65, 90, 'tires', null, 'lastik tekerlek', '');
a('arac', 'ladder', 'Merdiven (seyyar)', 55, 70, 180, 'ladder', null, 'seyyar merdiven portatif', '');

/* yapı */
a('yapi', 'column', 'Kare kolon', 30, 30, 280, 'column', {}, 'kolon sütun direk taşıyıcı', 'onwall');
a('yapi', 'column_rect', 'Dikdörtgen kolon', 60, 30, 280, 'column', {}, 'kolon perde taşıyıcı', 'onwall');
a('yapi', 'column_round', 'Yuvarlak kolon', 40, 40, 280, 'column', { round: true }, 'kolon sütun yuvarlak', '');
a('yapi', 'beam', 'Kiriş', 300, 30, 280, 'beam', null, 'kiriş tavan', 'high onwall');
a('yapi', 'shaft', 'Tesisat şaftı', 60, 40, 280, 'shaft', null, 'şaft havalandırma boşluk', 'onwall');
a('yapi', 'chimney', 'Baca', 50, 50, 280, 'chimney', null, 'baca şönt', 'onwall');
a('yapi', 'stairs', 'Düz merdiven', 100, 300, 280, 'stairs', null, 'merdiven basamak', '');
a('yapi', 'stairs_l', 'L merdiven', 220, 260, 280, 'stairsL', null, 'merdiven köşe dönüşlü', '');
a('yapi', 'stairs_u', 'U merdiven', 210, 290, 280, 'stairsU', null, 'merdiven sahanlıklı', '');
a('yapi', 'stairs_spiral', 'Döner merdiven', 180, 180, 280, 'spiral', null, 'merdiven spiral sarmal', '');
a('yapi', 'elevator', 'Asansör', 160, 170, 280, 'elevator', null, 'asansör lift', '');
a('yapi', 'ramp', 'Rampa', 120, 360, 30, 'ramp', null, 'rampa eğim engelli', '');
a('yapi', 'step', 'Yükseltilmiş platform', 200, 150, 18, 'step', { color: 'wood' }, 'sahne seki platform basamak', 'flat');

/* tesisat */
const sym = (kind, name, g, tags, elev) => a('tesisat', kind, name, 20, 20, 40, 'symbol', { g, elev }, tags, 'high onwall wall');
sym('el_socket', 'Priz', 'socket', 'priz elektrik', 30);
sym('el_switch', 'Anahtar', 'switch', 'elektrik düğmesi anahtar', 105);
sym('el_light', 'Aydınlatma noktası', 'light', 'armatür ampul elektrik', 270);
sym('el_tv', 'TV prizi', 'tv', 'anten uydu priz', 40);
sym('el_net', 'İnternet prizi', 'net', 'data ethernet priz', 30);
sym('el_intercom', 'Diafon', 'intercom', 'kapı telefonu diyafon görüntülü', 140);
sym('el_thermo', 'Oda termostatı', 'thermo', 'termostat kombi', 140);
sym('el_smoke', 'Duman dedektörü', 'smoke', 'yangın alarm sensör', 268);
sym('el_camera', 'Güvenlik kamerası', 'camera', 'kamera cctv', 240);
a('tesisat', 'el_panel', 'Sigorta panosu', 40, 12, 175, 'symbol', { g: 'panel', elev: 130 }, 'elektrik panosu sigorta kutusu', 'high onwall wall');
a('tesisat', 'wt_meter', 'Su sayacı', 22, 22, 60, 'symbol', { g: 'water', elev: 30 }, 'su saati vana', 'high onwall wall');
a('tesisat', 'gas_meter', 'Doğalgaz sayacı', 34, 20, 160, 'symbol', { g: 'gas', elev: 140 }, 'gaz saati', 'high onwall wall');
a('tesisat', 'floordrain', 'Yer süzgeci', 15, 15, 2, 'symbol', { g: 'drain' }, 'gider süzgeç pis su', 'flat');
a('tesisat', 'extinguisher', 'Yangın tüpü', 20, 20, 85, 'symbol', { g: 'extinguisher', elev: 30 }, 'yangın söndürücü', 'wall onwall');

/* insan, erişim */
a('insan', 'person', 'İnsan (ölçek için)', 55, 40, 175, 'person', { color: 'fabric' }, 'kişi adam kadın ölçek figür', '');
a('insan', 'wheelchair', 'Tekerlekli sandalye', 68, 110, 95, 'wheelchair', null, 'engelli erişilebilirlik', '');
a('insan', 'turning', 'Dönüş alanı 150 cm', 150, 150, 1, 'turning', null, 'engelli erişilebilirlik manevra dairesi tekerlekli', 'flat');

const BOX_DEF = { kind: 'box', name: 'Özel obje', cat: 'dekor', w: 80, h: 80, z: 80, fam: 'custom', o: {}, color: 'grey', tags: '' };
BY_KIND.box = BOX_DEF;
BY_KIND.cyl = { ...BOX_DEF, kind: 'cyl', name: 'Özel yuvarlak obje', o: { round: true } };
const defOf = (kind) => BY_KIND[kind] || BOX_DEF;

const cache = new Map();
function drawItem(kind, w, h, z) {
  const key = kind + '|' + w + '|' + h + '|' + z;
  let v = cache.get(key);
  if (!v) {
    const d = defOf(kind);
    /* 3D modeli varsayılan yükseklikte üret, sonra istenen yüksekliğe ölçekle */
    const base = F[d.fam](w, h, d.z, d.o), k = z / d.z;
    v = { s: base.s, p: Math.abs(k - 1) < 0.001 ? base.p : base.p.map((q) => {
      const c = q.slice(), i = q[0] === 'b' ? 5 : q[0] === 'o' ? 5 : q[0] === 'y' ? 5 : 5;
      c[i] *= k; c[i + 1] *= k; return c;
    }) };
    if (cache.size > 600) cache.clear();
    cache.set(key, v);
  }
  return v;
}

/* ---------- arama ---------- */
const fold = (s) => String(s || '').toLocaleLowerCase('tr').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/i̇/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u');
const words = (s) => fold(s).split(/[^a-z0-9]+/).filter(Boolean);
function lev1(a1, b1) {
  if (Math.abs(a1.length - b1.length) > 1) return false;
  let i = 0, j = 0, miss = 0;
  while (i < a1.length && j < b1.length) {
    if (a1[i] === b1[j]) { i++; j++; continue; }
    if (++miss > 1) return false;
    if (a1.length > b1.length) i++; else if (a1.length < b1.length) j++;
    else if (a1[i] === b1[j + 1] && a1[i + 1] === b1[j]) { i += 2; j += 2; } else { i++; j++; }
  }
  return miss + (a1.length - i) + (b1.length - j) <= 1;
}
function indexOf(entry, catName) {
  return { entry, name: fold(entry.name), nw: words(entry.name), tw: words(entry.tags), cw: words(catName || ''), size: entry.w && entry.h ? `${entry.w}x${entry.h}` : '' };
}
function makeSearch(entries, catNameOf) {
  const idx = entries.map((e) => indexOf(e, catNameOf ? catNameOf(e) : ''));
  return (query) => {
    const q = fold(query).replace(/(\d)\s*[x×*]\s*(\d)/g, '$1x$2').trim();
    if (!q) return entries;
    const tokens = q.split(/\s+/).filter(Boolean);
    const run = (fuzzy) => {
      const out = [];
      idx.forEach((it, order) => {
        let total = 0;
        for (const t of tokens) {
          let s = 0;
          if (/^\d+x\d+$/.test(t)) s = it.size === t ? 80 : 0;
          else if (it.name === t) s = 140;
          else if (it.name.startsWith(t)) s = 100;
          else if (it.nw.some((w) => w.startsWith(t))) s = 75;
          else if (it.tw.some((w) => w === t)) s = 60;
          else if (it.tw.some((w) => w.startsWith(t))) s = 45;
          else if (t.length >= 3 && it.name.includes(t)) s = 30;
          else if (it.cw.some((w) => w.startsWith(t))) s = 12;
          else if (fuzzy && t.length >= 4 && (it.nw.some((w) => lev1(t, w) || lev1(t, w.slice(0, t.length))) || it.tw.some((w) => lev1(t, w)))) s = 8;
          if (!s) return;
          total += s;
        }
        out.push({ it, total, order });
      });
      return out.sort((x, y) => y.total - x.total || x.order - y.order).map((x) => x.it.entry);
    };
    const exact = run(false);
    return exact.length ? exact : run(true);
  };
}
const searchItems = makeSearch(CATALOG, (e) => (CATS.find((c) => c.id === e.cat) || {}).name);

Object.assign(MP, { CATS, CATALOG, BY_KIND, BOX_DEF, defOf, drawItem, fold, makeSearch, searchItems });
})(typeof window !== 'undefined' ? window : globalThis);
