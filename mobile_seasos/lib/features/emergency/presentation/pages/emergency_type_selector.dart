import 'package:flutter/material.dart';
import 'package:mobile_seasos/features/emergency/domain/entities/emergency_type.dart';
import 'package:mobile_seasos/services/language_service.dart';
import 'package:provider/provider.dart';

class EmergencyTypeSelector extends StatelessWidget {
  final EmergencyType? selected;
  final ValueChanged<EmergencyType> onSelect;

  const EmergencyTypeSelector({
    super.key,
    required this.selected,
    required this.onSelect,
  });

  @override
  Widget build(BuildContext context) {
    final lang = context.watch<LanguageService>();

    return Column(
      children: emergencyTypes.map((type) {
        final isSelected = selected?.code == type.code;

        return GestureDetector(
          onTap: () => onSelect(type),
          child: Container(
            margin: const EdgeInsets.symmetric(vertical: 8),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: isSelected ? type.color : Colors.white,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: type.color, width: 2),
              boxShadow: isSelected
                  ? [BoxShadow(color: type.color, blurRadius: 8)]
                  : const [BoxShadow(color: Colors.black12, blurRadius: 2)],
            ),
            child: Row(
              children: [
                Icon(
                  type.icon,
                  color: isSelected ? Colors.white : type.color,
                  size: 28,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        type.getLabel(lang),
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                          color: isSelected ? Colors.white : type.color,
                        ),
                      ),
                      Text(
                        type.getDescription(lang),
                        style: TextStyle(
                          fontSize: 13,
                          color: isSelected
                              ? Colors.white70
                              : Colors.grey[600],
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        );
      }).toList(),
    );
  }
}