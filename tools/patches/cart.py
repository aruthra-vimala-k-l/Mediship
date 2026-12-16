import sys;sys.path.insert(0,'.')
from lib import *
s=load('Cart')
i1=s.index('{"Crocin Advance 650mg"}');st1=s.rfind('<View style={{"paddingTop":14,"paddingRight":14',0,i1);e1=block_end(s,st1)
c1=s[st1:e1]
i2=s.index('{"Electral ORS 21.8g"}');st2=s.rfind('<View style={{"paddingTop":14,"paddingRight":14',0,i2);e2=block_end(s,st2)
c2=s[st2:e2]
def first_svg(c):
    a=c.index('<Svg');return c[a:block_end(c,a)]
svg1,svg2=first_svg(c1),first_svg(c2)
t=c2.replace(svg2,"{it.id==='crocin'?(\n"+svg1+"\n):(\n"+svg2+"\n)}",1)
t=rep(t,'{"Electral ORS 21.8g"}','{it.name}')
t=rep(t,'{"ORS sachet"}','{it.pack}')
t=rep(t,'{"₹44"}','{`₹${it.mrp * it.qty}`}')
t=rep(t,'{"2 × ₹22"}','{it.qty > 1 ? `${it.qty} × ₹${it.mrp}` : ""}')
t=rep(t,'accessibilityLabel="Decrease quantity of Electral ORS 21.8g"','accessibilityLabel={`Decrease quantity of ${it.name}`} onPress={() => setQty(it.id, it.qty - 1)}')
t=rep(t,'accessibilityLabel="Increase quantity of Electral ORS 21.8g"','accessibilityLabel={`Increase quantity of ${it.name}`} onPress={() => setQty(it.id, it.qty + 1)}')
t=rep(t,'{"2"}','{it.qty}')
j=t.index('{"Remove"}');k=t.rfind('<Pressable accessibilityRole="button"',0,j)
t=t[:k]+'<Pressable onPress={() => remove(it.id)} accessibilityRole="button"'+t[k+len('<Pressable accessibilityRole="button"'):]
s=s[:st1]+'{items.map((it) => (\n<React.Fragment key={it.id}>\n'+t+'\n</React.Fragment>\n))}'+s[e2:]
s=rep(s,'{"₹124"}','{`₹${total}`}')
s=rep(s,'onPress={() => go("Radar.dc.html")}','onPress={onBroadcast}')
s=add_imports(s,"import { useRouter } from 'expo-router';\nimport { useApp } from '../state';\nimport { backend } from '../backend';")
s=add_hooks(s,"""  const router = useRouter();
  const { items, setQty, remove, area, setReqId } = useApp();
  const total = items.reduce((n, i) => n + i.mrp * i.qty, 0);
  const onBroadcast = async () => {
    if (!items.length) return;
    const r = await backend.create({ items, area, hasRx: true });
    setReqId(r.id);
    router.push('/radar');
  };""")
save('Cart',s)
print('cart ok')
