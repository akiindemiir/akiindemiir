import 'package:flutter/services.dart' show LogicalKeyboardKey;
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../data/content_models.dart';
import '../../data/content_repository.dart';
import '../../widgets/common.dart';
import '../../widgets/dua_card.dart';
import '../../widgets/ornaments.dart';
import 'namaz_steps.dart';
import 'posture_figure.dart';

/// Namaz rehberi: vakitlere göre namazlar ve adım adım kılınışı.
class NamazGuideScreen extends StatelessWidget {
  const NamazGuideScreen({super.key, this.initialVakit});

  final String? initialVakit;

  static Route<void> route({String? vakit}) =>
      MaterialPageRoute(builder: (_) => NamazGuideScreen(initialVakit: vakit));

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<NamazGuide>(
      future: context.read<ContentRepository>().namazGuide(),
      builder: (context, snap) {
        if (!snap.hasData) return const Scaffold(body: LoadingView());
        final g = snap.data!;
        final tabs = [
          for (final v in g.vakitler) (v.name.replaceAll(' Namazı', ''), _VakitTab(vakit: v)),
          for (final s in g.special) (s.name.replaceAll(' Namazı', ''), _SpecialTab(namaz: s)),
        ];
        final initial = initialVakit == null ? 0 : g.vakitler.indexWhere((v) => v.id == initialVakit).clamp(0, tabs.length - 1);
        return DefaultTabController(
          length: tabs.length,
          initialIndex: initial,
          child: Scaffold(
            appBar: AppBar(
              title: const Text('Namaz Rehberi'),
              flexibleSpace: const OrnamentBackground(child: SizedBox.expand()),
              bottom: TabBar(
                isScrollable: true,
                tabAlignment: TabAlignment.start,
                labelColor: context.kc.onHeader,
                unselectedLabelColor: context.kc.onHeader.withValues(alpha: 0.7),
                indicatorColor: context.kc.gold,
                tabs: [for (final t in tabs) Tab(text: t.$1)],
              ),
            ),
            body: TabBarView(children: [for (final t in tabs) t.$2]),
          ),
        );
      },
    );
  }
}

class _VakitTab extends StatelessWidget {
  const _VakitTab({required this.vakit});
  final NamazVakit vakit;

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    return ReadableWidth(
      child: ListView(
        padding: const EdgeInsets.all(12),
        children: [
          Text(vakit.description, style: TextStyle(color: cs.onSurface.withValues(alpha: 0.8), height: 1.45)),
          const SizedBox(height: 4),
          Text('Toplam ${vakit.totalRekat} rekât', style: TextStyle(color: context.kc.gold, fontWeight: FontWeight.w600)),
          const SizedBox(height: 10),
          for (final p in vakit.prayers)
            Card(
              margin: const EdgeInsets.only(bottom: 10),
              child: ListTile(
                contentPadding: const EdgeInsets.fromLTRB(16, 8, 12, 8),
                leading: CircleAvatar(
                  backgroundColor: cs.primary.withValues(alpha: 0.1),
                  child: Text('${p.rekat}', style: TextStyle(color: cs.primary, fontWeight: FontWeight.w700)),
                ),
                title: Text(p.name, style: const TextStyle(fontWeight: FontWeight.w600)),
                subtitle: Text('${p.rekat} rekât · ${p.kind.label}${p.cemaat ? ' · cemaatle' : ''}'),
                trailing: const Icon(Icons.play_circle_outline),
                onTap: () => Navigator.of(context).push(NamazStepperScreen.route(
                  title: '${vakit.name.replaceAll(' Namazı', '')} – ${p.name}',
                  steps: buildNamazSteps(p),
                  rekatCount: p.rekat,
                )),
              ),
            ),
          const SizedBox(height: 6),
          _Notice(
            vakit.id == 'cuma'
                ? "Cuma'nın farzı imamla birlikte kılınır; hutbe farzdan önce okunur. Diyanet uygulamasında son "
                    'sünnetten sonra zuhr-i âhir (4) ve vaktin sünneti (2) de kılınır.'
                : "Cemaatle kılarken imama uyan kişi Sübhâneke'den sonra susar; Fâtiha ve sureyi imam okur. "
                    'Rükû, secde ve oturuşlardaki dualar herkes tarafından okunur.',
          ),
        ],
      ),
    );
  }
}

class _SpecialTab extends StatelessWidget {
  const _SpecialTab({required this.namaz});
  final SpecialNamaz namaz;

  @override
  Widget build(BuildContext context) {
    return ReadableWidth(
      child: ListView(
        padding: const EdgeInsets.all(12),
        children: [
          Text(namaz.description, style: TextStyle(color: context.cs.onSurface.withValues(alpha: 0.8), height: 1.45)),
          const SizedBox(height: 10),
          FilledButton.icon(
            icon: const Icon(Icons.play_arrow),
            label: const Text('Adım adım göster'),
            onPressed: () => Navigator.of(context).push(NamazStepperScreen.route(title: namaz.name, steps: namaz.steps)),
          ),
          const SizedBox(height: 12),
          for (final (i, s) in namaz.steps.indexed)
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: CircleAvatar(radius: 14, child: Text('${i + 1}', style: const TextStyle(fontSize: 12))),
              title: Text(s.title),
              subtitle: s.text == null ? null : Text(s.text!),
            ),
        ],
      ),
    );
  }
}

class _Notice extends StatelessWidget {
  const _Notice(this.text);
  final String text;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: context.cs.primary.withValues(alpha: 0.06),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(Icons.info_outline, size: 20, color: context.kc.gold),
            const SizedBox(width: 10),
            Expanded(child: Text(text, style: const TextStyle(height: 1.45, fontSize: 13.5))),
          ],
        ),
      );
}

/// Namazı adım adım gösteren ekran.
class NamazStepperScreen extends StatefulWidget {
  const NamazStepperScreen({super.key, required this.title, required this.steps, this.rekatCount});

  final String title;
  final List<NamazStep> steps;
  final int? rekatCount;

  static Route<void> route({required String title, required List<NamazStep> steps, int? rekatCount}) =>
      MaterialPageRoute(builder: (_) => NamazStepperScreen(title: title, steps: steps, rekatCount: rekatCount));

  @override
  State<NamazStepperScreen> createState() => _NamazStepperScreenState();
}

class _NamazStepperScreenState extends State<NamazStepperScreen> {
  final _page = PageController();
  int _index = 0;
  bool _woman = false;

  @override
  void dispose() {
    _page.dispose();
    super.dispose();
  }

  void _go(int i) {
    if (i < 0 || i >= widget.steps.length) return;
    _page.animateToPage(i, duration: const Duration(milliseconds: 260), curve: Curves.easeOut);
  }

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    final step = widget.steps[_index];
    final last = _index == widget.steps.length - 1;
    return CallbackShortcuts(
      bindings: {
        const SingleActivator(LogicalKeyboardKey.arrowRight): () => _go(_index + 1),
        const SingleActivator(LogicalKeyboardKey.arrowLeft): () => _go(_index - 1),
      },
      child: Focus(
        autofocus: true,
        child: Scaffold(
          appBar: AppBar(
            title: Text(widget.title),
            flexibleSpace: const OrnamentBackground(child: SizedBox.expand()),
            actions: [
              Padding(
                padding: const EdgeInsets.only(right: 8),
                child: SegmentedButton<bool>(
                  segments: const [
                    ButtonSegment(value: false, label: Text('Erkek')),
                    ButtonSegment(value: true, label: Text('Kadın')),
                  ],
                  selected: {_woman},
                  showSelectedIcon: false,
                  style: ButtonStyle(
                    visualDensity: VisualDensity.compact,
                    foregroundColor: WidgetStatePropertyAll(context.kc.onHeader),
                  ),
                  onSelectionChanged: (v) => setState(() => _woman = v.first),
                ),
              ),
            ],
          ),
          body: Column(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 10, 16, 4),
                child: Row(
                  children: [
                    if (widget.rekatCount != null)
                      for (var r = 1; r <= widget.rekatCount!; r++)
                        Padding(
                          padding: const EdgeInsets.only(right: 6),
                          child: Chip(
                            visualDensity: VisualDensity.compact,
                            label: Text('$r. rekât'),
                            backgroundColor: step.rekat == r ? cs.primary.withValues(alpha: 0.15) : null,
                            side: BorderSide(color: step.rekat == r ? cs.primary : cs.outlineVariant),
                          ),
                        ),
                    const Spacer(),
                    Text('${_index + 1} / ${widget.steps.length}',
                        style: TextStyle(color: cs.onSurface.withValues(alpha: 0.6))),
                  ],
                ),
              ),
              LinearProgressIndicator(value: (_index + 1) / widget.steps.length, minHeight: 3),
              Expanded(
                child: PageView.builder(
                  controller: _page,
                  itemCount: widget.steps.length,
                  onPageChanged: (i) => setState(() => _index = i),
                  itemBuilder: (context, i) => _StepPage(step: widget.steps[i], woman: _woman),
                ),
              ),
              SafeArea(
                top: false,
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 6, 16, 10),
                  child: Row(
                    children: [
                      OutlinedButton.icon(
                        onPressed: _index == 0 ? null : () => _go(_index - 1),
                        icon: const Icon(Icons.chevron_left),
                        label: const Text('Geri'),
                      ),
                      const Spacer(),
                      FilledButton.icon(
                        onPressed: last
                            ? () {
                                Navigator.pop(context);
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(content: Text('Allah kabul etsin.')),
                                );
                              }
                            : () => _go(_index + 1),
                        icon: Icon(last ? Icons.check : Icons.chevron_right),
                        label: Text(last ? 'Tamamla' : 'İleri'),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StepPage extends StatelessWidget {
  const _StepPage({required this.step, required this.woman});
  final NamazStep step;
  final bool woman;

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    final kc = context.kc;
    return ReadableWidth(
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
        children: [
          Center(child: PostureFigure(posture: step.posture, size: 140)),
          const SizedBox(height: 4),
          Center(
            child: Text(postureLabel(step.posture),
                style: TextStyle(color: kc.gold, fontWeight: FontWeight.w600, letterSpacing: 0.3)),
          ),
          const SizedBox(height: 10),
          Text(step.title,
              textAlign: TextAlign.center,
              style: TextStyle(fontFamily: 'Playfair', fontSize: 22, fontWeight: FontWeight.w700, color: cs.primary)),
          if (step.text != null) ...[
            const SizedBox(height: 8),
            Text(step.text!, style: const TextStyle(height: 1.5, fontSize: 15.5)),
          ],
          const SizedBox(height: 10),
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              border: Border.all(color: cs.outlineVariant),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Row(
              children: [
                Icon(woman ? Icons.woman_outlined : Icons.man_outlined, color: kc.gold),
                const SizedBox(width: 8),
                Expanded(child: Text(postureNote(step.posture, woman: woman, beforeTekbir: step.title.startsWith('Niyet')), style: const TextStyle(height: 1.4))),
              ],
            ),
          ),
          const SizedBox(height: 12),
          for (final id in step.duaIds) DuaById(id: id),
        ],
      ),
    );
  }
}

/// Kimliğiyle bir duayı yükleyip kart olarak gösterir.
class DuaById extends StatelessWidget {
  const DuaById({super.key, required this.id, this.expanded = true});
  final String id;
  final bool expanded;

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<DuaText?>(
      future: context.read<ContentRepository>().duaById(id),
      builder: (context, snap) {
        final d = snap.data;
        if (d == null) return const SizedBox.shrink();
        return Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: DuaCard(dua: d, initiallyExpanded: expanded),
        );
      },
    );
  }
}
