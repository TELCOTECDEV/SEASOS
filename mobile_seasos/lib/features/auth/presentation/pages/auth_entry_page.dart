import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import 'package:mobile_seasos/features/boat/presentation/controller/boat_controller.dart';
import 'package:mobile_seasos/features/boat/presentation/pages/registration_form_page.dart';
import 'package:mobile_seasos/services/language_service.dart';

import 'login_page.dart';

class AuthEntryPage extends StatelessWidget {
  const AuthEntryPage({super.key});

  @override
  Widget build(BuildContext context) {
    final lang = context.watch<LanguageService>();
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      body: Stack(
        children: [
          Positioned.fill(
            child: DecoratedBox(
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
          Positioned(
            top: -70,
            right: -40,
            child: _blurCircle(
              color: Colors.white.withValues(alpha: 0.10),
              size: 220,
            ),
          ),
          Positioned(
            bottom: -80,
            left: -50,
            child: _blurCircle(
              color: Colors.lightBlueAccent.withValues(alpha: 0.16),
              size: 240,
            ),
          ),
          SafeArea(
            child: Center(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(20),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 460),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Hero(
                        tag: 'seasos_logo',
                        child: Image.asset(
                          'assets/logo.png',
                          width: 132,
                          height: 132,
                          semanticLabel: 'SeaSOS logo',
                        ),
                      ),
                      const SizedBox(height: 18),
                      Text(
                        'SeaSOS',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          color: Colors.white.withValues(alpha: 0.98),
                          fontSize: 32,
                          fontWeight: FontWeight.w800,
                          letterSpacing: 1.2,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        lang.pick(
                          fr: 'Securite maritime intelligente',
                          ar: 'سلامة بحرية ذكية',
                        ),
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          color: Colors.white.withValues(alpha: 0.86),
                          fontSize: 14,
                          height: 1.4,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                      const SizedBox(height: 24),
                      _GlassBlock(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Text(
                              lang.pick(
                                fr: 'Choisissez votre langue',
                                ar: 'اختر لغتك',
                              ),
                              style: const TextStyle(
                                color: Color(0xFF1C3D5A),
                                fontSize: 16,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(height: 10),
                            Row(
                              children: [
                                Expanded(
                                  child: _LanguageButton(
                                    label: 'Francais',
                                    code: 'FR',
                                    selected:
                                        lang.currentLanguage == Language.french,
                                    onTap: () =>
                                        lang.setLanguage(Language.french),
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: _LanguageButton(
                                    label: 'العربية',
                                    code: 'AR',
                                    selected:
                                        lang.currentLanguage == Language.arabic,
                                    onTap: () =>
                                        lang.setLanguage(Language.arabic),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 22),
                            ElevatedButton.icon(
                              onPressed: () => _openLogin(context),
                              icon: const Icon(Icons.login),
                              label: Text(
                                lang.pick(
                                  fr: 'Se connecter',
                                  ar: 'تسجيل الدخول',
                                ),
                              ),
                              style: ElevatedButton.styleFrom(
                                backgroundColor: const Color(0xFF1C3D5A),
                                foregroundColor: Colors.white,
                                elevation: 0,
                                minimumSize: const Size.fromHeight(52),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(14),
                                ),
                              ),
                            ),
                            const SizedBox(height: 10),
                            OutlinedButton.icon(
                              onPressed: () => _openRegister(context),
                              icon: const Icon(Icons.person_add_alt_1),
                              label: Text(
                                lang.pick(
                                  fr: 'Creer un compte proprietaire',
                                  ar: 'إنشاء حساب مالك',
                                ),
                              ),
                              style: OutlinedButton.styleFrom(
                                foregroundColor: const Color(0xFF1C3D5A),
                                side: BorderSide(
                                  color: Colors.blueGrey.shade300,
                                ),
                                minimumSize: const Size.fromHeight(50),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(14),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _blurCircle({required Color color, required double size}) {
    return IgnorePointer(
      child: Container(
        width: size,
        height: size,
        decoration: BoxDecoration(shape: BoxShape.circle, color: color),
      ),
    );
  }

  void _openLogin(BuildContext context) {
    Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => const LoginPage()),
    );
  }

  void _openRegister(BuildContext context) {
    final boatController = context.read<BoatController>();
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => RegistrationFormPage(controller: boatController),
      ),
    );
  }
}

class _GlassBlock extends StatelessWidget {
  final Widget child;

  const _GlassBlock({required this.child});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.93),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: Colors.white.withValues(alpha: 0.75)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.12),
            blurRadius: 18,
            offset: const Offset(0, 10),
          ),
        ],
      ),
      child: child,
    );
  }
}

class _LanguageButton extends StatelessWidget {
  final String label;
  final String code;
  final bool selected;
  final VoidCallback onTap;

  const _LanguageButton({
    required this.label,
    required this.code,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final borderColor = selected
        ? const Color(0xFF1C3D5A)
        : Colors.blueGrey.shade200;

    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: borderColor, width: selected ? 1.5 : 1),
            color: selected ? const Color(0xFFEAF4FF) : Colors.white,
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Text(
                code,
                style: TextStyle(
                  color: const Color(0xFF1C3D5A),
                  fontWeight: selected ? FontWeight.w800 : FontWeight.w600,
                  fontSize: 12,
                ),
              ),
              const SizedBox(width: 8),
              Flexible(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: Colors.black87,
                    fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
