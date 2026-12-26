import type { CardFormula } from '@/app/shared/kpis/card-formula';

const RESERVATIONS = 'جدول الحجوزات. الحجوزات المسودة (Draft) والفاشلة (Failed) مش محسوبة.';
const LEADS = 'جدول العملاء المحتملين (Customer Supports).';
const QUALIFICATION =
  'جدول العملاء المحتملين وإجابات أسئلة التأهيل. المؤهل عنده 5 إجابات "نعم" أو أكتر من 8.';
const BY_RESERVATION = 'تاريخ إنشاء الحجز، مش تاريخ الجلسة.';
const BY_LEAD = 'تاريخ إنشاء الـ Lead.';
const PICK = 'الرقم ده مجموع أكتر من صفحة، فالضغط على الكارت بيعرض الصفحات تختار منها.';

const leadRate = (scope: string, note = 'الضغط على الكارت بيفتح العملاء المؤهلين.'): CardFormula => ({
  how: `العملاء المؤهلين ÷ كل العملاء المحتملين × 100${scope}.`,
  source: QUALIFICATION,
  dates: BY_LEAD,
  note,
});
const leadCount = (what: string, source: string, note?: string): CardFormula => ({
  how: what,
  source,
  dates: BY_LEAD,
  note,
});

export const STAT_CARD_FORMULAS: Record<string, CardFormula> = {
  'Reservation Rate': {
    how: 'الحجوزات المؤكدة والمكتملة ÷ كل الحجوزات × 100.',
    source: RESERVATIONS,
    dates: BY_RESERVATION,
    note: 'الضغط على الكارت بيفتح الحجوزات المؤكدة والمكتملة.',
  },
  'Conversion Rate': {
    how: 'العملاء المحتملين اللي اتربط بيهم حجز ÷ كل العملاء المحتملين × 100. اللي عنده أكتر من حجز محسوب مرة واحدة.',
    source: 'جدول العملاء المحتملين والحجوزات المربوطة بيهم (lead_id). المسودة والفاشلة مش محسوبين.',
    dates: 'الـ Lead والحجز بتاعه الاتنين لازم يكونوا اتعملوا جوه الفترة.',
    note: 'القائمة بتعرض الحجوزات نفسها، فممكن تكون أكتر من عدد العملاء.',
  },
  'Repeat Clients': {
    how: 'العملاء اللي عندهم حجزين أو أكتر ÷ كل العملاء اللي عندهم حجز × 100.',
    source: RESERVATIONS,
    dates: BY_RESERVATION,
    note: 'الكارت كان اسمه تحويل الباقات، بس هو بيقيس تكرار الحجز مش الباقات. الضغط عليه بيفتح حجوزات العملاء دول.',
  },
  'Lead Quality Rate': leadRate('', PICK),
  'Inbound Quality Rate': leadRate(' (الوارد بس)'),
  'Outbound Quality Rate': leadRate(' (الصادر بس)'),
  'Total Reservations': {
    how: 'عدد كل الحجوزات في الفترة.',
    source: RESERVATIONS,
    dates: BY_RESERVATION,
  },
  'Total Sessions': {
    how: 'مجموع عدد الجلسات المسجل على كل حجز في الفترة.',
    source: RESERVATIONS,
    dates: BY_RESERVATION,
    note: 'القائمة بتعرض الحجوزات، فعدد الصفوف بيساوي عدد الحجوزات مش الجلسات.',
  },
  'Total Revenue': {
    how: 'مجموع قيمة الحجوزات المدفوعة.',
    source:
      'جدول الحجوزات: قيمة الحجز (total_amount) وخانة "مدفوع" (paid). الملغي والفاشل والمسودة مش محسوبين.',
    dates: BY_RESERVATION,
  },
  'Total Invoices': {
    how: 'عدد كل الفواتير في الفترة بكل حالاتها.',
    source: 'جدول الفواتير.',
    dates: 'تاريخ إنشاء الفاتورة.',
    note: 'صفحة الفواتير بتعرض فواتير المرضى بس من غير فواتير الشركات (B2B). ولو فلترت هنا بسنتر أو مصدر، الكارت مش هيفتح قائمة لأن صفحة الفواتير مافيهاش الفلترين دول.',
  },
  'Active Doctors': {
    how: 'عدد الأطباء اللي حسابهم مفعّل دلوقتي، كل طبيب مرة واحدة.',
    source: 'جدول الأطباء.',
    dates: 'الكارت ده مش بيتأثر بفلتر التاريخ.',
  },
  'New Clients': {
    how: 'عدد العملاء اللي سجلوا في الفترة.',
    source: 'جدول العملاء.',
    dates: 'تاريخ تسجيل العميل.',
    note: 'الكارت كان اسمه إجمالي العملاء. إجمالي المسجلين في كل الفترات مكتوب تحت الرقم.',
  },
  'Support Tickets': leadCount('عدد كل العملاء المحتملين: الوارد والصادر وSEO.', LEADS, PICK),
  'Total Leads': leadCount(
    'عدد كل العملاء المحتملين: الوارد والصادر وSEO. نفس رقم تذاكر الدعم.',
    LEADS,
    PICK
  ),
  'Inbound Leads': leadCount('عدد العملاء المحتملين من النوع الوارد.', LEADS),
  'Outbound Leads': leadCount('عدد العملاء المحتملين من النوع الصادر.', LEADS),
  'Qualified Leads': leadCount('عدد العملاء المحتملين المؤهلين من كل الأنواع.', QUALIFICATION, PICK),
  'Inbound Qualified': leadCount('عدد العملاء المؤهلين من النوع الوارد.', QUALIFICATION),
  'Outbound Qualified': leadCount('عدد العملاء المؤهلين من النوع الصادر.', QUALIFICATION),
};
