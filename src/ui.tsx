import React, { useId, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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
