export type StudioTab = "voice" | "video" | "library";

export type TtsMode = "fast" | "expressive" | "dialogue";

export type VoiceId = "Kore" | "Puck" | "Charon" | "Fenrir" | "Zephyr";

export type VoiceCategory = "all" | "girls" | "anime" | "heroes" | "characters" | "natural" | "custom";

export type VoiceDurationOption = "auto" | "5s" | "10s" | "20s" | "35s";

export const VOICE_DURATION_OPTIONS: Array<{
  id: VoiceDurationOption;
  label: string;
  seconds: number;
  targetWords: number;
}> = [
  { id: "auto", label: "تلقائي", seconds: 0, targetWords: 0 },
  { id: "5s", label: "5 ثوانٍ", seconds: 5, targetWords: 11 },
  { id: "10s", label: "10 ثوانٍ", seconds: 10, targetWords: 21 },
  { id: "20s", label: "20 ثانية", seconds: 20, targetWords: 42 },
  { id: "35s", label: "35 ثانية", seconds: 35, targetWords: 74 },
];

export function estimateSpeechDurationSec(text: string): number {
  const cleaned = text.replace(/<[^>]+>|\|[^|]+\|/g, " ").trim();
  if (!cleaned) return 0;
  const words = cleaned.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 2.1));
}

export interface VoiceProfile {
  id: string;
  baseVoice: VoiceId;
  nameAr: string;
  toneAr: string;
  bestForAr: string;
  category: Exclude<VoiceCategory, "all">;
  stylePrompt?: string;
  sampleText: string;
  isCustom?: boolean;
}

export interface VoiceSculptState {
  emotion: string;
  pace: string;
  pitch: string;
  energy: string;
  diction: string;
}

export type AudioFxPreset = "clean" | "broadcast" | "cinema" | "radio";

export interface DialogueLine {
  id: string;
  speaker: string;
  voice: VoiceId;
  personaId: string;
  style: string;
  text: string;
}

export type VideoAspectRatio = "16:9" | "9:16";
export type VideoDuration = "5s" | "8s" | "10s" | "15s";
export type VideoResolution = "360p" | "720p" | "1080p";

export interface MediaCreation {
  id: string;
  kind: "audio" | "video";
  title: string;
  prompt: string;
  filename: string;
  url: string;
  mimeType: string;
  model: string;
  createdAt: string;
  byteLength?: number;
  // Audio specific
  voice?: VoiceId;
  voiceLabel?: string;
  ttsMode?: TtsMode;
  durationSec?: number;
  style?: string;
  // Video specific
  aspectRatio?: VideoAspectRatio;
  duration?: VideoDuration;
  resolution?: VideoResolution;
}

export interface StudioAssets {
  desertWide: string;
  courtyardVertical: string;
  vocalBooth: string;
  coastalWide: string;
}

export const STUDIO_ASSETS: StudioAssets = {
  desertWide: "/src/assets/images/desert_oasis_frame_1798368438220.jpg",
  courtyardVertical: "/src/assets/images/courtyard_lantern_frame_1798368437779.jpg",
  vocalBooth: "/src/assets/images/vocal_booth_studio_1798368438225.jpg",
  coastalWide: "/src/assets/images/coastal_cliff_frame_1798368438591.jpg",
};

export const VOICE_CATEGORIES: Array<{ id: VoiceCategory; label: string }> = [
  { id: "all", label: "الكل" },
  { id: "girls", label: "فتيات" },
  { id: "anime", label: "أنمي" },
  { id: "heroes", label: "أبطال" },
  { id: "characters", label: "شخصيات" },
  { id: "natural", label: "طبيعية" },
  { id: "custom", label: "أصواتي" },
];

export const VOICE_PROFILES: VoiceProfile[] = [
  // Girls & Female Voices (10)
  {
    id: "anime_girl_cute",
    baseVoice: "Zephyr",
    nameAr: "فتاة أنمي لطيفة",
    toneAr: "مشرق وناعم ومرح",
    bestForAr: "مشاهد الأنمي اليومية والشخصيات اللطيفة",
    category: "girls",
    stylePrompt:
      "Studio anime voice acting: sweet, cute, bright young anime girl voice with a high-pitched airy tone, bubbly playful inflection, smiling cheerful energy, clear Arabic consonants, and lively youthful rhythm",
    sampleText: "أَهلاً أَهلاً! <laugh> هَل أنتَ مُستعدٌّ لِمُغامرتِنا الجديدة اليوم؟ لِننطلق الآن قبلَ أن تفوتنا لحظةٌ واحدة!",
  },
  {
    id: "anime_girl_shy",
    baseVoice: "Zephyr",
    nameAr: "فتاة أنمي خجولة",
    toneAr: "رقيق وخافت ومتردد",
    bestForAr: "الشخصيات الرومانسية والهادئة الخجولة",
    category: "girls",
    stylePrompt:
      "Studio anime dubbing: soft, shy, delicate young anime girl voice, gentle breathy timbre, slight tender hesitation, sweet warm vulnerability and quiet melodic phrasing",
    sampleText: "آه... <breath> أعني... شكراً جزيلاً لأنكَ انتظرتني اليوم. لم أكن أظن أنك ستأتي حقاً.",
  },
  {
    id: "anime_girl_tsundere",
    baseVoice: "Kore",
    nameAr: "فتاة أنمي مشاكسة",
    toneAr: "جريئة وسريعة الغضب اللطيف",
    bestForAr: "شخصيات التسونديري والكوميديا",
    category: "girls",
    stylePrompt:
      "Studio anime dubbing: feisty, sassy, playful tsundere anime girl voice, crisp bright snappy rhythm, quick dramatic switch from indignant scolding to flustered warm shyness",
    sampleText: "لا تفهمني خطأً! <breath> أنا لم أُعدَّ هذا من أجلك أبداً... فقط تبقّى مني الكثير فخُذه!",
  },
  {
    id: "anime_girl_kuudere",
    baseVoice: "Zephyr",
    nameAr: "فتاة أنمي هادئة وغامضة",
    toneAr: "بارد وناعم ومتزن",
    bestForAr: "الشخصيات الذكية الصامتة والغامضة",
    category: "girls",
    stylePrompt:
      "Studio anime dubbing: calm, cool, serene kuudere anime girl voice, silky hushed composure, unhurried poised tone with subtle hidden warmth and crystalline clarity",
    sampleText: "النتيجة كانت واضحة منذ البداية. لا داعي للقلق... سأُنهي الأمر بصمت.",
  },
  {
    id: "anime_girl_energetic",
    baseVoice: "Puck",
    nameAr: "فتاة أنمي حيوية جداً",
    toneAr: "مفعمة بالنشاط والضحك",
    bestForAr: "الشخصيات الفوضوية المرحة والمغامرات",
    category: "girls",
    stylePrompt:
      "Studio anime dubbing: hyper-cheerful, sparkling genki anime girl voice bursting with laughter, bubbly high bounce, fast energetic pacing and contagious sunny excitement",
    sampleText: "وااااو! وصلنا أخيراً! <laugh> تعال بسرعة، لنستكشف هذا المكان كلَّه قبل الغروب!",
  },
  {
    id: "magical_girl_spark",
    baseVoice: "Zephyr",
    nameAr: "بطلة سحرية مرحة",
    toneAr: "طفولي لامع ومتفائل",
    bestForAr: "مشاهد التحوّل وعوالم السحر اللطيفة",
    category: "girls",
    stylePrompt:
      "Studio anime voice acting: sparkling, exuberant young magical girl voice, crisp bright high register, joyful soaring excitement, pure optimistic warmth and animated dramatic timing",
    sampleText: "بِقُوّةِ الضّوءِ والنّجوم! <gasp> لن نَسمحَ لِلظّلامِ أن يُطفئَ أَحلامَنا أبداً!",
  },
  {
    id: "anime_heroine",
    baseVoice: "Kore",
    nameAr: "بطلة أنمي شجاعة",
    toneAr: "حازم وصافٍ ومؤثر",
    bestForAr: "البطلات المقاتلات وحوارات التحدي",
    category: "girls",
    stylePrompt:
      "Studio anime dubbing: determined, spirited young anime heroine voice, clear bright vocal projection, passionate courageous tone, strong emotional conviction, dramatic breath control and crisp phrasing",
    sampleText: "لَن أَتراجعَ خَطوةً واحدة! <breath> مهما اشتدّتِ الصّعاب، سَأحمي أَصدقائي حتّى النّهاية!",
  },
  {
    id: "anime_kunoichi",
    baseVoice: "Kore",
    nameAr: "مقاتلة نينجا واثقة",
    toneAr: "رشيق وحاد ومتماسك",
    bestForAr: "المقاتلات القويات وحوارات المعارك",
    category: "girls",
    stylePrompt:
      "Studio anime dubbing: poised, agile female ninja kunoichi voice, sleek confident focus, crisp tactical phrasing, strong resolute poise and calm fearless authority",
    sampleText: "انظر إلى سرعتي... <breath> معركة النينجا تُحسم في لحظة واحدة لا أكثر!",
  },
  {
    id: "gentle_princess",
    baseVoice: "Zephyr",
    nameAr: "أميرة ملكية رقيقة",
    toneAr: "عذب وراقٍ وحنون",
    bestForAr: "حكايات الأميرات والخيال الملكي",
    category: "girls",
    stylePrompt:
      "Studio fantasy dubbing: graceful, gentle royal anime princess voice, crystalline tender diction, heartfelt noble sincerity, soft soothing warmth and poetic pacing",
    sampleText: "أتمنى من أعماق قلبي أن يعمَّ السلام هذه المملكة من جديد، وأن لا يعود الحزن إلى أهلها.",
  },
  {
    id: "girl_warm_storyteller",
    baseVoice: "Kore",
    nameAr: "راوية دافئة",
    toneAr: "مخملي وهادئ وقريب",
    bestForAr: "القصص، الكتب الصوتية، والمحتوى العاطفي",
    category: "girls",
    stylePrompt:
      "Intimate warm young woman storyteller voice, velvety smooth timbre, soothing melodic flow, close-mic clarity and natural heartfelt pauses",
    sampleText: "في كل حكايةٍ صغيرة تختبئ ذكرى دافئة... تكفي وحدها لتبتسم عندما يهدأ المساء.",
  },
  {
    id: "girl_idol_pop",
    baseVoice: "Zephyr",
    nameAr: "نجمة بوب مشرقة",
    toneAr: "مبتسم وحيوي ولامع",
    bestForAr: "العروض المرحة والمقدمات الشبابية",
    category: "girls",
    stylePrompt:
      "Glossy, bright young pop-idol girl voice, cheerful rhythmic smile, sparkling upbeat stage charm, crisp youthful energy and lively cadence",
    sampleText: "مرحباً بالجميع! <laugh> شكراً لكم على تشجيعكم الرائع... هل أنتم جاهزون للعرض الأكبر الليلة؟",
  },

  // Anime Characters (Shonen / Ninja / Samurai / Rivals) (14)
  {
    id: "shonen_ninja_hero",
    baseVoice: "Puck",
    nameAr: "نينجا شاب متحمس",
    toneAr: "شبابي ناري وعنيد",
    bestForAr: "أبطال الشونين والنينجا (طابع ناروتو)",
    category: "anime",
    stylePrompt:
      "Studio Arabic anime dubbing: energetic, passionate young shonen anime ninja hero voice, slightly raspy youthful grit, loud enthusiastic determination, fearless fighting spirit, punchy breath accents and lively expressive pacing",
    sampleText: "اسمعني جيداً! <breath> أنا لا أُخلِفُ وَعدي أبداً، ويوماً ما سيعرف الجميع اسمي في هذه القرية!",
  },
  {
    id: "shadow_shinobi",
    baseVoice: "Fenrir",
    nameAr: "نينجا الظلال الخفي",
    toneAr: "سريع وخافت وحاد",
    bestForAr: "مهام التسلل والمطاردات السريعة",
    category: "anime",
    stylePrompt:
      "Studio anime dubbing: agile, stealthy shadow ninja voice, hushed focused intensity, razor-sharp clipped phrasing, controlled quiet breathing like speaking from rooftops at night",
    sampleText: "تحرّك بِصمت... <breath> الحُرّاسُ عندَ البوابةِ الشّمالية. أمامنا عشر ثوانٍ فقط.",
  },
  {
    id: "cool_rival_ninja",
    baseVoice: "Charon",
    nameAr: "نينجا منافس غامض",
    toneAr: "بارد وهادئ وحاد",
    bestForAr: "المنافسين الغامضين والمقاتلين المحترفين",
    category: "anime",
    stylePrompt:
      "Studio anime dubbing: cool, stoic, calm low-pitched anime rival ninja voice, composed quiet intensity, sharp controlled phrasing, subtle aloof confidence and dramatic stillness",
    sampleText: "لا تستهِن بي. لقد جئتُ إلى هنا لِهدفٍ واحدٍ فقط... ولن يمنعني أحدٌ من تحقيقه.",
  },
  {
    id: "wise_sensei",
    baseVoice: "Charon",
    nameAr: "المعلم الحكيم",
    toneAr: "دافئ ووقور ومتزن",
    bestForAr: "المدربين الكبار وأصحاب الحكمة في الأنمي",
    category: "anime",
    stylePrompt:
      "Studio anime dubbing: warm, calm, slightly weathered elderly anime martial arts sensei voice, relaxed wise cadence, gentle reassuring chuckles, deep thoughtful pauses and seasoned effortless authority",
    sampleText: "تذكّر دائماً يا بُني... <breath> القُوّة الحقيقية ليست في سرعة ضربتك، بل في ثبات قلبك وقت العاصفة.",
  },
  {
    id: "squad_captain",
    baseVoice: "Fenrir",
    nameAr: "قائد فرقة صارم",
    toneAr: "حازم وعسكري ومهيب",
    bestForAr: "القادة والأوامر الحاسمة في الأنمي",
    category: "anime",
    stylePrompt:
      "Studio anime dubbing: strict, disciplined elite squad captain voice, commanding sharp timbre, zero hesitation, brisk tactical pacing with steely authority and calm composure",
    sampleText: "استعِدّوا جميعاً. لا مجال للخطأ في هذه المهمّة... نفّذوا الخُطّة عند إشارتي.",
  },
  {
    id: "cheeky_anime_kid",
    baseVoice: "Puck",
    nameAr: "فتى أنمي مرح",
    toneAr: "فضولي وسريع الحركة",
    bestForAr: "الأطفال الأذكياء والمواقف الكوميدية",
    category: "anime",
    stylePrompt:
      "Studio anime dubbing: cheeky, bouncy young anime boy voice bursting with curiosity and excitement, playful mischievous grin in tone, bright fast nimble delivery",
    sampleText: "واو! هَل رأيتَ تِلك القفزة؟ <gasp> علّمني كيف فعلتَ ذلك الآن، أرجوك!",
  },
  {
    id: "anime_villain",
    baseVoice: "Fenrir",
    nameAr: "شرير أنمي درامي",
    toneAr: "عميق ومهيب ومظلم",
    bestForAr: "الخصوم الكبار والمشاهد المظلمة",
    category: "anime",
    stylePrompt:
      "Studio anime dubbing: deep, theatrical, menacing anime mastermind villain voice, resonant dark chest timbre, slow deliberate calculated cadence, chilling amused confidence",
    sampleText: "مُثيرٌ للاهتمام... <laugh> هل ظننتَ حقاً أن هذه القوة البسيطة تكفي لتغيير مصير العالم؟",
  },
  {
    id: "magical_fairy",
    baseVoice: "Zephyr",
    nameAr: "رفيقة سحرية",
    toneAr: "رقيق ومضيء وخيالي",
    bestForAr: "الكائنات الخيالية وعوالم السحر",
    category: "girls",
    stylePrompt:
      "Studio fantasy voice acting: airy, sparkling, whimsical tiny magical fairy companion voice, delicate high melody, gentle wonder and quick playful cadence",
    sampleText: "انظر هناك! خلف الأشجار الفضية... بدأت بوّابة النجوم تضيء من جديد!",
  },
  {
    id: "rage_shonen_hero",
    baseVoice: "Fenrir",
    nameAr: "بطل أنمي غاضب",
    toneAr: "منفجر وحماسي ومشتعل",
    bestForAr: "لحظات تجاوز الحدود والصراخ القتالي",
    category: "anime",
    stylePrompt:
      "Studio anime dubbing: explosive, raw passionate shonen anime protagonist breaking limits, fierce emotional grit, strained heroic determination and powerful roaring climaxes",
    sampleText: "لا تلمس أصدقائي! <breath> سأضع كل قوّتي في هذه الضربة... ولن أقبل بالهزيمة أبداً!",
  },
  {
    id: "lone_samurai",
    baseVoice: "Charon",
    nameAr: "ساموراي وحيد وقور",
    toneAr: "صلب ومختصر ورزين",
    bestForAr: "السيّافين المتجولين ومبارزات الهدوء",
    category: "anime",
    stylePrompt:
      "Studio anime dubbing: weathered, austere wandering samurai voice, spare heavy syllables, quiet fatalistic strength, low resonant stillness and blade-like precision",
    sampleText: "الريحُ تهدأ قبلَ المطر... <breath> أغمد سيفك، فهذا النزال انتهى قبل أن يبدأ.",
  },
  {
    id: "genius_detective_anime",
    baseVoice: "Charon",
    nameAr: "محقق أنمي عبقري",
    toneAr: "تحليلي وسريع البديهة",
    bestForAr: "الألغاز والحوارات الذكية السريعة",
    category: "anime",
    stylePrompt:
      "Studio anime dubbing: eccentric, razor-sharp young anime genius detective voice, brisk analytical calm, curious low cadence and subtle knowing smirk in delivery",
    sampleText: "هناك تفصيلٌ واحدٌ لم يلاحظه أحد... <breath> وبتغيير هذه القطعة وحدها، يظهر الجاني الحقيقي.",
  },
  {
    id: "confident_senpai",
    baseVoice: "Puck",
    nameAr: "مقاتل أنمي واثق (سنباي)",
    toneAr: "مسترخٍ وذكي وجذاب",
    bestForAr: "المعلمين الشباب والشخصيات الواثقة",
    category: "anime",
    stylePrompt:
      "Studio anime dubbing: charismatic, laid-back stylish anime senpai mentor voice, easy smiling confidence, playful teasing warmth shifting effortlessly into sharp battle focus",
    sampleText: "اهدأ قليلاً يا بطل! <laugh> أتعرف ما المشكلة؟ أنك تفكر أكثر من اللازم... راقب كيف أفعلها أنا.",
  },
  {
    id: "melancholic_anime_boy",
    baseVoice: "Zephyr",
    nameAr: "شاب أنمي هادئ وحزين",
    toneAr: "شاعري ومنكسر وناعم",
    bestForAr: "المشاهد الدرامية والمونولوج الداخلي",
    category: "anime",
    stylePrompt:
      "Studio anime dubbing: soft, reflective young anime boy voice carrying quiet longing and tender vulnerability, gentle sighing pauses and delicate emotional depth",
    sampleText: "أحياناً... <sigh> أتساءل إن كان بإمكاننا العودة إلى ذلك الصيف الهادئ ولو لمرّة واحدة.",
  },
  {
    id: "chaotic_anime_rival",
    baseVoice: "Puck",
    nameAr: "منافس أنمي ماكر وجريء",
    toneAr: "فوضوي وضاحك ومثير للتوتر",
    bestForAr: "المنافسين الغريبين والمواجهات المشوقة",
    category: "anime",
    stylePrompt:
      "Studio anime dubbing: wild, theatrical unhinged anime rival voice, sudden gleeful bursts of laughter, sharp dramatic pitch swings and thrilling unpredictable intensity",
    sampleText: "هاهاها! رائعٌ حقاً! <laugh> أخيراً وجدتُ خصماً يستحق أن أُخرج معه قوتي الحقيقية!",
  },

  // Heroes & Epic
  {
    id: "superhero_lead",
    baseVoice: "Fenrir",
    nameAr: "بطل خارق واثق",
    toneAr: "جهوري وملهم وشجاع",
    bestForAr: "مقدمات الأبطال والمشاهد الحماسية",
    category: "heroes",
    stylePrompt:
      "Cinematic dubbing: bold, inspiring superhero lead voice with commanding heroic baritone resonance, unwavering courage, crisp theatrical articulation and steady brave rhythm",
    sampleText: "حين يظن الجميع أن الأمل قد انتهى... عندها فقط يبدأ دورنا. قِف إلى جانبي، سننتصر!",
  },
  {
    id: "epic_knight",
    baseVoice: "Charon",
    nameAr: "فارس ملحمي",
    toneAr: "نبيل ومهيب ورزين",
    bestForAr: "الملاحم التاريخية وحكايات الفرسان",
    category: "heroes",
    stylePrompt:
      "Cinematic dubbing: noble, resonant medieval knight voice, honorable solemn gravitas, steady heroic pacing, commanding battlefield presence and rich chest depth",
    sampleText: "أُقسِمُ بشرفي وبحدّ هذا السّيف، أن أقف دِرعاً لهذه الأرض ما دام في صدري نَفَس.",
  },
  {
    id: "battle_announcer",
    baseVoice: "Puck",
    nameAr: "معلق معارك حماسي",
    toneAr: "صاخب ومتصاعد الطاقة",
    bestForAr: "البطولات والنزالات والعروض الرياضية",
    category: "heroes",
    stylePrompt:
      "High-energy anime tournament voice: explosive, electrifying battle announcer with soaring dramatic excitement, punchy high-tempo cadence, thrilling arena hype and vivid peaks",
    sampleText: "يا إلهي! أي هجمةٍ مُذهلةٍ هذه! <gasp> المقاتلان الآن في ذروة المواجهة وسط صيحات الجماهير!",
  },
  {
    id: "legend_narrator",
    baseVoice: "Charon",
    nameAr: "راوي أساطير",
    toneAr: "سينمائي عميق وملحمي",
    bestForAr: "إعلانات الأفلام والقصص الأسطورية",
    category: "heroes",
    stylePrompt:
      "Deep cinematic epic fantasy trailer narrator voice, dramatic low chest resonance, powerful slow pauses, mythic awe and grand classical storytelling scale",
    sampleText: "مُنذ آلاف السّنين... حين ساد الظّلام القارّات السّبع، ظهر فارسٌ واحدٌ ليُوقظ شُعلة النور الأخيرة.",
  },
  {
    id: "noble_lady",
    baseVoice: "Kore",
    nameAr: "سيدة نبيلة واثقة",
    toneAr: "راقٍ وحاسم وهادئ",
    bestForAr: "الملكات والشخصيات التاريخية الرفيعة",
    category: "heroes",
    stylePrompt:
      "Refined aristocratic noblewoman voice, poised graceful authority, unhurried melodic cadence, quiet steel behind velvet warmth and dignified classical diction",
    sampleText: "القراراتُ العظيمةُ لا تُتّخذُ بالصراخ، بل بالحِكمةِ والصّبرِ في اللحظةِ المناسبة.",
  },

  // Other Characters
  {
    id: "sci_fi_robot",
    baseVoice: "Zephyr",
    nameAr: "روبوت مستقبلي",
    toneAr: "دقيق ومحوسب وهادئ",
    bestForAr: "الخيال العلمي والمساعدين الآليين",
    category: "characters",
    stylePrompt:
      "Crisp, polite futuristic sci-fi AI android voice, clean rhythmic precise articulation, calm measured neutrality with subtle digital poise",
    sampleText: "تَمّ فحصُ الأنظمةِ بالكامل. نسبةُ الجاهزيّة مئة بالمئة. بانتظار أمرك التالي أيها القائد.",
  },
  {
    id: "noir_detective",
    baseVoice: "Charon",
    nameAr: "محقق غامض",
    toneAr: "أجش وهامس ومتأمل",
    bestForAr: "قصص التحقيق والغموض الكلاسيكي",
    category: "characters",
    stylePrompt:
      "Gravelly, hushed classic noir detective voice, brooding calm suspense, unhurried dry wit, intimate low delivery like a rainy midnight monologue",
    sampleText: "كانت ليلةً مُمطرة عندما طرق مكتبي... لم يكن يملك سوى ظرفٍ مختومٍ وسؤالٍ بلا إجابة.",
  },
  {
    id: "trickster_jester",
    baseVoice: "Puck",
    nameAr: "ماكر مسرحي",
    toneAr: "مشاكس ومرن وماكر",
    bestForAr: "الشخصيات الذكية الماكرة واللصوص الظرفاء",
    category: "characters",
    stylePrompt:
      "Theatrical, sly playful trickster voice, mischievous grin in tone, elastic pitch swings, clever amused pacing and dramatic sudden pauses",
    sampleText: "يا لها من خُطّةٍ مُحكمة... <laugh> سيكون من المُمتع جداً أن أُفسدها عليكم الآن!",
  },
  {
    id: "horror_whisper",
    baseVoice: "Fenrir",
    nameAr: "راوي رعب وهمس",
    toneAr: "متوتر وخافت ومريب",
    bestForAr: "حكايات الرعب والتشويق الليلي",
    category: "characters",
    stylePrompt:
      "Eerie, tense hushed suspense horror storyteller voice, low breathy whisper-like timbre, chilling slow pauses and creeping atmospheric dread",
    sampleText: "لا تلتفت خلفك الآن... <breath> الصوتُ الذي سمعتهُ عند النافذة لم يكن صوت الرياح.",
  },
  {
    id: "radio_host",
    baseVoice: "Puck",
    nameAr: "مذيع راديو حيوي",
    toneAr: "اجتماعي ومبتسم وجذاب",
    bestForAr: "الترفيه والبرامج الإذاعية والإعلانات",
    category: "characters",
    stylePrompt:
      "Charismatic, smiling upbeat radio host voice, warm punchy broadcast rhythm, effortless conversational flow and inviting energetic polish",
    sampleText: "يَسعد مساكم مُستمعينا الكرام! أهلاً بكم في ساعتنا الموسيقية والحكايات الخفيفة لهذا اليوم!",
  },
  {
    id: "mystic_sorceress",
    baseVoice: "Kore",
    nameAr: "ساحرة غامضة",
    toneAr: "شاعري وساحر ومهيب",
    bestForAr: "الفانتازيا وقراءات الأسرار القديمة",
    category: "characters",
    stylePrompt:
      "Enigmatic, melodic ancient sorceress voice, velvety smooth cadence, slow mystical phrasing filled with serene arcane wisdom and allure",
    sampleText: "كلُّ كلمةٍ تُنطق تحت ضوء القمر تتركُ أثراً لا يمحوه الزمن... اختر أُمنيتك بعناية.",
  },
  {
    id: "witty_comedian",
    baseVoice: "Puck",
    nameAr: "حكواتي ساخر",
    toneAr: "مرن ومرح وذكي",
    bestForAr: "الكوميديا والمقاطع القصيرة المسلية",
    category: "characters",
    stylePrompt:
      "Expressive, playful witty comedic storyteller voice, crisp comedic timing, warm amused chuckle and lively animated pitch changes",
    sampleText: "بصراحة، <laugh> قلتُ لنفسي سأستيقظ باكراً اليوم... فاستيقظتُ بعد الظهر لأتأكد أن الشمس ما زالت في مكانها!",
  },

  // Natural Base Voices (5)
  {
    id: "natural_kore",
    baseVoice: "Kore",
    nameAr: "كوري",
    toneAr: "دافئ وواضح",
    bestForAr: "السرد الإخباري والتقديم الاحترافي",
    category: "natural",
    sampleText: "مرحباً بكم في نشرة اليوم، نقدم لكم أبرز الأخبار والتقارير بوضوح وهدوء.",
  },
  {
    id: "natural_puck",
    baseVoice: "Puck",
    nameAr: "باك",
    toneAr: "حيوي ومشرق",
    bestForAr: "البودكاست والإعلانات الحماسية",
    category: "natural",
    sampleText: "أهلاً بكم! اليوم سنتشارك معكم أفكاراً بسيطة تصنع فرقاً كبيراً في يومكم.",
  },
  {
    id: "natural_charon",
    baseVoice: "Charon",
    nameAr: "شارون",
    toneAr: "عميق ورزين",
    bestForAr: "الأفلام الوثائقية والسرد الملحمي",
    category: "natural",
    sampleText: "في عمق الصحراء العربية، تروي الكثبان الذهبية قصصاً عمرها آلاف السنين.",
  },
  {
    id: "natural_fenrir",
    baseVoice: "Fenrir",
    nameAr: "فنرير",
    toneAr: "قوي ومعبّر",
    bestForAr: "القصص الدرامية والعروض السينمائية",
    category: "natural",
    sampleText: "لم تكن الرحلة سهلة أبداً، لكن الإرادة الصادقة كانت أقوى من كل عاصفة.",
  },
  {
    id: "natural_zephyr",
    baseVoice: "Zephyr",
    nameAr: "زيفير",
    toneAr: "هادئ وسلس",
    bestForAr: "المحتوى التعليمي والتأمل والكتب الصوتية",
    category: "natural",
    sampleText: "خذ نفساً عميقاً وامنح ذهنك لحظة من السكون والصفاء قبل أن تبدأ يومك.",
  },
];

export const EMOTION_OPTIONS = [
  { id: "default", label: "افتراضي", prompt: "" },
  { id: "excited", label: "متحمس وسعيد", prompt: "joyful, brightly excited and energized emotion" },
  { id: "angry", label: "غاضب ومشتعل", prompt: "fierce, fiery angry intensity with strong emotional bite" },
  { id: "sad", label: "حزين ومؤثر", prompt: "tender, melancholic sad vulnerability with heartfelt tremor" },
  { id: "fear", label: "متوتر وخائف", prompt: "anxious, breathless tense anticipation and unease" },
  { id: "smug", label: "واثق وساخر", prompt: "sly, confident amused smirk in tone" },
  { id: "whisper", label: "غامض وهامس", prompt: "intimate, hushed secretive whisper tone" },
];

export const PACE_OPTIONS = [
  { id: "default", label: "متوازن", prompt: "" },
  { id: "slow", label: "بطيء ومهيب", prompt: "slow deliberate dramatic pacing with lingering pauses" },
  { id: "fast", label: "سريع وحيوي", prompt: "brisk, punchy fast-paced energetic delivery" },
  { id: "building", label: "متصاعد درامياً", prompt: "gradually accelerating dramatic momentum building toward climax" },
];

export const PITCH_OPTIONS = [
  { id: "default", label: "طبيعية", prompt: "" },
  { id: "high", label: "حادة وشبابية", prompt: "higher youthful bright pitch register" },
  { id: "warm_mid", label: "دافئة متوسطة", prompt: "warm rounded natural mid-range register" },
  { id: "deep", label: "عميقة وجهورية", prompt: "deep resonant low chest voice register" },
];

export const ENERGY_OPTIONS = [
  { id: "default", label: "عادي", prompt: "" },
  { id: "soft", label: "قريب وهادئ", prompt: "close-mic soft intimate studio warmth" },
  { id: "theatrical", label: "مسرحي قوي", prompt: "bold theatrical projection with rich dynamic contrast" },
  { id: "battle", label: "حماسي قتالي", prompt: "explosive high-stakes anime battle cry energy" },
];

export const DICTION_OPTIONS = [
  { id: "default", label: "فصحى سينمائية", prompt: "polished Classical Arabic dubbing diction, crisp clear pronunciation" },
  { id: "documentary", label: "سرد وثائقي", prompt: "refined Modern Standard Arabic documentary narration" },
  { id: "egyptian", label: "مصرية طبيعية", prompt: "natural warm Egyptian Arabic conversational cadence" },
  { id: "gulf", label: "خليجية دافئة", prompt: "warm authentic Gulf Arabic conversational flow" },
  { id: "levantine", label: "شامية لطيفة", prompt: "friendly melodic Levantine Arabic conversational feel" },
];

export function buildSculptedStylePrompt(
  baseStyle: string,
  sculpt: VoiceSculptState,
): string {
  const parts: string[] = [];
  if (baseStyle.trim()) parts.push(baseStyle.trim());
  const emotion = EMOTION_OPTIONS.find((o) => o.id === sculpt.emotion)?.prompt;
  const pace = PACE_OPTIONS.find((o) => o.id === sculpt.pace)?.prompt;
  const pitch = PITCH_OPTIONS.find((o) => o.id === sculpt.pitch)?.prompt;
  const energy = ENERGY_OPTIONS.find((o) => o.id === sculpt.energy)?.prompt;
  const diction = DICTION_OPTIONS.find((o) => o.id === sculpt.diction)?.prompt;
  for (const piece of [emotion, pace, pitch, energy, diction]) {
    if (piece) parts.push(piece);
  }
  return parts.join(", ").slice(0, 580);
}

export const VOICE_STYLE_PRESETS = [
  {
    label: "وثائقي رصين",
    value: "Warm, measured documentary narrator with subtle pauses and clear Arabic diction",
  },
  {
    label: "قتال أنمي حاد",
    value: "Intense passionate anime battle monologue, sharp dramatic energy and rising emotion",
  },
  {
    label: "بودكاست ودي",
    value: "Relaxed, engaging podcast host speaking naturally and warmly",
  },
  {
    label: "سرد قصصي هادئ",
    value: "Gentle, intimate storyteller with soft cadence and calm breathing",
  },
];

export const VOCAL_CUES = [
  { label: "وقفة نفس", tag: "<breath>" },
  { label: "ضحكة خفيفة", tag: "<laugh>" },
  { label: "شهيق مفاجئ", tag: "<gasp>" },
  { label: "تنهد", tag: "<sigh>" },
  { label: "تأكيد عفوي", tag: "|نعم|" },
  { label: "استماع متفاعل", tag: "|أجل|" },
];

export interface DialogueTemplate {
  id: string;
  label: string;
  speakerOneName: string;
  speakerOnePersonaId: string;
  speakerTwoName: string;
  speakerTwoPersonaId: string;
  lines: Array<{ speaker: 1 | 2; text: string }>;
}

export const DIALOGUE_TEMPLATES: DialogueTemplate[] = [
  {
    id: "ninja_duel",
    label: "مواجهة نينجا",
    speakerOneName: "أكيرا",
    speakerOnePersonaId: "shonen_ninja_hero",
    speakerTwoName: "كايتو",
    speakerTwoPersonaId: "cool_rival_ninja",
    lines: [
      { speaker: 1, text: "توقّف مكانك يا كايتو! <breath> لن أسمح لك بالرحيل بهذه السهولة!" },
      { speaker: 2, text: "ما زلتَ تتكلّم كثيراً... هل تظن فعلاً أنك أصبحتَ أسرع مني؟" },
      { speaker: 1, text: "سأُثبتُ لك الآن! <gasp> لقد تدربتُ طوال العام من أجل هذه اللحظة!" },
      { speaker: 2, text: "حسناً إذاً... أَرِني ما لديك." },
    ],
  },
  {
    id: "anime_girl_hero",
    label: "فتاة أنمي وبطل",
    speakerOneName: "ميا",
    speakerOnePersonaId: "anime_girl_cute",
    speakerTwoName: "رين",
    speakerTwoPersonaId: "superhero_lead",
    lines: [
      { speaker: 1, text: "رين! انظر إلى السماء فوق المدينة... <gasp> هل بدأت البوابة تفتح حقاً؟" },
      { speaker: 2, text: "نعم. لكن لا تخافي يا ميا، ابقي خلفي وسأُبقي الطريق آمناً لكِ." },
      { speaker: 1, text: "لا، سأذهب معك! <laugh> أنا أيضاً أريد أن أحمي الجميع بجانبك!" },
    ],
  },
  {
    id: "sensei_lesson",
    label: "درس المعلم الحكيم",
    speakerOneName: "أكيرا",
    speakerOnePersonaId: "shonen_ninja_hero",
    speakerTwoName: "المعلم هيرو",
    speakerTwoPersonaId: "wise_sensei",
    lines: [
      { speaker: 1, text: "معلّمي! لماذا أُخفقُ كل مرة رغم أنني أتدرب أكثر من الجميع؟" },
      { speaker: 2, text: "هههه، |نعم| يا بني. <breath> لأنك تقاتل بعجلتك... لا بعقلك." },
      { speaker: 2, text: "أَغلِق عينيك واسمع صوت الريح، عندها ستجد طريقك." },
    ],
  },
  {
    id: "night_podcast",
    label: "بودكاست ليلي",
    speakerOneName: "رامي",
    speakerOnePersonaId: "radio_host",
    speakerTwoName: "سلمى",
    speakerTwoPersonaId: "natural_kore",
    lines: [
      { speaker: 1, text: "أهلاً بكم مستمعينا الكرام في ليلة جديدة من بودكاست صدى ورؤية!" },
      { speaker: 2, text: "يسعد مساك رامي... <laugh> اليوم لدينا موضوع قريب من قلب كل مبدع." },
      { speaker: 1, text: "تماماً، كيف نصنع صوتاً يحمل المشاعر الحقيقية دون أن يبدو آلياً؟" },
    ],
  },
];

export const LANGUAGE_OPTIONS = [
  { id: "auto", label: "تلقائي" },
  { id: "ar", label: "العربية" },
  { id: "en-US", label: "English" },
  { id: "fr-FR", label: "Français" },
];

export interface VideoInspiration {
  id: string;
  title: string;
  aspectRatio: VideoAspectRatio;
  duration: VideoDuration;
  image: string;
  prompt: string;
  caption: string;
}

export const VIDEO_INSPIRATIONS: VideoInspiration[] = [
  {
    id: "desert",
    title: "قافلة الغروب في الصحراء",
    aspectRatio: "16:9",
    duration: "10s",
    image: STUDIO_ASSETS.desertWide,
    caption: "16:9 · 10 ثوانٍ · عدسة سينمائية",
    prompt:
      "Cinematic wide-angle aerial tracking shot of a lone rider crossing sweeping Arabian desert dunes at golden hour, warm amber sunlight kicking up fine drifting sand particles, long deep shadows, smooth steady camera drift, anamorphic 35mm film aesthetic.",
  },
  {
    id: "courtyard",
    title: "فانوس المساء في الفناء العتيق",
    aspectRatio: "9:16",
    duration: "8s",
    image: STUDIO_ASSETS.courtyardVertical,
    caption: "9:16 · 8 ثوانٍ · لقطة عمودية",
    prompt:
      "Vertical 9:16 cinematic slow push-in inside a tranquil historic carved-stone courtyard at twilight, a suspended brass lantern swaying softly and casting warm shifting geometric light across limestone walls and gentle ripples over a reflective courtyard pool.",
  },
  {
    id: "coast",
    title: "أفق البحر والجروف الصخرية",
    aspectRatio: "16:9",
    duration: "10s",
    image: STUDIO_ASSETS.coastalWide,
    caption: "16:9 · 10 ثوانٍ · تصوير جوي",
    prompt:
      "Smooth high-altitude drone shot gliding parallel along dramatic Mediterranean limestone cliffs as deep slate-blue waves break gently below at dusk, soft warm gold light shimmering across the horizon, documentary cinema film grain.",
  },
];

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatTimecode(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
