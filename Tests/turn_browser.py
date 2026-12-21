"""Test a real interrupted winch hold, retry and independent gate clearance."""
from pathlib import Path
from playwright.sync_api import sync_playwright

url = (Path(__file__).resolve().parents[1] / 'Watch' / 'KING-Nightwatch.html').as_uri()
errors = []

with sync_playwright() as pw:
    browser = pw.webkit.launch(executable_path=pw.webkit.executable_path)
    page = browser.new_page(viewport={'width': 393, 'height': 852}, has_touch=True)
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url)
    page.locator('#start').tap()
    page.locator('[data-goal="2"]').tap()
    page.wait_for_function('Site(s,me)===2 && Math.hypot(s[X2]-455,s[Z2]-430)<25')
    page.keyboard.down('e')
    page.wait_for_function('s[Charge]>=6')
    page.keyboard.up('e')
    page.wait_for_function('!s[Charge] && !winchPose(s).active')
    assert page.evaluate('!s[Stage] && !s[Oath] && winchPose(s).angle===0 && winchPose(s).lift===0')
    page.locator('#audio').tap()
    assert not page.evaluate('sfx.on()')
    page.locator('#audio').tap()
    assert page.evaluate('sfx.on()')
    rect = page.locator('#act').bounding_box()
    page.mouse.move(rect['x']+rect['width']/2, rect['y']+rect['height']/2)
    page.mouse.down()
    page.wait_for_function('s[Oath]===2')
    page.mouse.up()
    page.wait_for_function('winchPose(s).lift>0 && !GateUp(s)')
    page.wait_for_function('GateUp(s)')
    assert page.evaluate('winchPose(s).lift===6.23 && $("field").getContext("webgl2").getError()===0')
    assert not errors, errors
    browser.close()
print('WebKit winch interruption, mute, retry, moving gate and clearance passed.')
