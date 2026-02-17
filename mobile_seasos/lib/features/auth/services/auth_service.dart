import 'dart:convert';
import 'package:flutter/foundation.dart';

import 'package:http/http.dart' as http;

import 'package:mobile_seasos/globals.dart' as globals;
import '../models/auth_user.dart';

class AuthService {
  final http.Client _client;

  AuthService({http.Client? client}) : _client = client ?? http.Client();

  Future<({AuthUser user, String token})> login({
    required String email,
    required String password,
  }) async {
    final uri = Uri.parse('${globals.url}/api/auth/login');
    debugPrint('[AuthService] POST $uri');
    final response = await _client.post(
      uri,
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'email': email.trim(),
        'password': password.trim(),
      }),
    );

    final body = response.body.isNotEmpty ? jsonDecode(response.body) : <String, dynamic>{};

    if (response.statusCode >= 200 && response.statusCode < 300) {
      final userMap = (body is Map<String, dynamic> ? body['user'] : null);
      final token = (body is Map<String, dynamic> ? body['token'] : null)?.toString() ?? '';
      if (userMap is Map<String, dynamic> && token.isNotEmpty) {
        return (user: AuthUser.fromJson(userMap), token: token);
      }
      throw Exception('Reponse login invalide');
    }

    final message = body is Map<String, dynamic>
        ? (body['message']?.toString() ?? 'Login echoue')
        : 'Login echoue';
    throw Exception(message);
  }
}
