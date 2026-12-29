(function(){
"use strict";
const companies=window.COMPANIES||[];
const $=id=>document.getElementById(id);
const q=$("q"),stateSel=$("state"),statusSel=$("status"),sortSel=$("sort");
function fill(sel,values){[...new Set(values)].sort().forEach(v=>{const o=document.createElement("option");o.value=o.textContent=v;sel.appendChild(o);});}
fill(stateSel,companies.map(c=>c.state)); fill(statusSel,companies.map(c=>c.status));
const esc=s=>String(s||"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
function highlight(text,query){
  let out=esc(text);
  window.CompanySearch.tokens(query).forEach(t=>{
    if(t.length<3)return;
    out=out.replace(new RegExp("("+t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+")","ig"),"<mark>$1</mark>");
  });
  return out;
}
function statusClass(s){return s==="Active"?"active":(s==="Strike Off"||s==="Under Liquidation")?"bad":"warn";}
function card(r,query){
  const c=r.company;
  return `<article class="card">
    <div><h2>${highlight(c.company_name,query)}</h2>
    ${c.former_name?`<p class="former">Formerly: ${highlight(c.former_name,query)}</p>`:""}
    <div class="meta">
      <span class="pill ${statusClass(c.status)}">${esc(c.status)}</span>
      <span class="pill">${esc(c.state)}</span>
      <span class="pill">Paid-up ₹${Number(c.paid_up_capital_inr||0).toLocaleString("en-IN")}</span>
      <span class="pill">Incorporated ${esc(c.incorporation_date)}</span>
    </div></div>
    <span class="reason">${esc(r.reason)}</span>
    <div class="cin"><span>CIN</span><code>${esc(c.cin)}</code>
      <button type="button" class="copy" data-copy="${esc(c.cin)}">Copy CIN</button></div>
  </article>`;
}
function render(){
  const query=q.value.slice(0,200);
  $("clear").hidden=!query;
  const filters={state:stateSel.value,status:statusSel.value,limit:50};
  const {results,total}=window.CompanySearch.searchCompanies(companies,query,filters);
  let list=[...results];
  if(sortSel.value==="name")list.sort((a,b)=>a.company.company_name.localeCompare(b.company.company_name));
  if(sortSel.value==="newest")list.sort((a,b)=>b.company.incorporation_date.localeCompare(a.company.incorporation_date));
  const summary=$("summary"),box=$("results"),empty=$("empty");
  box.innerHTML="";empty.innerHTML="";
  if(!query.trim()){
    summary.innerHTML=`<strong>${companies.length.toLocaleString("en-IN")} companies</strong> in the dataset. Start typing a name, former name or CIN — or try an example above.`;
    return;
  }
  if(!list.length){
    summary.innerHTML=`No matches for <strong>“${esc(query.trim())}”</strong>.`;
    const sugg=window.CompanySearch.suggestions(companies,query);
    empty.innerHTML=`<h2>Nothing found — a few things to check</h2>
      <ul><li>Try fewer words, e.g. just the distinctive part of the name.</li>
      <li>Check the spelling, or try the company's former name.</li>
      <li>Remove the state/status filters — the company may be registered elsewhere.</li>
      <li>Searching by CIN? Even the first 6–8 characters should match.</li></ul>
      ${sugg.length?`<p>Did you mean one of these?</p><div class="suggest">${sugg.map(c=>`<button type="button" data-example="${esc(c.company_name)}">${esc(c.company_name)}</button>`).join("")}</div>`:""}`;
    bindExamples(empty); return;
  }
  summary.innerHTML=`<strong>${total.toLocaleString("en-IN")} match${total===1?"":"es"}</strong> for “${esc(query.trim())}”${total>list.length?` — showing best ${list.length}`:""}. Check CIN, state and status to pick the right one.`;
  box.innerHTML=list.map(r=>card(r,query)).join("");
  box.querySelectorAll("[data-copy]").forEach(b=>b.addEventListener("click",async()=>{
    try{await navigator.clipboard.writeText(b.dataset.copy);b.textContent="Copied ✓";setTimeout(()=>b.textContent="Copy CIN",1600);}catch(e){b.textContent=b.dataset.copy;}
  }));
}
function bindExamples(root){
  root.querySelectorAll("[data-example]").forEach(b=>b.addEventListener("click",()=>{q.value=b.dataset.example;render();q.focus();}));
}
let timer;
q.addEventListener("input",()=>{clearTimeout(timer);timer=setTimeout(render,120);});
[stateSel,statusSel,sortSel].forEach(s=>s.addEventListener("change",render));
$("search-form").addEventListener("submit",e=>{e.preventDefault();render();});
$("clear").addEventListener("click",()=>{q.value="";render();q.focus();});
document.addEventListener("keydown",e=>{
  if(e.key==="/"&&document.activeElement!==q&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();q.focus();}
});
bindExamples(document);
render();
})();
