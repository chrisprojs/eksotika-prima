import { regionalRouteLocales } from "@/lib/i18n";

export const dynamicParams = false;

export function generateStaticParams() {
  return regionalRouteLocales.map((regionalLocale) => ({ regionalLocale }));
}

export default function RegionalLocaleLayout({ children }) {
  return children;
}
