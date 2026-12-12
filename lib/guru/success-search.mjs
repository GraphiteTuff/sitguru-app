// Pure, dependency-free search; shared by the Success Center and regression tests.
/** @typedef {{title:string,description:string,category:string,tags:string[],keywords:string[],whyItMatters?:string,sections?:{title:string,body:string,bullets?:string[]}[],checklist?:string[],script?:string,proTips?:string[]}} SearchResource */
const STOP = new Set(["a","an","the","and","or","to","of","for","in","on","at","by","with","from","is","are","be","been","was","were","how","what","when","where","why","who","which","can","could","would","should","do","does","did","i","me","my","mine","you","your","it","its","this","that","these","those","as","about","please","help","need","want","get","use","using","have","has","make","find","see","work","works"]);
const GROUPS = [["payment","payments","checkout","paid","billing"],["payout","payouts","deposit","earnings"],["booking","bookings","reservation","request"],["schedule","calendar","availability","scheduling"],["message","messenger","messages","inbox","chat","conversation"],["referral","referrals","invite","reward","commission"],["price","pricing","rate","rates","cost"],["profile","bio","gallery"],["walk","walking","gps","tracking"],["training","university","academy","lesson","learning"],["emergency","urgent","safety","incident"],["settings","preferences"],["notification","notifications","alert","chime"],["review","reviews","ratings","feedback"],["certificate","certification","badge"],["wifi","network","internet"],["login","signin","password"],["cancel","cancellation","cancellations"],["refund","refunds","reimbursement"],["template","templates","form","forms"],["pet","pets","animal"],["client","customer","clients","customers"],["stripe","payout","bank"]];
function normalizeSearch(value) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/['’]/g,"").replace(/[^a-z0-9]+/g," ").trim().replace(/\bpaw report\b/g,"pawreport").replace(/\bwi fi\b/g,"wifi").replace(/\bsign in\b/g,"signin");
}

function stem(word) {
  if(word.length>4 && word.endsWith("ies")) return word.slice(0,-3)+"y";
  return word.length>3 && word.endsWith("s") && !word.endsWith("ss") && !word.endsWith("us") ? word.slice(0,-1) : word;
}

function tokenize(value) {
  return [...new Set(normalizeSearch(value).split(" ").filter(w=>w.length>1&&!STOP.has(w)).map(stem))];
}

function typo(a,b) {
  if(Math.min(a.length,b.length)<4||Math.abs(a.length-b.length)>1)return false;
  let i=0,j=0,edits=0;
  while(i<a.length&&j<b.length){
    if(a[i]===b[j]){i++;j++;continue}
    if(++edits>1)return false;
    if(a.length>b.length)i++;else if(b.length>a.length)j++;
    else if(a[i]===b[j+1]&&a[i+1]===b[j]){i+=2;j+=2}else{i++;j++}
  }
  return edits+a.length-i+b.length-j<=1;
}
/** @template {SearchResource} T @param {T} resource */
export function indexResource(resource) {
  const title=normalizeSearch(resource.title);
  const meta=normalizeSearch([resource.category,...resource.tags,...resource.keywords].join(" "));
  const body=normalizeSearch([resource.description,resource.whyItMatters||"",...(resource.sections||[]).flatMap(s=>[s.title,s.body,...(s.bullets||[])]),...(resource.checklist||[]),resource.script||"",...(resource.proTips||[])].join(" "));
  return {resource,title,meta,body,titleWords:tokenize(title),metaWords:tokenize(meta),bodyWords:tokenize(body)};
}
function makeQuery(query) {
  const phrase=normalizeSearch(query);
  const words=tokenize(phrase);
  const specific=words.filter(w=>w!=="sitguru"&&w!=="guru");
  const tokens=specific.length?specific:words;
  return {phrase,tokens:tokens.map(word=>({word,variants:new Set(GROUPS.filter(g=>g.map(stem).includes(word)).flatMap(g=>g.map(stem)))}))};
}
function scoreResource(index,query) {
  if(!query.tokens.length)return 0;
  let score=0,matched=0,strong=0;
  for(const {word,variants} of query.tokens){
    const has=(list)=>list.some(w=>variants.has(w));
    const prefix=(list)=>word.length>=3&&list.some(w=>w.startsWith(word));
    const fuzzy=(list)=>list.some(w=>typo(w,word));
    let weight=0;
    if(index.titleWords.includes(word))weight=18;
    else if(index.metaWords.includes(word))weight=11;
    else if(prefix(index.titleWords))weight=9;
    else if(prefix(index.metaWords))weight=6;
    else if(index.bodyWords.includes(word))weight=5;
    else if(has(index.titleWords))weight=7;
    else if(has(index.metaWords))weight=4;
    else if(fuzzy(index.titleWords)||fuzzy(index.metaWords))weight=3;
    else if(has(index.bodyWords)||prefix(index.bodyWords))weight=2;
    if(weight){score+=weight;matched++;if(weight>=3)strong++}
  }
  const count=query.tokens.length;
  if(!matched||matched<Math.ceil(count/2)||(count>2&&strong===0))return 0;
  if(index.title===query.phrase)score+=60;
  else if(index.title.includes(query.phrase))score+=30;
  if(index.meta.includes(query.phrase))score+=12;
  if(index.body.includes(query.phrase))score+=5;
  return score*(matched/count)**2;
}
/** @template {SearchResource} T @param {ReturnType<typeof indexResource<T>>[]} index @param {string} query @returns {T[]} */
export function rankGuruResources(index,query) {
  const parsed=makeQuery(query);
  return index.map(item=>({resource:item.resource,score:scoreResource(item,parsed)})).filter(item=>item.score>0).sort((a,b)=>b.score-a.score||a.resource.title.localeCompare(b.resource.title)).map(item=>item.resource);
}
