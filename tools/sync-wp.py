"""Copy the WordPress plugin from the local test site into wordpress/ and build the plugin zip.
python tools/sync-wp.py   (run after npm run build)"""
import os, shutil, zipfile, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, '..', 'site', 'wp-content', 'plugins', 'doruva-consent')
DST = os.path.join(ROOT, 'wordpress', 'doruva-consent')
shutil.rmtree(DST, ignore_errors=True)
shutil.copytree(SRC, DST, ignore=shutil.ignore_patterns('*.bak', '.DS_Store'))
ver = json.load(open(os.path.join(ROOT, 'package.json')))['version']
out = os.path.join(ROOT, 'dist-release'); os.makedirs(out, exist_ok=True)
z = os.path.join(out, 'doruva-consent-wordpress-%s.zip' % ver)
n = 0
with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as f:
    for base, dirs, files in os.walk(DST):
        for name in files:
            p = os.path.join(base, name)
            f.write(p, 'doruva-consent/' + os.path.relpath(p, DST).replace(os.sep, '/')); n += 1
lib = os.path.join(out, 'doruva-consent-%s.zip' % ver)
with zipfile.ZipFile(lib, 'w', zipfile.ZIP_DEFLATED) as f:
    for name in os.listdir(os.path.join(ROOT, 'dist')):
        f.write(os.path.join(ROOT, 'dist', name), 'doruva-consent/' + name)
    for name in ('README.md', 'LICENSE', 'CHANGELOG.md'):
        f.write(os.path.join(ROOT, name), 'doruva-consent/' + name)
print('plugin', n, 'files ->', z); print('library ->', lib)
