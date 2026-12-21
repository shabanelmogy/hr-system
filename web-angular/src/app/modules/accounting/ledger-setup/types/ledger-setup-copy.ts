import type { AccountType, CoaOnboardingTemplate, StandardAccountPurpose } from './ledger-setup';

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
    readonly badgeStep3: string;
    readonly badgeCalendar: string;
    readonly badgeHierarchy: string;
    readonly badgeMasterData: string;
    readonly companySettingsDesc: string;
    readonly accountsDesc: string;
    readonly accountDeterminationDesc: string;
    readonly fiscalYearsDesc: string;
    readonly costCentersDesc: string;
    readonly currenciesDesc: string;
    readonly accountTypesDesc: string;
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
    readonly templateLabel: string;
    readonly templateHints: Readonly<Record<CoaOnboardingTemplate, string>>;
    readonly filePolicy: string;
    readonly emptyTitle: string;
    readonly emptyHint: string;
    readonly duplicateCode: string;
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
  readonly accountDetermination: {
    readonly subtitle: string;
    readonly tabMappings: string;
    readonly tabProfiles: string;
    readonly addMapping: string;
    readonly editMapping: string;
    readonly viewMapping: string;
    readonly mappingDialogSubtitle: string;
    readonly addProfile: string;
    readonly editProfile: string;
    readonly viewProfile: string;
    readonly profileDialogSubtitle: string;
    readonly previewTitle: string;
    readonly previewAction: string;
    readonly runPreview: string;
    readonly filterBook: string;
    readonly filterPurpose: string;
    readonly allBooks: string;
    readonly allPurposes: string;
    readonly resetFilters: string;
    readonly searchPlaceholder: string;
    readonly fieldBook: string;
    readonly fieldPurpose: string;
    readonly customPurposeOption: string;
    readonly customPurposeCode: string;
    readonly fieldAccount: string;
    readonly fieldSource: string;
    readonly fieldContext: string;
    readonly fieldEffectiveFrom: string;
    readonly fieldEffectiveTo: string;
    readonly fieldEffectiveRange: string;
    readonly fieldCode: string;
    readonly fieldPriority: string;
    readonly fieldVersion: string;
    readonly fieldAsOfDate: string;
    readonly companyDefault: string;
    readonly openEnded: string;
    readonly selectBookPlaceholder: string;
    readonly selectAccountPlaceholder: string;
    readonly effectiveToHint: string;
    readonly effectiveRangeInvalid: string;
    readonly priorityInvalid: string;
    readonly versionInvalid: string;
    readonly emptyMappingsTitle: string;
    readonly emptyMappingsMessage: string;
    readonly emptyProfilesTitle: string;
    readonly emptyProfilesMessage: string;
    readonly resolveStatuses: {
      readonly 1: string;
      readonly 2: string;
      readonly 3: string;
    };
    readonly resolveResolvedHint: string;
    readonly resolveMissingHint: string;
    readonly resolveAmbiguousHint: string;
    readonly resolvedAccount: string;
    readonly candidatesTitle: string;
    readonly candidateRule: string;
    readonly candidateSpecificity: string;
    readonly candidatePriority: string;
    readonly ruleTypeMapping: string;
    readonly ruleTypeProfile: string;
    readonly previewEmptyHint: string;
    readonly previewFailed: string;
    readonly loadFailed: string;
    readonly mappingCreated: string;
    readonly mappingUpdated: string;
    readonly accountNotPostable: string;
    readonly invalidBook: string;
    readonly mappingOverlap: string;
    readonly profileVersionConflict: string;
    readonly mappingSaveFailed: string;
    readonly profileCreated: string;
    readonly profileUpdated: string;
    readonly profileSaveFailed: string;
    readonly conflictReloaded: string;
    readonly purposes: Readonly<Record<StandardAccountPurpose, string>>;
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
    badgeStep3: 'Step 3',
    badgeCalendar: 'Calendar',
    badgeHierarchy: 'Hierarchy',
    badgeMasterData: 'Master Data',
    companySettingsDesc:
      'Set functional currency, primary book, GL default accounts, and posting immutability policy.',
    accountsDesc:
      'Manage the hierarchical chart of accounts, apply starter templates, or import from Excel.',
    accountDeterminationDesc:
      'Link operational purposes to GL posting accounts, manage posting profiles, and preview rule resolution.',
    fiscalYearsDesc:
      'Create, open, close, and lock fiscal years and auto-generated accounting periods.',
    costCentersDesc:
      'Structure analytical cost centers in a hierarchical tree for reporting and allocation.',
    currenciesDesc: 'Maintain active ISO currencies used across accounting books and transactions.',
    accountTypesDesc:
      'Maintain company-specific account classifications while preserving accounting nature rules.',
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
    subtitle: 'Review the accounts before importing them into the chart of accounts.',
    templateLabel: 'Template data',
    templateHints: {
      1: 'Download the required headers and instructions without starter account rows.',
      2: 'Download a ready Egypt chart starter with bilingual account names and common ledger rows.',
      3: 'Download a ready Saudi chart starter with bilingual account names and common ledger rows.',
    },
    filePolicy:
      'Use the first worksheet of an XLSX, XLS or CSV file with up to 1,000 accounts. Parent accounts can appear in any order.',
    emptyTitle: 'Choose a file to preview your accounts',
    emptyHint: 'Use the template to prepare up to 1,000 accounts in XLSX, XLS or CSV format.',
    duplicateCode: 'Duplicate account code',
    parseFailed: 'Unable to read this file. Choose a valid XLSX, XLS or CSV file.',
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
  accountDetermination: {
    subtitle:
      'Map operational purposes to GL posting accounts, manage versioned posting profiles, and run read-only resolution previews.',
    tabMappings: 'Link Accounts',
    tabProfiles: 'Posting Profiles',
    addMapping: 'Add Account Mapping',
    editMapping: 'Edit Account Mapping',
    viewMapping: 'Account Mapping Details',
    mappingDialogSubtitle:
      'Direct effective mapping from an operational purpose to a posting account.',
    addProfile: 'Add Posting Profile',
    editProfile: 'Edit Posting Profile',
    viewProfile: 'Posting Profile Details',
    profileDialogSubtitle:
      'Named, versioned, priority-ordered rule evaluated during account resolution.',
    previewTitle: 'Account Resolution Preview',
    previewAction: 'Resolution Preview',
    runPreview: 'Run Preview',
    filterBook: 'Book',
    filterPurpose: 'Purpose',
    allBooks: 'All Books',
    allPurposes: 'All Purposes',
    resetFilters: 'Reset Filters',
    searchPlaceholder: 'Search purpose, code, or account…',
    fieldBook: 'Accounting Book',
    fieldPurpose: 'Purpose',
    customPurposeOption: 'Custom Purpose Code…',
    customPurposeCode: 'Purpose Code',
    fieldAccount: 'Posting Account',
    fieldSource: 'Source Scope',
    fieldContext: 'Context Scope',
    fieldEffectiveFrom: 'Effective From',
    fieldEffectiveTo: 'Effective To',
    fieldEffectiveRange: 'Effective Range',
    fieldCode: 'Code',
    fieldPriority: 'Priority',
    fieldVersion: 'Version',
    fieldAsOfDate: 'As Of Date',
    companyDefault: 'Company Default',
    openEnded: 'Open-ended',
    selectBookPlaceholder: 'Search and select book…',
    selectAccountPlaceholder: 'Search and select posting account…',
    effectiveToHint: 'Leave blank for an open-ended rule.',
    effectiveRangeInvalid: 'Effective end date cannot precede start date.',
    priorityInvalid: 'Enter a whole number of 0 or greater.',
    versionInvalid: 'Enter a whole number of 1 or greater.',
    emptyMappingsTitle: 'No Account Mappings Found',
    emptyMappingsMessage:
      'Apply a starter chart template with default mappings or add your first link account.',
    emptyProfilesTitle: 'No Posting Profiles Found',
    emptyProfilesMessage:
      'Posting profiles are optional priority rules. Add one when a purpose needs versioned overrides.',
    resolveStatuses: {
      1: 'Resolved',
      2: 'No Match',
      3: 'Ambiguous',
    },
    resolveResolvedHint: 'One effective rule uniquely resolved the posting account.',
    resolveMissingHint: 'No active account mapping or posting profile matched this criteria.',
    resolveAmbiguousHint:
      'Multiple effective rules tied on specificity and priority. Adjust priorities or date ranges.',
    resolvedAccount: 'Resolved Account',
    candidatesTitle: 'Evaluated Candidates',
    candidateRule: 'Rule',
    candidateSpecificity: 'Specificity',
    candidatePriority: 'Priority',
    ruleTypeMapping: 'Link Account',
    ruleTypeProfile: 'Posting Profile',
    previewEmptyHint: 'Choose a book, purpose, and effective date, then run the preview.',
    previewFailed: 'Unable to run account resolution preview.',
    loadFailed: 'Unable to load account determination data.',
    mappingCreated: 'Account mapping created.',
    mappingUpdated: 'Account mapping updated.',
    accountNotPostable: 'Choose an active posting account with no child accounts.',
    invalidBook: 'Choose an active accounting book.',
    mappingOverlap: 'Another mapping for this book, purpose and source overlaps these dates.',
    profileVersionConflict:
      'This profile version already exists or its dates overlap another version of the same profile.',
    mappingSaveFailed: 'Unable to save account mapping.',
    profileCreated: 'Posting profile created.',
    profileUpdated: 'Posting profile updated.',
    profileSaveFailed: 'Unable to save posting profile.',
    conflictReloaded:
      'This record was changed by another operation. The latest server values have been reloaded.',
    purposes: {
      CASH: 'Cash',
      BANK: 'Bank',
      AR: 'Accounts Receivable',
      AP: 'Accounts Payable',
      VAT_INPUT: 'VAT Input',
      VAT_OUTPUT: 'VAT Output',
      SALES_REVENUE: 'Sales Revenue',
      COGS: 'Cost of Goods Sold',
      FX_GAIN: 'Realized FX Gain',
      FX_LOSS: 'Realized FX Loss',
      ROUNDING: 'Rounding Differences',
      RETAINED_EARNINGS: 'Retained Earnings',
    },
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
    badgeStep3: 'الخطوة 3',
    badgeCalendar: 'تقويم مالي',
    badgeHierarchy: 'هيكل شجري',
    badgeMasterData: 'بيانات أساسية',
    companySettingsDesc:
      'تحديد العملة الوظيفية والدفتر الرئيسي وحسابات الأستاذ الافتراضية وسياسة ثبات القيود.',
    accountsDesc: 'إدارة شجرة الحسابات الهرمية أو تطبيق القوالب الابتدائية أو الاستيراد من Excel.',
    accountDeterminationDesc:
      'ربط الأغراض التشغيلية بحسابات الترحيل وإدارة ملفات الترحيل ومعاينة قاعدة التحديد.',
    fiscalYearsDesc: 'إنشاء وفتح وإغلاق وإقفال السنوات المالية والفترات المحاسبية.',
    costCentersDesc: 'تنظيم مراكز التكلفة التحليلية في هيكل شجري للتقارير والتوزيع.',
    currenciesDesc: 'إدارة العملات النشطة المستخدمة في الدفاتر المحاسبية والمعاملات.',
    accountTypesDesc: 'إدارة تصنيفات الحسابات الخاصة بالشركة مع الحفاظ على طبيعة الحساب المحاسبية.',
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
    subtitle: 'راجع الحسابات قبل إضافتها إلى دليل الحسابات.',
    templateLabel: 'بيانات القالب',
    templateHints: {
      1: 'حمّل عناوين الأعمدة والتعليمات فقط بدون صفوف حسابات ابتدائية.',
      2: 'حمّل قالبًا ابتدائيًا مصريًا جاهزًا بأسماء عربية وإنجليزية وصفوف دفتر شائعة.',
      3: 'حمّل قالبًا ابتدائيًا سعوديًا جاهزًا بأسماء عربية وإنجليزية وصفوف دفتر شائعة.',
    },
    filePolicy:
      'تُقرأ الورقة الأولى من ملف XLSX أو XLS أو CSV بحد أقصى ١٬٠٠٠ حساب. يمكن ترتيب الحسابات الرئيسية والفرعية بأي ترتيب.',
    emptyTitle: 'اختر ملفًا لمعاينة الحسابات',
    emptyHint: 'استخدم القالب لتجهيز ما يصل إلى ١٬٠٠٠ حساب بصيغة XLSX أو XLS أو CSV.',
    duplicateCode: 'كود الحساب مكرر',
    parseFailed: 'تعذرت قراءة الملف. اختر ملفًا صالحًا بصيغة XLSX أو XLS أو CSV.',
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
  accountDetermination: {
    subtitle:
      'ربط الأغراض التشغيلية بحسابات الترحيل وإدارة ملفات الترحيل ذات الأولوية والإصدار ومعاينة التحديد للقراءة فقط.',
    tabMappings: 'ربط الحسابات',
    tabProfiles: 'ملفات الترحيل',
    addMapping: 'إضافة ربط حساب',
    editMapping: 'تعديل ربط الحساب',
    viewMapping: 'تفاصيل ربط الحساب',
    mappingDialogSubtitle: 'ربط مباشر وسارٍ من غرض تشغيلي إلى حساب ترحيل في الدفتر.',
    addProfile: 'إضافة ملف ترحيل',
    editProfile: 'تعديل ملف الترحيل',
    viewProfile: 'تفاصيل ملف الترحيل',
    profileDialogSubtitle: 'قاعدة مسمّاة ذات إصدار وأولوية تُقيَّم عند تحديد الحساب التلقائي.',
    previewTitle: 'معاينة تحديد الحساب',
    previewAction: 'معاينة تحديد الحساب',
    runPreview: 'تشغيل المعاينة',
    filterBook: 'الدفتر',
    filterPurpose: 'الغرض',
    allBooks: 'كل الدفاتر',
    allPurposes: 'كل الأغراض',
    resetFilters: 'إعادة ضبط الفلاتر',
    searchPlaceholder: 'ابحث بالغرض أو الكود أو الحساب…',
    fieldBook: 'الدفتر المحاسبي',
    fieldPurpose: 'الغرض',
    customPurposeOption: 'كود غرض مخصص…',
    customPurposeCode: 'كود الغرض',
    fieldAccount: 'حساب الترحيل',
    fieldSource: 'نطاق المصدر',
    fieldContext: 'نطاق السياق',
    fieldEffectiveFrom: 'سارٍ من',
    fieldEffectiveTo: 'سارٍ حتى',
    fieldEffectiveRange: 'فترة السريان',
    fieldCode: 'الكود',
    fieldPriority: 'الأولوية',
    fieldVersion: 'الإصدار',
    fieldAsOfDate: 'بتاريخ',
    companyDefault: 'افتراضي الشركة',
    openEnded: 'مفتوح',
    selectBookPlaceholder: 'ابحث واختر الدفتر…',
    selectAccountPlaceholder: 'ابحث واختر حساب الترحيل…',
    effectiveToHint: 'اتركه فارغًا لقاعدة مفتوحة المدة.',
    effectiveRangeInvalid: 'لا يمكن أن يسبق تاريخ النهاية تاريخ البداية.',
    priorityInvalid: 'أدخل عددًا صحيحًا يساوي 0 أو أكثر.',
    versionInvalid: 'أدخل عددًا صحيحًا يساوي 1 أو أكثر.',
    emptyMappingsTitle: 'لا توجد روابط حسابات',
    emptyMappingsMessage: 'طبّق قالب شجرة ابتدائي مع الروابط الافتراضية أو أضف أول ربط حساب.',
    emptyProfilesTitle: 'لا توجد ملفات ترحيل',
    emptyProfilesMessage:
      'ملفات الترحيل قواعد أولوية اختيارية. أضف ملفًا عندما يحتاج الغرض إلى تجاوزات بإصدار محدد.',
    resolveStatuses: {
      1: 'تم التحديد',
      2: 'غير مطابق',
      3: 'متعارض (ملتبس)',
    },
    resolveResolvedHint: 'تم تحديد حساب الترحيل بشكل فريد عبر قاعدة واحدة سارية.',
    resolveMissingHint: 'لم تتطابق أي قاعدة ربط أو ملف ترحيل سارٍ مع هذه المعايير.',
    resolveAmbiguousHint:
      'تساوت عدة قواعد سارية في التخصيص والأولوية. عدّل الأولويات أو فترات السريان.',
    resolvedAccount: 'الحساب المُحدَّد',
    candidatesTitle: 'القواعد المرشّحة',
    candidateRule: 'القاعدة',
    candidateSpecificity: 'التخصيص',
    candidatePriority: 'الأولوية',
    ruleTypeMapping: 'ربط حساب',
    ruleTypeProfile: 'ملف ترحيل',
    previewEmptyHint: 'اختر الدفتر والغرض وتاريخ السريان ثم شغّل المعاينة.',
    previewFailed: 'تعذر تشغيل معاينة تحديد الحساب.',
    loadFailed: 'تعذر تحميل بيانات تحديد الحسابات.',
    mappingCreated: 'تم إنشاء ربط الحساب.',
    mappingUpdated: 'تم تحديث ربط الحساب.',
    accountNotPostable: 'اختر حسابًا نشطًا يسمح بالترحيل ولا توجد تحته حسابات فرعية.',
    invalidBook: 'اختر دفترًا محاسبيًا نشطًا.',
    mappingOverlap: 'تتداخل فترة السريان مع ربط آخر لنفس الدفتر والغرض والمصدر.',
    profileVersionConflict:
      'إصدار ملف الترحيل موجود بالفعل أو تتداخل فترة سريانه مع إصدار آخر لنفس الملف.',
    mappingSaveFailed: 'تعذر حفظ ربط الحساب.',
    profileCreated: 'تم إنشاء ملف الترحيل.',
    profileUpdated: 'تم تحديث ملف الترحيل.',
    profileSaveFailed: 'تعذر حفظ ملف الترحيل.',
    conflictReloaded: 'تم تعديل السجل بواسطة عملية أخرى. تم إعادة تحميل أحدث القيم من الخادم.',
    purposes: {
      CASH: 'النقدية',
      BANK: 'البنك',
      AR: 'العملاء (الذمم المدينة)',
      AP: 'الموردون (الذمم الدائنة)',
      VAT_INPUT: 'ضريبة القيمة المضافة - مدخلات',
      VAT_OUTPUT: 'ضريبة القيمة المضافة - مخرجات',
      SALES_REVENUE: 'إيرادات المبيعات',
      COGS: 'تكلفة البضاعة المباعة',
      FX_GAIN: 'أرباح فروق العملة المحققة',
      FX_LOSS: 'خسائر فروق العملة المحققة',
      ROUNDING: 'فروق التقريب',
      RETAINED_EARNINGS: 'الأرباح المحتجزة',
    },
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
