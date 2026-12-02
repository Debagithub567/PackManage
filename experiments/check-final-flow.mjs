import assert from "node:assert/strict";
import { chromium } from "playwright";
import { jsPDF } from "jspdf";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { createCanvas } from "@napi-rs/canvas";
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";

const live = process.argv.includes("--live");
const output = path.resolve("artifacts/final-flow");
await mkdir(output, { recursive: true });
const pdf = new jsPDF({ unit: "pt", format: [600, 800] });
pdf.setFillColor(248,245,236); pdf.rect(0,0,600,800,"F");
pdf.setFontSize(38); pdf.text("ORCHARD",60,90);
pdf.setFontSize(30); pdf.text("Peach oat snack",60,155);
pdf.setFontSize(20); pdf.text("Made with honey",60,210);
pdf.text("Natural Plant-Based",60,260);
pdf.setFillColor(245,160,80); pdf.circle(300,375,75,"F");
pdf.setFontSize(17); pdf.text("Ingredients: oats, peach, honey, oil.",60,510);
pdf.text("Nutrition per 100 g: energy 400 kcal",60,560);
pdf.setFontSize(30); pdf.text("NET WT 380 g",60,680);
pdf.setFontSize(10); pdf.text("SYNTHETIC ACCEPTANCE ARTWORK",60,760);
const file = path.join(output,"orchard.pdf"); await writeFile(file,Buffer.from(pdf.output("arraybuffer")));
const email = 'Increase the net weight from 380 g to 500 g.\nReplace the product name "Peach oat snack" with "Orchard oat snack".\nRemove the "Made with honey" callout.\nRemove the "Natural Plant-Based" claim.\nThese are label changes only: keep the recipe, ingredients, nutrition and ORCHARD logo unchanged.';
const base = { elementType:"text",kind:"direct",operation:"replace",currentValue:"380 g",newValue:"500 g",instruction:"Change the net weight from 380 g to 500 g.",reason:"Product team request",evidence:"380 g",sources:[{type:"email",referenceId:"L1",quote:"Increase the net weight from 380 g to 500 g."}],clarificationIds:[],status:"pending",reviewNote:"" };
const location = (box, description="Front lower-left net weight declaration.") => ({pageNumber:1,boundingBox:box,description,status:"unverified"});
const ordinary = {productName:"ORCHARD",revisions:[
 {...base,id:"R1",element:"Net weight",location:location([805,90,855,420])},
 {...base,id:"R2",element:"Product name",currentValue:"Peach oat snack",newValue:"Orchard oat snack",instruction:"Change Peach oat snack to Orchard oat snack.",location:location([155,90,205,520],"Front product name below ORCHARD.")},
 {...base,id:"R3",element:"Honey callout",operation:"remove",currentValue:"Made with honey",newValue:null,instruction:"Remove the Made with honey callout.",location:location([230,90,275,450],"Front honey callout.")}
],clarifications:[],conflicts:[],protectedElements:[{id:"P1",element:"ORCHARD logo",reason:"Keep the ORCHARD wordmark unchanged.",location:location([55,90,125,520],"Top brand wordmark."),status:"pending"}],dependencies:[],warnings:[]};
const edge = structuredClone(ordinary);
edge.revisions = [edge.revisions[0],{...base,id:"MISSING",element:"6 plant-based foods",operation:"remove",newValue:null,currentValue:null,instruction:"Remove the requested 6 plant-based foods claim once its identity is confirmed.",location:{pageNumber:null,boundingBox:null,description:"Not located",status:"unverified"},clarificationIds:["Q-only"]},
 {...base,id:"NUTRITION",element:"Nutrition value",currentValue:"Energy per 100 g: 400 kcal",newValue:null,instruction:"Replace the energy declaration with the supplied approved value.",location:location([665,90,710,650],"Front nutrition declaration."),clarificationIds:["Q-shared"]},
 {...base,id:"TEXTUAL",element:"Second nutrition declaration",currentValue:null,newValue:null,instruction:"Update the second nutrition declaration with the approved energy value.",location:{pageNumber:null,boundingBox:null,description:"Not located",status:"unverified"},clarificationIds:["Q-shared"]}];
edge.clarifications=[{id:"Q-only",question:"Where is the requested 6 plant-based foods claim?",reason:"Natural Plant-Based is different",revisionIds:["MISSING"],targets:[],blocking:true,answer:"",status:"unanswered",resolution:"open"},
{id:"Q-shared",question:"What is the approved replacement energy value for both declarations?",reason:"New value missing",revisionIds:["NUTRITION","TEXTUAL"],targets:[{revisionId:"NUTRITION",field:"newValue"},{revisionId:"TEXTUAL",field:"newValue"}],blocking:true,answer:"",status:"unanswered",resolution:"open"}];
edge.conflicts=[{id:"C-only",description:"The requested claim is not the Natural Plant-Based wording in the artwork.",revisionIds:["MISSING"],blocking:true,resolutionNote:""},
{id:"C-shared",description:"Confirm the product team's intended energy value for the retained nutrition declarations.",revisionIds:["NUTRITION","TEXTUAL"],blocking:true,resolutionNote:""}];
const cache=path.join(homedir(),"Library/Caches/ms-playwright");
const folders=(await readdir(cache)).filter(n=>/^chromium_headless_shell-\d+$/.test(n)).sort((a,b)=>Number(b.split("-").at(-1))-Number(a.split("-").at(-1)));
const browser=await chromium.launch({executablePath:process.env.S1_CHROMIUM_PATH||path.join(cache,folders[0],"chrome-headless-shell-mac-arm64/chrome-headless-shell"),headless:true});
const checks=[]; let page;
async function inspect(file, label) {
 const task=getDocument({data:new Uint8Array(await readFile(file))}); const doc=await task.promise; const pages=[];
 let renderedArtwork=false, renderedBrief=false;
 for(let i=1;i<=doc.numPages;i++) {
  const p=await doc.getPage(i); const items=(await p.getTextContent()).items; const text=items.map(i=>i.str).join(" "); pages.push(text);
  const art=text.includes("Original artwork — page"), brief=text.includes("Structured Revision Brief");
  if((art&&!renderedArtwork)||(brief&&!renderedBrief)) {
   const vp=p.getViewport({scale:1.3}); const canvas=createCanvas(Math.ceil(vp.width),Math.ceil(vp.height));
   await p.render({canvas,canvasContext:canvas.getContext("2d"),viewport:vp}).promise;
   await writeFile(path.join(output,`${label}-${art?"artwork":"brief"}.png`),canvas.toBuffer("image/png"));
   if(art) renderedArtwork=true; if(brief) renderedBrief=true;
  }
 }
 await task.destroy(); return pages.join("\n");
}
try {
 page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true}); page.setDefaultTimeout(15000);
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 let requests=0;page.on("request",r=>{if(r.url().endsWith("/api/analyze"))requests++;});
 async function create(analysis) {
  await page.unroute("**/api/analyze");
  if(analysis)await page.route("**/api/analyze",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({success:true,analysis,model:"explicit-test-fixture",elapsedMs:0})}));
  await page.goto(process.env.S1_BASE_URL||"http://127.0.0.1:3000");
  await page.getByRole("button",{name:"Start a revision",exact:true}).click();
  await page.getByLabel("Upload artwork",{exact:true}).setInputFiles(file);await page.getByAltText("Uploaded artwork preview").waitFor();
  await page.getByLabel("Change-request email",{exact:true}).fill(email);
  const response=page.waitForResponse(r=>r.url().endsWith("/api/analyze"),{timeout:100000});
  await page.getByRole("button",{name:"Analyze artwork",exact:true}).click();
  const result=await(await response).json();assert(result.success,result.error?.message);
  await page.getByRole("region",{name:"Active issue"}).waitFor();return result;
 }
 const active=()=>page.locator("[data-active-issue]");
 const approve=()=>page.getByRole("button",{name:"Approve",exact:true}).click();
 const del=()=>page.getByRole("button",{name:"Delete issue",exact:true}).click();
 const generate=()=>page.getByRole("button",{name:"Generate designer brief",exact:true});
 async function outputs(label,comment) {
  assert(await generate().isEnabled());await generate().click();
  await page.getByRole("heading",{name:"Annotated artwork — WHERE to change",exact:true}).waitFor();
  await page.getByRole("heading",{name:"Written designer brief — WHAT to change",exact:true}).waitFor();
  const texts={};
  for(const [type,name] of [["complete","Download complete revision package PDF"],["artwork","Download annotated artwork PDF"],["brief","Download written designer brief PDF"]]) {
   const waiting=page.waitForEvent("download");await page.getByRole("button",{name,exact:true}).click();const d=await waiting;
   const filename=path.join(output,`${label}-${type}.pdf`);await d.saveAs(filename);texts[type]=await inspect(filename,`${label}-${type}`);
  }
  assert.match(texts.artwork,/Original artwork/);assert(!texts.artwork.includes("Structured Revision Brief"));
  assert.match(texts.brief,/Structured Revision Brief/);assert(!texts.brief.includes("Original artwork — page"));
  assert(texts.complete.includes(comment));assert(texts.brief.includes(comment));
  assert(texts.brief.includes("Preserve all artwork elements not explicitly identified for modification in this brief."));
  await page.screenshot({path:path.join(output,`${label}-handoff.png`),fullPage:true});return texts;
 }
 const a=await create(live?null:ordinary);await writeFile(path.join(output,live?"live-analysis.json":"fixture-analysis.json"),JSON.stringify(a,null,2));
 assert(a.analysis.revisions.length>=3);assert.equal(await active().count(),1);assert.equal(await active().getAttribute("data-active-issue"),a.analysis.revisions[0].id);
 const boxes=a.analysis.revisions.filter(r=>r.location.pageNumber===1&&r.location.boundingBox);assert(boxes.length>=2);
 const stage=await page.locator(".viewer-stage").boundingBox();
 for(const r of boxes) {
  const marker=page.locator(`[data-revision-id="${r.id}"] circle`);const b=await marker.boundingBox();
  assert(b&&b.x>=stage.x&&b.y>=stage.y&&b.x+b.width<=stage.x+stage.width+1&&b.y+b.height<=stage.y+stage.height+1,"All page markers visible in Fit, including lower-page weight");
 }
 await page.locator(`[data-revision-id="${boxes[1].id}"] circle`).click();assert.equal(await active().getAttribute("data-active-issue"),boxes[1].id);
 await page.getByRole("button",{name:"Previous",exact:true}).click();
 // Return directly to canonical first issue using its annotation.
 await page.locator(`[data-revision-id="${a.analysis.revisions[0].id}"] circle`).click();
 const target=a.analysis.revisions[0],image=await page.locator(".stage-content img").boundingBox();
 const rect=await page.locator(`[data-revision-id="${target.id}"] [data-annotation-box]`).boundingBox();
 assert(Math.abs(rect.x+1.5-image.x-target.location.boundingBox[1]/1000*image.width)<2);
 await page.getByRole("button",{name:"Zoom in",exact:true}).click();await page.getByRole("button",{name:"Fit",exact:true}).click();
 assert((await page.getByRole("button",{name:"Approve",exact:true}).boundingBox()).y<900);
 await page.screenshot({path:path.join(output,"single-issue-review.png"),fullPage:true});
 let deletedId;
 for(let i=0;i<a.analysis.revisions.length;i++) {
  const id=await active().getAttribute("data-active-issue");assert.equal(id,a.analysis.revisions[i].id);
  assert.equal(await active().count(),1);
  if(i===2){deletedId=id;await del();assert.equal(await page.locator(`[data-revision-id="${id}"]`).count(),0);}
  else {if(i===1)await page.getByLabel("Manager comment",{exact:true}).fill("Keep the existing type size and spacing.");await approve();}
  if(i<a.analysis.revisions.length-1)assert.equal(await active().getAttribute("data-active-issue"),a.analysis.revisions[i+1].id,"Automatic advancement");
 }
 const textA=await outputs("ordinary","Keep the existing type size and spacing.");assert(!textA.brief.includes(deletedId));
 const waiting=page.waitForEvent("download");await page.getByRole("button",{name:"Download original artwork",exact:true}).click();const orig=await waiting;const originalPath=path.join(output,"unchanged-original.pdf");await orig.saveAs(originalPath);
 const hash=b=>createHash("sha256").update(b).digest("hex");assert.equal(hash(await readFile(file)),hash(await readFile(originalPath)));
 checks.push(`A: ${live?"real Gemini":"deterministic"} analysis, ${a.analysis.revisions.length} issues, visible markers, one active issue, optional comments, automatic advance, deletion, Generate clicked and all three PDFs parsed/rendered; original SHA-256 unchanged`);
 await create(edge);await approve();assert.equal(await active().getAttribute("data-active-issue"),"MISSING");
 assert.equal(await page.locator('[data-revision-id="MISSING"]').count(),0);await del();assert.equal(await active().getAttribute("data-active-issue"),"NUTRITION");
 await approve();await active().getByRole("alert").waitFor();assert(await generate().isDisabled());
 await page.getByLabel("Manager comment",{exact:true}).fill("yup i know");await approve();await active().getByRole("alert").filter({hasText:"specific replacement"}).waitFor();
 const answer="Energy per 100 g: 410 kcal. Product team confirms this value for both declarations.";
 await page.getByLabel("Manager comment",{exact:true}).fill(answer);await approve();assert.equal(await active().getAttribute("data-active-issue"),"TEXTUAL");
 await approve();await active().getByRole("alert").waitFor();assert(await generate().isDisabled());
 await page.getByLabel("Where on this page?",{exact:true}).fill("Lower-right nutrition declaration, immediately below the ingredients.");await approve();
 const textB=await outputs("edge",answer);assert(!textB.brief.includes("MISSING"));assert(textB.brief.includes("no visual box"));
 await page.getByRole("button",{name:"Return to review",exact:true}).click();await page.getByRole("button",{name:"Previous",exact:true}).click();
 await del();assert.equal(await page.locator('[data-revision-id="NUTRITION"]').count(),0);
 assert.deepEqual(errors,[]);assert.equal(requests,2);
 checks.push("B: exclusive deleted blockers cleared, shared requirements retained, insufficient answers blocked, conflict and answer resolved through Approve, unlocated issue remained textual-only, Generate clicked and all three PDFs inspected; reviewed decisions revisitable");
 await writeFile(path.join(output,"results.json"),JSON.stringify({checks,model:a.model,live,requests},null,2));console.log(checks.join("\n"));
} catch(error){if(page){console.error((await page.locator("body").innerText()).slice(0,3500));await page.screenshot({path:path.join(output,"failure.png"),fullPage:true});}throw error;} finally{await browser.close();}
