import 'package:latlong2/latlong.dart';

import 'emergency_status.dart';

/// Modele representant une alerte d'urgence.
class EmergencyAlert {
  final String id;
  final String title;
  final String description;
  final LatLng location;
  final String? assignedInspectorId;
  final DateTime? assignedAt;
  final DateTime receivedAt;
  EmergencyStatus status;

  EmergencyAlert({
    required this.id,
    required this.title,
    required this.description,
    required this.location,
    this.assignedInspectorId,
    this.assignedAt,
    required this.receivedAt,
    this.status = EmergencyStatus.assigned,
  });

  factory EmergencyAlert.fromJson(Map<String, dynamic> json) {
    final position = json['position'];
    final lat = ((json['lat'] ??
                json['latitude'] ??
                (position is Map<String, dynamic> ? position['latitude'] : null) ??
                0) as num)
            .toDouble();
    final lng = ((json['lng'] ??
                json['longitude'] ??
                (position is Map<String, dynamic> ? position['longitude'] : null) ??
                0) as num)
            .toDouble();
    final assignedInspector = json['assignedInspector'];
    final assignedInspectorId = assignedInspector is Map<String, dynamic>
        ? (assignedInspector['_id'] ?? assignedInspector['id'])?.toString()
        : assignedInspector?.toString();
    return EmergencyAlert(
      id: (json['id'] ?? json['_id'] ?? '').toString(),
      title: (json['title'] ?? json['type'] ?? 'Urgence maritime').toString(),
      description: (json['description'] ?? '').toString(),
      location: LatLng(lat, lng),
      assignedInspectorId:
          assignedInspectorId != null && assignedInspectorId.isNotEmpty
              ? assignedInspectorId
              : null,
      assignedAt: DateTime.tryParse((json['assignedAt'] ?? '').toString()),
      receivedAt: DateTime.tryParse(
            (json['receivedAt'] ?? json['createdAt'] ?? '').toString(),
          ) ??
          DateTime.now().toUtc(),
      status: emergencyStatusFromString((json['status'] ?? 'assigned').toString()),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'title': title,
      'description': description,
      'lat': location.latitude,
      'lng': location.longitude,
      'assignedInspectorId': assignedInspectorId,
      'assignedAt': assignedAt?.toUtc().toIso8601String(),
      'receivedAt': receivedAt.toUtc().toIso8601String(),
      'status': emergencyStatusToString(status),
    };
  }
}
