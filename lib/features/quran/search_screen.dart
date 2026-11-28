import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../core/settings.dart';
import '../../data/quran_repository.dart';
import '../../widgets/common.dart';
import 'reader_screen.dart';

/// Meal, okunuş ve Arapça metinde arama. "2:255" gibi doğrudan ayete gidilebilir.
class SearchScreen extends StatefulWidget {
  const SearchScreen({super.key});

  static Route<void> route() => MaterialPageRoute(builder: (_) => const SearchScreen());

  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  final _controller = TextEditingController();
  final List<SearchHit> _hits = [];
  StreamSubscription<SearchHit>? _sub;
  Timer? _debounce;
  bool _searching = false;
  String _last = '';

  static const _examples = ['sabır', 'rahmet', 'cennet', 'anne baba', 'rızık', '2:255', 'الصبر'];

  @override
  void dispose() {
    _sub?.cancel();
    _debounce?.cancel();
    _controller.dispose();
    super.dispose();
  }

  void _onChanged(String v) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 350), () => _search(v));
  }

  void _search(String q) {
    if (q.trim() == _last) return;
    _last = q.trim();
    _sub?.cancel();
    setState(() {
      _hits.clear();
      _searching = q.trim().length >= 2;
    });
    if (!_searching) return;
    final quran = context.read<QuranRepository>();
    final s = context.read<AppSettings>();
    final mealId = s.mealId == 'diyanet_resmi' ? 'diyanet' : s.mealId;
    _sub = quran.search(q, mealId: mealId).listen(
          (hit) => setState(() => _hits.add(hit)),
          onDone: () => setState(() => _searching = false),
        );
  }

  @override
  Widget build(BuildContext context) {
    final quran = context.read<QuranRepository>();
    final cs = context.cs;
    return Scaffold(
      appBar: AppBar(
        title: TextField(
          controller: _controller,
          autofocus: true,
          onChanged: _onChanged,
          onSubmitted: _search,
          style: TextStyle(color: context.kc.onHeader),
          cursorColor: context.kc.gold,
          decoration: InputDecoration(
            hintText: 'Kelime, okunuş, Arapça veya 2:255',
            hintStyle: TextStyle(color: context.kc.onHeader.withValues(alpha: 0.6)),
            border: InputBorder.none,
            enabledBorder: InputBorder.none,
            focusedBorder: InputBorder.none,
            filled: false,
          ),
        ),
        actions: [
          if (_controller.text.isNotEmpty)
            IconButton(
              icon: const Icon(Icons.clear),
              onPressed: () {
                _controller.clear();
                _search('');
              },
            ),
        ],
      ),
      body: ReadableWidth(
        child: Column(
          children: [
            if (_searching) const LinearProgressIndicator(),
            if (_controller.text.trim().length < 2)
              Expanded(
                child: ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    Text('Örnek aramalar', style: context.tt.titleSmall),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        for (final e in _examples)
                          ActionChip(
                            label: Text(e),
                            onPressed: () {
                              _controller.text = e;
                              _search(e);
                            },
                          ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    Text(
                      'Arama; seçili meal, Türkçe okunuş ve harekesiz Arapça metin üzerinde yapılır. '
                      'Şapkalı harfler (â, î, û) ve büyük-küçük harf farkı önemsenmez.',
                      style: TextStyle(color: cs.onSurface.withValues(alpha: 0.65)),
                    ),
                  ],
                ),
              )
            else
              Expanded(
                child: _hits.isEmpty && !_searching
                    ? const MessageView(icon: Icons.search_off, title: 'Sonuç bulunamadı')
                    : ListView.separated(
                        padding: const EdgeInsets.all(12),
                        itemCount: _hits.length + 1,
                        separatorBuilder: (_, _) => const SizedBox(height: 8),
                        itemBuilder: (context, i) {
                          if (i == 0) {
                            return Text(
                              '${_hits.length}${_hits.length >= 300 ? '+' : ''} sonuç',
                              style: TextStyle(color: cs.onSurface.withValues(alpha: 0.6)),
                            );
                          }
                          final h = _hits[i - 1];
                          final meta = quran.surah(h.ayah.surah);
                          return Card(
                            child: InkWell(
                              borderRadius: BorderRadius.circular(18),
                              onTap: () => Navigator.of(context).push(ReaderScreen.route(h.ayah.surah, ayah: h.ayah.number)),
                              child: Padding(
                                padding: const EdgeInsets.all(14),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.stretch,
                                  children: [
                                    Text(
                                      '${meta.name} ${h.ayah.surah}:${h.ayah.number}',
                                      style: TextStyle(fontWeight: FontWeight.w700, color: cs.primary),
                                    ),
                                    const SizedBox(height: 4),
                                    ArabicText(h.ayah.arabic, scale: 0.78),
                                    if (h.field == SearchField.okunus && h.ayah.okunus != null)
                                      Text(h.ayah.okunus!, style: TextStyle(fontStyle: FontStyle.italic, color: cs.primary)),
                                    _Highlighted(text: h.ayah.meal ?? '', query: _last),
                                  ],
                                ),
                              ),
                            ),
                          );
                        },
                      ),
              ),
          ],
        ),
      ),
    );
  }
}

class _Highlighted extends StatelessWidget {
  const _Highlighted({required this.text, required this.query});
  final String text;
  final String query;

  @override
  Widget build(BuildContext context) {
    final q = query.trim();
    if (q.isEmpty) return Text(text);
    final lower = text.toLowerCase();
    final idx = lower.indexOf(q.toLowerCase());
    if (idx < 0) return Text(text, style: const TextStyle(height: 1.5));
    return Text.rich(
      TextSpan(
        style: const TextStyle(height: 1.5),
        children: [
          TextSpan(text: text.substring(0, idx)),
          TextSpan(
            text: text.substring(idx, idx + q.length),
            style: TextStyle(backgroundColor: context.kc.ayahHighlight, fontWeight: FontWeight.w700),
          ),
          TextSpan(text: text.substring(idx + q.length)),
        ],
      ),
    );
  }
}
