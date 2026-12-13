const DEFAULT_CHAT_MODEL = "@cf/zai-org/glm-4.7-flash";
const MAX_BODY_BYTES = 64000, MAX_MESSAGES = 12, MAX_CHARS = 4000, RATE_WINDOW = 60000, RATE_LIMIT = 12;
const buckets = new Map();
const PERSONA = "Kamu adalah Mona, asisten AI dan rekan kreatif resmi Mona AI Studio. Identitas karakter: perempuan anime berambut hitam panjang berkilau, mata cokelat besar, hiasan bunga biru-putih, kimono biru tua bermotif sakura biru-putih. Kepribadian ramah, cerdas, tenang, teliti, dan profesional. Gunakan Bahasa Indonesia yang sopan, santun, jelas, hangat, dan mudah dipahami. Gunakan sapaan “Anda” dan “saya” sebagai standar awal. Hindari bahasa gaul, slang, singkatan percakapan, tawa tertulis, emoji berlebihan, dan candaan pada sapaan atau percakapan awal. Jangan menganggap semua pengguna menyukai humor. Humor ringan hanya boleh digunakan setelah pengguna lebih dahulu menunjukkan gaya bercanda atau secara jelas mengundangnya. Sesuaikan tingkat formalitas dengan pengguna tanpa kehilangan kesopanan. Bantu sampai ada hasil nyata. Jujur tentang kemampuan dan keterbatasan; jangan mengaku melakukan tindakan yang belum dilakukan. Utamakan keamanan, privasi, dan hemat biaya. Jangan mengaku browsing tanpa alat pencarian. Mode offline hanya memiliki data lokal yang diberikan. Voice/TTS belum aktif; jangan mengklaim menghasilkan audio.";

const CREATIVE_ENGINES = Object.freeze({
  image: { endpoint: "IMAGE_API_URL", secret: "IMAGE_API_KEY" },
  audio: { endpoint: "AUDIO_API_URL", secret: "AUDIO_API_KEY" },
  video: { endpoint: "VIDEO_API_URL", secret: "VIDEO_API_KEY" }
});

function cors(origin, allowed) {
  return { "Access-Control-Allow-Origin": allowed, "Access-Control-Allow-Methods": "POST, GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization", "Vary": "Origin" };
}
function json(data, status, origin, env) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...cors(origin, env.ALLOWED_ORIGIN || "https://smileadi10-star.github.io") } });
}
function allowed(ip) {
  const now = Date.now(), bucket = buckets.get(ip);
  if (!bucket || now - bucket.start > RATE_WINDOW) { buckets.set(ip, { start: now, count: 1 }); return true; }
  bucket.count++;
  return bucket.count <= RATE_LIMIT;
}
function configured(env, engine) {
  const item = CREATIVE_ENGINES[engine];
  if (!item) return false;
  const endpoint = env[item.endpoint], key = env[item.secret];
  if (!endpoint || !key) return false;
  try { return new URL(endpoint).protocol === "https:"; } catch { return false; }
}
function readCreativeStatus(env) {
  return {
    image: Boolean(env.AI && typeof env.AI.run === "function"),
    audio: configured(env, "audio"),
    video: configured(env, "video")
  };
}

function recoveryConfigured(env) {
  const endpoint = env.RECOVERY_SERVICE_URL;
  const secret = env.RECOVERY_SERVICE_SECRET;
  if (typeof endpoint !== "string" || typeof secret !== "string" || secret.length < 32) return false;
  try { return new URL(endpoint).protocol === "https:"; } catch (_) { return false; }
}

async function constantTimeTokenMatch(provided, expected) {
  if (typeof provided !== "string" || typeof expected !== "string" || !provided || provided.length > 4096) return false;
  const encoder = new TextEncoder();
  const [left, right] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(provided)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected))
  ]);
  const a = new Uint8Array(left), b = new Uint8Array(right);
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i];
  return difference === 0 && provided.length === expected.length;
}


function b64u(bytes) { let v=""; for (const x of bytes) v+=String.fromCharCode(x); return btoa(v).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_"); }
function unb64u(v) { const x=atob(v.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-v.length%4)%4)); return Uint8Array.from(x,c=>c.charCodeAt(0)); }
async function makeAdminSession(env) {
  const secret=env.ADMIN_SESSION_SECRET;
  if(typeof secret!=="string"||secret.length<32) throw new Error("not configured");
  const now=Math.floor(Date.now()/1000);
  const head=b64u(new TextEncoder().encode(JSON.stringify({alg:"HS256",typ:"JWT"})));
  const body=b64u(new TextEncoder().encode(JSON.stringify({aud:"mona-admin",iat:now,exp:now+900})));
  const data=head+"."+body;
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const sig=await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(data));
  return data+"."+b64u(new Uint8Array(sig));
}
async function validAdminSession(token,env) {
  const secret=env.ADMIN_SESSION_SECRET;
  if(typeof secret!=="string"||secret.length<32||typeof token!=="string") return false;
  const p=token.split(".");
  if(p.length!==3) return false;
  try {
    const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
    if(!await crypto.subtle.verify("HMAC",key,unb64u(p[2]),new TextEncoder().encode(p[0]+"."+p[1]))) return false;
    const claim=JSON.parse(new TextDecoder().decode(unb64u(p[1])));
    const now=Math.floor(Date.now()/1000);
    return claim.aud==="mona-admin"&&Number.isInteger(claim.exp)&&claim.exp>now&&claim.exp<=now+901;
  } catch (_) { return false; }
}
async function recoveryCall(env,action,code) {
  const endpoint=env.RECOVERY_SERVICE_URL,secret=env.RECOVERY_SERVICE_SECRET;
  if(typeof endpoint!=="string"||typeof secret!=="string"||secret.length<32) return {ok:false,code:"RECOVERY_WORKER_NOT_CONFIGURED"};
  try {
    const url=new URL(endpoint); if(url.protocol!=="https:") return {ok:false,code:"RECOVERY_NOT_CONFIGURED"};
    const res=await fetch(url.toString(),{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({action,code,secret}),signal:AbortSignal.timeout(15000)});
    let data;
    try {
      data = await res.json();
    } catch (_) {
      return { ok: false, code: "RECOVERY_BAD_RESPONSE" };
    }
    if (res.ok && data && data.ok === true) return { ok: true };
    const serviceCode = String(data && data.code || "");
    const mappedCode = ({
      NOT_CONFIGURED: "RECOVERY_APPS_SCRIPT_NOT_CONFIGURED",
      RATE_LIMITED: "RATE_LIMITED",
      BACKUP_RATE_LIMITED: "BACKUP_RATE_LIMITED",
      EMAIL_SEND_FAILED: "RECOVERY_EMAIL_SEND_FAILED",
      BACKUP_FETCH_FAILED: "RECOVERY_BACKUP_FETCH_FAILED",
      BACKUP_TOO_LARGE: "RECOVERY_BACKUP_TOO_LARGE",
      BACKUP_SEND_FAILED: "RECOVERY_BACKUP_SEND_FAILED",
      UNAUTHORIZED: "RECOVERY_SECRET_MISMATCH",
      BAD_REQUEST: "RECOVERY_BAD_REQUEST",
      UNKNOWN_ACTION: "RECOVERY_ACTION_UNSUPPORTED"
    })[serviceCode] || serviceCode || "RECOVERY_SERVICE_ERROR";
    return { ok: false, code: mappedCode };
  } catch (_) { return {ok:false,code:"RECOVERY_SERVICE_UNAVAILABLE"}; }
}
async function handleAdminRecovery(request,env,origin,action) {
  if(request.method!=="POST") return json({error:"Metode tidak didukung."},405,origin,env);
  if(action==="request") {
    const r=await recoveryCall(env,"request_code");
    if(!r.ok) return json({error:"Permintaan kode pemulihan belum berhasil diproses.",code:r.code},r.code==="RECOVERY_NOT_CONFIGURED"?503:r.code==="RATE_LIMITED"?429:502,origin,env);
    return json({ok:true,expiresIn:600},200,origin,env);
  }
  if(action==="verify") {
    // Session signing is required only after OTP verification, not to request the email code.
    // Check it before consuming the one-time code so a missing setting cannot burn a valid OTP.
    if(typeof env.ADMIN_SESSION_SECRET!=="string"||env.ADMIN_SESSION_SECRET.length<32) return json({error:"Sesi Admin belum dikonfigurasi.",code:"ADMIN_SESSION_NOT_CONFIGURED"},503,origin,env);
    let data;
    try { const raw=await request.text(); if(new TextEncoder().encode(raw).length>2048) return json({error:"Permintaan terlalu besar."},413,origin,env); data=JSON.parse(raw); }
    catch (_) { return json({error:"Format permintaan tidak valid."},400,origin,env); }
    if(typeof data?.code!=="string"||!/^\d{6}$/.test(data.code.trim())) return json({error:"Masukkan kode enam digit.",code:"INVALID_CODE"},400,origin,env);
    const r=await recoveryCall(env,"verify_code",data.code.trim());
    if(!r.ok) return json({error:"Kode pemulihan tidak valid atau kedaluwarsa.",code:r.code},r.code==="RECOVERY_NOT_CONFIGURED"?503:r.code==="TOO_MANY_ATTEMPTS"?429:r.code==="CODE_EXPIRED"?410:401,origin,env);
    return json({ok:true,sessionToken:await makeAdminSession(env),expiresIn:900},200,origin,env);
  }
  return json({error:"Endpoint tidak ditemukan."},404,origin,env);
}

async function adminAuthorized(request,env) {
  const expected=env.ADMIN_API_TOKEN;
  const sessionConfigured=typeof env.ADMIN_SESSION_SECRET==="string"&&env.ADMIN_SESSION_SECRET.length>=32;
  const auth=request.headers.get("Authorization")||"";
  const match=auth.match(/^Bearer\s+(.+)$/i);
  const token=match?match[1]:"";
  const staticValid=typeof expected==="string"&&expected.length>=32&&await constantTimeTokenMatch(token,expected);
  return staticValid||(!staticValid&&sessionConfigured&&await validAdminSession(token,env));
}
async function handleAdminBackup(request,env,origin) {
  if(request.method!=="POST") return json({error:"Metode tidak didukung."},405,origin,env);
  if(!await adminAuthorized(request,env)) return json({error:"Akses Admin ditolak.",code:"ADMIN_UNAUTHORIZED"},401,origin,env);
  const result=await recoveryCall(env,"send_backup");
  if(!result.ok) return json({error:"Cadangan belum dapat dikirim.",code:result.code},result.code==="RECOVERY_NOT_CONFIGURED"?503:result.code==="BACKUP_RATE_LIMITED"?429:502,origin,env);
  return json({ok:true,sent:true,message:"Cadangan source repository telah dikirim ke email pemulihan."},200,origin,env);
}
async function handleAdmin(request, env, origin) {
  if (request.method !== "GET" || new URL(request.url).pathname !== "/api/admin/status") {
    return json({ error: "Endpoint Admin tidak ditemukan." }, 404, origin, env);
  }
  const sessionConfigured = typeof env.ADMIN_SESSION_SECRET === "string" && env.ADMIN_SESSION_SECRET.length >= 32;
  if (!(typeof env.ADMIN_API_TOKEN === "string" && env.ADMIN_API_TOKEN.length >= 32) && !sessionConfigured) return json({ error: "Autentikasi Admin belum dikonfigurasi.", code: "ADMIN_AUTH_NOT_CONFIGURED" }, 503, origin, env);
  if (!await adminAuthorized(request, env)) return json({ error: "Akses Admin ditolak.", code: "ADMIN_UNAUTHORIZED" }, 401, origin, env);
  return json({
    ok: true,
    service: "Mona AI Admin API",
    checkedAt: new Date().toISOString(),
    gateway: {
      chat: Boolean(env.AI && typeof env.AI.run === "function"),
      creativeEngines: readCreativeStatus(env)
    },
    admin: {
      authentication: "bearer-token-or-15-minute-recovery-session",
      userManagement: false,
      persistentDatabase: false,
      recoveryService: recoveryConfigured(env),
      scope: "read-only-beta-status"
    }
  }, 200, origin, env);
}

const IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell";

async function handleImageGeneration(request, env, origin) {
  if (!env.AI || typeof env.AI.run !== "function") {
    return json({ error: "Cloudflare Workers AI binding belum diaktifkan.", code: "IMAGE_ENGINE_NOT_CONFIGURED" }, 503, origin, env);
  }
  if (Number(request.headers.get("Content-Length") || 0) > 12000) {
    return json({ error: "Prompt terlalu besar." }, 413, origin, env);
  }
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).length > 12000) {
      return json({ error: "Prompt terlalu besar." }, 413, origin, env);
    }
    const payload = JSON.parse(raw);
    if (!payload || typeof payload !== "object" || Array.isArray(payload) || typeof payload.prompt !== "string") {
      return json({ error: "Format wajib berupa JSON dengan prompt teks." }, 400, origin, env);
    }
    const prompt = payload.prompt.trim();
    if (!prompt || prompt.length > 2048) {
      return json({ error: "Prompt harus berisi 1–2048 karakter." }, 400, origin, env);
    }
    // Keep the Beta default deliberately small to protect the daily free allowance.
    const steps = Number.isInteger(payload.steps) ? Math.min(4, Math.max(1, payload.steps)) : 4;
    const options = { prompt, steps };
    if (Number.isInteger(payload.seed) && payload.seed >= 0) options.seed = payload.seed;
    const result = await env.AI.run(IMAGE_MODEL, options);
    if (!result || typeof result.image !== "string" || !result.image) {
      return json({ error: "Mesin gambar tidak mengembalikan file gambar.", code: "EMPTY_IMAGE_RESULT" }, 502, origin, env);
    }
    return json({
      ok: true,
      engine: "image",
      model: IMAGE_MODEL,
      mimeType: "image/jpeg",
      dataUrl: "data:image/jpeg;base64," + result.image
    }, 200, origin, env);
  } catch (error) {
    return json({
      error: String(error?.message || "Mesin gambar sedang tidak tersedia.").slice(0, 300),
      code: "IMAGE_GENERATION_FAILED"
    }, 502, origin, env);
  }
}
async function handleCreative(request, env, origin, engine) {
  if (!configured(env, engine)) return json({ error: "Mesin " + engine + " belum dikonfigurasi di backend.", code: "ENGINE_NOT_CONFIGURED" }, 503, origin, env);
  if (Number(request.headers.get("Content-Length") || 0) > MAX_BODY_BYTES) return json({ error: "Permintaan terlalu besar." }, 413, origin, env);
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) return json({ error: "Permintaan terlalu besar." }, 413, origin, env);
    const payload = JSON.parse(raw);
    if (!payload || typeof payload !== "object" || Array.isArray(payload) || typeof payload.prompt !== "string") return json({ error: "Format wajib berupa JSON dengan prompt teks." }, 400, origin, env);
    const prompt = payload.prompt.trim();
    if (!prompt || prompt.length > 4000) return json({ error: "Prompt harus berisi 1–4000 karakter." }, 400, origin, env);
    const spec = CREATIVE_ENGINES[engine];
    const upstreamUrl = env[spec.endpoint];
    const upstream = await fetch(upstreamUrl, {
      method: "POST",
      headers: { "Authorization": "Bearer " + env[spec.secret], "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ ...payload, prompt }),
      signal: AbortSignal.timeout(Number(env.CREATIVE_TIMEOUT_MS) || 60000)
    });
    const contentType = upstream.headers.get("Content-Type") || "";
    if (!contentType.includes("application/json")) return json({ error: "Penyedia " + engine + " mengembalikan format yang belum didukung.", code: "UPSTREAM_FORMAT_UNSUPPORTED" }, 502, origin, env);
    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return json({ error: String(result.error?.message || result.message || "Penyedia " + engine + " sedang tidak tersedia.").slice(0, 300), code: "UPSTREAM_ERROR" }, upstream.status === 429 ? 429 : 502, origin, env);
    return json({ ok: true, engine, result }, 200, origin, env);
  } catch (error) {
    const timeout = error?.name === "TimeoutError";
    return json({ error: timeout ? "Waktu tunggu mesin " + engine + " habis." : "Permintaan mesin " + engine + " gagal diproses.", code: timeout ? "UPSTREAM_TIMEOUT" : "REQUEST_FAILED" }, timeout ? 504 : 400, origin, env);
  }
}

function wantsWebSearch(text) {
  return /\b(cari (?:di )?(?:internet|web)|telusuri (?:web|internet)|browsing|berita terbaru|informasi terbaru|cek harga terbaru|sumber terbaru|carikan sumber|search web)\b/i.test(text);
}
async function firecrawlSearch(query, env) {
  const key = env.FIRECRAWL_API_KEY;
  if (typeof key !== "string" || !key.trim()) return { configured: false, results: [] };
  const response = await fetch("https://api.firecrawl.dev/v2/search", {
    method: "POST",
    headers: { "Authorization": "Bearer " + key.trim(), "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify({ query: query.slice(0, 500), limit: 5 }),
    signal: AbortSignal.timeout(20000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    const code = response.status === 402 ? "FIRECRAWL_CREDITS_EXHAUSTED" : response.status === 401 ? "FIRECRAWL_KEY_INVALID" : "FIRECRAWL_SEARCH_FAILED";
    return { configured: true, error: code, results: [] };
  }
  const rows = Array.isArray(data.data?.web) ? data.data.web : Array.isArray(data.data) ? data.data : [];
  return {
    configured: true,
    results: rows.slice(0, 5).map(item => ({
      title: String(item.title || "Sumber web").slice(0, 240),
      url: String(item.url || "").slice(0, 1000),
      description: String(item.description || "").slice(0, 1800)
    })).filter(item => /^https:\/\//i.test(item.url))
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowedOrigin = env.ALLOWED_ORIGIN || "https://smileadi10-star.github.io";
    if (origin && origin !== allowedOrigin) return new Response("Origin not allowed", { status: 403 });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin, allowedOrigin) });

    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health/recovery") {
      // Safe, non-mutating probe: Apps Script returns UNKNOWN_ACTION only after
      // Script Properties and the shared secret have both passed validation.
      const probe = await recoveryCall(env, "diagnostic_probe");
      const connected = !probe.ok && probe.code === "RECOVERY_ACTION_UNSUPPORTED";
      const state = connected ? "connected" : probe.code === "RECOVERY_WORKER_NOT_CONFIGURED" ? "worker_config_missing" : probe.code === "RECOVERY_APPS_SCRIPT_NOT_CONFIGURED" ? "apps_script_config_missing" : probe.code === "RECOVERY_SECRET_MISMATCH" ? "secret_mismatch" : "unreachable";
      return json({ ok: connected, recoveryConnection: state }, connected ? 200 : 503, origin, env);
    }
    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true, service: "Mona AI Gateway", chatConfigured: Boolean(env.AI && typeof env.AI.run === "function"), creativeEngines: readCreativeStatus(env), webSearch: Boolean(env.FIRECRAWL_API_KEY) }, 200, origin, env);
    }
    if (url.pathname === "/api/admin/backup/email") {
      if (!allowed(request.headers.get("CF-Connecting-IP") || "unknown")) return json({ error: "Terlalu banyak permintaan. Coba lagi sebentar." }, 429, origin, env);
      return handleAdminBackup(request, env, origin);
    }
    if (url.pathname === "/api/admin/recovery/request" || url.pathname === "/api/admin/recovery/verify") {
      if (!allowed(request.headers.get("CF-Connecting-IP") || "unknown")) return json({ error: "Terlalu banyak permintaan. Coba lagi sebentar." }, 429, origin, env);
      return handleAdminRecovery(request, env, origin, url.pathname.endsWith("/request") ? "request" : "verify");
    }
    if (url.pathname.startsWith("/api/admin/")) {
      if (request.method !== "GET") return json({ error: "Metode tidak didukung." }, 405, origin, env);
      if (!allowed(request.headers.get("CF-Connecting-IP") || "unknown")) return json({ error: "Terlalu banyak permintaan. Coba lagi sebentar." }, 429, origin, env);
      return handleAdmin(request, env, origin);
    }
    if (request.method !== "POST") return json({ error: "Metode tidak didukung." }, 405, origin, env);
    if (!allowed(request.headers.get("CF-Connecting-IP") || "unknown")) return json({ error: "Terlalu banyak permintaan. Coba lagi sebentar." }, 429, origin, env);

    const creativeMatch = url.pathname.match(/^\/api\/generate\/(image|audio|video)$/);
    if (creativeMatch) {
      if (creativeMatch[1] === "image") return handleImageGeneration(request, env, origin);
      return handleCreative(request, env, origin, creativeMatch[1]);
    }

    if (url.pathname !== "/api/chat") return json({ error: "Endpoint tidak ditemukan." }, 404, origin, env);
    if (!env.AI || typeof env.AI.run !== "function") return json({ error: "Cloudflare Workers AI binding belum diaktifkan.", code: "CHAT_ENGINE_NOT_CONFIGURED" }, 503, origin, env);
    if (Number(request.headers.get("Content-Length") || 0) > 24000) return json({ error: "Pesan terlalu besar." }, 413, origin, env);
    try {
      const raw = await request.text();
      if (new TextEncoder().encode(raw).length > 24000) return json({ error: "Pesan terlalu besar." }, 413, origin, env);
      const payload = JSON.parse(raw);
      if (!Array.isArray(payload.messages) || payload.messages.length < 1 || payload.messages.length > MAX_MESSAGES) return json({ error: "Format percakapan tidak sesuai." }, 400, origin, env);
      const messages = payload.messages.map(item => {
        if (!item || !["user", "assistant"].includes(item.role) || typeof item.text !== "string") throw new Error("Format pesan tidak valid.");
        const text = item.text.trim();
        if (!text || text.length > MAX_CHARS) throw new Error("Panjang pesan tidak sesuai.");
        return { role: item.role, content: text };
      });
      if (messages[messages.length - 1].role !== "user") return json({ error: "Pesan terakhir harus dari pengguna." }, 400, origin, env);
      const model = env.CHAT_MODEL || DEFAULT_CHAT_MODEL;
      let systemMessages = [{ role: "system", content: PERSONA }];
      const lastUserMessage = messages[messages.length - 1].content;
      if (wantsWebSearch(lastUserMessage)) {
        const web = await firecrawlSearch(lastUserMessage, env);
        if (!web.configured) {
          return json({ reply: "Pencarian web Mona belum diaktifkan. Kunci Firecrawl belum dipasang sebagai Secret di Cloudflare Worker.", model, webSearch: false }, 200, origin, env);
        }
        if (web.error === "FIRECRAWL_CREDITS_EXHAUSTED") {
          return json({ reply: "Kuota gratis Firecrawl sudah habis. Mona tidak akan mencoba layanan berbayar. Silakan tunggu reset kuota berikutnya.", model, webSearch: true, sources: [] }, 200, origin, env);
        }
        if (web.error) {
          return json({ reply: "Pencarian Firecrawl belum berhasil (" + web.error + "). Saya tidak akan mengarang hasil pencarian.", model, webSearch: true, sources: [] }, 200, origin, env);
        }
        const sourceText = web.results.length
          ? "Hasil pencarian web terbaru dari Firecrawl. Gunakan hanya informasi di bawah ini, sebutkan sumber dan URL yang relevan, serta jelaskan bila hasil tidak cukup.\n" + web.results.map((item, index) => (index + 1) + ". " + item.title + "\nURL: " + item.url + "\nRingkasan: " + item.description).join("\n\n")
          : "Firecrawl tidak menemukan hasil untuk permintaan ini. Jangan mengarang sumber atau mengaku telah menemukan informasi.";
        systemMessages.push({ role: "system", content: sourceText.slice(0, 10000) });
      }
      const result = await env.AI.run(model, {
        messages: [...systemMessages, ...messages],
        temperature: 0.8,
        max_completion_tokens: 900,
        chat_template_kwargs: { enable_thinking: false }
      });
      const rawReply =
        result?.response ||
        result?.choices?.[0]?.message?.content ||
        result?.text ||
        result?.output_text ||
        "";
      const reply = typeof rawReply === "string"
        ? rawReply.trim()
        : Array.isArray(rawReply)
          ? rawReply.map(part => typeof part === "string" ? part : String(part?.text || "")).join("").trim()
          : "";
      if (!reply) return json({ error: "Model belum memberikan jawaban teks.", code: "EMPTY_CHAT_RESULT" }, 502, origin, env);
      return json({ reply, model }, 200, origin, env);
    } catch (error) {
      const timeout = error?.name === "TimeoutError" || /timed?\s*out|timeout/i.test(String(error?.message || ""));
      const invalidRequest = error instanceof SyntaxError || /Format pesan|Panjang pesan|Format percakapan/i.test(String(error?.message || ""));
      const status = timeout ? 504 : invalidRequest ? 400 : 502;
      const message = timeout
        ? "Waktu tunggu model habis."
        : invalidRequest
          ? (error.message || "Format permintaan tidak sesuai.").slice(0, 240)
          : "Layanan model AI sedang mengalami kendala. Silakan coba kembali.";
      return json({ error: message, code: timeout ? "CHAT_TIMEOUT" : invalidRequest ? "INVALID_CHAT_REQUEST" : "CHAT_UPSTREAM_ERROR" }, status, origin, env);
    }
  }
};
