// Texts of the "lumiere" ad pages, one entry per offer id (edit here, not in lumiere-landing.tsx).
// An offer with landing "lumiere" but no entry here gets the plain default texts.

export type LumiereContent = {
  // Small French line under the Arabic title.
  subtitleFr: string
  // One short sentence under the price: what the customer gets.
  promise: string
  // The two halves of the day/night band (right = first, left = second in Arabic reading order).
  pair?: { a: { label: string; title: string }; b: { label: string; title: string }; together: string }
  // Text next to the big poster picture.
  giftTitle: string
  giftText: string
  occasions: string[]
  // Real product photos shown under "شنو غادي يوصلك" instead of the text list (optional).
  photos?: { src: string; alt: string }[]
  // Picture shown before the top video plays (defaults to the offer image).
  heroPoster?: string
  // Picture next to the gift text (defaults to the offer image; hidden when that is already the top picture).
  giftImage?: string
  // Page colours (defaults: night navy, sun gold, cool white). ink = titles, buttons and lines.
  theme?: { ink: string; gold: string; snow: string; heroBg: string }
  faq: { q: string; a: string }[]
}

const COMMON_FAQ = (fee: number) => [
  {
    q: "شحال التوصيل؟",
    a: fee ? `التوصيل ${fee} درهم لجميع المدن ديال المغرب، كتخلصيه مع الطلبية.` : "التوصيل مجاني لجميع المدن ديال المغرب.",
  },
  { q: "إمتى غادي توصلني الطلبية؟", a: "عادةً بين 24 و 72 ساعة حسب المدينة ديالك." },
  { q: "كيفاش نخلص؟", a: "كتخلصي نقداً للموزع ملي توصلك الطلبية. ماكاين حتى دفع مسبق." },
  { q: "واش غادي تتاصلو بيا؟", a: "إيه، كنتاصلو بيك فالهاتف باش نأكدو معاك الطلب والعنوان قبل الإرسال." },
]

const BY_ID: Record<number, (fee: number) => LumiereContent> = {
  // Couple necklace sun & moon (2 necklaces: the sun for her, the moon for him).
  220: (fee) => ({
    subtitleFr: "Collier de couple · Soleil & Lune",
    promise: "جوج سلاسل فطلب واحد: وحدة ليك ووحدة ليه.",
    pair: {
      a: { label: "ليك", title: "الشمس" },
      b: { label: "ليه", title: "القمر" },
      together: "ملي كتجمعو، كيتكملو فقلادة وحدة.",
    },
    giftTitle: "هدية كتبقى",
    giftText: "نتي الشمس ديالو وهو القمر ديالك. هديها ليه وخلي كل واحد فيكم يلبس النص ديالو.",
    occasions: ["عيد الحب", "عيد الميلاد", "الخطوبة", "الذكرى ديالكم"],
    heroPoster: "/offres/collier-amitie/hero-poster.webp",
    photos: [
      { src: "/offres/collier-amitie/photo-1.webp", alt: "Collier soleil et collier lune portés sur deux mains" },
      { src: "/offres/collier-amitie/photo-2.webp", alt: "Les pendentifs soleil et lune qui s'assemblent" },
    ],
    faq: [
      { q: "شحال من سلسلة كاينة فالطلب؟", a: "الطلب الواحد فيه جوج سلاسل: سلسلة الشمس ليك وسلسلة القمر ليه." },
      ...COMMON_FAQ(fee),
    ],
  }),

  // Set of 2 gold rings for women (worn together), adjustable, in the Elarain box.
  221: (fee) => ({
    subtitleFr: "Set de 2 bagues dorées",
    promise: "جوج خواتم فطلب واحد، كيتلبسو مع بعضهم ولا كل واحد بوحدو. كيتعدلو على قد صبعك.",
    giftTitle: "ليك ولا هدية",
    giftText: "خاتم بحجرة بيضاء كبيرة وخاتم بحجيرات صغار، كيكمّلو بعضهم. خديهم لراسك، ولا هديهم لشي وحدة عزيزة عليك.",
    occasions: ["عيد الميلاد", "عيد الحب", "الخطوبة", "هدية لراسك"],
    heroPoster: "/offres/bague-set/hero-poster.webp",
    photos: [
      { src: "/offres/bague-set/rings-close.webp", alt: "Les deux bagues dorées dans leur écrin" },
      { src: "/offres/bague-set/packaging.webp", alt: "La boîte, la carte et la pochette Elarain" },
    ],
    theme: { ink: "#3d2a1c", gold: "#b8892f", snow: "#fbf8f3", heroBg: "#efe9df" },
    faq: [
      { q: "شحال من خاتم كاين فالطلب؟", a: "الطلب الواحد فيه جوج خواتم ذهبيين: الخاتم بالحجرة الكبيرة والخاتم بالحجيرات الصغار." },
      { q: "واش كيجيو على قد صبعي؟", a: "إيه، الخواتم كيتعدلو، كتحليهم ولا كتزيريهم شوية حتى يجيو على قد صبعك." },
      { q: "واش نقدر نهديه لمراتي ولا لخطيبتي؟", a: "إيه، كيوصلو فعلبة هدية واجدين باش تهديهم." },
      ...COMMON_FAQ(fee),
    ],
  }),
}

export function lumiereContent(id: number, fee: number): LumiereContent {
  const make = BY_ID[id]
  if (make) return make(fee)
  return {
    subtitleFr: "Elarain Jewelry",
    promise: "مجوهرات مختارة بعناية، كتوصلك حتى لباب الدار.",
    giftTitle: "هدية كتبقى",
    giftText: "هدية زوينة ليك ولا لشي حد عزيز عليك.",
    occasions: ["عيد الميلاد", "النجاح", "بلا مناسبة"],
    faq: COMMON_FAQ(fee),
  }
}
