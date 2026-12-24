import { publicBackendBaseUrl } from "@/lib/publicBackendApi";

export async function searchShippingCountries(query, requestFailed, signal) {
  const params = new URLSearchParams(
    typeof query === "string" ? { search: query } : query
  );
  const response = await fetch(
    `${publicBackendBaseUrl}/api/v1/countries/search?${params.toString()}`,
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
  const quotes = [];
  for (const weight of weights) {
    quotes.push(
      ...(await fetchShippingPrice(countryId, weight, requestFailed, signal))
    );
  }
  return quotes;
}

async function fetchShippingPrice(countryId, weight, requestFailed, signal) {
  const url = new URL(`${publicBackendBaseUrl}/api/v1/shipping/price/ws`);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  url.searchParams.set("country_id", String(countryId));
  url.searchParams.set("direct", "true");
  url.searchParams.set("weight", String(weight));

  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("The request was aborted.", "AbortError"));
      return;
    }

    const quotes = [];
    const socket = new WebSocket(url);
    let settled = false;

    function finish(callback, value) {
      if (settled) return;
      settled = true;
      signal?.removeEventListener("abort", abort);
      callback(value);
    }

    function abort() {
      finish(reject, new DOMException("The request was aborted.", "AbortError"));
      socket.close();
    }

    signal?.addEventListener("abort", abort, { once: true });

    socket.addEventListener("message", (event) => {
      try {
        const quote = JSON.parse(event.data);
        if (
          typeof quote?.courier !== "string" ||
          typeof quote?.package !== "string" ||
          !Number.isInteger(quote?.weight) ||
          (typeof quote?.price !== "number" &&
            typeof quote?.price !== "string") ||
          typeof quote?.tax_included !== "boolean"
        ) {
          throw new Error("Invalid shipping quote.");
        }
        // `estimate` is optional. When present it must be a valid { from, to }
        // range; otherwise drop it so the UI simply shows no estimate.
        if (
          quote.estimate != null &&
          !(
            Number.isFinite(quote.estimate?.from) &&
            Number.isFinite(quote.estimate?.to)
          )
        ) {
          delete quote.estimate;
        }
        quotes.push(quote);
      } catch {
        finish(reject, new Error(requestFailed));
        socket.close();
      }
    });
    socket.addEventListener("close", (event) => {
      // A clean close (1000) OR any close after we have already received at
      // least one valid quote means the server finished streaming — resolve
      // with what we got. Some servers close with 1005/1006 or an app-specific
      // code even on success, so don't treat a non-1000 code as a failure when
      // quotes are present.
      if (event.code === 1000 || quotes.length > 0) {
        finish(resolve, quotes);
      } else {
        finish(reject, new Error(event.reason || requestFailed));
      }
    });
    socket.addEventListener("error", () => {
      // If quotes already arrived, let the upcoming `close` event resolve them
      // instead of failing on a late error fired during an abnormal close.
      if (quotes.length > 0) {
        return;
      }
      finish(reject, new Error(requestFailed));
      socket.close();
    });
  });
}

const courierLogoByName = {
  "EAP SHIPPING": "/asset/courier/EAP SHIPPING.jpg",
  "FAST EXPRESS": "/asset/courier/FAST EXPRESS.jpg",
};

export function getShippingCourierLogo(courier) {
  return courierLogoByName[courier.toUpperCase()] ?? null;
}
