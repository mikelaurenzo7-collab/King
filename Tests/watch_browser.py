"""Optional WebGL 2 smoke test after Watch/build.py. Requires Playwright WebKit."""
from pathlib import Path
import json
import time
import tempfile
import subprocess
from playwright.sync_api import sync_playwright

watch = Path(__file__).resolve().parents[1] / 'Watch'
errors = []

def expect_state(tab, expression, timeout=24000):
    # Keep the host page's script restrictions intact during polling.
    limit=time.monotonic()+timeout/1000
    while time.monotonic()<limit:
        assert not errors, errors
        if tab.evaluate(expression):
            return
        tab.wait_for_timeout(85)
    raise AssertionError((expression,tab.evaluate("[s,me,playing,follow,document.hidden,$('error').textContent]")))

def page(browser, url, w=680, h=400, touch=False):
    tab = browser.new_page(viewport={'width': w, 'height': h}, has_touch=touch)
    tab.on('pageerror', lambda e: errors.append(str(e)))
    tab.set_default_timeout(24000)
    tab.goto(url)
    expect_state(tab, "court && !$('start').disabled")
    return tab

def solo(browser):
    tab = page(browser, (watch/'KING-Nightwatch.html').as_uri(), 393, 852, True)
    tab.locator('#about').tap()
    tab.locator('#soundOption').tap()
    tab.locator('#back').tap()
    tab.locator('#start').tap()
    expect_state(tab, "pinList.length===3")
    assert tab.evaluate("""() => {
        const atlas=$('materials'),gl=$('field').getContext('webgl2');
        return atlas.naturalHeight>=1024 && gl.getError()===gl.NO_ERROR && gl.drawingBufferWidth>0;
    }""")
    tab.keyboard.press('h')
    assert tab.evaluate("$('hud').classList.contains('quiet')")
    tab.keyboard.press('h')
    assert tab.evaluate("!$('hud').classList.contains('quiet')")
    for w,h in [(320,568),(844,390),(1280,760),(393,852)]:
        tab.set_viewport_size({'width':w,'height':h})
        tab.wait_for_timeout(160)
        assert tab.evaluate("""() => {
          const bounds = el=>el.getBoundingClientRect();
          const buttons = [...document.querySelectorAll('#routes button,#act,#nav button,#stick')]
            .map(bounds).filter(b=>b.width);
          return buttons.every((b,i)=>b.x>=0 && b.y>=0 && b.right<=innerWidth && b.bottom<=innerHeight &&
            buttons.slice(i+1).every(a=>b.right<=a.left || a.right<=b.left || a.bottom<=b.top || a.top>=b.bottom));
        }"""), (w,h)
    tab.locator('[data-goal="1"]').tap()
    expect_state(tab, "Site(s,me)===1")
    tab.locator('#help').tap()
    before=tab.evaluate('s[Sequence]')
    tab.wait_for_timeout(330)
    assert before==tab.evaluate('s[Sequence]')
    tab.locator('#back').tap()
    rect=tab.locator('#act').bounding_box()
    tab.mouse.move(rect['x']+40,rect['y']+40)
    tab.mouse.down()
    expect_state(tab, 's[Oath]===1')
    tab.mouse.up()
    expect_state(tab, 'GateUp(s)')
    expect_state(tab, "s[Stage]===2", timeout=66000)
    assert tab.evaluate("s[Reigns0]+s[Reigns1]+s[Reigns2]===1")
    saved=tab.evaluate('s[Winner]')
    tab.reload()
    expect_state(tab, "s[Night]===2 && court")
    assert tab.evaluate('s[Ruler]')==saved
    tab.close()
    print('WebKit solo passed movement, controls, alarm, breach, settlement and resume.',flush=True)

def shared(browser):
    with tempfile.TemporaryDirectory() as folder:
        script="""const h=require('./host.cjs').start(process.argv[1],0);
          h.server.on('listening',()=>console.log(JSON.stringify({port:h.server.address().port,keys:h.keys})))"""
        host=subprocess.Popen(['node','-e',script,folder],cwd=watch,stdout=subprocess.PIPE,text=True)
        try:
            info=json.loads(host.stdout.readline())
            base='http://127.0.0.1:'+str(info['port'])+'/#'
            tabs=[page(browser,base+key) for key in info['keys']]
            for i,tab in enumerate(tabs):
                assert tab.evaluate('[me,observer,location.hash,s[Plan]]')==[i,False,'',0]
            for tab in reversed(tabs):
                tab.locator('#start').click()
            flint=tabs[2]
            expect_state(flint, "pinList.length===3")
            flint.locator('[data-goal="2"]').click()
            expect_state(flint, 'Site(s,me)===2')
            flint.keyboard.down('e')
            expect_state(flint, 's[Oath]===2')
            flint.keyboard.up('e')
            for tab in tabs:
                expect_state(tab, 's[Oath]===2 && GateUp(s)')
            reed=tabs[1]
            reed.locator('[data-goal="4"]').click()
            expect_state(reed, 'Site(s,me)===4')
            reed.keyboard.down('e')
            expect_state(reed, 's[Stage]===2')
            reed.keyboard.up('e')
            for tab in tabs:
                tab.locator('#next').wait_for()
                assert tab.evaluate('[s[Winner],s[Gold1],s[Gold2]]')==[1,2,4]
            reed.locator('#lands').click()
            reed.locator('#captains button:enabled').click()
            expect_state(reed, 's[Appointed]===0')
            reed.locator('#leave').click()
            flint.locator('#lands').click()
            flint.locator('#deeds button').first.click()
            expect_state(flint, 's[Mill]===2 && s[Gold2]===2')
            flint.locator('#leave').click()
            for tab in tabs:
                expect_state(tab, 's[Mill]===2 && s[Appointed]===0')
            reed.locator('#next').click()
            for tab in tabs:
                expect_state(tab, 'playing && s[Night]===2 && s[Ruler]===1 && s[Mill]===2 && s[Warden]===0')
                tab.close()
            print('Three WebKit sessions agreed on the sale, the planted standard, gold, Westmill, key transfer and succession.',flush=True)
        finally:
            host.terminate()
            host.wait(timeout=8)

with sync_playwright() as pw:
    browser=pw.webkit.launch(executable_path=pw.webkit.executable_path)
    shared(browser)
    solo(browser)
    browser.close()
    assert not errors, errors
