import "server-only";

const backendBaseUrl = (
  process.env.BACKEND_API_URL ||
  "https://eksotika-prima-backend-general.vercel.app"
).replace(/\/+$/, "");

export class BackendApiError extends Error {
  constructor(status, path) {
    super(`Backend API request failed (${status}): ${path}`);
    this.name = "BackendApiError";
    this.status = status;
  }
}

export async function requestBackend(
  path,
  { method = "GET", body, headers = {}, revalidate = 300 } = {},
) {
  const options = {
    method,
    headers: { ...headers },
  };
  if (method === "GET") {
    options.next = { revalidate };
  } else {
    options.cache = "no-store";
  }
  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${backendBaseUrl}/api/v1${path}`, options);
  if (!response.ok) {
    throw new BackendApiError(response.status, path);
  }
  if (response.status === 204) {
    return null;
  }
  return response.json();
}

