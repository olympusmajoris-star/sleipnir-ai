// Native stub. The web helper is not compiled into Android/iOS.
import 'package:flutter/widgets.dart';
class SleipnirRagnarokWebPreview extends StatelessWidget {
  const SleipnirRagnarokWebPreview({super.key, this.onNavigate});
  final Future<void> Function(String target)? onNavigate;
  @override
  Widget build(BuildContext context) => const SizedBox.shrink();
}
