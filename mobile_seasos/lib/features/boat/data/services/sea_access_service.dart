import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:mobile_seasos/globals.dart' as globals;
import '../models/owner_boat_item.dart';

class SeaAccessService {
  final http.Client _client;

  SeaAccessService({http.Client? client}) : _client = client ?? http.Client();

  Map<String, String> _headers(String token) => {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer $token',
  };

  Future<List<OwnerBoatItem>> getMyBoats(String token) async {
    final uri = Uri.parse('${globals.url}/api/boats/mine');
    final response = await _client.get(uri, headers: _headers(token));
    if (response.statusCode != 200) {
      throw Exception(
        'Impossible de charger les bateaux (${response.statusCode})',
      );
    }

    final body = response.body.isNotEmpty ? jsonDecode(response.body) : {};
    final boatsRaw = (body is Map<String, dynamic>) ? body['boats'] : null;
    if (boatsRaw is! List) return [];

    return boatsRaw
        .whereType<Map<String, dynamic>>()
        .map(OwnerBoatItem.fromJson)
        .toList();
  }

  Future<void> requestSeaAccess({
    required String token,
    required String boatId,
    required String departurePort,
    required DateTime departureTime,
    required int passengerCount,
    required int estimatedDaysAtSea,
    String? note,
  }) async {
    final uri = Uri.parse(
      '${globals.url}/api/boats/owner/$boatId/request-sea-access',
    );
    final response = await _client.patch(
      uri,
      headers: _headers(token),
      body: jsonEncode({
        'departurePort': departurePort,
        'departureTime': departureTime.toIso8601String(),
        'passengerCount': passengerCount,
        'estimatedDaysAtSea': estimatedDaysAtSea,
        if (note != null && note.trim().isNotEmpty) 'note': note.trim(),
      }),
    );

    if (response.statusCode != 200) {
      final body = response.body.isNotEmpty ? jsonDecode(response.body) : {};
      final message = body is Map<String, dynamic>
          ? (body['message']?.toString() ?? 'Echec demande acces a la mer')
          : 'Echec demande acces a la mer';
      throw Exception(message);
    }
  }

  Future<void> requestBoatCorrection({
    required String token,
    required String boatId,
    required String note,
    String? correctedName,
    String? correctedType,
    String? correctedOwnerPhone,
  }) async {
    final uri = Uri.parse(
      '${globals.url}/api/boats/owner/$boatId/request-correction',
    );
    final payload = <String, dynamic>{'note': note.trim()};
    if (correctedName != null && correctedName.trim().isNotEmpty) {
      payload['name'] = correctedName.trim();
    }
    if (correctedType != null && correctedType.trim().isNotEmpty) {
      payload['type'] = correctedType.trim();
    }
    if (correctedOwnerPhone != null && correctedOwnerPhone.trim().isNotEmpty) {
      payload['ownerPhone'] = correctedOwnerPhone.trim();
    }

    final response = await _client.patch(
      uri,
      headers: _headers(token),
      body: jsonEncode(payload),
    );

    if (response.statusCode != 200) {
      final body = response.body.isNotEmpty ? jsonDecode(response.body) : {};
      final message = body is Map<String, dynamic>
          ? (body['message']?.toString() ?? 'Echec demande de clarification')
          : 'Echec demande de clarification';
      throw Exception(message);
    }
  }

  Future<void> generateSeaAccessPermitPdf({
    required String token,
    required String boatId,
  }) async {
    final uri = Uri.parse(
      '${globals.url}/api/boats/owner/$boatId/sea-access-permit-pdf',
    );
    final response = await _client.get(uri, headers: _headers(token));
    if (response.statusCode != 200) {
      String message = 'Echec generation PDF';
      try {
        final body = response.body.isNotEmpty ? jsonDecode(response.body) : {};
        if (body is Map<String, dynamic>) {
          message = body['message']?.toString() ?? message;
        }
      } catch (_) {}
      throw Exception(message);
    }
  }
}
