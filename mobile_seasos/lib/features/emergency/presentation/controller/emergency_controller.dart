import 'dart:typed_data';

import 'package:geolocator/geolocator.dart';
import 'package:mobile_seasos/features/emergency/data/datasources/emergency_sms_datasource.dart';
import 'package:mobile_seasos/features/emergency/domain/entities/emergency.dart';
import 'package:mobile_seasos/features/emergency/domain/usecases/send_emergency_usecase.dart';

class EmergencyController {
  final SendEmergencyUseCase sendEmergency;
  final EmergencySmsDatasource smsDatasource;

  EmergencyController({
    required this.sendEmergency,
    required this.smsDatasource,
  });

  Future<String> trigger({
    required String phone,
    required String type,
    String? tripId,
  }) async {
    Position position;
    try {
      position = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
        ),
      );
    } catch (_) {
      final last = await Geolocator.getLastKnownPosition();
      if (last == null) {
        throw Exception('Impossible de recuperer la position GPS');
      }
      position = last;
    }

    final emergency = Emergency(
      latitude: position.latitude,
      longitude: position.longitude,
      phone: phone,
      type: type,
      tripId: tripId,
    );

    return sendEmergency.execute(emergency);
  }

  Future<void> updateOptionalInfo({
    required String urgencyId,
    String? boatSize,
    String? persons,
    String? description,
    Uint8List? image,
    Uint8List? video,
  }) async {
    await sendEmergency.updateOptionalInfo(
      emergencyId: urgencyId,
      boatSize: boatSize,
      numberOfPeople: persons,
      description: description,
      image: image,
      video: video,
    );
  }
}
