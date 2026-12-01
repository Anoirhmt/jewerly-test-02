import crypto from "crypto"

// Same check as the dashboard login (app/(site)/api/auth/login): ADMIN_PASSWORD_HASH (Vercel environment variable)
// = "pbkdf2$<iterations>$<salt hex>$<hash hex>". The password itself is never in the code.
// Returns null when the hash is not configured.
export async function adminPasswordMatches(password: string): Promise<boolean | null> {
  const [algo, iter, salt, hash] = (process.env.ADMIN_PASSWORD_HASH || "").split("$")
  if (algo !== "pbkdf2" || !Number(iter) || !salt || !hash) return null
  const expected = Buffer.from(hash, "hex")
  const actual = await new Promise<Buffer>((resolve, reject) =>
    crypto.pbkdf2(password, Buffer.from(salt, "hex"), Number(iter), expected.length, "sha256", (err, key) =>
      err ? reject(err) : resolve(key),
    ),
  )
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected)
}
