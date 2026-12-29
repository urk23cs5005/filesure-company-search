(function (global) {
  "use strict";
  const STOP = new Set(["private","limited","pvt","ltd","opc","the","and","company","co"]);
  function normalize(s){return String(s||"").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/&/g," and ").replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");}
  function compact(s){return normalize(s).replace(/\s+/g,"");}
  function tokens(s){return normalize(s).split(" ").filter(t=>t && !STOP.has(t));}
  function lev(a,b){
    if(a===b)return 0; if(!a.length)return b.length; if(!b.length)return a.length;
    let prev=Array.from({length:b.length+1},(_,i)=>i);
    for(let i=1;i<=a.length;i++){let cur=[i];for(let j=1;j<=b.length;j++){cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));}prev=cur;}
    return prev[b.length];
  }
  function tokenScore(q,t){
    if(q===t)return 100;
    if(t.startsWith(q)||q.startsWith(t))return 82-Math.abs(t.length-q.length)*2;
    if(t.includes(q)||q.includes(t))return 68;
    const d=lev(q,t), max=Math.max(q.length,t.length);
    const sim=1-d/max;
    if(q.length>=4 && d===1)return 76;
    if(q.length>=6 && d===2)return 62;
    if(sim>=0.72)return Math.round(sim*70);
    return 0;
  }
  function fieldScore(query, value){
    const qTokens=tokens(query), vTokens=tokens(value);
    if(!qTokens.length||!vTokens.length)return 0;
    let total=0;
    for(const q of qTokens){
      let best=0; for(const t of vTokens) best=Math.max(best,tokenScore(q,t));
      if(best===0) return 0; // every meaningful word must match somehow
      total+=best;
    }
    let score=total/qTokens.length;
    const nq=normalize(query), nv=normalize(value);
    if(nv===nq)score+=40; else if(nv.startsWith(nq))score+=22; else if(nv.includes(nq))score+=14;
    // Prefer shorter names when scores tie: helps distinguish near-identical names.
    score-=Math.max(0,vTokens.length-qTokens.length)*1.5;
    return score;
  }
  function searchCompanies(companies, query, filters){
    filters=filters||{};
    const raw=String(query||"").slice(0,200).trim();
    let pool=companies.filter(c=>(!filters.state||c.state===filters.state)&&(!filters.status||c.status===filters.status));
    if(!raw) return {results:[],total:pool.length,query:raw};
    const cq=compact(raw);
    const isCinLike=/^[a-z0-9]{5,}$/i.test(cq)&&/\d/.test(cq);
    const scored=[];
    for(const c of pool){
      let score=0, reason="";
      const cin=compact(c.cin);
      if(isCinLike){
        if(cin===cq){score=200;reason="Exact CIN match";}
        else if(cin.startsWith(cq)){score=150;reason="CIN starts with your search";}
        else if(cin.includes(cq)){score=120;reason="CIN contains your search";}
        else if(cq.length>=8 && lev(cin,cq)<=2){score=90;reason="Close CIN match — please verify";}
      }
      const nameScore=fieldScore(raw,c.company_name);
      if(nameScore>score){score=nameScore;reason=normalize(c.company_name).includes(normalize(raw))?"Name match":"Close name match (spelling tolerant)";}
      if(c.former_name){
        const formerScore=fieldScore(raw,c.former_name)-4;
        if(formerScore>score){score=formerScore;reason="Former name match";}
      }
      if(score>=45) scored.push({company:c,score:Math.round(score),reason});
    }
    scored.sort((a,b)=>b.score-a.score||a.company.company_name.localeCompare(b.company.company_name));
    return {results:scored.slice(0,filters.limit||50),total:scored.length,query:raw};
  }
  function suggestions(companies,query){
    // Relaxed: best single-token matches, for no-results guidance.
    const q=tokens(query)[0]; if(!q)return [];
    return companies.map(c=>({c,s:Math.max(...tokens(c.company_name).map(t=>tokenScore(q,t)),0)}))
      .filter(x=>x.s>=55).sort((a,b)=>b.s-a.s).slice(0,5).map(x=>x.c);
  }
  const api={normalize,tokens,levenshtein:lev,searchCompanies,suggestions};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  global.CompanySearch=api;
})(typeof window!=="undefined"?window:globalThis);
