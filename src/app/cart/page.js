"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BadgePercent, Clock3 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCurrency } from "@/components/currencyProvider/CurrencyProvider";
import { ContactInformation } from "@/data/ContactInformation";
import { getProductImageSrc } from "@/lib/productImageSrc";
import { applyImportCurrencyToProducts } from "@/lib/currency";
import { getPublicProductsByIds } from "@/lib/publicProductApi";
import {
  CART_UPDATED_EVENT,
  getCartItemAmount,
  readCart,
  writeCart,
} from "@/lib/cart";
import { getCheckoutProfile, saveCheckoutProfile as saveCheckoutProfileAction } from "./actions";
import {
  fetchShippingPrices,
  getShippingCourierLogo,
  searchShippingCountries,
} from "@/lib/shippingApi";
import {
  formatCurrency,
  getLocaleLanguageTag,
  getLocaleFromPathname,
  getLocalizedPath,
  getTranslations,
} from "@/lib/i18n";
import "./page.css";

const OTHER_SHIPPING_OPTION = "__other__";
const PRIVACY_POLICY_COOKIE = "ep_privacy_policy_accepted";
const PRIVACY_POLICY_COOKIE_MAX_AGE = 90 * 24 * 60 * 60;

function getNumericShippingPrice(price) {
  const numericPrice = typeof price === "number" ? price : Number(price);
  return Number.isFinite(numericPrice) ? numericPrice : null;
}

function hasSavedPrivacyPolicyConsent() {
  return document.cookie
    .split(";")
    .some((cookie) => cookie.trim() === `${PRIVACY_POLICY_COOKIE}=1`);
}

function savePrivacyPolicyConsent(isAccepted) {
  const secureAttribute =
    window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = isAccepted
    ? `${PRIVACY_POLICY_COOKIE}=1; Max-Age=${PRIVACY_POLICY_COOKIE_MAX_AGE}; Path=/; SameSite=Lax${secureAttribute}`
    : `${PRIVACY_POLICY_COOKIE}=; Max-Age=0; Path=/; SameSite=Lax${secureAttribute}`;
}

export default function CartPage() {
  const pathname = usePathname() || "/";
  const locale = getLocaleFromPathname(pathname);
  const text = getTranslations(locale).cart;
  const checkoutText = text.checkout;
  const shippingText = getTranslations(locale).shippingCost;
  const { formatImport, currency, rates } = useCurrency();
  const [cart, setCart] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [checkoutProfile, setCheckoutProfile] = useState({
    name: "",
    address: "",
    postalCode: "",
    email: "",
    phone: "",
  });
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileFieldErrors, setProfileFieldErrors] = useState({});
  const [profileMessage, setProfileMessage] = useState("");
  const [hasAcceptedPrivacyPolicy, setHasAcceptedPrivacyPolicy] = useState(false);
  const [isPrivacyDialogOpen, setIsPrivacyDialogOpen] = useState(false);
  const privacyDialogRef = useRef(null);
  const [countryQuery, setCountryQuery] = useState("");
  const [countries, setCountries] = useState([]);
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [isSearchingCountries, setIsSearchingCountries] = useState(false);
  const [countryError, setCountryError] = useState("");
  const [shippingQuote, setShippingQuote] = useState(null);
  const [completedShippingQuoteKey, setCompletedShippingQuoteKey] =
    useState(null);
  const [selectedCourier, setSelectedCourier] = useState("");
  const [selectedPackages, setSelectedPackages] = useState({});
  const [isLoadingQuote, setIsLoadingQuote] = useState(false);
  const [shippingError, setShippingError] = useState("");

  const refreshCart = useCallback(() => {
    try {
      const savedCart = readCart();
      setCart(savedCart);
      setError("");
      return savedCart;
    } catch (readError) {
      console.error("Unable to read the saved cart:", readError);
      setError(text.loadError);
      return null;
    }
  }, [text.loadError]);

  useEffect(() => {
    let cancelled = false;

    async function loadCart() {
      const savedCart = refreshCart();
      if (savedCart === null || savedCart.length === 0) {
        setLoading(false);
        return;
      }

      try {
        const productList = await getPublicProductsByIds(
          savedCart.map((entry) => entry.productId),
          locale,
        );
        const productsWithCurrency = await applyImportCurrencyToProducts(
          productList,
          locale,
        );

        if (!cancelled) {
          setProducts(productsWithCurrency);
        }
      } catch (loadError) {
        console.error("Unable to load products for the cart:", loadError);
        if (!cancelled) {
          setError(text.productsError);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    function syncCart() {
      refreshCart();
    }

    loadCart();
    window.addEventListener(CART_UPDATED_EVENT, syncCart);
    window.addEventListener("storage", syncCart);

    return () => {
      cancelled = true;
      window.removeEventListener(CART_UPDATED_EVENT, syncCart);
      window.removeEventListener("storage", syncCart);
    };
  }, [locale, refreshCart, text.productsError]);

  useEffect(() => {
    let cancelled = false;

    async function loadCheckoutProfile() {
      try {
        const payload = await getCheckoutProfile();
        if (!cancelled && payload.profile) {
          setCheckoutProfile(payload.profile);
        }
      } catch (loadError) {
        console.error("Unable to load the checkout profile:", loadError);
        if (!cancelled) {
          setProfileError(checkoutText.profileLoadError);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingProfile(false);
        }
      }
    }

    loadCheckoutProfile();
    return () => {
      cancelled = true;
    };
  }, [checkoutText.profileLoadError]);

  useEffect(() => {
    setHasAcceptedPrivacyPolicy(hasSavedPrivacyPolicyConsent());
  }, []);

  useEffect(() => {
    const dialog = privacyDialogRef.current;
    if (!dialog) return;

    if (isPrivacyDialogOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isPrivacyDialogOpen && dialog.open) {
      dialog.close();
    }
  }, [isPrivacyDialogOpen]);

  useEffect(() => {
    const search = countryQuery.trim();
    if (selectedCountry || search.length < 2) {
      setCountries([]);
      setIsSearchingCountries(false);
      setCountryError("");
      return undefined;
    }

    const controller = new AbortController();
    setIsSearchingCountries(true);
    const timeoutId = window.setTimeout(async () => {
      setCountryError("");

      try {
        const foundCountries = await searchShippingCountries(
          search,
          checkoutText.shippingRequestFailed,
          controller.signal
        );
        if (!controller.signal.aborted) {
          setCountries(foundCountries);
        }
      } catch (searchError) {
        if (searchError.name !== "AbortError" && !controller.signal.aborted) {
          console.error("Unable to search shipping countries:", searchError);
          setCountryError(checkoutText.countrySearchError);
          setCountries([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearchingCountries(false);
        }
      }
    }, 300);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [
    checkoutText.countrySearchError,
    checkoutText.shippingRequestFailed,
    countryQuery,
    selectedCountry,
  ]);

  const lines = useMemo(
    () =>
      cart.map((item) => {
        const product = products.find(
          (entry) => entry.productId === item.productId
        );
        const variant = product?.variants?.find(
          (entry) => entry.size === item.variantSize
        );

        return {
          ...item,
          product,
          variant,
          amount: variant
            ? getCartItemAmount(variant, item.quantity, item.priceType)
            : null,
        };
      }),
    [cart, products]
  );

  const totals = useMemo(
    () =>
      lines.reduce(
        (result, line) => {
          if (line.amount !== null) {
            result[line.priceType] += line.amount;
          }
          return result;
        },
        { import: 0, local: 0 }
      ),
    [lines]
  );
  const totalQuantity = useMemo(
    () => cart.reduce((total, item) => total + item.quantity, 0),
    [cart]
  );
  const hasUnavailableWeight = useMemo(
    () =>
      lines.some(
        (line) =>
          !Number.isFinite(Number(line.variant?.weight)) ||
          Number(line.variant?.weight) <= 0
      ),
    [lines]
  );
  const totalWeight = useMemo(
    () =>
      lines.reduce(
        (total, line) =>
          total + (Number(line.variant?.weight) || 0) * line.quantity,
        0
      ),
    [lines]
  );
  const shippingWeight = Math.ceil(totalWeight);
  const selectedCountryId = selectedCountry?.id;
  const shippingQuoteKey =
    selectedCountryId && !hasUnavailableWeight && shippingWeight > 0
      ? `${selectedCountryId}:${shippingWeight}`
      : null;

  useEffect(() => {
    if (!selectedCountryId || hasUnavailableWeight || shippingWeight <= 0) {
      setShippingQuote(null);
      setSelectedCourier("");
      setSelectedPackages({});
      setIsLoadingQuote(false);
      setShippingError("");
      return undefined;
    }

    const controller = new AbortController();
    const quoteKey = `${selectedCountryId}:${shippingWeight}`;
    async function loadShippingQuote() {
      setShippingQuote(null);
      setSelectedCourier("");
      setSelectedPackages({});
      setIsLoadingQuote(true);
      setShippingError("");

      try {
        const quote = await fetchShippingPrices(
          selectedCountryId,
          [shippingWeight],
          checkoutText.shippingRequestFailed,
          controller.signal
        );
        if (!controller.signal.aborted) {
          setShippingQuote(quote);
        }
      } catch (quoteError) {
        if (quoteError.name !== "AbortError" && !controller.signal.aborted) {
          console.error("Unable to load shipping quotes:", quoteError);
          setShippingError(checkoutText.shippingQuoteError);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingQuote(false);
          setCompletedShippingQuoteKey(quoteKey);
        }
      }
    }

    loadShippingQuote();
    return () => controller.abort();
  }, [
    checkoutText.shippingQuoteError,
    checkoutText.shippingRequestFailed,
    hasUnavailableWeight,
    selectedCountryId,
    shippingWeight,
  ]);

  const shippingServices = (shippingQuote ?? []).map((service) => ({
    ...service,
    key: `${service.courier}::${service.package}`,
  }));
  const shippingCourierGroups = [
    ...new Set(shippingServices.map((service) => service.courier)),
  ].map((courier) => ({
    courier,
    services: shippingServices
      .filter((service) => service.courier === courier)
      .sort((first, second) => {
        const firstPrice = getNumericShippingPrice(first.price);
        const secondPrice = getNumericShippingPrice(second.price);
        if (firstPrice === null) return secondPrice === null ? 0 : 1;
        if (secondPrice === null) return -1;
        return firstPrice - secondPrice;
      }),
  }));
  const selectedShippingService = shippingServices.find(
    (service) =>
      service.courier === selectedCourier &&
      service.package === selectedPackages[selectedCourier]
  );
  const isOtherShippingSelected = selectedCourier === OTHER_SHIPPING_OPTION;
  const isManualShippingSelected =
    isOtherShippingSelected ||
    Boolean(
      selectedShippingService &&
        getNumericShippingPrice(selectedShippingService.price) === null
    );
  const hasForeignExchangeRate =
    currency !== "IDR" &&
    Number.isFinite(Number(rates?.[currency])) &&
    Number(rates[currency]) > 0;
  const totalProductAmount = totals.import + totals.local;
  const shippingAmount = selectedShippingService
    ? getNumericShippingPrice(selectedShippingService.price)
    : null;
  const totalPriceAmount =
    selectedShippingService &&
    !lines.some((line) => line.amount === null) &&
    shippingAmount !== null
      ? totalProductAmount + shippingAmount
      : null;
  const canCheckoutViaWhatsApp =
    !loading &&
    !isLoadingProfile &&
    (!isLoadingQuote || isOtherShippingSelected) &&
    hasAcceptedPrivacyPolicy &&
    cart.length > 0 &&
    lines.every((line) => line.product && line.variant && line.amount !== null) &&
    Boolean(
      selectedCountry &&
        (isManualShippingSelected ||
          (selectedShippingService && totalPriceAmount !== null)) &&
        checkoutProfile.name.trim() &&
        checkoutProfile.address.trim() &&
        checkoutProfile.postalCode.trim()
    );
  const whatsappCheckoutUrl = canCheckoutViaWhatsApp
    ? `https://wa.me/${ContactInformation.whatsappNumber.replace(/\D/g, "")}?text=${encodeURIComponent(
        buildWhatsAppMessage()
      )}`
    : null;

  function saveCart(nextCart) {
    try {
      writeCart(nextCart);
      setCart(nextCart);
      setError("");
      window.dispatchEvent(new Event(CART_UPDATED_EVENT));
    } catch (writeError) {
      console.error("Unable to save the cart:", writeError);
      setError(text.saveError);
    }
  }

  function updateQuantity(itemIndex, rawQuantity) {
    const quantity = Number(rawQuantity);
    if (!Number.isInteger(quantity) || quantity < 1) return;

    saveCart(
      cart.map((entry, index) =>
        index === itemIndex ? { ...entry, quantity } : entry
      )
    );
  }

  function removeItem(itemIndex) {
    saveCart(cart.filter((_, index) => index !== itemIndex));
  }

  function formatCartAmount(amount) {
    const idrPrice = formatCurrency(amount, "IDR");
    return hasForeignExchangeRate
      ? `${formatImport(amount)} ≈ ${idrPrice}`
      : idrPrice;
  }

  function formatShippingAmount(amount) {
    const numericAmount = Number(amount);
    return Number.isFinite(numericAmount)
      ? formatCartAmount(numericAmount)
      : String(amount);
  }

  function getCountryName(country) {
    return locale === "id" ? country.name_id_lang || country.name : country.name;
  }

  function updateCheckoutProfile(field, value) {
    setCheckoutProfile((current) => ({ ...current, [field]: value }));
    setProfileFieldErrors((current) => {
      if (!current[field]) return current;
      const nextErrors = { ...current };
      delete nextErrors[field];
      return nextErrors;
    });
    setProfileError("");
    setProfileMessage("");
  }

  function getProfileFieldError(field) {
    const errorCode = profileFieldErrors[field];
    if (!errorCode) return "";

    const messages = {
      required: checkoutText.requiredField,
      tooLong: checkoutText.tooLongField,
      invalidField: checkoutText.invalidField,
      invalidEmail: checkoutText.invalidEmail,
      invalidPhone: checkoutText.invalidPhone,
    };
    return messages[errorCode] || checkoutText.invalidField;
  }

  function chooseCountry(country) {
    setSelectedCountry(country);
    setCompletedShippingQuoteKey(null);
    setCountryQuery(getCountryName(country));
    setCountries([]);
    setCountryError("");
    setShippingError("");
    setSelectedCourier("");
    setSelectedPackages({});
  }

  function chooseCourier(courier, services) {
    setSelectedCourier(courier);
    setSelectedPackages((current) => ({
      ...current,
      [courier]: services.some(
        (service) => service.package === current[courier]
      )
        ? current[courier]
        : services[0]?.package ?? "",
    }));
  }

  async function saveCheckoutProfile(event) {
    event.preventDefault();
    setIsSavingProfile(true);
    setProfileError("");
    setProfileMessage("");

    try {
      const payload = await saveCheckoutProfileAction(checkoutProfile);
      if (payload.status) {
        if (payload.status === 400 && payload.fieldErrors) {
          setProfileFieldErrors(payload.fieldErrors);
          setProfileError(checkoutText.profileValidationError);
          return;
        }
        if (payload.status === 503) {
          setProfileError(checkoutText.profileStorageUnavailable);
          return;
        }

        console.error(
          "Checkout profile save was rejected:",
          payload.status,
          payload.error
        );
        setProfileError(checkoutText.profileSaveError);
        return;
      }

      if (!payload.profile) {
        throw new Error("Checkout profile response did not contain a profile.");
      }

      setCheckoutProfile(payload.profile);
      setProfileFieldErrors({});
      setProfileMessage(checkoutText.profileSaved);
    } catch (saveError) {
      console.error("Unable to save the checkout profile:", saveError);
      setProfileError(checkoutText.profileSaveError);
    } finally {
      setIsSavingProfile(false);
    }
  }

  function formatWeight(weight) {
    return new Intl.NumberFormat(getLocaleLanguageTag(locale), {
      maximumFractionDigits: 3,
    }).format(weight);
  }

  function buildWhatsAppMessage() {
    const itemDetails = lines.map(
      (line, index) =>
        `*${index + 1}. ${line.product.title}*\n` +
        `   ${checkoutText.variantLabel}: ${line.variant.size}\n` +
        `   ${text.quantity}: ${line.quantity}\n` +
        `   ${checkoutText.subtotalLabel}: ${formatCartAmount(line.amount)}`
    );
    const optionalReceiptDetails = [
      checkoutProfile.phone.trim()
        ? `${checkoutText.phone}: ${checkoutProfile.phone.trim()}`
        : null,
      checkoutProfile.email.trim()
        ? `${checkoutText.email}: ${checkoutProfile.email.trim()}`
        : null,
    ].filter(Boolean);

    return [
      checkoutText.whatsappGreeting,
      "",
      `*${checkoutText.whatsappItemsHeading}*`,
      ...itemDetails,
      "",
      `*${checkoutText.whatsappDestinationHeading}*`,
      `${checkoutText.countryLabel}: ${getCountryName(selectedCountry)}`,
      "",
      `*${checkoutText.whatsappShippingHeading}*`,
      `${checkoutText.selectedShippingServiceLabel}: ${
        selectedShippingService
          ? `${selectedShippingService.courier} - ${selectedShippingService.package}`
          : checkoutText.otherShippingOption
      }`,
      `${checkoutText.packageWeight}: ${formatWeight(totalWeight)} ${shippingText.kilogram}`,
      `${checkoutText.chargeableWeight}: ${shippingWeight} ${shippingText.kilogram}`,
      ...(selectedShippingService?.estimate
        ? [
            `${checkoutText.estimatedDelivery}: ${selectedShippingService.estimate.from}–${selectedShippingService.estimate.to} ${shippingText.days}`,
          ]
        : []),
      `${checkoutText.shippingCostLabel}: ${
        isManualShippingSelected
          ? checkoutText.manualShippingTotal
          : formatCartAmount(shippingAmount)
      }`,
      "",
      `*${checkoutText.whatsappReceiptHeading}*`,
      `${checkoutText.name}: ${checkoutProfile.name.trim()}`,
      `${checkoutText.address}: ${checkoutProfile.address.trim()}`,
      `${checkoutText.postalCode}: ${checkoutProfile.postalCode.trim()}`,
      ...optionalReceiptDetails,
      "",
      `*${checkoutText.whatsappSummaryHeading}*`,
      `${text.totalProductPrice}: ${formatCartAmount(totalProductAmount)}`,
      `${checkoutText.shippingCostLabel}: ${
        isManualShippingSelected
          ? checkoutText.manualShippingTotal
          : formatCartAmount(shippingAmount)
      }`,
      `*${text.totalPrice}: ${
        isManualShippingSelected
          ? checkoutText.manualShippingTotal
          : formatCartAmount(totalPriceAmount)
      }*`,
      "",
      checkoutText.whatsappClosing,
    ].join("\n");
  }

  return (
    <main className="page-container cart-page">
      <div className="cart-heading">
        <h1 className="page-heading">{text.heading}</h1>
        {!loading && cart.length > 0 && (
          <span className="cart-item-count">
            {totalQuantity} {text.itemCount}
          </span>
        )}
      </div>
      {error && <p className="cart-message cart-message-error" role="alert">{error}</p>}

      {loading ? (
        <p className="cart-message" role="status">{text.loading}</p>
      ) : cart.length === 0 ? (
        <section className="cart-empty">
          <p>{text.empty}</p>
          <Link className="cart-primary-link" href={getLocalizedPath("/product", locale)}>
            {text.continueShopping}
          </Link>
        </section>
      ) : (
        <>
          <div className="cart-lines">
            {lines.map((line, index) => {
              const productHref =
                line.product && line.variant
                  ? `${getLocalizedPath(`/product/${line.productId}`, locale)}?variant=${encodeURIComponent(line.variantSize)}`
                  : null;
              const productDetails = (
                <>
                  {line.variant ? (
                    <Image
                      className="cart-line-image"
                      src={getProductImageSrc(line.variant.picture)}
                      alt={`${line.product.title} ${line.variant.size}`}
                      width={120}
                      height={120}
                    />
                  ) : (
                    <div className="cart-line-image cart-image-placeholder" aria-hidden="true" />
                  )}
                  <div className="cart-line-content">
                    <h2>{line.product?.title || text.unavailableProduct}</h2>
                    <p>{line.variant?.size || line.variantSize}</p>
                    {line.amount === null ? (
                      <p className="cart-message-error">{text.unavailableVariant}</p>
                    ) : (
                      <p className="cart-line-total">
                        {formatCartAmount(line.amount)}
                      </p>
                    )}
                  </div>
                </>
              );

              return (
                <article
                  className="cart-line"
                  key={`${line.productId}-${line.variantSize}-${line.priceType}-${index}`}
                >
                  {productHref ? (
                    <Link className="cart-line-product" href={productHref}>
                      {productDetails}
                    </Link>
                  ) : (
                    <div className="cart-line-product">{productDetails}</div>
                  )}
                  <div className="cart-line-actions">
                    <label>
                      {text.quantity}
                      <input
                        aria-label={`${text.quantity}: ${line.product?.title || line.variantSize}`}
                        type="number"
                        min="1"
                        step="1"
                        value={line.quantity}
                        onChange={(event) => updateQuantity(index, event.target.value)}
                      />
                    </label>
                    <button type="button" className="cart-remove-button" onClick={() => removeItem(index)}>
                      {text.remove}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <section className="cart-checkout" aria-label={checkoutText.heading}>
            <h2>{checkoutText.heading}</h2>
            <div className="cart-checkout-grid">
              <div className="cart-shipping-selection">
                <p className="cart-shipping-weight">
                  <strong>{checkoutText.totalWeight}:</strong>{" "}
                  {hasUnavailableWeight
                    ? checkoutText.weightUnavailable
                    : `${formatWeight(totalWeight)} ${shippingText.kilogram}`}
                </p>
                {!hasUnavailableWeight && (
                  <p className="cart-checkout-hint">
                    {checkoutText.roundedWeight} {shippingWeight} {shippingText.kilogram}
                  </p>
                )}

                <label htmlFor="cart-shipping-country">
                  <span>
                    {checkoutText.countryLabel}{" "}
                    <span className="cart-required-marker" aria-hidden="true">
                      *
                    </span>
                  </span>
                </label>
                <div className="cart-country-field">
                  <input
                    id="cart-shipping-country"
                    type="search"
                    autoComplete="off"
                    value={countryQuery}
                    placeholder={checkoutText.countryPlaceholder}
                    aria-autocomplete="list"
                    aria-controls="cart-country-options"
                    aria-expanded={countries.length > 0}
                    onChange={(event) => {
                      setCountryQuery(event.target.value);
                      setSelectedCountry(null);
                      setCountries([]);
                      setCountryError("");
                      setShippingQuote(null);
                      setSelectedCourier("");
                      setSelectedPackages({});
                      setShippingError("");
                    }}
                  />
                  {countries.length > 0 && (
                    <ul
                      id="cart-country-options"
                      className="cart-country-options"
                      role="listbox"
                    >
                      {countries.map((country) => (
                        <li key={country.id} role="presentation">
                          <button
                            type="button"
                            role="option"
                            aria-selected="false"
                            onClick={() => chooseCountry(country)}
                          >
                            {country.flag && (
                              <img
                                src={country.flag}
                                alt=""
                                width="24"
                                height="18"
                              />
                            )}
                            <span>{getCountryName(country)}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <p className="cart-checkout-hint" aria-live="polite">
                  {isSearchingCountries
                    ? checkoutText.searchingCountries
                    : countryError
                      ? ""
                      : countryQuery.trim().length < 2
                        ? checkoutText.countryHint
                        : !selectedCountry && countries.length === 0
                          ? checkoutText.noCountriesFound
                          : ""}
                </p>
                {countryError && (
                  <p className="cart-message-error" role="alert">
                    {countryError}
                  </p>
                )}

                <fieldset className="cart-shipping-services">
                  <legend>
                    {checkoutText.courierLabel}{" "}
                    <span className="cart-required-marker" aria-hidden="true">
                      *
                    </span>
                  </legend>
                  {isLoadingQuote && (
                    <p role="status">{checkoutText.loadingRates}</p>
                  )}
                  {shippingError && (
                    <p className="cart-message-error" role="alert">
                      {shippingError}
                    </p>
                  )}
                  {!selectedCountry && (
                    <p className="cart-checkout-hint">
                      {checkoutText.chooseCountry}
                    </p>
                  )}
                  {selectedCountry && hasUnavailableWeight && (
                    <p className="cart-checkout-hint">
                      {checkoutText.weightUnavailable}
                    </p>
                  )}
                  {selectedCountry &&
                    !hasUnavailableWeight &&
                    !isLoadingQuote &&
                    shippingQuote &&
                    shippingServices.length === 0 && (
                      <p className="cart-checkout-hint">
                        {checkoutText.noServices}
                      </p>
                    )}
                  {shippingCourierGroups.map((group) => {
                    const selectedPackage = group.services.find(
                      (service) =>
                        service.package === selectedPackages[group.courier]
                    ) ?? group.services[0];
                    const courierLogo = getShippingCourierLogo(group.courier);

                    return (
                      <div
                        className={`cart-shipping-option${selectedCourier === group.courier ? " is-selected" : ""}`}
                        key={group.courier}
                      >
                        <label className="cart-shipping-option-header">
                          <input
                            type="radio"
                            name="cart-shipping-courier"
                            value={group.courier}
                            aria-label={group.courier}
                            checked={selectedCourier === group.courier}
                            onChange={() =>
                              chooseCourier(group.courier, group.services)
                            }
                          />
                          {courierLogo && (
                            <Image
                              className="cart-shipping-courier-logo"
                              src={courierLogo}
                              alt=""
                              width={132}
                              height={44}
                            />
                          )}
                          {!courierLogo && <strong>{group.courier}</strong>}
                        </label>

                        <div className="cart-shipping-option-details">
                          <label className="cart-shipping-package">
                            <span>{checkoutText.packageSelectionLabel}</span>
                            <select
                              aria-label={`${shippingText.packageForCourier} ${group.courier}`}
                              value={selectedPackage?.package ?? ""}
                              onChange={(event) => {
                                setSelectedCourier(group.courier);
                                setSelectedPackages((current) => ({
                                  ...current,
                                  [group.courier]: event.target.value,
                                }));
                              }}
                            >
                              {group.services.map((service) => (
                                <option
                                  key={service.key}
                                  value={service.package}
                                >
                                  {service.package} — {formatShippingAmount(service.price)}
                                </option>
                              ))}
                            </select>
                          </label>

                          <div className="cart-shipping-option-detail">
                            <span>{checkoutText.shippingCostLabel}</span>
                            <strong>
                              {formatShippingAmount(selectedPackage?.price)}
                              {selectedPackage && !selectedPackage.tax_included && (
                                <span
                                  className="shipping-tax-tooltip"
                                  data-tooltip={shippingText.dutiesNotIncluded}
                                  tabIndex={0}
                                  role="img"
                                  aria-label={shippingText.dutiesNotIncluded}
                                  title={shippingText.dutiesNotIncluded}
                                >
                                  <BadgePercent
                                    className="cart-shipping-tax-icon"
                                    size={17}
                                    aria-hidden="true"
                                  />
                                </span>
                              )}
                            </strong>
                          </div>
                          <div className="cart-shipping-option-detail">
                            <span>{checkoutText.estimatedDelivery}</span>
                            <strong className="cart-shipping-estimate">
                              {selectedPackage?.estimate
                                ? (
                                  <>
                                    <Clock3 size={15} aria-hidden="true" />
                                    {selectedPackage.estimate.from}–
                                    {selectedPackage.estimate.to} {shippingText.days}
                                  </>
                                )
                                : "?"}
                            </strong>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {selectedCountry &&
                    shippingQuoteKey !== null &&
                    completedShippingQuoteKey === shippingQuoteKey &&
                    !isLoadingQuote && (
                      <div
                        className={`cart-shipping-option${isOtherShippingSelected ? " is-selected" : ""}`}
                      >
                        <label className="cart-shipping-option-header">
                          <input
                            type="radio"
                            name="cart-shipping-courier"
                            value={OTHER_SHIPPING_OPTION}
                            aria-label={checkoutText.otherShippingOption}
                            checked={isOtherShippingSelected}
                            onChange={() =>
                              setSelectedCourier(OTHER_SHIPPING_OPTION)
                            }
                          />
                          <strong>{checkoutText.otherShippingOption}</strong>
                        </label>
                        <p className="cart-shipping-other-note">
                          {checkoutText.manualShippingQuote}
                        </p>
                      </div>
                    )}
                </fieldset>
              </div>

              <div className="cart-contact-details">
                <h3>{checkoutText.contactHeading}</h3>
                {isLoadingProfile && (
                  <p role="status">{checkoutText.loadingProfile}</p>
                )}
                <form onSubmit={saveCheckoutProfile}>
                  <label>
                    <span>
                      {checkoutText.name}{" "}
                      <span className="cart-required-marker" aria-hidden="true">
                        *
                      </span>
                    </span>
                    <input
                      type="text"
                      autoComplete="name"
                      maxLength="120"
                      required
                      aria-invalid={Boolean(profileFieldErrors.name)}
                      aria-describedby={
                        profileFieldErrors.name ? "cart-profile-name-error" : undefined
                      }
                      value={checkoutProfile.name}
                      onChange={(event) =>
                        updateCheckoutProfile("name", event.target.value)
                      }
                    />
                    {profileFieldErrors.name && (
                      <span id="cart-profile-name-error" className="cart-field-error">
                        {getProfileFieldError("name")}
                      </span>
                    )}
                  </label>
                  <label>
                    <span>
                      {checkoutText.address}{" "}
                      <span className="cart-required-marker" aria-hidden="true">
                        *
                      </span>
                    </span>
                    <textarea
                      autoComplete="street-address"
                      maxLength="500"
                      rows="3"
                      required
                      aria-invalid={Boolean(profileFieldErrors.address)}
                      aria-describedby={
                        profileFieldErrors.address
                          ? "cart-profile-address-error"
                          : undefined
                      }
                      value={checkoutProfile.address}
                      onChange={(event) =>
                        updateCheckoutProfile("address", event.target.value)
                      }
                    />
                    {profileFieldErrors.address && (
                      <span
                        id="cart-profile-address-error"
                        className="cart-field-error"
                      >
                        {getProfileFieldError("address")}
                      </span>
                    )}
                  </label>
                  <label>
                    <span>
                      {checkoutText.postalCode}{" "}
                      <span className="cart-required-marker" aria-hidden="true">
                        *
                      </span>
                    </span>
                    <input
                      type="text"
                      autoComplete="postal-code"
                      maxLength="32"
                      required
                      aria-invalid={Boolean(profileFieldErrors.postalCode)}
                      aria-describedby={
                        profileFieldErrors.postalCode
                          ? "cart-profile-postal-error"
                          : undefined
                      }
                      value={checkoutProfile.postalCode}
                      onChange={(event) =>
                        updateCheckoutProfile("postalCode", event.target.value)
                      }
                    />
                    {profileFieldErrors.postalCode && (
                      <span
                        id="cart-profile-postal-error"
                        className="cart-field-error"
                      >
                        {getProfileFieldError("postalCode")}
                      </span>
                    )}
                  </label>
                  <label>
                    {checkoutText.email}
                    <input
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      maxLength="254"
                      aria-invalid={Boolean(profileFieldErrors.email)}
                      aria-describedby={
                        profileFieldErrors.email ? "cart-profile-email-error" : undefined
                      }
                      value={checkoutProfile.email}
                      onChange={(event) =>
                        updateCheckoutProfile("email", event.target.value)
                      }
                    />
                    {profileFieldErrors.email && (
                      <span id="cart-profile-email-error" className="cart-field-error">
                        {getProfileFieldError("email")}
                      </span>
                    )}
                  </label>
                  <label>
                    {checkoutText.phone}
                    <input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="+1 202 555 0123"
                      maxLength="40"
                      aria-invalid={Boolean(profileFieldErrors.phone)}
                      aria-describedby={
                        profileFieldErrors.phone ? "cart-profile-phone-error" : undefined
                      }
                      value={checkoutProfile.phone}
                      onChange={(event) =>
                        updateCheckoutProfile("phone", event.target.value)
                      }
                    />
                    <small className="cart-phone-hint">
                      {checkoutText.phoneCodeHint}
                    </small>
                    {profileFieldErrors.phone && (
                      <span id="cart-profile-phone-error" className="cart-field-error">
                        {getProfileFieldError("phone")}
                      </span>
                    )}
                  </label>
                  <div className="cart-privacy-consent">
                    <input
                      className="cart-privacy-checkbox"
                      id="cart-privacy-consent"
                      type="checkbox"
                      required
                      checked={hasAcceptedPrivacyPolicy}
                      onChange={(event) => {
                        const isAccepted = event.target.checked;
                        setHasAcceptedPrivacyPolicy(isAccepted);
                        savePrivacyPolicyConsent(isAccepted);
                      }}
                    />
                    <span>
                      <label htmlFor="cart-privacy-consent">
                        {checkoutText.privacyConsentPrefix}
                      </label>{" "}
                      <button
                        className="cart-privacy-link"
                        type="button"
                        onClick={() => setIsPrivacyDialogOpen(true)}
                      >
                        {checkoutText.privacyPolicy}
                      </button>{" "}
                      <label htmlFor="cart-privacy-consent">
                        {checkoutText.privacyConsentSuffix}
                      </label>
                    </span>
                    <span className="cart-required-marker" aria-hidden="true">
                      *
                    </span>
                  </div>
                  {profileError && (
                    <p className="cart-message-error" role="alert">
                      {profileError}
                    </p>
                  )}
                  {profileMessage && (
                    <p className="cart-profile-success" role="status">
                      {profileMessage}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="cart-primary-button"
                    disabled={isLoadingProfile || isSavingProfile}
                  >
                    {isSavingProfile
                      ? checkoutText.savingProfile
                      : checkoutText.saveProfile}
                  </button>
                </form>
                <p className="cart-checkout-hint">
                  {checkoutText.cookiePrivacyNote}
                </p>
              </div>
            </div>
          </section>

          <section className="cart-summary" aria-label={text.summary}>
            <h2>{text.summary}</h2>
            {totalProductAmount > 0 && (
              <p>
                {text.totalProductPrice}:{" "}
                <strong>{formatCartAmount(totalProductAmount)}</strong>
              </p>
            )}
            {selectedShippingService && (
              <p>
                {checkoutText.selectedCourier}:{" "}
                <strong>
                  {formatShippingAmount(selectedShippingService.price)}
                </strong>
              </p>
            )}
            {isOtherShippingSelected && (
              <p>
                {checkoutText.selectedCourier}:{" "}
                <strong>{checkoutText.manualShippingTotal}</strong>
              </p>
            )}
            {totalPriceAmount !== null && (
              <p className="cart-summary-total">
                <strong>{text.totalPrice}</strong>
                <strong>{formatCartAmount(totalPriceAmount)}</strong>
              </p>
            )}
            {isOtherShippingSelected && (
              <p className="cart-summary-total">
                <strong>{text.totalPrice}</strong>
                <strong>{checkoutText.manualShippingTotal}</strong>
              </p>
            )}
            {whatsappCheckoutUrl ? (
              <a
                className="cart-whatsapp-button"
                href={whatsappCheckoutUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Image
                  src="/asset/whatsapp-logo.png"
                  alt=""
                  className="cart-whatsapp-icon"
                  width={22}
                  height={22}
                />
                {checkoutText.checkoutViaWhatsApp}
              </a>
            ) : (
              <>
                <button
                  className="cart-whatsapp-button"
                  type="button"
                  disabled
                >
                  <Image
                    src="/asset/whatsapp-logo.png"
                    alt=""
                    className="cart-whatsapp-icon"
                    width={22}
                    height={22}
                  />
                  {checkoutText.checkoutViaWhatsApp}
                </button>
                <p className="cart-checkout-hint">
                  {checkoutText.completeCheckoutForWhatsApp}
                </p>
              </>
            )}
          </section>
        </>
      )}
      <dialog
        className="cart-privacy-dialog"
        aria-labelledby="cart-privacy-dialog-title"
        onClose={() => setIsPrivacyDialogOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            setIsPrivacyDialogOpen(false);
          }
        }}
        ref={privacyDialogRef}
      >
        <h2 id="cart-privacy-dialog-title">{checkoutText.privacyPolicy}</h2>
        <p>{checkoutText.privacyPolicyDetails}</p>
        <button
          className="cart-primary-button"
          type="button"
          onClick={() => setIsPrivacyDialogOpen(false)}
        >
          {checkoutText.closePrivacyPolicy}
        </button>
      </dialog>
    </main>
  );
}