(()=>{"use strict";
const root=document.documentElement,d=root.dataset;
const sport=d.sport,slug=d.competitionSlug,sampleDate=d.sampleDate;
const $=id=>document.getElementById(id);
const esc=value=>String(value??"").replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
const api="https://sportscore.com";
let fixturesRequest=0,teamSearchRequest=0,teamLoadRequest=0,teamDateRequest=0;
const statsRequests=Object.create(null);
function asText(value){if(value===null||value===undefined)return "";if(typeof value==="object")return JSON.stringify(value);return String(value);}
function dateLabel(value){if(!value)return "";const date=new Date(value);return Number.isNaN(date.getTime())?String(value):date.toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short",timeZone:"UTC"})+" UTC";}
async function getJson(path,params){const url=new URL(path,api);for(const [key,value] of Object.entries({...params,src:"pulsegrid"}))url.searchParams.set(key,value);const response=await fetch(url,{headers:{accept:"application/json"},signal:AbortSignal.timeout(15000)});if(!response.ok)throw new Error("Provider returned HTTP "+response.status);const data=await response.json();if(!data||typeof data!=="object"||Array.isArray(data))throw new Error("Provider returned an unexpected response");if(data.success===false)throw new Error(data.error||data.message||"Provider reported an error");return data;}
function normaliseCompetition(value){if(value&&typeof value==="object")value=value.name||value.title||value.slug||"";return String(value||"").toLowerCase().normalize("NFKD").replace(/20[0-9]{2}[-/][0-9]{2,4}|20[0-9]{2}/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");}
function fixtureHasTeams(match){const home=match.home||match.home_team||match.homeTeam||match.team_home||match.home_name,away=match.away||match.away_team||match.awayTeam||match.team_away||match.away_name;return Boolean(home&&away);}
function getFixtures(data){const candidates=[data.fixtures,data.matches,data.events,data.data&&data.data.fixtures,data.data&&data.data.matches,data.data&&data.data.events];const value=candidates.find(candidate=>Array.isArray(candidate)&&candidate.length);return Array.isArray(value)?value.filter(item=>item&&typeof item==="object"&&!Array.isArray(item)&&fixtureHasTeams(item)).filter(item=>{const actual=normaliseCompetition(item.competition||item.league);const expected=normaliseCompetition(slug);return !actual||!expected||actual===expected;}):[];}
function matchReferenceFromUrl(value){if(!value)return {id:"",slug:""};try{const parsed=new URL(value,api);if(parsed.origin!==api)return {id:"",slug:""};const parts=parsed.pathname.split("/").filter(Boolean);const last=parts.at(-1)||"";return /^[a-z0-9]{12,}$/i.test(last)?{id:last,slug:""}:{id:"",slug:last};}catch{return {id:"",slug:""};}}
function scoreText(value){if(value===null||value===undefined)return "";if(typeof value==="object"){return [value.runs,value.wickets!==undefined?"/"+value.wickets:"",value.overs!==undefined?" ("+value.overs+" ov)":""].filter(Boolean).join("");}return String(value);}
function renderFixtures(data,target){
 const rows=getFixtures(data);
 if(!rows.length){target.innerHTML='<p class="state-panel">No fixtures were returned for this date. Try another match date.</p>';return;}
 target.innerHTML=rows.slice(0,50).map((match,index)=>{
  const home=match.home||match.home_team?.name||match.homeTeam||match.team_home||"Home";
  const away=match.away||match.away_team?.name||match.awayTeam||match.team_away||"Away";
  const homeScore=scoreText(match.home_score??match.homeScore??match.score?.home);
  const awayScore=scoreText(match.away_score??match.awayScore??match.score?.away);
  const time=match.time||match.date||match.start_time||match.kickoff||"";
  const status=match.status||match.state||"Scheduled";
  const competition=normaliseCompetition(match.competition||match.league)?(typeof (match.competition||match.league)==="object"?((match.competition||match.league).name||(match.competition||match.league).title||(match.competition||match.league).slug||""):(match.competition||match.league)):"";
  const venue=match.venue||match.stadium||"";
  const urlReference=matchReferenceFromUrl(match.url);
  const matchId=match.id||match.match_id||urlReference.id||"";
  const matchSlug=match.slug||match.match_slug||urlReference.slug||"";
  const detailButton=(matchId||matchSlug)?'<button type="button" class="match-detail-button" aria-expanded="false" data-match-detail data-match-id="'+esc(matchId)+'" data-match-slug="'+esc(matchSlug)+'">Match details</button>':"";
  return '<article class="fixture-card"><div class="fixture-meta"><span>'+esc(competition)+'</span><span>'+esc(status)+'</span></div><div class="fixture-teams"><strong>'+esc(home)+'</strong><span class="fixture-score">'+esc(homeScore||"—")+'</span></div><div class="fixture-teams"><strong>'+esc(away)+'</strong><span class="fixture-score">'+esc(awayScore||"—")+'</span></div><div class="fixture-meta"><span>'+esc(dateLabel(time))+'</span><span>'+esc(venue)+'</span></div>'+detailButton+'<div class="fixture-detail" data-detail-panel hidden></div></article>';
 }).join("");
 target.querySelectorAll("[data-match-detail]").forEach(button=>button.addEventListener("click",async()=>{
  const card=button.closest(".fixture-card"),panel=card.querySelector("[data-detail-panel]");
  if(!panel.hidden){panel.hidden=true;button.setAttribute("aria-expanded","false");button.textContent="Match details";return;}
  panel.hidden=false;button.setAttribute("aria-expanded","true");
  if(panel.dataset.loaded==="true"){button.textContent="Hide details";return;}
  button.disabled=true;button.textContent="Loading details…";panel.innerHTML='<p class="state-panel">Loading match details…</p>';
  try{
   const params={sport};
   if(button.dataset.matchId)params.id=button.dataset.matchId;else params.slug=button.dataset.matchSlug;
   const requestId=Number(panel.dataset.requestId||0)+1;panel.dataset.requestId=String(requestId);
   const detail=await getJson("/api/widget/match/",params);
   if(requestId!==Number(panel.dataset.requestId))return;
   renderMatchDetails(detail,panel);panel.dataset.loaded="true";button.textContent="Hide details";
  }catch(error){panel.innerHTML='<p class="state-panel">Match details are unavailable: '+esc(error.message)+'</p>';button.textContent="Retry details";}
  finally{button.disabled=false;}
 }));
}
function collectTables(node,path="data",out=[],depth=0){if(depth>7||node===null||node===undefined)return out;if(Array.isArray(node)){const rows=node.filter(item=>item&&typeof item==="object"&&!Array.isArray(item));if(rows.length&&rows.length===node.length){const keys=[...new Set(rows.flatMap(row=>Object.keys(row).filter(key=>row[key]===null||["string","number","boolean"].includes(typeof row[key]))))];if(keys.length>=2)out.push({path,rows,keys});}node.forEach((item,index)=>collectTables(item,path+" "+(index+1),out,depth+1));}else if(typeof node==="object"){for(const [key,value] of Object.entries(node))if(value&&typeof value==="object")collectTables(value,path+" "+key,out,depth+1);}return out;}
function renderMatchDetails(data,target){
 const groups=collectTables(data);
 const object=data.match||data.fixture||data;
 const fields=Object.entries(object).filter(([,value])=>value===null||["string","number","boolean"].includes(typeof value));
 const facts=fields.length?'<dl class="match-detail-facts">'+fields.slice(0,24).map(([key,value])=>'<div><dt>'+esc(key.replace(/[_-]/g," "))+'</dt><dd>'+esc(asText(value))+'</dd></div>').join("")+'</dl>':"";
 if(groups.length){target.innerHTML=facts+'<div class="match-detail-tables"></div>';renderTables(data,target.querySelector(".match-detail-tables"),"No additional match details were returned.");return;}
 if(!fields.length){target.innerHTML='<p class="state-panel">No additional match details were returned.</p>';return;}
 target.innerHTML=facts;
}
function renderPlayerProfile(data,target){
 const player=data.player&&typeof data.player==="object"?data.player:{},stats=data.stats&&typeof data.stats==="object"?data.stats:{};
 const fields=Object.entries(stats).filter(([key,value])=>value!==null&&value!==undefined&&["string","number","boolean"].includes(typeof value)&&!/_logo$|^url$|^slug$/.test(key));
 const identity=[stats.team,stats.competition].filter(Boolean).join(" · ");
 const facts=fields.length?'<dl class="player-profile-facts">'+fields.map(([key,value])=>'<div><dt>'+esc(key.replace(/[_-]/g," "))+'</dt><dd>'+esc(asText(value))+'</dd></div>').join("")+'</dl>':'<p class="state-panel">No detailed statistics were supplied for this player.</p>';
 target.innerHTML='<section class="player-profile-card"><h4>'+esc(player.name||"Player profile")+'</h4>'+(identity?'<p>'+esc(identity)+'</p>':"")+facts+'</section>';
}
function bindPlayerProfileButtons(target){
 target.querySelectorAll("[data-player-profile]").forEach(button=>button.addEventListener("click",async()=>{
  const panel=button.parentElement.querySelector("[data-player-profile-panel]");
  if(!panel)return;
  if(!panel.hidden){panel.hidden=true;panel.dataset.requestId=String(Number(panel.dataset.requestId||0)+1);button.setAttribute("aria-expanded","false");button.disabled=false;return;}
  panel.hidden=false;
  if(panel.dataset.loaded==="true"){button.setAttribute("aria-expanded","true");return;}
  button.disabled=true;panel.innerHTML='<p class="state-panel">Loading player profile…</p>';
  const requestId=Number(panel.dataset.requestId||0)+1;panel.dataset.requestId=String(requestId);
  try{
   const profile=await getJson("/api/widget/player/",{sport,slug:button.dataset.playerSlug});
   if(requestId!==Number(panel.dataset.requestId)||panel.hidden||!panel.isConnected)return;
   renderPlayerProfile(profile,panel);panel.dataset.loaded="true";button.setAttribute("aria-expanded","true");
  }catch(error){if(requestId===Number(panel.dataset.requestId)&&!panel.hidden&&panel.isConnected)panel.innerHTML='<p class="state-panel">Player profile unavailable: '+esc(error.message)+'</p>';}
  finally{if(requestId===Number(panel.dataset.requestId))button.disabled=false;}
 }));
}
function renderTables(data,target,empty){
 const groups=collectTables(data).slice(0,8);
 if(!groups.length){target.innerHTML='<p class="state-panel">'+esc(empty)+'</p>';return;}
 target.innerHTML=groups.map(group=>{
  const columns=group.keys.slice(0,10);
  const heading=group.path.replace(/^data\s*/,"").replace(/\b\d+\b/g,"").replace(/[_-]/g," ").trim();
  return '<div class="data-table-wrap"><h3>'+esc(heading||"Competition data")+'</h3><table><thead><tr>'+columns.map(key=>'<th>'+esc(key.replace(/[_-]/g," "))+'</th>').join("")+'</tr></thead><tbody>'+
   group.rows.slice(0,50).map(row=>'<tr>'+columns.map(key=>{
    const playerSlug=row.player_slug||row.slug;
    if((key==="player"||key==="player_name")&&typeof playerSlug==="string"&&/^[a-z0-9-]{1,100}$/i.test(playerSlug)){
     return '<td><button type="button" class="player-profile-button" data-player-profile aria-expanded="false" data-player-slug="'+esc(playerSlug)+'">'+esc(asText(row[key]||row.player_name||playerSlug))+'</button><div class="player-profile-panel" data-player-profile-panel hidden></div></td>';
    }
    return '<td>'+esc(asText(row[key]))+'</td>';
   }).join("")+'</tr>').join("")+'</tbody></table></div>';
 }).join("");
 bindPlayerProfileButtons(target);
}

async function loadTeamFixtures(){const requestId=++teamSearchRequest,query=$("team-query").value.trim(),target=$("team-search-results");if(!query){target.textContent="Enter a team name first.";return;}target.textContent="Searching teams…";try{const data=await getJson("/api/v1/search/",{sport,q:query,limit:"10"});if(requestId!==teamSearchRequest)return;const items=collectSearchTeams(data);if(!items.length){target.textContent="No team matches found. Try another spelling.";return;}target.innerHTML=items.slice(0,10).map(item=>'<button type="button" data-team-slug="'+esc(item.slug)+'" data-team-name="'+esc(item.name)+'">'+esc(item.name)+'</button>').join("");}catch(error){if(requestId===teamSearchRequest)target.textContent="Team search unavailable: "+error.message;}}
function collectSearchTeams(data){const seen=new Set();return collectSearchRows(data).filter(item=>{const slug=item.team_slug||item.slug;if(!slug||seen.has(slug)||item.player_slug)return false;seen.add(slug);return true;}).map(item=>({slug:item.team_slug||item.slug,name:item.team_name||item.name||item.title||item.team_slug||item.slug}));}
function collectSearchRows(value,depth=0,out=[]){if(depth>7||!value||typeof value!=="object")return out;if(Array.isArray(value)){for(const item of value)collectSearchRows(item,depth+1,out);}else{if(value.slug||value.team_slug)out.push(value);for(const child of Object.values(value))if(child&&typeof child==="object")collectSearchRows(child,depth+1,out);}return out;}
function renderTeamSchedule(data,target){const rowsRaw=data.matches||data.fixtures||data.events||(data.data&&(data.data.matches||data.data.fixtures||data.data.events));if(!Array.isArray(rowsRaw)){renderTables(data,target,"No recent or upcoming team fixtures were returned.");return;}const rows=rowsRaw.filter(row=>row&&typeof row==="object"&&!Array.isArray(row));const team=data.team&&typeof data.team==="object"?data.team:{},squad=Array.isArray(data.squad)?data.squad.filter(player=>player&&typeof player==="object"&&!Array.isArray(player)):[];const upcomingCount=rows.filter(row=>/upcoming|scheduled|not started|fixture/.test(String(row.status||row.status_text||"").toLowerCase())).length;const completedCount=rows.filter(row=>/finished|complete|completed|full time|ft/.test(String(row.status||row.status_text||"").toLowerCase())).length;let teamLogo="";if(typeof team.logo==="string"){try{const logoUrl=new URL(team.logo);if(logoUrl.protocol==="https:")teamLogo='<img class="team-profile-logo" src="'+esc(logoUrl.href)+'" alt="" loading="lazy" decoding="async">';}catch{}}const teamHeader=team.name?'<section class="team-profile-summary"><div class="team-profile-identity">'+teamLogo+'<div><h3>'+esc(team.name)+'</h3><p>'+esc(team.country||"")+'</p></div></div><div class="team-profile-metrics"><div><strong>'+rows.length+'</strong><span>Fixtures loaded</span></div><div><strong>'+upcomingCount+'</strong><span>Upcoming</span></div><div><strong>'+completedCount+'</strong><span>Completed</span></div><div><strong>'+squad.length+'</strong><span>Squad players</span></div></div></section>':"";const squadTable=squad.length?'<section class="team-squad"><h3>Squad ('+squad.length+')</h3><div class="data-table-wrap"><table><thead><tr><th>Player</th><th>Position</th><th>Country</th><th>Age</th><th>Height</th></tr></thead><tbody>'+squad.slice(0,100).map(player=>{const playerSlug=player.player_slug||player.slug;const name=esc(player.name||"—");const playerCell=typeof playerSlug==="string"&&/^[a-z0-9-]{1,100}$/i.test(playerSlug)?'<button type="button" class="player-profile-button" data-player-profile aria-expanded="false" data-player-slug="'+esc(playerSlug)+'" aria-expanded="false">'+name+'</button><div class="player-profile-panel" data-player-profile-panel hidden></div>':name;return '<tr><td>'+playerCell+'</td><td>'+esc(player.position||player.position_code||"—")+'</td><td>'+esc(player.country||"—")+'</td><td>'+esc(player.age??"—")+'</td><td>'+esc(player.height_cm?player.height_cm+" cm":"—")+'</td></tr>';}).join("")+'</tbody></table></div></section>':"";target.innerHTML=teamHeader+squadTable+'<div data-team-schedule-rows></div>';bindPlayerProfileButtons(target);const scheduleTarget=target.querySelector("[data-team-schedule-rows]");const competitionFilter=$("team-competition-filter"),statusFilter=$("team-status-filter");const competitions=[...new Set(rows.map(row=>row.competition||row.league).filter(Boolean))].sort((a,b)=>String(a).localeCompare(String(b)));competitionFilter.innerHTML='<option value="">All competitions</option>'+competitions.map(name=>'<option value="'+esc(name)+'">'+esc(name)+'</option>').join("");const statuses=[...new Set(rows.map(row=>String(row.status||row.status_text||"").toLowerCase()).filter(Boolean))].sort();statusFilter.innerHTML='<option value="">All statuses</option>'+statuses.map(status=>'<option value="'+esc(status)+'">'+esc(status.charAt(0).toUpperCase()+status.slice(1))+'</option>').join("");competitionFilter.disabled=false;statusFilter.disabled=false;const render=()=>{const competition=competitionFilter.value,status=statusFilter.value;const filtered=rows.filter(row=>(!competition||(row.competition||row.league)===competition)&&(!status||String(row.status||row.status_text||"").toLowerCase()===status));renderTeamScheduleRows(filtered,scheduleTarget);};competitionFilter.onchange=render;statusFilter.onchange=render;render();}
function renderTeamScheduleRows(rows,target){rows=Array.isArray(rows)?rows.filter(row=>row&&typeof row==="object"&&!Array.isArray(row)):[];if(!rows.length){target.innerHTML='<p class="state-panel">No team fixtures match these filters.</p>';return;}const now=Date.now();const ordered=[...rows].sort((a,b)=>{const getTime=row=>Date.parse(row.date||row.time||row.start_time||row.kickoff||"");const at=getTime(a),bt=getTime(b);const aFuture=Number.isFinite(at)&&at>=now,bFuture=Number.isFinite(bt)&&bt>=now;if(aFuture!==bFuture)return aFuture?-1:1;if(Number.isFinite(at)&&Number.isFinite(bt))return aFuture?at-bt:bt-at;return 0;});const upcoming=ordered.filter(row=>/upcoming|scheduled|not started|fixture/.test(String(row.status||row.status_text||"").toLowerCase())).length;const completed=ordered.filter(row=>/finished|complete|completed|full time|ft/.test(String(row.status||row.status_text||"").toLowerCase())).length;const next=ordered.find(row=>{const time=Date.parse(row.date||row.time||row.start_time||row.kickoff||"");return Number.isFinite(time)&&time>=now;});const summary=upcoming+" upcoming · "+completed+" completed"+(next?" · Next: "+dateLabel(next.date||next.time||next.start_time||next.kickoff):"");target.innerHTML='<p class="sports-note" aria-live="polite">'+esc(summary)+'</p><div class="data-table-wrap"><table><thead><tr><th>Date (UTC)</th><th>Match</th><th>Score</th><th>Competition</th><th>Status</th><th>Details</th></tr></thead><tbody>'+ordered.slice(0,50).map(row=>{const home=row.home||row.home_team?.name||row.homeTeam||"Home",away=row.away||row.away_team?.name||row.awayTeam||"Away";const reference=matchReferenceFromUrl(row.url);const id=row.id||row.match_id||reference.id||"",slug=row.slug||row.match_slug||reference.slug||"";const homeScore=scoreText(row.home_score??row.homeScore??row.score?.home),awayScore=scoreText(row.away_score??row.awayScore??row.score?.away);const score=homeScore||awayScore?homeScore+" – "+awayScore:"—";const button=(id||slug)?'<button type="button" class="team-match-detail-button" data-team-match-detail data-match-id="'+esc(id)+'" data-match-slug="'+esc(slug)+'" aria-expanded="false">Match details</button>':"—";return '<tr><td>'+esc(dateLabel(row.date||row.time||row.start_time||row.kickoff||""))+'</td><td><strong>'+esc(home)+'</strong> vs <strong>'+esc(away)+'</strong></td><td>'+esc(score)+'</td><td>'+esc(row.competition||row.league||"")+'</td><td>'+esc(row.status||row.status_text||"")+'</td><td>'+button+'</td></tr><tr class="team-detail-row"><td colspan="6"><div class="team-match-detail" hidden></div></td></tr>';}).join("")+'</tbody></table></div>';target.querySelectorAll("[data-team-match-detail]").forEach(button=>button.addEventListener("click",async()=>{const row=button.closest("tr"),panel=row.nextElementSibling?.querySelector(".team-match-detail");if(!panel)return;if(!panel.hidden){panel.hidden=true;button.setAttribute("aria-expanded","false");button.textContent="Match details";return;}panel.hidden=false;if(panel.dataset.loaded==="true"){button.setAttribute("aria-expanded","true");button.textContent="Hide details";return;}button.disabled=true;button.textContent="Loading details…";panel.innerHTML='<p class="state-panel">Loading match details…</p>';try{const params={sport};if(button.dataset.matchId)params.id=button.dataset.matchId;else params.slug=button.dataset.matchSlug;const detail=await getJson("/api/widget/match/",params);renderMatchDetails(detail,panel);panel.dataset.loaded="true";button.setAttribute("aria-expanded","true");button.textContent="Hide details";}catch(error){panel.innerHTML='<p class="state-panel">Match details unavailable: '+esc(error.message)+'</p>';button.textContent="Retry details";}finally{button.disabled=false;}}));}
async function loadFixtures(){const requestId=++fixturesRequest,date=$("match-date").value,target=$("fixture-results");if(!/^\d{4}-\d{2}-\d{2}$/.test(date)){target.textContent="Choose a valid date.";return;}target.innerHTML='<p class="state-panel">Loading fixtures…</p>';try{const data=await getJson("/api/v1/fixtures/",{sport,date,competition:slug,limit:"50"});if(requestId!==fixturesRequest)return;renderFixtures(data,target);$("fixture-updated").textContent="Loaded "+date+" (UTC)";}catch(error){if(requestId===fixturesRequest)target.innerHTML='<p class="state-panel">Fixtures could not be loaded: '+esc(error.message)+'</p>';}}
async function loadStats(path,targetId,empty){const requestId=(statsRequests[targetId]||0)+1;statsRequests[targetId]=requestId;const target=$(targetId);target.innerHTML='<p class="state-panel">Loading…</p>';try{const data=await getJson(path,{sport,slug,limit:"30"});if(requestId!==statsRequests[targetId])return;renderTables(data,target,empty);}catch(error){if(requestId===statsRequests[targetId])target.innerHTML='<p class="state-panel">This data is currently unavailable: '+esc(error.message)+'</p>';}}
$("match-date").value=new Date().toISOString().slice(0,10);
$("match-date").addEventListener("change",()=>fixturesRequest++);
$("load-fixtures").addEventListener("click",loadFixtures);
$("team-query").addEventListener("input",()=>{teamSearchRequest++;$("team-search-results").textContent="";});
$("search-team").addEventListener("click",loadTeamFixtures);
$("team-search-results").addEventListener("click",event=>{const button=event.target.closest("[data-team-slug]");if(!button)return;teamLoadRequest++;teamDateRequest++;$("team-slug").value=button.dataset.teamSlug;$("team-results").innerHTML='<p class="state-panel">Selected '+esc(button.dataset.teamName)+'. Load this team’s fixtures.</p>';});
$("load-team").addEventListener("click",async()=>{const requestId=++teamLoadRequest,selected=$("team-slug").value.trim(),target=$("team-results");if(!/^[a-z0-9-]{1,100}$/i.test(selected)){target.textContent="Choose a team from the search results.";return;}target.innerHTML='<p class="state-panel">Loading team fixtures…</p>';try{const data=await getJson("/api/widget/team/",{sport,slug:selected,limit:"10"});if(requestId!==teamLoadRequest)return;renderTeamSchedule(data,target);}catch(error){if(requestId===teamLoadRequest)target.innerHTML='<p class="state-panel">Team fixtures unavailable: '+esc(error.message)+'</p>';}});
$("team-fixture-date").value=new Date().toISOString().slice(0,10);
$("team-fixture-date").addEventListener("change",()=>teamDateRequest++);
$("team-fixture-status").addEventListener("change",()=>teamDateRequest++);
$("find-team-date").addEventListener("click",async()=>{const requestId=++teamDateRequest,selected=$("team-slug").value.trim(),date=$("team-fixture-date").value,status=$("team-fixture-status").value,target=$("team-day-results");if(!/^[a-z0-9-]{1,100}$/i.test(selected)){target.textContent="Choose a team from the search results first.";return;}if(!/^\d{4}-\d{2}-\d{2}$/.test(date)){target.textContent="Choose a valid match date.";return;}target.innerHTML='<p class="state-panel">Loading team fixtures for '+esc(date)+'…</p>';try{const params={sport,date,team:selected,limit:"50"};if(status)params.status=status;const data=await getJson("/api/v1/fixtures/",params);if(requestId!==teamDateRequest)return;renderFixtures(data,target);if(!getFixtures(data).length)target.insertAdjacentHTML("afterbegin",'<p class="sports-note">No '+esc(status||"")+' fixtures were returned for this team on '+esc(date)+' (UTC).</p>');}catch(error){if(requestId===teamDateRequest)target.innerHTML='<p class="state-panel">Date-specific team fixtures unavailable: '+esc(error.message)+'</p>';}});
$("sample-date").addEventListener("click",()=>{$("match-date").value=sampleDate;loadFixtures();});
loadFixtures();
if(d.hasStandings==="true")loadStats("/api/widget/standings/","standings-results","No standings were returned for this competition.");
if(d.hasScorers==="true")loadStats("/api/widget/topscorers/","scorers-results","No scorer rankings were returned for this competition.");
if(d.hasBracket==="true")loadStats("/api/widget/bracket/","bracket-results","No knockout bracket was returned for this competition.");
})();