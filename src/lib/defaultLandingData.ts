import { LandingWebsiteSettings } from '../types/landing';

export const DEFAULT_WEBSITE_DATA: LandingWebsiteSettings = {
  hero: {
    title: "من الطلب إلى التشغيل.. أتمتة كاملة لمطعمك",
    subtitle: "أول نظام سحابي متكامل يربط بين زبائنك، كاشير المطعم، خطوط المطبخ، ميزان المخازن، والتقارير المالية في منظومة ذكية واحدة تعمل حتى بدون إنترنت!",
    ctaText: "جرب الديمو التفاعلي 📝",
    ctaUrl: "/login",
    secondaryText: "",
    secondaryUrl: "/login",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-kitchen-chef-preparing-a-fresh-vegetable-salad-40487-large.mp4",
    imageUrl: "https://images.unsplash.com/photo-1552566626-52f8b828add9?q=80&w=1200&auto=format&fit=crop",
    badges: ["جديد: نظام طلبات ذاتي", "مزامنة لحظية للمخازن", "يعمل 100% أوفلاين"]
  },
  features: {
    enabled: true,
    items: [
      {
        id: "feat1",
        icon: "Smartphone",
        title: "كاشير ذكي فائق السرعة",
        description: "واجهة بيع سهلة الاستخدام تدعم المدفوعات والـ QR وخيارات التوصيل والطاولات في ثوانٍ معدودة.",
        order: 0
      },
      {
        id: "feat2",
        icon: "TrendingUp",
        title: "إدارة المخزون بالجرام والمللي",
        description: "تحديث تلقائي لمستويات المواد الخام مع كل طلب يتم بيعه، مع تنبيهات ذكية عند قرب نفاد المكونات.",
        order: 1
      },
      {
        id: "feat3",
        icon: "MessageSquare",
        title: "محادثات الزبائن وتلقي الطلبات",
        description: "ربط مباشر مع الزبائن لتلقي آرائهم وحل مشكلاتهم مع دعم العروض التسويقية الذكية المستهدفة.",
        order: 2
      }
    ]
  },
  workflow: {
    enabled: true,
    title: "دورة حياة الطلب الذكي",
    subtitle: "شاهد كيف يتدفق الطلب الواحد لينسق كافة أطراف التشغيل بمطعمك في أجزاء من الثانية",
    steps: [
      {
        id: "step1",
        title: "العميل يطلب",
        subtitle: "عبر الـ QR أو كود الطاولة أو من المنزل",
        icon: "Users",
        order: 0
      },
      {
        id: "step2",
        title: "الكاشير / الـ POS",
        subtitle: "تأكيد فوري وتحديث حالة الصالة",
        icon: "ShoppingBag",
        order: 1
      },
      {
        id: "step3",
        title: "شاشات المطبخ KDS",
        subtitle: "تلقي المكونات والتحضير الفوري",
        icon: "ChefHat",
        order: 2
      },
      {
        id: "step4",
        title: "المخازن الذكية",
        subtitle: "خصم تلقائي للمكونات بالجرام من الوصفة",
        icon: "Package",
        order: 3
      },
      {
        id: "step5",
        title: "التقارير المالية والأرباح",
        subtitle: "حساب أرباح الطلب وصافي الدخل لحظياً",
        icon: "TrendingUp",
        order: 4
      }
    ]
  },
  statistics: {
    enabled: true,
    title: "أرقام تتحدث عن كفاءة التشغيل",
    items: [
      {
        id: "stat1",
        label: "إجمالي الطلبات المنجزة",
        value: "+٢,٥٠٠,٠٠٠",
        trend: "+٢٤%"
      },
      {
        id: "stat2",
        label: "العملاء النشطون يومياً",
        value: "+١٥,٠٠٠",
        trend: "+١٨%"
      },
      {
        id: "stat3",
        label: "معدل استقرار الخدمة Uptime",
        value: "٩٩.٩٩%",
        trend: "مستقر"
      },
      {
        id: "stat4",
        label: "المطاعم المشتركة حالياً",
        value: "+٤٥٠",
        trend: "+١٢%"
      }
    ]
  },
  offline: {
    enabled: true,
    title: "شبكة ضعيفة؟ لا إنترنت؟ لا مشكلة على الإطلاق!",
    subtitle: "يدعم نظام ليفورا العمل بكامل طاقته التشغيلية بدون إنترنت. تتم مزامنة البيانات تلقائياً بمجرد عودة الاتصال لضمان استقرار مطعمك.",
    benefits: [
      "حفظ الفواتير والطلبات محلياً بدون فقدان أي تفاصيل",
      "تشغيل شاشات المطبخ عبر الشبكة المحلية بالكامل وبكل كفاءة",
      "تنبيه ذكي بحالة الاتصال ومزامنة تلقائية صامتة ومؤمنة"
    ],
    comparisonCards: [
      {
        title: "شاشات الكاشير والمبيعات",
        standardText: "تتوقف الشاشات تماماً ويمتنع الكاشير عن تسجيل أي طلب جديد.",
        ordexaText: "يستمر البيع والتسجيل كالمعتاد مع تخزين الفواتير محلياً وتحديثات سلسة."
      },
      {
        title: "إرسال الطلبات إلى المطبخ",
        standardText: "يضطر الموظف لنقل الطلبات يدوياً للمطبخ بورقة وقلم.",
        ordexaText: "تطير الطلبات للشاشات لاسلكياً كالمعتاد بفضل شبكة النظير للنظير المحلية."
      }
    ]
  },
  testimonials: {
    enabled: true,
    title: "شركاء النجاح يروون قصصهم",
    subtitle: "كيف ساهم ليفورا في مضاعفة أرباح وضبط تشغيل مئات المطاعم حول العالم العربي",
    items: [
      {
        id: "test1",
        name: "م. أحمد عبد الرحمن",
        company: "سلسلة مطاعم برجر هافن",
        role: "المدير التنفيذي",
        avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=150&auto=format&fit=crop",
        content: "أنقذ ليفورا فرعين كاملين لدينا من التوقف أثناء انقطاع كابل الإنترنت الرئيسي. الخدمة استمرت بنسبة 100٪ وتمت المزامنة فوراً دون خسارة فاتورة واحدة!"
      },
      {
        id: "test2",
        name: "أ. سارة المسلم",
        company: "كافيه لوفت للنخبة",
        role: "المؤسس والشريك الإداري",
        avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=150&auto=format&fit=crop",
        content: "برنامج الكاشير والـ QR المدمج جعل دورة حياة الطلب فائقة السرعة، وزادت مبيعات التوصيل والطلبات المحلية بنسبة 35٪ بفضل المزامنة اللحظية مع المطبخ والمخازن!"
      }
    ]
  },
  cta: {
    title: "انقل إدارة مطعمك إلى العصر الذكي اليوم",
    description: "انضم إلى مئات المطاعم التي تستخدم ليفورا لمضاعفة الكفاءة وزيادة الأرباح. سجل فرعك الآن وابحث عن التميز.",
    buttonText: "جرب الديمو التفاعلي 📝",
    buttonUrl: "/login"
  },
  seo: {
    metaTitle: "ليفورا - نظام إدارة وتشغيل المطاعم الذكي السحابي والأوفلاين",
    metaDescription: "نظام ليفورا لإدارة المطاعم و الكاشير والمبيعات وشاشات المطبخ والمخازن والتقارير المالية في منظومة سحابية واحدة تعمل حتى بدون إنترنت",
    keywords: "مطعم, كاشير المطاعم, برنامج نقاط البيع, KDS, إدارة المخازن, نظام الكاشير الذكي, ليفورا",
    ogImage: "https://images.unsplash.com/photo-1552566626-52f8b828add9?q=80&w=1200&auto=format&fit=crop",
    favicon: "/favicon.ico"
  },
  appearance: {
    primaryColor: "#4361EE",
    secondaryColor: "#7F00FF",
    gradientStart: "#7F00FF",
    gradientEnd: "#00D2FF",
    fontFamily: "Cairo",
    borderRadius: "1rem",
    animationsEnabled: true
  },
  sectionsOrder: ["hero", "features", "workflow", "statistics", "offline", "testimonials", "cta"],
  sectionVisibilities: {
    hero: true,
    features: true,
    workflow: true,
    statistics: true,
    offline: true,
    testimonials: true,
    cta: true
  }
};

export const DEFAULT_WEBSITE_DATA_EN: LandingWebsiteSettings = {
  hero: {
    title: "From Order to Operation.. Full Automation for Your Restaurant",
    subtitle: "The first integrated cloud system that connects your customers, restaurant cashier, kitchen lines, warehouse scales, and financial reports in one smart system that works even without internet!",
    ctaText: "Try Interactive Demo 📝",
    ctaUrl: "/login",
    secondaryText: "",
    secondaryUrl: "/login",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-kitchen-chef-preparing-a-fresh-vegetable-salad-40487-large.mp4",
    imageUrl: "https://images.unsplash.com/photo-1552566626-52f8b828add9?q=80&w=1200&auto=format&fit=crop",
    badges: ["New: Self-Ordering System", "Instant Inventory Sync", "Works 100% Offline"]
  },
  features: {
    enabled: true,
    items: [
      {
        id: "feat1",
        icon: "Smartphone",
        title: "Ultra-Fast Smart Cashier",
        description: "Easy-to-use sales interface supporting payments, QR, delivery options, and tables in seconds.",
        order: 0
      },
      {
        id: "feat2",
        icon: "TrendingUp",
        title: "Inventory Management by Gram & ML",
        description: "Automatic update of raw material levels with every order sold, with smart alerts when ingredients are low.",
        order: 1
      },
      {
        id: "feat3",
        icon: "MessageSquare",
        title: "Customer Chats & Order Receiving",
        description: "Direct connection with customers to receive their opinions and solve their problems with support for targeted smart marketing offers.",
        order: 2
      }
    ]
  },
  workflow: {
    enabled: true,
    title: "Smart Order Life Cycle",
    subtitle: "Watch how a single order flows to coordinate all aspects of your restaurant operation in fractions of a second",
    steps: [
      {
        id: "step1",
        title: "Customer Orders",
        subtitle: "Via QR, table code, or from home",
        icon: "Users",
        order: 0
      },
      {
        id: "step2",
        title: "Cashier / POS",
        subtitle: "Instant confirmation and hall status update",
        icon: "ShoppingBag",
        order: 1
      },
      {
        id: "step3",
        title: "Kitchen Screens KDS",
        subtitle: "Receive ingredients and instant preparation",
        icon: "ChefHat",
        order: 2
      },
      {
        id: "step4",
        title: "Smart Warehouses",
        subtitle: "Automatic deduction of ingredients by gram from recipe",
        icon: "Package",
        order: 3
      },
      {
        id: "step5",
        title: "Financial Reports & Profits",
        subtitle: "Calculate order profit and net income instantly",
        icon: "TrendingUp",
        order: 4
      }
    ]
  },
  statistics: {
    enabled: true,
    title: "Numbers Speaking About Operational Efficiency",
    items: [
      {
        id: "stat1",
        label: "Total Completed Orders",
        value: "+2,500,000",
        trend: "+24%"
      },
      {
        id: "stat2",
        label: "Daily Active Customers",
        value: "+15,000",
        trend: "+18%"
      },
      {
        id: "stat3",
        label: "Service Uptime Stabiliry Rate",
        value: "99.99%",
        trend: "Stable"
      },
      {
        id: "stat4",
        label: "Currently Subscribed Restaurants",
        value: "+450",
        trend: "+12%"
      }
    ]
  },
  offline: {
    enabled: true,
    title: "Weak Network? No Internet? No Problem At All!",
    subtitle: "Levora system supports full operational capacity without internet. Data is synced automatically once connection returns to ensure your restaurant stability.",
    benefits: [
      "Save invoices and orders locally without losing any details",
      "Run kitchen screens via local network completely and efficiently",
      "Smart alert for connection status and silent, secure automatic sync"
    ],
    comparisonCards: [
      {
        title: "Cashier & Sales Screens",
        standardText: "Screens stop completely and the cashier cannot record any new order.",
        ordexaText: "Sales and recording continue as usual with local invoice storage and seamless updates."
      },
      {
        title: "Sending Orders to Kitchen",
        standardText: "Employee has to manually transfer orders to the kitchen with pen and paper.",
        ordexaText: "Orders fly to screens wirelessly as usual thanks to local peer-to-peer network."
      }
    ]
  },
  testimonials: {
    enabled: true,
    title: "Success Partners Tell Their Stories",
    subtitle: "How Levora contributed to doubling profits and controlling the operation of hundreds of restaurants around the Arab world",
    items: [
      {
        id: "test1",
        name: "Eng. Ahmed Abdulrahman",
        company: "Burger Haven Chain",
        role: "CEO",
        avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=150&auto=format&fit=crop",
        content: "Levora saved two full branches of ours from stopping during a primary internet cable outage. Service continued 100% and sync happened immediately without losing a single invoice!"
      },
      {
        id: "test2",
        name: "Ms. Sarah Al-Musallam",
        company: "Elite Loft Cafe",
        role: "Founder & Managing Partner",
        avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=150&auto=format&fit=crop",
        content: "The integrated cashier and QR program made the order life cycle ultra-fast, and delivery sales and local orders increased by 35% thanks to instant sync with kitchen and warehouses!"
      }
    ]
  },
  cta: {
    title: "Move Your Restaurant Management to the Smart Era Today",
    description: "Join hundreds of restaurants using Levora to double efficiency and increase profits. Register your branch now and strive for excellence.",
    buttonText: "Try Interactive Demo 📝",
    buttonUrl: "/login"
  },
  seo: {
    metaTitle: "Levora - Smart Cloud & Offline Restaurant Management and Operation System",
    metaDescription: "Levora system for restaurant management, cashier, sales, kitchen screens, warehouses, and financial reports in one cloud system that works even without internet",
    keywords: "restaurant, restaurant cashier, POS program, KDS, inventory management, smart cashier system, Levora",
    ogImage: "https://images.unsplash.com/photo-1552566626-52f8b828add9?q=80&w=1200&auto=format&fit=crop",
    favicon: "/favicon.ico"
  },
  appearance: {
    primaryColor: "#4361EE",
    secondaryColor: "#7F00FF",
    gradientStart: "#7F00FF",
    gradientEnd: "#00D2FF",
    fontFamily: "Inter",
    borderRadius: "1rem",
    animationsEnabled: true
  },
  sectionsOrder: ["hero", "features", "workflow", "statistics", "offline", "testimonials", "cta"],
  sectionVisibilities: {
    hero: true,
    features: true,
    workflow: true,
    statistics: true,
    offline: true,
    testimonials: true,
    cta: true
  }
};

