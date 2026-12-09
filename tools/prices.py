"""Daily TCGplayer price sync for Skypiedia.

Runs once a day on GitHub Actions (see .github/workflows/prices.yml). Downloads
TCGplayer's One Piece products and prices from tcgcsv.com (which itself updates
once a day), matches each TCGplayer product to a Skypiedia card version, and
writes prices.json for the app plus prices-report.txt for checking the matches.

prices.json: {"asOf": "...", "v": {versionId: [productId, market, low, sure]}}
  Only certain matches go in "v" (one candidate for one version). For everything
  else, and for every card, "c": {cardNumber: [[productId, name, price, set], ...]}
  lists every TCGplayer product with that number; the app shows them by picture.
"""
import json, re, time, urllib.request, collections, datetime, os, sys

B = 'https://tcgcsv.com/tcgplayer/68'
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)


def get(url):
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'skypiedia-price-sync (github.com/lilzeemadeit/skypiedia)'})
            return json.load(urllib.request.urlopen(req, timeout=60))
        except Exception as e:
            if attempt == 2:
                raise
            time.sleep(3)


raw = open(os.path.join(ROOT, 'src', 'data.js'), encoding='utf-8').read()
data = json.loads(raw[raw.index('{'):raw.rindex('}') + 1])
cards = {r[0]: r for r in data['cards']}

groups = get(B + '/groups')['results']
gname = {g['groupId']: g['name'] for g in groups}


def set_code(name):
    """'OP08: Two Legends' -> 'OP-08', 'OP14-EB04: ...' -> 'OP14-EB04', 'ST-14: ...' -> 'ST-14', 'EB01: ...' -> 'EB-01'."""
    if 'Release Event' in name or 'Super Pre-Release' in name:
        return None
    m = re.match(r'(OP\d\d-EB\d\d):', name)
    if m:
        return m.group(1)
    m = re.match(r'(OP|EB|PRB)(\d\d):', name)
    if m:
        return f'{m.group(1)}-{m.group(2)}'
    m = re.match(r'ST-(\d\d):', name)
    if m:
        return f'ST-{m.group(1)}'
    return None


# products[number] -> list of (groupId, productId, name, market, low)
products = collections.defaultdict(list)
for g in groups:
    gid = g['groupId']
    try:
        prods = get(f'{B}/{gid}/products')['results']
        prices = get(f'{B}/{gid}/prices')['results']
    except Exception as e:
        print('skip group', gid, gname[gid], e, file=sys.stderr)
        continue
    pr = {}
    for p in prices:
        pid = p['productId']
        # prefer the plain listing, then any finish
        if pid not in pr or p.get('subTypeName') == 'Normal':
            pr[pid] = (p.get('marketPrice'), p.get('lowPrice'))
    for p in prods:
        num = next((e['value'] for e in p.get('extendedData', []) if e.get('name') == 'Number'), None)
        if not num:
            continue
        num = num.strip().upper()
        m, lo = pr.get(p['productId'], (None, None))
        products[num].append((gid, p['productId'], p['name'], m, lo))
    time.sleep(0.25)

PLAIN = re.compile(r'\s*\((\d{3})\)\s*')


def is_plain(name):
    """No variant tag in the name: 'Black Maria' or 'Tony Tony.Chopper (001)'."""
    return '(' not in PLAIN.sub(' ', name)


PROMO_LIKE = ('Promotion card', 'Other Product Card')
out, report, stats = {}, [], collections.Counter()
need_pick = set()
for cid, r in cards.items():
    vers = r[14]
    cands = products.get(cid, [])
    by_set = collections.defaultdict(list)
    for v in vers:
        by_set[v[2]].append(v[0])
    for s, vids in by_set.items():
        if s in PROMO_LIKE:
            pool = [p for p in cands if set_code(gname.get(p[0], '')) is None]
        else:
            pool = [p for p in cands if set_code(gname.get(p[0], '')) == s]
        pool = sorted(pool, key=lambda p: p[1])
        used = set()
        pairs = []
        # the regular print matches the one plain-named product
        base = [v for v in vids if v == cid]
        plain = [p for p in pool if is_plain(p[2])]
        if base and len(plain) == 1:
            pairs.append((cid, plain[0], 1)); used.add(plain[0][1])
        rest_v = [v for v in vids if v not in [x[0] for x in pairs]]
        rest_p = [p for p in pool if p[1] not in used]
        if s in PROMO_LIKE and not (len(rest_v) == 1 and len(rest_p) == 1):
            rest_v = []  # promo printings come from too many places to pair safely
        if rest_v and len(rest_v) == len(rest_p):
            sure = 1 if len(rest_v) == 1 else 2
            pairs += [(v, p, sure) for v, p in zip(rest_v, rest_p)]
        for v, p, sure in pairs:
            if sure == 1:
                out[v] = [p[1], p[3], p[4], 1]
            stats['sure' if sure == 1 else 'order'] += 1
            report.append(f'{"OK " if sure == 1 else "ORD"} {v:16} -> {p[1]:7} {p[2]} [{gname.get(p[0], "")}] ${p[3]}')
        for v in vids:
            if v not in out:
                need_pick.add(cid)
            if v not in out and v not in [x[0] for x in pairs]:
                stats['unmatched'] += 1
                report.append(f'--- {v:16} (set {s}) candidates: ' + '; '.join(f'{p[1]} {p[2]} [{gname.get(p[0], "")}]' for p in pool[:6]))

asof = datetime.datetime.now(datetime.timezone.utc).strftime('%b %-d, %Y')
# every TCGplayer product with this card number, so the app can let you pick the right art
short = lambda gid: gname.get(gid, '').split(':')[0]
pick = {cid: [[p[1], p[2], p[3] if p[3] is not None else p[4], short(p[0])] for p in sorted(products.get(cid, []), key=lambda p: p[1])][:16] for cid in sorted(cards) if products.get(cid)}  # every card, so the app can show all TCGplayer versions and prices
json.dump({'asOf': asof, 'v': out, 'c': pick}, open(os.path.join(ROOT, 'prices.json'), 'w'), separators=(',', ':'))

# ---- extra arts: TCGplayer listings that aren't one of the official versions ----
def art_label(name, cid):
    """'Black Maria (Illustration Box Vol.2) (Textured)' -> 'Illustration Box Vol.2 · Textured'; drops number tags like (119) or (OP05-119)."""
    tags = re.findall(r'\(([^()]*)\)|\[([^\[\]]*)\]', name)
    tags = [a or b for a, b in tags]
    keep = [t.strip() for t in tags if t.strip() and not re.fullmatch(r'\d{3}|[A-Z]{1,3}\d{0,2}-\d{3}', t.strip())]
    tail = re.sub(r'^.*?\s-\s(?=[A-Z]{1,3}\d{0,2}-\d{3})', '', name) if not keep and ' - ' in name else ''
    return ' · '.join(keep) or (tail if tail and tail != name else '')

def pool_key(gid):
    return set_code(gname.get(gid, '')) or 'PROMO'

extras, labels = {}, {}
for cid, r in cards.items():
    prods = products.get(cid, [])
    if not prods:
        continue
    vers = [v[0] for v in r[14]]
    sure_pids = {out[v][0]: v for v in vers if v in out}
    # name the official versions we matched for sure
    for pid_, v in sure_pids.items():
        if v != cid:
            pr = next((p for p in prods if p[1] == pid_), None)
            lab = art_label(pr[2], cid) if pr else ''
            if lab:
                labels[v] = lab
    ours = collections.Counter('PROMO' if v[2] in PROMO_LIKE else v[2] for v in r[14])
    pools = collections.defaultdict(list)
    for p in prods:
        pools[pool_key(p[0])].append(p)
    for key, plist in pools.items():
        plist = sorted(plist, key=lambda p: p[1])
        sure_here = [p for p in plist if p[1] in sure_pids]
        left_ours = max(0, ours.get(key, 0) - len(sure_here))
        unmatched = [p for p in plist if p[1] not in sure_pids]
        if len(unmatched) <= left_ours:
            continue  # every listing here is (probably) one of ours
        # the plain-named listings are most likely ours; the rest are extra arts
        plain = [p for p in unmatched if is_plain(p[2])][:left_ours]
        others = [p for p in unmatched if p not in plain]
        drop = left_ours - len(plain)
        extra = others[drop:] if drop > 0 else others
        for p in extra:
            extras.setdefault(cid, []).append([p[1], art_label(p[2], cid) or short(p[0]), short(p[0])])
json.dump({'asOf': asof, 'x': extras, 'lab': labels}, open(os.path.join(ROOT, 'extras.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
stats['extra_arts'] = sum(len(v) for v in extras.values())

with open(os.path.join(ROOT, 'prices-report.txt'), 'w') as f:
    f.write(f'As of {asof}: {dict(stats)}; {sum(len(v) for v in products.values())} TCGplayer products with a card number\n')
    f.write('\n'.join(sorted(report, key=lambda x: x[4:])))
print(asof, dict(stats))
