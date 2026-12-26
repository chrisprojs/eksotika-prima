export const publicBackendBaseUrl = (
  process.env.NEXT_PUBLIC_BACKEND_API_URL ||
  "https://eksotika-prima-backend-general.vercel.app"
).replace(/\/+$/, "");

export async function requestPublicBackend(path, { signal } = {}) {
  const response = await fetch(`${publicBackendBaseUrl}/api/v1${path}`, { signal });
  if (!response.ok) {
    throw new Error(`Backend API request failed (${response.status}): ${path}`);
  }
  return response.json();
}
