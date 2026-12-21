"""Build a portable game and its Node host rules from the same simulation."""
import base64
from pathlib import Path
import sys

root = Path(__file__).resolve().parent
table = root.parent / 'Table'
sys.path.insert(0, str(table))
from emit_rules import emit

src = root / 'src'
rules = root / 'rules.cjs'
js = emit('NightWatch.h', rules)
with rules.open('a', encoding='utf8') as out:
    out.write((src / 'simulation.js').read_text(encoding='utf8'))
    out.write('\nmodule.exports.stepWorld = stepWorld;\n')
page = (src / 'index.html').read_text(encoding='utf8')
for name in ['skin.css', 'simulation.js', 'weather.js', 'winch.js', 'armour.js', 'rookfall.js', 'geometry.js', 'scene.js', 'sound.js', 'play.js']:
    page = page.replace('/*' + name + '*/', (src / name).read_text(encoding='utf8'))
page = page.replace('/*core*/', js)
for f in (table / 'media').glob('*.woff'):
    page = page.replace('@@' + f.name + '@@', base64.b64encode(f.read_bytes()).decode())
for f in (root / 'media').glob('*.jpg'):
    page = page.replace('@@' + f.name + '@@', base64.b64encode(f.read_bytes()).decode())
licenses = '\n'.join(f.read_text(encoding='utf8') for f in sorted((table / 'media').glob('*-LICENSE.txt')))
page = page.replace('</body>', '<!-- Fonts and licensing\n' + licenses.replace('--', '- -') + '\n-->\n</body>')
assert '@@' not in page and '/*core*/' not in page
(root / 'KING-Nightwatch.html').write_text(page, encoding='utf8')
