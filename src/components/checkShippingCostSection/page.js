"use client";

import { useEffect, useState } from "react";
import { getTranslations } from "@/lib/i18n";
import { useCurrency } from "@/components/currencyProvider/CurrencyProvider";
import DiscountBadge from "@/components/discount/page";
import "./page.css";

const shippingApiBase = (
  process.env.NEXT_PUBLIC_SHIPPING_API_URL ||
  "https://eksotika-prima-backend-three.vercel.app/api/v1"
).replace(/\/$/, "");

const services = [
  { key: "eco", type: "ECO" },
  { key: "regular", type: "REGULAR" },
  { key: "express", type: "EXPRESS" },
];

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

async function fetchShippingPrices(countryId, weights, requestFailed, signal) {
  const params = new URLSearchParams({
    country_id: String(countryId),
    direct: "true",
  });
  weights.forEach((requestedWeight) => {
    params.append("weight", String(requestedWeight));
  });

  const response = await fetch(
    `${shippingApiBase}/shipping/price?${params.toString()}`,
    signal ? { signal } : undefined
  );
  const payload = await response.json();
  if (
    !response.ok ||
    payload?.code !== 200 ||
    !Array.isArray(payload.data?.prices) ||
    !Array.isArray(payload.data?.rules)
  ) {
    throw new Error(payload?.msg || requestFailed);
  }

  return payload.data;
}

function mergeShippingQuotes(currentQuote, nextQuote) {
  if (!currentQuote) {
    return nextQuote;
  }

  const newPrices = nextQuote.prices.filter(
    (newPrice) =>
      !currentQuote.prices.some(
        (currentPrice) => currentPrice.weight === newPrice.weight
      )
  );
  return {
    ...currentQuote,
    rules: nextQuote.rules,
    prices: [...currentQuote.prices, ...newPrices],
  };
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
  const [pendingWeights, setPendingWeights] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingQuote, setIsLoadingQuote] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [countryError, setCountryError] = useState("");
  const [quoteError, setQuoteError] = useState("");
  const [moreWeightsError, setMoreWeightsError] = useState("");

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
        const params = new URLSearchParams({ search });
        const response = await fetch(
          `${shippingApiBase}/countries/search?${params.toString()}`,
          { signal: controller.signal }
        );
        const payload = await response.json();
        if (!response.ok || payload.code !== 200 || !Array.isArray(payload.data)) {
          throw new Error(payload.msg || text.requestFailed);
        }
        setCountries(payload.data);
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
      let hasInitialQuote = false;

      setQuote(null);
      setPendingWeights([1, 2, 3]);
      setIsLoadingQuote(true);
      setIsLoadingMore(false);
      setQuoteError("");
      setMoreWeightsError("");

      try {
        const countryParams = new URLSearchParams({ random: "true" });
        const countryResponse = await fetch(
          `${shippingApiBase}/countries/search?${countryParams.toString()}`,
          { signal: controller.signal }
        );
        const countryPayload = await countryResponse.json();
        if (controller.signal.aborted) {
          return;
        }
        if (
          !countryResponse.ok ||
          countryPayload?.code !== 200 ||
          !Array.isArray(countryPayload?.data) ||
          countryPayload.data.length === 0
        ) {
          throw new Error(countryPayload?.msg || text.requestFailed);
        }

        const randomCountry = countryPayload.data[0];
        if (randomCountry?.id == null) {
          throw new Error(text.requestFailed);
        }
        setSelectedCountry(randomCountry);
        const firstQuote = await fetchShippingPrices(
          randomCountry.id,
          [1],
          text.requestFailed,
          controller.signal
        );
        if (controller.signal.aborted) {
          return;
        }

        hasInitialQuote = true;
        setQuote(firstQuote);
        setPendingWeights([2, 3]);
        setIsLoadingQuote(false);
        setIsLoadingMore(true);

        const additionalQuote = await fetchShippingPrices(
          randomCountry.id,
          [2, 3],
          text.requestFailed,
          controller.signal
        );
        if (!controller.signal.aborted) {
          setQuote((currentQuote) =>
            mergeShippingQuotes(currentQuote, additionalQuote)
          );
          setPendingWeights([]);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          if (hasInitialQuote) {
            setMoreWeightsError(error.message || text.requestFailed);
          } else {
            setQuoteError(error.message || text.requestFailed);
          }
          setPendingWeights([]);
        }
      } finally {
        isRequestInFlight = false;
        if (!controller.signal.aborted) {
          setIsLoadingQuote(false);
          setIsLoadingMore(false);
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

    const additionalWeights = [parsedWeight + 1, parsedWeight + 2];

    setAutoRefreshEnabled(false);
    setIsLoadingQuote(true);
    setQuote(null);
    setPendingWeights([parsedWeight, ...additionalWeights]);
    setMoreWeightsError("");
    try {
      const initialQuote = await fetchShippingPrices(
        selectedCountry.id,
        [parsedWeight],
        text.requestFailed
      );
      setQuote(initialQuote);
      setPendingWeights(additionalWeights);
      void loadAdditionalWeights(selectedCountry.id, additionalWeights);
    } catch (error) {
      setQuoteError(error.message || text.requestFailed);
      setPendingWeights([]);
    } finally {
      setIsLoadingQuote(false);
    }
  }

  async function loadAdditionalWeights(countryId, requestedWeights) {
    setIsLoadingMore(true);
    setMoreWeightsError("");
    try {
      const additionalQuote = await fetchShippingPrices(
        countryId,
        requestedWeights,
        text.requestFailed
      );
      setQuote((currentQuote) =>
        mergeShippingQuotes(currentQuote, additionalQuote)
      );
      setPendingWeights([]);
    } catch (error) {
      setMoreWeightsError(error.message || text.requestFailed);
      setPendingWeights([]);
    } finally {
      setIsLoadingMore(false);
    }
  }

  function chooseCountry(country) {
    setAutoRefreshEnabled(false);
    setSelectedCountry(country);
    setCountryQuery(country.name);
    setCountries([]);
    setQuote(null);
    setPendingWeights([]);
    setQuoteError("");
    setMoreWeightsError("");
  }

  const priceResults = quote?.prices ?? [];
  const orderedPriceResults = [...priceResults]
    .sort((first, second) => first.weight - second.weight)
    .slice(0, 3);
  const targetWeight = Math.ceil(Number(weight));
  const targetPriceResult = orderedPriceResults.find(
    (priceResult) => priceResult.weight === targetWeight
  );
  const getCountryName = (country) =>
    locale === "id" ? country.name_id_lang || country.name : country.name;
  const visibleServices = services.filter(({ type }) =>
    quote?.rules?.some((item) => item.type === type)
  );
  const countryBackgroundUrl = getCountryBackgroundUrl(
    selectedCountry?.country_background
  );
  const isAutoGeneratedCountry =
    autoRefreshEnabled &&
    countryQuery.trim() === "" &&
    Number(weight) === 1 &&
    Boolean(selectedCountry);
  const isAutoRefreshing =
    isAutoGeneratedCountry && (isLoadingQuote || isLoadingMore);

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
                disabled={
                  (isLoadingQuote || isLoadingMore) && !autoRefreshEnabled
                }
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
                  setPendingWeights([]);
                  setIsLoadingQuote(false);
                  setIsLoadingMore(false);
                  setCountryError("");
                  setQuoteError("");
                  setMoreWeightsError("");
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
                disabled={
                  (isLoadingQuote || isLoadingMore) && !autoRefreshEnabled
                }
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
                  setIsLoadingMore(false);
                  setMoreWeightsError("");
                }}
              />
              <span>{text.kilogram}</span>
            </div>
            <p className="shipping-cost-weight-hint">{text.weightHint}</p>
            <button
              className="shipping-cost-submit"
              type="submit"
              disabled={isLoadingQuote || isLoadingMore}
            >
              {isLoadingQuote
                ? text.loading
                : isLoadingMore
                  ? text.loadingMoreWeight
                  : text.checkButton}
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
                      <th scope="col">{text.quoteWeight}</th>
                      {services.map(({ key }) => (
                        <th scope="col" key={key}>
                          <span>{text.serviceNames[key]}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {pendingWeights.map((pendingWeight) => (
                      <tr key={pendingWeight}>
                        <th scope="row">
                          {pendingWeight} {text.kilogram}
                        </th>
                        {services.map(({ key }) => (
                          <td key={key}>
                            <span className="shipping-cost-skeleton-line" />
                            <span className="shipping-cost-skeleton-line shipping-cost-skeleton-secondary" />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : priceResults.length > 0 && visibleServices.length > 0 ? (
            <div className="shipping-cost-table-wrap">
              <table className="shipping-cost-table">
                <thead>
                  <tr>
                    <th scope="col">{text.quoteWeight}</th>
                    {visibleServices.map(({ key, type }) => {
                      const rule = quote.rules.find((item) => item.type === type);
                      return (
                        <th scope="col" key={key}>
                          <span>{text.serviceNames[key]}</span>
                          {rule && (
                            <small className="shipping-cost-table-subheading">
                              {rule.estimation_from}–{rule.estimation_to} {text.days}
                            </small>
                          )}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {orderedPriceResults.map((priceResult) => {
                    return (
                      <tr key={priceResult.weight}>
                        <th scope="row">
                          {priceResult.weight} {text.kilogram}
                        </th>
                        {visibleServices.map(({ key }) => {
                          const price = priceResult.price?.[key];
                          const targetPricePerKg =
                            targetPriceResult?.price?.[key]?.price_per_kg;
                          const discountPercentage =
                            priceResult.weight > targetWeight &&
                            Number.isFinite(targetPricePerKg) &&
                            targetPricePerKg > 0 &&
                            Number.isFinite(price?.price_per_kg) &&
                            price.price_per_kg < targetPricePerKg
                              ? Math.round(
                                  ((targetPricePerKg - price.price_per_kg) /
                                    targetPricePerKg) *
                                    100
                                )
                              : 0;
                          return (
                            <td key={key}>
                              {price ? (
                                <span className="shipping-cost-service-price">
                                  <strong>{formatImport(price.price)}</strong>
                                  <small>
                                    {text.pricePerKgHeader}:{" "}
                                    {formatImport(price.price_per_kg)} / {text.kilogram}
                                    {discountPercentage > 0 && (
                                      <DiscountBadge
                                        discountPercentage={discountPercentage}
                                      />
                                    )}
                                  </small>
                                </span>
                              ) : (
                                text.unavailable
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                  {pendingWeights.map((pendingWeight) => (
                    <tr className="shipping-cost-skeleton-row" key={pendingWeight} aria-hidden="true">
                      <th scope="row">
                        {pendingWeight} {text.kilogram}
                      </th>
                      {visibleServices.map(({ key }) => (
                        <td key={key}>
                          <span className="shipping-cost-skeleton-line" />
                          <span className="shipping-cost-skeleton-line shipping-cost-skeleton-secondary" />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : priceResults.length > 0 ? (
            <p className="shipping-cost-empty">{text.noAvailableServices}</p>
          ) : (
            <p className="shipping-cost-empty">{text.emptyResults}</p>
          )}
          {quote && isLoadingMore && pendingWeights.length > 0 && (
            <p className="shipping-cost-more-status" role="status">
              {text.loadingMoreWeight} {pendingWeights.join(", ")} {text.kilogram}
            </p>
          )}
          {quote && moreWeightsError && (
            <p className="shipping-cost-error" role="alert">{moreWeightsError}</p>
          )}
        </div>
      </div>

      {quote?.rules?.length > 0 && (
        <div className="shipping-rule-section">
          <h3>{text.rulesHeading}</h3>
          <div className="shipping-rule-cards">
            {services.map(({ key, type }) => {
              const rule = quote.rules.find((item) => item.type === type);
              if (!rule) return null;
              return (
                <article className={`shipping-rule-card shipping-rule-${key}`} key={key}>
                  <h4>{text.serviceNames[key]}</h4>
                  <p className="shipping-rule-estimation">
                    {rule.estimation_from}–{rule.estimation_to} {text.days}
                  </p>
                  <dl>
                    {typeof rule.include_duty_tax === "boolean" && (
                      <div>
                        <dt>{text.dutiesLabel}</dt>
                        <dd>{rule.include_duty_tax ? text.included : text.notIncluded}</dd>
                      </div>
                    )}
                    {typeof rule.free_pickup === "boolean" && (
                      <div>
                        <dt>{text.pickupLabel}</dt>
                        <dd>{rule.free_pickup ? text.included : text.notIncluded}</dd>
                      </div>
                    )}
                    {typeof rule.can_consumable === "boolean" && (
                      <div>
                        <dt>{text.consumablesLabel}</dt>
                        <dd>{rule.can_consumable ? text.allowed : text.notAllowed}</dd>
                      </div>
                    )}
                  </dl>
                  {rule.last_update && (
                    <p className="shipping-rule-updated">
                      {text.lastUpdated}: {rule.last_update}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
