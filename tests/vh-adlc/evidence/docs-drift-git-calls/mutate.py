"""Plant each defect in a scratch copy and run immutable-reads.test.ts: python3 mutate.py <checkout> <scratch copy>"""
import os, re, shutil, subprocess, sys
SRC, C = (path.rstrip('/') + '/' for path in sys.argv[1:3])
P='plugins/vh-adlc/scripts/docs-drift/'
T='tests/vh-adlc/docs-drift/immutable-reads.test.ts'
shutil.copy(SRC+T,C+T)
M=[
('skip completeHistory once a tree is kept','snapshot.ts','  completeHistory(repo, sourceCommit);\n  const loaded','  if (!commitReads(repo, sourceCommit)?.tree) completeHistory(repo, sourceCommit);\n  const loaded'),
('drop rev-list missing check','snapshot.ts','  if (missing.includes(63)) incomplete("missing history objects");',''),
('drop shallow check','snapshot.ts','  if (shallow !== "false") incomplete("shallow history");',''),
('drop graft check','snapshot.ts','if (existsSync(grafts) && readFileSync(grafts).length > 0) incomplete("grafted history");',''),
('skip settings object check','settings.ts','if (reads?.settings && checkObjects) requireSettingsObjects','if (false) requireSettingsObjects'),
('settings check ignores commit','settings.ts','if (end !== "" || rest.length !== 0 || fields?.[1] !== sourceCommit) invalid("source_commit");',''),
('settings check ignores blob','settings.ts','if (blob !== read.blob + " blob " + read.size) invalid("committed settings file");',''),
('no copy on reuse','snapshot.ts','return copyTree(reads.tree)','return reads.tree'),
('shallow copy of bytes','immutable-reads.ts','Buffer.from(blob.bytes)','blob.bytes'),
('settings not cloned','settings.ts','parseSettings(structuredClone(read.value))','parseSettings(read.value)'),
('key without repository','immutable-reads.ts','realpathSync(repo) + "\\0" + commit','commit'),
('key without commit','immutable-reads.ts','realpathSync(repo) + "\\0" + commit','realpathSync(repo)'),
('history not kept','snapshot.ts','  history?.set(key, digest);\n',''),
('no command scope','runtime-validation.ts','() => withImmutableReads(work)','work'),
('limit ignored','immutable-reads.ts','if (!store || store.bytes + size > store.limit) return;','if (!store) return;'),
('settings kept before validation','settings.ts','  const settings = parseSettings(structuredClone(read.value));\n  if (reads) reads.settings = read;','  if (reads) reads.settings = read;\n  const settings = parseSettings(structuredClone(read.value));'),
('newline fallback removed','snapshot.ts','return answers.length === questions.length ? answers : questions.map(question => gitPath(repo, ...question));','return answers;'),
('scope never ends','immutable-reads.ts','reads.run({ commits: new Map(), bytes: 0, limit }, work)','(reads.enterWith({ commits: new Map(), bytes: 0, limit }), work())'),
('no scope checkOnePublication','publication-controller.ts','return withImmutableReads(() => checkOnePublication(input));','return checkOnePublication(input);'),
('no scope publishOnePublication','publication-controller.ts','return withImmutableReads(() => publishOnePublication(input, run));','return publishOnePublication(input, run);'),
('no scope resumeOnePublication','publication-controller.ts','return withImmutableReads(() => resumeOnePublication(input, run));','return resumeOnePublication(input, run);'),
('no scope checkOneClosure','closure-controller.ts','return withImmutableReads(() => checkOneClosure(input));','return checkOneClosure(input);'),
('no scope publishOneClosure','closure-controller.ts','return withImmutableReads(() => publishOneClosure(input, run));','return publishOneClosure(input, run);'),
('no scope resumeOneClosure','closure-controller.ts','return withImmutableReads(() => resumeOneClosure(input, run));','return resumeOneClosure(input, run);'),
('read sets share history','snapshot.ts','key = canonicalJSON(prefixes).toString()','key = ""'),
]
env=dict(os.environ,PATH="/opt/homebrew/opt/coreutils/libexec/gnubin:"+os.environ['PATH'])
def fresh():
    for f in ('snapshot.ts','settings.ts','immutable-reads.ts','runtime-validation.ts','publication-controller.ts','closure-controller.ts'):
        shutil.copy(SRC+P+f,C+P+f)
def run():
    r=subprocess.run(['bun','test',T,'--timeout','60000'],cwd=C,env=env,capture_output=True,text=True)
    o=r.stdout+r.stderr
    return r.returncode,re.findall(r'\(fail\) (.*?) \[',o)
fresh(); print('clean',run())
for name,f,a,b in M:
    fresh(); s=open(C+P+f).read(); assert s.count(a)==1,(name,s.count(a)); open(C+P+f,'w').write(s.replace(a,b))
    c,fails=run(); print('KILLED' if c else 'SURVIVED',name,fails[:3])
fresh()
