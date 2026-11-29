import { ArtisanLang } from "./shellAndHome";

export interface LocalizedTradeEntry {
  name: Record<ArtisanLang, string>;
  description: Record<ArtisanLang, string>;
}

export const ARTISAN_TRADE_TRANSLATIONS: Record<string, LocalizedTradeEntry> = {
  "plomberie-chauffage": {
    name: { fr: "Plomberie & Chauffage", ar: "السباكة والتدفئة", en: "Plumbing & Heating" },
    description: {
      fr: "Dépannage fuites, installation sanitaire, chauffe-eau, chaudières et tuyauterie.",
      ar: "إصلاح التسربات، التجهيزات الصحية، سخانات المياه، المراجل والأنابيب.",
      en: "Leak repairs, sanitary fixtures, water heaters, boilers, and piping.",
    },
  },
  "electricite-batiment": {
    name: { fr: "Électricité du Bâtiment", ar: "كهرباء البناء", en: "Building Electrical" },
    description: {
      fr: "Mise aux normes électriques, câblage, tableaux, éclairage et dépannage urgent.",
      ar: "التأهيل الكهربائي، الكابلات، لوحات التوزيع، الإضاءة والإصلاح الاستعجالي.",
      en: "Electrical upgrades, wiring, breaker panels, lighting, and urgent repairs.",
    },
  },
  "climatisation-froid": {
    name: { fr: "Climatisation & Froid", ar: "التكييف والتبريد", en: "HVAC & Cooling" },
    description: {
      fr: "Pose, entretien, recharge gaz et réparation de climatiseurs split et multi-split.",
      ar: "تركيب، صيانة، شحن الغاز وإصلاح مكيفات السبليت والتبريد.",
      en: "Installation, maintenance, gas refill, and repair of split AC units.",
    },
  },
  "peinture-decoration": {
    name: { fr: "Peinture & Décoration", ar: "الدهان والديكور", en: "Painting & Decoration" },
    description: {
      fr: "Peinture intérieure, extérieure, enduit lissé, papier peint et finitions soignées.",
      ar: "دهان داخلي وخارجي، طلاء ناعم، ورق جدران وتشطيبات متقنة.",
      en: "Interior and exterior painting, smoothing plaster, wallpaper, and fine finishes.",
    },
  },
  "maconnerie-gros-oeuvre": {
    name: { fr: "Maçonnerie & Gros Œuvre", ar: "البناء والأشغال الكبرى", en: "Masonry & Structural Work" },
    description: {
      fr: "Murs, cloisons, dalles, rénovations structurelles et petites maçonneries.",
      ar: "بناء الجدران، الفواصل، البلاطات، التجديد الهيكلي وأعمال البناء.",
      en: "Walls, partitions, concrete slabs, structural renovations, and masonry.",
    },
  },
  "carrelage-faience": {
    name: { fr: "Carrelage & Faïence", ar: "التبليط والخزف", en: "Tiling & Ceramics" },
    description: {
      fr: "Pose de dalles sol, faïence murale, mosaïque, marbre et compact.",
      ar: "تركيب بلاط الأرضيات، الخزف الجداري، الفسيفساء والرخام.",
      en: "Floor tiles, wall ceramics, mosaic, marble, and porcelain installation.",
    },
  },
  "platerie-faux-plafonds": {
    name: { fr: "Plâtrerie & Faux Plafonds (BA13)", ar: "الجبس والأسقف المعلقة (BA13)", en: "Plastering & False Ceilings (BA13)" },
    description: {
      fr: "Faux plafonds décoratifs en BA13, cloisons amovibles, caissons LED et isolation phonique.",
      ar: "أسقف معلقة ديكورية BA13، قواطع، إنارة مخفية LED وعزل صوتي.",
      en: "Decorative BA13 ceilings, partitions, LED coves, and acoustic insulation.",
    },
  },
  "menuiserie-bois-alu-pvc": {
    name: { fr: "Menuiserie Bois, Alu & PVC", ar: "النجارة والخشب والألومنيوم وPVC", en: "Wood, Aluminum & PVC Joinery" },
    description: {
      fr: "Fenêtres, portes, rideaux roulants, cuisines sur mesure et dressings.",
      ar: "نوافذ، أبواب، ستائر كهربائية، مطابخ عصرية وخزائن حسب المقاس.",
      en: "Windows, doors, roller shutters, custom kitchens, and wardrobes.",
    },
  },
  "ferronnerie-serrurerie": {
    name: { fr: "Ferronnerie & Serrurerie", ar: "الحدادة والأقفال", en: "Ironwork & Locksmith" },
    description: {
      fr: "Barreaudages, portails fer forgé, garde-corps et ouverture de portes bloquées.",
      ar: "شبكات الحماية، البوابات الحديدية، الدرابزين وفتح الأبواب المغلقة.",
      en: "Security grilles, wrought iron gates, railings, and emergency door opening.",
    },
  },
  "reparation-electromenager": {
    name: { fr: "Réparation Électroménager", ar: "إصلاح الأجهزة الكهرومنزلية", en: "Appliance Repair" },
    description: {
      fr: "Dépannage à domicile de machines à laver, réfrigérateurs, fours et lave-vaisselle.",
      ar: "إصلاح الغسالات، الثلاجات، الأفران وغسالات الصحون في المنزل.",
      en: "In-home repair of washing machines, refrigerators, ovens, and dishwashers.",
    },
  },
  "etancheite-isolation": {
    name: { fr: "Étanchéité & Isolation", ar: "الكتامة والعزل المائي والحراري", en: "Waterproofing & Insulation" },
    description: {
      fr: "Étanchéité terrasse bitumineuse/liquide, toitures et traitement infiltrations.",
      ar: "عزل الأسطح والأسقف ومعالجة تسربات المياه والرطوبة.",
      en: "Terrace waterproofing, roofing protection, and leak treatment.",
    },
  },
  "jardinage-espaces-verts": {
    name: { fr: "Jardinage & Nettoyage Extérieur", ar: "البستنة وتنظيف المساحات الخارجية", en: "Gardening & Outdoor Cleaning" },
    description: {
      fr: "Élagage, tonte de pelouse, arrosage automatique et aménagement paysager.",
      ar: "تشذيب الأشجار، قص العشب، السقي الأوتوماتيكي وتنسيق الحدائق.",
      en: "Pruning, lawn mowing, automatic irrigation, and landscaping.",
    },
  },
};

export const ARTISAN_SPECIALTY_TRANSLATIONS: Record<string, { ar: string; en: string }> = {
  "Dépannage fuite d'eau": { ar: "إصلاح تسرب المياه", en: "Water leak repair" },
  "Installation chauffe-eau / chaudière": { ar: "تركيب سخان ماء / مرجل", en: "Water heater / boiler installation" },
  "Rénovation salle de bain": { ar: "تجديد الحمام", en: "Bathroom renovation" },
  "Débouchage canalisations": { ar: "تسليك القنوات والمجاري", en: "Drain unclogging" },
  "Installation robinetterie & sanitaires": { ar: "تركيب الحنفيات والأدوات الصحية", en: "Faucets & sanitary installation" },
  "Chauffage central & radiateurs": { ar: "التدفئة المركزية والمشعات", en: "Central heating & radiators" },
  "Dépannage court-circuit": { ar: "إصلاح التماس كهربائي", en: "Short-circuit repair" },
  "Installation tableau électrique": { ar: "تركيب لوحة كهربائية", en: "Electrical panel installation" },
  "Mise aux normes & terre": { ar: "التأهيل الكهربائي والتأريض", en: "Code compliance & earthing" },
  "Pose prises, interrupteurs & spots": { ar: "تركيب المقابس والمفاتيح والمصابيح", en: "Outlets, switches & spotlights" },
  "Éclairage LED intérieur & extérieur": { ar: "إضاءة LED داخلية وخارجية", en: "Indoor & outdoor LED lighting" },
  "Interphones & caméras de surveillance": { ar: "أجهزة الاتصال الداخلي وكاميرات المراقبة", en: "Intercoms & security cameras" },
  "Installation climatiseur split": { ar: "تركيب مكيف سبليت", en: "Split AC installation" },
  "Recharge gaz R410A / R32": { ar: "شحن غاز R410A / R32", en: "R410A / R32 gas refill" },
  "Nettoyage & désinfection split": { ar: "تنظيف وتعقيم المكيف", en: "AC cleaning & sanitization" },
  "Dépannage compresseur & fuites": { ar: "إصلاح الضاغط والتسربات", en: "Compressor & leak repair" },
  "Chambres froides & froid commercial": { ar: "غرف التبريد والتبريد التجاري", en: "Cold rooms & commercial cooling" },
  "Démontage et réinstallation": { ar: "فك وإعادة تركيب المكيف", en: "Removal & reinstallation" },
  "Peinture satinée / mate / vinyle": { ar: "دهان ساتيني / مطفي / فينيل", en: "Satin / matte / vinyl painting" },
  "Enduit de lissage & rebouchage": { ar: "المعجون والتنعيم وسد الشقوق", en: "Plaster smoothing & patching" },
  "Effets décoratifs (Stucco, Khayal, Sablé)": { ar: "طلاء ديكوري (ستوكو، خيال، رملي)", en: "Decorative effects (Stucco, Khayal, Sand)" },
  "Ravalement façade extérieure": { ar: "ترميم ودهان الواجهات الخارجية", en: "Exterior facade refurbishment" },
  "Pose papier peint & fresques": { ar: "تركيب ورق الجدران واللوحات", en: "Wallpaper & murals installation" },
  "Traitement anti-humidité": { ar: "معالجة الرطوبة", en: "Anti-humidity treatment" },
  "Montage murs en briques / parpaings": { ar: "بناء الجدران بالآجر والبلوك", en: "Brick & block wall building" },
  "Coulage dalle béton & chape": { ar: "صب الخرسانة والبلاطات", en: "Concrete slab & screed pouring" },
  "Ouverture mur porteur & IPN": { ar: "فتح الجدران الحاملة ودعامات IPN", en: "Load-bearing wall opening & steel beam" },
  "Crépissage & enduit ciment": { ar: "التلبيس والإسمنت", en: "Cement rendering & plastering" },
  "Clôtures & murets extérieurs": { ar: "الأسوار والجدران الخارجية", en: "Fences & outdoor walls" },
  "Démolition & évacuation gravats": { ar: "الهدم وإزالة الردم", en: "Demolition & debris removal" },
  "Pose carrelage grand format": { ar: "تركيب البلاط كبير الحجم", en: "Large-format tiling" },
  "Faïence cuisine & salle de bain": { ar: "خزف المطبخ والحمام", en: "Kitchen & bathroom wall tiles" },
  "Pose marbre & granit": { ar: "تركيب الرخام والغرانيت", en: "Marble & granite installation" },
  "Jointoiement & ragréage": { ar: "ملء الفواصل وتسوية الأرضية", en: "Grouting & floor leveling" },
  "Terrasses extérieures & escaliers": { ar: "تبليط الشرفات والسلالم", en: "Outdoor terraces & stairs" },
  "Plinthes & seuils de portes": { ar: "الحواف وعتبات الأبواب", en: "Baseboards & door thresholds" },
  "Faux plafond placo BA13 moderne": { ar: "سقف معلق عصري BA13", en: "Modern BA13 false ceiling" },
  "Gorges lumineuses & caissons LED": { ar: "تجاويف الإضاءة المخفية LED", en: "LED light coves & bulkheads" },
  "Cloisons de séparation BA13": { ar: "قواطع جبسية BA13", en: "BA13 partition walls" },
  "Plâtre projeté & moulures classiques": { ar: "جبس مرشوش وزخارف كلاسيكية", en: "Sprayed plaster & moldings" },
  "Isolation acoustique & thermique": { ar: "العزل الصوتي والحراري", en: "Acoustic & thermal insulation" },
  "Habillage mural & niches TV": { ar: "تغليف الجدران وديكور التلفاز", en: "Wall cladding & TV units" },
  "Fenêtres & baies vitrées Alu/PVC": { ar: "نوافذ وواجهات ألومنيوم وPVC", en: "Aluminum/PVC windows & sliding doors" },
  "Fabrication portes bois massif & blindées": { ar: "صناعة الأبواب الخشبية والمصفحة", en: "Solid wood & armored doors" },
  "Cuisine équipée sur mesure": { ar: "مطابخ مجهزة حسب الطلب", en: "Custom fitted kitchens" },
  "Dressings & placards intégrés": { ar: "خزائن ملابس مدمجة", en: "Built-in closets & wardrobes" },
  "Rideaux roulants électriques / manuels": { ar: "ستائر كهربائية ويدوية", en: "Electric & manual roller shutters" },
  "Réparation serrures & charnières": { ar: "إصلاح الأقفال والمفصلات", en: "Lock & hinge repair" },
  "Portails fer forgé & coulissants": { ar: "بوابات حديدية ومنزلقة", en: "Wrought iron & sliding gates" },
  "Barreaudage de fenêtres de sécurité": { ar: "قضبان حماية النوافذ", en: "Window security bars" },
  "Garde-corps escaliers & balcons": { ar: "درابزين السلالم والشرفات", en: "Stair & balcony railings" },
  "Ouverture de porte urgente & blindage": { ar: "فتح الأبواب العاجل وتصفيحها", en: "Emergency door opening & reinforcement" },
  "Changement de cylindre & serrure": { ar: "تغيير الأسطوانة والقفل", en: "Cylinder & lock replacement" },
  "Structures métalliques & hangars": { ar: "هياكل معدنية ومستودعات", en: "Metal structures & warehouses" },
  "Réparation lave-linge & sèche-linge": { ar: "إصلاح الغسالات والنشافات", en: "Washer & dryer repair" },
  "Dépannage réfrigérateur & congélateur": { ar: "إصلاح الثلاجات والمجمدات", en: "Fridge & freezer repair" },
  "Réparation four électrique / cuisinière": { ar: "إصلاح الأفران والطباخات", en: "Oven & stove repair" },
  "Diagnostic carte électronique": { ar: "فحص وإصلاح البطاقة الإلكترونية", en: "Electronic board diagnostics" },
  "Réparation lave-vaisselle": { ar: "إصلاح غسالات الصحون", en: "Dishwasher repair" },
  "Changement de pièces d'origine": { ar: "تغيير قطع الغيار الأصلية", en: "Original parts replacement" },
  "Étanchéité terrasse paxaluminium / bitume": { ar: "عزل الأسطح بالزفت وباكس ألومنيوم", en: "Bitumen & aluminum terrace waterproofing" },
  "Résine polyuréthane liquide": { ar: "راتنج البولي يوريثان السائل", en: "Liquid polyurethane resin" },
  "Traitement infiltrations de toiture": { ar: "معالجة تسربات الأسقف", en: "Roof leak treatment" },
  "Isolation thermique sous toiture": { ar: "العزل الحراري تحت السقف", en: "Under-roof thermal insulation" },
  "Cuvelage sous-sol & caves": { ar: "عزل الأقبية والطوابق السفلية", en: "Basement waterproofing" },
  "Pente & évacuation des eaux pluviales": { ar: "ميلان وتصريف مياه الأمطار", en: "Slope & rainwater drainage" },
  "Tonte pelouse & désherbage": { ar: "قص العشب وإزالة الأعشاب الضارة", en: "Lawn mowing & weeding" },
  "Taille de haies & élagage arbres": { ar: "تقليم السياج وتشذيب الأشجار", en: "Hedge trimming & tree pruning" },
  "Installation arrosage automatique": { ar: "تركيب السقي الأوتوماتيكي", en: "Automatic irrigation setup" },
  "Plantation arbustes, fleurs & gazon": { ar: "غرس الشجيرات والأزهار والعشب", en: "Shrub, flower & turf planting" },
  "Nettoyage haute pression terrasses": { ar: "تنظيف الأسطح بالضغط العالي", en: "High-pressure terrace cleaning" },
  "Entretien périodique résidences": { ar: "صيانة دورية للحدائق والإقامات", en: "Periodic residential maintenance" },
};
