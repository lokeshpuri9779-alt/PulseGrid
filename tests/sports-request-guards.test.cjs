const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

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

const centre = fs.readFileSync(path.join(__dirname, "..", "competition-centre.js"), "utf8");

test("sports competition filters, fixture lists and leaderboards ignore stale responses", () => {
  const checks = [
    ["competition search", /requestId=\+\+requestTokens\.competitionSearch[\s\S]*?if\(requestId!==requestTokens\.competitionSearch\)return;[\s\S]*?if\(requestId===requestTokens\.competitionSearch\)/],
    ["date fixtures", /requestId=\+\+requestTokens\.dateFixtures[\s\S]*?if\(requestId!==requestTokens\.dateFixtures\)return;[\s\S]*?if\(requestId===requestTokens\.dateFixtures\)/],
    ["player leaderboard", /requestId=\+\+requestTokens\.leaders[\s\S]*?if\(requestId!==requestTokens\.leaders\)return;[\s\S]*?if\(requestId===requestTokens\.leaders\)/],
    ["team leaderboard", /requestId=\+\+requestTokens\.teamLeaders[\s\S]*?if\(requestId!==requestTokens\.teamLeaders\)return;[\s\S]*?if\(requestId===requestTokens\.teamLeaders\)/],
    ["team fixtures", /requestId=\+\+requestTokens\.teamFixtures[\s\S]*?if\(requestId!==requestTokens\.teamFixtures\)return;[\s\S]*?if\(requestId===requestTokens\.teamFixtures\)/],
    ["knockout bracket", /requestId=\+\+requestTokens\.bracket[\s\S]*?if\(requestId!==requestTokens\.bracket\)return;[\s\S]*?if\(requestId===requestTokens\.bracket\)/]
  ];
  for (const [name, pattern] of checks) assert.match(source, pattern, name + " must ignore stale success and error responses");
  assert.match(source, /if\(requestId!==requestTokens\.h2h\)return/);
  assert.match(source, /requestTokens\.h2h\+\+/);
  assert.match(source, /Unexpected match details response/);
});

test("competition-centre stats and profile requests are guarded", () => {
  assert.match(centre, /const statsRequests=Object\.create\(null\)/);
  assert.match(centre, /if\(requestId!==statsRequests\[targetId\]\)return/);
  assert.match(centre, /if\(requestId===statsRequests\[targetId\]\)/);
  assert.match(centre, /const requestId=Number\(panel\.dataset\.requestId\|\|0\)\+1/);
  assert.match(centre, /if\(requestId!==Number\(panel\.dataset\.requestId\)\|\|panel\.hidden\|\|!panel\.isConnected\)return/);
  assert.match(centre, /if\(requestId===Number\(panel\.dataset\.requestId\)\)/);
  assert.match(centre, /panel\.hidden\|\|!panel\.isConnected/);
  assert.equal(centre.split("if(requestId!==Number(panel.dataset.requestId)||panel.hidden||!panel.isConnected)return").length-1,3,"fixture, team and player detail responses must be ignored after their panels close");
  assert.equal(centre.split("panel.dataset.requestId=String(Number(panel.dataset.requestId||0)+1);abortRequest(panel.dataset.requestKey);button.disabled=false").length-1,2,"closing either match detail panel must invalidate its pending request");
  assert.match(centre, /panel\.dataset\.requestId=String\(Number\(panel\.dataset\.requestId\|\|0\)\+1\)/);
  assert.equal(centre.includes("playerProfileRequest"), false, "all profile buttons should use per-panel request tokens");
  assert.match(centre, /team-query[^\n]*addEventListener\("input",\(\)=>\{teamSearchRequest\+\+/);
  assert.match(centre, /match-date[^\n]*addEventListener\("change",\(\)=>\{fixturesRequest\+\+;abortRequest\("fixtures"\);\}\)/);
  assert.match(centre, /team-fixture-date[^\n]*addEventListener\("change",\(\)=>\{teamDateRequest\+\+;abortRequest\("team-date"\);\}\)/);
  assert.match(centre, /team-fixture-status[^\n]*addEventListener\("change",\(\)=>\{teamDateRequest\+\+;abortRequest\("team-date"\);\}\)/);
});

test("changing search inputs and filters invalidates pending sports requests", () => {
  assert.match(source, /fixture-date[^\n]*addEventListener\('change',\(\)=>requestTokens\.dateFixtures\+\+\)/);
  assert.match(source, /player-query[^\n]*addEventListener\('input',\(\)=>\{requestTokens\.playerSearch\+\+/);
  assert.match(source, /player-sport[^\n]*addEventListener\('change',\(\)=>\{requestTokens\.playerSearch\+\+;requestTokens\.playerProfile\+\+/);
  assert.match(source, /team-query[^\n]*addEventListener\('input',\(\)=>\{requestTokens\.teamSearch\+\+/);
  assert.match(source, /h2h-team1-query[^\n]*addEventListener\('input',\(\)=>\{requestTokens\.h2hSearch1\+\+;requestTokens\.h2h\+\+/);
  assert.match(source, /leader-competition[^\n]*requestTokens\.leaders\+\+/);
  assert.match(source, /bracket-slug[^\n]*requestTokens\.bracket\+\+/);
  assert.ok(source.includes("$('fixture-competition-query').addEventListener('input',()=>{requestTokens.competitionSearch++;$('fixture-competition-results').textContent='';$('fixture-competition-slug').value='';$('date-fixture-results').innerHTML="),"competition edits must clear selected slug and old fixtures");
  assert.ok(source.includes("$('player-query').addEventListener('input',()=>{requestTokens.playerSearch++;$('player-search-results').textContent='';$('player-slug').value='';$('player-profile-results').textContent="),"player edits must clear selected slug and old profile");
  assert.ok(source.includes("$('team-query').addEventListener('input',()=>{requestTokens.teamSearch++;$('team-search-results').textContent='';$('team-slug').value='';$('team-results').textContent="),"team edits must clear selected slug and old fixtures");
  assert.ok(source.includes("$('h2h-team1-query').addEventListener('input',()=>{requestTokens.h2hSearch1++;requestTokens.h2h++;$('h2h-search-results1').textContent='';$('h2h-team1-slug').value='';$('h2h-results').textContent="),"team one edits must clear selected slug and comparison");
  assert.ok(source.includes("$('h2h-team2-query').addEventListener('input',()=>{requestTokens.h2hSearch2++;requestTokens.h2h++;$('h2h-search-results2').textContent='';$('h2h-team2-slug').value='';$('h2h-results').textContent="),"team two edits must clear selected slug and comparison");
  assert.match(centre, /teamLoadRequest\+\+;teamDateRequest\+\+;abortRequest\("team-load"\);abortRequest\("team-date"\);\$\("team-slug"\)/);
});

test("sports page and competition-centre JavaScript parse without syntax errors", () => {
  const scripts = source.split("<script").slice(1).map(part => part.slice(part.indexOf(">") + 1, part.indexOf("</script>"))).filter(text => text.trim());
  assert.ok(scripts.length, "sports page should contain an inline script");
  assert.doesNotThrow(() => new vm.Script(scripts[scripts.length - 1]), "sports live scores inline script");
  assert.doesNotThrow(() => new vm.Script(centre), "competition-centre.js");
});

test("sports provider payloads are validated before rendering", () => {
  assert.match(source, /matches=data\.matches\.filter\(m=>m&&typeof m==='object'&&!Array\.isArray\(m\)&&validMatch\(m\)\)/);
  assert.match(source, /Unexpected sports data response/);
  assert.match(source, /roundsRaw\.filter/);
  assert.match(source, /nodes\)\?nodes\.filter\(node=>node&&typeof node==='object'&&!Array\.isArray\(node\)\)/);
  assert.match(source, /slots\.filter\(slot=>slot&&typeof slot==='object'&&!Array\.isArray\(slot\)\)/);
  assert.match(source, /events\.filter\(ev=>ev&&typeof ev==='object'&&!Array\.isArray\(ev\)\)/);
  assert.ok(centre.includes("function collectSearchRows(value,depth=0,out=[])"), "team search should recursively collect provider rows");
  assert.ok(centre.includes("collectSearchRows(item,depth+1,out)"), "team search should recurse through array values");
  assert.match(centre, /rowsRaw\.filter\(row=>row&&typeof row==="object"&&!Array\.isArray\(row\)\)/);
});

test("competition-centre date filters accept valid ISO dates", () => {
  assert.match(centre, /function isValidIsoDate\(value\)/, "calendar-date validator should be present");
  assert.equal(centre.split("if(!isValidIsoDate(date))").length - 1, 2, "both fixture date inputs must use calendar validation");
  const validator = centre.match(/function isValidIsoDate\(value\)\{[^\n]*\}/);
  assert.ok(validator, "calendar-date validator should be extractable");
  const context = {};
  vm.createContext(context);
  vm.runInContext(validator[0], context);
  assert.equal(vm.runInContext("isValidIsoDate('2024-02-29')", context), true);
  assert.equal(vm.runInContext("isValidIsoDate('2025-02-29')", context), false);
  assert.equal(vm.runInContext("isValidIsoDate('2026-12-31')", context), true);
  assert.equal(vm.runInContext("isValidIsoDate('2026-02-31')", context), false);
});

test("sports provider team logos reject non-HTTP URL schemes", () => {
  assert.ok(source.includes("function safeImageUrl(value)"));
  assert.ok(source.includes("url.protocol==='https:'||url.protocol==='http:'"));
  assert.ok(source.includes("safeImageUrl(obj.logo||obj.image||obj.crest||'')"));
});

test("sports provider logo URL sanitizer rejects executable and data URLs", () => {
  const match = source.match(/function safeImageUrl\(value\)\{[\s\S]*?(?=\nfunction textScore)/);
  assert.ok(match, "logo URL sanitizer should be present");
  const context = { URL, location: { href: "https://lokeshpuri9779-alt.github.io/PulseGrid/" } };
  vm.createContext(context);
  vm.runInContext(match[0], context);
  assert.equal(vm.runInContext("safeImageUrl('javascript:alert(1)')", context), "");
  assert.equal(vm.runInContext("safeImageUrl('data:image/svg+xml,<svg onload=alert(1)>')", context), "");
  assert.equal(vm.runInContext("safeImageUrl('https://cdn.example/logo.png')", context), "https://cdn.example/logo.png");
  assert.equal(vm.runInContext("safeImageUrl('/assets/team.png')", context), "https://lokeshpuri9779-alt.github.io/assets/team.png");
});


test("main sports scoreboard escapes provider text and rejects executable logo URLs", () => {
  const start = source.indexOf("const esc=s=>");
  const end = source.indexOf("function render(){", start);
  assert.ok(start >= 0 && end > start, "scoreboard rendering helpers should be present");
  const helpers = source.slice(start, end);
  const context = {
    URL,
    Date,
    location: { href: "https://lokeshpuri9779-alt.github.io/PulseGrid/sports-live-scores.html" },
    sport: "cricket",
    sportNames: { cricket: "Cricket", football: "Football", basketball: "Basketball", tennis: "Tennis" }
  };
  vm.createContext(context);
  vm.runInContext(helpers, context);
  const payload = {
    status: '<img src=x onerror=window.__pulseGridXss=1>',
    venue: '<svg onload=window.__pulseGridXss=1>',
    home: { name: '<img src=x onerror=window.__pulseGridXss=1>', logo: "javascript:alert(1)", score: 2 },
    away: { name: "Safe Away", logo: "https://cdn.example/team.png", score: 1 }
  };
  const html = vm.runInContext("card(payload)", Object.assign(context, { payload }));
  assert.equal((html.match(/<img\b/g) || []).length, 1, "only the trusted HTTPS team logo should produce an image element");
  assert.equal(html.includes('src="javascript:'), false);
  assert.match(html, /&lt;img src=x onerror=window\.__pulseGridXss=1&gt;/);
  assert.match(html, /&lt;svg onload=window\.__pulseGridXss=1&gt;/);
  assert.match(html, /https:\/\/cdn\.example\/team\.png/);
});


test("match detail buttons expose their expanded state to assistive technology", () => {
  assert.match(source, /class="detail-btn" aria-expanded="false"/);
  assert.match(source, /btn\.setAttribute\('aria-expanded',String\(!panel\.hidden\)\)/);
  assert.match(source, /btn\.setAttribute\('aria-expanded','true'\)/);
});


test("competition-centre match and player detail controls expose expanded state", () => {
  assert.match(centre, /const detailPanelId="fixture-detail-"/);
  assert.match(centre, /aria-controls="\x27\+detailPanelId\+\x27"/, "each fixture detail button must reference its matching panel");
  assert.match(centre, /id="\x27\+detailPanelId\+\x27" data-detail-panel hidden/);
  assert.match(centre, /class="match-detail-button" aria-expanded="false" aria-controls="\x27\+detailPanelId\+\x27" data-match-detail/);
  assert.match(centre, /button\.setAttribute\("aria-expanded","false"\)/);
  assert.match(centre, /panel\.hidden=false;button\.setAttribute\("aria-expanded","true"\)/);
  assert.equal((centre.match(/class="player-profile-button" data-player-profile aria-expanded="false"/g) || []).length, 2, "squad and leaderboard player buttons should both expose collapsed state");
  assert.equal(centre.includes(`data-player-slug="'+esc(playerSlug)+'" aria-expanded="false"`), false, "squad player buttons must not emit duplicate aria-expanded attributes");
  assert.match(centre, /profilePanelId=\(target\.id\|\|"competition-data"\)\+"-profile-"/, "table player profile panels must have stable unique IDs");
  assert.match(centre, /aria-controls="\x27\+profilePanelId\+\x27"/, "player profile buttons must reference their panels");
  assert.match(centre, /id="\x27\+profilePanelId\+\x27" data-player-profile-panel hidden/);
  assert.match(centre, /"-squad-profile-"/, "squad player profiles need distinct panel IDs");
  assert.match(centre, /"-match-detail-"/, "team fixture detail panels need distinct IDs");
  assert.match(centre, /aria-controls="\x27\+detailPanelId\+\x27"/, "team match detail buttons must reference their panels");
});

test("scoreboard rejects provider error payloads and malformed team records", () => {
  assert.match(source, /data\.success===false\|\|data\.error/);
  assert.match(source,/AbortSignal\.any\(\[controller\.signal,AbortSignal\.timeout\(15000\)\]\)/,"scoreboard requests must combine active cancellation with a 15-second timeout");
  assert.match(source,/signal:requestSignal\\|\\|AbortSignal\\.timeout\\(15000\\)/,"shared sports data requests must retain a bounded timeout");
  assert.match(source,/const requestSignal=signal\\?AbortSignal\\.any\\(\\[signal,AbortSignal\\.timeout\\(15000\\)\\]\\):null/,"abortable shared requests must also retain a bounded timeout");
  assert.match(source,/function abortMatchDetails\(\)\{for\(const controller of matchDetailControllers\)controller\.abort\(\)/,"rendering new cards must abort obsolete detail requests");
  assert.match(source,/async function load\(\)\{abortMatchDetails\(\);/,"refreshing scores must abort in-flight match detail requests");
  assert.match(source,/AbortSignal\.any\(\[controller\.signal,AbortSignal\.timeout\(15000\)\]\)/,"match details must combine cancellation with a 15-second timeout");
  assert.match(source,/controller\.signal\.aborted\|\|!panel\.isConnected/,"detached or aborted detail panels must not be updated");
  assert.match(source,/matchDetailControllers\.delete\(controller\)/,"completed detail requests must release their controllers");
  assert.match(source, /Sports scores are temporarily unavailable/);
  assert.match(source, /await response\.json\(\)/, "invalid JSON must enter the normal request error path");
  assert.match(source, /data\.matches\.filter\(m=>m&&typeof m==='object'&&!Array\.isArray\(m\)&&validMatch\(m\)\)/);
  const match = source.match(/function validMatch\(m\)\{[\s\S]*?\n/);
  assert.ok(match, "match validator should be present");
  const context = {};
  vm.createContext(context);
  vm.runInContext(match[0], context);
  assert.equal(vm.runInContext("validMatch({home:{name:'Home'},away:{name:'Away'}})", context), true);
  assert.equal(vm.runInContext("validMatch({home:'Home',away:'Away'})", context), true);
  assert.equal(vm.runInContext("validMatch({home:'Home'})", context), false);
  assert.equal(vm.runInContext("validMatch({home:{},away:{name:'Away'}})", context), false);
  assert.match(centre, /if\(data\.error\|\|data\.success===false\)/);
  assert.match(centre, /cache:"no-store"/, "competition data requests should bypass the browser HTTP cache");
});


test("scoreboard ignores stale responses when the selected sport changes", async () => {
  const loadSource = source.match(/async function load\(\)\{[\s\S]*?(?=function setSport\()/);
  assert.ok(loadSource, "scoreboard load function should be extractable");
  const pending = [];
  const elements = {
    refresh: { disabled: false },
    updated: { textContent: "" },
    matches: { innerHTML: "" }
  };
  const context = {
    sport: "cricket", filter: "all", matches: [], requestSequence: 0, activeScoreController: null, lastUpdated: null, abortMatchDetails: () => {},
    API: "https://example.test/matches/", sportNames: { cricket: "Cricket", football: "Football" },
    $: id => elements[id],
    fetch: () => new Promise(resolve => pending.push(resolve)),
    AbortController, AbortSignal: { timeout: () => new AbortController().signal, any: signals => signals[0] },
    validMatch: () => true, render: () => { elements.matches.innerHTML = context.matches.map(x => x.id).join(","); },
    esc: value => String(value)
  };
  vm.createContext(context);
  vm.runInContext(loadSource[0] + "globalThis.inspect=()=>({matches,sport,requestSequence});", context);
  const older = vm.runInContext("load()", context);
  context.sport = "football";
  const newer = vm.runInContext("load()", context);
  pending[1]({ ok: true, json: async () => ({ matches: [{ id: "football-match", home: "A", away: "B" }] }) });
  await newer;
  pending[0]({ ok: true, json: async () => ({ matches: [{ id: "stale-cricket-match", home: "C", away: "D" }] }) });
  await older;
  assert.equal(context.inspect().matches[0].id, "football-match");
  assert.equal(elements.matches.innerHTML, "football-match");
  assert.equal(elements.refresh.disabled, false);
});

test("scoreboard failure clears stale scores and keeps a retry path", async () => {
  const loadSource = source.match(/async function load\(\)\{[\s\S]*?(?=function setSport\()/);
  assert.ok(loadSource);
  const elements = { refresh: { disabled: false }, updated: { textContent: "" }, matches: { innerHTML: "" } };
  const context = {
    sport: "cricket", filter: "all", matches: [{ id: "old-score" }], requestSequence: 0, activeScoreController: null, lastUpdated: null, abortMatchDetails: () => {},
    API: "https://example.test/matches/", sportNames: { cricket: "Cricket" },
    $: id => elements[id], fetch: async () => { throw new Error("temporary outage"); },
    AbortController, AbortSignal: { timeout: () => new AbortController().signal, any: signals => signals[0] }, validMatch: () => true, render: () => {}, esc: value => String(value)
  };
  vm.createContext(context);
  vm.runInContext(loadSource[0] + "globalThis.inspect=()=>matches;", context);
  await vm.runInContext("load()", context);
  assert.equal(context.inspect().length, 0, "failed refresh must discard stale scores from memory");
  assert.match(elements.matches.innerHTML, /temporarily unavailable/);
  assert.match(elements.matches.innerHTML, /temporary outage/);
  assert.equal(elements.refresh.disabled, false, "refresh control must be re-enabled after failure");
});

test("empty provider match arrays render a valid no-matches state", async () => {
  const loadSource = source.match(/async function load\(\)\{[\s\S]*?(?=function setSport\()/);
  assert.ok(loadSource);
  const elements = { refresh: { disabled: false }, updated: { textContent: "" }, matches: { innerHTML: "" } };
  const context = {
    sport: "cricket", filter: "all", matches: [], requestSequence: 0, activeScoreController: null, lastUpdated: null, abortMatchDetails: () => {},
    API: "https://example.test/matches/", sportNames: { cricket: "Cricket" },
    $: id => elements[id], fetch: async () => ({ ok: true, json: async () => ({ matches: [] }) }),
    AbortController, AbortSignal: { timeout: () => new AbortController().signal, any: signals => signals[0] }, validMatch: () => true, render: () => { elements.matches.innerHTML = context.matches.length ? "scores" : "no matches"; }, esc: value => String(value)
  };
  vm.createContext(context);
  vm.runInContext(loadSource[0], context);
  await vm.runInContext("load()", context);
  assert.equal(elements.matches.innerHTML, "no matches");
  assert.match(elements.updated.textContent, /^Updated /);
});


test("scoreboard handles malformed JSON and recovers on the next refresh", async () => {
  const loadSource = source.match(/async function load\(\)\{[\s\S]*?(?=function setSport\()/);
  assert.ok(loadSource, "scoreboard load function should be extractable");
  const elements = { refresh: { disabled: false }, updated: { textContent: "" }, matches: { innerHTML: "" } };
  let calls = 0;
  const timeoutValues = [];
  const context = {
    sport: "cricket", filter: "all", matches: [], requestSequence: 0, activeScoreController: null, lastUpdated: null, abortMatchDetails: () => {},
    API: "https://example.test/matches/", sportNames: { cricket: "Cricket" },
    $: id => elements[id],
    fetch: async () => {
      calls++;
      if (calls === 1) return { ok: true, json: async () => { throw new SyntaxError("Unexpected token"); } };
      return { ok: true, json: async () => ({ matches: [{ id: "recovered-match", home: "Home", away: "Away" }] }) };
    },
    AbortController, AbortSignal: { timeout: ms => { timeoutValues.push(ms); return new AbortController().signal; }, any: signals => signals[0] },
    validMatch: () => true,
    render: () => { elements.matches.innerHTML = context.matches.map(match => match.id).join(","); },
    esc: value => String(value)
  };
  vm.createContext(context);
  vm.runInContext(loadSource[0], context);
  await vm.runInContext("load()", context);
  assert.match(elements.matches.innerHTML, /temporarily unavailable/);
  assert.equal(elements.refresh.disabled, false);
  await vm.runInContext("load()", context);
  assert.equal(elements.matches.innerHTML, "recovered-match");
  assert.match(elements.updated.textContent, /Updated/);
  assert.deepEqual(timeoutValues, [15000, 15000], "each refresh must have a bounded 15-second timeout");
});

test("scoreboard timeout clears loading state and leaves refresh usable", async () => {
  const loadSource = source.match(/async function load\(\)\{[\s\S]*?(?=function setSport\()/);
  assert.ok(loadSource);
  const elements = { refresh: { disabled: false }, updated: { textContent: "" }, matches: { innerHTML: "" } };
  let timeoutMs = 0;
  const context = {
    sport: "football", filter: "all", matches: [{ id: "outdated" }], requestSequence: 0, activeScoreController: null, lastUpdated: null, abortMatchDetails: () => {},
    API: "https://example.test/matches/", sportNames: { football: "Football" },
    $: id => elements[id], fetch: async () => { throw new Error("The operation was aborted"); },
    AbortController, AbortSignal: { timeout: ms => { timeoutMs = ms; return new AbortController().signal; }, any: signals => signals[0] },
    validMatch: () => true, render: () => {}, esc: value => String(value)
  };
  vm.createContext(context);
  vm.runInContext(loadSource[0], context);
  await vm.runInContext("load()", context);
  assert.equal(timeoutMs, 15000);
  assert.equal(context.matches.length, 0);
  assert.match(elements.matches.innerHTML, /temporarily unavailable/);
  assert.equal(elements.refresh.disabled, false);
});


test("competition centre provider requests recover after a transient HTTP failure", async () => {
  const getJsonSource = (() => { const start = centre.indexOf("async function getJson("); const end = centre.indexOf("function normaliseCompetition", start); return start >= 0 && end > start ? [centre.slice(start, end)] : null; })();
  assert.ok(getJsonSource, "competition provider request helper should be extractable");
  let calls = 0;
  const timeoutValues = [];
  const requests = [];
  const context = {
    URL, api: "https://sportscore.example",
    AbortController, AbortSignal: { timeout: ms => { timeoutValues.push(ms); return new AbortController().signal; }, any: signals => signals[0] },
    fetch: async (url, options) => {
      calls++;
      requests.push({ url: String(url), options });
      if (calls === 1) return { ok: false, status: 503, json: async () => ({}) };
      return { ok: true, json: async () => ({ fixtures: [{ home: "A", away: "B" }] }) };
    }
  };
  vm.createContext(context);
  vm.runInContext(getJsonSource[0], context);
  await assert.rejects(vm.runInContext('getJson("/api/widget/matches/",{sport:"football"})', context), /HTTP 503/);
  const recovered = await vm.runInContext('getJson("/api/widget/matches/",{sport:"football"})', context);
  assert.equal(recovered.fixtures.length, 1);
  assert.equal(calls, 2);
  assert.deepEqual(timeoutValues, [15000, 15000]);
  assert.equal(requests[0].options.cache, "no-store");
  assert.match(requests[0].url, /sport=football/);
});

test("competition centre rejects provider error payloads and malformed JSON", async () => {
  const getJsonSource = (() => { const start = centre.indexOf("async function getJson("); const end = centre.indexOf("function normaliseCompetition", start); return start >= 0 && end > start ? [centre.slice(start, end)] : null; })();
  assert.ok(getJsonSource);
  const payloads = [
    { error: "provider unavailable" },
    { success: false, message: "temporarily offline" },
    []
  ];
  for (const payload of payloads) {
    const context = {
      URL, api: "https://sportscore.example",
      AbortController, AbortSignal: { timeout: () => new AbortController().signal, any: signals => signals[0] },
      fetch: async () => ({ ok: true, json: async () => payload })
    };
    vm.createContext(context);
    vm.runInContext(getJsonSource[0], context);
    await assert.rejects(vm.runInContext('getJson("/api/widget/matches/",{})', context));
  }
  const malformed = {
    URL, api: "https://sportscore.example",
    AbortController, AbortSignal: { timeout: () => new AbortController().signal, any: signals => signals[0] },
    fetch: async () => ({ ok: true, json: async () => { throw new SyntaxError("invalid JSON"); } })
  };
  vm.createContext(malformed);
  vm.runInContext(getJsonSource[0], malformed);
  await assert.rejects(vm.runInContext('getJson("/api/widget/matches/",{})', malformed), /invalid JSON/);
});


test("competition centre aborts superseded requests with the same request key", async () => {
  const start = centre.indexOf("async function getJson(");
  const end = centre.indexOf("function normaliseCompetition", start);
  assert.ok(start >= 0 && end > start, "provider request helper should be extractable");
  const getJsonSource = centre.slice(start, end);
  const activeRequests = new Map();
  let calls = 0;
  const context = {
    URL, api: "https://sportscore.example", activeRequests, AbortController,
    AbortSignal: {
      timeout: () => new AbortController().signal,
      any: signals => signals[0]
    },
    abortRequest(key) {
      const controller = activeRequests.get(key);
      if (controller) { controller.abort(); activeRequests.delete(key); }
    },
    fetch: async (url, options) => {
      calls++;
      if (calls === 1) return await new Promise((resolve, reject) => {
        options.signal.addEventListener("abort", () => {
          const error = new Error("request aborted");
          error.name = "AbortError";
          reject(error);
        }, { once: true });
      });
      return { ok: true, json: async () => ({ matches: [{ id: "latest" }] }) };
    }
  };
  vm.createContext(context);
  vm.runInContext(getJsonSource, context);
  const obsolete = vm.runInContext('getJson("/api/v1/fixtures/",{date:"2026-12-30"},"fixtures")', context);
  const latest = vm.runInContext('getJson("/api/v1/fixtures/",{date:"2026-12-31"},"fixtures")', context);
  const result = await latest;
  assert.equal(result.matches[0].id, "latest");
  await assert.rejects(obsolete, error => error.name === "AbortError");
  assert.equal(calls, 2);
  assert.equal(activeRequests.size, 0, "completed requests must release their controller");
});

test("competition centre cancels requests when their controlling filters change", () => {
  assert.match(centre, /addEventListener\("change",\(\)=>\{fixturesRequest\+\+;abortRequest\("fixtures"\);\}\)/);
  assert.match(centre, /addEventListener\("input",\(\)=>\{teamSearchRequest\+\+;abortRequest\("team-search"\)/);
  assert.match(centre, /teamDateRequest\+\+;abortRequest\("team-date"\)/);
  assert.match(centre, /abortRequest\(panel\.dataset\.requestKey\)/, "closing detail panels should abort their pending request");
});


test("scoreboard aborts the previous request when sport changes and accepts the new response", async () => {
  const loadSource = source.match(/async function load\(\)\{[\s\S]*?(?=function setSport\()/);
  assert.ok(loadSource, "scoreboard load function should be extractable");
  const pending = [];
  const elements = { refresh: { disabled: false }, updated: { textContent: "" }, matches: { innerHTML: "" } };
  const context = {
    sport: "cricket", filter: "all", matches: [], requestSequence: 0, activeScoreController: null, lastUpdated: null, abortMatchDetails: () => {},
    API: "https://example.test/matches/", sportNames: { cricket: "Cricket", football: "Football" },
    $: id => elements[id], AbortController,
    AbortSignal: { timeout: () => new AbortController().signal, any: signals => signals[0] },
    fetch: (url, options) => new Promise((resolve, reject) => {
      pending.push({ resolve, signal: options.signal });
      options.signal.addEventListener("abort", () => { const error = new Error("aborted"); error.name = "AbortError"; reject(error); }, { once: true });
    }),
    validMatch: () => true, render: () => { elements.matches.innerHTML = context.matches.map(x => x.id).join(","); }, esc: String
  };
  vm.createContext(context);
  vm.runInContext(loadSource[0], context);
  const oldRequest = vm.runInContext("load()", context);
  assert.equal(pending[0].signal.aborted, false);
  context.sport = "football";
  const newRequest = vm.runInContext("load()", context);
  assert.equal(pending[0].signal.aborted, true, "changing sport and loading again must abort the previous fetch");
  pending[1].resolve({ ok: true, json: async () => ({ matches: [{ id: "football-current", home: "A", away: "B" }] }) });
  await newRequest;
  await oldRequest;
  assert.equal(context.matches[0].id, "football-current");
  assert.equal(elements.refresh.disabled, false);
  assert.equal(context.activeScoreController, null);
});

test("manual refresh aborts an in-flight scoreboard request and can recover", async () => {
  const loadSource = source.match(/async function load\(\)\{[\s\S]*?(?=function setSport\()/);
  assert.ok(loadSource);
  const pending = [];
  const elements = { refresh: { disabled: false }, updated: { textContent: "" }, matches: { innerHTML: "" } };
  let calls = 0;
  const context = {
    sport: "cricket", filter: "all", matches: [], requestSequence: 0, activeScoreController: null, lastUpdated: null, abortMatchDetails: () => {},
    API: "https://example.test/matches/", sportNames: { cricket: "Cricket" },
    $: id => elements[id], AbortController,
    AbortSignal: { timeout: () => new AbortController().signal, any: signals => signals[0] },
    fetch: (url, options) => {
      calls++;
      if (calls === 2) return Promise.resolve({ ok: true, json: async () => ({ matches: [{ id: "refresh-recovered", home: "A", away: "B" }] }) });
      return new Promise((resolve, reject) => {
        pending.push({ resolve, signal: options.signal });
        options.signal.addEventListener("abort", () => { const error = new Error("aborted"); error.name = "AbortError"; reject(error); }, { once: true });
      });
    },
    validMatch: () => true, render: () => { elements.matches.innerHTML = context.matches.map(x => x.id).join(","); }, esc: String
  };
  vm.createContext(context);
  vm.runInContext(loadSource[0], context);
  const first = vm.runInContext("load()", context);
  const second = vm.runInContext("load()", context);
  assert.equal(pending[0].signal.aborted, true, "manual refresh must cancel the prior network request");
  await second;
  await first;
  assert.equal(elements.matches.innerHTML, "refresh-recovered");
  assert.equal(elements.refresh.disabled, false, "refresh control must recover after cancellation");
});


test("detail panels remain closable while their requests are loading", () => {
  const fixture = centre.slice(centre.indexOf('target.querySelectorAll("[data-match-detail]")'), centre.indexOf("function collectTables"));
  const player = centre.slice(centre.indexOf("function bindPlayerProfileButtons"), centre.indexOf("function renderTables"));
  const team = centre.slice(centre.indexOf("function renderTeamScheduleRows"));
  assert.match(fixture, /button\.disabled=false;button\.textContent="Loading details…"/);
  assert.match(player, /button\.setAttribute\("aria-expanded","true"\);button\.disabled=false;panel\.innerHTML/);
  assert.match(team, /button\.setAttribute\("aria-expanded","true"\);button\.disabled=false;button\.textContent="Loading details…"/);
  assert.match(fixture, /abortRequest\(panel\.dataset\.requestKey\)/);
  assert.match(player, /abortRequest\(panel\.dataset\.requestKey\)/);
  assert.match(team, /abortRequest\(panel\.dataset\.requestKey\)/);
});


test("team schedule filtering aborts detail requests from rows being replaced", () => {
  const start = centre.indexOf("function renderTeamScheduleRows(");
  const end = centre.indexOf("async function loadFixtures", start);
  assert.ok(start >= 0 && end > start, "team schedule renderer should be extractable");
  const aborted = [];
  const panels = [
    { dataset: { requestKey: "team-match-detail:cricket:old-one" } },
    { dataset: { requestKey: "team-match-detail:cricket:old-two" } }
  ];
  const target = {
    querySelectorAll: selector => {
      assert.equal(selector, ".team-match-detail");
      return panels;
    },
    innerHTML: ""
  };
  const context = { Date, abortRequest: key => aborted.push(key), target };
  vm.createContext(context);
  vm.runInContext(centre.slice(start, end), context);
  vm.runInContext("renderTeamScheduleRows([], target)", context);
  assert.deepEqual(aborted, panels.map(panel => panel.dataset.requestKey));
  assert.match(target.innerHTML, /No team fixtures match these filters/);
});

test("competition-centre date validation rejects impossible calendar dates", () => {
  const start = centre.indexOf("function isValidIsoDate(");
  const end = centre.indexOf("\n", start);
  assert.ok(start >= 0 && end > start, "calendar date validator should be present");
  const context = { Date };
  vm.createContext(context);
  vm.runInContext(centre.slice(start, end), context);
  const cases = [
    ["2024-02-29", true],
    ["2026-12-31", true],
    ["2026-02-29", false],
    ["2026-02-31", false],
    ["2026-13-01", false],
    ["2026-00-10", false],
    ["2026-4-01", false],
    ["not-a-date", false],
    ["", false]
  ];
  for (const [value, expected] of cases) {
    assert.equal(context.isValidIsoDate(value), expected, value);
  }
  assert.equal((centre.match(/!isValidIsoDate\(date\)/g) || []).length, 2,
    "both competition and team date forms must use calendar validation");
});
