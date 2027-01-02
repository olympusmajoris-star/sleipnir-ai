
// ============================================================
// THE TOWN. First screen of Valhalla: the real-town map, the flight down to a
// store and the street you swipe. Tapping a door opens that store's own menu.
// ============================================================
const String _vTownUrl =
    'https://olympusmajoris-star.github.io/sleipnir-ai/runtime/valhalla-20270102/index.html';

class _VTown extends StatefulWidget {
  const _VTown();

  @override
  State<_VTown> createState() => _VTownState();
}

class _VTownState extends State<_VTown> with WidgetsBindingObserver {
  static final String _origin = Uri.parse(_vTownUrl).origin;
  final _sb = Supabase.instance.client;
  WebViewController? _web;
  web.HTMLIFrameElement? _frame;
  JSFunction? _messages;
  JSFunction? _loaded;
  Timer? _limit;
  Timer? _liveTimer;
  bool _ready = false;
  bool _opening = false;
  bool _foreground = true;
  bool _top = true;
  String? _error;
  int _turn = 0;
  Map<String, String> _pages = {};
  List<Map<String, dynamic>> _live = [];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    unawaited(_readPages());
    unawaited(_readLive());
    _liveTimer = Timer.periodic(
      const Duration(seconds: 30),
      (_) => unawaited(_readLive()),
    );
    if (kIsWeb) {
      _messages = ((web.Event raw) {
        final event = raw as web.MessageEvent;
        final source = _frame?.contentWindow;
        if (source == null ||
            event.origin != _origin ||
            !event.source.strictEquals(source).toDart) return;
        final Object? data;
        try {
          data = event.data.dartify();
        } catch (_) {
          return;
        }
        if (data is Map) unawaited(_hear(data));
      }).toJS;
      web.window.addEventListener('message', _messages);
      _startLimit();
    } else {
      unawaited(_load());
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _turn++;
    _limit?.cancel();
    _liveTimer?.cancel();
    if (kIsWeb) {
      final m = _messages;
      if (m != null) web.window.removeEventListener('message', m);
      _dropFrame();
    }
    super.dispose();
  }

  // Coming back from a menu always wakes the page, even after a browser Back.
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final top = ModalRoute.of(context)?.isCurrent ?? true;
    if (top && !_top && _opening) {
      _opening = false;
      _say('active', true);
    }
    _top = top;
    _sendInset();
  }

  void _dropFrame() {
    final l = _loaded;
    if (l != null) _frame?.removeEventListener('load', l);
    _loaded = null;
    _frame = null;
  }

  void _startLimit() {
    _limit?.cancel();
    _limit = Timer(const Duration(seconds: 40), () {
      if (mounted && !_ready) {
        setState(() => _error = 'Valhalla is taking too long to load.');
      }
    });
  }

  Future<void> _load() async {
    final turn = ++_turn;
    setState(() {
      _ready = false;
      _error = null;
      _web = null;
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
      await c.setBackgroundColor(const Color(0xFFF3F6F8));
      if (c.platform is AndroidWebViewController) {
        await (c.platform as AndroidWebViewController)
            .setMediaPlaybackRequiresUserGesture(false);
      }
      await c.addJavaScriptChannel(
        'SleipnirBridge',
        onMessageReceived: (m) {
          if (!mounted || turn != _turn || m.message.length > 2000) return;
          try {
            final data = jsonDecode(m.message);
            if (data is Map) unawaited(_hear(data));
          } catch (_) {}
        },
      );
      await c.setNavigationDelegate(
        NavigationDelegate(
          onNavigationRequest: (r) => r.url.startsWith(_vTownUrl)
              ? NavigationDecision.navigate
              : NavigationDecision.prevent,
          onWebResourceError: (e) {
            if (turn == _turn && mounted && e.isForMainFrame == true) {
              setState(() => _error = 'Valhalla could not load.');
            }
          },
        ),
      );
      if (!mounted || turn != _turn) return;
      setState(() => _web = c);
      _startLimit();
      await c.loadRequest(Uri.parse(_vTownUrl));
    } catch (_) {
      if (mounted && turn == _turn) {
        setState(() => _error = 'Valhalla could not load.');
      }
    }
  }

  void _attach(Object element) {
    if (!mounted) return;
    _dropFrame();
    final f = element as web.HTMLIFrameElement;
    _frame = f;
    f.title = 'Valhalla';
    f.style.width = '100%';
    f.style.height = '100%';
    f.style.border = '0';
    f.style.display = 'block';
    f.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    f.setAttribute('referrerpolicy', 'origin');
    f.setAttribute('allow', 'autoplay');
    _loaded = ((web.Event _) {
      _say('hello', null);
    }).toJS;
    f.addEventListener('load', _loaded);
    f.src = _vTownUrl;
  }

  void _retry() {
    if (kIsWeb) {
      _dropFrame();
      setState(() {
        _turn++;
        _ready = false;
        _error = null;
      });
      _startLimit();
    } else {
      unawaited(_load());
    }
  }

  // Everything the app tells the page goes through here.
  void _say(String what, Object? value) {
    if (kIsWeb) {
      final Map<String, Object?> m = {
        'source': 'sleipnir-valhalla-host',
        'type': what,
      };
      if (what == 'streams') m['list'] = value;
      if (what == 'active') m['on'] = value;
      _frame?.contentWindow?.postMessage(m.jsify(), _origin.toJS);
      return;
    }
    final c = _web;
    if (c == null || !_ready) return;
    final call = what == 'streams'
        ? 'streams(${jsonEncode(value)})'
        : what == 'active'
            ? 'setActive($value)'
            : what == 'back'
                ? 'back()'
                : '';
    if (call.isEmpty) return;
    unawaited(() async {
      try {
        await c.runJavaScript('window.Valhalla&&window.Valhalla.$call;');
      } catch (_) {}
    }());
  }

  void _sendInset() {
    if (!mounted || !_ready) return;
    final p = MediaQuery.of(context).padding;
    if (kIsWeb) {
      final Map<String, Object?> m = {
        'source': 'sleipnir-valhalla-host',
        'type': 'inset',
        'top': p.top,
        'bottom': p.bottom,
      };
      _frame?.contentWindow?.postMessage(m.jsify(), _origin.toJS);
      return;
    }
    final c = _web;
    unawaited(() async {
      try {
        await c?.runJavaScript(
            'window.Valhalla&&window.Valhalla.inset(${p.top},${p.bottom});');
      } catch (_) {}
    }());
  }

  Future<void> _readPages() async {
    try {
      final rows = _vRows(
        await _sb
            .from('valhalla_stores')
            .select('store_id,menu_page')
            .eq('is_active', true)
            .timeout(const Duration(seconds: 20)),
      );
      _pages = {
        for (final r in rows) _vText(r['store_id']): _vText(r['menu_page'])
      };
    } catch (_) {}
  }

  // The people who are live now. Same door as Asgard: while Asgard is closed
  // only admins see them.
  Future<void> _readLive() async {
    try {
      if (_sb.auth.currentUser == null) return;
      if (!await SleipnirRagnarokHome.asgardOpen()) return;
      final rows = _vRows(
        await _sb
            .from('live_streams')
            .select('id,display_name,avatar_url,viewer_count,follower_count')
            .eq('is_live', true)
            .order('viewer_count', ascending: false)
            .limit(8)
            .timeout(const Duration(seconds: 20)),
      );
      if (!mounted) return;
      _live = [
        for (final r in rows)
          <String, dynamic>{
            'id': _vText(r['id']),
            'name': _vText(r['display_name']),
            'face': _vText(r['avatar_url']),
            'fans': _vNum(r['follower_count']).round(),
            'views': _vNum(r['viewer_count']).round(),
          }
      ];
      if (_ready) _say('streams', _live);
    } catch (_) {}
  }

  Future<void> _hear(Map data) async {
    if (!mounted || data['v'] != 1 || data['source'] != 'sleipnir-valhalla') {
      return;
    }
    switch (data['type']) {
      case 'ready':
        _limit?.cancel();
        setState(() {
          _ready = true;
          _error = null;
        });
        _sendInset();
        _say('streams', _live);
        return;
      case 'error':
        setState(() => _error = 'Valhalla could not load.');
        return;
      case 'back':
        if (!_opening) context.safePop();
        return;
      case 'store':
        await _open(() => _enterStore(_vText(data['id'])));
        return;
      case 'stream':
        await _open(() => _watch(_vText(data['id'])));
        return;
    }
  }

  // The page rests while another screen is on top of it.
  Future<void> _open(Future<void> Function() go) async {
    if (_opening || !_ready) return;
    _opening = true;
    _say('active', false);
    if (kIsWeb) setState(() {});
    try {
      await go();
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.maybeOf(context)?.showSnackBar(
          const SnackBar(content: Text('That did not open. Tap it again.')),
        );
      }
    } finally {
      _opening = false;
      if (mounted) {
        if (kIsWeb) setState(() {});
        _say('active', true);
      }
    }
  }

  Future<void> _enterStore(String id) async {
    if (id.isEmpty) return;
    if (_pages.isEmpty) await _readPages();
    if (!mounted) return;
    if (_pages[id] == 'sit_down') {
      await context.pushNamed(
        'RestaurantMenu',
        queryParameters: {
          'storeId': serializeParam(id, ParamType.String),
        }.withoutNulls,
      );
      return;
    }
    ValhallaStreet.enterNext = id;
    await Navigator.of(context).push<void>(
      MaterialPageRoute<void>(
        builder: (_) => Scaffold(body: ValhallaStreet(initialStoreId: id)),
      ),
    );
  }

  Future<void> _watch(String id) async {
    if (!_live.any((s) => s['id'] == id)) return;
    await Navigator.of(context).push<void>(
      MaterialPageRoute<void>(
        builder: (_) => Scaffold(body: LiveRoom(mode: 'watch', streamId: id)),
      ),
    );
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    final on = state == AppLifecycleState.resumed ||
        state == AppLifecycleState.inactive;
    if (on == _foreground) return;
    _foreground = on;
    if (!kIsWeb) _say('active', on && !_opening);
  }

  @override
  Widget build(BuildContext context) {
    if (kIsWeb) {
      // While another screen is on top, clicks belong to that screen.
      _frame?.style.setProperty('pointer-events', _opening || !_top ? 'none' : 'auto');
    }
    return WillPopScope(
      // The phone's own back button steps back through the page first.
      onWillPop: () async {
        if (kIsWeb || !_ready || _error != null || _opening) return true;
        _say('back', null);
        return false;
      },
      child: ColoredBox(
      color: const Color(0xFFF3F6F8),
      child: Stack(
        fit: StackFit.expand,
        children: [
          if (kIsWeb)
            HtmlElementView.fromTagName(
              key: ValueKey(_turn),
              tagName: 'iframe',
              onElementCreated: _attach,
            )
          else if (_web != null)
            WebViewWidget(
              controller: _web!,
              gestureRecognizers: <Factory<OneSequenceGestureRecognizer>>{
                Factory<OneSequenceGestureRecognizer>(
                  () => EagerGestureRecognizer(),
                ),
              },
            ),
          if (_error != null)
            ColoredBox(
              color: const Color(0xFFF3F6F8),
              child: Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      _error!,
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                          color: Color(0xFF0B4A66), fontSize: 16),
                    ),
                    TextButton(
                      onPressed: _retry,
                      child: const Text('Try again'),
                    ),
                    TextButton(
                      onPressed: () => context.safePop(),
                      child: const Text('Back'),
                    ),
                  ],
                ),
              ),
            ),
        ],
      ),
      ),
    );
  }
}
