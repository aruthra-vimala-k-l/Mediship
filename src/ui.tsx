import React, { useEffect, useId, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
export { LinearGradient } from 'expo-linear-gradient';

export function Radial({ stops }: { stops: { color: string; at: number }[] }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg style={StyleSheet.absoluteFill} pointerEvents="none" width="100%" height="100%">
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          {stops.map((s, i) => (
            <Stop key={i} offset={s.at} stopColor={s.color} stopOpacity={1} />
          ))}
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

// Radar sweep wedge (the wireframe used a CSS conic gradient).
export function Conic() {
  return (
    <Svg style={StyleSheet.absoluteFill} pointerEvents="none" viewBox="0 0 100 100" width="100%" height="100%">
      <Defs>
        <RadialGradient id="sweep" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="rgb(232,122,62)" stopOpacity={0.55} />
          <Stop offset="1" stopColor="rgb(232,122,62)" stopOpacity={0.1} />
        </RadialGradient>
      </Defs>
      <Path d="M50 50 L100 50 A50 50 0 0 0 85.4 14.6 Z" fill="url(#sweep)" />
    </Svg>
  );
}

export function Check({ initial = false }: { initial?: boolean }) {
  const [on, setOn] = useState(initial);
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      onPress={() => setOn((v) => !v)}
      style={{ width: 20, height: 20, borderRadius: 4, borderWidth: 1.5, borderColor: '#143825', backgroundColor: on ? '#143825' : '#fff', alignItems: 'center', justifyContent: 'center' }}
    >
      {on && (
        <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M5 12l5 5 9-10" />
        </Svg>
      )}
    </Pressable>
  );
}

export const Fill = View;

export function HoldChips({ value, onChange }: { value: number; onChange(v: number): void }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {[15, 30, 60].map((m) => {
        const on = m === value;
        return (
          <Pressable key={m} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => onChange(m)} style={{ flex: 1, height: 48 }}>
            <View style={{ flex: 1, borderRadius: 10, borderWidth: 1.5, borderColor: on ? '#143825' : 'rgb(221,229,221)', backgroundColor: on ? 'rgb(227,236,229)' : '#fff', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: 'rgb(18,22,26)', fontFamily: 'Inter_600SemiBold', fontSize: 14 }}>{m} min</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Stars({ value, onChange }: { value: number; onChange(v: number): void }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Pressable key={i} accessibilityLabel={`${i} star${i > 1 ? 's' : ''}`} onPress={() => onChange(i)}>
          <Svg width={34} height={34} viewBox="0 0 24 24" fill={i <= value ? '#E87A3E' : '#d5dcd6'}>
            <Path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.2-5.9 3.2 1.2-6.5L2.5 9.4l6.6-.9z" />
          </Svg>
        </Pressable>
      ))}
    </View>
  );
}

export function EmptyState({ title, body, onBack }: { title: string; body: string; onBack(): void }) {
  return (
    <View style={{ flex: 1, backgroundColor: 'rgb(246,248,245)', padding: 24, justifyContent: 'center', gap: 12 }}>
      <Text style={{ fontFamily: 'BricolageGrotesque_700Bold', fontSize: 24, color: 'rgb(18,22,26)' }}>{title}</Text>
      <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 14, color: 'rgb(85,97,90)' }}>{body}</Text>
      <Pressable onPress={onBack} style={{ height: 48, borderRadius: 12, backgroundColor: '#143825', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: 'Inter_700Bold', color: '#fff' }}>Back</Text>
      </Pressable>
    </View>
  );
}

// ---------------------------------------------------------------------------------------------
// Motion. Everything respects the phone's "reduce motion" setting.
const native = Platform.OS !== 'web';
function useReduceMotion() {
  const [r, setR] = useState(false);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setR).catch(() => {}); }, []);
  return r;
}

type Anim = 'float' | 'breathe' | 'pulse' | 'spin' | 'pop' | 'rise' | 'shake';
type AProps = { anim: Anim; delay?: number; dur?: number; amp?: number; style?: any; children?: React.ReactNode; pointerEvents?: 'none' | 'auto' };

// A View that animates itself. Existing transforms in `style` (e.g. a tilt) are kept.
export function AView({ anim, delay = 0, dur = 2400, amp = 8, style, children, pointerEvents }: AProps) {
  const v = useRef(new Animated.Value(0)).current;
  const reduce = useReduceMotion();
  useEffect(() => {
    if (reduce) { v.setValue(anim === 'pop' || anim === 'rise' ? 1 : 0); return; }
    const run = (a: Animated.CompositeAnimation) => a.start();
    let loop: Animated.CompositeAnimation;
    if (anim === 'pop') loop = Animated.sequence([Animated.delay(delay), Animated.spring(v, { toValue: 1, friction: 5, tension: 90, useNativeDriver: native })]);
    else if (anim === 'rise') loop = Animated.sequence([Animated.delay(delay), Animated.timing(v, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: native })]);
    else if (anim === 'spin' || anim === 'pulse') loop = Animated.loop(Animated.sequence([Animated.delay(delay), Animated.timing(v, { toValue: 1, duration: dur, easing: anim === 'spin' ? Easing.linear : Easing.out(Easing.quad), useNativeDriver: native }), Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: native })]));
    else loop = Animated.loop(Animated.sequence([Animated.delay(delay), Animated.timing(v, { toValue: 1, duration: dur / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: native }), Animated.timing(v, { toValue: 0, duration: dur / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: native })]));
    run(loop);
    return () => loop.stop();
  }, [anim, delay, dur, reduce]);

  const base: any[] = [];
  let extra: any = {};
  switch (anim) {
    case 'float': extra = { transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -amp] }) }] }; break;
    case 'breathe': extra = { transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1 + amp / 100] }) }] }; break;
    case 'pulse': extra = { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.7] }) }] }; break;
    case 'spin': extra = { transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }; break;
    case 'pop': extra = { opacity: v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }] }; break;
    case 'rise': extra = { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }; break;
    case 'shake': extra = { transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '4deg'] }) }] }; break;
  }
  // keep a static tilt from the original style
  const tilt = Array.isArray(style?.transform) ? style.transform : [];
  return (
    <Animated.View pointerEvents={pointerEvents} style={[style, base, { ...extra, transform: [...tilt, ...(extra.transform ?? [])] }]}>
      {children}
    </Animated.View>
  );
}

export type Piece = { k: 'r' | 'c'; x: number; y: number; w: number; h: number; rot: number; fill: string };

// Confetti: bursts out from the middle once, then drifts and twinkles.
export function Confetti({ width, height, pieces }: { width: number; height: number; pieces: Piece[] }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width, height }}>
      {pieces.map((p, i) => <ConfettiPiece key={i} p={p} i={i} cx={width / 2} cy={height * 0.42} />)}
    </View>
  );
}
function ConfettiPiece({ p, i, cx, cy }: { p: Piece; i: number; cx: number; cy: number }) {
  const burst = useRef(new Animated.Value(0)).current;
  const drift = useRef(new Animated.Value(0)).current;
  const reduce = useReduceMotion();
  useEffect(() => {
    if (reduce) { burst.setValue(1); return; }
    const a = Animated.sequence([
      Animated.delay(i * 25),
      Animated.spring(burst, { toValue: 1, friction: 6, tension: 40, useNativeDriver: native }),
    ]);
    const d = Animated.loop(Animated.sequence([
      Animated.timing(drift, { toValue: 1, duration: 2600 + (i % 5) * 450, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      Animated.timing(drift, { toValue: 0, duration: 2600 + (i % 5) * 450, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
    ]));
    a.start(); d.start();
    return () => { a.stop(); d.stop(); };
  }, [reduce]);
  const dx = cx - p.x, dy = cy - p.y;
  const sway = (i % 2 ? 1 : -1) * (6 + (i % 4) * 3);
  return (
    <Animated.View
      style={{
        position: 'absolute', left: p.x - (p.k === 'c' ? p.w / 2 : 0), top: p.y - (p.k === 'c' ? p.h / 2 : 0), width: p.w, height: p.h,
        borderRadius: p.k === 'c' ? p.w / 2 : 2, backgroundColor: p.fill,
        opacity: Animated.multiply(burst, drift.interpolate({ inputRange: [0, 1], outputRange: [1, 0.45] })),
        transform: [
          { translateX: Animated.add(burst.interpolate({ inputRange: [0, 1], outputRange: [dx, 0] }), drift.interpolate({ inputRange: [0, 1], outputRange: [0, sway] })) },
          { translateY: Animated.add(burst.interpolate({ inputRange: [0, 1], outputRange: [dy, 0] }), drift.interpolate({ inputRange: [0, 1], outputRange: [0, 14 + (i % 3) * 6] })) },
          { rotate: Animated.add(burst.interpolate({ inputRange: [0, 1], outputRange: [0, p.rot] }), drift.interpolate({ inputRange: [0, 1], outputRange: [0, 40] })).interpolate({ inputRange: [-720, 720], outputRange: ['-720deg', '720deg'] }) },
        ],
      }}
    />
  );
}
