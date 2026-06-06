#!/usr/bin/env python3
"""
TimeKeep Pro — index.html Auto-Patcher
Run in the SAME folder as your index.html.
"""
import os, sys, shutil, re

INDEX = 'index.html'
BACKUP = 'index.html.bak'
SCRIPT_TAG = '<script src="app-core-batch-fix.js"></script>'

if not os.path.exists(INDEX):
    print(f'[ERROR] {INDEX} not found in current directory.')
    sys.exit(1)

with open(INDEX, 'r', encoding='utf-8') as f:
    html = f.read()

if 'app-core-batch-fix.js' in html:
    print('[INFO] Already patched. No changes needed.')
    sys.exit(0)

patterns = [
    r'(<script\s+src=["\']app-core\.js["\']>\s*</script>)',
    r'(<script\s+src=["\']js/app-core\.js["\']>\s*</script>)',
]

patched = False
for pat in patterns:
    match = re.search(pat, html, re.IGNORECASE)
    if match:
        pos = match.end()
        html = html[:pos] + '\n' + SCRIPT_TAG + html[pos:]
        patched = True
        break

if not patched:
    html = html.replace('</body>', SCRIPT_TAG + '\n</body>')
    patched = True

shutil.copy2(INDEX, BACKUP)
print(f'[OK] Backed up {INDEX} -> {BACKUP}')

with open(INDEX, 'w', encoding='utf-8') as f:
    f.write(html)

print(f'[OK] Patched! Added {SCRIPT_TAG}')
print('Done! The JS auto-injects batch toolbar & checkboxes at runtime.')
