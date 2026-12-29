/* National menu supplements for Studio. Catalog prices and IDs stay authoritative. */
window.FastCasualMenus=(()=>{
'use strict';
const missingDominos=[
 ["The People's Pizza – Deluxe","Pepperoni, Italian sausage, mushrooms, peppers and onions."],
 ["Ultimate Pepperoni Pizza","Pepperoni with a blend of pizza cheeses."],
 ["Spicy Chicken Bacon Ranch Pizza","Chicken, bacon, jalapeños, ranch, provolone, mozzarella and buffalo sauce."],
 ["Sweet Heat Smokehouse Pizza","Honey BBQ sauce, Italian sausage, bacon, onions, jalapeños, pineapple, provolone and mozzarella."]
];
const domino="Domino's Pizza",hut="Pizza Hut";
const choice=(label,options,value='',multiple=false,max=null)=>({label,options,value,multiple,max});
const options=str=>str.split('|');
const menu=(store,rows)=>{
 const list=[...rows];
 if(store.name===domino){
  for(const [name,description] of missingDominos){
   if(!rows.some(r=>r.name.toLowerCase().replace(/ pizza$/,'')===name.toLowerCase().replace(/ pizza$/,'')))
    list.push({id:'studio-dominos-'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),category:'Specialty Pizzas',name,description,price:null,availability:'National menu · confirm local availability'});
  }
  for(let i=0;i<list.length;i++)if(/^(Buffalo Chicken|Cali Chicken Bacon Ranch) Pizza$/i.test(list[i].name))list[i]={...list[i],availability:'Existing catalog · confirm current availability'};
 }
 if([domino,hut].includes(store.name)&&!list.some(r=>/build your own pizza/i.test(r.name)))
  list.push({id:'studio-custom-pizza',category:'Classic Pizzas',name:'Build Your Own Pizza',description:'Choose your crust, sauce, cheese and toppings.',price:null,builder:true});
 return list;
};
const pizzaToppings=options('Pepperoni|Italian Sausage|Bacon|Ham|Beef|Chicken|Philly Steak|Mushrooms|Onions|Bell Peppers|Black Olives|Banana Peppers|Jalapeños|Tomatoes|Pineapple|Spinach|Feta|Provolone|Parmesan Asiago|Cheddar|American Cheese');
const hutToppings=options('Pepperoni|Crispy Cupped Pepperoni|Italian Sausage|Ham|Bacon|Beef|Pork|Chicken|Mushrooms|Green Peppers|Red Onions|Black Olives|Tomatoes|Pineapple|Jalapeños');
const pizza=(store,row)=>{
 const isDomino=store.name===domino,custom=row.builder||/1-topping pizza/i.test(row.name);
 const crusts=isDomino?{
 'Small (10")':['Hand Tossed','Gluten Free Crust'],
 'Medium (12")':['Hand Tossed','Parmesan Stuffed Crust','Handmade Pan','Crunchy Thin Crust','New York Style'],
 'Large (14")':['Hand Tossed','Crunchy Thin Crust','New York Style'],
 'Extra large (16")':['Hand Tossed','New York Style']
 }:null;
 return [
  choice('Size',isDomino?options('Small (10")|Medium (12")|Large (14")|Extra large (16")'):options('Medium|Large'),/large/i.test(row.name)?(isDomino?'Large (14")':'Large'):''),
  {...choice('Crust',isDomino?options('Hand Tossed|Parmesan Stuffed Crust|Handmade Pan|Crunchy Thin Crust|New York Style|Gluten Free Crust'):options('Hand Tossed|Original Pan|Thin ’N Crispy|Original Stuffed Crust|Tavern')),sizeOptions:crusts},
  choice('Sauce',isDomino?options('Robust Tomato|Alfredo|Garlic Parmesan|Honey BBQ|Hot Buffalo|Ranch|No sauce'):options('Classic Marinara|Creamy Garlic Parmesan|Sweet Marinara|Barbeque|No Sauce'),custom?'':'Keep recipe'),
  ...(!isDomino?[choice('Sauce amount',options('None|Light|Regular|Extra'),'Regular'),choice('Crust finisher',options('Garlic-Parm Hut Blend|No finisher'))]:[]),
  choice('Cheese amount',options('Normal|Light|Extra|No cheese'),custom?'Normal':'Keep recipe'),
  {label:custom?'Choose toppings':'Adjust toppings',options:isDomino?pizzaToppings:hutToppings,topping:true,halves:true,custom},
  choice('Bake',options('Regular|Well done'))
 ];
};
const chipToppings=options('Guacamole|Fresh tomato salsa|Roasted chili-corn salsa|Green chili salsa|Red chili salsa|Sour cream|Fajita vegetables|Cheese|Romaine lettuce|Queso blanco');
const chipSides=[...options('White rice|Brown rice|Black beans|Pinto beans'),...chipToppings];
function chipotle(row){
 const name=row.name.toLowerCase();
 const proteins=options('Chicken|Steak|Barbacoa|Carnitas|Sofritas|Veggie');
 const initial=proteins.find(p=>name.includes(p.toLowerCase()))||'';
 const groups=[choice('Protein',proteins,initial)];
 if(name.includes('taco'))return [choice('Tortilla',options('Soft flour|Crispy corn')),...groups,choice('Included toppings · up to 5',options('White rice|Brown rice|Black beans|Pinto beans|Fresh tomato salsa|Roasted chili-corn salsa|Green chili salsa|Red chili salsa|Sour cream|Fajita vegetables|Cheese|Romaine lettuce'),'',true,5),choice('Add-ons',options('Guacamole|Queso blanco'),'',true)];
 if(name.includes('quesadilla'))return [...groups,choice('Choose up to 3 sides',chipSides,'',true,3)];
 if(name.includes('build your own'))groups.push(choice('Tortilla',options('Soft flour|Crispy corn')));
 if(name.includes('build your own'))return [...groups,choice('Choose 2 toppings',chipSides,'',true,2)];
 if(!name.includes('salad'))groups.push(choice('Rice',options('White rice|Brown rice|No rice')));
 groups.push(choice('Beans',options('Black beans|Pinto beans|No beans')),choice('Toppings',chipToppings,'',true));
 if(name.includes('salad'))groups.push(choice('Dressing',options('Chipotle vinaigrette|No dressing')));
 return groups;
}
function panda(row,rows){
 const count=/bigger plate|family meal/i.test(row.name)?3:/bowl|cub meal/i.test(row.name)?1:2;
 const sides=rows.filter(r=>r.category==='Sides').map(r=>r.name);
 const mains=rows.filter(r=>['Entrees','Premium Entrees'].includes(r.category)).map(r=>r.name);
 const groups=[choice('Side',sides)];
 if(/family meal/i.test(row.name))groups.push(choice('Second side',sides));
 for(let i=0;i<count;i++)groups.push(choice('Entree '+(i+1),mains));
 if(/combo|bundle|cub meal/i.test(row.name))groups.push(choice('Drink',rows.filter(r=>r.category==='Drinks').map(r=>r.name)));
 return groups;
}
const subVeg=options('Lettuce|Tomato|Onion|Pickles|Green peppers|Banana peppers|Jalapeños|Black olives|Cucumber');
const subSauces=options('Mayonnaise|Mustard|Honey mustard|Ranch|Oil|Vinegar');
function sub(store,row,rows){
 const name=store.name;
 const groups=[choice('Size',name==='Subway'?options('6-inch|Footlong'):name.startsWith('Jersey')?options('Mini|Regular|Giant'):options('Small|Medium|Large')),
 choice('Bread',name==='Subway'?options('Italian|Multigrain|Italian Herbs & Cheese|Flatbread'):name.startsWith('Jersey')?options('White|Wheat|Rosemary Parmesan|Gluten-free roll|Wrap|Bowl'):options('White|Wheat|Gluten-free roll')),
 choice('Cheese',options('Keep recipe|Provolone|American|Swiss|Cheddar|No cheese'),'Keep recipe'),
 {label:'Vegetable changes',options:subVeg,topping:true,custom:false}];
 if(name.startsWith('Jersey')&&row.category==='Cold Subs')groups.push(choice("Mike’s Way",options('As served|No oil|No vinegar|No spices|Without Mike’s Way'),'As served'));
 groups.push(choice('Sauces',name==='Subway'?options('Mayonnaise|Yellow mustard|Honey mustard|Baja Chipotle|Peppercorn Ranch|Sweet Onion Teriyaki|Creamy Sriracha|Oil|Red wine vinegar|Parmesan vinaigrette|Roasted garlic aioli|Hot honey'):subSauces,'',true));
 if(/combo/i.test(row.category)){
  groups.push(choice('Side',rows.filter(r=>r.category==='Sides').map(r=>r.name)),choice('Drink',rows.filter(r=>r.category==='Drinks').map(r=>r.name)));
 }
 return groups;
}
function localBuilders(store,row,rows){
 if(store.name==='Burger Bros PC'&&/build your own hot dog/i.test(row.name))return [choice('Choose up to two toppings',options('BBQ sauce|Hot sauce|Ketchup|Mayo|Mustard|Raw onions|Sweet relish|Chili (+$0.50)|Cheese (+$0.50)|Jalapeno (+$0.50)'),'',true,2)];
 if(store.name==='Dominics Deli'&&/build.your.own/i.test(row.name)){
  if(/omelet/i.test(row.name))return [choice('Meat',options('Bacon|Sausage|Ham|Turkey')),choice('Choose 2 items',options('Provolone|Cheddar|Swiss|American|Black olives|Onions|Tomatoes|Broccoli'),'',true,2),choice('Toast',options('White|Wheat|Rye|Plain bagel|Everything bagel|No bread'))];
  return [choice('Meat',options('Turkey|Ham|Roast beef|Corned beef|Pastrami')),choice('Bread',options('White|Wheat|Rye|Ciabatta|Sub roll|Wrap')),choice('Cheese',options('Swiss|Cheddar|American|Provolone|No cheese')),choice('Fixings',subVeg,'',true),choice('Sauces',subSauces,'',true)];
 }
 if(store.name==='Rustic Dough Works'&&/build.your.own/i.test(row.name))return [choice('Crust',['12-inch sourdough'],'12-inch sourdough'),choice('Sauce',options('Tomato|White|No sauce')),choice('Cheese',options('Mozzarella|Ricotta|Parmesan|No cheese'),'Mozzarella'),{label:'Toppings',options:options('Pepperoni|Sausage|Soppressata|Mushrooms|Onions|Bell peppers|Garlic|Zucchini|Cherry tomatoes|Basil|Hot honey'),topping:true,custom:true}];
 return [];
}
function groups(store,row,rows){
 if([domino,hut].includes(store.name)&&/pizza/i.test(row.category))return pizza(store,row);
 if(store.name==='Chipotle Mexican Grill'&&['Entrees','Kids'].includes(row.category))return chipotle(row);
 if(store.name==='Panda Express'&&(/^(Bowl|Plate|Bigger Plate|5 Person Family Meal|Build Your Own)/i.test(row.name)))return panda(row,rows);
 if(store.name==='Subway')return /Sandwiches|Combo Meals|Wraps/i.test(row.category)?sub(store,row,rows):[];
 if((store.name.startsWith('Firehouse')&&/Subs|Build Your Own Sub/i.test(row.category))||(store.name.startsWith('Jersey')&&/Subs/i.test(row.category)))return sub(store,row,rows);
 return localBuilders(store,row,rows);
}
return {menu,groups};
})();
