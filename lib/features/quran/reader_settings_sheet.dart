import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../core/settings.dart';
import '../../data/quran_repository.dart';
import '../../services/diyanet_api.dart';
import '../../widgets/common.dart';
import '../settings/settings_screen.dart';
import 'reader_screen.dart';

/// Okuyucu görünüm ayarları: hangi katmanlar görünsün, meal, yazı tipi ve boyutu.
Future<void> showReaderSettings(BuildContext context) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    builder: (ctx) => DraggableScrollableSheet(
      expand: false,
      initialChildSize: 0.8,
      maxChildSize: 0.95,
      builder: (ctx, controller) => _ReaderSettingsBody(controller: controller),
    ),
  );
}

class _ReaderSettingsBody extends StatelessWidget {
  const _ReaderSettingsBody({required this.controller});
  final ScrollController controller;

  @override
  Widget build(BuildContext context) {
    final s = context.watch<AppSettings>();
    final quran = context.read<QuranRepository>();
    final diyanet = context.read<DiyanetApi>();
    final cs = context.cs;
    return ListView(
      controller: controller,
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
      children: [
        Text('Okuma Görünümü', style: context.tt.titleLarge?.copyWith(color: cs.primary)),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            FilterChip(label: const Text('Arapça'), selected: s.showArabic, onSelected: (v) => s.showArabic = v),
            FilterChip(label: const Text('Türkçe okunuş'), selected: s.showOkunus, onSelected: (v) => s.showOkunus = v),
            FilterChip(label: const Text('Meal'), selected: s.showMeal, onSelected: (v) => s.showMeal = v),
          ],
        ),
        const SizedBox(height: 20),
        Text('Arapça yazı boyutu: ${s.arabicSize.round()}', style: context.tt.titleSmall),
        Slider(
          value: s.arabicSize,
          min: 18,
          max: 56,
          divisions: 38,
          label: '${s.arabicSize.round()}',
          onChanged: (v) => s.arabicSize = v,
        ),
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: context.kc.cardBorder),
          ),
          child: const ArabicText('ٱلۡحَمۡدُ لِلَّهِ رَبِّ ٱلۡعَٰلَمِينَ', textAlign: TextAlign.center),
        ),
        const SizedBox(height: 12),
        Text('Mushaf yazı tipi', style: context.tt.titleSmall),
        for (final f in ArabicFont.values)
          ListTile(
            contentPadding: EdgeInsets.zero,
            dense: true,
            leading: Icon(
              s.arabicFont == f ? Icons.radio_button_checked : Icons.radio_button_off,
              color: s.arabicFont == f ? cs.primary : null,
            ),
            title: Text(f.label),
            trailing: Text(
              'بِسۡمِ ٱللَّهِ',
              textDirection: TextDirection.rtl,
              style: TextStyle(fontFamily: f.family, fontSize: 22),
            ),
            onTap: () => s.arabicFont = f,
          ),
        const SizedBox(height: 8),
        Text('Yazı boyutu (genel): ${s.textSize.round()}', style: context.tt.titleSmall),
        Slider(
          value: s.textSize,
          min: 12,
          max: 24,
          divisions: 12,
          label: '${s.textSize.round()}',
          onChanged: (v) => s.textSize = v,
        ),
        const Divider(height: 24),
        Text('Meal', style: context.tt.titleSmall),
        if (diyanet.isConfigured)
          _mealTile(context, s, DiyanetOfficialMeal.id, 'Diyanet İşleri (resmî güncel meal)',
              'Diyanet Açık Kaynak Kur\'an API\'sinden çevrimiçi'),
        for (final m in quran.meals) _mealTile(context, s, m.id, m.name, m.description),
        if (!diyanet.isConfigured)
          TextButton.icon(
            onPressed: () => Navigator.of(context).push(SettingsScreen.route()),
            icon: const Icon(Icons.verified_outlined),
            label: const Text('Diyanet\'in güncel resmî mealini eklemek için anahtar girin'),
          ),
        const Divider(height: 24),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          title: const Text('Okurken ekranı açık tut'),
          value: s.keepAwake,
          onChanged: (v) => s.keepAwake = v,
        ),
      ],
    );
  }

  Widget _mealTile(BuildContext context, AppSettings s, String id, String name, String desc) {
    final cs = context.cs;
    final selected = s.mealId == id;
    return ListTile(
      contentPadding: EdgeInsets.zero,
      leading: Icon(selected ? Icons.radio_button_checked : Icons.radio_button_off, color: selected ? cs.primary : null),
      title: Text(name),
      subtitle: Text(desc),
      onTap: () => s.mealId = id,
    );
  }
}
