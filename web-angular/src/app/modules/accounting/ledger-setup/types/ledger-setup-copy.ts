import type { AccountType, CoaOnboardingTemplate } from './ledger-setup';

export interface LedgerSetupSliceCopy {
  readonly accountTypes: Readonly<Record<AccountType, string>>;
  readonly companySettings: {
    readonly subtitle: string;
    readonly unconfiguredHint: string;
    readonly coreSection: string;
    readonly defaultsSection: string;
    readonly governanceSection: string;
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
  companySettings: {
    subtitle:
      'Configure the company functional currency, primary book, default posting accounts, and posted-entry immutability policy.',
    unconfiguredHint:
      'Company accounting settings have not been saved yet. Choose the functional currency and primary book to initialize them.',
    coreSection: 'Core ledger configuration',
    defaultsSection: 'Default system accounts',
    governanceSection: 'Posting governance',
    fxGainAccount: 'Realized FX gain account',
    fxLossAccount: 'Realized FX loss account',
    unrealizedFxGainAccount: 'Unrealized FX gain account',
    unrealizedFxLossAccount: 'Unrealized FX loss account',
    retainedEarningsAccount: 'Retained earnings account',
    roundingAccount: 'Rounding differences account',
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
    accountType: 'Account type',
    noParent: 'Top-level account (no parent)',
    codeHint:
      'Proposed automatically from the parent code (for example 1 -> 11 -> 1101) and editable at any time.',
    hasChildrenHint: 'Summary accounts with active sub-accounts cannot allow posting.',
    applyTemplate: 'Starter template',
    importExcel: 'Import Excel',
    expandAll: 'Expand all',
    collapseAll: 'Collapse all',
    noMatches: 'No accounts match the current search.',
    emptyTree: 'Your chart of accounts is empty',
    emptyTreeHint:
      'Apply an Egypt or Saudi starter template, import from Excel, or add your first root account.',
    accountCodeRequired: 'Enter a valid account code.',
    specificCurrencyRequired: 'Select a specific currency for this policy.',
    forbidden: 'You do not have permission to view the chart of accounts.',
  },
  onboarding: {
    title: 'Apply starter chart of accounts',
    subtitle:
      'Seed an independent, fully editable company chart plus starter journals and default account links.',
    templateLabel: 'Chart template',
    templates: {
      1: 'Blank chart',
      2: 'Egypt standard (AR/EN)',
      3: 'Saudi standard (AR/EN)',
    },
    templateHints: {
      1: 'Create only the primary book and optional starter journals without pre-seeded accounts.',
      2: 'Egyptian commercial chart with VAT input/output, withholding tax, FX, and retained earnings accounts.',
      3: 'Saudi commercial chart with VAT input/output, Zakat & income tax provision, FX, and retained earnings accounts.',
    },
    seedStarterJournals: 'Seed standard journals (General, Sales, Purchases, Cash, Bank, FX)',
    seedDefaultMappings: 'Seed default link accounts (Cash, Bank, AR, AP, Revenue, COGS, VAT, FX)',
    apply: 'Apply template',
    appliedSummary: (accounts, journals, mappings) =>
      `Template applied: ${accounts} accounts, ${journals} journals, and ${mappings} default mappings created.`,
    applyFailed: 'Unable to apply the starter template.',
  },
  importDialog: {
    title: 'Import accounts from Excel',
    subtitle:
      'Upload an .xlsx or .csv file matching the downloadable template. Parent accounts can appear in any row order.',
    downloadTemplate: 'Download Excel template',
    selectFile: 'Choose Excel / CSV file',
    parsedCount: (count) => `${count} account rows ready to import.`,
    parseFailed: 'Unable to read the uploaded file. Ensure it is a valid .xlsx or .csv file.',
    noRows: 'The uploaded sheet contains no valid account rows.',
    importAction: 'Import accounts',
    importedSummary: (count) => `Imported ${count} accounts successfully.`,
    importFailed: 'Unable to import accounts.',
    columns: {
      code: 'Code',
      nameAr: 'Arabic name',
      nameEn: 'English name',
      parentCode: 'Parent code',
      accountType: 'Type',
      allowPosting: 'Posting',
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
  companySettings: {
    subtitle:
      'إعداد العملة الوظيفية للشركة والدفتر الرئيسي والحسابات الافتراضية وسياسة عدم تعديل القيود المرحّلة.',
    unconfiguredHint:
      'لم يتم حفظ إعدادات الحسابات للشركة بعد. اختر العملة الوظيفية والدفتر الرئيسي للبدء.',
    coreSection: 'الإعدادات الأساسية للدفتر',
    defaultsSection: 'حسابات النظام الافتراضية',
    governanceSection: 'حوكمة الترحيل',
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
};

export function ledgerSetupSliceCopy(language: string): LedgerSetupSliceCopy {
  return language.toLowerCase().startsWith('ar') ? arCopy : enCopy;
}
