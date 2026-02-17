import 'package:flutter/material.dart';
import 'package:file_picker/file_picker.dart';
import 'dart:typed_data';
import 'package:mobile_seasos/features/emergency/presentation/controller/emergency_controller.dart';
import 'package:mobile_seasos/features/emergency/presentation/pages/home_page.dart';
import 'package:provider/provider.dart';
import 'package:mobile_seasos/services/language_service.dart';
import 'package:mobile_seasos/features/emergency/domain/entities/emergency_type.dart';
import 'package:mobile_seasos/features/boat/presentation/controller/boat_controller.dart';

class Step2EmergencyDetails extends StatefulWidget {
  final String urgencyId;
  final EmergencyController controller;
  final EmergencyType? emergencyType;
  final BoatController controllerBoat;

  const Step2EmergencyDetails({
    super.key,
    required this.urgencyId,
    required this.controller,
    this.emergencyType,
    required this.controllerBoat,
  });

  @override
  State<Step2EmergencyDetails> createState() => _Step2EmergencyDetailsState();
}

class _Step2EmergencyDetailsState extends State<Step2EmergencyDetails> {
  final boatSizeController = TextEditingController();
  final personsController = TextEditingController();
  final descriptionController = TextEditingController();

  bool isSaving = false;

  // ✅ Fichiers média
  Uint8List? selectedImage;
  Uint8List? selectedVideo;
  String? selectedImageName;
  String? selectedVideoName;

  // ✅ Picker pour image
  Future<void> _pickImage() async {
    final result = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['jpg', 'jpeg', 'png'],
      withData: true,
    );

    if (result != null && result.files.first.bytes != null) {
      setState(() {
        selectedImage = result.files.first.bytes;
        selectedImageName = result.files.first.name;
      });
    }
  }

  // ✅ Picker pour vidéo (max 5s)
  Future<void> _pickVideo() async {
    final result = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['mp4', 'mov', 'avi', 'mkv'],
      withData: true,
    );

    if (result != null && result.files.first.bytes != null) {
      setState(() {
        selectedVideo = result.files.first.bytes;
        selectedVideoName = result.files.first.name;
      });
    }
  }

  Future<void> saveInfo() async {
    final lang = context.read<LanguageService>();
    setState(() => isSaving = true);

    try {
      debugPrint('═══════════════════════════════════════════');
      debugPrint('📝 [STEP2] saveInfo() appelé');

      await widget.controller.updateOptionalInfo(
        urgencyId: widget.urgencyId,
        boatSize: boatSizeController.text,
        persons: personsController.text,
        description: descriptionController.text.isEmpty
            ? null
            : descriptionController.text,
        image: selectedImage,
        video: selectedVideo,
      );

      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(lang.get('informations_enregistrees')),
          backgroundColor: Colors.green,
          duration: const Duration(seconds: 2),
        ),
      );
    } catch (e) {
      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('${lang.get('erreur')}: $e'),
          backgroundColor: Colors.red,
          duration: const Duration(seconds: 3),
        ),
      );
    } finally {
      if (mounted) {
        setState(() => isSaving = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final lang = context.watch<LanguageService>();
    final appBarColor = widget.emergencyType?.color ?? Colors.deepOrange[800];

    return Scaffold(
      appBar: AppBar(
        title: Text(lang.get('etape_2_informations')),
        backgroundColor: appBarColor,
        elevation: 4,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          children: [
            // ✅ Type d'urgence sélectionné
            if (widget.emergencyType != null) ...[
              Card(
                elevation: 2,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Container(
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(12),
                    gradient: LinearGradient(
                      colors: [
                        widget.emergencyType!.color.withOpacity(0.1),
                        widget.emergencyType!.color.withOpacity(0.05),
                      ],
                    ),
                  ),
                  child: ListTile(
                    leading: Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: widget.emergencyType!.color.withOpacity(0.2),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Icon(
                        widget.emergencyType!.icon,
                        color: widget.emergencyType!.color,
                        size: 32,
                      ),
                    ),
                    title: Text(
                      widget.emergencyType!.getLabel(lang),
                      style: TextStyle(
                        fontWeight: FontWeight.bold,
                        color: widget.emergencyType!.color,
                        fontSize: 16,
                      ),
                    ),
                    subtitle: Text(
                      widget.emergencyType!.getDescription(lang),
                      style: TextStyle(
                        color: Colors.grey[600],
                        fontSize: 13,
                      ),
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 20),
            ],

            // ✅ Section Médias améliorée
            Card(
              elevation: 2,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Icon(Icons.image, color: appBarColor, size: 24),
                        const SizedBox(width: 12),
                        Text(
                          lang.get('medias_optionnel'),
                          style: const TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 16,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),

                    // 📷 Image
                    if (selectedImage != null)
                      Column(
                        children: [
                          ClipRRect(
                            borderRadius: BorderRadius.circular(12),
                            child: Container(
                              width: double.infinity,
                              height: 200,
                              decoration: BoxDecoration(
                                borderRadius: BorderRadius.circular(12),
                                image: DecorationImage(
                                  image: MemoryImage(selectedImage!),
                                  fit: BoxFit.cover,
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(height: 12),
                          Row(
                            children: [
                              Icon(Icons.image, color: appBarColor),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  selectedImageName ?? '',
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 12),
                        ],
                      ),

                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton.icon(
                        onPressed: isSaving ? null : _pickImage,
                        icon: const Icon(Icons.image),
                        label: Text(selectedImage == null
                            ? lang.get('ajouter_photo')
                            : lang.get('changer_photo')),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: appBarColor,
                          elevation: 2,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(8),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),

                    // 🎥 Vidéo
                    if (selectedVideo != null)
                      Column(
                        children: [
                          Container(
                            width: double.infinity,
                            padding: const EdgeInsets.all(16),
                            decoration: BoxDecoration(
                              color: appBarColor!.withOpacity(0.1),
                              border: Border.all(
                                color: appBarColor!.withOpacity(0.3),
                                width: 2,
                              ),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Column(
                              children: [
                                Icon(
                                  Icons.videocam,
                                  size: 48,
                                  color: appBarColor,
                                ),
                                const SizedBox(height: 8),
                                Text(
                                  selectedVideoName ?? '',
                                  style: const TextStyle(
                                    fontWeight: FontWeight.bold,
                                  ),
                                  overflow: TextOverflow.ellipsis,
                                ),
                                const SizedBox(height: 8),
                                Text(
                                  lang.get('max_5_secondes'),
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: Colors.grey[600],
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 12),
                        ],
                      ),

                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton.icon(
                        onPressed: isSaving ? null : _pickVideo,
                        icon: const Icon(Icons.videocam),
                        label: Text(selectedVideo == null
                            ? lang.get('ajouter_video')
                            : lang.get('changer_video')),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: appBarColor,
                          elevation: 2,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(8),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),

            // ✅ Infos optionnelles
            Card(
              elevation: 2,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Icon(Icons.info, color: appBarColor, size: 24),
                        const SizedBox(width: 12),
                        Text(
                          'Informations supplémentaires',
                          style: const TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 16,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    TextField(
                      controller: boatSizeController,
                      keyboardType: TextInputType.number,
                      enabled: !isSaving,
                      decoration: InputDecoration(
                        labelText: lang.get('taille_bateau'),
                        prefixIcon: const Icon(Icons.straighten),
                        helperText: 'mètres',
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(8),
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                    TextField(
                      controller: personsController,
                      keyboardType: TextInputType.number,
                      enabled: !isSaving,
                      decoration: InputDecoration(
                        labelText: lang.get('nombre_personnes'),
                        prefixIcon: const Icon(Icons.people),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(8),
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                    TextField(
                      controller: descriptionController,
                      maxLines: 4,
                      enabled: !isSaving,
                      decoration: InputDecoration(
                        labelText: lang.get('description_facultatif'),
                        prefixIcon: const Icon(Icons.description),
                        alignLabelWithHint: true,
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(8),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 24),

            // ✅ Boutons d'action
            if (isSaving)
              Center(
                child: Column(
                  children: [
                    CircularProgressIndicator(color: appBarColor),
                    const SizedBox(height: 12),
                    Text(lang.get('chargement')),
                  ],
                ),
              )
            else
              Column(
                children: [
                  SizedBox(
                    width: double.infinity,
                    height: 50,
                    child: ElevatedButton.icon(
                      onPressed: saveInfo,
                      icon: const Icon(Icons.save),
                      label: Text(lang.get('enregistrer')),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: appBarColor,
                        elevation: 4,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(8),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  SizedBox(
                    width: double.infinity,
                    height: 50,
                    child: OutlinedButton.icon(
                      onPressed: () {
                        Navigator.pushAndRemoveUntil(
                          context,
                          MaterialPageRoute(
                            builder: (_) => HomePage(
                              controller: widget.controller,
                              controllerBoat: widget.controllerBoat,
                            ),
                          ),
                          (_) => false,
                        );
                      },
                      icon: const Icon(Icons.close),
                      label: Text(lang.get('fermer')),
                      style: OutlinedButton.styleFrom(
                        side: BorderSide(color: appBarColor!),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(8),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            const SizedBox(height: 20),
          ],
        ),
      ),
    );
  }

  @override
  void dispose() {
    boatSizeController.dispose();
    personsController.dispose();
    descriptionController.dispose();
    super.dispose();
  }
}