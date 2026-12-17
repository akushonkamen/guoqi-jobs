const $=id=>document.getElementById(id),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function majorFilter(text,mode){
 const words=text.toLowerCase().split(/[\s,，、;；]+/).filter(Boolean)
 return j=>{
 const subject=(j[10]||'').trim().toLowerCase()
 const missing=!subject||/^(未注明|未标明|未明确|详见公告|详见原文)$/.test(subject)
 const free=/^(不限|不限专业|专业不限|无专业限制|专业不限制|不限制专业|专业无要求|专业无特殊要求|各专业均可|任何专业)[。；.]?$/.test(subject)
 if(mode==='free')return free
 if(mode==='missing')return missing
 if(mode==='specified'&&(missing||free))return false
 return !words.length||(mode==='include'&&free)||(!missing&&words.some(w=>subject.includes(w)))
 }
}
fetch('jobs.json').then(r=>r.json()).then(([day,data])=>{
$('stamp').textContent=day+' · 只读快照'
const labels=['省份','城市','区县','岗位类别','学历要求','最低工作经验','企业性质','企业层级','招聘类型','截止日期']
const val=(j,i)=>i<3?[...new Set(j[13].map(g=>g[i]).filter(Boolean))]:[i===5?(j[4]==null?'未注明':j[4]+'年'):j[i-1]||'未注明']
const f=labels.map((l,i)=>{let s=document.createElement('select');s.ariaLabel=l;$('filters').append(s);s.onchange=()=>{if(i<2)geo(i+1);render()};return s})
function options(i,a){f[i].replaceChildren(new Option(labels[i],''),...a.map(v=>new Option(v,v)))}
function match(g,n){return g.slice(0,n).every((v,i)=>!f[i].value||v===f[i].value)}
function geo(start){for(let i=start;i<3;i++)options(i,[...new Set(data.flatMap(j=>j[13].filter(g=>match(g,i)).map(g=>g[i])).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'zh')))}
geo(0)
for(let i=3;i<9;i++)options(i,[...new Set(data.flatMap(j=>val(j,i)))].sort((a,b)=>a.localeCompare(b,'zh',{numeric:true})))
options(9,['7天内截止','30天内截止','尚未截止'])
const subjects=new Map()
for(const j of data)for(const x of new Set((j[10]||'').split(/[、，,；;。]/))){
 const name=x.trim().replace(/等?及?相关专业$|专业$/,'')
 if(/^[一-龥]{2,14}$/.test(name)&&!name.includes('不限'))subjects.set(name,1+(subjects.get(name)||0))
}
$('subjects').replaceChildren(...[...subjects].sort((a,b)=>b[1]-a[1]).slice(0,180).map(([v])=>new Option(v,v)))
let chart=$('stats').classList.contains('on'),rows=[]
function render(page=1){
let q=$('q').value.trim().toLowerCase().split(/\s+/),d=f[9].value,now=new Date(Date.now()+28800000).toISOString().slice(0,10)
const meetsMajor=majorFilter($('major').value,$('mode').value)
rows=data.filter(j=>meetsMajor(j)&&q.every(w=>!w||[0,1,10,11,12].some(i=>j[i]?.toLowerCase().includes(w)))&&(!f.slice(0,3).some(s=>s.value)||j[13].some(g=>match(g,3)))&&f.slice(3,9).every((s,k)=>!s.value||val(j,k+3)[0]===s.value)&&(!d||j[8]>=now&&(d==='尚未截止'||Date.parse(j[8])-Date.parse(now)<parseInt(d)*86400000)))
$('count').textContent=rows.length.toLocaleString()
$('pager').replaceChildren()
let r=$('result');r.className=chart?'charts':''
if(!rows.length){r.textContent='没有符合条件的岗位，请调整筛选。';return}
if(chart){
r.innerHTML=[0,3,4,5,6,7].map(i=>{
let m=new Map;for(let j of rows)for(let v of val(j,i))m.set(v,(m.get(v)||0)+1)
let a=[...m].sort((a,b)=>b[1]-a[1]).slice(0,10)
return '<article><b>'+labels[i]+'</b><p>前 10 项 · 岗位数'+(i?'':' · 多地岗位分别计入')+'</p>'+a.map(([v,n])=>'<button class=bar data-i="'+i+'" style="--w:'+100*n/a[0][1]+'%"><span>'+esc(v)+'</span>'+n+'</button>').join('')+'</article>'}).join('')
r.querySelectorAll('button').forEach(b=>b.onclick=()=>{let i=+b.dataset.i;f[i].value=b.firstChild.textContent;if(!i)geo(1);$('list').click();scrollTo(0,0)})
return}
let start=(page-1)*15
r.innerHTML='<article>'+rows.slice(start,start+15).map(j=>'<button class=job><span><b>'+esc(j[0])+'</b><small>'+esc(j[1])+'</small><small class=subject>专业要求 · '+esc(j[10]||'未注明')+'</small></span><span>'+esc(j[11]||'地点未注明')+'<small>'+esc([j[3],j[4]!=null?j[4]+'年经验':'',j[7]].filter(Boolean).join(' · '))+'</small></span><span>'+esc(j[8])+' 截止<small>'+esc([j[5],j[6]].filter(Boolean).join(' · '))+'</small></span></button>').join('')+'</article>'
r.querySelectorAll('button').forEach((b,k)=>b.onclick=()=>{
let j=rows[start+k],el=$('detail')
el.innerHTML='<button>关闭</button><h2>'+esc(j[0])+'</h2>'+['招聘单位','所属集团','工作地点','岗位类别','学历要求','最低经验','专业要求','发布日期','截止日期'].map((l,i)=>'<p>'+l+'</p>'+esc(i===5?val(j,5)[0]:j[[1,12,11,2,3,4,10,9,8][i]]||'未注明')).join('')+'<br><a target="_blank" rel="noopener noreferrer" href="'+esc(j[14])+'">查看招聘原文</a>'
el.firstChild.onclick=()=>el.close();el.showModal()})
let n=Math.ceil(rows.length/15)
$('pager').innerHTML='<button>上一页</button>'+page+' / '+n+'<button>下一页</button>'
Array.from($('pager').children).forEach((b,i)=>{b.disabled=i?page===n:page===1;b.onclick=()=>{render(page+(i?1:-1));$('count').scrollIntoView()}})
}
$('major').oninput=()=>render()
$('mode').onchange=()=>{$('major').disabled=['free','missing'].includes($('mode').value);render()}
$('q').oninput=()=>render()
$('reset').onclick=()=>{$('q').value='';$('major').value='';$('major').disabled=false;$('mode').value='match';f.forEach(s=>s.value='');geo(0);render()}
for(let id of ['stats','list'])$(id).onclick=()=>{chart=id==='stats';$('stats').classList.toggle('on',chart);$('list').classList.toggle('on',!chart);render()}
render()
}).catch(e=>{$('result').textContent='数据加载失败，请刷新页面';console.error(e)})
