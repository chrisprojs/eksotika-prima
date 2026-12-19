import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { parsePhoneNumberFromString } from "libphonenumber-js/max";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const COOKIE_NAME = "ep_checkout_profile";
const COOKIE_MAX_AGE = 90 * 24 * 60 * 60;

function getEncryptionKey() {
  const secret = process.env.CHECKOUT_COOKIE_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    const error = new Error(
      "CHECKOUT_COOKIE_SECRET must contain at least 32 bytes."
    );
    error.code = "MISSING_CHECKOUT_COOKIE_SECRET";
    throw error;
  }

  return createHash("sha256").update(secret, "utf8").digest();
}

function validateProfile(input, { validatePhone = true } = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { errors: { form: "Invalid checkout profile." } };
  }

  const profile = {};
  const errors = {};
  const fields = [
    ["name", 120, true],
    ["address", 500, true],
    ["postalCode", 32, true],
    ["email", 254, false],
    ["phone", 40, false],
  ];

  for (const [field, maxLength, required] of fields) {
    if (
      input[field] !== undefined &&
      typeof input[field] !== "string"
    ) {
      errors[field] = "invalidField";
      profile[field] = "";
      continue;
    }

    const value = typeof input[field] === "string" ? input[field].trim() : "";
    if (value.length > maxLength) {
      errors[field] = "tooLong";
    } else if (required && !value) {
      errors[field] = "required";
    }
    profile[field] = value;
  }

  if (
    !errors.email &&
    profile.email &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)
  ) {
    errors.email = "invalidEmail";
  }

  if (!errors.phone && profile.phone && validatePhone) {
    if (!/^[+()\d.\-\s]+$/.test(profile.phone)) {
      errors.phone = "invalidPhone";
    } else {
      const parsedPhone = parsePhoneNumberFromString(profile.phone);
      if (!profile.phone.startsWith("+") || !parsedPhone?.isValid()) {
        errors.phone = "invalidPhone";
      } else {
        profile.phone = parsedPhone.number;
      }
    }
  }

  return Object.keys(errors).length > 0
    ? { errors }
    : { profile };
}

function encryptProfile(profile) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const payload = JSON.stringify({
    profile,
    expiresAt: Date.now() + COOKIE_MAX_AGE * 1000,
  });
  const encrypted = Buffer.concat([
    cipher.update(payload, "utf8"),
    cipher.final(),
  ]);

  return [
    "v1",
    iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    encrypted.toString("base64url"),
  ].join(".");
}

function decryptProfile(token) {
  const [version, encodedIv, encodedTag, encodedData, ...extraParts] =
    token.split(".");
  if (
    version !== "v1" ||
    !encodedIv ||
    !encodedTag ||
    !encodedData ||
    extraParts.length > 0
  ) {
    throw new Error("Saved checkout profile has an invalid format.");
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    Buffer.from(encodedIv, "base64url")
  );
  decipher.setAuthTag(Buffer.from(encodedTag, "base64url"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(encodedData, "base64url")),
    decipher.final(),
  ]);
  const payload = JSON.parse(decrypted.toString("utf8"));

  if (
    !Number.isFinite(payload.expiresAt) ||
    payload.expiresAt <= Date.now()
  ) {
    throw new Error("Saved checkout profile has expired.");
  }

  const validated = validateProfile(payload.profile, { validatePhone: false });
  if (!validated.profile) {
    throw new Error("Saved checkout profile is invalid.");
  }

  return validated.profile;
}

function profileResponse(body, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) {
    return profileResponse({ profile: null });
  }

  try {
    return profileResponse({ profile: decryptProfile(token) });
  } catch (error) {
    if (error.code === "MISSING_CHECKOUT_COOKIE_SECRET") {
      console.error("Checkout profile encryption is not configured:", error);
      return profileResponse(
        { error: "Checkout profile storage is not configured." },
        503
      );
    }

    console.error("Unable to decrypt the saved checkout profile:", error);
    cookieStore.delete(COOKIE_NAME);
    return profileResponse(
      { error: "The saved checkout profile could not be read." },
      500
    );
  }
}

export async function POST(request) {
  const origin = request.headers.get("origin");
  let validOrigin = false;
  try {
    validOrigin =
      Boolean(origin) && new URL(origin).origin === new URL(request.url).origin;
  } catch {
    validOrigin = false;
  }
  if (!validOrigin) {
    return profileResponse({ error: "Request origin is not allowed." }, 403);
  }

  let input;
  try {
    input = await request.json();
  } catch {
    return profileResponse({ error: "Invalid JSON request body." }, 400);
  }

  const validated = validateProfile(input);
  if (!validated.profile) {
    return profileResponse(
      { error: "Invalid checkout profile.", fieldErrors: validated.errors },
      400
    );
  }

  let token;
  try {
    token = encryptProfile(validated.profile);
  } catch (error) {
    console.error("Unable to encrypt the checkout profile:", error);
    if (error.code !== "MISSING_CHECKOUT_COOKIE_SECRET") {
      return profileResponse(
        { error: "Checkout profile could not be saved." },
        500
      );
    }
    return profileResponse(
      { error: "Checkout profile storage is not configured." },
      503
    );
  }

  if (Buffer.byteLength(token, "utf8") > 3800) {
    return profileResponse(
      { error: "Checkout profile is too large to store." },
      413
    );
  }

  const response = profileResponse({ profile: validated.profile });
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE,
    path: "/",
  });
  return response;
}
