import { NextResponse } from "next/server"
import crypto from "crypto"
import { z } from "zod"
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "@simplewebauthn/server"
import { SESSION_COOKIE, SESSION_MAX_AGE, createSessionToken, requireAdmin } from "@/lib/admin-session"
import { adminPasswordMatches } from "@/lib/admin-password"
import { clientIp, vpsPost } from "@/lib/admin-vps"

// Face ID / fingerprint login for the dashboard (passkeys, standard WebAuthn). The phone keeps the private key; the VPS
// keeps only the public key (admin_extras_mod.py). All checks happen HERE. A good Face ID login gets the same 8-hour
// session cookie as the password login.
// - Adding a device asks for the dashboard password again (a borrowed open phone can't add its own Face ID).
// - Challenges: single use, 5 minutes (kept on the VPS). Face ID / PIN required (user verification).
// - Every refused login gives the same answer; failed tries are counted per address (30 / 15 min).
// - Each stored key carries an HMAC made with ADMIN_SESSION_SECRET: a key planted on the VPS is refused here.
// Kill switches: PASSKEYS_ENABLED=0 (Vercel) or the file admin_auth/OFF on the VPS.

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

const USER_ID = "elarain-admin"
const LOGIN_FAIL_LIMIT = 30
const PASSWORD_FAIL_LIMIT = 10
const MAX_DEVICES = 10

function cfg() {
  // Fixed to www (elarain.store redirects there). NEVER change it after a device is added: every saved Face ID stops working.
  const rpID = (process.env.WEBAUTHN_RP_ID || "www.elarain.store").trim()
  const origins = (process.env.WEBAUTHN_ORIGINS || "https://www.elarain.store")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
  const secret = process.env.ADMIN_SESSION_SECRET || ""
  return { rpID, origins, secret, enabled: process.env.PASSKEYS_ENABLED !== "0" && secret.length >= 32 }
}

type KeyRecord = {
  id: string
  rpId: string
  credentialId: string
  publicKey: string
  mac: string
  counter: number
  transports: string[]
  device: string
  created: string
  lastUsed: string
}

// The record key depends on BOTH the session secret and the password hash: changing the dashboard password (or the
// session secret) makes every stored Face ID device invalid — someone who once knew the password can't keep access.
function macOf(secret: string, rpId: string, credentialId: string, publicKey: string): string {
  const key = crypto.createHmac("sha256", secret).update(`elarain-passkey-key|${process.env.ADMIN_PASSWORD_HASH || ""}`).digest()
  return crypto.createHmac("sha256", key).update(`elarain-passkey|v1|${rpId}|${credentialId}|${publicKey}|${USER_ID}`).digest("hex")
}

function macOk(secret: string, k: KeyRecord): boolean {
  const want = Buffer.from(macOf(secret, k.rpId, k.credentialId, k.publicKey), "hex")
  const got = Buffer.from(/^[0-9a-f]{64}$/.test(k.mac || "") ? k.mac : "", "hex")
  return got.length === want.length && crypto.timingSafeEqual(got, want)
}

function deviceName(ua: string): string {
  if (/iPhone/.test(ua)) return "iPhone"
  if (/iPad/.test(ua)) return "iPad"
  if (/Android/.test(ua)) return "Android"
  if (/Macintosh/.test(ua)) return "Mac"
  if (/Windows/.test(ua)) return "Windows"
  return "Appareil"
}

const WebAuthnJSON = z
  .object({ id: z.string().min(10).max(1400), rawId: z.string().max(1400), type: z.literal("public-key"), response: z.record(z.unknown()) })
  .passthrough()
const Input = z.discriminatedUnion("action", [
  z.object({ action: z.literal("status") }),
  z.object({ action: z.literal("list") }),
  z.object({ action: z.literal("remove"), id: z.string().regex(/^[0-9a-f]{16}$/) }),
  z.object({ action: z.literal("register-options"), password: z.string().min(1).max(200) }),
  z.object({ action: z.literal("register-verify"), challengeId: z.string().regex(/^[0-9a-f]{32}$/), response: WebAuthnJSON }),
  z.object({ action: z.literal("login-options"), previous: z.string().regex(/^[0-9a-f]{32}$/).optional() }),
  z.object({ action: z.literal("login-verify"), challengeId: z.string().regex(/^[0-9a-f]{32}$/), response: WebAuthnJSON }),
])

const json = (body: Record<string, unknown>, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } })

type State = { off?: boolean; count?: number; loginFails?: number; passwordFails?: number }
type Keys = { off?: boolean; keys?: KeyRecord[]; devices?: unknown[] }

export async function POST(req: Request) {
  const raw = await req.text()
  if (raw.length > 40_000) return json({ error: "Trop gros." }, 413)
  let data: z.infer<typeof Input>
  try {
    data = Input.parse(JSON.parse(raw))
  } catch {
    return json({ error: "Requête invalide." }, 400)
  }
  const c = cfg()
  const ip = clientIp(req)

  if (data.action === "status") {
    if (!c.enabled) return json({ enabled: false, has: false })
    const k = await vpsPost<Keys>("/admin/passkey/keys", {}, 5000)
    const ok = k.status === 200 && k.data.ok === true && !k.data.off
    const valid = ok ? (k.data.keys ?? []).filter((x) => x.rpId === c.rpID && macOk(c.secret, x)).length : 0
    return json({ enabled: ok, has: valid > 0 })
  }

  // ---------- login (not signed in yet) ----------
  if (data.action === "login-options" || data.action === "login-verify") {
    if (!c.enabled) return json({ error: "Face ID n'est pas disponible." }, 404)
    const s = await vpsPost<State>("/admin/passkey/state", { ip }, 5000)
    if (s.status !== 200 || !s.data.ok) return json({ error: "Serveur indisponible. Utilisez le mot de passe." }, 503)
    if (s.data.off || !s.data.count) return json({ error: "Face ID n'est pas disponible." }, 404)
    if ((s.data.loginFails ?? 0) >= LOGIN_FAIL_LIMIT)
      return json({ error: "Trop d'essais. Attendez 15 minutes ou utilisez le mot de passe." }, 429)

    if (data.action === "login-options") {
      const options = await generateAuthenticationOptions({ rpID: c.rpID, userVerification: "required", allowCredentials: [] })
      const ch = await vpsPost<{ id?: string }>("/admin/passkey/challenge-new", {
        kind: "login",
        challenge: options.challenge,
        ip,
        previous: data.previous ?? "",
      })
      if (ch.status === 429) return json({ error: "Trop d'essais. Attendez quelques minutes." }, 429)
      if (!ch.data.ok || !ch.data.id) return json({ error: "Réessayez." }, 503)
      return json({ challengeId: ch.data.id, options })
    }

    // login-verify: every refusal looks the same (no hint about what was wrong).
    const refuse = async () => {
      await vpsPost("/admin/passkey/fail", { kind: "login", ip }, 5000)
      return json({ error: "Face ID n'a pas marché. Utilisez le mot de passe." }, 401)
    }
    const ch = await vpsPost<{ challenge?: string }>("/admin/passkey/challenge-take", { id: data.challengeId, kind: "login" })
    if (!ch.data.ok || !ch.data.challenge) return refuse()
    const k = await vpsPost<Keys>("/admin/passkey/keys", {}, 5000)
    if (!k.data.ok || k.data.off) return refuse()
    const key = (k.data.keys ?? []).find((x) => x.credentialId === data.response.id && x.rpId === c.rpID)
    if (!key || !macOk(c.secret, key)) return refuse()
    const handle = String((data.response.response as { userHandle?: unknown }).userHandle ?? "")
    if (!handle || Buffer.from(handle, "base64url").toString("utf8") !== USER_ID) return refuse()
    let newCounter = 0
    try {
      const v = await verifyAuthenticationResponse({
        response: data.response as unknown as Parameters<typeof verifyAuthenticationResponse>[0]["response"],
        expectedChallenge: ch.data.challenge,
        expectedOrigin: c.origins,
        expectedRPID: c.rpID,
        requireUserVerification: true,
        credential: {
          id: key.credentialId,
          publicKey: new Uint8Array(Buffer.from(key.publicKey, "base64url")),
          counter: Number(key.counter) || 0,
          transports: key.transports as never,
        },
      })
      if (!v.verified) return refuse()
      newCounter = v.authenticationInfo.newCounter
    } catch {
      return refuse()
    }
    const token = await createSessionToken()
    if (!token) return json({ error: "Connexion indisponible. Utilisez le mot de passe." }, 503)
    await vpsPost("/admin/passkey/touch", { credentialId: key.credentialId, counter: newCounter }, 5000)
    const res = json({ ok: true })
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: SESSION_MAX_AGE,
      path: "/",
    })
    return res
  }

  // ---------- signed-in actions ----------
  const denied = await requireAdmin(req)
  if (denied) return denied

  if (data.action === "list") {
    const k = await vpsPost<Keys>("/admin/passkey/keys", {}, 5000)
    if (!k.data.ok) return json({ error: "Serveur indisponible." }, 503)
    const devices = (k.data.keys ?? []).map((x) => ({
      id: x.id,
      device: x.device,
      created: x.created,
      lastUsed: x.lastUsed,
      valid: x.rpId === c.rpID && macOk(c.secret, x), // false after a password change: remove and add again
    }))
    return json({ enabled: c.enabled && !k.data.off, devices })
  }
  if (data.action === "remove") {
    // Works even when Face ID is switched off: a lost phone must always be removable.
    const r = await vpsPost("/admin/passkey/remove", { id: data.id }, 5000)
    return r.data.ok ? json({ ok: true }) : json({ error: "Serveur indisponible." }, 503)
  }
  if (!c.enabled) return json({ error: "Face ID n'est pas disponible." }, 404)

  if (data.action === "register-options") {
    const s = await vpsPost<State>("/admin/passkey/state", { ip }, 5000)
    if (s.status !== 200 || !s.data.ok) return json({ error: "Serveur indisponible." }, 503)
    if (s.data.off) return json({ error: "Face ID n'est pas disponible." }, 404)
    if ((s.data.passwordFails ?? 0) >= PASSWORD_FAIL_LIMIT)
      return json({ error: "Trop de mauvais mots de passe. Attendez 15 minutes." }, 429)
    await new Promise((r) => setTimeout(r, 600)) // slows down guessing
    const matches = await adminPasswordMatches(data.password)
    if (matches === null) return json({ error: "Connexion non configurée." }, 500)
    if (!matches) {
      await vpsPost("/admin/passkey/fail", { kind: "password", ip }, 5000)
      return json({ error: "Mot de passe incorrect." }, 400)
    }
    const k = await vpsPost<Keys>("/admin/passkey/keys", {}, 5000)
    if (!k.data.ok) return json({ error: "Serveur indisponible." }, 503)
    const mine = (k.data.keys ?? []).filter((x) => x.rpId === c.rpID)
    if (mine.length >= MAX_DEVICES) return json({ error: "Maximum 10 appareils. Retirez-en un d'abord." }, 409)
    const options = await generateRegistrationOptions({
      rpName: "Elarain Admin",
      rpID: c.rpID,
      userName: "Elarain admin",
      userDisplayName: "Elarain admin",
      userID: new TextEncoder().encode(USER_ID),
      attestationType: "none",
      excludeCredentials: mine.map((x) => ({ id: x.credentialId, transports: x.transports as never })),
      authenticatorSelection: { residentKey: "required", userVerification: "required" },
    })
    const ch = await vpsPost<{ id?: string }>("/admin/passkey/challenge-new", { kind: "register", challenge: options.challenge, ip })
    if (!ch.data.ok || !ch.data.id) return json({ error: "Réessayez." }, 503)
    return json({ challengeId: ch.data.id, options })
  }

  // register-verify
  const ch = await vpsPost<{ challenge?: string }>("/admin/passkey/challenge-take", { id: data.challengeId, kind: "register" })
  if (!ch.data.ok || !ch.data.challenge) return json({ error: "Trop long. Recommencez." }, 400)
  try {
    const v = await verifyRegistrationResponse({
      response: data.response as unknown as Parameters<typeof verifyRegistrationResponse>[0]["response"],
      expectedChallenge: ch.data.challenge,
      expectedOrigin: c.origins,
      expectedRPID: c.rpID,
      requireUserVerification: true,
    })
    if (!v.verified || !v.registrationInfo) return json({ error: "Face ID n'a pas pu être ajouté. Réessayez." }, 400)
    const cred = v.registrationInfo.credential
    const publicKey = Buffer.from(cred.publicKey).toString("base64url")
    const add = await vpsPost("/admin/passkey/add", {
      record: {
        rpId: c.rpID,
        credentialId: cred.id,
        publicKey,
        counter: cred.counter,
        transports: cred.transports ?? [],
        device: deviceName(req.headers.get("user-agent") ?? ""),
        mac: macOf(c.secret, c.rpID, cred.id, publicKey),
      },
    })
    if (add.data.ok) return json({ ok: true })
    if (add.data.error === "exists") return json({ error: "Cet appareil est déjà ajouté." }, 409)
    if (add.data.error === "max") return json({ error: "Maximum 10 appareils. Retirez-en un d'abord." }, 409)
    return json({ error: "Enregistrement impossible. Réessayez." }, 503)
  } catch {
    return json({ error: "Face ID n'a pas pu être ajouté. Réessayez." }, 400)
  }
}
