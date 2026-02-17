import 'dart:io';

import 'package:connectivity_plus/connectivity_plus.dart';

class ConnectivityUtils {
  static const Duration _timeout = Duration(seconds: 3);

  Future<bool> isConnected() async {
    try {
      final connectivityResults = await Connectivity().checkConnectivity();
      final hasNetwork = connectivityResults.any(
        (result) => result != ConnectivityResult.none,
      );
      if (!hasNetwork) {
        return false;
      }

      final result = await InternetAddress.lookup(
        'google.com',
      ).timeout(_timeout);
      return result.isNotEmpty && result.first.rawAddress.isNotEmpty;
    } catch (_) {
      return false;
    }
  }
}
