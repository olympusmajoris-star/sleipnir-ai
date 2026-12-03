const test=require('node:test');
const assert=require('node:assert/strict');
const {backgroundAssets}=require('../studio-media.js');

const assets=[
 {source:'Studio files',path:'bg/unlabeled-07.webp',kind:'image'},
 {source:'black hole',path:'original/disk.jpg',kind:'image'},
 {source:'Studio files',path:'paintings/river.png',kind:'image',tags:['art','nature']},
 {source:'studio',path:'uploads/city-street.mp4',kind:'video'},
 {source:'studio',path:'uploads/forest.jpg',kind:'image'},
 {source:'studio',path:'notes.txt',kind:'image'}
];

test('All assets retains media without category metadata and never mutates descriptors',()=>{
 const before=JSON.stringify(assets),all=backgroundAssets(assets);
 assert.equal(all.length,5);
 assert.ok(all.includes(assets[0]));
 assert.equal(JSON.stringify(assets),before);
});

test('Theme shortcuts use names, folders and tags without excluding unclassified media from All',()=>{
 assert.deepEqual(backgroundAssets(assets,{category:'space'}),[assets[1]]);
 assert.deepEqual(backgroundAssets(assets,{category:'art'}),[assets[2]]);
 assert.equal(backgroundAssets(assets,{category:'nature'}).length,2);
 assert.deepEqual(backgroundAssets(assets,{category:'cities'}),[assets[3]]);
 assert.ok(backgroundAssets(assets,{category:'all'}).includes(assets[0]));
});

test('Search covers nested paths and multiple catalog sources',()=>{
 const rows=[...assets,{source:'studio',path:'elsewhere/river-video.webm',kind:'video'}];
 assert.equal(backgroundAssets(rows,{search:'river'}).length,2);
 assert.deepEqual(backgroundAssets(rows,{search:'studio city'}),[assets[3]]);
});

test('Media filtering respects image-only callers and video category',()=>{
 assert.deepEqual(backgroundAssets(assets,{category:'videos'}),[assets[3]]);
 assert.equal(backgroundAssets(assets,{accept:'image/*'}).length,4);
 assert.equal(backgroundAssets(assets,{category:'videos',accept:'image/*'}).length,0);
 assert.equal(backgroundAssets(assets,{category:'photos'}).length,4);
});

test('Duplicate files are shown once and malformed records do not break the gallery',()=>{
 assert.equal(backgroundAssets([null,{},assets[0],{...assets[0]},assets[1]]).length,2);
 const uploaded={url:'https://example.org/new-photo.jpg',name:'New photo',kind:'image'};
 assert.equal(backgroundAssets([uploaded,{...uploaded}]).length,1);
});
