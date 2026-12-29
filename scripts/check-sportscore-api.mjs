import assert from "node:assert/strict";

const sports = ["cricket", "football", "basketball", "tennis"];
async function getJson(path, params, label) {
  const url = new URL(path, "https://sportscore.com");
  for (const [key, value] of Object.entries({ ...params, src: "pulsegrid" })) url.searchParams.set(key, value);
  const response = await fetch(url, {
    headers: { accept: "application/json", "user-agent": "PulseGrid-sports-health-check/1.0" },
    signal: AbortSignal.timeout(15000),
    cache: "no-store"
  });
  assert.equal(response.ok, true, `${label} endpoint returned HTTP ${response.status}`);
  const data = await response.json();
  assert.ok(data && typeof data === "object" && !Array.isArray(data), `${label} response is not a JSON object`);
  assert.notEqual(data.success, false, `${label} provider reported success=false: ${data.error || data.message || "unknown error"}`);
  return { data, responseStatus: response.status };
}
function collectObjects(value, path = "root", output = []) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => collectObjects(item, `${path}[${index}]`, output));
  } else if (value && typeof value === "object") {
    output.push({ value, path });
    for (const [key, child] of Object.entries(value)) {
      if (child && typeof child === "object") collectObjects(child, `${path}.${key}`, output);
    }
  }
  return output;
}
const competitionChecks = [
  { sport: "cricket", query: "Indian Premier League", label: "IPL" },
  { sport: "cricket", query: "Women's Premier League", label: "WPL" },
  { sport: "football", query: "FIFA World Cup", label: "FIFA World Cup" },
  { sport: "football", query: "Indian Super League", label: "Indian Super League" }
];
async function checkCompetition(entry) {
  const { data: searchData, responseStatus: searchStatus } = await getJson(
    "/api/v1/search/", { sport: entry.sport, q: entry.query, limit: "10" }, `${entry.label} competition search`
  );
  const candidates = collectObjects(searchData).filter(({ value, path }) => {
    const slug = value.competition_slug || value.slug;
    const type = String(value.type || value.entity_type || value.category || path).toLowerCase();
    const name = String(value.name || value.competition_name || value.title || value.label || "").toLowerCase();
    return typeof slug === "string" && slug.length > 0 &&
      (!/team|player/.test(type) || /competition|league|tournament/.test(type)) &&
      (/competition|league|tournament/.test(type) || name.includes(entry.query.toLowerCase().split(" ")[0]));
  });
  const selected = candidates[0];
  if (!selected) return { label: entry.label, sport: entry.sport, searchStatus, coverage: "no matching competition result" };
  const slug = selected.value.competition_slug || selected.value.slug;
  const date = new Date().toISOString().slice(0, 10);
  const { data: fixtureData, responseStatus: fixtureStatus } = await getJson(
    "/api/v1/fixtures/", { sport: entry.sport, date, competition: slug, limit: "5" },
    `${entry.label} filtered fixtures`
  );
  const fixtureArray = fixtureData.fixtures || fixtureData.matches || fixtureData.events ||
    (fixtureData.data && (fixtureData.data.fixtures || fixtureData.data.matches));
  assert.ok(Array.isArray(fixtureArray), `${entry.label} fixtures response has no recognized fixture array`);
  return { label: entry.label, sport: entry.sport, searchStatus, fixtureStatus, slug, fixturesReturned: fixtureArray.length, coverage: "search and fixtures endpoints responded" };
}
const results = await Promise.all(sports.map(async sport => {
  const { data, responseStatus } = await getJson("/api/widget/matches/", { sport, limit: "2" }, sport);
  assert.ok(Array.isArray(data.matches), `${sport} response does not contain a matches array`);
  return { sport, matchesReturned: data.matches.length, updated: data.updated ?? null, responseStatus };
}));
const competitions = await Promise.all(competitionChecks.map(checkCompetition));
const [teamLeaders, player] = await Promise.all([
  getJson("/api/widget/team-leaders/", { sport: "basketball", slug: "nba", limit: "5" }, "basketball team leaders"),
  getJson("/api/widget/player/", { sport: "football", slug: "lionel-messi" }, "football player profile")
]);
assert.ok(teamLeaders.data && typeof teamLeaders.data === "object", "team-leaders response is missing");
assert.ok(player.data && typeof player.data === "object", "player response is missing");
console.log(JSON.stringify({
  provider: "SportScore",
  checkedAt: new Date().toISOString(),
  results,
  additionalEndpoints: [
    { endpoint: "basketball team leaders", responseStatus: teamLeaders.responseStatus, topLevelKeys: Object.keys(teamLeaders.data).slice(0, 12) },
    { endpoint: "football player profile", responseStatus: player.responseStatus, topLevelKeys: Object.keys(player.data).slice(0, 12) }
  ]
}, null, 2));
