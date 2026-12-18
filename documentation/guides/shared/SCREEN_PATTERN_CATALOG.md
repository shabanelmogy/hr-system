# Screen Pattern Catalog

هذا الكتالوج هو المرجع المركزي لأنماط الشاشات القابلة لإعادة الاستخدام في
الويب والموبايل. النمط يحدد شكل التركيب، حالات التشغيل، حدود إعادة الاستخدام،
ومعايير القبول؛ ولا يحدد حقول المجال أو صلاحياته. كل ميزة جديدة تختار نمطًا
مسجلًا أو تضيف نمطًا جديدًا وفق البروتوكول في نهاية هذا الملف.

## الحالة والملكية

- **Status:** Active baseline for new screens.
- **Owner:** Shared UX/Frontend documentation, مع احتفاظ كل موديول بملكية
  عقوده وبياناته وصلاحياته.
- **References are evidence:** Countries وCost Center وAdd Tenant مراجع
  تنفيذية للتركيب والسلوك، وليست مصدرًا لحقول أو قواعد أعمال ميزة أخرى.
- **Platform fit:** اختيار النمط مستقل لكل منصة. يمكن للويب استخدام split
  layout وللموبايل استخدام stacked layout ما دام العقد والرحلة متكافئين.

## مصفوفة المراجع عبر المنصات

حالة المنصة داخل النمط تستخدم واحدة من القيم التالية:

- `Implemented`: المرجع الحالي يطبق تركيب النمط وسلوكه مباشرة.
- `Adapted`: نفس رحلة العمل والعقد، مع تركيب مختلف يناسب المنصة.
- `Deferred`: مطلوب وله مالك وشرط إعادة فتح، ولا يوجد UI مضلل حاليًا.
- `Excluded`: غير مطلوب على المنصة بقرار منتج صريح.

| Pattern | Web reference/status | Mobile reference/status | Shared primitives | الاختلاف المقصود |
| --- | --- | --- | --- | --- |
| P-001 Grid/CRUD | Countries `CountriesPage` + `CountriesMultiView` — `Implemented` بخمس طرق عرض Grid/Cards/Chart/Report/Import | Countries `CountriesScreen` — `Implemented` بخمس طرق عرض Table/Cards/Chart/Report/Import | Web list/grid/form/report/import shared components؛ Mobile `AppListScreen`, `AppMultiView`, `AppDataTable`, `AppDataCard`, `AppForm` ومنصة Reporting المشتركة | Report في Reference Data هو Global managed Crystal: `super_admin` + `GlobalCrystalReports:View` فقط، بلا tenant entitlement؛ Tenant reports هي `CrystalReports:View` + accessible Reporting module. Import يتبع create permission والـread-only policy |
| P-002 Tree + Master/Detail | Cost Centers `CostCentersPage` + `CostCenterTreeDiagram` + `SplitTreeView` — `Implemented` | `CostCentersScreen` + `OrganizationalStructureManagementScreen` + `OrganizationalStructureTreeDiagram` + `AppHierarchicalTree` — `Implemented` | Web `SplitTreeView`؛ Mobile `AppHierarchicalTree` | Web يعرض split view عند توفر المساحة؛ Mobile يستخدم stacked/detail navigation ولا يضغط عمودين داخل الهاتف |
| P-003 Tabbed multi-section form | Add Tenant/Edit Tenant في `web-angular/src/app/platform/tenants/management` (`TenantForm` + `ContentTabs` + `FormContainer`) — `Implemented` | `TenantManagementScreen` + `TenantFormModal` + `AppForm` + `AppFormTabs` — `Implemented` (2026-11-12) | Web `ContentTabs`/`FormContainer`؛ Mobile `AppFormTabs` داخل `AppForm` | Both clients map the first invalid field to its tab and mark the tab with an error badge. Sections `identity`, `subscription`, `entitlements` share one validation context; `administrators` composes the saved Tenant's administrators workspace (P-001 child) and hides the aggregate Save |
| P-005 Singleton Settings Editor | Ledger Setup `LedgerSetupResourcePage` لمسار Accounting Company Settings — `Adapted` evidence | `LedgerSetupResourceScreen` + `LedgerSetupForm` لمسار Accounting Company Settings — `Adapted` evidence | Web `PageHeader` + `MyForm`؛ Mobile `AppPageHeader` + `AppForm` | المرجع يثبت رحلة التحميل/التحرير/الحفظ لسجل واحد فقط؛ الـgeneric resource switch والـcatch-all DTO ليسا جزءًا من النمط أو المعمارية المستهدفة |
| P-006 Scoped Relationship / Mapping Editor | Role Permissions module-first rail + screen accordion editor — `Implemented` | Role Permissions responsive module selector + screen disclosure cards — `Adapted` | shared filters, feedback, dirty-state, save/read-only shells | يبدأ من موديول أعمال يملكه العقد ثم يعرض شاشاته رأسيًا؛ Web عمودان على الشاشات الواسعة، وMobile عمودان على التابلت ومحدد أفقي على الهاتف. كلاهما يحافظ على الاختيارات المخفية وdirty state والحفظ الصريح |
| P-007 Settings Navigation Hub | `LedgerSetupOverviewPage` + Accounting module definition — `Implemented` | `LedgerSetupOverviewScreen` + Accounting module definition — `Implemented` | module navigation, page headers, permission-filtered route manifests | الـHub يكتشف ويفتح الرحلات فقط؛ لا يملك DTO عامًا أو CRUD أو business state للأطفال |
| P-008 Global Scoped Context Selector | Tenant identity + Company + Fiscal Year through shared Topbar slots — `Implemented` | Tenant identity + Company + Fiscal Year through the generic App-header action slot — `Adapted` | Web `ContextBadge`/`ContextSwitcher` + unsaved-change registry؛ Mobile `AppContextBadge` + shared modal/card/button + `NavigationContextActionsProvider` | المالك يحمّل ويغيّر سياقه الموثوق فقط؛ Shell/Platform يملكان موضع التركيب العام ولا يستوردان business internals. Mobile يستخدم trigger مضغوطًا/modal على الهاتف مع نفس السلطة والحماية |

| P-015 Public authentication / scoped sign-in | Current Next Login/AuthLayout/selection dialogs — `Implemented`; Angular password sign-in verified | Existing native LoginForm — `Adapted` | shared forms/fields/actions/validation feedback/dialog; retained native AppForm/AppTextField | Public sign-in and server-authoritative scope; platform-specific shell composition, existing contracts unchanged |

| P-010 Dashboard / KPI Overview | Next TenantDashboardPage + dedicated summary endpoint — `Implemented` | Native TenantDashboardScreen — `Adapted` | metric cards, panels, progress/status and bounded lists | Every metric records owner/scope/snapshot or period; drill-down independently R/D/E; no fixture metrics in runtime |
| P-016 Authenticated application shell | Angular `MainShell` + `ApplicationFrame` — `Implemented` (Next MainLayout retired as reference) | Native main Drawer/AppNavigationHeader/theme picker — `Adapted` | generic app frame, navigation, overlay, avatar/context, theme controls; `WorkspacePageTitle` (Web) and `AppBarTitleProvider` (Mobile) | Shell owns layout; Platform owns verified session/context; business dashboard/module capabilities retain separate owners. Below 600px both clients show the current page title in the top bar instead of the product name and drop the duplicate inline title (D49) |

هذه المصفوفة هي سجل حقيقة التنفيذ. لا يجوز تغيير حالة منصة إلى `Implemented`
من دون مسار مصدر فعلي واختبار أو evidence مناسب، ولا يعني `Adapted` أن المنصة
يمكنها حذف حقل أو validation أو permission من العقد المشترك.

الأنماط `Candidate` (P-004 وP-009 وP-011 حتى P-014؛ P-010 أصبح Active) لا تظهر في هذه المصفوفة حتى تُفعّل؛
توصيفها وشروط تفعيلها في قسم «الأنماط المرشحة». قواعد اختيار النمط وقواعد التركيب
المشتركة C-01..C-11 في القسمين المخصصين لهما.

## عقد استهلاك الكتالوج في التخطيط

يُستهلك هذا الكتالوج قبل أي تنفيذ شاشة من خلال
`documentation/plans/FEATURE_DECOMPOSITION_TEMPLATE.md` (الإصدار `2.0`). لكل
Screen ID وعلى كل منصة، يجب أن يذكر عقد الميزة Pattern ID، المسار الدقيق للمصدر
الذي تمت مراجعته، قرار form/sub-pattern، حالة المنصة، وقدرات Grid/Table/Cards/
Tree/Detail/Report/Import/Export/Chart كـ`Required` أو `Deferred` أو `Excluded`.
كما يسجل حالات loading/empty/error/forbidden/dirty/conflict، سياسة offline وMock
Data، scope والصلاحيات، responsive/RTL/accessibility، وأي اختلاف مقصود.

النمط `Candidate` يوقف تنفيذ واجهة المستخدم. لا يتحول إلى `P-###` نشط إلا بعد
تسجيله هنا بمرجع مصدر فعلي واختبارات/دليل مراجعة وقرار واضح للمنصتين. يكفي
اختيار نمط قائم فقط عندما يكون المصدر الفعلي مطابقًا لرحلة العمل؛ لا يكفي ذكر
اسم مكوّن shared أو نسخ شكل Countries.

## P-001 — Server-managed Grid / CRUD

### الاستخدام

يُستخدم لقائمة مسطحة أو شبه مسطحة من سجلات مستقلة نسبيًا، مثل Countries أو
Currency أو Address Types، عندما تكون الرحلة الأساسية: list، search/filter،
create، edit، archive/restore، وview permissions.

### المرجع الحالي

- Web (`Implemented`):
  `web-next/src/modules/reference-data/geographical-information/countries/pages/CountriesPage.tsx`
  و`web-next/src/modules/reference-data/geographical-information/countries/components/CountriesMultiView.tsx`.
- Mobile (`Implemented`):
  `mobile-react/src/modules/reference-data/geography/countries/presentation/screens/CountriesScreen.tsx`
  مع `AppListScreen`, `AppMultiView`, `AppDataTable`, `AppDataCard`, و`CountryForm`.
- Web shared list/form primitives يجب فحصها أولًا تحت
  `web-next/src/shared/components/`.
- Mobile shared list/form primitives يجب فحصها أولًا تحت
  `mobile-react/src/shared/components/`.

### العقد الإلزامي

1. يملك `services` استدعاء `apiService`، وتملك React Query أو طبقة الاستعلام
   المقابلة المفاتيح والكاش والـmutations.
2. يستخدم الجدول أو البطاقات مكونات الـshared المعتمدة، ولا يعيد feature إنشاء
   toolbar أو pagination أو loading/empty/error state محليًا.
3. يدعم البحث والتصفية والترقيم والفرز حسب عقد API؛ لا تُنفذ تصفية محلية
   توحي بنتائج غير موجودة في الخادم.
4. يدعم إنشاء وتعديل السجل بنفس عقد النموذج المشترك، مع Zod/validation على
   العميل، وأخطاء الخادم أسفل الحقل المعني، وتركيز أول حقل غير صالح.
5. يوضح حالات loading، empty، error، forbidden، archive/restore، وconflict أو
   concurrency إن كان العقد يدعمها.
6. يراعي RTL، الترجمة، أحجام الشاشة، وإمكانية الوصول للجدول والبطاقات.
7. تكون الصلاحيات والـtenant/company scope جزءًا من العقد؛ إخفاء زر الواجهة
   لا يغني عن authorization في API.
8. عندما تكون الميزة **Geographic/Reference Data** وتملك عقود Chart وManaged
   Report وAtomic Import، يكون مرجع Countries الكامل هو خمس طرق عرض:
   `Grid|Table`, `Cards`, `Chart`, `Report`, `Import`. يجب أن تستخدم الشاشة
   المكونات المشتركة نفسها، وأن تخفي Report أو Import فقط عند غياب صلاحيتها أو
   module entitlement، لا بسبب اختلاف محلي في تركيب الشاشة.

### ما لا يُنسخ تلقائيًا من Countries

وجود هذا النمط لا يعني أن كل كيان في النظام يحتاج Chart أو Import أو Report.
يجب أن يصنف عقد الميزة كل قدرة `Required` أو `Deferred` أو `Excluded`. لكن عند
اختيار Countries كمرجع لميزة بيانات جغرافية تقبل العقود الخمسة، تصبح الطرق
الخمس جزءًا من المطابقة المطلوبة على الويب والموبايل ولا يجوز إسقاط إحداها من
منصة بلا قرار موثق. الحقول وسياسة الأرشفة تظل ملكًا للمجال ولا تُنسخ.

## P-002 — Tree + Master / Detail

### الاستخدام

يُستخدم للبيانات الهرمية التي تحتاج تحديد عقدة ثم عرض تفاصيلها أو تحريرها، مثل
Cost Centers وChart of Accounts. الشجرة ليست بديلًا عن عقد API ولا تمنح ضمنيًا
إمكانية إعادة الأب أو تغيير الترتيب.

### المرجع الحالي

- Web (`Implemented`):
  `web-next/src/modules/hr/basic-data/organizational-structure/management/pages/CostCentersPage.tsx`,
  `web-next/src/modules/hr/basic-data/organizational-structure/management/components/tree-view/CostCenterTreeDiagram.tsx`,
  و`web-next/src/shared/components/tree-view/SplitTreeView.tsx`.
- Mobile (`Implemented`):
  `mobile-react/src/modules/hr/basic-data/organizational-structure/presentation/screens/CostCentersScreen.tsx`,
  `mobile-react/src/modules/hr/basic-data/organizational-structure/presentation/screens/OrganizationalStructureManagementScreen.tsx`,
  `mobile-react/src/modules/hr/basic-data/organizational-structure/presentation/components/OrganizationalStructureTreeDiagram.tsx`,
  و`mobile-react/src/shared/components/tree-view/AppHierarchicalTree.tsx`.

### العقد الإلزامي

1. يحدد الخادم علاقة `parentId`، المستوى، الترتيب، lifecycle، وrow version؛
   لا تستنتج الواجهة صحة النقل أو الأب من الرسم وحده.
2. على الشاشات الكبيرة يستخدم الويب split tree/detail مع حالة واضحة للعقدة
   المحددة، وحالة فارغة عند عدم الاختيار.
3. على الموبايل يُستخدم عرض stacked أو انتقال إلى detail screen مع الحفاظ على
   back behavior، ولا يُفرض عرض عمودين ضيقين.
4. يكون create/edit/archive/restore ظاهرًا فقط إذا كان مسموحًا في الصلاحيات؛
   drag/reparent لا يُنفذ إلا بعقد مستقل يعرّف التحقق والتعارض والتراجع.
5. يوضح البحث داخل الشجرة، expand/collapse، loading لكل جزء، empty tree،
   forbidden، not found، وserver conflict.
6. يستخدم النمط المشترك للـtree وdetail shell، بينما تبقى حقول الحساب أو
   مركز التكلفة وقواعد المجال داخل الموديول المالك.
7. يجب أن يكون التنقل إلى التفاصيل قابلًا للوصول بلوحة المفاتيح أو قارئ الشاشة
   وأن يحافظ على RTL ومرساة العقدة المختارة عند إعادة التحميل.

## P-003 — Tabbed Form

### الاستخدام

يُستخدم عندما يمثل النموذج aggregate أو configuration متعدد الأقسام، وتصبح
الشاشة الطويلة أو المتطلبات المختلفة لكل قسم صعبة القراءة في Section واحد.
التبويبات تنظّم العرض فقط؛ لا تغيّر عقد API ولا تقسّم عملية الحفظ إلى عمليات
مستقلة إلا إذا وُجد workflow صريح لذلك.

### المرجع الحالي: Add Tenant

- Web (`Implemented`): `web-angular/src/app/platform/tenants/management/components/tenant-form`
  مع `TenantEditorPage` (صفحة كاملة للإضافة والتعديل).
- Web layout primitive: `web-angular/src/app/shared/ui/navigation/content-tabs`
- الأقسام الفعلية في المرجع: `identity`, `subscription`, `entitlements`,
  `administrators`.
- Mobile (`Implemented` منذ 2026-11-12، قرار المالك D45/D46 في خطة
  web-angular-migration):
  `mobile-react/src/platform/tenants/presentation/screens/TenantManagementScreen.tsx`
  و`mobile-react/src/platform/tenants/presentation/components/TenantFormModal.tsx`
  داخل `AppForm` full-screen مع `AppFormTabs` بنفس الأقسام والترتيب.
- المرجع التاريخي `web-next` (TenantManagementPage + FormTabs + MyForm) للقراءة فقط
  بعد إيقاف web-next.

قسم `administrators` ليس جزءًا من aggregate الحفظ: يعرض مساحة مديري المستأجر
المحفوظ (P-001 child، مقيدة بـTenant ID) ويُخفي زر Save الخاص بالـaggregate. قبل
الحفظ الأول يعرض حالة "احفظ المستأجر أولًا" مع رابط لقسم البيانات. بعد إنشاء
مستأجر جديد يستمر المحرر على هذا القسم. على الموبايل يركّب الـroute هذا القسم
(`renderAdministrators`) حتى لا ينشأ اعتماد دائري بين Tenants وTenant
administrators.

### العقد الإلزامي

1. يوجد **form context واحد** وschema واحد للـaggregate كله. لا تنشئ كل tab
   form مستقلًا ولا ترسل طلب حفظ جزئيًا من دون قرار workflow موثق.
2. في تطبيق tabs يملك كل tab قائمة field names أو section contract حتى يمكن
   تحديد `hasError` وترجمة رسالة مثل “يوجد خطأ في هذا القسم”. في تطبيق Mobile
   stacked تحتفظ الأقسام بنفس الملكية من دون عرض tab غير موجود.
3. عند الإرسال الفاشل ينتقل تطبيق tabs تلقائيًا إلى أول tab يحتوي خطأ ثم يركز
   أول حقل غير صالح. تطبيق stacked يمرر ويركز أول حقل غير صالح مباشرة. في
   الحالتين تظهر الرسالة تحت الحقل من خلال المكوّن المشترك.
4. يظل Save/Create متاحًا للمستخدم في أقسام الـaggregate (ويُخفى فقط في قسم
   يركّب مساحة عمل تابعة مستقلة الحفظ مثل `administrators`)؛ التحقق يشرح الأخطاء ولا يعتمد على browser
   native validation أو `alert`/`confirm`.
5. يسجل النموذج dirty state ويحمي الإغلاق، cancel، تغيير الصفحة، وتغيير الشركة
   من فقدان التعديلات عبر آلية unsaved-changes المشتركة.
6. تكون أزرار Save/Cancel وloading وserver error في shell ثابت، ولا تتغير
   مواضعها أو سلوكها من tab إلى آخر.
7. تُعاد أخطاء الخادم إلى الحقول أو القسم المقابل. الأخطاء العابرة للأقسام
   تظهر في ملخص قابل للوصول مع رابط يعيد المستخدم إلى القسم الصحيح.
8. تُحسم تبعيات الأقسام في schema أو domain/application layer. يمكن لقسم
   Entitlements أن يعتمد على اختيار Plan، لكن لا تُخفى قاعدة المجال داخل
   `FormTabs` أو مكوّن shared.
9. التبويب الحالي لا يضيع عند إعادة التصيير، وتُستخدم `keepMounted` عندما
   يحتاج React Hook Form إلى بقاء الحقول المسجلة. لا تُخزّن قيمة حقل في state
   محلي موازٍ للـform.
10. deep-linking إلى tab، عند وجود tabs، مسموح فقط إذا كان مفيدًا ويمكن حمايته
    من عرض بيانات غير مصرح بها؛ وإلا يبقى tab state داخليًا ويبدأ النموذج من
    أول قسم.
11. على الشاشات الصغيرة تتحول التبويبات إلى عرض قابل للتمرير أو stacked، مع
    label واضح وaria state، ومنع قص العناوين في RTL.
12. يغطي تطبيق tabs: tab selection، validation/error badge، والانتقال لأول
    خطأ. ويغطي كل تطبيق: dirty close، submit loading، server field error، focus
    لأول حقل، RTL، وإعادة ضبط baseline بعد حفظ ناجح.

### الحدود

- لا يستخدم P-003 لخطوات workflow مرتبة بضرورة إكمال كل خطوة قبل التالية؛ استخدم
  `FormStepper` وسجل ذلك كـP-004 عندما تتكرر الحاجة.
- لا يستخدم لتجميع صفحات مستقلة لها APIs أو صلاحيات أو lifecycle مختلفة؛ هذه
  قد تكون master/detail أو wizard أو navigation flow.
- لا ينسخ عدد تبويبات Add Tenant أو أسماءها إلى موديول آخر؛ الذي يُنسخ هو
  contract والسلوك العام فقط.

## P-005 — Singleton Settings Editor

**الحالة:** `Active` — راجع في 2026-09-25.

### الاستخدام

يُستخدم عندما تملك الشركة أو الـscope سجل إعداد واحدًا ذا هوية ثابتة، مثل
`AccountingCompanySettings`. لا تُعرض الـsingleton كقائمة ذات صف وهمي ولا
تُمنح archive/delete lifecycle لا يملكه عقد المجال.

### المرجع الحالي وحدوده

- Web (`Adapted` evidence):
  `web-next/src/modules/accounting/ledger-setup/pages/LedgerSetupResourcePage.tsx`.
- Mobile (`Adapted` evidence):
  `mobile-react/src/modules/accounting/ledger-setup/presentation/screens/LedgerSetupResourceScreen.tsx`
  و`mobile-react/src/modules/accounting/ledger-setup/presentation/components/LedgerSetupForm.tsx`.
- اختبارات boundary/schema الحالية:
  `web-next/src/modules/accounting/ledger-setup/services/ledgerSetupService.test.ts`،
  `web-next/src/modules/accounting/ledger-setup/validation/ledgerSetupValidation.test.ts`،
  `mobile-react/src/modules/accounting/ledger-setup/data/remote/__tests__/ledger-setup-remote-boundary.test.ts`،
  و`mobile-react/src/modules/accounting/ledger-setup/presentation/validation/ledger-setup-schema.test.ts`.

هذه المراجع تثبت تركيب رحلة singleton الحالية فقط. لا يعتمد النمط
`resourceName` switch، أو catch-all fields، أو DTO عام. المستهلك المستهدف يجب
أن يملك service/query/schema/form typed باسمه، وتظل إعادة بناء Ledger Setup
إلى أطفال typed عملاً مطلوبًا لا يغلقه تسجيل النمط.

### العقد الإلزامي

1. يحمل المسار سجلًا واحدًا للـscope الحالي بعقد GET/PUT أو upsert typed، مع
   `RowVersion` أو token التزامن عند وجوده.
2. يفرّق بين loading، unconfigured، configured، load error، save error،
   forbidden، read-only، وconflict؛ غياب الصف ليس قائمة فارغة.
3. يستخدم Web `MyForm` والحقول المشتركة، ويستخدم Mobile `AppForm` وحقوله؛
   تظل Save متاحة وتظهر validation تحت كل حقل مع focus لأول خطأ.
4. تعتمد selectors على lookups مالكة ومحددة النطاق، ولا تُخزّن labels أو
   كائنات غير موثوقة بدل المعرفات التي يطلبها العقد.
5. يحمي dirty navigation، ويعيد baseline بعد الحفظ، ويعيد تحميل الحقيقة
   الحالية عند conflict. لا يوجد delete/archive إلا إذا أثبته عقد المجال.
6. يملك feature النصوص والصلاحيات وقواعد dependencies؛ shell المشترك يملك
   layout وvalidation focus وloading/feedback فقط.

## P-006 — Scoped Relationship / Mapping Editor

**الحالة:** `Active` — راجع في 2026-09-26.

### الاستخدام

يُستخدم لتحرير علاقات أو تعيينات كثيرة داخل scope محدد، مثل Role Permissions،
Account Mappings، أو قيود أبعاد الحساب، عندما يختار المستخدم عناصر/علاقات ثم
يحفظ مجموعة مقصودة كوحدة واضحة. لا يستخدم كبديل عام لـCRUD إذا كانت كل علاقة
aggregate مستقلاً ذا lifecycle منفصل.

### المرجع الحالي

- Web (`Implemented`):
  `web-next/src/platform/auth/roles/components/RolePermissionsPage.tsx`،
  `web-next/src/platform/auth/roles/components/role-permissions/`،
  و`web-next/src/platform/auth/roles/hooks/useRolePermissions.ts`.
- Mobile (`Adapted`):
  `mobile-react/src/platform/administration/presentation/roles/permissions/screens/RolePermissionsScreen.tsx`
  و`mobile-react/src/platform/administration/presentation/roles/permissions/components/PermissionModuleCard.tsx`.

Role Permissions مرجع لتركيب الاختيار/التصفية/dirty-state/read-only والحفظ،
وليس مصدرًا لحقول Accounting أو قرار replace مقابل versioned mappings. على
كل مستهلك إضافة اختبارات عقده، لأن وجود المرجع لا يثبت قواعد المجال الجديد.

### العقد الإلزامي

1. يحدد العقد scope، عناصر المصدر، العلاقات الحالية، الفرق dirty، ودلالة
   الحفظ بدقة: replace-set أو delta أو versioned records؛ لا تستنتج الواجهة ذلك.
2. تُحمّل source/target capabilities والlookups من المالك الفعلي، وتختفي
   الخيارات غير المدعومة بدل إظهار placeholders أو معرفات مختلقة.
3. يفرق UI بين loading، empty source، no matches، partial lookup error، save
   error، forbidden، read-only، conflict، وsaved baseline.
4. تحفظ filters/search اختيار المستخدم ولا تفقد تغييرات مخفية بالفلتر. يعرض
   ملخصًا واضحًا للتغييرات قبل الحفظ عندما تكون المجموعة كبيرة أو حساسة.
5. عندما تنتمي العناصر إلى موديولات أعمال متعددة، يبدأ المحرر بمحدد Module
   مبني على metadata يملكها الخادم، ثم يعرض شاشات الموديول المحدد رأسيًا.
   يعرض Web Accordion الشاشة بدل مصفوفة إجراءات أفقية. يستخدم Mobile disclosure
   cards، مع تكافؤ كامل في العلاقات والصلاحيات والتحقق.
6. توجد dirty-navigation protection، Save صريح، server-authoritative validation،
   وإعادة تحميل بعد conflict. لا تعتبر checkbox state المحلية حقيقة مالية.

### خط أساس Web لتفاعل شاشة الصلاحيات — 2026-09-26

- المشكلة المرصودة: تمدد إجراءات الصلاحيات كأعمدة أفقية يجعل الشاشة أصعب في
  القراءة ويخفي سياق الشاشة عند زيادة عدد الإجراءات.
- القرار: الدور المختار هو scope الصفحة، وتظهر الموارد/الشاشات كقائمة رأسية.
  الضغط على شاشة يفتح Accordion واحدًا يعرض إجراءاتها فقط، مع عداد المحدد،
  وأمر تحديد أو إلغاء كل صلاحيات الشاشة.
- يسبق قائمة الشاشات عمود Modules مصدره `moduleCode` الذي يعيده كتالوج الـAPI؛
  لا يستنتج العميل الملكية من اسم الشاشة. اختيار الموديول يرشح التفاصيل فقط
  ولا يحذف تغييرات تمت في موديول آخر.
- يملك عمود الموديولات بحثًا مستقلاً بالاسم المترجم أو الكود، بينما يظل بحث
  الشاشات/الإجراءات داخل لوحة التفاصيل. لا يستخدم المحرر Hero كبيرًا أو بطاقات
  metrics أو progress chart؛ يظهر شريط حالة منخفض الارتفاع فقط لحالة التعديل،
  المحدد/الإجمالي، ونسبة/عدد التغييرات، كي تبدأ مساحة التحرير مبكرًا.
- في تخطيط Web ذي العمودين يستخدم رأسا Modules وScreens نفس padding والـtypography
  والـvertical rhythm وحجم حقل البحث، لذلك يظهر بحث Modules وبحث
  Screens and permissions وفلتر الشاشة ومحدد All/Selected على baseline أفقي
  واحد. يبقى helper الخاص بالموديولات ترجمة قصيرة من سطر واحد، ولا يهبط أي
  control بسبب وصف ملتف أو margin محلي مختلف.
- عند `md` فأعلى يظهر Web كتخطيط عمودين master/detail، وفي العرض الضيق تتكدس
  قائمة الموديولات فوق لوحة الشاشات مع بقاء نفس الرحلة والوصول بلوحة المفاتيح.
- في Web المكتبي يملك الـShell ارتفاع الصفحة الثابت: لا يتمدد body رأسيًا بسبب
  الشاشات، وتظل pagination ظاهرة أسفل لوحة التفاصيل مع خمس شاشات افتراضيًا.
  القوائم فقط تملك overflow محدودًا إذا فتح المستخدم تفاصيل كبيرة أو اختار page
  size أكبر؛ أما العرض الضيق فيحتفظ بتمرير الصفحة الطبيعي. يكون عمود Modules
  بعرض كافٍ (`320px` في المرجع الحالي) ويلتف الاسم المترجم بدل قطعه.
- تحفظ التصفية والبحث والترقيم والتغييرات غير المحفوظة كما هي، ولا يؤدي إغلاق
  Accordion أو انتقال المستخدم بين الصفحات إلى إسقاط الاختيارات.
- يستخدم Web النمط نفسه في العرض المكتبي والصغير؛ لا تعاد مصفوفة action-per-column
  ولا يظهر scrollbar أفقي لإدارة الصلاحيات.
- يجب أن يربط كل عنوان Accordion بمحتواه عبر `id` و`aria-controls`، وأن تحمل كل
  خانة اختيار اسمًا قابلًا للوصول يجمع اسم الإجراء واسم الشاشة.
- لا يغير هذا النمط عقد API: يظل الحفظ replace-set الكامل للدور، وتظل سلطة
  التحقق والتنفيذ على الخادم.

### خط أساس Mobile لتفاعل شاشة الصلاحيات — 2026-09-26

- يظل الدور المختار هو scope الرحلة، وتظهر الموارد للمستخدم باسم «الشاشات» في
  قائمة بطاقات رأسية Native بلا جدول أو تمرير أفقي.
- يستخدم التابلت تخطيط عمودين لموديولات الأعمال والشاشات. يستخدم الهاتف محدد
  موديولات أفقيًا فوق البطاقات حتى لا تضيق أهداف اللمس أو النص، ويستجيب التخطيط
  لتغير أبعاد النافذة/الدوران بدل فحص اسم الجهاز.
- مصدر ملكية الموديول هو `moduleCode` في استجابة API. تغيير الموديول يعيد فقط
  search/screen filter والبطاقة المفتوحة؛ تبقى قيم form المعدلة للموديولات الأخرى.
- يملك محدد الموديولات بحثًا مستقلاً يدعم الاسم العربي/الإنجليزي المعروض والكود،
  ولا يستبدل بحث الشاشات والصلاحيات داخل لوحة التفاصيل.
- عنوان البطاقة هدف لمس قابل للوصول لا يقل عن 44 نقطة، ويحمل اسم الشاشة وحالة
  `expanded`. يفتح الضغط صلاحيات شاشة واحدة فقط، ويغلق فتح شاشة أخرى البطاقة
  السابقة من دون فقد الاختيارات غير المحفوظة.
- تظهر الصلاحيات داخل البطاقة عبر `AppSwitchField`، مع إجراء مستقل لتحديد أو
  إلغاء كل صلاحيات الشاشة، وترتيب ثابت للإجراءات الشائعة يبدأ بالعرض ثم الإضافة
  والتعديل ثم الحذف، وتأتي الإجراءات المتخصصة بعد ذلك بترتيب أبجدي ثابت.
- يعرض ملخص الرحلة عدد الصلاحيات المحددة ونسبة التغطية وعدد التغييرات المعلقة
  مقارنة بخط أساس الخادم. البحث يطابق اسم الشاشة واسم الإجراء المترجم.
- تستخدم الرحلة مكونات Mobile المشتركة والثيم الدلالي، وتدعم EN/AR وRTL والوضع
  الداكن، وتحمي dirty navigation. يتحقق handler الحفظ نفسه من edit permission
  وread-only وSystem Role ولا يعتمد على تعطيل الزر وحده.
- لا يغير هذا التكييف عقد API أو offline policy: يظل الحفظ online-authoritative
  replace-set كاملًا للدور، ولا تمثل حالة switches المحلية حقيقة خادم قبل النجاح.

## P-007 — Settings Navigation Hub / Launcher

**الحالة:** `Active` — راجع في 2026-09-25.

### الاستخدام

يُستخدم لمدخل إعدادات يجمع روابط أطفال مستقلين، مثل Ledger Setup. هو طبقة
اكتشاف وتنقل وصلاحيات فقط، وليس aggregate أو generic CRUD owner.

### المرجع الحالي

- Web (`Implemented`):
  `web-next/src/modules/accounting/ledger-setup/pages/LedgerSetupOverviewPage.tsx`
  و`web-next/src/modules/accounting/moduleDefinition.tsx`؛ ويغطي
  `web-next/src/modules/accounting/moduleDefinition.test.tsx` تسجيل المسارات.
- Mobile (`Implemented`):
  `mobile-react/src/modules/accounting/ledger-setup/presentation/screens/LedgerSetupOverviewScreen.tsx`
  و`mobile-react/src/modules/accounting/moduleDefinition.ts`.

### العقد الإلزامي

1. كل card/row يربط Screen ID وroute وtranslation وView permission/submodule
   معروفًا. لا تظهر وجهة ميتة أو طفل Deferred كميزة جاهزة.
2. يخفي أو يعطل الوجهات وفق سياسة المنتج الموثقة، بينما يبقى API authorization
   هو السلطة. global read-only يمنع الكتابة داخل الطفل ولا يحول الـHub إلى form.
3. يعرض loading/error/forbidden للـroute manifest أو entitlements إن كانت
   ديناميكية، ويحافظ على back/breadcrumb behavior وdeep links.
4. يستخدم responsive cards/list مع ترتيب منطقي في RTL، أسماء قابلة للوصول،
   وحالة focus واضحة. Mobile لا ينسخ grid مكتبيًا ضيقًا.
5. لا يستدعي child CRUD services ولا يملك catch-all DTO أو `resourceName`
   dispatch. كل طفل يحتفظ بخدمته واستعلاماته ونموذجه وعقده typed.
6. يختبر تسجيل المسارات، permission filtering، عدم وجود links ميتة، والتنقل
   إلى طفل ممثل على كل منصة مطلوبة.

## P-008 — Global Scoped Context Selector

**الحالة:** `Active` — راجع في 2026-09-27.

### الاستخدام

يُستخدم لاختيار **سياق عمل عالمي موثوق** يؤثر في الطلبات اللاحقة للمستخدم،
مثل الشركة الحالية أو سنة العمل المالية، من داخل Topbar/App header. لا يُستخدم
كفلتر محلي لصفحة، ولا كبديل لشاشة إدارة السجلات، ولا يسمح للعميل بإرسال tenant
أو company أو user مختلف عن السياق الموثوق الذي يملكه الخادم.

### المرجع الحالي

- Web (`Implemented`):
  `web-next/src/shared/components/layout/ContextBadge.tsx`،
  `web-next/src/shared/components/layout/ContextSwitcher.tsx`،
  `web-next/src/platform/tenant-access/TenantNameBadge.tsx`،
  `web-next/src/platform/tenant-access/CompanyContextSwitcher.tsx`،
  `web-next/src/modules/accounting/fiscal-years/components/FiscalYearContextSwitcher.tsx`،
  `web-next/src/shell/components/top-bar/TopBar.tsx`،
  و`web-next/src/app/(main)/MainShell.tsx`.
- Mobile (`Adapted`):
  `mobile-react/src/shared/components/layout/AppContextBadge.tsx`،
  `mobile-react/src/platform/tenant-access/presentation/components/TenantNameBadge.tsx`،
  `mobile-react/src/platform/tenant-access/presentation/components/CompanyContextSwitcher.tsx`،
  `mobile-react/src/modules/accounting/fiscal-years/presentation/components/FiscalYearContextSwitcher.tsx`،
  `mobile-react/src/platform/navigation/NavigationContextActions.tsx`،
  `mobile-react/src/platform/navigation/AppAppBar.tsx`،
  و`mobile-react/app/(main)/_layout.tsx`.
- دليل عقد سنة العمل والـscope:
  `api/Modules/Accounting/ErpSystem.Modules.Accounting.Tests/FiscalYearCompanyIsolationTests.cs`،
  `api/Modules/Accounting/ErpSystem.Modules.Accounting.Tests/FiscalYearsControllerContractTests.cs`،
  `web-next/src/modules/accounting/fiscal-years/services/fiscalYearService.test.ts`،
  واختبارات الـremote/repository/use-case المسجلة تحت
  `mobile-react/src/modules/accounting/fiscal-years/`.

### العقد الإلزامي

1. يملك الموديول أو Platform البيانات، query/mutation، permission، scope،
   fallback، والاسم المعروض؛ Shell يملك slot عامًا فقط ولا يستورد business
   implementation ولا يمنح صلاحية.
2. مصدر tenant/company/user هو الجلسة أو current actor الموثوق. لا يستقبل
   endpoint اختيار السياق هوية مستخدم آخر أو scope غير موثوق. كل سياق يحدد
   بوضوح هل هو shared company state أم preference شخصية.
3. يفرق UI بين loading، unavailable/empty، forbidden/hidden، error/retry، busy،
   stale selection/fallback، ونجاح التغيير. لا يعرض اختيارًا محليًا بوصفه نجاحًا
   قبل استجابة الخادم، ولا يخلط cache بين مستخدمين أو شركات.
4. يطلب shared unsaved-change approval قبل أي تغيير قد يعيد تحميل بيانات أو
   يتخلص من تعديلات. عند الرفض يبقى السياق والواجهة كما هما؛ وعند النجاح تُبطل
   query keys المتأثرة فقط وتظهر الحقيقة المعادة من الخادم.
5. يعرض السياق العام بترتيب الهوية `Tenant → Company → Working Fiscal Year`.
   تظهر السياقات كعناصر مدمجة داخل حاوية واحدة هادئة بدل بطاقات مستقلة ذات
   ظلال. في العرض الواسع يظهر كل عنصر الأيقونة والقيمة الحالية في سطر واحد؛
   اسم نوع السياق لا يكرر بصريًا ويظل كاملًا مع القيمة في
   accessible name/tooltip. Tenant هوية read-only بينما Company وFiscal Year
   يضيفان إشارة قائمة فقط عندما يملكان اختيارًا فعليًا. يوفر Web نسخة icon-only
   للعرض المضغوط، وMobile trigger لا يقل عن 44 نقطة ويتحول كله إلى icon-only على
   الهاتف الضيق. لا يجوز أن تقص حاوية السياق حلقة/صورة المستخدم؛ القيم وحدها هي
   التي تختصر عند ضيق المساحة. تبقى القائمة/modal قابلة للقراءة على الهاتف
   والتابلت. كلاهما يدعم keyboard/screen reader، EN/AR، RTL، النص المكبر، والوضع
   الداكن. تستخدم الأيقونات semantic accents ثابتة لتسريع التمييز من دون تلوين
   الحاوية كلها: Tenant ثانوي/بنفسجي، Company معلوماتي/سماوي، وFiscal Year
   تحذيري/ذهبي، مع contrast مأخوذ من الـtheme لا من ألوان hard-coded.
6. read-only policy تُقرر لكل سياق حسب المعنى: تغيير scope أمني أو مالي قد
   يُمنع، بينما preference شخصية غير مالية قد تبقى مسموحة بعقد صريح. الزر
   الظاهر والhandler المباشر والـAPI يطبقون القرار نفسه.
7. لا يُضاف dropdown مستقل لكل feature عندما يطابق هذا النمط. Web يعيد استخدام
   `ContextSwitcher`، وMobile يعيد استخدام shared modal/list/action primitives؛
   تبقى قواعد المجال والترجمة والـAPI داخل المالك.

## قواعد اختيار النمط

اختيار النمط يتم بالأسئلة التالية **بالترتيب**؛ أول إجابة «نعم» تحدد النمط الرئيسي
للشاشة. الشاشة لها نمط رئيسي واحد، ويمكن أن تحتوي أنماطًا مضمّنة مثل P-013
(Activity/Chatter) أو view داخل P-001 (Chart/Report/Import). يُسجل الاختيار لكل
Screen ID ولكل منصة في عقد الميزة (`FEATURE_DECOMPOSITION_TEMPLATE.md`).

| # | السؤال | إذا كانت الإجابة نعم |
| --- | --- | --- |
| 1 | هل الشاشة سجل إعداد واحد فقط لكل company/scope؟ | P-005 Singleton Settings Editor |
| 2 | هل الشاشة مدخل يفتح أطفالًا مستقلين (إعدادات/أقسام) ولا يملك بيانات؟ | P-007 Settings Navigation Hub |
| 3 | هل البيانات هرمية (أب/ابن) والمستخدم يختار عقدة ثم يرى تفاصيلها؟ | P-002 Tree + Master/Detail |
| 4 | هل يحرر المستخدم مجموعة علاقات/تعيينات داخل scope ويحفظها كوحدة واحدة؟ | P-006 Scoped Relationship / Mapping Editor |
| 5 | هل هو مستند له رأس + سطور متكررة + دورة حياة (مسودة ← اعتماد ← ترحيل/إلغاء)؟ | P-008 Transactional Document (Candidate) |
| 6 | هل هي قائمة عناصر تنتظر إجراء المستخدم الحالي (اعتماد/رفض/إسناد)؟ | P-014 Work Queue / Approval Inbox (Candidate) |
| 7 | هل العناصر تنتقل بين مراحل ويحتاج المستخدم رؤية المراحل كأعمدة؟ | P-011 Kanban Board (Candidate) — مع P-001 كعرض بديل |
| 8 | هل البيانات مرتبطة بالوقت (مواعيد، جداول، حجوزات) وتُقرأ على تقويم؟ | P-012 Calendar / Schedule (Candidate) |
| 9 | هل الشاشة ملخص مؤشرات ورسوم لقراءة الوضع واتخاذ قرار؟ | P-010 Dashboard / KPI Overview |
| 10 | هل هي مجموعة سجلات مسطحة مع بحث/تصفية/ترقيم وإنشاء/تعديل؟ | P-001 Server-managed Grid / CRUD |
| 11 | هل يحتاج السجل الواحد صفحة قراءة غنية (بيانات + قوائم مرتبطة + نشاط)؟ | P-009 Record View (Candidate) — تُفتح من P-001 أو P-002 |

بعد تحديد النمط الرئيسي، يُحدد **شكل النموذج** بالقاعدة C-01، و**شكل القائمة**
بالقاعدة C-02. إذا لم تنطبق أي إجابة، فالشاشة `Candidate` وتتبع بروتوكول تسجيل
نمط جديد؛ لا تُجبر على أقرب نمط.

## مصفوفة اختيار النمط

| شكل البيانات والرحلة | النمط المبدئي | قرار يجب تسجيله |
| --- | --- | --- |
| Collection مسطحة مع CRUD وخدمات بحث/ترقيم | P-001 Grid/CRUD | هل هي بيانات جغرافية تقبل مرجع Countries ذي الخمس طرق، أم أن Chart/Report/Import مصنفة صراحة Deferred/Excluded؟ |
| Hierarchy مع اختيار عقدة وتفاصيل | P-002 Tree + Master/Detail | هل النقل أو إعادة الترتيب مسموحان بعقد مستقل؟ |
| Aggregate أو إعداد متعدد الأقسام يحفظ كوحدة | P-003 Tabbed Form | tabs أم stacked على الموبايل؟ وهل توجد تبعيات بين الأقسام؟ |
| سجل إعداد واحد لكل company/scope | P-005 Singleton Settings Editor | ما حالة unconfigured؟ وما عقد GET/PUT والتزامن؟ |
| تحرير علاقات أو mappings داخل scope | P-006 Scoped Relationship / Mapping Editor | هل الحفظ replace-set أم delta أم records فعالة/versioned؟ |
| Hub لاكتشاف إعدادات أطفال مستقلة | P-007 Settings Navigation Hub | كيف تُصفى الوجهات بالصلاحيات؟ وهل كل route فعلي ومسجل؟ |
| اختيار سياق عمل عالمي من Topbar/App header | P-008 Global Scoped Context Selector | هل التغيير shared scope أم preference شخصية؟ وما fallback وdirty/read-only/cache isolation؟ |
| Workflow مرتب يحتاج إكمال خطوة قبل التالية | Candidate P-004 Stepper / Wizard | هل كل خطوة تتحقق وحدها؟ هل يُحفظ draft بين الخطوات؟ |
| مستند رأس + سطور + دورة حياة | Candidate P-008 Transactional Document | من يحسب الإجماليات؟ ما حالات القراءة فقط؟ ما عقد الترحيل والعكس؟ |
| سجل واحد يحتاج صفحة قراءة غنية | Candidate P-009 Record View | ما الأقسام؟ ما القوائم المرتبطة؟ هل يوجد Activity/Chatter؟ |
| مؤشرات وملخصات لقرار | P-010 Dashboard | من يملك كل مؤشر؟ ما الفترة الافتراضية؟ إلى أين يذهب drill-down؟ |
| مراحل مرئية كأعمدة | Candidate P-011 Kanban | من يملك المراحل؟ ما قواعد الانتقال؟ هل يوجد WIP limit؟ |
| بيانات زمنية على تقويم | Candidate P-012 Calendar | ما العروض (يوم/أسبوع/شهر/agenda)؟ ما قواعد التعارض والمنطقة الزمنية؟ |
| نقاش/نشاط مرتبط بسجل | Candidate P-013 Activity & Chatter (مضمّن) | من يرى الرسائل؟ هل توجد إشارات ومرفقات؟ ما سياسة الاحتفاظ؟ |
| عناصر تنتظر إجراء المستخدم | Candidate P-014 Work Queue | ما مصادر العناصر؟ ما قواعد فصل المهام؟ هل يوجد bulk approve بعقد صريح؟ |
| شاشة تشغيلية خاصة لا تطابق الأنماط السابقة | Candidate | لا تُجبر على نمط قريب؛ سجّل reference وسبب الاستثناء |

## قواعد التركيب المشتركة

هذه القواعد تُطبق داخل أي نمط، وتُذكر أرقامها في عقد الميزة عند الاختيار
(مثال: `P-001 + C-01 Dialog + C-02 Grid`). المكونات المذكورة موجودة حاليًا تحت
`web-next/src/shared/components/` و`mobile-react/src/shared/components/`.

### C-01 — حاوية النموذج

| الحالة | Web | Mobile |
| --- | --- | --- |
| سجل بسيط: قسم واحد، حتى 8–10 حقول، يُفتح من قائمة | Dialog عبر `MyForm` (`FormContainer`/`FormHeader`/`FormContent`/`FormFooter`) | `AppForm` داخل `AppModal` بملء الشاشة |
| أقسام مستقلة تُحفظ كوحدة واحدة | P-003: `FormTabs` داخل `MyForm` أو صفحة | `AppForm` stacked بأقسام `AppFormSection`، أو `AppFormTabs` بقرار موثق |
| خطوات مرتبة تعتمد على بعضها | P-004: `FormStepper` + `FormStepActions` | `AppFormStepper` + `AppFormStepActions` |
| نموذج طويل، أو له سطور، أو يحتاج رابطًا مباشرًا | صفحة كاملة بمسار (`/…/new`, `/…/:id/edit`) بنفس shell | شاشة كاملة في navigation stack |

قواعد ثابتة: form context وschema واحد للسجل؛ Save متاح دائمًا والأخطاء تحت
الحقول مع focus لأول خطأ؛ حماية dirty navigation؛ لا validation أصلي للمتصفح؛
Mock Data حسب قاعدة 2026-09-23.

### C-02 — شكل القائمة

| الحالة | Web | Mobile |
| --- | --- | --- |
| بيانات كثيفة للمقارنة: أكثر من 4 أعمدة مهمة، فرز، تصدير | Grid عبر `MyDataGrid` + `DataGridToolbar` + `GridFooter` | Cards عبر `AppDataCard` داخل `AppListScreen`؛ `AppDataTable` فقط لـ 4 أعمدة أو أقل |
| سجلات بصرية (صورة، حالة بارزة، ملخص) | Cards عبر `EntityCard` + `CardViewToolbar` + `CardViewPagination` | `AppDataCard` |
| الحاجة للعرضين | `CountriesMultiView`-style مع `ViewToggle` | `AppMultiView` |

البحث والتصفية والفرز والترقيم على الخادم دائمًا (P-001 بند 3). عدد الأعمدة
الافتراضي في Grid لا يتجاوز 7؛ الباقي عبر `GridOptionsButton`.

### C-03 — فتح السجل

- تعديل سجل بسيط → Dialog/Modal حسب C-01، ويبقى المستخدم في القائمة.
- قراءة غنية أو رابط قابل للمشاركة → مسار `/:id` بنمط P-009.
- لا يُفتح سجل بمعرّف من URL قبل تحقق الخادم من الصلاحية والـscope؛ عند الرفض
  تظهر `ForbiddenPage` أو not found بلا تسريب وجود السجل.
- `recordNavigation` (السابق/التالي) مسموح داخل نتائج القائمة الحالية فقط.

### C-04 — حقول المراجع (Lookups)

- كل مفتاح أجنبي يُختار من `MySelect` / `AppSelectField`؛ لا يُكتب كنص حر.
- عند أكثر من 50 خيارًا أو قائمة مفتوحة: بحث على الخادم مع debounce وترقيم.
- يعرض الخيار `code — name` حسب لغة المستخدم، ويُخزن المعرّف فقط.
- المصدر هو الموديول المالك للبيانات (Public Contracts أو lookup endpoint)، مع نفس
  tenant/company scope.

### C-05 — الإجراءات

- إجراء أساسي واحد لكل شاشة في `PageHeader` / `AppPageHeader`.
- إجراءات الصف: حتى 3 ظاهرة، والباقي في قائمة overflow.
- الحذف عبر `DeleteConfirmationDialog`، وأي إجراء خطير عبر `ConfirmationDialog`؛
  الأرشفة مفضلة على الحذف متى دعمها العقد.
- إخفاء زر بلا صلاحية لا يغني عن التحقق في API وفي handler العميل.

### C-06 — الإجراءات الجماعية

- لا تظهر إلا بعقد API جماعي صريح.
- تعرض عدد المحدد، ملخصًا قبل التنفيذ، وتقريرًا بالنجاح الجزئي وأسباب الفشل.
- لا تُنفذ كحلقة طلبات فردية من العميل.

### C-07 — الحالة والألوان

تُعرض الحالة عبر `AppChip` (Web) و`AppStatusBadge` (Mobile) بألوان دلالية من
`@app/tokens`، لا بألوان ثابتة:

| معنى الحالة | Token |
| --- | --- |
| مسودة، غير نشط، مؤرشف | `muted` / `mutedForeground` |
| نشط، معتمد، مرحّل، مكتمل | `success` |
| قيد المراجعة، مُرسل، معلق | `warning` |
| مرفوض، ملغى، خطأ، متأخر | `destructive` |
| معلومة، جديد، قيد التنفيذ | `info` |

### C-08 — الحالات الإلزامية

كل شاشة تعرّف صراحة: loading (skeleton عند وجود شكل معروف)، empty (`EmptyState` /
`AppStateView`)، no results (`NoResultsState`)، error مع retry، forbidden، read-only،
dirty، conflict (إعادة تحميل الحقيقة)، وoffline على الموبايل حسب سياسة الموديول.

### C-09 — التجاوب والاتجاه

- Web: التخطيطات المقسومة (P-002، P-009، P-013) تنطوي تحت breakpoint `md`.
- Mobile: لا عمودين متجاورين في شاشة هاتف؛ أهداف لمس 44 نقطة على الأقل.
- RTL عبر الثيم والمكونات المشتركة، بلا CSS اتجاهي يدوي؛ الأرقام والتواريخ
  تُنسّق حسب لغة المستخدم ومنطقة الشركة الزمنية وعملتها.
- الأعمدة الرقمية والمبالغ محاذاة إلى نهاية الخلية (end-aligned).

### C-10 — هيكل الصفحة

- Web: `PageHeader` (العنوان، رجوع/breadcrumb، الإجراء الأساسي، `ViewToggle`) ← شريط
  الأدوات (بحث، فلاتر، خيارات) ← المحتوى ← الترقيم. داخل الموديول عبر
  `FeatureModuleLayout`.
- Mobile: `AppScreen` + `AppPageHeader` ← `AppSearchFilterControls` / `AppFilterButton` ←
  المحتوى ← `AppCollectionPagination`.

### C-11 — قواعد السرعة والدقة

- Screen ID بصيغة `<module>.<feature>.<screen>` ويظهر في عقد الميزة وroute manifest
  والترجمة والاختبارات.
- كل شاشة في عقد الميزة تذكر: النمط الرئيسي، الأنماط المضمّنة، اختيارات C-01..C-10،
  وحالة كل منصة (`Implemented`/`Adapted`/`Deferred`/`Excluded`).
- يبدأ الهيكل من مولّد الموديول والمرجع المسجل للنمط، لا من نسخ ملفات ميزة أخرى.
- أي مكوّن مفقود يُبنى module-local في أول مستهلك، ويُرقّى إلى shared عند المستهلك
  الثاني مع تحديث هذا الكتالوج و`SHARED_REUSE_CATALOG.md`.

## الأنماط المرشحة

الأنماط التالية `Candidate`: موصوفة لتوجيه التخطيط، لكنها **توقف تنفيذ الواجهة**
حتى يُسجل لها مرجع مصدر فعلي على منصة واحدة على الأقل وقرار صريح للمنصة الأخرى
(بروتوكول التسجيل أدناه). عند التفعيل ينتقل النمط إلى قسم مستقل ومصفوفة المراجع.

| Pattern | Primitives موجودة اليوم | الناقص قبل التفعيل | أول مستهلك متوقع |
| --- | --- | --- | --- |
| P-004 Stepper / Wizard | Web `FormStepper`, `FormStepActions`؛ Mobile `AppFormStepper`, `AppFormStepActions` | مستهلك فعلي واختبار التحقق لكل خطوة | Tenant onboarding، Import بخطوة mapping |
| P-008 Transactional Document | `MyForm`, `MyDataGrid`؛ `AppForm`, `AppDataCard` | محرر سطور قابل للتعديل (Web) ومحرر سطور (Mobile)، لوحة إجماليات، شريط إجراءات الحالة | قيود اليومية في `accounting-core-gl` |
| P-009 Record View | `EntityCard`, `Timeline`, `RecordHistoryDialog`؛ `AppCard`, `AppSegmentedControl`, `RecordHistoryModal` | ترويسة سجل مشتركة وقوائم مرتبطة | ملف الموظف (HR)، الطرف (Contacts) |
| P-010 Dashboard / KPI | `MetricCard`, `AnimatedStatCard`, charts؛ `AppMetricCard`, `AppChartCard` | عقد مؤشر (مالك، فترة، drill-down) | الصفحة الرئيسية لموديول |
| P-011 Kanban Board | `framer-motion` وقواعد السحب في `AGENTS.md` | مكوّن لوحة Web وMobile | CRM pipeline؛ user stories في `plans/business/erp-platform-template/research/kanban-board-user-stories/` |
| P-012 Calendar / Schedule | Web module-local: `crm/appointments/components/calendar/AppointmentCalendar.tsx` + `appointmentCalendarAdapter.ts` | قرار Mobile (agenda) وترقية shared | CRM Appointments، الجدول الدراسي (Education) |
| P-013 Activity & Chatter (مضمّن) | `Timeline`, `FileDropZone`, `RecordHistory*`؛ SignalR hub وnotification inbox في API | عقد الرسائل والمتابعين | خطة chatter (S8) |
| P-014 Work Queue / Approval Inbox | `MyDataGrid`, `ConfirmationDialog`؛ `AppDataCard`, `ConfirmationDialog` | عقد مصادر العناصر وسبب الرفض | اعتماد القيود (Accounting)، الإجازات (HR) |

Import يبقى view داخل P-001 كما هو. Import بخطوات (رفع ← مطابقة أعمدة ← تحقق ←
تأكيد) يستهلك P-004.

### P-004 — Stepper / Wizard (Candidate)

- **الاستخدام:** خطوات مرتبة، كل خطوة تعتمد على السابقة (إعداد أولي، استيراد بمطابقة).
- **Web:** `FormStepper` أعلى المحتوى، `FormStepActions` (السابق/التالي/إنهاء) ثابتة.
- **Mobile:** `AppFormStepper` بعرض الخطوة الحالية فقط مع مؤشر تقدم، و`AppFormStepActions` في الأسفل.
- **العقد المقترح:** schema لكل خطوة + schema نهائي؛ «التالي» يتحقق من الخطوة الحالية فقط؛ الحفظ النهائي طلب واحد إلا إذا حدد العقد draft على الخادم؛ الرجوع لا يفقد القيم؛ dirty protection على كامل المعالج.

### P-008 — Transactional Document (Candidate)

- **الاستخدام:** مستند له رأس + سطور + إجماليات + دورة حياة: قيد يومية، فاتورة، أمر شراء، طلب إجازة متعدد الأيام.
- **Web:** صفحة كاملة. الرأس نموذج في الأعلى، السطور جدول قابل للتحرير، لوحة إجماليات ثابتة، شريط إجراءات حسب الحالة (إرسال/اعتماد/ترحيل/عكس)، وP-013 في لوحة جانبية اختيارية.
- **Mobile:** شاشة كاملة. الرأس قسم أول، السطور بطاقات مع إضافة/تعديل سطر في Modal، الإجماليات والإجراءات في footer ثابت.
- **العقد المقترح:** الخادم يحسب الإجماليات والترقيم؛ الحالة تحدد ما يُحرر (المرحّل للقراءة فقط)؛ RowVersion على المستند؛ الترحيل idempotent؛ التصحيح بمستند عكسي مرتبط لا بتعديل؛ أخطاء السطر تظهر على السطر والحقل؛ الصلاحيات منفصلة لكل إجراء حالة.

### P-009 — Record View (Candidate)

- **الاستخدام:** قراءة سجل غني برابط مباشر `/:id`: ملف موظف، طرف، أصل.
- **Web:** ترويسة (اسم، حالة، حقائق أساسية، إجراءات) ثم تبويبات: نظرة عامة، قوائم مرتبطة، النشاط (`Timeline` / سجل التغييرات). التعديل حسب C-01.
- **Mobile:** ترويسة بطاقة، ثم أقسام عبر `AppSegmentedControl`، والإجراءات في قائمة.
- **العقد المقترح:** طلب رئيسي للسجل وطلبات منفصلة للقوائم المرتبطة بترقيم؛ كل قائمة مرتبطة تحترم scope وصلاحية مالكها؛ عدم تحميل التبويبات غير المفتوحة.

### P-010 — Dashboard / KPI Overview (Active — 2026-10-29)

- **الاستخدام:** ملخص مؤشرات لقرار: رئيسية موديول، لوحة مدير.
- **Web:** شبكة `MetricCard` ولوحات وقوائم أو رسوم حسب قرارات Required/Deferred/Excluded. فلتر الفترة يلزم للمؤشرات الزمنية؛ ملخص الحالة الحالية يعلن snapshot/window الخادم دون فلتر فترة مخترع.
- **Mobile:** بطاقات مؤشرات ولوحات ملائمة للهاتف؛ `AppChartCard` عندما يكون الرسم Required. المرجع الحالي `TenantDashboardScreen` يحتفظ بتكييفه المسجل.
- **العقد المعتمد:** كل مؤشر له query مالك وscope وsnapshot أو فترة معلنة. يقرر العقد drill-down لكل وجهة على حدة؛ لا رابط إلى طفل Deferred أو غير مسجل. لا أرقام تجريبية في runtime؛ حالات loading/error/forbidden/zero/empty صريحة. المراجع الفعلية وحدودها موثقة في P-010 reviewed snapshot reference أدناه.

### P-011 — Kanban Board (Candidate)

- **الاستخدام:** عناصر تمر بمراحل ويحتاج الفريق رؤيتها كأعمدة: pipeline مبيعات، مهام، قبول طلاب.
- **Web:** أعمدة أفقية، سحب عبر `framer-motion` حسب `AGENTS.md`، وإجراء «نقل إلى» في قائمة البطاقة.
- **Mobile:** عمود واحد في الشاشة مع تبديل الأعمدة (segmented/tabs)، والنقل عبر قائمة إجراءات؛ السحب غير مطلوب.
- **العقد المقترح:** المراحل يملكها الموديول؛ النقل = أمر انتقال على الخادم مع RowVersion وقواعد السماح؛ الترتيب داخل العمود بعقد مستقل إن لزم؛ عرض P-001 بديل لنفس البيانات.

### P-012 — Calendar / Schedule (Candidate)

- **الاستخدام:** مواعيد، جداول، حجوزات.
- **Web:** مرجع module-local موجود في CRM Appointments (عروض تقويم + dialog للموعد).
- **Mobile:** agenda يومية مع شريط شهر، وإنشاء/تعديل في Modal.
- **العقد المقترح:** التوقيت بمنطقة الشركة الزمنية؛ التعارض يحدده الخادم؛ النطاق الزمني المحمّل محدود بالعرض الحالي.

### P-013 — Activity & Chatter (Candidate، مضمّن)

- **الاستخدام:** نقاش ونشاط على سجل داخل P-008 أو P-009.
- **Web:** لوحة جانبية أو تبويب: رسائل، إشارات، مرفقات (`FileDropZone`)، سجل تغييرات.
- **Mobile:** قسم/تبويب داخل السجل.
- **العقد المقترح:** الرسائل بنطاق السجل وصلاحيته؛ التحديث اللحظي عبر SignalR؛ الإشارة تنشئ إشعارًا في inbox؛ المرفقات تمر بفحص الرفع المعتمد.

### P-014 — Work Queue / Approval Inbox (Candidate)

- **الاستخدام:** عناصر تنتظر إجراء المستخدم الحالي من موديولات مختلفة.
- **Web:** Grid مع فلاتر النوع والعمر، إجراءات اعتماد/رفض لكل صف، ورفض بسبب إلزامي.
- **Mobile:** بطاقات بأزرار صريحة، وفتح العنصر في نمطه الأصلي.
- **العقد المقترح:** فصل المهام (منع اعتماد الذات) على الخادم؛ الاعتماد الجماعي فقط بعقد C-06؛ كل عنصر يفتح مستنده الأصلي؛ رابط الإشعار يصل للعنصر مباشرة.

## بروتوكول تسجيل نمط جديد أو تحديث نمط قائم

1. ابدأ ببحث read-only في الكتالوج ومكونات `shared` ومراجع feature المسجلة.
2. ابحث عن **نفس رحلة العمل** في Web وMobile، وتحقق من المصدر الحالي لكل منصة،
   وليس من screenshot أو نسخة قديمة؛ سجل المسارات الفعلية والاختبارات التي
   تثبت السلوك.
3. امنح النمط معرفًا ثابتًا `P-###`، وحدد `Proposed` أو `Active` أو `Deprecated`
   والمالك وتاريخ المراجعة.
4. سجّل لكل منصة `Implemented` أو `Adapted` أو `Deferred` أو `Excluded`. لا
   يعتمد النمط كـ`Active` إلا بمرجع source حقيقي على منصة واحدة على الأقل وقرار
   صريح للمنصة الأخرى.
5. اكتب Web/Mobile applicability، وإعادة الاستخدام، وحالات loading/empty/error/
   forbidden/dirty/conflict، ومتطلبات RTL وaccessibility وresponsive.
6. حدّد ما هو reusable layout وما هو feature-owned data/permission/business
   rule. لا تحول اختلاف مجال إلى option غامض في shared component.
7. أضف أمثلة مصدرية واختبارات وحدودًا واضحة، ثم اربط كل مستهلك في feature
   profile بـ`Required` أو `Deferred` أو `Excluded`.
8. حدّث في **نفس التغيير** هذا الكتالوج و
   [SHARED_REUSE_CATALOG.md](SHARED_REUSE_CATALOG.md) ودليلي Web/Mobile وملفات
   feature profiles المتأثرة. إذا تغيرت evidence surface فحدّث manifest والوصفة
   وأعد التوليد من المصدر canonical؛ لا تعدّل `documentation/modules/*/features/*/generated/`
   يدويًا.
9. أضف Change Log يذكر سبب الإضافة أو التعديل، المستهلكين المتأثرين، ونتائج
   الاختبارات أو سبب تأجيلها.

### Checklist ظهور نمط شاشة جديد

- هل تكرر تركيب الشاشة أو رحلة العمل في ميزتين مستقلتين، أم ما زال خاصًا بمجال؟
- ما أقرب مرجع حقيقي في Web، وما نظيره في Mobile؟
- هل اختلاف المنصة `Adapted` ergonomics فقط، أم اختلاف capability يجب تصنيفه
  `Deferred` أو `Excluded`؟
- ما المكونات المشتركة الموجودة قبل إنشاء مكوّن جديد؟
- هل العقود والحقول والصلاحيات والـvalidation والـloading/error/empty متكافئة؟
- هل حدثت المصفوفة وfeature profiles والـrequired-files/recipes عند تغير الأدلة؟
- هل توجد اختبارات للمكونات المشتركة ورحلة ممثلة على كل منصة مطلوبة؟

## Anti-patterns

### P-015 — Public authentication and scoped sign-in (Active)

Reviewed 2026-10-28, owner Platform/Shell. Web reference `web-next/src/platform/auth/login/Login.tsx`,
`components/LoginForm.tsx`, `components/LeftPanel.tsx`, `shell/auth-layout/AuthLayout.tsx`;
Web Implemented. Native `mobile-react/src/platform/auth/presentation/login/components/LoginForm.tsx`
uses AppForm/AppTextField/AppButton with compact stacked layout: Adapted. Existing
Web loginValidation/loginResult tests and current native source are the reviewed evidence.
Angular adapts framework only and must compare actual Next/Angular at equal EN/AR
viewports/themes; reference source supplies the current layout, not Countries CRUD.

Applies to public sign-in, password entry and explicit tenant/company challenge
selection. Shared controls own form validation/focus/feedback and overlay lifecycle;
Platform owns credentials, one-use challenge, actual auth/session result and error
policy; Shell owns public navigation/preferences. Pending/invalid credentials,
API outage, selection cancel/expiry and existing-session reload are Required.
No dirty business draft or list/report/import/export view is invented. Narrow
layouts hide the branding column; labels, focus/keyboard and RTL remain usable.
Provider/register/password-reset capability is independently decided per exact
contract; copying a button never establishes a working provider. No new native
capability is implied by registering this existing reference.

- نسخ JSX من Countries أو Add Tenant مع تغيير الأسماء فقط.
- إنشاء Grid أو Form محلي يكرر shared toolbar/dialog/validation/dirty-state.
- بناء renderer عام ضخم يحتوي قواعد كل الموديولات تحت flags غامضة.
- وضع business rules أو API calls أو صلاحيات الموديول داخل shared layout.
- اعتبار تحديث DTO أو migration دليلًا على اكتمال واجهة الويب والموبايل.
- إضافة drag-and-drop للشجرة من دون عقد نقل وتعارض وتدقيق.
- إخفاء خطأ في tab غير نشط أو ترك المستخدم يبحث عن أول حقل غير صالح.
- اعتبار اختلاف Mobile stacked عن Web tabs فشلًا؛ القرار يجب أن يكون موثقًا
  ومتكافئًا وظيفيًا.

## Change Log

| التاريخ | التغيير | المستهلكون |
| --- | --- | --- |
| 2026-09-22 | تثبيت Countries كمرجع الخمس طرق لميزات Geographic/Reference Data التي تملك عقود Chart وManaged Report وAtomic Import، وتوحيد بوابة Report بالصلاحية وReporting entitlement | Countries، States، Districts، Address Types، وأي ميزة جغرافية جديدة |
| 2026-09-22 | إنشاء P-001 Countries Grid/CRUD وP-002 Cost Center Tree/Master/Detail وP-003 Add Tenant Tabbed Form | Reference Data، Platform، HR، Accounting عند اعتماد النمط |
| 2026-09-22 | ربط كل نمط بمرجعي Web/Mobile وإضافة حالات Implemented/Adapted/Deferred/Excluded وقاعدة تحديث النظيرين | كل الشاشات الجديدة أو المعاد بناؤها |
| 2026-09-23 | إغلاق P1/P2/P3: Global Report بوابة مشتركة role+permission بلا tenant query، Tenant Report بوابة permission+Reporting module، واختبارات تركيب Cost Center وFormTabs وAdd Tenant على المنصتين | Countries، States، Districts، Address Types، Organizational Structure، Cost Centers، Add Tenant |
| 2026-09-23 | توحيد Local Mock Data كقدرة في shell النماذج: كل رحلة إدخال قابلة للكتابة تملأ draft محليًا صالحًا دون submit/persist أو اختلاق identity/scope/concurrency؛ الشاشات read-only/report/query-only لا تصطنع بيانات، ولا تستخدم feature flags مبنية على NODE_ENV/DEV | Accounting Currency، Fiscal Years، COA Accounts، Hierarchy Levels، وكل مستهلك لاحق لـMyForm/AppForm |
| 2026-09-25 | اعتماد P-005 Singleton Settings Editor وP-006 Scoped Relationship/Mapping Editor وP-007 Settings Navigation Hub بمراجع Web/Mobile فعلية وحدود تمنع اعتماد Ledger Setup generic renderer كمعمارية مستهدفة | Ledger Setup Company Settings، Dimensions Constraints، Link Accounts، Ledger Setup Overview، وأي مستهلك لاحق مطابق |
| 2026-09-26 | تحديث مرجع P-006 على Web إلى قائمة شاشات رأسية؛ يفتح Accordion الشاشة صلاحياتها بدل مصفوفة الإجراءات الأفقية، مع تثبيت الوصول وdirty-state والحفظ الصريح | Role Permissions وأي محرر علاقات كثيف يختار P-006 لاحقًا |
| 2026-09-26 | توحيد مرجع P-006 على Mobile إلى بطاقات شاشات رأسية قابلة للفتح مع مصطلحات EN/AR متطابقة، ترتيب إجراءات، عداد تغييرات، accessibility state وحماية handler الحفظ | Role Permissions وأي محرر علاقات Mobile يختار P-006 لاحقًا |
| 2026-09-26 | ترقية P-006 إلى Module-first master/detail باستخدام `moduleCode` المملوك للـAPI؛ Web rail بعمودين وMobile rail للتابلت/selector أفقي للهاتف مع حفظ التعديلات المخفية | Role Permissions Web/Mobile وأي mapping editor متعدد الموديولات |
| 2026-09-27 | اعتماد P-008 لاختيار سياق عمل عالمي موثوق، مع فصل ملكية المجال عن Shell slot، حماية dirty state، عزل user/company، ونسخة Mobile مضغوطة | Company Context وFiscal Year Working Context على Web/Mobile وأي سياق عالمي لاحق مطابق |
| 2026-09-27 | تنقيح P-008 إلى حاوية سياق واحدة خفيفة: icon/value في سطر واحد، label كامل في tooltip/accessibility، icon-only مضغوط، 44pt على Mobile، ومنع قص حلقة صورة المستخدم | Web/Mobile global header context badges وWeb user avatar |
| 2026-09-28 | إضافة قواعد اختيار النمط المرتبة، قواعد التركيب المشتركة C-01..C-11 (حاوية النموذج، شكل القائمة، فتح السجل، المراجع، الإجراءات، الإجراءات الجماعية، ألوان الحالة الدلالية، الحالات الإلزامية، التجاوب، هيكل الصفحة، السرعة والدقة)، وتسجيل P-004 وP-008..P-014 كـCandidate بمكوناتها الموجودة وشروط التفعيل. لا تغيير في حالة P-001..P-007 | كل الشاشات الجديدة؛ `erp-platform-template` S6؛ `education-module` |
| 2026-11-12 | P-003 Mobile من `Adapted` إلى `Implemented`: `AppFormTabs` بأقسام Angular الأربعة، شارة خطأ وانتقال لأول قسم غير صالح، وقسم Administrators يركّب مساحة المديرين للمستأجر المحفوظ؛ المرجع Web أصبح Angular | Platform Tenants، Tenant administrators |
| 2026-11-12 | P-016: عنوان الصفحة في شريط التطبيق تحت 600px على Angular والموبايل، بدون تكرار العنوان داخل الصفحة (D49)؛ المرجع Web أصبح Angular | كل الشاشات المسجلة في Shell |

### P-007 — تبويبات محتوى إعدادات مستقلة (2026-10-19)

عند اعتماد محتويات Settings في تابات، يُستخدم FormTabs/AppFormTabs الموجودان
كوسيلة تركيب P-007 مع أطفال P-005/P-001. كل طفل يحتفظ بعقده وحفظه المستقل؛
لا يتحول ذلك تلقائيًا إلى P-003 aggregate بنموذج واحد. حراس الأطفال يحددون
التابات قبل تركيبها، والتغيير يحمي dirty/busy عبر النظام المشترك. المرجع
PlatformSettingsPage وSettingsTabs تحت Platform، وعقده الموثق في
platform-settings ضمن خطة platform-error-logs. لا يتطلب ذلك نمطًا بصريًا جديدًا.

### P-016 — Authenticated application shell (Active)

Reviewed source: `web-next/src/shell/main-layout/MainLayout.tsx`, `components/sidebar/SideBar.tsx`, `components/top-bar/TopBar.tsx` and SettingsMenu; native `mobile-react/app/(main)/_layout.tsx` and shared AppThemePalettePicker. Pattern composes authenticated header/navigation/content and local appearance controls, preserving owner policy and actual registered routes. It does not supply business dashboard metrics, module entitlements or context transition rules. Current Angular contract: S2-A1/angular-application-shell; exact current source and actual browser evidence required before implementation/acceptance claims.

Compact page title (2026-11-12, D49). Below 600px the top bar shows the current page title
in place of the product name, and the page's own title is not repeated inline; its subtitle
and actions stay. Web: each `PageHeader` publishes its title to `WorkspacePageTitle`; the
`ApplicationFrame` top bar renders it as the level-1 heading and the inline `h1` is hidden
while that top bar is shown. Mobile: `PageTitleProvider` resolves the title from the route
trail (`navigation-trail.ts`); `AppAppBar` shows it and `AppPageHeader` (variant `page`)
drops its title, while `variant="section"` headers keep theirs. Mobile breadcrumbs keep only
the ancestors and disappear when only Home would remain; the tenant badge moves to the
drawer header. Pages without a registered title keep the branded top bar and their inline
title. Wider layouts are unchanged.

### P-010 reviewed snapshot reference (2026-10-29)

Current Web platform/tenants/TenantDashboardPage.tsx and dedicated PlatformTenantDashboardSummaryAdapter own current active-lifecycle counts/capacity/statuses plus now..+30-day expiry and bounded recent/expiry lists (8). Native TenantDashboardScreen is Adapted/retained and currently derives its summary from its existing tenant list; no new client is instructed to copy that aggregation. A current-snapshot dashboard has no invented date filter. Each metric must name owner/scope/period and available drill-down; unavailable target workflows are Deferred under a central ID and receive no dead links. Loading/zero/error/forbidden, real numbers, responsive/RTL/focus and explicit Web/native decisions are required. S2-A3 contract records FOLLOW-015 for management/drill-down until their actual routes are ported.
