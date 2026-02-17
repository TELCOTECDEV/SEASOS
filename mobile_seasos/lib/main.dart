import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:provider/provider.dart';

import 'services/language_service.dart';
import 'features/emergency/data/datasources/emergency_sms_datasource.dart';
import 'features/emergency/data/datasources/emergency_remote_datasource.dart';
import 'features/emergency/data/repository/emergency_repository_impl.dart';
import 'features/emergency/domain/usecases/send_emergency_usecase.dart';
import 'features/emergency/presentation/controller/emergency_controller.dart';
import 'features/emergency/presentation/pages/home_page.dart';
import 'core/utils/connectivity_utils.dart';

import 'features/boat/data/datasource/boat_remote_datasource.dart';
import 'features/boat/data/services/boat_service.dart';
import 'features/boat/domain/usecases/register_boat_usecase.dart';
import 'features/boat/presentation/controller/boat_controller.dart';
import 'core/constants/api_client.dart';
import 'package:mobile_seasos/features/emergency/data/datasources/emergency_call_datasource.dart';

import 'features/auth/presentation/controller/auth_controller.dart';
import 'features/auth/presentation/pages/auth_entry_page.dart';
import 'features/auth/presentation/pages/pending_review_page.dart';
import 'package:mobile_seasos/globals.dart' as globals;

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  final client = http.Client();
  final emergencyRepository = EmergencyRepositoryImpl(
    remote: EmergencyRemoteDatasource(client),
    sms: EmergencySmsDatasource(),
    connectivity: ConnectivityUtils(),
    call: EmergencyCallDatasource(),
  );

  final sendEmergencyUseCase = SendEmergencyUseCase(emergencyRepository);

  final emergencyController = EmergencyController(
    sendEmergency: sendEmergencyUseCase,
    smsDatasource: EmergencySmsDatasource(),
  );

  final languageService = LanguageService();
  await languageService.load();

  final boatApiClient = ApiClient(baseUrl: globals.url);
  final boatRemoteDataSource = BoatRemoteDataSource(boatApiClient);
  final boatService = BoatService(boatRemoteDataSource);
  final registerBoatUseCase = RegisterBoatUseCase(boatService);
  final boatController = BoatController(registerBoatUseCase);

  final authController = AuthController();

  runApp(
    MultiProvider(
      providers: [
        ChangeNotifierProvider<LanguageService>.value(value: languageService),
        Provider<EmergencyController>.value(value: emergencyController),
        Provider<BoatController>.value(value: boatController),
        ChangeNotifierProvider<AuthController>.value(value: authController),
      ],
      child: SeaSOSApp(
        controller: emergencyController,
        boatController: boatController,
      ),
    ),
  );
}

class SeaSOSApp extends StatelessWidget {
  final EmergencyController controller;
  final BoatController boatController;

  const SeaSOSApp({
    super.key,
    required this.controller,
    required this.boatController,
  });

  @override
  Widget build(BuildContext context) {
    return Consumer2<LanguageService, AuthController>(
      builder: (context, languageService, auth, _) {
        Widget home;
        switch (auth.stage) {
          case AuthStage.loading:
            home = const Scaffold(
              body: Center(child: CircularProgressIndicator()),
            );
            break;
          case AuthStage.authenticated:
            home = HomePage(
              controller: controller,
              controllerBoat: boatController,
            );
            break;
          case AuthStage.pending:
            home = PendingReviewPage(
              title: 'Compte en attente',
              message:
                  auth.message ??
                  'Votre dossier est en cours de validation par l administration.',
              onBack: auth.resetToLogin,
            );
            break;
          case AuthStage.rejected:
            home = PendingReviewPage(
              title: 'Compte refuse',
              message:
                  auth.message ??
                  'Votre dossier a ete refuse. Contactez l administration.',
              onBack: auth.resetToLogin,
            );
            break;
          case AuthStage.unauthenticated:
            home = const AuthEntryPage();
            break;
        }

        return MaterialApp(
          key: ValueKey(auth.stage),
          debugShowCheckedModeBanner: false,
          title: 'SeaSOS',
          theme: ThemeData(primarySwatch: Colors.blue, useMaterial3: true),
          home: home,
          builder: (context, child) {
            return Directionality(
              textDirection: languageService.textDirection,
              child: child!,
            );
          },
          locale: languageService.locale,
        );
      },
    );
  }
}
