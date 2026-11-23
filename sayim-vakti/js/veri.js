/* Sayım Vakti — sabit veriler (roller, gruplar, bloklar, kişiler, mevzuat) */
(function () {
'use strict';
var SV = window.SV = window.SV || {};

SV.SURUM = '1.0';
SV.KURUM = { ad: 'Kuzeykent T Tipi Kapalı Ceza İnfaz Kurumu', kisa: 'Kuzeykent T Tipi CİK' };

/* ---------- ROLLER ---------- */
SV.ROL_SIRA = ['memur', 'basmemur', 'idare', 'ikinci', 'mudur'];
SV.ROLLER = {
  memur: {
    id: 'memur', rutbe: 1, ad: 'İnfaz ve Koruma Memuru', kisa: 'İKM', ep: 4, zorluk: 'Başlangıç',
    ozet: 'Kapının anahtarı sizde. Sayım, koğuş turu, arama ve mahkumla birebir temas.',
    kapsam: 'Seçtiğiniz blokta nöbet tutarsınız. Yetkinizi aşan kararları telsizle amirinize bildirirsiniz.',
    yetenek: ['Koğuş Hafızası', 'Kendi bloğunuzdaki mahkumlarla güven kazanımınız %50 fazla; blok istihbaratı her gün +3.'],
    gorevler: ['Sabah ve akşam sayımı', 'Koğuş turu ve oda kontrolü', 'Üst araması', 'Görüş ve revir refakati', 'Olay tutanağı'],
    amir: 'basmemur'
  },
  basmemur: {
    id: 'basmemur', rutbe: 2, ad: 'İnfaz ve Koruma Başmemuru', kisa: 'Başmemur', ep: 5, zorluk: 'Orta',
    ozet: 'Vardiyanın komutanısınız. Hangi memur nerede duracak, hangi blok riskli: hepsi sizin planınız.',
    kapsam: 'Tüm bloklarda güvenlik; nöbet çizelgesi, genel arama, olay müdahale ekibi.',
    yetenek: ['Vardiya Amiri', 'Personel morali her gün +1; müdahale tatbikatlarının kriz etkisi iki kat.'],
    gorevler: ['Nöbet çizelgesi', 'Blok genel araması', 'Olay müdahale tatbikatı', 'Kamera kayıtlarının incelenmesi', 'Vardiya brifingi'],
    amir: 'idare'
  },
  idare: {
    id: 'idare', rutbe: 3, ad: 'İdare Memuru', kisa: 'İdare', ep: 5, zorluk: 'Orta',
    ozet: 'Kurumun hafızası evraktır. Dilekçe, mektup, görüş, sevk ve disiplin dosyası sizden geçer.',
    kapsam: 'İdari ve güvenlik işlerinin yürütülmesi; başmemur ve memurların amiri.',
    yetenek: ['Evrak Düzeni', 'Bekleyen dilekçe 3 veya altındaysa Hukuka Uygunluk her gün artar; doğru dilekçe kararları ek puan getirir.'],
    gorevler: ['Dilekçe masası', 'Mektup okuma komisyonu', 'Görüş planlaması', 'Sevk ve UYAP işlemleri', 'Disiplin kurulu dosyaları'],
    amir: 'ikinci'
  },
  ikinci: {
    id: 'ikinci', rutbe: 4, ad: 'Kurum 2. Müdürü', kisa: '2. Müdür', ep: 6, zorluk: 'Zor',
    ozet: 'Güvenlik, sağlık, eğitim ve iyileştirme servislerini koordine edersiniz.',
    kapsam: 'Yerleştirme, iyileştirme programları, İdare ve Gözlem Kurulu, personel soruşturması.',
    yetenek: ['Kurul Deneyimi', 'İyileştirme programları %25 ucuz; Islah her gün +1.'],
    gorevler: ['Oda ve blok yerleştirme', 'İyileştirme programları', 'İdare ve Gözlem Kurulu', 'Sağlık taraması', 'Güvenlik koordinasyon toplantısı'],
    amir: 'mudur'
  },
  mudur: {
    id: 'mudur', rutbe: 5, ad: 'Kurum Müdürü', kisa: 'Müdür', ep: 6, zorluk: 'Uzman',
    ozet: 'Kurumun en üst amirisiniz. Bütçe, kadro, politika ve kriz masası sizde.',
    kapsam: 'Kurum politikaları, yatırım, kadro ve nakil talepleri; Başsavcılık ve CTE ile koordinasyon.',
    yetenek: ['Kurum Vizyonu', 'Haftalık ödenek %20 fazla; kriz masasında tüm kararlar sizde.'],
    gorevler: ['Kurum politikaları', 'Donanım ve yatırım', 'CTE’den kadro talebi', 'Kurumlar arası nakil', 'Başsavcılık koordinasyonu'],
    amir: null
  }
};

SV.DONEM_GUN = 14;

/* ---------- SUÇ GRUPLARI ---------- */
SV.GRUPLAR = {
  adli: { ad: 'Adli', uzun: 'Adli Suçlar', renk: 'var(--g-adli)',
    acik: 'Kasten öldürme, yağma, hırsızlık, dolandırıcılık gibi suçlardan hükümlüler. Kalabalık koğuşlar; kavga, borç ve madde kullanımı başlıca riskler. Islaha en açık grup.' },
  tutuklu: { ad: 'Tutuklu', uzun: 'Adli Tutuklular', renk: 'var(--g-tutuklu)',
    acik: 'Yargılaması süren kişiler. Masumiyet karinesi geçerlidir; hükümlülerden ayrı tutulurlar. Duruşma, avukat ve SEGBİS işlemleri yoğun, belirsizlik kaygısı yüksektir.' },
  organize: { ad: 'Organize', uzun: 'Örgütlü Suçlar', renk: 'var(--g-organize)',
    acik: 'TCK 220 kapsamında suç örgütü, uyuşturucu ve silah kaçakçılığı. Hiyerarşi içeride de sürer: rüşvet, kaçak eşya ağı ve çeteler arası husumet.' },
  teror: { ad: 'Terör', uzun: 'Terör Suçları', renk: 'var(--g-teror)',
    acik: 'TCK 314 ve 3713 sayılı TMK kapsamında hükümlü ve tutuklular. Disiplinli ve hiyerarşik; toplu eylem, örgütsel haberleşme ve radikalleştirme riski.' },
  tehlikeli: { ad: 'Tehlikeli', uzun: 'Yüksek Riskli / Tehlikeli', renk: 'var(--g-tehlikeli)',
    acik: 'Ağırlaştırılmış müebbet, firar geçmişi veya personele saldırı kaydı olanlar. Tek kişilik odalar, çift memur refakati ve sürekli gözlem.' },
  koruma: { ad: 'Koruma', uzun: 'Koruma Altındakiler', renk: 'var(--g-koruma)',
    acik: 'Diğer mahkumlardan zarar görme riski taşıyanlar: eski kamu görevlileri, etkin pişmanlıktan yararlananlar, cinsel suç hükümlüleri. Can güvenliği önceliklidir.' }
};

/* Kurgusal yapılar */
SV.CETELER = {
  kuzgun: { ad: 'Kuzgunoğulları', grup: 'organize', tip: 'Aile tipi suç örgütü; uyuşturucu ve tefecilik', rakip: 'akrep' },
  akrep: { ad: 'Akrep Çetesi', grup: 'organize', tip: 'Sokak çetesi; yağma, haraç, silah', rakip: 'kuzgun' },
  liman: { ad: 'Liman Şebekesi', grup: 'organize', tip: 'Uluslararası kaçakçılık şebekesi', rakip: null },
  kizil: { ad: 'Kızıl Şafak Cephesi', grup: 'teror', tip: 'Silahlı sol terör örgütü (kurgusal)', rakip: 'sancak' },
  sancak: { ad: 'Kara Sancak', grup: 'teror', tip: 'Dini görünümlü silahlı terör örgütü (kurgusal)', rakip: 'kizil' },
  golge: { ad: 'Gölge Yapılanması', grup: 'teror', tip: 'Devlete sızma amaçlı gizli yapılanma (kurgusal)', rakip: null }
};

/* ---------- BLOKLAR ve TESİSLER ---------- */
SV.BLOKLAR = [
  { id: 'A', ad: 'A Blok', alt: 'Adli Hükümlüler', grup: 'adli', kap: 120, mevcut: 134, ger: 44, kac: 32, ist: 30, gorus: 2, oda: '8 kişilik koğuşlar' },
  { id: 'B', ad: 'B Blok', alt: 'Adli Tutuklular', grup: 'tutuklu', kap: 80, mevcut: 91, ger: 46, kac: 24, ist: 25, gorus: 3, oda: '8 kişilik koğuşlar' },
  { id: 'C', ad: 'C Blok', alt: 'Örgütlü Suçlar', grup: 'organize', kap: 48, mevcut: 46, ger: 50, kac: 42, ist: 20, gorus: 4, oda: '3 kişilik odalar' },
  { id: 'D', ad: 'D Blok', alt: 'Terör Suçları', grup: 'teror', kap: 60, mevcut: 57, ger: 41, kac: 12, ist: 15, gorus: 4, oda: '3 kişilik odalar' },
  { id: 'E', ad: 'E Blok', alt: 'Yüksek Güvenlik', grup: 'tehlikeli', kap: 16, mevcut: 14, ger: 48, kac: 16, ist: 22, gorus: 5, oda: 'Tek kişilik odalar' },
  { id: 'K', ad: 'K Koğuşu', alt: 'Koruma Altındakiler', grup: 'koruma', kap: 12, mevcut: 9, ger: 32, kac: 5, ist: 40, gorus: 5, oda: 'Tek ve 3 kişilik odalar' }
];
SV.BLOK_ID = SV.BLOKLAR.map(function (b) { return b.id; });

SV.TESISLER = {
  giris: { ad: 'Ana Giriş', alt: 'X-Ray · Kapı dedektörü', don: 'xray' },
  idare: { ad: 'İdare Binası', alt: 'Müdürlük · Evrak · UYAP' },
  gorus: { ad: 'Görüş Salonu', alt: 'Kapalı ve açık görüş' },
  kontrol: { ad: 'Kontrol Merkezi', alt: 'Kamera · Telsiz', don: 'cctv' },
  koridor: { ad: 'Ana Koridor', alt: '' },
  revir: { ad: 'Revir', alt: 'Kurum tabibi', don: 'revir' },
  atolye: { ad: 'İş Yurdu', alt: 'Atölye · Kurslar', don: 'atolye' },
  egitim: { ad: 'Kütüphane', alt: 'Açık öğretim', don: 'kutuphane' },
  spor: { ad: 'Spor Salonu', alt: 'Kapalı spor alanı', don: 'spor' }
};

/* Nöbet yerleri */
SV.NOBET = [
  { id: 'giris', ad: 'Ana Giriş / X-Ray', gerek: 1, not: 'Kabul ve görüşte kaçak eşya girişini keser.' },
  { id: 'gorus', ad: 'Görüş Salonu', gerek: 1, not: 'Görüş günlerinde kritik; kadın ziyaretçi araması kadın personelle yapılır.' },
  { id: 'kontrol', ad: 'Kontrol Merkezi', gerek: 1, not: 'Kamera ve telsiz trafiği; istihbaratın kaynağı.' },
  { id: 'A', ad: 'A Blok', gerek: 2 }, { id: 'B', ad: 'B Blok', gerek: 1 }, { id: 'C', ad: 'C Blok', gerek: 1 },
  { id: 'D', ad: 'D Blok', gerek: 1 }, { id: 'E', ad: 'E Blok', gerek: 2 }, { id: 'K', ad: 'K Koğuşu', gerek: 1 },
  { id: 'revir', ad: 'Revir / Sevk Refakat', gerek: 1, not: 'Hastane ve duruşma sevklerinde refakat.' }
];

/* ---------- KİŞİLER ---------- */
SV.KILIT_MAHKUMLAR = [
  { ad: 'Remzi Topal', lakap: 'Dayı', yas: 54, grup: 'adli', blok: 'A', suc: 'Kasten öldürme', tck: 'TCK 81', ceza: '18 yıl', kalan: '5 yıl 2 ay', ozellik: ['Lider', 'Geleneksel'], risk: 46, iyiHal: 72, saygi: 40, guven: 5,
    hikaye: 'A Blok’un koğuş temsilcisi. Kan davası yüzünden içeride. Düzeni sever, “yeni yetmelere” serttir. Koğuşta onun sözü geçer.' },
  { ad: 'Emre Yıldız', yas: 19, grup: 'adli', blok: 'A', suc: 'Nitelikli hırsızlık', tck: 'TCK 142', ceza: '3 yıl 4 ay', kalan: '1 yıl 8 ay', ozellik: ['Bağımlı', 'İntihar Riski', 'Yalnız'], risk: 30, iyiHal: 50, ruh: 28, saglik: 58,
    hikaye: 'İlk kez cezaevinde. Ailesi ziyarete gelmiyor. Sentetik uyuşturucu bağımlılığı var; koğuşta borçlandığı söyleniyor.' },
  { ad: 'Kadir Şahin', yas: 33, grup: 'adli', blok: 'A', suc: 'Nitelikli dolandırıcılık; banka kartlarının kötüye kullanılması', tck: 'TCK 158, 245', ceza: '7 yıl 6 ay', kalan: '4 yıl', ozellik: ['Teknoloji Meraklısı', 'Manipülatif'], risk: 44, iyiHal: 60,
    hikaye: 'Sahte e-ticaret siteleriyle yüzlerce kişiyi dolandırdı. Koğuşta “telefon tamircisi” olarak bilinir.' },
  { ad: 'Murat Aksoy', yas: 41, grup: 'tutuklu', statu: 'Tutuklu', blok: 'B', suc: 'Kasten yaralama iddiası', tck: 'TCK 86', ceza: 'Yargılaması sürüyor', kalan: 'Duruşma: 10 gün sonra', ozellik: ['Aile Bağı Güçlü', 'Kaygılı'], risk: 22, iyiHal: 70, ruh: 35,
    hikaye: 'Market sahibi. Kavgada kendini savunduğunu söylüyor. Üç çocuğu var; her gün dilekçe yazıyor.' },
  { ad: 'Serkan Doğru', yas: 27, grup: 'tutuklu', statu: 'Tutuklu', blok: 'B', suc: 'Uyuşturucu ticareti', tck: 'TCK 188', ceza: 'Yargılaması sürüyor', kalan: 'Duruşma: 2 ay sonra', ozellik: ['Saldırgan', 'Bağımlı'], risk: 58, iyiHal: 40,
    hikaye: 'Mahalle torbacısı. Dışarıdaki bağlantıları C Blok’taki Kuzgunoğulları’na uzanıyor.' },
  { ad: 'Cemil Kuzgunoğlu', lakap: 'Baba', yas: 58, grup: 'organize', cete: 'kuzgun', blok: 'C', suc: 'Suç örgütü kurma ve yönetme; uyuşturucu ticareti', tck: 'TCK 220/1, 188', ceza: '24 yıl', kalan: '17 yıl', ozellik: ['Lider', 'Manipülatif', 'Varlıklı'], risk: 72, iyiHal: 66, saygi: 35,
    hikaye: 'Kuzgunoğulları’nın reisi. Kibar, ölçülü, cömert. İçeride de “işlerin yürümesini” sağlıyor; bunun bedelini birilerinin ödediği kesin.' },
  { ad: 'Tayfun Demirel', lakap: 'Akrep', yas: 36, grup: 'organize', cete: 'akrep', blok: 'C', suc: 'Nitelikli yağma; örgüt yöneticiliği', tck: 'TCK 149, 220', ceza: '19 yıl', kalan: '14 yıl', ozellik: ['Lider', 'Saldırgan'], risk: 78, iyiHal: 38,
    hikaye: 'Akrep Çetesi’nin lideri. Kuzgunoğulları ile kanlı bir bölge savaşından geliyor. Sabırsız ve hesap sormayı sever.' },
  { ad: 'Selim Bakır', yas: 45, grup: 'organize', cete: 'liman', blok: 'C', suc: 'Uluslararası uyuşturucu kaçakçılığı', tck: 'TCK 188/1', ceza: '22 yıl 6 ay', kalan: '18 yıl', ozellik: ['Sakin', 'Lojistikçi'], risk: 64, iyiHal: 62,
    hikaye: 'Limandan konteyner işleri. Az konuşur, çok gözlemler. İçeriye ne girerse onun haberi olur.' },
  { ad: 'Deniz Erkol', yas: 39, grup: 'teror', cete: 'kizil', blok: 'D', suc: 'Silahlı terör örgütüne üyelik', tck: 'TCK 314/2; 3713 s. TMK', ceza: '12 yıl 6 ay', kalan: '8 yıl', ozellik: ['Lider', 'Eğitimli'], risk: 66, iyiHal: 52,
    hikaye: 'Kızıl Şafak Cephesi’nin koğuş temsilcisi. Mevzuatı sizden iyi bilir; her talebini yazılı ve maddesiyle getirir.' },
  { ad: 'Hamza Çetiner', lakap: 'Ebu Hamza', yas: 31, grup: 'teror', cete: 'sancak', blok: 'D', suc: 'Silahlı terör örgütü yöneticiliği', tck: 'TCK 314/1', ceza: '22 yıl 6 ay', kalan: '19 yıl', ozellik: ['Lider', 'Radikal', 'Saldırgan'], risk: 84, iyiHal: 30,
    hikaye: 'Kara Sancak’ın içerideki emiri. Ortak alanlarda adli mahkumları “davet” ettiği bildiriliyor.' },
  { ad: 'Necati Ulu', yas: 52, grup: 'teror', cete: 'golge', blok: 'D', suc: 'Silahlı terör örgütü yöneticiliği', tck: 'TCK 314/1', ceza: '15 yıl', kalan: '11 yıl', ozellik: ['Lider', 'Eğitimli', 'Gizli'], risk: 70, iyiHal: 74,
    hikaye: 'Eski bir bürokrat. Hiç disiplin kaydı yok, herkese nazik. Mektuplarında hep aynı dua cümleleri tekrar ediyor.' },
  { ad: 'Bayram Ateş', lakap: 'Kurt', yas: 44, grup: 'tehlikeli', blok: 'E', suc: 'Nitelikli kasten öldürme (iki kez); firar', tck: 'TCK 82, 292', ceza: 'Ağırlaştırılmış müebbet', kalan: 'Ömür boyu', ozellik: ['Firar Geçmişi', 'Sabırlı'], risk: 92, iyiHal: 55,
    hikaye: 'İki kez firar etti, ikisinde de aylarca yakalanamadı. Son altı aydır örnek bir hükümlü gibi davranıyor. Fazla örnek.' },
  { ad: 'Ozan Keskin', yas: 29, grup: 'tehlikeli', blok: 'E', suc: 'Nitelikli kasten öldürme; personele saldırı', tck: 'TCK 82, 86', ceza: 'Müebbet', kalan: 'Ömür boyu', ozellik: ['Saldırgan', 'Psikiyatrik Takip'], risk: 88, iyiHal: 22, ruh: 30,
    hikaye: 'Ani öfke patlamaları var. Geçen yıl yemek dağıtımında bir memurun burnunu kırdı. İlaçlarını düzensiz alıyor.' },
  { ad: 'Hüsnü Kaplan', lakap: 'Hüsnü Emmi', yas: 76, grup: 'adli', blok: 'A', suc: 'Kasten öldürme (arazi anlaşmazlığı)', tck: 'TCK 81', ceza: '15 yıl', kalan: '6 yıl', ozellik: ['Yaşlı', 'Kronik Hasta'], risk: 18, iyiHal: 88, saglik: 46, saygi: 55, guven: 10,
    hikaye: 'Köyde bir tarla sınırı yüzünden komşusunu vurdu. Koğuşta herkesin “emmisi”; gençler ona çay taşır. Kalp ve şeker hastası, merdivenleri zor çıkıyor.' },
  { ad: 'Daniel Weber', yas: 38, grup: 'tutuklu', statu: 'Tutuklu', blok: 'B', suc: 'Bilişim yoluyla nitelikli dolandırıcılık (kripto para)', tck: 'TCK 158/1-f', ceza: 'Yargılaması sürüyor', kalan: 'Duruşma: 18 gün sonra', ozellik: ['Yabancı Uyruklu', 'Eğitimli'], dil: 'İngilizce', risk: 30, iyiHal: 64,
    hikaye: 'Yabancı uyruklu bir kripto para şirketinin bölge yöneticisi. Türkçe bilmiyor; kurallar ona okunmadan imzalatılmış kağıtlardan ibaret.' },
  { ad: 'Ferit Ilgaz', yas: 47, grup: 'koruma', blok: 'K', suc: 'Rüşvet; görevi kötüye kullanma (eski polis memuru)', tck: 'TCK 252, 257', ceza: '6 yıl 8 ay', kalan: '3 yıl', ozellik: ['Hedefte', 'Eğitimli'], risk: 28, iyiHal: 80,
    hikaye: 'Eski narkotik polisi. C Blok’ta tanıdığı çok yüz var; onların da onu tanıdığı gibi. Kendi isteğiyle koruma koğuşunda.' }
];

SV.ADLAR = ['Ahmet', 'Mehmet', 'Mustafa', 'Ali', 'Hasan', 'Hüseyin', 'İbrahim', 'İsmail', 'Osman', 'Yusuf', 'Ömer', 'Ramazan', 'Halil', 'Süleyman', 'Mahmut', 'Recep', 'Salih', 'Erkan', 'Volkan', 'Gökhan', 'Barış', 'Onur', 'Hakan', 'Cengiz', 'Erdal', 'Fatih', 'Uğur', 'Sinan', 'Taner', 'Yasin', 'Batuhan', 'Oğuz', 'Engin', 'Caner', 'Kenan', 'Nedim', 'Rıza', 'Tuncay', 'Şükrü', 'Adem'];
SV.SOYADLAR = ['Yılmaz', 'Kaya', 'Demir', 'Çelikkol', 'Yıldırım', 'Öztürk', 'Aydın', 'Özdemir', 'Arslan', 'Kılıç', 'Aslan', 'Çetin', 'Kara', 'Kurtuluş', 'Özkan', 'Şimşek', 'Korkmaz', 'Karaca', 'Erdem', 'Altun', 'Tekeli', 'Gündoğdu', 'Sevim', 'Ekici', 'Uçar', 'Bozdağ', 'Turan', 'Avcı', 'Yalçın', 'Oral', 'Durmaz', 'Özer', 'Karakuş', 'Ünal', 'Ergin'];

SV.SUC_SABLON = {
  adli: [['Kasten öldürme', 'TCK 81', [14, 24]], ['Nitelikli yağma', 'TCK 149', [8, 15]], ['Nitelikli hırsızlık', 'TCK 142', [2, 6]], ['Kasten yaralama', 'TCK 86', [1, 4]], ['Nitelikli dolandırıcılık', 'TCK 158', [3, 9]], ['Uyuşturucu ticareti', 'TCK 188', [10, 16]], ['Taksirle öldürme (trafik)', 'TCK 85', [2, 6]], ['Silahla tehdit', 'TCK 106', [1, 3]]],
  tutuklu: [['Kasten yaralama', 'TCK 86'], ['Yağma', 'TCK 148'], ['Hırsızlık', 'TCK 141'], ['Uyuşturucu ticareti', 'TCK 188'], ['Dolandırıcılık', 'TCK 157'], ['Bilişim sistemine girme', 'TCK 243'], ['Kasten öldürmeye teşebbüs', 'TCK 81, 35']],
  organize: [['Suç örgütüne üyelik', 'TCK 220/2', [4, 9]], ['Örgüt faaliyeti kapsamında uyuşturucu ticareti', 'TCK 188', [12, 20]], ['Tefecilik ve yağma', 'TCK 241, 148', [6, 12]], ['Ruhsatsız silah ticareti', '6136 s. Kanun', [3, 7]]],
  teror: [['Silahlı terör örgütüne üyelik', 'TCK 314/2', [7, 12]], ['Terör örgütü propagandası', '3713 s. TMK md. 7/2', [1, 5]], ['Örgüt adına silah bulundurma', 'TCK 314/3; 6136 s. Kanun', [6, 10]]],
  tehlikeli: [['Nitelikli kasten öldürme', 'TCK 82', ['AM']], ['Kişiyi hürriyetinden yoksun kılma; yaralama', 'TCK 109, 86', [12, 20]]],
  koruma: [['Cinsel saldırı', 'TCK 102', [8, 15]], ['Rüşvet (eski kamu görevlisi)', 'TCK 252', [4, 8]], ['Örgüt üyeliği; etkin pişmanlık', 'TCK 220, 221', [3, 6]]]
};
SV.OZELLIK_HAVUZ = {
  adli: ['Uyumlu', 'Bağımlı', 'Kumarbaz', 'Saldırgan', 'Yalnız', 'Aile Bağı Güçlü', 'Kronik Hasta'],
  tutuklu: ['Kaygılı', 'Aile Bağı Güçlü', 'Saldırgan', 'Uyumlu', 'Bağımlı'],
  organize: ['Sadık Asker', 'Saldırgan', 'Kumarbaz', 'Manipülatif'],
  teror: ['Örgüt Disiplini', 'Eğitimli', 'Radikal', 'Kronik Hasta'],
  tehlikeli: ['Saldırgan', 'Psikiyatrik Takip', 'Firar Geçmişi'],
  koruma: ['Hedefte', 'Yalnız', 'Kaygılı']
};
SV.OZELLIK_ACIK = {
  'Lider': 'Grubunda sözü geçer; onun tutumu tüm bloğu etkiler.',
  'Manipülatif': 'Güven ilişkisini istismar etmeye çalışabilir.',
  'Saldırgan': 'Kavga ve saldırı olaylarına yatkın.',
  'Bağımlı': 'Madde talebi yüksek; kaçak eşya ağının müşterisi.',
  'İntihar Riski': 'Psikososyal servisin yakın takibinde olmalı.',
  'Firar Geçmişi': 'Daha önce firar etmiş. Sevklerde ve aramalarda ek önlem gerekir.',
  'Psikiyatrik Takip': 'İlaç uyumu ve ruh sağlığı takibi gerekir.',
  'Radikal': 'Diğer mahkumları etkileme çabası var.',
  'Hedefte': 'Başka mahkumlarca tehdit ediliyor.',
  'Eğitimli': 'Mevzuatı ve haklarını iyi bilir.',
  'Gizli': 'Davranışları sakin; asıl faaliyeti görünmez.',
  'Sabırlı': 'Planlarını uzun vadede yapar.',
  'Kaygılı': 'Belirsizlik ruh halini hızla bozar.',
  'Aile Bağı Güçlü': 'Görüş ve telefon hakkı onun için çok önemli.',
  'Kumarbaz': 'Borç ve kumar kaynaklı çatışmalara yatkın.',
  'Teknoloji Meraklısı': 'Kaçak telefon ağlarının teknik destekçisi olabilir.',
  'Varlıklı': 'Dışarıdan para akışı var; rüşvet riski.',
  'Uyumlu': 'Kurallara uyar, sorun çıkarmaz.',
  'Yalnız': 'Ziyaretçisi yok, sosyal desteği zayıf.',
  'Kronik Hasta': 'Düzenli tedavi ve sevk ihtiyacı var.',
  'Geleneksel': 'Koğuş “adabına” önem verir.',
  'Sakin': 'Öfkesini belli etmez.',
  'Lojistikçi': 'Eşya ve para akışını organize eder.',
  'Sadık Asker': 'Liderinin emrini sorgulamaz.',
  'Örgüt Disiplini': 'Örgütün kararlarına göre hareket eder.'
};

/* Vardiya ekibi */
SV.PERSONEL = [
  { ad: 'Yasin Koç', deneyim: 12, ozellik: 'Tecrübeli', gorev: 'E' },
  { ad: 'Erdal Polat', deneyim: 8, ozellik: 'Sert', gorev: 'C' },
  { ad: 'Gökhan Uysal', deneyim: 2, ozellik: 'Acemi', gorev: 'B' },
  { ad: 'Barış Tekin', deneyim: 5, ozellik: 'İletişimi Güçlü', gorev: 'A' },
  { ad: 'Sinan Duman', deneyim: 15, ozellik: 'Tecrübeli', gorev: 'E' },
  { ad: 'Furkan Ekinci', deneyim: 1, ozellik: 'Acemi', gorev: 'K' },
  { ad: 'Levent Sarı', deneyim: 9, ozellik: 'Kuralcı', gorev: 'D' },
  { ad: 'Onur Akbulut', deneyim: 4, ozellik: 'Hırslı', gorev: 'A' },
  { ad: 'Cengiz Toprak', deneyim: 21, ozellik: 'Yorgun Kurt', gorev: 'kontrol' },
  { ad: 'Tolga Güneş', deneyim: 6, ozellik: 'Sakin', gorev: 'revir' },
  { ad: 'Zeynep Aksu', deneyim: 7, ozellik: 'Dikkatli', gorev: 'giris', kadin: true },
  { ad: 'Hatice Bulut', deneyim: 10, ozellik: 'Dikkatli', gorev: 'gorus', kadin: true }
];
SV.AMIRLER = {
  basmemur: { ad: 'Kemal Doğan', unvan: 'İnfaz ve Koruma Başmemuru', tip: 'kural', tarz: 'Kuralcı: önce tutanak, sonra müdahale.' },
  idare: { ad: 'Orhan Bilgin', unvan: 'İdare Memuru', tip: 'kural', tarz: 'Titiz: her şeyi yazılı ister.' },
  ikinci: { ad: 'Selma Karataş', unvan: 'Kurum 2. Müdürü', tip: 'uzlas', tarz: 'Uzlaşmacı: önce diyalog ve iyileştirme.' },
  mudur: { ad: 'Hüseyin Aydemir', unvan: 'Kurum Müdürü', tip: 'sert', tarz: 'Sert: güvenlik her şeyden önce gelir.' }
};
SV.UZMANLAR = [
  { ad: 'Elif Sezer', unvan: 'Psikolog' }, { ad: 'Burak Tunç', unvan: 'Sosyal Çalışmacı' },
  { ad: 'Ayşe Kaya', unvan: 'Öğretmen' }, { ad: 'Dr. Nihat Arslan', unvan: 'Kurum Tabibi' },
  { ad: 'Nuri Çelik', unvan: 'Gece Vardiyası Başmemuru' }
];

/* ---------- KURUM ARAÇLARI ---------- */
SV.DONANIM = [
  { id: 'cctv', ad: 'Kamera Kayıt Sistemi', bedel: 250000, acik: 'Ortak alanlar ve koridorlar kayıt altında. İstihbarat her gün +3, Güvenlik artar; disiplin ve krizlerde kamera delili.' },
  { id: 'xray', ad: 'X-Ray ve Kapı Tipi Dedektör', bedel: 180000, acik: 'Görüş ve kabulde kaçak eşya girişi %40 azalır.' },
  { id: 'tarayici', ad: 'Tüm Vücut Tarayıcı', bedel: 380000, acik: 'Kaçak girişi ek %30 azalır; detaylı üst araması ihtiyacı düşer, Hukuka Uygunluk artar.' },
  { id: 'jammer', ad: 'Sinyal Kesici (Jammer)', bedel: 300000, acik: 'Kaçak telefonlar işlevsizleşir; rüşvet ağı ve kodlu haberleşme yavaşlar. C ve D Blok’ta bir süre tepki olur.' },
  { id: 'atolye', ad: 'İş Yurdu Genişletmesi', bedel: 220000, acik: 'Günlük +9.000 ₺ gelir, Islah artar; çalışan hükümlülerin iyi hali yükselir.' },
  { id: 'kutuphane', ad: 'Kütüphane ve Eğitim Salonu', bedel: 90000, acik: 'Islah artar; gerilim her gün biraz düşer.' },
  { id: 'spor', ad: 'Kapalı Spor Salonu', bedel: 120000, acik: 'Tüm bloklarda gerilim her gün düşer.' },
  { id: 'revir', ad: 'Revir Donanımı ve Ambulans', bedel: 150000, acik: 'Sağlık olaylarında başarı şansı artar; salgın riski düşer.' }
];

SV.PROGRAMLAR = [
  { id: 'samba', ad: 'SAMBA: Sigara, Alkol ve Madde Bağımlılığı Tedavi Programı', kisa: 'SAMBA', sure: 10, bedel: 40000, bloklar: ['A', 'B', 'C'], ef: 'Madde talebi ve kaçak akışı düşer; bağımlı mahkumların sağlığı ve iyi hali artar.' },
  { id: 'ofke', ad: 'Öfke Kontrolü Programı', kisa: 'Öfke Kontrolü', sure: 8, bedel: 25000, bloklar: ['A', 'B', 'C', 'E'], ef: 'Blok gerilimi her gün düşer; kavga riski azalır.' },
  { id: 'egitim', ad: 'Okuma-Yazma ve Açık Öğretim Desteği', kisa: 'Açık Öğretim', sure: 12, bedel: 20000, bloklar: ['A', 'B', 'D', 'K'], ef: 'Islah ve iyi hal puanları yükselir.' },
  { id: 'meslek', ad: 'Mesleki Eğitim Kursu (Halk Eğitim / İŞKUR)', kisa: 'Meslek Kursu', sure: 14, bedel: 60000, bloklar: ['A', 'C', 'K'], ef: 'Tahliye sonrası istihdam hazırlığı; Islah büyük artış.' },
  { id: 'manevi', ad: 'Manevi Danışmanlık ve Rehberlik', kisa: 'Manevi Rehberlik', sure: 10, bedel: 15000, bloklar: ['A', 'D'], ef: 'Radikalleştirme faaliyetini zayıflatır; gerilimi düşürür.' },
  { id: 'aile', ad: 'Aile ve Sosyal İlişkiler Programı', kisa: 'Aile İlişkileri', sure: 7, bedel: 18000, bloklar: ['A', 'B', 'C', 'D', 'E', 'K'], ef: 'Ruh hali ve iyi hal artar; görüş günlerinde gerilim azalır.' }
];

SV.POLITIKALAR = {
  arama: { ad: 'Arama Sıklığı', acik: 'Rutin oda ve üst aramalarının yoğunluğu.', sec: [
    { id: 'gevsek', ad: 'Gevşek', not: 'Kaçak girişi %40 artar; gerilim azalır.' },
    { id: 'rutin', ad: 'Rutin', not: 'Olağan düzen.' },
    { id: 'siki', ad: 'Sıkı', not: 'Kaçak girişi %30 azalır; gerilim ve personel yorgunluğu artar.' },
    { id: 'cokSiki', ad: 'Çok Sıkı', not: 'Kaçak girişi %55 azalır; gerilim, yorgunluk ve hak ihlali şikayetleri artar.' }] },
  sohbet: { ad: 'Sohbet Hakkı', acik: 'Ortak alanlarda birlikte vakit geçirme hakkı (Bakanlığın 45/1 sayılı Genelgesi).', sec: [
    { id: 'kapali', ad: 'Kapalı', not: 'Gerilim ve açlık grevi riski artar.' },
    { id: '5', ad: 'Haftada 5 saat', not: 'Dengeli uygulama.' },
    { id: '10', ad: 'Haftada 10 saat', not: 'Gerilim düşer, Islah artar; örgütsel temas fırsatı da artar.' }] },
  etkinlik: { ad: 'Spor ve Kültür Etkinlikleri', acik: 'Turnuva, koro, tiyatro, satranç.', sec: [
    { id: 'az', ad: 'Asgari', not: 'Bütçe dostu; gerilim yükselir.' },
    { id: 'normal', ad: 'Normal', not: 'Günlük 1.500 ₺.' },
    { id: 'yogun', ad: 'Yoğun', not: 'Günlük 4.000 ₺; gerilim belirgin düşer.' }] },
  kantin: { ad: 'Kantin Fiyatları', acik: 'Kantin ürün fiyat politikası.', sec: [
    { id: 'ucuz', ad: 'Sübvansiyonlu', not: 'Günlük −3.000 ₺; gerilim düşer.' },
    { id: 'standart', ad: 'Standart', not: 'Dengeli.' },
    { id: 'yuksek', ad: 'Yüksek kâr', not: 'Günlük +2.500 ₺; gerilim ve şikayet artar.' }] },
  havalandirma: { ad: 'Havalandırma Düzeni', acik: 'Ortak alan kullanım saatleri.', sec: [
    { id: 'ortak', ad: 'Blok ortak saat', not: 'Standart; rakip gruplar karşılaşır.' },
    { id: 'ayri', ad: 'Gruplara ayrı saat', not: 'Çete hesaplaşması yavaşlar; personel yükü artar.' }] },
  telefon: { ad: 'Telefon Hakkı', acik: 'Kurum telefonundan görüşme düzeni.', sec: [
    { id: 'standart', ad: 'Standart', not: 'Yönetmelikteki olağan süre.' },
    { id: 'odul', ad: 'İyi hale bağlı ek görüşme', not: 'Islah artar, kaçak telefon talebi azalır.' }] }
};

/* ---------- ARAMADA ELE GEÇEN EŞYA ---------- */
SV.ESYA = {
  telefon: { ad: 'cep telefonu', birim: 'adet', a: { organize: 5, adli: 3, tutuklu: 3, teror: 2, tehlikeli: 1, koruma: 1 } },
  sim: { ad: 'SIM kart', birim: 'adet', a: { organize: 3, adli: 2, tutuklu: 2, teror: 1 } },
  madde: { ad: 'sentetik kannabinoid', birim: 'paket', a: { adli: 5, tutuklu: 4, organize: 4, tehlikeli: 1 } },
  hap: { ad: 'reçetesiz uyarıcı hap', birim: 'adet', a: { adli: 2, tutuklu: 2, organize: 2 } },
  sis: { ad: 'kesici alet (şiş)', birim: 'adet', a: { adli: 3, tutuklu: 2, organize: 3, tehlikeli: 4 } },
  para: { ad: 'kaçak nakit', birim: '₺', a: { organize: 4, adli: 2, tutuklu: 1 } },
  yayin: { ad: 'örgütsel yayın ve talimat notu', birim: 'adet', a: { teror: 6 } },
  ip: { ad: 'çarşaftan örülmüş halat', birim: 'adet', a: { tehlikeli: 3 } },
  testere: { ad: 'testere ağzı', birim: 'adet', a: { tehlikeli: 2, organize: 1 } },
  alkol: { ad: 'kaçak üretim alkol', birim: 'litre', a: { adli: 2, tutuklu: 1 } }
};

/* ---------- DİLEKÇELER ---------- */
SV.DILEKCE = [
  { tur: 'avukat', bas: 'Avukat görüşü', metin: 'Avukatımla acilen görüşmem gerekiyor, dosyamda süre işliyor.', dogru: 'kabul', not: 'Avukatla görüşme hakkı engellenemez (5275 s. K. md. 59). Kısıtlama ancak kanunda sayılan hallerde ve hakim kararıyla mümkündür.' },
  { tur: 'telefon', bas: 'Cep telefonu', metin: 'Kendi cep telefonumu kullanmak istiyorum, ailemi arayacağım.', dogru: 'ret', not: 'Kurumda cep telefonu bulundurmak yasaktır. Haberleşme hakkı kurum telefonuyla kullandırılır.' },
  { tur: 'kitap', bas: 'Kitap teslimi', metin: 'Ailemin kargoyla gönderdiği üç romanın bana verilmesini istiyorum.', dogru: 'kabul', not: 'Yasaklı olmayan kitaplar Yayın Komisyonu denetiminden geçirilerek verilir.' },
  { tur: 'yayin', bas: 'Örgüt yayını', metin: 'Örgütümüzün dergisinin son sayısının tarafıma verilmesini talep ediyorum.', dogru: 'ret', grup: 'teror', not: 'Örgüt propagandası içeren yayınlar sakıncalı bulunur. Ret kararı gerekçeli olmalı, infaz hakimliğine başvuru yolu gösterilmelidir.' },
  { tur: 'nakil', bas: 'Aileye yakın kuruma nakil', metin: 'Ailem 900 km uzakta yaşıyor, onlara yakın bir kuruma nakil istiyorum.', dogru: 'ust', not: 'Nakil talepleri kurum görüşüyle CTE’ye iletilir; aile bağlarının korunması gözetilir.' },
  { tur: 'saglik', bas: 'Diş tedavisi', metin: 'Dişim haftalardır ağrıyor, diş hekimine çıkarılmak istiyorum.', dogru: 'kabul', not: 'Sağlık hakkı ertelenemez; kurum tabibi muayenesi ve gerekirse hastane sevki yapılır.' },
  { tur: 'is', bas: 'Atölyede çalışma', metin: 'İş yurdunda çalışmak, ailemin geçimine katkıda bulunmak istiyorum.', dogru: 'kabul', not: 'Hükümlülerin çalıştırılması iyileştirmenin parçasıdır; iyi hal değerlendirmesine yansır.' },
  { tur: 'oda', bas: 'Tehdit ve oda değişikliği', metin: 'Odamdakiler borç yüzünden beni tehdit ediyor. Başka odaya alınmak istiyorum.', dogru: 'kabul', not: 'Can güvenliği iddiası derhal değerlendirilir; gerekirse koruma tedbiri alınır.' },
  { tur: 'dini', bas: 'Dini kitap', metin: 'Kutsal kitabımın ve dua kitabımın verilmesini istiyorum.', dogru: 'kabul', not: 'Din ve vicdan özgürlüğü kapsamında dini yayınlar verilir.' },
  { tur: 'kantin', bas: 'Diyabetik ürün', metin: 'Şeker hastasıyım; kantinde şekersiz ürün bulunmasını istiyorum.', dogru: 'kabul', not: 'Sağlık durumuna uygun beslenme ve kantin ürünü sağlanmalıdır.' },
  { tur: 'ekgorus', bas: 'Ek görüş', metin: 'Annem ağır hasta, bu hafta ek bir görüş yapmak istiyorum.', dogru: 'ust', not: 'Ek görüş takdiri kurum müdürlüğündedir; insani durumlar gözetilir.' },
  { tur: 'nikah', bas: 'Resmi nikah', metin: 'Nişanlımla kurumda resmi nikah kıymak istiyorum.', dogru: 'kabul', not: 'Evlenme işlemleri belediye ile koordinasyonla kurumda yapılabilir.' },
  { tur: 'mektup', bas: 'Verilmeyen mektup', metin: 'Bana gelen mektup neden verilmedi? Gerekçeli karar istiyorum.', dogru: 'kabul', not: 'Sakıncalı bulunan mektuplar için gerekçeli karar tebliğ edilir; infaz hakimliğine başvuru yolu açıktır (5275 s. K. md. 68).' },
  { tur: 'basin', bas: 'Gazeteciyle röportaj', metin: 'Davam hakkında bir gazeteciyle röportaj yapmak istiyorum.', dogru: 'ust', not: 'Basın görüşmeleri Bakanlık ve CTE iznine tabidir.' },
  { tur: 'televizyon', bas: 'Odaya televizyon', metin: 'Kendi param ile odamıza televizyon almak istiyoruz.', dogru: 'kabul', not: 'Kurum kantininden ve belirlenen standartlarda cihaz alınabilir.' },
  { tur: 'sigara', bas: 'Ortak alanda sigara', metin: 'Kapalı ortak alanda sigara içilmesine izin verilmesini istiyorum.', dogru: 'ret', not: 'Kapalı alanlarda tütün kullanımı yasaktır (4207 s. Kanun).' }
];

/* ---------- DİSİPLİN ---------- */
SV.DISIPLIN_EYLEM = {
  saygisizlik: { ad: 'Personele saygısız söz ve davranış', agirlik: 1 },
  sayim: { ad: 'Sayıma çıkmamak, sayımı zorlaştırmak', agirlik: 2 },
  kumar: { ad: 'Kumar oynamak', agirlik: 2, tema: 'etkinlik' },
  gorus: { ad: 'Görüşte yasak eşya alışverişine teşebbüs', agirlik: 3, tema: 'ziyaret' },
  haberlesme: { ad: 'İzinsiz ve kodlu haberleşme', agirlik: 3, tema: 'haberlesme' },
  kavga: { ad: 'Kavga etmek, yaralamaya sebebiyet vermek', agirlik: 4 },
  yasak: { ad: 'Yasak eşya (telefon, uyuşturucu, kesici alet) bulundurmak', agirlik: 4 },
  firar: { ad: 'Firara teşebbüs', agirlik: 5 },
  saldiri: { ad: 'Personele fiili saldırı', agirlik: 5 },
  isyan: { ad: 'İsyana teşvik ve katılma', agirlik: 5 }
};
SV.DISIPLIN_CEZA = [
  { id: 'kinama', ad: 'Kınama', siddet: 1, sure: null },
  { id: 'etkinlik', ad: 'Bazı etkinliklere katılmaktan alıkoyma', siddet: 2, sure: [1, 3], birim: 'ay' },
  { id: 'haberlesme', ad: 'Haberleşme ve iletişim araçlarından yoksun bırakma', siddet: 3, sure: [1, 3], birim: 'ay' },
  { id: 'ziyaret', ad: 'Ziyaretçi kabulünden yoksun bırakma', siddet: 3, sure: [1, 3], birim: 'ay' },
  { id: 'hucre', ad: 'Hücreye koyma', siddet: 4.5, sure: [1, 20], birim: 'gün' }
];

/* ---------- ADLİ BİLİŞİM: DELİL ZİNCİRİ ---------- */
SV.ADLI_ADIMLAR = [
  { id: 'tutanak', ad: 'Olay yerini fotoğrafla, el koyma tutanağını düzenle', sira: 1 },
  { id: 'faraday', ad: 'Cihazı kapatmadan Faraday torbasına al (uzaktan silmeye karşı)', sira: 2 },
  { id: 'muhur', ad: 'Cihaz ve SIM kartı ayrı ayrı mühürle, delil poşetine koy', sira: 3 },
  { id: 'basavci', ad: 'Cumhuriyet Başsavcılığına bildir, CMK 134 kapsamında karar talep et', sira: 4 },
  { id: 'imaj', ad: 'Uzman, yazma koruyucu (write-blocker) ile birebir imaj alsın', sira: 5 },
  { id: 'hash', ad: 'İmajın SHA-256 özet değerini hesapla, tutanağa geçir', sira: 6 },
  { id: 'inceleme', ad: 'İncelemeyi yalnızca imaj kopyası üzerinde yap', sira: 7 },
  { id: 'rapor', ad: 'Bilirkişi raporunu ve delil zinciri formunu tamamla', sira: 8 },
  { id: 'ac', ad: 'Telefonu hemen açıp mesajları oku, ekran görüntüsü al', sira: 0, hata: 'Orijinal cihaz üzerinde işlem yapmak veriyi değiştirir; delilin bütünlüğü tartışmalı hale gelir.' },
  { id: 'sarj', ad: 'Şarjı bitmesin diye mahkumun kendi şarj aletine tak', sira: 0, hata: 'Şüpheli donanım cihazla etkileşir; zincir kırılır ve yeni veri yazılabilir.' },
  { id: 'sim', ad: 'SIM kartı çıkarıp kurumdaki başka telefonda dene', sira: 0, hata: 'SIM kartın başka cihazda kullanılması iz bırakır, kayıtları değiştirir.' },
  { id: 'atla', ad: 'Zaman kazanmak için hash hesaplamayı atla', sira: 0, hata: 'Hash değeri olmadan imajın orijinalle aynı olduğu ispatlanamaz.' }
];

/* ---------- MEVZUAT REHBERİ ---------- */
SV.MEVZUAT = [
  { b: '5275 sayılı Ceza ve Güvenlik Tedbirlerinin İnfazı Hakkında Kanun', m: 'İnfaz hukukunun temel kanunu. Kurum türleri, hükümlü hakları, disiplin cezaları, haberleşme, ziyaret, koşullu salıverilme ve denetimli serbestlik burada düzenlenir.' },
  { b: 'Ceza İnfaz Kurumlarının Yönetimi ile Ceza ve Güvenlik Tedbirlerinin İnfazı Hakkında Yönetmelik (2020)', m: 'Kanunun uygulamasını ayrıntılandırır: kabul, sayım, arama, görüş, kantin, sevk ve kurum içi işleyiş.' },
  { b: 'Kurum türleri', m: 'Açık, kapalı, yüksek güvenlikli kapalı kurumlar ve çocuk eğitimevleri. T, F, L, R, S tipi gibi adlandırmalar mimari ve kapasite modelini anlatır. Bu oyundaki kurum kurgusal bir T tipi kapalı kurumdur.' },
  { b: 'Personel ve hiyerarşi', m: 'Kurumun yönetim ve denetimi Cumhuriyet Başsavcılığının gözetimindedir. Kurum içinde sıralama: Kurum Müdürü, Kurum 2. Müdürü, İdare Memuru, İnfaz ve Koruma Başmemuru, İnfaz ve Koruma Memuru. Dış güvenlik jandarmadadır.' },
  { b: 'Gözlem ve sınıflandırma, RİD', m: 'Hükümlüler suç türü, risk ve ihtiyaçlarına göre sınıflandırılır. Risk ve İhtiyaç Değerlendirmesi (RİD) yerleştirme ve iyileştirme programlarını belirler. Tutuklular hükümlülerden ayrı tutulur.' },
  { b: 'Disiplin cezaları (5275 s. K. md. 37 vd.)', m: 'Kınama, bazı etkinliklere katılmaktan alıkoyma, haberleşme ve iletişim araçlarından yoksun bırakma, ziyaretçi kabulünden yoksun bırakma, hücreye koyma. Eylem tutanakla tespit edilir; savunma alınmadan ceza verilemez; karara karşı infaz hakimliğine başvurulabilir. Oyundaki süre ve eşleştirmeler sadeleştirilmiştir.' },
  { b: '4675 sayılı İnfaz Hâkimliği Kanunu', m: 'Hükümlü ve tutukluların idarenin işlem ve faaliyetlerine karşı şikayetlerini inceleyen yargı mercii.' },
  { b: '4681 sayılı İzleme Kurulları Kanunu', m: 'Kurumların insan hakları, yaşam koşulları ve iyileştirme faaliyetleri açısından bağımsız gözetimini yapan kurullar.' },
  { b: '4769 sayılı Personel Eğitim Merkezleri Kanunu', m: 'İnfaz kurumu personelinin aday ve hizmet içi eğitimlerini düzenler.' },
  { b: 'Avukat görüşü (5275 s. K. md. 59)', m: 'Avukatla görüşme hakkı kural olarak sınırlanamaz. Terör ve örgüt suçlarında örgütsel iletişime aracılık edildiğine dair bilgi varsa, Cumhuriyet savcısının talebi ve infaz hakiminin kararıyla görevli bulundurma, belge inceleme gibi tedbirler uygulanabilir.' },
  { b: 'Haberleşme denetimi (5275 s. K. md. 68)', m: 'Mektuplar mektup okuma komisyonunca denetlenir. Kurum güvenliğini tehlikeye düşüren veya örgütsel haberleşme içeren mektuplar verilmez ve gönderilmez; karar gerekçeli olarak bildirilir.' },
  { b: 'Mazeret izni (5275 s. K. md. 95)', m: 'Yakın akrabanın ölümü veya ağır hastalığı gibi hallerde, koşulları varsa hükümlüye kısa süreli izin verilebilir. Güvenlik riskine göre gözetim altında kullandırılabilir.' },
  { b: 'Koşullu salıverilme ve denetimli serbestlik', m: 'Koşullu salıverilme 5275 s. K. md. 107, denetimli serbestlik md. 105/A’da düzenlenir. İnfaz hesaplamasındaki hata hukuka aykırı tutulma sonucunu doğurur (AY md. 19, AİHS md. 5).' },
  { b: 'TCK 297: Kuruma yasak eşya sokmak', m: 'Kuruma silah, uyuşturucu, haberleşme cihazı gibi yasak eşya sokmak veya bulundurmak suçtur. Kamu görevlisi tarafından işlenirse ceza artırılır.' },
  { b: 'TCK 252 ve 257: Rüşvet, görevi kötüye kullanma', m: 'Personele rüşvet teklifi ve kabulü suçtur. Personel hakkında ayrıca 657 sayılı Devlet Memurları Kanunu uyarınca disiplin süreci işler.' },
  { b: 'TCK 94 ve 256: İşkence, zor kullanmanın sınırı', m: 'Zor kullanma yetkisi orantılı olmalıdır. Sınırın aşılması ve kötü muamele ağır yaptırım gerektirir; kamera kaydı ve darp raporu belirleyicidir.' },
  { b: 'CMK 134 ve delil zinciri', m: 'Bilgisayar ve kütüklerde arama, kopyalama ve el koyma hakim kararı (gecikmesinde sakınca varsa savcı kararı) ile yapılır. Orijinal cihaz değiştirilmeden imaj alınır, hash değeri tutanağa geçirilir, inceleme kopya üzerinde yapılır.' },
  { b: 'AY md. 38/6 ve CMK 217/2: Hukuka aykırı delil', m: 'Kanuna aykırı yoldan elde edilen bulgular delil olarak kabul edilemez. Delil zincirindeki usul hatası en güçlü bulguyu bile kullanılamaz kılabilir.' },
  { b: 'Malta Bildirgesi (Dünya Tabipler Birliği)', m: 'Açlık grevcilerine yönelik hekim etiği: kişinin özerkliğine saygı, bilgilendirme, gönüllülük. Zorla besleme insan onuruyla bağdaşmaz; AİHM de Nevmerzhitsky/Ukrayna kararında zorla beslemeyi kötü muamele saydı.' },
  { b: 'SEGBİS ve UYAP', m: 'Ses ve Görüntü Bilişim Sistemi ile duruşmalara kurumdan katılım sağlanır. UYAP infaz modülü kabul, tahliye ve infaz hesaplamalarının kaydıdır.' },
  { b: 'Sohbet hakkı (45/1 Genelgesi)', m: 'Hükümlülerin iyileştirme amaçlı olarak belirli saatlerde ortak alanda bir araya gelmesi. Oyunda haftalık süre politika olarak yönetilir.' },
  { b: 'TCK 292–294: Firar', m: 'Hükümlü veya tutuklunun kaçması ve kaçmaya imkan sağlama suçları. Muhafaza görevini ihmal eden personel hakkında da soruşturma açılır.' }
];

SV.NASIL = [
  ['Amaç', 'Seçtiğiniz rütbede 14 günlük görev dönemini başarıyla tamamlayın. Dönem sonu hedeflerinizi tutturur, sicilinizi koruyursanız bir üst rütbeye terfi edersiniz. Zirve: Kurum Müdürlüğü dönemini tamamlamak.'],
  ['Bir gün', 'Sabah sayımıyla başlar. Gün boyunca Eylem Puanı (EP) harcayarak görev yaparsınız; araya olaylar girer. EP bitince ya da hazır olduğunuzda Akşam Sayımı ile günü kapatırsınız. Gece simülasyonu işler, vukuat raporu gelir.'],
  ['Göstergeler', 'Güvenlik, Düzen, Personel Morali, Hukuka Uygunluk ve Islah kurumun sağlığını gösterir. Gerilim blok bazındadır ve yüksekse kavga, isyan ve kriz riski artar. Sicil sizin kişisel karnenizdir: 5’in altına düşerse görevden uzaklaştırılırsınız.'],
  ['Yetki', 'Her rütbenin yetkisi farklıdır. Kilitli seçenekler için “Amire bildir” yolunu kullanabilirsiniz: amirinizin karakterine göre karar verilir, siz doğru kanalı kullandığınız için küçük sicil puanı alırsınız.'],
  ['İlişkiler', 'Her mahkumun size karşı Güven ve Saygı değeri vardır. Güven bilgi getirir, saygı itaat. Yalnız güven manipülasyona, yalnız saygı korkuya döner. Adil ve kararlı olmak en iyi sonucu verir.'],
  ['Tehdit Panosu', 'Kurumda gizli planlar ilerler: firar, çete hesaplaşması, açlık grevi, rüşvet ağı, radikalleştirme, kodlu haberleşme. Blok istihbaratı arttıkça panoda görünür hale gelirler. Arama, yerleştirme, nakil, politika ve programlarla ilerlemelerini kırın.'],
  ['Mini oyunlar', 'Disiplin Kurulu (usul ve orantılılık), Dilekçe Masası (doğru hukuki cevap), Adli Bilişim (delil zinciri sıralaması) ve kriz masaları. Doğru usul Hukuka Uygunluğu ve sicili yükseltir.'],
  ['İpuçları', 'Görüş günleri kaçak eşyanın kapısıdır. Yorgun personel hata yapar. Arama kaçağı düşürür ama gerilimi artırır. İstihbarat olmadan tehditleri göremezsiniz. Her haftanın sonunda bir denetim vardır.']
];

/* ---------- RÜTBE HEDEFLERİ ---------- */
SV.HEDEFLER = {
  memur: [
    { ad: 'Bloğunuzun gerilimi 50’nin altında olsun', d: function (S) { var b = S.bloklar[S.oyuncu.blok]; return { ok: b.ger < 50, deger: Math.round(b.ger) + ' / 50' }; } },
    { ad: 'En az 3 mahkumla güven ilişkisi kurun (Güven ≥ 40)', d: function (S) { var n = S.mahkumlar.filter(function (m) { return m.aktif && m.guven >= 40; }).length; return { ok: n >= 3, deger: n + ' / 3' }; } },
    { ad: 'Dönem içinde en az 3 kez kaçak eşya ele geçirin', d: function (S) { return { ok: S.donem.yakalama >= 3, deger: S.donem.yakalama + ' / 3' }; } }
  ],
  basmemur: [
    { ad: 'Güvenlik göstergesi 60 ve üzeri olsun', d: function (S) { return { ok: S.k.guv >= 60, deger: Math.round(S.k.guv) + ' / 60' }; } },
    { ad: 'Personel morali 55 ve üzeri olsun', d: function (S) { return { ok: S.k.pm >= 55, deger: Math.round(S.k.pm) + ' / 55' }; } },
    { ad: 'Dönem boyunca firar ve isyan yaşanmasın', d: function (S) { var n = S.donem.firar + (S.donem.isyan || 0); return { ok: n === 0, deger: n + ' olay' }; } }
  ],
  idare: [
    { ad: 'Bekleyen dilekçe sayısı 4 veya altında olsun', d: function (S) { return { ok: S.dilekceler.length <= 4, deger: S.dilekceler.length + ' bekleyen' }; } },
    { ad: 'Hukuka Uygunluk 65 ve üzeri olsun', d: function (S) { return { ok: S.k.hukuk >= 65, deger: Math.round(S.k.hukuk) + ' / 65' }; } },
    { ad: 'En az 4 disiplin dosyasını usulüne uygun sonuçlandırın', d: function (S) { return { ok: S.donem.disiplinUsul >= 4, deger: S.donem.disiplinUsul + ' / 4' }; } }
  ],
  ikinci: [
    { ad: 'Islah göstergesi 55 ve üzeri olsun', d: function (S) { return { ok: S.k.islah >= 55, deger: Math.round(S.k.islah) + ' / 55' }; } },
    { ad: 'Ortalama blok gerilimi 50 veya altında olsun', d: function (S) { var o = SV.ortGer(); return { ok: o <= 50, deger: Math.round(o) + ' / 50' }; } },
    { ad: 'En az 2 iyileştirme programını tamamlayın', d: function (S) { return { ok: S.donem.programTamam >= 2, deger: S.donem.programTamam + ' / 2' }; } }
  ],
  mudur: [
    { ad: 'Bütçeyi açık vermeden yönetin', d: function (S) { return { ok: S.k.butce >= 0, deger: SV.para(S.k.butce) }; } },
    { ad: 'Güvenlik, Düzen, Moral, Hukuk ve Islah 50 ve üzeri olsun', d: function (S) { var ks = ['guv', 'duz', 'pm', 'hukuk', 'islah']; var mn = Math.min.apply(null, ks.map(function (k) { return S.k[k]; })); return { ok: mn >= 50, deger: 'en düşük ' + Math.round(mn) }; } },
    { ad: 'Son denetimden en az “İyi” not alın (70+)', d: function (S) { var d = S.denetimler[S.denetimler.length - 1]; return { ok: !!d && d.puan >= 70, deger: d ? Math.round(d.puan) + ' puan' : 'henüz yok' }; } }
  ]
};

SV.DENETIM_TUR = ['Cumhuriyet Başsavcılığı Denetimi', 'İzleme Kurulu Ziyareti (4681 s. K.)', 'Adalet Müfettişi Teftişi', 'CTE Güvenlik Denetimi'];

})();
