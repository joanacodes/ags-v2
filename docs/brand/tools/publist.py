"""Print the artifact file list for out/, split into batches of at most 250 (index.html first)."""
import os, json, sys
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get('AGS_BUILD', os.path.dirname(HERE) + '/.build/').rstrip('/') + '/kit/'
items = [{'as': 'index.html', 'path': OUT + 'index.html'}]
for root, _, fs in sorted(os.walk(OUT)):
    for f in sorted(fs):
        rel = os.path.relpath(os.path.join(root, f), OUT)
        if rel in ('index.html', 'tokens.json') or rel.startswith(('illos/', 'signs/t/', 'myths/t/', 'symbols/')):
            continue
        items.append({'as': rel, 'path': OUT + rel})
batches = [items[i:i + 250] for i in range(0, len(items), 250)]
which = int(sys.argv[1]) if len(sys.argv) > 1 else -1
if which < 0:
    print(len(items), 'files in', len(batches), 'batches')
else:
    print(json.dumps(batches[which]))
