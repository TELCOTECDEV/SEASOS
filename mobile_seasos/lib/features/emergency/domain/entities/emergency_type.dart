import 'package:flutter/material.dart';
import 'package:mobile_seasos/services/language_service.dart';

class EmergencyType {
  final String code;
  final String labelKey;
  final String descriptionKey;
  final IconData icon;
  final Color color;

  const EmergencyType({
    required this.code,
    required this.labelKey,
    required this.descriptionKey,
    required this.icon,
    required this.color,
  });

  /// Obtenir le label traduit
  String getLabel(LanguageService lang) => lang.get(labelKey);

  /// Obtenir la description traduite
  String getDescription(LanguageService lang) => lang.get(descriptionKey);
}

// 📝 Liste complète des types d'urgences
const List<EmergencyType> emergencyTypes = [
  EmergencyType(
    code: 'RESCUE',
    labelKey: 'rescue',
    descriptionKey: 'rescue_desc',
    icon: Icons.directions_boat,
    color: Colors.red,
  ),
  EmergencyType(
    code: 'FIRE',
    labelKey: 'fire',
    descriptionKey: 'fire_desc',
    icon: Icons.local_fire_department,
    color: Colors.orange,
  ),
  EmergencyType(
    code: 'MEDICAL',
    labelKey: 'medical',
    descriptionKey: 'medical_desc',
    icon: Icons.health_and_safety,
    color: Colors.yellow,
  ),
  EmergencyType(
    code: 'OTHER',
    labelKey: 'other',
    descriptionKey: 'other_desc',
    icon: Icons.sailing,
    color: Colors.deepOrange,
  ),
];
