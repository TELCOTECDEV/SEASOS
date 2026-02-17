import 'package:flutter/foundation.dart';

import '../../models/auth_user.dart';
import '../../services/auth_service.dart';

enum AuthStage {
  unauthenticated,
  loading,
  authenticated,
  pending,
  rejected,
}

class AuthController extends ChangeNotifier {
  final AuthService _authService;

  AuthController({AuthService? authService}) : _authService = authService ?? AuthService();

  AuthStage _stage = AuthStage.unauthenticated;
  AuthUser? _user;
  String? _token;
  String? _message;

  AuthStage get stage => _stage;
  AuthUser? get user => _user;
  String? get token => _token;
  String? get message => _message;

  bool get isAuthenticated => _stage == AuthStage.authenticated;

  Future<bool> login(String email, String password) async {
    _stage = AuthStage.loading;
    _message = null;
    notifyListeners();

    try {
      final result = await _authService.login(email: email, password: password);
      _user = result.user;
      _token = result.token;

      final status = result.user.verificationStatus.toUpperCase();
      if (status == 'PENDING') {
        _stage = AuthStage.pending;
        _message = 'Compte en attente de validation administrateur.';
        notifyListeners();
        return false;
      }
      if (status == 'REJECTED') {
        _stage = AuthStage.rejected;
        _message = 'Compte refuse. Veuillez contacter l administration.';
        notifyListeners();
        return false;
      }

      _stage = AuthStage.authenticated;
      notifyListeners();
      return true;
    } catch (e) {
      final msg = e.toString().replaceFirst('Exception: ', '').trim();
      if (msg.toLowerCase().contains('attente')) {
        _stage = AuthStage.pending;
      } else if (msg.toLowerCase().contains('refuse')) {
        _stage = AuthStage.rejected;
      } else {
        _stage = AuthStage.unauthenticated;
      }
      _message = msg;
      notifyListeners();
      return false;
    }
  }

  void logout() {
    _user = null;
    _token = null;
    _message = null;
    _stage = AuthStage.unauthenticated;
    notifyListeners();
  }

  void resetToLogin() {
    _message = null;
    _stage = AuthStage.unauthenticated;
    notifyListeners();
  }
}
