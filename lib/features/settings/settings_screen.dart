import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/app_themes.dart';
import '../../core/settings.dart';
import '../../data/quran_repository.dart';
import '../../services/audio_service.dart';
import '../../widgets/common.dart';
import '../../widgets/ornaments.dart';
import '../prayer/prayer_screen.dart';
import '../quran/audio_bar.dart';
import '../quran/reader_screen.dart';
import 'about_screen.dart';
import 'ai_settings_screen.dart';

/// Uygulama ayarları: tema, görünüm, okuma, ses, yapay zekâ ve Diyanet API.
class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

  static Route<void> route() => MaterialPageRoute(builder: (_) => const SettingsScreen());

  @override
  Widget build(BuildContext context) {
    final s = context.watch<AppSettings>();
    final audio = context.watch<AudioController>();
    final quran = context.read<QuranRepository>();
    final cs = context.cs;
    final spec = themeById(s.themeId);
    return Scaffold(
      appBar: AppBar(title: const Text('Ayarlar'), flexibleSpace: const OrnamentBackground(child: SizedBox.expand())),
      body: ReadableWidth(
        child: ListView(
          padding: const EdgeInsets.all(14),
          children: [
            const _Header('Türk-İslâm Temaları'),
            SizedBox(
              height: 170,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: appThemes.length,
                separatorBuilder: (_, _) => const SizedBox(width: 10),
                itemBuilder: (context, i) => SizedBox(
                  width: 150,
                  child: ThemePreview(
                    spec: appThemes[i],
                    selected: appThemes[i].id == s.themeId,
                    onTap: () => s.themeId = appThemes[i].id,
                  ),
                ),
              ),
            ),
            const SizedBox(height: 8),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(spec.name, style: TextStyle(fontWeight: FontWeight.w700, color: cs.primary)),
                    const SizedBox(height: 4),
                    Text(spec.story, style: const TextStyle(height: 1.5)),
                  ],
                ),
              ),
            ),
            if (!spec.dark) ...[
              const SizedBox(height: 8),
              SegmentedButton<int>(
                segments: const [
                  ButtonSegment(value: 0, label: Text('Sistem'), icon: Icon(Icons.brightness_auto)),
                  ButtonSegment(value: 1, label: Text('Gündüz'), icon: Icon(Icons.light_mode)),
                  ButtonSegment(value: 2, label: Text('Gece'), icon: Icon(Icons.dark_mode)),
                ],
                selected: {switch (s.darkMode) { null => 0, false => 1, true => 2 }},
                onSelectionChanged: (v) => s.darkMode = switch (v.first) { 1 => false, 2 => true, _ => null },
              ),
            ],
            const _Header('Okuma'),
            Card(
              child: Column(
                children: [
                  ListTile(
                    leading: const Icon(Icons.text_fields),
                    title: const Text('Mushaf yazısı, boyutlar ve meal'),
                    subtitle: Text('${s.arabicFont.label} · ${quran.meals.where((m) => m.id == s.mealId).firstOrNull?.name ?? 'Diyanet (resmî)'}'),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => _openReaderSettings(context),
                  ),
                  SwitchListTile(
                    secondary: const Icon(Icons.translate),
                    title: const Text('Türkçe okunuşu göster'),
                    value: s.showOkunus,
                    onChanged: (v) => s.showOkunus = v,
                  ),
                  SwitchListTile(
                    secondary: const Icon(Icons.notes),
                    title: const Text('Meali göster'),
                    value: s.showMeal,
                    onChanged: (v) => s.showMeal = v,
                  ),
                  SwitchListTile(
                    secondary: const Icon(Icons.light_mode_outlined),
                    title: const Text('Okurken ekranı açık tut'),
                    value: s.keepAwake,
                    onChanged: (v) => s.keepAwake = v,
                  ),
                ],
              ),
            ),
            const _Header('Sesli Dinleme'),
            Card(
              child: Column(
                children: [
                  ListTile(
                    leading: const Icon(Icons.record_voice_over_outlined),
                    title: const Text('Kâri ve okuma şekli'),
                    subtitle: Text('${audio.reciter.name} · ${audio.mode.label}'),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => showAudioSettings(context),
                  ),
                  SwitchListTile(
                    secondary: const Icon(Icons.vibration),
                    title: const Text('Zikirmatik ve yarışmada titreşim'),
                    value: s.haptics,
                    onChanged: (v) => s.haptics = v,
                  ),
                ],
              ),
            ),
            const _Header('Namaz Vakitleri'),
            Card(
              child: ListTile(
                leading: const Icon(Icons.location_on_outlined),
                title: const Text('Şehir'),
                subtitle: Text(s.cityId?.split('/').last ?? 'Seçilmedi'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.of(context).push(PrayerScreen.route()),
              ),
            ),
            Card(
              child: ListTile(
                leading: const Icon(Icons.campaign_outlined),
                title: const Text('Ezan'),
                subtitle: Text(s.ezanEnabled ? 'Açık · ${s.ezanVakitler.length} vakit' : 'Kapalı'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.of(context).push(PrayerScreen.route()),
              ),
            ),
            const _Header('Yapay Zekâ (Claude Opus 5.5)'),
            Card(
              child: ListTile(
                leading: Icon(Icons.auto_awesome, color: context.kc.gold),
                title: const Text('Rüya tabiri, hâl ayetleri, zikir önerisi, ayet açıklaması'),
                subtitle: Text(switch (s.aiMode) {
                  AiMode.server || AiMode.ownKey when s.hostAiAvailable => 'Bu sayfada Claude hesabınızla',
                  AiMode.server => s.serverUrl.isEmpty ? 'Sunucu adresi girilmedi' : 'Sunucu: ${s.serverUrl}',
                  AiMode.ownKey => (s.apiKey ?? '').isEmpty ? 'API anahtarı girilmedi' : 'Kendi API anahtarım',
                  AiMode.off => 'Kapalı',
                }),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.of(context).push(AiSettingsScreen.route()),
              ),
            ),
            const _Header('Diyanet Açık Kaynak Kur\'an API'),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text(
                      'Diyanet İşleri Başkanlığı\'nın ücretsiz açık kaynak Kur\'an API\'si için anahtar girerseniz, '
                      'okuyucuda Diyanet\'in güncel resmî meali ve sûre tanıtımları da gösterilir. Anahtarı GitHub '
                      'hesabınızla giriş yaparak alabilirsiniz.',
                      style: TextStyle(height: 1.45),
                    ),
                    const SizedBox(height: 8),
                    _SecretField(
                      label: 'Diyanet API anahtarı',
                      initial: s.diyanetToken,
                      onSave: (v) => s.setDiyanetToken(v),
                    ),
                    TextButton.icon(
                      onPressed: () => launchUrl(Uri.parse('https://acikkaynakkuran-dev.diyanet.gov.tr')),
                      icon: const Icon(Icons.open_in_new, size: 18),
                      label: const Text('Anahtar al: acikkaynakkuran-dev.diyanet.gov.tr'),
                    ),
                  ],
                ),
              ),
            ),
            const _Header('Hakkında'),
            Card(
              child: ListTile(
                leading: const Icon(Icons.info_outline),
                title: const Text('Kaynaklar, lisanslar ve uygulama hakkında'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.of(context).push(AboutScreen.route()),
              ),
            ),
            const SizedBox(height: 24),
          ],
        ),
      ),
    );
  }

  void _openReaderSettings(BuildContext context) {
    // Okuyucu ayar sayfasını doğrudan açmak için küçük bir okuyucu açmak yerine
    // Fâtiha'yı açıp ayarları göstermek kullanıcı için daha anlaşılır olur.
    Navigator.of(context).push(ReaderScreen.route(1));
  }
}

class _Header extends StatelessWidget {
  const _Header(this.text);
  final String text;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.fromLTRB(4, 18, 4, 8),
        child: Text(
          text,
          style: TextStyle(fontFamily: 'Playfair', fontWeight: FontWeight.w700, fontSize: 17, color: context.cs.primary),
        ),
      );
}

/// Gizli anahtar giriş alanı (kaydetme ve silme ile).
class _SecretField extends StatefulWidget {
  const _SecretField({required this.label, required this.initial, required this.onSave});
  final String label;
  final String? initial;
  final Future<void> Function(String?) onSave;

  @override
  State<_SecretField> createState() => _SecretFieldState();
}

class _SecretFieldState extends State<_SecretField> {
  late final _c = TextEditingController(text: widget.initial ?? '');
  bool _obscure = true;

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Row(
        children: [
          Expanded(
            child: TextField(
              controller: _c,
              obscureText: _obscure,
              decoration: InputDecoration(
                labelText: widget.label,
                isDense: true,
                suffixIcon: IconButton(
                  icon: Icon(_obscure ? Icons.visibility : Icons.visibility_off),
                  onPressed: () => setState(() => _obscure = !_obscure),
                ),
              ),
            ),
          ),
          const SizedBox(width: 8),
          FilledButton(
            onPressed: () async {
              await widget.onSave(_c.text);
              if (context.mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text(_c.text.trim().isEmpty ? 'Anahtar silindi' : 'Anahtar kaydedildi')),
                );
              }
            },
            child: const Text('Kaydet'),
          ),
        ],
      );
}
