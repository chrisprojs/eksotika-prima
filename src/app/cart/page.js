"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCurrency } from "@/components/currencyProvider/CurrencyProvider";
import { getProductImageSrc } from "@/lib/productImageSrc";
import {
  CART_UPDATED_EVENT,
  getCartItemAmount,
  readCart,
  writeCart,
} from "@/lib/cart";
import {
  formatCurrency,
  getLocaleFromPathname,
  getLocalizedPath,
  getTranslations,
} from "@/lib/i18n";
import "./page.css";

export default function CartPage() {
  const pathname = usePathname() || "/";
  const locale = getLocaleFromPathname(pathname);
  const text = getTranslations(locale).cart;
  const productText = getTranslations(locale).productDetail;
  const { formatImport } = useCurrency();
  const [cart, setCart] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
        const response = await fetch(`/api/products?locale=${locale}`);
        if (!response.ok) {
          throw new Error(`Product request failed with status ${response.status}`);
        }

        const productList = await response.json();
        if (!Array.isArray(productList)) {
          throw new Error("Product response was not a list.");
        }

        if (!cancelled) {
          setProducts(productList);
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

  function formatLineAmount(amount, priceType) {
    return priceType === "import"
      ? formatImport(amount)
      : formatCurrency(amount, "IDR");
  }

  return (
    <main className="page-container cart-page">
      <h1 className="page-heading">{text.heading}</h1>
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
            {lines.map((line, index) => (
              <article
                className="cart-line"
                key={`${line.productId}-${line.variantSize}-${line.priceType}-${index}`}
              >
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
                  <p>{line.priceType === "import" ? productText.importPrice : productText.localPrice}</p>
                  {line.amount === null ? (
                    <p className="cart-message-error">{text.unavailableVariant}</p>
                  ) : (
                    <p className="cart-line-total">
                      {formatLineAmount(line.amount, line.priceType)}
                    </p>
                  )}
                  {line.product && line.variant && (
                    <Link
                      className="cart-edit-link"
                      href={`${getLocalizedPath(`/product/${line.productId}`, locale)}?variant=${encodeURIComponent(line.variantSize)}`}
                    >
                      {text.editProduct}
                    </Link>
                  )}
                </div>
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
            ))}
          </div>

          <section className="cart-summary" aria-label={text.summary}>
            <h2>{text.summary}</h2>
            {totals.import > 0 && (
              <p>{productText.importPrice}: <strong>{formatImport(totals.import)}</strong></p>
            )}
            {totals.local > 0 && (
              <p>{productText.localPrice}: <strong>{formatCurrency(totals.local, "IDR")}</strong></p>
            )}
            <p className="cart-summary-note">{text.shippingNote}</p>
            <Link className="cart-primary-link" href={getLocalizedPath("/product", locale)}>
              {text.continueShopping}
            </Link>
          </section>
        </>
      )}
    </main>
  );
}