import 'package:mobile_seasos/features/emergency/domain/entities/emergency.dart';
import 'package:mobile_seasos/features/emergency/domain/repositories/emergency_repository.dart';
import 'dart:typed_data';

class SendEmergencyUseCase {

  final EmergencyRepository repository;

  SendEmergencyUseCase(this.repository);

  Future<String> execute(Emergency emergency) {
    return repository.sendEmergency(emergency);
  }

  Future<String> updateOptionalInfo({
    required String emergencyId,
    String? boatSize,
    String? numberOfPeople,
    String? description,
     Uint8List? image,      
     Uint8List? video,  
  }) {
    return repository.updateOptionalInfo(
      emergencyId,
      boatSize ?? '',
      numberOfPeople ?? '',
      description ?? '',
      image ,
      video ,
    );
  }
}

