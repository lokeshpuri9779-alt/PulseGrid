const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "sports-live-scores.html"), "utf8");

test("sports search and profile requests have independent stale-response guards", () => {
  assert.match(source, /const requestTokens=\{[^}]*playerSearch:0[^}]*playerProfile:0[^}]*teamSearch:0[^}]*h2hSearch1:0[^}]*h2hSearch2:0[^}]*h2h:0/);
  const checks = [
    ["player search", /requestId=\+\+requestTokens\.playerSearch[\s\S]*?if\(requestId!==requestTokens\.playerSearch\)return;[\s\S]*?if\(requestId===requestTokens\.playerSearch\)target\.textContent=/],
    ["player profile", /requestId=\+\+requestTokens\.playerProfile[\s\S]*?if\(requestId!==requestTokens\.playerProfile\)return;[\s\S]*?if\(requestId===requestTokens\.playerProfile\)target\.innerHTML=/],
    ["team search", /requestId=\+\+requestTokens\.teamSearch[\s\S]*?if\(requestId!==requestTokens\.teamSearch\)return;[\s\S]*?if\(requestId===requestTokens\.teamSearch\)target\.textContent=/],
    ["first head-to-head team search", /requestId=\+\+requestTokens\['h2hSearch'\+side\][\s\S]*?if\(requestId!==requestTokens\['h2hSearch'\+side\]\)return;[\s\S]*?if\(requestId===requestTokens\['h2hSearch'\+side\]\)target\.textContent=/],
    ["head-to-head comparison", /requestId=\+\+requestTokens\.h2h[\s\S]*?if\(requestId!==requestTokens\.h2h\)return;[\s\S]*?if\(requestId===requestTokens\.h2h\)target\.innerHTML=/]
  ];
  for (const [name, pattern] of checks) assert.match(source, pattern, name + " must ignore stale success and error responses");
});
