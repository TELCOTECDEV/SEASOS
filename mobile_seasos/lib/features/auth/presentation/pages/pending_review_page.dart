import 'package:flutter/material.dart';

class PendingReviewPage extends StatelessWidget {
  final String title;
  final String message;
  final VoidCallback onBack;

  const PendingReviewPage({
    super.key,
    required this.title,
    required this.message,
    required this.onBack,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.verified_user_outlined, size: 72, color: Colors.blueGrey),
              const SizedBox(height: 20),
              Text(title, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold), textAlign: TextAlign.center),
              const SizedBox(height: 10),
              Text(message, textAlign: TextAlign.center),
              const SizedBox(height: 24),
              ElevatedButton(onPressed: onBack, child: const Text('Retour au login')),
            ],
          ),
        ),
      ),
    );
  }
}
