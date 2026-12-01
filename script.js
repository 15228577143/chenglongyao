// ═══ 交互文档操作系统 - 核心JS ═══
const STORAGE='doc_system_v1';
let files=JSON.parse(localStorage.getItem(STORAGE+'_files')||'[]');

// ── 粒子背景 ──
const cvs=document.getElementById('particles');
if(cvs){
const ctx=cvs.getContext('2d');let pts=[];
function initP(){cvs.width=innerWidth;cvs.height=innerHeight;pts=[];
for(let i=0;i<40;i++)pts.push({x:Math.random()*cvs.width,y:Math.random()*cvs.height,vx:(Math.random()-.5)*.3,vy:(Math.random()-.5)*.3,r:Math.random()*1.5+.5})}
function drawP(){ctx.clearRect(0,0,cvs.width,cvs.height);
pts.forEach(p=>{p.x+=p.vx;p.y+=p.vy;if(p.x<0)p.x=cvs.width;if(p.x>cvs.width)p.x=0;if(p.y<0)p.y=cvs.height;if(p.y>cvs.height)p.y=0;
ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fillStyle='rgba(99,102,241,.4)';ctx.fill()});
for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){const d=Math.hypot(pts[i].x-pts[j].x,pts[i].y-pts[j].y);
if(d<120){ctx.beginPath();ctx.moveTo(pts[i].x,pts[i].y);ctx.lineTo(pts[j].x,pts[j].y);ctx.strokeStyle=`rgba(99,102,241,${.08*(1-d/120)})`;ctx.lineWidth=.4;ctx.stroke()}}
requestAnimationFrame(drawP)}
initP();drawP();addEventListener('resize',initP)}

// ── 面板切换 ──
function showPanel(id){
    document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'));
    const panel=document.getElementById(id);
    if(panel)panel.classList.add('active');
    document.querySelectorAll(`.nav-btn[data-panel="${id}"]`).forEach(b=>b.classList.add('active'));
}

// ── Toast ──
function toast(msg,type='ok'){
    const t=document.createElement('div');t.className=`toast toast-${type}`;t.textContent=msg;
    document.body.appendChild(t);setTimeout(()=>{t.style.opacity='0';t.style.transition='opacity .3s'},2000);setTimeout(()=>t.remove(),2400)}

// ── 文件管理 ──
function saveFiles(){localStorage.setItem(STORAGE+'_files',JSON.stringify(files))}

function addFile(name,content,type){
    const ext=name.split('.').pop().toLowerCase();
    files.push({id:Date.now(),name,content:content||'',type:type||ext,size:content?content.length:0,
        created:new Date().toLocaleString(),modified:new Date().toLocaleString()});
    saveFiles();renderFiles();toast('文件已创建: '+name)}

function deleteFile(id){
    files=files.filter(f=>f.id!==id);saveFiles();renderFiles();toast('已删除')}

function deleteAll(){
    if(!confirm('确认删除全部文件?'))return;
    files=[];saveFiles();renderFiles();toast('已清空')}

function getFile(id){return files.find(f=>f.id===id)}

function updateFile(id,content){
    const f=getFile(id);if(!f)return;
    f.content=content;f.size=content.length;f.modified=new Date().toLocaleString();
    saveFiles();toast('已保存')}

function renderFiles(){
    const tbody=document.getElementById('fileTableBody');
    if(!tbody)return;
    if(!files.length){tbody.innerHTML='<tr><td colspan="6" style="text-align:center;color:var(--fg2);padding:30px">暂无文件, 点击"创建文档"开始</td></tr>';return}
    tbody.innerHTML=files.map(f=>`<tr>
        <td><span style="color:var(--accent2)">${getIcon(f.type)}</span> ${f.name}</td>
        <td>${f.type.toUpperCase()}</td>
        <td>${formatSize(f.size)}</td>
        <td>${f.modified}</td>
        <td><div class="actions">
            <button class="btn btn-primary" onclick="viewFile(${f.id})">查看</button>
            <button class="btn btn-cyan" onclick="editFile(${f.id})">编辑</button>
            <button class="btn btn-green" onclick="downloadFile(${f.id})">下载</button>
            <button class="btn btn-red" onclick="deleteFile(${f.id})">删除</button>
        </div></td>
    </tr>`).join('')}

function getIcon(type){
    const icons={doc:'📄',docx:'📄',txt:'📝',md:'📋',html:'🌐',css:'🎨',js:'⚡',
        xlsx:'📊',xls:'📊',csv:'📊',pptx:'📽',ppt:'📽',pdf:'📕',json:'🔧',xml:'📐',py:'🐍'};
    return icons[type]||'📄'}

function formatSize(bytes){
    if(bytes<1024)return bytes+'B';if(bytes<1048576)return(bytes/1024).toFixed(1)+'KB';
    return(bytes/1048576).toFixed(1)+'MB'}

// ── 搜索 ──
function searchFiles(){
    const kw=document.getElementById('searchInput').value.trim().toLowerCase();
    if(!kw){renderFiles();return}
    const filtered=files.filter(f=>f.name.toLowerCase().includes(kw)||f.type.toLowerCase().includes(kw));
    const tbody=document.getElementById('fileTableBody');
    if(!filtered.length){tbody.innerHTML=`<tr><td colspan="6" style="text-align:center;padding:20px">未找到 "${kw}"</td></tr>`;return}
    tbody.innerHTML=filtered.map(f=>`<tr>
        <td>${getIcon(f.type)} ${f.name}</td><td>${f.type.toUpperCase()}</td><td>${formatSize(f.size)}</td><td>${f.modified}</td>
        <td><div class="actions"><button class="btn btn-primary" onclick="viewFile(${f.id})">查看</button><button class="btn btn-green" onclick="downloadFile(${f.id})">下载</button></div></td>
    </tr>`).join('')}

// ── 文档创建弹窗 ──
function showCreateModal(){
    const m=document.createElement('div');m.className='modal-bg';
    m.innerHTML=`<div class="modal">
        <h2>创建新文档</h2>
        <label style="color:var(--fg2);font-size:12px">文件名</label>
        <input id="newFileName" placeholder="例: 报告.docx" value="新文档.txt">
        <label style="color:var(--fg2);font-size:12px;margin-top:8px">文件类型</label>
        <select id="newFileType" onchange="updateNewFileName(this.value)">
            <option value="txt">TXT 纯文本</option><option value="md">Markdown</option>
            <option value="html">HTML 网页</option><option value="css">CSS 样式</option>
            <option value="js">JavaScript</option><option value="json">JSON</option>
            <option value="csv">CSV 表格</option><option value="py">Python</option>
            <option value="docx">Word (简单)</option><option value="xml">XML</option>
        </select>
        <label style="color:var(--fg2);font-size:12px;margin-top:8px">初始内容 (可选)</label>
        <textarea id="newFileContent" placeholder="输入内容或留空..."></textarea>
        <div style="display:flex;gap:6px;margin-top:12px">
            <button class="btn btn-primary" onclick="createNewFile()">创建</button>
            <button class="btn btn-green" onclick="createSampleFile()">创建示例</button>
            <button class="btn btn-ghost" onclick="this.closest('.modal-bg').remove()">取消</button>
        </div>
    </div>`;
    document.body.appendChild(m);m.addEventListener('click',e=>{if(e.target===m)m.remove()})}

function updateNewFileName(ext){
    const input=document.getElementById('newFileName');
    const name=input.value.replace(/\.[^.]+$/,'');
    input.value=name+'.'+ext}

function createNewFile(){
    const name=document.getElementById('newFileName').value.trim();
    const content=document.getElementById('newFileContent').value;
    if(!name){toast('请输入文件名','err');return}
    addFile(name,content);
    document.querySelector('.modal-bg').remove()}

function createSampleFile(){
    const type=document.getElementById('newFileType').value;
    const samples={
        txt:'这是一个示例文本文件。\n\n使用交互文档系统创建。\n支持在线编辑和导出。',
        md:'# 示例文档\n\n## 标题二\n\n这是一段**Markdown**文本。\n\n- 列表项1\n- 列表项2\n\n```python\nprint("Hello World")\n```\n\n> 引用文本',
        html:'<!DOCTYPE html>\n<html>\n<head><title>示例</title></head>\n<body>\n  <h1>Hello World</h1>\n  <p>这是示例HTML页面</p>\n</body>\n</html>',
        css:'/* 示例样式 */\nbody {\n  font-family: sans-serif;\n  background: #f5f5f5;\n  color: #333;\n}\n\nh1 {\n  color: #2563eb;\n}',
        js:'// 示例JavaScript\nconsole.log("Hello World");\n\nfunction greet(name) {\n  return `你好, ${name}!`;\n}\n\nconsole.log(greet("世界"));',
        json:'{\n  "name": "示例项目",\n  "version": "1.0.0",\n  "description": "交互文档示例",\n  "author": "用户"\n}',
        csv:'姓名,年龄,城市,职业\n张三,28,北京,工程师\n李四,32,上海,设计师\n王五,25,广州,产品经理',
        py:'# 示例Python脚本\n\ndef hello(name):\n    """问候函数"""\n    print(f"你好, {name}!")\n\nif __name__ == "__main__":\n    hello("世界")',
        docx:'示例Word文档内容\n\n第一章 简介\n这是一个由交互文档系统创建的示例文档。\n\n第二章 功能\n- 在线编辑\n- 格式转换\n- 文件管理',
        xml:'<?xml version="1.0" encoding="UTF-8"?>\n<root>\n  <item id="1">\n    <name>示例</name>\n    <value>Hello World</value>\n  </item>\n</root>',
    };
    const name=document.getElementById('newFileName').value.trim()||('示例.'+type);
    addFile(name,samples[type]||'示例内容');
    document.querySelector('.modal-bg').remove()}

// ── 查看文件 ──
function viewFile(id){
    const f=getFile(id);if(!f)return;
    const m=document.createElement('div');m.className='modal-bg';
    let preview='';
    if(f.type==='html'){
        preview=`<iframe srcdoc="${f.content.replace(/"/g,'&quot;')}" style="width:100%;height:400px;border:1px solid rgba(99,102,241,.2);border-radius:8px;background:#fff"></iframe>`}
    else if(f.type==='md'){
        preview=`<div style="background:#fff;color:#1a1a1a;padding:20px;border-radius:8px;max-height:400px;overflow-y:auto">${markdownToHtml(f.content)}</div>`}
    else if(f.type==='csv'){
        preview=`<div style="overflow-x:auto;max-height:400px">${csvToTable(f.content)}</div>`}
    else{
        preview=`<pre style="background:var(--bg3);padding:15px;border-radius:8px;max-height:400px;overflow:auto;font-size:13px;line-height:1.6;white-space:pre-wrap">${escHtml(f.content)}</pre>`}
    m.innerHTML=`<div class="modal" style="width:700px">
        <h2>${getIcon(f.type)} ${f.name}</h2>
        <p style="color:var(--fg2);font-size:12px">类型: ${f.type.toUpperCase()} | 大小: ${formatSize(f.size)} | 修改: ${f.modified}</p>
        <div style="margin:12px 0">${preview}</div>
        <div style="display:flex;gap:6px">
            <button class="btn btn-green" onclick="downloadFile(${f.id})">下载</button>
            <button class="btn btn-cyan" onclick="this.closest('.modal-bg').remove();editFile(${f.id})">编辑</button>
            <button class="btn btn-ghost" onclick="this.closest('.modal-bg').remove()">关闭</button>
        </div>
    </div>`;
    document.body.appendChild(m);m.addEventListener('click',e=>{if(e.target===m)m.remove()})}

// ── 编辑文件 ──
function editFile(id){
    const f=getFile(id);if(!f)return;
    showPanel('panel-editor');
    const area=document.getElementById('editorArea');
    if(!area)return;
    document.getElementById('editorFileName').textContent=f.name;
    if(f.type==='html'||f.type==='md'){
        area.innerHTML=f.content;area.contentEditable='true'}
    else{
        area.textContent=f.content;area.contentEditable='true';area.style.fontFamily='Consolas,monospace';area.style.whiteSpace='pre-wrap'}
    area.dataset.fileId=id;area.focus()}

function saveEditor(){
    const area=document.getElementById('editorArea');
    const id=parseInt(area.dataset.fileId);
    if(!id)return;
    const f=getFile(id);
    const content=(f&&(f.type==='html'||f.type==='md'))?area.innerHTML:area.textContent;
    updateFile(id,content);renderFiles()}

// ── 下载文件 ──
function downloadFile(id){
    const f=getFile(id);if(!f)return;
    const mime={'txt':'text/plain','md':'text/markdown','html':'text/html','css':'text/css',
        'js':'text/javascript','json':'application/json','csv':'text/csv','xml':'text/xml',
        'py':'text/x-python','docx':'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
    const blob=new Blob([f.content],{type:(mime[f.type]||'text/plain')+';charset=utf-8'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=f.name;
    a.click();URL.revokeObjectURL(a.href);toast('已下载: '+f.name)}

// ── 格式转换 ──
function showConvertModal(id){
    const f=id?getFile(id):null;
    const m=document.createElement('div');m.className='modal-bg';
    const fileOptions=files.map(f=>`<option value="${f.id}"${id&&f.id===id?' selected':''}>${f.name}</option>`).join('');
    m.innerHTML=`<div class="modal">
        <h2>格式转换</h2>
        <label style="color:var(--fg2);font-size:12px">选择文件</label>
        <select id="convertSource">${fileOptions}</select>
        <label style="color:var(--fg2);font-size:12px;margin-top:8px">转换为</label>
        <select id="convertTarget">
            <option value="txt">TXT 纯文本</option><option value="md">Markdown</option>
            <option value="html">HTML</option><option value="csv">CSV</option>
            <option value="json">JSON</option><option value="xml">XML</option>
        </select>
        <div style="display:flex;gap:6px;margin-top:12px">
            <button class="btn btn-primary" onclick="doConvert()">转换并保存</button>
            <button class="btn btn-green" onclick="doConvertDownload()">转换并下载</button>
            <button class="btn btn-ghost" onclick="this.closest('.modal-bg').remove()">取消</button>
        </div>
    </div>`;
    document.body.appendChild(m);m.addEventListener('click',e=>{if(e.target===m)m.remove()})}

function convertContent(content,fromType,toType){
    if(fromType===toType)return content;
    // HTML→TXT
    if(fromType==='html'&&toType==='txt')return content.replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').trim();
    // TXT→HTML
    if(toType==='html')return`<!DOCTYPE html>\n<html><head><meta charset="UTF-8"><title>转换文档</title></head>\n<body>\n${content.split('\n').map(l=>`<p>${escHtml(l)||'&nbsp;'}</p>`).join('\n')}\n</body></html>`;
    // MD→HTML
    if(fromType==='md'&&toType==='html')return`<!DOCTYPE html>\n<html><head><meta charset="UTF-8"></head>\n<body>\n${markdownToHtml(content)}\n</body></html>`;
    // CSV→JSON
    if(fromType==='csv'&&toType==='json'){
        const lines=content.trim().split('\n');const headers=lines[0].split(',');
        const data=lines.slice(1).map(l=>{const vals=l.split(',');const obj={};headers.forEach((h,i)=>obj[h.trim()]=vals[i]?.trim()||'');return obj});
        return JSON.stringify(data,null,2)}
    // JSON→CSV
    if(fromType==='json'&&toType==='csv'){
        try{const arr=JSON.parse(content);if(!Array.isArray(arr))return content;
        const keys=Object.keys(arr[0]||{});return keys.join(',')+'\n'+arr.map(r=>keys.map(k=>r[k]||'').join(',')).join('\n')}catch{return content}}
    // TXT→MD
    if(toType==='md')return content.split('\n').map((l,i)=>i===0?`# ${l}`:l).join('\n');
    // 其他: 直接返回
    return content}

function doConvert(){
    const srcId=parseInt(document.getElementById('convertSource').value);
    const target=document.getElementById('convertTarget').value;
    const f=getFile(srcId);if(!f)return;
    const converted=convertContent(f.content,f.type,target);
    const newName=f.name.replace(/\.[^.]+$/,'.'+target);
    addFile(newName,converted,target);
    document.querySelector('.modal-bg')?.remove()}

function doConvertDownload(){
    const srcId=parseInt(document.getElementById('convertSource').value);
    const target=document.getElementById('convertTarget').value;
    const f=getFile(srcId);if(!f)return;
    const converted=convertContent(f.content,f.type,target);
    const newName=f.name.replace(/\.[^.]+$/,'.'+target);
    const blob=new Blob([converted],{type:'text/plain;charset=utf-8'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=newName;a.click();
    toast('已下载: '+newName);document.querySelector('.modal-bg')?.remove()}

// ── 编辑器命令 ──
function execCmd(cmd,val){document.execCommand(cmd,false,val||null)}
function setFontSize(px){
    const sel=window.getSelection();if(!sel.rangeCount)return;const range=sel.getRangeAt(0);
    if(range.collapsed)return;const span=document.createElement('span');span.style.fontSize=px+'px';range.surroundContents(span)}

// ── 工具数据 ──
const DOC_TOOLS=[
    {name:'Microsoft Office',cat:'办公套件',desc:'Word/Excel/PPT 行业标准',url:'https://www.office.com/',tags:['Word','Excel','PPT','收费']},
    {name:'WPS Office',cat:'办公套件',desc:'金山免费办公,兼容MS Office',url:'https://www.wps.cn/',tags:['Word','Excel','PPT','免费']},
    {name:'Google Docs',cat:'在线办公',desc:'Google在线文档/表格/幻灯片',url:'https://docs.google.com/',tags:['在线','协作','免费']},
    {name:'腾讯文档',cat:'在线办公',desc:'在线协作文档/表格/收集表',url:'https://docs.qq.com/',tags:['在线','协作','免费']},
    {name:'飞书文档',cat:'在线办公',desc:'字节跳动协作文档,多维表格',url:'https://www.feishu.cn/',tags:['在线','协作','免费']},
    {name:'Notion',cat:'笔记/文档',desc:'全能笔记+文档+数据库+AI',url:'https://www.notion.so/',tags:['笔记','数据库','AI']},
    {name:'Obsidian',cat:'笔记/文档',desc:'本地Markdown双向链接笔记',url:'https://obsidian.md/',tags:['Markdown','本地','免费']},
    {name:'Typora',cat:'Markdown编辑',desc:'所见即所得Markdown编辑器',url:'https://typora.io/',tags:['Markdown','WYSIWYG']},
    {name:'Overleaf',cat:'LaTeX',desc:'在线LaTeX论文编辑协作平台',url:'https://www.overleaf.com/',tags:['LaTeX','论文','在线']},
    {name:'Pandoc',cat:'格式转换',desc:'万能文档格式转换命令行工具',url:'https://pandoc.org/',tags:['转换','开源','命令行']},
    {name:'LibreOffice',cat:'办公套件',desc:'免费开源办公套件,替代MS Office',url:'https://www.libreoffice.org/',tags:['开源','免费','全平台']},
    {name:'Canva',cat:'设计',desc:'在线设计+文档+PPT+海报',url:'https://www.canva.com/',tags:['设计','PPT','免费']},
    {name:'语雀',cat:'知识库',desc:'阿里知识库+文档+画板',url:'https://www.yuque.com/',tags:['知识库','协作','免费']},
    {name:'石墨文档',cat:'在线协作',desc:'在线实时协作文档/表格',url:'https://shimo.im/',tags:['协作','在线']},
    {name:'Gamma',cat:'AI演示',desc:'AI一键生成PPT演示文稿',url:'https://gamma.app/',tags:['AI','PPT','免费']},
];

function renderTools(kw){
    const container=document.getElementById('toolsGrid');if(!container)return;
    const filtered=kw?DOC_TOOLS.filter(t=>(t.name+t.cat+t.desc+t.tags.join('')).toLowerCase().includes(kw.toLowerCase())):DOC_TOOLS;
    container.innerHTML=filtered.map(t=>`<div class="tool-card" onclick="window.open('${t.url}')">
        <h4>${t.name}</h4><p style="font-size:12px;color:var(--fg2)">${t.cat} — ${t.desc}</p>
        <div style="margin-top:6px">${t.tags.map(g=>`<span class="tag">${g}</span>`).join('')}</div>
    </div>`).join('');
    if(!filtered.length)container.innerHTML='<p style="color:var(--fg2);padding:20px">未找到匹配工具</p>'}

// ── 辅助函数 ──
function escHtml(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}

function markdownToHtml(md){
    return md.replace(/^### (.+)$/gm,'<h3>$1</h3>').replace(/^## (.+)$/gm,'<h2>$1</h2>')
        .replace(/^# (.+)$/gm,'<h1>$1</h1>').replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
        .replace(/\*(.+?)\*/g,'<em>$1</em>').replace(/`(.+?)`/g,'<code style="background:#eee;padding:1px 4px;border-radius:3px">$1</code>')
        .replace(/^- (.+)$/gm,'<li>$1</li>').replace(/(<li>.*<\/li>)/gs,'<ul>$1</ul>')
        .replace(/^> (.+)$/gm,'<blockquote style="border-left:3px solid #6366f1;padding-left:10px;color:#666">$1</blockquote>')
        .replace(/\n/g,'<br>')}

function csvToTable(csv){
    const lines=csv.trim().split('\n');
    let html='<table class="file-table"><thead><tr>';
    lines[0].split(',').forEach(h=>html+=`<th>${h.trim()}</th>`);
    html+='</tr></thead><tbody>';
    lines.slice(1).forEach(l=>{html+='<tr>';l.split(',').forEach(c=>html+=`<td>${c.trim()}</td>`);html+='</tr>'});
    return html+'</tbody></table>'}

// ── 初始化 ──
document.addEventListener('DOMContentLoaded',()=>{
    renderFiles();renderTools();showPanel('panel-files');
    document.getElementById('searchInput')?.addEventListener('keyup',e=>{if(e.key==='Enter')searchFiles()})});
