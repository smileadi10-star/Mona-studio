/**
 * Mona AI Studio — email recovery relay.
 * Deploy as a Web App executing as the owner. Keep all Script Properties private.
 * Required Script Properties:
 *   MONA_SHARED_SECRET  (same random secret configured as Worker RECOVERY_SERVICE_SECRET)
 *   MONA_RECOVERY_EMAIL (owner recovery mailbox)
 */
const CODE_TTL_SECONDS = 600;
const COOLDOWN_SECONDS = 60;
const MAX_ATTEMPTS = 5;

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

function digest_(value) {
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    value,
    Utilities.Charset.UTF_8
  );
  return bytes.map(function (b) {
    return (b < 0 ? b + 256 : b).toString(16).padStart(2, "0");
  }).join("");
}

function safeEqual_(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function doPost(e) {
  const props = PropertiesService.getScriptProperties();
  const shared = props.getProperty("MONA_SHARED_SECRET") || "";
  const recoveryEmail = (props.getProperty("MONA_RECOVERY_EMAIL") || "").trim().toLowerCase();
  if (shared.length < 32 || !recoveryEmail) return json_({ ok: false, code: "NOT_CONFIGURED" });

  let body;
  try {
    body = JSON.parse(e && e.postData && e.postData.contents || "{}");
  } catch (_) {
    return json_({ ok: false, code: "BAD_REQUEST" });
  }
  if (!safeEqual_(String(body.secret || ""), shared)) {
    return json_({ ok: false, code: "UNAUTHORIZED" });
  }

  const cache = CacheService.getScriptCache();
  const action = String(body.action || "");

  if (action === "request_code") {
    if (cache.get("mona_recovery_cooldown")) {
      return json_({ ok: false, code: "RATE_LIMITED" });
    }
    const uuid = Utilities.getUuid() + Utilities.getUuid();
    const numeric = parseInt(digest_(uuid).slice(0, 12), 16) % 1000000;
    const code = String(numeric).padStart(6, "0");
    const salt = Utilities.getUuid();
    cache.put("mona_recovery_code", salt + ":" + digest_(salt + ":" + code), CODE_TTL_SECONDS);
    cache.put("mona_recovery_attempts", "0", CODE_TTL_SECONDS);
    cache.put("mona_recovery_cooldown", "1", COOLDOWN_SECONDS);

    try {
      GmailApp.sendEmail(
        recoveryEmail,
        "Kode pemulihan Mona AI Studio",
        "Kode pemulihan Admin Mona AI Studio: " + code +
          "\n\nKode berlaku 10 menit dan hanya dapat digunakan sekali. " +
          "Jangan bagikan kode ini kepada siapa pun. Jika Anda tidak meminta kode ini, abaikan email ini."
      );
    } catch (_) {
      cache.remove("mona_recovery_code");
      cache.remove("mona_recovery_attempts");
      return json_({ ok: false, code: "EMAIL_SEND_FAILED" });
    }
    return json_({ ok: true, expiresIn: CODE_TTL_SECONDS });
  }

  if (action === "verify_code") {
    const supplied = String(body.code || "").trim();
    if (!/^\d{6}$/.test(supplied)) return json_({ ok: false, code: "INVALID_CODE" });
    const stored = cache.get("mona_recovery_code");
    if (!stored) return json_({ ok: false, code: "CODE_EXPIRED" });

    const attempts = Number(cache.get("mona_recovery_attempts") || "0") + 1;
    cache.put("mona_recovery_attempts", String(attempts), CODE_TTL_SECONDS);
    const parts = stored.split(":");
    const valid = parts.length === 2 && safeEqual_(digest_(parts[0] + ":" + supplied), parts[1]);
    if (!valid) {
      if (attempts >= MAX_ATTEMPTS) {
        cache.remove("mona_recovery_code");
        cache.remove("mona_recovery_attempts");
      }
      return json_({ ok: false, code: attempts >= MAX_ATTEMPTS ? "TOO_MANY_ATTEMPTS" : "INVALID_CODE" });
    }

    cache.remove("mona_recovery_code");
    cache.remove("mona_recovery_attempts");
    return json_({ ok: true, verified: true });
  }

  return json_({ ok: false, code: "UNKNOWN_ACTION" });
}
