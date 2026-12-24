"use client";

import { useEffect, useState } from "react";
import { BadgePercent, Clock3 } from "lucide-react";
import { getTranslations } from "@/lib/i18n";
import { useCurrency } from "@/components/currencyProvider/CurrencyProvider";
import DiscountBadge from "@/components/discount/page";
import Image from "next/image";
import {
  fetchShippingPrices,
  getShippingCourierLogo,
  searchShippingCountries,
} from "@/lib/shippingApi";
import "./page.css";

const knownCouriers = ["EAP Shipping", "FAST EXPRESS"];

function getCountryBackgroundUrl(background) {
  if (!background) {
    return null;
  }

  try {
    const url = new URL(background);
    return url.protocol === "https:" && url.hostname === "res.cloudinary.com"
      ? url.href
      : null;
  } catch {
    return null;
  }
}

function getNumericPrice(price) {
  const numericPrice = typeof price === "number" ? price : Number(price);
  return Number.isFinite(numericPrice) ? numericPrice : null;
}

export default function CheckShippingCostSection({ locale = "id" }) {
  const text = getTranslations(locale).shippingCost;
  const { formatImport } = useCurrency();
  const [countryQuery, setCountryQuery] = useState("");
  const [countries, setCountries] = useState([]);
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true);
  const [weight, setWeight] = useState("1");
  const [quote, setQuote] = useState(null);
  const [selectedPackages, setSelectedPackages] = useState({});
  const [pendingWeights, setPendingWeights] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingQuote, setIsLoadingQuote] = useState(false);
  const [countryError, setCountryError] = useState("");
  const [quoteError, setQuoteError] = useState("");

  useEffect(() => {
    const search = countryQuery.trim();
    if (selectedCountry || search.length < 2) {
      setCountries([]);
      setIsSearching(false);
      setCountryError("");
      return undefined;
    }

    setCountries([]);
    setIsSearching(true);
    setCountryError("");
    const controller = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      try {
        const foundCountries = await searchShippingCountries(
          search,
          text.requestFailed,
          controller.signal
        );
        setCountries(foundCountries);
      } catch (error) {
        if (error.name !== "AbortError") {
          setCountryError(error.message || text.requestFailed);
          setCountries([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 300);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [countryQuery, selectedCountry, text.requestFailed]);

  useEffect(() => {
    if (
      !autoRefreshEnabled ||
      countryQuery.trim() !== "" ||
      Number(weight) !== 1
    ) {
      return undefined;
    }

    let activeController = null;
    let isRequestInFlight = false;
    const refreshRandomCountry = async () => {
      if (isRequestInFlight) {
        return;
      }

      isRequestInFlight = true;
      const controller = new AbortController();
      activeController = controller;

      setQuote(null);
      setPendingWeights([1, 2, 3]);
      setIsLoadingQuote(true);
      setQuoteError("");

      try {
        const foundCountries = await searchShippingCountries(
          { random: "true" },
          text.requestFailed,
          controller.signal
        );
        if (controller.signal.aborted) {
          return;
        }
        const randomCountry = foundCountries[0];
        if (!randomCountry) throw new Error(text.requestFailed);
        if (randomCountry?.id == null) {
          throw new Error(text.requestFailed);
        }
        setSelectedCountry(randomCountry);
        const quotes = await fetchShippingPrices(
          randomCountry.id,
          [1, 2, 3],
          text.requestFailed,
          controller.signal
        );
        if (controller.signal.aborted) {
          return;
        }

        setQuote(quotes);
        setPendingWeights([]);
      } catch (error) {
        if (!controller.signal.aborted) {
          setQuoteError(error.message || text.requestFailed);
          setPendingWeights([]);
        }
      } finally {
        isRequestInFlight = false;
        if (!controller.signal.aborted) {
          setIsLoadingQuote(false);
        }
      }
    };

    void refreshRandomCountry();
    const intervalId = window.setInterval(() => {
      void refreshRandomCountry();
    }, 5 * 60 * 1000);

    return () => {
      window.clearInterval(intervalId);
      activeController?.abort();
    };
  }, [autoRefreshEnabled, countryQuery, text.requestFailed, weight]);

  async function handleSubmit(event) {
    event.preventDefault();
    setQuoteError("");

    const enteredWeight = Number(weight);
    if (!selectedCountry || !Number.isFinite(enteredWeight) || enteredWeight <= 0) {
      setQuoteError(text.invalidInput);
      return;
    }
    const parsedWeight = Math.ceil(enteredWeight);

    const requestedWeights = [parsedWeight, parsedWeight + 1, parsedWeight + 2];

    setAutoRefreshEnabled(false);
    setIsLoadingQuote(true);
    setQuote(null);
    setSelectedPackages({});
    setPendingWeights(requestedWeights);
    try {
      const quotes = await fetchShippingPrices(
        selectedCountry.id,
        requestedWeights,
        text.requestFailed
      );
      setQuote(quotes);
      setPendingWeights([]);
    } catch (error) {
      setQuoteError(error.message || text.requestFailed);
      setPendingWeights([]);
    } finally {
      setIsLoadingQuote(false);
    }
  }

  function chooseCountry(country) {
    setAutoRefreshEnabled(false);
    setSelectedCountry(country);
    setCountryQuery(country.name);
    setCountries([]);
    setQuote(null);
    setSelectedPackages({});
    setPendingWeights([]);
    setQuoteError("");
  }

  const quoteResults = quote ?? [];
  const quoteWeights = [...new Set(quoteResults.map((item) => item.weight))].sort(
    (first, second) => first - second
  );
  const visibleCouriers = [
    ...new Set(quoteResults.map((item) => item.courier)),
  ].sort((first, second) => {
    const firstIndex = knownCouriers.indexOf(first);
    const secondIndex = knownCouriers.indexOf(second);
    return (
      (firstIndex === -1 ? knownCouriers.length : firstIndex) -
      (secondIndex === -1 ? knownCouriers.length : secondIndex)
    );
  });
  const tableWeights = quoteWeights;
  const comparisonWeight = Math.ceil(Number(weight));
  const getCountryName = (country) =>
    locale === "id" ? country.name_id_lang || country.name : country.name;
  const countryBackgroundUrl = getCountryBackgroundUrl(
    selectedCountry?.country_background
  );
  const isAutoGeneratedCountry =
    autoRefreshEnabled &&
    countryQuery.trim() === "" &&
    Number(weight) === 1 &&
    Boolean(selectedCountry);
  const isAutoRefreshing = isAutoGeneratedCountry && isLoadingQuote;

  return (
    <section className="shipping-cost-section" aria-labelledby="shipping-cost-heading">
      {countryBackgroundUrl && (
        <>
          <div
            key={`${selectedCountry.id}-${countryBackgroundUrl}`}
            className="shipping-cost-country-background"
            style={{ backgroundImage: `url(${JSON.stringify(countryBackgroundUrl)})` }}
            aria-hidden="true"
          />
          <div className="shipping-cost-country-wash" aria-hidden="true" />
        </>
      )}
      <header className="shipping-cost-header">
        <p className="shipping-cost-eyebrow">{text.label}</p>
        <h2 id="shipping-cost-heading">{text.heading}</h2>
        <p>{text.description}</p>
      </header>

      <div className="shipping-cost-columns">
        <div className="shipping-cost-filter">
          <div className="shipping-cost-square" aria-hidden="true">
            <span>📦</span>
          </div>
          <form onSubmit={handleSubmit}>
            <label htmlFor="shipping-country">{text.countryLabel}</label>
            <div className="shipping-country-field">
              <input
                id="shipping-country"
                type="search"
                autoComplete="off"
                disabled={isLoadingQuote && !autoRefreshEnabled}
                value={countryQuery}
                placeholder={text.countryPlaceholder}
                aria-autocomplete="list"
                aria-controls="shipping-country-options"
                aria-expanded={countries.length > 0}
                onChange={(event) => {
                  const nextQuery = event.target.value;
                  setCountryQuery(nextQuery);
                  setAutoRefreshEnabled(
                    nextQuery.trim() === "" && Number(weight) === 1
                  );
                  setSelectedCountry(null);
                  setQuote(null);
                  setSelectedPackages({});
                  setPendingWeights([]);
                  setIsLoadingQuote(false);
                  setCountryError("");
                  setQuoteError("");
                }}
              />
              {countries.length > 0 && (
                <ul id="shipping-country-options" className="shipping-country-options" role="listbox">
                  {countries.map((country) => (
                    <li key={country.id} role="presentation">
                      <button
                        type="button"
                        role="option"
                        aria-selected={false}
                        onClick={() => chooseCountry(country)}
                      >
                        {country.flag && <img src={country.flag} alt="" width="24" height="18" />}
                        <span>{getCountryName(country)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <p className="shipping-cost-hint" aria-live="polite">
              {isSearching
                ? text.searching
                : countryQuery.trim().length < 2
                  ? text.countryHint
                  : !selectedCountry && countries.length === 0 && !countryError
                    ? text.noCountriesFound
                    : ""}
            </p>
            {countryError && <p className="shipping-cost-error" role="alert">{countryError}</p>}

            <label htmlFor="shipping-weight">{text.weightLabel}</label>
            <div className="shipping-weight-field">
              <input
                id="shipping-weight"
                type="number"
                step="any"
                required
                disabled={isLoadingQuote && !autoRefreshEnabled}
                value={weight}
                onChange={(event) => {
                  const nextWeight = event.target.value;
                  setWeight(nextWeight);
                  setAutoRefreshEnabled(
                    countryQuery.trim() === "" && Number(nextWeight) === 1
                  );
                  setQuote(null);
                  setPendingWeights([]);
                  setIsLoadingQuote(false);
                }}
              />
              <span>{text.kilogram}</span>
            </div>
            <p className="shipping-cost-weight-hint">{text.weightHint}</p>
            <button
              className="shipping-cost-submit"
              type="submit"
              disabled={isLoadingQuote}
            >
              {isLoadingQuote ? text.loading : text.checkButton}
            </button>
            {quoteError && <p className="shipping-cost-error" role="alert">{quoteError}</p>}
          </form>
        </div>

        <div className="shipping-cost-results" aria-live="polite">
          <h3>{text.resultsHeading}</h3>
          {selectedCountry && (
            <p className="shipping-cost-selected-country">
              {selectedCountry.flag && (
                <img src={selectedCountry.flag} alt="" width="24" height="18" />
              )}
              <span>{getCountryName(selectedCountry)}</span>
              {isAutoGeneratedCountry && (
                <span
                  className={`shipping-cost-auto-indicator${isAutoRefreshing ? " is-running" : ""}`}
                  role="img"
                  aria-label={text.autoCountryLabel}
                  title={text.autoCountryLabel}
                >
                  ↻
                </span>
              )}
            </p>
          )}
          {isLoadingQuote ? (
            <div className="shipping-cost-table-wrap">
              <div
                className="shipping-cost-loading-skeleton"
                role="status"
                aria-label={`${text.loading} ${pendingWeights.join(", ")} ${text.kilogram}`}
              >
                <table className="shipping-cost-table" aria-hidden="true">
                  <thead>
                    <tr>
                      <th scope="col">{text.courierHeader}</th>
                      {pendingWeights.map((pendingWeight) => (
                        <th scope="col" key={pendingWeight}>
                          {pendingWeight} {text.kilogram}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {knownCouriers.map((courier) => (
                      <tr key={courier}>
                        <th scope="row">
                          <div className="shipping-cost-courier-cell">
                            <Image
                              className="shipping-cost-courier-logo"
                              src={getShippingCourierLogo(courier)}
                              alt={courier}
                              width={132}
                              height={44}
                            />
                            <span
                              className="shipping-cost-skeleton-line shipping-cost-skeleton-package"
                            />
                            <span
                              className="shipping-cost-skeleton-line shipping-cost-skeleton-estimate"
                            />
                          </div>
                        </th>
                        {pendingWeights.map((pendingWeight) => (
                          <td key={pendingWeight}>
                            <span className="shipping-cost-skeleton-line" />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : quoteResults.length > 0 ? (
            <div className="shipping-cost-table-wrap">
              <table className="shipping-cost-table">
                <thead>
                  <tr>
                    <th scope="col">{text.courierHeader}</th>
                    {tableWeights.map((tableWeight) => (
                      <th scope="col" key={tableWeight}>
                        {tableWeight} {text.kilogram}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleCouriers.map((courier) => {
                    const packageOptions = [
                      ...new Set(
                        quoteResults
                          .filter((item) => item.courier === courier)
                          .map((item) => item.package)
                      ),
                    ].sort((firstPackage, secondPackage) => {
                      const comparisonQuoteWeight = quoteWeights.includes(
                        comparisonWeight
                      )
                        ? comparisonWeight
                        : quoteWeights[0];
                      const firstPrice = getNumericPrice(
                        quoteResults.find(
                          (item) =>
                            item.courier === courier &&
                            item.package === firstPackage &&
                            item.weight === comparisonQuoteWeight
                        )?.price
                      );
                      const secondPrice = getNumericPrice(
                        quoteResults.find(
                          (item) =>
                            item.courier === courier &&
                            item.package === secondPackage &&
                            item.weight === comparisonQuoteWeight
                        )?.price
                      );
                      if (firstPrice === null) return secondPrice === null ? 0 : 1;
                      if (secondPrice === null) return -1;
                      return firstPrice - secondPrice;
                    });
                    const selectedPackage = packageOptions.includes(
                      selectedPackages[courier]
                    )
                      ? selectedPackages[courier]
                      : packageOptions[0];
                    const estimate = quoteResults.find(
                      (item) =>
                        item.courier === courier &&
                        item.package === selectedPackage &&
                        Number.isFinite(item.estimate?.from) &&
                        Number.isFinite(item.estimate?.to)
                    )?.estimate;
                    const comparisonPrice = getNumericPrice(
                      quoteResults.find(
                        (item) =>
                          item.courier === courier &&
                          item.package === selectedPackage &&
                          item.weight === comparisonWeight
                      )?.price
                    );
                    const comparisonUnitPrice =
                      comparisonPrice !== null && comparisonWeight > 0
                        ? comparisonPrice / comparisonWeight
                        : null;

                    return (
                      <tr key={courier}>
                        <th scope="row">
                          <div className="shipping-cost-courier-cell">
                            {getShippingCourierLogo(courier) ? (
                              <Image
                                className="shipping-cost-courier-logo"
                                src={getShippingCourierLogo(courier)}
                                alt={courier}
                                width={132}
                                height={44}
                              />
                            ) : (
                              <strong>{courier}</strong>
                            )}
                            <select
                              aria-label={`${text.packageForCourier} ${courier}`}
                              value={selectedPackage}
                              onChange={(event) =>
                                setSelectedPackages((current) => ({
                                  ...current,
                                  [courier]: event.target.value,
                                }))
                              }
                            >
                              {packageOptions.map((packageName) => (
                                <option key={packageName} value={packageName}>
                                  {packageName}
                                </option>
                              ))}
                            </select>
                            {estimate && (
                              <span
                                className="shipping-cost-estimate"
                                aria-label={`${text.estimatedDelivery}: ${estimate.from}–${estimate.to} ${text.days}`}
                              >
                                <Clock3 size={15} aria-hidden="true" />
                                <span>
                                  {estimate.from}–{estimate.to} {text.days}
                                </span>
                              </span>
                            )}
                          </div>
                        </th>
                        {tableWeights.map((tableWeight) => {
                          const quoteItem = quoteResults.find(
                            (item) =>
                              item.courier === courier &&
                              item.package === selectedPackage &&
                              item.weight === tableWeight
                          );
                          const currentPrice = getNumericPrice(quoteItem?.price);
                          const currentUnitPrice =
                            currentPrice !== null && tableWeight > 0
                              ? currentPrice / tableWeight
                              : null;
                          const savingsPerKg =
                            comparisonUnitPrice !== null &&
                            currentUnitPrice !== null &&
                            currentUnitPrice < comparisonUnitPrice
                              ? comparisonUnitPrice - currentUnitPrice
                              : null;
                          const discountDescription =
                            savingsPerKg === null
                              ? ""
                              : text.discountTooltip
                                  .replace("{amount}", formatImport(savingsPerKg))
                                  .replace("{weight}", String(comparisonWeight));
                          const discountPercentage =
                            savingsPerKg !== null &&
                            comparisonUnitPrice !== null &&
                            comparisonUnitPrice > 0
                              ? Number(
                                  (
                                    (savingsPerKg / comparisonUnitPrice) *
                                    100
                                  ).toFixed(1)
                                )
                              : null;
                          return (
                            <td key={tableWeight}>
                              {quoteItem ? (
                                <div className="shipping-cost-price-cell">
                                  <span className="shipping-cost-service-price">
                                    <strong>
                                      {typeof quoteItem.price === "number"
                                        ? formatImport(quoteItem.price)
                                        : quoteItem.price}
                                    </strong>
                                    {!quoteItem.tax_included && (
                                      <span
                                        className="shipping-tax-tooltip"
                                        data-tooltip={text.dutiesNotIncluded}
                                        tabIndex={0}
                                        role="img"
                                        aria-label={text.dutiesNotIncluded}
                                        title={text.dutiesNotIncluded}
                                      >
                                        <BadgePercent
                                          className="shipping-cost-tax-icon"
                                          size={17}
                                          aria-hidden="true"
                                        />
                                      </span>
                                    )}
                                  </span>
                                  {discountPercentage !== null && (
                                    <span
                                      className="shipping-tax-tooltip shipping-cost-discount-tooltip"
                                      data-tooltip={discountDescription}
                                      tabIndex={0}
                                      role="img"
                                      aria-label={discountDescription}
                                      title={discountDescription}
                                    >
                                      <DiscountBadge
                                        discountPercentage={discountPercentage}
                                      />
                                    </span>
                                  )}
                                </div>
                              ) : (
                                text.unavailable
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : quote !== null ? (
            <p className="shipping-cost-empty">{text.noAvailableServices}</p>
          ) : (
            <p className="shipping-cost-empty">{text.emptyResults}</p>
          )}
        </div>
      </div>
    </section>
  );
}
