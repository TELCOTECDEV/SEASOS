import 'package:url_launcher/url_launcher.dart';
import 'package:mobile_seasos/features/emergency/domain/entities/emergency.dart';

class EmergencySmsDatasource {
  static const String emergencyNumber = '80101919';

  Future<void> send(Emergency emergency) async {
    final message = _buildMessage(emergency);

    final Uri uri = Uri(
      scheme: 'sms',
      path: emergencyNumber,
      queryParameters: {
        'body': message,
      },
    );

    if (!await canLaunchUrl(uri)) {
      throw Exception('Impossible d\'ouvrir l\'application SMS');
    }

    await launchUrl(uri);
  }

  String _buildMessage(Emergency e) {
    return '''
🚨 URGENCE MARITIME 🚨
📞 Téléphone: ${e.phone}
🆘 Type: ${e.type}
📍 Position GPS:
Lat: ${e.latitude}
Lng: ${e.longitude}
⏰ ${DateTime.now().toIso8601String()}
''';
  }
}
