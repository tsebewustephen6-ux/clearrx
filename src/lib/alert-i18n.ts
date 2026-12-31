import { SafetyAlert, ScheduleLang } from "./types";

interface LocalizedAlertText {
  title: string;
  plainExplanation: string;
  actionStep: string;
}

const RULE_TRANSLATIONS: Record<
  string,
  Partial<Record<Exclude<ScheduleLang, "en">, LocalizedAlertText>>
> = {
  // --- Pregnancy & Pediatric Rules (Track 04) ---
  "preg-nsaid-warning": {
    es: {
      title: "Aviso de embarazo: Evite analgésicos AINE",
      plainExplanation:
        "Usar Ibuprofeno o Naproxeno en el embarazo (en especial después de las 20 semanas) puede dañar los riñones del bebé y reducir el líquido amniótico.",
      actionStep:
        "Deténgase y pregunte a su obstetra, partera o farmacéutico por opciones seguras (como Acetaminofén si lo aconsejan).",
    },
    fr: {
      title: "Alerte grossesse : Évitez les AINS",
      plainExplanation:
        "L'ibuprofène ou le naproxène pendant la grossesse (surtout après 20 semaines) peut nuire aux reins du bébé et réduire le liquide amniotique.",
      actionStep:
        "Arrêtez et demandez à votre médecin, sage-femme ou pharmacien une option plus sûre.",
    },
    hi: {
      title: "गर्भावस्था चेतावनी: NSAID दर्द निवारक न लें",
      plainExplanation:
        "गर्भावस्था में (खासकर 20 सप्ताह के बाद) इबुप्रोफेन या नेप्रोक्सेन लेने से शिशु के गुर्दों को नुकसान और एमनियोटिक द्रव कम हो सकता है।",
      actionStep:
        "रुकें और सुरक्षित विकल्प के लिए अपने डॉक्टर, दाई या फार्मासिस्ट से पूछें।",
    },
  },
  "preg-warfarin-teratogenic": {
    es: {
      title: "Aviso de embarazo: Alto riesgo fetal con Warfarina",
      plainExplanation:
        "La Warfarina atraviesa la placenta y puede causar defectos congénitos graves o sangrado durante el embarazo.",
      actionStep:
        "NO la suspenda de golpe por su cuenta. Llame de inmediato a su médico u obstetra.",
    },
    fr: {
      title: "Alerte grossesse : Risque fœtal élevé (Warfarine)",
      plainExplanation:
        "La warfarine traverse le placenta et peut provoquer de graves malformations ou des saignements pendant la grossesse.",
      actionStep:
        "N'arrêtez PAS brutalement seul. Contactez immédiatement votre médecin ou obstétricien.",
    },
    hi: {
      title: "गर्भावस्था चेतावनी: वार्फरिन से शिशु को गंभीर जोखिम",
      plainExplanation:
        "वार्फरिन गर्भनाल पार करती है और गर्भावस्था में गंभीर जन्म दोष या रक्तस्राव का खतरा बढ़ा सकती है।",
      actionStep:
        "अपनी मर्जी से अचानक बंद न करें। तुरंत अपने डॉक्टर से संपर्क करें।",
    },
  },
  "preg-ace-arb-fetal": {
    es: {
      title: "Aviso de embarazo: Este medicamento puede dañar al bebé",
      plainExplanation:
        "Lisinopril y Losartán pueden causar daño renal grave o lesiones al bebé durante el embarazo.",
      actionStep:
        "Comuníquese pronto con su médico para cambiar a un medicamento seguro en el embarazo.",
    },
    fr: {
      title: "Alerte grossesse : Risque rénal pour le bébé",
      plainExplanation:
        "Le lisinopril et le losartan peuvent causer des lésions rénales graves chez le bébé pendant la grossesse.",
      actionStep:
        "Contactez rapidement votre médecin pour passer à un traitement sûr.",
    },
    hi: {
      title: "गर्भावस्था चेतावनी: ब्लड प्रेशर की दवा शिशु के लिए हानिकारक",
      plainExplanation:
        "लिसिनोप्रिल और लोसार्टन गर्भावस्था में शिशु के गुर्दों को गंभीर नुकसान पहुंचा सकते हैं।",
      actionStep:
        "सुरक्षित विकल्प के लिए तुरंत अपने डॉक्टर से बात करें।",
    },
  },
  "preg-methotrexate-contra": {
    es: {
      title: "Peligro en el embarazo: Metotrexato estrictamente inseguro",
      plainExplanation:
        "El Metotrexato puede causar defectos graves o pérdida del embarazo y no debe usarse.",
      actionStep: "Contacte de inmediato a su especialista para una revisión urgente.",
    },
    fr: {
      title: "Danger grossesse : Méthotrexate interdit",
      plainExplanation:
        "Le méthotrexate peut causer de graves malformations ou une perte de grossesse.",
      actionStep: "Contactez immédiatement votre spécialiste.",
    },
    hi: {
      title: "गर्भावस्था खतरा: मेथोट्रेक्सेट बिल्कुल असुरक्षित",
      plainExplanation:
        "मेथोट्रेक्सेट गंभीर जन्म दोष या गर्भपात का कारण बन सकता है और इसका उपयोग नहीं किया जाना चाहिए।",
      actionStep: "तत्काल अपने विशेषज्ञ डॉक्टर से संपर्क करें।",
    },
  },
  "preg-statin-stop": {
    es: {
      title: "Revisión de embarazo: Consulte sobre su estatina",
      plainExplanation:
        "Las estatinas para el colesterol suelen pausarse en el embarazo salvo indicación de un especialista.",
      actionStep: "Pregunte a su médico u obstetra si debe pausar este medicamento.",
    },
    fr: {
      title: "Vérification grossesse : Revoir votre statine",
      plainExplanation:
        "Les statines sont généralement interrompues pendant la grossesse sauf avis contraire du spécialiste.",
      actionStep: "Demandez à votre médecin si vous devez mettre ce traitement en pause.",
    },
    hi: {
      title: "गर्भावस्था जाँच: कोलेस्ट्रॉल दवा की समीक्षा करें",
      plainExplanation:
        "आमतौर पर गर्भावस्था में स्टैटिन दवाएँ रोक दी जाती हैं, जब तक विशेषज्ञ सलाह न दें।",
      actionStep: "अपने डॉक्टर से पूछें कि क्या इसे रोकना चाहिए।",
    },
  },
  "preg-cipro-avoid": {
    es: {
      title: "Revisión de embarazo: Confirme un antibiótico más seguro",
      plainExplanation:
        "Los médicos suelen preferir otros antibióticos más seguros durante el embarazo cuando existen opciones.",
      actionStep: "Pregunte a su médico o farmacéutico si hay un antibiótico más seguro.",
    },
    fr: {
      title: "Vérification grossesse : Confirmer un antibiotique plus sûr",
      plainExplanation:
        "Les médecins privilégient généralement des antibiotiques plus sûrs pendant la grossesse.",
      actionStep: "Demandez si une alternative adaptée à la grossesse existe.",
    },
    hi: {
      title: "गर्भावस्था जाँच: सुरक्षित एंटीबायोटिक पूछें",
      plainExplanation:
        "गर्भावस्था में डॉक्टर आमतौर पर अधिक सुरक्षित एंटीबायोटिक चुनते हैं।",
      actionStep: "अपने डॉक्टर या फार्मासिस्ट से सुरक्षित विकल्प पूछें।",
    },
  },
  "child-aspirin-reye": {
    es: {
      title: "Aviso infantil: Riesgo de síndrome de Reye (Sin Aspirina)",
      plainExplanation:
        "Nunca dé Aspirina (ni Excedrin) a niños o adolescentes con fiebre o gripe. Puede causar inflamación grave del cerebro y el hígado.",
      actionStep:
        "Evite la Aspirina en niños y pregunte al pediatra por la dosis según el peso.",
    },
    fr: {
      title: "Alerte enfant : Risque de syndrome de Reye (Pas d'aspirine)",
      plainExplanation:
        "Ne donnez jamais d'aspirine aux enfants ou adolescents ayant de la fièvre ou la grippe. Cela peut causer un risque grave pour le cerveau et le foie.",
      actionStep: "Évitez l'aspirine et demandez au pédiatre une dose adaptée au poids.",
    },
    hi: {
      title: "बच्चों के लिए चेतावनी: रेये सिंड्रोम जोखिम (एस्पिरिन न दें)",
      plainExplanation:
        "बुखार या फ्लू वाले बच्चों या किशोरों को कभी एस्पिरिन न दें। यह मस्तिष्क और लिवर में गंभीर सूजन ला सकता है।",
      actionStep: "एस्पिरिन से बचें और बच्चे के वजन के अनुसार डॉक्टर से दवा पूछें।",
    },
  },
  "child-opioid-breathing": {
    es: {
      title: "Aviso infantil: Riesgo grave de respiración lenta (Opioide)",
      plainExplanation:
        "Los analgésicos opioides fuertes (en especial Tramadol) pueden frenar peligrosamente la respiración en niños.",
      actionStep: "No administrar salvo prescripción y dosis exacta de un pediatra.",
    },
    fr: {
      title: "Alerte enfant : Risque respiratoire grave (Opioïde)",
      plainExplanation:
        "Les opioïdes puissants (surtout le tramadol) peuvent ralentir dangereusement la respiration chez l'enfant.",
      actionStep: "Ne pas donner sans prescription et dosage pédiatrique précis.",
    },
    hi: {
      title: "बच्चों के लिए चेतावनी: सांस धीमी होने का गंभीर जोखिम",
      plainExplanation:
        "तेज़ ओपिओइड दर्द निवारक (खासकर ट्रामाडोल) बच्चों में खतरनाक रूप से सांस धीमी कर सकते हैं।",
      actionStep: "बाल रोग विशेषज्ञ की सटीक सलाह के बिना बिल्कुल न दें।",
    },
  },
  "child-otc-cold-cough": {
    es: {
      title: "Revisión infantil: Evite jarabes combinados para la gripe",
      plainExplanation:
        "Los jarabes para tos y resfriado con varios ingredientes pueden causar sobredosis accidental o mucha somnolencia en niños pequeños.",
      actionStep: "Consulte la edad y peso exactos con un farmacéutico antes de darlos.",
    },
    fr: {
      title: "Vérification enfant : Évitez les sirops contre le rhume",
      plainExplanation:
        "Les sirops multi-symptômes peuvent provoquer un surdosage accidentel ou une forte somnolence chez les jeunes enfants.",
      actionStep: "Vérifiez l'âge et le poids exacts auprès d'un pharmacien.",
    },
    hi: {
      title: "बच्चों की जाँच: सर्दी-खांसी के मिले-जुले सिरप से बचें",
      plainExplanation:
        "सर्दी-खांसी के सिरप छोटे बच्चों में गलती से अधिक खुराक या भारी नींद ला सकते हैं।",
      actionStep: "देने से पहले बच्चे की उम्र और वजन फार्मासिस्ट से जाँचें।",
    },
  },

  // --- Adult Drug-Pair & Timing Rules ---
  "warfarin-nsaid-bleeding": {
    es: {
      title: "Riesgo grave de sangrado interno (Anticoagulante + AINE)",
      plainExplanation:
        "Tomar este analgésico junto con su anticoagulante aumenta mucho el riesgo de sangrado estomacal o interno.",
      actionStep:
        "NO los combine sin aprobación expresa de su médico. Pregunte al farmacéutico por opciones seguras.",
    },
    fr: {
      title: "Risque grave d'hémorragie interne (Anticoagulant + AINS)",
      plainExplanation:
        "Prendre cet antidouleur avec votre anticoagulant augmente fortement le risque de saignement digestif ou interne.",
      actionStep:
        "NE PAS associer sans l'accord exprès de votre médecin. Demandez une option plus sûre.",
    },
    hi: {
      title: "गंभीर आंतरिक रक्तस्राव जोखिम (खून पतला करने की दवा + NSAID)",
      plainExplanation:
        "खून पतला करने की दवा के साथ यह दर्द निवारक लेने से पेट या शरीर के अंदर रक्तस्राव का खतरा बहुत बढ़ जाता है।",
      actionStep: "डॉक्टर की स्पष्ट अनुमति के बिना इन्हें एक साथ न लें।",
    },
  },
  "warfarin-aspirin-bleeding": {
    es: {
      title: "Alto riesgo de sangrado (Anticoagulante + Aspirina)",
      plainExplanation:
        "Combinar un anticoagulante con Aspirina duplica el efecto y eleva el riesgo de sangrado grave.",
      actionStep: "Confirme con su médico si ambos fueron recetados juntos a propósito.",
    },
    fr: {
      title: "Risque élevé de saignement (Anticoagulant + Aspirine)",
      plainExplanation:
        "Associer un anticoagulant et l'aspirine augmente fortement le risque de saignement grave.",
      actionStep: "Confirmez avec votre médecin que cette double prise est voulue.",
    },
    hi: {
      title: "उच्च रक्तस्राव जोखिम (खून पतला करने की दवा + एस्पिरिन)",
      plainExplanation:
        "खून पतला करने की दवा और एस्पिरिन साथ लेने से गंभीर रक्तस्राव का जोखिम बढ़ जाता है।",
      actionStep: "अपने डॉक्टर से पुष्टि करें कि दोनों दवाएँ जानबूझकर दी गई हैं।",
    },
  },
  "nitrate-pde5-hypotension": {
    es: {
      title: "Caída mortal de presión arterial (Nitrato + Sildenafil)",
      plainExplanation:
        "Tomar ambos medicamentos juntos puede desplomar peligrosamente su presión arterial.",
      actionStep: "NUNCA los tome juntos. Busque atención médica urgente si ambos están en su lista.",
    },
    fr: {
      title: "Chute mortelle de tension (Nitrate + Sildénafil)",
      plainExplanation:
        "Prendre ces deux médicaments ensemble peut faire chuter gravement la tension artérielle.",
      actionStep: "NE JAMAIS prendre ensemble. Demandez un avis médical immédiat.",
    },
    hi: {
      title: "खतरनाक रूप से कम ब्लड प्रेशर (नाइट्रेट + सिल्डेनाफिल)",
      plainExplanation:
        "इन दोनों दवाओं को साथ लेने से ब्लड प्रेशर बहुत खतरनाक स्तर तक गिर सकता है।",
      actionStep: "इन्हें कभी एक साथ न लें। तुरंत डॉक्टर से सलाह लें।",
    },
  },
  "ssri-serotonergic-syndrome": {
    es: {
      title: "Riesgo de síndrome serotoninérgico",
      plainExplanation:
        "Mezclar este antidepresivo con Tramadol o Dextrometorfano (en NyQuil/DayQuil) puede causar confusión o pulso acelerado.",
      actionStep: "Evite jarabes con Dextrometorfano y consulte a su farmacéutico.",
    },
    fr: {
      title: "Risque de syndrome sérotoninergique",
      plainExplanation:
        "Associer cet antidépresseur au tramadol ou au dextrométhorphane peut provoquer confusion ou rythme cardiaque rapide.",
      actionStep: "Évitez les sirops contenant du dextrométhorphane.",
    },
    hi: {
      title: "सेरोटोनिन सिंड्रोम जोखिम",
      plainExplanation:
        "इस एंटीडिप्रेसेंट को ट्रामाडोल या डेक्स्ट्रोमेथोर्फन के साथ लेने से घबराहट, भ्रम या तेज़ धड़कन हो सकती है।",
      actionStep: "डेक्स्ट्रोमेथोर्फन वाले कफ सिरप से बचें और फार्मासिस्ट से पूछें।",
    },
  },
  "clopidogrel-omeprazole": {
    es: {
      title: "Menor protección cardíaca (Clopidogrel + Omeprazol)",
      plainExplanation:
        "El Omeprazol impide activar el Clopidogrel y reduce su protección contra coágulos.",
      actionStep: "Pregunte por otro protector gástrico (como pantoprazol o famotidina).",
    },
    fr: {
      title: "Protection cardiaque réduite (Clopidogrel + Oméprazole)",
      plainExplanation:
        "L'oméprazole empêche votre corps d'activer le clopidogrel, réduisant la protection contre les caillots.",
      actionStep: "Demandez un antiacide compatible (pantoprazole ou famotidine).",
    },
    hi: {
      title: "हृदय सुरक्षा कम होना (क्लोपिडोग्रेल + ओमेप्राज़ोल)",
      plainExplanation:
        "ओमेप्राज़ोल शरीर में क्लोपिडोग्रेल को सक्रिय होने से रोकता है, जिससे थक्के बनने का खतरा बढ़ता है।",
      actionStep: "डॉक्टर से वैकल्पिक पेट की दवा पूछें।",
    },
  },
  "ace-potassium-hyperkalemia": {
    es: {
      title: "Riesgo de potasio peligrosamente alto",
      plainExplanation:
        "Ambos medicamentos suben el potasio en la sangre y pueden alterar el ritmo cardíaco.",
      actionStep: "No tome suplementos extra de potasio sin control médico.",
    },
    fr: {
      title: "Risque de potassium trop élevé (Hyperkaliémie)",
      plainExplanation:
        "Ces deux médicaments augmentent le potassium dans le sang, ce qui peut troubler le rythme cardiaque.",
      actionStep: "Ne prenez pas de suppléments de potassium sans suivi médical.",
    },
    hi: {
      title: "रक्त में अधिक पोटैशियम का जोखिम",
      plainExplanation:
        "ये दोनों दवाएँ पोटैशियम बढ़ाती हैं, जिससे हृदय की धड़कन अनियमित हो सकती है।",
      actionStep: "डॉक्टर की जाँच के बिना अतिरिक्त पोटैशियम न लें।",
    },
  },
  "simvastatin-clarithromycin": {
    es: {
      title: "Riesgo grave de daño muscular (Estatina + Antibiótico)",
      plainExplanation:
        "Este antibiótico bloquea la eliminación de Simvastatina y puede dañar músculos y riñones.",
      actionStep: "Pregunte a su médico si debe pausar Simvastatina temporalmente.",
    },
    fr: {
      title: "Risque musculaire grave (Statine + Antibiotique)",
      plainExplanation:
        "Cet antibiotique empêche l'élimination de la simvastatine, exposant les muscles et les reins.",
      actionStep: "Demandez s'il faut suspendre la simvastatine pendant le traitement.",
    },
    hi: {
      title: "मांसपेशियों को गंभीर नुकसान का जोखिम",
      plainExplanation:
        "यह एंटीबायोटिक सिमवास्टैटिन को शरीर से निकलने से रोकता है, जिससे मांसपेशियों और गुर्दों को नुकसान हो सकता है।",
      actionStep: "डॉक्टर से पूछें कि क्या सिमवास्टैटिन अस्थायी रूप से रोकना चाहिए।",
    },
  },
  "digoxin-amiodarone": {
    es: {
      title: "Riesgo de toxicidad por Digoxina",
      plainExplanation:
        "La Amiodarona puede duplicar el nivel de Digoxina y causar arritmias graves.",
      actionStep: "Confirme su dosis exacta con su clínica o cardiólogo.",
    },
    fr: {
      title: "Risque de toxicité à la Digoxine",
      plainExplanation:
        "L'amiodarone peut doubler le taux de digoxine et provoquer des troubles du rythme.",
      actionStep: "Confirmez votre dose auprès de votre médecin.",
    },
    hi: {
      title: "डिगोक्सिन विषाक्तता का जोखिम",
      plainExplanation:
        "एमियोडेरोन शरीर में डिगोक्सिन का स्तर दोगुना कर सकता है और धड़कन बिगाड़ सकता है।",
      actionStep: "अपने डॉक्टर से सही खुराक की पुष्टि करें।",
    },
  },
  "methotrexate-nsaid": {
    es: {
      title: "Riesgo de toxicidad por Metotrexato",
      plainExplanation:
        "Analgésicos como Ibuprofeno o Naproxeno pueden acumular Metotrexato a niveles tóxicos.",
      actionStep: "Evite AINE de venta libre salvo aprobación expresa de su especialista.",
    },
    fr: {
      title: "Risque de toxicité au Méthotrexate",
      plainExplanation:
        "Des antidouleurs comme l'ibuprofène ou le naproxène peuvent faire monter le méthotrexate à des taux toxiques.",
      actionStep: "Évitez les AINS sans avis de votre spécialiste.",
    },
    hi: {
      title: "मेथोट्रेक्सेट विषाक्तता जोखिम",
      plainExplanation:
        "इबुप्रोफेन या नेप्रोक्सेन जैसी दवाएँ शरीर में मेथोट्रेक्सेट को विषैले स्तर तक बढ़ा सकती हैं।",
      actionStep: "विशेषज्ञ की अनुमति के बिना NSAID दर्द निवारक न लें।",
    },
  },
  "lithium-nsaid": {
    es: {
      title: "Riesgo de toxicidad por Litio",
      plainExplanation:
        "Ibuprofeno o Naproxeno pueden elevar demasiado el Litio y causar temblores, confusión o daño renal.",
      actionStep: "Evite AINE sin receta y consulte antes a su médico o farmacéutico.",
    },
    fr: {
      title: "Risque de toxicité au Lithium",
      plainExplanation:
        "L'ibuprofène ou le naproxène peut trop augmenter le taux de lithium et nuire aux reins.",
      actionStep: "Évitez les AINS sans avis médical.",
    },
    hi: {
      title: "लिथियम विषाक्तता जोखिम",
      plainExplanation:
        "इबुप्रोफेन या नेप्रोक्सेन लिथियम का स्तर बहुत बढ़ा सकते हैं, जिससे कंपन या गुर्दे की क्षति हो सकती है।",
      actionStep: "दर्द निवारक लेने से पहले डॉक्टर या फार्मासिस्ट से पूछें।",
    },
  },
  "ace-nsaid-kidney": {
    es: {
      title: "Esfuerzo renal y menor control de presión arterial",
      plainExplanation:
        "Tomar Ibuprofeno o Naproxeno seguido puede restar efecto a su medicamento de presión y cansar los riñones.",
      actionStep: "Limite los AINE y pida al farmacéutico una opción más segura.",
    },
    fr: {
      title: "Fatigue rénale et contrôle de tension réduit",
      plainExplanation:
        "Prendre régulièrement de l'ibuprofène ou du naproxène peut réduire l'efficacité du traitement de tension et fatiguer les reins.",
      actionStep: "Limitez les AINS et demandez une alternative plus sûre.",
    },
    hi: {
      title: "गुर्दों पर दबाव और ब्लड प्रेशर नियंत्रण में कमी",
      plainExplanation:
        "नियमित इबुप्रोफेन या नेप्रोक्सेन लेने से ब्लड प्रेशर की दवा कम असरदार होती है और गुर्दों पर असर पड़ता है।",
      actionStep: "इनका उपयोग सीमित रखें और सुरक्षित विकल्प पूछें।",
    },
  },
  "duplicate-nsaid-class": {
    es: {
      title: "Doble AINE / Riesgo de sangrado estomacal",
      plainExplanation:
        "Tomar dos analgésicos AINE juntos no alivia mejor y duplica el riesgo de úlceras y sangrado.",
      actionStep: "Use solo un AINE a la vez y consulte si toma Aspirina diaria.",
    },
    fr: {
      title: "Double AINS / Risque d'ulcère et saignement",
      plainExplanation:
        "Prendre deux AINS ensemble double le risque d'ulcères et de saignements digestifs sans meilleur soulagement.",
      actionStep: "Prenez un seul AINS à la fois.",
    },
    hi: {
      title: "दोहरी NSAID दवा / पेट में रक्तस्राव जोखिम",
      plainExplanation:
        "दो NSAID दर्द निवारक एक साथ लेने से पेट के छाले और रक्तस्राव का जोखिम दोगुना हो जाता है।",
      actionStep: "एक समय में केवल एक ही दवा लें।",
    },
  },
  "opioid-sedating-antihistamine": {
    es: {
      title: "Riesgo grave de sedación y respiración lenta",
      plainExplanation:
        "Mezclar opioides con antigripales sedantes (como NyQuil o Benadryl) puede causar somnolencia extrema o respiración lenta.",
      actionStep: "No tome remedios sedantes para la gripe mientras use opioides.",
    },
    fr: {
      title: "Risque grave de somnolence et baisse respiratoire",
      plainExplanation:
        "Mélanger un opioïde avec un médicament sédatif (NyQuil, Benadryl) peut ralentir dangereusement la respiration.",
      actionStep: "Évitez les médicaments sédatifs contre le rhume ou les allergies.",
    },
    hi: {
      title: "गंभीर बेहोशी और सांस धीमी होने का जोखिम",
      plainExplanation:
        "ओपिओइड दवा के साथ नींद लाने वाली सर्दी/एलर्जी की दवा लेने से सांस खतरनाक रूप से धीमी हो सकती है।",
      actionStep: "ओपिओइड लेते समय ऐसी सर्दी-जुकाम की दवाएँ न लें।",
    },
  },
  "levothyroxine-mineral-absorption": {
    es: {
      title: "Conflicto de horario: Calcio/Hierro bloquean la tiroides",
      plainExplanation:
        "El Calcio (como Tums) o el Hierro se pegan a la Levotiroxina e impiden que su cuerpo la absorba.",
      actionStep: "Tome Levotiroxina en ayunas y espere al menos 4 horas antes de Calcio o Hierro.",
    },
    fr: {
      title: "Conflit horaire : Calcium/Fer bloquent la thyroïde",
      plainExplanation:
        "Le calcium (Tums) ou le fer empêche votre corps d'absorber la lévothyroxine.",
      actionStep: "Prenez la lévothyroxine à jeun puis attendez au moins 4 heures.",
    },
    hi: {
      title: "समय का टकराव: कैल्शियम/आयरन थायरॉयड दवा को रोकते हैं",
      plainExplanation:
        "कैल्शियम (जैसे Tums) या आयरन लेवोथायरोक्सिन को शरीर में अवशोषित होने से रोकते हैं।",
      actionStep: "लेवोथायरोक्सिन खाली पेट लें और कम से कम 4 घंटे बाद कैल्शियम/आयरन लें।",
    },
  },
  "cipro-mineral-absorption": {
    es: {
      title: "Conflicto de horario: Antiácido/Hierro debilitan el antibiótico",
      plainExplanation:
        "El Calcio (Tums) o el Hierro impiden que el Ciprofloxacino funcione contra su infección.",
      actionStep: "Tómelo al menos 2 horas antes o 6 horas después de Calcio o Hierro.",
    },
    fr: {
      title: "Conflit horaire : Antiacide/Fer affaiblissent l'antibiotique",
      plainExplanation:
        "Le calcium ou le fer réduit fortement l'absorption de la ciprofloxacine.",
      actionStep: "Prenez-la 2 heures avant ou 6 heures après le calcium ou le fer.",
    },
    hi: {
      title: "समय का टकराव: एंटासिड/आयरन एंटीबायोटिक कमजोर करते हैं",
      plainExplanation:
        "कैल्शियम या आयरन सिप्रोफ्लॉक्सासिन को खून में पहुंचने से रोकते हैं।",
      actionStep: "कैल्शियम या आयरन से कम से कम 2 घंटे पहले या 6 घंटे बाद लें।",
    },
  },
};

const RISK_TAG_TRANSLATIONS: Record<
  Exclude<ScheduleLang, "en">,
  Record<string, string>
> = {
  es: {
    "Pregnancy risk": "Riesgo embarazo",
    "Child risk": "Riesgo infantil",
    "Liver risk": "Riesgo hepático",
    "Space 4 hrs": "Espaciar 4 h",
    "Bleeding risk": "Riesgo sangrado",
    "Drowsy / breath": "Sueño / respiración",
    "Heart risk": "Riesgo cardíaco",
    "Kidney strain": "Daño renal",
    "Avoid mixing": "Evitar mezclar",
  },
  fr: {
    "Pregnancy risk": "Risque grossesse",
    "Child risk": "Risque enfant",
    "Liver risk": "Risque foie",
    "Space 4 hrs": "Espacer 4 h",
    "Bleeding risk": "Risque saignement",
    "Drowsy / breath": "Somnolence / air",
    "Heart risk": "Risque cardiaque",
    "Kidney strain": "Risque rénal",
    "Avoid mixing": "Ne pas mélanger",
  },
  hi: {
    "Pregnancy risk": "गर्भावस्था जोखिम",
    "Child risk": "बाल जोखिम",
    "Liver risk": "लिवर जोखिम",
    "Space 4 hrs": "4 घंटे का अंतर",
    "Bleeding risk": "रक्तस्राव जोखिम",
    "Drowsy / breath": "नींद / सांस जोखिम",
    "Heart risk": "हृदय जोखिम",
    "Kidney strain": "गुर्दे पर दबाव",
    "Avoid mixing": "साथ न लें",
  },
};

const PURPOSE_TRANSLATIONS: Record<
  Exclude<ScheduleLang, "en">,
  Record<string, string>
> = {
  es: {
    "Blood flow": "Circulación",
    Heart: "Corazón",
    "Blood sugar": "Glucosa",
    Thyroid: "Tiroides",
    "Cold & flu": "Gripe y tos",
    "Sleep / allergy": "Sueño / alergia",
    Stomach: "Estómago",
    Mood: "Ánimo",
    Infection: "Infección",
    "Pain / fever": "Dolor / fiebre",
    "Daily care": "Cuidado diario",
  },
  fr: {
    "Blood flow": "Circulation",
    Heart: "Cœur",
    "Blood sugar": "Glycémie",
    Thyroid: "Thyroïde",
    "Cold & flu": "Rhume / grippe",
    "Sleep / allergy": "Sommeil / allergie",
    Stomach: "Estomac",
    Mood: "Humeur",
    Infection: "Infection",
    "Pain / fever": "Douleur / fièvre",
    "Daily care": "Soin quotidien",
  },
  hi: {
    "Blood flow": "रक्त प्रवाह",
    Heart: "हृदय",
    "Blood sugar": "शुगर",
    Thyroid: "थायरॉयड",
    "Cold & flu": "सर्दी-जुकाम",
    "Sleep / allergy": "नींद / एलर्जी",
    Stomach: "पेट",
    Mood: "मूड",
    Infection: "संक्रमण",
    "Pain / fever": "दर्द / बुखार",
    "Daily care": "दैनिक देखभाल",
  },
};

export function localizeAlert(
  alert: SafetyAlert,
  lang: ScheduleLang
): LocalizedAlertText & { isLiveFdaEn: boolean } {
  if (lang === "en") {
    return {
      title: alert.title,
      plainExplanation: alert.plainExplanation,
      actionStep: alert.actionStep,
      isLiveFdaEn: false,
    };
  }

  // Match curated pair rule ID: `rule-<id>-...`
  if (alert.id.startsWith("rule-")) {
    for (const ruleId of Object.keys(RULE_TRANSLATIONS)) {
      if (alert.id.startsWith(`rule-${ruleId}-`)) {
        const hit = RULE_TRANSLATIONS[ruleId][lang];
        if (hit) return { ...hit, isLiveFdaEn: false };
      }
    }
  }

  // Match curated profile rule ID: `profile-<id>-...`
  if (alert.id.startsWith("profile-")) {
    for (const ruleId of Object.keys(RULE_TRANSLATIONS)) {
      if (alert.id.startsWith(`profile-${ruleId}-`)) {
        const hit = RULE_TRANSLATIONS[ruleId][lang];
        if (hit) return { ...hit, isLiveFdaEn: false };
      }
    }
  }

  // Duplicate active ingredient templates
  if (alert.type === "DUPLICATE_INGREDIENT") {
    const isAcet = alert.sharedOrConflictingIngredients.includes("acetaminophen");
    const [a, b] = alert.drugNames;
    const ing = alert.sharedOrConflictingIngredients.join(", ");
    if (lang === "es") {
      return {
        isLiveFdaEn: false,
        title: isAcet
          ? "Acetaminofén duplicado oculto (Riesgo hepático)"
          : `Ingrediente activo duplicado (${ing})`,
        plainExplanation: isAcet
          ? `Tanto ${a} como ${b} contienen Acetaminofén. Tomar ambos puede superar el límite diario seguro y dañar el hígado.`
          : `Tanto ${a} como ${b} contienen el mismo ingrediente (${ing}). Tomar ambos duplica su dosis por accidente.`,
        actionStep:
          "Deténgase y pregunte al farmacéutico antes de tomar ambos productos.",
      };
    }
    if (lang === "fr") {
      return {
        isLiveFdaEn: false,
        title: isAcet
          ? "Double paracétamol caché (Risque hépatique)"
          : `Ingrédient actif en double (${ing})`,
        plainExplanation: isAcet
          ? `${a} et ${b} contiennent tous deux de l'acétaminophène (paracétamol). Les cumuler peut gravement endommager le foie.`
          : `${a} et ${b} contiennent le même ingrédient actif (${ing}). Les prendre ensemble double la dose.`,
        actionStep: "Arrêtez et demandez conseil à votre pharmacien avant de prendre les deux.",
      };
    }
    return {
      isLiveFdaEn: false,
      title: isAcet
        ? "छिपा हुआ दोहरा एसिटामिनोफेन (लिवर जोखिम)"
        : `दोहरा सक्रिय तत्व (${ing})`,
      plainExplanation: isAcet
        ? `${a} और ${b} दोनों में एसिटामिनोफेन है। दोनों साथ लेने से लिवर को गंभीर नुकसान हो सकता है।`
        : `${a} और ${b} दोनों में एक ही तत्व (${ing}) है। साथ लेने से खुराक दोगुनी हो जाएगी।`,
      actionStep: "दोनों लेने से पहले फार्मासिस्ट से पूछें।",
    };
  }

  // Dynamic OpenFDA label matches (plain-English summary localized; raw FDA citation stays EN)
  if (alert.id.startsWith("openfda-")) {
    const [a, b] = alert.drugNames;
    if (alert.type === "PREGNANCY_SAFETY") {
      if (lang === "es") {
        return {
          isLiveFdaEn: true,
          title: `Etiqueta oficial FDA (Embarazo): Revisar ${a}`,
          plainExplanation: `La etiqueta oficial de la FDA para ${a} contiene una advertencia para el embarazo. Confirme con su médico u obstetra antes de usarla.`,
          actionStep: "Consulte a su obstetra o farmacéutico antes de tomarla.",
        };
      }
      if (lang === "fr") {
        return {
          isLiveFdaEn: true,
          title: `Notice FDA (Grossesse) : Vérifier ${a}`,
          plainExplanation: `La notice officielle FDA pour ${a} signale une mise en garde pour la grossesse. Vérifiez auprès de votre médecin.`,
          actionStep: "Consultez votre obstétricien ou pharmacien avant la prise.",
        };
      }
      return {
        isLiveFdaEn: true,
        title: `FDA लेबल (गर्भावस्था): ${a} की जाँच करें`,
        plainExplanation: `${a} के आधिकारिक FDA लेबल में गर्भावस्था के लिए चेतावनी है। लेने से पहले अपने डॉक्टर से पुष्टि करें।`,
        actionStep: "अपनी डॉक्टर या फार्मासिस्ट से पूछकर ही लें।",
      };
    }
    if (alert.type === "PEDIATRIC_SAFETY") {
      if (lang === "es") {
        return {
          isLiveFdaEn: true,
          title: `Etiqueta oficial FDA (Niños): Revisar ${a}`,
          plainExplanation: `La etiqueta oficial de la FDA para ${a} señala límites de edad o precauciones infantiles. Confirme la dosis por edad y peso.`,
          actionStep: "Consulte al pediatra o farmacéutico antes de darla.",
        };
      }
      if (lang === "fr") {
        return {
          isLiveFdaEn: true,
          title: `Notice FDA (Enfant) : Vérifier ${a}`,
          plainExplanation: `La notice officielle FDA pour ${a} indique des précautions pédiatriques ou limites d'âge. Confirmez la dose selon l'âge et le poids.`,
          actionStep: "Demandez au pédiatre ou au pharmacien avant la prise.",
        };
      }
      return {
        isLiveFdaEn: true,
        title: `FDA लेबल (बच्चे): ${a} की जाँच करें`,
        plainExplanation: `${a} के आधिकारिक FDA लेबल में बच्चों के लिए उम्र या सुरक्षा सीमा दर्ज है। उम्र और वजन के अनुसार ही खुराक पूछें।`,
        actionStep: "बाल रोग विशेषज्ञ या फार्मासिस्ट से पुष्टि करें।",
      };
    }
    if (lang === "es") {
      return {
        isLiveFdaEn: true,
        title: `Aviso oficial FDA: ${a} + ${b}`,
        plainExplanation: `La etiqueta oficial de la FDA para ${a} menciona una interacción con ${b}.`,
        actionStep: "Confirme esta combinación con su médico o farmacéutico.",
      };
    }
    if (lang === "fr") {
      return {
        isLiveFdaEn: true,
        title: `Alerte officielle FDA : ${a} + ${b}`,
        plainExplanation: `La notice officielle FDA pour ${a} mentionne une interaction avec ${b}.`,
        actionStep: "Confirmez cette association avec votre médecin ou pharmacien.",
      };
    }
    return {
      isLiveFdaEn: true,
      title: `FDA लेबल चेतावनी: ${a} + ${b}`,
      plainExplanation: `${a} का आधिकारिक FDA लेबल ${b} के साथ संभावित टकराव दर्शाता है।`,
      actionStep: "दोनों साथ लेने से पहले डॉक्टर या फार्मासिस्ट से पूछें।",
    };
  }

  return {
    title: alert.title,
    plainExplanation: alert.plainExplanation,
    actionStep: alert.actionStep,
    isLiveFdaEn: true,
  };
}

export function localizeRiskTag(tag: string, lang: ScheduleLang): string {
  if (lang === "en") return tag;
  return RISK_TAG_TRANSLATIONS[lang][tag] ?? tag;
}

export function localizePurpose(label: string, lang: ScheduleLang): string {
  if (lang === "en") return label;
  return PURPOSE_TRANSLATIONS[lang][label] ?? label;
}

export function localizeSpacingNote(note: string, lang: ScheduleLang): string {
  if (lang === "en") return note;
  const low = note.toLowerCase();
  if (low.includes("auto-shifted") || low.includes("calcium") || low.includes("4 hr") || low.includes("4+")) {
    if (lang === "es") return "Espaciar 4 h del calcio o hierro.";
    if (lang === "fr") return "Espacer de 4 h du calcium ou du fer.";
    return "कैल्शियम या आयरन से 4 घंटे का अंतर रखें।";
  }
  if (low.includes("vitamin k") || low.includes("same time every evening")) {
    if (lang === "es") return "Tome a la misma hora; mantenga constante la vitamina K (hojas verdes).";
    if (lang === "fr") return "Prendre à la même heure ; garder un apport régulier en vitamine K.";
    return "रोज़ एक ही समय लें; हरी सब्ज़ियों (विटामिन K) की मात्रा स्थिर रखें।";
  }
  if (low.includes("only take when needed")) {
    if (lang === "es") return "Tome solo cuando lo necesite, no todos los días.";
    if (lang === "fr") return "Prendre seulement en cas de besoin, pas chaque jour.";
    return "केवल ज़रूरत होने पर लें, रोज़ अपने आप न लें।";
  }
  return note;
}

export function localizePharmacistQuestions(
  alerts: SafetyAlert[],
  lang: ScheduleLang
): string[] {
  const qs: string[] = [];
  for (const alert of alerts.slice(0, 3)) {
    const [a, b] = alert.drugNames;
    const ing = alert.sharedOrConflictingIngredients.join(", ");
    if (lang === "es") {
      if (alert.type === "PREGNANCY_SAFETY") {
        qs.push(`Estoy embarazada. ¿Es seguro ${a} ahora o qué alternativa segura recomiendan?`);
      } else if (alert.type === "PEDIATRIC_SAFETY") {
        qs.push(`¿Es seguro ${a} para la edad y el peso exactos de mi hijo?`);
      } else if (alert.type === "DUPLICATE_INGREDIENT") {
        qs.push(`${a} y ${b} contienen ${ing}. ¿Cuál debo suspender para evitar sobredosis?`);
      } else if (alert.type === "TIMING_CONFLICT") {
        qs.push(`¿Cuántas horas debo separar ${a} y ${b} para que se absorban bien?`);
      } else {
        qs.push(`¿Hay una alternativa más segura a ${b} que no choque con ${a}?`);
      }
    } else if (lang === "fr") {
      if (alert.type === "PREGNANCY_SAFETY") {
        qs.push(`Je suis enceinte. ${a} est-il sûr ou quelle alternative recommandez-vous ?`);
      } else if (alert.type === "PEDIATRIC_SAFETY") {
        qs.push(`${a} est-il sûr pour l'âge et le poids exacts de mon enfant ?`);
      } else if (alert.type === "DUPLICATE_INGREDIENT") {
        qs.push(`${a} et ${b} contiennent ${ing}. Lequel arrêter pour éviter un surdosage ?`);
      } else if (alert.type === "TIMING_CONFLICT") {
        qs.push(`Combien d'heures faut-il espacer entre ${a} et ${b} ?`);
      } else {
        qs.push(`Existe-t-il une alternative plus sûre à ${b} compatible avec ${a} ?`);
      }
    } else if (lang === "hi") {
      if (alert.type === "PREGNANCY_SAFETY") {
        qs.push(`मैं गर्भवती हूँ। क्या ${a} सुरक्षित है, या कोई सुरक्षित विकल्प लेना चाहिए?`);
      } else if (alert.type === "PEDIATRIC_SAFETY") {
        qs.push(`क्या ${a} मेरे बच्चे की सही उम्र और वजन के लिए सुरक्षित है?`);
      } else if (alert.type === "DUPLICATE_INGREDIENT") {
        qs.push(`${a} और ${b} दोनों में ${ing} है। ओवरडोज़ से बचने के लिए कौन-सी रोकनी चाहिए?`);
      } else if (alert.type === "TIMING_CONFLICT") {
        qs.push(`${a} और ${b} के बीच कितने घंटे का अंतर रखना चाहिए?`);
      } else {
        qs.push(`क्या ${b} का कोई सुरक्षित विकल्प है जो ${a} के साथ न टकराए?`);
      }
    }
  }
  if (qs.length === 0) {
    if (lang === "es") qs.push("¿Qué analgésicos o remedios sin receta debo evitar con estas medicinas?");
    else if (lang === "fr") qs.push("Quels médicaments sans ordonnance dois-je éviter avec cette liste ?");
    else qs.push("इन दवाओं के साथ मुझे कौन-सी बिना पर्ची की दवाओं से बचना चाहिए?");
  }
  if (lang === "es") qs.push("¿Qué síntomas de alarma significan que debo detener una medicina y llamar al médico?");
  else if (lang === "fr") qs.push("Quels symptômes d'alerte doivent m'amener à arrêter un médicament et appeler un médecin ?");
  else qs.push("किन खतरनाक लक्षणों पर मुझे दवा रोककर तुरंत डॉक्टर से संपर्क करना चाहिए?");
  return qs.slice(0, 4);
}
