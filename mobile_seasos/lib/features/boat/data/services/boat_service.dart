import 'package:mobile_seasos/features/boat/domain/entities/boat.dart';
import 'package:mobile_seasos/features/boat/domain/repository/boat_repository.dart';
import 'package:mobile_seasos/features/boat/data/datasource/boat_remote_datasource.dart';
import 'package:mobile_seasos/features/boat/data/models/boat_model.dart';
import 'dart:typed_data';

class BoatService implements BoatRepository {
  final BoatRemoteDataSource remote;

  BoatService(this.remote);

  @override
  Future<void> registerBoat(Boat boat, List<Uint8List> files, {String? authToken}) async {
    final model = BoatModel.fromBoat(boat);
    return await remote.registerBoat(model, files, authToken: authToken);
  }
}
