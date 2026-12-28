/* Independent acceptance driver. Run on a disposable CI runner with playwright
   and Chromium installed, and HRM already served on http://127.0.0.1:8000.
   No source-code/implementation imports, no private user information. */
'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const base=(process.env.HRM_QA_URL||'http://127.0.0.1:8000').replace(/\/$/,'');
const out=path.resolve(process.env.HRM_QA_OUT||'hrm-qa-artifacts');
fs.mkdirSync(out,{recursive:true});
const checks=[],trace=[],failures=[],consoleProblems=[];
const normalize=s=>String(s||'').replace(/\s+/g,' ').trim();
const lower=s=>normalize(s).toLowerCase();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function pass(label,evidence){checks.push({label,result:'PASS',evidence});console.log('PASS',label);}
function fail(label,evidence){checks.push({label,result:'FAIL',evidence:String(evidence)});failures.push(label);console.error('FAIL',label,String(evidence));}
function check(label,condition,evidence){condition?pass(label,evidence):fail(label,evidence);}
function matchesAny(s,patterns){return patterns.some(p=>p.test(s));}
function containsText(s,text){
  const words=lower(text).replace(/[^a-z0-9 ]+/g,' ').split(/ +/).filter(Boolean);
  if(words.length<4)return false;
  const hay=lower(s).replace(/[^a-z0-9 ]+/g,' ');
  return hay.includes(words.join(' '))|| (words.length>=8 && hay.includes(words.slice(0,8).join(' ')));
}
async function loadGraph(){
  for(const route of ['/graph/graph.json','/public/graph/graph.json']){
    try{const r=await fetch(base+route);if(r.ok){const g=await r.json();if(Array.isArray(g.nodes)&&g.manifest?.contentHash)return g;}}catch{}
  }
  throw Error('Canonical graph not accessible via either published graph path');
}
async function snapshot(page,label){
  const result=await page.locator('#fast-output').innerText();
  const status=await page.locator('#fast-status').innerText();
  const fields=await page.locator('#fast-output [data-block], #fast-output[data-block]').evaluateAll(els=>els.map(e=>({
    name:e.getAttribute('data-block'),text:(e.innerText||'').trim(),role:e.getAttribute('role')
  })));
  const s={label,result:normalize(result),status:normalize(status),blocks:fields.map(x=>({...x,text:normalize(x.text)})),url:page.url()};
  trace.push(s);return s;
}
async function awaitOutput(page,previous){
  await page.locator('#fast-output').waitFor({state:'visible',timeout:20000});
  // Give the asynchronous renderer a bounded opportunity to settle. Require
  // nonempty output AND a changed result on meaningful new actions.
  for(let i=0;i<60;i++){
    const text=normalize(await page.locator('#fast-output').innerText());
    const status=normalize(await page.locator('#fast-status').innerText());
    if(text && (previous===undefined||text!==previous) && !/\b(loading|generating|processing|checking)\b/i.test(status)){
      await wait(100);
      const again=normalize(await page.locator('#fast-output').innerText());
      if(again===text)return;
    }
    await wait(250);
  }
  throw Error('Output did not settle/change in 15 seconds');
}
async function ask(page,query,previous){
  const input=page.locator('#fast form input');const button=page.locator('#fast form button[type=submit]');
  await input.fill(query);await button.click();
  await awaitOutput(page,previous);
  const s=await snapshot(page,query);
  check('structured named blocks: '+query,s.blocks.length>0&&s.blocks.every(b=>b.name&&b.text),s.blocks.map(b=>b.name));
  return s;
}
function checkCanonicalEvidence(s,graph,kind){
  const nodes=graph.nodes.filter(n=>n.type==='claim' && !graph.manifest.programmes?.feline?.recordIds?.includes(n.id));
  const text=s.blocks.map(b=>b.text).join(' ');
  const refs=nodes.filter(n=>text.includes(n.id)||containsText(text,n.statement||n.name||''));
  const sources=graph.nodes.filter(n=>n.type==='source' && (text.includes(n.id)||containsText(text,n.citation||n.title||n.name||'')));
  check(kind+' links to canonical evidence',refs.length>0||sources.length>0,{claims:refs.map(n=>n.id),sources:sources.map(n=>n.id)});
  return {refs,sources};
}
async function screenshot(page,filename){await page.screenshot({path:path.join(out,filename),fullPage:true});}
async function overflow(page,label){
  const result=await page.evaluate(()=>{
    const root=document.documentElement, w=window.innerWidth;
    return {viewport:w,document:root.scrollWidth,body:document.body.scrollWidth,overflow:root.scrollWidth>w+2,
      fast:document.querySelector('#fast')?.getBoundingClientRect().width,
      offenders:Array.from(document.querySelectorAll('#fast *')).filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>w+3;}).slice(0,10).map(e=>({tag:e.tagName,cls:String(e.className).slice(0,80),right:Math.round(e.getBoundingClientRect().right)}))};
  });
  check(label+' horizontal overflow',!result.overflow,result);
}
(async()=>{
  const graph=await loadGraph();
  const launch={headless:true,args:['--no-sandbox']};
  if(process.env.HRM_CHROMIUM)launch.executablePath=process.env.HRM_CHROMIUM;
  const browser=await chromium.launch(launch);
  const page=await browser.newPage({viewport:{width:1440,height:1024},deviceScaleFactor:1});
  page.on('pageerror',e=>{consoleProblems.push(e.message);});
  page.on('console',msg=>{if(msg.type()==='error')consoleProblems.push(msg.text());});
  try{
    await page.goto(base+'/',{waitUntil:'domcontentloaded'});
    await page.locator('#fast form input').waitFor({state:'visible',timeout:20000});
    check('main index exposes question UI',await page.locator('#fast form button[type=submit]').isVisible(),page.url());
    const brain=await ask(page,'What prevents us from reversing brain ageing?');
    check('brain query establishes brain / CNS context',/\b(brain|central neuron|cns)\b/i.test(brain.result),brain.blocks.map(b=>b.name));
    check('brain query identifies unknowns, not a promise of reversal',matchesAny(brain.result,[/\b(blocker|unresolved|gap|uncertain|ungraded|unknown|not yet|not a comprehensive)\b/i]),brain.result.slice(0,600));
    check('scientific review status explicit',matchesAny(brain.result,[/ai.proposed/i,/not.*validat/i,/unreviewed/i,/disputed/i,/human.reviewed/i]),brain.result.slice(0,600));
    await screenshot(page,'desktop-01-brain.png');await overflow(page,'desktop initial');
    
    const cmp=await ask(page,'Compare the evidence for each promising approach.',brain.result);
    check('compare is genuinely differentiated from brain overview',cmp.result!==brain.result && /compar|evidence/i.test(cmp.result),cmp.blocks.map(b=>b.name));
    const cmpRefs=checkCanonicalEvidence(cmp,graph,'comparison');
    check('comparison contains evidence distinction/caveat',matchesAny(cmp.result,[/\bmouse|rodent|animal|human\b/i,/\b(review|rung|partly.supported|limitation|unverified)\b/i]),cmp.result.slice(0,700));
    await screenshot(page,'desktop-02-compare.png');

    const humans=await ask(page,'Only show human studies. Exclude animal studies from the evidence.',cmp.result);
    check('human-study filter intentionally communicated',/\bhuman\b/i.test(humans.result)&&(/only|filter|exclud|no matching|no human|gap/i.test(humans.result)),humans.blocks.map(b=>b.name));
    check('human-only result changes compared with mixed evidence',humans.result!==cmp.result,humans.result.slice(0,800));
    // If the section contains record assertions, identify canonical animal study
    // assertions and ensure they are not presented in the eligible human records.
    // Mentioning an excluded animal model as a caveat is allowed.
    const animalClaims=graph.nodes.filter(n=>n.type==='claim'&&/\b(mouse|mice|rat|rodent|acomys|NCBITaxon:10090|NCBITaxon:10116)\b/i.test(String(n.context?.species||'')));
    const admitted=humans.blocks.filter(b=>!/exclud|warning|limit|caveat|scope|context|filter/i.test(b.name)).flatMap(b=>animalClaims.filter(n=>b.text.includes(n.id)||containsText(b.text,n.statement||'')).map(n=>n.id));
    check('human-only evidence does not promote animal claim assertions',admitted.length===0,admitted);
    const animalAgain=await ask(page,'Include animal evidence again and compare it with the human studies.',humans.result);
    check('animal evidence re-enabled distinctly',/\b(mouse|mice|rodent|animal|preclinical)\b/i.test(animalAgain.result)&&animalAgain.result!==humans.result,animalAgain.result.slice(0,900));
    const animalRestored=animalClaims.filter(n=>containsText(animalAgain.result,n.statement||'')||animalAgain.result.includes(n.id));
    check('canonical animal evidence restored',animalRestored.length>0,animalRestored.map(n=>n.id));

    check('restored mixed comparison matches original comparison',animalAgain.result===cmp.result,animalAgain.blocks.map(b=>b.name));
    const onlyAnimals=await ask(page,'Animal studies only.',animalAgain.result);
    check('explicit animal-only filter is applied',/animal studies only/i.test(onlyAnimals.result)&&onlyAnimals.result!==animalAgain.result,onlyAnimals.result.slice(0,700));
    const humanClaims=graph.nodes.filter(n=>n.type==='claim' && /^(?:human|humans|NCBITaxon:9606)$/i.test(String(n.context?.species||'')) &&
      (n.evidence||[]).some(e=>['rct','case-series','case-report','cohort','observational'].includes(e.design)));
    const displayedHuman=onlyAnimals.blocks.filter(b=>/evidence|comparison/i.test(b.name)).flatMap(b=>humanClaims.filter(n=>b.text.includes(n.id)||containsText(b.text,n.statement||'')).map(n=>n.id));
    check('animal-only filter excludes clinical human record assertions',displayedHuman.length===0,displayedHuman);
    check('animal-only view retains canonical animal claims',animalClaims.some(n=>onlyAnimals.result.includes(n.id)||containsText(onlyAnimals.result,n.statement||'')),onlyAnimals.blocks.map(b=>b.name));
    const mixedAgain=await ask(page,'Include animal and human studies again; compare evidence.',onlyAnimals.result);
    check('second filter restoration recovers original mixed comparison',mixedAgain.result===cmp.result,mixedAgain.blocks.map(b=>b.name));
    const safety=await ask(page,'What about safety?',mixedAgain.result);
    check('elliptical safety follow-up preserves the brain research topic',/brain|central neuron|cns/i.test(await page.locator('#fast-output h2').first().innerText()),safety.result.slice(0,900));
    check('elliptical safety follow-up addresses safety or specific risks',/safety|safe|risk|cancer|tumou?r|teratoma|identity/i.test(safety.result),safety.blocks.map(b=>b.name));
    const byYear=await ask(page,'Show the primary sources ordered by publication year.',safety.result);
    check('source year view is distinct and named',/\b(source|publication|year)\b/i.test(byYear.result)&&byYear.result!==animalAgain.result,byYear.blocks.map(b=>b.name));
    const yearBlock=byYear.blocks.filter(b=>/source|year|reference|citation|bibliograph/i.test(b.name));
    check('source-year view has a source/year block',yearBlock.length>0,byYear.blocks.map(b=>b.name));
    const yearText=yearBlock.map(b=>b.text).join(' ');
    const years=Array.from(yearText.matchAll(/\b(19\d{2}|20\d{2})\b/g),m=>Number(m[1]));
    check('source timeline has actual publication years',new Set(years).size>=2,years);
    // Source-title matching and year-order checks must not accidentally interpret
    // arbitrary numbers in URLs, accession IDs, and audit dates.
    const srcNodes=graph.nodes.filter(n=>n.type==='source');
    const srcMatches=srcNodes.map(n=>({id:n.id,year:n.year||n.publicationYear||n.publishedYear,title:n.citation||n.title||n.name||'',at:n.citation?lower(yearText).indexOf(lower(n.citation)):-1}))
      .filter(n=>n.at>=0 && Number.isFinite(Number(n.year))).sort((a,b)=>a.at-b.at);
    if(srcMatches.length>=2){const y=srcMatches.map(n=>Number(n.year));check('source ordering monotonic',y.every((v,i)=>i===0||v>=y[i-1])||y.every((v,i)=>i===0||v<=y[i-1]),y);}
    else check('source year output includes canonical sources',srcNodes.some(n=>yearText.includes(n.id)||containsText(yearText,n.citation||n.title||'')),yearText.slice(0,600));

    const unresolved=await ask(page,'Which unresolved research questions currently block progress?',byYear.result);
    check('unresolved questions view changes content',/\b(question|unresolved|blocker|unknown)\b/i.test(unresolved.result)&&unresolved.result!==byYear.result,unresolved.blocks.map(b=>b.name));
    const questions=graph.nodes.filter(n=>n.type==='question'&&(unresolved.result.includes(n.id)||containsText(unresolved.result,n.question||n.name||n.title||'')));
    check('unresolved questions are canonical records',questions.length>0,questions.map(n=>n.id));
    const sequence=[brain,cmp,humans,animalAgain,onlyAnimals,mixedAgain,safety,byYear,unresolved];
    check('each requested change produces distinct adjacent visible output',sequence.every((v,i)=>i===0||v.result!==sequence[i-1].result),sequence.map(x=>({q:x.label,blocks:x.blocks.map(b=>b.name)})));
    
    // Verify visible state transitions: navigation must recover exact prior
    // content, branch invalidates the old future, and reload maintains branch.
    await page.locator('#fast-back').click();await awaitOutput(page,unresolved.result);
    const back=await snapshot(page,'back to year view');check('back restores exact prior response',back.result===byYear.result,back.blocks.map(b=>b.name));
    await page.locator('#fast-forward').click();await awaitOutput(page,back.result);
    const forward=await snapshot(page,'forward to unresolved');check('forward restores exact response',forward.result===unresolved.result,forward.blocks.map(b=>b.name));
    await page.locator('#fast-back').click();await awaitOutput(page,forward.result);
    const branch=await ask(page,'Focus specifically on delivery to central neurons and its blockers.',byYear.result);
    check('branch diverges from old future',branch.result!==unresolved.result&&/central neuron|delivery|cns/i.test(branch.result),branch.blocks.map(b=>b.name));
    check('branch disables forward',!(await page.locator('#fast-forward').isEnabled()),'forward navigation disabled');
    await page.reload({waitUntil:'domcontentloaded'});await awaitOutput(page);
    const reloaded=await snapshot(page,'reload branched state');
    check('reload restores exact active branch',reloaded.result===branch.result,reloaded.blocks.map(b=>b.name));
    await screenshot(page,'desktop-03-branch-reload.png');await overflow(page,'desktop branched');
    await page.locator('#fast-reset').click();
    await wait(250);
    check('reset clears navigation history',!(await page.locator('#fast-back').isEnabled())&&!(await page.locator('#fast-forward').isEnabled()),await page.locator('#fast-status').innerText());
    check('no browser runtime errors',consoleProblems.length===0,consoleProblems);
    
    const mobile=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
    mobile.on('pageerror',e=>consoleProblems.push('mobile: '+e.message));
    await mobile.goto(base+'/',{waitUntil:'domcontentloaded'});
    await mobile.locator('#fast form input').waitFor({state:'visible',timeout:20000});
    const mobileBrain=await ask(mobile,'What prevents us from reversing brain ageing?');
    check('mobile canonical response matches desktop brain response',mobileBrain.result===brain.result,mobileBrain.blocks.map(b=>b.name));
    await overflow(mobile,'mobile initial');await screenshot(mobile,'mobile-01-brain.png');
    const mobileCompare=await ask(mobile,'Compare the evidence for each promising approach.',mobileBrain.result);
    check('mobile interactivity same comparison response',mobileCompare.result===cmp.result,mobileCompare.blocks.map(b=>b.name));
    await overflow(mobile,'mobile comparison');await screenshot(mobile,'mobile-02-compare.png');
    check('no runtime errors across desktop and mobile',consoleProblems.length===0,consoleProblems);
    // A separate topic verifies that human-derived cells in a mouse host remain
    // animal-controlled evidence rather than an unjustified clinical result.
    if(await page.locator('#fast-reset').isEnabled())await page.locator('#fast-reset').click();
    const skin=await ask(page,'Skin organoids and hair follicle regeneration.');
    const skinAnimal=await ask(page,'Animal studies only.',skin.result);
    check('animal-controlled human-cell xenograft not lost from animal evidence',skinAnimal.result.includes('hrm:claim/hpsc-skin-organoids-form-hair-bearing-skin-in-mice'),skinAnimal.blocks.map(b=>b.name));
    await mobile.close();
  }catch(e){fail('journey not completed',e.stack||e.message);try{await screenshot(page,'failure.png')}catch{}}
  finally{await browser.close();fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({base,checks,trace,consoleProblems,failures},null,2));}
  console.log('RESULT:',checks.length-failures.length,'passed;',failures.length,'failed');
  if(failures.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
