import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const server=http.createServer((req,res)=>{const pathname=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname);const file=path.resolve(root,"."+pathname);if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}fs.readFile(file,(e,d)=>{if(e){res.writeHead(404).end();return;}res.writeHead(200,{"content-type":path.extname(file)===".html"?"text/html":"application/octet-stream"});res.end(d);});});
await new Promise(resolve=>server.listen(4182,"127.0.0.1",resolve));
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];let apiCalls=0,detailCalls=0;
 page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/*",async route=>{
  const u=new URL(route.request().url());
  if(u.hostname==="sportscore.com"){
   apiCalls++;
   if(u.pathname.includes("/api/widget/match/")){
    detailCalls++;
    await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({match:{home:"India",away:"Australia",home_score:"200/5",away_score:"180/9",status:"finished",time:"2026-12-28T09:00:00Z",competition:"Test Series",venue:"Mumbai",result_text:"India won by 20 runs",home_innings:[{runs:200,wickets:5,overs:"20"}],away_innings:[{runs:180,wickets:9,overs:"20"}],incidents:[{time:18,type:"Wicket",player:"Batter X"}],lineups:{home_xi:[{number:1,name:"Player One",position:"Batter"}]}}})});return;
   }
   if(u.pathname==="/api/widget/topscorers/"){await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({topscorers:[{rank:1,player:"Erling Haaland",team:"Manchester City",goals:18,matches:20},{rank:2,player:"Mohamed Salah",team:"Liverpool",goals:16,matches:19}]})});return;}
   if(u.pathname==="/api/widget/leaders/"){await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({leaders:{points:[{rank:1,player:"Player A",team:"Team A",ppg:31.2}],rebounds:[{rank:1,player:"Player B",team:"Team B",rpg:12.4}]}})});return;}
   if(u.pathname==="/api/widget/team-leaders/"){await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({team_leaders:{points:[{rank:1,team:"Boston Celtics",ppg:120.5},{rank:2,team:"Denver Nuggets",ppg:118.2}],rebounds:[{rank:1,team:"Denver Nuggets",rpg:45.1}]}})});return;}
   if(u.pathname==="/api/widget/player/"){await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({player:{name:"Lionel Messi",team:"Inter Miami",nationality:"Argentina",position:"Forward",age:39,season_averages:{goals:12,assists:8}}})});return;}

   if(u.pathname==="/api/v1/search/"){const q=(u.searchParams.get("q")||"").toLowerCase();const item=q.includes("premier")?{name:"Indian Premier League",slug:"indian-premier-league",type:"competition"}:q.includes("chelsea")?{name:"Chelsea",slug:"chelsea",type:"team"}:q.includes("messi")?{name:"Lionel Messi",player_slug:"lionel-messi",type:"player"}:{name:"Arsenal",slug:"arsenal",type:"team"};await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({results:[item]})});return;}
   if(u.pathname==="/api/v1/fixtures/"){assert.equal(u.searchParams.get("date"),"2026-12-29");assert.equal(u.searchParams.get("competition"),"indian-premier-league");assert.equal(u.searchParams.get("status"),"live");await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({fixtures:[{id:"ipl1",competition:"Indian Premier League",home:"Mumbai Indians",away:"Chennai Super Kings",home_score:"165/4",away_score:"150/8",status:"live",time:"2026-12-29T12:00:00Z"}]})});return;}if(u.pathname==="/api/v1/h2h/"){await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({summary:{team1_wins:4,draws:2,team2_wins:3},meetings:[{date:"2026-12-01",home:"Arsenal",away:"Chelsea",score:"2-1",competition:"Premier League"},{date:"2026-10-01",home:"Chelsea",away:"Arsenal",score:"1-1",competition:"Premier League"}]})});return;}
   if(u.pathname==="/api/widget/bracket/"){await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({bracket:{rounds:[{name:"Semi-finals",number:1,nodes:[{slots:[{participant:{name:"Arsenal"},score:"2"},{participant:{name:"Chelsea"},score:"1"}],events:[{date:"2026-12-20",home_result:2,away_result:1}],winner:{name:"Arsenal"}}]},{name:"Final",number:2,nodes:[{slots:[{participant:{name:"Arsenal"}},{participant:{name:"TBD"}}]}]}]}})});return;}
   if(u.pathname==="/api/widget/team/"){await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({matches:[{date:"2026-12-30",home:"Arsenal",away:"Chelsea",status:"upcoming",competition:"Premier League"},{date:"2026-12-27",home:"Arsenal",away:"Liverpool",status:"finished",result:"2-1"}]})});return;}
   const sport=u.searchParams.get("sport");
   const matches=sport==="football"?[
    {id:"f1",competition:"Premier League",home:"Arsenal",away:"Chelsea",home_score:"2",away_score:"1",status:"live",time:"2026-12-29T12:00:00Z"},
    {id:"f2",league:"Premier League",home:{name:"Liverpool"},away:{name:"Everton"},status:"upcoming",status_text:"Scheduled",start_time:"2027-01-01T15:00:00Z"}
   ]:[
    {id:"c1",competition:"International",home:"India",away:"Australia",home_score:"150/3 (18.2)",away_score:"",status:"live",time:"2026-12-29T12:00:00Z"},
    {id:"c2",competition:"Domestic",home:"Team A",away:"Team B",status:"upcoming",status_text:"Scheduled",time:"2027-01-01T15:00:00Z"},
    {id:"c3",competition:"Test Series",home:"India",away:"Australia",home_score:"200",away_score:"180",status:"finished",result_text:"India won by 20 runs",time:"2026-12-28T09:00:00Z"},
    {id:"c4",competition:"Delayed Series",home:"Team C",away:"Team D",time:"2026-12-28T09:00:00Z"},
    {id:"c5",competition:"Knockout Cup",home:"Team E",away:"Team F",status:"Semi-final",time:"2026-12-28T09:00:00Z"}
   ];
   await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({matches})});return;
  }
  if(u.hostname==="127.0.0.1"||u.hostname==="localhost"){await route.continue();return;}
  await route.abort();
 });
 await page.goto("http://127.0.0.1:4182/sports-live-scores.html",{waitUntil:"domcontentloaded"});
 try{await page.locator(".match-card").first().waitFor({timeout:10000});
 const firstDetailButton=page.locator("#matches [data-match-detail]").first();
 const firstDetailId=await firstDetailButton.getAttribute("aria-controls");
 assert.ok(firstDetailId);assert.equal(await page.locator("#"+firstDetailId).count(),1,"each match detail button must control its unique panel");}catch(error){throw new Error("Initial match cards failed: "+error.message+"; pageErrors="+JSON.stringify(errors)+"; updated="+await page.locator("#updated").innerText()+"; matches="+await page.locator("#matches").innerText());}
 await page.locator('[data-match-detail]').first().click();
 await page.locator(".match-detail").first().getByText("India won by 20 runs").waitFor();
 assert.match(await page.locator(".match-detail").first().innerText(),/Mumbai/);
 assert.match(await page.locator(".match-detail").first().innerText(),/Batter X/);
 assert.match(await page.locator(".match-detail").first().innerText(),/Player One/);
 await page.locator('[data-match-detail]').first().click();
 assert.equal(await page.locator(".match-detail").first().isVisible(),false);
 assert.ok(detailCalls===1,"match detail endpoint should be fetched once and cached in the open card");
 assert.match(await page.locator("#matches").innerText(),/India/);
 assert.match(await page.locator("#matches").innerText(),/Australia/);
 assert.match(await page.locator("#matches").innerText(),/Dec 29/);
 assert.match(await page.locator("#matches").innerText(),/India won by 20 runs/);
 await page.locator('[data-filter="live"]').click();
 assert.equal(await page.locator(".match-card").count(),1);
 await page.locator('[data-filter="upcoming"]').click();
 assert.match(await page.locator("#matches").innerText(),/Team A/);
 await page.locator('[data-filter="completed"]').click();
 assert.equal(await page.locator(".match-card").count(),1,"only explicitly completed matches should appear as results");
 await page.locator('[data-filter="unknown"]').click();
 assert.equal(await page.locator(".match-card").count(),2,"past matches without explicit completion status must remain unknown");
 assert.match(await page.locator("#matches").innerText(),/Team C/);
 assert.match(await page.locator("#matches").innerText(),/Team E/);
 await page.locator('[data-sport="football"]').click();
 assert.equal(await page.locator("#fixture-competition-slug").inputValue(),"");
 assert.equal(await page.locator("#fixture-competition-query").inputValue(),"");
 assert.equal(await page.locator("#fixture-competition-results").innerText(),"");
 assert.match(await page.locator("#date-fixture-results").innerText(),/search for a competition in Football/i);
 await page.locator('[data-filter="all"]').click();
 await page.locator(".match-card").first().waitFor();
 assert.match(await page.locator("#matches").innerText(),/Arsenal/);
 await page.locator('[data-filter="live"]').click();
 assert.equal(await page.locator(".match-card").count(),1);
 await page.locator("#refresh").click();
 await page.locator("#leader-competition").selectOption("football|english-premier-league");
 await page.locator("#leader-stat").selectOption("goals");
 await page.locator("#load-leaders").click();
 try{await page.locator("#leader-results").getByText("Erling Haaland").first().waitFor({timeout:10000});}catch(error){throw new Error("Top scorers render failed: "+error.message+"; results="+await page.locator("#leader-results").innerText()+"; pageErrors="+JSON.stringify(errors));}
 assert.match(await page.locator("#leader-results").innerText(),/18/);
 await page.locator("#leader-competition").selectOption("basketball|national-basketball-association");
 assert.equal(await page.locator("#leader-stat").inputValue(),"leaders");
 await page.locator("#load-leaders").click();
 await page.locator("#leader-results").getByText("Player A").first().waitFor();
 assert.match(await page.locator("#leader-results").innerText(),/12.4/);
 await page.locator("#load-team-leaders").click();
 await page.locator("#team-leader-results").getByText("Boston Celtics").waitFor();
 assert.match(await page.locator("#team-leader-results").innerText(),/120.5/);
 await page.locator("#player-query").fill("Lionel Messi");
 await page.locator("#search-player").click();
 await page.locator("#player-search-results button").getByText("Lionel Messi").waitFor();
 await page.locator("#player-search-results button").click();
 assert.equal(await page.locator("#player-slug").inputValue(),"lionel-messi");
 await page.locator("#load-player").click();
 await page.locator("#player-profile-results").getByText("Inter Miami").waitFor();
 assert.match(await page.locator("#player-profile-results").innerText(),/Argentina/);
 assert.match(await page.locator("#player-profile-results").innerText(),/Assists/);
 for (const status of ["live","upcoming","finished","postponed","interrupted","abandoned","cancelled"]) assert.equal(await page.locator(`#fixture-status option[value="${status}"]`).count(),1,`missing fixture status ${status}`);
 await page.locator("#fixture-date").fill("2026-12-29");
 await page.locator("#fixture-status").selectOption("live");
 await page.locator("#fixture-competition-query").fill("Indian Premier League");
 await page.locator("#search-competition").click();
 await page.locator("#fixture-competition-results").getByText("Indian Premier League").waitFor();
 await page.locator("#fixture-competition-results button").click();
 assert.equal(await page.locator("#fixture-competition-slug").inputValue(),"indian-premier-league");
 await page.locator("#load-date-fixtures").click();
 await page.locator("#date-fixture-results").getByText("Mumbai Indians").waitFor();
 assert.match(await page.locator("#date-fixture-results").innerText(),/Chennai Super Kings/);
 await page.locator("#team-sport").selectOption("football");
 await page.locator("#team-query").fill("Arsenal");
 await page.locator("#search-team").click();
 await page.locator("#team-search-results").getByText("Arsenal").waitFor();
 await page.locator("#team-search-results button").click();
 assert.equal(await page.locator("#team-slug").inputValue(),"arsenal");
 await page.locator("#load-team").click();
 await page.locator("#team-results").getByText("Chelsea").first().waitFor();
 assert.match(await page.locator("#team-results").innerText(),/Liverpool/);
 await page.locator("#h2h-team1-query").fill("Arsenal");
 await page.locator("#h2h-search1").click();
 await page.locator("#h2h-search-results1 button").click();
 assert.equal(await page.locator("#h2h-team1-slug").inputValue(),"arsenal");
 await page.locator("#h2h-team2-query").fill("Chelsea");
 await page.locator("#h2h-search2").click();
 await page.locator("#h2h-search-results2 button").click();
 assert.equal(await page.locator("#h2h-team2-slug").inputValue(),"chelsea");
 await page.locator("#load-h2h").click();
 await page.locator("#h2h-results").getByText("Arsenal").first().waitFor();
 assert.match(await page.locator("#h2h-results").innerText(),/team1 wins/i);
 assert.match(await page.locator("#h2h-results").innerText(),/2-1/);
 await page.locator("#bracket-slug").fill("uefa-champions-league");
 await page.locator("#load-bracket").click();
 await page.locator("#bracket-results").getByText("Semi-finals").waitFor();
 assert.match(await page.locator("#bracket-results").innerText(),/Arsenal/);
 assert.match(await page.locator("#bracket-results").innerText(),/Final/);
 await page.locator("#standings-select").selectOption("basketball|national-basketball-association");
 assert.equal(await page.locator("#standings-frame").getAttribute("src"),"https://sportscore.com/embed/standings/basketball/national-basketball-association/");
 assert.equal(await page.locator("#standings-frame").getAttribute("title"),"NBA standings");
 await page.locator("#standings-select").selectOption("football|indian-super-league");
 assert.equal(await page.locator("#standings-frame").getAttribute("src"),"https://sportscore.com/embed/standings/football/indian-super-league/");
 assert.ok(apiCalls>=3);
 assert.equal(await page.locator('a[href="https://sportscore.com/"]').count(),1);
 const box=await page.locator("body").evaluate(el=>({scroll:el.scrollWidth,client:document.documentElement.clientWidth}));
 assert.ok(box.scroll<=box.client+1,"mobile page has horizontal overflow");
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({test:"sports live scores browser smoke",sportSwitch:true,liveUpcomingFilters:true,refresh:true,providerAttribution:true,matchDetails:true,standingsSwitch:true,dateCompetitionFixtures:true,mobileOverflow:false,pageErrors:0,apiCalls}));
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
