"""Bundle the portable document and offline directory using only Python stdlib."""
from pathlib import Path
from base64 import b64encode
from hashlib import sha256
from zipfile import ZipFile, ZIP_DEFLATED
import re
import sys

base = Path(__file__).resolve().parents[1]
output = base / "Ausgabe"
output.mkdir(exist_ok=True)
encode = lambda data: b64encode(data).decode("ascii")
vendor = ['vendor/fflate.js','vendor/vosk.js']
licenses = ['THIRD_PARTY.md', 'vendor/NOTICE.txt', 'vendor/Apache-2.0.txt','vendor/fflate-LICENSE.txt']
scripts = [*vendor,'core.js','sound.js','app.js']
docs = ['README.md','PRUEFUNG.md']
files = ['index.html','icon.svg','style.css','sw.js',*scripts,*licenses,*docs]
read = lambda file: (base / file).read_bytes()

# A single HTML file can be copied without its folder. Only the exact scripts
# generated here are authorized by the CSP hashes.
html = read('index.html').decode()
combined = '\n'.join(read(name).decode().replace('\r\n','\n') for name in scripts)
combined = combined.replace("if(location.protocol!=='file:'&&navigator.serviceWorker)", "if(false)")
combined = combined.replace("if (location.protocol !== 'file:' && navigator.serviceWorker)", "if (false)")
combined = combined.replace("if (location.protocol !== \"file:\" && navigator.serviceWorker)", "if (false)")
license_data = b'\n\n'.join(read(name) for name in licenses)
combined = combined.replace('href="THIRD_PARTY.md" target="_blank" rel="noreferrer"', 'href="data:text/plain;charset=utf-8;base64,'+encode(license_data)+'" download="Sprechfaden-Lizenzen.txt"')
assert '</script' not in combined.lower()
html = re.sub(r'<script defer src="[^"]+"></script>', '', html)
html = html.replace('icon.svg','data:image/svg+xml;base64,'+encode(read('icon.svg')))
html = html.replace('<link rel="stylesheet" href="style.css">','<style>'+read('style.css').decode()+'</style>')
html = html.replace("script-src 'self'", "script-src 'sha256-"+encode(sha256(combined.encode()).digest())+"'")
html = html.replace('</body>','<script>'+combined+'</script></body>')
(output/'Sprechfaden.html').write_text(html,encoding='utf8')
if '--single' in sys.argv:
    sys.exit(0)
manifest = ''.join(sha256(read(name)).hexdigest()+'  '+name+'\n' for name in files)
with ZipFile(output/'Sprechfaden.zip','w',compression=ZIP_DEFLATED,compresslevel=9) as archive:
    for name in files:
        archive.writestr('Sprechfaden/'+name,read(name))
    archive.writestr('Sprechfaden/SHA256SUMS.txt',manifest)
with ZipFile(output/'Sprechfaden.zip') as archive:
    assert archive.testzip() is None
    target = base/'.work'/'unpacked'
    archive.extractall(target)
    for name in files:
        assert read(name)==(target/'Sprechfaden'/name).read_bytes()
print(len(files),'project files verified')
