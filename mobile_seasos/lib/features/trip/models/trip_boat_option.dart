class TripBoatOption {
  final String id;
  final String name;
  final String serialNumber;
  final bool isActive;

  const TripBoatOption({
    required this.id,
    required this.name,
    required this.serialNumber,
    required this.isActive,
  });

  factory TripBoatOption.fromJson(Map<String, dynamic> json) {
    return TripBoatOption(
      id: (json['_id'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      serialNumber: (json['serialNumber'] ?? '').toString(),
      isActive: json['isActive'] == true,
    );
  }
}
