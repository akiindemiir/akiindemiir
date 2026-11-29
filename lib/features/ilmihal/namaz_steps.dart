import '../../data/content_models.dart';

/// Bir namazın adımlarını Hanefî mezhebine göre üretir.
///
/// Kurallar (Diyanet İlmihali):
/// * Her rekâtta Fâtiha okunur; farzların yalnız ilk iki rekâtında zamm-ı sure
///   okunur, üçüncü ve dördüncü rekâtlarda yalnız Fâtiha okunur.
/// * Sünnet ve vitirde her rekâtta Fâtiha ile birlikte zamm-ı sure okunur.
/// * Üç ve dört rekâtlı namazlarda ikinci rekâttan sonra ilk oturuş yapılır;
///   burada yalnız Ettehiyyâtü okunur. Gayr-i müekked sünnetlerde (ikindi ve
///   yatsının ilk sünneti) salavâtlar da okunur ve üçüncü rekât Sübhâneke ile başlar.
/// * Vitirin üçüncü rekâtında kıraatten sonra eller kaldırılarak tekbir alınır
///   ve Kunut duaları okunur.
/// * Son oturuşta Ettehiyyâtü, salavâtlar, Rabbenâ âtinâ ve Rabbenağfirlî okunur.
List<NamazStep> buildNamazSteps(NamazSpec p) {
  const zammOrnek = ['zamm_kevser', 'zamm_ihlas', 'zamm_asr', 'zamm_nasr'];
  final steps = <NamazStep>[];
  final farz = p.kind == NamazKind.farz;
  final gayriMuekked = p.kind == NamazKind.sunnetGayriMuekked;
  final n = p.rekat;

  steps.add(NamazStep(
    posture: Posture.kiyam,
    title: 'Niyet',
    text: '${p.niyet}\n\nKıbleye dönülür; niyet kalben yapılır, dil ile söylemek müstehaptır.',
    rekat: 1,
  ));
  steps.add(const NamazStep(
    posture: Posture.tekbir,
    title: 'İftitah tekbiri',
    text: '“Allâhu ekber” denilerek eller kaldırılır ve sonra bağlanır.',
    duaIds: ['tekbir'],
    rekat: 1,
  ));

  for (var r = 1; r <= n; r++) {
    final zamm = !farz || r <= 2;
    final opening = r == 1 || (r == 3 && gayriMuekked);
    final kiraatDualari = <String>[
      if (opening) 'subhaneke',
      opening ? 'euzu_besmele' : 'besmele',
      'k_fatiha',
      if (zamm) zammOrnek[(r - 1) % zammOrnek.length],
    ];
    final buffer = StringBuffer();
    if (p.cemaat) {
      buffer.write(opening
          ? 'Sübhâneke okunur, sonra susulur. İmam Fâtiha ve zamm-ı sureyi sesli okur; cemaat dinler.'
          : 'İmam Fâtiha ve zamm-ı sureyi sesli okur; cemaat dinler.');
    } else {
      if (opening) buffer.write('Sübhâneke, Eûzü-Besmele, ');
      if (!opening) buffer.write('Besmele, ');
      buffer.write(zamm
          ? 'Fâtiha ve bir zamm-ı sure (en az üç kısa ayet) okunur.'
          : 'yalnız Fâtiha okunur (farzların üçüncü ve dördüncü rekâtlarında zamm-ı sure okunmaz).');
      if (r == 3 && gayriMuekked) {
        buffer.write(' Gayr-i müekked sünnetin üçüncü rekâtı, birinci rekât gibi Sübhâneke ile başlar.');
      }
    }
    steps.add(NamazStep(
      posture: Posture.kiyam,
      title: '$r. rekât: Kıyam',
      text: buffer.toString(),
      duaIds: p.cemaat ? (opening ? const ['subhaneke'] : const []) : kiraatDualari,
      rekat: r,
    ));

    if (p.isVitir && r == n) {
      steps.add(NamazStep(
        posture: Posture.tekbir,
        title: 'Kunut tekbiri ve Kunut duaları',
        text: 'Kıraatten sonra “Allâhu ekber” denilerek eller kulaklara kaldırılır ve tekrar bağlanır; '
            'Kunut duaları okunur.',
        duaIds: const ['kunut1', 'kunut2'],
        rekat: r,
      ));
    }

    steps.add(NamazStep(
      posture: Posture.ruku,
      title: 'Rükû',
      text: '“Allâhu ekber” denilerek rükûya varılır; eller dizlere konur ve üç kez tesbih edilir.',
      duaIds: const ['ruku_tesbih'],
      rekat: r,
    ));
    steps.add(NamazStep(
      posture: Posture.kavme,
      title: 'Rükûdan doğrulma (kavme)',
      text: '“Semiallâhü li men hamideh” denilerek doğrulunur; dimdik durunca “Rabbenâ leke\'l-hamd” denir.',
      duaIds: const ['kavme'],
      rekat: r,
    ));
    steps.add(NamazStep(
      posture: Posture.secde,
      title: 'Birinci secde',
      text: '“Allâhu ekber” denilerek secdeye varılır; alın, burun, iki el, iki diz ve ayak parmakları yere '
          'değer. Üç kez tesbih edilir.',
      duaIds: const ['secde_tesbih'],
      rekat: r,
    ));
    steps.add(NamazStep(
      posture: Posture.celse,
      title: 'İki secde arası oturuş (celse)',
      text: '“Allâhu ekber” denilerek oturulur ve organlar yatışıncaya kadar kısa bir süre durulur.',
      duaIds: const ['tekbir'],
      rekat: r,
    ));
    final sonraki = r < n && !(r == 2 && n > 2);
    steps.add(NamazStep(
      posture: Posture.secde,
      title: 'İkinci secde',
      text: '“Allâhu ekber” denilerek ikinci secdeye varılır ve üç kez tesbih edilir.'
          '${sonraki ? ' Sonra “Allâhu ekber” denilerek ${r + 1}. rekâta kalkılır.' : ''}',
      duaIds: const ['secde_tesbih'],
      rekat: r,
    ));

    if (r == n) {
      steps.add(NamazStep(
        posture: Posture.kade,
        title: 'Son oturuş (ka\'de-i ahîre)',
        text: 'Oturulur; Ettehiyyâtü, Allâhümme salli, Allâhümme bârik, Rabbenâ âtinâ ve Rabbenağfirlî okunur.',
        duaIds: const ['ettehiyyatu', 'salli_barik', 'rabbena_atina', 'rabbenagfirli'],
        rekat: r,
      ));
      steps.add(NamazStep(
        posture: Posture.selam,
        title: 'Selam',
        text: 'Önce sağa, sonra sola dönülerek selam verilir. Namaz tamamlanmıştır.',
        duaIds: const ['selam'],
        rekat: r,
      ));
    } else if (r == 2) {
      steps.add(NamazStep(
        posture: Posture.kade,
        title: 'İlk oturuş (ka\'de-i ûlâ)',
        text: gayriMuekked
            ? 'Oturulur; Ettehiyyâtü, Allâhümme salli ve Allâhümme bârik okunur. Sonra “Allâhu ekber” '
                'denilerek üçüncü rekâta kalkılır.'
            : 'Oturulur; yalnız Ettehiyyâtü okunur. Sonra “Allâhu ekber” denilerek üçüncü rekâta kalkılır.',
        duaIds: gayriMuekked ? const ['ettehiyyatu', 'salli_barik'] : const ['ettehiyyatu'],
        rekat: r,
      ));
    }
  }
  return steps;
}

/// Duruşlara göre erkek ve kadın için kısa açıklamalar (Diyanet İlmihali).
String postureNote(Posture p, {required bool woman, bool beforeTekbir = false}) => switch (p) {
      Posture.kiyam when beforeTekbir =>
        'Kıbleye dönük olarak ayakta durulur; eller yanlardadır, gözler secde yerine bakar.',
      Posture.tekbir => woman
          ? 'Kadınlar ellerini omuz hizasına kaldırır, sonra göğüs üzerinde bağlar.'
          : 'Erkekler başparmaklarını kulak yumuşaklarına değdirecek şekilde ellerini kaldırır, sonra göbek altında sağ el sol elin üstünde bağlar.',
      Posture.kiyam => woman
          ? 'Eller göğüs üzerinde bağlıdır; gözler secde yerine bakar.'
          : 'Eller göbek altında bağlıdır; ayaklar arasında dört parmak kadar açıklık olur, gözler secde yerine bakar.',
      Posture.ruku => woman
          ? 'Kadınlar erkeklere göre biraz daha az eğilir; parmakları birleşik olarak dizlerine koyar.'
          : 'Sırt ve baş düz bir çizgide olacak şekilde eğilinir; parmaklar açık olarak dizler kavranır.',
      Posture.kavme => 'Ayakta tam doğrulup bir an durulur (ta\'dîl-i erkân).',
      Posture.secde => woman
          ? 'Kadınlar kollarını yanlarına bitiştirir, karnını uyluklarına yaklaştırır.'
          : 'Erkekler kollarını yanlarından, karnını uyluklarından ayırır; parmak uçları kıbleye bakar.',
      Posture.celse || Posture.kade => woman
          ? 'Kadınlar ayaklarını sağ taraftan çıkarıp yere oturur; eller dizlerin üzerindedir.'
          : 'Erkekler sol ayağı yatırıp üzerine oturur, sağ ayağı parmakları kıbleye bakacak şekilde diker.',
      Posture.selam => 'Baş önce sağa, sonra sola çevrilir; omuzlara bakılır.',
    };
