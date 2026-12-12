'use strict';
const assert=require('node:assert/strict');
const wiki=require('../dev/wiki.js'),articles=require('../dev/wiki-articles.js');
const index=articles.map(wiki.indexOfArticle),ids=new Set(articles.map(a=>a.id));
let count=0;
function check(name,fn){fn();console.log('PASS: '+name);count++;}
check('Wiki article IDs, headings and category coverage',()=>{
  assert.equal(ids.size,articles.length);
  assert.equal(new Set(articles.map(a=>a.title)).size,articles.length);
  assert.deepEqual(new Set(articles.map(a=>a.cat)),new Set(Object.keys(wiki.categories)));
  assert.ok(articles.length>=84);
});
for(const a of articles)check('Wiki '+a.id+' is complete and can be found by title',()=>{
  assert.match(a.id,/^[a-z][a-z0-9-]+$/);
  assert.ok(a.steps.length>=2&&a.tags.length&&a.summary&&a.title);
  for(const s of [a.title,a.summary,...a.steps,...a.tags,...(a.topics||[]),...(a.note?[a.note]:[])]){
    assert.ok(s.trim().length&&!s.includes('<'));
  }
  if(a.table)assert.ok(a.table.length>1&&a.table.every(r=>r.length===a.table[0].length&&r.every(v=>String(v).length)));
  assert.equal(wiki.search(index,a.title)[0]?.id,a.id);
});
check('Every explicit link leads to a valid article',()=>{
  for(const [id,links] of Object.entries(wiki.related)){
    assert.ok(ids.has(id)&&!links.includes(id));
    for(const target of links)assert.ok(ids.has(target),target);
  }
  for(const [id,label] of wiki.shortcuts)assert.equal(wiki.search(index,label)[0]?.id,id);
});
const examples={
  'first-day':['遊び方','初心者','何をすればいい？'],'controls':['ショートカット','キー操作'],
  'move':['移動','ｗａｓｄ'],'work-idle':['住民が働かない','住人　働かない','住民が仕事をしない'],
  'work-build':['建築','どうやって家を建てる'],'work-build-blocked':['建築が進まない','家が建てられない'],
  'work-bed':['ﾍﾞｯﾄﾞ','べっど'],'work-research':['研究 進まない','担当待ち'],
  'work-wheat':['こむぎ','農業'],'work-growth':['小麦が育たない'],'work-bread':['ﾊﾟﾝ'],
  'life-food':['食料','食糧','お腹がすいた','食料 足りない'],'life-rescue':['倒れた'],
  'life-guest':['住人を増やしたい'],'life-marriage':['結婚できない'],'life-taming':['家畜'],
  'world-water':['水','水が足りない','水が足りません','水がない'],'world-fire':['火災','火事'],
  'world-first-trip':['遠征'],'world-trade':['交易'],'fight-pause':['襲撃で時間が止まった'],
  'fight-victory':['クリア'],'fight-restart':['ゲームオーバー'],'save':['ｾｰﾌﾞ','保存'],
  'save-error':['セーブできない'],'developer':['ｗｉｋｉ']
};
for(const [id,queries] of Object.entries(examples))for(const q of queries){
  check('Wiki first result for '+q,()=>assert.equal(wiki.search(index,q)[0]?.id,id));
}
check('Word filtering requires every word and searches tables',()=>{
  assert.deepEqual(wiki.search(index,'食料 存在しない文字列'),[]);
  assert.ok(wiki.search(index,'PageUp').some(a=>a.id==='controls'));
  assert.deepEqual(wiki.search(index,'　'),articles);
});
check('Escape original text and treat search input as plain text',()=>{
  assert.equal(wiki.highlight('<Ａ&Ｂ>','a'),'&lt;<mark>Ａ</mark>&amp;Ｂ&gt;');
  assert.deepEqual(wiki.search(index,'<img src=x>'),[]);
  assert.equal(wiki.highlight('a.b','.'),'a<mark>.</mark>b');
});
check('Read-only warning links cover food, water, fire, rescue and defense',()=>{
  const state={saveStatus:{},moveNotices:[],colony:{campaign:{active:true},defense:{enemies:[{}]},
    environment:{fires:[{}]},stock:{water:0,food:0},work:{enabled:false},pawns:[{
      body:{deathTick:null},health:{body:{status:'down'}},mood:{},combat:{}
    }]}};
  const before=JSON.stringify(state);
  const warnings=wiki.warnings(state).map(row=>row[0]);
  assert.deepEqual(warnings,['fight-pause','world-fire','life-rescue','world-water','life-food','work-idle']);
  assert.ok(warnings.every(id=>ids.has(id)));
  assert.equal(JSON.stringify(state),before);
  state.colony.campaign.active=false;
  assert.deepEqual(wiki.warnings(state),[]);
  state.saveStatus.autoSaveSuspended=true;
  assert.equal(wiki.warnings(state)[0][0],'save-error');
});
const db=require('../dev/wiki-database.js');
check('Material calculator handles multiple ingredients and unreserved stock',()=>{
  const stock=Object.freeze({wood:4,flour:2});
  assert.deepEqual(db.plan({wood:1,flour:2},stock,{wood:'木材',flour:'小麦粉'},3),[
    {label:'木材',need:3,available:4,missing:0},{label:'小麦粉',need:6,available:2,missing:4}
  ]);
});
check('Material calculator accepts only whole quantities from 1 to 999',()=>{
  for(const n of [0,-1,1.5,'',1000,NaN,Infinity])assert.equal(db.plan({}, {}, {}, n),null);
  for(const n of [1,999])assert.equal(db.plan({wood:6},{wood:0},{wood:'木材'},n)[0].need,6*n);
});
const catalog={sheets:[{title:'建築物',group:'資源',columns:['設備','木材','用途'],
  rows:[{values:['製粉台',6,'研究']},{values:['寝床',4,'休息'],tip:'製粉台の隣'}]}]};
const find=q=>db.search(catalog,wiki.terms(q),wiki.fold).map(hit=>hit.r.values[0]);
check('Database prioritizes exact names, uses synonyms and folds kana',()=>{
  assert.deepEqual(find('製粉台'),['製粉台','寝床']);
  assert.deepEqual(find('建物　ﾍﾞｯﾄﾞ'),['寝床']);
});
check('Database matches multiple words across numeric and textual columns',()=>{
  assert.deepEqual(find('木材 ６　研究'),['製粉台']);
  assert.deepEqual(find('木材 ４　研究'),[]);
});
console.log(count+' Wiki checks passed.');
