// GENERATED from wireframe 17 by gen/gen.js, then hand-edited. Do not regenerate over edits.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { LinearGradient } from '../ui';
import { useGo } from '../nav';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { mmss, useOpenRequests } from '../state';
import { EmptyState } from '../ui';

export default function PharmacyRequestScreen() {
  const go = useGo();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { list, now } = useOpenRequests();
  const req = list.find((r) => r.id === id) ?? list[0];
  if (!req) return <EmptyState title="No open requests" body="New requests show up here the moment a customer broadcasts one." onBack={() => router.replace('/pharmacy')} />;
  return (
<View style={{"overflow":"hidden","flexDirection":"column","backgroundColor":"rgb(246, 248, 245)","flex":1}}><View style={{"paddingTop":36,"paddingRight":14,"paddingLeft":14,"borderBottomRightRadius":26,"borderBottomLeftRadius":26,"height":96,"flexShrink":0,"flexDirection":"row","alignItems":"center","rowGap":8,"columnGap":8,"boxShadow":"rgba(20, 56, 37, 0.28) 0px 8px 20px","overflow":"hidden"}}><LinearGradient pointerEvents="none" colors={["rgb(34, 99, 63)","rgb(20, 56, 37)","rgb(13, 38, 24)"]} locations={[0,0.6,1]} start={{x:0.250,y:0.067}} end={{x:0.750,y:0.933}} style={StyleSheet.absoluteFill}/><Pressable onPress={() => go("PharmacyAlert.dc.html")} accessibilityLabel="Back" accessibilityRole="button" style={{"width":44,"height":44,"flexDirection":"row","alignItems":"center","justifyContent":"center"}}><Svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{position:"relative"}}><Path d="M19 12H5M11 6l-6 6 6 6"/></Svg></Pressable>
<Text style={{"flexGrow":1,"color":"rgb(255, 255, 255)","fontFamily":"BricolageGrotesque_700Bold","fontSize":17,"textAlign":"center","letterSpacing":-0.34}}>{"New request"}</Text>
<View style={{"width":44}}></View></View>
<View style={{"paddingTop":10,"paddingRight":20,"paddingBottom":28,"paddingLeft":20,"flexGrow":1,"flexDirection":"column","rowGap":14,"columnGap":14}}><Text style={{"paddingTop":12,"paddingRight":14,"paddingBottom":12,"paddingLeft":14,"borderTopLeftRadius":10,"borderTopRightRadius":10,"borderBottomRightRadius":10,"borderBottomLeftRadius":10,"backgroundColor":"rgb(251, 233, 221)","color":"rgb(18, 22, 26)","fontFamily":"Inter_700Bold","fontSize":13}}>{`${mmss(req.broadcastEndsAt - now)} left to respond`}</Text>
<View style={{"paddingTop":16,"paddingRight":16,"paddingBottom":16,"paddingLeft":16,"borderTopLeftRadius":14,"borderTopRightRadius":14,"borderBottomRightRadius":14,"borderBottomLeftRadius":14,"borderTopWidth":1,"borderTopColor":"rgb(221, 229, 221)","borderStyle":"solid","borderRightWidth":1,"borderRightColor":"rgb(221, 229, 221)","borderBottomWidth":1,"borderBottomColor":"rgb(221, 229, 221)","borderLeftWidth":1,"borderLeftColor":"rgb(221, 229, 221)","flexDirection":"column","rowGap":10,"columnGap":10,"backgroundColor":"rgb(255, 255, 255)"}}>{req.items.map((it) => (
<React.Fragment key={it.id}>
<View style={{"flexDirection":"row","justifyContent":"space-between","rowGap":12,"columnGap":12}}><Text style={{"color":"rgb(85, 97, 90)","fontFamily":"Inter_400Regular","fontSize":14,"flexShrink":1}}>{it.name}{it.custom ? " (asked by name: confirm product)" : it.rx && !req.hasRx ? " (needs Rx)" : ""}</Text>
<Text style={{"color":"rgb(18, 22, 26)","fontFamily":"Inter_700Bold","fontSize":14}}>{`${it.qty} ${it.unit}${it.qty > 1 ? "s" : ""}`}</Text></View>
</React.Fragment>
))}</View>
<View style={{"paddingTop":16,"paddingRight":16,"paddingBottom":16,"paddingLeft":16,"borderTopLeftRadius":14,"borderTopRightRadius":14,"borderBottomRightRadius":14,"borderBottomLeftRadius":14,"borderTopWidth":1,"borderTopColor":"rgb(221, 229, 221)","borderStyle":"solid","borderRightWidth":1,"borderRightColor":"rgb(221, 229, 221)","borderBottomWidth":1,"borderBottomColor":"rgb(221, 229, 221)","borderLeftWidth":1,"borderLeftColor":"rgb(221, 229, 221)","flexDirection":"column","rowGap":10,"columnGap":10,"backgroundColor":"rgb(255, 255, 255)"}}><View style={{"flexDirection":"row","justifyContent":"space-between","rowGap":12,"columnGap":12}}><Text style={{"color":"rgb(85, 97, 90)","fontFamily":"Inter_400Regular","fontSize":14}}>{"Customer distance"}</Text>
<Text style={{"color":"rgb(18, 22, 26)","fontFamily":"Inter_700Bold","fontSize":14}}>{"1.2 km"}</Text></View>
<View style={{"flexDirection":"row","justifyContent":"space-between","rowGap":12,"columnGap":12}}><Text style={{"color":"rgb(85, 97, 90)","fontFamily":"Inter_400Regular","fontSize":14}}>{"Collection"}</Text>
<Text style={{"color":"rgb(18, 22, 26)","fontFamily":"Inter_700Bold","fontSize":14}}>{"Pickup"}</Text></View>
<View style={{"flexDirection":"row","justifyContent":"space-between","rowGap":12,"columnGap":12}}><Text style={{"color":"rgb(85, 97, 90)","fontFamily":"Inter_400Regular","fontSize":14}}>{"Prescription"}</Text>
<Text style={{"color":"rgb(18, 22, 26)","fontFamily":"Inter_700Bold","fontSize":14}}>{req.hasRx ? "Attached: please check it" : req.items.some((i) => i.custom) ? "Not attached: check if needed" : "Not needed"}</Text></View>
<View style={{"flexDirection":"row","justifyContent":"space-between","rowGap":12,"columnGap":12}}><Text style={{"color":"rgb(85, 97, 90)","fontFamily":"Inter_400Regular","fontSize":14}}>{"Order value at MRP"}</Text>
<Text style={{"color":"rgb(18, 22, 26)","fontFamily":"Inter_700Bold","fontSize":14}}>{"At MRP"}</Text></View></View>
<View style={{"marginTop":"auto","flexDirection":"column","rowGap":10,"columnGap":10}}><Pressable onPress={() => router.push({ pathname: "/pharmacy/confirm", params: { id: req.id } })} accessibilityRole="button" style={{"borderTopLeftRadius":10,"borderTopRightRadius":10,"borderBottomRightRadius":10,"borderBottomLeftRadius":10,"height":52,"flexShrink":0,"flexDirection":"row","alignItems":"center","justifyContent":"center","boxShadow":"rgba(232, 122, 62, 0.42) 0px 10px 22px","overflow":"hidden"}}><LinearGradient pointerEvents="none" colors={["rgb(255, 162, 92)","rgb(232, 122, 62)","rgb(224, 103, 44)"]} locations={[0,0.55,1]} start={{x:0.146,y:0.146}} end={{x:0.854,y:0.854}} style={StyleSheet.absoluteFill}/><Text style={{"color":"rgb(18, 22, 26)","fontFamily":"Inter_600SemiBold","fontSize":15}}>{"Accept request"}</Text></Pressable>
<Pressable onPress={() => router.replace("/pharmacy")} accessibilityRole="button" style={{"borderTopLeftRadius":10,"borderTopRightRadius":10,"borderBottomRightRadius":10,"borderBottomLeftRadius":10,"borderTopWidth":1.5,"borderTopColor":"rgb(18, 22, 26)","borderStyle":"solid","borderRightWidth":1.5,"borderRightColor":"rgb(18, 22, 26)","borderBottomWidth":1.5,"borderBottomColor":"rgb(18, 22, 26)","borderLeftWidth":1.5,"borderLeftColor":"rgb(18, 22, 26)","height":52,"flexShrink":0,"flexDirection":"row","alignItems":"center","justifyContent":"center","backgroundColor":"rgb(255, 255, 255)"}}><Text style={{"color":"rgb(18, 22, 26)","fontFamily":"Inter_600SemiBold","fontSize":15}}>{"Decline"}</Text></Pressable></View></View></View>
  );
}
