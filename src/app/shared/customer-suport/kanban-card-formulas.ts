import type { CardFormula } from '@/app/shared/kpis/card-formula';

const LEADS = 'جدول العملاء المحتملين (Customer Supports)، النوع بتاع الصفحة دي بس.';
const BY_CREATED = 'تاريخ إنشاء الـ Lead.';
const REAL_BOOKINGS = 'الحجوزات المسودة والفاشلة مش محسوبة.';

const TOTAL: CardFormula = {
  how: 'عدد كل العملاء المحتملين في الفترة.',
  source: LEADS,
  dates: BY_CREATED,
};

/** Cards with a fixed title. */
export const KANBAN_CARD_FORMULAS: Record<string, CardFormula> = {
  'Total Inbound': TOTAL,
  'Total Supports': TOTAL,
  'Total Leads': TOTAL,
  'Total Customer Supports': TOTAL,
  New: {
    how: 'عدد العملاء المحتملين اللي حالتهم New دلوقتي.',
    source: LEADS,
    dates: BY_CREATED,
  },
  'Qualified Leads': {
    how: 'عدد العملاء المحتملين اللي عندهم 5 إجابات "نعم" أو أكتر من 8 أسئلة التأهيل.',
    source: 'جدول العملاء المحتملين وإجابات أسئلة التأهيل (Leads Qualification).',
    dates: BY_CREATED,
  },
  'Lead Quality Rate': {
    how: 'العملاء المؤهلين ÷ كل العملاء المحتملين × 100. المؤهل عنده 5 إجابات "نعم" أو أكتر من 8.',
    source: 'جدول العملاء المحتملين وإجابات أسئلة التأهيل (Leads Qualification).',
    dates: BY_CREATED,
    note: 'الضغط على الكارت بيفتح العملاء المؤهلين.',
  },
  'Support → Reservation': {
    how: 'العملاء المحتملين اللي اتربط بيهم حجز فعلي ÷ كل العملاء المحتملين × 100. اللي عنده أكتر من حجز محسوب مرة واحدة.',
    source: `جدول العملاء المحتملين والحجوزات المربوطة بيهم (lead_id). ${REAL_BOOKINGS}`,
    dates: `${BY_CREATED} الحجز نفسه ممكن يكون في أي تاريخ.`,
    note: 'الضغط على الكارت بيفتح العملاء اللي اتحولوا لحجز.',
  },
  '% Unknown Source': {
    how: 'العملاء المحتملين اللي مصدرهم مش محدد ÷ كل العملاء المحتملين × 100.',
    source: 'جدول العملاء المحتملين، خانة مصدر الحملة (source_campaign).',
    dates: BY_CREATED,
    note: 'الضغط على الكارت بيفتح العملاء اللي من غير مصدر.',
  },
  'Success Rate': {
    how: 'العملاء المحتملين اللي حالتهم Success ÷ الكل × 100.',
    source: LEADS,
    dates: BY_CREATED,
    note: 'الضغط على الكارت بيفتح اللي حالتهم Success.',
  },
  'Failed Rate': {
    how: 'العملاء المحتملين اللي حالتهم Failed ÷ الكل × 100.',
    source: LEADS,
    dates: BY_CREATED,
    note: 'الضغط على الكارت بيفتح اللي حالتهم Failed.',
  },
  'Follow-up Rate': {
    how: 'العملاء المحتملين اللي اتعمل لهم متابعة مرة واحدة على الأقل ÷ الكل × 100، أياً كانت حالتهم دلوقتي.',
    source: 'جدول العملاء المحتملين، خانة آخر متابعة (last_follow_up_at).',
    dates: BY_CREATED,
    note: 'الضغط على الكارت بيفتح اللي اتعمل لهم متابعة.',
  },
  'New Aging Avg (hours)': {
    how: 'متوسط عدد الساعات من إنشاء الـ Lead لحد دلوقتي، للي حالتهم لسه New.',
    source: LEADS,
    dates: BY_CREATED,
    note: 'الضغط على الكارت بيفتح اللي حالتهم New.',
  },
  'First Response Avg (min)': {
    how: 'متوسط الدقايق من إنشاء الـ Lead لحد أول مكالمة مسجلة.',
    source: 'جدول العملاء المحتملين، خانة أول مكالمة (first_call_time).',
    dates: BY_CREATED,
    note: 'اللي من غير مكالمة مسجلة، أو مكالمته مسجلة قبل إنشاء الـ Lead، مش داخل في المتوسط.',
  },
  'Open Leads': {
    how: 'عدد العملاء المحتملين المفتوحين: New أو Possible أو Follow Up أو Negotiation.',
    source: LEADS,
    dates: BY_CREATED,
  },
  'Avg Age (hours)': {
    how: 'متوسط الساعات من آخر متابعة لحد دلوقتي للعملاء المفتوحين. لو مافيش متابعة بنحسب من تاريخ الإنشاء.',
    source: LEADS,
    dates: BY_CREATED,
    note: 'الضغط على الكارت بيفتح كل العملاء المفتوحين.',
  },
  'Never Followed Up': {
    how: 'عدد العملاء المفتوحين اللي ماتعملش لهم أي متابعة.',
    source: 'جدول العملاء المحتملين، خانة آخر متابعة (last_follow_up_at).',
    dates: BY_CREATED,
    note: 'الضغط على الكارت بيفتح تاب فيه الأرقام وتفاصيل كل عميل.',
  },
  'SLA Breach': {
    how: 'عدد العملاء المفتوحين اللي عدّى عليهم وقت المتابعة المسموح: 24 ساعة لحالة New، و72 ساعة لباقي الحالات المفتوحة.',
    source: 'جدول العملاء المحتملين. الوقت من آخر متابعة، أو من تاريخ الإنشاء لو مافيش متابعة.',
    dates: BY_CREATED,
  },
  'Converted Leads': {
    how: 'عدد العملاء المحتملين اللي اتربط بيهم حجز فعلي واحد على الأقل.',
    source: `جدول الحجوزات المربوطة بالـ Lead (lead_id). ${REAL_BOOKINGS}`,
    dates: `${BY_CREATED} الحجز نفسه ممكن يكون في أي تاريخ.`,
  },
  'Linked Reservations': {
    how: 'عدد الحجوزات المربوطة بالعملاء المحتملين دول.',
    source: `جدول الحجوزات المربوطة بالـ Lead (lead_id). ${REAL_BOOKINGS}`,
    dates: BY_CREATED,
    note: 'القائمة بتعرض العملاء مش الحجوزات، والعميل الواحد ممكن يكون عنده أكتر من حجز.',
  },
  Sessions: {
    how: 'مجموع جلسات الحجوزات المربوطة بالعملاء المحتملين دول.',
    source: `جدول الحجوزات المربوطة بالـ Lead (lead_id). ${REAL_BOOKINGS}`,
    dates: BY_CREATED,
    note: 'القائمة بتعرض العملاء مش الجلسات.',
  },
  'Clients with Mobile & Reservation': {
    how: 'عدد العملاء المحتملين اللي رقم موبايلهم مسجل لعميل عنده حجز، حتى لو الحجز قديم أو مش مربوط بالـ Lead.',
    source: 'مطابقة رقم الموبايل بين جدول العملاء المحتملين وجدول العملاء، وبعدها الحجوزات. حجوزات الضيوف مش محسوبة.',
    dates: BY_CREATED,
    note: 'الرقم ده أعلى من Converted Leads لأنه بيشمل عملاء كانوا حاجزين قبل كده.',
  },
  'Clients with Mobile & Multiple Reservations': {
    how: 'عدد العملاء المحتملين اللي رقم موبايلهم مسجل لعميل عنده أكتر من حجز.',
    source: 'مطابقة رقم الموبايل بين جدول العملاء المحتملين وجدول العملاء، وبعدها الحجوزات. حجوزات الضيوف مش محسوبة.',
    dates: BY_CREATED,
  },
  'Total Source Campaigns': {
    how: 'مجموع العملاء المحتملين من المصادر اللي عليها علامة صح.',
    source: 'جدول العملاء المحتملين، خانة مصدر الحملة (source_campaign).',
    dates: BY_CREATED,
  },
};

const grouped = (how: string, extra?: Partial<CardFormula>): CardFormula => ({
  how,
  source: LEADS,
  dates: BY_CREATED,
  ...extra,
});

/** Rows whose card titles are data (statuses, sources, cities...). */
export const KANBAN_ROW_FORMULAS: Record<string, CardFormula> = {
  'Status Statistics': grouped('عدد العملاء المحتملين اللي في الحالة دي دلوقتي.'),
  'Failure / Closure Reasons': grouped(
    'عدد العملاء المحتملين الفاشلين أو المقفولين المسجل عليهم السبب ده.'
  ),
  'Source Campaigns': grouped('عدد العملاء المحتملين اللي جايين من المصدر ده.'),
  'Lead Quality by Campaign': grouped(
    'العملاء المؤهلين من المصدر ده ÷ كل عملاء المصدر × 100.',
    { source: 'جدول العملاء المحتملين وإجابات أسئلة التأهيل (Leads Qualification).' }
  ),
  'Cost Ratio per Source Campaign': grouped(
    'عملاء المصدر اللي حالتهم Success ÷ كل عملاء المصدر × 100.',
    {
      source: 'جدول العملاء المحتملين، خانة الحالة وخانة مصدر الحملة (source_campaign).',
      note: 'الضغط على الكارت بيفتح عملاء المصدر اللي حالتهم Success.',
    }
  ),
  'Leads Qualification': grouped('عدد العملاء المحتملين اللي إجابتهم على السؤال ده كده.', {
    source: 'إجابات أسئلة التأهيل (Leads Qualification).',
  }),
  'Communication Channels': grouped('عدد العملاء المحتملين اللي تواصلوا من القناة دي.'),
  Offers: grouped('عدد العملاء المحتملين المسجل عليهم العرض ده.'),
  'Offer Conversion': grouped(
    'عملاء العرض اللي اتربط بيهم حجز فعلي ÷ كل عملاء العرض × 100.',
    {
      source: `جدول العملاء المحتملين والحجوزات المربوطة بيهم (lead_id). ${REAL_BOOKINGS}`,
      note: 'الضغط على الكارت بيفتح كل عملاء العرض.',
    }
  ),
  'Agent Activity (factual — not attribution)': {
    how: 'عدد مرات التواصل اللي سجلها الموظف على العملاء المحتملين.',
    source: 'سجل النشاط (Activity Log).',
    dates: 'تاريخ التواصل نفسه، مش تاريخ إنشاء الـ Lead.',
    note: 'القائمة بتعرض العملاء اللي الموظف تواصل معاهم، والعميل الواحد ممكن يكون عليه أكتر من تواصل.',
  },
  Cities: grouped('عدد العملاء المحتملين من المدينة دي.'),
  States: grouped('عدد العملاء المحتملين من المنطقة دي.'),
  Rework: grouped('عدد العملاء المحتملين اللي اتعاد العمل عليهم العدد ده من المرات.'),
  'Communication Times (Booked Leads)': grouped(
    'عدد العملاء المحتملين اللي اتحولوا لحجز بعد العدد ده من مرات التواصل.',
    {
      source: `جدول العملاء المحتملين اللي عندهم حجز مربوط (lead_id). ${REAL_BOOKINGS}`,
    }
  ),
};

const AGE_BUCKET: CardFormula = grouped(
  'عدد العملاء المفتوحين اللي عدّى على آخر متابعة لهم المدة دي (h = ساعة، d = يوم). لو مافيش متابعة بنحسب من تاريخ الإنشاء.'
);

export const kanbanCardFormula = (
  title: string,
  rowTitle?: string
): CardFormula | undefined => {
  // Bucket titles are translated, so they are whatever has no fixed title in the row.
  if (rowTitle === 'Follow-up Aging') return KANBAN_CARD_FORMULAS[title] ?? AGE_BUCKET;
  return (rowTitle && KANBAN_ROW_FORMULAS[rowTitle]) || KANBAN_CARD_FORMULAS[title];
};
