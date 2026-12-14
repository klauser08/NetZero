// Offline retrieval evaluation and deterministic API-failure injection.
const assert = require('assert').strict;
const groups = {
  'electricity_energy.md': ['reduce household electricity','efficient air conditioners','LED lights instead of bulbs','rooftop solar panels','turn off standby devices','five star refrigerator','inverter compressor efficiency','grid carbon intensity','lower power bills','smart power strips','air conditioner temperature','coal power emissions'],
  'cooking_lpg.md': ['reduce LPG cylinder gas','pressure cooker meals','soak lentils before boiling','cover cooking pots','induction cooktop efficiency','gas flame thermal efficiency','solar powered cooking','save fuel in kitchen','cylinder combustion emissions','rice soaking duration','efficient cookware','switch from LPG to induction'],
  'transportation.md': ['public transit commute','tire pressure fuel efficiency','avoid aggressive driving','remove heavy vehicle cargo','take a bus to work','cycle for short trips','battery electric vehicles','replace domestic flights with rail','short haul aviation emissions','gasoline diesel motor vehicles','highway speeding economy','walking instead of driving'],
  'diet_food.md': ['plant based meals','vegan diet carbon footprint','beef and lamb methane','eat less meat','compost household scraps','reduce food waste','seasonal local produce','food miles refrigeration','vegetarian diet emissions','landfill methane','meatless days','livestock feed and land use']
};
function tokens(s) { return new Set(s.toLowerCase().match(/[a-z0-9]+/g)||[]); }
async function run({VectorStore,RAGService,docs,failures,env}) {
  const store = new VectorStore();
  store.documents = docs;
  const totalChars=docs.reduce((s,d)=>s+d.text.length,0);
  const docTokens=docs.map(d=>tokens(d.text));
  const rows=[];
  delete env.GEMINI_API_KEY;
  for(const [label,queries] of Object.entries(groups)) for(const query of queries){
    const retrieved=await store.similaritySearch(query,3);
    const q=tokens(query);
    const lexical=docs.map((d,i)=>({d,i,score:[...q].filter(t=>docTokens[i].has(t)).length})).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,3).map(x=>x.d.metadata.sourceFile);
    const sources=retrieved.map(x=>x.metadata.sourceFile);
    rows.push({label,query,hashed:sources,lexical,contextChars:retrieved.reduce((s,d)=>s+d.text.length,0)});
  }
  function summarize(key) {
    return {hit1:rows.filter(r=>r[key][0]===r.label).length,hit3:rows.filter(r=>r[key].includes(r.label)).length,relevantAt3:rows.reduce((n,r)=>n+r[key].filter(x=>x===r.label).length,0)};
  }
  const fallback=[];
  env.GEMINI_API_KEY='benchmark-mock-key';
  const service=new RAGService();
  service.vectorStore.documents=docs;
  for(let i=0;i<50;i++){
    const p=[10,10,10,10];p[i%4]+=40;p[(i+1+Math.floor(i/4)%3)%4]+=20;
    const before=failures();
    const result=await service.getRecommendations({footprint:500+i,percentages:p});
    const passed=result.status==='success_fallback'&&result.sources.length===3&&result.recommendationsMarkdown.includes('[Source 1]')&&failures()-before===5;
    fallback.push({profile:p,passed,failedCalls:failures()-before});
    assert.equal(passed,true);
  }
  return {documents:docs.length,dimensions:[...new Set(docs.map(d=>d.embedding.length))],queries:rows.length,hashed:summarize('hashed'),lexical:summarize('lexical'),fullContextChars:totalChars,meanTop3Chars:rows.reduce((s,r)=>s+r.contextChars,0)/rows.length,fallbackPassed:fallback.filter(r=>r.passed).length,failedCalls:failures(),rows,fallback};
}
module.exports=run;
if(require.main===module){
  const Module=require('module'), original=Module._load;
  let failures=0;
  class MockAI {getGenerativeModel(){return {embedContent:async()=>{failures++;throw Error('injected embedding failure');},generateContent:async()=>{failures++;throw Error('injected generation failure');}};}}
  Module._load=function(name,...args){if(name==='@google/generative-ai')return {GoogleGenerativeAI:MockAI};if(name==='dotenv')return {config(){}};return original.call(this,name,...args);};
  const VectorStore=require('../rag/vectorStore'),RAGService=require('../rag/ragService'),docs=require('../data/vectorStore.json');
  const log=console.log,warn=console.warn;console.log=console.warn=()=>{};
  run({VectorStore,RAGService,docs,failures:()=>failures,env:process.env}).then(result=>{console.log=log;console.warn=warn;console.log(JSON.stringify(result,null,2));}).catch(error=>{console.log=log;console.warn=warn;console.error(error);process.exitCode=1;}).finally(()=>{Module._load=original;});
}
