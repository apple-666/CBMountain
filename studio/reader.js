const repo='https://github.com/apple-666/CBMountain';
const esc=value=>String(value??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const q=(s,el=document)=>el.querySelector(s);
const all=(s,el=document)=>[...el.querySelectorAll(s)];
const icons={
  expand:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/>',
  pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1116 0Z"/><circle cx="12" cy="10" r="2.6"/>',
  pen:'<path d="m4 16 13-13 4 4L8 20l-5 1zM14 6l4 4"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18"/>',
  down:'<path d="m6 9 6 6 6-6"/>', next:'<path d="m9 5 7 7-7 7"/>',prev:'<path d="m15 5-7 7 7 7"/>',
  arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>', plus:'<path d="M4 12h16M12 4v16"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>', print:'<path d="M6 9V3h12v6M6 18H3V9h18v9h-3M6 14h12v7H6z"/>',
  star:'<path d="m12 2 3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1z"/>',
  save:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  map:'<path d="M3 6 9 3l6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5"/>'
};
const icon=id=>`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" aria-hidden="true">${icons[id]}</svg>`;
const brand=`<a class="brand" href="#top"><svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="11" fill="#f55832"/><path d="m5 29 11-19 6 10 4-6 10 15h-7l-4-6-4 6-5-9-5 9z" fill="white"/><circle cx="23" cy="9" r="3" fill="#ffdc91"/></svg>TripCanvas</a>`;
let activeMap;
function readTrip(trip,en,studio=null) {
  const t=(zh,english)=>en?english:zh;
  const label=i=>t('第 '+(i+1)+' 天','Day '+(i+1));
  const date=(n,year=false)=>{
    if(!trip.date) return '';
    const d=new Date(trip.date+'T12:00Z');
    d.setUTCDate(d.getUTCDate()+n);
    return d.toLocaleDateString(en?'en-US':'zh-CN',{year:year?'numeric':undefined,month:'short',day:'numeric',timeZone:'UTC'});
  };
  document.documentElement.lang=en?'en':'zh-CN';
  document.title=trip.title+' · TripCanvas';
  if(activeMap) activeMap.remove();
  activeMap=null;
  const root=q('#root');
  const {days,photos:album}=trip;
  const button=(key,text,cls='')=>`<button id="${key}" class="${cls}" type="button">${text}</button>`;
  const direction=(dir,key)=>`<button id="${key}" aria-label="${dir==='next'?t('下一张','Next photo'):t('上一张','Previous photo')}">${icon(dir)}</button>`;
  const stamp=days.length>1?date(0,true)+' — '+date(days.length-1):date(0,true);
  const credits=album.filter(p=>p.work).map(p=>`<li><a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(p.work)}">${esc(p.by)} · ${esc(p.work.replaceAll('_',' '))}</a> · <a href="https://creativecommons.org/${p.license.startsWith('zero')?'publicdomain':'licenses'}/${esc(p.license)}/">CC ${esc(p.license.toUpperCase())}</a></li>`).join('');
  const count=days.reduce((n,d)=>n+d.stops.length,0);
  const image=album.length?`<img id="cover" src="${esc(album[0].src)}" alt="" fetchpriority="high">`:'';
  const stopList=(day,printOnly=false)=>(printOnly?day.stops:dailyStops(day)).map((stop,i)=>{
    const clock=period(stop,en);
    const content=`<span class="duration">${clock}</span><span class="point">${i+1}</span><span class="stopcopy"><b>${esc(printOnly?stop.name:stop.place||stop.name)}</b><span>${esc(stop.note)}</span></span>`;
    return printOnly?`<div class="stop">${content}</div>`:`<button class="stop" data-stop="${i}">${content}</button>`;
  }).join('');
  root.innerHTML=`
    <header id="top"><div class="wrap bar">
      ${brand}
      ${studio?button('templates',t('切换旅行','Explore trips')+icon('down')):''}
      ${studio?button('quickAI',t('AI 导入','AI import')):''}
      <div class="actions">
        ${button('lang',t('EN','中文'))}
        ${studio?`<a class="github" href="${repo}" target="_blank" rel="noopener">${icon('star')} GitHub</a>`:''}
        ${studio?button('edit',icon('pen')+t('编辑行程','Edit trip'),'mainbtn')+button('download',icon('save')+t('导出','Export'),'borderbtn'):button('paper',icon('print')+t('打印','Print'),'borderbtn')}
      </div>
    </div></header>
    <main>
      <section class="cover ${image?'':'plain'}">${image}<div class="veil"></div>
        <div class="wrap content">
          <div class="place">${trip.region?icon('pin')+esc(trip.region):''}</div>
          <h1>${esc(trip.title)}</h1>
          <p>${esc(trip.intro)}</p>
          <div class="facts">${icon('calendar')}${stamp?esc(stamp)+'<i></i>':''}${days.length} ${t('天',days.length===1?'day':'days')}<i></i>${count} ${t('项安排',count===1?'activity':'activities')}</div>
          <div class="controls">
            ${button('timelineOpen',icon('clock')+t('详细时间线','Detailed timeline'),'whitebtn')}
            ${button('dailyRoute',icon('map')+t('高德每日路线','Daily AMap routes'),'glass')}
            ${studio?button('create',icon('plus')+t('制作我的旅行','Create my trip'),'glass'):''}
          </div>
        </div>
        ${album.length>1?`<div class="carousel">${direction('prev','before')}<span id="slide">01 / ${String(album.length).padStart(2,'0')}</span>${direction('next','after')}</div>`:''}
      </section>
      <div class="wrap" id="journey">
        <div class="journeyHead"><h2>${t('旅行日程','Itinerary')}</h2><div>
        ${button('dayDetail',icon('clock')+t('详细时间线','Timeline'))}
        ${studio?button('importTrip',icon('upload')+t('AI 行程导入','Import AI plan')):''}
        ${button('printTrip',icon('print')+t('打印行程','Print plan'))}</div></div>
        <div class="dayTabs" role="group" aria-label="${t('选择天数','Select a day')}">
          ${days.map((d,i)=>`<button data-day="${i}"><b>${label(i)}</b> ${esc(d.title)}</button>`).join('')}
        </div>
        <div class="split">
          <section id="schedule" aria-live="polite"></section>
          <div class="mapSide">
            <div class="mapSwitch">
              ${button('amap',icon('map')+t('高德路线','AMap routes'))}
              ${button('sketch',t('站点示意','Stop order'))}
            </div>
            <p id="flights"></p>
            <dialog id="amapArea" aria-label="${t('当日高德路线','AMap day route')}">
              <div class="mapTitle"><strong id="routeTitle"></strong>
              ${button('expandRoute',icon('expand')+t('放大地图','Expand map'))}</div>
              <div class="legBar"><select id="leg" aria-label="${t('选择路段','Route segment')}"></select>
              <a id="external" target="_blank" rel="noopener noreferrer">${t('高德打开','Open AMap')} ↗</a></div>
              <div id="embed"></div>
            </dialog>
            <div id="sketchArea">
            <div class="mapHead"><span>${icon('map')} ${t('站点顺序','Stop order')}</span>${button('tiles',t('加载街道底图','Load street map'))}</div>
            <div id="map"></div>
            <small id="hint"></small></div>
            <nav id="routeStops" aria-label="${t('按站点查看路线','Route by stop')}"></nav>
            <div id="selection"></div>
            <small id="mapNotice"></small>
          </div>
        </div>
      </div>
      ${album.length?`<section class="wrap album"><h2>${t('沿途影像','Photo journal')}</h2><div class="pictures">${album.map((p,i)=>`<button aria-label="${t('放大照片','View photo')} ${i+1}" data-photo="${i}"><img loading="lazy" src="${esc(p.src)}" alt="${esc(p.by||trip.title)}"></button>`).join('')}</div></section>`:''}
      <section class="printOnly">${days.map((day,i)=>`<section><h2>${label(i)}　${esc(day.title)}　${date(i)}</h2>${summary(day)}${stopList(day,true)}</section>`).join('')}</section>
    </main>
    <footer class="wrap">${brand}<a href="${repo}">${t('在 GitHub 上查看源码','Source on GitHub')}</a>
      ${credits?`<details><summary>${t('照片来源与许可','Photo credits')}</summary><ul>${credits}</ul></details>`:''}
    </footer>
    <dialog id="timeline" aria-label="${t('详细时间线','Detailed timeline')}"></dialog>
    <div id="printGrid"></div>
    <dialog id="light"><button id="dismiss" aria-label="${t('关闭','Close')}">${icon('close')}</button><img alt=""><div>${direction('prev','back')}<span></span>${direction('next','forward')}</div></dialog>`;

  q('#lang').onclick=()=>studio ? studio.language() : readTrip(trip,!en);
  q('#printTrip').onclick=()=>window.print();
  if(studio) {
    q('#quickAI').onclick=studio.importTrip;
    for(const name of ['templates','edit','download','create','importTrip']) q('#'+name).onclick=studio[name];
  } else q('#paper').onclick=()=>window.print();
  let photo=0;
  function show(i) {
    photo=(i+album.length)%album.length;
    const open=q('#light').open;
    (open?q('#light img'):q('#cover')).src=album[photo].src;
    const indicator=open?q('#light span'):q('#slide');
    if(indicator) indicator.textContent=String(photo+1).padStart(2,'0')+' / '+String(album.length).padStart(2,'0');
  }
  if(q('#before')) {
    q('#before').onclick=()=>show(photo-1);
    q('#after').onclick=()=>show(photo+1);
  }
  const light=q('#light');
  all('[data-photo]').forEach((b,i)=>b.onclick=()=>{light.showModal(); show(i)});
  q('#dismiss').onclick=()=>light.close();
  light.onclose=()=>show(photo);
  q('#back').onclick=()=>show(photo-1);
  q('#forward').onclick=()=>show(photo+1);
  light.onkeydown=e=>{if(e.key==='ArrowLeft')show(photo-1);if(e.key==='ArrowRight')show(photo+1)};
  let street=false, markers, group, arrange;

  const tiles=q('#tiles');
  const hint=q('#hint');
  const mapEl=q('#map');
  const map=L.map(mapEl,{scrollWheelZoom:false,attributionControl:false,zoomSnap:0.25,minZoom:1,maxZoom:18});
  activeMap=map;
  L.control.attribution({prefix:'<a href="https://leafletjs.com">Leaflet</a>'}).addTo(map);
  group=L.layerGroup().addTo(map);
  const leaders=L.layerGroup().addTo(map);
  map.on('zoomend',()=>arrange?.());
  map.on('moveend',placeLabels);
  function placeLabels(){
    if(!markers||!mapEl.clientWidth)return;
    const bounds=mapEl.getBoundingClientRect();
    const pins=markers.filter(Boolean).map(m=>m.getElement()).filter(Boolean);
    const boxes=pins.map(pin=>pin.getBoundingClientRect());
    const labels=pins.map((pin,i)=>({el:q('.pinLabel',pin),box:boxes[i],chosen:pin.classList.contains('chosen')}));
    for(const {el} of labels)el.hidden=false;
    for(const {el,box,chosen} of labels.sort((a,b)=>b.chosen-a.chosen)){
      const w=el.offsetWidth,h=el.offsetHeight,x=box.x+box.width/2,y=box.y+box.height/2;
      const offsets=[[-w/2,-22-h],[-w/2,22],[22,-h/2],[-22-w,-h/2],
        [0,-22-h],[-w,-22-h],[0,22],[-w,22]];
      const free=offsets.find(([dx,dy])=>{
        const left=x+dx,top=y+dy,right=left+w,bottom=top+h;
        return left>=bounds.left+4&&right<=bounds.right-4&&top>=bounds.top+4&&bottom<=bounds.bottom-18&&
          !(left<bounds.left+50&&top<bounds.top+88)&&
          boxes.every(r=>left>=r.right+2||right<=r.left-2||top>=r.bottom+2||bottom<=r.top-2);
      });
      if(!free){el.hidden=true;continue}
      const [dx,dy]=free;
      el.style.transform=`translate(${dx}px,${dy}px)`;
      el.classList.toggle('active',chosen);
      boxes.push({left:x+dx,top:y+dy,right:x+dx+w,bottom:y+dy+h});
    }
  }
  const observer=new ResizeObserver(()=>map.invalidateSize());
  observer.observe(mapEl);
  map.on('unload',()=>observer.disconnect());
  const tip=t('连线仅示意顺序，不用于导航。街道底图由 OpenStreetMap 提供，加载时会联网。','Lines show order, not directions. Street tiles load from OpenStreetMap online.');
  const file=location.protocol==='file:';
  if(file) tiles.hidden=true;
  tiles.onclick=()=>{
    if(street)return;
    street=true;
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      maxZoom:18,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).on('tileerror',()=>{hint.textContent=t('街道底图未加载，可继续查看路线。','Tiles unavailable. The route is still visible.')}).addTo(map);
    tiles.hidden=true;
  };
  let currentDay=0;
  const routes=routeUI(t,()=>dayView(currentDay,false));
  function dayView(index,openRoute) {
    currentDay=index;
    const day=days[index];
    const stops=dailyStops(day);
    q('#routeTitle').textContent=label(index)+' · '+day.title;
    routes.update(stops,openRoute,i=>select(i,false));
    const rail=q('#routeStops');
    rail.innerHTML=stops.map((s,i)=>s.lat==null?'':`<button data-pin="${i}"><span>${i+1}</span>${esc(s.place||s.name)}</button>`).join('');
    rail.hidden=!rail.childElementCount;
    all('[data-pin]',rail).forEach(b=>b.onclick=()=>select(+b.dataset.pin,true));
    const mainland=stops.some(s=>s.lat!=null&&s.lng>=73&&s.lng<=135&&s.lat>=18&&s.lat<=54&&s.lng<=(s.lat<38?123:135));
    q('#dailyRoute').innerHTML=icon('map')+(mainland&&!q('#amap').disabled?t('高德每日路线','Daily AMap routes'):t('查看每日路线','Daily routes'));
    q('#dailyRoute').onclick=()=>{
      if(mainland&&!q('#amap').disabled)routes.show();
      q('#journey').scrollIntoView();
    };
    all('[data-day]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    q('#schedule').innerHTML=`<h3>${esc(day.title)} <small>${date(index)}</small></h3><div class="dayNotes">${summary(day)}</div>${stopList(day)}`;
    arrange=null;
    markers=[];
    group.clearLayers();
    const coords=stops.map(s=>s.lat==null?null:[s.lat,s.lng]);
    const points=coords.filter(Boolean);
    hint.textContent=file?t('离线示意图。连线仅表示顺序。','Offline sketch. Lines show stop order.'):tip;
    if(points.length<stops.length)hint.textContent=t('仅标注已填写坐标的地点。','Only geotagged stops are plotted. ')+hint.textContent;
    mapEl.hidden=!points.length;
    tiles.hidden=street || file || !points.length;
    if(points.length&&!q('#sketchArea').hidden) {
      map.invalidateSize();
      map.fitBounds(points,{padding:[38,38],maxZoom:15,animate:false});
      L.polyline(points,{color:'#ed512f',weight:3,dashArray:'6 7',interactive:false}).addTo(group);
    }
    function select(i,pan) {
      const s=stops[i];

      all('[data-stop]').forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
      all('[data-pin]',rail).forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.pin===i)));
      const pin=q('[aria-pressed=true]',rail);
      if(pin)rail.scrollLeft=pin.offsetLeft-(rail.clientWidth-pin.offsetWidth)/2;
      if(pan&&routes.focus(s)&&matchMedia('(max-width:820px)').matches)
        q('#amapArea').scrollIntoView({block:'nearest'});
      markers.forEach((m,k)=>{m.getElement().classList.toggle('chosen',k===i);m.setZIndexOffset(k===i?1000:0)});
      placeLabels();
      if(pan&&markers[i])map.panInside(markers[i].getLatLng(),{padding:[32,32],animate:false});
      const link=coords[i]?`https://www.openstreetmap.org/?mlat=${s.lat}&mlon=${s.lng}#map=15/${s.lat}/${s.lng}`:`https://www.openstreetmap.org/search?query=${encodeURIComponent(s.name)}`;
      const url=coords[i]&&mainland?`https://uri.amap.com/marker?position=${s.lng},${s.lat}&coordinate=wgs84&name=${amapName(s)}&src=TripCanvas`:link;
      q('#selection').innerHTML=`<b>${i+1}. ${esc(s.place||s.name)}</b><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${url===link?t('打开地图','Open map'):t('高德定位','AMap pin')} ↗</a>`;
    }
    // Fit and lay out Leaflet markers only when the sketch has a visible size.
    all('[data-stop]').forEach((b,i)=>b.onclick=()=>select(i,true));
    if(q('#sketchArea').hidden){select(routes.first(),false);return}
    coords.forEach((pos,i)=>{
      if(!pos)return;
      const mark=L.marker(pos,{title:stops[i].name,icon:L.divIcon({className:'dot',html:`${i+1}<span class="pinLabel">${esc(stops[i].place||stops[i].name)}</span>`,iconSize:[32,32]})});
      markers[i]=mark.addTo(group).on('click',()=>select(i,false));
    });
    // Keep close stops separately selectable without changing the actual route.
    arrange=()=>{
      leaders.clearLayers();
      const occupied=[];
      const size=map.getSize();
      markers.forEach((marker,i)=>{
        const point=map.latLngToContainerPoint(coords[i]);
        let pin=point;
        const room=p=>occupied.every(other=>Math.max(Math.abs(other.x-p.x),Math.abs(other.y-p.y))>=36);
        if(!room(point)){
          for(let r=40;r<=280;r+=40){
            let found=false;
            for(let angle=0;angle<2*Math.PI;angle+=Math.PI/8){
              const next=point.add([r*Math.cos(angle),r*Math.sin(angle)]);
              if(next.x<18||next.x>size.x-18||next.y<18||next.y>size.y-18||!room(next))continue;
              pin=next;found=true;break;
            }
            if(found)break;
          }
        }
        occupied.push(pin);
        const location=map.containerPointToLatLng(pin);
        marker.setLatLng(location);
        if(pin!==point)L.polyline([coords[i],location],{color:'#274d5f',weight:1.5,interactive:false}).addTo(leaders);
      });
      placeLabels();
    };
    arrange();
    select(0,false);
  }
  all('[data-day]').forEach((b,i)=>b.onclick=()=>dayView(i));
  timelineUI({days,en,t,label,date,active:()=>currentDay,showDay(i){
    dayView(i);
    q('[data-day][aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'});
    q('#journey').scrollIntoView();
  }});
  const day=Number(new URLSearchParams(location.search).get('day'))-1;
  const initial=studio?.autoMap&&Number.isInteger(day)&&days[day]?day:0;
  dayView(initial,!!studio?.autoMap&&!file&&navigator.onLine);
  if(initial)q('.dayTabs').scrollLeft=q('[data-day][aria-pressed=true]').offsetLeft-24;
}
