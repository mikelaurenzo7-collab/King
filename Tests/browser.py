"""Optional end-to-end tests. Run after Table/build.py with Playwright + WebKit."""
from pathlib import Path
import subprocess, tempfile, json
from playwright.sync_api import sync_playwright
table=Path(__file__).resolve().parents[1]/'Table'
errors=[]
def click(t,what):
    t.locator('[data-do="'+what+'"]').first.click(timeout=5200)
def page(b,width,url):
    t=b.new_page(viewport=dict(width=width,height=850), reduced_motion='reduce')
    t.on('pageerror',lambda ex:errors.append(str(ex)))
    t.goto(url)
    t.set_default_timeout(6800)
    return t
def checks(b):
    root=(table/'KING-Rookfall.html').as_uri()
    t=page(b,360,root)
    click(t,'solo')
    click(t,'loc3')
    click(t,'m3');click(t,'m2')
    click(t,'m2')
    assert 'House Ash holds' in t.locator('#root h2').inner_text()
    click(t,'m0');click(t,'m4');click(t,'m1')
    assert t.locator('[data-do=m2]').is_disabled()
    click(t,'m0')
    assert t.evaluate('s[Day]===2 && s[Phase]===5')
    click(t,'home')
    t.reload();click(t,'resume')
    assert t.evaluate('s[Day]===2 && s[Phase]===5')
    click(t,'home');click(t,'new');click(t,'begin')
    for x in [3,2,2,1,0]:
        if t.locator('[data-do=unmask]').count():click(t,'unmask')
        assert t.evaluate("document.body.scrollWidth<=innerWidth")
        if t.evaluate('s[Phase]===0'):
            for width in (320,360,393,430,650,880,1366):
                t.set_viewport_size(dict(width=width,height=850))
                assert t.evaluate("""[...document.querySelectorAll('.place')].every(el=>{
                 const a=el.getBoundingClientRect(),b=document.querySelector('.switch').getBoundingClientRect();
                 return a.bottom<b.top || a.top>b.bottom || a.left>b.right || a.right<b.left
                }) && document.body.scrollWidth<=innerWidth"""),width
        click(t,'m'+str(x))
    assert 'House Reed takes' in t.locator('#root h2').inner_text()
    assert 'Greyfen' in t.locator('.record').inner_text()
    click(t,'m0');click(t,'unmask')
    assert 'HOUSE REED' in t.locator('#root .eyebrow').inner_text().upper()
    t.close()
    print('Solo, shared screen, seven viewport widths, save, fatigue and succession verified.',flush=True)
def multiplayer(b):
    with tempfile.TemporaryDirectory() as folder:
        script="""const h=require('./server.cjs').start(process.argv[1],0);h.server.on('listening',()=>console.log(JSON.stringify({port:h.server.address().port,keys:h.keys})))"""
        host=subprocess.Popen(['node','-e',script,folder],cwd=table,stdout=subprocess.PIPE,text=True)
        try:
            setup=json.loads(host.stdout.readline())
            url='http://127.0.0.1:'+str(setup['port'])+'/#'
            pages=[page(b,780,url+key) for key in setup['keys'][:3]]
            for pl,m in [(0,3),(0,2),(1,2),(2,1),(0,0)]:
                t=pages[pl]
                if pl==2:
                    t.get_by_text('You hold the gate.').wait_for()
                    assert 'offers you 4 gold' in t.locator('.panel').inner_text()
                if pl==0 and m==0:
                    t.get_by_text('The bell is ringing.').wait_for()
                    assert t.evaluate('s[Offer]===-1 && s[Gate]===-1')
                click(t,'m'+str(m))
            for t in pages:
                t.get_by_text('House Reed takes the crown.').wait_for()
                assert t.evaluate('s[Fen]===0 && s[Victor]===1')
            click(pages[1],'m0')
            pages[0].get_by_text('Awaiting House Reed.').wait_for()
            for t in pages:t.close()
            print('Three independent browser sessions agreed on the sale and the next reign.',flush=True)
        finally:
            host.terminate();host.wait()
with sync_playwright() as pw:
    b=pw.webkit.launch(executable_path=pw.webkit.executable_path)
    checks(b)
    multiplayer(b)
    b.close()
    assert not errors,errors
