import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml"};
const server=http.createServer((req,res)=>{const pathname=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname);const file=path.resolve(root,"."+pathname);if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}fs.readFile(file,(error,data)=>{if(error){res.writeHead(404).end();return;}res.writeHead(200,{"content-type":mime[path.extname(file)]||"application/octet-stream"});res.end(data);});});
await new Promise(resolve=>server.listen(4183,"127.0.0.1",resolve));
const browser=await chromium.launch({headless:true});
try{
 const pages=[
  {file:"ipl-live-scores.html",slug:"indian-premier-league",sport:"cricket",sample:"2026-05-31",stats:false},
  {file:"fifa-world-cup-live-scores.html",slug:"fifa-world-cup",sport:"football",sample:"2026-07-19",stats:true,bracket:true},
  {file:"indian-super-league-live-scores.html",slug:"indian-super-league",sport:"football",sample:"2026-12-22",stats:true}
 ];
 for(const item of pages){
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[],calls=[];
  await page.clock.install({time:"2026-12-30T08:00:00Z"});
  page.on("pageerror",error=>errors.push(error.message));
  await page.route("**/*",async route=>{
   const url=new URL(route.request().url());
   if(url.hostname!=="sportscore.com"){await route.continue();return;}
   if(!url.pathname.startsWith("/api/")){await route.fulfill({status:200,contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"></svg>'});return;}
   calls.push(url);
   if(url.pathname==="/api/v1/fixtures/"&&url.searchParams.has("team")){
    assert.equal(url.searchParams.get("sport"),item.sport);
    assert.equal(url.searchParams.get("team"),item.slug==="indian-premier-league"?"mumbai-indians":item.slug==="indian-super-league"?"mohun-bagan-super-giant":"argentina");
    assert.equal(url.searchParams.get("date"),"2026-12-30");
    assert.equal(url.searchParams.get("status"),"upcoming");
    const fixture={home:"Selected Team",away:"Upcoming Opponent",status:"upcoming",competition:item.slug,time:"2026-12-30T12:00:00Z"};
    fixture.url=item.sport==="cricket"?"/cricket/match/team-upcoming-sample/":"/football/match/team-upcoming-sample/123456789012345/";
    await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({fixtures:[fixture]})});return;
   }
   if(url.pathname==="/api/v1/fixtures/"){
    assert.equal(url.searchParams.get("sport"),item.sport);
    assert.equal(url.searchParams.get("competition"),item.slug);
    const fixture={competition:item.slug,home:"Sample Home",away:"Sample Away",home_score:"2",away_score:"1",status:"finished",time:item.sample+"T12:00:00Z",venue:"<img src=x onerror=window.__pulseGridXss=1>"};
    if(item.slug==="indian-premier-league")fixture.url="/cricket/match/sample-ipl-match/";
    else if(item.slug==="fifa-world-cup")fixture.url="/football/match/spain-vs-argentina/965mkyhko89wr1g/";
    else fixture.id="sample-match";
    const unrelated={home:"Wrong League Home",away:"Wrong League Away",competition:"Unrelated Competition",status:"finished",time:item.sample+"T13:00:00Z"};await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({fixtures:[],matches:[fixture,unrelated,{}]})});return;
   }
   if(url.pathname==="/api/widget/match/"){
    assert.equal(url.searchParams.get("sport"),item.sport);
    if(url.searchParams.get("slug")==="sample-team-match"||url.searchParams.get("id")==="123456789012345"){
     if(item.sport==="cricket")assert.equal(url.searchParams.get("slug"),"sample-team-match");
     else assert.equal(url.searchParams.get("id"),"123456789012345");
     await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({match:{home:"Selected Team",away:"Opponent",venue:"Team Sample Venue",incidents:[{minute:33,type:"Goal",player:"Team Player"}]}})});return;
    }
    if(item.slug==="indian-premier-league")assert.equal(url.searchParams.get("slug"),"sample-ipl-match");
    else if(item.slug==="fifa-world-cup")assert.equal(url.searchParams.get("id"),"965mkyhko89wr1g");
    else assert.equal(url.searchParams.get("id"),"sample-match");
    await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({match:{home:"Sample Home",away:"Sample Away",venue:"Sample Stadium",referee:"<img src=x onerror=window.__pulseGridXss=1>",result_text:"Sample result"}})});return;
   }
   if(url.pathname==="/api/v1/search/"){
    const name=item.slug==="indian-premier-league"?"Mumbai Indians":item.slug==="indian-super-league"?"Mohun Bagan Super Giant":"Argentina";
    const slug=item.slug==="indian-premier-league"?"mumbai-indians":item.slug==="indian-super-league"?"mohun-bagan-super-giant":"argentina";
    await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({results:[{name,slug,type:"team"}]})});return;
   }
   if(url.pathname==="/api/widget/team/"){
    assert.equal(url.searchParams.get("sport"),item.sport);
    assert.ok(["mumbai-indians","mohun-bagan-super-giant","argentina"].includes(url.searchParams.get("slug")));
    const firstUrl=item.sport==="cricket"?"/cricket/match/sample-team-match/":"/football/match/home-vs-away/123456789012345/";
    await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({team:{name:item.slug==="indian-premier-league"?"Mumbai Indians":item.slug==="indian-super-league"?"Mohun Bagan Super Giant":"Argentina",country:"Sample Country",logo:"https://sportscore.com/assets/sample-team.png"},squad:item.sport==="football"?[{name:"Squad Player One",position:"Forward",country:"Country A",age:25,height_cm:180,slug:"squad-player-one"},{name:"Squad Player Two",position:"Goalkeeper",country:"Country B",age:29,height_cm:190,slug:"squad-player-two"}]:[],matches:[{date:"2026-12-30T12:00:00Z",home:"Selected Team",away:"Opponent",status:"finished",competition:item.slug,url:firstUrl},{date:"2027-01-02",home:"Selected Team",away:"Second Opponent",status:"upcoming",competition:"Other Competition",url:"/football/match/home-vs-second-opponent/987654321098765/"}]})});return;
   }
   if(url.pathname==="/api/widget/standings/"){
    await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({tables:[{name:"Group A",rows:[{position:1,team:"Team A",points:9},{position:2,team:"Team B",points:6}]}]})});return;
   }
   if(url.pathname==="/api/widget/topscorers/"){
    await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({scorers:[{rank:1,player:"Player One",player_slug:"sample-player",team:"Team A",goals:6}]})});return;
   }
   if(url.pathname==="/api/widget/player/"){
    assert.equal(url.searchParams.get("sport"),"football");
    const playerSlug=url.searchParams.get("slug");
    assert.ok(["sample-player","squad-player-one","squad-player-two"].includes(playerSlug));
    const playerName=playerSlug==="sample-player"?"Player One":playerSlug==="squad-player-one"?"Squad Player One":"Squad Player Two";
    await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({sport:"football",player:{name:playerName,slug:playerSlug},stats:{team:"Team A",competition:"Sample Cup",matches:8,goals:6,assists:2,rating:7.8,minutes:720}})});return;
   }
   if(url.pathname==="/api/widget/bracket/"){
    await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({rounds:[{name:"Final",matches:[{home:"Team A",away:"Team B",score:"2-1"}]}]})});return;
   }
   await route.fulfill({status:404,contentType:"application/json",body:JSON.stringify({error:"unexpected endpoint"})});
  });
  await page.goto("http://127.0.0.1:4183/"+item.file);
  try{await page.locator("#fixture-results").getByText("Sample Home").waitFor({timeout:10000});}catch(error){throw new Error("Initial competition fixtures failed for "+item.file+": "+error.message+"; pageErrors="+JSON.stringify(errors)+"; fixtureStatus="+JSON.stringify(await page.locator("#fixture-updated").innerText())+"; fixtureResults="+JSON.stringify(await page.locator("#fixture-results").innerText())+"; interceptedApiCalls="+JSON.stringify(calls.map(url=>url.href)));}
  assert.equal(await page.locator("#fixture-results img").count(),0,item.file+" must render provider fixture fields as text");
  assert.equal(await page.locator("#fixture-results").getByText("Wrong League Home").count(),0,item.file+" must reject fixtures from a different competition");
  assert.equal(await page.evaluate(()=>window.__pulseGridXss),undefined,item.file+" must not execute provider HTML");
  assert.match(await page.locator("#fixture-results").innerText(),/<img src=x onerror=window\.__pulseGridXss=1>/);
  await page.locator("#find-team-date").click();
  assert.match(await page.locator("#team-day-results").innerText(),/select a team/i);
  assert.equal(calls.some(url=>url.pathname==="/api/v1/fixtures/"&&url.searchParams.has("team")),false,"date search without a selected team must not call the API");
  await page.locator("#team-query").fill("sample team");
  await page.locator("#search-team").click();
  await page.locator("#team-search-results button").first().waitFor();
  await page.locator("#team-search-results button").first().click();
  assert.ok(await page.locator("#team-slug").inputValue());
  await page.locator("#load-team").click();
  await page.locator("#team-results").getByText("Selected Team").first().waitFor();
  await page.locator("#team-query").fill("another team");
  assert.equal(await page.locator("#team-slug").inputValue(),"");
  assert.equal(await page.locator("#team-results").innerText(),"");
  assert.match(await page.locator("#team-day-results").innerText(),/select a team/i);
  await page.locator("#team-query").fill("sample team");
  await page.locator("#search-team").click();
  await page.locator("#team-search-results button").first().waitFor();
  await page.locator("#team-search-results button").first().click();
  await page.locator("#load-team").click();
  await page.locator("#team-results").getByText("Selected Team").first().waitFor();
  if(item.sport==="football"){
   await page.locator("#team-results").getByText("Squad (2)").waitFor();
   await page.locator("#team-results").getByText("Squad Player One").waitFor();
   await page.locator("#team-results .team-profile-summary h3").getByText(item.slug==="indian-super-league"?"Mohun Bagan Super Giant":"Argentina").waitFor();
   assert.equal(await page.locator("#team-results .team-profile-logo").getAttribute("src"),"https://sportscore.com/assets/sample-team.png");
   await page.locator("#team-results .team-profile-metrics").getByText("Fixtures loaded").waitFor();
   assert.equal(await page.locator("#team-results .team-profile-metrics>div").nth(0).locator("strong").textContent(),"2");
   await page.locator("#team-results .team-profile-metrics").getByText("Upcoming").waitFor();
   await page.locator("#team-results .team-profile-metrics").getByText("Completed").waitFor();
   await page.locator("#team-results").getByText("Forward").waitFor();
   await page.locator('#team-results [data-player-profile][data-player-slug="squad-player-one"]').click();
   await page.locator("#team-results").getByText("Sample Cup",{exact:true}).waitFor();
   assert.equal(await page.locator('#team-results [data-player-profile][data-player-slug="squad-player-one"]').getAttribute("aria-expanded"),"true");
   assert.equal(calls.some(url=>url.pathname==="/api/widget/player/"&&url.searchParams.get("slug")==="squad-player-one"),true);
  }else{
   assert.equal(await page.locator("#team-results").getByText(/^Squad \(/).count(),0);
  }
  await page.locator("#team-fixture-date").fill("2026-12-30");
  await page.locator("#team-fixture-status").selectOption("upcoming");
  await page.locator("#find-team-date").click();
  await page.locator("#team-day-results").getByText("Upcoming Opponent").waitFor();
  assert.match(await page.locator("#team-day-results").innerText(),/Upcoming Opponent/);
  assert.equal(await page.locator("#team-results [data-team-schedule-rows] tbody tr:not(.team-detail-row)").count(),2);
  assert.match(await page.locator("#team-results").innerText(),/1 upcoming · 1 completed/);
  assert.match(await page.locator("#team-results [data-team-schedule-rows] tbody tr").first().innerText(),/Dec 30, 2026/);
  await page.locator("#team-competition-filter").selectOption(item.slug);
  assert.equal(await page.locator("#team-results [data-team-schedule-rows] tbody tr:not(.team-detail-row)").count(),1);
  await page.locator("#team-status-filter").selectOption("upcoming");
  assert.equal(await page.locator("#team-results [data-team-schedule-rows] tbody tr:not(.team-detail-row)").count(),0);
  await page.locator("#team-competition-filter").selectOption("");
  assert.equal(await page.locator("#team-results [data-team-schedule-rows] tbody tr:not(.team-detail-row)").count(),1);
  assert.match(await page.locator("#team-results").innerText(),/Second Opponent/);
  await page.locator("#team-status-filter").selectOption("");
  await page.locator("#team-competition-filter").selectOption(item.slug);
  await page.locator("#team-results [data-team-match-detail]").click();
  await page.locator("#team-results").getByText("Team Sample Venue").waitFor();
  await page.locator("#team-results").getByText("Team Player").waitFor();
  assert.equal(await page.locator("#match-date").inputValue(),item.sample);
  assert.ok(calls.some(url=>url.pathname==="/api/v1/fixtures/"&&!url.searchParams.has("team")&&url.searchParams.get("date")===item.sample),item.file+" must load its configured sample date initially");
  assert.match(await page.locator("#fixture-results").innerText(),/Sample Away/);
  await page.locator("#fixture-results [data-match-detail]").click();
  await page.locator("#fixture-results").getByText("Sample Stadium").waitFor();
  assert.equal(await page.locator("#fixture-results img").count(),0,item.file+" must render provider match details as text");
  assert.equal(await page.evaluate(()=>window.__pulseGridXss),undefined,item.file+" must not execute HTML from match details");
  assert.equal(await page.locator("#fixture-results [data-match-detail]").innerText(),"Hide details");
  await page.locator("#sample-date").click();
  assert.equal(await page.locator("#match-date").inputValue(),item.sample);
  await page.locator("#fixture-results").getByText("Sample Home").waitFor();
  assert.equal(await page.locator(".provider-credit").innerText(),"Powered by SportScore");
  if(item.stats){
   await page.locator("#standings-results").getByText("Team A").waitFor();
   await page.locator("#scorers-results").getByText("Player One").waitFor();
   await page.locator("#scorers-results [data-player-profile]").click();
   await page.locator("#scorers-results").getByText("Sample Cup",{exact:true}).waitFor();
   await page.locator("#scorers-results").getByText("7.8").waitFor();
   assert.equal(await page.locator("#scorers-results [data-player-profile]").getAttribute("aria-expanded"),"true");
   assert.equal(calls.some(url=>url.pathname==="/api/widget/player/"&&url.searchParams.get("slug")==="sample-player"),true);
  }else{
   assert.equal(await page.locator("#standings-results").count(),0);
   assert.equal(calls.some(url=>url.pathname.includes("standings")),false);
  }
  if(item.bracket)await page.locator("#bracket-results").getByText("Team A").waitFor();
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth);
  assert.equal(overflow,false,item.file+" has horizontal overflow");
  assert.deepEqual(errors,[],item.file+" raised page errors");
  assert.ok(calls.every(url=>url.searchParams.get("src")==="pulsegrid"));
  await page.close();
 }
 console.log("Competition page smoke tests passed: IPL, FIFA World Cup and ISL; fixture params, team search, squad display, recent schedules, date/status-filtered fixtures, competition/status filters and expandable team match details, available stats, expandable scorer player profiles, attribution, no page errors and mobile layout.");
}finally{await browser.close();server.close();}
