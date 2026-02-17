class Emergency {
  
  final double latitude;
  final double longitude;
  final String phone;
  final String type;
  final String? tripId;

  Emergency({
    required this.latitude,
    required this.longitude,
    required this.phone,
    required this.type,
    this.tripId,
  });

  Map<String, dynamic> toJson() => {
    "latitude": latitude,
    "longitude": longitude,
    "num_tel": phone,
    "type": type,
    if (tripId != null && tripId!.isNotEmpty) "tripId": tripId,
  };
}
