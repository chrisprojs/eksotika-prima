'use client'
import React, { useEffect, useRef, useState } from "react";
import "./page.css";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { ShoppingCart } from "lucide-react";
import {
  getLocaleFromPathname,
  getHtmlLanguage,
  getLocalizedPath,
  getPathWithoutLocale,
  getTranslations,
  regionalEnglishLocales,
} from "@/lib/i18n";
import { useCurrency } from "@/components/currencyProvider/CurrencyProvider";
import { CART_UPDATED_EVENT, readCart } from "@/lib/cart";

const localeOptions = {
  id: { flag: "/asset/flags/id.svg", label: "ID", alt: "Bendera Indonesia" },
};

const englishRegionOptions = [
  { locale: "en", countryCode: "us", country: "United States", label: "EN" },
  { locale: "en-gb", countryCode: "gb", country: "United Kingdom", label: "EN-GB" },
  { locale: "en-au", countryCode: "au", country: "Australia", label: "EN-AU" },
  { locale: "en-sg", countryCode: "sg", country: "Singapore", label: "EN-SG" },
  { locale: "en-ca", countryCode: "ca", country: "Canada", label: "EN-CA" },
  { locale: "en-nz", countryCode: "nz", country: "New Zealand", label: "EN-NZ" },
  { locale: "en-ie", countryCode: "ie", country: "Ireland", label: "EN-IE" },
  { locale: "en-za", countryCode: "za", country: "South Africa", label: "EN-ZA" },
  { locale: "en-my", countryCode: "my", country: "Malaysia", label: "EN-MY" },
  { locale: "en-in", countryCode: "in", country: "India", label: "EN-IN" },
  { locale: "en-ph", countryCode: "ph", country: "Philippines", label: "EN-PH" },
  { locale: "en-ng", countryCode: "ng", country: "Nigeria", label: "EN-NG" },
  { locale: "en-pk", countryCode: "pk", country: "Pakistan", label: "EN-PK" },
  { locale: "en-pg", countryCode: "pg", country: "Papua New Guinea", label: "EN-PG" },
].filter(
  (option) =>
    option.locale === "en" || regionalEnglishLocales.includes(option.locale)
);

const chineseRegionOptions = [
  { locale: "zh", countryCode: "cn", country: "Mainland China", label: "ZH" },
  { locale: "zh-tw", countryCode: "tw", country: "Taiwan", label: "ZH-TW" },
  { locale: "zh-hk", countryCode: "hk", country: "Hong Kong", label: "ZH-HK" },
  { locale: "zh-mo", countryCode: "mo", country: "Macau", label: "ZH-MO" },
  { locale: "zh-sg", countryCode: "sg", country: "Singapore", label: "ZH-SG" },
];

const standaloneLanguageOptions = [
  { locale: "ja", countryCode: "jp", country: "Japan", label: "JA" },
  { locale: "ko", countryCode: "kr", country: "South Korea", label: "KO" },
];

const languageRegionGroups = [
  { key: "en", locales: englishRegionOptions, ariaLabel: "English regions" },
  { key: "zh", locales: chineseRegionOptions, ariaLabel: "Chinese regions" },
];

function getCountryFlagUrl(countryCode) {
  return `https://flagcdn.com/w40/${countryCode}.png`;
}

function Navbar() {
  const [isClicked, setClicked] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [expandedLanguageGroup, setExpandedLanguageGroup] = useState(null);
  const [cartCount, setCartCount] = useState(0);
  const { currency, setCurrency, supportedCurrencies } = useCurrency();
  const router = useRouter();
  const langRef = useRef(null);
  const currencyRef = useRef(null);
  const location = usePathname() || "/";
  const locale = getLocaleFromPathname(location);
  const selectedLocaleOption = [
    ...englishRegionOptions,
    ...chineseRegionOptions,
    ...standaloneLanguageOptions,
  ].find((option) => option.locale === locale);
  const activeRegionGroup = languageRegionGroups.find((group) =>
    group.locales.some((option) => option.locale === locale)
  );
  const activeLocaleOption =
    locale === "id"
      ? localeOptions.id
      : {
          flag: getCountryFlagUrl(selectedLocaleOption.countryCode),
          label: selectedLocaleOption.label,
          alt: `${selectedLocaleOption.country} flag`,
        };
  const text = getTranslations(locale).nav;
  const cartItemText = getTranslations(locale).cart.itemCount;
  const cartLabel =
    cartCount > 0
      ? `${text.cart}, ${cartCount} ${cartItemText}`
      : text.cart;
  const pathWithoutLocale = getPathWithoutLocale(location);
  const isProductPage =
    pathWithoutLocale === "/product" || pathWithoutLocale.startsWith("/product/");
  const isNewsPage =
    pathWithoutLocale === "/news" || pathWithoutLocale.startsWith("/news/");
  const isCartPage = pathWithoutLocale === "/cart";
  const closeMenu = () => setClicked(false);
  const localizedPath = (path) => getLocalizedPath(path, locale);
  const toggleDropdown = (name) =>
    setOpenDropdown((current) => (current === name ? null : name));
  const selectLocale = (code) => {
    closeMenu();
    setOpenDropdown(null);
    if (code !== locale) {
      router.push(getLocalizedPath(pathWithoutLocale, code));
    }
  };
  const toggleLanguageDropdown = () => {
    if (openDropdown !== "language") {
      setExpandedLanguageGroup(activeRegionGroup?.key || null);
    }
    toggleDropdown("language");
  };
  const selectCurrency = (code) => {
    setOpenDropdown(null);
    if (code !== currency) {
      setCurrency(code);
    }
  };

  useEffect(() => {
    document.documentElement.lang = getHtmlLanguage(locale);
  }, [locale]);

  useEffect(() => {
    const syncCartCount = () => {
      try {
        setCartCount(
          readCart().reduce((total, item) => total + item.quantity, 0)
        );
      } catch (error) {
        console.error("Unable to read the saved cart count:", error);
        setCartCount(0);
      }
    };

    syncCartCount();
    window.addEventListener(CART_UPDATED_EVENT, syncCartCount);
    window.addEventListener("storage", syncCartCount);
    return () => {
      window.removeEventListener(CART_UPDATED_EVENT, syncCartCount);
      window.removeEventListener("storage", syncCartCount);
    };
  }, []);

  useEffect(() => {
    if (!openDropdown) {
      return undefined;
    }
    const handlePointerDown = (event) => {
      const insideLang = langRef.current && langRef.current.contains(event.target);
      const insideCurrency =
        currencyRef.current && currencyRef.current.contains(event.target);
      if (!insideLang && !insideCurrency) {
        setOpenDropdown(null);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openDropdown]);

  return (
    <nav className="navbar-bg">
      <div className="navbar-box">
        <Link
          href={localizedPath("/")}
          className="navbar-logo"
          onClick={closeMenu}
        >
          <Image src="/asset/logo.jpg" alt="logo" className="navbar-logo-image" width={100} height={100} />
          <span className="navbar-logo-name">Eksotika Prima</span>
        </Link>

        <div className="navbar-dropdown navbar-dropdown-language" ref={langRef}>
          <button
            type="button"
            className="navbar-dropdown-toggle"
            onClick={toggleLanguageDropdown}
            aria-haspopup="listbox"
            aria-expanded={openDropdown === "language"}
            aria-label={text.languageLabel}
          >
            <Image
              src={activeLocaleOption.flag}
              alt={activeLocaleOption.alt}
              className="navbar-dropdown-flag"
              width={24}
              height={18}
              unoptimized
            />
            <span className="navbar-dropdown-label">{activeLocaleOption.label}</span>
            <span className="navbar-dropdown-caret" aria-hidden="true" />
          </button>

          {openDropdown === "language" && (
            <ul className="navbar-dropdown-list" role="listbox">
              <li role="option" aria-selected={locale === "id"}>
                <button
                  type="button"
                  className={`navbar-dropdown-item ${locale === "id" ? "active" : ""}`}
                  onClick={() => selectLocale("id")}
                >
                  <Image
                    src={localeOptions.id.flag}
                    alt={localeOptions.id.alt}
                    className="navbar-dropdown-flag"
                    width={24}
                    height={18}
                    unoptimized
                  />
                  <span className="navbar-dropdown-label">ID</span>
                </button>
              </li>
              {languageRegionGroups.map((group) => {
                const primaryOption = group.locales[0];
                const isExpanded = expandedLanguageGroup === group.key;

                return (
                  <li
                    key={group.key}
                    className="navbar-dropdown-region-group"
                  >
                    <div className="navbar-dropdown-region-heading">
                      <button
                        type="button"
                        className={`navbar-dropdown-item ${locale === primaryOption.locale ? "active" : ""}`}
                        onClick={() => selectLocale(primaryOption.locale)}
                        aria-label={primaryOption.country}
                      >
                        <Image
                          src={getCountryFlagUrl(primaryOption.countryCode)}
                          alt={`${primaryOption.country} flag`}
                          className="navbar-dropdown-flag"
                          width={24}
                          height={18}
                          unoptimized
                        />
                        <span className="navbar-dropdown-label">
                          {primaryOption.label}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="navbar-dropdown-expand"
                        onClick={() =>
                          setExpandedLanguageGroup((current) =>
                            current === group.key ? null : group.key
                          )
                        }
                        aria-label={`Choose ${group.ariaLabel}`}
                        aria-expanded={isExpanded}
                      >
                        <span
                          className={`navbar-dropdown-caret ${isExpanded ? "expanded" : ""}`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                    {isExpanded && (
                      <ul
                        className="navbar-dropdown-region-options"
                        role="group"
                        aria-label={group.ariaLabel}
                      >
                        {group.locales.map((option) => (
                          <li
                            key={option.locale}
                            role="option"
                            aria-selected={locale === option.locale}
                          >
                            <button
                              type="button"
                              className={`navbar-dropdown-item ${locale === option.locale ? "active" : ""}`}
                              onClick={() => selectLocale(option.locale)}
                            >
                              <Image
                                src={getCountryFlagUrl(option.countryCode)}
                                alt={`${option.country} flag`}
                                className="navbar-dropdown-flag"
                                width={24}
                                height={18}
                                unoptimized
                              />
                              <span className="navbar-dropdown-label">
                                {option.label}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
              {standaloneLanguageOptions.map((option) => (
                <li
                  key={option.locale}
                  role="option"
                  aria-selected={locale === option.locale}
                >
                  <button
                    type="button"
                    className={`navbar-dropdown-item ${locale === option.locale ? "active" : ""}`}
                    onClick={() => selectLocale(option.locale)}
                  >
                    <Image
                      src={getCountryFlagUrl(option.countryCode)}
                      alt={`${option.country} flag`}
                      className="navbar-dropdown-flag"
                      width={24}
                      height={18}
                      unoptimized
                    />
                    <span className="navbar-dropdown-label">
                      {option.label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="navbar-dropdown navbar-dropdown-currency" ref={currencyRef}>
          <button
            type="button"
            className="navbar-dropdown-toggle"
            onClick={() => toggleDropdown("currency")}
            aria-haspopup="listbox"
            aria-expanded={openDropdown === "currency"}
            aria-label={text.currencyLabel}
          >
            <span className="navbar-dropdown-label">{currency}</span>
            <span className="navbar-dropdown-caret" aria-hidden="true" />
          </button>

          {openDropdown === "currency" && (
            <ul
              className="navbar-dropdown-list navbar-dropdown-currency-list"
              role="listbox"
            >
              {supportedCurrencies.map((code) => (
                <li key={code} role="option" aria-selected={code === currency}>
                  <button
                    type="button"
                    className={`navbar-dropdown-item ${code === currency ? "active" : ""}`}
                    onClick={() => selectCurrency(code)}
                  >
                    <span className="navbar-dropdown-label">{code}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <ul className={`navbar-menu ${isClicked ? "active" : ""}`}>
          <li className="navbar-item">
            <Link
              href={localizedPath("/")}
              className={`navbar-link ${pathWithoutLocale === "/" ? "active" : ""}`}
              onClick={closeMenu}
            >
              {text.home}
            </Link>
          </li>
          <li className="navbar-item">
            <Link
              href={localizedPath("/product")}
              className={`navbar-link ${isProductPage ? "active" : ""}`}
              onClick={closeMenu}
            >
              {text.products}
            </Link>
          </li>
          <li className="navbar-item">
            <Link
              href={localizedPath("/news")}
              className={`navbar-link ${isNewsPage ? "active" : ""}`}
              onClick={closeMenu}
            >
              {text.news}
            </Link>
          </li>
          <li className="navbar-item">
            <Link
              href={localizedPath("/cart")}
              className={`navbar-link ${isCartPage ? "active" : ""}`}
              onClick={closeMenu}
              aria-label={cartLabel}
              title={cartLabel}
              data-cart-link="true"
            >
              <ShoppingCart size={22} strokeWidth={2} aria-hidden="true" />
              {cartCount > 0 && (
                <span className="navbar-cart-count" aria-hidden="true">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </Link>
          </li>
          <li className="navbar-item">
            <Link
              href={localizedPath("/contact")}
              className={`navbar-link ${pathWithoutLocale === "/contact" ? "active" : ""}`}
              onClick={closeMenu}
            >
              {text.contact}
            </Link>
          </li>
        </ul>

        <Link
          href={localizedPath("/cart")}
          className={`navbar-link navbar-cart-mobile ${isCartPage ? "active" : ""}`}
          onClick={closeMenu}
          aria-label={cartLabel}
          title={cartLabel}
          data-cart-link="true"
        >
          <ShoppingCart size={22} strokeWidth={2} aria-hidden="true" />
          {cartCount > 0 && (
            <span className="navbar-cart-count" aria-hidden="true">
              {cartCount > 99 ? "99+" : cartCount}
            </span>
          )}
        </Link>

        <button
          type="button"
          className="menu-icon"
          onClick={() => setClicked(!isClicked)}
          aria-label="Menu"
        >
          <span className={`menu-icon-symbol ${isClicked ? "close" : "open"}`} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

export default Navbar;
