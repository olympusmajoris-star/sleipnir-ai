// Shared catalog-search control. Merge into the CURRENT FlutterFlow store screens.
// No product is added to the cart here; host callback preserves navigation/details.
import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

typedef StoreSearchQuery = Future<List<Map<String, dynamic>>> Function(
  String storeId, String query,
);
typedef StoreSearchSelect = FutureOr<void> Function(Map<String, dynamic> item);

class StoreCatalogSearch extends StatefulWidget {
  const StoreCatalogSearch({
    super.key,
    required this.storeId,
    required this.queryCatalog,
    required this.onSelected,
    this.storeName,
  });
  final String storeId;
  final String? storeName;
  final StoreSearchQuery queryCatalog;
  final StoreSearchSelect onSelected;

  @override
  State<StoreCatalogSearch> createState() => _StoreCatalogSearchState();
}

class _StoreCatalogSearchState extends State<StoreCatalogSearch> {
  final _controller = TextEditingController();
  final _focus = FocusNode();
  Timer? _debounce;
  int _generation = 0;
  bool _busy = false;
  bool _searched = false;
  String? _error;
  List<Map<String, dynamic>> _results = const [];

  @override
  void didUpdateWidget(covariant StoreCatalogSearch oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.storeId != widget.storeId) {
      _debounce?.cancel();
      _generation++;
      _controller.clear();
      _busy = false;
      _searched = false;
      _error = null;
      _results = const [];
    }
  }

  void _changed(String value, {bool immediate = false}) {
    _debounce?.cancel();
    final generation = ++_generation;
    final query = value.trim();
    final storeId = widget.storeId;
    setState(() {
      _results = const [];
      _error = null;
      _searched = false;
      _busy = query.length >= 2;
    });
    if (query.length < 2 || storeId.isEmpty) {
      if (_busy) setState(() => _busy = false);
      return;
    }
    if (immediate) {
      unawaited(_run(query, storeId, generation));
    } else {
      _debounce = Timer(const Duration(milliseconds: 300),
          () => unawaited(_run(query, storeId, generation)));
    }
  }

  Future<void> _run(String query, String storeId, int generation) async {
    try {
      final results = await widget.queryCatalog(storeId, query)
          .timeout(const Duration(seconds: 15));
      if (!mounted || generation != _generation || storeId != widget.storeId) return;
      // Only real rows from this store may be selected.
      final unique = <String, Map<String, dynamic>>{};
      for (final row in results) {
        final id = (row['id'] ?? '').toString();
        if (id.isNotEmpty && row['store_id']?.toString() == storeId) {
          unique.putIfAbsent(id, () => row);
        }
      }
      setState(() {
        _results = unique.values.toList(growable: false);
        _busy = false;
        _searched = true;
      });
    } catch (_) {
      if (!mounted || generation != _generation || storeId != widget.storeId) return;
      setState(() {
        _busy = false;
        _searched = true;
        _error = 'Search could not load. Tap Retry.';
      });
    }
  }

  void _clear() {
    _controller.clear();
    _changed('');
    _focus.requestFocus();
  }

  Future<void> _select(Map<String, dynamic> row) async {
    if (row['store_id']?.toString() != widget.storeId) return;
    _focus.unfocus();
    await widget.onSelected(row);
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _generation++;
    _controller.dispose();
    _focus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final query = _controller.text.trim();
    final related = _results.isNotEmpty && _results.every((r) => r['match_kind'] == 'related');
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Material(
          color: Colors.white,
          borderRadius: BorderRadius.circular(14),
          child: TextField(
            key: const ValueKey('store-catalog-search-input'),
            controller: _controller,
            focusNode: _focus,
            style: const TextStyle(color: Colors.black87, fontSize: 17),
            cursorColor: Colors.black,
            keyboardType: TextInputType.text,
            textInputAction: TextInputAction.search,
            autocorrect: false,
            inputFormatters: [LengthLimitingTextInputFormatter(120)],
            onChanged: _changed,
            onSubmitted: (value) => _changed(value, immediate: true),
            decoration: InputDecoration(
              hintText: widget.storeName == null ? 'Search this store' : 'Search ${widget.storeName}',
              hintStyle: const TextStyle(color: Colors.black54),
              prefixIcon: const Icon(Icons.search, color: Colors.black87),
              suffixIcon: query.isEmpty ? null : IconButton(
                tooltip: 'Clear search',
                onPressed: _clear,
                icon: const Icon(Icons.close, color: Colors.black87),
              ),
              contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
              constraints: const BoxConstraints(minHeight: 48),
              border: InputBorder.none,
            ),
          ),
        ),
        if (_busy || _searched || query.isNotEmpty)
          Material(
            color: Colors.white,
            borderRadius: BorderRadius.circular(12),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (_busy)
                  const Padding(
                    padding: EdgeInsets.all(12),
                    child: Row(children: [
                      SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2)),
                      SizedBox(width: 10),
                      Text('Searching…', style: TextStyle(color: Colors.black87)),
                    ]),
                  )
                else if (_error != null)
                  ListTile(
                    title: Text(_error!, style: const TextStyle(color: Colors.black87)),
                    trailing: TextButton(
                      onPressed: () => _changed(query, immediate: true),
                      child: const Text('Retry'),
                    ),
                  )
                else if (query.length < 2)
                  const Padding(
                    padding: EdgeInsets.all(12),
                    child: Text('Enter at least 2 characters.', style: TextStyle(color: Colors.black87)),
                  )
                else if (_searched && _results.isEmpty)
                  const Padding(
                    padding: EdgeInsets.all(12),
                    child: Text('No matching products in this store’s catalog.', style: TextStyle(color: Colors.black87)),
                  )
                else if (_results.isNotEmpty) ...[
                  if (related)
                    const Padding(
                      padding: EdgeInsets.all(12),
                      child: Text('No exact match. Related products:', style: TextStyle(color: Colors.black87, fontWeight: FontWeight.w600)),
                    ),
                  ConstrainedBox(
                    constraints: const BoxConstraints(maxHeight: 252),
                    child: ListView.builder(
                      padding: EdgeInsets.zero,
                      shrinkWrap: true,
                      keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
                      itemCount: _results.length,
                      itemBuilder: (context, i) {
                        final row = _results[i];
                        final location = <String>[
                          if ((row['door'] ?? '').toString().isNotEmpty) row['door'].toString(),
                          if ((row['category'] ?? '').toString().isNotEmpty) row['category'].toString(),
                          if ((row['shelf_group'] ?? '').toString().isNotEmpty) row['shelf_group'].toString(),
                        ].toSet().join(' · ');
                        final price = num.tryParse('${row['price'] ?? ''}');
                        return ListTile(
                          key: ValueKey(row['id']),
                          dense: false,
                          title: Text('${row['name'] ?? ''}', style: const TextStyle(color: Colors.black87)),
                          subtitle: location.isEmpty ? null : Text(location, style: const TextStyle(color: Colors.black54)),
                          trailing: price == null ? null : Text('\$ ${price.toStringAsFixed(2)}', style: const TextStyle(color: Colors.black87)),
                          onTap: () => unawaited(_select(row)),
                        );
                      },
                    ),
                  ),
                ],
              ],
            ),
          ),
      ],
    );
  }
}
