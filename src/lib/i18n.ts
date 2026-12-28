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
    slots: {
      morning: { label: "Matin", sublabel: "Au réveil" },
      midday: { label: "Midi", sublabel: "Au déjeuner" },
      evening: { label: "Soir", sublabel: "Au dîner" },
      bedtime: { label: "Coucher", sublabel: "Avant de dormir" },
    },
  },
  tw: {
    langLabel: "Twi",
    speechLang: "en-GH",
    guideTitle: "Wo Da Biara Aduro Akwankyerɛ",
    guideSubtitle: "Hwɛ mfonini ne aduane nsɛnkyerɛnne no. Mia Tie so na wobɛte.",
    listen: "Tie No",
    stop: "Gyae",
    print: "Print Krataa",
    alarms: "Bere Nkae",
    scanQrTitle: "Scan na tie wɔ phone foforɔ so",
    scanQrSub: "Account nhia. Yɛnsie wo nsɛm.",
    copyLink: "Copy link no",
    linkCopied: "Yɛafa link no",
    stopHeading: "GYAE: Mfa Eyinom Mmɔ Mu",
    stopSub: "Kyerɛ aduroyɛfoɔ (pharmacist) krataa kɔkɔɔ yi ansa na woanom.",
    take: "Fa",
    withFood: "Bɔ aduane ho",
    emptyStomach: "Ansa na woadidi",
    withWater: "Bɔ nsuo ho",
    askFirst: "Bisa aduroyɛfoɔ",
    spacingBadge: "Twɛn dɔnhwere 4 (calcium/iron)",
    markTaken: "Manom Nnɛ",
    takenToday: "Woanom Nnɛ",
    askPharmacist: "Nsɛm a Wobɛbisa Aduroyɛfoɔ",
    backToChecker: "San Kɔ Hwɛbea",
    slots: {
      morning: { label: "Anɔpa", sublabel: "Sɛ wosɔre a" },
      midday: { label: "Awia", sublabel: "Awia aduane bere" },
      evening: { label: "Anwummere", sublabel: "Anwummere aduane" },
      bedtime: { label: "Anadwo (Da)", sublabel: "Ansa na woadi da" },
    },
  },
};
