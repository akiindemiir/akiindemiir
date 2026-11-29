import 'host_claude_stub.dart' if (dart.library.js_interop) 'host_claude_web.dart' as impl;

/// Uygulama claude.ai üzerinde yayınlanmış bir sayfa (Artifact) içinde
/// açıldığında, sayfanın yerleşik "Claude'a sor" özelliğine (`sample`)
/// erişim. Bu durumda yapay zekâ, sayfayı açan kişinin Claude hesabıyla
/// çalışır; API anahtarı veya sunucu gerekmez. İlk kullanımda izin sorulur.
///
/// Mobil, masaüstü ve normal web sunucusunda [available] her zaman false'tur.
abstract class HostClaude {
  static final HostClaude instance = impl.createHostClaude();

  /// Sayfanın Claude'u kullanılabilir mi? ([ready] tamamlandıktan sonra kesinleşir.)
  bool get available;

  /// Kullanılabilirlik denetimi bittiğinde tamamlanır.
  Future<void> get ready;

  /// Bağlantı durumunun kullanıcıya gösterilecek açıklaması (null: geçerli değil).
  String? get status;

  /// Serbest metin yanıtı akış hâlinde üretir; her olay yeni eklenen metindir.
  /// Akışın aboneliği iptal edilirse istek de durdurulur.
  Stream<String> stream(String prompt, {String? model, String? effort});

  /// Çok turlu sohbet: (kullanıcı mı, metin) listesi; son mesaj kullanıcınındır.
  /// Ardışık kullanıcı mesajları tek mesaj gibi okunur.
  Stream<String> chat(List<(bool, String)> turns, {String? model, String? effort});

  /// Yanıtı tek bir JSON değeri olarak döndürür.
  Future<Object?> json(String prompt, {String? model, String? effort});
}

/// Sayfanın Claude çağrısından gelen hata (`code` platformun sabit kodudur).
class HostClaudeError implements Exception {
  HostClaudeError(this.code, [this.message = '', this.reason]);

  final String code;
  final String message;

  /// `rate_limited` için `usage_limit`: kişinin kendi kullanım sınırı.
  final String? reason;

  @override
  String toString() => 'HostClaudeError($code): $message';
}

/// Uzunluk sınırında kesilen yanıtların sonuna eklenen not.
const String hostTruncatedNote = '\n\n_(Yanıt uzunluk sınırına ulaştığı için burada kesildi.)_';
