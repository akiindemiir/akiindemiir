import 'package:material_ui/material_ui.dart';

class AiSettingsScreen extends StatelessWidget {
  const AiSettingsScreen({super.key});
  static Route<void> route() => MaterialPageRoute(builder: (_) => const AiSettingsScreen());

  @override
  Widget build(BuildContext context) => const Scaffold(body: Center(child: Text('AI')));
}
