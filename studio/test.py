"""Run after node studio/build.mjs, using an isolated local server."""
import json, os, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
for photo in json.loads((root/'studio/photos.json').read_text(encoding='utf8')).values():
    assert (root/'studio'/photo['file']).is_file(), photo['file']
out=Path(os.environ.get('TRIP_SHOTS', tempfile.gettempdir()))
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from threading import Thread
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root/'dist')))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p, tempfile.TemporaryDirectory() as temp:
    browser=p.chromium.launch(channel='chrome', headless=True, args=['--disable-gpu','--no-proxy-server'])
    ctx=browser.new_context(locale='zh-CN', viewport={'width':1440,'height':960},reduced_motion='reduce')
    page=ctx.new_page()
    page.set_default_timeout(12000)
    errors=[]
    page.on('pageerror',lambda e: (print('JS ERROR',e),errors.append(str(e))))
    page.on('dialog',lambda dialog:dialog.accept())
    def click(selector):
        page.locator(selector).click()
    def shot(name):
        page.screenshot(path=out/(name+'.jpg'),type='jpeg',quality=90)
    def fit():
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.route('https://www.amap.com/**',lambda route:route.fulfill(body='<p>AMap test</p>',content_type='text/html'))
    page.goto(url+'#journey',wait_until='networkidle')
    assert page.locator('#amapFrame').is_visible(), 'Opening the public itinerary must show road directions'
    assert not page.locator('#sketchArea').is_visible()
    page.goto(url+'?day=3#journey',wait_until='networkidle')
    assert page.locator('[data-day="2"]').get_attribute('aria-pressed')=='true'
    assert '驯鹿园' in page.locator('#routeStops').inner_text()
    click('[data-stop="1"]')
    assert '驯鹿园' in page.locator('#leg option:checked').inner_text()
    assert page.locator('#leg').input_value()=='1'
    click('#expandRoute')
    assert page.locator('#amapArea:modal').is_visible()
    assert page.locator('#amapFrame').bounding_box()['width']>1200
    page.keyboard.press('Escape')
    assert page.locator('#amapFrame').is_visible() and page.locator('#leg').input_value()=='1'
    click('[data-day="0"]')
    page.evaluate('scrollTo(0,0)')
    shot('desktop')
    assert not errors
    assert page.locator('h1').inner_text()=='长白山与延吉'
    fit()
    click('#edit')
    shot('editor')
    click('#cancel')
    page.set_viewport_size({'width':390,'height':844})
    shot('mobile')
    click('#lang')
    fit()
    for width in (320,360,375,390):
        page.set_viewport_size({'width':width,'height':844})
        assert page.locator('#sketch').bounding_box()['x']+page.locator('#sketch').bounding_box()['width']<=page.locator('#expandRoute').bounding_box()['x'],width
    click('#lang')
    fit()
    def overflow():
        assert page.eval_on_selector('#panel .body','e=>e.scrollWidth<=e.clientWidth+1')
    def download(kind):
        click('#download')
        with page.expect_download() as d:
            click('#'+kind)
        path=Path(temp)/('test.'+kind)
        d.value.save_as(path)
        return path
    def exported(path,title):
        new=ctx.new_page()
        new.on('pageerror',lambda e:errors.append(str(e)))
        new.route('**/*',lambda route:route.abort() if route.request.url.startswith('http') else route.continue_())
        new.set_default_timeout(8000)
        new.goto(path.as_uri(),wait_until='networkidle')
        assert new.locator('h1').count(), (new.url,new.title(),new.locator('body').inner_text()[:120],errors)
        assert new.locator('h1').inner_text()==title
        assert not new.locator('#edit,#templates,#download,#amapFrame').count()
        new.eval_on_selector_all("img[src]","els=>Promise.all(els.map(i=>{i.loading='eager';return i.decode()}))")
        assert new.locator('#cover').evaluate('i=>i.naturalWidth>0')
        new.locator('#timelineOpen').click()
        assert new.locator('#timeline[open] .block').count()==(75 if title=='长白山与延吉' else 3)
        new.keyboard.press('Escape')
        new.locator('#lang').click()
        new.close()

    assert page.locator('#timelineOpen').count()==1, 'Missing detailed timeline'
    click('#expandRoute')
    fit()
    click('#expandRoute')
    assert page.locator('#amapFrame').is_visible()
    click('#timelineOpen')
    assert page.locator('#timeline[open] .block').count()==75
    assert page.locator('#timeline .lane').count()==4
    assert page.locator('#timeline .legend span').count()==11
    assert page.locator('#timeline .block.opt').count()==3
    print('PASS original timeline, time scale, optional activities and route links')
    assert page.locator('.block').last.get_attribute('aria-label').find('次日')>=0
    assert page.locator('.block').nth(6).bounding_box()['height']>page.locator('.block').nth(3).bounding_box()['height']*3
    click('#zoomTime')
    click('#zoomTime')
    page.evaluate("window.print=()=>{}")
    click('#tlPrint')
    page.set_viewport_size({'width':1032,'height':1496})
    page.emulate_media(media='print')
    assert page.locator('#printGrid .block').count()==75
    assert page.locator('#printGrid').is_visible()
    assert page.eval_on_selector_all('#printGrid .laneTitle','els=>els.every(e=>e.scrollHeight<=e.clientHeight+1)')
    assert page.pdf(prefer_css_page_size=True,print_background=True).startswith(b'%PDF')
    page.emulate_media(media='screen')
    page.evaluate("window.dispatchEvent(new Event('afterprint'));delete window.print")
    page.set_viewport_size({'width':390,'height':844})
    assert page.locator('#printGrid .block').count()==0
    click('[data-jump="1"]')
    click('#timeline .lane:nth-of-type(2) .block:nth-of-type(10)')
    assert '天池' in page.locator('#detail').inner_text()
    click('#showRoute')
    assert page.locator('[data-day="1"]').get_attribute('aria-pressed')=='true'
    click('#amap')
    from urllib.parse import urlsplit,parse_qs
    def route_query():
        url=urlsplit(page.locator('#amapFrame').get_attribute('src'))
        assert url.hostname=='www.amap.com' and url.path=='/ssr/embed/dir'
        return parse_qs(url.query)
    params=route_query()
    assert '天池' in params['via'][0] and '酒店' in params['from'][0]
    assert len(params['via'][0].split(';'))==9
    page.select_option('#leg',index=1)
    assert 'via' not in route_query() and route_query()['to'][0]==params['via'][0].split(';')[0]
    page.select_option('#leg',index=0)
    assert route_query()==params
    click('[data-day="0"]')
    page.hover('[data-day="0"]')
    active_bg=page.locator('[data-day="0"]').evaluate('b=>getComputedStyle(b).backgroundColor')
    assert active_bg=='rgb(20, 47, 61)', active_bg
    assert '延吉' in route_query()['from'][0] and '浦东' not in str(route_query())
    click('[data-day="3"]')
    assert '延吉' in route_query()['to'][0] and '浦东' not in str(route_query())
    click('#sketch')
    assert page.locator('#map .dot .pinLabel:visible').count()>=2, 'Offline sketch needs place names'
    assert page.eval_on_selector_all('#map .dot',"""els=>els.length===9 && els.every(e=>{
        const r=e.getBoundingClientRect(), box=document.querySelector('#map').getBoundingClientRect();
        return r.x>=box.x && r.right<=box.right && r.y>=box.y && r.bottom<=box.bottom
    })"""),'Returning from AMap should show every stop'
    assert page.evaluate("""dailyStops({stops:[{name:'Market',lat:42,lng:128},
        {name:'Hotel',lat:43,lng:128,startHere:true}]}).map(s=>s.name)""")==['Hotel','Market','Hotel']
    click('#after')
    assert '02 /' in page.locator('#slide').inner_text()
    click('[data-photo="2"]')
    click('#forward')
    page.keyboard.press('Escape')
    assert not page.locator('#light').is_visible()
    click('[data-day="1"]')
    click('[data-stop="4"]')
    assert '天池' in page.locator('#selection').inner_text()
    click('#map .dot:first-child')
    assert '酒店' in page.locator('#selection').inner_text()
    assert page.locator('#map .dot').count()==11
    assert page.locator('#map .chosen .pinLabel').is_visible()
    assert page.eval_on_selector_all('#map .dot, #map .pinLabel:not([hidden])',"""els=>{
        const boxes=els.map(e=>e.getBoundingClientRect()), m=document.querySelector('#map').getBoundingClientRect();
        return boxes.every((a,i)=>a.left>=m.left && a.right<=m.right && a.top>=m.top && a.bottom<=m.bottom &&
            boxes.slice(i+1).every(b=>b.left>=a.right||b.right<=a.left||b.top>=a.bottom||b.bottom<=a.top))
    }""")
    centers=page.eval_on_selector_all('#map .dot','els=>els.map(m=>[m.getBoundingClientRect().x,m.getBoundingClientRect().y])')
    import math
    assert min(math.dist(a,b) for i,a in enumerate(centers) for b in centers[i+1:])>=32
    click('#edit')
    overflow()
    page.route('https://tile.openstreetmap.org/**',lambda route:route.abort())
    page.locator('.pick').first.click()
    page.locator('#picker').click(position={'x':150,'y':120})
    click('#picker + .panelFoot button')
    assert page.locator('input[name=lat]').first.input_value()!='42.426'
    click('#addDay')
    click('#save')
    assert page.locator('#error').inner_text()
    click('#delDay')
    click('#cancel')
    click('#lang')
    for i,n in enumerate([4,3,2]):
        click('#templates')
        click(f'[data-template="{i}"]')
        assert page.locator('.dayTabs button').count()==n
        assert page.locator('html').get_attribute('lang')=='en'
        assert page.locator('#amapFrame').is_visible()==(i!=2)
        fit()
    print('PASS templates, languages, gallery, stop/map sync, mobile editor')
    page.set_viewport_size({'width':1280,'height':820})
    page.mouse.move(5,5)
    page.locator('#cover').evaluate('el=>el.decode()')
    shot('kyoto')
    click('#templates')
    click('[data-template="1"]')
    page.locator('#cover').evaluate('el=>el.decode()')
    shot('yunnan')
    click('#lang')
    click('#templates')
    click('[data-template="0"]')
    for i in [1,2,3]:
        click('#after')
        page.locator('#cover').evaluate('el=>el.decode()')
        shot('cover'+str(i))
    click('[data-day="1"]')
    page.locator('#journey').evaluate('e=>e.scrollIntoView()')
    click('#sketch')
    shot('route')
    exported(download('html'),'长白山与延吉')
    backup=download('json')
    assert json.loads(backup.read_text(encoding='utf8'))['photos'][0]['src'].startswith('data:image/')
    print('PASS self-contained HTML, JSON backup with embedded photos')
    click('#importTrip')
    invalid=[{}, {'title':'x','days':[]}, {'title':'x','days':[{'title':'d','stops':[{'name':'p','time':'25:15'}]}]}]
    for raw in invalid:
        page.fill('#paste',json.dumps(raw))
        click('#parse')
        assert page.locator('#error').inner_text()
    click('#sample')
    click('#parse')
    click('#save')
    page.wait_for_selector('#panel',state='hidden')
    assert page.locator('h1').inner_text()=='海边一日'
    click('#importTrip')
    page.set_input_files('#file',backup)
    page.wait_for_function('document.querySelector("#paste").value.length>100')
    click('#parse')
    click('#save')
    page.wait_for_selector('#panel',state='hidden')
    assert page.locator('h1').inner_text()=='长白山与延吉'
    click('#edit')
    page.locator('#events [name=name]').first.fill('整理行装')
    click('#save')
    page.wait_for_selector('#panel',state='hidden')
    click('#timelineOpen')
    assert not page.locator('#amapFrame').count()
    assert '整理行装' in page.locator('#detail').inner_text()
    click('#tlClose')
    assert json.loads(download('json').read_text(encoding='utf8'))['days'][0]['stops'][0]['name']=='整理行装'
    page.set_viewport_size({'width':360,'height':780})
    click('#create')
    title='A <b>行程</b> & my trip'
    page.fill('#overview input[name=title]',title)
    page.fill('#heading input','海岸')
    page.fill('input[name=name]','散步')
    page.fill('input[name=time]','22:00')
    page.fill('input[name=end]','01:00')
    page.set_input_files('#pics',root/'studio/photos/gion.jpg')
    page.wait_for_selector('#strip img')
    click('#addDay')
    page.fill('#heading input','看日出')
    page.fill('input[name=name]','海岸线')
    page.fill('input[name=time]','00:10')
    click('#save')
    assert '重叠' in page.locator('#error').inner_text()
    page.fill('input[name=time]','06:10')
    click('#addStop')
    page.locator('[name=name]').last.fill('早餐')
    overflow()
    click('#save')
    page.wait_for_selector('#panel',state='hidden')
    assert page.locator('h1').inner_text()==title
    assert page.locator('#map').is_hidden()
    click('#timelineOpen')
    height=page.locator('#timeline .block').last.bounding_box()['height']
    assert height>=20, height
    click('#tlClose')
    assert '次日' in page.locator('#schedule').inner_text()
    fit()
    page.reload(wait_until='networkidle')
    click('#templates')
    click('#restore')
    assert page.locator('h1').inner_text()==title
    page.emulate_media(media='print')
    assert page.locator('.printOnly .stop').count()==3
    assert page.locator('.printOnly').is_visible()
    assert page.pdf().startswith(b'%PDF')
    page.emulate_media(media='screen')
    exported(download('html'),title)
    print('PASS validation, AI JSON, local image, custom trip, midnight, offline, restore and print')
    page.goto((root/'dist/TripCanvas.html').as_uri(),wait_until='networkidle')
    assert page.locator('#edit').is_visible()
    assert not page.locator('#amapFrame').count()
    assert '延吉' in page.locator('#routeStops').inner_text()
    for width in (320,375,640,768,1024,1440):
        page.set_viewport_size({'width':width,'height':860})
        fit()
    assert page.evaluate("getComputedStyle(document.documentElement).scrollBehavior")=='auto'
    assert not errors,errors
    print('PASS portable editor, reduced motion and six viewport widths')
    browser.close()
