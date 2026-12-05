import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import '../flutter/store_catalog_search.dart';

Map<String,dynamic> item(String id,String store,String name,{String match='exact'}) =>
 {'id':id,'store_id':store,'name':name,'category':'Seafood','price':5.25,'match_kind':match};

void main(){
 testWidgets('live input, exact query, clear, and related label', (tester) async {
  final sent=<String>[];
  await tester.pumpWidget(MaterialApp(theme:ThemeData.dark(),home:Scaffold(body:StoreCatalogSearch(
    storeId:'publix',storeName:'Publix',queryCatalog:(store,q) async {
      sent.add(q);
      return [item('a','publix','Fish fillets',match:'related'),item('b','other','Wrong store')];
    },onSelected:(_){},
  ))));
  final input=find.byKey(const ValueKey('store-catalog-search-input'));
  await tester.enterText(input,'whiting fish');
  await tester.pump(const Duration(milliseconds:301));
  await tester.pumpAndSettle();
  expect(sent,['whiting fish']);
  expect(tester.widget<TextField>(input).style?.color,Colors.black87);
  expect(find.text('No exact match. Related products:'),findsOneWidget);
  expect(find.text('Fish fillets'),findsOneWidget);
  expect(find.text('Wrong store'),findsNothing);
  await tester.tap(find.byTooltip('Clear search'));
  await tester.pumpAndSettle();
  expect(tester.widget<TextField>(input).controller!.text,'');
  expect(find.text('Fish fillets'),findsNothing);
  await tester.enterText(input,'fish');
  await tester.pump(const Duration(milliseconds:301));
  await tester.pumpAndSettle();
  expect(sent,['whiting fish','fish']);
 });
 testWidgets('late response cannot repopulate changed store or cleared input', (tester) async {
  final first=Completer<List<Map<String,dynamic>>>();
  String store='publix';
  Widget app()=>MaterialApp(home:Scaffold(body:StoreCatalogSearch(storeId:store,
    queryCatalog:(s,q)=>first.future,onSelected:(_){})));
  await tester.pumpWidget(app());
  final input=find.byKey(const ValueKey('store-catalog-search-input'));
  await tester.enterText(input,'fish');
  await tester.pump(const Duration(milliseconds:301));
  store='target';
  await tester.pumpWidget(app());
  first.complete([item('a','publix','Fish fillets')]);
  await tester.pumpAndSettle();
  expect(tester.widget<TextField>(input).controller!.text,'');
  expect(find.text('Fish fillets'),findsNothing);
 });
 testWidgets('result selects product ID; errors remain visible', (tester) async {
  String? selected;
  await tester.pumpWidget(MaterialApp(home:Scaffold(body:StoreCatalogSearch(storeId:'s',
    queryCatalog:(s,q) async {
      if(q=='bad') throw StateError('network');
      return [item('product-id','s','Fish fillets')];
    },onSelected:(row){selected=row['id'] as String;}))));
  final input=find.byKey(const ValueKey('store-catalog-search-input'));
  await tester.enterText(input,'bad');
  await tester.pump(const Duration(milliseconds:301));
  await tester.pumpAndSettle();
  expect(find.text('Search could not load. Tap Retry.'),findsOneWidget);
  await tester.enterText(input,'fish');
  await tester.pump(const Duration(milliseconds:301));
  await tester.pumpAndSettle();
  await tester.tap(find.text('Fish fillets'));
  await tester.pumpAndSettle();
  expect(selected,'product-id');
 });
}
