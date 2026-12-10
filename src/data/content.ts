import { Locale, SiteContent } from '../types/site';

export const SITE_CONTENT: Record<Locale, SiteContent> = {
  ar: {
    brandName: 'إيليت ستوك',
    navLinks: [
      { id: 'services', label: 'الخدمات', href: '#services' },
      { id: 'elite-app', label: 'برنامج إيليت', href: '#elite-app' },
      { id: 'methodology', label: 'المنهجية', href: '#methodology' },
      { id: 'sectors', label: 'القطاعات', href: '#sectors' },
      { id: 'partners', label: 'شركاؤنا', href: '#partners' },
    ],
    navCta: 'اطلب جرداً',
    themeLabels: {
      toDark: 'تفعيل الوضع الداكن',
      toLight: 'تفعيل الوضع الفاتح',
    },
    langToggleLabel: 'EN',
    hero: {
      kickerParts: ['إيليت ستوك', 'جرد المخزون المستقل', 'حصر الأصول الثابتة'],
      headline: 'دقة جرد المخزون وحصر الأصول كطرف ثالث محايد ومعتمد',
      description:
        'تنفذ إيليت ستوك عمليات الجرد الشامل والدوري والمفاجئ للمستودعات والمتاجر الكبرى دون تعطيل سير العمل، مع مطابقة فورية بين الأرصدة الفعلية وأنظمة ERP وWMS.',
      primaryCta: 'اطلب خطة جرد مخصصة',
      secondaryCta: 'استكشف منهجية التنفيذ',
      image: '/src/assets/images/hero_inventory_audit_1795255000941.jpg',
      imageAlt: 'مختص جرد مخزون في مستودع لوجستي حديث يستخدم جهاز مسح الباركود',
      metrics: [
        {
          value: '99.8%',
          label: 'دقة المطابقة الفعلية',
          context: 'تحقق مزدوج عبر الباركود وRFID',
        },
        {
          value: '24–48 ساعة',
          label: 'إصدار تقرير الفروقات',
          context: 'جاهز للمراجعة المالية والنظامية',
        },
        {
          value: '0%',
          label: 'توقف العمليات التشغيلية',
          context: 'جدولة ليلية أو مرحلية مرنة',
        },
        {
          value: '360°',
          label: 'تغطية المخزون والأصول',
          context: 'من الرفوف إلى الأصول الرأسمالية',
        },
      ],
    },
    whyIndependent: {
      kicker: 'الحياد التشغيلي والمالي',
      title: 'لماذا تعتمد الشركات على طرف ثالث محايد في عمليات الجرد؟',
      subtitle:
        'الاعتماد الكامل على الفرق الداخلية قد يترك ثغرات في الحياد أو يشتت الموظفين عن مهامهم اليومية. تقدم إيليت ستوك فصلاً تاماً بين إدارة المخزون ومراجعته.',
      columnHeaders: {
        dimension: 'معيار التقييم',
        internal: 'الجرد الداخلي التقليدي',
        independent: 'معيار إيليت ستوك المحايد',
      },
      rows: [
        {
          dimension: 'الاستقلالية والحياد',
          internal: 'تضارب محتمل عند مراجعة الفريق لنفس المواقع التي يديرها يومياً.',
          eliteStandard: 'فصل كامل بين التشغيل والتدقيق لضمان تقارير موثوقة للإدارة والمراجعين.',
        },
        {
          dimension: 'سرعة الإنجاز والتعطيل',
          internal: 'إغلاق المستودع لأيام وتراكم طلبات الشحن والعملاء.',
          eliteStandard: 'فرق ميدانية متخصصة تعمل بنظام المناطق المتوازية دون إيقاف التشغيل.',
        },
        {
          dimension: 'التقنية ومنع التكرار',
          internal: 'أخطاء العد اليدوي والأوراق المفقودة أو ازدواجية عد الأصناف.',
          eliteStandard: 'نظام ترميز المناطق (Tagging) وأجهزة مسح مرتبطة بالنظام لمنع العد المزدوج.',
        },
        {
          dimension: 'توثيق الفروقات المالية',
          internal: 'جداول بيانات متفرقة تتطلب أسابيع من المطابقة اليدوية.',
          eliteStandard: 'تقارير فروقات منظمة حسب الموقع ورمز الصنف (SKU) قابلة للاستيراد في ERP.',
        },
      ],
    },
    services: {
      kicker: 'منظومة الخدمات الميدانية',
      title: 'حلول متكاملة لجرد المخزون وتنظيم المستودعات',
      subtitle:
        'تغطي خدماتنا دورة التحقق الكاملة للمخزون التجاري والصناعي والأصول الثابتة وفق خطة تشغيلية مصممة لطبيعة منشأتك.',
      items: [
        {
          index: '01',
          title: 'الجرد الشامل السنوي (Wall-to-Wall)',
          subtitle: 'إقفال مالي دقيق لجميع الأصناف والمواقع',
          description:
            'فحص وعدّ شامل لكل وحدة مخزنية داخل المستودع أو المعرض من الجدار إلى الجدار، مع مطابقة الأرصدة الدفترية وإصدار محضر جرد معتمد جاهز للمدقق المالي.',
          deliverables: [
            'تغطية كاملة لكافة الرفوف والمناطق',
            'حصر التالف والراكد ومنتهي الصلاحية',
            'تقرير مطابقة نهائي بصيغ ERP المعتمدة',
          ],
          image: '/src/assets/images/service_wall_to_wall_1795254999874.jpg',
          imageAlt: 'ممر مستودع منظم بالكامل بترميز المواقع والصناديق',
          featured: true,
        },
        {
          index: '02',
          title: 'الجرد الدوري المستمر (Cycle Count)',
          subtitle: 'دقة مخزنية دائمة طوال العام',
          description:
            'برامج جرد مجدولة أسبوعياً أو شهرياً حسب تصنيف ABC للأصناف عالية القيمة والحركة، مما يحافظ على موثوقية الأرصدة دون الحاجة لإغلاق المنشأة.',
          deliverables: [
            'تركيز على الأصناف عالية المخاطر والقيمة',
            'تصحيح الانحرافات قبل تراكمها',
            'لوحة متابعة دورية لمؤشر دقة المخزون',
          ],
        },
        {
          index: '03',
          title: 'الجرد المفاجئ والتدقيق السريع',
          subtitle: 'رقابة استباقية وتقليل الفاقد',
          description:
            'زيارات تدقيق غير معلنة لفحص عينات محددة أو مناطق مستهدفة للتحقق من الالتزام بالسياسات وكشف الفروقات أو السحب غير المصرح به مبكراً.',
          deliverables: [
            'انتشار ميداني سريع خلال ساعات',
            'تحقق فوري من العينات الحرجة',
            'تقرير سري ومباشر للإدارة العليا',
          ],
        },
        {
          index: '04',
          title: 'حصر الأصول الثابتة والترميز (RFID / Barcode)',
          subtitle: 'سجل أصول موثق ومرتبط بالمواقع',
          description:
            'مسح وحصر شامل للأصول الرأسمالية والمعدات والأجهزة المكتبية، مع طباعة وتثبيت ملصقات باركود أو RFID مقاومة للتآكل وربط كل أصل بالموقع والمستفيد.',
          deliverables: [
            'تثبيت ملصقات أصول دائمة ومشفرة',
            'تحديث سجل الأصول وحالتها التشغيلية',
            'كشف الأصول المفقودة أو غير المستغلة',
          ],
          image: '/src/assets/images/service_asset_tagging_1795255000053.jpg',
          imageAlt: 'جهاز مسح RFID صناعي يقرأ ملصق تعريف أصل ثابت على رف معدني',
          featured: true,
        },
        {
          index: '05',
          title: 'تصنيف وترميز مواقع التخزين (Bin Location & Tagging)',
          subtitle: 'بنية مكانية منظمة لرفع سرعة الوصول',
          description:
            'تخطيط وإعادة ترميز الممرات والأرفف ومواقع التخزين (Bin Locations) بملصقات واضحة متوافقة مع أنظمة إدارة المستودعات لتسهيل الجرد وتقليل أخطاء التجهيز.',
          deliverables: [
            'خريطة رقمية متكاملة للمناطق والممرات',
            'ملصقات موقعية واضحة للمناولة السريعة',
            'تقليص زمن البحث والالتقاط داخل المستودع',
          ],
        },
      ],
    },
    eliteApp: {
      kicker: 'برنامج إيليت الخاص',
      title: 'برنامج خاص من إيليت للصيدليات والسوبر ماركت',
      subtitle:
        'تطبيق عملي يضع إدارة فواتير المشتريات والجرد الميداني في متناول فريقك مباشرة عبر الهاتف الذكي، بدون أجهزة مسح معقدة أو إدخال يدوي بطيء.',
      targetAudience: ['الصيدليات', 'السوبر ماركت', 'إدارة المشتريات', 'الجرد من خلال الهاتف'],
      demoWhatsappCta: 'اطلب ديمو عبر واتساب',
      demoWhatsappPrefill:
        'مرحباً فريق إيليت ستوك، أرغب بطلب عرض تجريبي (Demo) لبرنامج إيليت الخاص بالصيدليات والسوبر ماركت.',
      openDedicatedLabel: 'عرض صفحة البرنامج كاملة',
      backToHomeLabel: 'العودة إلى الموقع الرئيسي',
      image: '/src/assets/images/elite_mobile_app_scan_1795536830583.jpg',
      imageAlt: 'استخدام كاميرا الهاتف الذكي لمسح باركود الأصناف داخل صيدلية ومتجر حديث',
      modes: [
        {
          id: 'invoices',
          tabLabel: 'فواتير المشتريات',
          headline: 'أتمتة كاملة لفواتير المشتريات بكاميرا الهاتف',
          summary:
            'بدلاً من تفريغ فواتير الموردين يدوياً سطراً بسطر، يلتقط فريقك الفاتورة بكاميرا الهاتف ليقوم البرنامج بقراءة بياناتها وتجهيزها للحفظ والمتابعة.',
          steps: [
            {
              index: '01',
              title: 'تصوير فاتورة المشتريات بكاميرا الهاتف',
              description:
                'التقاط فوري لصورة الفاتورة الورقية عند الاستلام من المورد مباشرة عبر كاميرا جوالك.',
            },
            {
              index: '02',
              title: 'قراءة بيانات الفاتورة',
              description:
                'استخراج تلقائي لتفاصيل المورد، أسماء الأصناف، الكميات، الأسعار، وتواريخ الصلاحية.',
            },
            {
              index: '03',
              title: 'تعبئة بيانات المشتريات بسرعة',
              description:
                'مراجعة وتعبئة فورية لقوائم المشتريات وتحديث أرصدة المخزون خلال ثوانٍ معدودة.',
            },
            {
              index: '04',
              title: 'حفظ المشتريات ومتابعتها',
              description:
                'أرشفة منظمة لكل فواتير المشتريات مع إمكانية البحث والمتابعة حسب التاريخ أو المورد.',
            },
          ],
        },
        {
          id: 'mobile-count',
          tabLabel: 'الجرد من خلال الهاتف',
          headline: 'افتح التطبيق، اضغط ابدأ الجرد، امسح الباركود، وسجّل الكميات من هاتفك',
          summary:
            'نفّذ عمليات الجرد اليومي أو الدوري في الصيدلية والسوبر ماركت مباشرة من هاتفك في أربع خطوات بسيطة وسريعة.',
          steps: [
            {
              index: '01',
              title: 'افتح التطبيق',
              description:
                'ادخل إلى حساب منشأتك وحدد الفرع أو القسم أو الرف المطلوب جرده.',
            },
            {
              index: '02',
              title: 'اضغط ابدأ الجرد',
              description:
                'أنشئ جلسة جرد جديدة بضغطة زر لتفعيل المسح المباشر وتسجيل الكميات.',
            },
            {
              index: '03',
              title: 'امسح الباركود',
              description:
                'استخدم كاميرا الهاتف لقراءة باركود الدواء أو المنتج الغذائي والتعرف عليه فوراً.',
            },
            {
              index: '04',
              title: 'سجّل الكميات من هاتفك',
              description:
                'أدخل العدد الفعلي وتاريخ الصلاحية ليتم حفظه ومطابقته لحظياً مع الرصيد الدفتري.',
            },
          ],
        },
      ],
      sectorHighlights: [
        {
          title: 'مزايا مخصصة للصيدليات',
          points: [
            'تتبع تواريخ الصلاحية وأرقام التشغيلات عند إدخال الفواتير أو أثناء الجرد',
            'تسجيل سريع لكميات العبوات والأشرطة لتقليل أخطاء الجرد اليدوي',
            'متابعة فواتير شركات ومستودعات الأدوية وحفظ سجل المشتريات',
          ],
        },
        {
          title: 'مزايا مخصصة للسوبر ماركت',
          points: [
            'مسح سريع لباركود المواد الغذائية والاستهلاكية عبر كاميرا الهاتف',
            'قراءة فواتير الموردين بالجملة وتعبئة الكميات والأسعار بسرعة عالية',
            'جرد الرفوف والمخزن الخلفي دون إغلاق الكاشير أو تعطيل المبيعات',
          ],
        },
      ],
    },
    methodology: {
      kicker: 'منهجية العمل الثلاثية',
      title: 'ثلاث مراحل منضبطة من التهيئة الميدانية إلى تقرير المطابقة',
      subtitle:
        'نعتمد إطار عمل واضحاً يقلص هامش الخطأ البشري ويمنح فريقك المالي والتشغيلي رؤية كاملة في كل خطوة.',
      image: '/src/assets/images/methodology_field_team_1795255000821.jpg',
      imageAlt: 'مشرفا جرد ميداني يراجعان خريطة المناطق وأرقام الجرد على جهاز لوحي',
      deliverablesHeading: 'مخرجات هذه المرحلة',
      phases: [
        {
          id: 'pre-count',
          step: '01',
          title: 'ما قبل الجرد: التخطيط وتقسيم المناطق',
          summary:
            'نبدأ بمعاينة المنشأة ومراجعة قاعدة بيانات الأصناف (Master Data)، ثم تقسيم المستودع إلى مناطق رقمية واضحة وتجهيز خطة توزيع الفرق.',
          checkpoints: [
            'تنظيف ومراجعة ملفات SKU والباركود مع فريق التقنية',
            'تقسيم المستودع إلى Zones & Bins مرقمة لمنع التداخل',
            'تجميد أو ضبط حركات الاستلام والصرف خلال نافذة العد',
          ],
          outputMetric: 'خطة انتشار ومخطط مناطق معتمد',
        },
        {
          id: 'execution',
          step: '02',
          title: 'أثناء الجرد: التنفيذ الميداني والرقابة المزدوجة',
          summary:
            'تباشر فرقنا العد الفعلي باستخدام أجهزة المسح وتقنية التمييز البصري (Tagging) على كل منصة أو رف مع إشراف مباشر وإعادة عد عشوائية.',
          checkpoints: [
            'تمييز المواقع المعدودة ببطاقات ملونة لمنع التكرار أو السهو',
            'إعادة عد إلزامية من المشرف للمناطق التي تظهر تبايناً',
            'توثيق الأصناف التالفة أو مجهولة الهوية في قوائم منفصلة',
          ],
          outputMetric: 'دقة مسح ميداني بنسبة 99.8%',
        },
        {
          id: 'post-count',
          step: '03',
          title: 'ما بعد الجرد: المطابقة الذكية وتقارير الفروقات',
          summary:
            'تتم معالجة البيانات ومطابقتها مع الرصيد الدفتري في نظامك لإصدار تقارير فروقات تفصيلية جاهزة للاعتماد المالي والتصحيح الفوري.',
          checkpoints: [
            'مقارنة الكميات الفعلية مع أرصدة WMS / ERP لحظياً',
            'تحليل أسباب العجز والزيادة حسب الموقع وفئة الصنف',
            'تسليم الملف النهائي بصيغ Excel وCSV وتقارير تنفيذية',
          ],
          outputMetric: 'تسليم التقرير خلال 24–48 ساعة',
        },
      ],
    },
    sectors: {
      kicker: 'القطاعات المخدومة',
      title: 'خبرة ميدانية مصممة لمتطلبات كل قطاع',
      subtitle:
        'تتكيف فرق إيليت ستوك مع اشتراطات التخزين المتنوعة، من المستودعات المبردة والأدوية إلى التجزئة وقطع الغيار.',
      items: [
        {
          code: '01',
          title: 'التجزئة والمراكز التجارية',
          description: 'جرد الرفوف والمستودعات الخلفية لمتاجر الأزياء والإلكترونيات والهايبرماركت ليلاً دون تعطيل المبيعات.',
          metric: 'آلاف الـ SKU في وردية واحدة',
        },
        {
          code: '02',
          title: 'المستودعات اللوجستية والتوزيع (3PL)',
          description: 'تدقيق المنصات عالية الارتفاع ومناطق الالتقاط السريع مع مطابقة فورية لأرصدة العملاء.',
          metric: 'مطابقة متعددة المستأجرين',
        },
        {
          code: '03',
          title: 'الأغذية والمشروبات وسلاسل التبريد',
          description: 'جرد دقيق يشمل تواريخ الصلاحية وأرقام التشغيلات (Batch / Expiry) داخل المستودعات المبردة والمجمدة.',
          metric: 'تتبع Batch & FEFO',
        },
        {
          code: '04',
          title: 'الأدوية والمستلزمات الطبية',
          description: 'عدّ عالي الحساسية وفق متطلبات التتبع الدوائي والأرقام التسلسلية والالتزام بمعايير التخزين.',
          metric: 'توثيق الرقم التسلسلي',
        },
        {
          code: '05',
          title: 'المصانع وقطع الغيار والمعدات',
          description: 'حصر المواد الخام والمنتج تحت التشغيل وقطع الغيار الهندسية الدقيقة غير المرمزة.',
          metric: 'توحيد رموز القطع الهندسية',
        },
        {
          code: '06',
          title: 'الشركات والمؤسسات (الأصول الثابتة)',
          description: 'حصر الأثاث والأجهزة التقنية والمعدات الميدانية عبر فروع متعددة وتثبيت ملصقات RFID وباركود.',
          metric: 'ربط الأصل بالموقع والموظف',
        },
      ],
    },
    partners: {
      kicker: 'شركاء النجاح',
      title: 'جهات وعلامات تجارية وثقت بمنهجية إيليت ستوك',
      subtitle:
        'نفخر بتنفيذ مهام الجرد الميداني وتدقيق المخزون وحصر الأصول لمجموعة من الشركات والمؤسسات الرائدة في مختلف القطاعات.',
      items: [
        {
          id: 'nissan',
          name: 'نيسان (Nissan)',
          sector: 'السيارات وقطع الغيار',
          scope: 'جرد المستودعات وقطع الغيار',
          logo: '/assets/aistudio/nissan_a53fb0d4.png',
          logoBg: '#f3f3f3',
        },
        {
          id: 'nishan-supermarket',
          name: 'نيشان سوبر ماركت',
          sector: 'التجزئة والهايبرماركت',
          scope: 'الجرد الشامل والدوري للأصناف',
          logo: '/assets/aistudio/images_c3460a6e.jfif',
          logoBg: '#123828',
        },
        {
          id: 'ibn-katheer-pharmacy',
          name: 'صيدلية ابن كثير',
          sector: 'الأدوية والرعاية الصحية',
          scope: 'تدقيق المخزون الدوائي والصلاحية',
          logo: '/assets/aistudio/images__1__4908941b.jfif',
          logoBg: '#031d14',
        },
        {
          id: 'boats-group',
          name: 'بوتس جروب (Boats Group)',
          sector: 'المجموعات التجارية والبحرية',
          scope: 'حصر الأصول والمخزون التشغيلي',
          logo: '/assets/aistudio/images_cdea0b5c.png',
          logoBg: '#2e437a',
        },
      ],
    },
    faq: {
      kicker: 'أسئلة متكررة',
      title: 'إجابات واضحة حول آلية التنفيذ والجاهزية',
      subtitle: 'تفاصيل تشغيلية تساعد فريقك على التخطيط السريع لأقرب عملية جرد.',
      items: [
        {
          id: 'faq-1',
          question: 'هل يتطلب الجرد إغلاق المستودع أو توقف المبيعات بالكامل؟',
          answer:
            'لا يلزم الإغلاق الكامل في معظم الحالات. ننسق العمل على فترات ليلية أو عطلات نهاية الأسبوع أو بنظام المناطق المرحلية (Zone-by-Zone) بحيث تستمر العمليات الحرجة بأقل تأثير ممكن.',
        },
        {
          id: 'faq-2',
          question: 'هل يتوافق عمل إيليت ستوك مع نظام ERP أو WMS الخاص بنا؟',
          answer:
            'نعم، نقبل ملفات الأرصدة الدفترية بصيغ CSV وExcel أو عبر تكامل مخصص، ونعيد تسليم تقارير العد والمطابقة والفروقات بالبنية التي يستوردها نظامك مباشرة دون إدخال يدوي.',
        },
        {
          id: 'faq-3',
          question: 'كم يستغرق التحضير المسبق وتنفيذ الجرد الميداني؟',
          answer:
            'تبدأ المعاينة الفنية وتجهيز خطة المناطق خلال 48 ساعة من تأكيد النطاق، بينما تعتمد مدة العد الفعلي على عدد الأصناف (SKUs) وتوزيع المواقع وتُنفذ غالباً خلال يوم إلى 3 أيام.',
        },
        {
          id: 'faq-4',
          question: 'كيف تضمنون عدم عد الصنف مرتين أو نسيان مواقع مخفية؟',
          answer:
            'نطبق تقنية تقسيم المناطق المرقمة (Zoning) ونظام البطاقات الميدانية (Tagging) على كل رف ومنصة، مع مراجعة مشرفين مستقلين وعينات تحقق عشوائية بنسبة مراجعة محددة قبل إغلاق كل منطقة.',
        },
      ],
    },
    contact: {
      kicker: 'طلب تقييم ونطاق عمل',
      title: 'احصل على خطة جرد مخصصة لمنشأتك',
      subtitle:
        'شاركنا حجم المخزون ونوع الجرد المطلوب وسيتواصل معك فريق التخطيط التشغيلي بخطة مبدئية وجدول زمني مقترح.',
      highlights: [
        'تقدير عدد الفرق والماسحات المطلوبة بناءً على حجم الأصناف',
        'اقتراح جدول تنفيذي متوافق مع ساعات التشغيل لديك',
        'تحديد متطلبات الترميز أو ملصقات الأصول قبل الزيارة الميدانية',
      ],
      form: {
        companyLabel: 'اسم الشركة / المنشأة',
        companyPlaceholder: 'مثال: شركة المدار للتوريدات',
        nameLabel: 'الاسم الكامل',
        namePlaceholder: 'الاسم والمنصب الوظيفي',
        emailLabel: 'البريد الإلكتروني الرسمي',
        emailPlaceholder: 'name@company.com',
        phoneLabel: 'رقم الجوال',
        phonePlaceholder: '+962 7X XXX XXXX',
        serviceLabel: 'نوع الخدمة المطلوبة',
        serviceOptions: [
          'برنامج إيليت للصيدليات والسوبر ماركت',
          'الجرد الشامل السنوي (Wall-to-Wall)',
          'الجرد الدوري المستمر (Cycle Count)',
          'الجرد المفاجئ والتدقيق السريع',
          'حصر الأصول الثابتة والترميز',
          'تصنيف وترميز مواقع التخزين',
        ],
        scaleLabel: 'نطاق حجم الأصناف / الأصول',
        scaleOptions: [
          'أقل من 5,000 صنف / وحدة',
          'من 5,000 إلى 25,000 صنف / وحدة',
          'من 25,000 إلى 100,000 صنف / وحدة',
          'أكثر من 100,000 صنف أو فروع متعددة',
        ],
        notesLabel: 'ملاحظات تشغيلية إضافية (اختياري)',
        notesPlaceholder: 'المدينة، عدد المستودعات أو الفروع، أو الموعد المستهدف للجرد...',
        submitLabel: 'إرسال طلب خطة الجرد',
        validationError: 'يرجى التحقق من تعبئة اسم الشركة، الاسم الكامل، بريد إلكتروني صحيح، ورقم الجوال.',
        successTitle: 'تم استلام طلبك بنجاح',
        successMessage:
          'شكراً لتواصلك مع إيليت ستوك. تم تسجيل تفاصيل نطاق الجرد بنجاح وسيتواصل معك مستشار العمليات خلال يوم عمل واحد.',
        resetLabel: 'إرسال طلب جديد',
      },
    },
    footer: {
      summary:
        'إيليت ستوك شريك مستقل متخصص في خدمات جرد المخزون، التدقيق الميداني، وحصر الأصول الثابتة وتنظيم مواقع التخزين.',
      linksTitle: 'روابط سريعة',
      contactTitle: 'معلومات التواصل',
      email: 'info@elitestock.com',
      phone: '+962 7 9230 2515',
      location: 'عمّان، الأردن',
      copyright: '© 2026 إيليت ستوك (Elite Stock). جميع الحقوق محفوظة.',
    },
  },
  en: {
    brandName: 'Elite Stock',
    navLinks: [
      { id: 'services', label: 'Services', href: '#services' },
      { id: 'elite-app', label: 'Elite App', href: '#elite-app' },
      { id: 'methodology', label: 'Methodology', href: '#methodology' },
      { id: 'sectors', label: 'Sectors', href: '#sectors' },
      { id: 'partners', label: 'Partners', href: '#partners' },
    ],
    navCta: 'Request Audit',
    themeLabels: {
      toDark: 'Switch to dark mode',
      toLight: 'Switch to light mode',
    },
    langToggleLabel: 'عربي',
    hero: {
      kickerParts: ['Elite Stock', 'Independent Inventory Audits', 'Fixed Asset Verification'],
      headline: 'Certified Third-Party Inventory Counting & Asset Verification',
      description:
        'Elite Stock executes wall-to-wall, cycle, and spot inventory audits across warehouses and retail networks without halting operations, reconciling physical stock directly with your ERP and WMS records.',
      primaryCta: 'Request Custom Audit Plan',
      secondaryCta: 'Explore Methodology',
      image: '/src/assets/images/hero_inventory_audit_1795255000941.jpg',
      imageAlt: 'Inventory audit specialist scanning pallet locations inside a modern distribution warehouse',
      metrics: [
        {
          value: '99.8%',
          label: 'Physical Count Accuracy',
          context: 'Dual barcode and RFID verification',
        },
        {
          value: '24–48 hrs',
          label: 'Variance Report Delivery',
          context: 'Ready for financial & audit sign-off',
        },
        {
          value: '0%',
          label: 'Operational Downtime',
          context: 'Night-shift or zoned scheduling',
        },
        {
          value: '360°',
          label: 'Stock & Asset Coverage',
          context: 'From warehouse bins to fixed assets',
        },
      ],
    },
    whyIndependent: {
      kicker: 'Operational Neutrality',
      title: 'Why Leading Enterprises Rely on an Independent Audit Partner',
      subtitle:
        'Relying solely on internal teams introduces bias and pulls staff away from fulfillment. Elite Stock enforces strict separation between daily warehouse operations and stock verification.',
      columnHeaders: {
        dimension: 'Evaluation Criterion',
        internal: 'Internal Self-Counting',
        independent: 'Elite Stock Neutral Standard',
      },
      rows: [
        {
          dimension: 'Audit Independence',
          internal: 'Potential conflict when warehouse teams verify the exact stock they manage daily.',
          eliteStandard: 'Complete separation of execution and auditing for credible executive & external reports.',
        },
        {
          dimension: 'Speed & Continuity',
          internal: 'Multi-day facility shutdowns and delayed customer dispatches.',
          eliteStandard: 'Dedicated field crews operating in parallel zones with zero disruption to fulfillment.',
        },
        {
          dimension: 'Duplicate Prevention',
          internal: 'Manual tally errors, missing sheets, and accidental double-counting.',
          eliteStandard: 'Physical zone tagging and scanner lockouts eliminate omissions and duplicates.',
        },
        {
          dimension: 'Financial Reconciliation',
          internal: 'Fragmented spreadsheets requiring weeks of manual discrepancy checks.',
          eliteStandard: 'Structured SKU- and bin-level variance reports formatted for direct ERP import.',
        },
      ],
    },
    services: {
      kicker: 'Field Audit Capabilities',
      title: 'End-to-End Inventory Counting & Warehouse Tagging Services',
      subtitle:
        'Every engagement is structured around your SKU density, racking layout, and ERP reconciliation rules.',
      items: [
        {
          index: '01',
          title: 'Wall-to-Wall Annual Inventory Count',
          subtitle: 'Complete physical verification for year-end closing',
          description:
            'Comprehensive item-by-item count across every aisle, shelf, and staging area, reconciling physical stock against book balances with auditor-ready variance documentation.',
          deliverables: [
            'Full coverage of all racks, bulk zones, and backrooms',
            'Segregated reporting for damaged and expired stock',
            'Final reconciliation files formatted for your ERP',
          ],
          image: '/src/assets/images/service_wall_to_wall_1795254999874.jpg',
          imageAlt: 'Organized modern warehouse aisle with labeled bin locations and stacked inventory',
          featured: true,
        },
        {
          index: '02',
          title: 'Continuous Cycle Counting',
          subtitle: 'Year-round inventory accuracy without shutdowns',
          description:
            'Scheduled weekly or monthly counts prioritized by ABC velocity and item value so stock records remain reliable every quarter.',
          deliverables: [
            'Targeted focus on high-value and fast-moving SKUs',
            'Early root-cause correction before variances compound',
            'Recurring accuracy tracking by warehouse zone',
          ],
        },
        {
          index: '03',
          title: 'Spot & Surprise Audits',
          subtitle: 'Proactive shrinkage & compliance control',
          description:
            'Unannounced targeted inspections of critical SKUs, high-loss categories, or branch locations to detect discrepancies and process gaps early.',
          deliverables: [
            'Rapid field deployment within hours',
            'Focused verification of sensitive SKU samples',
            'Confidential executive summary report',
          ],
        },
        {
          index: '04',
          title: 'Fixed Asset Verification & Tagging (RFID / Barcode)',
          subtitle: 'Verified capital asset register linked to physical locations',
          description:
            'Full physical verification of machinery, IT hardware, and office equipment, paired with durable barcode or RFID asset tag installation and custodian mapping.',
          deliverables: [
            'Tamper-resistant barcode and RFID asset labeling',
            'Condition and physical location status verification',
            'Identification of unrecorded, missing, or idle assets',
          ],
          image: '/src/assets/images/service_asset_tagging_1795255000053.jpg',
          imageAlt: 'Industrial rugged RFID barcode scanner reading an asset label on a warehouse rack',
          featured: true,
        },
        {
          index: '05',
          title: 'Bin Location Mapping & Warehouse Tagging',
          subtitle: 'Structured spatial addressing for faster fulfillment',
          description:
            'Design and physical labeling of warehouse aisles, racks, and bin locations aligned with your WMS hierarchy to accelerate picking and future counts.',
          deliverables: [
            'Digital zone and bin addressing blueprint',
            'High-contrast scannable rack and shelf labels',
            'Reduced picker travel time and mis-picks',
          ],
        },
      ],
    },
    eliteApp: {
      kicker: 'Elite Dedicated Software',
      title: 'Dedicated Elite App for Pharmacies & Supermarkets',
      subtitle:
        'A practical mobile application built for pharmacies and supermarkets to automate supplier invoice intake and execute fast barcode inventory counts straight from any smartphone.',
      targetAudience: ['Pharmacies', 'Supermarkets', 'Purchase Tracking', 'Mobile Counting'],
      demoWhatsappCta: 'Request Demo via WhatsApp',
      demoWhatsappPrefill:
        'Hello Elite Stock team, I would like to request a live Demo of the Elite App for pharmacies and supermarkets.',
      openDedicatedLabel: 'Open Full App Page',
      backToHomeLabel: 'Back to Main Website',
      image: '/src/assets/images/elite_mobile_app_scan_1795536830583.jpg',
      imageAlt: 'Store manager scanning shelf barcode with a smartphone inside a modern pharmacy and retail aisle',
      modes: [
        {
          id: 'invoices',
          tabLabel: 'Purchase Invoices',
          headline: 'Capture, Read, Fill, and Track Purchase Invoices from Your Phone',
          summary:
            'Eliminate slow manual invoice typing at receiving. Snap a photo of any supplier invoice and let the app structure and track your purchases cleanly.',
          steps: [
            {
              index: '01',
              title: 'Photograph Purchase Invoices with Phone Camera',
              description:
                'Snap a clear photo of paper supplier invoices right at receiving using your smartphone camera.',
            },
            {
              index: '02',
              title: 'Read Invoice Data Automatically',
              description:
                'Extract supplier details, SKU line items, quantities, unit costs, and expiry dates accurately.',
            },
            {
              index: '03',
              title: 'Fast Purchase Data Entry',
              description:
                'Review and populate purchase records in seconds without tedious line-by-line manual typing.',
            },
            {
              index: '04',
              title: 'Save & Track Purchases',
              description:
                'Store organized purchase histories and monitor supplier deliveries and stock updates anytime.',
            },
          ],
        },
        {
          id: 'mobile-count',
          tabLabel: 'Mobile Inventory Count',
          headline: 'Open the app, tap Start Count, scan the barcode, and record quantities from your phone',
          summary:
            'Run daily or cycle stock counts across pharmacy shelves and supermarket aisles directly from your phone in four straightforward steps.',
          steps: [
            {
              index: '01',
              title: 'Open the App',
              description:
                'Sign in to your store profile and select the pharmacy branch or supermarket aisle to audit.',
            },
            {
              index: '02',
              title: 'Tap Start Count',
              description:
                'Launch an active count session with one tap to enable live barcode scanning and tallying.',
            },
            {
              index: '03',
              title: 'Scan the Barcode',
              description:
                'Point your phone camera at any medicine box or retail package barcode for instant recognition.',
            },
            {
              index: '04',
              title: 'Record Quantities from Your Phone',
              description:
                'Log physical shelf quantities and expiry dates with real-time synchronization against book stock.',
            },
          ],
        },
      ],
      sectorHighlights: [
        {
          title: 'Built for Pharmacies',
          points: [
            'Track expiration dates and batch numbers during invoice intake and shelf counts',
            'Fast unit and pack tallying to prevent manual medication count errors',
            'Organized archive of pharmaceutical distributor invoices and stock updates',
          ],
        },
        {
          title: 'Built for Supermarkets',
          points: [
            'Rapid smartphone barcode scanning across high-volume FMCG aisles',
            'Fast supplier invoice reading and bulk purchase entry in seconds',
            'Count shelves and backrooms without closing checkout lanes',
          ],
        },
      ],
    },
    methodology: {
      kicker: 'Three-Phase Execution',
      title: 'Disciplined Audit Workflow from Pre-Count Prep to Sign-Off',
      subtitle:
        'A repeatable field framework built to eliminate human error and give finance and operations teams complete visibility.',
      image: '/src/assets/images/methodology_field_team_1795255000821.jpg',
      imageAlt: 'Two warehouse audit supervisors reviewing zone layouts and stock counts on a tablet',
      deliverablesHeading: 'Phase Deliverables',
      phases: [
        {
          id: 'pre-count',
          step: '01',
          title: 'Pre-Count: Planning & Spatial Zoning',
          summary:
            'We audit your SKU master data, map warehouse aisles into numbered zones, and establish clear cut-off rules before teams arrive on site.',
          checkpoints: [
            'Master data & barcode validation with your IT/ERP lead',
            'Clear zoning and bin numbering to prevent overlap',
            'Receiving and dispatch cut-off protocol alignment',
          ],
          outputMetric: 'Approved Zone Map & Crew Plan',
        },
        {
          id: 'execution',
          step: '02',
          title: 'During Count: Field Execution & Dual Verification',
          summary:
            'Field auditors scan stock using handheld terminals and physical status tags on every rack, backed by mandatory supervisor blind recounts.',
          checkpoints: [
            'Color-coded physical tagging on counted pallets and shelves',
            'Automated variance triggers requiring supervisor recount',
            'Separate isolation logs for damaged or unlabeled items',
          ],
          outputMetric: '99.8% Verified Scan Accuracy',
        },
        {
          id: 'post-count',
          step: '03',
          title: 'Post-Count: Smart Reconciliation & Variance Reporting',
          summary:
            'Count logs are reconciled against your book stock to deliver clean, drill-down variance reports ready for financial sign-off.',
          checkpoints: [
            'Instant comparison against WMS / ERP book quantities',
            'Root-cause variance breakdown by bin, zone, and SKU',
            'Clean Excel, CSV, and executive sign-off package',
          ],
          outputMetric: 'Delivered Within 24–48 Hours',
        },
      ],
    },
    sectors: {
      kicker: 'Industries Served',
      title: 'Field Precision Tailored to Your Operating Environment',
      subtitle:
        'Our audit teams adapt seamlessly to ambient, cold-chain, serialized medical, retail, and heavy industrial facilities.',
      items: [
        {
          code: '01',
          title: 'Retail & Commercial Chains',
          description: 'Overnight backroom and shelf-level counts for apparel, electronics, and hypermarkets with zero sales interruption.',
          metric: 'High-SKU single-shift execution',
        },
        {
          code: '02',
          title: '3PL & Logistics Distribution Centers',
          description: 'High-bay pallet verification and pick-face audits reconciled per client account.',
          metric: 'Multi-tenant WMS alignment',
        },
        {
          code: '03',
          title: 'FMCG & Cold Chain Storage',
          description: 'Chilled and frozen facility audits capturing batch numbers and expiration dates accurately.',
          metric: 'Batch & FEFO tracking',
        },
        {
          code: '04',
          title: 'Pharmaceuticals & Healthcare',
          description: 'High-compliance serialized stock verification aligned with strict healthcare storage standards.',
          metric: 'Serialized unit verification',
        },
        {
          code: '05',
          title: 'Manufacturing & Spare Parts',
          description: 'Verification of raw materials, WIP staging, and technical spare parts across plant stores.',
          metric: 'Part-number standardization',
        },
        {
          code: '06',
          title: 'Corporate Fixed Assets',
          description: 'Multi-branch verification and barcode/RFID tagging for IT gear, machinery, and office equipment.',
          metric: 'Location & custodian mapping',
        },
      ],
    },
    partners: {
      kicker: 'Trusted Partners',
      title: 'Organizations That Partnered with Elite Stock',
      subtitle:
        'We support leading enterprises and retail operators across automotive, supermarkets, healthcare, and commercial groups with independent stock verification.',
      items: [
        {
          id: 'nissan',
          name: 'Nissan',
          sector: 'Automotive & Spare Parts',
          scope: 'Parts & Warehouse Stock Audits',
          logo: '/assets/aistudio/nissan_a53fb0d4.png',
          logoBg: '#f3f3f3',
        },
        {
          id: 'nishan-supermarket',
          name: 'Nishan Supermarket',
          sector: 'Retail & Supermarket',
          scope: 'Wall-to-Wall & Cycle Counting',
          logo: '/assets/aistudio/images_c3460a6e.jfif',
          logoBg: '#123828',
        },
        {
          id: 'ibn-katheer-pharmacy',
          name: 'Ibn Katheer Pharmacy',
          sector: 'Pharmaceuticals & Healthcare',
          scope: 'Serialized & Expiry Stock Audits',
          logo: '/assets/aistudio/images__1__4908941b.jfif',
          logoBg: '#031d14',
        },
        {
          id: 'boats-group',
          name: 'Boats Group',
          sector: 'Marine & Commercial Group',
          scope: 'Asset & Inventory Verification',
          logo: '/assets/aistudio/images_cdea0b5c.png',
          logoBg: '#2e437a',
        },
      ],
    },
    faq: {
      kicker: 'Common Questions',
      title: 'Operational Clarity Before You Schedule',
      subtitle: 'Practical answers on downtime, ERP compatibility, and field controls.',
      items: [
        {
          id: 'faq-1',
          question: 'Do we need to shut down our warehouse or store during the count?',
          answer:
            'In most cases, no full shutdown is required. We schedule overnight shifts, weekend windows, or rolling zone-by-zone lockouts so critical fulfillment continues smoothly.',
        },
        {
          id: 'faq-2',
          question: 'Can Elite Stock integrate with our existing ERP or WMS files?',
          answer:
            'Yes. We ingest your book balance exports in CSV or Excel format and return reconciled count sheets and variance breakdowns structured for clean import back into your ERP or WMS.',
        },
        {
          id: 'faq-3',
          question: 'How quickly can an inventory count be planned and executed?',
          answer:
            'Site scoping and zone mapping begin within 48 hours of confirmation. Actual on-site counting typically completes in 1 to 3 days depending on SKU volume and facility layout.',
        },
        {
          id: 'faq-4',
          question: 'How do you prevent double counting or missed racks?',
          answer:
            'We enforce strict spatial zoning, physical rack/pallet tags, scanner location lockouts, and independent supervisor blind recounts before any zone is signed off.',
        },
      ],
    },
    contact: {
      kicker: 'Audit Scope Request',
      title: 'Request a Tailored Inventory Audit Plan',
      subtitle:
        'Share your facility scale and audit objective to receive an estimated team deployment plan and timeline.',
      highlights: [
        'Crew and scanner sizing based on your SKU and location count',
        'Shift scheduling aligned with your active operating hours',
        'Pre-audit labeling and bin-tagging readiness assessment',
      ],
      form: {
        companyLabel: 'Company / Facility Name',
        companyPlaceholder: 'e.g., Al-Madar Supply Co.',
        nameLabel: 'Full Name & Role',
        namePlaceholder: 'Your name and job title',
        emailLabel: 'Work Email',
        emailPlaceholder: 'name@company.com',
        phoneLabel: 'Phone Number',
        phonePlaceholder: '+962 7X XXX XXXX',
        serviceLabel: 'Required Audit Service',
        serviceOptions: [
          'Elite App for Pharmacies & Supermarkets',
          'Wall-to-Wall Annual Inventory Count',
          'Continuous Cycle Counting',
          'Spot & Surprise Audits',
          'Fixed Asset Verification & Tagging',
          'Bin Location Mapping & Tagging',
        ],
        scaleLabel: 'Estimated SKU / Asset Volume',
        scaleOptions: [
          'Under 5,000 SKUs / units',
          '5,000 to 25,000 SKUs / units',
          '25,000 to 100,000 SKUs / units',
          '100,000+ SKUs or multi-branch network',
        ],
        notesLabel: 'Operational Notes (Optional)',
        notesPlaceholder: 'City, number of warehouses/branches, or target audit window...',
        submitLabel: 'Submit Audit Request',
        validationError: 'Please enter your company name, full name, a valid email address, and phone number.',
        successTitle: 'Audit Request Received',
        successMessage:
          'Thank you for contacting Elite Stock. Your audit scope details have been recorded and an operations specialist will follow up within one business day.',
        resetLabel: 'Submit Another Request',
      },
    },
    footer: {
      summary:
        'Elite Stock is an independent third-party specialist in inventory counting, field stock auditing, bin location tagging, and fixed asset verification.',
      linksTitle: 'Navigation',
      contactTitle: 'Contact',
      email: 'info@elitestock.com',
      phone: '+962 7 9230 2515',
      location: 'Amman, Jordan',
      copyright: '© 2026 Elite Stock. All rights reserved.',
    },
  },
};
