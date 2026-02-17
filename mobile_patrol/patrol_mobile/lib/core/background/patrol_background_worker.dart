import 'dart:convert';
import 'dart:ui';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:geolocator/geolocator.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import 'package:workmanager/workmanager.dart';

import '../config/env.dart';

class PatrolBackgroundWorker {
  static const String _taskUniqueName = 'patrol_background_tracking';
  static const String _taskName = 'patrol_background_tracking_task';

  static bool get _isSupportedPlatform {
    if (kIsWeb) return false;
    return defaultTargetPlatform == TargetPlatform.android ||
        defaultTargetPlatform == TargetPlatform.iOS;
  }

  @pragma('vm:entry-point')
  static void callbackDispatcher() {
    Workmanager().executeTask((task, inputData) async {
      WidgetsFlutterBinding.ensureInitialized();
      DartPluginRegistrant.ensureInitialized();

      try {
        final prefs = await SharedPreferences.getInstance();
        final token = prefs.getString('access_token');
        if (token == null || token.isEmpty) {
          return true;
        }

        final serviceEnabled = await Geolocator.isLocationServiceEnabled();
        if (!serviceEnabled) {
          return true;
        }

        final permission = await Geolocator.checkPermission();
        final isAllowed = permission == LocationPermission.always ||
            permission == LocationPermission.whileInUse;
        if (!isAllowed) {
          return true;
        }

        final position = await Geolocator.getCurrentPosition(
          desiredAccuracy: LocationAccuracy.high,
          timeLimit: const Duration(seconds: 20),
        );

        final base = Env.baseUrl.endsWith('/') ? Env.baseUrl : '${Env.baseUrl}/';
        final uri = Uri.parse('${base}mobile/positions');

        await http
            .post(
              uri,
              headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer $token',
              },
              body: jsonEncode({
                'lat': position.latitude,
                'lng': position.longitude,
                'accuracy': position.accuracy,
                if (position.speed >= 0) 'speed': position.speed,
                'deviceTime': position.timestamp.toUtc().toIso8601String(),
                'source': 'SCHEDULED_PING',
                if (Env.patrolBoatId.isNotEmpty) 'boatId': Env.patrolBoatId,
              }),
            )
            .timeout(const Duration(seconds: 20));
      } catch (_) {
        // Keep task resilient to transient failures.
      }

      return true;
    });
  }

  static Future<void> initialize() async {
    if (!_isSupportedPlatform) return;
    await Workmanager().initialize(
      callbackDispatcher,
      isInDebugMode: false,
    );
  }

  static Future<void> start() async {
    if (!_isSupportedPlatform) return;
    await Workmanager().registerPeriodicTask(
      _taskUniqueName,
      _taskName,
      frequency: const Duration(minutes: 15),
      existingWorkPolicy: ExistingPeriodicWorkPolicy.keep,
      constraints: Constraints(
        networkType: NetworkType.connected,
      ),
    );
  }

  static Future<void> stop() async {
    if (!_isSupportedPlatform) return;
    await Workmanager().cancelByUniqueName(_taskUniqueName);
  }
}
