import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import 'core/background/patrol_background_worker.dart';
import 'controllers/maritime_controller.dart';
import 'views/login_view.dart';
import 'views/maritime_dashboard.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await PatrolBackgroundWorker.initialize();
  runApp(
    ChangeNotifierProvider(
      create: (_) => MaritimeController(),
      child: const MaritimeApp(),
    ),
  );
}

class MaritimeApp extends StatelessWidget {
  const MaritimeApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Tunis Maritime Patrol',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF0D47A1)),
        useMaterial3: true,
        appBarTheme: const AppBarTheme(
          backgroundColor: Colors.white,
          elevation: 0,
          centerTitle: false,
        ),
      ),
      home: Consumer<MaritimeController>(
        builder: (_, controller, __) {
          if (controller.inspector != null) {
            return const MaritimeDashboard();
          }
          return const LoginView();
        },
      ),
    );
  }
}
