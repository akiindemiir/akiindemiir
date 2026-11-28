import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:share_plus/share_plus.dart';

import '../core/app_themes.dart';
import '../core/settings.dart';
import 'ornaments.dart';

/// İçerik dosyalarındaki ikon adlarını Material ikonlarına çevirir.
IconData iconFor(String name) => switch (name) {
      'namaz' => Icons.mosque_outlined,
      'sabah' => Icons.wb_twilight,
      'aksam' => Icons.nights_stay_outlined,
      'kuran' => Icons.menu_book_outlined,
      'peygamber' => Icons.auto_awesome,
      'ozel' => Icons.star_outline,
      'ilim' => Icons.school_outlined,
      'sifa' => Icons.healing_outlined,
      'sikinti' => Icons.cloud_outlined,
      'yolculuk' => Icons.flight_takeoff,
      'aile' => Icons.family_restroom,
      'rizik' => Icons.spa_outlined,
      'koruma' => Icons.shield_outlined,
      'tovbe' => Icons.water_drop_outlined,
      'sukur' => Icons.volunteer_activism_outlined,
      'gunluk' => Icons.today_outlined,
      'olum' => Icons.local_florist_outlined,
      'salavat' => Icons.favorite_outline,
      'huzur' => Icons.self_improvement,
      'evlilik' => Icons.favorite_border,
      'evlat' => Icons.child_care,
      'borc' => Icons.account_balance_wallet_outlined,
      'sinav' => Icons.edit_note,
      'hacet' => Icons.front_hand_outlined,
      'istihare' => Icons.explore_outlined,
      'cuma' => Icons.event_available_outlined,
      'kandil' => Icons.light_mode_outlined,
      'peygamberler' => Icons.groups_outlined,
      'siyer' => Icons.history_edu,
      'ibadet' => Icons.mosque,
      'hadis' => Icons.format_quote,
      'tarih' => Icons.account_balance_outlined,
      'turk' => Icons.castle_outlined,
      'ahlak' => Icons.diversity_1_outlined,
      'sahabe' => Icons.people_alt_outlined,
      'esma' => Icons.brightness_7_outlined,
      'genel' => Icons.lightbulb_outline,
      'zikir' => Icons.radio_button_checked,
      _ => Icons.auto_awesome_outlined,
    };

/// Kullanıcının seçtiği yazı tipi ve boyutla Arapça metin.
class ArabicText extends StatelessWidget {
  const ArabicText(
    this.text, {
    super.key,
    this.size,
    this.scale = 1,
    this.color,
    this.textAlign = TextAlign.right,
    this.family,
    this.height,
    this.ayahNumber,
  });

  /// Verilirse metnin sonuna süslü ayet sonu işareti eklenir.
  final int? ayahNumber;
  final String text;
  final double? size;
  final double scale;
  final Color? color;
  final TextAlign textAlign;
  final String? family;
  final double? height;

  @override
  Widget build(BuildContext context) {
    final settings = context.watch<AppSettings>();
    final font = family ?? settings.arabicFont.family;
    final fontSize = (size ?? settings.arabicSize) * scale;
    final style = TextStyle(
      fontFamily: font,
      fontSize: fontSize,
      height: height ?? (font == 'Hafs' ? 1.95 : 2.0),
      color: color ?? context.kc.arabicText,
    );
    if (ayahNumber == null) {
      return Text(
        text,
        textDirection: TextDirection.rtl,
        textAlign: textAlign,
        textScaler: TextScaler.noScaling,
        style: style,
      );
    }
    return Text.rich(
      TextSpan(
        children: [
          TextSpan(text: '$text '),
          WidgetSpan(
            alignment: PlaceholderAlignment.middle,
            child: AyahEndMarker(number: ayahNumber!, size: fontSize * 1.05),
          ),
        ],
      ),
      textDirection: TextDirection.rtl,
      textAlign: textAlign,
      textScaler: TextScaler.noScaling,
      style: style,
    );
  }
}

/// Başlıklı, süslü kenarlıklı içerik kartı.
class SectionCard extends StatelessWidget {
  const SectionCard({
    super.key,
    required this.title,
    required this.child,
    this.icon,
    this.trailing,
    this.onTap,
    this.padding = const EdgeInsets.fromLTRB(16, 14, 16, 16),
  });

  final String title;
  final Widget child;
  final IconData? icon;
  final Widget? trailing;
  final VoidCallback? onTap;
  final EdgeInsets padding;

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: padding,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  if (icon != null) ...[
                    Container(
                      padding: const EdgeInsets.all(7),
                      decoration: BoxDecoration(
                        color: cs.primary.withValues(alpha: 0.10),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Icon(icon, size: 18, color: cs.primary),
                    ),
                    const SizedBox(width: 10),
                  ],
                  Expanded(
                    child: Text(
                      title,
                      style: TextStyle(
                        fontFamily: 'Playfair',
                        fontWeight: FontWeight.w700,
                        fontSize: 17,
                        color: cs.primary,
                      ),
                    ),
                  ),
                  ?trailing,
                ],
              ),
              const SizedBox(height: 12),
              child,
            ],
          ),
        ),
      ),
    );
  }
}

class LoadingView extends StatelessWidget {
  const LoadingView({super.key, this.message});
  final String? message;

  @override
  Widget build(BuildContext context) => Center(
        child: Padding(
          padding: const EdgeInsets.all(32),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const CircularProgressIndicator(),
              if (message != null) ...[
                const SizedBox(height: 16),
                Text(message!, textAlign: TextAlign.center),
              ],
            ],
          ),
        ),
      );
}

class MessageView extends StatelessWidget {
  const MessageView({super.key, required this.icon, required this.title, this.message, this.action});

  final IconData icon;
  final String title;
  final String? message;
  final Widget? action;

  @override
  Widget build(BuildContext context) => Center(
        child: Padding(
          padding: const EdgeInsets.all(32),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 48, color: context.kc.gold),
              const SizedBox(height: 12),
              Text(title, style: context.tt.titleMedium, textAlign: TextAlign.center),
              if (message != null) ...[
                const SizedBox(height: 8),
                Text(message!, textAlign: TextAlign.center, style: context.tt.bodyMedium),
              ],
              if (action != null) ...[const SizedBox(height: 16), action!],
            ],
          ),
        ),
      );
}

/// Ekranların üst kısmında kullanılan süslemeli başlık.
class OrnateHeader extends StatelessWidget {
  const OrnateHeader({
    super.key,
    required this.title,
    this.subtitle,
    this.arabic,
    this.icon,
    this.bottom,
  });

  final String title;
  final String? subtitle;
  final String? arabic;
  final IconData? icon;
  final Widget? bottom;

  @override
  Widget build(BuildContext context) {
    final kc = context.kc;
    return OrnamentBackground(
      borderRadius: BorderRadius.circular(22),
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (icon != null) ...[
                Icon(icon, color: kc.gold, size: 30),
                const SizedBox(width: 12),
              ],
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: TextStyle(
                        fontFamily: 'Playfair',
                        fontSize: 24,
                        fontWeight: FontWeight.w700,
                        color: kc.onHeader,
                      ),
                    ),
                    if (subtitle != null) ...[
                      const SizedBox(height: 4),
                      Text(
                        subtitle!,
                        style: TextStyle(color: kc.onHeader.withValues(alpha: 0.85), height: 1.35),
                      ),
                    ],
                  ],
                ),
              ),
              if (arabic != null)
                Padding(
                  padding: const EdgeInsets.only(left: 8),
                  child: Text(
                    arabic!,
                    textDirection: TextDirection.rtl,
                    style: TextStyle(fontFamily: 'Amiri', fontSize: 26, color: kc.gold),
                  ),
                ),
            ],
          ),
          if (bottom != null) ...[const SizedBox(height: 14), bottom!],
        ],
      ),
    );
  }
}

/// Basit metin kopyalama ve paylaşma işlemleri.
Future<void> copyText(BuildContext context, String text, {String message = 'Kopyalandı'}) async {
  await Clipboard.setData(ClipboardData(text: text));
  if (context.mounted) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message), duration: const Duration(seconds: 2)));
  }
}

Future<void> shareText(BuildContext context, String text, {String? subject}) async {
  try {
    await SharePlus.instance.share(ShareParams(text: '$text\n\n— The Kur\'an', subject: subject));
  } catch (_) {
    if (context.mounted) await copyText(context, text, message: 'Paylaşım desteklenmiyor; metin kopyalandı');
  }
}

/// Yapay zekâ cevapları için sade bir Markdown görüntüleyici
/// (başlık, kalın/italik, madde işaretleri, alıntı ve paragraflar).
class SimpleMarkdown extends StatelessWidget {
  const SimpleMarkdown(this.data, {super.key, this.selectable = true});

  final String data;
  final bool selectable;

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    final base = context.tt.bodyLarge!.copyWith(height: 1.55);
    final widgets = <Widget>[];
    final lines = data.replaceAll('\r', '').split('\n');
    final para = <String>[];

    void flushPara() {
      if (para.isEmpty) return;
      widgets.add(Padding(
        padding: const EdgeInsets.only(bottom: 10),
        child: _rich(context, para.join(' '), base),
      ));
      para.clear();
    }

    for (final raw in lines) {
      final line = raw.trimRight();
      final t = line.trim();
      if (t.isEmpty) {
        flushPara();
        continue;
      }
      final h = RegExp(r'^(#{1,4})\s+(.*)$').firstMatch(t);
      if (h != null) {
        flushPara();
        final level = h.group(1)!.length;
        widgets.add(Padding(
          padding: EdgeInsets.only(top: widgets.isEmpty ? 0 : 10, bottom: 6),
          child: Text(
            h.group(2)!.replaceAll('**', ''),
            style: TextStyle(
              fontFamily: 'Playfair',
              fontWeight: FontWeight.w700,
              fontSize: level <= 2 ? 19 : 17,
              color: cs.primary,
            ),
          ),
        ));
        continue;
      }
      final bullet = RegExp(r'^([-*•]|\d+[.)])\s+(.*)$').firstMatch(t);
      if (bullet != null) {
        flushPara();
        final marker = bullet.group(1)!;
        widgets.add(Padding(
          padding: const EdgeInsets.only(bottom: 6, left: 4),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SizedBox(
                width: 22,
                child: Text(
                  RegExp(r'\d').hasMatch(marker) ? marker : '•',
                  style: base.copyWith(color: context.kc.gold, fontWeight: FontWeight.w700),
                ),
              ),
              Expanded(child: _rich(context, bullet.group(2)!, base)),
            ],
          ),
        ));
        continue;
      }
      if (t.startsWith('>')) {
        flushPara();
        widgets.add(Container(
          margin: const EdgeInsets.only(bottom: 10),
          padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
          decoration: BoxDecoration(
            border: Border(left: BorderSide(color: context.kc.gold, width: 3)),
            color: context.kc.ayahHighlight,
          ),
          child: _rich(context, t.replaceFirst(RegExp(r'^>\s?'), ''), base.copyWith(fontStyle: FontStyle.italic)),
        ));
        continue;
      }
      if (RegExp(r'^(-{3,}|\*{3,})$').hasMatch(t)) {
        flushPara();
        widgets.add(const OrnamentDivider());
        continue;
      }
      para.add(t);
    }
    flushPara();
    final column = Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: widgets);
    return selectable ? SelectionArea(child: column) : column;
  }

  Widget _rich(BuildContext context, String text, TextStyle base) {
    final spans = <InlineSpan>[];
    final re = RegExp(r'(\*\*[^*]+\*\*|\*[^*]+\*|[؀-ۿ][؀-ۿ\sً-ٰٟۚۖۗۛۙ]*[؀-ۿً-ٟ])');
    var last = 0;
    for (final m in re.allMatches(text)) {
      if (m.start > last) spans.add(TextSpan(text: text.substring(last, m.start)));
      final s = m.group(0)!;
      if (s.startsWith('**')) {
        spans.add(TextSpan(text: s.substring(2, s.length - 2), style: const TextStyle(fontWeight: FontWeight.w700)));
      } else if (s.startsWith('*')) {
        spans.add(TextSpan(text: s.substring(1, s.length - 1), style: const TextStyle(fontStyle: FontStyle.italic)));
      } else {
        spans.add(TextSpan(
          text: s,
          style: TextStyle(fontFamily: 'Amiri', fontSize: (base.fontSize ?? 16) * 1.3, color: context.kc.arabicText),
        ));
      }
      last = m.end;
    }
    if (last < text.length) spans.add(TextSpan(text: text.substring(last)));
    return Text.rich(TextSpan(style: base, children: spans));
  }
}

/// Küçük bilgi rozeti.
class InfoPill extends StatelessWidget {
  const InfoPill(this.label, {super.key, this.icon, this.color});

  final String label;
  final IconData? icon;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final c = color ?? context.cs.primary;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
      decoration: BoxDecoration(
        color: c.withValues(alpha: 0.10),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: c.withValues(alpha: 0.25)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[Icon(icon, size: 13, color: c), const SizedBox(width: 4)],
          Text(label, style: TextStyle(fontSize: 12, color: c, fontWeight: FontWeight.w600)),
        ],
      ),
    );
  }
}

/// Geniş ekranlarda içeriğin okunabilir genişlikte kalmasını sağlar.
class ReadableWidth extends StatelessWidget {
  const ReadableWidth({super.key, required this.child, this.maxWidth = 820});
  final Widget child;
  final double maxWidth;

  @override
  Widget build(BuildContext context) => Center(
        child: ConstrainedBox(constraints: BoxConstraints(maxWidth: maxWidth), child: child),
      );
}
