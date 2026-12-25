"""Copy the WordPress plugin from the local test site into wordpress/ and build the zips.
python tools/sync-wp.py   (run after npm run build)

dist-release/doruva-consent-wordpress-X.zip   GitHub release, with the Turkish translation
../dist/doruva-consent-X-wporg.zip            WordPress.org, without bundled translations
dist-release/doruva-consent-X.zip             the library"""
import json, os, re, shutil, zipfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, '..', 'site', 'wp-content', 'plugins', 'doruva-consent')
DST = os.path.join(ROOT, 'wordpress', 'doruva-consent')
shutil.rmtree(DST, ignore_errors=True)
shutil.copytree(SRC, DST, ignore=shutil.ignore_patterns('*.bak', '.DS_Store'))
lib_ver = json.load(open(os.path.join(ROOT, 'package.json')))['version']
main = open(os.path.join(DST, 'doruva-consent.php'), encoding='utf-8').read()
ver = re.search(r'^ \* Version:\s+(\S+)', main, re.M).group(1)
assert "'DORUVA_CONSENT_VERSION', '%s'" % ver in main, 'version constant differs'
assert 'Stable tag: %s\n' % ver in open(os.path.join(DST, 'readme.txt'), encoding='utf-8').read(), 'stable tag differs'
out = os.path.join(ROOT, 'dist-release'); os.makedirs(out, exist_ok=True)


def pack(path, wporg):
    n = 0
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as f:
        for base, _, files in os.walk(DST):
            for name in files:
                p = os.path.join(base, name)
                rel = os.path.relpath(p, DST).replace(os.sep, '/')
                if wporg and rel.startswith('languages/'):
                    continue
                data = open(p, 'rb').read()
                if wporg and rel == 'doruva-consent.php':
                    text, cut = re.subn(r'// bundled-translations:start.*?// bundled-translations:end\r?\n\r?\n?', '', data.decode('utf-8'), flags=re.S)
                    text, dom = re.subn(r' \* Domain Path:[^\n]*\n', '', text)
                    assert cut == 1 and dom == 1
                    data = text.encode('utf-8')
                f.writestr('doruva-consent/' + rel, data); n += 1
    print(n, 'files ->', os.path.normpath(path))


pack(os.path.join(out, 'doruva-consent-wordpress-%s.zip' % ver), False)
pack(os.path.join(ROOT, '..', 'dist', 'doruva-consent-%s-wporg.zip' % ver), True)
lib = os.path.join(out, 'doruva-consent-%s.zip' % lib_ver)
with zipfile.ZipFile(lib, 'w', zipfile.ZIP_DEFLATED) as f:
    for name in os.listdir(os.path.join(ROOT, 'dist')):
        f.write(os.path.join(ROOT, 'dist', name), 'doruva-consent/' + name)
    for name in ('README.md', 'LICENSE', 'CHANGELOG.md'):
        f.write(os.path.join(ROOT, name), 'doruva-consent/' + name)
print('library ->', os.path.normpath(lib))
