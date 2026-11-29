// Kannada localization strings
import type { Strings } from './en';

export const kn: Strings = {
  appName: 'localchat',
  appTagline: 'ಸರಳ • ಸಂಪರ್ಕಿತ • ಗಮನಹರಿಸುವ',

  onboarding: {
    greeting: 'ನಮಸ್ಕಾರ',
    subtitle: 'ನಿಮ್ಮ ದ್ವಿಭಾಷಾ ಸಹಾಯಕ',
    progressLabel: 'ಸಿದ್ಧ',
    cloudBadge: 'English & ಕನ್ನಡ',
    cloudSubtext: 'ಸರಳ, ಶಾಂತ ಸಂಭಾಷಣೆಗಳು',
    startButton: 'ಮಾತನಾಡಲು ಪ್ರಾರಂಭಿಸಿ',
    welcomeMessage: 'ಸ್ವಾಗತ...',
  },

  chat: {
    heroPrimary: 'ನಮಸ್ಕಾರ, ಇವತ್ತು ಏನು ಮಾಡಬೇಕು?',
    heroKannada: 'Hi, what should I do today?',
    listeningPrimary: 'ನಾನು ಕೇಳುತ್ತಿದ್ದೇನೆ...',
    listeningKannada: "I'm listening...",
    inputPlaceholder: 'ಕನ್ನಡ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಕೇಳಿ...',
    listeningPlaceholder: 'ಕೇಳುತ್ತಿದ್ದೇನೆ...',
    readyLabel: 'ಸಿದ್ಧ • Ready',
    chips: {
      morningWalk: 'ಬೆಳಗಿನ ವಾಕ್ ಯೋಜಿಸಿ',
      newsDigest: 'ಸುದ್ದಿ ಸಾರಾಂಶ',
      coffeeTip: 'ಫಿಲ್ಟರ್ ಕಾಫಿ ಸಲಹೆ',
    },
  },

  activeChat: {
    stopGeneration: 'ನಿಲ್ಲಿಸಿ',
    thinking: 'ಯೋಚಿಸುತ್ತಿದ್ದೇನೆ...',
    compressContext: 'ಸಂಭಾಷಣೆ ಸಂಕ್ಷಿಪ್ತಗೊಳಿಸಿ',
    compressPrompt: 'ಸಂಭಾಷಣೆ ದೀರ್ಘವಾಗಿದೆ. ಸಂಕ್ಷಿಪ್ತಗೊಳಿಸಲೇ?',
    compressConfirm: 'ಸಂಕ್ಷಿಪ್ತಗೊಳಿಸಿ',
    compressCancel: 'ಹಾಗೆಯೇ ಇರಲಿ',
    streamingIndicator: 'ಉತ್ಪಾದಿಸುತ್ತಿದ್ದೇನೆ...',
  },

  conversations: {
    title: 'ಸಂಭಾಷಣೆಗಳು',
    empty: 'ಇನ್ನೂ ಯಾವುದೇ ಸಂಭಾಷಣೆ ಇಲ್ಲ',
    emptySubtext: 'ಪ್ರಾರಂಭಿಸಲು ಹೊಸ ಚಾಟ್ ಮಾಡಿ',
    deleteTitle: 'ಸಂಭಾಷಣೆ ಅಳಿಸುವುದೇ?',
    deleteMessage: 'ಇದು ಚಾಟ್ ಇತಿಹಾಸವನ್ನು ತೆಗೆದುಹಾಕುತ್ತದೆ. ನೆನಪುಗಳು ಸಂರಕ್ಷಿಸಲ್ಪಡುತ್ತವೆ.',
    deleteConfirm: 'ಅಳಿಸಿ',
    deleteCancel: 'ರದ್ದು',
    newChat: 'ಹೊಸ ಚಾಟ್',
  },

  memory: {
    title: 'ನಾನು ನೆನಪಿಟ್ಟಿರುವುದು',
    titleKannada: 'ನೆನಪುಗಳು',
    subtitle: 'ನಿಮ್ಮ ಸಹಾಯಕ ಮನಸ್ಸಿನಲ್ಲಿ ಇಟ್ಟುಕೊಂಡಿರುವ ವಿಷಯಗಳು, ಖಾಸಗಿಯಾಗಿ ನಿಮ್ಮ ಸಾಧನದಲ್ಲಿ ಸಂಗ್ರಹಿಸಲ್ಪಟ್ಟಿವೆ.',
    addMemory: 'ನೆನಪಿಟ್ಟುಕೊಳ್ಳಲು ಏನಾದರೂ ಸೇರಿಸಿ',
    keepMemory: 'ಇಟ್ಟುಕೊಳ್ಳಿ',
    forgetMemory: 'ಮರೆತುಬಿಡಿ',
    keepConfirm: 'ನಿಮ್ಮ ಯೋಜನೆಗಳಿಗಾಗಿ ಉಳಿಸಲಾಗಿದೆ.',
    staleTitle: 'ಮೃದುವಾದ ಪರಿಶೀಲನೆ',
    staleSubtext: 'ಇದನ್ನು ಮನಸ್ಸಿನಲ್ಲಿ ಇಡಬೇಕೇ ಅಥವಾ ಮರೆತುಬಿಡಬೇಕೇ?',
    noMemories: 'ಇನ್ನೂ ಯಾವುದೂ ನೆನಪಿಸಿಕೊಳ್ಳಲಿಲ್ಲ',
    noMemoriesSubtext: 'ಸಂಭಾಷಣೆಗಳಿಂದ ನಿಮ್ಮ ಸಹಾಯಕ ಮಹತ್ವದ ವಿಷಯಗಳನ್ನು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಗಮನಿಸುತ್ತಾನೆ.',
    editMemory: 'ಸಂಪಾದಿಸಿ',
    deleteMemory: 'ನೆನಪು ಅಳಿಸಿ',
    deleteTitle: 'ಈ ನೆನಪನ್ನು ತೆಗೆದುಹಾಕಲೇ?',
    deleteMessage: 'ಇದು ಕೇವಲ ನೆನಪನ್ನು ತೆಗೆದುಹಾಕುತ್ತದೆ. ಮೂಲ ಸಂಭಾಷಣೆ ಸಂರಕ್ಷಿಸಲ್ಪಡುತ್ತದೆ.',
    deleteConfirm: 'ತೆಗೆದುಹಾಕಿ',
    deleteCancel: 'ರದ್ದು',
    categories: {
      languageTone: 'ಭಾಷೆ ಮತ್ತು ಧ್ವನಿ',
      lifeAmbition: 'ಜೀವನ ಮತ್ತು ಆಕಾಂಕ್ಷೆ',
      gentleCheckIn: 'ಮೃದುವಾದ ಪರಿಶೀಲನೆ',
    },
  },

  settings: {
    title: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    subtitle: 'ಸರಳ ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    subtitleSecondary: 'ಭಾಷೆ, ಸಂಪರ್ಕ ಮತ್ತು ಆ್ಯಪ್ ಆದ್ಯತೆಗಳು.',
    sectionPreferences: 'ಆದ್ಯತೆಗಳು',
    language: {
      label: 'ಭಾಷೆ',
      current: 'ಕನ್ನಡ (KN)',
    },
    gemini: {
      title: 'USB ಸಂಪರ್ಕ',
      subtitle: 'ನಿಮ್ಮ ಲ್ಯಾಪ್‌ಟಾಪ್ ಮೂಲಕ ಸಂಪರ್ಕಿಸಿ',
      proxyUrlLabel: 'USB ಲ್ಯಾಪ್‌ಟಾಪ್ URL',
      saveButton: 'ಉಳಿಸಿ',
      savedLabel: 'ಉಳಿಸಲಾಗಿದೆ',
      testButton: 'ಸಂಪರ್ಕ ಪರೀಕ್ಷಿಸಿ',
      testingLabel: 'ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...',
    },
    account: {
      title: 'ಖಾತೆ ವಿವರಗಳು',
      editButton: 'ಸಂಪಾದಿಸಿ',
      namePlaceholder: 'ನಿಮ್ಮ ಹೆಸರು',
      emailPlaceholder: 'your@email.com',
      phonePlaceholder: '+91 00000 00000',
      nameLabel: 'ಪೂರ್ಣ ಹೆಸರು',
      emailLabel: 'ಇಮೇಲ್',
      phoneLabel: 'ಫೋನ್',
    },
    appInfo: {
      title: 'localchat',
      upToDate: 'ಅಪ್ ಟು ಡೇಟ್',
      checkNow: 'ಈಗ ಪರಿಶೀಲಿಸಿ',
      checking: 'ಪರಿಶೀಲಿಸುತ್ತಿದ್ದೇನೆ...',
      fresh: 'ಎಲ್ಲವೂ ಚೆನ್ನಾಗಿದೆ!',
      lastChecked: 'ಕೊನೆಯದಾಗಿ ಇಂದು ಪರಿಶೀಲಿಸಲಾಗಿದೆ',
    },
    footer: 'ಮನಸ್ಸಿನ ಸಂಭಾಷಣೆಗಳಿಗಾಗಿ ರಚಿಸಲಾಗಿದೆ.',
  },

  nav: {
    chat: 'ಚಾಟ್',
    history: 'ಇತಿಹಾಸ',
    memory: 'ನೆನಪು',
  },

  errors: {
    generic: 'ಏನೋ ತಪ್ಪಾಯಿತು. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    generationFailed: 'ಪ್ರತಿಕ್ರಿಯೆ ಉತ್ಪಾದಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    generationCancelled: 'ಉತ್ಪಾದನೆ ನಿಲ್ಲಿಸಲಾಗಿದೆ.',
    memoryFailed: 'ನೆನಪು ಉಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    networkUnavailable: 'ಸಂಪರ್ಕ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    retry: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
    dismiss: 'ವಜಾ',
  },

  common: {
    loading: 'ಲೋಡ್ ಆಗುತ್ತಿದೆ...',
    cancel: 'ರದ್ದು',
    save: 'ಉಳಿಸಿ',
    done: 'ಮುಗಿದಿದೆ',
    back: 'ಹಿಂದೆ',
    close: 'ಮುಚ್ಚಿ',
    confirm: 'ದೃಢಪಡಿಸಿ',
    ok: 'ಸರಿ',
  },
};
