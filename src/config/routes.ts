import { countries } from "@/app/shared/logistics/shipment/create-edit/select-options";

export const routes = {
  eCommerce: {
    dashboard: '/ecommerce',
    products: '/ecommerce/products',
    createProduct: '/ecommerce/products/create',
    productDetails: (slug: string) => `/ecommerce/products/${slug}`,
    ediProduct: (slug: string) => `/ecommerce/products/${slug}/edit`,
    categories: '/ecommerce/categories',
    createCategory: '/ecommerce/categories/create',
    editCategory: (id: string) => `/ecommerce/categories/${id}/edit`,
    orders: '/ecommerce/orders',
    createOrder: '/ecommerce/orders/create',
    orderDetails: (id: string) => `/ecommerce/orders/${id}`,
    editOrder: (id: string) => `/ecommerce/orders/${id}/edit`,
    reviews: '/ecommerce/reviews',
    shop: '/ecommerce/shop',
    cart: '/ecommerce/cart',
    checkout: '/ecommerce/checkout',
    trackingId: (id: string) => `/ecommerce/tracking/${id}`,
  },
  support: {
    dashboard: '/support',
    inbox: '/support/inbox',
    supportCategory: (category: string) => `/support/inbox/${category}`,
    messageDetails: (id: string) => `/support/inbox/${id}`,
    snippets: '/support/snippets',
    createSnippet: '/support/snippets/create',
    viewSnippet: (id: string) => `/support/snippets/${id}`,
    editSnippet: (id: string) => `/support/snippets/${id}/edit`,
    templates: '/support/templates',
    createTemplate: '/support/templates/create',
    viewTemplate: (id: string) => `/support/templates/${id}`,
    editTemplate: (id: string) => `/support/templates/${id}/edit`,
  },
  settings: {
    index: '/settings',
  },
  mediaFolders: {
    index: '/media-folders',
  },
  mediaGallery: {
    index: '/media-gallery',
  },
  landingPages: {
    index: '/landing-pages',
  },
  landingBuilder: {
    index: '/landing-builder',
  },
  offersPopups: {
    index: '/offers-popups',
    create: '/offers-popups/create',
    edit: (id: string | number) => `/offers-popups/${id}/edit`,
  },
  logistics: {
    dashboard: '/logistics',
    shipmentList: '/logistics/shipments',
    customerProfile: '/logistics/customer-profile',
    createShipment: '/logistics/shipments/create',
    editShipment: (id: string) => `/logistics/shipments/${id}/edit`,
    shipmentDetails: (id: string) => `/logistics/shipments/${id}`,
    tracking: (id: string) => `/logistics/tracking/${id}`,
  },
  analytics: '/analytics',
  file: {
    dashboard: '/file',
    manager: '/file-manager',
    upload: '/file-manager/upload',
    create: '/file-manager/create',
  },
  roles: {
    index: '/roles',
  },
  permissions: {
    index: '/permissions',
  },
  nationalities: {
    index: '/nationalities',
  },
  brands: {
    index: '/brands',
  },
  features_categories: {
    index: '/features_categories',
  },
  features: {
    index: '/features',
  },
  toDoList: {
    index: '/todolist',
  },
  users: {
    index: '/users',
  },
  regions: {
    index: '/regions'
  },
  coupons: {
    index: '/coupons'
  },
  patients: {
    index: '/clients',
    detail: (id: string | number) => `/clients/${id}`,
  },
  cities: {
    index: '/cities'
  },
  centers: {
    index: '/centers'
  },
  b2bSessions: {
    index: '/b2b-sessions',
  },
  b2bInvoices: {
    index: '/b2b-invoices',
    detail: (id: string | number) => `/b2b-invoices/${id}`,
  },
  states: {
    index: '/states'
  },
  countries: {
    index: '/countries',
  },
  retailers: {
    index: '/retailers'
  },
  stores: {
    index: '/stores'
  },
  logRequest: {
    index: '/log_requests'
  },
  activityLogs: {
    index: '/activity-logs',
  },
  otpCodes: {
    index: '/otp-codes',
  },
  kpis: {
    index: '/kpis',
    users: (userId: number | string) => `/kpis/users/${userId}`,
    doctors: (doctorId: number | string) => `/kpis/doctors/${doctorId}`,
  },
  userActivityReports: {
    index: '/reports/user-activity',
    detail: (userId: number | string) => `/reports/user-activity/${userId}`,
  },
  doctorActivityReports: {
    index: '/reports/doctor-activity',
    detail: (doctorId: number | string) => `/reports/doctor-activity/${doctorId}`,
  },
  notifications: {
    index: '/notifications',
    sentDetail: (id: string | number) => `/notifications/sent/${id}`,
  },
  // categories: {
  //   index: '/categories'
  // },
  mainCategories: {
    index: '/categories'
  },
  services: {
    index: '/services'
  },
  supCategories: {
    index: '/supcategories'
  },
  supSupCategories: {
    index: '/supsupcategories'
  },
  journeys: {
    index: '/journeys'
  },
  products: {
    index: '/products'
  },
  chickIn: {
    index: '/check_in_out_report',
    chickInDetails: (slug: string) => `/check_in_out_report/${slug}`,
    chickInOutDetails: (slug: string, id: string) => `/check_in_out_report/${slug}/${id}`
  },
  stockPrcess: {
    index: '/stock_process'
  },
  sales: {
    index: '/sales'
  },
  stock: {
    index: '/stock'
  },
  benchmark: {
    index: '/benchmark_report'
  },
  launchedModel: {
    index: '/launched_models_report'
  },
  newInstalledPOSM: {
    index: '/NewInstalledPOSM_report'
  },
  newInstalledSoftPOSM: {
    index: '/NewInstalledSoftPOSM_report'
  },
  instore: {
    index: '/InstorePromotion_report'
  },
  salesChart: {
    index: '/sales_chart'
  },
  salesTargetChart: {
    index: '/sales_target_chart'
  },
  salesTargetTable: {
    index: '/sales_target_table'
  },
  employeeLocation: {
    index: '/employee-places'
  },
  Sampling: {
    index: '/Sampling_report'
  },
  targets: {
    index: '/targets'
  },
  inquiries: {
    index: '/inquiries'
  },
  packages: {
    index: '/packages'
  },
  offers: {
    index: '/offers',
    create: '/offers/create',
    edit: (id: string | number) => `/offers/${id}/edit`,
  },
  exercises: {
    index: '/exercises',
    rehabilitationReview: '/exercises/rehabilitation-review',
  },
  exercisePrograms: {
    index: '/exercise-programs',
  },
  customerSupport: {
    index: '/customer-supports'
  },
  customerLookup: {
    index: '/customer-lookup',
  },
  leadsQualifications: {
    index: '/leads-qualifications',
  },
  whatsappInbox: {
    index: '/whatsapp-inbox',
  },
  addresses: {
    index: '/addresses',
  },
  blogs: {
    index: '/blogs',
  },
  highlights: {
    index: '/highlights',
    create: '/highlights/create',
    edit: (id: string | number) => `/highlights/${id}/edit`,
  },
  supportTickets: {
    index: '/support-tickets',
    detail: (id: string | number) => `/support-tickets/${id}`,
    clientHistory: (clientId: string | number) =>
      `/support-tickets?tab=all&client_id=${clientId}`,
    guestHistory: (guestId: string | number) =>
      `/support-tickets?tab=all&guest_id=${guestId}`,
  },
  onboardingScreens: {
    index: '/onboarding-screens',
    create: '/onboarding-screens/create',
    edit: (id: string | number) => `/onboarding-screens/${id}/edit`,
  },
  geoRegions: {
    index: '/geo-regions',
    create: '/geo-regions/create',
    edit: (id: string | number) => `/geo-regions/${id}/edit`,
    visits: (id: string | number) => `/geo-regions/${id}/visits`,
  },
  campaigns: {
    index: '/campaigns',
    create: '/campaigns/create',
    view: (id: string | number) => `/campaigns/${id}`,
    edit: (id: string | number) => `/campaigns/${id}/edit`,
  },
  invoices: {
    index: '/invoices',
    detail: (id: string | number) => `/invoices/${id}`,
  },
  pos: {
    index: '/point-of-sale',
  },
  eventCalendar: '/event-calendar',
  rolesPermissions: '/roles-permissions',
  brandsPermissions: '/brands-permissions',
  invoice: {
    home: '/invoice',
    create: '/invoice/create',
    details: (id: string) => `/invoice/${id}`,
    edit: (id: string) => `/invoice/${id}/edit`,
  },
  widgets: {
    cards: '/widgets/cards',
    icons: '/widgets/icons',
    charts: '/widgets/charts',
    maps: '/widgets/maps',
    banners: '/widgets/banners',
  },
  tables: {
    basic: '/tables/basic',
    collapsible: '/tables/collapsible',
    enhanced: '/tables/enhanced',
    pagination: '/tables/pagination',
    search: '/tables/search',
    stickyHeader: '/tables/sticky-header',
  },
  multiStep: '/multi-step',
  forms: {
    profileSettings: '/forms/profile-settings',
    notificationPreference: '/forms/profile-settings/notification',
    personalInformation: '/forms/profile-settings/profile',
    newsletter: '/forms/newsletter',
  },
  search: {
    realEstate: '/search/real-estate',
    nft: '/search/nft',
    flightAndHotel: '/search/flight',
  },
  emailTemplates: '/email-templates',
  profile: '/profile',
  welcome: '/welcome',
  comingSoon: '/coming-soon',
  accessDenied: '/access-denied',
  notFound: '/not-found',
  maintenance: '/maintenance',
  blank: '/blank',
  auth: {
    signUp1: '/auth/sign-up-1',
    signUp2: '/auth/sign-up-2',
    signUp3: '/auth/sign-up-3',
    signUp4: '/auth/sign-up-4',
    signUp5: '/auth/sign-up-5',
    // sign in
    signIn1: '/auth/sign-in-1',
    signIn2: '/auth/sign-in-2',
    signIn3: '/auth/sign-in-3',
    signIn4: '/auth/sign-in-4',
    signIn5: '/auth/sign-in-5',
    // forgot password
    forgotPassword1: '/auth/forgot-password-1',
    forgotPassword2: '/auth/forgot-password-2',
    forgotPassword3: '/auth/forgot-password-3',
    forgotPassword4: '/auth/forgot-password-4',
    forgotPassword5: '/auth/forgot-password-5',
    // OTP
    otp1: '/auth/otp-1',
    otp2: '/auth/otp-2',
    otp3: '/auth/otp-3',
    otp4: '/auth/otp-4',
    otp5: '/auth/otp-5',
  },
  signIn: '/signin',
  pages: {
    index: '/pages',
  },
  attachmentsService: {
    index: '/attachmentsService',
  },
  sections: {
    index: '/sections',
  },
  posts: {
    index: '/posts',
  },
  faqs: {
    index: '/faqs',
  },
  ClientReview: {
    index: '/client-reviews',
  },
  doctors: {
    index: '/doctors',
    detail: (id: string | number) => `/doctors/${id}`,
  },
  doctorTargets: {
    index: '/doctor-targets',
    dashboard: '/doctor-targets/dashboard',
    detail: (id: string | number) => `/doctor-targets/${id}`,
  },
  withdrawals: {
    index: '/withdrawals',
  },
  referrals: {
    index: '/referrals',
    detail: (id: string | number) => `/referrals/${id}`,
    settings: '/referrals/settings',
    influencers: '/referrals/influencers',
    influencer: (id: string | number) => `/referrals/influencers/${id}`,
    flags: '/referrals/flags',
    payouts: '/referrals/payouts',
    payout: (id: string | number) => `/referrals/payouts/${id}`,
    overview: '/referrals/overview',
    auditLogs: '/referrals/audit-logs',
  },
  groups: {
    index: '/groups',
  },
  reservations: {
    index: '/reservations',
  },
  abandonedReservations: {
    index: '/abandoned-reservations',
  },
  reservationReviews: {
    index: '/reservations/reviews',
  },
  contracts: {
    index: '/contracts',
  },
  statistics: {
    index: '/statistics',
  },
  appAnalytics: {
    index: '/app-analytics',
  },
  insights: {
    funnel: '/insights/funnel',
    channelCohort: '/insights/channel-cohort',
    reconciliation: '/insights/reconciliation',
    coupons: '/insights/coupons',
    cancellationQuality: '/insights/cancellation-quality',
    capacityDemand: '/insights/capacity-demand',
  },
  work: {
    dashboard: '/work/dashboard',
    departments: '/work/departments',
    projects: '/work/projects',
    items: '/work/items',
    item: (key: string) => `/work/items/${key}`,
    myWork: '/work/my-work',
    board: '/work/board',
    workflows: '/work/workflows',
  },
};
