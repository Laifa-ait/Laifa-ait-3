import { ArtisanLang } from "./shellAndHome";
import { ArtisanAdPack } from "../../types/artisanAds";
import { getArtisanLang } from "../../utils/artisanI18n";

export const ARTISAN_DASHBOARD_ADS_TRANSLATIONS: Record<ArtisanLang, Record<string, string>> = {
  fr: {
    "oa.ads.quality_heading": "Score de Qualité Olma Ads : {{score}}/100",
    "oa.ads.quality_desc_pre": "Un profil complet et bien noté apparaît prioritairement dans les résultats locaux",
    "oa.ads.quality_desc_strong": "sans surcoût",
    "oa.ads.quality_desc_post": ". Aucun registre de commerce requis.",
    "oa.ads.my_campaigns": "Mes campagnes ({{count}})",
    "oa.ads.no_campaigns": "Vous n'avez pas encore lancé de campagne de visibilité. Choisissez un pack ci-dessus pour apparaître en tête dans votre wilaya.",
    "oa.ads.st_active": "En diffusion",
    "oa.ads.st_pending": "En attente validation",
    "oa.ads.st_paused": "En pause",
    "oa.ads.st_ended": "Terminée",
    "oa.ads.st_rejected": "Refusée",
    "oa.ads.meta_line": "Wilayas : {{wilayas}} · Budget : {{budget}} · Score : {{score}}/100",
    "oa.ads.impressions": "Impressions",
    "oa.ads.clicks": "Clics",
    "oa.ads.leads": "Demandes",
    "oa.ads.resume": "Reprendre",
    "oa.ads.heading": "Mettre en avant mon profil d'artisan indépendant",
    "oa.ads.subheading": "Choisissez un budget adapté aux particuliers (CCP / BaridiMob) — pause possible à tout moment.",
    "oa.ads.recommended": "Recommandé",
    "oa.ads.target_wilayas": "Wilayas ciblées ({{count}}/3)",
    "oa.ads.add_wilaya_ph": "+ Ajouter une wilaya voisine...",
    "oa.ads.payment_ref_label": "Référence CCP / BaridiMob (facultatif lors de la demande)",
    "oa.ads.payment_ref_ph": "Ex: RIP / Reçu BaridiMob ou payer après confirmation",
    "oa.ads.selected_summary": "Montant sélectionné : {{amount}} pour {{days}} jour(s).",
    "oa.ads.activate_cta": "Activer « {{name}} » ({{amount}})",
    "oa.ads.err_max_wilayas": "Maximum 3 wilayas par campagne",
    "oa.ads.toast_created": "Campagne enregistrée ! Elle sera activée dès validation du règlement.",
    "oa.ads.err_create": "Impossible de créer la campagne",
    "oa.ads.toast_paused": "Campagne mise en pause",
    "oa.ads.toast_resumed": "Campagne relancée",
    "oa.ads.err_action": "Action impossible",
  },
  ar: {
    "oa.ads.quality_heading": "مؤشر جودة أولما أدز: {{score}}/100",
    "oa.ads.quality_desc_pre": "الملف المكتمل والحاصل على تقييم جيد يظهر في الصدارة بالنتائج المحلية",
    "oa.ads.quality_desc_strong": "دون أي تكلفة إضافية",
    "oa.ads.quality_desc_post": ". لا يُشترط سجل تجاري.",
    "oa.ads.my_campaigns": "حملاتي ({{count}})",
    "oa.ads.no_campaigns": "لم تطلق أي حملة ترويجية بعد. اختر إحدى الباقات أعلاه للظهور في مقدمة البحث في ولايتك.",
    "oa.ads.st_active": "قيد العرض",
    "oa.ads.st_pending": "بانتظار التأكيد",
    "oa.ads.st_paused": "متوقفة مؤقتاً",
    "oa.ads.st_ended": "منتهية",
    "oa.ads.st_rejected": "مرفوضة",
    "oa.ads.meta_line": "الولايات: {{wilayas}} · الميزانية: {{budget}} · الجودة: {{score}}/100",
    "oa.ads.impressions": "مرات الظهور",
    "oa.ads.clicks": "النقرات",
    "oa.ads.leads": "الطلبات",
    "oa.ads.resume": "استئناف",
    "oa.ads.heading": "إبراز ملفي كحرفي مستقل",
    "oa.ads.subheading": "اختر ميزانية مناسبة للأفراد (CCP / بريدي موب) — يمكنك الإيقاف المؤقت في أي وقت.",
    "oa.ads.recommended": "موصى به",
    "oa.ads.target_wilayas": "الولايات المستهدفة ({{count}}/3)",
    "oa.ads.add_wilaya_ph": "+ إضافة ولاية مجاورة...",
    "oa.ads.payment_ref_label": "مرجع الدفع CCP / بريدي موب (اختياري عند الطلب)",
    "oa.ads.payment_ref_ph": "مثال: وصل بريدي موب أو الدفع بعد التأكيد",
    "oa.ads.selected_summary": "المبلغ المختار: {{amount}} لمدة {{days}} يوم/أيام.",
    "oa.ads.activate_cta": "تفعيل « {{name}} » ({{amount}})",
    "oa.ads.err_max_wilayas": "الحد الأقصى 3 ولايات لكل حملة",
    "oa.ads.toast_created": "تم تسجيل الحملة! سيتم تفعيلها فور تأكيد الدفع.",
    "oa.ads.err_create": "تعذّر إنشاء الحملة",
    "oa.ads.toast_paused": "تم إيقاف الحملة مؤقتاً",
    "oa.ads.toast_resumed": "تم استئناف الحملة",
    "oa.ads.err_action": "تعذّر تنفيذ الإجراء",
  },
  en: {
    "oa.ads.quality_heading": "Olma Ads Quality Score: {{score}}/100",
    "oa.ads.quality_desc_pre": "A complete, well-rated profile ranks higher in local results",
    "oa.ads.quality_desc_strong": "at no extra cost",
    "oa.ads.quality_desc_post": ". No commercial registry required.",
    "oa.ads.my_campaigns": "My campaigns ({{count}})",
    "oa.ads.no_campaigns": "You haven't launched a visibility campaign yet. Pick a pack above to appear at the top in your wilaya.",
    "oa.ads.st_active": "Live",
    "oa.ads.st_pending": "Pending approval",
    "oa.ads.st_paused": "Paused",
    "oa.ads.st_ended": "Ended",
    "oa.ads.st_rejected": "Rejected",
    "oa.ads.meta_line": "Wilayas: {{wilayas}} · Budget: {{budget}} · Score: {{score}}/100",
    "oa.ads.impressions": "Impressions",
    "oa.ads.clicks": "Clicks",
    "oa.ads.leads": "Leads",
    "oa.ads.resume": "Resume",
    "oa.ads.heading": "Promote my independent craftsman profile",
    "oa.ads.subheading": "Choose an individual-friendly budget (CCP / BaridiMob) — pause anytime.",
    "oa.ads.recommended": "Recommended",
    "oa.ads.target_wilayas": "Targeted wilayas ({{count}}/3)",
    "oa.ads.add_wilaya_ph": "+ Add a neighboring wilaya...",
    "oa.ads.payment_ref_label": "CCP / BaridiMob reference (optional on request)",
    "oa.ads.payment_ref_ph": "E.g.: BaridiMob receipt or pay after confirmation",
    "oa.ads.selected_summary": "Selected amount: {{amount}} for {{days}} day(s).",
    "oa.ads.activate_cta": "Activate \"{{name}}\" ({{amount}})",
    "oa.ads.err_max_wilayas": "Maximum 3 wilayas per campaign",
    "oa.ads.toast_created": "Campaign submitted! It will go live once payment is verified.",
    "oa.ads.err_create": "Unable to create campaign",
    "oa.ads.toast_paused": "Campaign paused",
    "oa.ads.toast_resumed": "Campaign resumed",
    "oa.ads.err_action": "Action failed",
  },
};

const PACK_LOCALES: Record<
  string,
  Record<"ar" | "en", { name: string; tagline: string; benefits: string[] }>
> = {
  urgency_24h: {
    ar: {
      name: "ظهور طوارئ 24 ساعة",
      tagline: "مثالي لملء جدول عملك اليوم بسرعة",
      benefits: [
        "أولوية الظهور عند التصفية على « متاح / استعجالي »",
        "شارة « ممول · متاح اليوم »",
        "بدون الحاجة لسجل تجاري",
      ],
    },
    en: {
      name: "24h Urgent Spotlight",
      tagline: "Ideal to fill your schedule right away",
      benefits: [
        "Priority placement on 'Available / Urgent' filter",
        "Subtle 'Sponsored · Available today' badge",
        "No commercial registry required",
      ],
    },
  },
  lsa_express_3d: {
    ar: {
      name: "أولوية محلية 3 أيام",
      tagline: "جرّب استقبال اتصالات الزبائن في ولايتك بسعر مناسب",
      benefits: [
        "الظهور ضمن أفضل 3 حرفيين ممولين في مهنتك",
        "ترتيب معزّز بمؤشر جودة ملفك",
        "إحصائيات مباشرة للمشاهدات والنقرات والطلبات",
      ],
    },
    en: {
      name: "3-Day Local Top Rank",
      tagline: "Test client calls in your wilaya at a low price",
      benefits: [
        "Featured in the Top 3 Sponsored block for your trade",
        "Ranking boosted by your Quality Score",
        "Live views, clicks, and leads statistics",
      ],
    },
  },
  lsa_week_7d: {
    ar: {
      name: "باقة الولاية 7 أيام",
      tagline: "أفضل توازن بين التكلفة وعدد الاتصالات للحرفي المستقل",
      benefits: [
        "الظهور في الصدارة لمهنتك وحتى ولايتين",
        "أولوية في قائمة إعلانات أشغال الزبائن",
        "إيقاف واستئناف بنقرة واحدة من لوحة التحكم",
      ],
    },
    en: {
      name: "7-Day Wilaya Pack",
      tagline: "Best cost-to-leads ratio for independent craftsmen",
      benefits: [
        "Top 3 Sponsored in your trade across up to 2 wilayas",
        "Priority placement in the client job posts feed",
        "1-click pause and resume from your dashboard",
      ],
    },
  },
  lsa_month_30d: {
    ar: {
      name: "حضور محلي 30 يوماً",
      tagline: "ظهور متواصل طوال الشهر بأقل تكلفة يومية",
      benefits: [
        "صدارة متواصلة + أولوية على إعلانات الزبائن",
        "تغطية متعددة الولايات (حتى 3 ولايات مجاورة)",
        "متابعة كاملة لتكلفة كل طلب عرض سعر",
      ],
    },
    en: {
      name: "30-Day Local Presence",
      tagline: "Continuous all-month visibility at the lowest daily cost",
      benefits: [
        "Continuous Top 3 placement + job post priority",
        "Multi-wilaya coverage (up to 3 neighboring wilayas)",
        "Full tracking of cost per quote request",
      ],
    },
  },
};

export function localizeAdPack(pack: ArtisanAdPack, language?: string | null): ArtisanAdPack {
  const lang = getArtisanLang(language);
  if (lang === "fr") return pack;
  const translated = PACK_LOCALES[pack.id]?.[lang];
  if (!translated) return pack;
  return { ...pack, ...translated };
}
