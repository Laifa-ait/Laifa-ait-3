import { ArtisanLang } from "./shellAndHome";
import { getArtisanLang } from "../../utils/artisanI18n";

const BADGE_MAP: Record<string, { ar: string; en: string }> = {
  "Urgence 24/7": { ar: "طوارئ 24/7", en: "24/7 Urgent" },
  "Sécurité & Normes": { ar: "السلامة والمعايير", en: "Safety & Standards" },
  "Confort Été / Hiver": { ar: "راحة صيفاً وشتاءً", en: "Year-Round Comfort" },
  "Finitions Soignées": { ar: "تشطيبات متقنة", en: "Fine Finishes" },
  "Sur-mesure": { ar: "حسب المقاس", en: "Custom-Made" },
  "BTP Solide": { ar: "بناء متين", en: "Solid Construction" },
  "Design & Marbre": { ar: "تصميم ورخام", en: "Design & Marble" },
  "Intervention Rapide": { ar: "تدخل سريع", en: "Fast Response" },
};

const PRESET_MAP: Record<string, { ar: string; en: string }> = {
  "Fuite d'eau urgente": { ar: "تسرب مياه طارئ", en: "Urgent water leak" },
  "Installation / Réparation chauffe-bain": { ar: "تركيب / تصليح سخان الماء", en: "Water heater install / repair" },
  "Débouchage canalisations & WC": { ar: "تسليك المجاري والمرحاض", en: "Drain & toilet unclogging" },
  "Rénovation salle de bain complète": { ar: "تجديد كامل للحمام", en: "Full bathroom renovation" },
  "Chauffage central & radiateurs": { ar: "التدفئة المركزية والرادياتور", en: "Central heating & radiators" },
  "Panne électrique / Court-circuit": { ar: "عطل كهربائي / تماس كهربائي", en: "Power outage / short-circuit" },
  "Remplacement tableau électrique & disjoncteur": { ar: "تغيير اللوحة الكهربائية والقاطع", en: "Electrical panel & breaker replacement" },
  "Pose prises, interrupteurs & luminaires": { ar: "تركيب المآخذ والمفاتيح والإنارة", en: "Outlets, switches & lighting install" },
  "Mise aux normes & piquet de terre": { ar: "التطابق مع المعايير والتأريض", en: "Code compliance & earthing" },
  "Installation interphone & caméras": { ar: "تركيب الأنترفون والكاميرات", en: "Intercom & CCTV installation" },
  "Installation climatiseur split": { ar: "تركيب مكيف هواء سبليت", en: "Split AC installation" },
  "Recharge gaz & détection fuite": { ar: "شحن الغاز وكشف التسرب", en: "Gas refill & leak detection" },
  "Nettoyage & désinfection split": { ar: "تنظيف وتعقيم المكيف", en: "AC cleaning & sanitization" },
  "Dépannage compresseur & bruit anormal": { ar: "تصليح الضاغط والصوت غير الطبيعي", en: "Compressor repair & abnormal noise" },
  "Démontage & réinstallation": { ar: "فك وإعادة تركيب المكيف", en: "Dismantling & reinstallation" },
  "Peinture intérieure appartement complet": { ar: "طلاء داخلي لشقة كاملة", en: "Full apartment interior painting" },
  "Enduit de lissage & rebouchage": { ar: "معجون التنعيم وترميم الشقوق", en: "Smoothing plaster & patching" },
  "Effets décoratifs (Stucco / Khayal / Sablé)": { ar: "دهانات ديكورية (ستوكو / خيال / رملي)", en: "Decorative finishes (Stucco / Khayal)" },
  "Ravalement façade extérieure": { ar: "تجديد وطلاء الواجهة الخارجية", en: "Exterior facade refurbishment" },
  "Traitement humidité & peinture étanche": { ar: "معالجة الرطوبة والطلاء العازل", en: "Damp treatment & waterproof paint" },
  "Pose fenêtres & baies vitrées aluminium / PVC": { ar: "تركيب نوافذ وواجهات ألمنيوم / PVC", en: "Aluminum / PVC windows & sliding doors" },
  "Placards & dressing sur-mesure": { ar: "خزائن وغرف ملابس حسب المقاس", en: "Custom closets & walk-in wardrobes" },
  "Installation porte d'entrée blindée": { ar: "تركيب باب مدخل مصفح", en: "Armored entry door installation" },
  "Conception meubles de cuisine": { ar: "تصميم وتركيب أثاث المطبخ", en: "Custom kitchen cabinetry" },
  "Réparation volet roulant électrique": { ar: "تصليح الستار الكهربائي", en: "Electric roller shutter repair" },
  "Montage cloisons & murs en briques": { ar: "بناء الجدران والقواطع بالآجر", en: "Brick walls & partitions" },
  "Coulage dalle & chape béton": { ar: "صب البلاطة والأرضية الخرسانية", en: "Concrete slab & screed pouring" },
  "Faux plafond plâtre BA13": { ar: "سقف مستعار جبس BA13", en: "BA13 drywall suspended ceiling" },
  "Ouverture mur porteur": { ar: "فتح جدار حامل", en: "Load-bearing wall opening" },
  "Démolition & évacuation de gravats": { ar: "الهدم وإخلاء الأنقاض", en: "Demolition & rubble removal" },
  "Pose carrelage grand format 60x60 / 60x120": { ar: "تركيب بلاط كبير الحجم 60×60 / 60×120", en: "Large-format tiling 60x60 / 60x120" },
  "Faïence salle de bain & cuisine": { ar: "تركيب الفايونس للحمام والمطبخ", en: "Bathroom & kitchen wall tiles" },
  "Pose marbre & granit décoratif": { ar: "تركيب الرخام والغرانيت الديكوري", en: "Decorative marble & granite" },
  "Terrasses extérieures antidérapantes": { ar: "بلاط الشرفات الخارجية المضاد للانزلاق", en: "Anti-slip outdoor terraces" },
  "Ragréage sol & jointoiement résine": { ar: "تسوية الأرضية وفواصل الإيبوكسي", en: "Floor leveling & resin grouting" },
  "Ouverture porte claquée / fermée à clé": { ar: "فتح باب مغلق أو مقفل بالمفتاح", en: "Locked / slammed door opening" },
  "Remplacement canon & serrure multipoints": { ar: "تغيير الأسطوانة والقفل متعدد النقاط", en: "Cylinder & multipoint lock change" },
  "Blindage de porte existante": { ar: "تصفيح باب موجود", en: "Existing door armoring" },
  "Dépannage rideau métallique commerce": { ar: "تصليح الستار المعدني للمحلات", en: "Shop metal shutter repair" },
  "Installation verrou de sécurité": { ar: "تركيب قفل أمان إضافي", en: "Security deadbolt installation" },
};

export function localizeBookingBadge(badge: string, language?: string | null): string {
  const lang: ArtisanLang = getArtisanLang(language);
  if (lang === "fr") return badge;
  return BADGE_MAP[badge]?.[lang] || badge;
}

export function localizeBookingPreset(preset: string, language?: string | null): string {
  const lang: ArtisanLang = getArtisanLang(language);
  if (lang === "fr") return preset;
  return PRESET_MAP[preset]?.[lang] || preset;
}
