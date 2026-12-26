// GENERATED from wireframe 18 by gen/gen.js, then hand-edited. Do not regenerate over edits.
import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { LinearGradient, Check } from '../ui';
import { useGo } from '../nav';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { offered } from '../state';
import { usePharmacy } from '../pharmacies';
import { Req, backend } from '../backend';
import { EmptyState, HoldChips } from '../ui';

export default function PharmacyConfirmScreen() {
  const go = useGo();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { name: pharmacyName } = usePharmacy();
  const [rxUri, setRxUri] = useState<string | undefined>();
  const [req, setReq] = useState<Req | undefined>();
  const [hold, setHold] = useState(30);
  useEffect(() => { if (id) void backend.get(id, 'pharmacy').then(async (r) => { const ok = r && r.status === 'open' ? r : undefined; setReq(ok); setRxUri(ok ? await backend.rxUrl(ok) : undefined); }); }, [id]);
  const confirm = async () => {
    if (!req) return;
    const r = await backend.makeOffer(req.id, pharmacyName, hold); // the customer picks among all pharmacies that respond
    if (!r) { setReq(undefined); return; } // customer already chose someone else or cancelled: show "Request gone"
    offered.add(req.id);
    router.replace('/pharmacy');
  };
  const reject = async () => {
    if (req) await backend.rejectRx(req.id, pharmacyName);
    router.replace('/pharmacy');
  };
  if (!req) return <EmptyState title="Request gone" body="The customer may have chosen another pharmacy or cancelled." onBack={() => router.replace('/pharmacy')} />;
  return (
<View style={{"overflow":"hidden","flexDirection":"column","backgroundColor":"rgb(246, 248, 245)","flex":1}}><View style={{"paddingTop":36,"paddingRight":14,"paddingLeft":14,"borderBottomRightRadius":26,"borderBottomLeftRadius":26,"height":96,"flexShrink":0,"flexDirection":"row","alignItems":"center","rowGap":8,"columnGap":8,"boxShadow":"rgba(20, 56, 37, 0.28) 0px 8px 20px","overflow":"hidden"}}><LinearGradient pointerEvents="none" colors={["rgb(34, 99, 63)","rgb(20, 56, 37)","rgb(13, 38, 24)"]} locations={[0,0.6,1]} start={{x:0.250,y:0.067}} end={{x:0.750,y:0.933}} style={StyleSheet.absoluteFill}/><Pressable onPress={() => router.back()} accessibilityLabel="Back" accessibilityRole="button" style={{"width":44,"height":44,"flexDirection":"row","alignItems":"center","justifyContent":"center"}}><Svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{position:"relative"}}><Path d="M19 12H5M11 6l-6 6 6 6"/></Svg></Pressable>
<Text style={{"flexGrow":1,"color":"rgb(255, 255, 255)","fontFamily":"BricolageGrotesque_700Bold","fontSize":17,"textAlign":"center","letterSpacing":-0.34}}>{"Confirm stock"}</Text>
<View style={{"width":44}}></View></View>
<View style={{"paddingTop":10,"paddingRight":20,"paddingBottom":28,"paddingLeft":20,"flexGrow":1,"flexDirection":"column","rowGap":14,"columnGap":14}}><Text style={{"color":"rgb(85, 97, 90)","fontFamily":"Inter_400Regular","fontSize":14}}>{"Check the items are on the shelf. The customer picks from every pharmacy that responds."}</Text>
<View style={{"paddingTop":16,"paddingRight":16,"paddingBottom":16,"paddingLeft":16,"borderTopLeftRadius":14,"borderTopRightRadius":14,"borderBottomRightRadius":14,"borderBottomLeftRadius":14,"borderTopWidth":1,"borderTopColor":"rgb(221, 229, 221)","borderStyle":"solid","borderRightWidth":1,"borderRightColor":"rgb(221, 229, 221)","borderBottomWidth":1,"borderBottomColor":"rgb(221, 229, 221)","borderLeftWidth":1,"borderLeftColor":"rgb(221, 229, 221)","flexDirection":"column","rowGap":10,"columnGap":10,"backgroundColor":"rgb(255, 255, 255)"}}>{req.items.map((it) => (
<React.Fragment key={it.id}>
<View style={{"height":44,"flexDirection":"row","alignItems":"center","rowGap":12,"columnGap":12}}><Check initial/>
<Text style={{"color":"rgb(18, 22, 26)","fontFamily":"Inter_400Regular","fontSize":14}}>{`${it.name} × ${it.qty}`}</Text></View>
</React.Fragment>
))}</View>
{rxUri ? <View style={{gap:6}}><Text style={{color:"rgb(18, 22, 26)",fontFamily:"BricolageGrotesque_700Bold",fontSize:15}}>{"Prescription"}</Text><Image source={{uri:rxUri}} resizeMode="contain" style={{width:"100%",height:180,borderRadius:12,backgroundColor:"#fff"}} /></View> : null}
<Text style={{"marginTop":8,"color":"rgb(18, 22, 26)","fontFamily":"BricolageGrotesque_700Bold","fontSize":15,"letterSpacing":-0.3}}>{"Hold for pickup after payment"}</Text>
<HoldChips value={hold} onChange={setHold} />
<Text style={{"color":"rgb(85, 97, 90)","fontFamily":"Inter_400Regular","fontSize":12,"lineHeight":18}}>{"Only your pharmacy holds this order. If payment is not made in 5 minutes, the hold ends."}</Text>
<View style={{"marginTop":"auto","flexDirection":"column"}}><Pressable onPress={confirm} accessibilityRole="button" style={{"borderTopLeftRadius":10,"borderTopRightRadius":10,"borderBottomRightRadius":10,"borderBottomLeftRadius":10,"height":52,"flexShrink":0,"flexDirection":"row","alignItems":"center","justifyContent":"center","boxShadow":"rgba(232, 122, 62, 0.42) 0px 10px 22px","overflow":"hidden"}}><LinearGradient pointerEvents="none" colors={["rgb(255, 162, 92)","rgb(232, 122, 62)","rgb(224, 103, 44)"]} locations={[0,0.55,1]} start={{x:0.146,y:0.146}} end={{x:0.854,y:0.854}} style={StyleSheet.absoluteFill}/><Text style={{"color":"rgb(18, 22, 26)","fontFamily":"Inter_600SemiBold","fontSize":15}}>{"Send my offer"}</Text></Pressable>
{req.hasRx ? <Pressable onPress={reject} accessibilityRole="button" style={{"height":44,"flexDirection":"row","alignItems":"center","justifyContent":"center"}}><Text style={{"color":"rgb(18, 22, 26)","fontFamily":"Inter_600SemiBold","fontSize":13,"textDecorationLine":"underline"}}>{"Prescription unclear? Reject it"}</Text></Pressable> : null}</View></View></View>
  );
}
