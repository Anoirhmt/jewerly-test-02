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
    faq: [
      { q: "شحال من سلسلة كاينة فالطلب؟", a: "الطلب الواحد فيه جوج سلاسل: سلسلة الشمس ليك وسلسلة القمر ليه." },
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
