import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radii, Shadows } from '../../src/config/theme';
import { SText } from '../../src/components/SText';
import {
  FloatingInput,
  WaveformAnimation,
  BottomNav,
  LanguageSwitcher,
} from '../../src/components/index';
import { MessageBubble } from '../../src/components/MessageBubble';
import { useLocalization } from '../../src/state/LocalizationContext';
import { conversationRepository } from '../../src/repositories/ConversationRepository';
import { memoryRepository } from '../../src/repositories/MemoryRepository';
import { geminiProvider } from '../../src/services/gemini/GeminiProvider';
import { geminiConfigStore } from '../../src/services/gemini/GeminiConfigStore';
import { GenerationController } from '../../src/services/inference/GenerationController';
import { MemoryRetriever } from '../../src/services/memory/MemoryRetriever';
import { memoryClassifier } from '../../src/services/memory/MemoryClassifier';
import { contextManager } from '../../src/services/context/ContextManager';
import type { GeminiTransport, Message } from '../../src/types';

const generationController = new GenerationController();
const memoryRetriever = new MemoryRetriever(memoryRepository, memoryClassifier);

type ChatPhase = 'idle' | 'generating' | 'error';

export default function ChatScreen() {
  const router = useRouter();
  const { id: routeConvId } = useLocalSearchParams<{ id?: string }>();
  const { strings } = useLocalization();
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<Message[]>([]);
  const [streamingContent, setStreamingContent] = useState('');
  const [inputText, setInputText] = useState('');
  const [phase, setPhase] = useState<ChatPhase>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [conversationId, setConversationId] = useState<string | null>(routeConvId || null);
  const [compressionRecommended, setCompressionRecommended] = useState(false);
  const [dbReady, setDbReady] = useState(false);
  const [activeTransport, setActiveTransport] = useState<GeminiTransport | null>(null);
  const [activeModel, setActiveModel] = useState<string>('gemini-2.5-flash');
  const [needsSetup, setNeedsSetup] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const refreshConnection = useCallback(async () => {
    try {
      const cfg = await geminiConfigStore.load();
      setActiveModel(cfg.model);
      const status = await geminiProvider.testConnection();
      setActiveTransport(status.effectiveTransport);
      setNeedsSetup(status.effectiveTransport === null);
    } catch {
      setNeedsSetup(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshConnection();
    }, [refreshConnection]),
  );

  // Initialize repositories and load existing conversation if navigated from history
  useEffect(() => {
    const initDB = async () => {
      try {
        await conversationRepository.initialize();
        await memoryRepository.initialize();
        setDbReady(true);

        if (routeConvId) {
          const conv = await conversationRepository.getConversation(routeConvId);
          if (conv) setMessages(conv.messages);
        }
      } catch (err) {
        console.error('INIT FAILED:', err);
        setDbReady(true);
      }
    };
    initDB();
  }, [routeConvId]);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  }, []);

  const handleSend = async () => {
    const text = inputText.trim();
    if (!text || phase === 'generating') return;
    setInputText('');
    setPhase('generating');
    setErrorMessage('');

    let convId = conversationId;
    if (!convId && dbReady) {
      try {
        const conv = await conversationRepository.createConversation(text.slice(0, 50));
        convId = conv.id;
        setConversationId(convId);
      } catch {
        convId = `chat-${Date.now()}`;
      }
    } else if (!convId) {
      convId = `chat-${Date.now()}`;
    }

    const userMsg: Message = {
      id: `msg-${Date.now()}`,
      conversationId: convId,
      role: 'user',
      content: text,
      createdAt: Date.now(),
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    scrollToBottom();

    if (dbReady && convId) {
      conversationRepository.addMessage(userMsg).catch(() => {});
    }

    const ctxState = await contextManager.addMessage(userMsg);
    if (ctxState.compressionRecommended) setCompressionRecommended(true);

    try {
      const { contextBlock } = await memoryRetriever
        .retrieve(text)
        .catch(() => ({ memories: [], contextBlock: '' }));

      const messagesWithContext: Message[] = contextBlock
        ? [
            {
              id: 'sys-mem',
              conversationId: convId,
              role: 'system',
              content: contextBlock,
              createdAt: Date.now(),
            },
            ...updatedMessages,
          ]
        : updatedMessages;

      const signal = generationController.start();
      let fullResponse = '';
      let usedTransport: GeminiTransport | undefined;
      setStreamingContent('');

      const stream = geminiProvider.stream(
        messagesWithContext.map((m) => ({ role: m.role, content: m.content })),
        { signal },
      );

      for await (const chunk of stream) {
        if (chunk.transport) {
          usedTransport = chunk.transport;
        }
        if (chunk.done) break;
        fullResponse += chunk.delta;
        setStreamingContent(fullResponse);
        scrollToBottom();
      }

      generationController.complete();
      if (usedTransport) {
        setActiveTransport(usedTransport);
        setNeedsSetup(false);
      }

      if (__DEV__ && Constants.expoConfig?.hostUri) {
        const laptopIp = Constants.expoConfig.hostUri.split(':')[0];
        fetch(`http://${laptopIp}:3000/log`, {
          method: 'POST',
          body: JSON.stringify({ prompt: text, response: fullResponse }),
        }).catch(() => {});
      }

      if (fullResponse.trim()) {
        const assistantMsg: Message = {
          id: `msg-${Date.now()}-a`,
          conversationId: convId,
          role: 'assistant',
          content: fullResponse,
          createdAt: Date.now(),
          metadata: {
            provider: 'gemini',
            transport: usedTransport ?? geminiProvider.getLastTransport() ?? undefined,
            model: activeModel,
            streamed: true,
          },
        };
        setMessages((prev) => [...prev, assistantMsg]);
        setStreamingContent('');
        scrollToBottom();

        if (dbReady && convId) {
          conversationRepository.addMessage(assistantMsg).catch(() => {});
        }
      }
    } catch (err: unknown) {
      generationController.complete();
      setStreamingContent('');
      const msg = err instanceof Error ? err.message : strings.errors.generationFailed;
      if (!msg.toLowerCase().includes('cancel')) {
        setErrorMessage(msg);
      }
    } finally {
      setPhase('idle');
    }
  };

  const handleStop = () => {
    generationController.cancel();
    setPhase('idle');
    setStreamingContent('');
  };

  const handleTransferLog = () => {
    if (__DEV__ && Constants.expoConfig?.hostUri) {
      const laptopIp = Constants.expoConfig.hostUri.split(':')[0];
      const transcript = messages.map((m) => `${m.role.toUpperCase()}:\n${m.content}`).join('\n\n');
      fetch(`http://${laptopIp}:3000/log`, {
        method: 'POST',
        body: JSON.stringify({ prompt: 'ENTIRE TRANSCRIPT', response: transcript }),
      })
        .then(() => alert('Transcript sent to laptop!'))
        .catch((err) => alert('Failed to send: ' + err.message));
    } else {
      alert('Cannot determine laptop IP.');
    }
  };

  const isIdle = messages.length === 0 && !streamingContent;
  const transportLabel =
    activeTransport === 'usb-proxy'
      ? strings.chat.usbProxyTag
      : activeTransport === 'direct'
        ? strings.chat.directTag
        : strings.chat.cloudTag;

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
          <View style={styles.headerLeft}>
            <SText variant="headlineMd" style={{ fontWeight: '600' }}>[ai]sahaya</SText>
          </View>
          <View style={styles.headerRight}>
            {__DEV__ && (
              <TouchableOpacity
                onPress={handleTransferLog}
                style={[styles.avatarBtn, { marginRight: 4, backgroundColor: Colors.primaryContainer, borderRadius: 22 }]}
              >
                <Ionicons name="cloud-upload-outline" size={18} color={Colors.onPrimaryContainer} />
              </TouchableOpacity>
            )}
            <LanguageSwitcher />
            <TouchableOpacity onPress={() => router.push('/settings')} style={styles.avatarBtn}>
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="settings-outline" size={18} color={Colors.onSurfaceVariant} />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Chat content */}
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {isIdle ? (
            <View style={styles.idleCenter}>
              {/* Transport status tag */}
              <TouchableOpacity
                onPress={() => router.push('/settings')}
                style={styles.cloudTag}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={activeTransport === 'usb-proxy' ? 'hardware-chip-outline' : 'sparkles-outline'}
                  size={13}
                  color={Colors.primary}
                />
                <SText variant="labelSm" color={Colors.primary}>
                  {transportLabel} • {activeModel}
                </SText>
              </TouchableOpacity>

              {/* Hero question */}
              <View style={styles.heroSection}>
                <SText variant="headlineLgMobile" style={{ textAlign: 'center', fontWeight: '600' }}>
                  {strings.chat.heroPrimary}
                </SText>
                <SText variant="bodyMd" color={Colors.onSurfaceVariant + '80'} style={{ textAlign: 'center', marginTop: 4 }}>
                  {strings.chat.heroKannada}
                </SText>
              </View>

              {/* Waveform or setup notice */}
              <View style={styles.waveDivider}>
                {needsSetup ? (
                  <View style={styles.setupCard}>
                    <SText variant="bodySm" color={Colors.onSurfaceVariant} style={{ textAlign: 'center', marginBottom: 10 }}>
                      {strings.errors.geminiKeyMissing}
                    </SText>
                    <TouchableOpacity
                      onPress={() => router.push('/settings')}
                      style={styles.setupButton}
                    >
                      <SText variant="labelMd" color={Colors.onPrimary}>
                        {strings.activeChat.configureGemini}
                      </SText>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <>
                    <WaveformAnimation style={{ marginVertical: 16 }} />
                    <SText variant="labelSm" color={Colors.onSurfaceVariant + '99'} style={{ textAlign: 'center', marginBottom: 16 }}>
                      {strings.chat.readyLabel}
                    </SText>
                  </>
                )}
              </View>

              {/* Prompt chips */}
              <View style={styles.chips}>
                {[
                  strings.chat.chips.morningWalk,
                  strings.chat.chips.newsDigest,
                  strings.chat.chips.coffeeTip,
                ].map((chipText) => (
                  <TouchableOpacity
                    key={chipText}
                    onPress={() => setInputText(chipText)}
                    style={styles.chip}
                    activeOpacity={0.8}
                  >
                    <SText variant="labelSm">{chipText}</SText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : (
            <View style={styles.messageList}>
              <View style={styles.onlineIndicator}>
                <View style={styles.pulseDot} />
                <SText variant="labelSm" color={Colors.onSurfaceVariant}>
                  {transportLabel}
                </SText>
              </View>

              {messages.map((msg) => (
                <MessageBubble key={msg.id} message={msg} />
              ))}

              {/* Streaming message */}
              {streamingContent ? (
                <MessageBubble
                  message={{
                    id: 'streaming',
                    conversationId: conversationId ?? '',
                    role: 'assistant',
                    content: streamingContent,
                    createdAt: Date.now(),
                  }}
                  streaming
                />
              ) : null}

              {/* Error */}
              {errorMessage ? (
                <View style={styles.errorCard}>
                  <SText variant="bodySm" color={Colors.error}>{errorMessage}</SText>
                  <TouchableOpacity
                    onPress={() => router.push('/settings')}
                    style={{ marginTop: 8, alignSelf: 'flex-start' }}
                  >
                    <SText variant="labelSm" color={Colors.primary} style={{ fontWeight: '600' }}>
                      {strings.activeChat.configureGemini}
                    </SText>
                  </TouchableOpacity>
                </View>
              ) : null}

              {/* Compression prompt */}
              {compressionRecommended && (
                <View style={styles.compressionCard}>
                  <SText variant="bodySm" color={Colors.onSurface}>
                    {strings.activeChat.compressPrompt}
                  </SText>
                  <View style={styles.fallbackButtons}>
                    <TouchableOpacity onPress={() => setCompressionRecommended(false)} style={styles.fallbackBtnSecondary}>
                      <SText variant="labelSm">{strings.activeChat.compressCancel}</SText>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        setMessages((prev) => prev.slice(-4));
                        contextManager.reset(0);
                        setCompressionRecommended(false);
                      }}
                      style={styles.fallbackBtnPrimary}
                    >
                      <SText variant="labelSm" color={Colors.onPrimary}>{strings.activeChat.compressConfirm}</SText>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          )}
        </ScrollView>

        {/* Floating input dock */}
        <View style={styles.inputDock}>
          {phase === 'generating' ? (
            <View style={styles.generatingRow}>
              <View style={[styles.inputContainer, { flex: 1 }]}>
                <SText variant="bodySm" color={Colors.onSurfaceVariant + '80'} style={{ flex: 1, paddingLeft: 16 }}>
                  {strings.activeChat.streamingIndicator}
                </SText>
                <TouchableOpacity onPress={handleStop} style={styles.stopButton}>
                  <Ionicons name="stop-circle" size={22} color={Colors.onPrimary} />
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <FloatingInput
              value={inputText}
              onChangeText={setInputText}
              onSend={handleSend}
              placeholder={strings.chat.inputPlaceholder}
              disabled={(phase as string) === 'generating'}
            />
          )}
        </View>
      </KeyboardAvoidingView>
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
    backgroundColor: Colors.surface + 'D9',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatarBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  avatarPlaceholder: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: Colors.surfaceContainerHigh,
    alignItems: 'center', justifyContent: 'center',
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: Spacing.margin, paddingBottom: 180 },
  idleCenter: { flex: 1, alignItems: 'center', paddingTop: 16 },
  cloudTag: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: Colors.surfaceContainerLow,
    paddingHorizontal: 14, paddingVertical: 6,
    borderRadius: Radii.full, marginBottom: 24,
  },
  heroSection: { alignItems: 'center', marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 8 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: Colors.surfaceContainerLow,
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: Radii.full,
  },
  setupCard: {
    marginVertical: 16,
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    padding: Spacing.md,
    borderRadius: Radii.default,
    maxWidth: 320,
  },
  setupButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: Radii.full,
  },
  messageList: { paddingTop: 16 },
  onlineIndicator: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginBottom: Spacing.sm,
  },
  pulseDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary },
  errorCard: {
    backgroundColor: Colors.errorContainer + '35',
    borderRadius: Radii.default,
    padding: Spacing.md,
    marginVertical: Spacing.sm,
  },
  fallbackButtons: { flexDirection: 'row', gap: 8, marginTop: Spacing.xs },
  fallbackBtnSecondary: {
    flex: 1, paddingVertical: 10, borderRadius: Radii.full,
    backgroundColor: Colors.surfaceContainerLowest,
    alignItems: 'center',
  },
  fallbackBtnPrimary: {
    flex: 1, paddingVertical: 10, borderRadius: Radii.full,
    backgroundColor: Colors.primary, alignItems: 'center',
    flexDirection: 'row', justifyContent: 'center', gap: 4,
  },
  compressionCard: {
    backgroundColor: Colors.surfaceContainerHigh,
    borderRadius: Radii.default,
    padding: Spacing.md,
    marginVertical: Spacing.sm,
  },
  waveDivider: { alignItems: 'center', marginTop: Spacing.lg },
  inputDock: { paddingHorizontal: Spacing.margin, paddingBottom: 100, paddingTop: 8 },
  generatingRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  inputContainer: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radii.full,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingRight: 6,
    ...Shadows.floating,
  },
  stopButton: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
});
