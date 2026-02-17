class OwnerBoatItem {
  final String id;
  final String name;
  final String serialNumber;
  final String type;
  final bool isActive;
  final String seaAccessStatus;
  final String? ownerUserName;
  final String? ownerCin;
  final String? ownerPhone;
  final String? adminDeactivationNote;
  final String ownerCorrectionStatus;
  final String? ownerCorrectionNote;
  final DateTime? ownerCorrectionRequestedAt;
  final bool canRequestSeaAccess;
  final String? requestBlockReason;
  final String? seaAccessDeparturePort;
  final DateTime? seaAccessDepartureTime;
  final int? seaAccessPassengerCount;
  final int? seaAccessEstimatedDays;
  final DateTime? seaAccessPermitGeneratedAt;

  const OwnerBoatItem({
    required this.id,
    required this.name,
    required this.serialNumber,
    required this.type,
    required this.isActive,
    required this.seaAccessStatus,
    this.ownerUserName,
    this.ownerCin,
    this.ownerPhone,
    this.adminDeactivationNote,
    this.ownerCorrectionStatus = 'NONE',
    this.ownerCorrectionNote,
    this.ownerCorrectionRequestedAt,
    required this.canRequestSeaAccess,
    this.requestBlockReason,
    this.seaAccessDeparturePort,
    this.seaAccessDepartureTime,
    this.seaAccessPassengerCount,
    this.seaAccessEstimatedDays,
    this.seaAccessPermitGeneratedAt,
  });

  factory OwnerBoatItem.fromJson(Map<String, dynamic> json) {
    final status = (json['seaAccessStatus'] ?? 'NONE').toString().toUpperCase();
    final active = json['isActive'] == true;
    final canRequest =
        json['canRequestSeaAccess'] == true || (active && status != 'PENDING');
    return OwnerBoatItem(
      id: (json['_id'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      serialNumber: (json['serialNumber'] ?? '').toString(),
      type: (json['type'] ?? 'other').toString(),
      isActive: active,
      seaAccessStatus: status,
      ownerUserName: json['ownerUserName']?.toString(),
      ownerCin: json['ownerCin']?.toString(),
      ownerPhone: json['ownerPhone']?.toString(),
      adminDeactivationNote: json['adminDeactivationNote']?.toString(),
      ownerCorrectionStatus: (json['ownerCorrectionStatus'] ?? 'NONE')
          .toString()
          .toUpperCase(),
      ownerCorrectionNote: json['ownerCorrectionNote']?.toString(),
      ownerCorrectionRequestedAt: json['ownerCorrectionRequestedAt'] != null
          ? DateTime.tryParse(json['ownerCorrectionRequestedAt'].toString())
          : null,
      canRequestSeaAccess: canRequest,
      requestBlockReason: json['requestBlockReason']?.toString(),
      seaAccessDeparturePort: json['seaAccessDeparturePort']?.toString(),
      seaAccessDepartureTime: json['seaAccessDepartureTime'] != null
          ? DateTime.tryParse(json['seaAccessDepartureTime'].toString())
          : null,
      seaAccessPassengerCount: json['seaAccessPassengerCount'] is num
          ? (json['seaAccessPassengerCount'] as num).toInt()
          : int.tryParse('${json['seaAccessPassengerCount'] ?? ''}'),
      seaAccessEstimatedDays: json['seaAccessEstimatedDays'] is num
          ? (json['seaAccessEstimatedDays'] as num).toInt()
          : int.tryParse('${json['seaAccessEstimatedDays'] ?? ''}'),
      seaAccessPermitGeneratedAt: json['seaAccessPermitGeneratedAt'] != null
          ? DateTime.tryParse(json['seaAccessPermitGeneratedAt'].toString())
          : null,
    );
  }
}
