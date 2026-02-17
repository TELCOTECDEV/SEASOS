import 'package:mobile_seasos/features/boat/domain/entities/boat.dart';

class BoatModel extends Boat {
  BoatModel({
    required super.serialNumber,
    required super.name,
    required super.type,
    required super.ownerName,
    required super.ownerCin,
    required super.ownerPhone,
    required super.ownerEmail,
    required super.ownerPassword,
    required super.ownerAddress,
    super.nationality = 'TUNISIAN',
    super.identityType = 'CIN',
    super.status = 'unavailable',
    super.isActive = false,
    super.specifications,
  });

  factory BoatModel.fromBoat(Boat boat) {
    return BoatModel(
      serialNumber: boat.serialNumber,
      name: boat.name,
      type: boat.type,
      ownerName: boat.ownerName,
      ownerCin: boat.ownerCin,
      ownerPhone: boat.ownerPhone,
      ownerEmail: boat.ownerEmail,
      ownerPassword: boat.ownerPassword,
      ownerAddress: boat.ownerAddress,
      nationality: boat.nationality,
      identityType: boat.identityType,
      status: boat.status,
      isActive: boat.isActive,
      specifications: boat.specifications,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'fullname': ownerName,
      'email': ownerEmail,
      'password': ownerPassword,
      'phone': ownerPhone,
      'address': ownerAddress,
      'nationality': nationality,
      'identityType': identityType,
      'identityNumber': ownerCin,
      'serialNumber': serialNumber,
      'name': name,
      'type': type,
      if (specifications != null && !specifications!.isEmpty)
        'specifications': specifications!.toMap(),
    };
  }

  Map<String, dynamic> toJson() => toMap();
}
