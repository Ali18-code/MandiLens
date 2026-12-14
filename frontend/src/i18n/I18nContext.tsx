import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type AppLanguage = 'en' | 'ur';

const dictionaries = {
  en: {
    brand: 'MandiLens',
    tagline: 'Know the Market. Maximize Your Profit.',
    subtitle: "Pakistan's Smart Agricultural Market Intelligence Platform",
    dayMode: 'Day',
    nightMode: 'Night',
    menu: 'Menu',
    close: 'Close',
    navHome: 'Home',
    navDashboard: 'Dashboard',
    navCompare: 'Compare Markets',
    navPrices: 'Market Prices',
    navTrends: 'Price Trends',
    navDirectory: 'Directory',
    navMarketplace: 'Marketplace',
    navHowItWorks: 'How It Works',
    navProfile: 'Profile',
    navLogin: 'Login',
    navSignOut: 'Sign Out',
    navNotifications: 'Notifications',
    markAllRead: 'Mark all read',
    noNotifications: 'No notifications yet.',

    // Home Page
    heroBadge: 'All-Pakistan Agricultural Market Intelligence',
    heroHeading: 'Know the Market. Maximize Your Profit.',
    heroDescription:
      'Compare real mandi prices across Pakistan, calculate itemized net earnings after transport and selling costs, track daily/weekly price trends, and connect directly with buyers.',
    ctaCompare: 'Compare Markets & Profit',
    ctaPrices: 'Browse Market Prices',
    ctaTrends: 'Day / Week Trends',
    ctaMarketplace: 'Open Marketplace',
    stageLiveBadge: '3D Live Intelligence',
    stageProvinces: 'Pakistan Mandis • 4 Provinces',
    stageVisualizer: 'Net Proceeds Visualizer',
    stageMaund: '40 kg Maund',
    stageMandis: 'Mandis',
    stageCrops: 'Crops',
    stageRealData: 'Real Data',
    pillar1Title: '1. Verified All-Pakistan Prices',
    pillar1Desc:
      'Synced daily from the official UN WFP / HDX Pakistan open dataset across Punjab, Sindh, KP, and Balochistan, plus verified Market Reporter & AMIS CSV bulletins.',
    pillar2Title: '2. Smart Net-Profit Ranking',
    pillar2Desc:
      'Normalizes kg, 40 kg maund, 50 kg bag, and tonne units and subtracts transport, commission, loading, and packaging costs to rank true estimated earnings.',
    pillar3Title: '3. Direct Farmer–Buyer Offers',
    pillar3Desc:
      'Farmers publish produce lots and receive structured offers with counter-offer history and atomic quantity reservation — zero overselling.',
    sysStatusTitle: 'System Connection Status',
    sysStatusDesc: 'Live check across React, NestJS API, and MySQL 8.0.',
    sysRecheck: 'Re-check',
    sysChecking: 'Checking API and MySQL 8.0 connectivity...',
    sysApiStatus: 'API Status',
    sysDatabase: 'Database',
    sysCheckedAt: 'Checked At',
    sysConnected: 'Connected',
    sysDisconnected: 'Disconnected',

    // Login & Registration
    authSignIn: 'Sign In',
    authCreateAccount: 'Create Account',
    authEmailOrPhone: 'Email or Phone',
    authPassword: 'Password',
    authPasswordMin: 'Password (min. 8 characters)',
    authSigningIn: 'Signing in...',
    authCreatingAccount: 'Creating account...',
    authRegisterAs: 'I am registering as',
    roleFarmer: 'Farmer',
    roleBuyer: 'Buyer',
    roleReporter: 'Market Reporter',
    roleAdmin: 'Administrator',
    authAdminAssignedNote:
      'Market reporter and administrator accounts are assigned by an admin.',
    authFullName: 'Full Name',
    authEmail: 'Email',
    authPhone: 'Phone',
    authDistrict: 'District / City',
    authFarmName: 'Farm Name (Optional)',
    authBusinessName: 'Business Name',
    authBusinessType: 'Business Type',
    authPasswordHintEmpty: 'Use at least 8 characters.',
    authPasswordHintGood: 'characters — looks good.',
    valIdRequired: 'Email or phone number is required.',
    valEmailInvalid: 'Enter a valid email address (e.g. farmer@example.com).',
    valIdInvalid:
      'Enter a valid email address or 10–15 digit phone number (e.g. 03001234567).',
    valPasswordRequired: 'Password is required.',
    valPasswordMin: 'Password must be at least 8 characters.',
    valPasswordMax: 'Password must be 72 characters or fewer.',
    valNameRequired: 'Full name is required.',
    valNameMin: 'Full name must be at least 2 characters.',
    valContactRequired: 'Provide at least an email address or a phone number.',
    valPhoneInvalid:
      'Enter a valid 10–15 digit phone number (e.g. 03001234567).',

    // Market Prices Page
    pricesTitle: 'Market Prices',
    pricesSubtitle:
      'Compare dated mandi price observations with full provenance: unit, grade, observation timestamp, source, freshness, and verification status.',
    pricesNotice:
      'Prices are synced from the official open UN WFP / HDX Pakistan Food Prices dataset (Lahore, Multan, Karachi, Peshawar, Quetta) and updated with verified Market Reporter / AMIS CSV entries.',
    pricesNoticeLabel: 'Real Data & Provenance:',
    exportCsv: 'Export CSV',
    allCrops: 'All Crops',
    allMandis: 'All Mandis',
    allPublicStatuses: 'All Public Statuses',
    gradePlaceholder: 'Grade (e.g. A, Super)',
    statusVerified: 'Verified',
    statusPending: 'Pending',
    statusFlagged: 'Flagged',
    statusRejected: 'Rejected',
    latestOnlyLabel:
      'Show latest observation per crop, mandi & grade (uncheck for full history)',
    resetFilters: 'Reset filters',
    loadingPrices: 'Loading market price observations...',
    noPricesFound: 'No price observations match your selected filters.',
    normalizedLabel: 'Normalized',
    gradeLabel: 'Grade',
    observedLabel: 'Observed',
    sourceLabel: 'Source',
    enteredByLabel: 'Entered by',
    reviewNoteLabel: 'Review note',
    viewHistory: 'View verified price history →',
    historyTitle: 'Verified Price History',
    historySubtitle:
      'Chronological verified observations with original sale unit and normalized PKR/kg.',
    loadingHistory: 'Loading history...',
    noHistoryFound: 'No verified historical records yet for',
    colObservedDate: 'Observed Date',
    colMandi: 'Mandi',
    colPriceUnit: 'Price & Unit',

    // Compare Markets & Profit Calculator
    compareBadge: 'Smart Selling Decision Engine',
    compareTitle: 'Compare Mandis & Estimate Net Proceeds',
    compareSubtitle:
      'A higher headline mandi price does not always mean higher profit. Compare markets across Pakistan or run a single-market net-profit calculation with itemized costs.',
    tabCompareMandis: 'Compare Mandis',
    tabProfitCalculator: 'Profit Calculator',
    singleCalcTitle: 'Single-Market Profit Calculator',
    singleCalcSubtitle:
      'Plug in any quoted mandi price (e.g. from a phone call or local agent) to compute reproducible itemized selling costs and net proceeds.',
    singleCalcEmpty:
      'Enter quantity, price per unit, and selling costs to see an itemized net-proceeds breakdown.',
    labelPricePerUnit: 'Price per Unit (PKR)',
    labelTransportPkr: 'Transport (PKR)',
    labelDistanceKm: 'Distance (km)',
    labelRatePerKm: 'Rate (PKR/km)',
    stepCropOrigin: '1. Crop & Origin Details',
    stepSellingCosts: '2. Selling Cost Assumptions',
    stepSellingCostsHint: 'Edit any assumption below and recalculate anytime.',
    labelCrop: 'Crop',
    labelQuantity: 'Quantity',
    labelSaleUnit: 'Sale Unit',
    labelMaundConvention: 'Maund Convention (kg per maund)',
    maundHint: 'Default is 40 kg/maund; adjust for local practice.',
    labelOrigin: 'Origin City / District',
    labelGradeOptional: 'Grade (Optional)',
    shortlistTitle: 'Candidate Mandis Shortlist',
    shortlistAll: 'All Active Markets',
    shortlistSelected: 'selected',
    clearSelection: 'Clear selection (compare all)',
    labelCommission: 'Commission (%)',
    labelTransportRate: 'Transport (PKR / km)',
    labelLoading: 'Loading (PKR)',
    labelPackaging: 'Packaging (PKR)',
    labelOther: 'Other (PKR)',
    labelMaxAge: 'Max Price Age (days)',
    labelIncludeUnverified: 'Include unverified',
    btnCompare: 'Compare Markets & Rank Options',
    btnCalculating: 'Calculating Net Proceeds...',
    btnCalculateSingle: 'Calculate Net Proceeds',
    btnSaveComparison: 'Save Comparison',
    savedComparisonsTitle: 'Saved Comparisons',
    btnLoad: 'Load',
    compareReadyTitle: "Ready to compare Pakistan's markets",
    compareReadyDesc:
      'Choose your crop, quantity, unit, origin, and optional mandi shortlist, then click Compare Markets & Rank Options.',
    chartCompareTitle:
      'Market Comparison Chart — Net Proceeds vs Selling Costs (PKR)',
    rankLabel: 'Rank',
    suitabilityLabel: 'Suitability',
    estNetProceeds: 'Estimated Net Proceeds',
    grossSaleValue: 'Gross Sale Value',
    totalSellingCosts: 'Total Selling Costs',
    labelTransport: 'Transport',
    labelUnknown: 'Unknown',
    customTransportFor: 'Custom transport for',
    btnRecalculate: 'Recalculate',
    importantDisclaimer: 'Important Disclaimer:',
    excludedMarketsTitle: 'Excluded Markets',

    // Trends Page
    trendsTitle: 'Price Trends & Time Windows',
    trendsSubtitle:
      'Inspect verified Pakistani market prices for a Particular Day, a Particular Week (7-day window), or a Custom Date Range.',
    unitMaundBtn: 'PKR / Maund (40 kg)',
    unitKgBtn: 'PKR / kg',
    trendDayTab: 'Particular Day',
    trendWeekTab: 'Particular Week (7 Days)',
    trendRangeTab: 'Multi-Month & Custom Range',
    loadingTrends: 'Loading verified price observations...',
    noTrendsYet: 'No verified price observations recorded yet for',
    daySnapshotTitle: 'Particular Day Snapshot',
    daySnapshotDesc: 'Pick any date to compare city prices on that exact day',
    selectDate: 'Select Date:',
    recordedDates: 'Recorded dates:',
    noDayObs: 'No verified observations recorded on',
    weekViewTitle: 'Particular Week View',
    weekWindowLabel: '7-day window:',
    weekStarting: 'Week Starting:',
    weeksWithData: 'Weeks with data:',
    weekOf: 'Week of',
    noWeekObs: 'No verified observations recorded during',
    rangeDesc:
      'Compare shorter windows (30 days, 3 months, 6 months), a custom date range, or the full year.',
    preset30d: '30 Days',
    preset90d: '3 Months',
    preset180d: '6 Months',
    preset1y: '1 Year',
    presetCustom: 'Custom Range',
    fromLabel: 'From:',
    toLabel: 'To:',
    noRangeObs: 'No verified observations found in this date range.',
    lowestLabel: 'Lowest',
    averageLabel: 'Average',
    highestLabel: 'Highest',
    observationsShown: 'Observations Shown',
    datedTableTitle: 'Dated Observations Table',
    recordsLabel: 'records',
    colMarketCity: 'Market / City',
    colOriginalQuote: 'Original Quote',

    // Directory / Catalog
    dirTitle: 'Crop & Mandi Directory',
    dirSubtitle:
      'Browse supported crops, standardized sale-unit conversions, and registered agricultural markets across Pakistan.',
    dirCoverageNotice:
      'Includes major agricultural markets across Punjab, Sindh, Khyber Pakhtunkhwa, Balochistan, and Islamabad, paired with standardized kg/maund/bag/tonne conversions.',
    dirCoverageLabel: 'Nationwide Coverage:',
    dirCropsTab: 'Crops',
    dirMandisTab: 'Mandis',
    dirListView: 'List View',
    dirMapView: 'Pakistan Map View',
    searchCropsPlaceholder: 'Search crops (English or Urdu)...',
    searchMandisPlaceholder: 'Search mandis by name, city, or district...',
    allCategories: 'All Categories',
    allDistricts: 'All Districts',
    supportedUnits: 'Supported Sale Units',
    loadingDirectory: 'Loading directory...',
    noCropsMatch: 'No crops match your filters.',
    noMandisMatch: 'No mandis match your filters.',
    mapPlotCaption:
      'Interactive Pakistan Mandi Geo-Plot (click any pin for details; List View always available)',
    selectedMarketBadge: 'Selected Market',
    activeBadge: 'Active',
    districtLabel: 'District',
    coordinatesLabel: 'Coordinates:',
    viewMarketPricesBtn: 'View Market Prices',
    openInOsm: 'Open in OSM ↗',

    // Marketplace
    mktTitle: 'Farmer-to-Buyer Marketplace',
    mktSubtitle:
      'Browse available produce listings from Pakistani farmers and submit structured offers directly. Payments and settlement remain outside the platform.',
    mktPostListing: '+ Post a Crop Listing',
    mktSignInBuyerFarmer: 'Sign in as Buyer / Farmer',
    mktLocationPlaceholder: 'Location / City (e.g. Faisalabad)',
    mktMinQtyPlaceholder: 'Min available qty',
    mktMaxPricePlaceholder: 'Max expected PKR',
    mktSaveSearch: 'Save Current Search',
    mktLoadingListings: 'Loading published listings...',
    mktNoListings: 'No published crop listings match your filters yet.',
    mktSubmitOffer: 'Submit Buyer Offer',
    mktSubmitting: 'Submitting...',
    mktSubmitBtn: 'Submit Offer',
    mktCancel: 'Cancel',
    mktFullDetails: 'Full Details →',
    mktViewDetails: 'View Details',
    mktBackToMkt: '← Back to Marketplace',
    mktAvailable: 'available',
    mktViews: 'views',
    mktExpected: 'expected',
    mktTotalLot: 'Total Lot',
    mktSeller: 'Seller',
    mktContact: 'Contact',
    mktAvailableFrom: 'Available From',
    mktSignInBuyerOffer: 'Sign in as a Buyer to submit an offer →',
    mktBuyerOnlyNote: 'Buyer accounts can submit offers on published listings.',
    mktOfferValidDays: 'Valid (days)',
    mktOfferNotePlaceholder:
      'Optional note (pickup schedule, transport terms...)',
    mktExpectedPrice: 'Expected Price',
    mktAvailableQty: 'Available Quantity',
    mktTotalReserved: 'Total Lot / Reserved',
    mktAvailabilityDate: 'Availability Date',
    mktImmediate: 'Immediate',
    mktListingNotes: 'Listing Notes & Quality Details',
    mktSellerDetails: 'Seller Details',
    mktVerification: 'Verification',
    mktContactPhone: 'Contact Phone',
    mktPhonePrivate: 'Private (shared upon negotiation)',
    mktOfferDesc:
      'Negotiate price and quantity directly with the farmer. Payments and transport settlement happen offline outside MandiLens.',
    mktTotalOfferValue: 'Total Offer Value',

    // How It Works
    hiwBadge: 'Transparent Decision Logic',
    hiwTitle: 'How MandiLens Works',
    hiwSubtitle:
      'MandiLens uses a transparent, deterministic calculation engine so farmers can compare markets by estimated net proceeds after selling costs — never by headline price alone.',
    hiwSec1Title: '1. Net Proceeds Formula',
    hiwFormulaGross:
      'Gross sale value = Sale quantity × Normalized price per unit',
    hiwFormulaCosts:
      'Total selling costs = Transport + Commission + Loading/Unloading + Packaging + Other costs',
    hiwFormulaNet:
      'Estimated net proceeds = Gross sale value − Total selling costs',
    hiwExampleTitle: 'Worked Example (Illustrative Values Only)',
    hiwExampleDesc:
      'Selling 100 maunds of wheat: Market A quotes PKR 3,000/maund with PKR 18,000 total selling costs; Market B quotes PKR 2,900/maund with PKR 7,000 total selling costs.',
    hiwSec2Title: '2. Unit Normalization & Integrity Rules',
    hiwRule1:
      'Incompatible units (e.g. PKR/kg vs PKR/maund) are always normalized to a common base weight (kg) before comparing.',
    hiwRule2:
      'The default Pakistani maund convention is 40 kg and can be customized per calculation.',
    hiwRule3:
      'Unknown transport costs are never silently treated as zero — they are flagged so you can enter your actual transport quote.',
    hiwRule4: 'Rejected price records are always excluded from rankings.',
    hiwSec3Title: '3. Data Sources & Limitations',
    hiwSource1:
      'UN WFP / HDX Pakistan Dataset: Official open market prices across Lahore, Multan, Karachi, Peshawar, and Quetta (synced automatically every 24 hours).',
    hiwSource2:
      'Market Reporters & Admin Bulletins: Dated local mandi observations reviewed with an audit trail.',
    hiwSource3:
      'Estimates only: Prices and transport charges can change before sale; MandiLens supports — rather than replaces — your local judgment and negotiation.',

    // Profile
    profileTitle: 'My Profile',
    profileRoleLabel: 'Role',
    profileLangLabel: 'Preferred Language',
    profileFarmerDetails: 'Farmer Details',
    profileBuyerDetails: 'Buyer Details',
    profileAddress: 'Area / Address',
    profileFarmerPhoneOpt:
      'Allow verified buyers to see my phone number on public listings',
    profileBuyerPhoneOpt:
      'Show my phone number to farmers when submitting offers',
    profileSave: 'Save Changes',
    profileSaving: 'Saving...',
    profileSaved: 'Profile updated successfully.',

    // Dashboards
    dashWorkspace: 'workspace',
    dashFarmerTitle: 'Farmer Dashboard',
    dashFarmerSubtitle:
      'Compare mandi net proceeds, calculate selling costs, manage your crop listings, and respond to buyer offers.',
    dashBuyerTitle: 'Buyer Dashboard',
    dashBuyerSubtitle:
      'Discover published farmer produce listings, submit structured offers, and track farmer responses.',
    dashReporterTitle: 'Market Reporter Dashboard',
    dashReporterSubtitle:
      'Submit dated mandi price observations with crop, grade, unit, and source for administrator review.',
    dashAdminTitle: 'Administrator Dashboard',
    dashAdminSubtitle:
      'Manage users, account statuses, verification, crops, sale units, mandis, and market price verification.',
    dashMyListings: 'My Listings',
    dashListingViews: 'Listing Views',
    dashOffersReceived: 'Offers Received',
    dashAcceptedTotal: 'Accepted Offers Total',
    dashSubmitObsTitle: 'Submit Price Observation',
    dashMySubmissions: 'My Submitted Observations',
    btnEditProfile: 'Edit Profile',

    // Price Alerts, Weather Advisory, Share/PDF & Trends Change
    alertsTitle: 'Smart Price Target Alerts',
    alertsSubtitle:
      'Set a target PKR price for any crop and mandi. MandiLens automatically sends you a notification when verified rates cross your target.',
    alertsSignInPrompt: 'Sign in to create target price alerts and get automatic notifications.',
    alertsConditionAbove: 'Rises above or equals',
    alertsConditionBelow: 'Drops below or equals',
    alertsAnyMandi: 'Any Mandi in Pakistan',
    alertsTargetPlaceholder: 'Target PKR',
    alertsCreateBtn: 'Create Alert',
    alertsCreating: 'Saving...',
    alertsEmpty: 'No price alerts saved yet.',
    alertsActive: 'Active',
    alertsPaused: 'Paused',
    alertsPause: 'Pause',
    alertsResume: 'Resume',
    alertsDelete: 'Delete',
    alertsTriggeredBadge: 'Target matched!',
    alertsCreatedMatched:
      'Alert saved — current verified market rates ALREADY match your target (notification sent!).',
    alertsCreatedSaved:
      'Price alert saved! You will be notified automatically when verified rates cross your target.',
    weatherTitle: 'Live Weather & Transport Advisory',
    weatherLoading: 'Checking live Pakistan weather forecast...',
    weatherHumidity: 'Humidity',
    weatherWind: 'Wind',
    weatherRainChance: 'Rain',
    weatherOriginTag: 'Origin',
    weatherTargetTag: 'Top Mandi',
    shareWhatsApp: 'Share on WhatsApp',
    printPdfSheet: 'Print / Save PDF',
    whatsappOfferBtn: 'WhatsApp Handoff',
    trendsChangeTitle: 'City-by-City Price Change',
    trendsChangeSubtitle:
      'Percentage movement between the earliest and latest verified observation in this selected window.',
    trendsOverallChange: 'Period Change',

    // Industry-Level Home, Ticker, Command Palette & Footer
    quickSearchPlaceholder: 'Search pages, crops, or Pakistani mandis...',
    quickSearchBtn: 'Search',
    quickSearchHint: 'Press Esc to close',
    quickSearchPages: 'Pages & Tools',
    quickSearchCrops: 'Crops',
    quickSearchMandis: 'Pakistani Mandis',
    quickSearchEmpty: 'No matching pages, crops, or mandis found.',
    tickerLiveLabel: 'VERIFIED RATES',
    homeLiveRatesTitle: 'Latest Verified All-Pakistan Mandi Rates',
    homeLiveRatesSubtitle:
      'Real dated observations synced from UN WFP / HDX & verified reporters, normalized to 40 kg maund.',
    homeViewAllPrices: 'View All Rates →',
    homeCompareBtn: 'Compare Profit',
    homeRolesTitle: 'Built for Every Role in Pakistan’s Agri Value Chain',
    homeRolesSubtitle:
      'Dedicated, permission-protected workspaces for farmers, wholesale buyers, field reporters, and market admins.',
    homeRoleFarmerDesc:
      'Compare net profit after transport, track daily/weekly trends, set PKR price alerts, and sell produce directly.',
    homeRoleBuyerDesc:
      'Discover graded farmer lots nationwide, save filter searches, negotiate structured offers, and coordinate pickup.',
    homeRoleReporterDesc:
      'Submit dated mandi prices with unit & source provenance; automatic outlier flags protect data integrity.',
    homeRoleAdminDesc:
      'Verify observations with audit trails, trigger UN WFP sync, import AMIS CSV bulletins, and manage catalogs.',
    homeSeasonTitle: 'Pakistan Crop Season Calendar (Rabi & Kharif)',
    homeSeasonSubtitle:
      'Reference sowing and harvest windows across Pakistan to plan mandi timing alongside price trends.',
    homeSeasonRabi: 'Rabi Season',
    homeSeasonKharif: 'Kharif Season',
    footerPlatformTitle: 'Platform',
    footerToolsTitle: 'Intelligence Tools',
    footerTrustTitle: 'Data & Transparency',
    footerApiDocs: 'OpenAPI 3.0 Docs',
    footerDataNote:
      'Prices combine official UN WFP / HDX open Pakistan datasets with verified reporter entries. Estimates only.',
  },

  ur: {
    brand: 'منڈی لینز',
    tagline: 'مارکیٹ جانیں، اپنا منافع بڑھائیں۔',
    subtitle: 'پاکستان کا سمارٹ زرعی مارکیٹ انٹیلی جنس پلیٹ فارم',
    dayMode: 'دن',
    nightMode: 'رات',
    menu: 'مینو',
    close: 'بند کریں',
    navHome: 'ہوم',
    navDashboard: 'ڈیش بورڈ',
    navCompare: 'منڈیوں کا موازنہ',
    navPrices: 'مارکیٹ ریٹس',
    navTrends: 'قیمتوں کا رجحان',
    navDirectory: 'فہرست',
    navMarketplace: 'مارکیٹ پلیس',
    navHowItWorks: 'طریقہ کار',
    navProfile: 'پروفائل',
    navLogin: 'لاگ ان',
    navSignOut: 'لاگ آؤٹ',
    navNotifications: 'اطلاعات',
    markAllRead: 'سب پڑھا ہوا نشان زد کریں',
    noNotifications: 'ابھی کوئی اطلاع نہیں ہے۔',

    // Home Page
    heroBadge: 'آل پاکستان زرعی مارکیٹ انٹیلی جنس',
    heroHeading: 'مارکیٹ جانیں، اپنا منافع بڑھائیں۔',
    heroDescription:
      'پاکستان بھر کی منڈیوں کی حقیقی قیمتوں کا موازنہ کریں، کرایہ اور کمیشن نکال کر خالص آمدنی کا حساب لگائیں، روزانہ اور ہفتہ وار قیمتوں کا رجحان دیکھیں اور خریداروں سے براہ راست رابطہ کریں۔',
    ctaCompare: 'منافع کیلکولیٹر کھولیں',
    ctaPrices: 'مارکیٹ ریٹس دیکھیں',
    ctaTrends: 'روزانہ / ہفتہ وار رجحان',
    ctaMarketplace: 'مارکیٹ پلیس کھولیں',
    stageLiveBadge: 'تھری ڈی مارکیٹ انٹیلی جنس',
    stageProvinces: 'پاکستان کی منڈیاں • 4 صوبے',
    stageVisualizer: 'خالص منافع کا موازنہ',
    stageMaund: '40 کلو من',
    stageMandis: 'منڈیاں',
    stageCrops: 'فصلیں',
    stageRealData: 'حقیقی ڈیٹا',
    pillar1Title: '1. پاکستان بھر کی مصدقہ قیمتیں',
    pillar1Desc:
      'اقوام متحدہ (UN WFP / HDX) کے سرکاری اوپن ڈیٹا سے پنجاب، سندھ، خیبر پختونخوا اور بلوچستان کی حقیقی قیمتیں روزانہ اپڈیٹ ہوتی ہیں، ساتھ ہی مارکیٹ رپورٹرز اور CSV بلٹن کی سہولت بھی موجود ہے۔',
    pillar2Title: '2. خالص منافع کی درست درجہ بندی',
    pillar2Desc:
      'کلو، 40 کلو من، 50 کلو بوری اور ٹن کو ایک معیار پر لا کر کرایہ، کمیشن، لوڈنگ اور پیکنگ کے اخراجات منہا کرتا ہے تاکہ اصل خالص آمدنی سامنے آئے۔',
    pillar3Title: '3. کسان اور خریدار کا براہ راست رابطہ',
    pillar3Desc:
      'کسان اپنی فصل کی فہرست لگاتے ہیں اور خریدار واضح پیشکشیں بھیجتے ہیں — مقدار کی محفوظ بکنگ کے ساتھ تاکہ کوئی اوور سیلنگ نہ ہو۔',
    sysStatusTitle: 'سسٹم کنکشن کی صورتحال',
    sysStatusDesc: 'ری ایکٹ، نیسٹ جے ایس API اور MySQL 8.0 کا براہ راست چیک۔',
    sysRecheck: 'دوبارہ چیک کریں',
    sysChecking: 'API اور MySQL 8.0 کنکشن چیک ہو رہا ہے...',
    sysApiStatus: 'API کی حیثیت',
    sysDatabase: 'ڈیٹا بیس',
    sysCheckedAt: 'آخری چیک',
    sysConnected: 'منسلک ہے',
    sysDisconnected: 'منقطع ہے',

    // Login & Registration
    authSignIn: 'سائن ان',
    authCreateAccount: 'نیا اکاؤنٹ بنائیں',
    authEmailOrPhone: 'ای میل یا فون نمبر',
    authPassword: 'پاس ورڈ',
    authPasswordMin: 'پاس ورڈ (کم از کم 8 حروف)',
    authSigningIn: 'سائن ان ہو رہا ہے...',
    authCreatingAccount: 'اکاؤنٹ بن رہا ہے...',
    authRegisterAs: 'میں بطور رجسٹر ہو رہا ہوں',
    roleFarmer: 'کسان',
    roleBuyer: 'خریدار',
    roleReporter: 'مارکیٹ رپورٹر',
    roleAdmin: 'ایڈمنسٹریٹر',
    authAdminAssignedNote:
      'مارکیٹ رپورٹر اور ایڈمنسٹریٹر اکاؤنٹس صرف ایڈمن کی طرف سے تفویض کیے جاتے ہیں۔',
    authFullName: 'پورا نام',
    authEmail: 'ای میل',
    authPhone: 'فون نمبر',
    authDistrict: 'ضلع / شہر',
    authFarmName: 'فارم کا نام (اختیاری)',
    authBusinessName: 'کاروبار کا نام',
    authBusinessType: 'کاروبار کی قسم',
    authPasswordHintEmpty: 'کم از کم 8 حروف استعمال کریں۔',
    authPasswordHintGood: 'حروف — درست ہے۔',
    valIdRequired: 'ای میل یا فون نمبر درج کرنا ضروری ہے۔',
    valEmailInvalid: 'درست ای میل ایڈریس درج کریں (مثلاً farmer@example.com)۔',
    valIdInvalid:
      'درست ای میل ایڈریس یا 10 سے 15 ہندسوں کا فون نمبر درج کریں (مثلاً 03001234567)۔',
    valPasswordRequired: 'پاس ورڈ درج کرنا ضروری ہے۔',
    valPasswordMin: 'پاس ورڈ کم از کم 8 حروف کا ہونا چاہیے۔',
    valPasswordMax: 'پاس ورڈ 72 حروف سے کم ہونا چاہیے۔',
    valNameRequired: 'پورا نام درج کرنا ضروری ہے۔',
    valNameMin: 'نام کم از کم 2 حروف کا ہونا چاہیے۔',
    valContactRequired: 'کم از کم ای میل یا فون نمبر درج کرنا ضروری ہے۔',
    valPhoneInvalid:
      'درست 10 سے 15 ہندسوں کا فون نمبر درج کریں (مثلاً 03001234567)۔',

    // Market Prices Page
    pricesTitle: 'مارکیٹ ریٹس',
    pricesSubtitle:
      'منڈیوں کی تاریخ وار قیمتوں کا مکمل تفصیل کے ساتھ موازنہ کریں: وزن کی اکائی، گریڈ، تاریخ، ذریعہ اور تصدیق کی حیثیت۔',
    pricesNotice:
      'قیمتیں اقوام متحدہ (UN WFP / HDX) کے سرکاری اوپن ڈیٹا (لاہور، ملتان، کراچی، پشاور، کوئٹہ) اور مصدقہ مارکیٹ رپورٹر / AMIS CSV ریکارڈز سے حاصل کی جاتی ہیں۔',
    pricesNoticeLabel: 'حقیقی ڈیٹا اور ذریعہ:',
    exportCsv: 'CSV ڈاؤن لوڈ کریں',
    allCrops: 'تمام فصلیں',
    allMandis: 'تمام منڈیاں',
    allPublicStatuses: 'تمام حیثیتیں',
    gradePlaceholder: 'گریڈ (مثلاً A، سپر)',
    statusVerified: 'تصدیق شدہ',
    statusPending: 'زیر جائزہ',
    statusFlagged: 'نشاندہی شدہ',
    statusRejected: 'مسترد شدہ',
    latestOnlyLabel:
      'ہر فصل، منڈی اور گریڈ کا صرف تازہ ترین ریٹ دکھائیں (مکمل تاریخ کے لیے نشان ہٹائیں)',
    resetFilters: 'فلٹرز صاف کریں',
    loadingPrices: 'مارکیٹ ریٹس لوڈ ہو رہے ہیں...',
    noPricesFound: 'آپ کے منتخب کردہ فلٹرز کے مطابق کوئی قیمت نہیں ملی۔',
    normalizedLabel: 'فی کلو ریٹ',
    gradeLabel: 'گریڈ',
    observedLabel: 'تاریخ',
    sourceLabel: 'ذریعہ',
    enteredByLabel: 'اندراج کنندہ',
    reviewNoteLabel: 'جائزہ نوٹ',
    viewHistory: '← مصدقہ قیمتوں کی تاریخ دیکھیں',
    historyTitle: 'مصدقہ قیمتوں کی تاریخ',
    historySubtitle:
      'اصل فروخت کی اکائی اور فی کلو قیمت کے ساتھ تاریخ وار مصدقہ ریکارڈز۔',
    loadingHistory: 'تاریخ لوڈ ہو رہی ہے...',
    noHistoryFound: 'ابھی تک کوئی مصدقہ تاریخی ریکارڈ موجود نہیں:',
    colObservedDate: 'تاریخ',
    colMandi: 'منڈی',
    colPriceUnit: 'قیمت اور اکائی',

    // Compare Markets & Profit Calculator
    compareBadge: 'سمارٹ فروخت فیصلہ ساز انجن',
    compareTitle: 'منڈیوں کا موازنہ اور خالص آمدنی کا حساب',
    compareSubtitle:
      'زیادہ منڈی ریٹ کا مطلب ہمیشہ زیادہ منافع نہیں ہوتا۔ پاکستان بھر کی منڈیوں کا موازنہ کریں یا کرایہ اور کمیشن نکال کر خالص منافع معلوم کریں۔',
    tabCompareMandis: 'منڈیوں کا موازنہ',
    tabProfitCalculator: 'منافع کیلکولیٹر',
    singleCalcTitle: 'سنگل منڈی منافع کیلکولیٹر',
    singleCalcSubtitle:
      'کسی بھی منڈی کا ریٹ درج کریں اور کرایہ، کمیشن اور دیگر اخراجات نکال کر خالص آمدنی کا تفصیلی حساب حاصل کریں۔',
    singleCalcEmpty:
      'خالص آمدنی کی تفصیل دیکھنے کے لیے مقدار، فی اکائی قیمت اور اخراجات درج کریں۔',
    labelPricePerUnit: 'قیمت فی اکائی (روپے)',
    labelTransportPkr: 'کرایہ (روپے)',
    labelDistanceKm: 'فاصلہ (کلومیٹر)',
    labelRatePerKm: 'ریٹ (روپے/کلومیٹر)',
    stepCropOrigin: '1. فصل اور مقام کی تفصیل',
    stepSellingCosts: '2. فروخت کے اخراجات کا تخمینہ',
    stepSellingCostsHint: 'نیچے دیے گئے اخراجات تبدیل کر کے دوبارہ حساب لگائیں۔',
    labelCrop: 'فصل',
    labelQuantity: 'مقدار',
    labelSaleUnit: 'فروخت کی اکائی',
    labelMaundConvention: 'من کا وزن (کلوگرام فی من)',
    maundHint: 'پاکستان میں معیاری من 40 کلوگرام ہے؛ مقامی رواج کے مطابق تبدیل کریں۔',
    labelOrigin: 'شہر / ضلع (روانگی)',
    labelGradeOptional: 'گریڈ (اختیاری)',
    shortlistTitle: 'پسندیدہ منڈیوں کا انتخاب',
    shortlistAll: 'تمام فعال منڈیاں',
    shortlistSelected: 'منتخب شدہ',
    clearSelection: 'انتخاب صاف کریں (تمام منڈیاں)',
    labelCommission: 'کمیشن (%)',
    labelTransportRate: 'کرایہ (روپے فی کلومیٹر)',
    labelLoading: 'لوڈنگ (روپے)',
    labelPackaging: 'پیکنگ (روپے)',
    labelOther: 'دیگر اخراجات (روپے)',
    labelMaxAge: 'زیادہ سے زیادہ ریکارڈ عمر (دن)',
    labelIncludeUnverified: 'غیر تصدیق شدہ بھی شامل کریں',
    btnCompare: 'منڈیوں کا موازنہ اور درجہ بندی کریں',
    btnCalculating: 'خالص منافع کا حساب ہو رہا ہے...',
    btnCalculateSingle: 'خالص آمدنی معلوم کریں',
    btnSaveComparison: 'موازنہ محفوظ کریں',
    savedComparisonsTitle: 'محفوظ شدہ موازنے',
    btnLoad: 'لوڈ کریں',
    compareReadyTitle: 'پاکستان کی منڈیوں کا موازنہ کرنے کے لیے تیار',
    compareReadyDesc:
      'اپنی فصل، مقدار، اکائی اور شہر منتخب کریں اور "منڈیوں کا موازنہ اور درجہ بندی کریں" پر کلک کریں۔',
    chartCompareTitle:
      'منڈی موازنہ چارٹ — خالص آمدنی بمقابلہ فروخت کے اخراجات (روپے)',
    rankLabel: 'درجہ',
    suitabilityLabel: 'موزونیت',
    estNetProceeds: 'متوقع خالص آمدنی',
    grossSaleValue: 'کل فروخت کی مالیت',
    totalSellingCosts: 'کل فروخت کے اخراجات',
    labelTransport: 'کرایہ / ٹرانسپورٹ',
    labelUnknown: 'نامعلوم',
    customTransportFor: 'اپنا کرایہ درج کریں برائے',
    btnRecalculate: 'دوبارہ حساب لگائیں',
    importantDisclaimer: 'اہم وضاحت:',
    excludedMarketsTitle: 'شامل نہ ہونے والی منڈیاں',

    // Trends Page
    trendsTitle: 'قیمتوں کا رجحان اور وقت کے حصے',
    trendsSubtitle:
      'پاکستان کی مصدقہ منڈی قیمتوں کو مخصوص دن، مخصوص ہفتہ (7 دن) یا اپنی پسند کی تاریخ کے مطابق دیکھیں۔',
    unitMaundBtn: 'روپے / من (40 کلو)',
    unitKgBtn: 'روپے / کلو',
    trendDayTab: 'مخصوص دن',
    trendWeekTab: 'مخصوص ہفتہ (7 دن)',
    trendRangeTab: 'کئی ماہ اور مخصوص تاریخ',
    loadingTrends: 'مصدقہ قیمتوں کا ریکارڈ لوڈ ہو رہا ہے...',
    noTrendsYet: 'ابھی تک کوئی مصدقہ ریکارڈ موجود نہیں:',
    daySnapshotTitle: 'مخصوص دن کا جائزہ',
    daySnapshotDesc: 'اس مخصوص دن مختلف شہروں کی قیمتوں کا موازنہ کریں',
    selectDate: 'تاریخ منتخب کریں:',
    recordedDates: 'دستیاب تاریخیں:',
    noDayObs: 'اس تاریخ کا کوئی مصدقہ ریکارڈ موجود نہیں:',
    weekViewTitle: 'مخصوص ہفتے کا جائزہ',
    weekWindowLabel: '7 دن کا دورانیہ:',
    weekStarting: 'ہفتہ شروع از:',
    weeksWithData: 'دستیاب ہفتے:',
    weekOf: 'ہفتہ از',
    noWeekObs: 'اس ہفتے میں کوئی مصدقہ ریکارڈ موجود نہیں:',
    rangeDesc:
      'مختصر دورانیہ (30 دن، 3 ماہ، 6 ماہ)، اپنی پسند کی تاریخ یا پورا سال دیکھیں۔',
    preset30d: '30 دن',
    preset90d: '3 ماہ',
    preset180d: '6 ماہ',
    preset1y: '1 سال',
    presetCustom: 'مخصوص تاریخ',
    fromLabel: 'از تاریخ:',
    toLabel: 'تا تاریخ:',
    noRangeObs: 'اس دورانیے میں کوئی مصدقہ قیمت نہیں ملی۔',
    lowestLabel: 'کم از کم',
    averageLabel: 'اوسط',
    highestLabel: 'زیادہ سے زیادہ',
    observationsShown: 'کل ریکارڈز',
    datedTableTitle: 'تاریخ وار قیمتوں کی فہرست',
    recordsLabel: 'ریکارڈز',
    colMarketCity: 'منڈی / شہر',
    colOriginalQuote: 'اصل ریٹ',

    // Directory / Catalog
    dirTitle: 'فصلوں اور منڈیوں کی فہرست',
    dirSubtitle:
      'پاکستان بھر کی رجسٹرڈ زرعی منڈیاں، فصلیں اور معیاری وزن کی اکائیاں دیکھیں۔',
    dirCoverageNotice:
      'پنجاب، سندھ، خیبر پختونخوا، بلوچستان اور اسلام آباد کی بڑی زرعی منڈیاں اور کلو/من/بوری/ٹن کے معیاری پیمانے شامل ہیں۔',
    dirCoverageLabel: 'ملک گیر کوریج:',
    dirCropsTab: 'فصلیں',
    dirMandisTab: 'منڈیاں',
    dirListView: 'فہرست دیکھیں',
    dirMapView: 'پاکستان نقشہ دیکھیں',
    searchCropsPlaceholder: 'فصل تلاش کریں (اردو یا انگریزی)...',
    searchMandisPlaceholder: 'منڈی، شہر یا ضلع تلاش کریں...',
    allCategories: 'تمام اقسام',
    allDistricts: 'تمام اضلاع',
    supportedUnits: 'فروخت کی اکائیاں',
    loadingDirectory: 'فہرست لوڈ ہو رہی ہے...',
    noCropsMatch: 'آپ کی تلاش کے مطابق کوئی فصل نہیں ملی۔',
    noMandisMatch: 'آپ کی تلاش کے مطابق کوئی منڈی نہیں ملی۔',
    mapPlotCaption:
      'پاکستان کی منڈیوں کا انٹرایکٹو نقشہ (تفصیل کے لیے کسی بھی شہر پر کلک کریں)',
    selectedMarketBadge: 'منتخب منڈی',
    activeBadge: 'فعال',
    districtLabel: 'ضلع',
    coordinatesLabel: 'جغرافیائی نقاط:',
    viewMarketPricesBtn: 'مارکیٹ ریٹس دیکھیں',
    openInOsm: 'نقشے پر کھولیں ↗',

    // Marketplace
    mktTitle: 'کسان تا خریدار مارکیٹ پلیس',
    mktSubtitle:
      'پاکستانی کسانوں کی دستیاب فصلوں کی فہرست دیکھیں اور براہ راست پیشکش بھیجیں۔ ادائیگی پلیٹ فارم سے باہر طے ہوتی ہے۔',
    mktPostListing: '+ نئی فصل لگائیں',
    mktSignInBuyerFarmer: 'بطور کسان / خریدار لاگ ان کریں',
    mktLocationPlaceholder: 'مقام / شہر (مثلاً فیصل آباد)',
    mktMinQtyPlaceholder: 'کم از کم دستیاب مقدار',
    mktMaxPricePlaceholder: 'زیادہ سے زیادہ قیمت (روپے)',
    mktSaveSearch: 'تلاش محفوظ کریں',
    mktLoadingListings: 'فصلوں کی فہرست لوڈ ہو رہی ہے...',
    mktNoListings: 'آپ کے فلٹرز کے مطابق ابھی کوئی فصل دستیاب نہیں ہے۔',
    mktSubmitOffer: 'خریدار کی پیشکش بھیجیں',
    mktSubmitting: 'پیشکش بھیجی جا رہی ہے...',
    mktSubmitBtn: 'پیشکش بھیجیں',
    mktCancel: 'منسوخ کریں',
    mktFullDetails: '← مکمل تفصیل',
    mktViewDetails: 'تفصیل دیکھیں',
    mktBackToMkt: 'مارکیٹ پلیس پر واپس جائیں →',
    mktAvailable: 'دستیاب',
    mktViews: 'مرتبہ دیکھا گیا',
    mktExpected: 'متوقع ریٹ',
    mktTotalLot: 'کل مقدار',
    mktSeller: 'فروخت کنندہ',
    mktContact: 'رابطہ',
    mktAvailableFrom: 'دستیابی کی تاریخ',
    mktSignInBuyerOffer: '← پیشکش بھیجنے کے لیے بطور خریدار لاگ ان کریں',
    mktBuyerOnlyNote: 'صرف خریدار اکاؤنٹس فصلوں پر پیشکش بھیج سکتے ہیں۔',
    mktOfferValidDays: 'مدت (دن)',
    mktOfferNotePlaceholder: 'اختیاری نوٹ (ٹرانسپورٹ، ادائیگی یا وقت کی تفصیل...)',
    mktExpectedPrice: 'متوقع قیمت',
    mktAvailableQty: 'دستیاب مقدار',
    mktTotalReserved: 'کل / بک شدہ مقدار',
    mktAvailabilityDate: 'دستیابی کی تاریخ',
    mktImmediate: 'فوری دستیاب',
    mktListingNotes: 'فصل کی تفصیل اور معیار',
    mktSellerDetails: 'فروخت کنندہ کی تفصیل',
    mktVerification: 'تصدیق',
    mktContactPhone: 'فون نمبر',
    mktPhonePrivate: 'خفیہ (گفتگو کے بعد ظاہر ہوگا)',
    mktOfferDesc:
      'کسان کے ساتھ قیمت اور مقدار پر براہ راست بات کریں۔ ادائیگی اور ترسیل پلیٹ فارم سے باہر طے ہوگی۔',
    mktTotalOfferValue: 'کل پیشکش کی مالیت',

    // How It Works
    hiwBadge: 'شفاف حساب کتاب کا نظام',
    hiwTitle: 'منڈی لینز کیسے کام کرتا ہے',
    hiwSubtitle:
      'منڈی لینز شفاف اور درست فارمولے کے ذریعے کسانوں کو کرایہ اور اخراجات نکال کر متوقع خالص آمدنی کی بنیاد پر منڈیوں کا موازنہ کرنے میں مدد دیتا ہے۔',
    hiwSec1Title: '1. خالص آمدنی کا فارمولا',
    hiwFormulaGross: 'کل فروخت کی مالیت = مقدار × فی اکائی معیاری قیمت',
    hiwFormulaCosts:
      'کل فروخت کے اخراجات = کرایہ + کمیشن + لوڈنگ/ان لوڈنگ + پیکنگ + دیگر اخراجات',
    hiwFormulaNet: 'متوقع خالص آمدنی = کل فروخت کی مالیت − کل فروخت کے اخراجات',
    hiwExampleTitle: 'عملی مثال (صرف وضاحت کے لیے)',
    hiwExampleDesc:
      '100 من گندم کی فروخت: منڈی A میں ریٹ 3,000 روپے/من اور اخراجات 18,000 روپے ہیں؛ جبکہ قریبی منڈی B میں ریٹ 2,900 روپے/من اور اخراجات 7,000 روپے ہیں۔',
    hiwSec2Title: '2. اکائیوں کا معیار اور شفافیت کے اصول',
    hiwRule1:
      'مختلف اکائیوں (مثلاً روپے فی کلو بمقابلہ روپے فی من) کو موازنے سے پہلے کلوگرام کے مشترکہ پیمانے پر لایا جاتا ہے۔',
    hiwRule2:
      'پاکستان میں معیاری من 40 کلوگرام رکھا گیا ہے جسے ضرورت کے مطابق تبدیل کیا جا سکتا ہے۔',
    hiwRule3:
      'اگر کسی راستے کا کرایہ معلوم نہ ہو تو اسے صفر نہیں سمجھا جاتا بلکہ واضح تنبیہ دکھائی جاتی ہے۔',
    hiwRule4: 'مسترد شدہ قیمتوں کو کبھی درجہ بندی میں شامل نہیں کیا جاتا۔',
    hiwSec3Title: '3. ڈیٹا کے ذرائع اور حدود',
    hiwSource1:
      'UN WFP / HDX پاکستان ڈیٹا سیٹ: لاہور، ملتان، کراچی، پشاور اور کوئٹہ کی سرکاری اوپن مارکیٹ قیمتیں (ہر 24 گھنٹے بعد خودکار اپڈیٹ)۔',
    hiwSource2:
      'مارکیٹ رپورٹرز اور ایڈمن بلٹن: مقامی منڈیوں کی تاریخ وار قیمتیں جن کی تصدیق اور آڈٹ ریکارڈ محفوظ رہتا ہے۔',
    hiwSource3:
      'صرف تخمینہ: فروخت سے پہلے قیمتیں اور کرایہ بدل سکتے ہیں؛ منڈی لینز آپ کے مقامی فیصلے میں معاونت کے لیے ہے۔',

    // Profile
    profileTitle: 'میری پروفائل',
    profileRoleLabel: 'کردار',
    profileLangLabel: 'پسندیدہ زبان',
    profileFarmerDetails: 'کسان کی تفصیلات',
    profileBuyerDetails: 'خریدار کی تفصیلات',
    profileAddress: 'علاقہ / پتہ',
    profileFarmerPhoneOpt:
      'تصدیق شدہ خریداروں کو میری فصلوں پر میرا فون نمبر دیکھنے کی اجازت دیں',
    profileBuyerPhoneOpt:
      'پیشکش بھیجتے وقت کسانوں کو میرا فون نمبر دکھائیں',
    profileSave: 'تبدیلیاں محفوظ کریں',
    profileSaving: 'محفوظ ہو رہا ہے...',
    profileSaved: 'پروفائل کامیابی سے اپڈیٹ ہو گئی۔',

    // Dashboards
    dashWorkspace: 'ورک اسپیس',
    dashFarmerTitle: 'کسان ڈیش بورڈ',
    dashFarmerSubtitle:
      'منڈیوں کی خالص آمدنی کا موازنہ کریں، اخراجات کا حساب لگائیں، اپنی فصلیں لگائیں اور خریداروں کی پیشکشوں کا جواب دیں۔',
    dashBuyerTitle: 'خریدار ڈیش بورڈ',
    dashBuyerSubtitle:
      'کسانوں کی دستیاب فصلیں دیکھیں، واضح پیشکشیں بھیجیں اور ان کی صورتحال پر نظر رکھیں۔',
    dashReporterTitle: 'مارکیٹ رپورٹر ڈیش بورڈ',
    dashReporterSubtitle:
      'فصل، گریڈ، اکائی اور ذریعے کے ساتھ منڈی کی تازہ قیمتیں ایڈمن کی تصدیق کے لیے جمع کروائیں۔',
    dashAdminTitle: 'ایڈمنسٹریٹر ڈیش بورڈ',
    dashAdminSubtitle:
      'صارفین، تصدیق، فصلوں، اکائیوں، منڈیوں اور مارکیٹ قیمتوں کی نگرانی اور تصدیق کریں۔',
    dashMyListings: 'میری فصلیں',
    dashListingViews: 'مرتبہ دیکھا گیا',
    dashOffersReceived: 'موصولہ پیشکشیں',
    dashAcceptedTotal: 'منظور شدہ پیشکشوں کی کل مالیت',
    dashSubmitObsTitle: 'مارکیٹ ریٹ جمع کروائیں',
    dashMySubmissions: 'میرے جمع کردہ ریٹس',
    btnEditProfile: 'پروفائل ترمیم کریں',

    // Price Alerts, Weather Advisory, Share/PDF & Trends Change
    alertsTitle: 'سمارٹ قیمت الرٹس',
    alertsSubtitle:
      'کسی بھی فصل اور منڈی کے لیے اپنی ہدف قیمت (روپے) مقرر کریں۔ مصدقہ ریٹ آپ کے ہدف تک پہنچنے پر منڈی لینز خودکار اطلاع بھیجے گا۔',
    alertsSignInPrompt: 'قیمت الرٹس بنانے اور خودکار اطلاعات حاصل کرنے کے لیے لاگ ان کریں۔',
    alertsConditionAbove: 'اس سے زیادہ یا برابر ہو',
    alertsConditionBelow: 'اس سے کم یا برابر ہو',
    alertsAnyMandi: 'پاکستان کی کوئی بھی منڈی',
    alertsTargetPlaceholder: 'ہدف قیمت (روپے)',
    alertsCreateBtn: 'الرٹ بنائیں',
    alertsCreating: 'محفوظ ہو رہا ہے...',
    alertsEmpty: 'ابھی کوئی قیمت الرٹ محفوظ نہیں ہے۔',
    alertsActive: 'فعال',
    alertsPaused: 'موقوف',
    alertsPause: 'روکیں',
    alertsResume: 'چلائیں',
    alertsDelete: 'حذف کریں',
    alertsTriggeredBadge: 'ہدف پورا ہو گیا!',
    alertsCreatedMatched:
      'الرٹ محفوظ ہو گیا — موجودہ مصدقہ منڈی ریٹ پہلے ہی آپ کے ہدف کے مطابق ہے (اطلاع بھیج دی گئی ہے)!',
    alertsCreatedSaved:
      'قیمت الرٹ محفوظ ہو گیا! مصدقہ ریٹ آپ کے ہدف تک پہنچنے پر خودکار اطلاع ملے گی۔',
    weatherTitle: 'موسم اور ترسیل کی تازہ ہدایت',
    weatherLoading: 'پاکستان کا تازہ موسم لوڈ ہو رہا ہے...',
    weatherHumidity: 'نمی',
    weatherWind: 'ہوا',
    weatherRainChance: 'بارش',
    weatherOriginTag: 'روانگی شہر',
    weatherTargetTag: 'بہترین منڈی',
    shareWhatsApp: 'واٹس ایپ پر شیئر کریں',
    printPdfSheet: 'پرنٹ / PDF محفوظ کریں',
    whatsappOfferBtn: 'واٹس ایپ رابطہ',
    trendsChangeTitle: 'شہر وار قیمت میں تبدیلی (%)',
    trendsChangeSubtitle:
      'منتخب دورانیے میں پہلی اور تازہ ترین مصدقہ قیمت کے درمیان فیصد تبدیلی۔',
    trendsOverallChange: 'مجموعی تبدیلی',

    // Industry-Level Home, Ticker, Command Palette & Footer
    quickSearchPlaceholder: 'صفحات، فصلیں یا پاکستان کی منڈیاں تلاش کریں...',
    quickSearchBtn: 'تلاش',
    quickSearchHint: 'بند کرنے کے لیے Esc دبائیں',
    quickSearchPages: 'صفحات اور ٹولز',
    quickSearchCrops: 'فصلیں',
    quickSearchMandis: 'پاکستانی منڈیاں',
    quickSearchEmpty: 'کوئی متعلقہ صفحہ، فصل یا منڈی نہیں ملی۔',
    tickerLiveLabel: 'مصدقہ ریٹس',
    homeLiveRatesTitle: 'پاکستان بھر کی تازہ ترین مصدقہ منڈی قیمتیں',
    homeLiveRatesSubtitle:
      'UN WFP / HDX اور مصدقہ رپورٹرز سے حاصل کردہ حقیقی تاریخ وار قیمتیں (40 کلو من کے معیار پر)۔',
    homeViewAllPrices: '← تمام ریٹس دیکھیں',
    homeCompareBtn: 'منافع موازنہ',
    homeRolesTitle: 'پاکستان کی زرعی منڈی کے ہر کردار کے لیے مکمل نظام',
    homeRolesSubtitle:
      'کسانوں، خریداروں، مارکیٹ رپورٹرز اور ایڈمن کے لیے علیحدہ اور محفوظ ڈیش بورڈز۔',
    homeRoleFarmerDesc:
      'کرایہ اور اخراجات نکال کر خالص آمدنی کا موازنہ کریں، روزانہ رجحان دیکھیں، قیمت الرٹ لگائیں اور فصل فروخت کریں۔',
    homeRoleBuyerDesc:
      'ملک بھر کے کسانوں کی دستیاب فصلیں تلاش کریں، واضح پیشکشیں بھیجیں اور واٹس ایپ پر ترسیل طے کریں۔',
    homeRoleReporterDesc:
      'مکمل ذریعے اور تاریخ کے ساتھ مقامی منڈیوں کے تازہ ریٹس جمع کروائیں — خودکار جانچ کے ساتھ۔',
    homeRoleAdminDesc:
      'قیمتوں کی تصدیق، آڈٹ لاگز، UN WFP سنک، AMIS CSV امپورٹ اور فہرست کا مکمل انتظام کریں۔',
    homeSeasonTitle: 'پاکستان کا زرعی موسمی کیلنڈر (ربیع اور خریف)',
    homeSeasonSubtitle:
      'قیمتوں کے رجحان کے ساتھ بوائی اور کٹائی کے اوقات دیکھ کر فروخت کا بہترین وقت طے کریں۔',
    homeSeasonRabi: 'موسمِ ربیع',
    homeSeasonKharif: 'موسمِ خریف',
    footerPlatformTitle: 'پلیٹ فارم',
    footerToolsTitle: 'مارکیٹ ٹولز',
    footerTrustTitle: 'ڈیٹا اور شفافیت',
    footerApiDocs: 'OpenAPI 3.0 دستاویزات',
    footerDataNote:
      'قیمتیں UN WFP / HDX پاکستان اوپن ڈیٹا اور مصدقہ رپورٹرز پر مبنی ہیں۔ تمام حسابات صرف رہنمائی کے لیے ہیں۔',
  },
} as const;

export type TranslationKey = keyof typeof dictionaries.en;

interface I18nContextValue {
  lang: AppLanguage;
  isRtl: boolean;
  setLang: (next: AppLanguage) => void;
  toggleLang: () => void;
  t: (key: TranslationKey) => string;
}

const LANG_STORAGE_KEY = 'mandilens_language';

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<AppLanguage>(() => {
    const stored = localStorage.getItem(LANG_STORAGE_KEY);
    return stored === 'ur' ? 'ur' : 'en';
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  }, [lang]);

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'en' ? 'ur' : 'en'));
  }, []);

  const t = useCallback(
    (key: TranslationKey) => dictionaries[lang][key],
    [lang],
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      isRtl: lang === 'ur',
      setLang,
      toggleLang,
      t,
    }),
    [lang, setLang, toggleLang, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used inside I18nProvider');
  }
  return ctx;
}
