import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  FlatList,
  TouchableOpacity,
  Alert,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radii, Shadows } from '../../src/config/theme';
import { SText } from '../../src/components/SText';
import { EmptyState, BottomNav, LanguageSwitcher } from '../../src/components/index';
import { useLocalization } from '../../src/state/LocalizationContext';
import { conversationRepository } from '../../src/repositories/ConversationRepository';
import type { Conversation } from '../../src/types';

export default function ConversationsScreen() {
  const router = useRouter();
  const { strings } = useLocalization();
  const insets = useSafeAreaInsets();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      await conversationRepository.initialize();
      const list = await conversationRepository.getAllConversations();
      setConversations(list);
    } catch {
      setConversations([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleDelete = (id: string) => {
    Alert.alert(
      strings.conversations.deleteTitle,
      strings.conversations.deleteMessage,
      [
        { text: strings.conversations.deleteCancel, style: 'cancel' },
        {
          text: strings.conversations.deleteConfirm,
          style: 'destructive',
          onPress: async () => {
            await conversationRepository.deleteConversation(id);
            setConversations((prev) => prev.filter((c) => c.id !== id));
          },
        },
      ],
    );
  };

  const formatDate = (ts: number) => {
    const d = new Date(ts);
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.onSurface} />
        </TouchableOpacity>
        <SText variant="headlineMd" style={{ fontWeight: '600' }}>
          {strings.conversations.title}
        </SText>
        <LanguageSwitcher />
      </View>

      {loading ? null : conversations.length === 0 ? (
        <EmptyState
          title={strings.conversations.empty}
          subtitle={strings.conversations.emptySubtext}
        />
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => router.push({ pathname: '/chat', params: { id: item.id } })}
              onLongPress={() => handleDelete(item.id)}
              style={styles.row}
              activeOpacity={0.8}
            >
              <View style={styles.rowLeft}>
                <SText variant="bodyMd" style={{ fontWeight: '500' }} numberOfLines={1}>
                  {item.title}
                </SText>
                <SText variant="labelSm" color={Colors.outline} style={{ marginTop: 2 }}>
                  {formatDate(item.updatedAt)}
                  {item.compressionStatus !== 'none' ? ' · compressed' : ''}
                </SText>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.outline} />
            </TouchableOpacity>
          )}
        />
      )}

      <TouchableOpacity
        onPress={() => router.push('/chat')}
        style={styles.newChatBtn}
        activeOpacity={0.85}
      >
        <SText variant="labelMd" color={Colors.inverseOnSurface} style={{ fontWeight: '500' }}>
          + {strings.conversations.newChat}
        </SText>
      </TouchableOpacity>

      <BottomNav />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.surface },
  header: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.margin,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  list: { paddingHorizontal: Spacing.margin, paddingTop: 8, paddingBottom: 160 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radii.default,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    ...Shadows.card,
  },
  rowLeft: { flex: 1, marginRight: 8 },
  newChatBtn: {
    position: 'absolute',
    bottom: 110,
    alignSelf: 'center',
    backgroundColor: Colors.inverseSurface,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: Radii.full,
    ...Shadows.floating,
  },
});
