import type { AccountType, CoaOnboardingTemplate } from './ledger-setup';

export interface LedgerSetupSliceCopy {
  readonly accountTypes: Readonly<Record<AccountType, string>>;
  readonly hub: {
    readonly subtitle: string;
    readonly foundationSection: string;
    readonly foundationDescription: string;
    readonly masterDataSection: string;
    readonly masterDataDescription: string;
    readonly badgeStep1: string;
    readonly badgeStep2: string;
    readonly badgeCalendar: string;
    readonly badgeHierarchy: string;
    readonly badgeMasterData: string;
    readonly companySettingsDesc: string;
    readonly accountsDesc: string;
    readonly fiscalYearsDesc: string;
    readonly costCentersDesc: string;
    readonly currenciesDesc: string;
  };
  readonly companySettings: {
    readonly subtitle: string;
    readonly unconfiguredHint: string;
    readonly tabCore: string;
    readonly tabAccounts: string;
    readonly tabGovernance: string;
    readonly linkAccountsNote: string;
    readonly coreSection: string;
    readonly coreSectionHint: string;
    readonly defaultsSection: string;
    readonly defaultsSectionHint: string;
    readonly governanceSection: string;
    readonly governanceSectionHint: string;
    readonly summaryTitle: string;
    readonly summarySubtitle: string;
    readonly summaryNote: string;
    readonly statusConfigured: string;
    readonly statusUnconfigured: string;
    readonly unsavedChanges: string;
    readonly policyStrict: string;
    readonly policyStandard: string;
    readonly metricCurrency: string;
    readonly metricBook: string;
    readonly metricLinkedAccounts: string;
    readonly metricLastUpdated: string;
    readonly notSavedYet: string;
    readonly selectCurrencyPlaceholder: string;
    readonly selectBookPlaceholder: string;
    readonly resetChanges: string;
    readonly functionalCurrencyRequired: string;
    readonly primaryBookRequired: string;
    readonly fxGainAccount: string;
    readonly fxLossAccount: string;
    readonly unrealizedFxGainAccount: string;
    readonly unrealizedFxLossAccount: string;
    readonly retainedEarningsAccount: string;
    readonly roundingAccount: string;
    readonly strictImmutableMode: string;
    readonly strictImmutableModeHint: string;
    readonly noneSelected: string;
    readonly saved: string;
    readonly saveFailed: string;
    readonly loadFailed: string;
    readonly conflictReloaded: string;
  };
  readonly accounts: {
    readonly accountType: string;
    readonly subAccounts: string;
    readonly noParent: string;
    readonly codeHint: string;
    readonly hasChildrenHint: string;
    readonly applyTemplate: string;
    readonly importExcel: string;
    readonly expandAll: string;
    readonly collapseAll: string;
    readonly noMatches: string;
    readonly emptyTree: string;
    readonly emptyTreeHint: string;
    readonly accountCodeRequired: string;
    readonly specificCurrencyRequired: string;
    readonly forbidden: string;
  };
  readonly onboarding: {
    readonly title: string;
    readonly subtitle: string;
    readonly templateLabel: string;
    readonly templates: Readonly<Record<CoaOnboardingTemplate, string>>;
    readonly templateHints: Readonly<Record<CoaOnboardingTemplate, string>>;
    readonly seedStarterJournals: string;
    readonly seedDefaultMappings: string;
    readonly apply: string;
    readonly appliedSummary: (accounts: number, journals: number, mappings: number) => string;
    readonly applyFailed: string;
  };
  readonly importDialog: {
    readonly title: string;
    readonly subtitle: string;
    readonly downloadTemplate: string;
    readonly selectFile: string;
    readonly parsedCount: (count: number) => string;
    readonly parseFailed: string;
    readonly noRows: string;
    readonly importAction: string;
    readonly importedSummary: (count: number) => string;
    readonly importFailed: string;
    readonly columns: {
      readonly code: string;
      readonly nameAr: string;
      readonly nameEn: string;
      readonly parentCode: string;
      readonly accountType: string;
      readonly allowPosting: string;
    };
  };
  readonly fiscalYearEditor: {
    readonly stepIdentity: string;
    readonly stepSchedule: string;
    readonly stepPeriods: string;
    readonly identitySection: string;
    readonly identityHint: string;
    readonly scheduleSection: string;
    readonly scheduleHint: string;
    readonly reviewSection: string;
    readonly scheduleReady: (count: number, endDate: string) => string;
    readonly schedulePrompt: string;
    readonly emptyPeriodsTitle: string;
    readonly emptyPeriodsMessage: string;
    readonly backToScheduleAction: string;
    readonly stepProgress: (current: number, total: number) => string;
  };
}

const enCopy: LedgerSetupSliceCopy = {
  accountTypes: {
    1: 'Asset',
    2: 'Liability',
    3: 'Equity',
    4: 'Revenue',
    5: 'Expense',
    6: 'Off-balance',
  },
  hub: {
    subtitle:
      'Configure core accounting policies, chart of accounts, fiscal calendars, cost centers, and currencies.',
    foundationSection: 'Foundation & Governance',
    foundationDescription: 'Core ledger policies, account hierarchy, and fiscal calendars.',
    masterDataSection: 'Dimensions & Currencies',
    masterDataDescription: 'Analytical cost centers and active transaction currencies.',
    badgeStep1: 'Step 1',
    badgeStep2: 'Step 2',
    badgeCalendar: 'Calendar',
    badgeHierarchy: 'Hierarchy',
    badgeMasterData: 'Master Data',
    companySettingsDesc:
      'Set functional currency, primary book, GL default accounts, and posting immutability policy.',
    accountsDesc:
      'Manage the hierarchical chart of accounts, apply starter templates, or import from Excel.',
    fiscalYearsDesc:
      'Create, open, close, and lock fiscal years and auto-generated accounting periods.',
    costCentersDesc:
      'Structure analytical cost centers in a hierarchical tree for reporting and allocation.',
    currenciesDesc: 'Maintain active ISO currencies used across accounting books and transactions.',
  },
  companySettings: {
    subtitle:
      'Configure the company functional currency, primary book, default posting accounts, and posted-entry immutability policy.',
    unconfiguredHint:
      'Company accounting settings have not been saved yet. Choose the functional currency and primary book to initialize them.',
    tabCore: 'Core Ledger',
    tabAccounts: 'GL Default Accounts',
    tabGovernance: 'Posting Governance',
    linkAccountsNote:
      'Operational module accounts (Cash, Bank, AR, AP, Revenue, COGS, VAT) are configured separately in Account Determination (Link Accounts).',
    coreSection: 'Core Ledger Configuration',
    coreSectionHint:
      'Define the base reporting currency and primary accounting book for this company.',
    defaultsSection: 'Default System Accounts',
    defaultsSectionHint:
      'Map posting accounts used automatically for FX revaluation, closing, and rounding.',
    governanceSection: 'Posting Governance',
    governanceSectionHint:
      'Control whether posted journal entries can be hard-voided in open periods.',
    summaryTitle: 'Configuration Summary',
    summarySubtitle: 'Live overview of your active ledger setup',
    summaryNote:
      'Changes apply to future journal postings, FX revaluations, and period-closing entries across this company.',
    statusConfigured: 'Configured',
    statusUnconfigured: 'Not Configured',
    unsavedChanges: 'Unsaved Changes',
    policyStrict: 'Strict Immutable',
    policyStandard: 'Standard Void Allowed',
    metricCurrency: 'Functional Currency',
    metricBook: 'Primary Book',
    metricLinkedAccounts: 'Default Accounts Linked',
    metricLastUpdated: 'Last Updated',
    notSavedYet: 'Not saved yet',
    selectCurrencyPlaceholder: 'Search and select currency…',
    selectBookPlaceholder: 'Search and select primary book…',
    resetChanges: 'Reset',
    functionalCurrencyRequired: 'Select a functional currency.',
    primaryBookRequired: 'Select a primary accounting book.',
    fxGainAccount: 'Realized FX Gain Account',
    fxLossAccount: 'Realized FX Loss Account',
    unrealizedFxGainAccount: 'Unrealized FX Gain Account',
    unrealizedFxLossAccount: 'Unrealized FX Loss Account',
    retainedEarningsAccount: 'Retained Earnings Account',
    roundingAccount: 'Rounding Differences Account',
    strictImmutableMode: 'Strict immutable mode (disable posted Hard Void)',
    strictImmutableModeHint:
      'When enabled, posted manual journal entries cannot be voided directly even in open periods; corrections must use linked reversal entries.',
    noneSelected: 'Not configured',
    saved: 'Company accounting settings saved.',
    saveFailed: 'Unable to save company accounting settings.',
    loadFailed: 'Unable to load company accounting settings.',
    conflictReloaded:
      'Settings were changed by another operation. The latest server values have been reloaded.',
  },
  accounts: {
    accountType: 'Account Type',
    subAccounts: 'Sub-Accounts',
    noParent: 'Top-level account (no parent)',
    codeHint:
      'Proposed automatically from the parent code (for example 1 -> 11 -> 1101) and editable at any time.',
    hasChildrenHint: 'Summary accounts with active sub-accounts cannot allow posting.',
    applyTemplate: 'Starter Template',
    importExcel: 'Import Excel',
    expandAll: 'Expand All',
    collapseAll: 'Collapse All',
    noMatches: 'No accounts match the current search.',
    emptyTree: 'Your Chart of Accounts Is Empty',
    emptyTreeHint:
      'Apply an Egypt or Saudi starter template, import from Excel, or add your first root account.',
    accountCodeRequired: 'Enter a valid account code.',
    specificCurrencyRequired: 'Select a specific currency for this policy.',
    forbidden: 'You do not have permission to view the chart of accounts.',
  },
  onboarding: {
    title: 'Apply Starter Chart of Accounts',
    subtitle:
      'Seed an independent, fully editable company chart plus starter journals and default account links.',
    templateLabel: 'Chart Template',
    templates: {
      1: 'Blank Chart',
      2: 'Egypt Standard (AR/EN)',
      3: 'Saudi Standard (AR/EN)',
    },
    templateHints: {
      1: 'Create only the primary book and optional starter journals without pre-seeded accounts.',
      2: 'Egyptian commercial chart with VAT input/output, withholding tax, FX, and retained earnings accounts.',
      3: 'Saudi commercial chart with VAT input/output, Zakat & income tax provision, FX, and retained earnings accounts.',
    },
    seedStarterJournals: 'Seed standard journals (General, Sales, Purchases, Cash, Bank, FX)',
    seedDefaultMappings: 'Seed default link accounts (Cash, Bank, AR, AP, Revenue, COGS, VAT, FX)',
    apply: 'Apply Template',
    appliedSummary: (accounts, journals, mappings) =>
      `Template applied: ${accounts} accounts, ${journals} journals, and ${mappings} default mappings created.`,
    applyFailed: 'Unable to apply the starter template.',
  },
  importDialog: {
    title: 'Import Accounts from Excel',
    subtitle:
      'Upload an .xlsx or .csv file matching the downloadable template. Parent accounts can appear in any row order.',
    downloadTemplate: 'Download Excel Template',
    selectFile: 'Choose Excel / CSV File',
    parsedCount: (count) => `${count} account rows ready to import.`,
    parseFailed: 'Unable to read the uploaded file. Ensure it is a valid .xlsx or .csv file.',
    noRows: 'The uploaded sheet contains no valid account rows.',
    importAction: 'Import Accounts',
    importedSummary: (count) => `Imported ${count} accounts successfully.`,
    importFailed: 'Unable to import accounts.',
    columns: {
      code: 'Code',
      nameAr: 'Arabic Name',
      nameEn: 'English Name',
      parentCode: 'Parent Code',
      accountType: 'Type',
      allowPosting: 'Posting',
    },
  },
  fiscalYearEditor: {
    stepIdentity: 'Identity',
    stepSchedule: 'Calendar',
    stepPeriods: 'Periods',
    identitySection: 'Fiscal Year Identity',
    identityHint: 'Enter the fiscal year code, bilingual names, and period frequency.',
    scheduleSection: 'Calendar Range',
    scheduleHint: 'Choose the start date; the 12-month end date is calculated automatically.',
    reviewSection: 'Review & Generated Periods',
    scheduleReady: (count, endDate) => `${count} periods ready (ends ${endDate}).`,
    schedulePrompt:
      'Choose a start date to calculate the 12-month end date and preview generated periods.',
    emptyPeriodsTitle: 'No Periods Generated Yet',
    emptyPeriodsMessage:
      'Select a start date in the Calendar step to preview the generated monthly or quarterly periods.',
    backToScheduleAction: 'Back to Calendar',
    stepProgress: (current, total) => `Step ${current} of ${total}`,
  },
};

const arCopy: LedgerSetupSliceCopy = {
  accountTypes: {
    1: 'أصول',
    2: 'التزامات',
    3: 'حقوق ملكية',
    4: 'إيرادات',
    5: 'مصروفات',
    6: 'خارج الميزانية',
  },
  hub: {
    subtitle:
      'إعداد السياسات المحاسبية الأساسية وشجرة الحسابات والسنوات المالية ومراكز التكلفة والعملات.',
    foundationSection: 'التأسيس والحوكمة',
    foundationDescription: 'السياسات الأساسية للدفتر وشجرة الحسابات والتقويم المالي.',
    masterDataSection: 'الأبعاد والعملات',
    masterDataDescription: 'مراكز التكلفة التحليلية والعملات المعتمدة في المعاملات.',
    badgeStep1: 'الخطوة 1',
    badgeStep2: 'الخطوة 2',
    badgeCalendar: 'تقويم مالي',
    badgeHierarchy: 'هيكل شجري',
    badgeMasterData: 'بيانات أساسية',
    companySettingsDesc:
      'تحديد العملة الوظيفية والدفتر الرئيسي وحسابات الأستاذ الافتراضية وسياسة ثبات القيود.',
    accountsDesc: 'إدارة شجرة الحسابات الهرمية أو تطبيق القوالب الابتدائية أو الاستيراد من Excel.',
    fiscalYearsDesc: 'إنشاء وفتح وإغلاق وإقفال السنوات المالية والفترات المحاسبية.',
    costCentersDesc: 'تنظيم مراكز التكلفة التحليلية في هيكل شجري للتقارير والتوزيع.',
    currenciesDesc: 'إدارة العملات النشطة المستخدمة في الدفاتر المحاسبية والمعاملات.',
  },
  companySettings: {
    subtitle:
      'إعداد العملة الوظيفية للشركة والدفتر الرئيسي والحسابات الافتراضية وسياسة عدم تعديل القيود المرحّلة.',
    unconfiguredHint:
      'لم يتم حفظ إعدادات الحسابات للشركة بعد. اختر العملة الوظيفية والدفتر الرئيسي للبدء.',
    tabCore: 'الإعدادات الأساسية',
    tabAccounts: 'حسابات الأستاذ الافتراضية',
    tabGovernance: 'حوكمة الترحيل',
    linkAccountsNote:
      'يتم ربط حسابات الموديولات التشغيلية (النقدية، البنوك، العملاء، الموردين، المبيعات، التكلفة، الضريبة) في شاشة تحديد الحسابات (Link Accounts) بشكل مستقل.',
    coreSection: 'الإعدادات الأساسية للدفتر',
    coreSectionHint: 'حدد العملة الوظيفية للتقارير والدفتر المحاسبي الرئيسي لهذه الشركة.',
    defaultsSection: 'حسابات النظام الافتراضية',
    defaultsSectionHint: 'اربط حسابات الترحيل المستخدمة تلقائيًا لفروق العملة والإقفال والتقريب.',
    governanceSection: 'حوكمة الترحيل',
    governanceSectionHint: 'تحكم في إمكانية إلغاء القيود المرحّلة مباشرة في الفترات المفتوحة.',
    summaryTitle: 'ملخص الإعدادات',
    summarySubtitle: 'نظرة مباشرة على إعدادات الدفتر الحالية',
    summaryNote:
      'تُطبّق التعديلات على القيود اليومية المستقبلية وإعادة تقييم فروق العملة وإقفال الفترات على مستوى الشركة.',
    statusConfigured: 'مُفعّل',
    statusUnconfigured: 'غير مُهيّأ',
    unsavedChanges: 'تعديلات غير محفوظة',
    policyStrict: 'ثبات صارم',
    policyStandard: 'الإلغاء القياسي مسموح',
    metricCurrency: 'العملة الوظيفية',
    metricBook: 'الدفتر الرئيسي',
    metricLinkedAccounts: 'الحسابات الافتراضية المرتبطة',
    metricLastUpdated: 'آخر تحديث',
    notSavedYet: 'لم يُحفظ بعد',
    selectCurrencyPlaceholder: 'ابحث واختر العملة…',
    selectBookPlaceholder: 'ابحث واختر الدفتر الرئيسي…',
    resetChanges: 'إعادة تعيين',
    functionalCurrencyRequired: 'اختر العملة الوظيفية.',
    primaryBookRequired: 'اختر الدفتر المحاسبي الرئيسي.',
    fxGainAccount: 'حساب أرباح فروق العملة المحققة',
    fxLossAccount: 'حساب خسائر فروق العملة المحققة',
    unrealizedFxGainAccount: 'حساب أرباح فروق العملة غير المحققة',
    unrealizedFxLossAccount: 'حساب خسائر فروق العملة غير المحققة',
    retainedEarningsAccount: 'حساب الأرباح المحتجزة',
    roundingAccount: 'حساب فروق التقريب',
    strictImmutableMode: 'وضع الثبات الصارم (منع إلغاء القيود المرحّلة بـ Void)',
    strictImmutableModeHint:
      'عند التفعيل، يُمنع الإلغاء المباشر للقيود اليدوية المرحّلة حتى في الفترات المفتوحة، ويجب التصحيح بقيود عكسية مرتبطة فقط.',
    noneSelected: 'غير محدد',
    saved: 'تم حفظ إعدادات الحسابات للشركة.',
    saveFailed: 'تعذر حفظ إعدادات الحسابات للشركة.',
    loadFailed: 'تعذر تحميل إعدادات الحسابات للشركة.',
    conflictReloaded: 'تم تعديل الإعدادات بواسطة عملية أخرى. تم إعادة تحميل أحدث القيم من الخادم.',
  },
  accounts: {
    accountType: 'نوع الحساب',
    subAccounts: 'الحسابات الفرعية',
    noParent: 'حساب رئيسي (بدون أب)',
    codeHint: 'يُقترح تلقائيًا من كود الحساب الأب (مثل 1 -> 11 -> 1101) ويمكن تعديله في أي وقت.',
    hasChildrenHint: 'الحسابات التجميعية التي تحتوي على حسابات فرعية نشطة لا تسمح بالترحيل.',
    applyTemplate: 'قالب ابتدائي',
    importExcel: 'استيراد Excel',
    expandAll: 'توسيع الكل',
    collapseAll: 'طي الكل',
    noMatches: 'لا توجد حسابات مطابقة للبحث الحالي.',
    emptyTree: 'شجرة الحسابات فارغة',
    emptyTreeHint:
      'طبّق قالب مصر أو السعودية الابتدائي، أو استورد من Excel، أو أضف أول حساب رئيسي.',
    accountCodeRequired: 'أدخل كود حساب صحيحًا.',
    specificCurrencyRequired: 'اختر عملة محددة لهذه السياسة.',
    forbidden: 'ليس لديك صلاحية عرض شجرة الحسابات.',
  },
  onboarding: {
    title: 'تطبيق قالب شجرة حسابات ابتدائي',
    subtitle: 'إنشاء شجرة حسابات مستقلة وقابلة للتعديل بالكامل مع يوميات ابتدائية وروابط افتراضية.',
    templateLabel: 'قالب الشجرة',
    templates: {
      1: 'شجرة فارغة',
      2: 'القالب المصري القياسي (عربي/إنجليزي)',
      3: 'القالب السعودي القياسي (عربي/إنجليزي)',
    },
    templateHints: {
      1: 'إنشاء الدفتر الرئيسي واليوميات الابتدائية الاختيارية فقط بدون حسابات مسبقة.',
      2: 'شجرة تجارية مصرية تشمل ضريبة القيمة المضافة والخصم والإضافة وفروق العملة والأرباح المحتجزة.',
      3: 'شجرة تجارية سعودية تشمل ضريبة القيمة المضافة ومخصص الزكاة وضريبة الدخل وفروق العملة والأرباح المحتجزة.',
    },
    seedStarterJournals: 'إنشاء اليوميات القياسية (عامة، مبيعات، مشتريات، صندوق، بنك، فروق عملة)',
    seedDefaultMappings:
      'إنشاء روابط الحسابات الافتراضية (نقدية، بنك، عملاء، موردون، مبيعات، تكلفة، ضريبة، فروق عملة)',
    apply: 'تطبيق القالب',
    appliedSummary: (accounts, journals, mappings) =>
      `تم تطبيق القالب: ${accounts} حسابًا، و${journals} يومية، و${mappings} رابط حساب افتراضي.`,
    applyFailed: 'تعذر تطبيق القالب الابتدائي.',
  },
  importDialog: {
    title: 'استيراد الحسابات من Excel',
    subtitle: 'ارفع ملف ‎.xlsx أو ‎.csv مطابقًا للقالب. يمكن وضع الحسابات الأب والفرعية بأي ترتيب.',
    downloadTemplate: 'تحميل قالب Excel',
    selectFile: 'اختر ملف Excel / CSV',
    parsedCount: (count) => `تم تجهيز ${count} حساب للاستيراد.`,
    parseFailed: 'تعذر قراءة الملف المرفوع. تأكد أنه ملف ‎.xlsx أو ‎.csv صالح.',
    noRows: 'الملف المرفوع لا يحتوي على صفوف حسابات صالحة.',
    importAction: 'استيراد الحسابات',
    importedSummary: (count) => `تم استيراد ${count} حساب بنجاح.`,
    importFailed: 'تعذر استيراد الحسابات.',
    columns: {
      code: 'الكود',
      nameAr: 'الاسم العربي',
      nameEn: 'الاسم الإنجليزي',
      parentCode: 'كود الأب',
      accountType: 'النوع',
      allowPosting: 'ترحيل',
    },
  },
  fiscalYearEditor: {
    stepIdentity: 'البيانات',
    stepSchedule: 'النطاق الزمني',
    stepPeriods: 'الفترات',
    identitySection: 'بيانات السنة المالية',
    identityHint: 'أدخل كود السنة المالية والاسمين العربي والإنجليزي ودورية الفترات.',
    scheduleSection: 'النطاق الزمني',
    scheduleHint: 'اختر تاريخ البداية ليُحسب تاريخ النهاية (12 شهرًا) تلقائيًا.',
    reviewSection: 'المراجعة والفترات المُنشأة',
    scheduleReady: (count, endDate) => `${count} فترة جاهزة (تنتهي في ${endDate}).`,
    schedulePrompt: 'اختر تاريخ البداية لحساب تاريخ النهاية (12 شهرًا) ومعاينة الفترات المُنشأة.',
    emptyPeriodsTitle: 'لم تُنشأ فترات بعد',
    emptyPeriodsMessage:
      'اختر تاريخ البداية في خطوة النطاق الزمني لمعاينة الفترات الشهرية أو الربع سنوية.',
    backToScheduleAction: 'العودة إلى النطاق الزمني',
    stepProgress: (current, total) => `الخطوة ${current} من ${total}`,
  },
};

export function accountTypeAccent(type: AccountType): string {
  switch (type) {
    case 1:
      return 'var(--primary)';
    case 2:
      return 'var(--warning)';
    case 3:
      return 'var(--brand-2)';
    case 4:
      return 'var(--success)';
    case 5:
      return 'var(--destructive)';
    case 6:
      return 'var(--muted-foreground)';
  }
}

export function ledgerSetupSliceCopy(language: string): LedgerSetupSliceCopy {
  return language.toLowerCase().startsWith('ar') ? arCopy : enCopy;
}
