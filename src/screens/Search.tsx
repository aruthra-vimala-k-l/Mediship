// Hand-written (not in the original wireframes): medicine search and picker, in the same visual style.
import React, { useState } from 'react';
import { Keyboard, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CATEGORIES, Kind, Med, searchCatalog } from '../catalog';
import { useApp } from '../state';
import { NOT_ADVICE } from '../brand';

const INK = 'rgb(18, 22, 26)', GREEN = '#143825', MUTED = 'rgb(85, 97, 90)', LINE = 'rgb(221, 229, 221)';

function MedIcon({ kind }: { kind: Kind }) {
  const common = { stroke: GREEN, strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={36} height={36} viewBox="0 0 48 48" fill="none">
      {kind === 'strip' && (<>
        <Rect x="8" y="10" width="32" height="28" rx="5" fill="#fff" {...common} />
        <Circle cx="18" cy="20" r="4" fill="#E87A3E" {...common} /><Circle cx="30" cy="20" r="4" fill="#fff" {...common} />
        <Circle cx="18" cy="30" r="4" fill="#fff" {...common} /><Circle cx="30" cy="30" r="4" fill="#E87A3E" {...common} />
      </>)}
      {kind === 'bottle' && (<>
        <Rect x="14" y="5" width="20" height="8" rx="3" fill="#E87A3E" {...common} />
        <Rect x="11" y="13" width="26" height="30" rx="7" fill="#fff" {...common} />
        <Rect x="11" y="22" width="26" height="12" fill="#d5e6d9" {...common} />
        <Path d="M24 24v8M20 28h8" {...common} />
      </>)}
      {kind === 'sachet' && (<>
        <Path d="M11 6h26l-2 4 2 4v28H11V14l2-4z" fill="#fff" {...common} />
        <Path d="M11 20h26v12H11z" fill="#E87A3E" {...common} />
      </>)}
      {kind === 'tube' && (<>
        <Rect x="16" y="5" width="16" height="7" rx="2" fill="#E87A3E" {...common} />
        <Path d="M14 12h20l-3 30H17z" fill="#fff" {...common} />
        <Path d="M16 22h16" {...common} />
      </>)}
    </Svg>
  );
}

function AddButton({ onPress }: { onPress(): void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={{ height: 40, borderRadius: 10, overflow: 'hidden', paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' }}>
      <LinearGradient colors={['rgb(255,162,92)', 'rgb(232,122,62)', 'rgb(224,103,44)']} start={{ x: 0.15, y: 0.15 }} end={{ x: 0.85, y: 0.85 }} style={StyleSheet.absoluteFill} />
      <Text style={{ color: INK, fontFamily: 'Inter_700Bold', fontSize: 14 }}>Add</Text>
    </Pressable>
  );
}

function Stepper({ qty, onMinus, onPlus }: { qty: number; onMinus(): void; onPlus(): void }) {
  const btn = (label: string, onPress: () => void, a11y: string) => (
    <Pressable accessibilityLabel={a11y} accessibilityRole="button" onPress={onPress} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 20, color: GREEN }}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: LINE, borderRadius: 10, backgroundColor: '#fff' }}>
      {btn('−', onMinus, 'Decrease')}
      <Text style={{ width: 24, textAlign: 'center', fontFamily: 'Inter_700Bold', fontSize: 15, color: INK }}>{qty}</Text>
      {btn('+', onPlus, 'Increase')}
    </View>
  );
}

export default function SearchScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ q?: string; cat?: string }>();
  const { items, addItem, addCustom, setQty, remove } = useApp();
  const [q, setQ] = useState(params.q ?? '');
  const [cat, setCat] = useState<string | undefined>(params.cat);
  const results = searchCatalog(q, cat);
  const count = items.reduce((n, i) => n + i.qty, 0);
  const total = items.reduce((n, i) => n + i.mrp * i.qty, 0);

  // Not in the list? Let the customer ask for it by name. The pharmacy confirms what it is and whether it needs a prescription.
  const customRow = (
    <View style={{ padding: 14, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: GREEN, gap: 8, marginTop: 8 }}>
      <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 14, color: INK }}>Can't find it? Ask pharmacies for "{q.trim()}"</Text>
      <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: MUTED }}>They confirm the exact product, MRP and whether it needs a prescription.</Text>
      <AddButton onPress={() => addCustom(q.trim())} />
    </View>
  );

  const row = (m: Med) => {
    const inCart = items.find((i) => i.id === m.id);
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: LINE, backgroundColor: '#fff', marginBottom: 10 }}>
        <View style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: 'rgb(238, 242, 237)', alignItems: 'center', justifyContent: 'center' }}><MedIcon kind={m.kind} /></View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 15, color: INK }}>{m.name}</Text>
          <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: MUTED }}>{m.unit[0].toUpperCase() + m.unit.slice(1)} · MRP set by pharmacy</Text>
          {m.rx && <Text accessibilityLabel="Prescription needed" style={{ alignSelf: 'flex-start', fontFamily: 'Inter_700Bold', fontSize: 11, color: '#8a3b12', backgroundColor: 'rgb(255,232,214)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' }}>Prescription needed</Text>}
        </View>
        {inCart
          ? <Stepper qty={inCart.qty} onMinus={() => (inCart.qty <= 1 ? remove(m.id) : setQty(m.id, inCart.qty - 1))} onPlus={() => setQty(m.id, inCart.qty + 1)} />
          : <AddButton onPress={() => addItem(m)} />}
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: 'rgb(246, 248, 245)' }}>
      <View style={{ paddingTop: 36, paddingHorizontal: 16, paddingBottom: 18, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: 'hidden', gap: 12 }}>
        <LinearGradient colors={['rgb(36,112,72)', 'rgb(20,56,37)', 'rgb(10,31,20)']} locations={[0, 0.52, 1]} start={{ x: 0.37, y: 0.02 }} end={{ x: 0.63, y: 0.98 }} style={StyleSheet.absoluteFill} />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Pressable accessibilityLabel="Back" onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: -8 }}>
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><Path d="M15 6l-6 6 6 6M9 12h11" /></Svg>
          </Pressable>
          <Text style={{ flex: 1, textAlign: 'center', color: '#fff', fontFamily: 'BricolageGrotesque_700Bold', fontSize: 17, letterSpacing: -0.34 }}>Find medicine</Text>
          <View style={{ width: 44 }} />
        </View>
        <View style={{ height: 52, borderRadius: 16, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 }}>
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#55615a" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><Circle cx="11" cy="11" r="7" /><Path d="M20 20l-4-4" /></Svg>
          <TextInput value={q} onChangeText={setQ} returnKeyType="search" enterKeyHint="search" onSubmitEditing={() => Keyboard.dismiss()} placeholder="Search medicine or category" placeholderTextColor="#8a948d" accessibilityLabel="Search medicine" autoFocus={!params.cat}
            style={{ flex: 1, fontFamily: 'Inter_400Regular', fontSize: 15, color: INK, outlineStyle: 'none' } as any} />
          {!!q && <Pressable accessibilityLabel="Clear" onPress={() => setQ('')}><Text style={{ color: MUTED, fontSize: 18 }}>×</Text></Pressable>}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {['All', ...CATEGORIES].map((c) => {
            const on = (c === 'All' && !cat) || c === cat;
            return (
              <Pressable key={c} onPress={() => setCat(c === 'All' ? undefined : c)} style={{ height: 34, paddingHorizontal: 14, borderRadius: 17, justifyContent: 'center', backgroundColor: on ? 'rgb(255,197,156)' : 'rgba(255,255,255,0.16)' }}>
                <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 13, color: on ? INK : '#fff' }}>{c}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={results}
        keyExtractor={(m) => m.id}
        renderItem={({ item }) => row(item)}
        contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={q.trim().length > 1 ? customRow : <Text style={{ textAlign: 'center', color: MUTED, fontFamily: 'Inter_400Regular', marginTop: 40 }}>Nothing here. Try a different name or pick a category.</Text>}
        ListFooterComponent={<View style={{ gap: 10 }}>{!!results.length && q.trim().length > 1 && customRow}<Text style={{ color: MUTED, fontFamily: 'Inter_400Regular', fontSize: 12, textAlign: 'center', marginTop: 8 }}>Common medicines by generic name. The pharmacy confirms the exact product and MRP at the counter. {NOT_ADVICE}</Text></View>}
      />

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingBottom: 22, backgroundColor: '#fff', borderTopLeftRadius: 26, borderTopRightRadius: 26, boxShadow: 'rgba(20, 56, 37, 0.12) 0px -8px 22px' } as any}>
        <Pressable disabled={!count} onPress={() => router.push('/cart')} accessibilityRole="button" style={{ height: 52, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', opacity: count ? 1 : 0.5 }}>
          <LinearGradient colors={['rgb(255,162,92)', 'rgb(232,122,62)', 'rgb(224,103,44)']} start={{ x: 0.15, y: 0.15 }} end={{ x: 0.85, y: 0.85 }} style={StyleSheet.absoluteFill} />
          <Text style={{ color: INK, fontFamily: 'Inter_700Bold', fontSize: 15 }}>{count ? `View request · ${count} item${count > 1 ? 's' : ''}` : 'Add a medicine to continue'}</Text>
        </Pressable>
      </View>
    </View>
  );
}
