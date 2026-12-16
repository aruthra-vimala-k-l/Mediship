import sys;sys.path.insert(0,'.')
from lib import *

def hooks_common(s):
    s=s.replace("import React from 'react';","import React, { useEffect, useState } from 'react';",1)
    return s

# ---------- Radar
s=load('Radar'); s=hooks_common(s)
s=rep(s,'{"02:59"}','{mmss((req?.broadcastEndsAt ?? now) - now)}')
s=rep(s,'{"Asking 18 pharmacies nearby"}','{`Asking ${req?.nearbyCount ?? 18} pharmacies nearby`}')
s=add_imports(s,"import { useRouter } from 'expo-router';\nimport { mmss, useMyRequest } from '../state';")
s=add_hooks(s,"""  const router = useRouter();
  const { req, now } = useMyRequest();
  useEffect(() => {
    if (req?.status === 'held') router.replace('/match');
    else if (req?.status === 'unmatched') router.replace('/nomatch');
  }, [req?.status]);""")
save('Radar',s)

# ---------- Match
s=load('Match'); s=hooks_common(s)
s=rep(s,'{"KRISHNA"}','{(req?.pharmacy ?? "").split(" ")[0].toUpperCase()}')
s=rep(s,'{"Krishna Medicals accepted first"}','{`${req?.pharmacy ?? "A pharmacy"} accepted first`}')
s=rep(s,'{"3 pharmacies responded"}','{`${req?.respondedCount ?? 1} ${req?.respondedCount === 1 ? "pharmacy" : "pharmacies"} responded`}')
s=rep(s,'{"04:59"}','{mmss((req?.payByAt ?? now) - now)}')
s=add_imports(s,"import { useRouter } from 'expo-router';\nimport { mmss, useMyRequest } from '../state';")
s=add_hooks(s,"""  const router = useRouter();
  const { req, now } = useMyRequest();
  useEffect(() => {
    if (req?.status === 'expired') router.replace('/hold-expired');
    else if (req?.status === 'rx_rejected') router.replace('/rx-rejected');
  }, [req?.status]);""")
save('Match',s)

# ---------- Checkout
s=load('Checkout'); s=hooks_common(s)
i1=s.index('{"Crocin Advance 650mg × 1"}');st1=s.rfind('<View style',0,i1);e1=block_end(s,st1)
i2=s.index('{"Electral ORS 21.8g × 2"}');st2=s.rfind('<View style',0,i2);e2=block_end(s,st2)
row=s[st2:e2]
row=rep(row,'{"Electral ORS 21.8g × 2"}','{`${it.name} × ${it.qty}`}')
row=rep(row,'{"₹44.00"}','{`₹${(it.mrp * it.qty).toFixed(2)}`}')
s=s[:st1]+'{(req?.items ?? []).map((it) => (\n<React.Fragment key={it.id}>\n'+row+'\n</React.Fragment>\n))}'+s[e2:]
s=rep(s,'{"Your stock is held for 04:59"}','{`Your stock is held for ${mmss((req?.payByAt ?? now) - now)}`}')
s=rep(s,'{"Krishna Medicals"}','{req?.pharmacy ?? ""}')
s=rep(s,'{"₹139.00"}','{`₹${grand.toFixed(2)}`}')
s=rep(s,'{"Pay ₹139 via UPI"}','{`Pay ₹${grand} via UPI`}')
s=rep(s,'{"₹15.00"}','{`₹${PLATFORM_FEE.toFixed(2)}`}')
s=rep(s,'onPress={() => go("Collect.dc.html")}','onPress={() => pay(true)} onLongPress={() => pay(false)}')
s=add_imports(s,"import { useRouter } from 'expo-router';\nimport { mmss, useMyRequest } from '../state';\nimport { PLATFORM_FEE, backend } from '../backend';")
s=add_hooks(s,"""  const router = useRouter();
  const { req, now } = useMyRequest();
  const grand = (req?.total ?? 0) + PLATFORM_FEE;
  useEffect(() => {
    if (req?.status === 'expired') router.replace('/hold-expired');
  }, [req?.status]);
  // Payment is simulated for now: tap to succeed, long-press to preview a failed payment.
  const pay = async (ok: boolean) => {
    if (!req) return;
    if (!ok) return router.push('/pay-failed');
    const r = await backend.pay(req.id);
    if (r?.status === 'paid') router.replace('/collect');
    else router.replace('/hold-expired');
  };""")
save('Checkout',s)

# ---------- Collect
s=load('Collect')
s=rep(s,'{"Ready at Krishna Medicals (1.2 km)"}','{`Ready at ${req?.pharmacy ?? ""} (1.2 km)`}')
s=add_imports(s,"import { useMyRequest } from '../state';")
s=add_hooks(s,"  const { req } = useMyRequest();")
save('Collect',s)

# ---------- Complete
s=load('Complete'); s=hooks_common(s)
i=s.index('<TextInput defaultValue="on"');a=s.rfind('<View',0,i);e=block_end(s,a)
s=s[:a]+'<Stars value={stars} onChange={setStars} />'+s[e:]
s=rep(s,'{"Order complete. Received Crocin Advance and Electral ORS."}','{`Order complete. Received ${(req?.items ?? []).map((i) => i.name.split(" ")[0]).join(" and ")}.`}')
s=rep(s,'{"Rate Krishna Medicals"}','{`Rate ${req?.pharmacy ?? "the pharmacy"}`}')
s=rep(s,'onPress={() => go("Home.dc.html")}','onPress={done}')
s=add_imports(s,"import { useRouter } from 'expo-router';\nimport { useApp, useMyRequest } from '../state';\nimport { backend } from '../backend';")
s=s.replace("import { Radial, LinearGradient } from '../ui';","import { Radial, LinearGradient, Stars } from '../ui';") if "Radial, LinearGradient }" in s else s.replace("from '../ui';","from '../ui';",1)
if "Stars" not in s.split("export default")[0]:
    s=s.replace("import { useRouter } from 'expo-router';","import { useRouter } from 'expo-router';\nimport { Stars } from '../ui';",1)
s=add_hooks(s,"""  const router = useRouter();
  const { resetCart } = useApp();
  const { req } = useMyRequest();
  const [stars, setStars] = useState(0);
  useEffect(() => { if (req) void backend.collect(req.id); }, [req?.id]);
  const done = () => { resetCart(); router.replace('/home'); };""")
save('Complete',s)

# ---------- shared rebroadcast for NoMatch / HoldExpired
def rebroadcast_patch(name,oldcall,extra_imports=True):
    s=load(name)
    s=rep(s,oldcall,'onPress={again}')
    s=add_imports(s,"import { useRouter } from 'expo-router';\nimport { useApp, useMyRequest } from '../state';\nimport { backend } from '../backend';")
    s=add_hooks(s,"""  const router = useRouter();
  const { setReqId } = useApp();
  const { req } = useMyRequest();
  const again = async () => {
    if (!req) return router.replace('/cart');
    const r = await backend.create({ items: req.items, area: req.area, hasRx: req.hasRx });
    setReqId(r.id);
    router.replace('/radar');
  };""")
    save(name,s)
rebroadcast_patch('NoMatch','onPress={() => go("Radar.dc.html")}')
rebroadcast_patch('HoldExpired','onPress={() => go("Radar.dc.html")}')
s=load('HoldExpired'); s=rep(s,'{"Krishna Medicals has released the stock. You have not been charged, and your cart is saved."}','{`${req?.pharmacy ?? "The pharmacy"} has released the stock. You have not been charged, and your cart is saved.`}'); save('HoldExpired',s)

# ---------- PayFailed
s=load('PayFailed')
s=rep(s,'{"03:12"}','{mmss((req?.payByAt ?? now) - now)}')
s=rep(s,'{"Pay ₹139 again"}','{`Pay ₹${(req?.total ?? 0) + PLATFORM_FEE} again`}')
s=rep(s,'{"Your order is not confirmed yet. Krishna Medicals is still holding your stock for "}','{`Your order is not confirmed yet. ${req?.pharmacy ?? "The pharmacy"} is still holding your stock for `}')
s=add_imports(s,"import { mmss, useMyRequest } from '../state';\nimport { PLATFORM_FEE } from '../backend';")
s=add_hooks(s,"  const { req, now } = useMyRequest();")
save('PayFailed',s)

# ---------- RxRejected
s=load('RxRejected')
s=rep(s,'{"Krishna Medicals says the photo is unclear. Make sure the doctor\'s name, date and medicines are readable. You have not been charged."}','{`${req?.pharmacy ?? "The pharmacy"} says the photo is unclear. Make sure the doctor\'s name, date and medicines are readable. You have not been charged.`}')
s=add_imports(s,"import { useMyRequest } from '../state';")
s=add_hooks(s,"  const { req } = useMyRequest();")
save('RxRejected',s)
print('customer side ok')
