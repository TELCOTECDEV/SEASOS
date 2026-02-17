import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:flutter/material.dart';
import '../errors/failure.dart';

class ApiClient {
  final String baseUrl;
  final http.Client _client;

  ApiClient({
    required this.baseUrl,
    http.Client? client,
  }) : _client = client ?? http.Client();

  // ============================================
  // 📤 POST - JSON
  // ============================================
  Future<Map<String, dynamic>> post({
    required String endpoint,
    required Map<String, dynamic> body,
  }) async {
    try {
      debugPrint('📤 POST: $baseUrl$endpoint');
      debugPrint('📋 Body: ${jsonEncode(body)}');

      final response = await _client.post(
        Uri.parse('$baseUrl$endpoint'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode(body),
      );

      debugPrint('📊 Status: ${response.statusCode}');
      debugPrint('📋 Response: ${response.body}');

      if (response.statusCode == 201 || response.statusCode == 200) {
        return jsonDecode(response.body);
      } else {
        throw Exception(
          'Server error ${response.statusCode}: ${response.body}',
        );
      }
    } catch (e) {
      debugPrint('❌ POST Error: $e');
      throw NetworkFailure('Erreur réseau: $e');
    }
  }

  // ============================================
  // 🔄 PUT - JSON
  // ============================================
  Future<Map<String, dynamic>> put({
    required String endpoint,
    required Map<String, dynamic> body,
  }) async {
    try {
      debugPrint('🔄 PUT: $baseUrl$endpoint');
      debugPrint('📋 Body: ${jsonEncode(body)}');

      final response = await _client.put(
        Uri.parse('$baseUrl$endpoint'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode(body),
      );

      debugPrint('📊 Status: ${response.statusCode}');
      debugPrint('📋 Response: ${response.body}');

      if (response.statusCode == 200 || response.statusCode == 204) {
        if (response.body.isEmpty) {
          return {'success': true};
        }
        return jsonDecode(response.body);
      } else {
        throw Exception(
          'Server error ${response.statusCode}: ${response.body}',
        );
      }
    } catch (e) {
      debugPrint('❌ PUT Error: $e');
      throw NetworkFailure('Erreur réseau: $e');
    }
  }

  // ============================================
  // 📤 POST - Multipart (pour fichiers)
  // ============================================
  Future<http.StreamedResponse> postMultipart({
    required String endpoint,
    required Map<String, String> fields,
    required List<http.MultipartFile> files,
  }) async {
    try {
      debugPrint('📤 POST MULTIPART: $baseUrl$endpoint');

      final uri = Uri.parse('$baseUrl$endpoint');
      final request = http.MultipartRequest('POST', uri);

      request.fields.addAll(fields);
      request.files.addAll(files);

      return await request.send();
    } catch (e) {
      debugPrint('❌ MULTIPART Error: $e');
      throw NetworkFailure('Erreur réseau: $e');
    }
  }

  // ============================================
  // 🔌 GET
  // ============================================
  Future<Map<String, dynamic>> get({
    required String endpoint,
  }) async {
    try {
      debugPrint('🔍 GET: $baseUrl$endpoint');

      final response = await _client.get(
        Uri.parse('$baseUrl$endpoint'),
        headers: {'Content-Type': 'application/json'},
      );

      debugPrint('📊 Status: ${response.statusCode}');
      debugPrint('📋 Response: ${response.body}');

      if (response.statusCode == 200) {
        return jsonDecode(response.body);
      } else {
        throw Exception(
          'Server error ${response.statusCode}: ${response.body}',
        );
      }
    } catch (e) {
      debugPrint('❌ GET Error: $e');
      throw NetworkFailure('Erreur réseau: $e');
    }
  }

  // ============================================
  // 🗑️ DELETE
  // ============================================
  Future<void> delete({
    required String endpoint,
  }) async {
    try {
      debugPrint('🗑️ DELETE: $baseUrl$endpoint');

      final response = await _client.delete(
        Uri.parse('$baseUrl$endpoint'),
        headers: {'Content-Type': 'application/json'},
      );

      debugPrint('📊 Status: ${response.statusCode}');

      if (response.statusCode != 200 && response.statusCode != 204) {
        throw Exception(
          'Server error ${response.statusCode}: ${response.body}',
        );
      }
    } catch (e) {
      debugPrint('❌ DELETE Error: $e');
      throw NetworkFailure('Erreur réseau: $e');
    }
  }
}