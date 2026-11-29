// English localization strings
export const en = {
  // App
  appName: 'localchat',
  appTagline: 'Simple • Connected • Attentive',

  // Onboarding / Setup
  onboarding: {
    greeting: 'ನಮಸ್ಕಾರ',
    subtitle: 'Your bilingual assistant',
    progressLabel: 'Ready',
    cloudBadge: 'English & ಕನ್ನಡ',
    cloudSubtext: 'Simple, calm conversations',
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
    readyLabel: 'Ready • ಕಾಯುತ್ತಿದೆ',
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
    streamingIndicator: 'Generating...',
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
    subtitleSecondary: 'Language, connection, and app preferences.',
    sectionPreferences: 'Preferences',
    language: {
      label: 'Language',
      current: 'English (EN)',
    },
    gemini: {
      title: 'USB Connection',
      subtitle: 'Connect through your laptop',
      proxyUrlLabel: 'USB Laptop URL',
      saveButton: 'Save',
      savedLabel: 'Saved',
      testButton: 'Test Connection',
      testingLabel: 'Checking...',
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
      title: 'localchat',
      upToDate: 'Up to date',
      checkNow: 'Check now',
      checking: 'Checking...',
      fresh: 'All fresh!',
      lastChecked: 'Last checked today',
    },
    footer: 'Crafted for mindful conversations everyday.',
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
    generationFailed: 'Could not generate a response. Please try again.',
    generationCancelled: 'Generation stopped.',
    memoryFailed: 'Could not save memory. Please try again.',
    networkUnavailable: 'Connection unavailable. Please try again.',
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

export type Strings = typeof en;
