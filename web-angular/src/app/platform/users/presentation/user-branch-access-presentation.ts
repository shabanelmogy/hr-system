export type BranchAccessCaptionKey =
  | 'action'
  | 'title'
  | 'subtitle'
  | 'modeLabel'
  | 'allBranches'
  | 'selectedBranches'
  | 'branchesLabel'
  | 'branchesRequired'
  | 'nullBranchNotice'
  | 'noBranches'
  | 'loadFailed'
  | 'saveFailed'
  | 'conflict'
  | 'reload'
  | 'saved'
  | 'branchAdminPrompt'
  | 'save'
  | 'cancel';

const enCaptions: Readonly<Record<BranchAccessCaptionKey, string>> = {
  action: 'Branch access',
  title: 'User branch access',
  subtitle: 'Control which company branches this user can access.',
  modeLabel: 'Access mode',
  allBranches: 'All branches',
  selectedBranches: 'Selected branches',
  branchesLabel: 'Allowed branches',
  branchesRequired: 'Select at least one active branch.',
  nullBranchNotice:
    'In Selected branches mode, company-level records without a branch are hidden and cannot be modified.',
  noBranches: 'No active branches are available for this company.',
  loadFailed: 'Could not load user branch access.',
  saveFailed: 'Could not save user branch access. Your changes are preserved.',
  conflict: 'Branch access changed while you were editing. Reload the latest state before saving.',
  reload: 'Reload',
  saved: 'User branch access saved.',
  branchAdminPrompt:
    'Assigning the Branch Admin role does not restrict branch access automatically. Use Branch access on the Users list to assign allowed branches.',
  save: 'Save',
  cancel: 'Cancel',
};

const arCaptions: Readonly<Record<BranchAccessCaptionKey, string>> = {
  action: 'فروع المستخدم',
  title: 'صلاحية فروع المستخدم',
  subtitle: 'تحديد فروع الشركة التي يمكن لهذا المستخدم الوصول إليها.',
  modeLabel: 'نطاق الفروع',
  allBranches: 'جميع الفروع',
  selectedBranches: 'فروع محددة',
  branchesLabel: 'الفروع المسموح بها',
  branchesRequired: 'يجب اختيار فرع نشط واحد على الأقل.',
  nullBranchNotice:
    'في وضع الفروع المحددة، تكون السجلات العامة على مستوى الشركة بدون فرع مخفية وغير قابلة للتعديل.',
  noBranches: 'لا توجد فروع نشطة متاحة لهذه الشركة.',
  loadFailed: 'تعذّر تحميل صلاحية فروع المستخدم.',
  saveFailed: 'تعذّر حفظ صلاحية فروع المستخدم. تم الاحتفاظ بتعديلاتك.',
  conflict: 'تم تعديل فروع المستخدم أثناء التحرير. أعد التحميل قبل الحفظ.',
  reload: 'إعادة التحميل',
  saved: 'تم حفظ صلاحية فروع المستخدم.',
  branchAdminPrompt:
    'تعيين دور مدير الفرع لا يقيّد الفروع تلقائيًا. استخدم خيار فروع المستخدم من قائمة المستخدمين لتحديد الفروع المسموح بها.',
  save: 'حفظ',
  cancel: 'إلغاء',
};

export function branchAccessText(language: string, key: BranchAccessCaptionKey): string {
  return language.startsWith('ar') ? arCaptions[key] : enCaptions[key];
}
