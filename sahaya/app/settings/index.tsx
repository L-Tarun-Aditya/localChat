import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radii, Shadows } from '../../src/config/theme';
import { appConfig } from '../../src/config/appConfig';
import { SText } from '../../src/components/SText';
import { SettingsRow } from '../../src/components/index';
import { useLocalization } from '../../src/state/LocalizationContext';
import { LANGUAGE_LABELS, type SupportedLanguage } from '../../src/localization';
import { geminiConfigStore } from '../../src/services/gemini/GeminiConfigStore';
import { geminiProvider } from '../../src/services/gemini/GeminiProvider';
import type { GeminiConnectionMode } from '../../src/types';

const CONNECTION_MODES: Array<{ value: GeminiConnectionMode; label: string }> = [
  { value: 'auto', label: 'Auto (USB -> Direct)' },
  { value: 'usb-proxy', label: 'USB Laptop Proxy' },
  { value: 'direct', label: 'Direct Internet' },
];

export default function SettingsScreen() {
  const router = useRouter();
  const { strings, language, setLanguage } = useLocalization();
  const insets = useSafeAreaInsets();
  const [checkStatus, setCheckStatus] = useState<'idle' | 'checking' | 'done'>('idle');

  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState<string>(appConfig.gemini.defaultModel);
  const [proxyUrl, setProxyUrl] = useState<string>(appConfig.gemini.defaultProxyUrl);
  const [mode, setMode] = useState<GeminiConnectionMode>('auto');
  const [savedBanner, setSavedBanner] = useState(false);
  const [testResult, setTestResult] = useState<string>('');
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    geminiConfigStore.load().then((cfg) => {
      setApiKey(cfg.apiKey);
      setModel(cfg.model);
      setProxyUrl(cfg.proxyUrl);
      setMode(cfg.mode);
    });
  }, []);

  const handleSaveGemini = async () => {
    await geminiConfigStore.save({
      apiKey,
      model,
      proxyUrl,
      mode,
    });
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2000);
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult('');
    try {
      await geminiConfigStore.save({ apiKey, model, proxyUrl, mode });
      const res = await geminiProvider.testConnection();
      if (res.effectiveTransport === 'usb-proxy') {
        const keyNote = res.proxy.hasApiKey
          ? 'laptop .env key ready'
          : 'using phone key override';
        setTestResult(`Connected via USB Laptop Proxy (${keyNote}).`);
      } else if (res.effectiveTransport === 'direct') {
        setTestResult('Direct Gemini API key configured (uses phone internet).');
      } else if (!res.proxy.reachable && mode === 'usb-proxy') {
        setTestResult(
          `USB proxy unreachable at ${proxyUrl}. Run \`npm run usb-proxy\` on laptop.`,
        );
      } else {
        setTestResult(
          'Not ready: paste GEMINI_API_KEY in sahaya/.env (for USB proxy) or enter key above.',
        );
      }
    } catch (err) {
      setTestResult(err instanceof Error ? err.message : 'Connection test failed.');
    } finally {
      setTesting(false);
    }
  };

  const handleCheckForUpdates = () => {
    setCheckStatus('checking');
    setTimeout(() => {
      setCheckStatus('done');
      setTimeout(() => setCheckStatus('idle'), 2500);
    }, 1200);
  };

  const toggleLanguage = () => {
    const next: SupportedLanguage = language === 'en' ? 'kn' : 'en';
    setLanguage(next);
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.onSurface} />
        </TouchableOpacity>
        <SText variant="headlineMd" style={{ fontWeight: '600' }}>{strings.settings.title}</SText>
        <TouchableOpacity onPress={toggleLanguage} style={styles.langBtn}>
          <Ionicons name="language-outline" size={16} color={Colors.primary} />
          <SText variant="labelSm" color={Colors.primary} style={{ fontWeight: '600' }}>
            {language === 'en' ? 'ಕನ್ನಡ (KN)' : 'English (EN)'}
          </SText>
          <Ionicons name="chevron-down" size={14} color={Colors.outline} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Section title */}
        <View style={styles.sectionTitle}>
          <SText variant="labelSm" color={Colors.secondary} style={{ textTransform: 'uppercase', letterSpacing: 2, fontWeight: '600' }}>
            {strings.settings.sectionPreferences}
          </SText>
          <SText variant="headlineLgMobile" style={{ fontWeight: '600', marginTop: 2 }}>
            {strings.settings.subtitle}
          </SText>
          <SText variant="bodySm" color={Colors.onSurfaceVariant}>
            {strings.settings.subtitleSecondary}
          </SText>
        </View>

        {/* Language card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardHeaderLeft}>
              <View style={[styles.iconCircle, { backgroundColor: Colors.primaryFixed }]}>
                <Ionicons name="language-outline" size={20} color={Colors.primary} />
              </View>
              <View>
                <SText variant="headlineMd" style={{ fontWeight: '500' }}>{strings.settings.language.label}</SText>
                <SText variant="labelSm" color={Colors.onSurfaceVariant} style={{ marginTop: 2 }}>
                  {LANGUAGE_LABELS[language]}
                </SText>
              </View>
            </View>
            <TouchableOpacity onPress={toggleLanguage}>
              <SText variant="labelMd" color={Colors.secondary} style={{ fontWeight: '600' }}>
                {language === 'en' ? 'Switch to ಕನ್ನಡ' : 'Switch to English'}
              </SText>
            </TouchableOpacity>
          </View>
        </View>

        {/* Gemini connection card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardHeaderLeft}>
              <View style={[styles.iconCircle, { backgroundColor: Colors.primaryFixed }]}>
                <Ionicons name="sparkles-outline" size={20} color={Colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <SText variant="headlineMd" style={{ fontWeight: '500' }}>{strings.settings.gemini.title}</SText>
                <SText variant="labelSm" color={Colors.onSurfaceVariant} style={{ marginTop: 2 }}>
                  {strings.settings.gemini.subtitle}
                </SText>
              </View>
            </View>
          </View>

          <View style={styles.cardDivider}>
            <SText variant="labelSm" color={Colors.onSurfaceVariant} style={styles.fieldLabel}>
              {strings.settings.gemini.modeLabel}
            </SText>
            <View style={styles.pillRow}>
              {CONNECTION_MODES.map((opt) => {
                const selected = mode === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    onPress={() => setMode(opt.value)}
                    style={[styles.choicePill, selected && styles.choicePillActive]}
                  >
                    <SText
                      variant="labelSm"
                      color={selected ? Colors.onPrimary : Colors.onSurfaceVariant}
                      style={{ fontWeight: '600' }}
                    >
                      {opt.label}
                    </SText>
                  </TouchableOpacity>
                );
              })}
            </View>

            <SText variant="labelSm" color={Colors.onSurfaceVariant} style={styles.fieldLabel}>
              {strings.settings.gemini.modelLabel}
            </SText>
            <View style={styles.pillRow}>
              {appConfig.gemini.availableModels.map((m) => {
                const selected = model === m;
                return (
                  <TouchableOpacity
                    key={m}
                    onPress={() => setModel(m)}
                    style={[styles.choicePill, selected && styles.choicePillActive]}
                  >
                    <SText
                      variant="labelSm"
                      color={selected ? Colors.onPrimary : Colors.onSurfaceVariant}
                      style={{ fontWeight: '600' }}
                    >
                      {m}
                    </SText>
                  </TouchableOpacity>
                );
              })}
            </View>

            <SText variant="labelSm" color={Colors.onSurfaceVariant} style={styles.fieldLabel}>
              {strings.settings.gemini.apiKeyLabel}
            </SText>
            <TextInput
              value={apiKey}
              onChangeText={setApiKey}
              placeholder={strings.settings.gemini.apiKeyPlaceholder}
              placeholderTextColor={Colors.outline}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.textField}
            />

            <SText variant="labelSm" color={Colors.onSurfaceVariant} style={styles.fieldLabel}>
              {strings.settings.gemini.proxyUrlLabel}
            </SText>
            <TextInput
              value={proxyUrl}
              onChangeText={setProxyUrl}
              placeholder="http://127.0.0.1:8787"
              placeholderTextColor={Colors.outline}
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.textField}
            />

            <View style={styles.buttonRow}>
              <TouchableOpacity onPress={handleSaveGemini} style={styles.primaryBtn}>
                <SText variant="labelMd" color={Colors.onPrimary} style={{ fontWeight: '600' }}>
                  {savedBanner ? strings.settings.gemini.savedLabel : strings.settings.gemini.saveButton}
                </SText>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleTestConnection} style={styles.secondaryBtn} disabled={testing}>
                <SText variant="labelMd" color={Colors.onSurface} style={{ fontWeight: '600' }}>
                  {testing ? strings.settings.gemini.testingLabel : strings.settings.gemini.testButton}
                </SText>
              </TouchableOpacity>
            </View>

            {testResult ? (
              <SText variant="labelSm" color={Colors.primary} style={{ marginTop: 10 }}>
                {testResult}
              </SText>
            ) : null}

            <View style={styles.usbNote}>
              <Ionicons name="information-circle-outline" size={14} color={Colors.onSurfaceVariant} />
              <SText variant="labelSm" color={Colors.onSurfaceVariant} style={{ flex: 1 }}>
                {strings.settings.gemini.note}
              </SText>
            </View>
          </View>
        </View>

        {/* Account card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardHeaderLeft}>
              <View style={[styles.iconCircle, { backgroundColor: Colors.surfaceContainerHigh }]}>
                <Ionicons name="person-outline" size={20} color={Colors.onSurfaceVariant} />
              </View>
              <SText variant="headlineMd" style={{ fontWeight: '500' }}>{strings.settings.account.title}</SText>
            </View>
            <TouchableOpacity>
              <SText variant="labelSm" color={Colors.secondary} style={{ fontWeight: '600' }}>
                {strings.settings.account.editButton}
              </SText>
            </TouchableOpacity>
          </View>
          <View style={{ gap: 6, marginTop: Spacing.sm }}>
            <SettingsRow label={strings.settings.account.nameLabel} value="—" icon="card-outline" />
            <SettingsRow label={strings.settings.account.emailLabel} value="—" icon="mail-outline" />
            <SettingsRow label={strings.settings.account.phoneLabel} value="—" icon="call-outline" />
          </View>
        </View>

        {/* App info card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardHeaderLeft}>
              <View style={[styles.iconCircle, { backgroundColor: Colors.secondaryFixed }]}>
                <Ionicons name="leaf-outline" size={20} color={Colors.secondary} />
              </View>
              <View>
                <SText variant="headlineMd" style={{ fontWeight: '500' }}>{strings.settings.appInfo.title}</SText>
                <SText variant="labelSm" color={Colors.onSurfaceVariant} style={{ marginTop: 2 }}>Version 1.0.0</SText>
              </View>
            </View>
            <View style={styles.upToDateBadge}>
              <View style={styles.upToDateDot} />
              <SText variant="labelSm" color={Colors.primary} style={{ fontWeight: '500' }}>
                {strings.settings.appInfo.upToDate}
              </SText>
            </View>
          </View>
          <View style={styles.cardDivider}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <SText variant="bodySm" color={Colors.onSurfaceVariant}>{strings.settings.appInfo.lastChecked}</SText>
              <TouchableOpacity onPress={handleCheckForUpdates} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <SText variant="labelMd" color={Colors.secondary} style={{ fontWeight: '600' }}>
                  {checkStatus === 'checking'
                    ? strings.settings.appInfo.checking
                    : checkStatus === 'done'
                    ? strings.settings.appInfo.fresh
                    : strings.settings.appInfo.checkNow}
                </SText>
                <Ionicons name="refresh-outline" size={16} color={Colors.secondary} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <View style={styles.footerDots}>
            <View style={[styles.footerDot, { width: 6, height: 6, backgroundColor: Colors.outlineVariant }]} />
            <View style={[styles.footerDot, { backgroundColor: Colors.primary }]} />
            <View style={[styles.footerDot, { width: 6, height: 6, backgroundColor: Colors.outlineVariant }]} />
          </View>
          <SText variant="labelSm" color={Colors.onSurfaceVariant}>{strings.settings.footer}</SText>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.surface },
  header: {
    height: 64, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', paddingHorizontal: Spacing.margin,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  langBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1, borderColor: Colors.outlineVariant + '66',
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: Spacing.margin, paddingBottom: 40 },
  sectionTitle: { paddingVertical: Spacing.md, paddingHorizontal: 4, gap: 2, marginBottom: 8 },
  card: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radii.default,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, marginRight: 8 },
  iconCircle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  cardDivider: { marginTop: Spacing.md, paddingTop: Spacing.md, borderTopWidth: 1, borderTopColor: Colors.surfaceContainerHigh + '99' },
  fieldLabel: { marginTop: 10, marginBottom: 6, fontWeight: '600' },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choicePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceContainerLow,
  },
  choicePillActive: {
    backgroundColor: Colors.primary,
  },
  textField: {
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: Colors.onSurface,
    fontSize: 13,
  },
  buttonRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  primaryBtn: {
    flex: 1,
    height: 42,
    borderRadius: Radii.full,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtn: {
    flex: 1,
    height: 42,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  usbNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 12 },
  upToDateBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 4, backgroundColor: Colors.surfaceContainerLow, borderRadius: Radii.full },
  upToDateDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary },
  footer: { alignItems: 'center', paddingVertical: 32, gap: 6 },
  footerDots: { flexDirection: 'row', gap: 4, alignItems: 'center', marginBottom: 4 },
  footerDot: { width: 8, height: 8, borderRadius: 4 },
});
