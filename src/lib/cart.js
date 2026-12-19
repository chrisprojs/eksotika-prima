export const CART_STORAGE_KEY = "ep.cart.v1";
export const CART_UPDATED_EVENT = "ep:cart-updated";

function isCartItem(item) {
  return (
    Number.isInteger(item?.productId) &&
    typeof item.variantSize === "string" &&
    item.variantSize.length > 0 &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0 &&
    (item.priceType === "import" || item.priceType === "local")
  );
}

export function readCart() {
  const storedCart = window.localStorage.getItem(CART_STORAGE_KEY);
  if (!storedCart) return [];

  const cart = JSON.parse(storedCart);
  if (!Array.isArray(cart)) {
    throw new Error("Saved cart data is invalid.");
  }

  if (!cart.every(isCartItem)) {
    throw new Error("Saved cart data contains invalid items.");
  }

  return cart;
}

export function writeCart(cart) {
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
}

export function addCartItem(cart, newItem) {
  const existingItem = cart.find(
    (item) =>
      item.productId === newItem.productId &&
      item.variantSize === newItem.variantSize &&
      item.priceType === newItem.priceType
  );

  if (!existingItem) {
    return [...cart, newItem];
  }

  return cart.map((item) =>
    item === existingItem
      ? { ...item, quantity: item.quantity + newItem.quantity }
      : item
  );
}

export function getCartItemAmount(variant, quantity, priceType) {
  const singlePrice =
    priceType === "import"
      ? variant.importPriceIdr ?? variant.importPrice ?? variant.price
      : variant.price;
  const dozenPrice =
    priceType === "import"
      ? variant.importDozenPriceIdr ?? variant.importDozenPrice
      : variant.dozenPrice;
  const single = Number(singlePrice) || 0;
  const dozen = Number(dozenPrice);

  if (Number.isFinite(dozen) && dozen > 0) {
    return Math.floor(quantity / 12) * dozen + (quantity % 12) * single;
  }

  return quantity * single;
}
