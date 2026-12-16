import sys;sys.path.insert(0,'.')
from lib import *

# ---------- PharmacyHome (dashboard)
s=load('PharmacyHome')
s=rep(s,'{"Krishna Medicals"}','{pharmacyName}')
s=rep(s,'{"2 items"}','{first ? `${first.items.reduce((n, i) => n + i.qty, 0)} items` : "None"}')
s=rep(s,'{"Hold ends in"}','{first?.status === "paid" ? "Pickup by" : "Payment due in"}')
s=rep(s,'{"28 min"}','{first ? mmss((first.status === "paid" ? first.pickupUntil! : first.payByAt!) - now) : "-"}')
s=rep(s,'onPress={() => go("PharmacyRequest.dc.html")}','onPress={() => router.push("/pharmacy/request")}')
s=add_imports(s,"import { useRouter } from 'expo-router';\nimport { mmss, useApp, useHeld } from '../state';")
s=add_hooks(s,"""  const router = useRouter();
  const { pharmacyName } = useApp();
  const { list, now } = useHeld(pharmacyName);
  const first = list[0];""")
save('PharmacyHome',s)

# ---------- PharmacyRequest (P2)
s=load('PharmacyRequest'); s=s.replace("import React from 'react';","import React from 'react';",1)
i1=s.index('{"Crocin Advance 650mg"}');st1=s.rfind('<View style',0,i1);e1=block_end(s,st1)
i2=s.index('{"Electral ORS 21.8g"}');st2=s.rfind('<View style',0,i2);e2=block_end(s,st2)
row=s[st2:e2]
row=rep(row,'{"Electral ORS 21.8g"}','{it.name}')
row=rep(row,'{"2 sachets"}','{`${it.qty} ${it.unit}${it.qty > 1 ? "s" : ""}`}')
s=s[:st1]+'{req.items.map((it) => (\n<React.Fragment key={it.id}>\n'+row+'\n</React.Fragment>\n))}'+s[e2:]
s=rep(s,'{"02:41 left to respond"}','{`${mmss(req.broadcastEndsAt - now)} left to respond`}')
s=rep(s,'{"Attached"}','{req.hasRx ? "Attached" : "Not needed"}')
s=rep(s,'{"₹124"}','{`₹${req.total}`}')
s=rep(s,'onPress={() => go("PharmacyConfirm.dc.html")}','onPress={() => router.push({ pathname: "/pharmacy/confirm", params: { id: req.id } })}')
s=rep(s,'onPress={() => go("PharmacyHome.dc.html")}','onPress={() => router.replace("/pharmacy")}')
# split: wrap whole return in a guard
s=s.replace("  return (\n","  if (!req) return <EmptyState title=\"No open requests\" body=\"New requests show up here the moment a customer broadcasts one.\" onBack={() => router.replace('/pharmacy')} />;\n  return (\n",1)
s=add_imports(s,"import { useRouter } from 'expo-router';\nimport { mmss, useOpenRequests } from '../state';\nimport { EmptyState } from '../ui';")
s=add_hooks(s,"""  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { list, now } = useOpenRequests();
  const req = list.find((r) => r.id === id) ?? list[0];""")
s=s.replace("import { useRouter } from 'expo-router';","import { useLocalSearchParams, useRouter } from 'expo-router';",1)
save('PharmacyRequest',s)

# ---------- PharmacyConfirm (P3)
s=load('PharmacyConfirm'); s=s.replace("import React from 'react';","import React, { useEffect, useState } from 'react';",1)
# item checkbox rows -> map
i1=s.index('{"Crocin Advance 650mg × 1"}');st1=s.rfind('<View style',0,i1);e1=block_end(s,st1)
i2=s.index('{"Electral ORS 21.8g × 2"}');st2=s.rfind('<View style',0,i2);e2=block_end(s,st2)
row=s[st2:e2]
row=rep(row,'{"Electral ORS 21.8g × 2"}','{`${it.name} × ${it.qty}`}')
s=s[:st1]+'{req.items.map((it) => (\n<React.Fragment key={it.id}>\n'+row+'\n</React.Fragment>\n))}'+s[e2:]
# chips
i=s.index('<TextInput defaultValue="on"');a=s.rfind('<View',0,i);a=s.rfind('<View style={{"rowGap":8',0,i)
e=block_end(s,a)
s=s[:a]+'<HoldChips value={hold} onChange={setHold} />'+s[e:]
s=rep(s,'onPress={() => go("PharmacyHome.dc.html")}','onPress={confirm}')
s=rep(s,'onPress={() => go("RxRejected.dc.html")}','onPress={reject}')
s=s.replace('onPress={() => go("PharmacyRequest.dc.html")}','onPress={() => router.back()}')
s=s.replace("  return (\n","  if (!req) return <EmptyState title=\"Request gone\" body=\"Someone else may have accepted it first, or the customer cancelled.\" onBack={() => router.replace('/pharmacy')} />;\n  return (\n",1)
s=add_imports(s,"import { useLocalSearchParams, useRouter } from 'expo-router';\nimport { useApp } from '../state';\nimport { Req, backend } from '../backend';\nimport { EmptyState, HoldChips } from '../ui';")
s=add_hooks(s,"""  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { pharmacyName } = useApp();
  const [req, setReq] = useState<Req | undefined>();
  const [hold, setHold] = useState(30);
  useEffect(() => { if (id) void backend.get(id).then((r) => setReq(r && r.status === 'open' ? r : undefined)); }, [id]);
  const confirm = async () => {
    if (!req) return;
    await backend.confirmHold(req.id, pharmacyName, hold); // returns nothing if another pharmacy was first
    router.replace('/pharmacy');
  };
  const reject = async () => {
    if (req) await backend.rejectRx(req.id, pharmacyName);
    router.replace('/pharmacy');
  };""")
save('PharmacyConfirm',s)

# ---------- PharmacyAlert: tap opens the newest open request
s=load('PharmacyAlert')
s=rep(s,'onPress={() => go("PharmacyRequest.dc.html")}','onPress={() => router.push("/pharmacy/request")}')
s=rep(s,'{"New request 1.2 km away"}','{first ? "New request 1.2 km away" : "No new requests"}')
s=rep(s,'{"Crocin Advance 650mg and 1 more. First to accept gets the order."}','{first ? `${first.items[0].name}${first.items.length > 1 ? ` and ${first.items.length - 1} more` : ""}. First to accept gets the order.` : "You will be notified when a customer broadcasts a request."}')
s=rep(s,'{"Open to respond · 02:41 left"}','{first ? `Open to respond · ${mmss(first.broadcastEndsAt - now)} left` : "Waiting"}')
s=add_imports(s,"import { useRouter } from 'expo-router';\nimport { mmss, useOpenRequests } from '../state';")
s=add_hooks(s,"""  const router = useRouter();
  const { list, now } = useOpenRequests();
  const first = list[0];""")
save('PharmacyAlert',s)
print('pharmacy ok')
