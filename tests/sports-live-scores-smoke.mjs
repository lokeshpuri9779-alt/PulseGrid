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
   const sport=u.searchParams.get("sport");
   const matches=sport==="football"?[
    {id:"f1",competition:"Premier League",home:"Arsenal",away:"Chelsea",home_score:"2",away_score:"1",status:"live",time:"2026-12-29T12:00:00Z"},
    {id:"f2",league:"Premier League",home:{name:"Liverpool"},away:{name:"Everton"},status:"upcoming",status_text:"Scheduled",start_time:"2027-01-01T15:00:00Z"}
   ]:[
    {id:"c1",competition:"International",home:"India",away:"Australia",home_score:"150/3 (18.2)",away_score:"",status:"live",time:"2026-12-29T12:00:00Z"},
    {id:"c2",competition:"Domestic",home:"Team A",away:"Team B",status:"upcoming",status_text:"Scheduled",time:"2027-01-01T15:00:00Z"},
    {id:"c3",competition:"Test Series",home:"India",away:"Australia",home_score:"200",away_score:"180",status:"finished",result_text:"India won by 20 runs",time:"2026-12-28T09:00:00Z"}
   ];
   await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({matches})});return;
  }
  if(u.hostname==="127.0.0.1"||u.hostname==="localhost"){await route.continue();return;}
  await route.abort();
 });
 await page.goto("http://127.0.0.1:4182/sports-live-scores.html",{waitUntil:"domcontentloaded"});
 await page.locator(".match-card").first().waitFor();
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
 await page.locator('[data-sport="football"]').click();
 await page.locator('[data-filter="all"]').click();
 await page.locator(".match-card").first().waitFor();
 assert.match(await page.locator("#matches").innerText(),/Arsenal/);
 await page.locator('[data-filter="live"]').click();
 assert.equal(await page.locator(".match-card").count(),1);
 await page.locator("#refresh").click();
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
 console.log(JSON.stringify({test:"sports live scores browser smoke",sportSwitch:true,liveUpcomingFilters:true,refresh:true,providerAttribution:true,matchDetails:true,standingsSwitch:true,mobileOverflow:false,pageErrors:0,apiCalls}));
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
