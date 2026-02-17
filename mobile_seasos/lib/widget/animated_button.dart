import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

class AnimatedButton extends StatefulWidget {
  final String text;
  final IconData icon;
  final Color color;
  final VoidCallback? onTap;
  final bool isUrgency;
  final bool enabled;

  const AnimatedButton({
    Key? key,
    required this.text,
    required this.icon,
    required this.color,
    required this.onTap,
    this.isUrgency = false,
    this.enabled = true,
  }) : super(key: key);


  @override
  _AnimatedButtonState createState() => _AnimatedButtonState();
}


class _AnimatedButtonState extends State<AnimatedButton>
    with SingleTickerProviderStateMixin {
  late AnimationController _controller;
  late Animation<double> _scale;
  late Animation<double> _haloRadius;
  late Animation<double> _haloOpacity;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: widget.isUrgency
          ? const Duration(seconds: 1)
          : const Duration(milliseconds: 100),
    );

    if (widget.isUrgency) {
      _scale = Tween<double>(begin: 1.0, end: 1.05)
          .animate(CurvedAnimation(parent: _controller, curve: Curves.easeInOut));
      _haloRadius = Tween<double>(begin: 50, end: 70)
          .animate(CurvedAnimation(parent: _controller, curve: Curves.easeInOut));
      _haloOpacity = Tween<double>(begin: 0.3, end: 0.8)
          .animate(CurvedAnimation(parent: _controller, curve: Curves.easeInOut));
      _controller.repeat(reverse: true);
    } else {
      _scale = Tween<double>(begin: 1.0, end: 0.95).animate(_controller);
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  @override
  Widget build(BuildContext context) {
    return GestureDetector(
  onTapDown: widget.enabled && !widget.isUrgency
      ? (_) => _controller.forward()
      : null,
  onTapUp: widget.enabled
      ? (_) {
          HapticFeedback.lightImpact();
          if (!widget.isUrgency) _controller.reverse();
          widget.onTap?.call();
        }
      : null,
  onTapCancel: widget.enabled && !widget.isUrgency
      ? () => _controller.reverse()
      : null,
      
      child: AnimatedBuilder(
        animation: _controller,
        builder: (context, child) {
          return Opacity(
            opacity: widget.enabled ? 1.0 : 0.5, // 👈 feedback visuel
            child: Stack(
              alignment: Alignment.center,
              children: [
                if (widget.isUrgency)
                  IgnorePointer(
                    ignoring: !widget.enabled,
                    child: Container(
                      width: _haloRadius.value * 2,
                      height: _haloRadius.value * 2,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        boxShadow: [
                          BoxShadow(
                            color: widget.color.withValues(alpha:_haloOpacity.value),
                            blurRadius: 30,
                            spreadRadius: 10,
                          ),
                        ],
                      ),
                    ),
                  ),

                ScaleTransition(
                  scale: _scale,
                  child: Container(
                    width: 210,
                    constraints: const BoxConstraints(minHeight: 54),
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        colors: [
                          widget.color,
                          widget.color.withValues(alpha:0.7),
                        ],
                      ),
                      borderRadius: BorderRadius.circular(12),
                      boxShadow: const [
                        BoxShadow(
                          color: Colors.black26,
                          offset: Offset(0, 4),
                          blurRadius: 6,
                        )
                      ],
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(widget.icon, color: Colors.white),
                        const SizedBox(width: 8),
                        Flexible(
                          child: Text(
                            widget.text,
                            maxLines: 2,
                            textAlign: TextAlign.center,
                            overflow: TextOverflow.fade,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 14,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }

}
