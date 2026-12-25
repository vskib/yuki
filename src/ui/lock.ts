/** The app lock: a PIN, plus optional Face ID, Touch ID or fingerprint through the phone's own passkeys.
 *  It keeps people out of the screens. It does not encrypt the records. */
const KEY = "yuki-lock";
const TRIES_KEY = "yuki-lock-tries";
const ROUNDS = 210_000;
const FREE_TRIES = 5;
const WAIT_MS = 30_000;
export const PIN_LENGTH = 6;
/** How long the app may stay in the background before it locks again. */
export const AWAY_MS = 2 * 60_000;

interface Lock {
  salt: string;
  hash: string;
  credentialId?: string;
}

const toText = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const toBytes = (text: string) =>
  Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const random = (length: number) =>
  crypto.getRandomValues(new Uint8Array(length));

function load(): Lock | null {
  try {
    const raw = JSON.parse(
      localStorage.getItem(KEY) ?? "null",
    ) as Partial<Lock> | null;
    return raw && typeof raw.salt === "string" && typeof raw.hash === "string"
      ? (raw as Lock)
      : null;
  } catch {
    return null;
  }
}
const store = (lock: Lock) => localStorage.setItem(KEY, JSON.stringify(lock));

export const lockIsOn = () => load() !== null;
export const biometricsAreOn = () => Boolean(load()?.credentialId);
export const lockIsPossible = () => Boolean(globalThis.crypto?.subtle);

/** What to call the phone's own unlock. */
export const biometricsName = /iPhone|iPad|Macintosh/.test(navigator.userAgent)
  ? "Face ID or Touch ID"
  : "fingerprint or face unlock";

async function hashPin(pin: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pin),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: toBytes(salt),
      iterations: ROUNDS,
    },
    key,
    256,
  );
  return toText(new Uint8Array(bits));
}

/** Turns the lock on, or changes its PIN. Changing it keeps Face ID, Touch ID or fingerprint set up. */
export async function setPin(pin: string): Promise<void> {
  const salt = toText(random(16));
  const hash = await hashPin(pin, salt);
  store({ ...load(), salt, hash });
  localStorage.removeItem(TRIES_KEY);
}

export function turnOffLock() {
  localStorage.removeItem(KEY);
  localStorage.removeItem(TRIES_KEY);
}

function tries(): { count: number; until: number } {
  try {
    const raw = JSON.parse(localStorage.getItem(TRIES_KEY) ?? "null") as {
      count?: unknown;
      until?: unknown;
    } | null;
    return { count: Number(raw?.count) || 0, until: Number(raw?.until) || 0 };
  } catch {
    return { count: 0, until: 0 };
  }
}

/** Seconds to wait after too many wrong PINs. Never more than one full wait, even if the clock changes. */
export const waitSeconds = () =>
  Math.max(0, Math.ceil(Math.min(tries().until - Date.now(), WAIT_MS) / 1000));

export async function checkPin(pin: string): Promise<boolean> {
  const lock = load();
  if (!lock) return true;
  if (waitSeconds() > 0) return false;
  if ((await hashPin(pin, lock.salt)) === lock.hash) {
    localStorage.removeItem(TRIES_KEY);
    return true;
  }
  const count = tries().count + 1;
  localStorage.setItem(
    TRIES_KEY,
    JSON.stringify({
      count,
      until: count >= FREE_TRIES ? Date.now() + WAIT_MS : 0,
    }),
  );
  return false;
}

export async function biometricsArePossible(): Promise<boolean> {
  try {
    return (
      (await globalThis.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable?.()) ??
      false
    );
  } catch {
    return false;
  }
}

/** Asks the phone to create a passkey for this app. It never leaves the phone's own password store. */
export async function addBiometrics(): Promise<void> {
  const lock = load();
  if (!lock) throw new Error("Set a PIN first.");
  const credential = await navigator.credentials.create({
    publicKey: {
      challenge: random(32),
      rp: { name: "Yuki" },
      user: {
        id: random(16),
        name: "Yuki app lock",
        displayName: "Yuki app lock",
      },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 },
      ],
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        userVerification: "required",
        residentKey: "discouraged",
      },
      timeout: 60_000,
    },
  });
  if (!(credential instanceof PublicKeyCredential))
    throw new Error("No passkey was created.");
  store({ ...lock, credentialId: toText(new Uint8Array(credential.rawId)) });
}

export function removeBiometrics() {
  const lock = load();
  if (lock) store({ salt: lock.salt, hash: lock.hash });
}

/** True only when the phone says it verified the person, not just that the phone was present. */
export async function checkBiometrics(): Promise<boolean> {
  const id = load()?.credentialId;
  if (!id) return false;
  try {
    const credential = await navigator.credentials.get({
      publicKey: {
        challenge: random(32),
        allowCredentials: [
          { type: "public-key", id: toBytes(id), transports: ["internal"] },
        ],
        userVerification: "required",
        timeout: 60_000,
      },
    });
    if (
      !(credential instanceof PublicKeyCredential) ||
      toText(new Uint8Array(credential.rawId)) !== id
    )
      return false;
    const flags =
      new Uint8Array(
        (credential.response as AuthenticatorAssertionResponse)
          .authenticatorData,
      )[32] ?? 0;
    return (flags & 0x04) !== 0;
  } catch {
    return false; // cancelled, timed out, or the passkey was deleted
  }
}
