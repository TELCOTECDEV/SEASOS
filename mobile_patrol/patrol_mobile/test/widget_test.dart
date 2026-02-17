import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';

import 'package:patrol_mobile/controllers/maritime_controller.dart';
import 'package:patrol_mobile/main.dart';

void main() {
  testWidgets('Login screen is displayed', (WidgetTester tester) async {
    await tester.pumpWidget(
      ChangeNotifierProvider(
        create: (_) => MaritimeController(),
        child: const MaritimeApp(),
      ),
    );
    expect(find.text('SE CONNECTER'), findsOneWidget);
  });
}
