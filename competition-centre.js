(()=>{"use strict";
const root=document.documentElement,d=root.dataset;
const sport=d.sport,slug=d.competitionSlug,sampleDate=d.sampleDate;
const $=id=>document.getElementById(id);
const esc=value=>String(value??"").replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
const api="https://sportscore.com";
function asText(value){if(value===null||value===undefined)return "";if(typeof value==="object")return JSON.stringify(value);return String(value);}
function dateLabel(value){if(!value)return "";const date=new Date(value);return Number.isNaN(date.getTime())?String(value):date.toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short",timeZone:"UTC"})+" UTC";}
async function getJson(path,params){const url=new URL(path,api);for(const [key,value] of Object.entries({...params,src:"pulsegrid"}))url.searchParams.set(key,value);const response=await fetch(url,{headers:{accept:"application/json"},signal:AbortSignal.timeout(15000)});if(!response.ok)throw new Error("Provider returned HTTP "+response.status);const data=await response.json();if(!data||typeof data!=="object")throw new Error("Provider returned an unexpected response");if(data.success===false)throw new Error(data.error||data.message||"Provider reported an error");return data;}
function getFixtures(data){const value=data.fixtures||data.matches||data.events||(data.data&&(data.data.fixtures||data.data.matches));return Array.isArray(value)?value:[];}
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
  const competition=match.competition||match.league||"";
  const venue=match.venue||match.stadium||"";
  const urlReference=matchReferenceFromUrl(match.url);
  const matchId=match.id||match.match_id||urlReference.id||"";
  const matchSlug=match.slug||match.match_slug||urlReference.slug||"";
  const detailButton=(matchId||matchSlug)?'<button type="button" class="match-detail-button" data-match-detail data-match-id="'+esc(matchId)+'" data-match-slug="'+esc(matchSlug)+'">Match details</button>':"";
  return '<article class="fixture-card"><div class="fixture-meta"><span>'+esc(competition)+'</span><span>'+esc(status)+'</span></div><div class="fixture-teams"><strong>'+esc(home)+'</strong><span class="fixture-score">'+esc(homeScore||"—")+'</span></div><div class="fixture-teams"><strong>'+esc(away)+'</strong><span class="fixture-score">'+esc(awayScore||"—")+'</span></div><div class="fixture-meta"><span>'+esc(dateLabel(time))+'</span><span>'+esc(venue)+'</span></div>'+detailButton+'<div class="fixture-detail" data-detail-panel hidden></div></article>';
 }).join("");
 target.querySelectorAll("[data-match-detail]").forEach(button=>button.addEventListener("click",async()=>{
  const card=button.closest(".fixture-card"),panel=card.querySelector("[data-detail-panel]");
  if(!panel.hidden){panel.hidden=true;button.textContent="Match details";return;}
  panel.hidden=false;
  if(panel.dataset.loaded==="true"){button.textContent="Hide details";return;}
  button.disabled=true;button.textContent="Loading details…";panel.innerHTML='<p class="state-panel">Loading match details…</p>';
  try{
   const params={sport};
   if(button.dataset.matchId)params.id=button.dataset.matchId;else params.slug=button.dataset.matchSlug;
   const detail=await getJson("/api/widget/match/",params);
   renderMatchDetails(detail,panel);panel.dataset.loaded="true";button.textContent="Hide details";
  }catch(error){panel.innerHTML='<p class="state-panel">Match details are unavailable: '+esc(error.message)+'</p>';button.textContent="Retry details";}
  finally{button.disabled=false;}
 }));
}
function collectTables(node,path="data",out=[],depth=0){if(depth>7||node===null||node===undefined)return out;if(Array.isArray(node)){const rows=node.filter(item=>item&&typeof item==="object"&&!Array.isArray(item));if(rows.length&&rows.length===node.length){const keys=[...new Set(rows.flatMap(row=>Object.keys(row).filter(key=>row[key]===null||["string","number","boolean"].includes(typeof row[key]))))];if(keys.length>=2)out.push({path,rows,keys});}node.forEach((item,index)=>collectTables(item,path+" "+(index+1),out,depth+1));}else if(typeof node==="object"){for(const [key,value] of Object.entries(node))if(value&&typeof value==="object")collectTables(value,path+" "+key,out,depth+1);}return out;}
function renderMatchDetails(data,target){
 const groups=collectTables(data);
 if(groups.length){renderTables(data,target,"No additional match details were returned.");return;}
 const object=data.match||data.fixture||data;
 const fields=Object.entries(object).filter(([,value])=>value===null||["string","number","boolean"].includes(typeof value));
 if(!fields.length){target.innerHTML='<p class="state-panel">No additional match details were returned.</p>';return;}
 target.innerHTML='<dl class="match-detail-facts">'+fields.slice(0,24).map(([key,value])=>'<div><dt>'+esc(key.replace(/[_-]/g," "))+'</dt><dd>'+esc(asText(value))+'</dd></div>').join("")+'</dl>';
}
function renderTables(data,target,empty){const groups=collectTables(data).slice(0,8);if(!groups.length){target.innerHTML='<p class="state-panel">'+esc(empty)+'</p>';return;}target.innerHTML=groups.map(group=>{const columns=group.keys.slice(0,10);const heading=group.path.replace(/^data\s*/,"").replace(/\b\d+\b/g,"").replace(/[_-]/g," ").trim();return '<div class="data-table-wrap"><h3>'+esc(heading||"Competition data")+'</h3><table><thead><tr>'+columns.map(key=>'<th>'+esc(key.replace(/[_-]/g," "))+'</th>').join("")+'</tr></thead><tbody>'+group.rows.slice(0,50).map(row=>'<tr>'+columns.map(key=>'<td>'+esc(asText(row[key]))+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';}).join("");}

async function loadTeamFixtures(){const query=$("team-query").value.trim(),target=$("team-search-results");if(!query){target.textContent="Enter a team name first.";return;}target.textContent="Searching teams…";try{const data=await getJson("/api/v1/search/",{sport,q:query,limit:"10"});const items=collectSearchTeams(data);if(!items.length){target.textContent="No team matches found. Try another spelling.";return;}target.innerHTML=items.slice(0,10).map(item=>'<button type="button" data-team-slug="'+esc(item.slug)+'" data-team-name="'+esc(item.name)+'">'+esc(item.name)+'</button>').join("");}catch(error){target.textContent="Team search unavailable: "+error.message;}}
function collectSearchTeams(data){const seen=new Set();return collectSearchRows(data).filter(item=>{const slug=item.team_slug||item.slug;if(!slug||seen.has(slug)||item.player_slug)return false;seen.add(slug);return true;}).map(item=>({slug:item.team_slug||item.slug,name:item.team_name||item.name||item.title||item.team_slug||item.slug}));}
function collectSearchRows(value,depth=0,out=[]){if(depth>7||!value||typeof value!=="object")return out;if(Array.isArray(value)){for(const item of value)collectSearchRows(item,depth+1,out);}else{if(value.slug||value.team_slug)out.push(value);for(const child of Object.values(value))if(child&&typeof child==="object")collectSearchRows(child,depth+1,out);}return out;}
function renderTeamSchedule(data,target){const rows=data.matches||data.fixtures||data.events||(data.data&&(data.data.matches||data.data.fixtures||data.data.events));if(!Array.isArray(rows)){renderTables(data,target,"No recent or upcoming team fixtures were returned.");return;}const competitionFilter=$("team-competition-filter"),statusFilter=$("team-status-filter");const competitions=[...new Set(rows.map(row=>row.competition||row.league).filter(Boolean))].sort((a,b)=>String(a).localeCompare(String(b)));competitionFilter.innerHTML='<option value="">All competitions</option>'+competitions.map(name=>'<option value="'+esc(name)+'">'+esc(name)+'</option>').join("");const statuses=[...new Set(rows.map(row=>String(row.status||row.status_text||"").toLowerCase()).filter(Boolean))].sort();statusFilter.innerHTML='<option value="">All statuses</option>'+statuses.map(status=>'<option value="'+esc(status)+'">'+esc(status.charAt(0).toUpperCase()+status.slice(1))+'</option>').join("");competitionFilter.disabled=false;statusFilter.disabled=false;const render=()=>{const competition=competitionFilter.value,status=statusFilter.value;const filtered=rows.filter(row=>(!competition||(row.competition||row.league)===competition)&&(!status||String(row.status||row.status_text||"").toLowerCase()===status));renderTables({matches:filtered},target,"No team fixtures match these filters.");};competitionFilter.onchange=render;statusFilter.onchange=render;render();}
async function loadFixtures(){const date=$("match-date").value,target=$("fixture-results");if(!/^\d{4}-\d{2}-\d{2}$/.test(date)){target.textContent="Choose a valid date.";return;}target.innerHTML='<p class="state-panel">Loading fixtures…</p>';try{const data=await getJson("/api/v1/fixtures/",{sport,date,competition:slug,limit:"50"});renderFixtures(data,target);$("fixture-updated").textContent="Loaded "+date+" (UTC)";}catch(error){target.innerHTML='<p class="state-panel">Fixtures could not be loaded: '+esc(error.message)+'</p>';}}
async function loadStats(path,targetId,empty){const target=$(targetId);target.innerHTML='<p class="state-panel">Loading…</p>';try{const data=await getJson(path,{sport,slug,limit:"30"});renderTables(data,target,empty);}catch(error){target.innerHTML='<p class="state-panel">This data is currently unavailable: '+esc(error.message)+'</p>';}}
$("match-date").value=sampleDate||new Date().toISOString().slice(0,10);
$("load-fixtures").addEventListener("click",loadFixtures);
$("search-team").addEventListener("click",loadTeamFixtures);
$("team-search-results").addEventListener("click",event=>{const button=event.target.closest("[data-team-slug]");if(!button)return;$("team-slug").value=button.dataset.teamSlug;$("team-results").innerHTML='<p class="state-panel">Selected '+esc(button.dataset.teamName)+'. Load this team’s fixtures.</p>';});
$("load-team").addEventListener("click",async()=>{const selected=$("team-slug").value.trim(),target=$("team-results");if(!/^[a-z0-9-]{1,100}$/i.test(selected)){target.textContent="Choose a team from the search results.";return;}target.innerHTML='<p class="state-panel">Loading team fixtures…</p>';try{const data=await getJson("/api/widget/team/",{sport,slug:selected,limit:"10"});renderTeamSchedule(data,target);}catch(error){target.innerHTML='<p class="state-panel">Team fixtures unavailable: '+esc(error.message)+'</p>';}});
$("sample-date").addEventListener("click",()=>{$("match-date").value=sampleDate;loadFixtures();});
loadFixtures();
if(d.hasStandings==="true")loadStats("/api/widget/standings/","standings-results","No standings were returned for this competition.");
if(d.hasScorers==="true")loadStats("/api/widget/topscorers/","scorers-results","No scorer rankings were returned for this competition.");
if(d.hasBracket==="true")loadStats("/api/widget/bracket/","bracket-results","No knockout bracket was returned for this competition.");
})();