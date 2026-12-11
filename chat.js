"use strict";
(() => {
  const STORAGE_KEY = "mona-chat-history-v2";
  const $ = id => document.getElementById(id);
  const endpoint = typeof window.MONA_CONFIG?.chatEndpoint === "string" ? window.MONA_CONFIG.chatEndpoint.trim() : "";
  let history = [];
  let busy = false;
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (Array.isArray(parsed)) history = parsed.filter(x => x && ["user","assistant","system"].includes(x.role) && typeof x.text === "string" && typeof x.createdAt === "string").slice(-100);
  } catch (error) { console.warn("Mona Chat history:", error); }
  function persist() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(-100))); } catch (error) { console.warn("Mona Chat storage:", error); } }
  function add(role,text) { history.push({role,text,createdAt:new Date().toISOString()}); history=history.slice(-100); persist(); render(); }
  function render() {
    const box=$("chat-messages"); if(!box) return; box.replaceChildren();
    if(!history.length){const w=document.createElement("div");w.className="chat-welcome";const av=document.createElement("span");av.className="chat-avatar";av.textContent="M";const copy=document.createElement("div");const b=document.createElement("b");b.textContent="Halo, aku Mona.";const p=document.createElement("p");p.textContent="Aku siap menemani pekerjaan kreatifmu. Kirim pesan untuk memulai.";copy.append(b,p);w.append(av,copy);box.append(w);return;}
    history.forEach(item=>{const bubble=document.createElement("div");bubble.className="chat-message "+item.role;const body=document.createElement("div");body.textContent=item.text;bubble.append(body);const time=document.createElement("time");const date=new Date(item.createdAt);time.textContent=Number.isNaN(date.getTime())?"":date.toLocaleString("id-ID",{dateStyle:"short",timeStyle:"short"});bubble.append(time);box.append(bubble);});
    box.scrollTop=box.scrollHeight;
  }
  function status(message,error=false){const el=$("chat-engine-status");if(el){el.textContent=message;el.classList.toggle("chat-status-error",error);}}
  function setBusy(value){busy=value;const btn=$("chat-form")?.querySelector('button[type="submit"]');const input=$("chat-input");if(btn){btn.disabled=value;btn.textContent=value?"Mona berpikir...":"Kirim pesan ↑";}if(input)input.disabled=value;}
  async function askGateway(){
    if(!endpoint){add("system","Mona Core sudah disiapkan, tetapi alamat AI Gateway belum dikonfigurasi. Pesan belum dikirim ke layanan AI.");status("Gateway belum dikonfigurasi · Mode lokal",true);return;}
    const messages=history.filter(x=>x.role==="user"||x.role==="assistant").slice(-12).map(x=>({role:x.role,text:x.text}));
    setBusy(true);status("Menghubungkan ke Mona Core...");
    try{
      const response=await fetch(endpoint.replace(/\/$/,"")+"/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages})});
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(data.error||"Gateway menolak permintaan ("+response.status+").");
      if(typeof data.reply!=="string"||!data.reply.trim())throw new Error("Gateway mengirim jawaban kosong.");
      add("assistant",data.reply.trim());status("Terhubung · "+(data.model||"Mona Core"));
    }catch(error){console.error("Mona Gateway:",error);add("system","Maaf, Mona belum dapat menjawab. "+(error.message||"Periksa koneksi gateway."));status("Koneksi gateway bermasalah",true);}
    finally{setBusy(false);$("chat-input")?.focus();}
  }
  function init(){
    const form=$("chat-form"),input=$("chat-input"),clear=$("chat-clear");if(!form||!input||!clear)return;
    status(endpoint?"Gateway dikonfigurasi · siap diuji":"Gateway belum dikonfigurasi · Mode lokal");
    form.addEventListener("submit",async event=>{event.preventDefault();const message=input.value.trim();if(!message||busy)return;add("user",message);input.value="";await askGateway();});
    input.addEventListener("keydown",event=>{if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();form.requestSubmit();}});
    clear.addEventListener("click",()=>{if(busy)return;history=[];persist();render();});
    render();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
