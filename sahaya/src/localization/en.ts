// English localization strings
export const en = {
  // App
  appName: '[ai]sahaya',
  appTagline: 'Simple • Private • Attentive',

  // Onboarding / Setup
  onboarding: {
    greeting: 'ನಮಸ್ಕಾರ',
    subtitle: 'Setting up your assistant',
    progressLabel: 'Ready in a moment',
    privacyBadge: '100% On-Device Local Intelligence',
    privacySubtext: 'Private & Offline • Tailoring quiet thoughts for you',
    startButton: 'Start chatting',
    welcomeMessage: 'Welcome in...',
  },

  // Main Chat (idle)
  chat: {
    heroPrimary: 'Hi, what should I do today?',
    heroKannada: 'ಇವತ್ತು ಏನು ಮಾಡಬೇಕು?',
    listeningPrimary: "I'm listening...",
    listeningKannada: 'ನಾನು ಕೇಳುತ್ತಿದ್ದೇನೆ...',
    inputPlaceholder: 'Ask in Kannada or English...',
    listeningPlaceholder: 'Listening calmly...',
    privacyTag: '100% On-Device • Private & Local',
    onlineTag: 'ಸ್ಥಳೀಯ ಸಹಾಯಕ (On-device offline)',
    readyLabel: 'Ready • ಕಾಯುತ್ತಿದೆ',
    modelSelector: {
      title: 'Choose a model',
      active: 'Currently active',
      installed: 'Downloaded • Tap to use',
      notDownloaded: 'Not downloaded',
      downloading: 'Downloading',
      verifying: 'Checking model',
      switching: 'Loading model…',
      failed: 'Could not load this model',
    },
    chips: {
      morningWalk: 'Plan morning walk',
      newsDigest: 'Summary of news',
      coffeeTip: 'Filter coffee tip',
    },
  },

  // Active Chat
  activeChat: {
    stopGeneration: 'Stop',
    thinking: 'Thinking for you...',
    compressContext: 'Compress conversation',
    compressPrompt: 'Conversation is getting long. Compress to free context?',
    compressConfirm: 'Compress',
    compressCancel: 'Keep as is',
    onlineFallbackTitle: 'Search online for a better result?',
    onlineFallbackSubtitle: 'Get a live answer from the internet',
    keepLocal: 'Keep Local',
    searchOnline: 'Search Online',
    streamingIndicator: 'Generating...',
    addContext: 'Attach context note',
  },

  // Conversations
  conversations: {
    title: 'Conversations',
    empty: 'No conversations yet',
    emptySubtext: 'Start a new chat to get going',
    deleteTitle: 'Delete conversation?',
    deleteMessage: 'This will remove the chat history. Memories derived from this conversation are preserved.',
    deleteConfirm: 'Delete',
    deleteCancel: 'Cancel',
    newChat: 'New chat',
  },

  // Memory
  memory: {
    title: 'What I Remember',
    titleKannada: 'ನೆನಪುಗಳು',
    subtitle: 'Things your companion quietly keeps in mind, stored privately on your device.',
    addMemory: 'Add something to remember',
    keepMemory: 'Keep',
    forgetMemory: 'Forget',
    keepConfirm: 'Saved for your upcoming plans.',
    staleTitle: 'Gentle check-in',
    staleSubtext: 'Would you like to keep this in mind or quietly forget it?',
    noMemories: 'Nothing remembered yet',
    noMemoriesSubtext: 'Your companion will quietly note important things from conversations.',
    editMemory: 'Edit',
    deleteMemory: 'Delete memory',
    deleteTitle: 'Remove this memory?',
    deleteMessage: 'This will only remove the memory. The original conversation is preserved.',
    deleteConfirm: 'Remove',
    deleteCancel: 'Cancel',
    categories: {
      languageTone: 'Language & Tone',
      lifeAmbition: 'Life & Ambition',
      gentleCheckIn: 'Gentle check-in',
    },
  },

  // Settings
  settings: {
    title: 'Settings',
    subtitle: 'Simple Settings',
    subtitleSecondary: 'Calm, private, and tailored to your daily flow.',
    sectionPreferences: 'Preferences',
    language: {
      label: 'Language',
      current: 'English (EN)',
    },
    model: {
      title: 'On-Device AI Model',
      subtitle: 'Private, offline neural engine',
      switchButton: 'Switch',
      activeBadge: 'Active',
      localNote: 'All inference executes locally without cloud data transfers.',
    },
    account: {
      title: 'Account Details',
      editButton: 'Edit',
      namePlaceholder: 'Your Name',
      emailPlaceholder: 'your@email.com',
      phonePlaceholder: '+91 00000 00000',
      nameLabel: 'Full Name',
      emailLabel: 'Email',
      phoneLabel: 'Phone',
    },
    appInfo: {
      title: 'Kannada Assistant',
      upToDate: 'Up to date',
      checkNow: 'Check now',
      checking: 'Checking...',
      fresh: 'All fresh!',
      lastChecked: 'Last checked today',
    },
    footer: 'Crafted for mindful conversations everyday.',
  },

  // Model setup/management
  model: {
    title: 'AI Model',
    subtitle: 'On-device intelligence',
    notInstalled: 'No model installed',
    notInstalledSubtext: 'Download a model to start chatting locally',
    downloadButton: 'Download',
    downloadingLabel: 'Downloading',
    verifyingLabel: 'Verifying',
    installedLabel: 'Installed',
    activeLabel: 'Active',
    updateAvailable: 'Update available',
    updateButton: 'Update',
    activateButton: 'Activate',
    removeButton: 'Remove',
    cancelDownload: 'Cancel',
    retryButton: 'Retry',
    errorLabel: 'Error',
    storageRequired: 'Required storage',
    storageAvailable: 'Available',
    insufficientStorage: 'Not enough storage',
    downloadWarning: 'This will use mobile data. Continue on Wi-Fi recommended.',
    compatibilityWarning: 'This model may not be optimal for your device.',
  },

  // Navigation
  nav: {
    chat: 'Chat',
    history: 'History',
    memory: 'Memory',
  },

  // Errors
  errors: {
    generic: 'Something went wrong. Please try again.',
    modelDownloadFailed: 'Model download failed. Check your connection and try again.',
    modelIncompatible: 'This model is not compatible with your device.',
    modelInitFailed: 'Could not start the local model. Try restarting the app.',
    generationFailed: 'Could not generate a response. Please try again.',
    generationCancelled: 'Generation stopped.',
    storageFull: 'Not enough storage space. Free up space and try again.',
    memoryFailed: 'Could not save memory. Please try again.',
    onlineFailed: 'Online search failed. Check your connection.',
    networkUnavailable: 'No internet connection for this action.',
    retry: 'Try again',
    dismiss: 'Dismiss',
  },

  // Common
  common: {
    loading: 'Loading...',
    cancel: 'Cancel',
    save: 'Save',
    done: 'Done',
    back: 'Back',
    close: 'Close',
    confirm: 'Confirm',
    ok: 'OK',
  },
};

export type Strings = {
  appName: string;
  appTagline: string;
  onboarding: {
    greeting: string;
    subtitle: string;
    progressLabel: string;
    privacyBadge: string;
    privacySubtext: string;
    startButton: string;
    welcomeMessage: string;
  };
  chat: {
    heroPrimary: string;
    heroKannada: string;
    listeningPrimary: string;
    listeningKannada: string;
    inputPlaceholder: string;
    listeningPlaceholder: string;
    privacyTag: string;
    onlineTag: string;
    readyLabel: string;
    modelSelector: {
      title: string;
      active: string;
      installed: string;
      notDownloaded: string;
      downloading: string;
      verifying: string;
      switching: string;
      failed: string;
    };
    chips: { morningWalk: string; newsDigest: string; coffeeTip: string };
  };
  activeChat: {
    stopGeneration: string;
    thinking: string;
    compressContext: string;
    compressPrompt: string;
    compressConfirm: string;
    compressCancel: string;
    onlineFallbackTitle: string;
    onlineFallbackSubtitle: string;
    keepLocal: string;
    searchOnline: string;
    streamingIndicator: string;
    addContext: string;
  };
  conversations: {
    title: string;
    empty: string;
    emptySubtext: string;
    deleteTitle: string;
    deleteMessage: string;
    deleteConfirm: string;
    deleteCancel: string;
    newChat: string;
  };
  memory: {
    title: string;
    titleKannada: string;
    subtitle: string;
    addMemory: string;
    keepMemory: string;
    forgetMemory: string;
    keepConfirm: string;
    staleTitle: string;
    staleSubtext: string;
    noMemories: string;
    noMemoriesSubtext: string;
    editMemory: string;
    deleteMemory: string;
    deleteTitle: string;
    deleteMessage: string;
    deleteConfirm: string;
    deleteCancel: string;
    categories: { languageTone: string; lifeAmbition: string; gentleCheckIn: string };
  };
  settings: {
    title: string;
    subtitle: string;
    subtitleSecondary: string;
    sectionPreferences: string;
    language: { label: string; current: string };
    model: { title: string; subtitle: string; switchButton: string; activeBadge: string; localNote: string };
    account: { title: string; editButton: string; namePlaceholder: string; emailPlaceholder: string; phonePlaceholder: string; nameLabel: string; emailLabel: string; phoneLabel: string };
    appInfo: { title: string; upToDate: string; checkNow: string; checking: string; fresh: string; lastChecked: string };
    footer: string;
  };
  model: {
    title: string;
    subtitle: string;
    notInstalled: string;
    notInstalledSubtext: string;
    downloadButton: string;
    downloadingLabel: string;
    verifyingLabel: string;
    installedLabel: string;
    activeLabel: string;
    updateAvailable: string;
    updateButton: string;
    activateButton: string;
    removeButton: string;
    cancelDownload: string;
    retryButton: string;
    errorLabel: string;
    storageRequired: string;
    storageAvailable: string;
    insufficientStorage: string;
    downloadWarning: string;
    compatibilityWarning: string;
  };
  nav: { chat: string; history: string; memory: string };
  errors: {
    generic: string;
    modelDownloadFailed: string;
    modelIncompatible: string;
    modelInitFailed: string;
    generationFailed: string;
    generationCancelled: string;
    storageFull: string;
    memoryFailed: string;
    onlineFailed: string;
    networkUnavailable: string;
    retry: string;
    dismiss: string;
  };
  common: { loading: string; cancel: string; save: string; done: string; back: string; close: string; confirm: string; ok: string };
};
