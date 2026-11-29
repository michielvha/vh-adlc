"""compare.py old.log new.log pattern[,pattern...] : changed files against untouched docs-drift files of the same two runs"""
import re,sys,collections,statistics
def load(p):
    t=collections.defaultdict(float); n=collections.Counter(); cur=None
    for l in open(p,errors='replace'):
        m=re.search(r'##\[group\](tests/\S+):',l)
        if m: cur=m.group(1); continue
        m=re.search(r'\((pass|fail)\) (.*) \[([\d.]+)ms\]',l)
        if m and cur: t[cur]+=float(m.group(3))/1000; n[cur]+=1
    return t,n
(a,na),(b,nb)=load(sys.argv[1]),load(sys.argv[2]); pats=sys.argv[3].split(',')
hit=lambda k:any(k.endswith('/'+p+'.test.ts') for p in pats)
ctl=[k for k in a if k in b and not hit(k) and a[k]>5 and 'docs-drift' in k and na[k]==nb[k] and not k.endswith('/closure-controller.test.ts')]
r=[b[k]/a[k] for k in ctl]
R=sum(b[k] for k in ctl)/sum(a[k] for k in ctl)
print('control files',len(ctl),'sum ratio %.3f median %.3f range %.2f-%.2f'%(R,statistics.median(r),min(r),max(r)))
ch=[k for k in a if hit(k) and k in b]
print('changed total %.0f -> %.0f ratio %.3f; relative to control %.3f'%(sum(a[k] for k in ch),sum(b[k] for k in ch),sum(b[k] for k in ch)/sum(a[k] for k in ch),sum(b[k] for k in ch)/sum(a[k] for k in ch)/R))
for k in sorted(ch,key=lambda k:-a[k]): print('  %6.1f -> %6.1f  ratio %.2f  vs control %.2f  tests %d/%d %s'%(a[k],b[k],b[k]/a[k],b[k]/a[k]/R,na[k],nb[k],k.split('/')[-1]))
