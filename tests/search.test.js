const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { searchCompanies } = require("../search.js");

const csv = fs.readFileSync(path.join(__dirname, "../data/companies.csv"), "utf8").trim().split("\n");
const headers = csv[0].split(",");
const companies = csv.slice(1).map(line => {
  const p = line.split(",");
  const raw = Object.fromEntries(headers.map((h, i) => [h, p[i]]));
  return {company_name:raw.name, former_name:raw.old_name, cin:raw.company_number, state:raw.state, status:raw.status, incorporation_date:raw.incorporated, paid_up_capital_inr:raw.paid_up_capital_inr};
});
assert.strictEqual(companies.length, 600, "dataset has 600 companies");

let r = searchCompanies(companies, "Chandika Textiles");
assert.ok(r.results[0].company.company_name.startsWith("Chandika Textiles"), "exact-ish name first");

r = searchCompanies(companies, "chandka textile"); // typos
assert.ok(r.total > 0 && r.results[0].company.company_name.includes("Chandika"), "typo tolerant");

const former = companies.find(c => c.former_name);
r = searchCompanies(companies, former.former_name);
assert.ok(r.results.some(x => x.company.cin === former.cin), "former name finds company");

r = searchCompanies(companies, companies[0].cin);
assert.strictEqual(r.results[0].company.cin, companies[0].cin, "exact CIN first");
assert.strictEqual(r.results[0].reason, "Exact CIN match");

r = searchCompanies(companies, companies[0].cin.slice(0, 8));
assert.ok(r.results.some(x => x.company.cin === companies[0].cin), "partial CIN");

r = searchCompanies(companies, "Vasundhra", { state: "Kerala" });
assert.ok(r.results.every(x => x.company.state === "Kerala"), "state filter");

r = searchCompanies(companies, "Vasundhra", { status: "Active" });
assert.ok(r.results.every(x => x.company.status === "Active"), "status filter");

r = searchCompanies(companies, "");
assert.strictEqual(r.results.length, 0, "empty query returns no cards");

r = searchCompanies(companies, "zzzzqqqq nonexistent");
assert.strictEqual(r.total, 0, "no-results case");

r = searchCompanies(companies, "a".repeat(500));
assert.ok(r.query.length <= 200, "long input truncated safely");

console.log("All search tests passed ✔");
