import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';
import 'package:mobile_seasos/core/constants/api_client.dart';
import 'package:mobile_seasos/globals.dart' as globals;
import 'dart:typed_data';
import 'package:mobile_seasos/core/errors/failure.dart';
import '../models/boat_model.dart';

class BoatRemoteDataSource {
  final ApiClient apiClient;
  BoatRemoteDataSource(this.apiClient);

  Future<void> registerBoat(
    BoatModel boat,
    List<Uint8List> pdfFiles,
    {String? authToken}
  ) async {
    try {
      final isOwnerSession = authToken != null && authToken.trim().isNotEmpty;
      final request = http.MultipartRequest(
        'POST',
        Uri.parse(
          isOwnerSession
              ? '${globals.url}/api/boats/owner/add'
              : '${globals.url}/api/auth/register-owner',
        ),
      );

      if (isOwnerSession) {
        request.headers['Authorization'] = 'Bearer ${authToken!.trim()}';
      } else {
        request.fields['fullname'] = boat.ownerName;
        request.fields['email'] = boat.ownerEmail;
        request.fields['password'] = boat.ownerPassword;
        request.fields['phone'] = boat.ownerPhone;
        request.fields['address'] = boat.ownerAddress;
        request.fields['nationality'] = boat.nationality;
        request.fields['identityType'] = boat.identityType;
        request.fields['identityNumber'] = boat.ownerCin;
      }

      request.fields['serialNumber'] = boat.serialNumber;
      request.fields['name'] = boat.name;
      request.fields['type'] = boat.type;
      request.fields['ownerPhone'] = boat.ownerPhone;

      if (boat.specifications != null && boat.specifications!.toMap().isNotEmpty) {
        final specs = boat.specifications!.toMap();
        specs.forEach((key, value) {
          if (value != null) {
            request.fields['specifications.$key'] = value.toString();
          }
        });
      }

      for (int i = 0; i < pdfFiles.length; i++) {
        final bytes = pdfFiles[i];

        request.files.add(
          http.MultipartFile.fromBytes(
            isOwnerSession ? 'files' : 'boatDocuments',
            bytes,
            filename: 'boat_doc_${DateTime.now().millisecondsSinceEpoch}_$i.pdf',
            contentType: MediaType('application', 'pdf'),
          ),
        );

        if (!isOwnerSession && i == 0) {
          request.files.add(
            http.MultipartFile.fromBytes(
              'identityDocument',
              bytes,
              filename: 'identity_${DateTime.now().millisecondsSinceEpoch}.pdf',
              contentType: MediaType('application', 'pdf'),
            ),
          );
        }
      }

      final response = await request.send();
      if (response.statusCode != 201) {
        final responseBody = await response.stream.bytesToString();
        throw ServerFailure(
          'Erreur enregistrement bateau (${response.statusCode}): $responseBody',
        );
      }
    } catch (e) {
      throw ServerFailure('Erreur lors de l enregistrement bateau: $e');
    }
  }
}
