// GENERATED from wireframe 21 by gen/gen.js, then hand-edited. Do not regenerate over edits.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { LinearGradient, AView } from '../ui';
import { useGo } from '../nav';
import { mmss, useMyRequest } from '../state';
import { PLATFORM_FEE, backend } from '../backend';
import { useRouter } from 'expo-router';

export default function PayFailedScreen() {
  const go = useGo();
  const router = useRouter();
  const { req, now } = useMyRequest();
  return (
<View style={{"overflow":"hidden","flexDirection":"column","backgroundColor":"rgb(246, 248, 245)","flex":1}}><View style={{"paddingTop":36,"paddingRight":14,"paddingLeft":14,"borderBottomRightRadius":26,"borderBottomLeftRadius":26,"height":96,"flexShrink":0,"flexDirection":"row","alignItems":"center","rowGap":8,"columnGap":8,"boxShadow":"rgba(20, 56, 37, 0.28) 0px 8px 20px","overflow":"hidden"}}><LinearGradient pointerEvents="none" colors={["rgb(34, 99, 63)","rgb(20, 56, 37)","rgb(13, 38, 24)"]} locations={[0,0.6,1]} start={{x:0.250,y:0.067}} end={{x:0.750,y:0.933}} style={StyleSheet.absoluteFill}/><Pressable onPress={() => go("Checkout.dc.html")} accessibilityLabel="Back" accessibilityRole="button" style={{"width":44,"height":44,"flexDirection":"row","alignItems":"center","justifyContent":"center"}}><Svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{position:"relative"}}><Path d="M19 12H5M11 6l-6 6 6 6"/></Svg></Pressable>
<Text style={{"flexGrow":1,"color":"rgb(255, 255, 255)","fontFamily":"BricolageGrotesque_700Bold","fontSize":17,"textAlign":"center","letterSpacing":-0.34}}>{"Payment failed"}</Text>
<View style={{"width":44}}></View></View>
<View style={{"paddingTop":34,"paddingRight":24,"paddingBottom":28,"paddingLeft":24,"flexGrow":1,"flexDirection":"column","alignItems":"center","rowGap":14,"columnGap":14}}><AView anim="pop" style={{"borderTopLeftRadius":74,"borderTopRightRadius":74,"borderBottomRightRadius":74,"borderBottomLeftRadius":74,"width":148,"height":148,"flexDirection":"row","alignItems":"center","justifyContent":"center","boxShadow":"rgba(232, 122, 62, 0.1) 0px 0px 0px 16px","backgroundColor":"rgb(251, 233, 221)"}}><Svg width="70" height="70" viewBox="0 0 24 24" fill="none" stroke="#12161A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{position:"relative"}}><Path d="M6 6l12 12M18 6L6 18"/></Svg></AView>
<Text style={{"marginTop":14,"color":"rgb(18, 22, 26)","fontFamily":"BricolageGrotesque_700Bold","fontSize":28,"lineHeight":32,"textAlign":"center","letterSpacing":-0.56}}>{"Payment didn't go through"}</Text>
<Text style={{"color":"rgb(85, 97, 90)","fontFamily":"Inter_400Regular","fontSize":15,"lineHeight":22,"textAlign":"center"}}>{`Your order is not confirmed yet. ${req?.pharmacy ?? "The pharmacy"} is still holding your stock for `}<Text style={{"color":"rgb(85, 97, 90)","fontFamily":"Inter_700Bold","fontSize":15,"lineHeight":22}}>{mmss((req?.payByAt ?? now) - now)}</Text>{"."}</Text>
<View style={{"marginTop":"auto","flexDirection":"column","alignSelf":"stretch","rowGap":12,"columnGap":12}}><Pressable onPress={async () => { if (req) { const r = await backend.pay(req.id); if (r?.status !== 'paid') { router.replace('/hold-expired'); return; } router.replace('/collect'); } }} accessibilityRole="button" style={{"borderTopLeftRadius":10,"borderTopRightRadius":10,"borderBottomRightRadius":10,"borderBottomLeftRadius":10,"height":52,"flexShrink":0,"flexDirection":"row","alignItems":"center","justifyContent":"center","boxShadow":"rgba(232, 122, 62, 0.42) 0px 10px 22px","overflow":"hidden"}}><LinearGradient pointerEvents="none" colors={["rgb(255, 162, 92)","rgb(232, 122, 62)","rgb(224, 103, 44)"]} locations={[0,0.55,1]} start={{x:0.146,y:0.146}} end={{x:0.854,y:0.854}} style={StyleSheet.absoluteFill}/><Text style={{"color":"rgb(18, 22, 26)","fontFamily":"Inter_600SemiBold","fontSize":15,"textAlign":"center"}}>{`Pay ₹${(req?.total ?? 0) + PLATFORM_FEE} again`}</Text></Pressable>
<Pressable onPress={() => go("Checkout.dc.html")} accessibilityRole="button" style={{"borderTopLeftRadius":10,"borderTopRightRadius":10,"borderBottomRightRadius":10,"borderBottomLeftRadius":10,"borderTopWidth":1.5,"borderTopColor":"rgb(18, 22, 26)","borderStyle":"solid","borderRightWidth":1.5,"borderRightColor":"rgb(18, 22, 26)","borderBottomWidth":1.5,"borderBottomColor":"rgb(18, 22, 26)","borderLeftWidth":1.5,"borderLeftColor":"rgb(18, 22, 26)","height":52,"flexShrink":0,"flexDirection":"row","alignItems":"center","justifyContent":"center","backgroundColor":"rgb(255, 255, 255)"}}><Text style={{"color":"rgb(18, 22, 26)","fontFamily":"Inter_600SemiBold","fontSize":15,"textAlign":"center"}}>{"Back to bill"}</Text></Pressable>
<Text style={{"color":"rgb(85, 97, 90)","fontFamily":"Inter_400Regular","fontSize":12,"textAlign":"center"}}>{"If money left your account, check your UPI app before paying again."}</Text></View></View></View>
  );
}
