import 'package:mobile_seasos/core/utils/connectivity_utils.dart';
import 'package:mobile_seasos/features/emergency/data/datasources/emergency_remote_datasource.dart';
import 'package:mobile_seasos/features/emergency/data/datasources/emergency_sms_datasource.dart';
import 'package:mobile_seasos/features/emergency/domain/entities/emergency.dart';
import 'package:mobile_seasos/features/emergency/domain/repositories/emergency_repository.dart';
import 'dart:typed_data';
import 'package:flutter/foundation.dart';
import 'package:mobile_seasos/features/emergency/data/datasources/emergency_call_datasource.dart';

class EmergencyRepositoryImpl implements EmergencyRepository {
  final EmergencyRemoteDatasource remote;
  final EmergencySmsDatasource sms;
  final EmergencyCallDatasource call;
  final ConnectivityUtils connectivity;

  EmergencyRepositoryImpl({
    required this.remote,
    required this.sms,
    required this.call,
    required this.connectivity,
  });



@override
Future<String> sendEmergency(Emergency emergency) async {
  try {
    if (await connectivity.isConnected()) {
      return await remote.send(emergency);
    }
  } catch (e) {
    // log serveur ici si besoin
  }

  //  Fallback SMS
    try {
      await sms.send(emergency);
      return 'temp-sms-${DateTime.now().millisecondsSinceEpoch}';
    } catch (e) {
      // continuer
    }

    // FALLBACK ULTIME : APPEL 193
    try {
      await call.call();
      return 'temp-call-${DateTime.now().millisecondsSinceEpoch}';
    } catch (e) {
      throw Exception('Impossible de contacter les secours');
    }
}


  @override
  Future<String> updateOptionalInfo(
    String emergencyId,
    String boatSize,
    String numberOfPeople,
    String description,
    Uint8List? image,      
    Uint8List? video,  
  ) async {
    if (await connectivity.isConnected()) {
      // 🔧 FIX #1 : AJOUTER await ICI !
      await remote.updateOptionalInfo(
        urgencyId: emergencyId,
        boatSize: boatSize,
        numberOfPeople: numberOfPeople,
        description: description,
        image : image,      
        video: video,  
      );
      return "successfully updated";
    } else {
      throw Exception('No internet connection');
    }
  }
}