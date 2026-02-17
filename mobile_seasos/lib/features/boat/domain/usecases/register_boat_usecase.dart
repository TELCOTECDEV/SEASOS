import '../entities/boat.dart';
import 'dart:typed_data';
import 'package:mobile_seasos/features/boat/domain/repository/boat_repository.dart';
class RegisterBoatUseCase {

  final BoatRepository repository;

  RegisterBoatUseCase(this.repository);

  Future<void> call(Boat boat, List<Uint8List> files, {String? authToken}) async
  { // 🔹 Validations
    if (boat.serialNumber.isEmpty) {
      throw Exception('Serial number is required');
    }
    if (boat.name.isEmpty) {
      throw Exception('Boat name is required');
    }
    if (boat.type.isEmpty) {
      throw Exception('Boat type is required');
    }
    if (boat.ownerName.isEmpty) {
      throw Exception('Owner name is required');
    }
    if (boat.ownerCin.isEmpty) {
      throw Exception('Owner CIN is required');
    }
    if (boat.ownerPhone.isEmpty) {
      throw Exception('Owner phone is required');
    }
    if (files.isEmpty) {
      throw Exception('At least one file is required');
    }
    return repository.registerBoat(boat, files, authToken: authToken);
  }

}
