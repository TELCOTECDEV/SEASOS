import 'dart:typed_data';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import 'package:mobile_seasos/core/utils/validators.dart';
import 'package:mobile_seasos/services/language_service.dart';
import 'package:mobile_seasos/features/auth/presentation/controller/auth_controller.dart';
import '../../domain/entities/boat.dart';
import '../../domain/entities/boat_specifications.dart';
import '../controller/boat_controller.dart';

class RegistrationFormPage extends StatefulWidget {
  final BoatController controller;

  const RegistrationFormPage({super.key, required this.controller});

  @override
  State<RegistrationFormPage> createState() => _RegistrationFormPageState();
}

class _RegistrationFormPageState extends State<RegistrationFormPage> {
  final _formKey = GlobalKey<FormState>();

  late TextEditingController _serialNumberController;
  late TextEditingController _nameController;
  late TextEditingController _ownerNameController;
  late TextEditingController _ownerIdentityController;
  late TextEditingController _ownerPhoneController;
  late TextEditingController _ownerEmailController;
  late TextEditingController _ownerPasswordController;
  late TextEditingController _ownerAddressController;

  late TextEditingController _lengthController;
  late TextEditingController _widthController;
  late TextEditingController _draftController;
  late TextEditingController _weightController;
  late TextEditingController _maxPassengersController;
  late TextEditingController _yearBuiltController;
  late TextEditingController _enginePowerController;

  String? _selectedType;
  String? _selectedEngineType;
  String _selectedNationality = 'TUNISIAN';
  bool _loading = false;

  List<Uint8List> pickedFilesBytes = [];
  String? _selectedFileName;

  @override
  void initState() {
    super.initState();
    _serialNumberController = TextEditingController();
    _nameController = TextEditingController();
    _ownerNameController = TextEditingController();
    _ownerIdentityController = TextEditingController();
    _ownerPhoneController = TextEditingController();
    _ownerEmailController = TextEditingController();
    _ownerPasswordController = TextEditingController();
    _ownerAddressController = TextEditingController();

    _lengthController = TextEditingController();
    _widthController = TextEditingController();
    _draftController = TextEditingController();
    _weightController = TextEditingController();
    _maxPassengersController = TextEditingController();
    _yearBuiltController = TextEditingController();
    _enginePowerController = TextEditingController();
  }

  String get _identityType => _selectedNationality == 'FOREIGN' ? 'PASSPORT' : 'CIN';
  bool get _hasSelectedType => (_selectedType ?? '').isNotEmpty;
  bool get _isSailboat => _selectedType == 'sailboat';
  bool get _showWeightSpec => _hasSelectedType && !_isSailboat;
  bool get _showEngineSpecs => _hasSelectedType && !_isSailboat;

  void _onBoatTypeChanged(String? value) {
    setState(() {
      _selectedType = value;
      if (_isSailboat) {
        _weightController.clear();
        _selectedEngineType = null;
        _enginePowerController.clear();
      }
    });
  }

  Future<void> _pickPdf() async {
    final result = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['pdf'],
      withData: true,
      allowMultiple: true,
    );

    if (result == null) return;

    final files = result.files.where((f) => f.bytes != null).map((f) => f.bytes!).toList();
    if (files.isEmpty) return;

    setState(() {
      pickedFilesBytes = files;
      _selectedFileName = result.files.first.name;
    });
  }

  BoatSpecifications? _buildSpecificationsObject() {
    bool has(String v) => v.trim().isNotEmpty;
    final isSailboat = _isSailboat;

    final hasGeneralSpecs = has(_lengthController.text) ||
        has(_widthController.text) ||
        has(_draftController.text) ||
        (!isSailboat && has(_weightController.text)) ||
        has(_maxPassengersController.text) ||
        has(_yearBuiltController.text);
    final hasEngineSpecs = !isSailboat &&
        (has(_enginePowerController.text) || _selectedEngineType != null);

    if (!hasGeneralSpecs && !hasEngineSpecs) {
      return null;
    }

    return BoatSpecifications(
      length: double.tryParse(_lengthController.text),
      width: double.tryParse(_widthController.text),
      draft: double.tryParse(_draftController.text),
      weight: isSailboat ? null : double.tryParse(_weightController.text),
      maxPassengers: int.tryParse(_maxPassengersController.text),
      yearBuilt: int.tryParse(_yearBuiltController.text),
      engineType: isSailboat ? null : _selectedEngineType,
      enginePower: isSailboat ? null : double.tryParse(_enginePowerController.text),
    );
  }

  Future<void> _submit() async {
    final lang = context.read<LanguageService>();
    final auth = context.read<AuthController>();
    final isOwnerSession = auth.isAuthenticated &&
        (auth.user?.role.toUpperCase() == 'OWNER') &&
        (auth.token?.isNotEmpty == true);
    final authToken = isOwnerSession ? auth.token : null;

    if (!_formKey.currentState!.validate()) return;
    if (_selectedType == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Type bateau requis'), backgroundColor: Colors.red),
      );
      return;
    }
    if (pickedFilesBytes.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(lang.get('joindre_carte_grise')), backgroundColor: Colors.red),
      );
      return;
    }

    setState(() => _loading = true);

    try {
      final resolvedOwnerName = isOwnerSession
          ? (auth.user?.fullname ?? _ownerNameController.text.trim())
          : _ownerNameController.text.trim();
      final resolvedOwnerEmail = isOwnerSession
          ? (auth.user?.email ?? _ownerEmailController.text.trim())
          : _ownerEmailController.text.trim();
      final resolvedOwnerCin = _ownerIdentityController.text.trim().isNotEmpty
          ? _ownerIdentityController.text.trim()
          : 'OWNER_SESSION';
      final resolvedOwnerAddress = _ownerAddressController.text.trim().isNotEmpty
          ? _ownerAddressController.text.trim()
          : 'N/A';

      final boat = Boat(
        serialNumber: _serialNumberController.text.trim().toUpperCase(),
        name: _nameController.text.trim(),
        type: _selectedType!,
        ownerName: resolvedOwnerName,
        ownerCin: resolvedOwnerCin,
        ownerPhone: _ownerPhoneController.text.trim(),
        ownerEmail: resolvedOwnerEmail,
        ownerPassword: isOwnerSession
            ? 'owner-session'
            : _ownerPasswordController.text.trim(),
        ownerAddress: resolvedOwnerAddress,
        nationality: _selectedNationality,
        identityType: _identityType,
        status: 'unavailable',
        isActive: false,
        specifications: _buildSpecificationsObject(),
      );

      await widget.controller.submit(
        boat: boat,
        files: pickedFilesBytes,
        authToken: authToken,
      );

      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            isOwnerSession
                ? 'Bateau ajoute. En attente de validation admin avant demande d acces a la mer.'
                : 'Dossier envoye. En attente de validation admin.',
          ),
          backgroundColor: Colors.green,
        ),
      );
      Navigator.pop(context);
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Erreur: $e'), backgroundColor: Colors.red),
      );
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Widget _input(
    String label,
    TextEditingController controller, {
    TextInputType type = TextInputType.text,
    String? Function(String?)? validator,
  }) {
    return TextFormField(
      controller: controller,
      keyboardType: type,
      validator: validator,
      decoration: InputDecoration(
        labelText: label,
        labelStyle: const TextStyle(
          color: Color(0xFF1C3D5A),
          fontWeight: FontWeight.w600,
        ),
        filled: true,
        fillColor: Colors.white,
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: BorderSide(color: Colors.blueGrey.shade100),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: const BorderSide(color: Color(0xFF1C3D5A), width: 1.2),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final lang = context.watch<LanguageService>();
    final auth = context.watch<AuthController>();
    final isOwnerSession = auth.isAuthenticated &&
        (auth.user?.role.toUpperCase() == 'OWNER') &&
        (auth.token?.isNotEmpty == true);
    final ownerDisplayName = auth.user?.fullname ?? '-';
    final ownerDisplayEmail = auth.user?.email ?? '-';
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      appBar: AppBar(
        title: Text(
          lang.get('enregistrement_bateau_short'),
          style: const TextStyle(color: Colors.black87, fontWeight: FontWeight.w700),
        ),
        iconTheme: const IconThemeData(color: Colors.black87),
        backgroundColor: Colors.white,
        elevation: 1,
      ),
      body: Stack(
        children: [
          Positioned.fill(
            child: Container(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  colors: isDark
                      ? const [Color(0xFF0D1B2A), Color(0xFF1B263B)]
                      : const [Color(0xFF56CCF2), Color(0xFF1C3D5A)],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
              ),
            ),
          ),
          Form(
            key: _formKey,
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.93),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: Colors.white.withOpacity(0.75)),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withOpacity(0.12),
                        blurRadius: 16,
                        offset: const Offset(0, 8),
                      ),
                    ],
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
            _input('Numero serie', _serialNumberController, validator: Validators.serialNumber(context)),
            const SizedBox(height: 10),
            _input('Nom bateau', _nameController, validator: Validators.boatName(context)),
            const SizedBox(height: 10),
            DropdownButtonFormField<String>(
              value: _selectedType,
              decoration: const InputDecoration(labelText: 'Type bateau', border: OutlineInputBorder()),
              items: const [
                DropdownMenuItem(value: 'sailboat', child: Text('Sailboat')),
                DropdownMenuItem(value: 'motorboat', child: Text('Motorboat')),
                DropdownMenuItem(value: 'yacht', child: Text('Yacht')),
                DropdownMenuItem(value: 'fishing boat', child: Text('Fishing boat')),
                DropdownMenuItem(value: 'other', child: Text('Other')),
              ],
              onChanged: _onBoatTypeChanged,
            ),
            const SizedBox(height: 18),

            if (isOwnerSession) ...[
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: const Color(0xFFEAF1F8),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Proprietaire connecte',
                      style: TextStyle(
                        color: Color(0xFF1C3D5A),
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text('Nom: $ownerDisplayName'),
                    Text('Email: $ownerDisplayEmail'),
                    const SizedBox(height: 4),
                    const Text(
                      'Ces informations sont reutilisees automatiquement.',
                      style: TextStyle(fontSize: 12, color: Colors.black54),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 10),
            ] else ...[
              _input('Nom proprietaire', _ownerNameController, validator: Validators.requiredField(context)),
              const SizedBox(height: 10),
            ],
            if (isOwnerSession) ...[
              _input('Telephone de contact', _ownerPhoneController,
                  type: TextInputType.phone, validator: Validators.phone(context)),
              const SizedBox(height: 10),
              const Text(
                'Les informations KYC du proprietaire deja valide sont reutilisees automatiquement.',
                style: TextStyle(fontSize: 12, color: Colors.black54),
              ),
              const SizedBox(height: 10),
            ] else ...[
              DropdownButtonFormField<String>(
                value: _selectedNationality,
                decoration: const InputDecoration(labelText: 'Nationalite', border: OutlineInputBorder()),
                items: const [
                  DropdownMenuItem(value: 'TUNISIAN', child: Text('Tunisien')),
                  DropdownMenuItem(value: 'FOREIGN', child: Text('Etranger')),
                ],
                onChanged: (v) => setState(() => _selectedNationality = v ?? 'TUNISIAN'),
              ),
              const SizedBox(height: 10),
              _input(
                _identityType == 'PASSPORT' ? 'Passport' : 'CIN',
                _ownerIdentityController,
                validator: (v) {
                  if (_identityType == 'PASSPORT') {
                    if (v == null || v.trim().isEmpty) return 'Passport requis';
                    return null;
                  }
                  return Validators.cin(context)(v);
                },
              ),
              const SizedBox(height: 10),
              _input('Telephone', _ownerPhoneController, type: TextInputType.phone, validator: Validators.phone(context)),
              const SizedBox(height: 10),
              _input(
                'Email',
                _ownerEmailController,
                type: TextInputType.emailAddress,
                validator: (v) {
                  if (v == null || v.trim().isEmpty) return 'Email requis';
                  if (!RegExp(r'^\S+@\S+\.\S+$').hasMatch(v.trim())) return 'Email invalide';
                  return null;
                },
              ),
              const SizedBox(height: 10),
              _input(
                'Mot de passe',
                _ownerPasswordController,
                validator: (v) => (v == null || v.trim().length < 6) ? 'Minimum 6 caracteres' : null,
              ),
              const SizedBox(height: 10),
              _input('Adresse', _ownerAddressController, validator: Validators.requiredField(context)),
              const SizedBox(height: 18),
            ],
            if (isOwnerSession) const SizedBox(height: 8),

            if (_hasSelectedType) ...[
              Text(
                _isSailboat
                    ? 'Specifications voilier'
                    : 'Specifications moteur',
                style: const TextStyle(
                  color: Color(0xFF1C3D5A),
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 10),
              _input('Longueur (m)', _lengthController, type: TextInputType.number, validator: Validators.boatLength(context)),
              const SizedBox(height: 10),
              _input('Largeur (m)', _widthController, type: TextInputType.number, validator: Validators.boatWidth(context)),
              const SizedBox(height: 10),
              _input('Tirant eau (m)', _draftController, type: TextInputType.number, validator: Validators.boatDraft(context)),
              const SizedBox(height: 10),
              if (_showWeightSpec) ...[
                _input('Poids (kg)', _weightController, type: TextInputType.number, validator: Validators.boatWeight(context)),
                const SizedBox(height: 10),
              ],
              _input('Max passagers', _maxPassengersController, type: TextInputType.number, validator: Validators.maxPassengers(context)),
              const SizedBox(height: 10),
              _input('Annee', _yearBuiltController, type: TextInputType.number, validator: Validators.yearBuilt(context)),
              const SizedBox(height: 10),
              if (_showEngineSpecs) ...[
                DropdownButtonFormField<String>(
                  value: _selectedEngineType,
                  decoration: const InputDecoration(labelText: 'Type moteur', border: OutlineInputBorder()),
                  items: const [
                    DropdownMenuItem(value: 'diesel', child: Text('Diesel')),
                    DropdownMenuItem(value: 'petrol', child: Text('Petrol')),
                    DropdownMenuItem(value: 'electric', child: Text('Electric')),
                    DropdownMenuItem(value: 'hybrid', child: Text('Hybrid')),
                    DropdownMenuItem(value: 'wind', child: Text('Wind')),
                    DropdownMenuItem(value: 'other', child: Text('Other')),
                  ],
                  onChanged: (v) => setState(() => _selectedEngineType = v),
                ),
                const SizedBox(height: 10),
                _input('Puissance (kW)', _enginePowerController, type: TextInputType.number, validator: Validators.enginePower(context)),
                const SizedBox(height: 10),
              ],
            ] else ...[
              const Text(
                'Choisissez d abord le type de bateau pour afficher les specifications.',
                style: TextStyle(color: Color(0xFF1C3D5A), fontSize: 12),
              ),
              const SizedBox(height: 10),
            ],
            const SizedBox(height: 8),

            ListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(pickedFilesBytes.isEmpty ? 'Documents scannes (PDF)' : (_selectedFileName ?? 'Fichier selectionne')),
              trailing: ElevatedButton(onPressed: _loading ? null : _pickPdf, child: const Text('Choisir')),
            ),
            const SizedBox(height: 18),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF1C3D5A),
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 12),
              ),
              onPressed: _loading ? null : _submit,
              child: Text(_loading ? 'Envoi...' : 'Envoyer dossier'),
            ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
        ),
    );
  }

  @override
  void dispose() {
    _serialNumberController.dispose();
    _nameController.dispose();
    _ownerNameController.dispose();
    _ownerIdentityController.dispose();
    _ownerPhoneController.dispose();
    _ownerEmailController.dispose();
    _ownerPasswordController.dispose();
    _ownerAddressController.dispose();

    _lengthController.dispose();
    _widthController.dispose();
    _draftController.dispose();
    _weightController.dispose();
    _maxPassengersController.dispose();
    _yearBuiltController.dispose();
    _enginePowerController.dispose();
    super.dispose();
  }
}
