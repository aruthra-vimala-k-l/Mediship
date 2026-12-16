import React from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScreenHeader } from '../ui';
import { useApp, useMessages, useRequest } from '../state';
import { backend } from '../backend';

// Customer <-> pharmacy chat for one order. `as=pharmacy` opens it from the pharmacy side.
export default function ChatScreen() {
  const router = useRouter();
  const { id, as } = useLocalSearchParams<{ id?: string; as?: string }>();
  const { reqId } = useApp();
  const rid = id ?? reqId;
  const me = as === 'pharmacy' ? 'pharmacy' : 'customer';
  const { req } = useRequest(rid);
  const msgs = useMessages(rid);
  const [text, setText] = React.useState('');
  const send = async () => {
    const b = text.trim();
    if (!b || !rid) return;
    setText('');
    await backend.sendMessage(rid, me, b);
  };
  const other = me === 'customer' ? req?.pharmacy ?? 'Pharmacy' : 'Customer';
  const quick = me === 'customer' ? ['Is it ready?', 'Please keep it packed', 'Can you deliver?'] : ['Your order is ready', 'One item is short, ok?'];
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: 'rgb(246,248,245)' }}>
      <ScreenHeader title={other} sub="Chat about your order" onBack={() => router.back()} />
      <FlatList
        data={[...msgs].reverse()}
        inverted
        keyExtractor={(m) => String(m.id)}
        contentContainerStyle={{ padding: 16, gap: 8 }}
        ListEmptyComponent={<Text style={{ textAlign: 'center', color: 'rgb(85,97,90)', fontFamily: 'Inter_400Regular', transform: [{ scaleY: -1 }], marginTop: 24 }}>Say hello, or tap a quick message below.</Text>}
        renderItem={({ item }) => {
          const mine = item.sender === me;
          return (
            <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '80%', backgroundColor: mine ? 'rgb(20,56,37)' : '#fff', borderWidth: mine ? 0 : 1, borderColor: 'rgb(221,229,221)', borderRadius: 16, paddingVertical: 10, paddingHorizontal: 14 }}>
              <Text style={{ color: mine ? '#fff' : 'rgb(18,22,26)', fontFamily: 'Inter_400Regular', fontSize: 14 }}>{item.body}</Text>
            </View>
          );
        }}
      />
      <View style={{ paddingHorizontal: 12, paddingTop: 8, gap: 8, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: 'rgb(221,229,221)', paddingBottom: 12 }}>
        <FlatList horizontal data={quick} keyExtractor={(q) => q} showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}
          renderItem={({ item }) => (
            <Pressable onPress={() => rid && backend.sendMessage(rid, me, item)} style={{ height: 32, paddingHorizontal: 12, borderRadius: 16, justifyContent: 'center', backgroundColor: 'rgb(233,239,232)' }}>
              <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 12, color: 'rgb(20,56,37)' }}>{item}</Text>
            </Pressable>
          )} />
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TextInput value={text} onChangeText={setText} onSubmitEditing={send} returnKeyType="send" placeholder="Type a message" placeholderTextColor="#8a948d"
            style={{ flex: 1, height: 46, borderRadius: 23, borderWidth: 1, borderColor: 'rgb(221,229,221)', paddingHorizontal: 16, fontFamily: 'Inter_400Regular', fontSize: 15, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null) }} />
          <Pressable onPress={send} accessibilityLabel="Send" style={{ height: 46, paddingHorizontal: 18, borderRadius: 23, backgroundColor: 'rgb(232,122,62)', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: 'Inter_700Bold', color: 'rgb(18,22,26)' }}>Send</Text>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
