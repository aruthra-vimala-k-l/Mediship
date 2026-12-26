// GENERATED from wireframe 12 by gen/gen.js, then hand-edited. Do not regenerate over edits.
import { ROLE_LINE } from '../brand';
import React, { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { LinearGradient } from '../ui';
import { useGo } from '../nav';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { DEMO_PAYMENTS, PAYMENTS_TEST } from '../config';
import { useAuth } from '../auth';
import { startPayment } from '../payments';
import { mmss, useApp, useMyRequest } from '../state';
import { PLATFORM_FEE, DELIVERY_FEE, Fulfilment, backend } from '../backend';

export default function CheckoutScreen() {
  const go = useGo();
  const router = useRouter();
  const { reqId, setReqId, area } = useApp();
  const { req, now } = useMyRequest();
  const { profile, activeAddress } = useAuth();
  const { order } = useLocalSearchParams<{ order?: string }>();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  // Back from the hosted payment page without a confirmation yet (closed it, or still processing): allow another try.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') setBusy(false); });
    return () => sub.remove();
  }, []);
  useEffect(() => { if (order && order !== reqId) setReqId(order); }, [order]); // coming back from the payment page
  const grand = PLATFORM_FEE + (req?.deliveryFee ?? 0);
  const rxPickupOnly = !!req?.hasRx || !!req?.items.some((i) => i.custom); // unclassified, asked-by-name items are collected in person too // v1: prescription orders are collected in person so the pharmacist can check the Rx
  const choose = (f: Fulfilment) => { if (f === "delivery" && rxPickupOnly) return; if (req && req.fulfilment !== f) void backend.setFulfilment(req.id, f); };
  useEffect(() => {
    if (req?.status === 'expired') router.replace('/hold-expired');
    if (req?.status === 'paid') router.replace('/collect');   // set by the gateway's signed webhook
  }, [req?.status]);
  // Demo mode: tap to succeed, long-press to preview a failed payment. Real mode: open the gateway's page and wait for its confirmation.
  const pay = async (ok: boolean) => {
    if (!req || busy) return;
    if (DEMO_PAYMENTS) {
      if (!ok) return router.push('/pay-failed');
      const r = await backend.pay(req.id);
      if (r?.status === 'paid') router.replace('/collect');
      else router.replace('/hold-expired');
      return;
    }
    setBusy(true); setErr('');
    const e = await startPayment(req, profile, activeAddress);
    if (e) { setErr(e); setBusy(false); }
  };
  if (!req) return null;
  return (
<View style={{"overflow":"hidden","flexDirection":"column","backgroundColor":"rgb(246, 248, 245)","flex":1}}><View style={{"paddingTop":36,"paddingRight":14,"paddingLeft":14,"borderBottomRightRadius":26,"borderBottomLeftRadius":26,"height":96,"flexShrink":0,"flexDirection":"row","alignItems":"center","rowGap":8,"columnGap":8,"boxShadow":"rgba(20, 56, 37, 0.28) 0px 8px 20px","overflow":"hidden"}}><LinearGradient pointerEvents="none" colors={["rgb(34, 99, 63)","rgb(20, 56, 37)","rgb(13, 38, 24)"]} locations={[0,0.6,1]} start={{x:0.250,y:0.067}} end={{x:0.750,y:0.933}} style={StyleSheet.absoluteFill}/><Pressable onPress={() => go("Match.dc.html")} accessibilityLabel="Back" accessibilityRole="button" style={{"width":44,"height":44,"flexDirection":"row","alignItems":"center","justifyContent":"center"}}><Svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{position:"relative"}}><Path d="M19 12H5M11 6l-6 6 6 6"/></Svg></Pressable>
<Text style={{"flexGrow":1,"color":"rgb(255, 255, 255)","fontFamily":"BricolageGrotesque_700Bold","fontSize":17,"textAlign":"center","letterSpacing":-0.34}}>{"Review & Pay"}</Text>
<View style={{"width":44}}></View></View>
<View style={{"paddingTop":10,"paddingRight":20,"paddingBottom":28,"paddingLeft":20,"flexGrow":1,"flexDirection":"column","rowGap":14,"columnGap":14}}><Text style={{"paddingTop":12,"paddingRight":14,"paddingBottom":12,"paddingLeft":14,"borderTopLeftRadius":10,"borderTopRightRadius":10,"borderBottomRightRadius":10,"borderBottomLeftRadius":10,"backgroundColor":"rgb(251, 233, 221)","color":"rgb(18, 22, 26)","fontFamily":"Inter_700Bold","fontSize":13}}>{`Your stock is held for ${mmss((req?.payByAt ?? now) - now)}`}</Text>
<View style={{"paddingTop":14,"paddingRight":14,"paddingBottom":14,"paddingLeft":14,"borderTopLeftRadius":12,"borderTopRightRadius":12,"borderBottomRightRadius":12,"borderBottomLeftRadius":12,"borderTopWidth":1,"borderTopColor":"rgb(221, 229, 221)","borderStyle":"solid","borderRightWidth":1,"borderRightColor":"rgb(221, 229, 221)","borderBottomWidth":1,"borderBottomColor":"rgb(221, 229, 221)","borderLeftWidth":1,"borderLeftColor":"rgb(221, 229, 221)","flexDirection":"row","alignItems":"center","rowGap":12,"columnGap":12,"backgroundColor":"rgb(255, 255, 255)"}}><Svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#143825" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{position:"relative"}}><Path d="M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-5h4v5"/></Svg>
<View style={{"flexDirection":"column","rowGap":4,"columnGap":4}}><Text style={{"color":"rgb(18, 22, 26)","fontFamily":"Inter_700Bold","fontSize":15}}>{req?.pharmacy ?? ""}</Text>
<Text style={{"color":"rgb(85, 97, 90)","fontFamily":"Inter_400Regular","fontSize":12}}>{req?.fulfilment === "delivery" ? `Delivery to ${area} · ${req?.pharmacyDistanceKm ?? 1.2} km away` : `Pickup · ${req?.pharmacyDistanceKm ?? 1.2} km · ${Math.round((req?.pharmacyDistanceKm ?? 1.2) * 12)} min walk`}</Text></View></View>
<View style={{flexDirection:"row",gap:10}}><Pressable onPress={() => choose("pickup")} accessibilityRole="radio" style={{flex:1,padding:12,borderRadius:12,borderWidth:1.5,borderColor:req?.fulfilment==="pickup"?"rgb(20, 56, 37)":"rgb(221, 229, 221)",backgroundColor:req?.fulfilment==="pickup"?"rgb(233, 239, 232)":"#fff",gap:2}}><Text style={{fontFamily:"Inter_700Bold",fontSize:14,color:"rgb(18, 22, 26)"}}>{"I will collect"}</Text><Text style={{fontFamily:"Inter_400Regular",fontSize:12,color:"rgb(85, 97, 90)"}}>{"Free, at the pharmacy"}</Text></Pressable><Pressable onPress={() => choose("delivery")} disabled={rxPickupOnly} accessibilityRole="radio" accessibilityState={{disabled:rxPickupOnly}} style={{opacity:rxPickupOnly?0.45:1,flex:1,padding:12,borderRadius:12,borderWidth:1.5,borderColor:req?.fulfilment==="delivery"?"rgb(20, 56, 37)":"rgb(221, 229, 221)",backgroundColor:req?.fulfilment==="delivery"?"rgb(233, 239, 232)":"#fff",gap:2}}><Text style={{fontFamily:"Inter_700Bold",fontSize:14,color:"rgb(18, 22, 26)"}}>{"Delivery partner"}</Text><Text style={{fontFamily:"Inter_400Regular",fontSize:12,color:"rgb(85, 97, 90)"}}>{`+₹${DELIVERY_FEE} partner fee`}</Text></Pressable></View>{rxPickupOnly && <Text style={{color:"rgb(85, 97, 90)",fontFamily:"Inter_400Regular",fontSize:12}}>{"Prescription orders and items asked by name are collected in person so the pharmacist can check them."}</Text>}
<Text style={{"marginTop":8,"color":"rgb(18, 22, 26)","fontFamily":"BricolageGrotesque_700Bold","fontSize":16,"letterSpacing":-0.32}}>{"Bill details"}</Text>
{(req?.items ?? []).map((it) => (
<React.Fragment key={it.id}>
<View style={{"flexDirection":"row","justifyContent":"space-between","rowGap":12,"columnGap":12}}><Text style={{"color":"rgb(18, 22, 26)","fontFamily":"Inter_400Regular","fontSize":14}}>{`${it.name} × ${it.qty}`}</Text>
<Text style={{"color":"rgb(18, 22, 26)","fontFamily":"Inter_400Regular","fontSize":14}}>{"At MRP"}</Text></View>
</React.Fragment>
))}
<View style={{"flexDirection":"column","rowGap":4,"columnGap":4}}><View style={{"flexDirection":"row","justifyContent":"space-between","rowGap":12,"columnGap":12}}><Text style={{"color":"rgb(18, 22, 26)","fontFamily":"Inter_400Regular","fontSize":14}}>{"Sortit platform fee"}</Text>
<Text style={{"color":"rgb(18, 22, 26)","fontFamily":"Inter_400Regular","fontSize":14}}>{`₹${PLATFORM_FEE.toFixed(2)}`}</Text></View>
<Text style={{"color":"rgb(85, 97, 90)","fontFamily":"Inter_400Regular","fontSize":12}}>{"Covers pharmacy matching and stock hold"}</Text></View>
{req?.fulfilment === "delivery" ? <View style={{flexDirection:"row",justifyContent:"space-between"}}><Text style={{color:"rgb(18, 22, 26)",fontFamily:"Inter_400Regular",fontSize:14}}>{"Delivery partner fee"}</Text><Text style={{color:"rgb(18, 22, 26)",fontFamily:"Inter_400Regular",fontSize:14}}>{`₹${req.deliveryFee.toFixed(2)}`}</Text></View> : null}
<View style={{"height":1,"backgroundColor":"rgb(221, 229, 221)"}}></View>
<View style={{"flexDirection":"row","justifyContent":"space-between"}}><Text style={{"color":"rgb(18, 22, 26)","fontFamily":"Inter_700Bold","fontSize":18}}>{"Total"}</Text>
<Text style={{"color":"rgb(18, 22, 26)","fontFamily":"Inter_700Bold","fontSize":18}}>{`₹${grand.toFixed(2)}`}</Text></View>
<Text style={{"color":"rgb(85, 97, 90)","fontFamily":"Inter_400Regular","fontSize":12}}>{"You pay the pharmacy for the medicines at MRP when you collect. The fee above covers matching only."}</Text>
<View style={{"marginTop":"auto","flexDirection":"column","rowGap":10,"columnGap":10}}><Pressable onPress={() => pay(true)} onLongPress={DEMO_PAYMENTS && __DEV__ ? () => pay(false) : undefined} disabled={busy} accessibilityRole="button" style={{"borderTopLeftRadius":10,"borderTopRightRadius":10,"borderBottomRightRadius":10,"borderBottomLeftRadius":10,"height":52,"flexShrink":0,"flexDirection":"row","alignItems":"center","justifyContent":"center","boxShadow":"rgba(232, 122, 62, 0.42) 0px 10px 22px","overflow":"hidden"}}><LinearGradient pointerEvents="none" colors={["rgb(255, 162, 92)","rgb(232, 122, 62)","rgb(224, 103, 44)"]} locations={[0,0.55,1]} start={{x:0.146,y:0.146}} end={{x:0.854,y:0.854}} style={StyleSheet.absoluteFill}/><Text style={{"color":"rgb(18, 22, 26)","fontFamily":"Inter_600SemiBold","fontSize":15}}>{busy ? 'Opening payment page…' : `Pay ₹${grand}`}</Text></Pressable>
<Text style={{"color":"rgb(85, 97, 90)","fontFamily":"Inter_400Regular","fontSize":12,"textAlign":"center"}}>{DEMO_PAYMENTS ? "Demo payment: no real money moves in this version" : PAYMENTS_TEST ? "Test mode: the payment page uses test UPI and cards. No real money moves." : "Pay with UPI, card or netbanking on the secure payment page."}</Text>{err ? <Text accessibilityRole="alert" style={{color:"rgb(160, 40, 20)",fontFamily:"Inter_600SemiBold",fontSize:13,textAlign:"center"}}>{err}</Text> : null}{busy && !DEMO_PAYMENTS ? <Text style={{color:"rgb(85, 97, 90)",fontFamily:"Inter_400Regular",fontSize:12,textAlign:"center"}}>{"Waiting for the payment confirmation…"}</Text> : null}<Text style={{"color":"rgb(85, 97, 90)","fontFamily":"Inter_400Regular","fontSize":12,"textAlign":"center"}}>{"The pharmacy confirms the exact product and MRP when you collect. " + ROLE_LINE}</Text></View></View></View>
  );
}
