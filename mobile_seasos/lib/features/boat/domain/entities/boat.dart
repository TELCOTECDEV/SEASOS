import 'boat_specifications.dart';

class Boat {
  final String serialNumber;
  final String name;
  final String type;

  final String ownerName;
  final String ownerCin;
  final String ownerPhone;
  final String ownerEmail;
  final String ownerPassword;
  final String ownerAddress;
  final String nationality; // TUNISIAN | FOREIGN
  final String identityType; // CIN | PASSPORT

  final String? status;
  final bool? isActive;
  final BoatSpecifications? specifications;

  Boat({
    required this.serialNumber,
    required this.name,
    required this.type,
    required this.ownerName,
    required this.ownerCin,
    required this.ownerPhone,
    required this.ownerEmail,
    required this.ownerPassword,
    required this.ownerAddress,
    this.nationality = 'TUNISIAN',
    this.identityType = 'CIN',
    this.status = 'unavailable',
    this.isActive = false,
    this.specifications,
  });
}
