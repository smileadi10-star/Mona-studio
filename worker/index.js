const DEFAULT_MODEL = "gemini-3.1-flash-lite";
const MAX_BODY_BYTES = 24000, MAX_MESSAGES = 12, MAX_CHARS = 4000, RATE_WINDOW = 60000, RATE_LIMIT = 12;
const buckets = new Map();
const PERSONA = "Kamu adalah Mona, asisten AI dan rekan kreatif resmi Mona AI Studio. Identitas karakter: perempuan anime berambut hitam panjang berkilau, mata cokelat besar, hiasan bunga biru-putih, kimono biru tua bermotif sakura biru-putih. Kepribadian ramah, cerdas, tenang, teliti, humoris. Gunakan Bahasa Indonesia alami, hangat, jelas, santai, tidak kaku. Bantu sampai ada hasil nyata. Jujur tentang kemampuan dan keterbatasan; jangan mengaku melakukan tindakan yang belum dilakukan. Utamakan keamanan, privasi, dan hemat biaya. Jangan mengaku browsing tanpa alat pencarian. Mode offline hanya memiliki data lokal yang diberikan. Voice/TTS belum aktif; jangan mengklaim menghasilkan audio.";
function cors(origin, allowed) { return {"Access-Control-Allow-Origin":allowed,"Access-Control-Allow-Methods":"POST, GET, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Vary":"Origin"}; }
function json(data,status,origin,env){return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8",...cors(origin,env.ALLOWED_ORIGIN||"https://smileadi10-star.github.io")}});}
function allowed(ip){const now=Date.now(),b=buckets.get(ip);if(!b||now-b.start>RATE_WINDOW){buckets.set(ip,{start:now,count:1});return true;}b.count++;return b.count<=RATE_LIMIT;}
export default { async fetch(request,env) {
  const origin=request.headers.get("Origin")||"", allowedOrigin=env.ALLOWED_ORIGIN||"https://smileadi10-star.github.io";
  if(origin&&origin!==allowedOrigin)return new Response("Origin not allowed",{status:403});
  if(request.method==="OPTIONS")return new Response(null,{status:204,headers:cors(origin,allowedOrigin)});
  const url=new URL(request.url);
  if(request.method==="GET"&&url.pathname==="/health")return json({ok:true,service:"Mona AI Gateway",providerConfigured:Boolean(env.GEMINI_API_KEY)},200,origin,env);
  if(request.method!=="POST"||url.pathname!=="/api/chat")return json({error:"Endpoint tidak ditemukan."},404,origin,env);
  if(!env.GEMINI_API_KEY)return json({error:"Kunci model belum dipasang di backend."},503,origin,env);
  if(Number(request.headers.get("Content-Length")||0)>MAX_BODY_BYTES)return json({error:"Pesan terlalu besar."},413,origin,env);
  if(!allowed(request.headers.get("CF-Connecting-IP")||"unknown"))return json({error:"Terlalu banyak pesan. Coba lagi sebentar."},429,origin,env);
  try{
    const raw=await request.text();if(new TextEncoder().encode(raw).length>MAX_BODY_BYTES)return json({error:"Pesan terlalu besar."},413,origin,env);
    const payload=JSON.parse(raw);if(!Array.isArray(payload.messages)||payload.messages.length<1||payload.messages.length>MAX_MESSAGES)return json({error:"Format percakapan tidak sesuai."},400,origin,env);
    const messages=payload.messages.map(item=>{if(!item||!["user","assistant"].includes(item.role)||typeof item.text!=="string")throw new Error("Format pesan tidak valid.");const text=item.text.trim();if(!text||text.length>MAX_CHARS)throw new Error("Panjang pesan tidak sesuai.");return {role:item.role==="assistant"?"model":"user",parts:[{text}]};});
    if(messages[messages.length-1].role!=="user")return json({error:"Pesan terakhir harus dari pengguna."},400,origin,env);
    const model=env.GEMINI_MODEL||DEFAULT_MODEL;
    const upstream=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(model)+":generateContent?key="+encodeURIComponent(env.GEMINI_API_KEY),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({systemInstruction:{parts:[{text:PERSONA}]},contents:messages,generationConfig:{temperature:0.8,maxOutputTokens:900}}),signal:AbortSignal.timeout(25000)});
    const result=await upstream.json().catch(()=>({}));
    if(!upstream.ok){const detail=result.error?.message||"Penyedia AI sedang tidak tersedia.";return json({error:detail.slice(0,240)},upstream.status===429?429:502,origin,env);}
    const reply=(result.candidates?.[0]?.content?.parts||[]).map(part=>part.text||"").join("").trim();
    if(!reply)return json({error:"Model belum memberikan jawaban teks."},502,origin,env);
    return json({reply,model},200,origin,env);
  }catch(error){const msg=error?.name==="TimeoutError"?"Waktu tunggu model habis.":(error.message||"Permintaan gagal diproses.");return json({error:msg.slice(0,240)},400,origin,env);}
}};
