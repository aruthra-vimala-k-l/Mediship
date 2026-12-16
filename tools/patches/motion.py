import sys,re,json;sys.path.insert(0,'.')
from lib import *

def retag(s,idx,props):
    assert s.startswith('<View style=',idx),s[idx:idx+40]
    end=block_end(s,idx); block=s[idx:end]
    new='<AView '+props+' style='+block[len('<View style='):-len('</View>')]+'</AView>'
    return s[:idx]+new+s[end:]
def retag_all(s,pattern,propsfn):
    n=0
    while True:
        ms=[m for m in re.finditer(pattern,s) if not s.startswith('<AView',m.start())]
        if not ms: return s
        m=ms[0]; s=retag(s,m.start(),propsfn(n)); n+=1
def ensure_import(s,names):
    m=re.search(r"import \{([^}]*)\} from '\.\./ui';",s)
    if m:
        have=[x.strip() for x in m.group(1).split(',')]
        for n in names:
            if n not in have: have.append(n)
        return s.replace(m.group(0),"import { "+", ".join(have)+" } from '../ui';")
    return s.replace("export default function","import { "+", ".join(names)+" } from '../ui';\n\nexport default function",1)
def confetti(s):
    m=re.search(r'<Svg width="390" height="(\d+)"[^>]*?pointerEvents="none">(.*?)</Svg>',s,re.S)
    if not m: return s
    pieces=[]
    for r in re.finditer(r'<Rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="2" fill="([^"]+)" transform="rotate\((-?[\d.]+)',m.group(2)):
        x,y,w,h,f,rot=r.groups();pieces.append({'k':'r','x':float(x),'y':float(y),'w':float(w),'h':float(h),'rot':float(rot),'fill':f})
    for c in re.finditer(r'<Circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)" fill="([^"]+)"',m.group(2)):
        x,y,r_,f=c.groups();d=float(r_)*2;pieces.append({'k':'c','x':float(x),'y':float(y),'w':d,'h':d,'rot':0,'fill':f})
    assert pieces
    return s[:m.start()]+'<Confetti width={390} height={%s} pieces={%s} />'%(m.group(1),json.dumps(pieces))+s[m.end():]
def wrap_text(s,marker,props):
    i=s.index(marker); a=s.rfind('<Text style',0,i); e=block_end(s,a)
    return s[:a]+'<AView '+props+' style={{}}>'+s[a:e]+'</AView>'+s[e:]
def wrap_svg(s,width,props,style='{{alignSelf:"center"}}'):
    m=re.search(r'<Svg width="%s"'%width,s); a=m.start(); e=block_end(s,a)
    return s[:a]+'<AView '+props+' style='+style+'>'+s[a:e]+'</AView>'+s[e:]

# Home: pulsing rings on the Broadcast button
s=load('Home')
s=retag_all(s,r'<View style=\{\{"borderTopLeftRadius":9999[^<]*"position":"absolute"\}\}></View>',lambda n:f'anim="pulse" dur={{2400}} delay={{{n*800}}}')
save('Home',ensure_import(s,['AView']) if 'AView' in s else s) if False else None
s=ensure_import(s,['AView']); save('Home',s)

# Radar: rotating sweep + blinking pharmacies
s=load('Radar')
s=retag_all(s,r'<View style=\{\{[^}]*\}\}><Conic/></View>',lambda n:'anim="spin" dur={3000}')
s=retag_all(s,r'<View style=\{\{[^}]*\}\}><Svg width="17"',lambda n:f'anim="breathe" amp={{28}} dur={{1800}} delay={{{n*330}}}')
save('Radar',ensure_import(s,['AView']))

# Splash
s=load('Splash')
s=retag_all(s,r'<View style=\{\{"left":34,[^}]*\}\}><Svg',lambda n:'anim="float" amp={10} dur={3000}')
s=retag_all(s,r'<View style=\{\{"top":168,[^}]*\}\}><Svg',lambda n:'anim="float" amp={9} dur={3400} delay={500}')
s=retag_all(s,r'<View style=\{\{"top":420,[^}]*\}\}><Svg',lambda n:'anim="float" amp={8} dur={3800} delay={900}')
s=retag_all(s,r'<View style=\{\{[^}]*"width":208[^}]*\}\}><Svg',lambda n:'anim="breathe" amp={5} dur={3200}')
s=retag_all(s,r'<View style=\{\{[^}]*"width":460[^}]*\}\}><Radial',lambda n:'anim="breathe" amp={8} dur={4200}')
save('Splash',ensure_import(s,['AView']))

# Login / SignUp / OTP: floating header art and breathing glow
for n,w in [('Login',370),('SignUp',230),('Otp',260)]:
    s=load(n)
    s=retag_all(s,r'<View style=\{\{[^}]*\}\}><Svg width="%d"'%w,lambda i:'anim="float" amp={6} dur={3600}')
    s=retag_all(s,r'<View style=\{\{[^}]*"width":3\d0[^}]*\}\}><Radial',lambda i:'anim="breathe" amp={8} dur={4200}')
    save(n,ensure_import(s,['AView']))

# Verified / Complete / Match: confetti + pop-in
for n in ['Verified','Complete','Match']:
    s=load(n); s=confetti(s)
    if n!='Match':
        s=retag_all(s,r'<View style=\{\{[^}]*\}\}><LinearGradient[^>]*/>\n?<Svg width="90"',lambda i:'anim="pop" delay={150}')
        names=['AView','Confetti']
    else:
        s=retag_all(s,r'<View style=\{\{[^}]*\}\}><Svg width="320"',lambda i:'anim="pop" delay={250}')
        s=retag_all(s,r'<View style=\{\{[^}]*"width":440[^}]*\}\}><Radial',lambda i:'anim="breathe" amp={8} dur={3600}')
        s=wrap_text(s,'{"found!"}','anim="rise" delay={100}')
        names=['AView','Confetti']
    save(n,ensure_import(s,names))

# Failure screens
s=load('NoMatch'); s=wrap_svg(s,300,'anim="float" amp={6} dur={3400}'); save('NoMatch',ensure_import(s,['AView']))
s=load('PayFailed'); s=retag_all(s,r'<View style=\{\{[^}]*\}\}><Svg width="70"',lambda i:'anim="pop"'); save('PayFailed',ensure_import(s,['AView']))
for n in ['RxRejected','HoldExpired']:
    s=load(n); s=retag_all(s,r'<View style=\{\{[^}]*\}\}><Svg width="84"',lambda i:'anim="float" amp={6} dur={3200}'); save(n,ensure_import(s,['AView']))
print('motion ok')
