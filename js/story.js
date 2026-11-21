// Telsiz konuşmaları ve ipuçları
export const RADIO = {
  start:
    'Akın, Buse kuzey sırtında 3.750 metrede mahsur. Bileği burkulmuş, telsizinin pili azalıyor. Fırtına yaklaşıyor; acele et ama dikkatli ol.',
  startReply: 'Anlaşıldı Merkez. Krampon, kazma, iki termos, iki fişek tamam. Yola çıkıyorum.',
  zone: [
    '',
    'Kayalık yamaçtasın. Bu bölgede ayı inleri var. Uyuyan ayının yanından parmağını az kaydırarak, yavaş yürüyerek geç.',
    'Çığ koridoruna girdin. Gürültü duyarsan kırmızı alandan çık ya da büyük bir kayanın alt tarafına sığın.',
    'Buzul sırtı. Tipi başlıyor, ısı kaybın artacak. Yarıklara ve buza dikkat; krampon burada hayat kurtarır.',
  ],
  camp: [
    'Kamp 1’e ulaştın. Ateşin başında ısınabilirsin ama Buse’nin zamanı daralıyor.',
    'Kamp 2. İkmal sandığında eksik ekipmanın varsa yenisi var.',
    'Kamp 3. Buradan sonrası tipi. Isını doldurmadan çıkma.',
    'Son kamp! Buse’ye çok az kaldı. Dayan Akın.',
  ],
  buse: [
    { at: 85, text: 'Akın... beni duyuyor musun? Bileğim kötü, yerimden kalkamıyorum.' },
    { at: 65, text: 'Termosum bitti. Rüzgâr çadırı yırttı, çok üşüyorum...' },
    { at: 45, text: 'Parmaklarımı hissetmiyorum. Ellerimi koltuk altımda tutuyorum.' },
    { at: 25, text: 'Gözlerim kapanıyor Akın... Uyumamaya çalışıyorum.' },
    { at: 10, text: '...Akın... acele et...' },
  ],
  tipSnow: 'Derin kardasın. Durursan saplanırsın; mavi halka dolmadan çık.',
  tipStuck: 'Saplandım! Hızlı hızlı dokunup kendimi çekmeliyim.',
  tipStuckKazma: 'Saplandım! Kazmayı saplayıp çekeyim; hızlı dokun.',
  tipWolf: 'Kurt sürüsü! Saldırmadan önce çömelirler; o an yana kaç. Fişek onları dağıtır.',
  tipBear: 'Önünde uyuyan bir ayı var. Turuncu çemberin içine girme ya da çok yavaş geç.',
  tipBearAwake:
    'Ayı uyandı! Kırmızı hücum çizgisinden yana çekil; kayaya çarparsa sersemler. Azık atarsan peşini bırakır.',
  tipAvalanche: 'ÇIĞ! Kırmızı alandan çık ya da yeşil işaretli kaya gölgesine gir!',
  tipStorm: 'Tipi başladı. Rüzgâr seni yana savurur, çantandan bir şey kapabilir. Termosu idareli kullan.',
  tipIceNoKrampon: 'Kramponum yok, buzda kayıyorum! Buz alanlarından uzak durmalıyım.',
  tipHungry: 'Midem kazınıyor. Bir şeyler yemezsem gücüm tükenecek.',
  tipCold: 'Titremeye başladım. Bir termos çay iyi gelir ya da bir ateş bulmalıyım.',
  tipFreeze: 'Parmak uçlarım donuyor! Hemen ısınmazsam yaralanacağım.',
  tipLowHp: 'Durumum kötü. İlk yardım çantasını kullanmalıyım.',
  tipScatter: 'Çantandan malzeme saçıldı! Etrafa düşenleri topla.',
  lostKrampon: 'Kramponumu kaybettim! Buzda kayacağım. İkmal sandığında yenisi olabilir.',
  lostKazma: 'Kazmam gitti! Saplanırsam çıkmak zorlaşacak.',
  continue: 'Akın, kampta toparlandın. Buse için zaman daralıyor, hemen çık.',
  win: {
    buse: 'Akın! Geldin... Gerçekten geldin.',
    akin: 'Buradayım Buse. Isıl battaniye, sıcak çay... Seni buradan çıkaracağız.',
    merkezFlare: 'Fişeği gördük! Helikopter iniş yapıyor.',
    merkezRadio: 'Konumunuzu aldık. Helikopter yolda!',
  },
};

export const DEATHS = {
  cold: ['Akın dondu', 'Vücut ısısı tehlikeli seviyeye düştü. Termos çayı ve kamp ateşlerini daha sık kullan.'],
  hunger: ['Akın bitkin düştü', 'Açlık vücudunu tüketti. Azığını tokluk çubuğu kızarmadan ye.'],
  wolf: ['Kurtlar galip geldi', 'Kurt saldırmadan önce çömelir; o an yana kaç ya da fişek yak.'],
  bear: ['Ayı saldırısı', 'Hücum çizgisinden yana çekil, kayaya çarpmasını sağla ya da ona azık at.'],
  fall: ['Yarığa düştün', 'Kramponsuz buzda kayarsın. Yarıkların açık ucundan dolaş, kar köprülerine güvenme.'],
  avalanche: ['Çığ altında kaldın', 'Uyarıyı duyunca kırmızı alandan çık ya da kayanın alt tarafına sığın.'],
};
