import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:mobile_seasos/globals.dart' as globals;
import 'package:mobile_seasos/features/emergency/domain/entities/emergency.dart';
import 'package:flutter/material.dart';
import 'dart:typed_data';
import 'package:http_parser/http_parser.dart';
class EmergencyRemoteDatasource {
  final http.Client client;

  EmergencyRemoteDatasource(this.client);

  Future<String> send(Emergency emergency) async {
    debugPrint('═════════════════════════════════════════════════════');
    debugPrint('🌐 [DATASOURCE] send() APPELÉ');
    debugPrint('═════════════════════════════════════════════════════');

    try {
      // 1️⃣ Vérifier l'objet Emergency
      debugPrint('📦 Emergency object:');
      debugPrint('   latitude: ${emergency.latitude}');
      debugPrint('   longitude: ${emergency.longitude}');
      debugPrint('   phone: ${emergency.phone}');
      debugPrint('   type: ${emergency.type}');

      // 2️⃣ Vérifier la sérialisation
      final jsonBody = emergency.toJson();
      debugPrint('📝 Emergency.toJson():');
      debugPrint('   $jsonBody');

      final encodedBody = jsonEncode(jsonBody);
      debugPrint('✅ Encoded body:');
      debugPrint('   $encodedBody');

      // 3️⃣ Vérifier l'URL
      final url = Uri.parse('${globals.url}/api/urgences/');
      // 4️⃣ Vérifier les headers
      const headers = {'Content-Type': 'application/json'};
      final response = await client.post(
        url,
        headers: headers,
        body: encodedBody
      );

      // 6️⃣ Vérifier la réponse
      debugPrint('═════════════════════════════════════════════════════');
      debugPrint('📊 RÉPONSE REÇUE');
      debugPrint('═════════════════════════════════════════════════════');
      debugPrint('Status Code: ${response.statusCode}');
      debugPrint('Response body: ${response.body}');
      debugPrint('Response headers: ${response.headers}');

      // 7️⃣ Traiter la réponse
      if (response.statusCode == 201) {
        debugPrint('✅ Status 201 - SUCCESS');
        
        try {
          final data = jsonDecode(response.body);
          debugPrint('📦 Parsed JSON: $data');
          
          final id = data['id'] ?? 
                     data['urgencyId'] ?? 
                     data['ID'] ?? 
                     response.body.trim();
          return id;
        } catch (e) {
          debugPrint('⚠️ Erreur parsing JSON: $e');
          debugPrint('📤 Retour du body brut: ${response.body.trim()}');
          
          return response.body.trim();
        }
      } else {
        debugPrint('❌ Status ${response.statusCode} - ERROR');
        throw Exception('Server error ${response.statusCode}: ${response.body}');
      }
    } catch (e) {
      debugPrint('═════════════════════════════════════════════════════');
      debugPrint('🔴 EXCEPTION DANS send()');
      debugPrint('═════════════════════════════════════════════════════');
      debugPrint('Type: ${e.runtimeType}');
      debugPrint('Message: $e');
      debugPrint('═════════════════════════════════════════════════════');
      rethrow;
    }
  }

Future<void> updateOptionalInfo({
    required String urgencyId,
    String? boatSize,
    String? numberOfPeople,
    String? description,
    Uint8List? image,      // ✅ NOUVEAU
    Uint8List? video,      // ✅ NOUVEAU
  }) async {
    debugPrint('═══════════════════════════════════════════════════');
    debugPrint('🌐 [DATASOURCE] updateOptionalInfo() APPELÉ');
    debugPrint('═══════════════════════════════════════════════════');

    try {
      // 🔴 IMPORTANT : Si y'a des fichiers, utiliser MULTIPART !
      if (image != null || video != null) {
        await _updateWithMultipart(
          urgencyId: urgencyId,
          boatSize: boatSize,
          numberOfPeople: numberOfPeople,
          description: description,
          image: image,
          video: video,
        );
      } else {
        // Sinon, utiliser JSON classique
        await _updateWithJson(
          urgencyId: urgencyId,
          boatSize: boatSize,
          numberOfPeople: numberOfPeople,
          description: description,
        );
      }

      debugPrint('✅ updateOptionalInfo() succès');
    } catch (e) {
      debugPrint('❌ Erreur: $e');
      rethrow;
    }
  }

  // ✅ JSON simple (sans fichiers)
  Future<void> _updateWithJson({
    required String urgencyId,
    String? boatSize,
    String? numberOfPeople,
    String? description,
  }) async {
    final body = {
      if (boatSize != null && boatSize.isNotEmpty)
        'boatSize': int.tryParse(boatSize),
      if (numberOfPeople != null && numberOfPeople.isNotEmpty)
        'numberOfPeople': int.tryParse(numberOfPeople),
      if (description != null && description.isNotEmpty)
        'description': description,
    };

    if (body.isEmpty) {
      debugPrint('⚠️ Aucune donnée à envoyer');
      return;
    }

    debugPrint('📤 Mode JSON');
    debugPrint('   Body: ${jsonEncode(body)}');

    final url = Uri.parse('${globals.url}/api/urgences/$urgencyId/descriptions');
    debugPrint('   URL: $url');

    final response = await client.patch(
      url,
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode(body),
    );

    debugPrint('   Status: ${response.statusCode}');

    if (response.statusCode != 200 && response.statusCode != 204) {
      throw Exception('Server error ${response.statusCode}: ${response.body}');
    }
  }

  // ✅ MULTIPART (avec fichiers image/vidéo)
  Future<void> _updateWithMultipart({
    required String urgencyId,
    String? boatSize,
    String? numberOfPeople,
    String? description,
    Uint8List? image,
    Uint8List? video,
  }) async {
    debugPrint('📤 Mode MULTIPART');

    final url = Uri.parse('${globals.url}/api/urgences/$urgencyId/descriptions');
    final request = http.MultipartRequest('PATCH', url);

    // ✅ Ajouter les champs texte
    if (boatSize != null && boatSize.isNotEmpty) {
      request.fields['boatSize'] = boatSize;
      debugPrint('   boatSize: $boatSize');
    }

    if (numberOfPeople != null && numberOfPeople.isNotEmpty) {
      request.fields['numberOfPeople'] = numberOfPeople;
      debugPrint('   numberOfPeople: $numberOfPeople');
    }

    if (description != null && description.isNotEmpty) {
      request.fields['description'] = description;
      debugPrint('   description: $description');
    }

    // ✅ Ajouter l'image
    if (image != null) {
      request.files.add(
        http.MultipartFile.fromBytes(
          'image',
          image,
          filename: 'urgence_${DateTime.now().millisecondsSinceEpoch}.jpg',
          contentType: MediaType('image', 'jpeg'),
        ),
      );
      debugPrint('   image: ${image.length} bytes');
    }

    // ✅ Ajouter la vidéo
    if (video != null) {
      request.files.add(
        http.MultipartFile.fromBytes(
          'video',
          video,
          filename: 'urgence_${DateTime.now().millisecondsSinceEpoch}.mp4',
          contentType: MediaType('video', 'mp4'),
        ),
      );
      debugPrint('   video: ${video.length} bytes (MAX 5s)');
    }

    debugPrint('   URL: $url');
    debugPrint('   Envoi...');

    final response = await request.send();

    debugPrint('   Status: ${response.statusCode}');
    final responseBody = await response.stream.bytesToString();
    debugPrint('   Response: $responseBody');

    if (response.statusCode != 200 && response.statusCode != 204) {
      throw Exception('Server error ${response.statusCode}: $responseBody');
    }
  }

}