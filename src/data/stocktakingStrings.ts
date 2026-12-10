import { Locale } from '../types/stocktaking';

export interface StocktakingStrings {
  appName: string;
  langToggle: string;
  langToggleAria: string;
  themeToDark: string;
  themeToLight: string;
  header: {
    switchUser: string;
    activeClientLabel: string;
    sessionNumberLabel: string;
    sessionDateLabel: string;
    sessionUserLabel: string;
    sessionStoreLabel: string;
    expiryEnabledBadge: string;
    expiryDisabledBadge: string;
    skipNameBadge: string;
    promptNameBadge: string;
    finishSession: string;
    roleOwner: string;
    roleCounter: string;
    sync: {
      syncedLabel: string;
      syncedShort: string;
      syncingLabel: string;
      offlineLabel: string;
      offlineShort: string;
      offlinePendingLabel: (count: number) => string;
      pendingLabel: (count: number) => string;
      localOnlyLabel: string;
      localOnlyPendingLabel: (count: number) => string;
      localOnlyHint: string;
      errorLabel: string;
      syncNowBtn: string;
      syncNowAria: string;
      syncedToast: string;
    };
  };
  login: {
    ownerButton: string;
    title: string;
    subtitle: string;
    modeEmailTab: string;
    modeUsernameTab: string;
    emailLabel: string;
    emailPlaceholder: string;
    usernameLabel: string;
    usernamePlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    submitButton: string;
    forgotPasswordLink: string;
    forgotTitle: string;
    forgotSubtitle: string;
    forgotSubmitButton: string;
    forgotSentMessage: (email: string) => string;
    backToLogin: string;
    googleButton: string;
    privateAppHint: string;
    unauthorizedPrivateError: string;
    invalidCredentialsError: string;
    emailRequiredError: string;
    weakPasswordError: string;
    providerDisabledError: string;
    suspendedError: string;
    verifyEmailBannerTitle: string;
    verifyEmailBannerBody: (email: string) => string;
    resendVerificationBtn: string;
    verifyEmailRefreshBtn: string;
    verificationResentMsg: string;
    ownerModalTitle: string;
    ownerModalSubtitle: string;
    ownerCodeLabel: string;
    ownerCodePlaceholder: string;
    ownerDefaultCodeNote: string;
    ownerSubmitButton: string;
    ownerInvalidCodeError: string;
    cloudPairedNotice: (email: string) => string;
    unlinkCloudBtn: string;
    cancel: string;
  };
  ownerDashboard: {
    title: string;
    subtitle: string;
    subTabs: {
      sessions: string;
      review: string;
      catalog: string;
      users: string;
      exports: string;
    };
    sessions: {
      createTitle: string;
      clientLabel: string;
      clientPlaceholder: string;
      expiryModeLabel: string;
      withExpiryOption: string;
      withExpiryHint: string;
      withoutExpiryOption: string;
      withoutExpiryHint: string;
      unknownItemModeLabel: string;
      skipNameOption: string;
      skipNameHint: string;
      promptNameOption: string;
      promptNameHint: string;
      defaultCategoryLabel: string;
      pharmacyPresetLabel: string;
      pharmacyPresetHint: string;
      supermarketPresetLabel: string;
      supermarketPresetHint: string;
      customDefaultCategoryLabel: string;
      createButton: string;
      activeSessionSettingsTitle: string;
      saveSessionSettings: string;
      savedSettingsToast: string;
      finishArchiveBtn: string;
      allSessionsTitle: string;
      activeBadge: string;
      archivedBadge: string;
      openSessionBtn: string;
      deleteSessionAria: string;
      skuCountLabel: (c: number) => string;
      unitsCountLabel: (c: number) => string;
      emptySessions: string;
      noActiveWarning: string;
    };
    review: {
      title: string;
      subtitle: string;
      filterByUserLabel: string;
      allUsersOption: string;
      allCategoriesFilter: string;
      categoryLabel: string;
      shelfLabel: string;
      shelfPlaceholder: string;
      searchPlaceholder: string;
      deleteItemBtn: string;
      expiryLabel: string;
      countedByLabel: string;
      emptyItems: string;
      noMatches: string;
    };
    users: {
      ownerCodeTitle: string;
      ownerCodeSubtitle: string;
      currentOwnerCodeLabel: string;
      newOwnerCodePlaceholder: string;
      saveOwnerCodeBtn: string;
      ownerCodeUpdated: string;
      addTitle: string;
      nameLabel: string;
      namePlaceholder: string;
      roleLabel: string;
      roleCounter: string;
      roleOwner: string;
      passwordLabel: string;
      passwordPlaceholder: string;
      addButton: string;
      existingTitle: string;
      statusActive: string;
      statusSuspended: string;
      suspendBtn: string;
      activateBtn: string;
      saveChangesBtn: string;
      deleteUserAria: string;
      validationName: string;
      validationPassword: string;
      validationDuplicate: string;
      savedMessage: string;
      coOwnerTitle: string;
      coOwnerSubtitle: string;
      coOwnerEmailLabel: string;
      coOwnerEmailPlaceholder: string;
      coOwnerNameLabel: string;
      coOwnerNamePlaceholder: string;
      coOwnerPassLabel: string;
      coOwnerPassPlaceholder: string;
      coOwnerAddBtn: string;
      coOwnerAddedGoogleOnlyMsg: (email: string) => string;
      coOwnerAddedWithPassMsg: (email: string) => string;
      coOwnerAddedAlreadyRegisteredMsg: (email: string) => string;
      coOwnerAddedLocalWarning: string;
      coOwnerValidationEmail: string;
      coOwnerPrimaryLabel: string;
      coOwnerListTitle: string;
      coOwnerEmpty: string;
      coOwnerPendingSyncBadge: string;
      coOwnerRemoveAria: string;
      resetPasswordBtn: string;
      resettingPasswordBtn: string;
      resetPasswordSentMsg: (email: string) => string;
      resetPasswordErrorMsg: string;
      resetOwnerCodeBtn: string;
      resetOwnerCodeSuccess: string;
      togglePasswordAria: string;
    };
    exports: {
      perUserTitle: string;
      perUserSubtitle: string;
      downloadUserBtn: string;
      noUsersCounted: string;
      masterTitle: string;
      masterSubtitle: string;
      downloadMasterBtn: string;
      filesMergeTitle: string;
      filesMergeSubtitle: string;
      uploadFilesBtn: string;
      exportMergedBtn: string;
      applyToActiveBtn: string;
      clearFilesBtn: string;
      loadedFilesCount: (files: number, skus: number, units: number) => string;
      filesError: string;
      mergedSuccess: string;
      appliedSuccess: string;
    };
    catalog: {
      title: string;
      subtitle: string;
      totalCountLabel: (c: number) => string;
      builtinCountLabel: (c: number) => string;
      importedCountLabel: (c: number) => string;
      learnedCountLabel: (c: number) => string;
      importBtn: string;
      importProgressMsg: (saved: number, total: number) => string;
      downloadTemplateBtn: string;
      exportCatalogBtn: string;
      clearImportedBtn: string;
      resetCatalogBtn: string;
      importSuccess: (count: number) => string;
      importError: string;
      clearedImportedSuccess: string;
      resetCatalogSuccess: string;
      searchPlaceholder: string;
      tableEmpty: string;
      showingLimitNote: (shown: number, total: number) => string;
      colBarcode: string;
      colArabicName: string;
      colEnglishName: string;
      colCategory: string;
      colShelf: string;
      shelfPlaceholder: string;
      allShelvesFilter: string;
      noShelfFilterOption: string;
      bulkShelfTitle: string;
      bulkShelfPlaceholder: string;
      applyShelfSelectedBtn: (count: number) => string;
      applyShelfFilteredBtn: (count: number) => string;
      clearShelfSelectedBtn: string;
      selectAllVisibleAria: string;
      selectRowAria: string;
      bulkShelfAppliedMsg: (count: number, shelf: string) => string;
      bulkShelfClearedMsg: (count: number) => string;
      bulkShelfRequiredErr: string;
      saveShelfAria: string;
      shelfUpdatedMsg: string;
      colSource: string;
      sourceBuiltin: string;
      sourceImported: string;
      sourceLearned: string;
      allCategoriesFilter: string;
      categoryManagerTitle: string;
      categoryManagerSubtitle: string;
      newCategoryArPlaceholder: string;
      newCategoryEnPlaceholder: string;
      addCategoryBtn: string;
      categoryAddedMsg: string;
      categoryRequiredErr: string;
      categoryDuplicateErr: string;
      builtinCategoryTag: string;
      deleteCategoryAria: string;
    };
  };
  tabs: {
    ownerDashboard: string;
    quickCount: string;
    comparison: string;
  };
  counterNoSession: {
    title: string;
    body: string;
  };
  stats: {
    totalSkus: string;
    totalUnits: string;
    lastAction: string;
    noneYet: string;
  };
  camera: {
    openButton: string;
    openButtonSub: string;
    startCamera: string;
    stopCamera: string;
    liveBadge: string;
    pausedBadge: string;
    pausedHint: string;
    modalTitle: string;
    guideHint: string;
    close: string;
    switchCamera: string;
    torchOn: string;
    torchOff: string;
    starting: string;
    permissionError: string;
    notSupportedError: string;
    timeoutError: string;
    retryButton: string;
    tapToPlay: string;
    scannedPrefix: string;
  };
  form: {
    sectionTitle: string;
    manualEntryToggle: string;
    pdaReadyBadge: string;
    pdaAutoAddLabel: string;
    pdaAutoScannedMsg: (label: string) => string;
    recognizedItemLabel: string;
    batchLabel: string;
    autocompleteHint: (count: number) => string;
    barcodeLabel: string;
    barcodePlaceholder: string;
    gs1DetectedHint: string;
    nameLabel: string;
    nameOptional: string;
    namePlaceholder: string;
    nameAutoFilledHint: string;
    expiryLabel: string;
    expiryRequired: string;
    qtyLabel: string;
    decreaseQty: string;
    increaseQty: string;
    submitButton: string;
    barcodeRequired: string;
    addedMessage: (qty: number, label: string) => string;
    expiryModalTitle: string;
    expiryModalSubtitle: (barcode: string) => string;
    expiryModalSave: string;
    expiryModalCancel: string;
    newItemModalTitle: string;
    newItemModalSubtitle: (barcode: string) => string;
    newItemNameLabel: string;
    newItemNamePlaceholder: string;
    newItemExpiryHintLabel: string;
    newItemCategoryLabel: string;
    categoryLabel: string;
    shelfLabel: string;
    shelfInputLabel: string;
    shelfInputPlaceholder: string;
    shelfAutoHint: string;
    newItemShelfLabel: string;
    categoryAutoHint: string;
    newItemSaveWithNameBtn: string;
    newItemSkipBtn: string;
  };
  duplicate: {
    barcodeTitle: string;
    barcodeMessage: (qty: number, user: string) => string;
    barcodeLabel: string;
    itemLabel: string;
    shelfLabel: string;
    expiryLabel: string;
    batchLabel: string;
    incrementPlusOne: string;
    incrementPlusQty: (qty: number) => string;
    editManualBtn: string;
    manualQtyPromptLabel: string;
    saveManualQtyBtn: string;
    nameTitle: string;
    nameMessage: (existingBarcode: string, existingQty: number, existingUser: string) => string;
    mergeWithExistingBtn: string;
    saveSeparateBtn: string;
    continueScanningBtn: string;
    cancel: string;
  };
  toolbar: {
    searchPlaceholder: string;
    clearSearch: string;
    exportUserCsv: (userName: string) => string;
    exportConsolidatedCsv: string;
    clearAll: string;
    clearConfirmTitle: string;
    clearConfirmBody: string;
    clearConfirmAction: string;
    cancel: string;
    exportedUserMessage: (filename: string) => string;
    exportedConsolidatedMessage: string;
    noUserItemsMessage: string;
    clearedMessage: string;
    archivedMessage: string;
  };
  list: {
    myItemsScope: string;
    allTeamScope: string;
    activeItemTitle: string;
    latestActiveLabel: string;
    tapToEditHint: string;
    tapToSetShelf: string;
    doneEditing: string;
    currentCountLabel: string;
    clearShelfAria: string;
    savedItemsTitle: string;
    emptyTitle: string;
    emptyBody: string;
    noSearchResults: string;
    unnamedItem: string;
    editNameAria: string;
    categoryLabel: string;
    shelfLabel: string;
    editShelfAria: string;
    shelfPlaceholder: string;
    editCategoryAria: string;
    allCategoriesFilter: string;
    barcodeLabel: string;
    expiryLabel: string;
    batchLabel: string;
    countedByLabel: string;
    lockedByOtherUser: string;
    deleteItemAria: string;
    decreaseItemQty: string;
    increaseItemQty: string;
    itemQuantityAria: string;
  };
  comparison: {
    uploadTitle: string;
    uploadSubtitle: string;
    uploadButton: string;
    replaceButton: string;
    downloadSampleButton: string;
    exportReportButton: string;
    clearSystemButton: string;
    loadedFileLabel: string;
    parseError: string;
    emptyFileError: string;
    searchPlaceholder: string;
    shelfFilterLabel: string;
    allShelvesOption: string;
    noShelfOption: string;
    filters: {
      all: string;
      variances: string;
      shortage: string;
      surplus: string;
      matched: string;
      unregistered: string;
    };
    summary: {
      totalItems: string;
      matched: string;
      shortage: string;
      surplus: string;
      unregistered: string;
    };
    columns: {
      barcode: string;
      itemName: string;
      itemAndBarcode: string;
      shelf: string;
      systemQty: string;
      actualQty: string;
      difference: string;
      status: string;
      responsibleUser: string;
    };
    statusLabels: {
      matched: string;
      surplus: string;
      shortage: string;
      unregistered: string;
    };
    noUploadTitle: string;
    noUploadBody: string;
    noMatchFilter: string;
    unnamedItem: string;
  };
}

export const STOCKTAKING_STRINGS: Record<Locale, StocktakingStrings> = {
  ar: {
    appName: 'إيليت للجرد السريع',
    langToggle: 'EN',
    langToggleAria: 'التبديل إلى اللغة الإنجليزية',
    themeToDark: 'تفعيل الوضع الداكن',
    themeToLight: 'تفعيل الوضع الفاتح',
    header: {
      switchUser: 'تسجيل الخروج',
      activeClientLabel: 'المحل / العميل',
      sessionNumberLabel: 'رقم الجلسة',
      sessionDateLabel: 'التاريخ',
      sessionUserLabel: 'المستخدم',
      sessionStoreLabel: 'المحل',
      expiryEnabledBadge: 'جرد مع تاريخ انتهاء',
      expiryDisabledBadge: 'جرد بدون تاريخ انتهاء',
      skipNameBadge: 'تخطي الاسم تلقائياً (باركود + عدد)',
      promptNameBadge: 'تنبيه وتسمية الأصناف الجديدة',
      finishSession: 'إنهاء وحفظ (7 أيام)',
      roleOwner: 'المالك',
      roleCounter: 'جارد',
      sync: {
        syncedLabel: 'متصل ومُزامن',
        syncedShort: 'مُزامن',
        syncingLabel: 'جارٍ المزامنة...',
        offlineLabel: 'أوفلاين - محفوظ محلياً',
        offlineShort: 'أوفلاين',
        offlinePendingLabel: (count) => `أوفلاين - محفوظ (${count})`,
        pendingLabel: (count) => `بانتظار الرفع (${count})`,
        localOnlyLabel: 'حفظ محلي فقط',
        localOnlyPendingLabel: (count) => `محلي (${count} بانتظار السحابة)`,
        localOnlyHint: 'محفوظ محلياً على الجهاز — سجّل الدخول بالبريد أو Google لتفعيل المزامنة السحابية',
        errorLabel: 'إعادة المزامنة',
        syncNowBtn: 'مزامنة الآن',
        syncNowAria: 'مزامنة البيانات السحابية الآن',
        syncedToast: 'تمت مزامنة كافة البيانات مع السحابة بنجاح.',
      },
    },
    login: {
      ownerButton: 'دخول المالك (Owner)',
      title: 'تسجيل الدخول',
      subtitle: 'اختر طريقة الدخول بالبريد الإلكتروني وكلمة المرور أو باسم المستخدم وكود الجارد.',
      modeEmailTab: 'البريد وكلمة المرور',
      modeUsernameTab: 'اسم المستخدم والكود',
      emailLabel: 'البريد الإلكتروني',
      emailPlaceholder: 'name@example.com',
      usernameLabel: 'اسم المستخدم',
      usernamePlaceholder: 'أدخل اسم المستخدم...',
      passwordLabel: 'كلمة المرور / الكود',
      passwordPlaceholder: 'أدخل كلمة المرور أو الكود...',
      submitButton: 'تسجيل الدخول',
      forgotPasswordLink: 'نسيت كلمة المرور؟',
      forgotTitle: 'استعادة كلمة المرور',
      forgotSubtitle: 'أدخل بريدك الإلكتروني وسنرسل لك رابطاً فورياً لإعادة تعيين كلمة المرور.',
      forgotSubmitButton: 'إرسال رابط إعادة التعيين',
      forgotSentMessage: (email) =>
        `تم إرسال رابط إعادة تعيين كلمة المرور إلى ${email}. يرجى مراجعة البريد الوارد أو البريد غير الهام (Spam).`,
      backToLogin: 'العودة لتسجيل الدخول',
      googleButton: 'المتابعة بحساب Google',
      privateAppHint: 'برنامج خاص — الدخول مقتصر على المالكين والمستخدمين المضافين من لوحة المالك فقط.',
      unauthorizedPrivateError:
        'هذا البرنامج خاص: هذا البريد الإلكتروني غير مصرح له بالدخول. يرجى إضافته أولاً من لوحة تحكم المالك.',
      invalidCredentialsError: 'البريد الإلكتروني / اسم المستخدم أو كلمة المرور غير صحيحة.',
      emailRequiredError: 'يرجى إدخال بريد إلكتروني صحيح.',
      weakPasswordError: 'يجب أن تتكون كلمة المرور من 6 خانات على الأقل.',
      providerDisabledError:
        'ميزة الدخول بالبريد الإلكتروني غير مفعّلة بعد في إعدادات Firebase لهذا المشروع. يمكنك استخدام حساب Google أو اسم المستخدم والكود، أو تفعيل Email/Password من لوحة Firebase.',
      suspendedError: 'تم إيقاف هذا الحساب من قِبل المالك.',
      verifyEmailBannerTitle: 'يرجى تأكيد بريدك الإلكتروني',
      verifyEmailBannerBody: (email) =>
        `أرسلنا رسالة تفعيل إلى ${email}. افتح الرابط في بريدك ثم اضغط على زر التحديث للمتابعة.`,
      resendVerificationBtn: 'إعادة إرسال رابط التفعيل',
      verifyEmailRefreshBtn: 'تم التفعيل — تحديث',
      verificationResentMsg: 'تمت إعادة إرسال رابط التفعيل إلى بريدك الإلكتروني.',
      ownerModalTitle: 'دخول المالك (Owner)',
      ownerModalSubtitle: 'أدخل الكود السري الخاص بالمالك للوصول إلى لوحة التحكم والصلاحيات الكاملة.',
      ownerCodeLabel: 'الكود السري للمالك',
      ownerCodePlaceholder: 'أدخل الكود السري (الافتراضي 0000)...',
      ownerDefaultCodeNote: 'الكود السري الافتراضي للمالك هو: 0000 (يمكن تغييره من لوحة المالك)',
      ownerSubmitButton: 'دخول إلى لوحة المالك',
      ownerInvalidCodeError: 'الكود السري للمالك غير صحيح.',
      cloudPairedNotice: (email) => `المزامنة السحابية مربوطة حالياً بحساب: ${email}`,
      unlinkCloudBtn: 'فصل الربط السحابي',
      cancel: 'إلغاء',
    },
    ownerDashboard: {
      title: 'لوحة تحكم المالك',
      subtitle: 'تحكم كامل بالمستخدمين، إعدادات تاريخ الانتهاء للعميل، تصحيح الأخطاء، وتصدير وتجميع ملفات Excel.',
      subTabs: {
        sessions: 'الجلسات وتاريخ الانتهاء',
        review: 'مراجعة وتصحيح الأخطاء',
        catalog: 'قاعدة الأصناف والكتالوج',
        users: 'المستخدمون وكلمات المرور',
        exports: 'التصدير وتجميع Excel',
      },
      sessions: {
        createTitle: 'بدء جلسة جرد عميل جديدة',
        clientLabel: 'اسم المحل أو العميل',
        clientPlaceholder: 'مثال: صيدلية الأمل، سوبرماركت النور',
        expiryModeLabel: 'نظام تاريخ الانتهاء للعميل',
        withExpiryOption: 'جرد مع تاريخ انتهاء',
        withExpiryHint: 'يظهر حقل تاريخ الانتهاء إلزامياً أو تلقائياً من باركود GS1 ويُدرج في ملف الإكسل.',
        withoutExpiryOption: 'جرد بدون تاريخ انتهاء',
        withoutExpiryHint: 'يختفي حقل تاريخ الانتهاء تماماً من شاشة الجارد لتسريع الجرد.',
        unknownItemModeLabel: 'طريقة التعامل مع الأصناف غير المعروفة (الاسم)',
        skipNameOption: 'الجرد السريع بالباركود والعدد فقط (تخطي الاسم تلقائياً)',
        skipNameHint: 'عند مسح أي باركود غير موجود في الكتالوج، ينزل الصنف فوراً بالباركود والكمية (1) دون أي توقف أو نوافذ منبثقة.',
        promptNameOption: 'التعرف على الاسم وتنبيه الأصناف الجديدة',
        promptNameHint: 'يتعرف على الأصناف المسجلة تلقائياً، وإذا كان الباركود جديداً يطلب إدخال اسمه أو الضغط على زر "تخطي" السريع.',
        defaultCategoryLabel: 'نوع نشاط العميل والتصنيف التلقائي الافتراضي',
        pharmacyPresetLabel: 'صيدلية (أدوية)',
        pharmacyPresetHint: 'يُصنّف أي صنف جديد غير مسجل كـ «أدوية» تلقائياً ما لم يُعدّل يدوياً.',
        supermarketPresetLabel: 'سوبرماركت ومواد غذائية',
        supermarketPresetHint: 'يُصنّف أي صنف جديد غير مسجل كـ «سوبرماركت ومواد غذائية» تلقائياً.',
        customDefaultCategoryLabel: 'أو اختر التصنيف الافتراضي للجلسة:',
        createButton: 'بدء جلسة العميل',
        activeSessionSettingsTitle: 'إعدادات الجلسة النشطة الحالية',
        saveSessionSettings: 'حفظ التعديلات',
        savedSettingsToast: 'تم حفظ إعدادات الجلسة بنجاح.',
        finishArchiveBtn: 'إنهاء الجلسة وحفظها (7 أيام)',
        allSessionsTitle: 'الجلسات والأرشيف (حفظ 7 أيام)',
        activeBadge: 'نشطة',
        archivedBadge: 'مؤرشفة',
        openSessionBtn: 'تفعيل الجلسة',
        deleteSessionAria: 'حذف الجلسة',
        skuCountLabel: (c) => `${c} صنف`,
        unitsCountLabel: (c) => `${c} قطعة`,
        emptySessions: 'لا توجد جلسات حالياً.',
        noActiveWarning: 'لا توجد جلسة نشطة حالياً. أنشئ جلسة جديدة أو افتح جلسة من الأرشيف.',
      },
      review: {
        title: 'استعراض أصناف الفريق وتصحيح الأخطاء',
        subtitle: 'يمكنك هنا مراجعة كل صنف أدخله أي مستخدم، وتعديل الكمية أو الاسم أو التصنيف أو تاريخ الانتهاء، أو حذف الأصناف المدخلة بالخطأ.',
        filterByUserLabel: 'تصفية حسب المستخدم',
        allUsersOption: 'جميع المستخدمين',
        allCategoriesFilter: 'الكل',
        categoryLabel: 'التصنيف',
        shelfLabel: 'الرف',
        shelfPlaceholder: 'رقم أو اسم الرف...',
        searchPlaceholder: 'ابحث بالباركود أو اسم الصنف أو الرف أو المستخدم...',
        deleteItemBtn: 'حذف الصنف',
        expiryLabel: 'تاريخ الانتهاء',
        countedByLabel: 'المستخدم',
        emptyItems: 'لا توجد أصناف مجرودة في الجلسة النشطة بعد.',
        noMatches: 'لا توجد أصناف مطابقة للبحث أو الفلتر المحدد.',
      },
      users: {
        ownerCodeTitle: 'الكود السري للمالك (Owner)',
        ownerCodeSubtitle: 'استخدم كوداً سرياً مخصصاً لحماية لوحة تحكم المالك.',
        currentOwnerCodeLabel: 'الكود الحالي للمالك',
        newOwnerCodePlaceholder: 'الكود الجديد للمالك...',
        saveOwnerCodeBtn: 'تحديث كود المالك',
        ownerCodeUpdated: 'تم تحديث الكود السري للمالك بنجاح.',
        addTitle: 'إضافة مستخدم جديد',
        nameLabel: 'اسم المستخدم',
        namePlaceholder: 'مثال: أحمد أو User 4',
        roleLabel: 'الصلاحية',
        roleCounter: 'جارد (مستخدم عادي)',
        roleOwner: 'مالك',
        passwordLabel: 'الكود / كلمة المرور',
        passwordPlaceholder: 'مثال: 4444',
        addButton: 'إضافة المستخدم',
        existingTitle: 'قائمة المستخدمين (تعديل الاسم / الكود / الإيقاف / الحذف)',
        statusActive: 'نشط',
        statusSuspended: 'موقوف',
        suspendBtn: 'إيقاف',
        activateBtn: 'تفعيل',
        saveChangesBtn: 'حفظ',
        deleteUserAria: 'حذف المستخدم',
        validationName: 'يرجى إدخال اسم المستخدم.',
        validationPassword: 'يرجى إدخال كلمة مرور / كود من خانة واحدة على الأقل.',
        validationDuplicate: 'يوجد مستخدم آخر بنفس الاسم.',
        savedMessage: 'تم حفظ بيانات المستخدم بنجاح.',
        coOwnerTitle: 'إضافة بريد إلكتروني لمالك آخر',
        coOwnerSubtitle:
          'أضف البريد الإلكتروني لأي شريك أو مدير ترغب بمنحه صلاحية مالك كاملة (يستطيع الدخول بحساب Google أو بالبريد وكلمة المرور).',
        coOwnerEmailLabel: 'البريد الإلكتروني للمالك الجديد',
        coOwnerEmailPlaceholder: 'partner@example.com',
        coOwnerNameLabel: 'الاسم (اختياري)',
        coOwnerNamePlaceholder: 'مثال: شريك الإدارة',
        coOwnerPassLabel: 'كلمة مرور مبدئية (اختياري — 6 خانات فأكثر)',
        coOwnerPassPlaceholder: 'اتركه فارغاً للدخول عبر Google فقط...',
        coOwnerAddBtn: 'إضافة مالك بالإيميل',
        coOwnerAddedGoogleOnlyMsg: (email) =>
          `تمت إضافة ${email} كمالك معتمد بنجاح. يمكنه الآن تسجيل الدخول مباشرة عبر زر Google.`,
        coOwnerAddedWithPassMsg: (email) =>
          `تمت إضافة ${email} كمالك وإرسال رابط تفعيل البريد لحسابه. يمكنه الدخول بالبريد وكلمة المرور أو عبر Google.`,
        coOwnerAddedAlreadyRegisteredMsg: (email) =>
          `تمت ترقية ${email} كمالك بنجاح (الحساب مسجل مسبقاً).`,
        coOwnerAddedLocalWarning:
          'ملاحظة: أنت مسجل حالياً بالكود المحلي (0000). لتفعيل دخول الإيميل المضاف من الأجهزة الأخرى، سجّل دخولك كمالك عبر Google أو البريد الأساسي.',
        coOwnerValidationEmail: 'يرجى إدخال بريد إلكتروني صحيح.',
        coOwnerPrimaryLabel: 'المالك الأساسي للبرنامج',
        coOwnerListTitle: 'الإيميلات المصرح لها بصلاحية المالك',
        coOwnerEmpty: 'لم تتم إضافة إيميلات لمالكين إضافيين بعد.',
        coOwnerPendingSyncBadge: 'بانتظار مزامنة المالك سحابياً',
        coOwnerRemoveAria: 'إزالة صلاحية الإيميل',
        resetPasswordBtn: 'إعادة تعيين كلمة المرور',
        resettingPasswordBtn: 'جارٍ الإرسال...',
        resetPasswordSentMsg: (email) =>
          `تم إرسال رابط إعادة تعيين كلمة المرور إلى ${email}. يرجى مراجعة البريد الوارد أو البريد غير الهام (Spam).`,
        resetPasswordErrorMsg: 'تعذر إرسال رابط إعادة تعيين كلمة المرور. تأكد من الاتصال بالإنترنت وتفعيل الدخول بالبريد في Firebase.',
        resetOwnerCodeBtn: 'إعادة تعيين للافتراضي (0000)',
        resetOwnerCodeSuccess: 'تمت إعادة تعيين الكود السري للمالك إلى 0000.',
        togglePasswordAria: 'إظهار أو إخفاء كلمة المرور',
      },
      exports: {
        perUserTitle: 'تنزيل ملف كل يوزر على حدة (Excel .xlsx)',
        perUserSubtitle: 'تنزيل الجرد الخاص بكل موظف في ملف Excel مستقل باسم العميل والمستخدم بترميز عربي سليم وتنسيق نصي للباركود.',
        downloadUserBtn: 'تنزيل ملف Excel (.xlsx)',
        noUsersCounted: 'لم يقم أي مستخدم بجرد أصناف في الجلسة الحالية بعد.',
        masterTitle: 'تجميع كافة أوراق المستخدمين في ملف Excel واحد للعميل',
        masterSubtitle: 'دمج كميات جميع المستخدمين في الجلسة الحالية ضمن ملف Excel (.xlsx) نهائي موحّد مع تفصيل كل موظف.',
        downloadMasterBtn: 'تجميع وتنزيل الملف النهائي للعميل (.xlsx)',
        filesMergeTitle: 'دمج ملفات Excel / CSV خارجية مرفوعة من أجهزة أخرى',
        filesMergeSubtitle: 'ارفع ملفات المستخدمين المنفصلة (.xlsx أو .xls أو .csv) لدمجها في ملف Excel واحد أو إضافتها للجلسة النشطة.',
        uploadFilesBtn: 'اختيار ملفات (.xlsx / .csv)',
        exportMergedBtn: 'تصدير الملف النهائي المدمج (.xlsx)',
        applyToActiveBtn: 'إضافة المدمج إلى الجلسة النشطة',
        clearFilesBtn: 'مسح الملفات',
        loadedFilesCount: (files, skus, units) =>
          `تم دمج ${files} ملفات: ${skus} صنف · إجمالي ${units} قطعة`,
        filesError: 'لم يتم العثور على صفوف صالحة في الملفات المحددة.',
        mergedSuccess: 'تم تصدير الملف النهائي المدمج بصيغة Excel (.xlsx) بنجاح.',
        appliedSuccess: 'تمت إضافة الأصناف المدمجة إلى الجلسة النشطة.',
      },
      catalog: {
        title: 'قاعدة بيانات الأصناف الضخمة (IndexedDB + استيراد Excel / CSV)',
        subtitle:
          'تخزين فائق السرعة عبر IndexedDB يستوعب عشرات الآلاف من أصناف السوبرماركت والصيدليات دون أي بطء، مع قراءة أعمدة (الباركود، الاسم العربي، الاسم الإنجليزي).',
        totalCountLabel: (c) => `إجمالي الأصناف المحفوظة: ${c.toLocaleString('en-US')} صنف`,
        builtinCountLabel: (c) => `مدمج: ${c.toLocaleString('en-US')}`,
        importedCountLabel: (c) => `مستورد: ${c.toLocaleString('en-US')}`,
        learnedCountLabel: (c) => `متعلّم يدوياً: ${c.toLocaleString('en-US')}`,
        importBtn: 'استيراد كتالوج أصناف ضخم (Excel / CSV)',
        importProgressMsg: (saved, total) =>
          `جارٍ الحفظ السريع في IndexedDB: ${saved.toLocaleString('en-US')} / ${total.toLocaleString('en-US')} صنف...`,
        downloadTemplateBtn: 'تحميل نموذج الكتالوج (.xlsx)',
        exportCatalogBtn: 'تصدير الكتالوج الكامل (.xlsx)',
        clearImportedBtn: 'تفريغ المستورد فقط',
        resetCatalogBtn: 'تفريغ وتحديث الكتالوج بالكامل',
        importSuccess: (count) =>
          `تم استيراد وحفظ ${count.toLocaleString('en-US')} صنف في IndexedDB بنجاح وسرعة فائقة.`,
        importError:
          'تعذر قراءة الملف. تأكد من وجود عمود للباركود وعمود للاسم العربي أو الإنجليزي.',
        clearedImportedSuccess: 'تم تفريغ الأصناف المستوردة مع الإبقاء على القاعدة المدمجة.',
        resetCatalogSuccess: 'تم تفريغ التحديثات وإعادة ضبط الكتالوج على القاعدة المدمجة.',
        searchPlaceholder: 'ابحث في قاعدة البيانات بالاسم العربي أو الإنجليزي أو آخر 4 أرقام...',
        tableEmpty: 'لا توجد أصناف مطابقة لبحثك في الكتالوج.',
        showingLimitNote: (shown, total) =>
          `عرض أول ${shown} نتيجة من أصل ${total.toLocaleString('en-US')} صنف`,
        colBarcode: 'الباركود / GTIN',
        colArabicName: 'الاسم العربي',
        colEnglishName: 'الاسم الإنجليزي',
        colCategory: 'التصنيف',
        colShelf: 'الرف',
        shelfPlaceholder: 'مثال: الرف 1 أو A-2...',
        allShelvesFilter: 'جميع الرفوف',
        noShelfFilterOption: 'أصناف بدون رف',
        bulkShelfTitle: 'تعيين الرف لصنف أو لمجموعة أصناف',
        bulkShelfPlaceholder: 'أدخل رقم أو اسم الرف (مثال: الرف 1، رف الألبان، A-2)...',
        applyShelfSelectedBtn: (count) => `تعيين للمحدد (${count})`,
        applyShelfFilteredBtn: (count) => `تعيين لكل المعروض (${count})`,
        clearShelfSelectedBtn: 'إزالة الرف',
        selectAllVisibleAria: 'تحديد أو إلغاء تحديد جميع الأصناف المعروضة',
        selectRowAria: 'تحديد الصنف',
        bulkShelfAppliedMsg: (count, shelf) =>
          `تم تعيين الرف "${shelf}" لـ ${count.toLocaleString('en-US')} صنف وحفظه بنجاح.`,
        bulkShelfClearedMsg: (count) =>
          `تمت إزالة الرف عن ${count.toLocaleString('en-US')} صنف بنجاح.`,
        bulkShelfRequiredErr: 'يرجى كتابة رقم أو اسم الرف أولاً أو تحديد أصناف لإزالة الرف.',
        saveShelfAria: 'حفظ الرف',
        shelfUpdatedMsg: 'تم تحديث الرف وحفظه بنجاح.',
        colSource: 'المصدر',
        sourceBuiltin: 'مدمج',
        sourceImported: 'مستورد',
        sourceLearned: 'متعلّم',
        allCategoriesFilter: 'الكل',
        categoryManagerTitle: 'إدارة تصنيفات الأصناف (Categories)',
        categoryManagerSubtitle:
          'التصنيفات الستة الأساسية مفعّلة تلقائياً، ويمكنك إضافة تصنيفات مخصصة جديدة تظهر فوراً في الجرد والفلترة وملفات الإكسل.',
        newCategoryArPlaceholder: 'اسم التصنيف بالعربي (مثال: مستلزمات أطفال)',
        newCategoryEnPlaceholder: 'الاسم بالإنجليزي (اختياري)',
        addCategoryBtn: 'إضافة تصنيف',
        categoryAddedMsg: 'تمت إضافة التصنيف الجديد بنجاح.',
        categoryRequiredErr: 'يرجى كتابة اسم التصنيف أولاً.',
        categoryDuplicateErr: 'هذا التصنيف موجود مسبقاً.',
        builtinCategoryTag: 'أساسي',
        deleteCategoryAria: 'حذف التصنيف المخصص',
      },
    },
    tabs: {
      ownerDashboard: 'لوحة تحكم المالك',
      quickCount: 'الجرد السريع',
      comparison: 'مقارنة الجرد',
    },
    counterNoSession: {
      title: 'لا توجد جلسة جرد نشطة حالياً',
      body: 'يرجى التواصل مع المالك لبدء جلسة جرد العميل وتحديد إعدادات تاريخ الانتهاء.',
    },
    stats: {
      totalSkus: 'الأصناف المجرودة',
      totalUnits: 'إجمالي الكميات',
      lastAction: 'آخر باركود',
      noneYet: 'لا يوجد بعد',
    },
    camera: {
      openButton: 'فتح الكاميرا لمسح الباركود',
      openButtonSub: 'الكاميرا الخلفية مع خط توجيه أحمر وقراءة باركود GS1 تلقائياً',
      startCamera: 'تشغيل الكاميرا',
      stopCamera: 'إيقاف الكاميرا',
      liveBadge: 'الكاميرا نشطة',
      pausedBadge: 'الكاميرا متوقفة',
      pausedHint: 'اضغط تشغيل الكاميرا للمسح المباشر في الأعلى، أو أدخل الباركود بالأسفل.',
      modalTitle: 'ماسح الباركود بالكاميرا',
      guideHint: 'وجّه الباركود على الخط الأحمر في المنتصف',
      close: 'إغلاق',
      switchCamera: 'تبديل الكاميرا',
      torchOn: 'تشغيل الفلاش',
      torchOff: 'إيقاف الفلاش',
      starting: 'جارٍ تشغيل الكاميرا الخلفية...',
      permissionError:
        'تعذر الوصول إلى الكاميرا. يرجى السماح بصلاحية الكاميرا أو استخدام الإدخال اليدوي / القارئ الليزري.',
      notSupportedError:
        'الكاميرا غير متوفرة على هذا الجهاز. استخدم الإدخال اليدوي أو قارئ الباركود الليزري.',
      timeoutError:
        'استغرق تشغيل الكاميرا وقتاً طويلاً أو تعذر فتحها في هذا المتصفح. اضغط إعادة المحاولة أو افتح التطبيق في نافذة مستقلة.',
      retryButton: 'إعادة المحاولة',
      tapToPlay: 'اضغط هنا لتشغيل عرض الكاميرا',
      scannedPrefix: 'تم المسح',
    },
    form: {
      sectionTitle: 'الإدخال الفوري أو ماسح Android PDA / الليزر',
      manualEntryToggle: 'إدخال يدوي مفصل',
      pdaReadyBadge: 'جاهز لمسح PDA من أي شاشة',
      pdaAutoAddLabel: 'إضافة تلقائية عند المسح بـ PDA',
      pdaAutoScannedMsg: (label) => `تم مسح وقراءة PDA: ${label}`,
      recognizedItemLabel: 'تم التعرف على الصنف',
      batchLabel: 'التشغيلة',
      autocompleteHint: (count) => `اقتراحات الكتالوج (${count}) — اختر بلمسة`,
      barcodeLabel: 'رقم الباركود أو آخر 4 أرقام',
      barcodePlaceholder: 'امسح PDA / DataMatrix أو اكتب الباركود أو آخر 4 أرقام...',
      gs1DetectedHint: 'تم فك تشفير GS1 واستخراج المنتج وتاريخ الانتهاء والتشغيلة تلقائياً',
      nameLabel: 'اسم الصنف (بحث عربي / إنجليزي)',
      nameOptional: 'اختياري / تلقائي',
      namePlaceholder: 'اكتب بالعربي أو الإنجليزي (مثال: بنادول / Panadol)...',
      nameAutoFilledHint: 'تم التعرف على الصنف تلقائياً من قاعدة البيانات الدائمة',
      expiryLabel: 'تاريخ الانتهاء (إلزامي)',
      expiryRequired: 'يرجى إدخال تاريخ الانتهاء لهذا الصنف.',
      qtyLabel: 'الكمية',
      decreaseQty: 'إنقاص الكمية',
      increaseQty: 'زيادة الكمية',
      submitButton: 'إضافة / حفظ الصنف',
      barcodeRequired: 'يرجى إدخال رقم الباركود أولاً.',
      addedMessage: (qty, label) => `تمت إضافة ${qty} × ${label}`,
      expiryModalTitle: 'أدخل تاريخ الانتهاء للصنف',
      expiryModalSubtitle: (barcode) => `الباركود ${barcode} لا يحتوي على تاريخ انتهاء GS1 مدمج. يرجى تحديد تاريخ الانتهاء لإتمام الإضافة:`,
      expiryModalSave: 'تأكيد وحفظ الصنف',
      expiryModalCancel: 'إلغاء',
      newItemModalTitle: 'صنف جديد — غير مسجل في الكتالوج',
      newItemModalSubtitle: (barcode) => `الباركود ${barcode} غير موجود في الكتالوج. أدخل اسمه ليُحفظ دائماً، أو اضغط "تخطي" لتسجيله بالباركود والعدد فقط:`,
      newItemNameLabel: 'اسم الصنف (اختياري — يُحفظ في الكتالوج)',
      newItemNamePlaceholder: 'اكتب اسم الصنف هنا أو اضغط تخطي...',
      newItemExpiryHintLabel: 'تاريخ الانتهاء',
      newItemCategoryLabel: 'التصنيف',
      categoryLabel: 'التصنيف',
      shelfLabel: 'الرف',
      shelfInputLabel: 'الرف (رقم أو اسم)',
      shelfInputPlaceholder: 'مثال: 1 أو الرف 1 أو رف الألبان...',
      shelfAutoHint: 'يُقرأ من الكتالوج أو أدخله يدوياً',
      newItemShelfLabel: 'الرف (اختياري — يُحفظ في الكتالوج)',
      categoryAutoHint: 'تلقائي حسب الكتالوج أو نشاط الجلسة',
      newItemSaveWithNameBtn: 'حفظ بالاسم في الكتالوج',
      newItemSkipBtn: 'تخطي (باركود + عدد فقط)',
    },
    duplicate: {
      barcodeTitle: 'تنبيه: باركود مكرر',
      barcodeMessage: (qty, user) =>
        `⚠️ هذا الباركود مجرود مسبقاً (الكمية الحالية: ${qty} - بواسطة: ${user})`,
      barcodeLabel: 'الباركود',
      itemLabel: 'الصنف',
      shelfLabel: 'الرف',
      expiryLabel: 'تاريخ الانتهاء',
      batchLabel: 'التشغيلة',
      incrementPlusOne: 'زيادة الكمية +1',
      incrementPlusQty: (qty) => `زيادة الكمية +${qty}`,
      editManualBtn: 'تعديل الكمية يدوياً',
      manualQtyPromptLabel: 'أدخل الكمية الإجمالية الجديدة:',
      saveManualQtyBtn: 'حفظ الكمية المعدّلة',
      nameTitle: 'تنبيه: اسم صنف مكرر بباركود مختلف',
      nameMessage: (existingBarcode, existingQty, existingUser) =>
        `⚠️ يوجد صنف بنفس الاسم مسجل مسبقاً تحت باركود آخر (${existingBarcode} · الكمية: ${existingQty} · بواسطة: ${existingUser})`,
      mergeWithExistingBtn: 'دمج مع الصنف الموجود',
      saveSeparateBtn: 'حفظ كصنف مستقل',
      continueScanningBtn: 'متابعة المسح',
      cancel: 'تجاهل',
    },
    toolbar: {
      searchPlaceholder: 'ابحث بالاسم أو الباركود أو الرف...',
      clearSearch: 'مسح البحث',
      exportUserCsv: (userName) => `تصدير جردي Excel (${userName})`,
      exportConsolidatedCsv: 'تصدير المجمّع للعميل (.xlsx)',
      clearAll: 'مسح القائمة',
      clearConfirmTitle: 'تأكيد مسح أصناف الجلسة الحالية',
      clearConfirmBody:
        'سيتم تفريغ قائمة الأصناف المجرودة في هذه الجلسة فقط، مع الاحتفاظ بذاكرة أسماء الأصناف للباركود مستقبلاً.',
      clearConfirmAction: 'نعم، مسح القائمة',
      cancel: 'إلغاء',
      exportedUserMessage: (filename) => `تم تصدير ملف Excel للمستخدم: ${filename}`,
      exportedConsolidatedMessage: 'تم تصدير ملف الجرد الشامل المجمّع للعميل بصيغة Excel (.xlsx).',
      noUserItemsMessage: 'لا توجد أصناف مجرودة باسم هذا المستخدم في الجلسة الحالية.',
      clearedMessage: 'تم تفريغ القائمة.',
      archivedMessage: 'تم إنهاء الجلسة وحفظها في الأرشيف لمدة 7 أيام.',
    },
    list: {
      myItemsScope: 'جردي فقط',
      allTeamScope: 'كل الفريق',
      activeItemTitle: 'الصنف الممسوح / المحدد حالياً',
      latestActiveLabel: 'آخر صنف ممسوح · مفعّل للتعديل الفوري',
      tapToEditHint: 'اضغط لتعديل الاسم أو الرف',
      tapToSetShelf: 'إضافة رف',
      doneEditing: 'تم',
      currentCountLabel: 'الكمية المجرودة بالجلسة',
      clearShelfAria: 'مسح الرف',
      savedItemsTitle: 'قائمة الأصناف المجرودة',
      emptyTitle: 'لا توجد أصناف مجرودة في هذه الجلسة بعد',
      emptyBody:
        'شغّل الكاميرا بالأعلى لمسح أول باركود، أو استخدم جهاز PDA، أو أدخل الباركود يدوياً.',
      noSearchResults: 'لا توجد أصناف مطابقة لعبارة البحث.',
      unnamedItem: 'صنف غير مسجل',
      editNameAria: 'اسم الصنف القابل للتعديل',
      categoryLabel: 'التصنيف',
      shelfLabel: 'الرف',
      editShelfAria: 'تعديل رقم أو اسم الرف',
      shelfPlaceholder: 'الرف (مثال: الرف 1)...',
      editCategoryAria: 'تغيير تصنيف الصنف',
      allCategoriesFilter: 'الكل',
      barcodeLabel: 'الباركود',
      expiryLabel: 'الانتهاء',
      batchLabel: 'التشغيلة',
      countedByLabel: 'بواسطة',
      lockedByOtherUser: 'مسجّل بواسطة مستخدم آخر (للقراءة فقط)',
      deleteItemAria: 'حذف الصنف',
      decreaseItemQty: 'إنقاص كمية الصنف',
      increaseItemQty: 'زيادة كمية الصنف',
      itemQuantityAria: 'الكمية المجرودة',
    },
    comparison: {
      uploadTitle: 'رفع ملف النظام الأساسي (القديم)',
      uploadSubtitle:
        'ارفع ملف النظام القديم بصيغة (.xlsx أو .xls أو .csv) للمقارنة التلقائية مع الجرد الفعلي الجديد لكل باركود وعرض الفروقات وحالة كل صنف.',
      uploadButton: 'رفع ملف النظام (.xlsx / .csv)',
      replaceButton: 'استبدال الملف',
      downloadSampleButton: 'تنزيل نموذج (.xlsx)',
      exportReportButton: 'تصدير تقرير المقارنة (.xlsx)',
      clearSystemButton: 'مسح ملف النظام',
      loadedFileLabel: 'الملف المحمّل',
      parseError:
        'تعذر قراءة الملف. تأكد من أنه ملف Excel (.xlsx / .xls) أو CSV يحتوي على الباركود وكمية النظام.',
      emptyFileError: 'الملف المرفوع فارغ أو لا يحتوي على صفوف صالحة.',
      searchPlaceholder: 'ابحث بالرف أو اسم الصنف أو الباركود أو المستخدم...',
      shelfFilterLabel: 'تصفية حسب الرف',
      allShelvesOption: 'جميع الرفوف',
      noShelfOption: 'بدون رف',
      filters: {
        all: 'الكل',
        variances: 'الفروقات فقط',
        shortage: 'النقص',
        surplus: 'الزيادة',
        matched: 'المطابق',
        unregistered: 'غير مسجل في النظام',
      },
      summary: {
        totalItems: 'إجمالي الأصناف',
        matched: 'مطابق',
        shortage: 'نقص',
        surplus: 'زيادة',
        unregistered: 'غير مسجل في النظام',
      },
      columns: {
        barcode: 'الباركود',
        itemName: 'اسم الصنف',
        itemAndBarcode: 'اسم الصنف والباركود',
        shelf: 'الرف',
        systemQty: 'كمية النظام (القديم)',
        actualQty: 'الكمية المجرودة (الجديد)',
        difference: 'الفرق',
        status: 'حالة الصنف',
        responsibleUser: 'المستخدم',
      },
      statusLabels: {
        matched: 'مطابق',
        surplus: 'زيادة',
        shortage: 'نقص',
        unregistered: 'غير مسجل في النظام',
      },
      noUploadTitle: 'ارفع ملف النظام القديم لبدء المقارنة',
      noUploadBody:
        'قم برفع ملف (.xlsx أو .xls أو .csv) يحتوي على (الباركود، اسم الصنف، الرف، كمية النظام)، أو نزّل النموذج (.xlsx) لتجربة المقارنة فوراً.',
      noMatchFilter: 'لا توجد نتائج مطابقة للفلتر أو البحث المحدد.',
      unnamedItem: 'صنف غير مسجل',
    },
  },
  en: {
    appName: 'Elite Stocktaking',
    langToggle: 'عربي',
    langToggleAria: 'Switch to Arabic (RTL)',
    themeToDark: 'Switch to dark mode',
    themeToLight: 'Switch to light mode',
    header: {
      switchUser: 'Sign Out',
      activeClientLabel: 'Client / Store',
      sessionNumberLabel: 'Session No.',
      sessionDateLabel: 'Date',
      sessionUserLabel: 'User',
      sessionStoreLabel: 'Store',
      expiryEnabledBadge: 'Expiry Date Enabled',
      expiryDisabledBadge: 'No Expiry Date',
      skipNameBadge: 'Auto-Skip Unknown Name (Barcode + Qty)',
      promptNameBadge: 'Prompt & Label New Items',
      finishSession: 'Finish & Archive (7d)',
      roleOwner: 'Owner',
      roleCounter: 'Counter',
      sync: {
        syncedLabel: 'Connected & Synced',
        syncedShort: 'Synced',
        syncingLabel: 'Syncing...',
        offlineLabel: 'Offline - Saved Locally',
        offlineShort: 'Offline',
        offlinePendingLabel: (count) => `Offline - Saved (${count})`,
        pendingLabel: (count) => `Pending Sync (${count})`,
        localOnlyLabel: 'Saved Locally',
        localOnlyPendingLabel: (count) => `Local (${count} queued)`,
        localOnlyHint: 'Saved locally on device — sign in with Email/Google to enable live cloud sync',
        errorLabel: 'Retry Sync',
        syncNowBtn: 'Sync Now',
        syncNowAria: 'Sync cloud data now',
        syncedToast: 'All data synchronized with the cloud.',
      },
    },
    login: {
      ownerButton: 'Owner Login',
      title: 'Sign In',
      subtitle: 'Sign in using your Email & Password or your Counter Username & PIN Code.',
      modeEmailTab: 'Email & Password',
      modeUsernameTab: 'Username & Code',
      emailLabel: 'Email Address',
      emailPlaceholder: 'name@example.com',
      usernameLabel: 'Username',
      usernamePlaceholder: 'Enter username...',
      passwordLabel: 'Password / PIN Code',
      passwordPlaceholder: 'Enter password or code...',
      submitButton: 'Sign In',
      forgotPasswordLink: 'Forgot Password?',
      forgotTitle: 'Reset Password',
      forgotSubtitle: 'Enter your email address and we will send you a password reset link.',
      forgotSubmitButton: 'Send Reset Link',
      forgotSentMessage: (email) =>
        `Password reset link sent to ${email}. Check your inbox or spam folder.`,
      backToLogin: 'Back to Sign In',
      googleButton: 'Continue with Google',
      privateAppHint: 'Private App — Access is restricted to Owners and Owner-authorized team accounts.',
      unauthorizedPrivateError:
        'Private app: This email is not authorized to sign in. Please ask an Owner to add your email first.',
      invalidCredentialsError: 'Invalid email / username or password.',
      emailRequiredError: 'Please enter a valid email address.',
      weakPasswordError: 'Password must be at least 6 characters long.',
      providerDisabledError:
        'Email/Password sign-in is not enabled in Firebase Console yet. Enable Email/Password under Authentication > Sign-in method, or use Google / Username sign-in.',
      suspendedError: 'This account has been suspended by the Owner.',
      verifyEmailBannerTitle: 'Verify Your Email Address',
      verifyEmailBannerBody: (email) =>
        `We sent a verification link to ${email}. Open the link in your inbox, then tap refresh to continue.`,
      resendVerificationBtn: 'Resend Verification Email',
      verifyEmailRefreshBtn: 'I Verified — Refresh',
      verificationResentMsg: 'Verification email re-sent to your inbox.',
      ownerModalTitle: 'Owner Login',
      ownerModalSubtitle: 'Enter the Owner secret code to unlock the full Owner Control Dashboard.',
      ownerCodeLabel: 'Owner Secret Code',
      ownerCodePlaceholder: 'Enter Owner secret code (default 0000)...',
      ownerDefaultCodeNote: 'Default Owner secret code: 0000 (changeable in Owner Dashboard)',
      ownerSubmitButton: 'Enter Owner Dashboard',
      ownerInvalidCodeError: 'Invalid Owner secret code.',
      cloudPairedNotice: (email) => `Cloud Sync currently paired to: ${email}`,
      unlinkCloudBtn: 'Disconnect Cloud Sync',
      cancel: 'Cancel',
    },
    ownerDashboard: {
      title: 'Owner Control Dashboard',
      subtitle: 'Full control over users & passwords, client expiry date settings, error correction, and Excel (.xlsx) consolidation.',
      subTabs: {
        sessions: 'Sessions & Expiry Mode',
        review: 'Review & Fix Errors',
        catalog: 'Catalog Database',
        users: 'Users & Passwords',
        exports: 'Excel Exports & Merge',
      },
      sessions: {
        createTitle: 'Start New Client Stocktake Session',
        clientLabel: 'Store / Client Name',
        clientPlaceholder: 'e.g., Al-Amal Pharmacy, Al-Noor Supermarket',
        expiryModeLabel: 'Client Expiry Date Mode',
        withExpiryOption: 'Count WITH Expiry Date',
        withExpiryHint: 'Expiry Date is required (or auto-extracted from GS1 barcodes) and included in Excel (.xlsx) exports.',
        withoutExpiryOption: 'Count WITHOUT Expiry Date',
        withoutExpiryHint: 'Hides the Expiry Date field completely from the counter screen for maximum speed.',
        unknownItemModeLabel: 'Unknown Items Handling (Name)',
        skipNameOption: 'Fast Barcode & Qty Only (Auto-Skip Name)',
        skipNameHint: 'Scanning any barcode not in the catalog skips asking for a name and logs barcode + qty (1) immediately with zero popups.',
        promptNameOption: 'Recognize & Prompt for New Items',
        promptNameHint: 'Known catalog items auto-fill; new unknown barcodes prompt for a name or offer a one-tap "Skip" button.',
        defaultCategoryLabel: 'Default Client Activity & Auto-Category',
        pharmacyPresetLabel: 'Pharmacy (Medications)',
        pharmacyPresetHint: 'Automatically assigns "Medications" to newly scanned unknown items unless changed manually.',
        supermarketPresetLabel: 'Supermarket & Grocery',
        supermarketPresetHint: 'Automatically assigns "Supermarket & Grocery" to newly scanned unknown items.',
        customDefaultCategoryLabel: 'Or choose default category for this session:',
        createButton: 'Start Client Session',
        activeSessionSettingsTitle: 'Active Session Settings',
        saveSessionSettings: 'Save Changes',
        savedSettingsToast: 'Session settings updated.',
        finishArchiveBtn: 'Finish & Archive Session (7d)',
        allSessionsTitle: 'Sessions & 7-Day Archive',
        activeBadge: 'Active',
        archivedBadge: 'Archived',
        openSessionBtn: 'Set Active',
        deleteSessionAria: 'Delete session',
        skuCountLabel: (c) => `${c} SKUs`,
        unitsCountLabel: (c) => `${c} units`,
        emptySessions: 'No sessions created yet.',
        noActiveWarning: 'No active session selected. Start a new client session or open one below.',
      },
      review: {
        title: 'Review All User Counts & Fix Mistakes',
        subtitle: 'Inspect items counted by every user, adjust quantities, names, categories, or expiry dates, or permanently delete mistaken entries.',
        filterByUserLabel: 'Filter by User',
        allUsersOption: 'All Users',
        allCategoriesFilter: 'All',
        categoryLabel: 'Category',
        shelfLabel: 'Shelf',
        shelfPlaceholder: 'Shelf number or name...',
        searchPlaceholder: 'Search by barcode, item name, shelf, or user...',
        deleteItemBtn: 'Delete Item',
        expiryLabel: 'Expiry Date',
        countedByLabel: 'Counted By',
        emptyItems: 'No items counted in the active session yet.',
        noMatches: 'No items match the selected filter or search.',
      },
      users: {
        ownerCodeTitle: 'Owner Secret Code',
        ownerCodeSubtitle: 'Set a custom secret code to protect Owner Dashboard access.',
        currentOwnerCodeLabel: 'Current Owner Code',
        newOwnerCodePlaceholder: 'New Owner code...',
        saveOwnerCodeBtn: 'Update Owner Code',
        ownerCodeUpdated: 'Owner secret code updated.',
        addTitle: 'Add New User',
        nameLabel: 'Username',
        namePlaceholder: 'e.g., Ahmed or User 4',
        roleLabel: 'Role',
        roleCounter: 'Counter',
        roleOwner: 'Owner',
        passwordLabel: 'Password / PIN Code',
        passwordPlaceholder: 'e.g., 4444',
        addButton: 'Add User',
        existingTitle: 'Registered Users (Rename / Change Code / Suspend / Delete)',
        statusActive: 'Active',
        statusSuspended: 'Suspended',
        suspendBtn: 'Suspend',
        activateBtn: 'Activate',
        saveChangesBtn: 'Save',
        deleteUserAria: 'Delete user',
        validationName: 'Please enter a username.',
        validationPassword: 'Please enter a password / PIN code.',
        validationDuplicate: 'Another user with this username already exists.',
        savedMessage: 'User updated successfully.',
        coOwnerTitle: 'Authorize Another Owner Email',
        coOwnerSubtitle:
          'Add an email address for a partner or co-owner to grant full Owner access (via Google Sign-In or Email & Password).',
        coOwnerEmailLabel: 'Co-Owner Email',
        coOwnerEmailPlaceholder: 'partner@example.com',
        coOwnerNameLabel: 'Name (Optional)',
        coOwnerNamePlaceholder: 'e.g., Managing Partner',
        coOwnerPassLabel: 'Initial Password (Optional — 6+ chars)',
        coOwnerPassPlaceholder: 'Leave blank for Google Sign-In only...',
        coOwnerAddBtn: 'Add Co-Owner Email',
        coOwnerAddedGoogleOnlyMsg: (email) =>
          `Added ${email} as an authorized Owner. They can now sign in via Google.`,
        coOwnerAddedWithPassMsg: (email) =>
          `Added ${email} as an Owner and sent an email verification link for Email/Password sign-in.`,
        coOwnerAddedAlreadyRegisteredMsg: (email) =>
          `Authorized ${email} as an Owner (account already exists).`,
        coOwnerAddedLocalWarning:
          'Note: You are signed in locally with code (0000). Sign in with your Firebase Owner email to sync this invite for remote devices.',
        coOwnerValidationEmail: 'Please enter a valid email address.',
        coOwnerPrimaryLabel: 'Primary App Owner',
        coOwnerListTitle: 'Authorized Owner Emails',
        coOwnerEmpty: 'No additional Owner emails added yet.',
        coOwnerPendingSyncBadge: 'Pending cloud sync',
        coOwnerRemoveAria: 'Revoke email access',
        resetPasswordBtn: 'Reset Password',
        resettingPasswordBtn: 'Sending...',
        resetPasswordSentMsg: (email) =>
          `Password reset link sent to ${email}. Check your inbox or spam folder.`,
        resetPasswordErrorMsg: 'Could not send reset link. Verify internet connection and Email/Password provider in Firebase.',
        resetOwnerCodeBtn: 'Reset to Default (0000)',
        resetOwnerCodeSuccess: 'Owner secret code reset to 0000.',
        togglePasswordAria: 'Show or hide password',
      },
      exports: {
        perUserTitle: 'Download Individual User Excel Files (.xlsx)',
        perUserSubtitle: 'Export each counter’s items in an individual Excel (.xlsx) file named by Client and User with text-formatted barcodes.',
        downloadUserBtn: 'Download Excel (.xlsx)',
        noUsersCounted: 'No users have counted items in this session yet.',
        masterTitle: 'Consolidate All Users into One Master Excel File',
        masterSubtitle: 'Combine every user’s counts in the active session into one final Excel (.xlsx) workbook with per-user breakdowns.',
        downloadMasterBtn: 'Download Master Consolidated (.xlsx)',
        filesMergeTitle: 'Merge External User Excel / CSV Files from Separate Devices',
        filesMergeSubtitle: 'Upload individual user files (.xlsx, .xls, or .csv) to merge them into one Excel workbook or import into the active session.',
        uploadFilesBtn: 'Select Excel / CSV Files',
        exportMergedBtn: 'Export Merged Final (.xlsx)',
        applyToActiveBtn: 'Merge into Active Session',
        clearFilesBtn: 'Clear Files',
        loadedFilesCount: (files, skus, units) =>
          `Merged ${files} files: ${skus} SKUs · ${units} total units`,
        filesError: 'No valid rows found in the selected files.',
        mergedSuccess: 'Merged consolidated Excel (.xlsx) file exported.',
        appliedSuccess: 'Merged items added to the active session.',
      },
      catalog: {
        title: 'Massive Item Catalog Database (IndexedDB + Excel / CSV)',
        subtitle:
          'High-speed IndexedDB storage built to hold tens of thousands of supermarket & pharmacy SKUs with zero lag, supporting Barcode, Arabic Name, and English Name columns.',
        totalCountLabel: (c) => `Total Saved Items: ${c.toLocaleString('en-US')} SKUs`,
        builtinCountLabel: (c) => `Built-in: ${c.toLocaleString('en-US')}`,
        importedCountLabel: (c) => `Imported: ${c.toLocaleString('en-US')}`,
        learnedCountLabel: (c) => `Auto-learned: ${c.toLocaleString('en-US')}`,
        importBtn: 'Import Massive Catalog (Excel / CSV)',
        importProgressMsg: (saved, total) =>
          `Saving to IndexedDB: ${saved.toLocaleString('en-US')} / ${total.toLocaleString('en-US')} items...`,
        downloadTemplateBtn: 'Download Catalog Template (.xlsx)',
        exportCatalogBtn: 'Export Full Catalog (.xlsx)',
        clearImportedBtn: 'Clear Imported Only',
        resetCatalogBtn: 'Clear & Reset Custom Catalog',
        importSuccess: (count) =>
          `Successfully imported and saved ${count.toLocaleString('en-US')} items into IndexedDB.`,
        importError:
          'Could not parse file. Ensure it includes a Barcode column and an Arabic or English Name column.',
        clearedImportedSuccess: 'Cleared imported entries while keeping built-in & learned catalog.',
        resetCatalogSuccess: 'Reset catalog storage back to the built-in database.',
        searchPlaceholder: 'Search catalog by Arabic name, English name, or last 4 barcode digits...',
        tableEmpty: 'No catalog items match your search.',
        showingLimitNote: (shown, total) =>
          `Showing first ${shown} matches out of ${total.toLocaleString('en-US')} items`,
        colBarcode: 'Barcode / GTIN',
        colArabicName: 'Arabic Name',
        colEnglishName: 'English Name',
        colCategory: 'Category',
        colShelf: 'Shelf',
        shelfPlaceholder: 'e.g., Shelf 1 or A-2...',
        allShelvesFilter: 'All Shelves',
        noShelfFilterOption: 'No Shelf Assigned',
        bulkShelfTitle: 'Assign Shelf to Item(s)',
        bulkShelfPlaceholder: 'Enter shelf number or name (e.g., Shelf 1, Dairy Shelf, A-2)...',
        applyShelfSelectedBtn: (count) => `Assign Selected (${count})`,
        applyShelfFilteredBtn: (count) => `Assign All Shown (${count})`,
        clearShelfSelectedBtn: 'Clear Shelf',
        selectAllVisibleAria: 'Select or deselect all visible items',
        selectRowAria: 'Select item',
        bulkShelfAppliedMsg: (count, shelf) =>
          `Assigned shelf "${shelf}" to ${count.toLocaleString('en-US')} item(s) and saved.`,
        bulkShelfClearedMsg: (count) =>
          `Cleared shelf from ${count.toLocaleString('en-US')} item(s).`,
        bulkShelfRequiredErr: 'Please enter a shelf name or number first.',
        saveShelfAria: 'Save shelf',
        shelfUpdatedMsg: 'Shelf saved successfully.',
        colSource: 'Source',
        sourceBuiltin: 'Built-in',
        sourceImported: 'Imported',
        sourceLearned: 'Learned',
        allCategoriesFilter: 'All',
        categoryManagerTitle: 'Product Categories Manager',
        categoryManagerSubtitle:
          'All 6 core categories are ready by default. Add custom categories here to use them instantly across counting, filters, and CSV exports.',
        newCategoryArPlaceholder: 'Arabic category name (e.g., مستلزمات أطفال)',
        newCategoryEnPlaceholder: 'English name (optional)',
        addCategoryBtn: 'Add Category',
        categoryAddedMsg: 'New custom category added.',
        categoryRequiredErr: 'Please enter a category name first.',
        categoryDuplicateErr: 'This category already exists.',
        builtinCategoryTag: 'Core',
        deleteCategoryAria: 'Delete custom category',
      },
    },
    tabs: {
      ownerDashboard: 'Owner Dashboard',
      quickCount: 'Quick Count',
      comparison: 'Audit Comparison',
    },
    counterNoSession: {
      title: 'No Active Session Available',
      body: 'Please ask the Owner to start a client stocktake session and configure its settings.',
    },
    stats: {
      totalSkus: 'Counted SKUs',
      totalUnits: 'Total Units',
      lastAction: 'Last Barcode',
      noneYet: 'None yet',
    },
    camera: {
      openButton: 'Open Camera to Scan Barcode',
      openButtonSub: 'Rear camera with red guide line & automatic GS1 expiry parsing',
      startCamera: 'Start Camera',
      stopCamera: 'Stop Camera',
      liveBadge: 'Camera Live',
      pausedBadge: 'Camera Off',
      pausedHint: 'Tap Start Camera for live scanning above, or enter a barcode below.',
      modalTitle: 'Camera Barcode Scanner',
      guideHint: 'Align the barcode on the red center guide line',
      close: 'Close',
      switchCamera: 'Switch Camera',
      torchOn: 'Flash On',
      torchOff: 'Flash Off',
      starting: 'Starting rear camera...',
      permissionError:
        'Unable to access camera. Allow camera permission or use manual / laser scanner entry.',
      notSupportedError:
        'Camera is unavailable on this device. Use manual entry or a handheld laser barcode scanner.',
      timeoutError:
        'Camera startup timed out or was blocked by this browser. Tap Retry or open the app in a standalone tab.',
      retryButton: 'Retry Camera',
      tapToPlay: 'Tap here to start camera preview',
      scannedPrefix: 'Scanned',
    },
    form: {
      sectionTitle: 'Instant Entry or Android PDA / Laser Scanner',
      manualEntryToggle: 'Detailed Entry',
      pdaReadyBadge: 'PDA Wedge Active — Scan Anywhere',
      pdaAutoAddLabel: 'Auto-add on PDA scan',
      pdaAutoScannedMsg: (label) => `PDA Scanned: ${label}`,
      recognizedItemLabel: 'Recognized Catalog Item',
      batchLabel: 'Batch',
      autocompleteHint: (count) => `Catalog Matches (${count}) — Tap to select`,
      barcodeLabel: 'Barcode or Last 4 Digits',
      barcodePlaceholder: 'Scan PDA / DataMatrix or type barcode / last 4 digits...',
      gs1DetectedHint: 'GS1 decoded: GTIN, Expiry Date & Batch extracted automatically',
      nameLabel: 'Item Name (Arabic / English Search)',
      nameOptional: 'Optional / Auto',
      namePlaceholder: 'Type Arabic or English (e.g., بنادول or Panadol)...',
      nameAutoFilledHint: 'Auto-filled from permanent item catalog',
      expiryLabel: 'Expiry Date (Required)',
      expiryRequired: 'Please enter the expiry date for this item.',
      qtyLabel: 'Quantity',
      decreaseQty: 'Decrease quantity',
      increaseQty: 'Increase quantity',
      submitButton: 'Add / Save Item',
      barcodeRequired: 'Please enter a barcode number first.',
      addedMessage: (qty, label) => `Added ${qty} × ${label}`,
      expiryModalTitle: 'Enter Item Expiry Date',
      expiryModalSubtitle: (barcode) => `Barcode ${barcode} has no embedded GS1 expiry date. Select the expiry date to finish adding:`,
      expiryModalSave: 'Confirm & Save Item',
      expiryModalCancel: 'Cancel',
      newItemModalTitle: 'New Unknown Item Detected',
      newItemModalSubtitle: (barcode) => `Barcode ${barcode} is not in your catalog. Enter its name to save permanently, or tap "Skip" for barcode + qty only:`,
      newItemNameLabel: 'Item Name (Optional — saved to catalog)',
      newItemNamePlaceholder: 'Type item name or tap Skip...',
      newItemExpiryHintLabel: 'Expiry Date',
      newItemCategoryLabel: 'Category',
      categoryLabel: 'Category',
      shelfLabel: 'Shelf',
      shelfInputLabel: 'Shelf (Number or Name)',
      shelfInputPlaceholder: 'e.g., 1, Shelf 1, or Dairy Shelf...',
      shelfAutoHint: 'Auto from catalog or enter manually',
      newItemShelfLabel: 'Shelf (Optional — saved to catalog)',
      categoryAutoHint: 'Auto-assigned from catalog or session activity',
      newItemSaveWithNameBtn: 'Save Name & Add',
      newItemSkipBtn: 'Skip (Barcode + Qty Only)',
    },
    duplicate: {
      barcodeTitle: 'Alert: Duplicate Barcode',
      barcodeMessage: (qty, user) =>
        `⚠️ This barcode has already been counted (Current qty: ${qty} - by: ${user})`,
      barcodeLabel: 'Barcode',
      itemLabel: 'Item',
      shelfLabel: 'Shelf',
      expiryLabel: 'Expiry Date',
      batchLabel: 'Batch',
      incrementPlusOne: 'Increase Qty +1',
      incrementPlusQty: (qty) => `Increase Qty +${qty}`,
      editManualBtn: 'Edit Qty Manually',
      manualQtyPromptLabel: 'Enter new total quantity:',
      saveManualQtyBtn: 'Save Updated Qty',
      nameTitle: 'Alert: Duplicate Item Name on Different Barcode',
      nameMessage: (existingBarcode, existingQty, existingUser) =>
        `⚠️ An item with this name already exists under another barcode (${existingBarcode} · Qty: ${existingQty} · by: ${existingUser})`,
      mergeWithExistingBtn: 'Merge with Existing Item',
      saveSeparateBtn: 'Save as Separate Item',
      continueScanningBtn: 'Continue Scanning',
      cancel: 'Dismiss',
    },
    toolbar: {
      searchPlaceholder: 'Search by item name, barcode, or shelf...',
      clearSearch: 'Clear search',
      exportUserCsv: (userName) => `Export My Excel (${userName})`,
      exportConsolidatedCsv: 'Consolidated Client (.xlsx)',
      clearAll: 'Clear List',
      clearConfirmTitle: 'Clear items in current session?',
      clearConfirmBody:
        'Only counted items in this session will be cleared. Learned barcode item names remain saved for future scans.',
      clearConfirmAction: 'Yes, Clear List',
      cancel: 'Cancel',
      exportedUserMessage: (filename) => `Exported Excel file: ${filename}`,
      exportedConsolidatedMessage: 'Consolidated client Excel (.xlsx) exported.',
      noUserItemsMessage: 'No items counted by this user in the active session yet.',
      clearedMessage: 'List cleared.',
      archivedMessage: 'Session finished and saved in archive for 7 days.',
    },
    list: {
      myItemsScope: 'My Counts Only',
      allTeamScope: 'All Team',
      activeItemTitle: 'Current Scanned / Selected Item',
      latestActiveLabel: 'Latest Scanned · Ready to Edit',
      tapToEditHint: 'Tap to edit name or shelf',
      tapToSetShelf: 'Add shelf',
      doneEditing: 'Done',
      currentCountLabel: 'Counted in Session',
      clearShelfAria: 'Clear shelf',
      savedItemsTitle: 'Counted Items List',
      emptyTitle: 'No items counted in this session yet',
      emptyBody:
        'Start the camera above to scan a barcode, use your PDA scan trigger, or enter a barcode manually.',
      noSearchResults: 'No counted items match your search.',
      unnamedItem: 'Unregistered item',
      editNameAria: 'Editable item name',
      categoryLabel: 'Category',
      shelfLabel: 'Shelf',
      editShelfAria: 'Edit item shelf',
      shelfPlaceholder: 'Shelf (e.g., Shelf 1)...',
      editCategoryAria: 'Change item category',
      allCategoriesFilter: 'All',
      barcodeLabel: 'Barcode',
      expiryLabel: 'Expiry',
      batchLabel: 'Batch',
      countedByLabel: 'By',
      lockedByOtherUser: 'Recorded by another user (read-only)',
      deleteItemAria: 'Delete item',
      decreaseItemQty: 'Decrease item quantity',
      increaseItemQty: 'Increase item quantity',
      itemQuantityAria: 'Counted quantity',
    },
    comparison: {
      uploadTitle: 'Upload System Baseline File (Old)',
      uploadSubtitle:
        'Upload the old system baseline (.xlsx, .xls, or .csv) to automatically compare per barcode against the new physical count with status, shelf, and user attribution.',
      uploadButton: 'Upload System (.xlsx / .csv)',
      replaceButton: 'Replace File',
      downloadSampleButton: 'Download Sample (.xlsx)',
      exportReportButton: 'Export Comparison (.xlsx)',
      clearSystemButton: 'Clear System File',
      loadedFileLabel: 'Loaded file',
      parseError:
        'Could not parse file. Ensure it is a valid Excel (.xlsx / .xls) or CSV file with Barcode and System Quantity columns.',
      emptyFileError: 'The uploaded file contains no valid data rows.',
      searchPlaceholder: 'Search by shelf, item name, barcode, or user...',
      shelfFilterLabel: 'Filter by Shelf',
      allShelvesOption: 'All Shelves',
      noShelfOption: 'No Shelf',
      filters: {
        all: 'All',
        variances: 'Discrepancies Only',
        shortage: 'Shortage',
        surplus: 'Surplus',
        matched: 'Matched',
        unregistered: 'Not in System',
      },
      summary: {
        totalItems: 'Total Items',
        matched: 'Matched',
        shortage: 'Shortage',
        surplus: 'Surplus',
        unregistered: 'Not in System',
      },
      columns: {
        barcode: 'Barcode',
        itemName: 'Item Name',
        itemAndBarcode: 'Item Name & Barcode',
        shelf: 'Shelf',
        systemQty: 'System Qty (Old)',
        actualQty: 'Counted Qty (New)',
        difference: 'Difference',
        status: 'Item Status',
        responsibleUser: 'User',
      },
      statusLabels: {
        matched: 'Matched',
        surplus: 'Surplus',
        shortage: 'Shortage',
        unregistered: 'Not in System',
      },
      noUploadTitle: 'Upload an old system file to start comparison',
      noUploadBody:
        'Upload an Excel (.xlsx / .xls) or CSV file containing (Barcode, Item Name, Shelf, System Quantity), or download the sample (.xlsx) file to test immediately.',
      noMatchFilter: 'No items match the current search or status filter.',
      unnamedItem: 'Unregistered item',
    },
  },
};
