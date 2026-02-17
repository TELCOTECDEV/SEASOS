import 'package:mobile_seasos/features/boat/domain/entities/boat.dart';
import 'package:mobile_seasos/features/boat/domain/usecases/register_boat_usecase.dart';
import 'dart:typed_data';

class BoatController {
  final RegisterBoatUseCase registerBoat;

  BoatController(this.registerBoat);
  Future<void> submit  ({
    required Boat boat,
    required List<Uint8List> files,
    String? authToken,
  }) async {
    return await registerBoat.call(boat, files, authToken: authToken);
  }
}
