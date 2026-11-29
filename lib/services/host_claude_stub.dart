import 'host_claude.dart';

HostClaude createHostClaude() => _UnavailableHostClaude();

class _UnavailableHostClaude implements HostClaude {
  @override
  bool get available => false;

  @override
  Future<void> get ready => Future.value();

  @override
  String? get status => null;

  @override
  Stream<String> stream(String prompt, {String? model, String? effort}) =>
      Stream.error(HostClaudeError('capability_disabled', 'Bu platformda kullanılamaz.'));

  @override
  Stream<String> chat(List<(bool, String)> turns, {String? model, String? effort}) =>
      Stream.error(HostClaudeError('capability_disabled', 'Bu platformda kullanılamaz.'));

  @override
  Future<Object?> json(String prompt, {String? model, String? effort}) =>
      Future.error(HostClaudeError('capability_disabled', 'Bu platformda kullanılamaz.'));
}
