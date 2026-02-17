import 'package:mobile_seasos/features/emergency/domain/entities/emergency.dart';
import 'dart:typed_data';

abstract class EmergencyRepository {
  Future<String> sendEmergency(Emergency emergency);
  Future<String> updateOptionalInfo(String emergencyId, String boatSize, 
  String numberOfPeople, String description,Uint8List? image,Uint8List? video,);
}
