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
const results = await Promise.all(sports.map(async sport => {
  const { data, responseStatus } = await getJson("/api/widget/matches/", { sport, limit: "2" }, sport);
  assert.ok(Array.isArray(data.matches), `${sport} response does not contain a matches array`);
  return { sport, matchesReturned: data.matches.length, updated: data.updated ?? null, responseStatus };
}));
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
