'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {normalizeMappings}=require('../src/remap-engine');
test('accepte les quatre combinaisons clavier/souris',()=>{
 const result=normalizeMappings([
  {source:{type:'key',code:65},target:{type:'key',code:66}},
  {source:{type:'mouse',code:1},target:{type:'key',code:67}},
  {source:{type:'key',code:68},target:{type:'mouse',code:2}},
  {source:{type:'mouse',code:3},target:{type:'mouse',code:4}}
 ]);
 assert.equal(result.length,4);
});
test('rejette les codes invalides, les doublons et les identités',()=>{
 const result=normalizeMappings([
  {source:{type:'key',code:65},target:{type:'key',code:65}},
  {source:{type:'mouse',code:99},target:{type:'key',code:66}},
  {source:{type:'key',code:65},target:{type:'key',code:67}},
  {source:{type:'key',code:65},target:{type:'mouse',code:1}}
 ]);
 assert.equal(result.length,1);assert.equal(result[0].target.code,67);
});
test('limite le nombre de règles à 128',()=>{
 const mappings=Array.from({length:140},(_,i)=>({source:{type:'key',code:i+1},target:{type:'mouse',code:1}}));
 assert.equal(normalizeMappings(mappings).length,128);
});
