import 'package:url_launcher/url_launcher.dart';

class EmergencyCallDatasource {
  static const String emergencyNumber = '193';

  Future<void> call() async {
    final uri = Uri.parse('tel:$emergencyNumber');

    if (!await canLaunchUrl(uri)) {
      throw Exception('Impossible de passer l appel');
    }

    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }
}
