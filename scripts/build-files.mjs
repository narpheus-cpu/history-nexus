import { readFile, writeFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
let html = await readFile(new URL('index.html', root), 'utf8');
const source = await readFile(new URL('files.js', root), 'utf8');
const mindSource = await readFile(new URL('mind-layout.js', root), 'utf8');
const aiSource = await readFile(new URL('ai-help.js', root), 'utf8');
const runtimeSource = await readFile(new URL('ui-runtime.js', root), 'utf8');
const historyAI = (await readFile(new URL('prompts/ai-history.txt',root),'utf8')).trimEnd(),mindAI = (await readFile(new URL('prompts/ai-mind.txt',root),'utf8')).trimEnd();
const aiStart=html.indexOf('const DEFAULT_PROMPT='),aiEnd=html.indexOf('const requiredPrompt=',aiStart);
if(aiStart<0||aiEnd<0)throw Error('AI template location missing');
html=html.slice(0,aiStart)+'const DEFAULT_PROMPT='+JSON.stringify(historyAI)+';\nconst DEFAULT_MIND_PROMPT24='+JSON.stringify(mindAI)+';\n'+html.slice(aiEnd);
const prompts = Object.fromEntries(await Promise.all(['history','mind'].map(async name => [name,await readFile(new URL('prompts/'+name+'.txt',root),'utf8')])));
const guideStart=html.indexOf('function extractionGuide('),guideEnd=html.indexOf("$('promptJsonBtn').onclick=",guideStart);
if(guideStart<0||guideEnd<0)throw Error('Generation guide location missing');
html=html.slice(0,guideStart)+'function extractionGuide(m,online){return '+JSON.stringify(prompts)+"[m==='mind'?'mind':'history'];}\n"+html.slice(guideEnd);
if (/<\/script/i.test(source)) throw Error('Unexpected closing script tag in file controls source');
if (/<\/script/i.test(mindSource)) throw Error('Unexpected closing script tag in mind layout source');
if (/<\/script/i.test(aiSource)) throw Error('Unexpected closing script tag in AI help source');
if (/<\/script/i.test(runtimeSource)) throw Error('Unexpected closing script tag in UI runtime source');
const block = '<script id="fileControls09">\n' + source + '\ninit07().then(async()=>{if(!shelfReady08)throw Error($(\'status\').textContent||\'로컬 저장소 확인 실패 — 원본 유지\');setLoading35(\'저장 데이터 확인 중\');await paintLoading35();await migrateMindShelf11();restoreStartupMode36();syncFileUI09(true);setLoading35(\'선택한 JSON 화면 배치 중\');await paintLoading35();let focused=refreshActive();if(mode===\'mind\'&&!focused)mindFit();finishLoading35();}).catch(error=>{$(\'status\').textContent=\'초기화 실패(원본 유지): \'+error.message;finishLoading35(undefined,error);});\n</script>';
const mindBlock = '<script id="mindLayout11">\n' + mindSource + '\n</script>';
if (html.includes('<script id="mindLayout11">')) html = html.replace(/<script id="mindLayout11">[\s\S]*?<\/script>/, () => mindBlock);
else html = html.replace('<script id="fileControls09">', mindBlock + '<script id="fileControls09">');
const runtimeBlock='<script id="uiRuntime35">\n'+runtimeSource+'\n</script>';
if(html.includes('<script id="uiRuntime35">'))html=html.replace(/<script id="uiRuntime35">[\s\S]*?<\/script>/,()=>runtimeBlock);
else html=html.replace('<script id="fileControls09">',runtimeBlock+'<script id="fileControls09">');
if (html.includes('<script id="fileControls09">')) {
  html = html.replace(/<script id="fileControls09">[\s\S]*?<\/script>/, () => block);
} else {
  const call = ".observe(document.querySelector('header'));init07();";
  if (!html.includes(call)) throw Error('Unexpected app startup location');
  html = html.replace(call, ".observe(document.querySelector('header'));");
  html = html.replace('</script></body></html>', '</script>' + block + '</body></html>');
}
const aiBlock='<script id="aiHelp24">\n'+aiSource+'\n</script>';
if(html.includes('<script id="aiHelp24">'))html=html.replace(/<script id="aiHelp24">[\s\S]*?<\/script>/,()=>aiBlock);
else html=html.replace('</body>',aiBlock+'</body>');
await writeFile(new URL('index.html', root), html);
console.log('Embedded file controls in the standalone HTML.');
