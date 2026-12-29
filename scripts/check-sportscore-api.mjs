import assert from "node:assert/strict";

const sports = ["cricket", "football", "basketball", "tennis"];
const results = await Promise.all(sports.map(async sport => {
  const url = new URL("https://sportscore.com/api/widget/matches/");
  url.searchParams.set("sport", sport);
  url.searchParams.set("limit", "2");
  url.searchParams.set("src", "pulsegrid");
  const response = await fetch(url, {
    headers: { accept: "application/json", "user-agent": "PulseGrid-sports-health-check/1.0" },
    signal: AbortSignal.timeout(15000),
    cache: "no-store"
  });
  assert.equal(response.ok, true, `${sport} endpoint returned HTTP ${response.status}`);
  const data = await response.json();
  assert.ok(Array.isArray(data.matches), `${sport} response does not contain a matches array`);
  return {
    sport,
    matchesReturned: data.matches.length,
    updated: data.updated ?? null,
    responseStatus: response.status
  };
}));
console.log(JSON.stringify({ provider: "SportScore", checkedAt: new Date().toISOString(), results }, null, 2));
