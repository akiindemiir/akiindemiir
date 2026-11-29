import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

/// Bir ayetin, sûre sûre birleştirilmiş ses dosyası içindeki yeri.
class AudioSegment {
  const AudioSegment(this.file, this.startMs, this.endMs);

  /// Sayfaya göre göreli dosya yolu (ör. `audio/002-1.mp3`).
  final String file;
  final int startMs;

  /// Bitiş anı; null ise dosyanın sonuna kadar sürer.
  final int? endMs;
}

/// Sayfanın kendi dosyalarıyla gelen tilavet paketi.
///
/// claude.ai'de yayınlanan sayfa dış sitelerden ses çalamadığı için, tek
/// kârinin tilaveti mushaf sırasıyla yaklaşık 15 dakikalık parçalarda
/// birleştirilip sayfanın dosya deposunda tutulur (parça sınırları ayet
/// sınırıdır). `audio/index.json`, her ayetin hangi parçada ve hangi
/// milisaniyeler arasında olduğunu tutar. Dosya yoksa (mobil, masaüstü,
/// normal web sunucusu) paket kullanılmaz ve ayet ayet çevrimiçi kayıtlar
/// çalınır.
class AudioPack {
  AudioPack._(this.reciterId, this.mimeType, this._files, this._surahs);

  final String reciterId;

  /// Parça dosyalarının türü (ör. `audio/mp4`).
  final String mimeType;
  final List<String> _files;

  /// [file]'dan sonraki parça (önceden indirmek için).
  String? fileAfter(String file) {
    final i = _files.indexOf(file);
    return i >= 0 && i + 1 < _files.length ? _files[i + 1] : null;
  }

  /// [sûre-1][ayet] = [dosya, başlangıç ms, bitiş ms (-1: dosya sonu)];
  /// ayet 0 sûre başındaki besmeledir (yoksa null).
  final List<List<List<int>?>> _surahs;

  AudioSegment? segment(int surah, int ayah) {
    if (surah < 1 || surah > _surahs.length) return null;
    final list = _surahs[surah - 1];
    if (ayah < 0 || ayah >= list.length) return null;
    final s = list[ayah];
    if (s == null) return null;
    return AudioSegment(_files[s[0]], s[1], s[2] < 0 ? null : s[2]);
  }

  static AudioPack parse(Map<String, dynamic> j) => AudioPack._(
        j['reciter'] as String,
        j['mime'] as String? ?? 'audio/mp4',
        (j['files'] as List).cast<String>(),
        [
          for (final s in j['surahs'] as List)
            [for (final a in s as List) a == null ? null : (a as List).cast<int>()],
        ],
      );

  /// Yalnızca web'de, sayfanın yanında `audio/index.json` varsa yükler.
  static Future<AudioPack?> tryLoad() async {
    if (!kIsWeb) return null;
    try {
      final r = await http.get(Uri.base.resolve('audio/index.json'));
      if (r.statusCode != 200) return null;
      return parse(jsonDecode(utf8.decode(r.bodyBytes)) as Map<String, dynamic>);
    } catch (_) {
      return null;
    }
  }
}
