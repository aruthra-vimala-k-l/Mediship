import React, { useId, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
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
