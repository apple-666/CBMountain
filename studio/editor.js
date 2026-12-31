'use strict';
let en=(!navigator.language.toLowerCase().startsWith('zh') && location.hash!=='#zh') || location.hash==='#en';
let example=0, current=samples(en)[0], draft=null;
const t=(zh,english)=>en?english:zh;
const clone=value=>JSON.parse(JSON.stringify(value));
const blankStop=()=>({name:'',time:'09:00',end:'',note:'',lat:null,lng:null});
const blankDay=()=>({title:'',stops:[blankStop()]});
const blankTrip=()=>({title:'',date:'',region:'',intro:'',photos:[],days:[blankDay()]});
const dialog=document.createElement('dialog');
dialog.id='panel';
document.body.append(dialog);
const notification=document.createElement('div');
notification.setAttribute('role','status');
notification.id='notification';
document.body.append(notification);
let timer;
function toast(message){
  notification.textContent=message;
  clearTimeout(timer);
  timer=setTimeout(()=>notification.textContent='',5200);
}
function panel(title,body,foot='',wide=false) {
  dialog.className=wide?'wide':'';
  dialog.innerHTML=`<div class="dialogtop"><h2>${title}</h2><button id="cancel" aria-label="${t('关闭','Close')}">${icon('close')}</button></div>
    <div class="body">${body}</div>
    <div class="panelFoot"><div role="alert" id="error"></div>${foot}</div>`;
  q('#cancel').onclick=()=>dialog.close();
  dialog.oncancel=null;
  if(!dialog.open)dialog.showModal();
  q('.body',dialog).scrollTop=0;
}
function error(text){q('#error').textContent=text}
function validate(raw) {
  const fail=(path,msg)=>{throw new Error(path+' · '+msg)};
  const text=(v,path,max,required=false)=>{
    if(v==null)v='';
    if(typeof v!=='string'||v.trim().length>max||(required&&!v.trim()))
      fail(path,t('请填入有效文字，最多 '+max+' 字符','Enter text up to '+max+' characters'));
    return v.trim();
  };
  if(!raw||typeof raw!=='object')fail('JSON',t('需要行程对象','Expected a trip object'));
  const title=text(raw.title,'title',70,true);
  const date=text(raw.date,'date',10);
  if(date&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date))
    fail('date','YYYY-MM-DD');
  if(!Array.isArray(raw.days)||!raw.days.length||raw.days.length>60)fail('days',t('支持 1 至 60 天','Choose 1–60 days'));
  const days=raw.days.map((day,i)=>{
    const path='days['+i+']';
    if(!Array.isArray(day?.stops)||!day.stops.length||day.stops.length>40)fail(path,t('每天需要 1 至 40 站','Provide 1–40 stops'));
    let previous=-1;
    const stops=day.stops.map((s,j)=>{
      const here=path+'.stops['+j+']';
      const name=text(s?.name,here+'.name',90,true);
      const time=text(s.time,here+'.time',5,true);
      const end=text(s.end,here+'.end',5);
      const valid=/^([01]\d|2[0-3]):[0-5]\d$/;
      if(!valid.test(time)||(end&&!valid.test(end))||time===end)fail(here,t('使用 24 小时时间，起止不能相同','Use distinct HH:MM times'));
      const nextDay=s.nextDay===true;
      const range=rangeFor({time,end,nextDay});
      if(range.start<previous||range.end>2880)fail(here,t('请按时间排序并检查重叠','Check time order and overlaps'));
      previous=range.end;
      const lat=s.lat===''||s.lat==null?null:s.lat;
      const lng=s.lng===''||s.lng==null?null:s.lng;
      if(!(lat===null&&lng===null)&&!(Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=85&&Math.abs(lng)<=180))
        fail(here,t('纬度 ±85 与经度 ±180 需成对填写','Enter latitude ±85 and longitude ±180 together'));
      const category=s.category??'sight';
      if(typeof category!=='string'||!Object.hasOwn(categories,category))fail(here,t('未知活动类别','Unknown category'));
      return {name,time,end,note:text(s.note,here+'.note',420),lat,lng,category,nextDay,
        place:text(s.place,here+'.place',90),optional:s.optional===true,
        byAir:s.byAir===true,startHere:s.startHere===true};
    });
    if(stops.filter(s=>s.startHere).length>1)fail(path,t('只能选择一个出发地','Choose just one start'));
    return {title:text(day.title,path+'.title',70,true),stops,
      hotel:text(day.hotel,path+'.hotel',120),meals:text(day.meals,path+'.meals',120),tip:text(day.tip,path+'.tip',180)};
  });
  for(let i=1;i<days.length;i++){
    const last=days[i-1].stops.at(-1);
    if(rangeFor(last).end>1440+rangeFor(days[i].stops[0]).start)
      fail('days['+i+']',t('与前一晚行程重叠','Overlaps the previous night'));
  }
  const images=raw.photos??[];
  if(!Array.isArray(images)||images.length>12)fail('photos',t('最多 12 张','Up to 12 photos'));
  let bytes=0;
  const album=images.map(p=>{
    const preset=Object.values(photos).find(v=>v.work===p?.work && v.src===p?.src);
    if(preset)return preset;
    const src=p?.src;
    if(typeof src!=='string'||!/^data:image\/(jpeg|webp|png);base64,[a-zA-Z0-9+/]+=*$/.test(src)||(bytes+=src.length)>20000000)
      fail('photos',t('请用编辑器上传本地图片，总计不超过 20 MB','Upload local images in the editor, max 20 MB encoded'));
    const original=Object.values(photos).find(v=>v.work===p.work);
    return original?{...original,src}:{src};
  });
  return {title,region:text(raw.region,'region',80),intro:text(raw.intro,'intro',320),date,days,photos:album};
}
async function persist(action,value) {
  const db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open('tripcanvas-v1',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('trips');
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
  try {
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction('trips',action==='get'?'readonly':'readwrite');
      const store=tx.objectStore('trips');
      const req=action==='put'?store.put(value,'draft'):store[action]('draft');
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=()=>reject(tx.error);
    });
  } finally {db.close()}
}
function saveFile(content,type,name){
  const url=URL.createObjectURL(new Blob([content],{type}));
  const link=document.createElement('a');
  link.href=url; link.download=name; link.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function asData(blob){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);
    reader.onerror=()=>reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
async function embed(trip){
  const data=clone(trip);
  for(const photo of data.photos){
    if(photo.src.startsWith('data:'))continue;
    if(!Object.values(photos).some(v=>v.src===photo.src))throw Error('Invalid photo');
    const res=await fetch(photo.src);
    if(!res.ok||!res.headers.get('content-type')?.startsWith('image/'))throw Error(t('示例照片加载失败，请联网重试','Sample photo missing. Reconnect and retry.'));
    photo.src=await asData(await res.blob());
  }
  return data;
}
function portable(data) {
  // Only the trusted reader scripts are copied. Never serialize the live editor or browser extensions.
  const head=q('head').cloneNode(true);
  all('script',head).forEach(el=>el.remove());
  q('meta[name=description]',head).content=data.intro;
  const safe=JSON.stringify(data).replaceAll('<','\\u003c');
  return `<!doctype html><html lang="${en?'en':'zh-CN'}">${head.outerHTML}<body><div id="root"></div>${q('#leafletLib').outerHTML}${q('#readerLib').outerHTML}<script>readTrip(${safe},${en})</script></body></html>`;
}
function downloads(){
  panel(t('带走这段旅行','Export this trip'),`<p>${t('网页内含当前行程、相册和离线路线示意。分享前请检查照片、日期与地点。','The page includes this itinerary, photos and an offline route sketch. Check private details before sharing.')}</p>
    <button id="html" class="choice">${icon('save')} ${t('下载独立网页','Download website')} <small>HTML</small></button>
    <button id="json" class="choice">${icon('save')} ${t('保存可编辑备份','Save editable backup')} <small>JSON</small></button>
    <button id="pdf" class="choice">${icon('print')} ${t('打印或另存为 PDF','Print or save PDF')}</button>`);
  q('#pdf').onclick=()=>{dialog.close(); window.print()};
  for(const kind of ['html','json'])q('#'+kind).onclick=async e=>{
    const b=e.currentTarget;
    b.disabled=true;
    try{
      const data=await embed(current);
      const html=kind==='html';
      saveFile(html?portable(data):JSON.stringify(data,null,2),html?'text/html;charset=utf-8':'application/json','TripCanvas.'+kind);
      dialog.close();
    }catch(ex){error(ex.message)}finally{b.disabled=false}
  };
}
function choose(){
  panel(t('选择旅行','Choose a trip'),samples(en).map((v,i)=>`<button class="choice" data-template="${i}"><img src="${v.photos[0].src}" alt=""><strong>${esc(v.title)}</strong><small>${v.days.length} ${t('天','days')}</small></button>`).join('')+
    (draft?`<button class="choice" id="restore">${icon('pen')} ${esc(draft.title)} <small>${t('本地草稿','Local draft')}</small></button><button id="forget">${t('清除本地草稿','Delete local draft')}</button>`:'')+
    `<button class="choice" id="newTrip">${icon('plus')} ${t('新建空白行程','Start from scratch')}</button>
    <button class="choice" id="fromAI">${icon('upload')} ${t('AI 行程或 JSON 备份','AI itinerary or JSON backup')}</button>`);
  all('[data-template]').forEach((b,i)=>b.onclick=()=>{example=i;current=samples(en)[i];paint()});
  q('#newTrip').onclick=()=>editTrip(blankTrip());
  q('#fromAI').onclick=imports;
  if(draft){
    q('#restore').onclick=()=>{current=clone(draft);example=null;paint()};
    q('#forget').onclick=async()=>{
      if(!confirm(t('确定删除浏览器中的草稿？','Delete the saved draft?')))return;
      try{await persist('delete');draft=null;choose()}catch{error(t('无法访问本地存储','Storage unavailable'))}
    };
  }
}
function imports(){
  const schema=JSON.stringify({title:t('海边一日','Coast day'),region:t('青岛','Qingdao'),date:'2027-05-08',intro:'',days:[{title:t('沿海散步','Shore walk'),stops:[{time:'09:00',end:'10:00',name:t('栈桥','Zhanqiao Pier'),lat:36.06,lng:120.32,note:''}]}]});
  const prompt=t('请把我的旅行计划按下列 JSON 格式整理。标题与每天的标题必填。按时间先后列出不重叠的站点，使用 24 小时制。坐标不确定时省略 lat 和 lng。仅输出 JSON，不含图片或链接。我的行程为：',
    'Format my plan as the JSON below. Include a trip title and a title per day. Sort non-overlapping stops by 24-hour time. Omit lat and lng if uncertain. Return only JSON without images or links. Here is my plan:');
  panel(t('导入行程','Import itinerary'),`<p>${t('复制提示词交给你使用的 AI，粘贴返回的 JSON，或打开本地备份。导入后可先编辑再保存。','Give the prompt to your AI tool, then paste its JSON or open a local backup. Review before saving.')}</p>
    <div class="inline"><button id="prompt" class="borderbtn">${t('复制 AI 提示词','Copy AI prompt')}</button><button id="sample">${t('填入示例','Try example')}</button>
    <button id="openFile">${t('选择文件','Open file')}</button><input hidden type="file" id="file" accept=".json,application/json"></div>
    <textarea id="paste" rows="10" aria-label="JSON" placeholder="${esc(schema)}"></textarea>`,
    `<button class="mainbtn" id="parse">${t('检查并编辑','Review import')} ${icon('next')}</button>`);
  const paste=q('#paste');
  q('#prompt').onclick=async e=>{
    const msg=schema+'\n'+prompt;
    try{const b=e.currentTarget;await navigator.clipboard.writeText(msg);b.textContent=t('已复制','Copied')}
    catch{window.prompt(t('复制以下文字','Copy this text'),msg)}
  };
  q('#sample').onclick=()=>paste.value=JSON.stringify(JSON.parse(schema),null,2);
  q('#openFile').onclick=()=>q('#file').click();
  q('#file').onchange=async e=>{
    const file=e.target.files[0];
    if(!file)return;
    if(file.size>25000000)return error(t('文件过大','File too large'));
    try{paste.value=await file.text()}catch{error(t('文件读取失败','Could not read file'))}
  };
  q('#parse').onclick=()=>{
    try{
      const obj=JSON.parse(paste.value.trim().replace(/^```(?:json)?\s*/i,'').replace(/```$/,''));
      editTrip(validate(obj));
    }catch(ex){error(ex instanceof SyntaxError?t('JSON 格式错误，请检查引号和逗号。','Invalid JSON. Check quotes and commas.'):ex.message)}
  };
}
async function localPhoto(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>16000000)
    throw Error(t('请选择 16 MB 内的 JPG、PNG 或 WebP','Use JPG, PNG or WebP under 16 MB'));
  const img=await createImageBitmap(file);
  const ratio=Math.min(1,1800/Math.max(img.width,img.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(img.width*ratio)); canvas.height=Math.max(1,Math.round(img.height*ratio));
  canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
  img.close();
  return {src:canvas.toDataURL('image/jpeg',.83)};
}
function pickLocation(stop,work,apply) {
  const modal=document.createElement('dialog');
  modal.className='wide';
  modal.innerHTML=`<div class="dialogtop"><h2>${t('点击地图选点','Click a location')}</h2>
    <button aria-label="${t('关闭','Close')}">${icon('close')}</button></div>
    <div id="picker"></div><div class="panelFoot"><small></small>
    <button class="mainbtn" disabled>${t('使用此位置','Use location')}</button></div>`;
  document.body.append(modal);
  modal.showModal();
  const point=stop.lat!=null&&stop.lng!=null?stop:work.days.flatMap(d=>d.stops).find(s=>s.lat!=null&&s.lng!=null);
  const map=L.map(q('#picker',modal),{zoomAnimation:false,attributionControl:false});
  L.control.attribution({prefix:'Leaflet'}).addTo(map);
  map.setView(point?[point.lat,point.lng]:[30,80],point?11:2);
  const hint=q('small',modal);
  hint.textContent=t('放大后选择地点，再确认。','Zoom in, select a point and confirm.');
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
    maxZoom:18,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).on('tileerror',()=>hint.textContent=t('部分地图未加载，可关闭后填写坐标。','Tiles unavailable. You can enter coordinates manually.')).addTo(map);
  const use=q('.mainbtn',modal);
  let marker;
  function mark(lat,lng) {
    if(Math.abs(lat)>85)return;
    if(marker)marker.remove();
    marker=L.circleMarker([lat,lng],{color:'#fff',weight:3,fillColor:'#ce3f1a',fillOpacity:1,radius:10}).addTo(map);
    hint.textContent=lat.toFixed(5)+', '+lng.toFixed(5);
    use.disabled=false;
    use.onclick=()=>{modal.close();apply(+lat.toFixed(5),+lng.toFixed(5))};
  }
  if(point===stop)mark(stop.lat,stop.lng);
  map.on('click',e=>{const {lat,lng}=e.latlng.wrap();mark(lat,lng)});
  q('button',modal).onclick=()=>modal.close();
  modal.onclose=()=>{map.remove();modal.remove()};
}
function editTrip(input) {
  const work=clone(input);
  let day=0,dirty=false;
  panel(t('编辑行程','Trip editor'),`<div id="overview"></div>
    <div class="editTitle"><h3>${t('旅行照片','Photos')}</h3><button id="addPic">${icon('plus')} ${t('添加照片','Add photos')}</button>
    <input id="pics" hidden type="file" accept="image/jpeg,image/png,image/webp" multiple></div>
    <div id="strip"></div>
    <div class="editTitle"><h3>${t('每日行程','Daily plan')}</h3><button id="addDay">${icon('plus')} ${t('加一天','Add day')}</button></div>
    <div id="editTabs"></div><div id="events"></div>`,
    `<button id="save" class="mainbtn">${t('保存并预览','Save & preview')} ${icon('arrow')}</button>`,true);
  const discard=()=>!dirty||confirm(t('放弃还未保存的修改？','Discard unsaved changes?'));
  q('#cancel').onclick=()=>{if(discard())dialog.close()};
  dialog.oncancel=e=>{if(!discard())e.preventDefault()};
  function field(obj,key,label,type='text',container) {
    const tag=type==='textarea'?'textarea':'input';
    const node=document.createElement('label');
    node.innerHTML=`${label}<${tag} name="${key}" ${tag==='input'?'type="'+type+'"':''} ${type==='number'?'step="any"':''}></${tag}>`;
    const el=q(tag,node);
    el.value=obj[key]??'';
    el.oninput=()=>{
      obj[key]=type==='number'?(el.value===''?null:el.valueAsNumber):el.value;
      dirty=true;
    };
    container.append(node);
  }
  const overview=q('#overview');
  field(work,'title',t('旅行标题','Trip title'),'text',overview);
  field(work,'date',t('出发日期','Start date'),'date',overview);
  field(work,'region',t('目的地','Destination'),'text',overview);
  field(work,'intro',t('简介','Introduction'),'textarea',overview);
  function strip(){
    q('#strip').innerHTML=work.photos.map((p,i)=>`<div><img alt="" src="${esc(p.src)}"><button data-remove="${i}" aria-label="${t('移除','Remove')} ${i+1}">${icon('close')}</button><button data-first="${i}" ${i?'':'disabled'}>${i?t('设封面','Set cover'):t('封面','Cover')}</button></div>`).join('');
    all('[data-remove]').forEach((b,i)=>b.onclick=()=>{work.photos.splice(i,1);dirty=true;strip()});
    all('[data-first]').forEach((b,i)=>b.onclick=()=>{work.photos.unshift(...work.photos.splice(i,1));dirty=true;strip()});
  }
  strip();
  q('#addPic').onclick=()=>q('#pics').click();
  q('#pics').onchange=async e=>{
    const fileInput=e.target,save=q('#save'),add=q('#addPic');
    save.disabled=add.disabled=true;
    try{
      for(const f of fileInput.files){
        if(work.photos.length>=12)throw Error(t('最多 12 张','Limit 12 photos'));
        const picture=await localPhoto(f);
        if(!add.isConnected)return;
        work.photos.push(picture);dirty=true;strip();
      }
    }catch(ex){error(ex.message)}
    finally{fileInput.value='';save.disabled=add.disabled=false}
  };
  function days(){
    const d=work.days[day];
    q('#editTabs').innerHTML=work.days.map((_,i)=>`<button aria-pressed="${i===day}">${t('第 '+(i+1)+' 天','Day '+(i+1))}</button>`).join('');
    all('#editTabs button').forEach((b,i)=>{b.onclick=()=>{day=i;days()};if(day===i)b.scrollIntoView({block:'nearest',inline:'nearest'})});
    const events=q('#events');
    events.innerHTML=`<div class="editTitle" id="heading"><button id="delDay" ${work.days.length===1?'disabled':''}>${t('删除这天','Delete day')}</button></div>`;
    field(d,'title',t('当日主题','Day title'),'text',q('#heading'));
    q('#delDay').onclick=()=>{
      if(confirm(t('移除这一天和所有站点？','Remove this day and its stops?'))){
        work.days.splice(day,1);day=Math.max(0,day-1);dirty=true;days();
      }
    };
    const meta=document.createElement('div');
    meta.className='metaFields';
    field(d,'hotel',t('住宿','Lodging'),'text',meta);
    field(d,'meals',t('用餐','Meals'),'text',meta);
    field(d,'tip',t('当天提示','Day notes'),'text',meta);
    events.append(meta);
    d.stops.forEach((s,i)=>{
      const card=document.createElement('fieldset');
      card.innerHTML=`<legend>${t('站点 ','Stop ')}${i+1}</legend><button class="del" ${d.stops.length===1?'disabled':''}>${t('移除','Remove')}</button>`;
      field(s,'name',t('活动或地点','Activity or place'),'text',card);
      field(s,'time',t('开始','From'),'time',card);
      field(s,'end',t('结束（可选）','End (optional)'),'time',card);
      field(s,'note',t('备注','Note'),'text',card);
      field(s,'lat',t('纬度（可选）','Latitude'),'number',card);
      field(s,'lng',t('经度（可选）','Longitude'),'number',card);
      field(s,'place',t('地图地点名（可选）','Map label (optional)'),'text',card);
      const category=document.createElement('label');
      category.textContent=t('活动类别','Category');
      const select=document.createElement('select');
      Object.entries(categories).forEach(([id,[zh,english]])=>select.add(new Option(t(zh,english),id)));
      select.value=s.category||'sight';
      select.onchange=()=>{s.category=select.value;dirty=true};
      category.append(select);
      card.append(category);
      const flags=document.createElement('div');
      flags.className='flags';
      for(const [key,title] of [['optional',t('自选','Optional')],['nextDay',t('次日开始','Starts next day')],
        ['byAir',t('飞抵此站','Arrive by air')],['startHere',t('当天也从此处出发','Also start here')]]){
        const check=document.createElement('input');
        check.type='checkbox';
        check.checked=!!s[key];
        check.name=key;
        check.onchange=()=>{s[key]=check.checked;dirty=true};
        const flag=document.createElement('label');
        flag.append(check,title);flags.append(flag);
      }
      card.append(flags);
      if(location.protocol!=='file:'){
        const picker=document.createElement('button');
        picker.className='pick';
        picker.innerHTML=icon('pin')+t('地图选点（联网）','Pick on map (online)');
        picker.onclick=()=>pickLocation(s,work,(lat,lng)=>{
          s.lat=lat;s.lng=lng;dirty=true;
          q('[name=lat]',card).value=lat;
          q('[name=lng]',card).value=lng;
        });
        card.append(picker);
      }
      q('.del',card).onclick=()=>{d.stops.splice(i,1);dirty=true;days()};
      events.append(card);
    });
    events.insertAdjacentHTML('beforeend',`<button id="addStop" class="borderbtn">${icon('plus')}${t('添加站点','Add stop')}</button>`);
    q('#addStop').onclick=()=>{
      if(d.stops.length>=40)return error(t('每天最多 40 站','Limit 40 stops per day'));
      const last=d.stops.at(-1);
      const time=last.end||String(Math.min(23,Number(last.time.slice(0,2))+1)).padStart(2,'0')+':00';
      d.stops.push({...blankStop(),time,nextDay:!!last.nextDay||!!(last.end&&last.end<last.time)});dirty=true;days();
      all('input[name=name]').at(-1).focus();
    };
  }
  q('#addDay').onclick=()=>{
    if(work.days.length>=60)return error(t('最多 60 天','Limit 60 days'));
    day=work.days.push(blankDay())-1;dirty=true;days();q('#heading input').focus();
  };
  days();
  q('.body',dialog).scrollTop=0;
  q('#save').onclick=async e=>{
    try{
      const clean=validate(work);
      if(draft&&(example!==null||input!==current)&&!confirm(t('保存将替换上次的本地草稿，继续？','Replace your last saved draft?')))return;
      e.currentTarget.disabled=true;
      let stored=true;
      try{await persist('put',clean)}catch{stored=false}
      current=draft=clean;example=null;paint();
      toast(stored?t('已保存到此浏览器','Saved in this browser'):t('存储不可用，请导出备份','Storage unavailable. Export a backup.'));
    }catch(ex){error(ex.message)}
  };
}
function paint(){
  dialog.close();
  readTrip(current,en,{
    autoMap:example===0||example===1,
    language(){en=!en;if(example!==null)current=samples(en)[example];paint()},
    templates:choose,edit:()=>editTrip(current),create:()=>editTrip(blankTrip()),
    importTrip:imports,download:downloads
  });
  window.scrollTo(0,0);
}
paint();
persist('get').then(item=>{
  if(!item||draft)return;
  draft=validate(item);
  toast(t('可在「切换旅行」中恢复本地草稿','Resume your draft under Explore trips'));
}).catch(()=>{});
