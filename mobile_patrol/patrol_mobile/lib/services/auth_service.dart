import '../core/network/api_client.dart';
import '../core/storage/token_storage.dart';
import '../models/inspector.dart';

class AuthService {
  AuthService({
    ApiClient? apiClient,
    TokenStorage? tokenStorage,
  })  : _apiClient = apiClient ?? ApiClient(tokenStorage: tokenStorage),
        _tokenStorage = tokenStorage ?? TokenStorage();

  final ApiClient _apiClient;
  final TokenStorage _tokenStorage;

  Future<Inspector> login({
    required String email,
    required String password,
  }) async {
    final json = await _apiClient.post(
      '/auth/login',
      body: {
        'email': email,
        'password': password,
      },
    );

    final token =
        (json['token'] ?? json['accessToken'] ?? '').toString().trim();
    if (token.isNotEmpty) {
      await _tokenStorage.saveAccessToken(token);
    }

    final inspector = Inspector.fromJson(
      (json['user'] ?? json['inspector'] ?? <String, dynamic>{})
          as Map<String, dynamic>,
    );

    if (inspector.role.toUpperCase() != 'INSPECTOR') {
      await _tokenStorage.clear();
      throw Exception('Acces mobile reserve au role INSPECTOR.');
    }

    return inspector;
  }

  Future<Inspector?> getCurrentInspector() async {
    final accessToken = await _tokenStorage.getAccessToken();
    if (accessToken == null || accessToken.isEmpty) {
      return null;
    }

    final json = await _apiClient.get('/auth/me');
    final inspector = Inspector.fromJson(
      (json['user'] ?? json['inspector'] ?? <String, dynamic>{})
          as Map<String, dynamic>,
    );

    if (inspector.role.toUpperCase() != 'INSPECTOR') {
      await _tokenStorage.clear();
      return null;
    }

    return inspector;
  }

  Future<void> logout() async {
    try {
      await _apiClient.post('/auth/logout');
    } catch (_) {
      // Ignore network error on local logout.
    }
    await _tokenStorage.clear();
  }
}
