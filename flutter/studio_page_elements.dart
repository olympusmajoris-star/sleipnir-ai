// Installable companion widget for the shared Studio page-element renderer.
// Reads published exact-target layers only. It never reads a device draft.
// Keep the existing webview_flutter packages/versions used by AsgardStudioSurface.
// The app must place this surface in the intended Stack/ClipRect: behind its
// foreground for backgrounds, or above it for foreground elements. Adding this
// file alone does not connect or replace any existing FlutterFlow page.
import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';
import 'package:webview_flutter_wkwebview/webview_flutter_wkwebview.dart';

const studioElementsRuntimeUrl =
    'https://olympusmajoris-star.github.io/sleipnir-ai/runtime/elements-20261203-v1/studio-elements-surface.html';

const _elementKeys = ['page', 'store', 'aisle', 'part', 'layer'];
const _elementLimits = {
  'page': 180,
  'store': 128,
  'aisle': 256,
  'part': 256,
  'layer': 256,
};

Map<String, String> studioElementsTarget(Map<String, dynamic> input) {
  if (input.keys.any((key) => !_elementKeys.contains(key))) {
    throw const FormatException('Choose an exact page-element target.');
  }
  final out = <String, String>{};
  for (final key in _elementKeys) {
    final value = input[key] ?? '';
    if (value is! String ||
        value.length > _elementLimits[key]! ||
        value.trim() != value ||
        RegExp(r'[\x00-\x1f\x7f]').hasMatch(value)) {
      throw FormatException('Invalid $key identifier.');
    }
    out[key] = value;
  }
  if (out['page']!.isEmpty ||
      (out['aisle']!.isNotEmpty && out['store']!.isEmpty)) {
    throw const FormatException(
      'A page and the containing store for an aisle are required.',
    );
  }
  return Map.unmodifiable(out);
}

Uri studioElementsUri(Map<String, dynamic> input, {bool interactive = false}) {
  final target = studioElementsTarget(input);
  return Uri.parse(studioElementsRuntimeUrl).replace(queryParameters: {
    for (final key in _elementKeys)
      if (target[key]!.isNotEmpty) key: target[key]!,
    'interactive': interactive ? '1' : '0',
  });
}

bool studioElementsAllowsNavigation(Uri runtime, String value, bool mainFrame) {
  final uri = Uri.tryParse(value);
  if (uri == null ||
      uri.scheme != 'https' ||
      !uri.hasAuthority ||
      uri.userInfo.isNotEmpty ||
      uri.origin != runtime.origin) return false;
  if (mainFrame) {
    return uri.replace(fragment: '').toString() ==
        runtime.replace(fragment: '').toString();
  }
  final directory = runtime.path.substring(0, runtime.path.lastIndexOf('/') + 1);
  return uri.path == '${directory}studio-component-surface.html';
}

Map<String, dynamic>? _elementAction(dynamic input) {
  if (input is! Map<String, dynamic>) return null;
  final type = input['type'];
  final uuid = RegExp(
    r'^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$',
  );
  if (type == 'navigate') {
    const pages = {
      'raven', 'home', 'shome', 'store', 'browse', 'convo', 'share',
      'heimdall', 'track', 'swap', 'ads', 'shoppost', 'deals',
    };
    final page = input['target'];
    if (page is! String || !pages.contains(page)) return null;
    if (page == 'store') {
      final store = input['storeId'];
      if (store is! String || !uuid.hasMatch(store)) return null;
      return {'type': type, 'target': page, 'storeId': store};
    }
    if (page == 'browse') {
      final category = input['pageType'] ?? 'grocery';
      if (!{'grocery', 'fast_food', 'restaurant', 'retail', 'valhalla'}
          .contains(category)) return null;
      return {'type': type, 'target': page, 'pageType': category};
    }
    return {'type': type, 'target': page};
  }
  if (type == 'product') {
    final product = input['productId'];
    final store = input['storeId'];
    if (product is! String || store is! String ||
        !uuid.hasMatch(product) || !uuid.hasMatch(store)) return null;
    return {'type': type, 'productId': product, 'storeId': store};
  }
  if (type == 'contact') {
    final contact = input['contactId'];
    if (contact is! String || contact.isEmpty || contact.length > 128 ||
        RegExp(r'[\x00-\x1f\x7f]').hasMatch(contact)) return null;
    return {'type': type, 'contactId': contact};
  }
  return null;
}

/// Transparent elements for one exact Studio target. Leave [interactive] false
/// for decorative layers: the native controls underneath continue receiving taps.
/// For a top strip, constrain this widget to that strip and use its exact part ID.
class StudioPageElementsSurface extends StatefulWidget {
  const StudioPageElementsSurface({
    super.key,
    this.width,
    this.height,
    required this.page,
    this.storeId = '',
    this.aisleId = '',
    this.partId = '',
    this.layerId = '',
    this.enabled = true,
    this.interactive = false,
    this.onReady,
    this.onError,
    this.onAction,
  });

  final double? width;
  final double? height;
  final String page;
  final String storeId;
  final String aisleId;
  final String partId;
  final String layerId;
  final bool enabled;
  final bool interactive;
  final Future Function(int revision)? onReady;
  final Future Function(String message)? onError;
  final Future Function(String actionJson)? onAction;

  @override
  State<StudioPageElementsSurface> createState() => _StudioPageElementsState();
}

class _StudioPageElementsState extends State<StudioPageElementsSurface>
    with WidgetsBindingObserver {
  WebViewController? _controller;
  Map<String, String>? _target;
  Timer? _timeout;
  bool _ready = false;
  bool _resumed = true;
  int _generation = 0;
  int _lastRevision = -1;

  bool get _supported => !kIsWeb && {
    TargetPlatform.android, TargetPlatform.iOS, TargetPlatform.macOS,
  }.contains(defaultTargetPlatform);

  Map<String, String> get _requested => {
    'page': widget.page, 'store': widget.storeId, 'aisle': widget.aisleId,
    'part': widget.partId, 'layer': widget.layerId,
  };

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    if (_supported && widget.enabled) unawaited(_configure());
    if (!_supported) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _fail(
        'StudioPageElementsSurface requires Android, iOS or macOS.',
      ));
    }
  }

  Future<void> _quietScript(WebViewController? controller, String script) async {
    if (controller == null) return;
    try { await controller.runJavaScript(script); } catch (_) {}
  }

  Future<void> _configure() async {
    final generation = ++_generation;
    _timeout?.cancel();
    _lastRevision = -1;
    try {
      final target = studioElementsTarget(_requested);
      final runtime = studioElementsUri(target, interactive: widget.interactive);
      PlatformWebViewControllerCreationParams params =
          const PlatformWebViewControllerCreationParams();
      if (WebViewPlatform.instance is WebKitWebViewPlatform) {
        params = WebKitWebViewControllerCreationParams(
          allowsInlineMediaPlayback: true,
          mediaTypesRequiringUserAction: const <PlaybackMediaTypes>{},
        );
      }
      final controller = WebViewController.fromPlatformCreationParams(params);
      await controller.setJavaScriptMode(JavaScriptMode.unrestricted);
      await controller.setBackgroundColor(const Color(0x00000000));
      await controller.enableZoom(false);
      if (controller.platform is AndroidWebViewController) {
        await (controller.platform as AndroidWebViewController)
            .setMediaPlaybackRequiresUserGesture(false);
      }
      await controller.addJavaScriptChannel('StudioElementsBridge',
        onMessageReceived: (message) {
          if (generation == _generation && mounted) unawaited(_message(message.message));
        },
      );
      await controller.setNavigationDelegate(NavigationDelegate(
        onNavigationRequest: (request) => studioElementsAllowsNavigation(
          runtime, request.url, request.isMainFrame,
        ) ? NavigationDecision.navigate : NavigationDecision.prevent,
        onPageFinished: (url) {
          if (generation == _generation && studioElementsAllowsNavigation(runtime, url, true)) {
            unawaited(_pushActive());
          }
        },
        onWebResourceError: (error) {
          if (generation == _generation && error.isForMainFrame == true) {
            _fail('Published page elements could not load.');
          }
        },
      ));
      if (!mounted || generation != _generation) return;
      final previous = _controller;
      setState(() { _controller = controller; _target = target; _ready = false; });
      unawaited(_quietScript(previous, 'window.StudioElements?.dispose();'));
      if (previous != null) {
        unawaited(previous.removeJavaScriptChannel('StudioElementsBridge').catchError((_) {}));
      }
      _timeout = Timer(const Duration(seconds: 30), () {
        if (generation == _generation && !_ready) _fail('Page elements did not finish loading.');
      });
      await controller.loadRequest(runtime);
    } on FormatException catch (error) {
      if (generation == _generation) _fail(error.message);
    } catch (_) {
      if (generation == _generation) _fail('Page elements could not start on this device.');
    }
  }

  Future<void> _pushActive() => _quietScript(_controller,
    'if(window.StudioElements){'
    'window.StudioElements.setInteractive(${widget.interactive});'
    'window.StudioElements.setActive(${widget.enabled && _resumed});}',
  );

  Future<void> _message(String raw) async {
    if (raw.length > 65536 || !mounted) return;
    try {
      final event = jsonDecode(raw);
      if (event is! Map<String, dynamic> || event['v'] != 1 ||
          event['surface'] != 'studio-elements') return;
      final type = event['type'];
      if (event['target'] != null) {
        final value = event['target'];
        if (value is! Map<String, dynamic>) return;
        final incoming = studioElementsTarget(value);
        if (_target == null || _elementKeys.any((key) => incoming[key] != _target![key])) return;
      } else if (type != 'error') return;
      if (type == 'error') {
        final message = event['message'];
        if (message is String) _fail(message.substring(0, message.length.clamp(0, 500)));
      } else if (type == 'ready') {
        final revision = event['revision'];
        if (revision is! int || revision < 0 || revision < _lastRevision) return;
        _timeout?.cancel();
        final changed = revision != _lastRevision || !_ready;
        _lastRevision = revision;
        setState(() => _ready = true);
        await _pushActive();
        if (changed) await widget.onReady?.call(revision);
      } else if (type == 'action' && _ready && widget.enabled && widget.interactive && _resumed) {
        final action = _elementAction(event['action']);
        if (action != null) await widget.onAction?.call(jsonEncode(action));
      }
    } catch (_) {
      // Unsupported bridge messages never become app actions.
    }
  }

  void _fail(String message) {
    if (!mounted) return;
    _timeout?.cancel();
    setState(() => _ready = false);
    unawaited(_notifyError(message));
  }

  Future<void> _notifyError(String message) async {
    try { await widget.onError?.call(message); } catch (_) {}
  }

  @override
  void didUpdateWidget(covariant StudioPageElementsSurface oldWidget) {
    super.didUpdateWidget(oldWidget);
    final changed = oldWidget.page != widget.page || oldWidget.storeId != widget.storeId ||
        oldWidget.aisleId != widget.aisleId || oldWidget.partId != widget.partId || oldWidget.layerId != widget.layerId;
    final targetPending = _target == null || _elementKeys.any((key) => _requested[key] != _target![key]);
    if (_supported && widget.enabled && (changed || targetPending || _controller == null)) unawaited(_configure());
    else unawaited(_pushActive());
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    _resumed = state == AppLifecycleState.resumed;
    unawaited(_pushActive());
  }

  @override
  void dispose() {
    _generation++;
    _timeout?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    unawaited(_quietScript(_controller, 'window.StudioElements?.dispose();'));
    unawaited(_controller?.removeJavaScriptChannel('StudioElementsBridge').catchError((_) {}));
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => SizedBox(
    width: widget.width,
    height: widget.height,
    child: !widget.enabled || !_supported || _controller == null
      ? const SizedBox.shrink()
      : IgnorePointer(
          ignoring: !widget.interactive || !_ready,
          child: Opacity(
            opacity: _ready ? 1 : 0,
            child: WebViewWidget(controller: _controller!),
          ),
        ),
  );
}
