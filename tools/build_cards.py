import json,glob,re,collections,argparse
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description='Build the English card database')
parser.add_argument('--cards-dir', type=Path, default=ROOT / 'data' / 'punk-records' / 'english')
parser.add_argument('--legality-file', type=Path, default=ROOT / 'data' / 'SearchB18.dc.html')
parser.add_argument('--output', type=Path, default=ROOT / 'src' / 'data.js')
args = parser.parse_args()
R = str(args.cards_dir) + '/'
packs=json.load(open(R+'packs.json'))
def plabel(pid):
    p=packs.get(pid,{}); t=p.get('title_parts',{}) or {}
    return (t.get('label') or '').strip('[]') or p.get('raw_title','')[:20]
by=collections.defaultdict(list)
for f in glob.glob(R+'cards/*/*.json'):
    d=json.load(open(f)); base=re.sub(r'_[pr]\d+$','',d['id']); by[base].append(d)
CL={'Red':'R','Blue':'B','Green':'G','Purple':'P','Yellow':'Y','Black':'K'}
CT={'Leader':'Leader','Character':'Character','Event':'Event','Stage':'Stage'}
KW=['Rush','Blocker','Banish','Double Attack','Unblockable']
TIM=['On Play','When Attacking','On K.O.','Activate: Main','Main','Counter','End of Your Turn','On Your Opponent\'s Attack','Your Turn',"Opponent's Turn",'Once Per Turn']
tagre=re.compile(r'^(?:\s*\[[^\]]+\])*')
alias=re.compile(r"also treat this card's name as ((?:\[[^\]]+\][, ]*(?:and )?)+)",re.I)
out=[];kinds=collections.Counter()
for base,vs in by.items():
    vs.sort(key=lambda d:(d['id']!=base,d['id']))
    b=vs[0]
    eff=b.get('effect') or ''
    has=set()
    if b.get('trigger'): has.add('Trigger')
    for line in re.split(r'\n|<br>',eff):
        lead=tagre.match(line).group(0)
        for t in re.findall(r'\[([^\]]+)\]',lead):
            t2=re.sub(r' x\d+$','',t)
            if t2 in KW or t2 in ('On Play','When Attacking','On K.O.','Activate: Main','Main','Counter','End of Your Turn',"On Your Opponent's Attack"): has.add(t2)
    # printed keyword anywhere (tag + reminder text, not a grant to another card) or granted to this card itself
    for k in KW:
        K=re.escape(k)
        if re.search(r'(?<!gain )(?<!gains )\['+K+r'(?: x\d+)?\] ?\(',eff) or re.search(r'\b(?:this|This) (?:Character|card|Leader) (?:also )?gains? (?:\[[^\]]+\] )?\['+K+r'\]',eff): has.add(k)
    al=[x for m in alias.findall(eff) for x in re.findall(r'\[([^\]]+)\]',m)]
    seen=set();ver=[]
    for v in vs:
        vid=v['id']
        if vid in seen: vid=vid+'@'+v['pack_id']
        seen.add(vid)
        ver.append([vid,v.get('rarity') or '',plabel(v['pack_id'])])
    out.append([base,b['name'],CT.get(b['category'],b['category']),''.join(CL[c] for c in b['colors']),b.get('cost'),b.get('power'),b.get('counter'),max([v['block_number'] for v in vs if v.get('block_number') is not None] or [None],key=lambda x:-1 if x is None else x),eff,b.get('trigger') or '',b.get('types') or [],b.get('attributes') or [],sorted(has),al,ver])
out.sort(key=lambda r:r[0])
print(len(out), sum(len(r[14]) for r in out))
# legality
leg=args.legality_file.read_text(encoding='utf-8')
L=re.search(r"stillLegal: new Set\((\[.*?\])\), banned: new Set\((\[.*?\])\)",leg)
data={'asOf':'December 3, 2026','still':json.loads(L.group(1)),'banned':json.loads(L.group(2)),'cards':out}
args.output.write_text('window.DATA='+json.dumps(data,separators=(',',':'),ensure_ascii=False)+';', encoding='utf-8')
print(args.output.stat().st_size//1024,'KB')
c=collections.Counter(h for r in out for h in r[12]);print(c.most_common(14))
# sanity vs earlier R/Y non-leader base numbers
ry=[r for r in out if r[2]!='Leader' and set(r[3])<=set('RY') and r[3]]
print(len(ry), sum('Trigger' in r[12] for r in ry), sum('Rush' in r[12] for r in ry), sum('Blocker' in r[12] for r in ry), sum('Rev' in ' '.join(r[10]) or 'Revolutionary Army' in r[10] for r in ry))
