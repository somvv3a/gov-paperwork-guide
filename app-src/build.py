#!/usr/bin/env python3
"""يبني dist/index.html (ملف واحد) من:
   - data/catalog.json + data/offices.json  (داتا الخدمات والمكاتب)
   - shell.html + style.css + app.js + leaflet.js + leaflet.css  (الكود، في نفس فولدر السكريبت)

الاستخدام من جذر الريبو:
    python3 app-src/build.py            # يقرأ app-src/*.html|css|js و data/*.json
النتيجة: dist/index.html — ده اللي بيترفع على GitHub Pages مكان index.html.
"""
import json, os, re
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)


def read(path):
    with open(path, encoding='utf-8') as f:
        return f.read()


def find(name):
    """دور على الملف في فولدر السكريبت الأول، وبعدين في data/ جذر الريبو."""
    for cand in (os.path.join(HERE, name), os.path.join(ROOT, 'data', name), os.path.join(ROOT, name)):
        if os.path.exists(cand):
            return cand
    raise SystemExit('مش لاقي ' + name)


catalog = json.load(open(find('catalog.json'), encoding='utf-8'))
offices = json.load(open(find('offices.json'), encoding='utf-8'))

# srcKind: official / directory / osm — حسب نص المصدر
for o in offices['offices']:
    if o.get('srcKind'):
        continue
    s = o.get('src', '')
    if 'OpenStreetMap' in s:
        o['srcKind'] = 'osm'
    elif 'دليل تجاري' in s:
        o['srcKind'] = 'directory'
    else:
        o['srcKind'] = 'official'


def js_json(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')


shell = read(find('shell.html'))
app_css = read(find('style.css'))
app_js = read(find('app.js'))
leaflet_css = read(find('leaflet.css'))
leaflet_js = read(find('leaflet.js'))

# بنستخدم دواير بدل أيقونات Leaflet الجاهزة، فمفيش داعي لملفات صور
leaflet_css = re.sub(r'url\([^)]*\)', 'none', leaflet_css)

out = (shell
       .replace('/*__LEAFLET_CSS__*/', leaflet_css)
       .replace('/*__APP_CSS__*/', app_css)
       .replace('/*__CATALOG__*/', js_json(catalog))
       .replace('/*__OFFICES__*/', js_json(offices))
       .replace('/*__LEAFLET_JS__*/', leaflet_js)
       .replace('/*__APP_JS__*/', app_js))

os.makedirs(os.path.join(ROOT, 'dist'), exist_ok=True)
dest = os.path.join(ROOT, 'dist', 'index.html')
with open(dest, 'w', encoding='utf-8') as f:
    f.write(out)

vc = sum(1 for s in catalog['services'] if s['verified'] == 'verified')
print('built %s %.1f KB' % (dest, len(out.encode('utf-8')) / 1024))
print('services %d (verified %d), offices %d' % (len(catalog['services']), vc, len(offices['offices'])))
print('offices by gov:', dict(Counter(o['gov'] for o in offices['offices'])))
print('offices by srcKind:', dict(Counter(o['srcKind'] for o in offices['offices'])))
