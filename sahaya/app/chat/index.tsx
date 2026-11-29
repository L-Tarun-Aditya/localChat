import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Animated,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radii, Typography, Shadows } from '../../src/config/theme';
import { SText } from '../../src/components/SText';
import {
  FloatingInput,
  WaveformAnimation,
  BottomNav,
  LanguageSwitcher,
  LoadingState,
  ErrorState,
} from '../../src/components/index';
import { MessageBubble } from '../../src/components/MessageBubble';
import { ChatModelSelector } from '../../src/components/ChatModelSelector';
import { useLocalization } from '../../src/state/LocalizationContext';
import { conversationRepository } from '../../src/repositories/ConversationRepository';
import { memoryRepository } from '../../src/repositories/MemoryRepository';
import { localInferenceProvider } from '../../src/services/inference/LlamaCppInferenceProvider';
import { sarvamProvider } from '../../src/services/online/SarvamProvider';
import { GenerationController } from '../../src/services/inference/GenerationController';
import { MemoryRetriever } from '../../src/services/memory/MemoryRetriever';
import { memoryClassifier } from '../../src/services/memory/MemoryClassifier';
import { contextManager } from '../../src/services/context/ContextManager';
import { modelManager } from '../../src/services/models/ModelManager';
import { modelRegistry } from '../../src/services/models/ModelRegistry';
import type { Message } from '../../src/types';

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
  const [showOnlineFallback, setShowOnlineFallback] = useState(false);
  const [compressionRecommended, setCompressionRecommended] = useState(false);
  const [dbReady, setDbReady] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const recommendedModel = modelRegistry.getRecommended();
  const [modelRecord, setModelRecord] = useState(
    modelManager.getAllRecords().find((r) => r.modelId === recommendedModel?.id)
  );

  useEffect(() => {
    const unsub = modelManager.subscribe((records) => {
      setModelRecord(records.find((r) => r.modelId === recommendedModel?.id));
    });
    return unsub;
  }, [recommendedModel]);

  // Initialize repositories and auto-load model if already installed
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
        
        // Auto-initialize the model if it's already installed on disk
        if (!localInferenceProvider.isReady()) {
          const definitions = modelRegistry.getAll();
          await modelManager.initialize(definitions);
          const definition = await modelManager.getPreferredInstalledModel(definitions);
          const record = definition && modelManager.getRecord(definition.id);
          if (definition && record?.localPath && record.state !== 'active') {
            await modelManager.activateModel(definition);
          } else if (definition && record?.localPath && !localInferenceProvider.isReady()) {
            await modelManager.activateModel(definition);
          }
        }
      } catch (err) {
        console.error('🚀 INIT FAILED:', err);
        setDbReady(true);
      }
    };
    initDB();
  }, []);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  }, []);

  const handleSend = async () => {
    const text = inputText.trim();
    if (!text || phase === 'generating') return;
    setInputText('');
    setShowOnlineFallback(false);
    setPhase('generating');
    setErrorMessage('');

    // Ensure we have a conversation
    let convId = conversationId;
    if (!convId && dbReady) {
      try {
        const conv = await conversationRepository.createConversation(text.slice(0, 50));
        convId = conv.id;
        setConversationId(convId);
      } catch { convId = `local-${Date.now()}`; }
    } else if (!convId) {
      convId = `local-${Date.now()}`;
    }

    // Build user message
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

    // Save user message
    if (dbReady && convId) {
      conversationRepository.addMessage(userMsg).catch(() => {});
    }

    // Update context
    const ctxState = await contextManager.addMessage(userMsg);
    if (ctxState.compressionRecommended) setCompressionRecommended(true);

    try {
      // Retrieve relevant memories
      const { contextBlock } = await memoryRetriever.retrieve(text).catch(() => ({ memories: [], contextBlock: '' }));

      // Inject memory context into first system message if available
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
      setStreamingContent('');

      if (localInferenceProvider.isReady()) {
        // Stream from local model
        const stream = localInferenceProvider.stream(messagesWithContext, { signal });
        for await (const chunk of stream) {
          if (chunk.done) break;
          // Clean model tag hallucinations from the stream
          const cleanDelta = chunk.delta
            .replace(/<end_of_turn>|<eos>|<\/s>|### Instruction:|\[INST\]|\[\/INST\]/gi, '');
            
          fullResponse += cleanDelta;
          setStreamingContent(fullResponse);
          scrollToBottom();
        }
      } else {
        // Model not loaded — suggest online or show setup
        fullResponse = strings.model.notInstalled;
        setShowOnlineFallback(true);
      }
      generationController.complete();

      // DEBUG: Send log back to laptop
      if (__DEV__ && Constants.expoConfig?.hostUri) {
        const laptopIp = Constants.expoConfig.hostUri.split(':')[0];
        fetch(`http://${laptopIp}:3000/log`, {
          method: 'POST',
          body: JSON.stringify({ prompt: text, response: fullResponse })
        }).catch(() => {});
      }

      if (fullResponse.trim()) {
        const assistantMsg: Message = {
          id: `msg-${Date.now()}-a`,
          conversationId: convId,
          role: 'assistant',
          content: fullResponse,
          createdAt: Date.now(),
          metadata: { provider: 'local', streamed: true },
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
      if (msg.toLowerCase().includes('cancel')) {
        // User stopped — don't show error
      } else {
        setErrorMessage(msg);
        setShowOnlineFallback(true);
      }
    } finally {
      setPhase('idle');
    }
  };

  const handleStop = () => {
    generationController.cancel();
    localInferenceProvider.cancel();
    setPhase('idle');
    setStreamingContent('');
  };

  const handleOnlineSearch = async () => {
    if (!inputText && messages.length === 0) return;
    setShowOnlineFallback(false);
    setPhase('generating');

    const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUserMsg) { setPhase('idle'); return; }

    const signal = generationController.start();
    let fullResponse = '';
    setStreamingContent('');

    try {
      const onlineMsgs = messages.map((m) => ({ role: m.role, content: m.content }));
      const stream = sarvamProvider.stream(onlineMsgs, { signal });
      for await (const chunk of stream) {
        if (chunk.done) break;
        const cleanDelta = chunk.delta
          .replace(/<end_of_turn>|<eos>|<\/s>|### Instruction:|\[INST\]|\[\/INST\]/gi, '');
        fullResponse += cleanDelta;
        setStreamingContent(fullResponse);
        scrollToBottom();
      }
      generationController.complete();

      if (fullResponse.trim()) {
        const assistantMsg: Message = {
          id: `msg-${Date.now()}-online`,
          conversationId: conversationId ?? 'local',
          role: 'assistant',
          content: fullResponse,
          createdAt: Date.now(),
          metadata: { usedOnlineProvider: true, provider: 'sarvam', streamed: true },
        };
        setMessages((prev) => [...prev, assistantMsg]);
        setStreamingContent('');
        scrollToBottom();

        if (dbReady && conversationId) {
          conversationRepository.addMessage(assistantMsg).catch(() => {});
        }
      }
    } catch {
      setErrorMessage(strings.errors.onlineFailed);
    } finally {
      setPhase('idle');
    }
  };

  const handleTransferLog = () => {
    if (__DEV__ && Constants.expoConfig?.hostUri) {
      const laptopIp = Constants.expoConfig.hostUri.split(':')[0];
      const transcript = messages.map(m => `${m.role.toUpperCase()}:\n${m.content}`).join('\n\n');
      fetch(`http://${laptopIp}:3000/log`, {
        method: 'POST',
        body: JSON.stringify({ prompt: 'ENTIRE TRANSCRIPT', response: transcript })
      })
      .then(() => alert('Transcript sent to laptop!'))
      .catch(err => alert('Failed to send: ' + err.message));
    } else {
      alert('Cannot determine laptop IP. Are you on same Wi-Fi?');
    }
  };

  const isIdle = messages.length === 0 && !streamingContent;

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
            <TouchableOpacity onPress={handleTransferLog} style={[styles.avatarBtn, { marginRight: 8, backgroundColor: Colors.primaryContainer }]}>
              <Ionicons name="cloud-upload-outline" size={18} color={Colors.onPrimaryContainer} />
            </TouchableOpacity>
            <LanguageSwitcher />
            <TouchableOpacity onPress={() => router.push('/settings')} style={styles.avatarBtn}>
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person-outline" size={18} color={Colors.onSurfaceVariant} />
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
          <ChatModelSelector disabled={phase === 'generating'} />
          {isIdle ? (
            <View style={styles.idleCenter}>
              {/* Privacy tag */}
              <View style={styles.privacyTag}>
                <Ionicons name="lock-closed-outline" size={12} color={Colors.primary} />
                <SText variant="labelSm" color={Colors.primary}>
                  {strings.chat.privacyTag}
                </SText>
              </View>

              {/* Hero question */}
              <View style={styles.heroSection}>
                <SText variant="headlineLgMobile" style={{ textAlign: 'center', fontWeight: '600' }}>
                  {strings.chat.heroPrimary}
                </SText>
                <SText variant="bodyMd" color={Colors.onSurfaceVariant + '80'} style={{ textAlign: 'center', marginTop: 4 }}>
                  {strings.chat.heroKannada}
                </SText>
              </View>

              {/* Setup / Waveform */}
              <View style={styles.waveDivider}>
                {(!modelRecord || modelRecord.state === 'not-installed' || modelRecord.state === 'error') ? (
                  <View style={{ marginVertical: 16, alignItems: 'center' }}>
                    <SText variant="bodyMd" color={Colors.error} style={{ marginBottom: 12, textAlign: 'center' }}>
                      {strings.model.notInstalled}
                    </SText>
                    <TouchableOpacity
                      onPress={() => router.push('/model')}
                      style={{ backgroundColor: Colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: Radii.full }}
                    >
                      <SText variant="labelMd" color={Colors.onPrimary}>
                        {strings.model.downloadButton} (1.5 GB)
                      </SText>
                    </TouchableOpacity>
                  </View>
                ) : modelRecord.state === 'downloading' || modelRecord.state === 'verifying' ? (
                  <View style={{ marginVertical: 16, alignItems: 'center', width: '100%', paddingHorizontal: 40 }}>
                    <SText variant="labelSm" color={Colors.secondary} style={{ marginBottom: 8 }}>
                      {modelRecord.state === 'verifying' ? strings.model.verifyingLabel : strings.model.downloadingLabel}
                    </SText>
                    <View style={{ width: '100%', height: 6, backgroundColor: Colors.surfaceContainerHigh, borderRadius: 3, overflow: 'hidden' }}>
                      <View style={{ height: '100%', backgroundColor: Colors.secondary, width: `${modelRecord.downloadProgress ?? 0}%` }} />
                    </View>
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
              {/* Online indicator */}
              <View style={styles.onlineIndicator}>
                <View style={styles.pulseDot} />
                <SText variant="labelSm" color={Colors.onSurfaceVariant}>
                  {strings.chat.onlineTag}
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

              {/* Online fallback card */}
              {showOnlineFallback && (
                <View style={styles.fallbackCard}>
                  <View style={styles.fallbackHeader}>
                    <Ionicons name="wifi-outline" size={18} color={Colors.onSurface} />
                    <SText variant="labelMd" style={{ fontWeight: '500' }}>
                      {strings.activeChat.onlineFallbackTitle}
                    </SText>
                  </View>
                  <View style={styles.fallbackButtons}>
                    <TouchableOpacity
                      onPress={() => setShowOnlineFallback(false)}
                      style={styles.fallbackBtnSecondary}
                    >
                      <SText variant="labelMd">{strings.activeChat.keepLocal}</SText>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={handleOnlineSearch}
                      style={styles.fallbackBtnPrimary}
                    >
                      <Ionicons name="globe-outline" size={16} color={Colors.onPrimary} />
                      <SText variant="labelMd" color={Colors.onPrimary}>{strings.activeChat.searchOnline}</SText>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* Error */}
              {errorMessage ? (
                <View style={{ paddingHorizontal: 4 }}>
                  <SText variant="bodySm" color={Colors.error}>{errorMessage}</SText>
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
                        // Compress: keep last 4 messages only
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
  privacyTag: {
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
  messageList: { paddingTop: 16 },
  onlineIndicator: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginBottom: Spacing.sm,
  },
  pulseDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary },
  fallbackCard: {
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radii.default,
    padding: Spacing.md,
    marginVertical: Spacing.sm,
  },
  fallbackHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: Spacing.sm },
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
