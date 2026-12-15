import sys
URL=sys.argv[1] if len(sys.argv)>1 else "http://localhost:8765/"
import datetime
from playwright.sync_api import sync_playwright
R=[]
def ok(n,c):R.append((n,bool(c)))
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    for scheme in ['light','dark']:
        ctx=b.new_context(viewport={'width':390,'height':844},timezone_id='Europe/Vilnius',color_scheme=scheme,locale='lt-LT')
        pg=ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('dialog',lambda d:d.accept())
        pg.clock.install(time=datetime.datetime(2026,12,16,20,55))
        pg.goto(URL);pg.wait_for_timeout(800)
        ok(scheme+' today renders','Šiandien' in pg.inner_text('#app'))
        ok(scheme+' date lt','Trečiadienis, gruodžio 16 d.' in pg.inner_text('.top .date'))
        for t in ['plan','prog','rem','today']:
            pg.click(f'[data-t={t}]');pg.wait_for_timeout(150);ok(f'{scheme} tab {t}',len(pg.inner_text('#app'))>50)
        if scheme=='dark':break
    # plan: add from library, move up
    pg.click('[data-t=plan]');pg.click('details.dayed >> nth=0 >> summary')
    pg.select_option('details.dayed >> nth=0 >> .addsel','C3');pg.wait_for_timeout(100)
    last=pg.evaluate("S.plan.days[0].exercises.slice(-1)[0]");ok('add from lib',last['code']=='C3' and last['mins']==2)
    pg.locator('details.dayed >> nth=0 >> [data-act=mvex]').last.click()
    ok('move up',pg.evaluate("S.plan.days[0].exercises.slice(-2)[0].code")=='C3')
    # today (Wed = d2 Kojos ir sėdmenys) knee flag -> skip
    pg.click('[data-t=today]');pg.click('[data-act=flag][data-k=knee]')
    ok('knee skips',pg.locator('.ex.skip').count()>=3)
    pg.click('[data-act=flag][data-k=knee]')
    # workout full run
    pg.click('[data-act=wo-start]');pg.click('[data-wo=start]')
    tot=pg.evaluate("woTotal()");pg.clock.run_for(int(tot)+5000);pg.wait_for_timeout(200)
    ok('workout reaches finish',pg.evaluate("W&&W.screen")=='finish')
    pg.click('[data-wo=pain][data-a=kelis][data-v="1"]');pg.click('[data-wo=save]')
    lg=pg.evaluate("S.logs['2026-12-16']");ok('day done',lg['done'] and lg['secs']>500)
    ok('all sets done',pg.evaluate("S.plan.days[2].exercises.every(e=>exDone(e,S.logs['2026-12-16']))"))
    # next morning
    pg.clock.run_for(12*3600*1000);pg.reload();pg.wait_for_timeout(300)
    ok('morning card','Rytinė patikra' in pg.inner_text('#app'))
    # progress
    pg.click('[data-t=prog]');txt=pg.inner_text('#app')
    ok('stats',"atlikti pratimai" in txt and 'Savijauta' in txt)
    # ICS + gcal
    ok('ics until',"UNTIL=" in pg.evaluate("buildICS()"))
    ok('gcal',len(pg.evaluate("gcalLinks()"))>=1)
    # phase modal gate
    pg.evaluate("phaseAsk(2)");ok('phase gated',pg.is_disabled('#pcok'));pg.click('[data-act=m-close]')
    ok('no js errors',not errs)
    if errs:print(errs)
    b.close()
for n,c in R:print(('PASS ' if c else 'FAIL ')+n)
print(sum(c for _,c in R),'/',len(R))
