// lib/core/utils/validators.dart

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:mobile_seasos/services/language_service.dart';

class Validators {

  // Numéro de série : 6-10 caractères alphanumériques majuscules
  static String? Function(String?) serialNumber(BuildContext context) {
    return (String? value) {
      final lang = context.read<LanguageService>();
      
      if (value == null || value.isEmpty) {
        return lang.get('numero_serie_requis');
      }

      if (value.length < 6) {
        return lang.get('serie_min_caracteres');
      }

      if (value.length > 10) {
        return lang.get('serie_max_caracteres');
      }

      if (!RegExp(r'^[A-Z0-9]+$').hasMatch(value)) {
        return lang.get('serie_format');
      }

      return null;
    };
  }

  // Nom du bateau : 3-50 caractères, lettres et espaces uniquement
  static String? Function(String?) boatName(BuildContext context) {
    return (String? value) {
      final lang = context.read<LanguageService>();
      
      if (value == null || value.isEmpty) {
        return lang.get('nom_bateau_requis');
      }

      if (value.length < 3) {
        return lang.get('nom_min_caracteres');
      }

      if (value.length > 50) {
        return lang.get('nom_max_caracteres');
      }

      if (!RegExp(r'^[a-zA-Z\s]+$').hasMatch(value)) {
        return lang.get('nom_format');
      }

      return null;
    };
  }

  /// CIN : Exactement 8 chiffres
  static String? Function(String?) cin(BuildContext context) {
    return (String? value) {
      final lang = context.read<LanguageService>();
      
      if (value == null || value.isEmpty) {
        return lang.get('cin_requis');
      }

      if (value.length != 8) {
        return lang.get('cin_exact');
      }

      if (!RegExp(r'^[0-9]{8}$').hasMatch(value)) {
        return lang.get('cin_format');
      }

      return null;
    };
  }

  /// Téléphone : Format tunisien ou international
  static String? Function(String?) phone(BuildContext context) {
    return (String? value) {
      final lang = context.read<LanguageService>();
      
      if (value == null || value.isEmpty) {
        return lang.get('telephone_requis');
      }

      if (!RegExp(r'^(\+216|0)[0-9]{8}$|^[0-9]{8}$').hasMatch(value)) {
        return lang.get('telephone_format');
      }

      return null;
    };
  }

  /// Champ requis générique
  static String? Function(String?) requiredField(BuildContext context) {
    return (String? value) {
      final lang = context.read<LanguageService>();
      
      if (value == null || value.isEmpty) {
        return lang.get('champ_requis');
      }
      return null;
    };
  }

  ///  Longueur : 0-500 mètres
  static String? Function(String?) boatLength(BuildContext context) {
    return (String? value) {
      final lang = context.read<LanguageService>();
      
      if (value == null || value.isEmpty) {
        return null;
      }

      final num = double.tryParse(value);
      if (num == null) {
        return lang.get('longueur_invalide');
      }

      if (num < 0 || num > 500) {
        return lang.get('longueur_range');
      }

      return null;
    };
  }

  ///  Largeur : 0-200 mètres
  static String? Function(String?) boatWidth(BuildContext context) {
    return (String? value) {
      final lang = context.read<LanguageService>();
      
      if (value == null || value.isEmpty) {
        return null;
      }

      final num = double.tryParse(value);
      if (num == null) {
        return lang.get('longueur_invalide');
      }

      if (num < 0 || num > 200) {
        return lang.get('largeur_range');
      }

      return null;
    };
  }

  ///  Tirant d'eau : 0-100 mètres
  static String? Function(String?) boatDraft(BuildContext context) {
    return (String? value) {
      final lang = context.read<LanguageService>();
      
      if (value == null || value.isEmpty) {
        return null;
      }

      final num = double.tryParse(value);
      if (num == null) {
        return lang.get('longueur_invalide');
      }

      if (num < 0 || num > 100) {
        return lang.get('tirant_range');
      }

      return null;
    };
  }

  ///  Poids : 0 kg minimum
  static String? Function(String?) boatWeight(BuildContext context) {
    return (String? value) {
      final lang = context.read<LanguageService>();
      
      if (value == null || value.isEmpty) {
        return null;
      }

      final num = double.tryParse(value);
      if (num == null) {
        return lang.get('longueur_invalide');
      }

      if (num < 0) {
        return lang.get('poids_positif');
      }

      return null;
    };
  }

  ///  Passagers max : 0-1000
  static String? Function(String?) maxPassengers(BuildContext context) {
    return (String? value) {
      final lang = context.read<LanguageService>();
      
      if (value == null || value.isEmpty) {
        return null;
      }

      final num = int.tryParse(value);
      if (num == null) {
        return lang.get('passagers_entier');
      }

      if (num < 0 || num > 1000) {
        return lang.get('passagers_range');
      }

      return null;
    };
  }

  /// ✅ Année de construction : 1900 - année actuelle
  static String? Function(String?) yearBuilt(BuildContext context) {
    return (String? value) {
      final lang = context.read<LanguageService>();
      
      if (value == null || value.isEmpty) {
        return null;
      }

      final num = int.tryParse(value);
      if (num == null) {
        return lang.get('annee_invalide');
      }

      final currentYear = DateTime.now().year;
      if (num < 1900 || num > currentYear) {
        return lang.get('annee_range');
      }

      return null;
    };
  }

  /// ✅ Puissance moteur : 0 kW minimum
  static String? Function(String?) enginePower(BuildContext context) {
    return (String? value) {
      final lang = context.read<LanguageService>();
      
      if (value == null || value.isEmpty) {
        return null;
      }

      final num = double.tryParse(value);
      if (num == null) {
        return lang.get('longueur_invalide');
      }

      if (num < 0) {
        return lang.get('puissance_positif');
      }

      return null;
    };
  }

  // ============================================
  // 📝 VALIDATORS STATIQUES (pour compatibilité)
  // ============================================

  /// ✅ Static - Numéro de série (sans context)
  static String? serialNumberStatic(String? value) {
    if (value == null || value.isEmpty) {
      return 'Numéro de série requis';
    }

    if (value.length < 6) {
      return 'Minimum 6 caractères';
    }

    if (value.length > 10) {
      return 'Maximum 10 caractères';
    }

    if (!RegExp(r'^[A-Z0-9]+$').hasMatch(value)) {
      return 'Lettres majuscules et chiffres uniquement';
    }

    return null;
  }

  /// ✅ Static - Nom du bateau
  static String? boatNameStatic(String? value) {
    if (value == null || value.isEmpty) {
      return 'Nom du bateau requis';
    }

    if (value.length < 3) {
      return 'Minimum 3 caractères';
    }

    if (value.length > 50) {
      return 'Maximum 50 caractères';
    }

    if (!RegExp(r'^[a-zA-Z\s]+$').hasMatch(value)) {
      return 'Lettres et espaces uniquement';
    }

    return null;
  }

  /// ✅ Static - CIN
  static String? cinStatic(String? value) {
    if (value == null || value.isEmpty) {
      return 'CIN requis';
    }

    if (value.length != 8) {
      return 'Exactement 8 chiffres';
    }

    if (!RegExp(r'^[0-9]{8}$').hasMatch(value)) {
      return 'Chiffres uniquement';
    }

    return null;
  }

  /// ✅ Static - Téléphone
  static String? phoneStatic(String? value) {
    if (value == null || value.isEmpty) {
      return 'Téléphone requis';
    }

    if (!RegExp(r'^(\+216|0)[0-9]{8}$|^[0-9]{8}$').hasMatch(value)) {
      return 'Format invalide (ex: +216XXXXXXXX ou 0XXXXXXXX)';
    }

    return null;
  }

  /// ✅ Static - Champ requis
  static String? requiredFieldStatic(String? value) {
    if (value == null || value.isEmpty) {
      return 'Ce champ est requis';
    }
    return null;
  }
}