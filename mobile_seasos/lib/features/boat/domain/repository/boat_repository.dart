import '../entities/boat.dart';
import 'dart:typed_data';

abstract class BoatRepository {
  Future<void> registerBoat(Boat boat, List<Uint8List> files, {String? authToken});
}
