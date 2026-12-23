from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parent
with ZipFile(root.parent / 'kiwi-writer.zip', 'w', ZIP_DEFLATED) as archive:
    for name in ['kiwi-writer.php', 'writer.js']:
        archive.write(root / name, 'kiwi-writer/' + name)

page = """<!doctype html><html lang="ja"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>FaB 記事作成</title><div id="kiwi-writer"></div><script>"""
(root.parent / 'writer.html').write_text(
    page + (root / 'writer.js').read_text(encoding='utf8') + '</script></html>', encoding='utf8')
