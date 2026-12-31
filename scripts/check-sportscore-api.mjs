import assert from "node:assert/strict";

const sports = ["cricket", "football", "basketball", "tennis"];
async function getJson(path, params, label) {
  const url = new URL(path, "https://sportscore.com");
  for (const [key, value] of Object.entries({ ...params, src: "pulsegrid" })) url.searchParams.set(key, value);
  let response;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      response = await fetch(url, {
        headers: { accept: "application/json", "user-agent": "PulseGrid-sports-health-check/1.0" },
        signal: AbortSignal.timeout(15000),
        cache: "no-store"
      });
      if (response.ok || !([429, 500, 502, 503, 504].includes(response.status)) || attempt === 2) break;
    } catch (error) {
      if (attempt === 2) throw error;
    }
    await new Promise(resolve => setTimeout(resolve, 500 * (2 ** attempt)));
  }
  assert.ok(response && response.ok, `${label} endpoint returned HTTP ${response?.status ?? "no response"}`);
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
function summarizePayload(value) {
  const objects = collectObjects(value);
  const arrays = [];
  function visit(node, path = "root", depth = 0) {
    if (depth > 7 || !node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      arrays.push({ path, rows: node.length, objectRows: node.filter(item => item && typeof item === "object" && !Array.isArray(item)).length });
      node.forEach((item, index) => visit(item, `${path}[${index}]`, depth + 1));
    } else {
      for (const [key, child] of Object.entries(node)) if (child && typeof child === "object") visit(child, `${path}.${key}`, depth + 1);
    }
  }
  visit(value);
  return { objectCount: objects.length, arrays: arrays.slice(0, 20), sampleObjectKeys: objects.slice(0, 5).map(item => ({ path: item.path, keys: Object.keys(item.value).slice(0, 20) })) };
}
const competitionChecks = [
  { sport: "cricket", query: "Indian Premier League", label: "IPL", required: true, teamQuery: "Mumbai Indians", sampleDates: ["2026-04-12", "2026-04-26", "2026-05-10", "2026-05-24", "2026-05-31"], matchNames: ["indian premier league", "ipl"] },
  { sport: "cricket", query: "WPL", searchQueries: ["WPL", "Women’s Premier League", "Womens Premier League", "Women Premier League India"], label: "WPL", sampleDate: "2027-01-14", matchNames: ["women s premier league", "womens premier league", "wpl"] },
  { sport: "cricket", query: "ICC Men T20 World Cup", searchQueries: ["ICC Men T20 World Cup", "Men’s T20 World Cup", "T20 World Cup"], label: "T20 World Cup", sampleDates: ["2026-02-07", "2026-02-08", "2026-02-15", "2026-02-22", "2026-03-08"], matchNames: ["icc men t20 world cup", "men s t20 world cup", "t20 world cup"] },
  { sport: "football", query: "FIFA World Cup", label: "FIFA World Cup", required: true, teamQuery: "Argentina", sampleDate: "2026-07-19", matchNames: ["fifa world cup"] },
  { sport: "football", query: "Indian Super League", label: "Indian Super League", required: true, teamQuery: "Mohun Bagan", sampleDate: "2026-12-22", matchNames: ["indian super league"] }
];
async function checkCompetition(entry) {
  try {
    const searchQueries = entry.searchQueries || [entry.query];
    const searchResults = [];
    for (const query of searchQueries) {
      const { data, responseStatus } = await getJson(
        "/api/v1/search/", { sport: entry.sport, q: query, limit: "10" }, entry.label + " competition search (" + query + ")"
      );
      searchResults.push({ query, data, responseStatus });
    }
    const candidates = searchResults.flatMap(({ data, query }) => collectObjects(data).filter(({ value, path }) => {
      const slug = value.competition_slug || value.slug;
      const type = String(value.type || value.entity_type || value.category || path).toLowerCase();
      return typeof slug === "string" && slug.length > 0 &&
        (!/team|player/.test(type) || /competition|league|tournament/.test(type));
    }).map(candidate => {
      const name = String(candidate.value.name || candidate.value.competition_name || candidate.value.title || candidate.value.label || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      const slug = String(candidate.value.competition_slug || candidate.value.slug).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      const score = Math.max(...entry.matchNames.map(term => {
        const normalized = term.replace(/[^a-z0-9]+/g, " ").trim();
        return (name === normalized ? 100 : name.includes(normalized) ? 80 : 0) +
          (slug === normalized ? 50 : slug.includes(normalized) ? 30 : 0);
      }));
      return { ...candidate, searchQuery: query, score };
    })).filter(candidate => candidate.score > 0).sort((a, b) => b.score - a.score);
    const selected = candidates[0];
    if (!selected) return {
      label: entry.label, sport: entry.sport, required: Boolean(entry.required),
      attemptedQueries: searchResults.map(result => ({ query: result.query, responseStatus: result.responseStatus })),
      candidates: searchResults.flatMap(({ data }) => collectObjects(data).filter(({ value }) => value.slug || value.competition_slug).slice(0, 5).map(({ value }) => ({ name: value.name || value.title || value.competition_name || null, slug: value.slug || value.competition_slug || null }))),
      coverage: "no exact competition match"
    };
    const searchStatus = searchResults.find(result => result.query === selected.searchQuery)?.responseStatus ?? searchResults[0].responseStatus;
    const slug = selected.value.competition_slug || selected.value.slug;
    const sampleDates = entry.sampleDates || [entry.sampleDate];
    let date = sampleDates[0];
    let fixtureData, fixtureStatus, fixtureArray = [];
    const attemptedSampleDates = [];
    const fixtureCoverage = [];
    for (const candidateDate of sampleDates) {
      const result = await getJson(
        "/api/v1/fixtures/", { sport: entry.sport, date: candidateDate, competition: slug, limit: "5" },
        entry.label + " historical sample fixtures (" + candidateDate + ")"
      );
      const candidateData = result.data;
      const candidateFixtures = candidateData.fixtures || candidateData.matches || candidateData.events ||
        (candidateData.data && (candidateData.data.fixtures || candidateData.data.matches));
      assert.ok(Array.isArray(candidateFixtures), entry.label + " fixtures response has no recognized fixture array");
      attemptedSampleDates.push(candidateDate);
      fixtureCoverage.push({ date: candidateDate, responseStatus: result.responseStatus, fixturesReturned: candidateFixtures.length });
      if (candidateFixtures.length && !fixtureArray.length) {
        fixtureData = candidateData;
        fixtureStatus = result.responseStatus;
        fixtureArray = candidateFixtures;
        date = candidateDate;
      }
    }
    const relatedEndpoints = [];
    let teamSchedule = { coverage: "not checked" };
    if (entry.teamQuery) {
      try {
        const { data: teamSearchData, responseStatus: teamSearchStatus } = await getJson(
          "/api/v1/search/", { sport: entry.sport, q: entry.teamQuery, limit: "10" },
          entry.label + " team search (" + entry.teamQuery + ")"
        );
        const teamCandidates = collectObjects(teamSearchData).filter(({ value }) => {
          const slug = value.team_slug || value.slug;
          const type = String(value.type || value.entity_type || value.category || "").toLowerCase();
          return typeof slug === "string" && slug.length > 0 && !/player|competition|league|tournament/.test(type) &&
            (value.team_slug || !type || /team|club|national/.test(type));
        }).map(({ value }) => {
          const name = String(value.team_name || value.name || value.title || "").trim();
          const normalize = text => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
          return { name, slug: value.team_slug || value.slug, score: normalize(name) === normalize(entry.teamQuery) ? 100 : normalize(name).includes(normalize(entry.teamQuery)) ? 80 : normalize(entry.teamQuery).includes(normalize(name)) ? 60 : 0 };
        }).filter(item => item.score > 0).sort((a,b) => b.score-a.score);
        const selectedTeam = teamCandidates[0];
        if (!selectedTeam) {
          teamSchedule = { teamQuery: entry.teamQuery, searchStatus: teamSearchStatus, coverage: "no exact team result", candidates: teamCandidates.slice(0,5) };
        } else {
          const { data: teamData, responseStatus: teamStatus } = await getJson(
            "/api/widget/team/", { sport: entry.sport, slug: selectedTeam.slug, limit: "10" },
            entry.label + " team schedule (" + selectedTeam.name + ")"
          );
          const teamRows = teamData.matches || teamData.fixtures || teamData.events ||
            (teamData.data && (teamData.data.matches || teamData.data.fixtures || teamData.data.events));
          const now = Date.now();
          const dateRows = Array.isArray(teamRows) ? teamRows.map(row => ({
            row,
            dateValue: row.date || row.time || row.start_time || row.kickoff || null,
            timestamp: Date.parse(row.date || row.time || row.start_time || row.kickoff || "")
          })) : [];
          const validDateRows = dateRows.filter(item => Number.isFinite(item.timestamp));
          const futureDateRows = validDateRows.filter(item => item.timestamp >= now);
          const upcomingStatusRows = Array.isArray(teamRows) ? teamRows.filter(row => /upcoming|scheduled|not started|fixture/.test(String(row.status || row.status_text || "").toLowerCase())) : [];
          teamSchedule = {
            teamQuery: entry.teamQuery, selectedTeam: selectedTeam.name, slug: selectedTeam.slug,
            searchStatus: teamSearchStatus, responseStatus: teamStatus,
            topLevelKeys: Object.keys(teamData).slice(0, 15),
            teamProfile: {
              available: Boolean(teamData.team && typeof teamData.team === "object" && !Array.isArray(teamData.team)),
              keys: teamData.team && typeof teamData.team === "object" && !Array.isArray(teamData.team) ? Object.keys(teamData.team).slice(0, 40) : [],
              scalarFields: teamData.team && typeof teamData.team === "object" && !Array.isArray(teamData.team)
                ? Object.entries(teamData.team).filter(([, value]) => value !== null && ["string", "number", "boolean"].includes(typeof value)).map(([key]) => key).slice(0, 40)
                : []
            },
            squadCoverage: {
              isArray: Array.isArray(teamData.squad),
              playersReturned: Array.isArray(teamData.squad) ? teamData.squad.length : null,
              samplePlayerKeys: Array.isArray(teamData.squad) && teamData.squad[0] && typeof teamData.squad[0] === "object" ? Object.keys(teamData.squad[0]).slice(0, 35) : [],
              playersWithProfileSlug: Array.isArray(teamData.squad) ? teamData.squad.filter(player => typeof (player.player_slug || player.slug) === "string" && /^[a-z0-9-]{1,100}$/i.test(player.player_slug || player.slug)).length : 0
            },
            fixturesReturned: Array.isArray(teamRows) ? teamRows.length : null,
            statusCounts: Array.isArray(teamRows) ? teamRows.reduce((counts, row) => {
              const status = String(row.status || row.status_text || "unknown").toLowerCase();
              counts[status] = (counts[status] || 0) + 1;
              return counts;
            }, {}) : {},
            dateCoverage: {
              rowsWithParseableDate: validDateRows.length,
              rowsWithUnparseableOrMissingDate: dateRows.length - validDateRows.length,
              futureDatedFixturesAtCheckTime: futureDateRows.length,
              upcomingStatusFixtures: upcomingStatusRows.length,
              nextFutureFixture: futureDateRows.sort((a, b) => a.timestamp - b.timestamp).slice(0, 1).map(item => ({
                date: item.dateValue,
                home: item.row.home || item.row.home_team?.name || null,
                away: item.row.away || item.row.away_team?.name || null,
                status: item.row.status || item.row.status_text || null
              }))[0] || null
            },
            competitions: Array.isArray(teamRows) ? [...new Set(teamRows.map(row => row.competition || row.league).filter(Boolean))] : [],
            sampleFixtureKeys: Array.isArray(teamRows) && teamRows[0] ? Object.keys(teamRows[0]).slice(0, 35) : [],
            sampleFixtureReferences: Array.isArray(teamRows) ? teamRows.slice(0, 5).map(row => ({
              id: row.id || row.match_id || null,
              slug: row.slug || row.match_slug || null,
              url: row.url || null,
              homeSlug: row.home_slug || null,
              awaySlug: row.away_slug || null
            })) : [],
            sampleFixtures: Array.isArray(teamRows) ? teamRows.slice(0, 5).map(row => ({
              date: row.date || row.time || row.start_time || null,
              home: row.home || row.home_team?.name || null,
              away: row.away || row.away_team?.name || null,
              status: row.status || row.status_text || null,
              competition: row.competition || row.league || null
            })) : [],
            payloadQuality: summarizePayload(teamData),
            coverage: Array.isArray(teamRows) && teamRows.length ? "team schedule returned" : "team endpoint responded without recognized fixture rows"
          };
          const utcToday = new Date();
          const dateOffsets = [0, 1, 7];
          const dateFilteredUpcomingChecks = [];
          for (const offset of dateOffsets) {
            const date = new Date(Date.UTC(utcToday.getUTCFullYear(), utcToday.getUTCMonth(), utcToday.getUTCDate() + offset)).toISOString().slice(0, 10);
            const { data: dailyData, responseStatus: dailyStatus } = await getJson(
              "/api/v1/fixtures/",
              { sport: entry.sport, date, team: selectedTeam.slug, status: "upcoming", limit: "10" },
              entry.label + " upcoming team fixtures (" + selectedTeam.name + ", " + date + ")"
            );
            const dailyRows = dailyData.fixtures || dailyData.matches || dailyData.events ||
              (dailyData.data && (dailyData.data.fixtures || dailyData.data.matches || dailyData.data.events));
            assert.ok(Array.isArray(dailyRows), entry.label + " team-filtered daily fixtures response has no recognized fixture array");
            dateFilteredUpcomingChecks.push({
              date, responseStatus: dailyStatus, fixturesReturned: dailyRows.length,
              sampleFixtures: dailyRows.slice(0, 3).map(row => ({
                date: row.date || row.time || row.start_time || null,
                home: row.home || row.home_team?.name || null,
                away: row.away || row.away_team?.name || null,
                status: row.status || row.status_text || null,
                competition: row.competition || row.league || null,
                url: row.url || null
              }))
            });
          }
          teamSchedule.dateFilteredUpcomingChecks = dateFilteredUpcomingChecks;
          teamSchedule.upcomingFixturesAcrossCheckedDates = dateFilteredUpcomingChecks.reduce((sum, item) => sum + item.fixturesReturned, 0);
          const nextTeamFixture = teamSchedule.dateCoverage.nextFutureFixture;
          if (nextTeamFixture?.date) {
            const nextDate = new Date(nextTeamFixture.date).toISOString().slice(0, 10);
            const { data: nextDayData, responseStatus: nextDayStatus } = await getJson(
              "/api/v1/fixtures/",
              { sport: entry.sport, date: nextDate, team: selectedTeam.slug, status: "upcoming", limit: "10" },
              entry.label + " next known upcoming team fixture (" + selectedTeam.name + ", " + nextDate + ")"
            );
            const nextDayRows = nextDayData.fixtures || nextDayData.matches || nextDayData.events ||
              (nextDayData.data && (nextDayData.data.fixtures || nextDayData.data.matches || nextDayData.data.events));
            assert.ok(Array.isArray(nextDayRows), entry.label + " next-known-date response has no recognized fixture array");
            const matchingNextFixture = nextDayRows.find(row => {
              const home = String(row.home || row.home_team?.name || "").toLowerCase();
              const away = String(row.away || row.away_team?.name || "").toLowerCase();
              return home.includes(selectedTeam.name.toLowerCase()) || away.includes(selectedTeam.name.toLowerCase());
            }) || nextDayRows[0] || null;
            let nextFixtureDetail = { coverage: "no fixture returned for the next known team date" };
            if (matchingNextFixture) {
              const parsedUrl = (() => {
                try {
                  const parsed = new URL(matchingNextFixture.url || "", "https://sportscore.com");
                  if (parsed.origin !== "https://sportscore.com") return { id: "", slug: "" };
                  const last = parsed.pathname.split("/").filter(Boolean).at(-1) || "";
                  return /^[a-z0-9]{12,}$/i.test(last) ? { id: last, slug: "" } : { id: "", slug: last };
                } catch { return { id: "", slug: "" }; }
              })();
              const id = matchingNextFixture.id || matchingNextFixture.match_id || parsedUrl.id;
              const matchSlug = matchingNextFixture.slug || matchingNextFixture.match_slug || parsedUrl.slug;
              if (id || matchSlug) {
                try {
                  const params = { sport: entry.sport };
                  if (id) params.id = String(id); else params.slug = String(matchSlug);
                  const { data: detailData, responseStatus: detailStatus } = await getJson(
                    "/api/widget/match/", params, entry.label + " next upcoming match details"
                  );
                  const detailObject = detailData.match || detailData.fixture || detailData;
                  nextFixtureDetail = {
                    responseStatus: detailStatus,
                    identifierType: id ? "id" : "slug",
                    fixture: {
                      date: matchingNextFixture.date || matchingNextFixture.time || matchingNextFixture.start_time || null,
                      home: matchingNextFixture.home || matchingNextFixture.home_team?.name || null,
                      away: matchingNextFixture.away || matchingNextFixture.away_team?.name || null,
                      status: matchingNextFixture.status || matchingNextFixture.status_text || null,
                      competition: matchingNextFixture.competition || matchingNextFixture.league || null
                    },
                    payloadQuality: summarizePayload(detailObject),
                    coverage: "upcoming match detail endpoint responded"
                  };
                } catch (error) {
                  nextFixtureDetail = { coverage: "upcoming match detail unavailable", detail: error.message };
                }
              } else {
                nextFixtureDetail = { coverage: "daily fixture has no match ID or slug", fixtureKeys: Object.keys(matchingNextFixture).slice(0, 25), url: matchingNextFixture.url || null };
              }
            }
            teamSchedule.nextKnownFixtureDateCheck = {
              date: nextDate,
              responseStatus: nextDayStatus,
              fixturesReturned: nextDayRows.length,
              matchingTeamFixtureFound: Boolean(matchingNextFixture),
              sampleFixtures: nextDayRows.slice(0, 3).map(row => ({
                date: row.date || row.time || row.start_time || null,
                home: row.home || row.home_team?.name || null,
                away: row.away || row.away_team?.name || null,
                status: row.status || row.status_text || null,
                competition: row.competition || row.league || null,
                url: row.url || null
              })),
              matchDetail: nextFixtureDetail
            };
          }
        }
      } catch (error) {
        teamSchedule = { teamQuery: entry.teamQuery, coverage: "team schedule unavailable", detail: error.message };
      }
    }
    let matchDetail = { coverage: "no sample fixture available" };
    if (fixtureArray.length) {
      const sampleFixture = fixtureArray[0];
      const fixtureKeys = Object.keys(sampleFixture || {}).slice(0, 30);
      const fixtureUrl = sampleFixture?.url || null;
      const urlReference = (() => { try { const parsed = new URL(sampleFixture?.url || "", "https://sportscore.com"); if (parsed.origin !== "https://sportscore.com") return { id: "", slug: "" }; const last = parsed.pathname.split("/").filter(Boolean).at(-1) || ""; return /^[a-z0-9]{12,}$/i.test(last) ? { id: last, slug: "" } : { id: "", slug: last }; } catch { return { id: "", slug: "" }; } })();
      const matchId = sampleFixture?.id || sampleFixture?.match_id || urlReference.id;
      const matchSlug = sampleFixture?.slug || sampleFixture?.match_slug || urlReference.slug;
      matchDetail = { fixtureKeys, fixtureUrl, identifierType: matchId ? "id" : matchSlug ? "slug" : "missing" };
      if (matchId || matchSlug) {
        try {
          const detailParams = { sport: entry.sport };
          if (matchId) detailParams.id = String(matchId);
          else detailParams.slug = String(matchSlug);
          const { data, responseStatus } = await getJson(
            "/api/widget/match/", detailParams, entry.label + " sample match details"
          );
          const detailObject = data.match || data.fixture || data;
          matchDetail = {
            ...matchDetail,
            responseStatus,
            topLevelKeys: Object.keys(data).slice(0, 20),
            detailKeys: detailObject && typeof detailObject === "object" ? Object.keys(detailObject).slice(0, 30) : [],
            payloadQuality: summarizePayload(detailObject),
            coverage: "match detail endpoint responded"
          };
        } catch (error) {
          matchDetail = { ...matchDetail, coverage: "match detail unavailable", detail: error.message };
        }
      } else {
        matchDetail.coverage = "fixture has no id or slug for detail lookup";
      }
    }
    if (entry.sport === "football") {
      for (const endpoint of ["/api/widget/standings/", "/api/widget/topscorers/"]) {
        try {
          const { data, responseStatus } = await getJson(endpoint, { sport: entry.sport, slug, limit: "10" }, entry.label + " " + endpoint);
          relatedEndpoints.push({ endpoint, responseStatus, topLevelKeys: Object.keys(data).slice(0, 10), payloadQuality: summarizePayload(data) });
        } catch (error) {
          relatedEndpoints.push({ endpoint, coverage: "unavailable", detail: error.message });
        }
      }
      if (entry.label === "FIFA World Cup") {
        try {
          const { data, responseStatus } = await getJson("/api/widget/bracket/", { sport: entry.sport, slug }, "FIFA World Cup bracket");
          relatedEndpoints.push({ endpoint: "/api/widget/bracket/", responseStatus, topLevelKeys: Object.keys(data).slice(0, 10), payloadQuality: summarizePayload(data) });
        } catch (error) {
          relatedEndpoints.push({ endpoint: "/api/widget/bracket/", coverage: "unavailable", detail: error.message });
        }
      }
    }
    return { label: entry.label, sport: entry.sport, required: Boolean(entry.required), teamQuery: entry.teamQuery, searchStatus, searchQuery: selected.searchQuery, attemptedQueries: searchResults.map(result => result.query), fixtureStatus, slug, sampleDate: date, attemptedSampleDates, fixtureCoverage, fixturesReturned: fixtureArray.length, totalFixturesAcrossSamples: fixtureCoverage.reduce((sum, item) => sum + item.fixturesReturned, 0), coverage: fixtureCoverage.some(item => item.fixturesReturned) ? "historical sample fixtures returned" : "endpoint responded; no sample fixtures", teamSchedule, matchDetail, relatedEndpoints };
  } catch (error) {
    return { label: entry.label, sport: entry.sport, required: Boolean(entry.required), coverage: "temporarily unavailable", detail: error.message };
  }
}
const results = await Promise.all(sports.map(async sport => {
  const { data, responseStatus } = await getJson("/api/widget/matches/", { sport, limit: "2" }, sport);
  assert.ok(Array.isArray(data.matches), `${sport} response does not contain a matches array`);
  return { sport, matchesReturned: data.matches.length, updated: data.updated ?? null, responseStatus };
}));
const competitions = [];
for (const entry of competitionChecks) competitions.push(await checkCompetition(entry));
const [teamLeaders, playerSearch, fifaScorers] = await Promise.all([
  getJson("/api/widget/team-leaders/", { sport: "basketball", slug: "nba", limit: "5" }, "basketball team leaders"),
  getJson("/api/v1/search/", { sport: "football", q: "Lionel Messi", limit: "10" }, "football player search"),
  getJson("/api/widget/topscorers/", { sport: "football", slug: "fifa-world-cup", limit: "10" }, "FIFA World Cup player leaders")
]);
assert.ok(teamLeaders.data && typeof teamLeaders.data === "object", "team-leaders response is missing");
const playerCandidates = collectObjects(playerSearch.data).filter(({ value }) => {
  const type = String(value.type || value.entity_type || value.category || "").toLowerCase();
  const slug = value.player_slug || value.slug;
  const name = String(value.player_name || value.name || value.title || "").toLowerCase();
  return typeof slug === "string" && slug.length > 0 &&
    (value.player_slug || /player|athlete/.test(type)) &&
    (!name || name.includes("messi") || name.includes("lionel"));
});
const scorerRows = Array.isArray(fifaScorers.data.scorers) ? fifaScorers.data.scorers : [];
const scorerPlayer = scorerRows.find(row => typeof row.player_slug === "string" && row.player_slug.length > 0);
const selectedPlayer = playerCandidates[0]?.value;
const playerSlug = scorerPlayer?.player_slug || selectedPlayer?.player_slug || selectedPlayer?.slug || "lionel-messi";
const playerSlugSource = scorerPlayer ? "FIFA World Cup top-scorer data" : selectedPlayer ? "player search" : "known-slug fallback";
const { data: playerData, responseStatus: playerStatus } = await getJson(
  "/api/widget/player/", { sport: "football", slug: playerSlug }, "football player profile"
);
assert.ok(playerData && typeof playerData === "object", "player response is missing");
const profileObjects = collectObjects(playerData);
const profileFields = [...new Set(profileObjects.flatMap(({ value }) => Object.keys(value)))];
assert.ok(profileFields.length > 0, "player profile returned no inspectable fields");
const requiredCompetitionResults = competitions.filter(item => item.required);
const criticalFailures = [];
for (const item of requiredCompetitionResults) {
  if (item.coverage === "temporarily unavailable" || item.coverage === "no exact competition match") {
    criticalFailures.push(item.label + ": " + item.coverage + (item.detail ? " (" + item.detail + ")" : ""));
    continue;
  }
  if (item.teamQuery && item.teamSchedule?.coverage !== "team schedule returned") {
    criticalFailures.push(item.label + ": team schedule unavailable (" + (item.teamSchedule?.coverage || "not checked") + ")");
  }
  for (const endpoint of item.relatedEndpoints || []) {
    if (endpoint.coverage === "unavailable") criticalFailures.push(item.label + ": " + endpoint.endpoint + " unavailable (" + endpoint.detail + ")");
  }
}
const healthSummary = { requiredCompetitions: requiredCompetitionResults.length, criticalFailures, status: criticalFailures.length ? "failed" : "passed" };
console.log(JSON.stringify({
  provider: "SportScore",
  checkedAt: new Date().toISOString(),
  results,
  competitions,
  healthSummary,
  additionalEndpoints: [
    { endpoint: "basketball team leaders", responseStatus: teamLeaders.responseStatus, topLevelKeys: Object.keys(teamLeaders.data).slice(0, 12) },
    {
      endpoint: "football player discovery",
      responseStatus: playerSearch.responseStatus,
      query: "Lionel Messi",
      candidates: playerCandidates.length,
      selectedName: scorerPlayer?.player || selectedPlayer?.player_name || selectedPlayer?.name || selectedPlayer?.title || null,
      selectedSlug: playerSlug,
      selectedSlugSource: playerSlugSource,
      scorerRowsReturned: scorerRows.length,
      scorerSampleKeys: scorerRows[0] ? Object.keys(scorerRows[0]).slice(0, 20) : [],
      usedKnownSlugFallback: !scorerPlayer && !selectedPlayer
    },
    {
      endpoint: "football player profile",
      responseStatus: playerStatus,
      topLevelKeys: Object.keys(playerData).slice(0, 12),
      profileFieldCount: profileFields.length,
      profileFields: profileFields.slice(0, 60),
      payloadQuality: summarizePayload(playerData)
    }
  ]
}, null, 2));
if (criticalFailures.length) process.exitCode = 1;
