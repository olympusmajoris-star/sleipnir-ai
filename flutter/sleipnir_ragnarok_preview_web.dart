// Web-only helper for the Sleipnir Ragnarök custom widget.
// This library MUST be imported conditionally; never import dart:js_interop into a native build.
import 'dart:async';
import 'dart:js_interop';
import 'package:flutter/material.dart';
import 'package:web/web.dart' as web;

const _origin = 'https://olympusmajoris-star.github.io';
const _version = 'ragnarok-20261204-v1';
const _url = '$_origin/sleipnir-ai/runtime/$_version/index.html?preview=1';
const _allowed = <String>{
  'grocery', 'fastfood', 'restaurant', 'retail', 'convenience',
  'fastcasual', 'pharmacy', 'valhalla', 'picscan', 'virtualshop',
  'p2p', 'talktoorder', 'gaze',
};

@JS('Object.is')
external bool _sameObject(JSAny? a, JSAny? b);

class SleipnirRagnarokWebPreview extends StatefulWidget {
  const SleipnirRagnarokWebPreview({super.key, this.onNavigate});
  final Future<void> Function(String target)? onNavigate;

  @override
  State<SleipnirRagnarokWebPreview> createState() =>
      _SleipnirRagnarokWebPreviewState();
}

class _SleipnirRagnarokWebPreviewState
    extends State<SleipnirRagnarokWebPreview> {
  web.HTMLIFrameElement? _frame;
  JSFunction? _frameLoadListener;
  late final JSFunction _messageListener;
  Timer? _wait;
  bool _ready = false;
  bool _opening = false;
  String? _problem;
  int _generation = 0;

  @override
  void initState() {
    super.initState();
    _messageListener = ((web.Event raw) {
      final event = raw as web.MessageEvent;
      final window = _frame?.contentWindow;
      if (window == null || event.origin != _origin ||
          !_sameObject(event.source, window)) {
        return;
      }
      // Only the known child frame can send a message. It never sends credentials.
      final Object? data;
      try {
        data = event.data.dartify();
      } catch (_) {
        return;
      }
      if (data is! Map ||
          data['source'] != 'sleipnir-ragnarok-preview' ||
          data['v'] != 1 || data['version'] != _version || !mounted) {
        return;
      }
      switch (data['type']) {
        case 'ready':
          if (data['snapshot'] != _version) return;
          _wait?.cancel();
          if (!_ready || _problem != null) {
            setState(() { _ready = true; _problem = null; });
          }
          break;
        case 'error':
          _wait?.cancel();
          setState(() { _problem = 'The homepage renderer reported an error.'; });
          break;
        case 'navigate':
          final target = data['target'];
          if (_ready && target is String && _allowed.contains(target)) {
            unawaited(_navigate(target));
          }
          break;
      }
    }).toJS;
    web.window.addEventListener('message', _messageListener);
  }

  Future<void> _navigate(String target) async {
    if (_opening || !mounted) return;
    final callback = widget.onNavigate;
    if (callback == null) {
      ScaffoldMessenger.maybeOf(context)?.showSnackBar(
        const SnackBar(content: Text('Not available yet')),
      );
      return;
    }
    _opening = true;
    try {
      await callback(target);
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.maybeOf(context)?.showSnackBar(
          const SnackBar(content: Text('This section could not be opened.')),
        );
      }
    } finally {
      _opening = false;
    }
  }

  void _requestReady() {
    _frame?.contentWindow?.postMessage(
      <String, Object?>{
        'source': 'sleipnir-ragnarok-preview-host',
        'type': 'request-ready',
      }.jsify(), _origin.toJS,
    );
  }

  void _attach(Object element) {
    final frame = element as web.HTMLIFrameElement;
    _detachFrame();
    _frame = frame;
    frame.style.width = '100%';
    frame.style.height = '100%';
    frame.style.border = '0';
    frame.style.display = 'block';
    frame.title = 'Sleipnir home';
    frame.setAttribute('allow', 'autoplay');
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    frame.setAttribute('referrerpolicy', 'origin');
    _frameLoadListener = ((web.Event _) { _requestReady(); }).toJS;
    frame.addEventListener('load', _frameLoadListener);
    // Load the absolute URL in a real iframe, never fetch HTML into srcdoc.
    frame.src = _url;
    _wait?.cancel();
    _wait = Timer(const Duration(seconds: 35), () {
      if (mounted && !_ready) {
        _requestReady();
        setState(() {
          _problem = 'Preview did not report ready. Retry if the page is blank.';
        });
      }
    });
  }

  void _detachFrame() {
    final frame = _frame;
    final listener = _frameLoadListener;
    if (frame != null && listener != null) {
      frame.removeEventListener('load', listener);
    }
    _frame = null;
    _frameLoadListener = null;
  }

  void _retry() {
    _wait?.cancel();
    _detachFrame();
    setState(() {
      _generation++;
      _ready = false;
      _problem = null;
    });
  }

  @override
  void dispose() {
    _wait?.cancel();
    _detachFrame();
    web.window.removeEventListener('message', _messageListener);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ColoredBox(
    color: const Color(0xFF14110F),
    child: Column(
      children: [
        if (!_ready || _problem != null)
          Material(
            color: const Color(0xFF1D2229),
            child: Row(children: [
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.all(8),
                  child: Text(_problem ?? 'Loading Sleipnir preview…',
                    style: const TextStyle(color: Colors.white, fontSize: 12)),
                ),
              ),
              if (_problem != null)
                TextButton(onPressed: _retry, child: const Text('Retry')),
            ]),
          ),
        Expanded(
          child: HtmlElementView.fromTagName(
            key: ValueKey('sleipnir-web-preview-$_generation'),
            tagName: 'iframe',
            onElementCreated: _attach,
          ),
        ),
      ],
    ),
  );
}
