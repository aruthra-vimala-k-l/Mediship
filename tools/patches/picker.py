# Wires the medicine picker (/search) into Home, Categories, Cart; cart empty state; PayFailed retry.
import re, pathlib
S = pathlib.Path('src/screens')

# Categories: 7 tiles in order
p = S/'Categories.tsx'; t = p.read_text()
cats = ['Fever & Cold','First Aid','Pain Relief','Baby Care','Cough & Flu','Digestive Care','Skin Care']
it = iter(cats)
def rep(m): return 'onPress={() => router.push({ pathname: \'/search\', params: { cat: %r } })}' % next(it)
t = re.sub(r'onPress=\{\(\) => go\("Cart\.dc\.html"\)\}', rep, t, count=7)
if 'useRouter' not in t:
    t = t.replace("import { useGo } from '../nav';", "import { useGo } from '../nav';\nimport { useRouter } from 'expo-router';")
    t = t.replace("const go = useGo();", "const go = useGo();\n  const router = useRouter();", 1)
p.write_text(t)

# Home: quick tiles (Categories.dc.html x3), search submit, broadcast card
p = S/'Home.tsx'; t = p.read_text()
it = iter(['Fever & Cold','First Aid','Pain Relief'])
t = re.sub(r'onPress=\{\(\) => go\("Categories\.dc\.html"\)\}', lambda m: 'onPress={() => router.push({ pathname: \'/search\', params: { cat: %r } })}' % next(it), t, count=3)
t = t.replace('<TextInput placeholder="Search medicine or salt"', '<TextInput onSubmitEditing={(e) => router.push({ pathname: \'/search\', params: { q: e.nativeEvent.text } })} returnKeyType="search" placeholder="Search medicine or salt"', 1)
# big Broadcast card and the small camera/other Cart links -> search
t = t.replace('onPress={() => go("Cart.dc.html")} accessibilityRole="button" style={{"paddingRight":22', 'onPress={() => router.push(\'/search\')} accessibilityRole="button" style={{"paddingRight":22', 1)
if 'useRouter' not in t:
    t = t.replace("import { useGo } from '../nav';", "import { useGo } from '../nav';\nimport { useRouter } from 'expo-router';")
    t = t.replace("const go = useGo();", "const go = useGo();\n  const router = useRouter();", 1)
p.write_text(t)

# Cart: add another -> search; empty state
p = S/'Cart.tsx'; t = p.read_text()
t = t.replace('onPress={() => go("Categories.dc.html")} accessibilityRole="button" style={{"borderTopLeftRadius":12', 'onPress={() => router.push(\'/search\')} accessibilityRole="button" style={{"borderTopLeftRadius":12', 1)
t = t.replace('{"Add another medicine"}', '{items.length ? "Add another medicine" : "Add a medicine"}', 1)
p.write_text(t)

# PayFailed: Pay again retries payment
p = S/'PayFailed.tsx'; t = p.read_text()
t = t.replace('onPress={() => go("Collect.dc.html")}', 'onPress={async () => { if (req) { await backend.pay(req.id); router.replace(\'/collect\'); } }}', 1)
t = t.replace("import { PLATFORM_FEE } from '../backend';", "import { PLATFORM_FEE, backend } from '../backend';\nimport { useRouter } from 'expo-router';")
t = t.replace("const go = useGo();", "const go = useGo();\n  const router = useRouter();", 1)
p.write_text(t)
