const marketLocaleGroups = [
  {
    key: "en",
    ariaLabel: "English regions",
    locales: [
      { locale: "en", countryCode: "us", country: "United States", label: "EN", languageTag: "en-US", currency: "USD" },
      { locale: "en-gb", countryCode: "gb", country: "United Kingdom", label: "EN-GB", languageTag: "en-GB", currency: "GBP" },
      { locale: "en-au", countryCode: "au", country: "Australia", label: "EN-AU", languageTag: "en-AU", currency: "AUD" },
      { locale: "en-sg", countryCode: "sg", country: "Singapore", label: "EN-SG", languageTag: "en-SG", currency: "SGD" },
      { locale: "en-ca", countryCode: "ca", country: "Canada", label: "EN-CA", languageTag: "en-CA", currency: "CAD" },
      { locale: "en-nz", countryCode: "nz", country: "New Zealand", label: "EN-NZ", languageTag: "en-NZ", currency: "NZD" },
      { locale: "en-ie", countryCode: "ie", country: "Ireland", label: "EN-IE", languageTag: "en-IE", currency: "EUR" },
      { locale: "en-za", countryCode: "za", country: "South Africa", label: "EN-ZA", languageTag: "en-ZA", currency: "ZAR" },
      { locale: "en-my", countryCode: "my", country: "Malaysia", label: "EN-MY", languageTag: "en-MY", currency: "MYR" },
      { locale: "en-in", countryCode: "in", country: "India", label: "EN-IN", languageTag: "en-IN", currency: "INR" },
      { locale: "en-ph", countryCode: "ph", country: "Philippines", label: "EN-PH", languageTag: "en-PH", currency: "PHP" },
      { locale: "en-ng", countryCode: "ng", country: "Nigeria", label: "EN-NG", languageTag: "en-NG", currency: "NGN" },
      { locale: "en-pk", countryCode: "pk", country: "Pakistan", label: "EN-PK", languageTag: "en-PK", currency: "PKR" },
      { locale: "en-pg", countryCode: "pg", country: "Papua New Guinea", label: "EN-PG", languageTag: "en-PG", currency: "PGK" },
    ],
  },
  {
    key: "zh",
    ariaLabel: "Chinese regions",
    locales: [
      { locale: "zh", countryCode: "cn", country: "Mainland China", label: "ZH", languageTag: "zh-CN", currency: "CNY" },
      { locale: "zh-tw", countryCode: "tw", country: "Taiwan", label: "ZH-TW", languageTag: "zh-TW", currency: "TWD" },
      { locale: "zh-hk", countryCode: "hk", country: "Hong Kong", label: "ZH-HK", languageTag: "zh-HK", currency: "HKD" },
      { locale: "zh-mo", countryCode: "mo", country: "Macau", label: "ZH-MO", languageTag: "zh-MO", currency: "MOP" },
      { locale: "zh-sg", countryCode: "sg", country: "Singapore", label: "ZH-SG", languageTag: "zh-SG", currency: "SGD" },
    ],
  },
  {
    key: "ar",
    ariaLabel: "Arabic regions",
    locales: [
      { locale: "ar", countryCode: "ae", country: "United Arab Emirates", label: "AR", languageTag: "ar-AE", currency: "AED" },
      { locale: "ar-sa", countryCode: "sa", country: "Saudi Arabia", label: "AR-SA", languageTag: "ar-SA", currency: "SAR" },
      { locale: "ar-kw", countryCode: "kw", country: "Kuwait", label: "AR-KW", languageTag: "ar-KW", currency: "KWD" },
      { locale: "ar-qa", countryCode: "qa", country: "Qatar", label: "AR-QA", languageTag: "ar-QA", currency: "QAR" },
      { locale: "ar-bh", countryCode: "bh", country: "Bahrain", label: "AR-BH", languageTag: "ar-BH", currency: "BHD" },
      { locale: "ar-om", countryCode: "om", country: "Oman", label: "AR-OM", languageTag: "ar-OM", currency: "OMR" },
      { locale: "ar-eg", countryCode: "eg", country: "Egypt", label: "AR-EG", languageTag: "ar-EG", currency: "EGP" },
      { locale: "ar-ma", countryCode: "ma", country: "Morocco", label: "AR-MA", languageTag: "ar-MA", currency: "MAD" },
    ],
  },
  {
    key: "de",
    ariaLabel: "German regions",
    locales: [
      { locale: "de", countryCode: "de", country: "Germany", label: "DE", languageTag: "de-DE", currency: "EUR" },
      { locale: "de-at", countryCode: "at", country: "Austria", label: "DE-AT", languageTag: "de-AT", currency: "EUR" },
      { locale: "de-ch", countryCode: "ch", country: "Switzerland", label: "DE-CH", languageTag: "de-CH", currency: "CHF" },
      { locale: "de-lu", countryCode: "lu", country: "Luxembourg", label: "DE-LU", languageTag: "de-LU", currency: "EUR" },
      { locale: "de-li", countryCode: "li", country: "Liechtenstein", label: "DE-LI", languageTag: "de-LI", currency: "CHF" },
      { locale: "de-be", countryCode: "be", country: "Belgium", label: "DE-BE", languageTag: "de-BE", currency: "EUR" },
    ],
  },
  {
    key: "fr",
    ariaLabel: "French regions",
    locales: [
      { locale: "fr", countryCode: "fr", country: "France", label: "FR", languageTag: "fr-FR", currency: "EUR" },
      { locale: "fr-be", countryCode: "be", country: "Belgium", label: "FR-BE", languageTag: "fr-BE", currency: "EUR" },
      { locale: "fr-ch", countryCode: "ch", country: "Switzerland", label: "FR-CH", languageTag: "fr-CH", currency: "CHF" },
      { locale: "fr-lu", countryCode: "lu", country: "Luxembourg", label: "FR-LU", languageTag: "fr-LU", currency: "EUR" },
      { locale: "fr-mc", countryCode: "mc", country: "Monaco", label: "FR-MC", languageTag: "fr-MC", currency: "EUR" },
      { locale: "fr-ca", countryCode: "ca", country: "Canada", label: "FR-CA", languageTag: "fr-CA", currency: "CAD" },
    ],
  },
  {
    key: "es",
    ariaLabel: "Spanish regions",
    locales: [
      { locale: "es", countryCode: "es", country: "Spain", label: "ES", languageTag: "es-ES", currency: "EUR" },
      { locale: "es-mx", countryCode: "mx", country: "Mexico", label: "ES-MX", languageTag: "es-MX", currency: "MXN" },
      { locale: "es-ar", countryCode: "ar", country: "Argentina", label: "ES-AR", languageTag: "es-AR", currency: "ARS" },
      { locale: "es-bo", countryCode: "bo", country: "Bolivia", label: "ES-BO", languageTag: "es-BO", currency: "BOB" },
      { locale: "es-cl", countryCode: "cl", country: "Chile", label: "ES-CL", languageTag: "es-CL", currency: "CLP" },
      { locale: "es-co", countryCode: "co", country: "Colombia", label: "ES-CO", languageTag: "es-CO", currency: "COP" },
      { locale: "es-cr", countryCode: "cr", country: "Costa Rica", label: "ES-CR", languageTag: "es-CR", currency: "CRC" },
      { locale: "es-do", countryCode: "do", country: "Dominican Republic", label: "ES-DO", languageTag: "es-DO", currency: "DOP" },
      { locale: "es-ec", countryCode: "ec", country: "Ecuador", label: "ES-EC", languageTag: "es-EC", currency: "USD" },
      { locale: "es-sv", countryCode: "sv", country: "El Salvador", label: "ES-SV", languageTag: "es-SV", currency: "USD" },
      { locale: "es-gq", countryCode: "gq", country: "Equatorial Guinea", label: "ES-GQ", languageTag: "es-GQ", currency: "XAF" },
      { locale: "es-gt", countryCode: "gt", country: "Guatemala", label: "ES-GT", languageTag: "es-GT", currency: "GTQ" },
      { locale: "es-hn", countryCode: "hn", country: "Honduras", label: "ES-HN", languageTag: "es-HN", currency: "HNL" },
      { locale: "es-ni", countryCode: "ni", country: "Nicaragua", label: "ES-NI", languageTag: "es-NI", currency: "NIO" },
      { locale: "es-pa", countryCode: "pa", country: "Panama", label: "ES-PA", languageTag: "es-PA", currency: "PAB" },
      { locale: "es-py", countryCode: "py", country: "Paraguay", label: "ES-PY", languageTag: "es-PY", currency: "PYG" },
      { locale: "es-pe", countryCode: "pe", country: "Peru", label: "ES-PE", languageTag: "es-PE", currency: "PEN" },
      { locale: "es-uy", countryCode: "uy", country: "Uruguay", label: "ES-UY", languageTag: "es-UY", currency: "UYU" },
      { locale: "es-ve", countryCode: "ve", country: "Venezuela", label: "ES-VE", languageTag: "es-VE", currency: "VES" },
    ],
  },
  {
    key: "pt",
    ariaLabel: "Portuguese regions",
    locales: [
      { locale: "pt", countryCode: "pt", country: "Portugal", label: "PT", languageTag: "pt-PT", currency: "EUR" },
      { locale: "pt-br", countryCode: "br", country: "Brazil", label: "PT-BR", languageTag: "pt-BR", currency: "BRL" },
      { locale: "pt-ao", countryCode: "ao", country: "Angola", label: "PT-AO", languageTag: "pt-AO", currency: "AOA" },
      { locale: "pt-cv", countryCode: "cv", country: "Cape Verde", label: "PT-CV", languageTag: "pt-CV", currency: "CVE" },
      { locale: "pt-gw", countryCode: "gw", country: "Guinea-Bissau", label: "PT-GW", languageTag: "pt-GW", currency: "XOF" },
      { locale: "pt-gq", countryCode: "gq", country: "Equatorial Guinea", label: "PT-GQ", languageTag: "pt-GQ", currency: "XAF" },
      { locale: "pt-mz", countryCode: "mz", country: "Mozambique", label: "PT-MZ", languageTag: "pt-MZ", currency: "MZN" },
      { locale: "pt-st", countryCode: "st", country: "Sao Tome and Principe", label: "PT-ST", languageTag: "pt-ST", currency: "STN" },
      { locale: "pt-tl", countryCode: "tl", country: "Timor-Leste", label: "PT-TL", languageTag: "pt-TL", currency: "USD" },
    ],
  },
];

export const standaloneLanguageOptions = [
  { locale: "ja", countryCode: "jp", country: "Japan", label: "JA", languageTag: "ja-JP", currency: "JPY" },
  { locale: "ko", countryCode: "kr", country: "South Korea", label: "KO", languageTag: "ko-KR", currency: "KRW" },
];

export const languageRegionGroups = marketLocaleGroups;
export const regionalEnglishLocales = marketLocaleGroups[0].locales
  .slice(1)
  .map(({ locale }) => locale);
export const otherLanguageLocales = [
  ...marketLocaleGroups
    .filter(({ key }) => key !== "en")
    .flatMap((group) => group.locales.map(({ locale }) => locale)),
  ...standaloneLanguageOptions.map(({ locale }) => locale),
];
export const regionalRouteLocales = [
  ...marketLocaleGroups.flatMap((group) =>
    group.locales.map(({ locale }) => locale)
  ),
  ...standaloneLanguageOptions.map(({ locale }) => locale),
];
export const siteLocales = ["id", ...regionalRouteLocales];
export const localeLanguageTags = Object.fromEntries(
  [
    { locale: "id", languageTag: "id-ID" },
    ...marketLocaleGroups.flatMap((group) => group.locales),
    ...standaloneLanguageOptions,
  ].map(({ locale, languageTag }) => [locale, languageTag])
);
export const localeCurrencies = Object.fromEntries(
  [
    { locale: "id", currency: "IDR" },
    ...marketLocaleGroups.flatMap((group) => group.locales),
    ...standaloneLanguageOptions,
  ].map(({ locale, currency }) => [locale, currency])
);

export function getCurrencyFractionDigits(currency) {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
    }).resolvedOptions().maximumFractionDigits;
  } catch {
    return 2;
  }
}
