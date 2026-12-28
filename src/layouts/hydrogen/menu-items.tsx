import { routes } from '@/config/routes';
import { REFERRAL_MENU_PERMISSIONS } from '@/app/shared/referrals/permissions';
import { DUMMY_ID } from '@/config/constants';
import {
  PiCirclesThreePlusFill,
  PiDeviceMobileDuotone,
  PiCircleFill,
  PiCirclesFourFill,
  PiShoppingCartDuotone,
  PiHeadsetDuotone,
  PiPackageDuotone,
  PiChartBarDuotone,
  PiFileImageDuotone,
  PiFileText,
  PiCurrencyDollarDuotone,
  PiSquaresFourDuotone,
  PiGridFourDuotone,
  PiFeatherDuotone,
  PiChartLineUpDuotone,
  // PiImageDuotone,
  PiMapPinLineDuotone,
  PiUserGearDuotone,
  PiBellSimpleRingingDuotone,
  PiUserDuotone,
  PiEnvelopeSimpleOpenDuotone,
  PiStepsDuotone,
  PiCreditCardDuotone,
  PiTagDuotone,
  PiStackDuotone,
  PiTableDuotone,
  PiBrowserDuotone,
  PiBoundingBoxDuotone,
  PiHourglassSimpleDuotone,
  PiUserCircleDuotone,
  PiShootingStarDuotone,
  PiRocketLaunchDuotone,
  PiFolderLockDuotone,
  PiBinocularsDuotone,
  PiHammerDuotone,
  PiNoteBlankDuotone,
  PiUserPlusDuotone,
  PiShieldCheckDuotone,
  PiLockKeyDuotone,
  PiChatCenteredDotsDuotone,
  PiMagicWandDuotone,
  PiCalendarPlusDuotone,
  PiListChecks,
  PiBuildingsFill,
  PiShoppingCartSimple,
  PiStorefront,
  PiRoadHorizon,
  PiSquareHalf,
  PiChartBar,
  PiCubeFocusThin,
  PiDeviceMobileBold,
  PiFinnTheHuman,
  PiCircleDashedBold,
  PiPhoneCall,
  PiUserCircle,
  PiMapPinDuotone,
  PiGearDuotone,
  PiGlobe,
  PiReceipt,
  PiTarget,
  PiWallet,
  PiMapTrifoldDuotone,
  PiMegaphoneDuotone,
  PiLifebuoyDuotone,
  PiChatTeardropTextDuotone,
  PiSealCheckDuotone,
} from 'react-icons/pi';
import {
  IoWarningOutline,
  IoNotificationsSharp,
  IoBusiness,
  IoPeopleOutline,
  IoHelpCircleOutline,
  IoStarOutline,
  IoInformationCircleOutline,
  IoChatboxEllipsesOutline,
  IoCardOutline,
  IoDownloadOutline,
  IoMedicalOutline,
  IoConstructOutline,
  IoHelpCircle,
} from 'react-icons/io5';
import { FaUserShield } from 'react-icons/fa6';
import { TbUserShield } from 'react-icons/tb';
import { RiUserStarLine } from 'react-icons/ri';
import { BsPinMapFill } from 'react-icons/bs';
import {
  PiFunnelBold,
  PiUsersThreeBold,
  PiScalesBold,
  PiTicketBold,
  PiWarningCircleBold,
  PiGaugeBold,
  PiShareNetworkDuotone,
  PiGearSixDuotone,
  PiShieldWarningDuotone,
  PiReceiptDuotone,
} from 'react-icons/pi';

// Insights screens stay in the codebase, but stay out of the production sidebar
// until explicitly enabled (NEXT_PUBLIC_ENABLE_INSIGHTS=true).
const ENABLE_INSIGHTS = process.env.NEXT_PUBLIC_ENABLE_INSIGHTS === 'true';

const insightsMenuItems = ENABLE_INSIGHTS
  ? [
      { name: 'Insights' },
      {
        name: 'Booking Funnel',
        href: routes.insights.funnel,
        icon: <PiFunnelBold />,
        permissions: 'insights',
      },
      {
        name: 'Channels & Cohorts',
        href: routes.insights.channelCohort,
        icon: <PiUsersThreeBold />,
        permissions: 'insights',
      },
      {
        name: 'Payments Reconciliation',
        href: routes.insights.reconciliation,
        icon: <PiScalesBold />,
        permissions: 'insights',
      },
      {
        name: 'Coupon ROI',
        href: routes.insights.coupons,
        icon: <PiTicketBold />,
        // Coupon ROI is money data: needs both permissions.
        permissions: 'insights+dashboard.total_revenue',
      },
      {
        name: 'Cancellations & Quality',
        href: routes.insights.cancellationQuality,
        icon: <PiWarningCircleBold />,
        permissions: 'insights',
      },
      {
        name: 'Capacity vs Demand',
        href: routes.insights.capacityDemand,
        icon: <PiGaugeBold />,
        permissions: 'insights',
      },
    ]
  : [];

// Note: do not add href in the label object, it is rendering as label
export const menuItemsHaydrogen = [
  { name: 'Home' },

  {
    name: 'Dashboard',
    href: '/',
    permissions: 'dashboard', // optional custom
    icon: <PiChartBar />,
  },
  {
    name: 'App Analytics',
    href: routes.appAnalytics.index,
    icon: <PiDeviceMobileBold />,
    permissions: 'app_analytics',
  },

  ...insightsMenuItems,

  { name: 'Home Management' },
  {
    name: 'Hero Section',
    nameAr: 'من نحن',
    href: '/attachments?section_id=12',
    icon: <IoStarOutline />,
    permissions: 'attachments',
  },
  {
    name: 'Our Services',
    nameAr: 'من نحن',
    href: '/attachments?section_id=1',
    icon: <IoConstructOutline />,
    permissions: 'attachments',
  },
  {
    name: 'About Home Healers',
    nameAr: 'من نحن',
    href: '/attachments?section_id=2',
    icon: <IoInformationCircleOutline />,
    permissions: 'attachments',
  },
  {
    name: 'Where is the pain?',
    nameAr: 'من نحن',
    href: '/attachments?section_id=3',
    icon: <IoMedicalOutline />,
    permissions: 'attachments',
  },
  {
    name: 'Download the app',
    nameAr: 'من نحن',
    href: '/attachments?section_id=4',
    icon: <IoDownloadOutline />,
    permissions: 'attachments',
  },
  {
    name: 'Request a medical card',
    nameAr: 'من نحن',
    href: '/attachments?section_id=5',
    icon: <IoCardOutline />,
    permissions: 'attachments',
  },
  {
    name: 'Do you have any questions? Contact us',
    nameAr: 'من نحن',
    href: '/attachments?section_id=6',
    icon: <IoChatboxEllipsesOutline />,
    permissions: 'attachments',
  },

  { name: 'About Management' },
  {
    name: 'About Home Healers',
    nameAr: 'من نحن',
    href: '/attachments?section_id=7',
    icon: <IoInformationCircleOutline />,
    permissions: 'attachments',
  },
  {
    name: 'Why Home Healers?',
    nameAr: 'من نحن',
    href: '/attachments?section_id=8',
    icon: <IoStarOutline />,
    permissions: 'attachments',
  },
  {
    name: 'Best Physical Therapists',
    nameAr: 'من نحن',
    href: '/attachments?section_id=9',
    icon: <IoPeopleOutline />,
    permissions: 'attachments',
  },

  { name: 'Social Management' },
  {
    name: 'Faqs',
    nameAr: 'من نحن',
    href: '/faqs',
    icon: <IoHelpCircle />,
    permissions: 'faqs',
  },
  {
    name: 'Frequently Asked Questions',
    nameAr: 'من نحن',
    href: '/attachments?section_id=10',
    icon: <IoHelpCircleOutline />,
    permissions: 'attachments',
  },
  {
    name: 'Blogs',
    nameAr: 'من نحن',
    href: '/blogs',
    icon: <IoBusiness />,
    permissions: 'blogs',
  },
  {
    name: 'Highlights (Stories)',
    nameAr: 'الستوريز المميزة',
    href: routes.highlights.index,
    icon: <PiCirclesThreePlusFill />,
    permissions: 'highlights',
  },
  {
    name: 'Onboarding Screens',
    nameAr: 'شاشات البداية',
    href: routes.onboardingScreens.index,
    icon: <PiDeviceMobileDuotone />,
    permissions: 'onboarding_screens',
  },

  { name: 'Partners Management' },
  {
    name: 'Our Partners',
    nameAr: 'من نحن',
    href: '/attachments?section_id=11',
    icon: <IoPeopleOutline />,
    permissions: 'attachments',
  },
  {
    name: 'Client Review',
    nameAr: 'من نحن',
    href: '/client-review',
    icon: <IoStarOutline />,
    permissions: 'clients',
  },

  // Journey order: Contact Center → Reservations → Patients → Doctors → Finance → KPIs → Master Data
  { name: 'Contact Center' },
  {
    name: 'Campaigns',
    href: routes.campaigns.index,
    icon: <PiMegaphoneDuotone />,
    permissions: 'campaigns',
  },
  {
    name: 'Inbound',
    href: '/customer-supports-operation-kanban',
    icon: <PiHeadsetDuotone />,
    permissions: 'customer_supports_inbound',
  },
  {
    name: 'Outbound',
    href: '/customer-supports-marketing-kanban',
    icon: <PiPhoneCall />,
    permissions: 'customer_supports_outbound',
  },
  // {
  //   name: 'SEO Leads',
  //   href: '/customer-supports-seo-kanban',
  //   icon: <PiGlobe />,
  //   permissions: 'customer_supports_seo',
  // },
  {
    name: 'Support Tickets',
    href: routes.supportTickets.index,
    icon: <PiLifebuoyDuotone />,
    permissions: 'support_tickets',
  },
  {
    name: 'WhatsApp Inbox',
    href: routes.whatsappInbox.index,
    icon: <PiChatCenteredDotsDuotone />,
    permissions: 'whatsapp.manage',
  },
  {
    name: 'Push Notifications',
    href: routes.notifications.index,
    icon: <IoNotificationsSharp />,
    permissions: 'notifications',
  },

  { name: 'Reservations Operations' },
  {
    name: 'Abandoned Reservations',
    href: routes.abandonedReservations.index,
    icon: <IoWarningOutline />,
    permissions: 'reservations',
  },
  {
    name: 'reservations',
    href: routes.reservations.index,
    icon: <PiGlobe />,
    permissions: 'reservations',
  },
  {
    name: 'B2B Sessions',
    href: routes.b2bSessions.index,
    icon: <PiSealCheckDuotone />,
    permissions: 'b2b.sessions.verify',
  },
  {
    name: 'Reservation Reviews',
    href: routes.reservationReviews.index,
    icon: <IoStarOutline />,
    permissions: 'reservations',
  },
  {
    name: 'Offers',
    href: routes.offers.index,
    icon: <PiTagDuotone />,
    permissions: 'packages',
  },
  {
    name: 'Offers Popups',
    href: routes.offersPopups.index,
    icon: <PiChatTeardropTextDuotone />,
    // Popups are saved inside site settings, so they share its permission.
    permissions: 'settings',
  },
  {
    name: 'Services',
    href: routes.services.index,
    icon: <PiRoadHorizon />,
    permissions: 'services',
  },
  {
    name: 'categories',
    href: routes.mainCategories.index,
    icon: <PiListChecks />,
    permissions: 'categories',
  },
  {
    name: 'Centers',
    href: routes.centers.index,
    icon: <PiBuildingsFill />,
    permissions: 'centers',
  },

  { name: 'Patients Management' },
  {
    name: 'Patients',
    href: routes.patients.index,
    icon: <PiCircleDashedBold />,
    permissions: 'patients',
  },

  { name: 'Doctors & Capacity' },
  {
    name: 'Doctors',
    href: routes.doctors.index,
    icon: <PiUserCircle />,
    permissions: 'doctors',
  },
  {
    name: 'Doctors Groups',
    href: routes.groups.index,
    icon: <PiStackDuotone />,
    permissions: 'doctors-groups',
  },
  {
    name: 'Doctor Targets',
    href: routes.doctorTargets.index,
    icon: <PiTarget />,
    permissions:
      'doctor_targets.edit,doctor_targets.create,doctor_targets.approve,doctor_targets.reports,dashboard.doctor_targets',
  },
  {
    name: 'Withdrawals',
    href: routes.withdrawals.index,
    icon: <PiWallet />,
    permissions: 'withdrawals.approve',
  },

  // Referral program. The label is hidden from users with no referral permission.
  { name: 'Referrals', permissions: REFERRAL_MENU_PERMISSIONS },
  {
    name: 'Referral Overview',
    href: routes.referrals.overview,
    icon: <PiChartLineUpDuotone />,
    permissions: 'referrals.view',
  },
  {
    name: 'Influencers',
    href: routes.referrals.influencers,
    icon: <PiUserCircleDuotone />,
    permissions: 'referrals.view,referrals.influencers',
  },
  {
    name: 'Influencer Statements',
    href: routes.referrals.payouts,
    icon: <PiReceiptDuotone />,
    permissions: 'referrals.payouts',
  },
  {
    name: 'Referrals List',
    href: routes.referrals.index,
    icon: <PiShareNetworkDuotone />,
    permissions: 'referrals.view',
  },
  {
    name: 'Referral Risk Review',
    href: routes.referrals.flags,
    icon: <PiShieldWarningDuotone />,
    permissions: 'referrals.view,referrals.review',
  },
  {
    name: 'Referral Settings',
    href: routes.referrals.settings,
    icon: <PiGearSixDuotone />,
    permissions: 'referrals.view,referrals.settings',
  },

  { name: 'Finance & Collections' },
  {
    name: 'Invoices',
    href: routes.invoices.index,
    icon: <PiReceipt />,
    permissions: 'invoices',
  },
  {
    name: 'B2B Invoices',
    href: routes.b2bInvoices.index,
    icon: <PiFileText />,
    permissions: 'b2b.invoices.issue',
  },
  {
    name: 'contracts',
    href: routes.contracts.index,
    icon: <PiFileText />,
    permissions: 'Contracts',
  },
  {
    name: 'coupons',
    href: routes.coupons.index,
    icon: <PiListChecks />,
    permissions: 'coupons',
  },

  { name: 'KPIs & Audit' },
  {
    name: 'KPIs',
    href: routes.kpis.index,
    icon: <PiChartLineUpDuotone />,
    permissions: 'user_reports,doctor_reports',
  },
  {
    name: 'Activity Logs',
    href: routes.activityLogs.index,
    icon: <PiHourglassSimpleDuotone />,
    permissions: 'activity-logs',
  },

  { name: 'User Mangement ' },
  {
    name: 'Permissions',
    href: routes.permissions.index,
    permissions: 'permissions',
    icon: <PiUserGearDuotone />,
  },
  {
    name: 'Roles',
    href: routes.roles.index,
    icon: <PiPackageDuotone />,
    permissions: 'roles',
  },
  {
    name: 'Users',
    href: routes.users.index,
    icon: <FaUserShield />,
    permissions: 'users',
  },
  {
    name: 'OTP Codes',
    href: routes.otpCodes.index,
    icon: <PiLockKeyDuotone />,
  },

  { name: 'master Mangement ' },
  {
    name: 'Countries',
    href: routes.countries.index,
    icon: <PiMapPinLineDuotone />,
    permissions: 'countries',
  },
  {
    name: 'Cities',
    href: routes.cities.index,
    icon: <PiBuildingsFill />,
    permissions: 'cities',
  },
  {
    name: 'Addresses',
    href: routes.addresses.index,
    icon: <PiMapPinDuotone />,
    permissions: 'addresses',
  },
  {
    name: 'States',
    href: routes.states.index,
    icon: <BsPinMapFill />,
    permissions: 'state',
  },
  {
    name: 'Geo Regions',
    href: routes.geoRegions.index,
    icon: <PiMapTrifoldDuotone />,
    permissions: 'geo_regions',
  },
  {
    name: 'Nationalities',
    href: routes.nationalities.index,
    icon: <PiHammerDuotone />,
    permissions: 'nationalities',
  },
  {
    name: 'Exercises',
    href: routes.exercises.index,
    icon: <PiStepsDuotone />,
    permissions: 'exercises',
  },
  {
    name: 'Exercise Programs',
    href: routes.exercisePrograms.index,
    icon: <PiFileText />,
    permissions: 'exercises',
  },

  // { name: 'Work Management' },
  // {
  //   name: 'WM Dashboard',
  //   href: routes.work.dashboard,
  //   icon: <PiChartBarDuotone />,
  // },
  // {
  //   name: 'Departments',
  //   href: routes.work.departments,
  //   icon: <PiBuildingsFill />,
  // },
  // {
  //   name: 'Projects',
  //   href: routes.work.projects,
  //   icon: <PiStackDuotone />,
  // },
  // {
  //   name: 'Work Items',
  //   href: routes.work.items,
  //   icon: <PiListChecks />,
  // },
  // {
  //   name: 'My Work',
  //   href: routes.work.myWork,
  //   icon: <PiUserDuotone />,
  // },
  // {
  //   name: 'Kanban Board',
  //   href: routes.work.board,
  //   icon: <PiGridFourDuotone />,
  // },
  // {
  //   name: 'Workflows',
  //   href: routes.work.workflows,
  //   icon: <PiStepsDuotone />,
  // },

  { name: 'Settings Mangement ' },
  {
    name: 'Settings',
    href: routes.settings.index,
    icon: <PiGearDuotone />,
    permissions: 'settings',
  },
  {
    name: 'Media Folders',
    href: routes.mediaFolders.index,
    icon: <PiFolderLockDuotone />,
    permissions: 'media_folders',
  },
  {
    name: 'Media Gallery',
    href: routes.mediaGallery.index,
    icon: <PiFileImageDuotone />,
    permissions: 'media_gallery',
  },
  {
    name: 'Landing Pages',
    href: routes.landingPages.index,
    icon: <PiBrowserDuotone />,
    permissions: 'landing_pages',
  },

  {
    name: 'Landing Page Generator',
    href: routes.landingBuilder.index,
    icon: <PiMagicWandDuotone />,
    permissions: 'settings',
  },
  {
    name: 'Looker Studio Report',
    href: '/looker-studio-report',
    icon: <PiChartBarDuotone />,
    permissions: 'looker_studio_report',
  },
  {
    name: 'Looker Studio Mobile App',
    href: '/looker-studio-mobile-app',
    icon: <PiChartBarDuotone />,
    permissions: 'looker_studio_report',
  },
  // { name: 'product Mangement ' },
  // {
  //   name: 'Products',
  //   href: routes.products.index,
  //   icon: <PiCubeFocusThin />,
  //   permissions: 'products',
  // },
  // {
  //   name: 'Brands',
  //   href: routes.brands.index,
  //   icon: <PiGridFourDuotone />,
  //   permissions: 'brands',
  // },
  // {
  //   name: 'Features',
  //   href: routes.features.index,
  //   icon: <PiFeatherDuotone />,
  //   permissions: 'features',
  // },
  // {
  //   name: 'Features Categories',
  //   href: routes.features_categories.index,
  //   icon: <PiSquaresFourDuotone />,
  //   permissions: 'features_categories',
  // },
];
