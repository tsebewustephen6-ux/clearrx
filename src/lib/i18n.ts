import { ScheduleLang, TimeSlot } from "./types";

export interface ScheduleCopy {
  langLabel: string;
  speechLang: string;
  guideTitle: string;
  guideSubtitle: string;
  listen: string;
  stop: string;
  print: string;
  alarms: string;
  scanQrTitle: string;
  scanQrSub: string;
  copyLink: string;
  linkCopied: string;
  stopHeading: string;
  stopSub: string;
  take: string;
  withFood: string;
  emptyStomach: string;
  withWater: string;
  askFirst: string;
  spacingBadge: string;
  markTaken: string;
  takenToday: string;
  askPharmacist: string;
  backToChecker: string;
  itemSingular: string;
  itemPlural: string;
  qrHandoffTitle: string;
  qrHandoffMeta: string;
  expandLabel: string;
  hideLabel: string;
  slots: Record<TimeSlot, { label: string; sublabel: string }>;
}

export const SCHEDULE_I18N: Record<ScheduleLang, ScheduleCopy> = {
  en: {
    langLabel: "English",
    speechLang: "en-US",
    guideTitle: "Your Daily Pill Guide",
    guideSubtitle: "Match the picture, meal icon, and time of day. Tap Listen to hear it read out loud.",
    listen: "Listen Aloud",
    stop: "Stop Audio",
    print: "Print Card",
    alarms: "Phone Alarms",
    scanQrTitle: "Scan to open & hear on any phone",
    scanQrSub: "No login. No data saved on servers.",
    copyLink: "Copy handoff link",
    linkCopied: "Link copied",
    stopHeading: "STOP: Do Not Mix These",
    stopSub: "Show this red box to your pharmacist before taking both.",
    take: "Take",
    withFood: "With food",
    emptyStomach: "Empty stomach",
    withWater: "With water",
    askFirst: "Ask pharmacist first",
    spacingBadge: "4 hr gap from calcium/iron",
    markTaken: "Mark Taken",
    takenToday: "Taken Today",
    askPharmacist: "Ask Your Pharmacist",
    backToChecker: "Back to Safety Checker",
    itemSingular: "item",
    itemPlural: "items",
    qrHandoffTitle: "QR Phone Handoff &",
    qrHandoffMeta: "Scan on any phone",
    expandLabel: "Expand",
    hideLabel: "Hide",
    slots: {
      morning: { label: "Morning", sublabel: "When you wake up" },
      midday: { label: "Midday", sublabel: "Around lunch" },
      evening: { label: "Evening", sublabel: "With dinner" },
      bedtime: { label: "Bedtime", sublabel: "Before sleep" },
    },
  },
  es: {
    langLabel: "Español",
    speechLang: "es-ES",
    guideTitle: "Su Guía Diaria de Medicinas",
    guideSubtitle: "Siga los dibujos, el ícono de comida y la hora del día. Toque Escuchar para oírlo.",
    listen: "Escuchar en Voz Alta",
    stop: "Detener Audio",
    print: "Imprimir Tarjeta",
    alarms: "Alarmas",
    scanQrTitle: "Escanee para abrir y escuchar en otro teléfono",
    scanQrSub: "Sin cuenta. Sin datos guardados.",
    copyLink: "Copiar enlace",
    linkCopied: "Enlace copiado",
    stopHeading: "ALTO: No Mezcle Estos",
    stopSub: "Muestre este cuadro rojo a su farmacéutico antes de tomar ambos.",
    take: "Tomar",
    withFood: "Con comida",
    emptyStomach: "En ayunas",
    withWater: "Con agua",
    askFirst: "Pregunte al farmacéutico",
    spacingBadge: "Esperar 4 h con calcio/hierro",
    markTaken: "Marcar Tomada",
    takenToday: "Tomada Hoy",
    askPharmacist: "Preguntas para su Farmacéutico",
    backToChecker: "Volver al Verificador",
    itemSingular: "medicina",
    itemPlural: "medicinas",
    qrHandoffTitle: "Código QR y",
    qrHandoffMeta: "Escanear en teléfono",
    expandLabel: "Ver",
    hideLabel: "Ocultar",
    slots: {
      morning: { label: "Mañana", sublabel: "Al despertar" },
      midday: { label: "Mediodía", sublabel: "Con el almuerzo" },
      evening: { label: "Tarde / Noche", sublabel: "Con la cena" },
      bedtime: { label: "Antes de Dormir", sublabel: "Al acostarse" },
    },
  },
  fr: {
    langLabel: "Français",
    speechLang: "fr-FR",
    guideTitle: "Votre Guide Quotidien",
    guideSubtitle: "Suivez les images, le repas et le moment de la journée. Touchez Écouter pour entendre.",
    listen: "Écouter à Voix Haute",
    stop: "Arrêter l'Audio",
    print: "Imprimer la Fiche",
    alarms: "Alarmes",
    scanQrTitle: "Scannez pour ouvrir et écouter sur un téléphone",
    scanQrSub: "Sans compte. Aucune donnée stockée.",
    copyLink: "Copier le lien",
    linkCopied: "Lien copié",
    stopHeading: "STOP : Ne Pas Mélanger",
    stopSub: "Montrez cet encadré rouge à votre pharmacien avant de prendre les deux.",
    take: "Prendre",
    withFood: "Avec repas",
    emptyStomach: "À jeun",
    withWater: "Avec de l'eau",
    askFirst: "Demander au pharmacien",
    spacingBadge: "Espacer de 4 h (calcium/fer)",
    markTaken: "Marquer Pris",
    takenToday: "Pris Aujourd'hui",
    askPharmacist: "Questions au Pharmacien",
    backToChecker: "Retour au Vérificateur",
    itemSingular: "prise",
    itemPlural: "prises",
    qrHandoffTitle: "Transfert QR et",
    qrHandoffMeta: "Scanner sur téléphone",
    expandLabel: "Ouvrir",
    hideLabel: "Masquer",
    slots: {
      morning: { label: "Matin", sublabel: "Au réveil" },
      midday: { label: "Midi", sublabel: "Au déjeuner" },
      evening: { label: "Soir", sublabel: "Au dîner" },
      bedtime: { label: "Coucher", sublabel: "Avant de dormir" },
    },
  },
  hi: {
    langLabel: "हिन्दी",
    speechLang: "hi-IN",
    guideTitle: "आपकी दैनिक दवा मार्गदर्शिका",
    guideSubtitle: "चित्र, भोजन का चिह्न और दिन का समय देखें। सुनने के लिए सुनें दबाएँ।",
    listen: "बोलकर सुनें",
    stop: "ऑडियो रोकें",
    print: "कार्ड प्रिंट करें",
    alarms: "फ़ोन अलार्म",
    scanQrTitle: "किसी भी फ़ोन पर खोलने और सुनने के लिए स्कैन करें",
    scanQrSub: "लॉगिन नहीं। सर्वर पर कोई डेटा सेव नहीं।",
    copyLink: "लिंक कॉपी करें",
    linkCopied: "लिंक कॉपी हुआ",
    stopHeading: "रुकें: इन्हें एक साथ न लें",
    stopSub: "दोनों लेने से पहले यह लाल बॉक्स अपने फार्मासिस्ट को दिखाएँ।",
    take: "लें",
    withFood: "भोजन के साथ",
    emptyStomach: "खाली पेट",
    withWater: "पानी के साथ",
    askFirst: "पहले फार्मासिस्ट से पूछें",
    spacingBadge: "कैल्शियम/आयरन से 4 घंटे का अंतर",
    markTaken: "ली गई चिह्नित करें",
    takenToday: "आज ली गई",
    askPharmacist: "फार्मासिस्ट से पूछने के प्रश्न",
    backToChecker: "सुरक्षा जाँच पर लौटें",
    itemSingular: "दवा",
    itemPlural: "दवाएँ",
    qrHandoffTitle: "QR फ़ोन कार्ड और",
    qrHandoffMeta: "किसी भी फ़ोन पर स्कैन करें",
    expandLabel: "खोलें",
    hideLabel: "छुपाएँ",
    slots: {
      morning: { label: "सुबह", sublabel: "जागने के बाद" },
      midday: { label: "दोपहर", sublabel: "दोपहर के भोजन के समय" },
      evening: { label: "शाम", sublabel: "रात के खाने के साथ" },
      bedtime: { label: "सोने से पहले", sublabel: "नींद से ठीक पहले" },
    },
  },
};
