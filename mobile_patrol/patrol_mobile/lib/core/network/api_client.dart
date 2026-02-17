import 'dart:convert';

import 'package:http/http.dart' as http;

import '../config/env.dart';
import '../storage/token_storage.dart';
import 'api_exception.dart';

class ApiClient {
  ApiClient({
    http.Client? httpClient,
    TokenStorage? tokenStorage,
  })  : _httpClient = httpClient ?? http.Client(),
        _tokenStorage = tokenStorage ?? TokenStorage();

  final http.Client _httpClient;
  final TokenStorage _tokenStorage;

  Future<Map<String, dynamic>> get(String path) async {
    final response = await _httpClient
        .get(await _buildUri(path), headers: await _buildHeaders())
        .timeout(const Duration(seconds: 20));
    return _decodeResponse(response);
  }

  Future<Map<String, dynamic>> post(
    String path, {
    Map<String, dynamic>? body,
  }) async {
    final response = await _httpClient
        .post(
          await _buildUri(path),
          headers: await _buildHeaders(),
          body: jsonEncode(body ?? <String, dynamic>{}),
        )
        .timeout(const Duration(seconds: 20));
    return _decodeResponse(response);
  }

  Future<Map<String, dynamic>> patch(
    String path, {
    Map<String, dynamic>? body,
  }) async {
    final response = await _httpClient
        .patch(
          await _buildUri(path),
          headers: await _buildHeaders(),
          body: jsonEncode(body ?? <String, dynamic>{}),
        )
        .timeout(const Duration(seconds: 20));
    return _decodeResponse(response);
  }

  Future<Map<String, dynamic>> multipart(
    String method,
    String path, {
    Map<String, String>? fields,
    List<http.MultipartFile>? files,
  }) async {
    final request = http.MultipartRequest(method, await _buildUri(path));
    request.headers.addAll(await _buildMultipartHeaders());
    if (fields != null && fields.isNotEmpty) {
      request.fields.addAll(fields);
    }
    if (files != null && files.isNotEmpty) {
      request.files.addAll(files);
    }

    final streamed =
        await _httpClient.send(request).timeout(const Duration(seconds: 45));
    final response = await http.Response.fromStream(streamed);
    return _decodeResponse(response);
  }

  Future<Uri> _buildUri(String path) async {
    final base = Env.baseUrl.endsWith('/') ? Env.baseUrl : '${Env.baseUrl}/';
    final cleanPath = path.startsWith('/') ? path.substring(1) : path;
    return Uri.parse('$base$cleanPath');
  }

  Future<Map<String, String>> _buildHeaders() async {
    final token = await _tokenStorage.getAccessToken();
    return {
      'Content-Type': 'application/json',
      if (token != null && token.isNotEmpty) 'Authorization': 'Bearer $token',
    };
  }

  Future<Map<String, String>> _buildMultipartHeaders() async {
    final token = await _tokenStorage.getAccessToken();
    return {
      if (token != null && token.isNotEmpty) 'Authorization': 'Bearer $token',
    };
  }

  Map<String, dynamic> _decodeResponse(http.Response response) {
    final responseBody =
        response.body.isEmpty ? <String, dynamic>{} : jsonDecode(response.body);

    if (response.statusCode >= 200 && response.statusCode < 300) {
      if (responseBody is Map<String, dynamic>) {
        return responseBody;
      }
      return {'data': responseBody};
    }

    final message = responseBody is Map<String, dynamic>
        ? (responseBody['message'] ?? 'Request failed').toString()
        : 'Request failed';
    throw ApiException(message, statusCode: response.statusCode);
  }
}
