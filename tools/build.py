"""Gera o index.html publicado a partir da central do Claude (tools/central.html).
Uso: python3 tools/build.py   (rode na pasta raiz do repositório)"""
import re, pathlib, hashlib
root = pathlib.Path(__file__).resolve().parent.parent
s = (root / 'tools' / 'central.html').read_text()

def rep(a, b):
    global s
    assert s.count(a) == 1, (a[:80], s.count(a))
    s = s.replace(a, b)

rep('<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>Central overlouise 2.0</title>',
'''<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">
<title>Central overlouise</title>
<meta name="description" content="Central pessoal de projetos, planejamento de conteúdo e financeiro.">
<meta name="theme-color" content="#20052a">
<meta name="color-scheme" content="light dark">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Central">
<meta name="format-detection" content="telephone=no">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/icons/icon-192.png" type="image/png">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<script src="/config.js"></script>
<script src="/vendor/supabase.js"></script>
<script src="/cloud.js"></script>''')
s = re.sub(r'<meta name="claude:search"[^>]*>\n?', '', s)

CSS = '''
/* app instalado: respeita o entalhe e a barra de status do celular */
.top{padding-top:env(safe-area-inset-top);height:calc(56px + env(safe-area-inset-top))}
aside{padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}
.lock{padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}
html{-webkit-text-size-adjust:100%;overscroll-behavior-y:none}
body{-webkit-tap-highlight-color:transparent}
@media(display-mode:standalone){body{user-select:none;-webkit-user-select:none}input,textarea,[contenteditable],.ovtext,.note p,.pgtext{user-select:text;-webkit-user-select:text}}
'''
# Plano 2027 (planejador de conteúdo da UNIVETS): plano-base, telas e estilos
import json as _json
_base = (root/'tools'/'plano_base.json').read_text().replace('</', '<\\/')
_pjs = (root/'tools'/'planner.js').read_text()
assert '</script' not in _pjs.lower()
rep('\n(async()=>{', '\nconst PL_BASE=' + _base + ';\n' + _pjs + '\n(async()=>{')
CSS += (root/'tools'/'planner.css').read_text()
body = s.index('<body')
k = s.rindex('</style>', 0, body)
s = s[:k] + CSS + s[k:]

SW = '''<script>
if('serviceWorker' in navigator&&location.protocol==='https:'){addEventListener('load',()=>{navigator.serviceWorker.register('/sw.js').then(r=>{setInterval(()=>r.update(),60*60*1000)}).catch(()=>{})});
 let reloaded=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloaded)return;reloaded=true;location.reload()})}
</script>
</body>'''
i = s.rindex('</body>')
s = s[:i] + SW + s[i+len('</body>'):]
(root / 'index.html').write_text(s)
# carimba a versão do cache do service worker com o conteúdo atual
h = hashlib.sha256((s + (root/'cloud.js').read_text()).encode()).hexdigest()[:10]
sw = (root / 'sw.js').read_text()
sw = re.sub(r"const VERSION='[^']*'", f"const VERSION='{h}'", sw)
(root / 'sw.js').write_text(sw)
print('index.html gerado · versão', h)
