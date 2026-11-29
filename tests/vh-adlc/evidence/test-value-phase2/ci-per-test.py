"""pertest.py file-stem before-log,before-log.. after-log,after-log.. : per test, min-max of seconds normalised to the untouched-file speed of its run"""
import re,sys,collections,statistics
EXCL={'shared-fixture','closure-controller','closure-controller-resume','closure-worker','native-controller','trial-publication','audit-report'}
def load(p):
    t=collections.defaultdict(list); cur=None
    for l in open(p+'.log',errors='replace'):
        m=re.search(r'##\[group\](tests/\S+):',l)
        if m: cur=m.group(1).split('/')[-1].replace('.test.ts',''); dd='docs-drift' in m.group(1); continue
        m=re.search(r'\((pass|fail)\) (.*) \[([\d.]+)ms\]',l)
        if m and cur: t[(dd,cur)].append((m.group(2),float(m.group(3))/1000))
    return t
stem,B,A=sys.argv[1],sys.argv[2].split(','),sys.argv[3].split(',')
runs={p:load(p) for p in B+A}
ref=runs[A[-1]]
def speed(p):
    ks=[k for k in ref if k[0] and k[1] not in EXCL and k in runs[p] and len(ref[k])==len(runs[p][k]) and sum(x for _,x in ref[k])>5 and 'native' not in k[1] and 'normal' not in k[1]]
    return statistics.median(sum(x for _,x in runs[p][k])/sum(x for _,x in ref[k]) for k in ks)
sp={p:speed(p) for p in runs}
print('run speed vs '+A[-1],{p:round(v,2) for p,v in sp.items()})
rows=collections.OrderedDict()
for p in B+A:
    for i,(n,x) in enumerate(runs[p][(True,stem)]): rows.setdefault(n if sum(1 for m,_ in runs[p][(True,stem)] if m==n)==1 else n+'#'+str(i),{})[p]=x/sp[p]
f=lambda n,ps:[rows[n][p] for p in ps if p in rows[n]]
tb=ta=0
for n in rows:
    b,a=f(n,B),f(n,A)
    if not b or not a: continue
    mb,ma=statistics.mean(b),statistics.mean(a); tb+=mb; ta+=ma
    print('%6.1f (%5.1f-%5.1f) -> %6.1f (%5.1f-%5.1f)  %.2f %s'%(mb,min(b),max(b),ma,min(a),max(a),ma/mb,n[:105]))
print('file %.0f -> %.0f ratio %.2f'%(tb,ta,ta/tb))
