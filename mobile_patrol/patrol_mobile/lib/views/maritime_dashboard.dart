import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';

import '../controllers/maritime_controller.dart';
import '../models/emergency_status.dart';

class MaritimeDashboard extends StatefulWidget {
  const MaritimeDashboard({super.key});

  @override
  State<MaritimeDashboard> createState() => _MaritimeDashboardState();
}

class _MaritimeDashboardState extends State<MaritimeDashboard> {
  final MapController _mapController = MapController();
  double _zoomLevel = 13.0;

  void _zoomIn() {
    _zoomLevel = (_zoomLevel + 1).clamp(3, 19);
    _mapController.move(_mapController.camera.center, _zoomLevel);
    setState(() {});
  }

  void _zoomOut() {
    _zoomLevel = (_zoomLevel - 1).clamp(3, 19);
    _mapController.move(_mapController.camera.center, _zoomLevel);
    setState(() {});
  }

  void _recenter(MaritimeController controller) {
    _mapController.move(controller.vesselPosition, _zoomLevel);
  }

  @override
  Widget build(BuildContext context) {
    final controller = Provider.of<MaritimeController>(context);
    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text("Tunis Maritime Ops",
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            Text(controller.inspector?.vesselName ?? "",
                style: const TextStyle(fontSize: 12, color: Colors.blueGrey)),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.logout),
            onPressed: () => controller.logout(),
          )
        ],
      ),
      body: Stack(
        children: [
          if (controller.errorMessage != null)
            Positioned(
              top: 0,
              left: 0,
              right: 0,
              child: Material(
                color: const Color(0xFFFFF3E0),
                child: Padding(
                  padding: const EdgeInsets.all(8),
                  child: Text(
                    controller.errorMessage!,
                    style:
                        const TextStyle(color: Color(0xFFE65100), fontSize: 12),
                    textAlign: TextAlign.center,
                  ),
                ),
              ),
            ),
          FlutterMap(
            mapController: _mapController,
            options: MapOptions(
              initialCenter: controller.vesselPosition,
              initialZoom: _zoomLevel,
              interactionOptions: const InteractionOptions(
                flags: InteractiveFlag.drag |
                    InteractiveFlag.pinchZoom |
                    InteractiveFlag.doubleTapZoom,
              ),
              onMapEvent: (event) {
                _zoomLevel = event.camera.zoom;
              },
            ),
            children: [
              TileLayer(
                urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                maxNativeZoom: 19,
                userAgentPackageName: 'tn.telcotec.patrol_mobile',
              ),
              if (controller.vesselTrack.length >= 2)
                PolylineLayer(
                  polylines: [
                    Polyline(
                      points: controller.vesselTrack,
                      strokeWidth: 4,
                      color: const Color(0xFF1976D2),
                    ),
                  ],
                ),
              MarkerLayer(
                markers: [
                  Marker(
                    point: controller.vesselPosition,
                    width: 72,
                    height: 72,
                    child: _buildVesselMarker(),
                  ),
                  if (controller.emergency != null &&
                      controller.emergency!.status != EmergencyStatus.assigned)
                    Marker(
                      point: controller.emergency!.location,
                      width: 50,
                      height: 50,
                      child: const Icon(Icons.warning_amber_rounded,
                          color: Colors.red, size: 50),
                    ),
                ],
              ),
              const SimpleAttributionWidget(
                source: Text('OpenStreetMap contributors'),
              ),
            ],
          ),
          Positioned(
            right: 12,
            top: 12,
            child: Column(
              children: [
                FloatingActionButton.small(
                  heroTag: 'zoom_in',
                  onPressed: _zoomIn,
                  child: const Icon(Icons.add),
                ),
                const SizedBox(height: 8),
                FloatingActionButton.small(
                  heroTag: 'zoom_out',
                  onPressed: _zoomOut,
                  child: const Icon(Icons.remove),
                ),
                const SizedBox(height: 8),
                FloatingActionButton.small(
                  heroTag: 'recenter',
                  onPressed: () => _recenter(controller),
                  child: const Icon(Icons.my_location),
                ),
              ],
            ),
          ),
          if (controller.emergency?.status == EmergencyStatus.assigned)
            _buildEmergencyOverlay(context, controller),
          if (controller.emergency?.status == EmergencyStatus.confirmed)
            Positioned(
              bottom: 20,
              left: 20,
              right: 20,
              child: ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.green,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 15),
                  shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12)),
                ),
                onPressed: controller.isNearEmergency
                    ? () => _showReportDialog(context, controller)
                    : null,
                icon: const Icon(Icons.check_circle),
                label: const Text("TERMINER LA MISSION ET RAPPORT",
                    style: TextStyle(fontWeight: FontWeight.bold)),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildVesselMarker() {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          padding: const EdgeInsets.all(4),
          decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(4),
              border: Border.all(color: Colors.blue)),
          child: const Text("PATROUILLE",
              style: TextStyle(fontSize: 8, fontWeight: FontWeight.bold)),
        ),
        const SizedBox(height: 2),
        const Icon(Icons.directions_boat_filled, color: Colors.blue, size: 40),
      ],
    );
  }

  Widget _buildEmergencyOverlay(
      BuildContext context, MaritimeController controller) {
    return Container(
      color: Colors.black54,
      alignment: Alignment.center,
      child: Card(
        margin: const EdgeInsets.symmetric(horizontal: 30),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.error_outline, color: Colors.red, size: 80),
              const SizedBox(height: 16),
              const Text("ALERTE URGENCE",
                  style: TextStyle(
                      fontSize: 22,
                      fontWeight: FontWeight.bold,
                      color: Colors.red)),
              const Divider(height: 30),
              Text(controller.emergency!.title,
                  style: const TextStyle(
                      fontSize: 18, fontWeight: FontWeight.w600)),
              const SizedBox(height: 10),
              Text(controller.emergency!.description,
                  textAlign: TextAlign.center,
                  style: const TextStyle(color: Colors.grey)),
              const SizedBox(height: 30),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () => controller.respondToEmergency(false),
                      child: const Text("REFUSER"),
                    ),
                  ),
                  const SizedBox(width: 15),
                  Expanded(
                    child: ElevatedButton(
                      style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.red,
                          foregroundColor: Colors.white),
                      onPressed: () => controller.respondToEmergency(true),
                      child: const Text("ACCEPTER"),
                    ),
                  ),
                ],
              )
            ],
          ),
        ),
      ),
    );
  }

  IconData _resolveMediaIcon(String path) {
    final lower = path.toLowerCase();
    if (lower.endsWith('.mp4') ||
        lower.endsWith('.mov') ||
        lower.endsWith('.m4v')) {
      return Icons.videocam;
    }
    return Icons.photo_camera;
  }

  void _showReportDialog(BuildContext context, MaritimeController controller) {
    final reportController = TextEditingController();
    final picker = ImagePicker();
    final selectedMedia = <XFile>[];
    bool isSubmitting = false;

    Future<void> pickPhotoFromGallery(
        void Function(void Function()) setModalState) async {
      final file =
          await picker.pickImage(source: ImageSource.gallery, imageQuality: 82);
      if (file == null) return;
      setModalState(() => selectedMedia.add(file));
    }

    Future<void> pickPhotoFromCamera(
        void Function(void Function()) setModalState) async {
      final file =
          await picker.pickImage(source: ImageSource.camera, imageQuality: 82);
      if (file == null) return;
      setModalState(() => selectedMedia.add(file));
    }

    Future<void> pickVideo(void Function(void Function()) setModalState) async {
      final file = await picker.pickVideo(
        source: ImageSource.gallery,
        maxDuration: const Duration(minutes: 2),
      );
      if (file == null) return;
      setModalState(() => selectedMedia.add(file));
    }

    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (dialogContext) => StatefulBuilder(
        builder: (dialogContext, setModalState) => AlertDialog(
          title: const Text("Rapport d'Intervention"),
          content: SizedBox(
            width: 420,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  TextField(
                    controller: reportController,
                    maxLines: 4,
                    decoration: const InputDecoration(
                      hintText: "Note inspecteur (obligatoire)...",
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      OutlinedButton.icon(
                        onPressed: isSubmitting
                            ? null
                            : () => pickPhotoFromCamera(setModalState),
                        icon: const Icon(Icons.photo_camera),
                        label: const Text("Photo Camera"),
                      ),
                      OutlinedButton.icon(
                        onPressed: isSubmitting
                            ? null
                            : () => pickPhotoFromGallery(setModalState),
                        icon: const Icon(Icons.image),
                        label: const Text("Photo Galerie"),
                      ),
                      OutlinedButton.icon(
                        onPressed: isSubmitting
                            ? null
                            : () => pickVideo(setModalState),
                        icon: const Icon(Icons.videocam),
                        label: const Text("Video"),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  if (selectedMedia.isNotEmpty)
                    Container(
                      constraints: const BoxConstraints(maxHeight: 160),
                      decoration: BoxDecoration(
                        border: Border.all(color: Colors.blueGrey.shade100),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: ListView.separated(
                        shrinkWrap: true,
                        itemCount: selectedMedia.length,
                        separatorBuilder: (_, __) => const Divider(height: 1),
                        itemBuilder: (_, index) {
                          final media = selectedMedia[index];
                          final name = media.name.isNotEmpty
                              ? media.name
                              : media.path.split('/').last;
                          return ListTile(
                            dense: true,
                            leading: Icon(_resolveMediaIcon(media.path),
                                color: Colors.blueGrey),
                            title: Text(name,
                                maxLines: 1, overflow: TextOverflow.ellipsis),
                            trailing: IconButton(
                              icon: const Icon(Icons.close, size: 18),
                              onPressed: isSubmitting
                                  ? null
                                  : () => setModalState(
                                      () => selectedMedia.removeAt(index)),
                            ),
                          );
                        },
                      ),
                    ),
                ],
              ),
            ),
          ),
          actions: [
            TextButton(
              onPressed:
                  isSubmitting ? null : () => Navigator.pop(dialogContext),
              child: const Text("ANNULER"),
            ),
            ElevatedButton.icon(
              icon: isSubmitting
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(
                          strokeWidth: 2, color: Colors.white),
                    )
                  : const Icon(Icons.send),
              label: Text(isSubmitting ? "ENVOI..." : "ENVOYER LE RAPPORT"),
              onPressed: isSubmitting
                  ? null
                  : () async {
                      if (reportController.text.trim().isEmpty) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                              content: Text(
                                  "La note de validation est obligatoire.")),
                        );
                        return;
                      }

                      setModalState(() => isSubmitting = true);
                      final ok = await controller.finalizeMission(
                        reportController.text,
                        mediaPaths: selectedMedia.map((f) => f.path).toList(),
                      );

                      if (!context.mounted || !dialogContext.mounted) return;
                      setModalState(() => isSubmitting = false);

                      if (ok) {
                        Navigator.pop(dialogContext);
                        ScaffoldMessenger.of(dialogContext).showSnackBar(
                          const SnackBar(
                              content: Text(
                                  "Rapport inspecteur envoye avec succes.")),
                        );
                      } else {
                        ScaffoldMessenger.of(dialogContext).showSnackBar(
                          SnackBar(
                            content: Text(controller.errorMessage ??
                                "Echec envoi du rapport."),
                          ),
                        );
                      }
                    },
            ),
          ],
        ),
      ),
    );
  }
}
