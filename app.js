'use strict'
const {R,O,D,K,W,Q,H,hits}=DB, $=id=>document.getElementById(id)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').replace(/[^a-z0-9]/g,'')
const country={THA:['Thái Lan',15,100],CHN:['Trung Quốc',35,104],VNM:['Việt Nam',17,107],AUS:['Úc',-25,134],BRA:['Brazil',-10,-52],JPN:['Nhật Bản',37,138],NLD:['Hà Lan',52,5]}
const keys=Object.keys(K).sort((a,b)=>R[b][1]-R[a][1])
function a(url,txt){return '<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(txt)+'</a>'}
function apa(i){
 const [author,year,title,journal,v,n,p,doi,id]=R[i]
 return '<div class="reference">'+esc(author)+' ('+year+'). '+esc(title)+(/[?!]$/.test(title)?' ':'. ')+'<i>'+esc(journal)+(v?', '+esc(v):'')+'</i>'+(n?'('+esc(n)+')':'')+(p?', '+esc(p):'')+'. '+a('https://doi.org/'+doi,'https://doi.org/'+doi)+'</div><div class="caption">'+a('https://europepmc.org/article/MED/'+id,'PMID '+id)+' · '+a('https://api.crossref.org/works/'+doi,'Crossref ↗')+' · '+(i in K?'Tập chính':i<59?'Loại khi sàng lọc':'Tài liệu nền')+'</div>'
}
function short(i){
 const author=R[i][0],surname=author.split(',')[0]
 return esc(surname+(author.includes(', & ')?(author.split(',').length>4?' et al.':' & '+author.split(', & ')[1].split(',')[0]):''))+', '+R[i][1]
}
function link(i){return '<button class="inline" onclick="study('+i+')">'+short(i)+'</button>'}
function pop(body){$('info').innerHTML=body;if(!$('modal').open)$('modal').showModal();$('modal').scrollTop=0}
function study(i){let k=K[i];pop((k?'<small>'+country[k[0]][0]+' · Nhóm '+k[1]+'</small><h2>'+(k[2]||'Chưa gán mã')+'</h2><p>'+k[3]+'</p>':'<h2>'+esc(W[i]||'Tài liệu nền')+'</h2>')+apa(i))}
function citePaper(){pop('<h2>Trích dẫn bản thảo</h2><p>Ngo, L. (2026). <i>Cellulose vi khuẩn từ nước dừa và nata de coco: Tổng quan hệ thống ở cấp tóm tắt và bản đồ bằng chứng</i> (Phiên bản 1.0) [Preprint]. GitHub. '+a('https://github.com/Base27-CVNSS/Atlas-Coco','https://github.com/Base27-CVNSS/Atlas-Coco')+'</p>')}
function download(file,data,type='text/csv;charset=utf-8'){
 const el=document.createElement('a');el.href=URL.createObjectURL(new Blob([data],{type}));el.download=file;el.click();setTimeout(()=>URL.revokeObjectURL(el.href),2000)
}
function csv(name,rows){download(name+'.csv','\ufeff'+rows.map(row=>row.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(',')).join('\r\n'))}
function reply(){csv('Atlas-Coco-Rebuttal',[['Người phản biện','Ý kiến nguyên văn','Phản hồi tác giả','Dẫn chứng DOI hoặc PMID','Mục hoặc bảng','Thay đổi cụ thể','Phiên bản','Trạng thái']])}
document.querySelectorAll('[data-cite]').forEach(el=>el.innerHTML='('+el.dataset.cite.split(',').map(link).join(', ')+')')
$('queries').innerHTML=Q.map((q,i)=>'<p>'+a('https://europepmc.org/search?query='+encodeURIComponent(q),(i==2?'Nền':'Chính '+(i+1))+' · '+H[i]+' kết quả ↗')+'</p><code>'+esc(q)+'</code>').join('')
$('matrix').innerHTML=keys.map(i=>'<div class="tr"><div>'+link(i)+'<br><span class="caption">'+country[K[i][0]][0]+' · '+K[i][1]+'</span></div><div><b>'+(K[i][2]||'Chưa gán mã')+'</b><br>'+K[i][3]+'</div></div>').join('')
$('log').innerHTML=W.map((w,i)=>'<div class="tr"><div>'+link(i)+'<br>'+R[i][8]+'</div><div>'+esc(R[i][2])+'<br><b>'+w+'</b></div></div>').join('')
function auditCSV(){csv('Atlas-Coco-59',[['PMID','DOI','Tiêu đề','Q1','Q2','Quyết định','Quốc gia ISO','Nhóm','Mã BC','Ghi chú'],...W.map((w,i)=>[R[i][8],R[i][7],R[i][2],...hits[i],w,...(K[i]||['','','',''])])])}
const map=L.map('map',{zoomSnap:.1,zoomDelta:.7,scrollWheelZoom:false,minZoom:1,maxZoom:7,attributionControl:false})
L.control.attribution({prefix:'<a href="https://leafletjs.com">Leaflet</a> · <a href="https://www.naturalearthdata.com">Natural Earth</a>'}).addTo(map)
const land=L.geoJSON(WORLD,{style:{weight:.7,color:'#fff',fillColor:'#d6deed',fillOpacity:1},onEachFeature:(f,l)=>{let k=f.properties.iso;if(country[k])l.on('click',()=>choose(k))}}).addTo(map)
const dots=L.layerGroup().addTo(map)
let active=[],filtered=[]
for(const [k,v] of Object.entries(country))$('nation').add(new Option(v[0],k))
function spacePins(){
 const delta=Math.max(0,36-Math.abs(map.latLngToLayerPoint([17,107]).x-map.latLngToLayerPoint([15,100]).x))/2
 const pins=dots.getLayers()
 if(!pins.some(x=>x.iso==='THA')||!pins.some(x=>x.iso==='VNM'))return
 for(let m of pins)if(m.iso==='VNM'||m.iso==='THA'){
  m.getElement().style.marginLeft=(-m.options.icon.options.iconSize[0]/2+(m.iso==='VNM'?delta:-delta))+'px'
 }
}
map.on('zoomend',spacePins)
function extent(){map.fitBounds([[-38,-75],[59,153]],{padding:[12,12],animate:false})}
function choose(k){
 $('nation').value=k;renderMap()
 if(k){map.setView(country[k].slice(1),4,{animate:false});dots.eachLayer(d=>{if(d.iso===k)d.openPopup()})}else extent()
}
function renderMap(){
 dots.clearLayers()
 const g=$('layer').value,p=+$('period').value,k=$('nation').value
 active=keys.filter(i=>{let y=+R[i][1];return (!g||K[i][1]==g)&&(!p||p==(y<2020?1:y<2024?2:3))})
 filtered=active.filter(i=>!k||K[i][0]==k)
 let counts={}
 active.forEach(i=>counts[K[i][0]]=(counts[K[i][0]]||0)+1)
 land.setStyle(f=>({fillColor:counts[f.properties.iso]?(f.properties.iso==k?'#dfc389':'#9daee1'):'#d6deed'}))
 for(let [iso,n] of Object.entries(counts)){
  let [name,lat,lng]=country[iso],size=24+Math.sqrt(n)*4
  let pin=L.marker([lat,lng],{title:name,alt:name,icon:L.divIcon({className:'pin'+(k==iso?' selected':''),html:String(n),iconSize:[size,size]})}).addTo(dots)
  pin.iso=iso;pin.bindPopup('<b>'+name+' · '+n+' bài</b><br>'+active.filter(i=>K[i][0]==iso).map(i=>link(i)).join('<br>'),{maxHeight:170})
  pin.on('click',()=>choose(iso))
 }
 spacePins()
 $('where').textContent=filtered.length+' nghiên cứu · '+new Set(filtered.map(i=>K[i][0])).size+' quốc gia'
 $('studies').innerHTML=filtered.map(i=>'<button class="study" onclick="study('+i+')"><span>'+country[K[i][0]][0]+' · '+R[i][1]+' · '+K[i][1]+'</span><b>'+(K[i][2]||R[i][0].split(',')[0]+' et al.')+' ↗</b><span>'+K[i][3]+'</span></button>').join('')||'<p>Không có bài phù hợp. Hãy đặt lại bộ lọc.</p>'
 $('studies').scrollTop=0
}
function resetMap(){$('nation').value=$('layer').value='';$('period').value='0';extent();renderMap()}
$('nation').onchange=()=>choose($('nation').value)
$('layer').onchange=$('period').onchange=()=>{if(!$('nation').value)extent();renderMap()}
window.addEventListener('resize',()=>{map.invalidateSize();if(!$('nation').value)extent()})
resetMap()
function geo(){
 let features=filtered.map(i=>{let [k,g,c,n]=K[i],[name,lat,lng]=country[k];return {type:'Feature',geometry:{type:'Point',coordinates:[lng,lat]},properties:{country:name,ISO3:k,spatialUnit:'First author affiliation country, illustrative point',PMID:R[i][8],doi:R[i][7],year:R[i][1],level:g,codes:c,note:n}}})
 download('Atlas-Coco.geojson',JSON.stringify({type:'FeatureCollection',features},null,2),'application/geo+json')
}
const grades={A:'BC trên nền nước dừa',B:'BC và nguồn giống liên quan dừa',C:'Thiếu bằng chứng',D:'Âm tính trong phép thử',E:'Mâu thuẫn mã'}
for(let [k,v] of Object.entries(grades))$('grade').add(new Option(k+' · '+v,k))
function old(i){let s=O[i];return '<p class="reference">['+i+'] '+esc(s[5])+' '+a(s[6],s[6])+'</p>'}
function oldRef(i){pop('<h2>'+O[i][3]+'</h2><p>'+O[i][4]+'</p>'+old(i))}
$('extra').innerHTML=O.slice(1).map((s,i)=>old(i+1)).join('')
function matches(c){return keys.filter(i=>K[i][2].split(', ').includes(c))}
function strain(j){
 let [i,c,t,g,o,n]=D[j]
 pop('<small>'+grades[g]+'</small><h2>'+c+'</h2><i>'+t+'</i><p><b>Nguồn hoặc nơi lưu giống</b><br>'+o+'</p><p>'+n+'</p>'+(i>0?'<p>'+O[i][4]+'</p>'+old(i):'')+(c=='BHN2'?old(3):'')+matches(c).map(apa).join(''))
}
let chosen=[],refs=[]
function renderStrains(){
 chosen=D.filter(d=>(!$('grade').value||d[3]==$('grade').value)&&norm(d.join(' ')).includes(norm($('sq').value))).sort((a,b)=>a[3].localeCompare(b[3]))
 $('cards').innerHTML=chosen.map(d=>'<button onclick="strain('+D.indexOf(d)+')"><b>'+d[1]+' ↗</b><i>'+d[2]+'</i><span>'+d[3]+' · '+grades[d[3]]+'</span></button>').join('')
 $('sc').textContent=chosen.length+' / '+D.length+' mã · Chọn để xem nguồn và giới hạn'
}
function strainCSV(){csv('Atlas-Coco-Ma',[['Mã','Phân loại','Mức','Nguồn giống','Diễn giải','URL','PMID trong tập chính'],...chosen.map(([i,c,t,g,o,n])=>[c,t,g,o,n,i>0?O[i][6]:'https://doi.org/'+R[-i][7],matches(c).map(j=>R[j][8]).join(', ')])])}
function clearStrains(){$('grade').value=$('sq').value='';renderStrains()}
$('sq').oninput=$('grade').onchange=renderStrains
renderStrains()
$('coverage').textContent=R.length+' tài liệu có PMID và DOI, gồm 17 bài được chọn, 42 bài bị loại và '+(R.length-59)+' tài liệu nền. Đã đối chiếu '+R.filter(r=>r[9]).length+' DOI với tiêu đề qua Crossref ngày 18/12/2026. Chấp nhận DOI trùng chính xác sau khi chuyển về chữ thường và độ tương đồng tiêu đề trên 0,89 theo SequenceMatcher sau khi bỏ thẻ định dạng và ký tự ngoài a–z, 0–9.'
let restore
window.addEventListener('beforeprint',()=>{restore=[$('rq').value,$('bucket').value];$('rq').value=$('bucket').value='';renderRefs()})
window.addEventListener('afterprint',()=>{if(restore){[$('rq').value,$('bucket').value]=restore;renderRefs()}})
function renderRefs(){
 let b=+$('bucket').value,q=norm($('rq').value)
 refs=R.map((r,i)=>i).filter(i=>(!b||[true,i in K,i<59&&!(i in K),i>=59,R[i][9]][b])&&norm(R[i].join(' ')).includes(q)).sort((i,j)=>R[i][0].localeCompare(R[j][0])||R[i][1]-R[j][1])
 $('rc').textContent=refs.length+' / '+R.length+' tài liệu'
 $('bib').innerHTML=refs.map(i=>'<div class="item">'+apa(i)+'</div>').join('');$('bib').scrollTop=0
}
$('rq').oninput=$('bucket').onchange=renderRefs
renderRefs()
function bibCSV(){csv('Atlas-Coco-APA',[['Tác giả','Năm','Tiêu đề','Tạp chí','Tập','Số','Trang hoặc mã','DOI','PMID','Khớp Crossref','URL','Phân loại'],...refs.map(i=>[...R[i],'https://doi.org/'+R[i][7],W[i]||'Nền'])])}
