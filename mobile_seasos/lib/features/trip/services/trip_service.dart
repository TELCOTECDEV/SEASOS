import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:mobile_seasos/globals.dart' as globals;

import '../models/trip_boat_option.dart';

class TripService {
  final http.Client _client;

  TripService({http.Client? client}) : _client = client ?? http.Client();

  Map<String, String> _headers(String token) => {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer $token',
      };

  Future<List<TripBoatOption>> getMyBoats(String token) async {
    final uri = Uri.parse('${globals.url}/api/boats/mine');
    final response = await _client.get(uri, headers: _headers(token));

    if (response.statusCode != 200) {
      throw Exception('Impossible de charger les bateaux (${response.statusCode})');
    }

    final body = response.body.isNotEmpty ? jsonDecode(response.body) : {};
    final boatsRaw = (body is Map<String, dynamic> ? body['boats'] : null);
    if (boatsRaw is! List) return [];

    return boatsRaw
        .whereType<Map<String, dynamic>>()
        .map(TripBoatOption.fromJson)
        .toList();
  }

  Future<Map<String, dynamic>?> getActiveTrip(String token) async {
    final uri = Uri.parse('${globals.url}/api/trips/active');
    final response = await _client.get(uri, headers: _headers(token));

    if (response.statusCode != 200) {
      throw Exception('Impossible de charger la sortie active (${response.statusCode})');
    }

    final body = response.body.isNotEmpty ? jsonDecode(response.body) : {};
    if (body is Map<String, dynamic>) {
      final trip = body['trip'];
      if (trip is Map<String, dynamic>) return trip;
    }
    return null;
  }

  Future<Map<String, dynamic>> startTrip({
    required String token,
    required String boatId,
    required String departurePort,
    required int passengerCount,
    required int estimatedDaysAtSea,
  }) async {
    final uri = Uri.parse('${globals.url}/api/trips/start');
    final response = await _client.post(
      uri,
      headers: _headers(token),
      body: jsonEncode({
        'boatId': boatId,
        'departurePort': departurePort,
        'passengerCount': passengerCount,
        'estimatedDaysAtSea': estimatedDaysAtSea,
      }),
    );

    final body = response.body.isNotEmpty ? jsonDecode(response.body) : {};
    if (response.statusCode != 201) {
      final message = body is Map<String, dynamic>
          ? (body['message']?.toString() ?? 'Echec demarrage sortie')
          : 'Echec demarrage sortie';
      throw Exception(message);
    }

    if (body is Map<String, dynamic>) return body;
    throw Exception('Reponse invalide');
  }

  Future<Map<String, dynamic>> endTrip({
    required String token,
    required String tripId,
  }) async {
    final uri = Uri.parse('${globals.url}/api/trips/$tripId/end');
    final response = await _client.patch(
      uri,
      headers: _headers(token),
    );

    final body = response.body.isNotEmpty ? jsonDecode(response.body) : {};
    if (response.statusCode != 200) {
      final message = body is Map<String, dynamic>
          ? (body['message']?.toString() ?? 'Echec cloture sortie')
          : 'Echec cloture sortie';
      throw Exception(message);
    }

    if (body is Map<String, dynamic>) return body;
    throw Exception('Reponse invalide');
  }
}
