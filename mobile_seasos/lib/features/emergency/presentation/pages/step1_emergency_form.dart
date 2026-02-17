import 'package:flutter/material.dart';
import 'package:mobile_seasos/features/emergency/presentation/controller/emergency_controller.dart';
import 'package:mobile_seasos/features/emergency/presentation/pages/step2_emergency_form.dart';
import 'package:mobile_seasos/features/emergency/domain/entities/emergency_type.dart';
import 'package:mobile_seasos/features/emergency/presentation/pages/emergency_type_selector.dart';
import 'package:mobile_seasos/services/language_service.dart';
import 'package:provider/provider.dart';
import 'package:mobile_seasos/features/boat/presentation/controller/boat_controller.dart';
import 'dart:convert';

class Step1EmergencyForm extends StatefulWidget {
  final EmergencyController controller;
  final BoatController controllerBoat;
  final String? tripId;

  const Step1EmergencyForm({
    super.key,
    required this.controller,
    required this.controllerBoat,
    this.tripId,
  });

  @override
  State<Step1EmergencyForm> createState() => _Step1EmergencyFormState();
}

class _Step1EmergencyFormState extends State<Step1EmergencyForm> {
  final phoneController = TextEditingController();
  EmergencyType? selectedType;
  bool isLoading = false;

  Future<void> submit() async {
    final lang = context.read<LanguageService>();

    if (phoneController.text.isEmpty ||
        phoneController.text.length != 8 ||
        selectedType == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(lang.get('numero_type_requis')),
          backgroundColor: Color(0xFFE31E24), // Rouge tunisien
          duration: const Duration(seconds: 3),
        ),
      );
      return;
    }

    setState(() => isLoading = true);

    try {
      // 📤 POST urgence
      final urgencyId = await widget.controller.trigger(
        phone: phoneController.text,
        type: selectedType!.code,
        tripId: widget.tripId,
      );

      // ✅ EXTRAIRE L'ID SI C'EST UN JSON
      String actualId = urgencyId;
      if (urgencyId.startsWith('{')) {
        try {
          final json = jsonDecode(urgencyId);
          actualId = json['_id'] ?? json['id'] ?? urgencyId;
          debugPrint('ID extrait: $actualId');
        } catch (_) {
          actualId = urgencyId;
        }
      }

      if (!mounted) return;

      // ✅ Navigation à Step2
      Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => Step2EmergencyDetails(
            urgencyId: actualId,
            controller: widget.controller,
            emergencyType: selectedType!,
            controllerBoat: widget.controllerBoat,
          ),
        ),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('${context.read<LanguageService>().get('erreur')}: $e'),
          backgroundColor: Color(0xFFE31E24),
          duration: const Duration(seconds: 3),
        ),
      );
    } finally {
      if (mounted) {
        setState(() => isLoading = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final lang = context.watch<LanguageService>();
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      appBar: AppBar(
        title: Text(
          lang.get('premiere_etape'),
          style: const TextStyle(fontWeight: FontWeight.bold),
        ),
        backgroundColor: Colors.white,
        elevation: 4,
        titleTextStyle: const TextStyle(
          color: Colors.black87,
          fontSize: 18,
          fontWeight: FontWeight.bold,
        ),
        iconTheme: const IconThemeData(color: Colors.black87),
      ),
      body: Stack(
        children: [
          // 🎨 GRADIENT BACKGROUND
          Positioned.fill(
            child: Container(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  colors: isDark
                      ? const [
                          Color(0xFF0D1B2A),
                          Color(0xFF1B263B),
                          Color(0xFF415A77)
                        ]
                      : const [
                          Color(0xFF56CCF2),
                          Color(0xFF2F80ED),
                          Color(0xFF1C3D5A)
                        ],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
              ),
            ),
          ),

          // 📱 CONTENU PRINCIPAL
          SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // 🎯 Header avec illustration
                Center(
                  child: Column(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: Colors.white.withOpacity(0.15),
                          shape: BoxShape.circle,
                        ),
                        child: Icon(
                          Icons.emergency,
                          color: Colors.white,
                          size: 48,
                        ),
                      ),
                      const SizedBox(height: 16),
                      Text(
                        lang.get('alerte_urgence'),
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 24,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Étape 1 sur 2',
                        style: TextStyle(
                          color: Colors.white.withOpacity(0.8),
                          fontSize: 14,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 40),

                // 📱 NUMÉRO DE TÉLÉPHONE - CARD DESIGN
                Container(
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(16),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withOpacity(0.1),
                        blurRadius: 12,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: Color(0xFF56CCF2).withOpacity(0.2),
                              shape: BoxShape.circle,
                            ),
                            child: Icon(
                              Icons.phone,
                              color: Color(0xFF56CCF2),
                              size: 24,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Text(
                            lang.get('numero_telephone'),
                            style: const TextStyle(
                              fontWeight: FontWeight.bold,
                              fontSize: 16,
                              color: Colors.black87,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      TextField(
                        controller: phoneController,
                        keyboardType: TextInputType.phone,
                        maxLength: 8,
                        enabled: !isLoading,
                        decoration: InputDecoration(
                          hintText: '12345678',
                          hintStyle: TextStyle(
                            color: Colors.grey[400],
                          ),
                          prefixText: '+216 ',
                          counterText: '',
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12),
                            borderSide: const BorderSide(
                              color: Color(0xFFE0E0E0),
                              width: 2,
                            ),
                          ),
                          focusedBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12),
                            borderSide: const BorderSide(
                              color: Color(0xFF56CCF2),
                              width: 2,
                            ),
                          ),
                          filled: true,
                          fillColor: Colors.grey[50],
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        '8 chiffres',
                        style: TextStyle(
                          color: Colors.grey[600],
                          fontSize: 12,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 32),

                // 🚨 TYPE D'URGENCE - CARD DESIGN
                Container(
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(16),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withOpacity(0.1),
                        blurRadius: 12,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: Color(0xFFE31E24).withOpacity(0.2),
                              shape: BoxShape.circle,
                            ),
                            child: Icon(
                              Icons.warning_amber,
                              color: Color(0xFFE31E24),
                              size: 24,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Text(
                            lang.get('type_urgence'),
                            style: const TextStyle(
                              fontWeight: FontWeight.bold,
                              fontSize: 16,
                              color: Colors.black87,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      EmergencyTypeSelector(
                        selected: selectedType,
                        onSelect: (type) =>
                            setState(() => selectedType = type),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 48),

                // 🔘 BOUTON SUIVANT
                _buildButton(lang.get('suivant'), submit, isLoading),

                const SizedBox(height: 20),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildButton(String text, VoidCallback onTap, bool isLoading) {
    return Container(
      width: double.infinity,
      height: 56,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(12),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF2F80ED).withOpacity(0.4),
            blurRadius: 12,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: isLoading ? null : onTap,
          borderRadius: BorderRadius.circular(12),
          child: Container(
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [
                  Color(0xFF56CCF2),
                  Color(0xFF2F80ED),
                ],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(12),
            ),
            alignment: Alignment.center,
            child: isLoading
                ? SizedBox(
                    height: 24,
                    width: 24,
                    child: CircularProgressIndicator(
                      valueColor:
                          const AlwaysStoppedAnimation<Color>(Colors.white),
                      strokeWidth: 2.5,
                    ),
                  )
                : Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        text,
                        style: const TextStyle(
                          fontSize: 18,
                          color: Colors.white,
                          fontWeight: FontWeight.bold,
                          letterSpacing: 0.5,
                        ),
                      ),
                      const SizedBox(width: 8),
                      const Icon(
                        Icons.arrow_forward,
                        color: Colors.white,
                        size: 20,
                      ),
                    ],
                  ),
          ),
        ),
      ),
    );
  }

  @override
  void dispose() {
    phoneController.dispose();
    super.dispose();
  }
}
