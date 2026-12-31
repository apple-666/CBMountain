// One model for the editor, website, print layout and offline reader.
const categories={
  rest:['休整','Rest','#536982'], taxi:['市内交通','Local transit','#0c7896'],
  flight:['航班','Flight','#4257bc'], bus:['大巴','Coach','#076762'],
  sight:['游览','Sightseeing','#157343'], meal:['餐饮','Meals','#a25011'],
  spa:['温泉','Spa','#a43b65'], hotel:['住宿','Lodging','#6944ae'],
  free:['自由活动','Free time','#9a421d'], walk:['漫步','Walking','#356a19'],
  sleep:['睡眠','Sleep','#324368']
};
function minute(time) {return Number(time.slice(0,2))*60+Number(time.slice(3))}
function rangeFor(s){
  const start=minute(s.time)+(s.nextDay?1440:0);
  let end=s.end?minute(s.end)+(s.nextDay?1440:0):start;
  if(end<start)end+=1440;
  return {start,end};
}
function timeLabel(m,en){
  return (m>=1440?(en?' +1 ':'次日 '):'')+String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
}
function period(s,en){
  if(!s.time)return en?'Start':'出发';
  const {start,end}=rangeFor(s);
  return timeLabel(start,en)+(s.end?' – '+timeLabel(end,en):'');
}
function dailyStops(day){
  const points=day.stops.filter(s=>s.lat!=null);
  const stops=points.some(s=>s.place)?points:[...day.stops];
  const origin=points.find(s=>s.startHere);
  if(origin&&origin!==stops[0])stops.unshift({...origin,time:'',end:'',note:'',byAir:false});
  return stops;
}
function summary(day){
  return [day.hotel,day.meals,day.tip].filter(Boolean).map(line=>`<p>${esc(line)}</p>`).join('');
}
function timelineUI({days,en,t,label,date,showDay,active}){
  const panel=q('#timeline');
  const entries=days.flatMap(d=>d.stops.map(rangeFor));
  const begin=Math.max(0,Math.floor(Math.min(...entries.map(r=>r.start))/60)*60-30);
  const finish=Math.ceil(Math.max(...entries.map(r=>Math.max(r.end,r.start+15)))/60)*60;
  const span=finish-begin;
  const colors=['#334faf','#0a7188','#7043ad','#a04f16'];
  const ticks=[];
  for(let m=Math.ceil(begin/60)*60;m<finish;m+=60)ticks.push(m);
  function scale(){
    return `<div class="scale"><b>${t('时间','Time')}</b><div class="hours">${ticks.map(m=>`<time style="top:${100*(m-begin)/span}%">${timeLabel(m,en).replace('次日 ','⁺¹ ')}</time>`).join('')}</div></div>`;
  }
  function lane(d,i){
    return `<section class="lane" style="--tone:${colors[i%4]}">
      <div class="laneTitle"><b>${label(i)}　${date(i)}</b><h3>${esc(d.title)}</h3>${summary(d)}</div>
      <div class="hours">${ticks.map(m=>`<i style="top:${100*(m-begin)/span}%"></i>`).join('')}
      ${d.stops.map((s,j)=>{
        const {start,end}=rangeFor(s);
        const [zh,english,color]=categories[s.category||'sight'];
        const text=period(s,en)+' · '+t(zh,english)+' · '+s.name+(s.optional?t('（自选）',' (optional)'):'');
        return `<button class="block${s.optional?' opt':''}${s.end?'':' instant'}" data-lane="${i}" data-activity="${j}" aria-label="${esc(text)}" title="${esc(text+' '+(s.note||''))}" style="top:${(start-begin)*100/span}%;height:${Math.max(end-start,1)*100/span}%;--cat:${color}">
          <strong>${timeLabel(start,en)}　${esc(s.name)}</strong>
          ${s.note&&end-start>=36?`<small>${esc(s.note)}</small>`:''}
          ${end-start>=60?`<time>${timeLabel(end,en)}</time>`:''}</button>`;
      }).join('')}</div></section>`;
  }
  function open(){
    panel.innerHTML=`<div class="tlHead">
        <h2>${t('详细时间线','Detailed timeline')}</h2>
        <button id="tlPrint">${icon('print')}${t('打印','Print')}</button>
        <button id="tlClose" aria-label="${t('关闭','Close')}">${icon('close')}</button>
      </div>
      <div class="tlNav">${days.map((d,i)=>`<button data-jump="${i}">${label(i)}</button>`).join('')}
        <button id="zoomTime">${t('放大时间轴','Zoom in')}</button>
      </div>
      <div class="legend">${Object.values(categories).map(([zh,english,color])=>`<span style="--cat:${color}">${t(zh,english)}</span>`).join('')}<em>${t('虚线为自选','Dashed = optional')}</em></div>
      <div class="tlBoard" style="--span:${span};--cols:${Math.min(4,days.length)}">${scale()}${days.map(lane).join('')}</div>
      <div class="tlBottom"><div id="detail" aria-live="polite"></div><button id="showRoute" class="mainbtn">${icon('map')}${t('当日路线','Day route')}</button></div>`;
    panel.showModal();
    const board=q('.tlBoard',panel),lanes=all('.lane',board);
    let index=active();
    function select(i,j,jump=false){
      index=i;
      const day=days[i],s=day.stops[j];
      const [zh,eng]=categories[s.category||'sight'];
      const btn=q(`[data-activity="${j}"]`,lanes[i]);
      q('.block[aria-pressed=true]',board)?.removeAttribute('aria-pressed');
      btn.setAttribute('aria-pressed','true');
      all('[data-jump]',panel).forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
      q('#detail').innerHTML=`<b>${label(i)} · ${period(s,en)} · ${t(zh,eng)} · ${esc(s.name)} ${s.optional?t('（自选）','(optional)'):''}</b><p>${esc(s.note||day.tip||'')}</p>`;
      if(jump){
        board.scrollLeft=lanes[i].offsetLeft-lanes[0].offsetLeft;
        board.scrollTop=Math.max(0,btn.offsetTop-42);
        q('[aria-pressed=true]',q('.tlNav')).scrollIntoView({block:'nearest',inline:'nearest'});
      }
    }
    select(index,0,true);
    all('[data-jump]',panel).forEach((b,i)=>b.onclick=()=>select(i,0,true));
    board.onclick=e=>{
      const b=e.target.closest('.block');
      if(b)select(+b.dataset.lane,+b.dataset.activity);
    };
    q('#zoomTime').onclick=e=>{
      const top=board.scrollTop;
      const large=board.classList.toggle('zoomed');
      e.currentTarget.textContent=large?t('缩小时间轴','Zoom out'):t('放大时间轴','Zoom in');
      board.scrollTop=top*(large?2:0.5);
    };
    q('#showRoute').onclick=()=>{panel.close();showDay(index)};
    q('#tlClose').onclick=()=>panel.close();
    q('#tlPrint').onclick=()=>{
      const printed=q('#printGrid');
      printed.innerHTML='';
      for(let i=0;i<days.length;i+=4){
        const chunk=days.slice(i,i+4);
        printed.insertAdjacentHTML('beforeend',`<div class="tlSheet">
          <h2>${esc(document.title)}</h2>
          <div class="tlBoard" style="--cols:${chunk.length}">${scale()}${chunk.map((d,j)=>lane(d,i+j)).join('')}</div>
        </div>`);
      }
      document.body.classList.add('printingGrid');
      const cleanup=()=>{document.body.classList.remove('printingGrid');printed.innerHTML=''};
      window.addEventListener('afterprint',cleanup,{once:true});
      panel.addEventListener('close',cleanup,{once:true});
      window.print();
    };
  }
  q('#timelineOpen').onclick=open;
  q('#dayDetail').onclick=open;
}

// The editor stores WGS84 points. AMap's driving embed uses GCJ-02.
function amapPoint(s){
  return gcoord.transform([s.lng,s.lat],gcoord.WGS84,gcoord.GCJ02).map(n=>n.toFixed(6)).join(',');
}
function amapName(s){
  return encodeURIComponent((s.place||s.name).replace(/[,;#&?=+]/g,' ').slice(0,60));
}
function amapLink(stops,embed=true){
  const point=s=>amapPoint(s)+','+amapName(s);
  const via=stops.slice(1,-1).map(point).join(';');
  const path=embed?'https://www.amap.com/ssr/embed/dir?platform=pc&type=car&policy=1':'https://uri.amap.com/navigation?mode=car&callnative=0';
  return path+'&src=TripCanvas&from='+point(stops[0])+'&to='+point(stops.at(-1))+(via?'&via='+via:'');
}
function routesFor(stops) {
  const segments=[],flights=[];
  let group=[];
  for(const s of stops){
    if(s.lat==null)continue;
    if(s.byAir&&group.length){
      flights.push([group.at(-1),s]);
      if(group.length>=2)segments.push(group);
      group=[];
    }
    group.push(s);
    if(group.length===11){segments.push(group);group=[s]}
  }
  if(group.length>=2)segments.push(group);
  return {segments,flights};
}
function routeUI(t,showSketch) {
  const frame=q('#amapArea'),button=q('#amap'),sketch=q('#sketch'),switcher=q('#leg');
  let enabled=false,paths=[],stops=[],onSelect;
  const expand=q('#expandRoute');
  function resize(large){
    frame.close();
    expand.innerHTML=large?icon('close')+t('收起地图','Close large map'):icon('expand')+t('放大地图','Expand map');
    if(large)frame.showModal();
    else frame.open=true;
    expand.focus({preventScroll:true});
  }
  expand.onclick=()=>resize(!frame.matches(':modal'));
  frame.oncancel=e=>{e.preventDefault();resize(false)};
  function load(){
    const pts=paths[Number(switcher.value)];
    const link=amapLink(pts);
    const iframe=document.createElement('iframe');
    iframe.id='amapFrame';
    iframe.title=t('高德驾车路线','AMap driving directions');
    iframe.referrerPolicy='strict-origin-when-cross-origin';
    iframe.allowFullscreen=true;
    iframe.src=link;
    q('#embed').replaceChildren(iframe);
    q('#external').href=pts.length>3?link:amapLink(pts,false);
  }
  function view(on){
    enabled=on&&paths.length>0;
    button.setAttribute('aria-pressed',String(enabled));
    sketch.setAttribute('aria-pressed',String(!enabled));
    frame.open=enabled;
    q('#sketchArea').hidden=enabled;
    if(enabled)load();
    else q('#embed').replaceChildren();

  }
  function update(points,openRoute,select){
    stops=points;
    onSelect=select;
    const {segments,flights}=routesFor(stops);
    const name=s=>s.place||s.name;
    const title=s=>s.map(name).join(' → ');
    paths=[...segments];
    button.disabled=!paths.length;
    q('#mapNotice').textContent=paths.length?t('高德联网规划驾车路线，使用当天地点名称和坐标。示例位置仅供参考。','AMap uses the names and coordinates of the day’s stops online. Example locations are approximate.'):t('高德驾车路线至少需要两个有坐标的陆路站点。','AMap needs two geotagged road stops.');
    q('#flights').textContent=flights.map(f=>'✈ '+title(f)).join(' · ');
    switcher.replaceChildren();
    segments.forEach((s,i)=>switcher.add(new Option(segments.length===1?t('全天驾车路线','Full driving route'):t('路线 ','Route ')+(i+1)+' · '+title([s[0],s.at(-1)]),i)));
    for(const part of segments){
      if(part.length<3)continue;
      part.slice(1).forEach((s,i)=>{
        const leg=[part[i],s];
        switcher.add(new Option(title(leg),paths.length));
        paths.push(leg);
      });
    }
    view((openRoute??enabled)&&navigator.onLine);
  }
  function first(){return stops.indexOf(paths[0][0])}
  function focus(stop){
    if(!enabled)return false;
    let i=paths.findIndex(p=>p.length===2&&p[1]===stop);
    if(i<0)i=paths.findIndex(p=>p.length===2&&p[0]===stop);
    if(i<0)return false;
    if(switcher.selectedIndex!==i){switcher.selectedIndex=i;load()}
    return true;
  }
  switcher.onchange=()=>{
    load();
    const path=paths[switcher.selectedIndex];
    onSelect(stops.indexOf(path.length===2?path[1]:path[0]));
  };
  function show(){
    if(!enabled||switcher.selectedIndex!==0){
      switcher.selectedIndex=0;
      view(true);
    }
    if(enabled)onSelect(first());
  }
  button.onclick=show;
  sketch.onclick=showSketch;
  return {update,show,focus,first};
}
