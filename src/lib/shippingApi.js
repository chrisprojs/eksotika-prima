const shippingApiBase = (
  process.env.NEXT_PUBLIC_SHIPPING_API_URL ||
  "https://eksotika-prima-backend-three.vercel.app/api/v1"
).replace(/\/$/, "");

export async function searchShippingCountries(query, requestFailed, signal) {
  const params = new URLSearchParams(
    typeof query === "string" ? { search: query } : query
  );
  const response = await fetch(
    `${shippingApiBase}/countries/search?${params.toString()}`,
    signal ? { signal } : undefined
  );
  const payload = await response.json();
  if (!response.ok || payload?.code !== 200 || !Array.isArray(payload.data)) {
    throw new Error(payload?.msg || requestFailed);
  }

  return payload.data;
}

export async function fetchShippingPrices(
  countryId,
  weights,
  requestFailed,
  signal
) {
  const params = new URLSearchParams({
    country_id: String(countryId),
    direct: "true",
  });
  weights.forEach((weight) => params.append("weight", String(weight)));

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
