"""Read the reference archive as data, without extracting files to project paths."""
import io,json,sys,zipfile,hashlib
from pathlib import Path
src,dest=map(Path,sys.argv[1:3])
with zipfile.ZipFile(src) as z:
    api=json.loads(z.read('LITER_0.9_API.json'))
    assert api['source_commit']=='fcb64bf331f96480aa83f1f0ed2ca212ca951a39'
    with zipfile.ZipFile(io.BytesIO(z.read('LITER_0.9_EXAMPLES.zip'))) as ex:
        projects={name:json.loads(ex.read(name)) for name in ex.namelist() if name.endswith('.terproj')}
assert len(api['commands'])==231 and len(projects)==16
dest.write_text(json.dumps(dict(api=api,projects=projects,archiveSHA256=hashlib.sha256(src.read_bytes()).hexdigest()),ensure_ascii=False),encoding='utf-8')
