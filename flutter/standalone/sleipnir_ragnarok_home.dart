// SleipnirRagnarokHome | single FlutterFlow custom widget.
// Additional project dependency: universal_web 1.1.1+1.
import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:universal_web/js_interop.dart';
import 'package:universal_web/web.dart' as web;
import 'package:go_router/go_router.dart' show GoRouter;
import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_wkwebview/webview_flutter_wkwebview.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';

const String sleipnirRagnarokVersion = 'ragnarok-20261204-v1';
const String sleipnirRagnarokUrl =
    'https://olympusmajoris-star.github.io/sleipnir-ai/runtime/ragnarok-20261204-v1/index.html';

// Only these runtime events can reach the app's navigation callback.
const Set<String> sleipnirRagnarokRoutes = <String>{
  'grocery',
  'fastfood',
  'restaurant',
  'retail',
  'convenience',
  'fastcasual',
  'pharmacy',
  'valhalla',
  'picscan',
  'virtualshop',
  'p2p',
  'talktoorder',
  'gaze',
};

Map<String, dynamic>? decodeSleipnirHomeMessage(String raw) {
  if (raw.length > 4096) return null;
  try {
    final data = jsonDecode(raw);
    if (data is! Map<String, dynamic> ||
        data['v'] != 1 ||
        data['version'] != sleipnirRagnarokVersion) {
      return null;
    }
    switch (data['type']) {
      case 'ready':
        return data['snapshot'] == sleipnirRagnarokVersion ? data : null;
      case 'navigate':
        final target = data['target'];
        if (target is! String || !sleipnirRagnarokRoutes.contains(target)) {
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
      uri.host.isNotEmpty &&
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

  /// Handles extra destinations beyond the existing HomePage routes.
  final Future Function(String target)? onNavigate;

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

  web.HTMLIFrameElement? _frame;
  JSFunction? _messageListener;
  JSFunction? _frameLoadListener;
  JSFunction? _historyListener;
  bool _browserHistoryChanged = false;
  int _navigationSequence = 0;
  static final String _origin = Uri.parse(sleipnirRagnarokUrl).origin;

  void _listenForPreview() {
    _messageListener = ((web.Event raw) {
      final event = raw as web.MessageEvent;
      final source = _frame?.contentWindow;
      if (source == null ||
          event.origin != _origin ||
          !event.source.strictEquals(source).toDart)
        return;
      final Object? data;
      try {
        data = event.data.dartify();
      } catch (_) {
        return;
      }
      if (data is! Map ||
          data['source'] != 'sleipnir-ragnarok-preview' ||
          data['v'] != 1 ||
          data['version'] != sleipnirRagnarokVersion)
        return;
      // Forward exactly the fields from the approved runtime protocol.
      final kind = data['type'];
      if (kind != 'ready' && kind != 'navigate' && kind != 'error') return;
      final target = data['target'];
      final snapshot = data['snapshot'];
      unawaited(
        _handle(
          jsonEncode({
            'type': kind,
            'v': 1,
            'version': sleipnirRagnarokVersion,
            if (target is String) 'target': target,
            if (snapshot is String) 'snapshot': snapshot,
          }),
        ),
      );
    }).toJS;
    web.window.addEventListener('message', _messageListener);
    _historyListener = ((web.Event _) {
      _browserHistoryChanged = true;
    }).toJS;
    web.window.addEventListener('popstate', _historyListener);
  }

  void _attachFrame(Object element) {
    if (!mounted) return;
    _detachFrame();
    final frame = element as web.HTMLIFrameElement;
    _frame = frame;
    frame.title = 'Sleipnir home';
    frame.style.width = '100%';
    frame.style.height = '100%';
    frame.style.border = '0';
    frame.style.display = 'block';
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    frame.setAttribute('referrerpolicy', 'origin');
    frame.setAttribute('allow', 'autoplay');
    _frameLoadListener = ((web.Event event) {
      frame.contentWindow?.postMessage(
        {
          'source': 'sleipnir-ragnarok-preview-host',
          'type': 'request-ready',
        }.jsify(),
        _origin.toJS,
      );
    }).toJS;
    frame.addEventListener('load', _frameLoadListener);
    frame.src = '${sleipnirRagnarokUrl}?preview=1';
    _timeout?.cancel();
    _timeout = Timer(const Duration(seconds: 35), () {
      if (mounted && !_ready) _fail('Sleipnir preview did not report ready.');
    });
  }

  void _detachFrame() {
    final listener = _frameLoadListener;
    if (listener != null) _frame?.removeEventListener('load', listener);
    _frameLoadListener = null;
    _frame = null;
  }

  void _retryWeb() {
    _timeout?.cancel();
    _detachFrame();
    setState(() {
      _generation++;
      _ready = false;
      _error = null;
    });
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    if (kIsWeb) {
      _listenForPreview();
      return;
    }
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
    setState(() {
      _ready = false;
      _error = null;
      _controller = null;
    });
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
      await c.addJavaScriptChannel(
        'SleipnirBridge',
        onMessageReceived: (m) {
          if (mounted && generation == _generation) {
            unawaited(_handle(m.message));
          }
        },
      );
      await c.setNavigationDelegate(
        NavigationDelegate(
          onNavigationRequest: (request) =>
              sleipnirHomeAllowsNavigation(request.url)
              ? NavigationDecision.navigate
              : NavigationDecision.prevent,
          onWebResourceError: (error) {
            if (generation == _generation && error.isForMainFrame == true) {
              _fail('Unable to load Sleipnir home. Please retry.');
            }
          },
        ),
      );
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
    if (mounted)
      setState(() {
        _ready = false;
        _error = reason;
      });
  }

  Future<void> _handle(String raw) async {
    final event = decodeSleipnirHomeMessage(raw);
    if (event == null || _disposed || !mounted) return;
    if (event['type'] == 'ready') {
      _timeout?.cancel();
      setState(() {
        _ready = true;
        _error = null;
      });
      if (!_foreground) unawaited(_setActive(false));
      return;
    }
    if (event['type'] == 'error') {
      _fail(event['message'] as String);
      return;
    }
    // Focusing the embedded home makes Flutter Web report "inactive".
    // Only a hidden browser tab should discard the tap from that iframe.
    final backgrounded = kIsWeb
        ? web.document.visibilityState == 'hidden'
        : !_foreground;
    if (!_ready || backgrounded) return;
    // Browser Back can restore the home route while pushNamed's Future is pending.
    if (_opening && !(kIsWeb && _browserHistoryChanged &&
        ModalRoute.of(context)?.isCurrent == true)) return;
    final navigation = ++_navigationSequence;
    _browserHistoryChanged = false;
    final target = event['target'] as String;
    _opening = true;
    try {
      await _setActive(false);
      await _openTarget(target);
    } catch (_) {
      _notice('This section could not be opened.');
    } finally {
      if (navigation == _navigationSequence) {
        _opening = false;
        if (mounted && _foreground) await _setActive(true);
      }
    }
  }

  Future<void> _openTarget(String target) async {
    if (!mounted || !sleipnirRagnarokRoutes.contains(target)) return;
    // FlutterFlow supplies an empty callback even when no action is configured.
    // Resolve the existing HomePage destinations before handing off custom ones.
    const mapCategories = {
      'grocery': 'grocery',
      'fastfood': 'fast_food',
      'restaurant': 'sit_down',
      'retail': 'retail',
    };
    const browseCategories = {
      'pharmacy': 'pharmacy',
      'convenience': 'Convenience Store',
      'fastcasual': 'Fast Casual',
    };
    final map = mapCategories[target];
    final browse = browseCategories[target];
    String? routeName;
    var query = const <String, String>{};
    if (map != null) {
      routeName = 'FastFoodMapPage';
      query = {'startCategory': map};
    } else if (browse != null) {
      routeName = 'NewStoreBrowes';
      query = {'category': browse};
    } else if (target == 'valhalla' || target == 'picscan') {
      routeName = target == 'valhalla' ? 'ValhallaV2' : 'OdinScan1';
    }
    final router = GoRouter.maybeOf(context);
    if (router != null && routeName != null) {
      String? location;
      try {
        location = router.namedLocation(routeName, queryParameters: query);
      } catch (_) {
        // An embedding app can supply its own destination via onNavigate.
      }
      if (location != null) {
        await router.push<void>(location);
        return;
      }
    }
    final callback = widget.onNavigate;
    if (callback != null) {
      await callback(target);
    } else {
      _notice('Not available yet.');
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
    if (kIsWeb) {
      _detachFrame();
      final listener = _messageListener;
      if (listener != null) web.window.removeEventListener('message', listener);
      final history = _historyListener;
      if (history != null) web.window.removeEventListener('popstate', history);
    }
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return BlockSemantics(
      child: SizedBox(
        width: widget.width,
        height: widget.height,
        child: ColoredBox(
          color: const Color(0xFF14110F),
          child: Stack(
            fit: StackFit.expand,
            children: [
              if (kIsWeb)
                HtmlElementView.fromTagName(
                  key: ValueKey(_generation),
                  tagName: 'iframe',
                  onElementCreated: _attachFrame,
                )
              else if (_controller != null)
                WebViewWidget(
                  controller: _controller!,
                  gestureRecognizers: <Factory<OneSequenceGestureRecognizer>>{
                    Factory<OneSequenceGestureRecognizer>(
                      () => EagerGestureRecognizer(),
                    ),
                  },
                ),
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
                          Text(
                            _error!,
                            textAlign: TextAlign.center,
                            style: const TextStyle(color: Colors.white),
                          ),
                          if (kIsWeb ||
                              defaultTargetPlatform == TargetPlatform.android ||
                              defaultTargetPlatform == TargetPlatform.iOS)
                            TextButton(
                              onPressed: kIsWeb
                                  ? _retryWeb
                                  : () => unawaited(_load()),
                              child: const Text('Retry'),
                            ),
                        ],
                      ),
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
