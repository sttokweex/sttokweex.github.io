"""Generate content-addressed assets and update every page before publication."""
from pathlib import Path
import hashlib,re
root=Path(__file__).resolve().parents[1]
for name in ['styles.css','portfolio.js','theme.js']:
 data=(root/name).read_bytes()
 source=Path(name)
 dest='assets/'+source.stem+'.'+hashlib.sha256(data).hexdigest()[:12]+source.suffix
 (root/dest).write_bytes(data)
 for page in root.glob('*.html'):
  text=page.read_text()
  pattern=r'((?:href|src)=")(?:assets/)?'+re.escape(source.stem)+r'(?:\.[0-9a-f]{12})?'+re.escape(source.suffix)+r'(?:\?[^"]*)?(")'
  page.write_text(re.sub(pattern,lambda m:m[1]+dest+m[2],text))
