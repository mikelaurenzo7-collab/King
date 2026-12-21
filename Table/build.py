"""Rebuild both browser and server rules from the portable C++ subset.
Run this file with Python 3 after touching RealmRules.h, then run Tests/run.sh.
"""
import pathlib, base64
t=pathlib.Path(__file__).resolve().parent
src=t/'src'
from emit_rules import emit
js=emit('RealmRules.h',t/'rules.cjs')
if (src/'shell.html').is_file():
    page=(src/'shell.html').read_text().replace('/*THEME*/',(src/'theme.css').read_text()).replace('/*RULES*/',js).replace('/*PLAY*/',(src/'play.js').read_text())
    for f in sorted((t/'media').glob('*')):
        if f.suffix in ('.jpg','.png','.woff'):
            page=page.replace('@@'+f.name+'@@',base64.b64encode(f.read_bytes()).decode())
    licenses='\n'.join(f.read_text() for f in sorted((t/'media').glob('*-LICENSE.txt')))
    page=page.replace('</body>', '<!-- Fonts and licensing\n'+licenses.replace('--','- -')+'\n-->\n</body>')
    assert '@@' not in page
    (t/'KING-Rookfall.html').write_text(page)
