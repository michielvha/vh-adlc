import subprocess,re
p='tests/vh-adlc/docs-drift/shared-fixture.ts'
orig=open(p).read()
muts={
 'no-restore':('else for (const [live, pristine] of shared.trees) restoreTree(pristine, live);','else {}'),
 'extra-files-stay':('if (!wanted.has(name)) rmSync(','if (false) rmSync('),
 'mode-not-restored':('chmodSync(target, lstatSync(source).mode & 0o7777);',''),
 'directory-replaced':('if (kind.isDirectory() && current?.isDirectory()) { restoreTree(from, to); continue; }',''),
 'not-frozen':('freezePlain(fixture, new Set());',''),
 'map-not-frozen':('if (value instanceof Map) { for (const item of value.values()) freezePlain(item, seen); return; }',''),
 'used-unchecked':('throw Error("Shared fixture path outside its owned roots: " + path);','void path;'),
 'throw-not-kept':('catch (error) { if (inUse) keep(); throw error; }','catch (error) { inUse = false; throw error; }'),
 'unfinished-not-kept':('if (inUse) keep();\n    if (!shared)','if (!shared)'),
 'pass-kept':('await body(...args); inUse = false;','await body(...args);'),
 'error-swallowed':('if (inUse) keep(); throw error;','if (inUse) keep();'),
}
try:
  for k,(a,b) in muts.items():
    assert orig.count(a)==1,(k,orig.count(a))
    open(p,'w').write(orig.replace(a,b))
    r=subprocess.run(['bun','test','tests/vh-adlc/docs-drift/shared-fixture.test.ts'],capture_output=True,text=True)
    o=r.stdout+r.stderr
    print(k,'KILLED' if r.returncode else 'SURVIVED', re.findall(r'\(fail\) (.{0,60})',o), re.findall(r'error: (.{0,70})',o)[:1])
finally:
  open(p,'w').write(orig)
