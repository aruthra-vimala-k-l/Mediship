// GENERATED from wireframe 14 by gen/gen.js, then hand-edited. Do not regenerate over edits.
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { LinearGradient, AView, Confetti } from '../ui';
import { useGo } from '../nav';
import { useRouter } from 'expo-router';
import { Stars } from '../ui';
import { useApp, useMyRequest } from '../state';
import { backend } from '../backend';

export default function CompleteScreen() {
  const go = useGo();
  const router = useRouter();
  const { resetCart, setReqId, setRefillId } = useApp();
  const { req } = useMyRequest();
  const [stars, setStars] = useState(0);
  const [remarks, setRemarks] = useState('');
  useEffect(() => { if (req) void backend.collect(req.id); }, [req?.id]);
  const done = async () => {
    if (req && (stars || remarks.trim())) await backend.review(req.id, stars || 5, remarks.trim());
    resetCart(); setReqId(undefined); setRefillId(undefined); router.replace('/home');
  };
  return (
<View style={{"overflow":"hidden","flexDirection":"column","flex":1}}><LinearGradient pointerEvents="none" colors={["rgb(36, 112, 72)","rgb(20, 56, 37)","rgb(10, 31, 20)"]} locations={[0,0.52,1]} start={{x:0.371,y:0.017}} end={{x:0.629,y:0.983}} style={StyleSheet.absoluteFill}/><Confetti width={390} height={440} pieces={[{"k": "r", "x": 51.0, "y": 294.0, "w": 10.0, "h": 4.0, "rot": 149.0, "fill": "#D4AF37"}, {"k": "r", "x": 43.0, "y": 279.0, "w": 8.0, "h": 4.0, "rot": 22.0, "fill": "#D4AF37"}, {"k": "r", "x": 137.0, "y": 66.0, "w": 11.0, "h": 4.0, "rot": 15.0, "fill": "#8fb59c"}, {"k": "r", "x": 303.0, "y": 83.0, "w": 13.0, "h": 4.0, "rot": 160.0, "fill": "#D4AF37"}, {"k": "r", "x": 39.0, "y": 133.0, "w": 12.0, "h": 4.0, "rot": 34.0, "fill": "#D4AF37"}, {"k": "r", "x": 302.0, "y": 50.0, "w": 9.0, "h": 4.0, "rot": 127.0, "fill": "#8fb59c"}, {"k": "r", "x": 55.0, "y": 314.0, "w": 12.0, "h": 4.0, "rot": 126.0, "fill": "#ffab66"}, {"k": "r", "x": 34.0, "y": 362.0, "w": 14.0, "h": 4.0, "rot": 142.0, "fill": "#D4AF37"}, {"k": "r", "x": 373.0, "y": 178.0, "w": 13.0, "h": 4.0, "rot": 114.0, "fill": "#8fb59c"}, {"k": "r", "x": 132.0, "y": 97.0, "w": 9.0, "h": 4.0, "rot": 38.0, "fill": "#D4AF37"}, {"k": "c", "x": 179.0, "y": 97.0, "w": 4.0, "h": 4.0, "rot": 0, "fill": "#ffffff"}, {"k": "c", "x": 312.0, "y": 51.0, "w": 10.0, "h": 10.0, "rot": 0, "fill": "#8fb59c"}, {"k": "c", "x": 290.0, "y": 80.0, "w": 8.0, "h": 8.0, "rot": 0, "fill": "#8fb59c"}, {"k": "c", "x": 341.0, "y": 116.0, "w": 4.0, "h": 4.0, "rot": 0, "fill": "#ffab66"}, {"k": "c", "x": 362.0, "y": 292.0, "w": 8.0, "h": 8.0, "rot": 0, "fill": "#ffffff"}, {"k": "c", "x": 369.0, "y": 199.0, "w": 10.0, "h": 10.0, "rot": 0, "fill": "#8fb59c"}, {"k": "c", "x": 370.0, "y": 360.0, "w": 4.0, "h": 4.0, "rot": 0, "fill": "#D4AF37"}, {"k": "c", "x": 356.0, "y": 197.0, "w": 10.0, "h": 10.0, "rot": 0, "fill": "#D4AF37"}, {"k": "c", "x": 55.0, "y": 105.0, "w": 10.0, "h": 10.0, "rot": 0, "fill": "#ffffff"}, {"k": "c", "x": 375.0, "y": 232.0, "w": 10.0, "h": 10.0, "rot": 0, "fill": "#ffab66"}, {"k": "c", "x": 20.0, "y": 268.0, "w": 6.0, "h": 6.0, "rot": 0, "fill": "#8fb59c"}]} />
<View style={{"paddingRight":24,"paddingLeft":24,"height":430,"flexShrink":0,"flexDirection":"column","alignItems":"center","justifyContent":"center"}}><AView anim="pop" delay={150} style={{"borderTopLeftRadius":74,"borderTopRightRadius":74,"borderBottomRightRadius":74,"borderBottomLeftRadius":74,"width":148,"height":148,"flexDirection":"row","alignItems":"center","justifyContent":"center","boxShadow":"rgba(212, 175, 55, 0.18) 0px 0px 0px 14px, rgba(212, 175, 55, 0.09) 0px 0px 0px 30px, rgba(0, 0, 0, 0.35) 0px 24px 44px","overflow":"hidden"}}><LinearGradient pointerEvents="none" colors={["rgb(246, 220, 122)","rgb(212, 175, 55)","rgb(168, 134, 29)"]} locations={[0,0.5,1]} start={{x:0.213,y:0.090}} end={{x:0.787,y:0.910}} style={StyleSheet.absoluteFill}/><Svg width="90" height="90" viewBox="0 0 24 24" fill="none" stroke="#143825" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" style={{position:"relative"}}><Path d="M5 12.5l4.5 4.5L19 7.5"/></Svg></AView>
<Text style={{"marginTop":46,"color":"rgb(255, 255, 255)","fontFamily":"BricolageGrotesque_800ExtraBold","fontSize":40,"textAlign":"center","letterSpacing":-0.8}}>{"All yours!"}</Text>
<Text style={{"marginTop":8,"color":"rgb(207, 224, 212)","fontFamily":"Inter_400Regular","fontSize":15,"textAlign":"center"}}>{`Order complete. Received ${(req?.items ?? []).map((i) => i.name).join(", ")}.`}</Text></View>
<View style={{"paddingTop":26,"paddingRight":24,"paddingBottom":28,"paddingLeft":24,"borderTopLeftRadius":32,"borderTopRightRadius":32,"flexGrow":1,"flexDirection":"column","backgroundColor":"rgb(246, 248, 245)"}}><View style={{"flexDirection":"column","alignItems":"center","rowGap":10,"columnGap":10}}><Text style={{"color":"rgb(18, 22, 26)","fontFamily":"BricolageGrotesque_700Bold","fontSize":22,"letterSpacing":-0.44}}>{`Rate ${req?.pharmacy ?? "the pharmacy"}`}</Text>
<Stars value={stars} onChange={setStars} />
<Text style={{"color":"rgb(85, 97, 90)","fontFamily":"Inter_400Regular","fontSize":12}}>{"Tap a star to rate"}</Text></View>
<TextInput value={remarks} onChangeText={setRemarks} multiline maxLength={500} placeholder="Any remarks? (optional)" placeholderTextColor="#8a948d" accessibilityLabel="Remarks" style={{marginTop:14,minHeight:84,borderRadius:12,borderWidth:1,borderColor:"rgb(221, 229, 221)",backgroundColor:"#fff",padding:12,textAlignVertical:"top",fontFamily:"Inter_400Regular",fontSize:14,color:"rgb(18, 22, 26)",outlineStyle:"none"} as any} />
<View style={{"marginTop":"auto","flexDirection":"column"}}><Pressable onPress={done} accessibilityRole="button" style={{"borderTopLeftRadius":10,"borderTopRightRadius":10,"borderBottomRightRadius":10,"borderBottomLeftRadius":10,"height":52,"flexShrink":0,"flexDirection":"row","alignItems":"center","justifyContent":"center","boxShadow":"rgba(20, 56, 37, 0.28) 0px 8px 18px","overflow":"hidden"}}><LinearGradient pointerEvents="none" colors={["rgb(34, 99, 63)","rgb(20, 56, 37)"]} locations={[0,1]} start={{x:0.250,y:0.067}} end={{x:0.750,y:0.933}} style={StyleSheet.absoluteFill}/><Text style={{"color":"rgb(255, 255, 255)","fontFamily":"Inter_600SemiBold","fontSize":15}}>{"Done"}</Text></Pressable></View></View></View>
  );
}
