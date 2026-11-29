import 'dart:async';

import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:timezone/timezone.dart' as tz;

import '../core/settings.dart';
import '../core/turkish.dart';
import '../data/content_models.dart';
import '../data/content_repository.dart';
import 'prayer_times.dart';

/// Bir ezan vakti: vaktin kimliği, gösterilecek adı, şehrin duvar saati ve
/// gerçek an (UTC).
class EzanEvent {
  const EzanEvent({required this.id, required this.name, required this.wall, required this.instant});
  final String id;
  final String name;
  final DateTime wall;
  final DateTime instant;

  String get key => '$id-${wall.toIso8601String()}';
}

/// Vakit girince ezan okur.
///
/// * Android ve iOS: önümüzdeki günlerin ezanları yerel bildirim olarak
///   kurulur; uygulama kapalıyken de ezan sesiyle bildirim gelir.
/// * Web ve masaüstü: uygulama (sayfa) açık kaldığı sürece vakit girince ezan
///   uygulama içinde çalınır.
class EzanService extends ChangeNotifier {
  EzanService(this._settings, this._content, {this.beforePlay});

  final AppSettings _settings;
  final ContentRepository _content;

  /// Ezan başlamadan önce (ör. Kur'an tilavetini duraklatmak için) çağrılır.
  final VoidCallback? beforePlay;

  /// Bildirime dokunulunca çağrılır (yük: vakit kimliği).
  void Function(String vakit)? onNotificationTap;

  static const assetPath = 'audio/ezan.mp3';
  static const _idBase = 1000;
  static const _channelFull = 'ezan_sesi';
  static const _channelShort = 'vakit_bildirimi';

  final FlutterLocalNotificationsPlugin _plugin = FlutterLocalNotificationsPlugin();
  AudioPlayer? _player;
  Timer? _ticker;
  Timer? _debounce;
  String _signature = '';
  bool _initialized = false;
  bool _pluginReady = false;
  final Set<String> _fired = {};

  /// Bildirimlerle mi (mobil) yoksa uygulama içinde mi çalışıyor?
  static bool get usesNotifications =>
      !kIsWeb && (defaultTargetPlatform == TargetPlatform.android || defaultTargetPlatform == TargetPlatform.iOS);

  static bool get isIOS => !kIsWeb && defaultTargetPlatform == TargetPlatform.iOS;

  // ---- Durum ----
  String? _playingName;
  String? _pendingName;
  bool _testPlaying = false;
  int _scheduled = 0;
  bool? _exactAllowed;
  bool? _permissionGranted;
  String? _error;
  EzanEvent? _next;

  /// Uygulama içinde çalan ezanın vakit adı.
  String? get playingName => _playingName;
  bool get isPlaying => _playingName != null;
  bool get isTestPlaying => _testPlaying;

  /// Vakit girdi ama tarayıcı otomatik çalmaya izin vermedi.
  String? get pendingName => _pendingName;

  /// Kurulan bildirim sayısı (mobil).
  int get scheduledCount => _scheduled;

  /// Android: tam zamanında alarm izni var mı? (null: bilinmiyor / gerekmiyor)
  bool? get exactAllowed => _exactAllowed;

  /// Bildirim izni (null: henüz sorulmadı)
  bool? get permissionGranted => _permissionGranted;
  String? get error => _error;

  /// Sıradaki ezan (etkinse)
  EzanEvent? get next => _next;

  // ---- Hesap ----

  static String vakitName(String id, {bool friday = false}) => switch (id) {
        'imsak' => 'Sabah',
        'ogle' => friday ? 'Cuma' : 'Öğle',
        'ikindi' => 'İkindi',
        'aksam' => 'Akşam',
        'yatsi' => 'Yatsı',
        _ => id,
      };

  /// [now] anından sonraki [days] gün içindeki ezan vakitleri (sıralı).
  static List<EzanEvent> upcoming(City city, Set<String> vakitler, DateTime now, {int days = 7}) {
    const calc = PrayerCalculator();
    final nowUtc = now.toUtc();
    final cn = PrayerCalculator.cityNow(city, nowUtc);
    final start = DateTime.utc(cn.year, cn.month, cn.day);
    final out = <EzanEvent>[];
    for (var i = 0; i <= days; i++) {
      final d = start.add(Duration(days: i));
      final p = calc.compute(city, d);
      final off = Duration(minutes: (PrayerCalculator.offsetFor(city, d) * 60).round());
      final friday = d.weekday == DateTime.friday;
      for (final (id, wall) in [
        ('imsak', p.imsak),
        ('ogle', p.ogle),
        ('ikindi', p.ikindi),
        ('aksam', p.aksam),
        ('yatsi', p.yatsi),
      ]) {
        if (!vakitler.contains(id)) continue;
        final instant = wall.subtract(off);
        if (!instant.isAfter(nowUtc)) continue;
        out.add(EzanEvent(id: id, name: vakitName(id, friday: friday), wall: wall, instant: instant));
      }
    }
    out.sort((a, b) => a.instant.compareTo(b.instant));
    return out;
  }

  // ---- Yaşam döngüsü ----

  Future<void> init() async {
    if (_initialized) return;
    _initialized = true;
    _settings.addListener(_onSettings);
    if (usesNotifications) {
      try {
        await _plugin.initialize(
          settings: const InitializationSettings(
            android: AndroidInitializationSettings('ic_stat_ezan'),
            iOS: DarwinInitializationSettings(
              requestAlertPermission: false,
              requestBadgePermission: false,
              requestSoundPermission: false,
            ),
          ),
          onDidReceiveNotificationResponse: (r) => _handleTap(r.payload),
        );
        _pluginReady = true;
        final launch = await _plugin.getNotificationAppLaunchDetails();
        if (launch?.didNotificationLaunchApp ?? false) {
          final payload = launch!.notificationResponse?.payload;
          // Arayüz kurulduktan sonra yönlendir.
          Timer(const Duration(milliseconds: 600), () => _handleTap(payload));
        }
      } catch (e) {
        debugPrint('Bildirimler başlatılamadı: $e');
        _error = 'Bildirimler başlatılamadı.';
      }
    } else {
      _ticker = Timer.periodic(const Duration(seconds: 15), (_) => _tick());
    }
    _signature = _currentSignature();
    await refresh();
  }

  void _handleTap(String? payload) {
    if (payload == null || !payload.startsWith('ezan:')) return;
    onNotificationTap?.call(payload.substring(5));
  }

  String _currentSignature() =>
      '${_settings.ezanEnabled}|${_settings.ezanVakitler.join(',')}|${_settings.ezanFullSound}|${_settings.cityId}';

  void _onSettings() {
    final sig = _currentSignature();
    if (sig == _signature) return;
    _signature = sig;
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 400), refresh);
  }

  Future<City?> _city() async {
    final id = _settings.cityId;
    if (id == null) return null;
    final cities = await _content.cities();
    return cities.where((c) => c.id == id).firstOrNull;
  }

  /// Ayarlara göre ezanları yeniden kurar.
  Future<void> refresh() async {
    final city = await _city();
    final enabled = _settings.ezanEnabled && city != null && _settings.ezanVakitler.isNotEmpty;
    final events = enabled ? upcoming(city, _settings.ezanVakitler, DateTime.now(), days: isIOS ? 11 : 14) : <EzanEvent>[];
    _next = events.firstOrNull;
    if (usesNotifications && _pluginReady) {
      await _schedule(city, enabled ? events : const []);
    }
    notifyListeners();
  }

  /// Ezanı açar; gerekli izinleri ister. İzin verilmezse false döner.
  Future<bool> enable() async {
    if (usesNotifications && _pluginReady) {
      final granted = await _requestPermission();
      _permissionGranted = granted;
      if (!granted) {
        notifyListeners();
        return false;
      }
    }
    _settings.ezanEnabled = true;
    return true;
  }

  Future<bool> _requestPermission() async {
    try {
      if (defaultTargetPlatform == TargetPlatform.android) {
        final android = _plugin.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>();
        final ok = await android?.requestNotificationsPermission() ?? true;
        _exactAllowed = await android?.canScheduleExactNotifications();
        return ok;
      }
      final ios = _plugin.resolvePlatformSpecificImplementation<IOSFlutterLocalNotificationsPlugin>();
      return await ios?.requestPermissions(alert: true, sound: true) ?? false;
    } catch (e) {
      debugPrint('Bildirim izni istenemedi: $e');
      return false;
    }
  }

  /// Android 12+: tam zamanında çalması için "Alarmlar ve hatırlatıcılar" izni.
  Future<void> requestExactAlarms() async {
    final android = _plugin.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>();
    if (android == null) return;
    await android.requestExactAlarmsPermission();
    _exactAllowed = await android.canScheduleExactNotifications();
    await refresh();
  }

  NotificationDetails _details() {
    final full = _settings.ezanFullSound;
    return NotificationDetails(
      android: AndroidNotificationDetails(
        full ? _channelFull : _channelShort,
        full ? 'Ezan' : 'Vakit bildirimi',
        channelDescription: full
            ? 'Namaz vakti girince ezan okunur.'
            : 'Namaz vakti girince kısa bir bildirim sesi çalar.',
        importance: Importance.high,
        priority: Priority.high,
        icon: 'ic_stat_ezan',
        sound: full ? const RawResourceAndroidNotificationSound('ezan') : null,
        category: AndroidNotificationCategory.reminder,
        visibility: NotificationVisibility.public,
        actions: const [AndroidNotificationAction('sustur', 'Sustur', cancelNotification: true)],
      ),
      iOS: DarwinNotificationDetails(
        presentAlert: true,
        presentBanner: true,
        presentList: true,
        presentSound: true,
        sound: full ? 'ezan_kisa.caf' : null,
        threadIdentifier: 'ezan',
      ),
    );
  }

  Future<void> _schedule(City? city, List<EzanEvent> events) async {
    try {
      final pending = await _plugin.pendingNotificationRequests();
      for (final p in pending) {
        if (p.id >= _idBase && p.id < _idBase + 1000) await _plugin.cancel(id: p.id);
      }
      _scheduled = 0;
      if (events.isEmpty || city == null) return;

      AndroidScheduleMode mode = AndroidScheduleMode.exactAllowWhileIdle;
      if (defaultTargetPlatform == TargetPlatform.android) {
        final android = _plugin.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>();
        _exactAllowed = await android?.canScheduleExactNotifications() ?? true;
        if (_exactAllowed == false) mode = AndroidScheduleMode.inexactAllowWhileIdle;
        final channel = _settings.ezanFullSound
            ? const AndroidNotificationChannel(
                _channelFull,
                'Ezan',
                description: 'Namaz vakti girince ezan okunur.',
                importance: Importance.high,
                sound: RawResourceAndroidNotificationSound('ezan'),
              )
            : const AndroidNotificationChannel(
                _channelShort,
                'Vakit bildirimi',
                description: 'Namaz vakti girince kısa bir bildirim sesi çalar.',
                importance: Importance.high,
              );
        await android?.createNotificationChannel(channel);
      }

      final details = _details();
      var i = 0;
      for (final e in events) {
        await _plugin.zonedSchedule(
          id: _idBase + i,
          scheduledDate: tz.TZDateTime.from(e.instant, tz.UTC),
          notificationDetails: details,
          androidScheduleMode: mode,
          title: '${e.name} ezanı',
          body: '${city.name} · ${e.id == 'imsak' ? 'İmsak' : e.name} vakti ${formatHm(e.wall)}. '
              'Ezan duasını okumak için dokunun.',
          payload: 'ezan:${e.id}',
        );
        i++;
      }
      _scheduled = i;
      _error = null;
    } catch (e) {
      debugPrint('Ezan bildirimleri kurulamadı: $e');
      _error = 'Ezan bildirimleri kurulamadı. Bildirim izinlerini kontrol edin.';
    }
  }

  // ---- Uygulama içi çalma (web, masaüstü ve deneme) ----

  void _tick() {
    final e = _next;
    if (e == null || !_settings.ezanEnabled) return;
    final now = DateTime.now().toUtc();
    if (now.isBefore(e.instant)) return;
    // Vakit gireli 3 dakikadan fazla olduysa (cihaz uykudaydı vb.) çalma.
    if (now.difference(e.instant) < const Duration(minutes: 3) && _fired.add(e.key)) {
      _playFor(e.name);
    }
    refresh();
  }

  AudioPlayer _ensurePlayer() {
    final p = _player;
    if (p != null) return p;
    final created = AudioPlayer(playerId: 'the_kuran_ezan');
    created.onPlayerComplete.listen((_) {
      _playingName = null;
      _testPlaying = false;
      notifyListeners();
    });
    return _player = created;
  }

  Future<void> _playFor(String name) async {
    beforePlay?.call();
    _playingName = name;
    _pendingName = null;
    notifyListeners();
    try {
      final p = _ensurePlayer();
      await p.stop();
      await p.play(AssetSource(assetPath));
    } catch (e) {
      // Tarayıcılar kullanıcı etkileşimi olmadan sesi engelleyebilir.
      debugPrint('Ezan çalınamadı: $e');
      _playingName = null;
      _testPlaying = false;
      _pendingName = name;
      notifyListeners();
    }
  }

  /// Ezanı şimdi dinlet (deneme veya bekleyen ezan).
  Future<void> playNow([String? name]) async {
    final n = name ?? _pendingName;
    _testPlaying = n == null;
    await _playFor(n ?? 'Ezan');
  }

  Future<void> stop() async {
    await _player?.stop();
    _playingName = null;
    _pendingName = null;
    _testPlaying = false;
    notifyListeners();
  }

  void dismissPending() {
    _pendingName = null;
    notifyListeners();
  }

  @override
  void dispose() {
    _settings.removeListener(_onSettings);
    _ticker?.cancel();
    _debounce?.cancel();
    _player?.dispose();
    super.dispose();
  }
}
