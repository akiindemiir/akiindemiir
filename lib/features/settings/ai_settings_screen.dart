import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../core/settings.dart';
import '../../services/ai_prompts.dart';
import '../../services/ai_service.dart';
import '../../services/host_claude.dart';
import '../../widgets/common.dart';
import '../../widgets/ornaments.dart';

/// Yapay zekâ ayarları: sunucu adresi veya kişisel Anthropic API anahtarı.
class AiSettingsScreen extends StatefulWidget {
  const AiSettingsScreen({super.key});

  static Route<void> route() => MaterialPageRoute(builder: (_) => const AiSettingsScreen());

  @override
  State<AiSettingsScreen> createState() => _AiSettingsScreenState();
}

class _AiSettingsScreenState extends State<AiSettingsScreen> {
  late final AppSettings _s = context.read<AppSettings>();
  late final _server = TextEditingController(text: _s.serverUrl);
  late final _key = TextEditingController(text: _s.apiKey ?? '');
  bool _obscure = true;
  bool _testing = false;
  String? _testResult;

  @override
  void dispose() {
    _server.dispose();
    _key.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    _s.serverUrl = _server.text;
    await _s.setApiKey(_key.text);
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Ayarlar kaydedildi')));
    }
  }

  Future<void> _test() async {
    final ai = context.read<AiService>();
    await _save();
    if (!mounted) return;
    setState(() {
      _testing = true;
      _testResult = null;
    });
    try {
      final r = await ai.zikirAdvice('şükür');
      if (mounted) setState(() => _testResult = 'Bağlantı başarılı. Örnek yanıt: "${r['niyet']}"');
    } on AiException catch (e) {
      if (mounted) setState(() => _testResult = 'Hata: ${e.message}');
    } catch (e) {
      if (mounted) setState(() => _testResult = 'Hata: $e');
    } finally {
      if (mounted) setState(() => _testing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final s = context.watch<AppSettings>();
    final cs = context.cs;
    return Scaffold(
      appBar: AppBar(title: const Text('Yapay Zekâ Ayarları'), flexibleSpace: const OrnamentBackground(child: SizedBox.expand())),
      body: ReadableWidth(
        child: ListView(
          padding: const EdgeInsets.all(14),
          children: [
            Text(
              'Rüya tabiri, hâline uygun ayetler, zikir önerisi ve ayet açıklamaları Anthropic\'in $aiModel '
              '(Claude Opus 5.5) modeliyle çalışır. Talimatlar, Ehl-i sünnet çizgisinde ve Diyanet yaklaşımıyla uyumlu '
              'cevaplar verecek ve kaynak uydurmayacak şekilde hazırlanmıştır. Ayet metinleri her zaman uygulamanın kendi '
              'mushafından gösterilir.',
              style: const TextStyle(height: 1.5),
            ),
            const SizedBox(height: 14),
            if (!s.hostAiAvailable && HostClaude.instance.status != null) ...[
              FutureBuilder<void>(
                future: HostClaude.instance.ready,
                builder: (context, _) => Card(
                  child: ListTile(
                    leading: Icon(Icons.link_off, color: context.kc.gold),
                    title: const Text('claude.ai sayfa bağlantısı'),
                    subtitle: Text(HostClaude.instance.status ?? '', style: const TextStyle(height: 1.45)),
                  ),
                ),
              ),
              const SizedBox(height: 10),
            ],
            if (s.hostAiAvailable && s.aiMode != AiMode.off) ...[
              Card(
                color: cs.primary.withValues(alpha: 0.08),
                child: ListTile(
                  leading: Icon(Icons.verified_outlined, color: context.kc.gold),
                  title: const Text('Bu sayfada Claude hesabınızla çalışıyor'),
                  subtitle: const Text(
                    'Uygulamayı claude.ai üzerinde açtığınız için istekler Claude hesabınız üzerinden gider; '
                    'API anahtarı veya sunucu gerekmez. İlk kullanımda izin sorulur ve kullanımınızdan düşer. '
                    'Aşağıdaki sunucu ve anahtar ayarları telefon, masaüstü ve kendi sunucunuzdaki web sürümü içindir.',
                    style: TextStyle(height: 1.45),
                  ),
                  isThreeLine: true,
                ),
              ),
              const SizedBox(height: 10),
            ],
            for (final m in AiMode.values)
              Card(
                margin: const EdgeInsets.only(bottom: 8),
                color: s.aiMode == m ? cs.primary.withValues(alpha: 0.08) : null,
                child: ListTile(
                  leading: Icon(s.aiMode == m ? Icons.radio_button_checked : Icons.radio_button_off,
                      color: s.aiMode == m ? cs.primary : null),
                  title: Text(switch (m) {
                    AiMode.server => 'Uygulama sunucusu (önerilen)',
                    AiMode.ownKey => 'Kendi Anthropic API anahtarım',
                    AiMode.off => 'Kapalı',
                  }),
                  subtitle: Text(switch (m) {
                    AiMode.server => 'API anahtarı sunucuda güvenle saklanır. "server" klasöründeki ara sunucuyu '
                        'kurup adresini girin.',
                    AiMode.ownKey => AppSettings.secureStorageAvailable
                        ? 'Kişisel kullanım içindir. Anahtar cihazın güvenli deposunda saklanır ve istekler '
                            'doğrudan api.anthropic.com adresine gider.'
                        : 'Kişisel kullanım içindir. Linux\'ta anahtar uygulama ayarlarında (kullanıcı klasörünüzde) '
                            'saklanır ve istekler doğrudan api.anthropic.com adresine gider.',
                    AiMode.off => 'Yalnızca çevrimdışı içerikler (sembol sözlüğü, hazır zikirler, hâl ayetleri) kullanılır.',
                  }),
                  onTap: () => s.aiMode = m,
                ),
              ),
            const SizedBox(height: 8),
            if (s.aiMode == AiMode.server)
              TextField(
                controller: _server,
                keyboardType: TextInputType.url,
                decoration: const InputDecoration(
                  labelText: 'Sunucu adresi',
                  hintText: 'https://the-kuran-api.example.com',
                ),
              ),
            if (s.aiMode == AiMode.ownKey)
              TextField(
                controller: _key,
                obscureText: _obscure,
                decoration: InputDecoration(
                  labelText: 'Anthropic API anahtarı',
                  hintText: 'sk-ant-…',
                  suffixIcon: IconButton(
                    icon: Icon(_obscure ? Icons.visibility : Icons.visibility_off),
                    onPressed: () => setState(() => _obscure = !_obscure),
                  ),
                ),
              ),
            if (s.aiMode != AiMode.off) ...[
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(child: OutlinedButton(onPressed: _save, child: const Text('Kaydet'))),
                  const SizedBox(width: 10),
                  Expanded(
                    child: FilledButton.icon(
                      onPressed: _testing ? null : _test,
                      icon: _testing
                          ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2))
                          : const Icon(Icons.wifi_tethering),
                      label: const Text('Bağlantıyı test et'),
                    ),
                  ),
                ],
              ),
              if (_testResult != null)
                Padding(
                  padding: const EdgeInsets.only(top: 10),
                  child: Text(_testResult!, style: TextStyle(color: _testResult!.startsWith('Hata') ? cs.error : Colors.green.shade700)),
                ),
            ],
            const SizedBox(height: 20),
            SectionCard(
              title: 'Gizlilik',
              icon: Icons.privacy_tip_outlined,
              child: const Text(
                'Yazdığınız rüya, hâl veya niyet yalnızca yanıt üretmek için seçtiğiniz servise gönderilir. Uygulama '
                'rüya kayıtlarınızı yalnızca kendi cihazınızda saklar. Hassas kişisel bilgilerinizi (tam ad, adres, '
                'sağlık kayıtları vb.) yazmamanızı öneririz.',
                style: TextStyle(height: 1.5),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
