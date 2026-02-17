import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../../boat/presentation/controller/boat_controller.dart';
import '../../../boat/presentation/pages/registration_form_page.dart';
import '../../../../services/language_service.dart';
import '../controller/auth_controller.dart';

class LoginPage extends StatefulWidget {
  const LoginPage({super.key});

  @override
  State<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    final success = await context.read<AuthController>().login(
      _emailController.text,
      _passwordController.text,
    );
    if (!mounted || !success) return;
    Navigator.of(
      context,
      rootNavigator: true,
    ).popUntil((route) => route.isFirst);
  }

  Future<void> _goToRegister() async {
    final boatController = context.read<BoatController>();
    await Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => RegistrationFormPage(controller: boatController),
      ),
    );
  }

  InputDecoration _inputDecoration(String label) {
    return InputDecoration(
      labelText: label,
      labelStyle: const TextStyle(
        color: Color(0xFF1C3D5A),
        fontWeight: FontWeight.w600,
      ),
      filled: true,
      fillColor: Colors.white,
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: BorderSide(color: Colors.blueGrey.shade100),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: BorderSide(color: Colors.blueGrey.shade100),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: Color(0xFF1C3D5A), width: 1.2),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthController>();
    final lang = context.watch<LanguageService>();
    final loading = auth.stage == AuthStage.loading;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final emailLabel = lang.pick(fr: 'Email', ar: 'البريد الإلكتروني');
    final passLabel = lang.pick(fr: 'Mot de passe', ar: 'كلمة المرور');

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
          SafeArea(
            child: Center(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(16),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 460),
                  child: Container(
                    padding: const EdgeInsets.all(18),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.93),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(
                        color: Colors.white.withValues(alpha: 0.75),
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.12),
                          blurRadius: 16,
                          offset: const Offset(0, 8),
                        ),
                      ],
                    ),
                    child: Form(
                      key: _formKey,
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Align(
                            alignment: Alignment.centerLeft,
                            child: IconButton(
                              onPressed: () => Navigator.pop(context),
                              icon: const Icon(Icons.arrow_back),
                              color: const Color(0xFF1C3D5A),
                            ),
                          ),
                          Hero(
                            tag: 'seasos_logo',
                            child: Image.asset(
                              'assets/logo.png',
                              width: 72,
                              height: 72,
                            ),
                          ),
                          const SizedBox(height: 12),
                          Text(
                            lang.pick(
                              fr: 'Connexion proprietaire',
                              ar: 'دخول المالك',
                            ),
                            textAlign: TextAlign.center,
                            style: const TextStyle(
                              color: Color(0xFF1C3D5A),
                              fontWeight: FontWeight.w800,
                              fontSize: 20,
                            ),
                          ),
                          const SizedBox(height: 14),
                          TextFormField(
                            controller: _emailController,
                            keyboardType: TextInputType.emailAddress,
                            decoration: _inputDecoration(emailLabel),
                            validator: (v) {
                              if (v == null || v.trim().isEmpty) {
                                return lang.pick(
                                  fr: 'Email requis',
                                  ar: 'البريد مطلوب',
                                );
                              }
                              if (!RegExp(
                                r'^\S+@\S+\.\S+$',
                              ).hasMatch(v.trim())) {
                                return lang.pick(
                                  fr: 'Email invalide',
                                  ar: 'بريد غير صالح',
                                );
                              }
                              return null;
                            },
                          ),
                          const SizedBox(height: 12),
                          TextFormField(
                            controller: _passwordController,
                            obscureText: true,
                            decoration: _inputDecoration(passLabel),
                            validator: (v) => (v == null || v.trim().isEmpty)
                                ? lang.pick(
                                    fr: 'Mot de passe requis',
                                    ar: 'كلمة المرور مطلوبة',
                                  )
                                : null,
                          ),
                          const SizedBox(height: 12),
                          if (auth.message != null && auth.message!.isNotEmpty)
                            Text(
                              auth.message!,
                              style: const TextStyle(color: Colors.red),
                              textAlign: TextAlign.center,
                            ),
                          if (auth.message != null && auth.message!.isNotEmpty)
                            const SizedBox(height: 12),
                          ElevatedButton(
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFF1C3D5A),
                              foregroundColor: Colors.white,
                              padding: const EdgeInsets.symmetric(vertical: 12),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(12),
                              ),
                            ),
                            onPressed: loading ? null : _submit,
                            child: Text(
                              loading
                                  ? lang.pick(
                                      fr: 'Connexion...',
                                      ar: 'جار الدخول...',
                                    )
                                  : lang.pick(
                                      fr: 'Se connecter',
                                      ar: 'تسجيل الدخول',
                                    ),
                            ),
                          ),
                          const SizedBox(height: 8),
                          TextButton(
                            onPressed: loading ? null : _goToRegister,
                            child: Text(
                              lang.pick(
                                fr: 'Creer un compte proprietaire',
                                ar: 'إنشاء حساب مالك',
                              ),
                              style: const TextStyle(
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
