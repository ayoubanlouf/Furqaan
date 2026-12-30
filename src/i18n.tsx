import React, { createContext, useContext, useEffect, useState } from "react";

export type AppLanguage = "en" | "ar" | "fr";

export const LANGUAGE_OPTIONS: {
  id: AppLanguage;
  label: string;
  nativeName: string;
  dir: "ltr" | "rtl";
}[] = [
  { id: "en", label: "English", nativeName: "English", dir: "ltr" },
  { id: "ar", label: "Arabic", nativeName: "العربية", dir: "rtl" },
  { id: "fr", label: "French", nativeName: "Français", dir: "ltr" },
];

const LANG_STORAGE_KEY = "furqaan_language_v1";

export function loadSavedLanguage(): AppLanguage {
  try {
    const raw = localStorage.getItem(LANG_STORAGE_KEY);
    if (raw === "ar" || raw === "fr" || raw === "en") return raw;
  } catch {
    // ignore
  }
  return "en";
}

const TRANSLATIONS = {
  en: {
    // TopBar
    home: "Home",
    searchPlaceholder: "What surah or reciter do you want to play?",
    filterSurahs: "Filter surahs...",
    noMatchesFor: "No matching surahs for",
    settings: "Settings",
    togglePanel: "Toggle Now Playing & Queue",
    offlineMode: "Offline Mode",
    online: "Online",
    goBack: "Go back",
    goForward: "Go forward",
    minimize: "Minimize",
    maximize: "Maximize",
    restore: "Restore",
    close: "Close",

    // Sidebar
    yourLibrary: "Your Library",
    navLibrary: "Library",
    create: "Create",
    all: "All",
    playlists: "Playlists",
    reciters: "Reciters",
    surahs: "Surahs",
    likedSurahs: "Liked Surahs",
    offlineLibrary: "Offline Library",
    navDownloads: "Downloads",
    downloaded: "downloaded",
    playlist: "Playlist",
    reciter: "Reciter",
    pinned: "Pinned",

    // Home
    full114: "Full 114 Surahs",
    featuredReciters: "Featured Reciters",
    allReciters: "All Reciters",
    showAll: "Show all",
    showLess: "Show less",
    recentlyPlayed: "Recently Played",
    quickPicks: "Quick Picks",
    moshafs: "Moshafs",
    moshaf: "Moshaf",

    // PlayerBar & NowPlaying
    nothingPlaying: "Nothing playing yet",
    nothingPlayingHint:
      "Pick any reciter or surah to see cover art, recitation details, and queue.",
    selectToListen: "Select a reciter and surah to begin listening",
    nowPlaying: "Now Playing",
    queue: "Queue",
    clearQueue: "Clear",
    upNext: "Up Next",
    addToPlaylist: "Add to playlist",
    playbackSpeed: "Playback speed",
    mute: "Mute",
    unmute: "Unmute",
    shuffle: "Shuffle",
    repeat: "Repeat",
    play: "Play",
    pause: "Pause",
    resume: "Resume",
    playAll: "Play All",
    previous: "Previous",
    next: "Next",

    // Settings
    appearance: "Appearance",
    system: "System",
    storage: "Storage",
    updatesInfo: "Updates & Info",
    language: "Language",
    surfaceMode: "Surface Mode",
    accentColor: "Accent Color",
    launchOnStartup: "Launch Furqaan on Windows startup",
    launchOnStartupDesc: "Automatically start in the background when you sign in.",
    minimizeToTray: "Minimize to system tray on close",
    minimizeToTrayDesc: "Keep audio playing in the tray instead of exiting.",
    discordRpc: "Discord Rich Presence",
    discordRpcDesc: "Show the surah and reciter you are listening to on Discord.",
    offlineModeSetting: "Offline Mode",
    offlineModeDesc: "Only play downloaded surahs from your local library.",
    checkForUpdates: "Check for Updates",
    checkingUpdates: "Checking...",
    openDownloads: "Manage Downloads",
    keyboardShortcuts: "Keyboard Shortcuts",

    // Views & Actions
    downloadAll: "Download All",
    download: "Download",
    removeDownload: "Remove Download",
    favorite: "Favorite",
    unfavorite: "Unfavorite",
    noResults: "No matching surahs or reciters found.",
    didYouMean: "Closest matches",
    searchHint: "Search by surah name, number, or reciter",
    createPlaylist: "Create Playlist",
    deletePlaylist: "Delete Playlist",
    pinToTop: "Pin to Top",
    unpin: "Unpin",
    addToQueue: "Add to Queue",
    playNext: "Play Next",
    playNow: "Play Now",
    playing: "Playing",
    newPlaylist: "New Playlist",
    name: "Name",
    descriptionOptional: "Description (optional)",
    cancel: "Cancel",
    createBtn: "Create",
    offlineDownloads: "Offline Downloads",
    surahsStored: "Surahs stored",
    cancelActive: "Cancel Active",
    noPlaylistsYet: "No playlists yet. Click \"New Playlist\" to create one.",
    playlistEmpty: "This playlist is empty.",
    playlistEmptyHint: "Open any reciter and click the + button next to a surah to add it here.",
    playlistOffline: "Playlist Offline",
    downloadPlaylist: "Download Playlist",
    allOffline: "All Offline",
    surahsAvailable: "Surahs available",
    offlineCount: "downloaded offline",
    saveToLiked: "Save to Liked Surahs",
    removeFromLiked: "Remove from Liked Surahs",
    all114Surahs: "All 114 Surahs",
    closestReciters: "Closest Reciters",
    closestSurahs: "Closest Surahs",
    popularSurahs: "Popular Surahs",
    aboutReciter: "About the Reciter",
    surahSingular: "Surah",
    surface_obscure: "Obscure",
    surface_obscureDesc: "OLED pitch-black",
    surface_dark: "Dark",
    surface_darkDesc: "Soft charcoal",
    surface_light: "Light",
    surface_lightDesc: "Soft matte stone",
    accent_emerald: "Emerald",
    accent_gold: "Gold",
    accent_crimson: "Crimson",
    accent_sapphire: "Sapphire",
    accent_violet: "Violet",
    accent_rose: "Rose",
    following: "Following",
    follow: "Follow",
    nextInQueue: "Next in Queue",
    openQueue: "Open queue",
    syncedAyahs: "Synced Ayahs & Translation",
    syncedAyahsDesc: "Verse-by-verse Arabic text, translations, and word sync are planned for V2.",
    off: "Off",
    on: "On",
    offlineSurahsCount: "Offline Surahs",
    autoUpdateHint: "Automatic update checks run on startup",
    shortcutPlayPause: "Play / Pause",
    shortcutSearch: "Search",
    shortcutSeek: "Seek ±10s",
    shortcutMute: "Mute",
    autoCheckUpdates: "Check for updates on startup",
    autoCheckUpdatesDesc: "Checks a tiny manifest file on launch without downloading installers.",
    autoInstallUpdates: "Download & install updates automatically",
    autoInstallUpdatesDesc: "Automatically download and install new versions (~38 MB) in the background.",
  },
  ar: {
    // TopBar
    home: "الرئيسية",
    searchPlaceholder: "ما السورة أو القارئ الذي تود الاستماع إليه؟",
    filterSurahs: "تصفية السور...",
    noMatchesFor: "لا توجد سور مطابقة لـ",
    settings: "الإعدادات",
    togglePanel: "إظهار أو إخفاء قائمة التشغيل",
    offlineMode: "وضع عدم الاتصال",
    online: "متصل",
    goBack: "رجوع",
    goForward: "تقدم",
    minimize: "تصغير",
    maximize: "تكبير",
    restore: "استعادة",
    close: "إغلاق",

    // Sidebar
    yourLibrary: "مكتبتك",
    navLibrary: "المكتبة",
    create: "إنشاء",
    all: "الكل",
    playlists: "قوائم التشغيل",
    reciters: "القراء",
    surahs: "السور",
    likedSurahs: "السور المفضلة",
    offlineLibrary: "التنزيلات",
    navDownloads: "التنزيلات",
    downloaded: "محمّلة",
    playlist: "قائمة تشغيل",
    reciter: "قارئ",
    pinned: "مثبّت",

    // Home
    full114: "المصحف كاملًا (١١٤ سورة)",
    featuredReciters: "قرّاء مختارون",
    allReciters: "جميع القرّاء",
    showAll: "عرض الكل",
    showLess: "عرض أقل",
    recentlyPlayed: "استُمِع إليها مؤخرًا",
    quickPicks: "اختيارات سريعة",
    moshafs: "مصاحف",
    moshaf: "مصحف",

    // PlayerBar & NowPlaying
    nothingPlaying: "لا يوجد تشغيل حاليًا",
    nothingPlayingHint:
      "اختر أي قارئ أو سورة لعرض التفاصيل وقائمة الانتظار.",
    selectToListen: "اختر قارئًا وسورة لبدء الاستماع",
    nowPlaying: "قيد التشغيل",
    queue: "قائمة الانتظار",
    clearQueue: "مسح",
    upNext: "التالي",
    addToPlaylist: "إضافة إلى قائمة تشغيل",
    playbackSpeed: "سرعة التلاوة",
    mute: "كتم الصوت",
    unmute: "إلغاء الكتم",
    shuffle: "تشغيل عشوائي",
    repeat: "تكرار",
    play: "تشغيل",
    pause: "إيقاف مؤقت",
    resume: "استئناف",
    playAll: "تشغيل الكل",
    previous: "السابق",
    next: "التالي",

    // Settings
    appearance: "المظهر",
    system: "النظام",
    storage: "التخزين",
    updatesInfo: "التحديثات والمعلومات",
    language: "اللغة",
    surfaceMode: "نمط الواجهة",
    accentColor: "لون التمييز",
    launchOnStartup: "تشغيل فرقان عند بدء ويندوز",
    launchOnStartupDesc: "يبدأ تلقائيًا عند تسجيل الدخول.",
    minimizeToTray: "التصغير إلى شريط المهام عند الإغلاق",
    minimizeToTrayDesc: "إبقاء التلاوة مستمرة في الخلفية بدل إغلاق التطبيق.",
    discordRpc: "حالة ديسكورد (Rich Presence)",
    discordRpcDesc: "عرض السورة والقارئ على ملفك الشخصي في ديسكورد.",
    offlineModeSetting: "وضع عدم الاتصال",
    offlineModeDesc: "تشغيل السور المحمّلة محليًا فقط.",
    checkForUpdates: "التحقق من التحديثات",
    checkingUpdates: "جارٍ التحقق...",
    openDownloads: "إدارة التنزيلات",
    keyboardShortcuts: "اختصارات لوحة المفاتيح",

    // Views & Actions
    downloadAll: "تنزيل الكل",
    download: "تنزيل",
    removeDownload: "حذف التنزيل",
    favorite: "إضافة للمفضلة",
    unfavorite: "إزالة من المفضلة",
    noResults: "لم يتم العثور على سور أو قرّاء مطابقين.",
    didYouMean: "أقرب النتائج",
    searchHint: "ابحث باسم السورة أو رقمها أو اسم القارئ",
    createPlaylist: "إنشاء قائمة تشغيل",
    deletePlaylist: "حذف القائمة",
    pinToTop: "تثبيت في الأعلى",
    unpin: "إلغاء التثبيت",
    addToQueue: "إضافة إلى قائمة الانتظار",
    playNext: "تشغيل تاليًا",
    playNow: "تشغيل الآن",
    playing: "قيد التشغيل",
    newPlaylist: "قائمة تشغيل جديدة",
    name: "الاسم",
    descriptionOptional: "الوصف (اختياري)",
    cancel: "إلغاء",
    createBtn: "إنشاء",
    offlineDownloads: "التنزيلات المحلية",
    surahsStored: "سورة محفوظة",
    cancelActive: "إلغاء التنزيلات الجارية",
    noPlaylistsYet: "لا توجد قوائم تشغيل بعد. اضغط «قائمة تشغيل جديدة» للبدء.",
    playlistEmpty: "قائمة التشغيل هذه فارغة.",
    playlistEmptyHint: "افتح أي قارئ واضغط على زر + بجانب أي سورة لإضافتها هنا.",
    playlistOffline: "القائمة محفوظة محليًا",
    downloadPlaylist: "تنزيل القائمة",
    allOffline: "الكل محفوظ",
    surahsAvailable: "سورة متاحة",
    offlineCount: "محفوظة محليًا",
    saveToLiked: "حفظ في السور المفضلة",
    surahSingular: "سورة",
    surface_obscure: "داكن جدًا",
    surface_obscureDesc: "أسود OLED عميق",
    surface_dark: "داكن",
    surface_darkDesc: "فحمي ناعم",
    surface_light: "فاتح",
    surface_lightDesc: "حجري هادئ",
    accent_emerald: "زمردي",
    accent_gold: "ذهبي",
    accent_crimson: "قرمزي",
    accent_sapphire: "ياقوتي",
    accent_violet: "بنفسجي",
    accent_rose: "وردي",
    removeFromLiked: "إزالة من المفضلة",
    all114Surahs: "جميع السور (١١٤)",
    closestReciters: "أقرب القرّاء المطابقين",
    closestSurahs: "أقرب السور المطابقة",
    popularSurahs: "سور مختارة",
    aboutReciter: "عن القارئ",
    following: "متابَع",
    follow: "متابعة",
    nextInQueue: "التالي في القائمة",
    openQueue: "فتح القائمة",
    syncedAyahs: "الآيات المتزامنة والترجمة",
    syncedAyahsDesc: "عرض الآيات مع الترجمة والتزامن الصوتي قادم في الإصدار الثاني.",
    off: "معطّل",
    on: "مفعّل",
    offlineSurahsCount: "سورة محفوظة محليًا",
    autoUpdateHint: "يتم التحقق من التحديثات تلقائيًا عند التشغيل",
    shortcutPlayPause: "تشغيل / إيقاف مؤقت",
    shortcutSearch: "بحث",
    shortcutSeek: "تقديم / ترجيع ١٠ ثوانٍ",
    shortcutMute: "كتم الصوت",
    autoCheckUpdates: "التحقق من التحديثات عند التشغيل",
    autoCheckUpdatesDesc: "يفحص ملفًا صغيرًا جدًا عند التشغيل دون تنزيل التحديث تلقائيًا.",
    autoInstallUpdates: "تنزيل التحديثات وتثبيتها تلقائيًا",
    autoInstallUpdatesDesc: "تنزيل الإصدارات الجديدة وتثبيتها تلقائيًا في الخلفية (~38 ميجابايت).",
  },
  fr: {
    // TopBar
    home: "Accueil",
    searchPlaceholder: "Quelle sourate ou quel réciteur écouter ?",
    filterSurahs: "Filtrer les sourates...",
    noMatchesFor: "Aucune sourate trouvée pour",
    settings: "Paramètres",
    togglePanel: "Afficher/masquer le panneau de lecture",
    offlineMode: "Hors ligne",
    online: "En ligne",
    goBack: "Retour",
    goForward: "Avancer",
    minimize: "Réduire",
    maximize: "Agrandir",
    restore: "Restaurer",
    close: "Fermer",

    // Sidebar
    yourLibrary: "Bibliothèque",
    navLibrary: "Biblio",
    create: "Créer",
    all: "Tout",
    playlists: "Playlists",
    reciters: "Réciteurs",
    surahs: "Sourates",
    likedSurahs: "Sourates aimées",
    offlineLibrary: "Hors ligne",
    navDownloads: "Téléch.",
    downloaded: "téléchargées",
    playlist: "Playlist",
    reciter: "Réciteur",
    pinned: "Épinglé",

    // Home
    full114: "Coran complet (114 sourates)",
    featuredReciters: "Réciteurs à la une",
    allReciters: "Tous les réciteurs",
    showAll: "Tout afficher",
    showLess: "Réduire",
    recentlyPlayed: "Écoutés récemment",
    quickPicks: "Accès rapide",
    moshafs: "Récitations",
    moshaf: "Récitation",

    // PlayerBar & NowPlaying
    nothingPlaying: "Aucune lecture en cours",
    nothingPlayingHint:
      "Choisissez un réciteur ou une sourate pour voir les détails et la file d'attente.",
    selectToListen: "Sélectionnez un réciteur et une sourate",
    nowPlaying: "Lecture en cours",
    queue: "File d'attente",
    clearQueue: "Vider",
    upNext: "À suivre",
    addToPlaylist: "Ajouter à une playlist",
    playbackSpeed: "Vitesse de lecture",
    mute: "Couper le son",
    unmute: "Réactiver le son",
    shuffle: "Aléatoire",
    repeat: "Répéter",
    play: "Lire",
    pause: "Pause",
    resume: "Reprendre",
    playAll: "Tout lire",
    previous: "Précédent",
    next: "Suivant",

    // Settings
    appearance: "Apparence",
    system: "Système",
    storage: "Stockage",
    updatesInfo: "Mises à jour & Infos",
    language: "Langue",
    surfaceMode: "Thème de surface",
    accentColor: "Couleur d'accentuation",
    launchOnStartup: "Lancer Furqaan au démarrage de Windows",
    launchOnStartupDesc: "Démarre automatiquement à l'ouverture de session.",
    minimizeToTray: "Réduire dans la zone de notification",
    minimizeToTrayDesc: "Poursuivre la lecture en arrière-plan à la fermeture.",
    discordRpc: "Discord Rich Presence",
    discordRpcDesc: "Afficher la sourate et le réciteur en cours sur Discord.",
    offlineModeSetting: "Mode hors ligne",
    offlineModeDesc: "Lire uniquement les sourates téléchargées localement.",
    checkForUpdates: "Vérifier les mises à jour",
    checkingUpdates: "Vérification...",
    openDownloads: "Gérer les téléchargements",
    keyboardShortcuts: "Raccourcis clavier",

    // Views & Actions
    downloadAll: "Tout télécharger",
    download: "Télécharger",
    removeDownload: "Supprimer",
    favorite: "Favori",
    unfavorite: "Retirer des favoris",
    noResults: "Aucune sourate ou réciteur trouvé.",
    didYouMean: "Résultats les plus proches",
    searchHint: "Rechercher par sourate, numéro ou réciteur",
    createPlaylist: "Créer une playlist",
    deletePlaylist: "Supprimer la playlist",
    pinToTop: "Épingler en haut",
    unpin: "Désépingler",
    addToQueue: "Ajouter à la file",
    playNext: "Lire ensuite",
    playNow: "Lire maintenant",
    playing: "En cours",
    newPlaylist: "Nouvelle playlist",
    name: "Nom",
    descriptionOptional: "Description (facultatif)",
    cancel: "Annuler",
    createBtn: "Créer",
    offlineDownloads: "Téléchargements",
    surahsStored: "sourates enregistrées",
    cancelActive: "Annuler en cours",
    noPlaylistsYet: "Aucune playlist. Cliquez sur « Nouvelle playlist » pour commencer.",
    playlistEmpty: "Cette playlist est vide.",
    playlistEmptyHint: "Ouvrez un réciteur et cliquez sur + à côté d'une sourate pour l'ajouter.",
    surahSingular: "Sourate",
    surface_obscure: "Obscur",
    surface_obscureDesc: "Noir profond OLED",
    surface_dark: "Sombre",
    surface_darkDesc: "Charbon doux",
    surface_light: "Clair",
    surface_lightDesc: "Pierre mate douce",
    accent_emerald: "Émeraude",
    accent_gold: "Or",
    accent_crimson: "Cramoisi",
    accent_sapphire: "Saphir",
    accent_violet: "Violet",
    accent_rose: "Rose",
    playlistOffline: "Playlist hors ligne",
    downloadPlaylist: "Télécharger la playlist",
    allOffline: "Tout hors ligne",
    surahsAvailable: "sourates disponibles",
    offlineCount: "téléchargées",
    saveToLiked: "Ajouter aux sourates aimées",
    removeFromLiked: "Retirer des sourates aimées",
    all114Surahs: "Les 114 sourates",
    closestReciters: "Réciteurs les plus proches",
    closestSurahs: "Sourates les plus proches",
    popularSurahs: "Sourates populaires",
    aboutReciter: "À propos du réciteur",
    following: "Suivi",
    follow: "Suivre",
    nextInQueue: "À suivre",
    openQueue: "Ouvrir la file",
    syncedAyahs: "Versets synchronisés & traduction",
    syncedAyahsDesc: "Le texte arabe verset par verset et les traductions sont prévus pour la V2.",
    off: "Désactivé",
    on: "Activé",
    offlineSurahsCount: "sourates hors ligne",
    autoUpdateHint: "Recherche automatique des mises à jour au démarrage",
    shortcutPlayPause: "Lecture / Pause",
    shortcutSearch: "Rechercher",
    shortcutSeek: "Avancer / Reculer 10s",
    shortcutMute: "Muet",
    autoCheckUpdates: "Vérifier les mises à jour au démarrage",
    autoCheckUpdatesDesc: "Vérifie uniquement le manifeste au lancement sans télécharger l'installateur.",
    autoInstallUpdates: "Télécharger et installer automatiquement",
    autoInstallUpdatesDesc: "Télécharge et installe les nouvelles versions (~38 Mo) en arrière-plan.",
  },
} as const;

export type TranslationKey = keyof typeof TRANSLATIONS.en;

interface I18nContextValue {
  lang: AppLanguage;
  dir: "ltr" | "rtl";
  setLang: (lang: AppLanguage) => void;
  t: (key: TranslationKey) => string;
}

const I18nContext = createContext<I18nContextValue>({
  lang: "en",
  dir: "ltr",
  setLang: () => {},
  t: (key) => TRANSLATIONS.en[key],
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [lang, setLangState] = useState<AppLanguage>(loadSavedLanguage);
  const dir = lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [dir, lang]);

  const setLang = (next: AppLanguage) => {
    setLangState(next);
  };

  const t = (key: TranslationKey): string => {
    return TRANSLATIONS[lang][key] ?? TRANSLATIONS.en[key];
  };

  return (
    <I18nContext.Provider value={{ lang, dir, setLang, t }}>
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n() {
  return useContext(I18nContext);
}
