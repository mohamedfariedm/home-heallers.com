import type { CardFormula } from '@/app/shared/kpis/card-formula';

const RESERVATIONS = 'جدول الحجوزات. الحجوزات المسودة (Draft) والفاشلة (Failed) مش محسوبة.';
const SESSIONS = 'جدول الجلسات (مواعيد الحجز) المربوطة بالحجوزات.';
const MONEY =
  'جدول الحجوزات: قيمة الحجز (total_amount) وخانة "مدفوع" (paid). الملغي والفاشل والمسودة مش محسوبين.';
const BY_CREATED = 'تاريخ إنشاء الحجز، مش تاريخ الجلسة.';
const NO_DATES = 'الكارت ده مش بيتأثر بفلتر التاريخ، بيحسب من الوضع الحالي.';

/** Cards with a fixed title. */
export const RESERVATION_CARD_FORMULAS: Record<string, CardFormula> = {
  'Total Reservations': {
    how: 'عدد كل الحجوزات في الفترة.',
    source: RESERVATIONS,
    dates: BY_CREATED,
  },
  'Total Sessions': {
    how: 'مجموع عدد الجلسات المسجل على كل حجز في الفترة.',
    source: RESERVATIONS,
    dates: BY_CREATED,
    note: 'القائمة بتعرض الحجوزات، فعدد الصفوف بيساوي عدد الحجوزات مش الجلسات.',
  },
  'Confirmation Rate': {
    how: 'الحجوزات اللي حالتها Confirmed ÷ كل الحجوزات × 100.',
    source: RESERVATIONS,
    dates: BY_CREATED,
    note: 'الحجوزات المكتملة (Completed) مش ضمن المؤكدة هنا. الضغط على الكارت بيفتح الحجوزات المؤكدة.',
  },
  'Cancellation Rate': {
    how: 'الحجوزات الملغية ÷ كل الحجوزات × 100.',
    source: RESERVATIONS,
    dates: BY_CREATED,
    note: 'الضغط على الكارت بيفتح الحجوزات الملغية.',
  },
  'Collection Rate': {
    how: 'المبالغ المحصلة ÷ (المحصلة + المتبقية) × 100.',
    source: MONEY,
    dates: BY_CREATED,
    note: 'الضغط على الكارت بيفتح كل الحجوزات الداخلة في الحساب، المدفوع وغير المدفوع.',
  },
  '% Unknown Source': {
    how: 'الحجوزات اللي مصدرها مش محدد ÷ كل الحجوزات × 100.',
    source: 'جدول الحجوزات، خانة مصدر الحملة (source_campaign).',
    dates: BY_CREATED,
    note: 'الضغط على الكارت بيفتح الحجوزات اللي من غير مصدر.',
  },
  Unassigned: {
    how: 'عدد الحجوزات المفتوحة (Reviewing أو Wait Confirm أو Confirmed) اللي مالهاش طبيب، أو فيها جلسة غير ملغية من غير طبيب.',
    source: 'جدول الحجوزات وجدول الجلسات.',
    dates: BY_CREATED,
    note: 'الرقم اللي تحت الكارت بيوضح العدد في كل الفترات.',
  },
  'Same-day': {
    how: 'عدد الحجوزات اللي أول جلسة فيها في نفس يوم إنشاء الحجز بتوقيت الرياض.',
    source: 'جدول الحجوزات وأول تاريخ جلسة لكل حجز.',
    dates: BY_CREATED,
  },
  'Upcoming Sessions': {
    how: 'عدد الجلسات (Pending أو Confirmed) اللي تاريخها من النهارده لحد 7 أيام قدام، في الحجوزات المفتوحة.',
    source: SESSIONS,
    dates: NO_DATES,
    note: 'القائمة بتعرض الحجوزات اللي فيها الجلسات دي، والحجز الواحد ممكن يكون فيه أكتر من جلسة.',
  },
  'Unscheduled Sessions': {
    how: 'عدد الجلسات اللي مالهاش تاريخ ومش ملغية ولا مكتملة، في الحجوزات المفتوحة.',
    source: SESSIONS,
    dates: BY_CREATED,
    note: 'القائمة بتعرض الحجوزات اللي فيها الجلسات دي. الرقم اللي تحت الكارت بيوضح عددها وعدد الجلسات في كل الفترات.',
  },
  'Same-day Unassigned': {
    how: 'عدد الحجوزات المؤكدة من غير طبيب، وعندها جلسة خلال الـ 24 ساعة الجاية من غير طبيب.',
    source: 'جدول الحجوزات وجدول الجلسات.',
    dates: NO_DATES,
  },
  'Sessions / Reservation': {
    how: 'مجموع الجلسات ÷ عدد الحجوزات.',
    source: RESERVATIONS,
    dates: BY_CREATED,
    note: 'الضغط على الكارت بيفتح كل الحجوزات الداخلة في المتوسط.',
  },
  'Package Clients': {
    how: 'العملاء اللي عندهم حجز باقة ÷ كل العملاء اللي عندهم حجز × 100. كل عميل محسوب مرة واحدة.',
    source: RESERVATIONS,
    dates: BY_CREATED,
    note: 'الكارت كان اسمه Package Conversion. الضغط عليه بيفتح حجوزات الباقات.',
  },
  'Single-session Clients': {
    how: 'عدد العملاء اللي مجموع جلساتهم في الفترة جلسة واحدة بس.',
    source: RESERVATIONS,
    dates: BY_CREATED,
  },
  'Package Completion': {
    how: 'جلسات الباقات المكتملة ÷ عدد جلسات الباقات المشتراة × 100.',
    source: 'حجوزات الباقات وجدول الجلسات.',
    dates: BY_CREATED,
    note: 'الضغط على الكارت بيفتح حجوزات الباقات.',
  },
  'Session Completion': {
    how: 'الجلسات المكتملة ÷ كل الجلسات غير الملغية × 100.',
    source: SESSIONS,
    dates: BY_CREATED,
    note: 'الضغط على الكارت بيفتح الحجوزات اللي فيها جلسة مكتملة واحدة على الأقل.',
  },
  'Pending Payment': {
    how: 'عدد الحجوزات اللي حالتها Pending Payment (مستنية الدفع).',
    source: RESERVATIONS,
    dates: BY_CREATED,
  },
  Failed: {
    how: 'عدد الحجوزات اللي حالتها Failed.',
    source: 'جدول الحجوزات.',
    dates: BY_CREATED,
    note: 'الحجوزات الفاشلة بتتعرض هنا بس، ومش داخلة في إجمالي الحجوزات ولا في النسب.',
  },
  'Gross Revenue': {
    how: 'مجموع قيمة الحجوزات = المحصل + المتبقي.',
    source: MONEY,
    dates: BY_CREATED,
  },
  'Collected Revenue': {
    how: 'مجموع قيمة الحجوزات المعلّمة مدفوعة.',
    source: MONEY,
    dates: BY_CREATED,
  },
  'Pending Revenue': {
    how: 'مجموع قيمة الحجوزات اللي لسه مش مدفوعة.',
    source: MONEY,
    dates: BY_CREATED,
  },
  Paid: {
    how: 'عدد الحجوزات المدفوعة، وتحته مجموع قيمتها.',
    source: MONEY,
    dates: BY_CREATED,
  },
  Unpaid: {
    how: 'عدد الحجوزات غير المدفوعة، وتحته مجموع قيمتها. بيساوي Cash to collect + Outstanding (online).',
    source: MONEY,
    dates: BY_CREATED,
  },
  'Cash to collect': {
    how: 'عدد الحجوزات غير المدفوعة اللي طريقة دفعها كاش عند الزيارة، وتحته قيمتها.',
    source: MONEY,
    dates: BY_CREATED,
    note: 'المسودات الكاش مش فلوس مستحقة، فعددها مكتوب لوحده ومش داخل في الرقم.',
  },
  'Outstanding (online)': {
    how: 'عدد الحجوزات غير المدفوعة اللي مش كاش، وتحته قيمتها.',
    source: MONEY,
    dates: BY_CREATED,
  },
  Seen: {
    how: 'عدد الحجوزات المعلّمة "تمت مشاهدتها".',
    source: RESERVATIONS,
    dates: BY_CREATED,
    note: 'السيستم بيعلّم الحجز "Seen" لوحده لما يظهر لأدمن في القائمة، فالرقم ممكن يزيد بمجرد فتح القائمة.',
  },
  Unseen: {
    how: 'عدد الحجوزات اللي لسه ماتعلّمتش "تمت مشاهدتها".',
    source: RESERVATIONS,
    dates: BY_CREATED,
    note: 'السيستم بيعلّم الحجز "Seen" لوحده لما يظهر لأدمن في القائمة، فالرقم ممكن يقل بمجرد فتح القائمة.',
  },
  'Total Source Campaigns': {
    how: 'مجموع حجوزات المصادر اللي عليها علامة صح.',
    source: 'جدول الحجوزات، خانة مصدر الحملة (source_campaign).',
    dates: BY_CREATED,
  },
  'Total Unique Customers': {
    how: 'عدد العملاء اللي عندهم حجز في الفترة، كل عميل مرة واحدة.',
    source: RESERVATIONS,
    dates: BY_CREATED,
    note: 'القائمة بتعرض الحجوزات، والعميل الواحد ممكن يظهر أكتر من مرة.',
  },
  'Multiple Bookings': {
    how: 'عدد العملاء اللي عندهم أكتر من حجز في الفترة.',
    source: RESERVATIONS,
    dates: BY_CREATED,
    note: 'القائمة بتعرض كل حجوزات العملاء دول.',
  },
  '% Unknown Location': {
    how: 'الحجوزات اللي من غير مدينة ÷ كل الحجوزات × 100.',
    source: 'جدول الحجوزات، خانة المدينة.',
    dates: BY_CREATED,
    note: 'الضغط على الكارت بيفتح الحجوزات اللي من غير مدينة.',
  },
};

/** Rows whose card titles are data (sources, services, cities...). */
export const RESERVATION_ROW_FORMULAS: Record<string, CardFormula> = {
  'Reservation by Status': {
    how: 'عدد الحجوزات اللي في الحالة دي دلوقتي، وتحته مجموع جلساتها.',
    source: RESERVATIONS,
    dates: BY_CREATED,
  },
  'Cancellation / Failure Reasons': {
    how: 'عدد الحجوزات الملغية والفاشلة المسجل عليها السبب ده.',
    source: 'جدول الحجوزات، خانة سبب الحالة (status_reason).',
    dates: BY_CREATED,
  },
  'Source Campaigns': {
    how: 'عدد الحجوزات اللي جاية من المصدر ده، وتحته مجموع جلساتها.',
    source: 'جدول الحجوزات، خانة مصدر الحملة (source_campaign).',
    dates: BY_CREATED,
  },
  Services: {
    how: 'عدد الحجوزات على الخدمة دي، وتحته مجموع جلساتها.',
    source: RESERVATIONS,
    dates: BY_CREATED,
  },
  Categories: {
    how: 'عدد الحجوزات على القسم ده، وتحته مجموع جلساتها.',
    source: RESERVATIONS,
    dates: BY_CREATED,
  },
  'Sessions by City': {
    how: 'عدد الجلسات غير الملغية لحجوزات المدينة دي.',
    source: SESSIONS,
    dates: BY_CREATED,
    note: 'القائمة بتعرض حجوزات المدينة، والحجز الواحد ممكن يكون فيه أكتر من جلسة.',
  },
  'Cancellation by City': {
    how: 'الحجوزات الملغية في المدينة ÷ كل حجوزات المدينة × 100.',
    source: RESERVATIONS,
    dates: BY_CREATED,
    note: 'الضغط على الكارت بيفتح الحجوزات الملغية في المدينة.',
  },
  'Conversion by City': {
    how: 'حجوزات المدينة ÷ العملاء المحتملين (Leads) من نفس المدينة × 100.',
    source: 'جدول الحجوزات وجدول العملاء المحتملين. المطابقة باسم المدينة المكتوب.',
    dates: 'تاريخ إنشاء الحجز للحجوزات، وتاريخ إنشاء الـ Lead للعملاء المحتملين.',
  },
  'Collected Revenue by City': {
    how: 'مجموع قيمة الحجوزات المدفوعة في المدينة دي.',
    source: MONEY,
    dates: BY_CREATED,
  },
};

/** The abandoned page counts the reservations every other page leaves out. */
const ABANDONED = 'جدول الحجوزات: المسودة (Draft) والفاشلة (Failed) بس، لأن دي صفحة الحجوزات المتروكة.';

export const reservationCardFormula = (
  title: string,
  rowTitle?: string,
  abandoned = false
): CardFormula | undefined => {
  const row = rowTitle ? RESERVATION_ROW_FORMULAS[rowTitle] : undefined;
  const formula =
    rowTitle === 'Reservation by Status'
      ? RESERVATION_CARD_FORMULAS[title] ?? row
      : row ?? RESERVATION_CARD_FORMULAS[title];

  return abandoned && formula?.source === RESERVATIONS
    ? { ...formula, source: ABANDONED }
    : formula;
};
