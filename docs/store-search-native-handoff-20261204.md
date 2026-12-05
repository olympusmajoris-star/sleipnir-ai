# Store search repair — December 4, 2026

## Production evidence
A tester on Android at 18:28–18:31 Eastern searched Publix Island Walk (189581c9-d728-4e5d-9e02-ae4de19a15af). The installed app calls `/rest/v1/store_search_v?select=name,category,door,shelf_group&store_id=eq.<id>&name=ilike.%<query>%&limit=40`. It sent `whiting fish`, then `whiting fishwhitting fishwhiting fish` and other concatenations, HTTP 200. The text was invisible according to the tester; search had no clear indication that old text remained. Catalog has no exact whiting product. Old query returns unrelated products first for broad fish searches (beer, pet food, cough drops, crackers), and cannot show partial matches.

## Already deployed backend
RPC `public.search_store_catalog_v2(p_store_id uuid, p_query text, p_limit int default 40)` is installed, granted to anon/authenticated, SECURITY INVOKER, preserves database RLS and explicitly suppresses app_hidden_products. Returns id, store_id, name, category, door, shelf_group, price, image_url, match_kind. Store ID is mandatory; no cross-store results. Searches product name, full name, category and shelf group, ranks phrase/all-term matches first, labels partial results as related. Does not fabricate inventory. Tested one real product query in all 106 live stores containing products: 106/106 returned, 0 wrong-store or missing. Tested anon and authenticated PubIix fish; top matches are seafood, and whiting fish yields related fish results. 318 live-listed stores total; 212 have no structured product records (some raw menu string scrapes are invalid or contain website navigation; do NOT present them as products). Existing view and product rows unmodified.

## Required FlutterFlow native merge
Use the CURRENT workspace, not archived Dart. Search current custom widgets/pages for `store_search_v`, `.ilike('name'`, `TextEditingController`, and all search fields; match the exact endpoint above first. Shared component `flutter/store_catalog_search.dart` in gh-pages is ready to merge into native source. Its explicit black text/cursor on white, stable controller, clear button, keyboard Submit, debounce, cancellation-by-generation, scoped result filtering, error/no-result/related states, and scrollable results replace the old field/result overlay. In host screen pass:
```dart
StoreCatalogSearch(
  storeId: actualSelectedStoreId,
  storeName: actualSelectedStoreName,
  queryCatalog: (storeId, query) async {
    final rows = await SupaFlow.client.rpc('search_store_catalog_v2',
      params: {'p_store_id': storeId, 'p_query': query, 'p_limit': 40});
    return (rows as List).map((r) => Map<String, dynamic>.from(r as Map)).toList();
  },
  onSelected: (item) async {
    // Use the actual current host product/aisle/door navigation and details
    // callback, keyed by item['id'] and item['store_id'].
    // If a rendered slot does not exist, open existing product details;
    // never silently add to cart, never borrow another store's item.
  },
)
```
Adapt to host routing; no placeholder callbacks in shipping code. Include StoreEntrances/PubIix station doors, GroceryStoreNavigator, GroceryAisle (DG, ALDI, Target, all grocery), retail/pharmacy/convenience, restaurant and fast-food/fast-casual menu searches. Preserve store IDs, shelf and product tap/carts, and all images. Restaurant menus must keep existing daypart and modifier/orderability rules. Apply same explicit contrasting colors to any remaining text field not using shared component. If a store has no catalog, show catalog unavailable, not a perpetual spinner. Do not expose unverified raw scrape as orderable catalog. Do not infer current route names solely from archived files.

## Test then publish
`test/store_catalog_search_test.dart` covers dark theme text color, clean query after clear, related label, cross-store row suppression, stale response after store change, visible failure and selection by ID. Run current project's analyzer and widget tests then test the actual phone. Required native test: exact tester scenario whiting fish → clear → fish (each text visibly readable) → select correct product; repeat with an existing product in Publix, Target, DG, ALDI, pharmacy, retail, fast food and fast casual. Switch from grocery to another store while query in flight. Test keyboard and no results. All searches use real selected store IDs, no cross-store leakage. If no catalog, explicitly state that. Check rendered aisle/door routing and cart behavior. Build a new Android release with incremented build number and existing production signing, publish to internal test only; don't call native fixed until tester installs and checks. No Studio or cosmetic unrelated changes.

This repository has source component and tests, not current FlutterFlow app project. No native compile or release performed here.