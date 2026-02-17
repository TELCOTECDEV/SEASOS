import '../core/network/api_client.dart';
import '../core/config/env.dart';
import '../models/emergency_alert.dart';
import '../models/emergency_status.dart';
import 'package:http/http.dart' as http;

class EmergencyService {
  EmergencyService({ApiClient? apiClient})
      : _apiClient = apiClient ?? ApiClient();

  final ApiClient _apiClient;

  Future<EmergencyAlert?> getAssignedEmergency() async {
    final json = await _apiClient.get('/mobile/emergencies/active');
    final emergency = json['emergency'];
    if (emergency is Map<String, dynamic>) {
      return EmergencyAlert.fromJson(emergency);
    }
    return null;
  }

  Future<EmergencyAlert> updateEmergencyStatus({
    required String emergencyId,
    required EmergencyStatus status,
    String? reportNote,
  }) async {
    final json = await _apiClient.patch(
      '/mobile/emergencies/$emergencyId/status',
      body: {
        'status': emergencyStatusToString(status),
        if (reportNote != null && reportNote.isNotEmpty)
          'reportNote': reportNote,
      },
    );

    final emergency = json['emergency'];
    if (emergency is Map<String, dynamic>) {
      return EmergencyAlert.fromJson(emergency);
    }
    throw Exception('Invalid emergency payload');
  }

  Future<void> declineAssignedEmergency(String emergencyId) async {
    await _apiClient.patch('/mobile/emergencies/$emergencyId/decline');
  }

  Future<EmergencyAlert> submitValidationReport({
    required String emergencyId,
    required String reportNote,
    List<String> mediaPaths = const [],
  }) async {
    final files = <http.MultipartFile>[];
    for (final path in mediaPaths) {
      final trimmed = path.trim();
      if (trimmed.isEmpty) continue;
      files.add(await http.MultipartFile.fromPath('media', trimmed));
    }

    final json = await _apiClient.multipart(
      'PATCH',
      '/mobile/emergencies/$emergencyId/report',
      fields: {'reportNote': reportNote.trim()},
      files: files,
    );

    final emergency = json['emergency'];
    if (emergency is Map<String, dynamic>) {
      return EmergencyAlert.fromJson(emergency);
    }
    throw Exception('Invalid emergency payload');
  }

  Future<void> sendPosition({
    required double latitude,
    required double longitude,
    required double accuracy,
    double? speed,
    DateTime? deviceTime,
  }) async {
    await _apiClient.post(
      '/mobile/positions',
      body: {
        'lat': latitude,
        'lng': longitude,
        'accuracy': accuracy,
        if (speed != null) 'speed': speed,
        'deviceTime': (deviceTime ?? DateTime.now().toUtc()).toIso8601String(),
        'source': 'GPS_STREAM',
        if (Env.patrolBoatId.isNotEmpty) 'boatId': Env.patrolBoatId,
      },
    );
  }
}
