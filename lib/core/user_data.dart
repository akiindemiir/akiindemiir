import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../data/models.dart';

class Bookmark {
  Bookmark(this.ref, this.createdAt, {this.note = ''});

  factory Bookmark.fromJson(Map<String, dynamic> j) => Bookmark(
        AyahRef(j['s'] as int, j['a'] as int),
        DateTime.fromMillisecondsSinceEpoch(j['t'] as int),
        note: j['n'] as String? ?? '',
      );

  final AyahRef ref;
  final DateTime createdAt;
  String note;

  Map<String, dynamic> toJson() =>
      {'s': ref.surah, 'a': ref.ayah, 't': createdAt.millisecondsSinceEpoch, 'n': note};
}

class ZikirSession {
  ZikirSession({
    required this.zikirId,
    required this.title,
    required this.count,
    required this.target,
    required this.date,
  });

  factory ZikirSession.fromJson(Map<String, dynamic> j) => ZikirSession(
        zikirId: j['id'] as String,
        title: j['ad'] as String,
        count: j['c'] as int,
        target: j['h'] as int,
        date: DateTime.fromMillisecondsSinceEpoch(j['t'] as int),
      );

  final String zikirId;
  final String title;
  final int count;
  final int target;
  final DateTime date;

  Map<String, dynamic> toJson() =>
      {'id': zikirId, 'ad': title, 'c': count, 'h': target, 't': date.millisecondsSinceEpoch};
}

class SavedDream {
  SavedDream(this.dream, this.interpretation, this.date);

  factory SavedDream.fromJson(Map<String, dynamic> j) => SavedDream(
        j['d'] as String,
        j['i'] as String,
        DateTime.fromMillisecondsSinceEpoch(j['t'] as int),
      );

  final String dream;
  final String interpretation;
  final DateTime date;

  Map<String, dynamic> toJson() =>
      {'d': dream, 'i': interpretation, 't': date.millisecondsSinceEpoch};
}

/// Kullanıcıya ait veriler: yer imleri, son okunan yer, hatim takibi,
/// zikir geçmişi, yarışma puanları, rüya kayıtları ve favoriler.
class UserData extends ChangeNotifier {
  UserData(this._prefs) {
    _load();
  }

  final SharedPreferencesWithCache _prefs;

  static const _kBookmarks = 'bookmarks';
  static const _kLastRead = 'last_read';
  static const _kReadSurahs = 'read_surahs';
  static const _kZikirTotals = 'zikir_totals';
  static const _kZikirSessions = 'zikir_sessions';
  static const _kZikirActive = 'zikir_active';
  static const _kQuizBest = 'quiz_best';
  static const _kQuizStats = 'quiz_stats';
  static const _kDreams = 'dreams';
  static const _kFavorites = 'favorites';

  static const Set<String> allKeys = {
    _kBookmarks, _kLastRead, _kReadSurahs, _kZikirTotals, _kZikirSessions,
    _kZikirActive, _kQuizBest, _kQuizStats, _kDreams, _kFavorites,
  };

  final List<Bookmark> _bookmarks = [];
  AyahRef? _lastRead;
  final Set<int> _readSurahs = {};
  final Map<String, int> _zikirTotals = {};
  final List<ZikirSession> _zikirSessions = [];
  final Map<String, int> _quizBest = {};
  Map<String, int> _quizStats = {'played': 0, 'correct': 0, 'answered': 0};
  final List<SavedDream> _dreams = [];
  final Set<String> _favorites = {};

  dynamic _json(String key) {
    final s = _prefs.getString(key);
    if (s == null) return null;
    try {
      return jsonDecode(s);
    } catch (_) {
      return null;
    }
  }

  void _load() {
    final b = _json(_kBookmarks);
    if (b is List) {
      _bookmarks.addAll(b.map((e) => Bookmark.fromJson(e as Map<String, dynamic>)));
    }
    _lastRead = AyahRef.tryParse(_prefs.getString(_kLastRead));
    final rs = _json(_kReadSurahs);
    if (rs is List) _readSurahs.addAll(rs.cast<int>());
    final zt = _json(_kZikirTotals);
    if (zt is Map) _zikirTotals.addAll(zt.cast<String, int>());
    final zs = _json(_kZikirSessions);
    if (zs is List) {
      _zikirSessions.addAll(zs.map((e) => ZikirSession.fromJson(e as Map<String, dynamic>)));
    }
    final qb = _json(_kQuizBest);
    if (qb is Map) _quizBest.addAll(qb.cast<String, int>());
    final qs = _json(_kQuizStats);
    if (qs is Map) _quizStats = qs.cast<String, int>();
    final dr = _json(_kDreams);
    if (dr is List) {
      _dreams.addAll(dr.map((e) => SavedDream.fromJson(e as Map<String, dynamic>)));
    }
    final fav = _json(_kFavorites);
    if (fav is List) _favorites.addAll(fav.cast<String>());
  }

  void _save(String key, Object value) {
    _prefs.setString(key, jsonEncode(value));
    notifyListeners();
  }

  // ---- Yer imleri ----
  List<Bookmark> get bookmarks => List.unmodifiable(_bookmarks);

  bool isBookmarked(AyahRef r) => _bookmarks.any((b) => b.ref == r);

  void toggleBookmark(AyahRef r) {
    final i = _bookmarks.indexWhere((b) => b.ref == r);
    if (i >= 0) {
      _bookmarks.removeAt(i);
    } else {
      _bookmarks.insert(0, Bookmark(r, DateTime.now()));
    }
    _save(_kBookmarks, _bookmarks.map((e) => e.toJson()).toList());
  }

  void setBookmarkNote(AyahRef r, String note) {
    for (final b in _bookmarks) {
      if (b.ref == r) b.note = note;
    }
    _save(_kBookmarks, _bookmarks.map((e) => e.toJson()).toList());
  }

  // ---- Son okunan / hatim ----
  AyahRef? get lastRead => _lastRead;

  void setLastRead(AyahRef r) {
    if (_lastRead == r) return;
    _lastRead = r;
    _prefs.setString(_kLastRead, r.key);
    notifyListeners();
  }

  Set<int> get readSurahs => Set.unmodifiable(_readSurahs);

  void markSurahRead(int s, {bool read = true}) {
    final changed = read ? _readSurahs.add(s) : _readSurahs.remove(s);
    if (changed) _save(_kReadSurahs, _readSurahs.toList()..sort());
  }

  void resetHatim() {
    _readSurahs.clear();
    _save(_kReadSurahs, <int>[]);
  }

  // ---- Zikir ----
  int zikirTotal(String id) => _zikirTotals[id] ?? 0;
  int get zikirGrandTotal => _zikirTotals.values.fold(0, (a, b) => a + b);
  List<ZikirSession> get zikirSessions => List.unmodifiable(_zikirSessions);

  /// Yarım kalan zikir sayacı (uygulama kapansa da kaybolmaz).
  Map<String, int> get activeCounters {
    final m = _json(_kZikirActive);
    return m is Map ? m.cast<String, int>() : {};
  }

  void saveActiveCounter(String id, int count) {
    final m = activeCounters;
    if (count <= 0) {
      m.remove(id);
    } else {
      m[id] = count;
    }
    _prefs.setString(_kZikirActive, jsonEncode(m));
  }

  void addZikirSession(ZikirSession s) {
    if (s.count <= 0) return;
    _zikirTotals[s.zikirId] = zikirTotal(s.zikirId) + s.count;
    _zikirSessions.insert(0, s);
    if (_zikirSessions.length > 200) _zikirSessions.removeRange(200, _zikirSessions.length);
    _prefs.setString(_kZikirTotals, jsonEncode(_zikirTotals));
    _save(_kZikirSessions, _zikirSessions.map((e) => e.toJson()).toList());
  }

  void clearZikirHistory() {
    _zikirTotals.clear();
    _zikirSessions.clear();
    _prefs.setString(_kZikirTotals, '{}');
    _save(_kZikirSessions, <Object>[]);
  }

  // ---- Bilgi yarışması ----
  int quizBest(String key) => _quizBest[key] ?? 0;
  Map<String, int> get quizStats => Map.unmodifiable(_quizStats);

  /// Yeni rekor ise true döner.
  bool recordQuiz(String key, int score, {required int correct, required int answered}) {
    _quizStats = {
      'played': (_quizStats['played'] ?? 0) + 1,
      'correct': (_quizStats['correct'] ?? 0) + correct,
      'answered': (_quizStats['answered'] ?? 0) + answered,
    };
    _prefs.setString(_kQuizStats, jsonEncode(_quizStats));
    final isRecord = score > quizBest(key);
    if (isRecord) _quizBest[key] = score;
    _save(_kQuizBest, _quizBest);
    return isRecord;
  }

  // ---- Rüyalar ----
  List<SavedDream> get dreams => List.unmodifiable(_dreams);

  void addDream(SavedDream d) {
    _dreams.insert(0, d);
    if (_dreams.length > 50) _dreams.removeLast();
    _save(_kDreams, _dreams.map((e) => e.toJson()).toList());
  }

  void removeDream(SavedDream d) {
    _dreams.remove(d);
    _save(_kDreams, _dreams.map((e) => e.toJson()).toList());
  }

  // ---- Favoriler (dua, hadis, zikir kimlikleri) ----
  bool isFavorite(String id) => _favorites.contains(id);
  Set<String> get favorites => Set.unmodifiable(_favorites);

  void toggleFavorite(String id) {
    if (!_favorites.remove(id)) _favorites.add(id);
    _save(_kFavorites, _favorites.toList());
  }
}
