// GENERATED from wireframe 06 by gen/gen.js, then hand-edited. Do not regenerate over edits.
import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { LinearGradient } from '../ui';
import { useGo } from '../nav';
import { useApp } from '../state';
import { useRouter } from 'expo-router';
import { useAuth } from '../auth';
import MapPicker, { Picked } from '../MapPicker';
import * as ExpoLocation from 'expo-location';

export default function LocationScreen() {
  const go = useGo();
  const router = useRouter();
  const { area, setArea } = useApp();
  const { saveAddress, profile } = useAuth();
  const [label, setLabel] = React.useState<'Home' | 'Work' | 'Other'>(profile.addresses.some((a) => a.label === 'Home') ? 'Other' : 'Home');
  const picked = React.useRef<Picked | null>(null);
  const goBack = () => { if (router.canGoBack()) router.back(); else router.replace('/home'); };
  const confirm = () => {
    const line = area.trim();
    if (line.length < 3) return;
    saveAddress({ label, line, lat: picked.current?.lat, lng: picked.current?.lng });
    router.replace('/home');
  };
  const [target, setTarget] = React.useState<Picked | null>(null);
  const [busy, setBusy] = React.useState(false);
  const geo = React.useRef(0);
  const onMove = React.useCallback(async (p: Picked) => {
    picked.current = p;
    const id = ++geo.current;
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&lat=${p.lat}&lon=${p.lng}`);
      const j = await r.json();
      if (id !== geo.current) return;
      const a = j.address || {};
      const line = [a.suburb || a.neighbourhood || a.road, a.city || a.town || a.state_district].filter(Boolean).join(', ');
      if (line) setArea(line);
    } catch {}
  }, [setArea]);
  const locate = async () => {
    setBusy(true);
    try {
      const perm = await ExpoLocation.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') return;
      const pos = await ExpoLocation.getCurrentPositionAsync({});
      setTarget({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    } catch {} finally { setBusy(false); }
  };
  return (
<View style={{"overflow":"hidden","flexDirection":"column","backgroundColor":"rgb(246, 248, 245)","flex":1}}><View style={{"paddingTop":36,"paddingRight":14,"paddingLeft":14,"borderBottomRightRadius":26,"borderBottomLeftRadius":26,"height":96,"flexShrink":0,"flexDirection":"row","alignItems":"center","rowGap":8,"columnGap":8,"boxShadow":"rgba(20, 56, 37, 0.28) 0px 8px 20px","overflow":"hidden"}}><LinearGradient pointerEvents="none" colors={["rgb(34, 99, 63)","rgb(20, 56, 37)","rgb(13, 38, 24)"]} locations={[0,0.6,1]} start={{x:0.250,y:0.067}} end={{x:0.750,y:0.933}} style={StyleSheet.absoluteFill}/><Pressable onPress={goBack} accessibilityLabel="Back" accessibilityRole="button" style={{"width":44,"height":44,"flexDirection":"row","alignItems":"center","justifyContent":"center"}}><Svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{position:"relative"}}><Path d="M19 12H5M11 6l-6 6 6 6"/></Svg></Pressable>
<Text style={{"flexGrow":1,"color":"rgb(255, 255, 255)","fontFamily":"BricolageGrotesque_700Bold","fontSize":17,"textAlign":"center","letterSpacing":-0.34}}>{"Set Location"}</Text>
<View style={{"width":44}}></View></View>
<MapPicker initial={{ lat: 13.085, lng: 80.2101 }} target={target} onMove={onMove} height={380} />
<View style={{"paddingTop":24,"paddingRight":24,"paddingBottom":32,"paddingLeft":24,"flexGrow":1,"flexDirection":"column","rowGap":14,"columnGap":14}}><View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}><Text style={{"color":"rgb(18, 22, 26)","fontFamily":"Inter_700Bold","fontSize":14}}>{"Address"}</Text><Pressable onPress={locate} accessibilityRole="button"><Text style={{color:"rgb(216, 95, 38)",fontFamily:"Inter_700Bold",fontSize:13}}>{busy ? "Locating..." : "Use my location"}</Text></Pressable></View>
<TextInput value={area} onChangeText={setArea} placeholder="" placeholderTextColor="#8a948d" accessibilityLabel="Address" style={{"paddingRight":14,"paddingLeft":14,"borderTopLeftRadius":10,"borderTopRightRadius":10,"borderBottomRightRadius":10,"borderBottomLeftRadius":10,"borderTopWidth":1,"borderTopColor":"rgb(221, 229, 221)","borderStyle":"solid","borderRightWidth":1,"borderRightColor":"rgb(221, 229, 221)","borderBottomWidth":1,"borderBottomColor":"rgb(221, 229, 221)","borderLeftWidth":1,"borderLeftColor":"rgb(221, 229, 221)","height":50,"color":"rgb(18, 22, 26)","fontFamily":"Inter_400Regular","fontSize":15,"outlineStyle":"none"} as any}/>
<Text style={{"paddingTop":14,"paddingRight":14,"paddingBottom":14,"paddingLeft":14,"borderTopLeftRadius":12,"borderTopRightRadius":12,"borderBottomRightRadius":12,"borderBottomLeftRadius":12,"backgroundColor":"rgb(233, 239, 232)","color":"rgb(18, 22, 26)","fontFamily":"Inter_400Regular","fontSize":13}}>{"Drag the map to place the pin. We ask pharmacies near it."}</Text>
<View style={{flexDirection:"row",gap:8}}>{(["Home","Work","Other"] as const).map((l) => <Pressable key={l} onPress={() => setLabel(l)} accessibilityRole="button" accessibilityState={{selected: label === l}} style={{paddingHorizontal:16,height:36,borderRadius:18,alignItems:"center",justifyContent:"center",backgroundColor: label === l ? "rgb(20, 56, 37)" : "#fff",borderWidth:1,borderColor: label === l ? "rgb(20, 56, 37)" : "rgb(221, 229, 221)"}}><Text style={{fontFamily:"Inter_600SemiBold",fontSize:13,color: label === l ? "#fff" : "rgb(18, 22, 26)"}}>{l}</Text></Pressable>)}</View>
<View style={{"marginTop":"auto","flexDirection":"column"}}><Pressable onPress={confirm} accessibilityRole="button" style={{"borderTopLeftRadius":10,"borderTopRightRadius":10,"borderBottomRightRadius":10,"borderBottomLeftRadius":10,"height":52,"flexShrink":0,"flexDirection":"row","alignItems":"center","justifyContent":"center","boxShadow":"rgba(20, 56, 37, 0.28) 0px 8px 18px","overflow":"hidden"}}><LinearGradient pointerEvents="none" colors={["rgb(34, 99, 63)","rgb(20, 56, 37)"]} locations={[0,1]} start={{x:0.250,y:0.067}} end={{x:0.750,y:0.933}} style={StyleSheet.absoluteFill}/><Text style={{"color":"rgb(255, 255, 255)","fontFamily":"Inter_600SemiBold","fontSize":15}}>{"Save address"}</Text></Pressable></View></View></View>
  );
}
