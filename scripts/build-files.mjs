import { readFile, writeFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
let html = await readFile(new URL('index.html', root), 'utf8');
const source = await readFile(new URL('files.js', root), 'utf8');
const mindSource = await readFile(new URL('mind-layout.js', root), 'utf8');
const prompts = Object.fromEntries(await Promise.all(['history','mind'].map(async name => [name,await readFile(new URL('prompts/'+name+'.txt',root),'utf8')])));
const guideStart=html.indexOf('function extractionGuide('),guideEnd=html.indexOf("$('promptJsonBtn').onclick=",guideStart);
if(guideStart<0||guideEnd<0)throw Error('Generation guide location missing');
html=html.slice(0,guideStart)+'function extractionGuide(m,online){return '+JSON.stringify(prompts)+"[m==='mind'?'mind':'history'];}\n"+html.slice(guideEnd);
if (/<\/script/i.test(source)) throw Error('Unexpected closing script tag in file controls source');
if (/<\/script/i.test(mindSource)) throw Error('Unexpected closing script tag in mind layout source');
const block = '<script id="fileControls09">\n' + source + '\ninit07().then(async()=>{await migrateMindShelf11();syncFileUI09(true);refreshActive();if(mode===\'mind\')mindFit();}).catch(error=>{$(\'status\').textContent=\'초기화 실패(원본 유지): \'+error.message;});\n</script>';
const mindBlock = '<script id="mindLayout11">\n' + mindSource + '\n</script>';
if (html.includes('<script id="mindLayout11">')) html = html.replace(/<script id="mindLayout11">[\s\S]*?<\/script>/, () => mindBlock);
else html = html.replace('<script id="fileControls09">', mindBlock + '<script id="fileControls09">');
if (html.includes('<script id="fileControls09">')) {
  html = html.replace(/<script id="fileControls09">[\s\S]*?<\/script>/, () => block);
} else {
  const call = ".observe(document.querySelector('header'));init07();";
  if (!html.includes(call)) throw Error('Unexpected app startup location');
  html = html.replace(call, ".observe(document.querySelector('header'));");
  html = html.replace('</script></body></html>', '</script>' + block + '</body></html>');
}
await writeFile(new URL('index.html', root), html);
console.log('Embedded file controls in the standalone HTML.');
