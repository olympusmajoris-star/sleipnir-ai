// FlutterFlow custom widget: SleipnirRagnarokHome.
// Candidate only. Do not deploy before owner approval.
// Dependencies: webview_flutter ^4.10.0, webview_flutter_android,
// webview_flutter_wkwebview (versions compatible with the existing project).
import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'sleipnir_ragnarok_preview_stub.dart'
    if (dart.library.js_interop) 'sleipnir_ragnarok_preview_web.dart';
import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_wkwebview/webview_flutter_wkwebview.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';

const String sleipnirRagnarokVersion = 'ragnarok-20261204-v1';
const String sleipnirRagnarokUrl =
    'https://olympusmajoris-star.github.io/sleipnir-ai/runtime/ragnarok-20261204-v1/index.html';

/// Stable IDs, not arbitrary FlutterFlow page names or untrusted URLs.
/// Map these to the EXISTING native routes, never to duplicate test pages.
const Set<String> sleipnirRagnarokRoutes = <String>{
  'grocery', 'fastfood', 'restaurant', 'retail', 'convenience',
  'fastcasual', 'pharmacy', 'valhalla', 'picscan', 'virtualshop',
  'p2p', 'talktoorder', 'birka', 'track', 'raven', 'gaze',
};

// All Asgard-only navigation remains unavailable in the tester build.
// Raven here must resolve ONLY to the existing Sleipnir messaging route;
// do not use it as an alternate entry into Asgard.
const Set<String> sleipnirRagnarokBlockedRoutes = <String>{'asgard'};

Map<String, dynamic>? decodeSleipnirHomeMessage(String raw) {
  if (raw.length > 4096) return null;
  try {
    final data = jsonDecode(raw);
    if (data is! Map<String, dynamic> ||
        data['v'] != 1 || data['version'] != sleipnirRagnarokVersion) {
      return null;
    }
    switch (data['type']) {
      case 'ready':
        return data['snapshot'] == sleipnirRagnarokVersion ? data : null;
      case 'navigate':
        final target = data['target'];
        if (target is! String ||
            !sleipnirRagnarokRoutes.contains(target) ||
            sleipnirRagnarokBlockedRoutes.contains(target)) {
          return null;
        }
        return <String, dynamic>{'type': 'navigate', 'target': target};
      case 'error':
        return <String, dynamic>{
          'type': 'error',
          'message': 'The homepage renderer could not finish loading.',
        };
      default:
        return null;
    }
  } catch (_) {
    return null;
  }
}

bool sleipnirHomeAllowsNavigation(String raw) {
  final uri = Uri.tryParse(raw);
  final allowed = Uri.parse(sleipnirRagnarokUrl);
  return uri != null &&
      uri.scheme == 'https' &&
      uri.userInfo.isEmpty &&
      uri.origin == allowed.origin &&
      uri.path == allowed.path &&
      !uri.hasQuery &&
      !uri.hasFragment;
}

class SleipnirRagnarokHome extends StatefulWidget {
  const SleipnirRagnarokHome({
    super.key,
    this.width,
    this.height,
    this.onNavigate,
  });

  final double? width;
  final double? height;

  /// FlutterFlow action callback: one string parameter named target.
  /// Preserve the application's existing auth, store lists, cart and order flow.
  final Future<void> Function(String target)? onNavigate;

  @override
  State<SleipnirRagnarokHome> createState() => _SleipnirRagnarokHomeState();
}

class _SleipnirRagnarokHomeState extends State<SleipnirRagnarokHome>
    with WidgetsBindingObserver {
  WebViewController? _controller;
  Timer? _timeout;
  bool _ready = false;
  bool _opening = false;
  bool _foreground = true;
  bool _disposed = false;
  String? _error;
  int _generation = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    if (kIsWeb) return; // Browser preview uses the isolated web adapter below.
    if (defaultTargetPlatform != TargetPlatform.android &&
        defaultTargetPlatform != TargetPlatform.iOS) {
      _error = 'This homepage requires the Android or iOS app.';
      return;
    }
    unawaited(_load());
  }

  Future<void> _load() async {
    final generation = ++_generation;
    _timeout?.cancel();
    if (!mounted) return;
    setState(() { _ready = false; _error = null; _controller = null; });
    try {
      PlatformWebViewControllerCreationParams params =
          const PlatformWebViewControllerCreationParams();
      if (WebViewPlatform.instance is WebKitWebViewPlatform) {
        params = WebKitWebViewControllerCreationParams(
          allowsInlineMediaPlayback: true,
          mediaTypesRequiringUserAction: const <PlaybackMediaTypes>{},
        );
      }
      final c = WebViewController.fromPlatformCreationParams(params);
      await c.setJavaScriptMode(JavaScriptMode.unrestricted);
      await c.setBackgroundColor(const Color(0xFF14110F));
      if (c.platform is AndroidWebViewController) {
        await (c.platform as AndroidWebViewController)
            .setMediaPlaybackRequiresUserGesture(false);
      }
      await c.addJavaScriptChannel('SleipnirBridge',
          onMessageReceived: (m) {
        if (mounted && generation == _generation) {
          unawaited(_handle(m.message));
        }
      });
      await c.setNavigationDelegate(NavigationDelegate(
        onNavigationRequest: (request) =>
            sleipnirHomeAllowsNavigation(request.url)
                ? NavigationDecision.navigate
                : NavigationDecision.prevent,
        onWebResourceError: (error) {
          if (generation == _generation && error.isForMainFrame == true) {
            _fail('Unable to load Sleipnir home. Please retry.');
          }
        },
      ));
      if (!mounted || generation != _generation) return;
      setState(() => _controller = c);
      _timeout = Timer(const Duration(seconds: 30), () {
        if (mounted && !_ready && generation == _generation) {
          _fail('Sleipnir home is taking too long to load. Please retry.');
        }
      });
      await c.loadRequest(Uri.parse(sleipnirRagnarokUrl));
    } catch (_) {
      if (generation == _generation) {
        _fail('Unable to open Sleipnir home. Please retry.');
      }
    }
  }

  void _fail(String reason) {
    _timeout?.cancel();
    if (mounted) setState(() { _ready = false; _error = reason; });
  }

  Future<void> _handle(String raw) async {
    final event = decodeSleipnirHomeMessage(raw);
    if (event == null || _disposed || !mounted) return;
    if (event['type'] == 'ready') {
      _timeout?.cancel();
      setState(() { _ready = true; _error = null; });
      if (!_foreground) unawaited(_setActive(false));
      return;
    }
    if (event['type'] == 'error') {
      _fail(event['message'] as String);
      return;
    }
    if (!_ready || _opening || !_foreground) return;
    final target = event['target'] as String;
    final callback = widget.onNavigate;
    if (callback == null) {
      _notice('This section is not available in this test build.');
      return;
    }
    _opening = true;
    try {
      await _setActive(false);
      await callback(target);
    } catch (_) {
      _notice('This section could not be opened.');
    } finally {
      _opening = false;
      if (mounted && _foreground) await _setActive(true);
    }
  }

  void _notice(String message) {
    if (!mounted) return;
    ScaffoldMessenger.maybeOf(context)?.showSnackBar(
      SnackBar(content: Text(message), duration: const Duration(seconds: 2)),
    );
  }

  Future<void> _setActive(bool active) async {
    if (_disposed) return;
    try {
      await _controller?.runJavaScript(
        'window.SleipnirHomeRuntime?.setActive(${active ? 'true' : 'false'});',
      );
    } catch (_) {
      // The WebView may be loading, paused, or already disposed.
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    _foreground = state == AppLifecycleState.resumed;
    unawaited(_setActive(_foreground && !_opening));
  }

  @override
  void dispose() {
    _timeout?.cancel();
    _generation++;
    unawaited(_setActive(false));
    _disposed = true;
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (kIsWeb) {
      return SizedBox(width: widget.width, height: widget.height,
        child: SleipnirRagnarokWebPreview(onNavigate: (target) async {
          final callback = widget.onNavigate;
          if (callback == null) { _notice('Not available yet'); return; }
          await callback(target);
        }));
    }
    return SizedBox(
    width: widget.width,
    height: widget.height,
    child: ColoredBox(
      color: const Color(0xFF14110F),
      child: Stack(
        fit: StackFit.expand,
        children: [
          if (_controller != null) WebViewWidget(controller: _controller!),
          if (!_ready && _error == null)
            const ColoredBox(
              color: Color(0xFF14110F),
              child: Center(child: CircularProgressIndicator()),
            ),
          if (_error != null)
            ColoredBox(
              color: const Color(0xFF14110F),
              child: Center(
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(_error!, textAlign: TextAlign.center,
                          style: const TextStyle(color: Colors.white)),
                      if (!kIsWeb &&
                          (defaultTargetPlatform == TargetPlatform.android ||
                           defaultTargetPlatform == TargetPlatform.iOS))
                        TextButton(onPressed: () => unawaited(_load()),
                            child: const Text('Retry')),
                    ],
                  ),
                ),
              ),
            ),
        ],
      ),
    ),
  );
  }
}
