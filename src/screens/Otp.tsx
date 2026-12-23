// GENERATED from wireframe 04 by gen/gen.js, then hand-edited. Do not regenerate over edits.
import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { Radial, LinearGradient, AView, OtpBoxes } from '../ui';
import { useGo } from '../nav';
import { useRouter } from 'expo-router';
import { DEMO_OTP, REAL_AUTH, fmtPhone, useAuth } from '../auth';

export default function OtpScreen() {
  const go = useGo();
  const router = useRouter();
  const { verifyOtp, sendOtp, pendingPhone } = useAuth();
  const [code, setCode] = React.useState('');
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [secs, setSecs] = React.useState(30);
  React.useEffect(() => { if (secs <= 0) return; const t = setTimeout(() => setSecs((s) => s - 1), 1000); return () => clearTimeout(t); }, [secs]);
  React.useEffect(() => { if (!pendingPhone) router.replace('/login'); }, [pendingPhone]); // eslint-disable-line react-hooks/exhaustive-deps
  const verify = async () => {
    if (code.length !== 6 || busy) return;
    setBusy(true); setErr('');
    const r = await verifyOtp(code);
    setBusy(false);
    if (r.error) { setErr(r.error); setCode(''); } else router.replace((r.next ?? '/home') as never);
  };
  const resend = async () => { if (secs > 0) return; setErr(''); const e = await sendOtp(pendingPhone); if (e) setErr(e); else setSecs(30); };
  React.useEffect(() => { if (code.length === 6) void verify(); }, [code]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
<View style={{"overflow":"hidden","flexDirection":"column","flex":1}}><LinearGradient pointerEvents="none" colors={["rgb(36, 112, 72)","rgb(20, 56, 37)","rgb(10, 31, 20)"]} locations={[0,0.52,1]} start={{x:0.371,y:0.017}} end={{x:0.629,y:0.983}} style={StyleSheet.absoluteFill}/><View style={{"marginBottom":-30,"height":400,"flexShrink":0,"overflow":"hidden","flexDirection":"column","alignItems":"center","justifyContent":"flex-end"}}><View style={{"left":-65,"top":30,"position":"absolute","pointerEvents":"none"}}><Svg width="520" height="520" viewBox="0 0 520 520" fill="none" style={{position:"relative"}}><Circle cx="260" cy="260" r="258" stroke="#ffffff" strokeWidth="1.5" opacity="0.1"/><Circle cx="260" cy="260" r="198" stroke="#ffffff" strokeWidth="1.5" opacity="0.18"/><Circle cx="260" cy="260" r="138" stroke="#ffffff" strokeWidth="1.5" opacity="0.3"/><Circle cx="260" cy="260" r="83" stroke="#ffffff" strokeWidth="1.5" opacity="0.45"/></Svg></View>
<AView anim="breathe" amp={8} dur={4200} style={{"borderTopLeftRadius":190,"borderTopRightRadius":190,"borderBottomRightRadius":190,"borderBottomLeftRadius":190,"width":380,"height":380,"left":130,"top":-150,"position":"absolute","pointerEvents":"none","overflow":"hidden"}}><Radial stops={[{"color":"rgba(232, 122, 62, 0.55)","at":0},{"color":"rgba(0,0,0,0)","at":0.7}]}/></AView>
<AView anim="float" amp={6} dur={3600} style={{"marginBottom":6}}><Svg width="260" height="190" viewBox="0 0 260 190" style={{position:"relative"}}><Circle cx="130" cy="95" r="88" fill="rgba(255,255,255,0.10)"/><Rect x="90" y="20" width="80" height="152" rx="14" fill="#ffffff" stroke="#143825" strokeWidth="2.2"/><Path d="M116 32h28" fill="none" stroke="#143825" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/><Path d="M130 58l28 10v20c0 20-12 32-28 40-16-8-28-20-28-40V68z" fill="#143825" stroke="#143825" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/><Path d="M118 92l9 9 17-18" fill="none" stroke="#D4AF37" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><Rect x="150" y="126" width="86" height="34" rx="12" fill="#E87A3E" stroke="#143825" strokeWidth="2.2"/><Circle cx="169" cy="143" r="4" fill="#12161A" stroke="none" strokeWidth="2.2"/><Circle cx="185" cy="143" r="4" fill="#12161A" stroke="none" strokeWidth="2.2"/><Circle cx="201" cy="143" r="4" fill="#12161A" stroke="none" strokeWidth="2.2"/><Circle cx="217" cy="143" r="4" fill="#12161A" stroke="none" strokeWidth="2.2"/><G transform="translate(70 168) rotate(-30) scale(1.3)"><Path d="M0 0C14-6 14-26 0-38C-14-26-14-6 0 0z" fill="#8fb59c"/><Path d="M0 0V-28" stroke="#143825" strokeWidth="1.5" fill="none"/></G></Svg></AView>
<View style={{"paddingRight":24,"paddingBottom":52,"paddingLeft":24,"alignSelf":"stretch"}}><Text style={{"color":"rgb(255, 255, 255)","fontFamily":"BricolageGrotesque_800ExtraBold","fontSize":40,"letterSpacing":-0.8}}>{"Enter the code"}</Text>
<Text style={{"marginTop":6,"color":"rgb(207, 224, 212)","fontFamily":"Inter_400Regular","fontSize":14}}>{"We sent a 6-digit code to " + fmtPhone(pendingPhone) + "."}</Text></View>
<Pressable onPress={() => go("Login.dc.html")} accessibilityLabel="Back" accessibilityRole="button" style={{"borderTopLeftRadius":22,"borderTopRightRadius":22,"borderBottomRightRadius":22,"borderBottomLeftRadius":22,"width":44,"height":44,"left":14,"top":36,"position":"absolute","flexDirection":"row","alignItems":"center","justifyContent":"center","backgroundColor":"rgba(255, 255, 255, 0.14)"}}><Svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{position:"relative"}}><Path d="M19 12H5M11 6l-6 6 6 6"/></Svg></Pressable></View>
<View style={{"paddingTop":26,"paddingRight":24,"paddingBottom":28,"paddingLeft":24,"borderTopLeftRadius":32,"borderTopRightRadius":32,"flexGrow":1,"flexDirection":"column","backgroundColor":"rgb(246, 248, 245)"}}><OtpBoxes value={code} onChange={(v) => { setCode(v); if (v.length) setErr(""); }} />
{!!err && <Text style={{marginBottom:10,color:"rgb(180, 40, 30)",fontFamily:"Inter_500Medium",fontSize:13}}>{err}</Text>}
{!REAL_AUTH && !err && <Text style={{marginBottom:10,color:"rgb(85, 97, 90)",fontFamily:"Inter_400Regular",fontSize:12}}>{"Demo mode: use code " + DEMO_OTP + "."}</Text>}
<Pressable onPress={verify} accessibilityRole="button" style={{ opacity: code.length === 6 ? 1 : 0.55,"borderTopLeftRadius":10,"borderTopRightRadius":10,"borderBottomRightRadius":10,"borderBottomLeftRadius":10,"height":52,"flexShrink":0,"flexDirection":"row","alignItems":"center","justifyContent":"center","boxShadow":"rgba(20, 56, 37, 0.28) 0px 8px 18px","overflow":"hidden"}}><LinearGradient pointerEvents="none" colors={["rgb(34, 99, 63)","rgb(20, 56, 37)"]} locations={[0,1]} start={{x:0.250,y:0.067}} end={{x:0.750,y:0.933}} style={StyleSheet.absoluteFill}/><Text style={{"color":"rgb(255, 255, 255)","fontFamily":"Inter_600SemiBold","fontSize":15}}>{busy ? "Verifying..." : "Verify OTP"}</Text></Pressable>
<Text onPress={resend} style={{"marginTop":14,"color":secs > 0 ? "rgb(85, 97, 90)" : "rgb(216, 95, 38)","fontFamily":secs > 0 ? "Inter_400Regular" : "Inter_700Bold","fontSize":13,"textAlign":"center"}}>{secs > 0 ? `Resend code in 00:${String(secs).padStart(2, "0")}` : "Resend code"}</Text></View></View>
  );
}
