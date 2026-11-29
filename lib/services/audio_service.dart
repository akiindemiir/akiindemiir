import 'dart:async';

import 'dart:collection';

import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import '../data/models.dart';
import '../data/quran_repository.dart';
import 'audio_pack.dart';

enum ReciterSource { diyanet, everyAyah }

/// Bir kâri (hafız) ve ses dosyalarının adres şablonu.
class Reciter {
  const Reciter({
    required this.id,
    required this.name,
    required this.description,
    required this.source,
    required this.folder,
    this.group = 'Diğer kâriler',
  });

  final String id;
  final String name;
  final String description;
  final ReciterSource source;
  final String folder;
  final String group;

  static const diyanetBase = 'https://webdosya.diyanet.gov.tr/kuran/kuranikerim/Sound';
  static const everyAyahBase = 'https://everyayah.com/data';

  static String _p3(int n) => n.toString().padLeft(3, '0');

  /// Ayetin ses adresi. [ayah] 0 ise sûre başındaki besmele.
  String url(int surah, int ayah) => switch (source) {
        ReciterSource.diyanet => '$diyanetBase/$folder/${surah}_$ayah.mp3',
        ReciterSource.everyAyah => ayah == 0
            ? '$everyAyahBase/$folder/001001.mp3'
            : '$everyAyahBase/$folder/${_p3(surah)}${_p3(ayah)}.mp3',
      };
}

/// Diyanet İşleri Başkanlığı'nın resmî Kur'an sitesinde kullanılan ayet ayet
/// ses kayıtları ile dünyaca tanınmış kârilerin kayıtları.
const List<Reciter> reciters = [
  Reciter(
    id: 'diyanet_osman_sahin',
    name: 'Osman Şahin',
    description: 'Diyanet İşleri Başkanlığı Kur\'an-ı Kerim kaydı (Hafs, murattal)',
    source: ReciterSource.diyanet,
    folder: 'ar_osmanSahin',
    group: 'Diyanet İşleri Başkanlığı',
  ),
  Reciter(
    id: 'diyanet_davut_kaya',
    name: 'Davut Kaya',
    description: 'Diyanet İşleri Başkanlığı Kur\'an-ı Kerim kaydı (Hafs, murattal)',
    source: ReciterSource.diyanet,
    folder: 'ar_davutKaya',
    group: 'Diyanet İşleri Başkanlığı',
  ),
  Reciter(
    id: 'husary',
    name: 'Mahmûd Halîl el-Husarî',
    description: 'Mısır – tecvid ölçüsü kabul edilen murattal kıraat',
    source: ReciterSource.everyAyah,
    folder: 'Husary_128kbps',
  ),
  Reciter(
    id: 'husary_muallim',
    name: 'el-Husarî (Muallim)',
    description: 'Öğretici kıraat – ezber ve tecvid çalışması için',
    source: ReciterSource.everyAyah,
    folder: 'Husary_Muallim_128kbps',
  ),
  Reciter(
    id: 'alafasy',
    name: 'Mişârî Râşid el-Afâsî',
    description: 'Kuveyt – murattal',
    source: ReciterSource.everyAyah,
    folder: 'Alafasy_128kbps',
  ),
  Reciter(
    id: 'minshawy',
    name: 'Muhammed Sıddîk el-Minşâvî',
    description: 'Mısır – murattal',
    source: ReciterSource.everyAyah,
    folder: 'Minshawy_Murattal_128kbps',
  ),
  Reciter(
    id: 'minshawy_mujawwad',
    name: 'el-Minşâvî (Mücevved)',
    description: 'Mısır – mücevved (makamlı) kıraat',
    source: ReciterSource.everyAyah,
    folder: 'Minshawy_Mujawwad_192kbps',
  ),
  Reciter(
    id: 'abdulbasit',
    name: 'Abdülbâsıt Abdüssamed',
    description: 'Mısır – murattal',
    source: ReciterSource.everyAyah,
    folder: 'Abdul_Basit_Murattal_192kbps',
  ),
  Reciter(
    id: 'abdulbasit_mujawwad',
    name: 'Abdülbâsıt (Mücevved)',
    description: 'Mısır – mücevved (makamlı) kıraat',
    source: ReciterSource.everyAyah,
    folder: 'Abdul_Basit_Mujawwad_128kbps',
  ),
  Reciter(
    id: 'mustafa_ismail',
    name: 'Mustafa İsmâil',
    description: 'Mısır – mücevved',
    source: ReciterSource.everyAyah,
    folder: 'Mustafa_Ismail_48kbps',
  ),
  Reciter(
    id: 'sudais',
    name: 'Abdurrahmân es-Sudeys',
    description: 'Mescid-i Harâm imamı',
    source: ReciterSource.everyAyah,
    folder: 'Abdurrahmaan_As-Sudais_192kbps',
  ),
  Reciter(
    id: 'shuraym',
    name: 'Suûd eş-Şureym',
    description: 'Mescid-i Harâm imamı',
    source: ReciterSource.everyAyah,
    folder: 'Saood_ash-Shuraym_128kbps',
  ),
  Reciter(
    id: 'maher',
    name: 'Mâhir el-Muaykılî',
    description: 'Mescid-i Harâm imamı',
    source: ReciterSource.everyAyah,
    folder: 'MaherAlMuaiqly128kbps',
  ),
  Reciter(
    id: 'hudhaify',
    name: 'Ali el-Huzeyfî',
    description: 'Mescid-i Nebevî imamı',
    source: ReciterSource.everyAyah,
    folder: 'Hudhaify_128kbps',
  ),
  Reciter(
    id: 'ajamy',
    name: 'Ahmed el-Acemî',
    description: 'Suudi Arabistan – murattal',
    source: ReciterSource.everyAyah,
    folder: 'Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net',
  ),
  Reciter(
    id: 'shaatree',
    name: 'Ebû Bekir eş-Şâtırî',
    description: 'Suudi Arabistan – murattal',
    source: ReciterSource.everyAyah,
    folder: 'Abu_Bakr_Ash-Shaatree_128kbps',
  ),
  Reciter(
    id: 'ghamadi',
    name: 'Saad el-Gâmidî',
    description: 'Suudi Arabistan – murattal',
    source: ReciterSource.everyAyah,
    folder: 'Ghamadi_40kbps',
  ),
  Reciter(
    id: 'basfar',
    name: 'Abdullah Basfar',
    description: 'Suudi Arabistan – murattal',
    source: ReciterSource.everyAyah,
    folder: 'Abdullah_Basfar_192kbps',
  ),
  Reciter(
    id: 'dussary',
    name: 'Yâsir ed-Devserî',
    description: 'Suudi Arabistan – murattal',
    source: ReciterSource.everyAyah,
    folder: 'Yasser_Ad-Dussary_128kbps',
  ),
];

/// Diyanet'in sesli Türkçe meal kaydı (Seyfullah Kartal).
const Reciter turkishMealVoice = Reciter(
  id: 'diyanet_meal',
  name: 'Türkçe Meal – Seyfullah Kartal',
  description: 'Diyanet İşleri Başkanlığı sesli Türkçe meal kaydı',
  source: ReciterSource.diyanet,
  folder: 'tr_seyfullahkartal',
  group: 'Diyanet İşleri Başkanlığı',
);

Reciter reciterById(String id) =>
    reciters.firstWhere((r) => r.id == id, orElse: () => reciters.first);

enum PlayMode {
  /// Yalnızca Arapça tilavet
  arabic('Arapça tilavet'),

  /// Yalnızca Türkçe sesli meal
  meal('Türkçe sesli meal'),

  /// Her ayette önce tilavet, ardından Türkçe meal
  both('Tilavet + Türkçe meal');

  const PlayMode(this.label);
  final String label;
}

enum _Kind { basmala, arabic, meal }

class _QueueItem {
  const _QueueItem(this.surah, this.ayah, this.kind);
  final int surah;
  final int ayah;
  final _Kind kind;
}

/// Kur'an dinleme denetleyicisi: sûreyi ayet ayet çalar, okunan ayeti bildirir.
class AudioController extends ChangeNotifier {
  AudioController(this._quran) {
    _completeSub = _player.onPlayerComplete.listen((_) => _advance());
    _posSub = _player.onPositionChanged.listen(_onPosition);
    if (kIsWeb) {
      AudioPack.tryLoad().then((p) {
        if (p != null) usePack(p);
      });
    }
    _stateSub = _player.onPlayerStateChanged.listen((s) {
      final playing = s == PlayerState.playing;
      if (playing != _isPlaying) {
        _isPlaying = playing;
        if (playing) _loading = false;
        notifyListeners();
      }
    });
  }

  final QuranRepository _quran;
  final AudioPlayer _player = AudioPlayer(playerId: 'the_kuran_recitation');
  StreamSubscription<void>? _completeSub;
  StreamSubscription<PlayerState>? _stateSub;
  StreamSubscription<Duration>? _posSub;

  // Paket (sayfayla gelen birleştirilmiş tilavet) durumu
  AudioPack? _pack;
  String? _loadedUrl;
  int? _segEnd;
  int _segStart = 0;
  bool _armed = false;
  int _lastPosMs = 0;

  /// İndirilmiş parçalar (en fazla 3). Parça bellekten çalındığı için
  /// sunucu aralık isteği desteklemese de her ayete atlanabilir.
  final LinkedHashMap<String, Future<Uint8List>> _parts = LinkedHashMap();

  Future<Uint8List> _part(String url) {
    final existing = _parts.remove(url);
    final future = existing ?? http.get(Uri.parse(url)).then((r) {
      if (r.statusCode != 200) throw StateError('HTTP ${r.statusCode}');
      return r.bodyBytes;
    });
    _parts[url] = future;
    future.catchError((Object _) {
      _parts.remove(url);
      return Uint8List(0);
    });
    while (_parts.length > 3) {
      _parts.remove(_parts.keys.first);
    }
    return future;
  }

  /// Tilavet sayfanın kendi dosyalarından mı çalınıyor?
  bool get usesPack => _pack != null;

  /// Diyanet'in sesli Türkçe meal kaydı çalınabilir mi? (Pakette yalnızca tilavet var.)
  bool get mealAudioAvailable => _pack == null;

  /// Seçilebilecek kâriler.
  List<Reciter> get availableReciters => _pack == null ? reciters : [reciterById(_pack!.reciterId)];

  /// Paketi etkinleştirir: kâri paketinkine, okuma şekli yalnızca tilavete ayarlanır.
  void usePack(AudioPack p) {
    _pack = p;
    _reciter = reciterById(p.reciterId);
    _mode = PlayMode.arabic;
    notifyListeners();
  }

  Reciter _reciter = reciters.first;
  PlayMode _mode = PlayMode.arabic;
  int _repeat = 1;
  int _repeatDone = 0;
  double _speed = 1.0;
  bool _stopAtSurahEnd = true;

  int? _surah;
  int? _ayah;
  int? _endAyah;
  _Kind? _kind;
  bool _isPlaying = false;
  bool _loading = false;
  String? _error;
  int _token = 0;

  Reciter get reciter => _reciter;
  PlayMode get mode => _mode;
  int get repeat => _repeat;
  double get speed => _speed;
  bool get isPlaying => _isPlaying;
  bool get isLoading => _loading;
  bool get isActive => _surah != null;
  String? get error => _error;
  bool get stopAtSurahEnd => _stopAtSurahEnd;

  /// Şu anda okunan ayet (besmele çalınırken null).
  AyahRef? get current =>
      _surah != null && _ayah != null && _ayah! > 0 ? AyahRef(_surah!, _ayah!) : null;
  int? get currentSurah => _surah;
  bool get isPlayingMeal => _kind == _Kind.meal;
  bool get isPlayingBasmala => _kind == _Kind.basmala;

  void setReciter(Reciter r) {
    if (r.id == _reciter.id) return;
    if (_pack != null && r.id != _pack!.reciterId) return;
    _reciter = r;
    notifyListeners();
    if (isActive && _surah != null && _ayah != null) {
      _playItem(_QueueItem(_surah!, _ayah!, _kind == _Kind.meal ? _Kind.meal : _Kind.arabic));
    }
  }

  void setMode(PlayMode m) {
    _mode = _pack != null ? PlayMode.arabic : m;
    notifyListeners();
  }

  void setRepeat(int n) {
    _repeat = n.clamp(1, 99);
    _repeatDone = 0;
    notifyListeners();
  }

  void setStopAtSurahEnd(bool v) {
    _stopAtSurahEnd = v;
    notifyListeners();
  }

  Future<void> setSpeed(double v) async {
    _speed = v;
    notifyListeners();
    try {
      await _player.setPlaybackRate(v);
    } catch (_) {}
  }

  /// Sûreyi [fromAyah]'tan itibaren çalar. [toAyah] verilirse orada durur.
  Future<void> playSurah(int surah, {int fromAyah = 1, int? toAyah}) async {
    final meta = _quran.surah(surah);
    _endAyah = toAyah ?? meta.ayahCount;
    _repeatDone = 0;
    final withBasmala = fromAyah == 1 && meta.hasSeparateBasmala && _mode != PlayMode.meal;
    await _playItem(_QueueItem(surah, withBasmala ? 0 : fromAyah, withBasmala ? _Kind.basmala : _firstKind));
  }

  /// Tek bir ayeti (tekrar ayarına göre) çalar.
  Future<void> playAyah(AyahRef r) async {
    _endAyah = r.ayah;
    _repeatDone = 0;
    await _playItem(_QueueItem(r.surah, r.ayah, _firstKind));
  }

  /// Tek bir ayetin yalnızca Türkçe sesli mealini çalar (mod değiştirmeden).
  Future<void> playMealOnce(AyahRef r) async {
    if (_pack != null) {
      _error = 'Türkçe sesli meal kaydı bu sayfada yok; meali cihaz sesiyle dinleyebilirsiniz.';
      notifyListeners();
      return;
    }
    _endAyah = r.ayah;
    _repeatDone = 0;
    _oneShot = true;
    await _playItem(_QueueItem(r.surah, r.ayah, _Kind.meal));
  }

  bool _oneShot = false;

  _Kind get _firstKind => _mode == PlayMode.meal ? _Kind.meal : _Kind.arabic;

  Future<void> _playItem(_QueueItem item, {bool keepOneShot = false}) async {
    if (!keepOneShot && item.kind != _Kind.meal) _oneShot = false;
    final token = ++_token;
    _surah = item.surah;
    _ayah = item.ayah;
    _kind = item.kind;
    _error = null;
    _loading = true;
    notifyListeners();
    if (_pack != null && item.kind != _Kind.meal) {
      await _playPacked(item, token);
      return;
    }
    final voice = item.kind == _Kind.meal ? turkishMealVoice : _reciter;
    final url = voice.url(item.surah, item.ayah);
    try {
      await _player.stop();
      await _player.setPlaybackRate(_speed);
      await _player.play(UrlSource(url));
    } catch (e) {
      if (token != _token) return;
      debugPrint('Ses çalınamadı ($url): $e');
      _loading = false;
      _isPlaying = false;
      _error = 'Ses dosyasına ulaşılamadı. İnternet bağlantınızı kontrol edin '
          'veya başka bir kâri seçin.';
      notifyListeners();
    }
  }

  /// Paketteki ayeti çalar. Bir sonraki ayet aynı dosyada hemen ardından
  /// geliyorsa arama yapmadan kesintisiz devam eder.
  Future<void> _playPacked(_QueueItem item, int token) async {
    final seg = _pack!.segment(item.surah, item.ayah);
    if (seg == null) {
      _loading = false;
      _error = 'Bu ayetin ses kaydı bulunamadı.';
      notifyListeners();
      return;
    }
    final url = Uri.base.resolve(seg.file).toString();
    _segStart = seg.startMs;
    _segEnd = seg.endMs;
    final sameFile = _loadedUrl == url && _isPlaying;
    if (sameFile && (_lastPosMs - seg.startMs).abs() < 400) {
      _armed = true;
      _loading = false;
      notifyListeners();
      return;
    }
    _armed = false;
    try {
      if (sameFile) {
        await _player.seek(Duration(milliseconds: seg.startMs));
        if (token == _token) {
          _loading = false;
          notifyListeners();
        }
      } else {
        _loadedUrl = null;
        await _player.stop();
        final bytes = await _part(url);
        if (token != _token) return;
        await _player.setPlaybackRate(_speed);
        await _player.play(
          BytesSource(bytes, mimeType: _pack!.mimeType),
          position: Duration(milliseconds: seg.startMs),
        );
        if (token == _token) _loadedUrl = url;
        // Sıradaki parçayı önceden indir: geçişte bekleme olmasın.
        final next = _pack!.fileAfter(seg.file);
        if (next != null) _part(Uri.base.resolve(next).toString());
      }
    } catch (e) {
      if (token != _token) return;
      debugPrint('Ses çalınamadı ($url): $e');
      _loading = false;
      _isPlaying = false;
      _error = 'Ses dosyası yüklenemedi. Sayfayı yenileyip tekrar deneyin.';
      notifyListeners();
    }
  }

  void _onPosition(Duration p) {
    _lastPosMs = p.inMilliseconds;
    final end = _segEnd;
    if (_pack == null || end == null || _kind == null || _kind == _Kind.meal) return;
    if (!_armed) {
      // Arama tamamlanana kadar eski konumdan gelen olayları yok say.
      if (_lastPosMs >= _segStart - 600 && _lastPosMs < end - 30) _armed = true;
      return;
    }
    if (_lastPosMs >= end) {
      _segEnd = null;
      _advance();
    }
  }

  void _advance() {
    if (_surah == null || _ayah == null) return;
    final s = _surah!;
    final a = _ayah!;
    final meta = _quran.surah(s);
    if (_oneShot) {
      _oneShot = false;
      _finish();
      return;
    }
    // Besmeleden sonra ilk ayet
    if (_kind == _Kind.basmala) {
      _playItem(_QueueItem(s, 1, _firstKind));
      return;
    }
    // Tilavetten sonra meal
    if (_kind == _Kind.arabic && _mode == PlayMode.both) {
      _playItem(_QueueItem(s, a, _Kind.meal));
      return;
    }
    // Tekrar
    if (_repeat > 1 && _repeatDone + 1 < _repeat) {
      _repeatDone++;
      _playItem(_QueueItem(s, a, _firstKind));
      return;
    }
    _repeatDone = 0;
    final end = _endAyah ?? meta.ayahCount;
    if (a < end) {
      _playItem(_QueueItem(s, a + 1, _firstKind));
    } else if (!_stopAtSurahEnd && s < 114 && end == meta.ayahCount) {
      playSurah(s + 1);
    } else {
      _finish();
    }
  }

  void _finish() {
    if (_pack != null) {
      // Birleştirilmiş dosya sonraki ayetlerle devam ettiği için durdurulur.
      _segEnd = null;
      _loadedUrl = null;
      _player.stop();
    }
    _isPlaying = false;
    _loading = false;
    _kind = null;
    _surah = null;
    _ayah = null;
    notifyListeners();
  }

  Future<void> pause() async {
    await _player.pause();
  }

  Future<void> resume() async {
    if (_surah == null) return;
    await _player.resume();
  }

  Future<void> toggle() async => _isPlaying ? pause() : resume();

  Future<void> next() async {
    if (_surah == null || _ayah == null) return;
    final meta = _quran.surah(_surah!);
    if (_ayah! < meta.ayahCount) {
      _endAyah = meta.ayahCount;
      await _playItem(_QueueItem(_surah!, _ayah! + 1, _firstKind));
    }
  }

  Future<void> previous() async {
    if (_surah == null || _ayah == null) return;
    if (_ayah! > 1) {
      await _playItem(_QueueItem(_surah!, _ayah! - 1, _firstKind));
    }
  }

  Future<void> stop() async {
    _token++;
    _segEnd = null;
    _loadedUrl = null;
    await _player.stop();
    _finish();
  }

  @override
  void dispose() {
    _completeSub?.cancel();
    _stateSub?.cancel();
    _posSub?.cancel();
    _player.dispose();
    super.dispose();
  }
}
