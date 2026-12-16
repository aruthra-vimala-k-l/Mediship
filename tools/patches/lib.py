import re,sys
D='/home/user/mediship-repo/src/screens/'
TAG=re.compile(r'<(/?)([A-Za-z][A-Za-z0-9.]*)((?:[^<>]|=>|\{[^{}]*(?:\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}[^{}]*)*\})*?)(/?)>')
def block_end(s,start):
    """index just after the element that opens at s[start]"""
    depth=0;i=start
    while True:
        m=TAG.search(s,i)
        if not m: raise ValueError('unbalanced')
        closing,name,_,selfc=m.groups()
        if closing: depth-=1
        elif not selfc: depth+=1
        i=m.end()
        if depth==0 or (not closing and selfc and depth==0): return i
def enclosing_start(s,marker_idx,prefix):
    """start of the nearest element before marker_idx whose open tag starts with prefix"""
    return s.rfind(prefix,0,marker_idx)
def load(n): return open(D+n+'.tsx').read()
def save(n,s): open(D+n+'.tsx','w').write(s)
def rep(s,old,new,count=1):
    assert old in s, 'missing: '+old[:80]
    return s.replace(old,new,count) if count else s.replace(old,new)

def add_imports(s,lines):
    return s.replace("import { useGo } from '../nav';","import { useGo } from '../nav';\n"+lines,1) if "import { useGo } from '../nav';" in s else s.replace("export default function","\n".join([lines])+"\n\nexport default function",1)
def add_hooks(s,code):
    return s.replace("  const go = useGo();\n","  const go = useGo();\n"+code+"\n",1) if "  const go = useGo();\n" in s else re.sub(r"(export default function \w+\(\) \{\n)",lambda m:m.group(1)+code+"\n",s,count=1)
