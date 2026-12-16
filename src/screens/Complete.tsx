// GENERATED from wireframe 14 by gen/gen.js, then hand-edited. Do not regenerate over edits.
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { LinearGradient } from '../ui';
import { useGo } from '../nav';
import { useRouter } from 'expo-router';
import { Stars } from '../ui';
import { useApp, useMyRequest } from '../state';
import { backend } from '../backend';

export default function CompleteScreen() {
  const go = useGo();
  const router = useRouter();
  const { resetCart } = useApp();
  const { req } = useMyRequest();
  const [stars, setStars] = useState(0);
  useEffect(() => { if (req) void backend.collect(req.id); }, [req?.id]);
  const done = () => { resetCart(); router.replace('/home'); };
  return (
<View style={{"overflow":"hidden","flexDirection":"column","flex":1}}><LinearGradient pointerEvents="none" colors={["rgb(36, 112, 72)","rgb(20, 56, 37)","rgb(10, 31, 20)"]} locations={[0,0.52,1]} start={{x:0.371,y:0.017}} end={{x:0.629,y:0.983}} style={StyleSheet.absoluteFill}/><Svg width="390" height="440" style={{position:"absolute",left:0,top:0}} pointerEvents="none"><Circle cx="179" cy="97" r="2" fill="#ffffff"/><Rect x="51" y="294" width="10" height="4" rx="2" fill="#D4AF37" transform="rotate(149 51 294)"/><Rect x="43" y="279" width="8" height="4" rx="2" fill="#D4AF37" transform="rotate(22 43 279)"/><Rect x="137" y="66" width="11" height="4" rx="2" fill="#8fb59c" transform="rotate(15 137 66)"/><Rect x="303" y="83" width="13" height="4" rx="2" fill="#D4AF37" transform="rotate(160 303 83)"/><Circle cx="312" cy="51" r="5" fill="#8fb59c"/><Rect x="39" y="133" width="12" height="4" rx="2" fill="#D4AF37" transform="rotate(34 39 133)"/><Circle cx="290" cy="80" r="4" fill="#8fb59c"/><Circle cx="341" cy="116" r="2" fill="#ffab66"/><Rect x="302" y="50" width="9" height="4" rx="2" fill="#8fb59c" transform="rotate(127 302 50)"/><Circle cx="362" cy="292" r="4" fill="#ffffff"/><Rect x="55" y="314" width="12" height="4" rx="2" fill="#ffab66" transform="rotate(126 55 314)"/><Rect x="34" y="362" width="14" height="4" rx="2" fill="#D4AF37" transform="rotate(142 34 362)"/><Circle cx="369" cy="199" r="5" fill="#8fb59c"/><Circle cx="370" cy="360" r="2" fill="#D4AF37"/><Rect x="373" y="178" width="13" height="4" rx="2" fill="#8fb59c" transform="rotate(114 373 178)"/><Circle cx="356" cy="197" r="5" fill="#D4AF37"/><Circle cx="55" cy="105" r="5" fill="#ffffff"/><Circle cx="375" cy="232" r="5" fill="#ffab66"/><Rect x="132" y="97" width="9" height="4" rx="2" fill="#D4AF37" transform="rotate(38 132 97)"/><Circle cx="20" cy="268" r="3" fill="#8fb59c"/></Svg>
<View style={{"paddingRight":24,"paddingLeft":24,"height":430,"flexShrink":0,"flexDirection":"column","alignItems":"center","justifyContent":"center"}}><View style={{"borderTopLeftRadius":74,"borderTopRightRadius":74,"borderBottomRightRadius":74,"borderBottomLeftRadius":74,"width":148,"height":148,"flexDirection":"row","alignItems":"center","justifyContent":"center","boxShadow":"rgba(212, 175, 55, 0.18) 0px 0px 0px 14px, rgba(212, 175, 55, 0.09) 0px 0px 0px 30px, rgba(0, 0, 0, 0.35) 0px 24px 44px","overflow":"hidden"}}><LinearGradient pointerEvents="none" colors={["rgb(246, 220, 122)","rgb(212, 175, 55)","rgb(168, 134, 29)"]} locations={[0,0.5,1]} start={{x:0.213,y:0.090}} end={{x:0.787,y:0.910}} style={StyleSheet.absoluteFill}/><Svg width="90" height="90" viewBox="0 0 24 24" fill="none" stroke="#143825" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" style={{position:"relative"}}><Path d="M5 12.5l4.5 4.5L19 7.5"/></Svg></View>
<Text style={{"marginTop":46,"color":"rgb(255, 255, 255)","fontFamily":"BricolageGrotesque_800ExtraBold","fontSize":40,"textAlign":"center","letterSpacing":-0.8}}>{"All yours!"}</Text>
<Text style={{"marginTop":8,"color":"rgb(207, 224, 212)","fontFamily":"Inter_400Regular","fontSize":15,"textAlign":"center"}}>{`Order complete. Received ${(req?.items ?? []).map((i) => i.name.split(" ")[0]).join(" and ")}.`}</Text></View>
<View style={{"paddingTop":26,"paddingRight":24,"paddingBottom":28,"paddingLeft":24,"borderTopLeftRadius":32,"borderTopRightRadius":32,"flexGrow":1,"flexDirection":"column","backgroundColor":"rgb(246, 248, 245)"}}><View style={{"flexDirection":"column","alignItems":"center","rowGap":10,"columnGap":10}}><Text style={{"color":"rgb(18, 22, 26)","fontFamily":"BricolageGrotesque_700Bold","fontSize":22,"letterSpacing":-0.44}}>{`Rate ${req?.pharmacy ?? "the pharmacy"}`}</Text>
<Stars value={stars} onChange={setStars} />
<Text style={{"color":"rgb(85, 97, 90)","fontFamily":"Inter_400Regular","fontSize":12}}>{"Tap a star to rate"}</Text></View>
<View style={{"marginTop":"auto","flexDirection":"column"}}><Pressable onPress={done} accessibilityRole="button" style={{"borderTopLeftRadius":10,"borderTopRightRadius":10,"borderBottomRightRadius":10,"borderBottomLeftRadius":10,"height":52,"flexShrink":0,"flexDirection":"row","alignItems":"center","justifyContent":"center","boxShadow":"rgba(20, 56, 37, 0.28) 0px 8px 18px","overflow":"hidden"}}><LinearGradient pointerEvents="none" colors={["rgb(34, 99, 63)","rgb(20, 56, 37)"]} locations={[0,1]} start={{x:0.250,y:0.067}} end={{x:0.750,y:0.933}} style={StyleSheet.absoluteFill}/><Text style={{"color":"rgb(255, 255, 255)","fontFamily":"Inter_600SemiBold","fontSize":15}}>{"Done"}</Text></Pressable></View></View></View>
  );
}
