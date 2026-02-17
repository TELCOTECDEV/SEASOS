import 'package:flutter/material.dart';

class SelectableOptionRectangle extends StatelessWidget {
  final String option;
  final String selectedOption;
  final ValueChanged<String> onChanged;

  const SelectableOptionRectangle({
    required this.option,
    required this.selectedOption,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    final bool isSelected = option == selectedOption;

    return InkWell(
      onTap: () => onChanged(option),
      child: Container(
        width: 100,
        height: 40,
        decoration: BoxDecoration(
          color: isSelected ? Colors.orange[900] : Colors.transparent,
          border: Border.all(color: Colors.grey, width: 2),
          borderRadius: BorderRadius.circular(10),
        ),
        child: Center(
          child: Text(
            option,
            style: TextStyle(
              color: isSelected ? Colors.white : Colors.black,
              fontWeight: FontWeight.bold,
            ),
          ),
        ),
      ),
    );
  }
}
