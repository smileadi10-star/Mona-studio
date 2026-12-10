const $ = (id) => document.getElementById(id);
const pageNames = {dashboard:"Dashboard",image:"Image Studio",video:"Video Studio",audio:"Audio Studio",story:"Story Studio",library:"Media Library",tools:"SDK & Tools",settings:"Pengaturan"};
const STORAGE_KEY = "mona-studio-projects-v1";
let currentMode = localStorage.getItem("mona-studio-mode") || "online";
let projects = loadProjects();

function loadProjects(){try{return JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]")}catch{return []}}
function saveProjects(){localStorage.setItem(STORAGE_KEY,JSON.stringify(projects));renderProjects()}
function showToast(message){const t=$("toast");t.textContent=message;t.classList.add("show");clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>t.classList.remove("show"),2500)}
function setMode(mode){currentMode=mode;localStorage.setItem("mona-studio-mode",mode);const online=mode==="online";$("mode-label").textContent=online?"MONA ONLINE":"MONA OFFLINE";$("mode-description").textContent=online?"Ruang kerja terhubung internet.":"Mode lokal: proyek tersimpan di perangkat."; $("mode-toggle").textContent=online?"Ganti ke Offline":"Ganti ke Online";$("connection-state").textContent=online&&navigator.onLine?"● Online":"● Lokal / Offline";$("connection-state").style.color=online&&navigator.onLine?"#72d7a6":"#e9bf79"}
function navigate(page){document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));$("page-"+page)?.classList.add("active");document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===page));$("page-title").textContent=pageNames[page]||"Dashboard";$("sidebar").classList.remove("open");window.scrollTo({top:0,behavior:"smooth"});if(page==="library")renderProjects()}
function addProject(kind,title,content){const project={id:Date.now().toString(),kind,title:title||"Proyek "+kind,content,created:new Date().toISOString()};projects.unshift(project);saveProjects();showToast("Proyek berhasil disimpan di perangkat.");navigate("library")}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function projectMarkup(p){const date=new Date(p.created).toLocaleDateString("id-ID",{day:"numeric",month:"short",year:"numeric"});return `<div class="project-row"><div><b>${escapeHTML(p.title)}</b><small>${escapeHTML(p.kind)} · ${date} · ${escapeHTML((p.content||"").slice(0,85))}</small></div><div class="project-actions"><button class="small-button" data-open="${p.id}">Lihat</button><button class="small-button delete-button" data-delete="${p.id}">Hapus</button></div></div>`}
function renderProjects(){const query=($("project-search")?.value||"").toLowerCase();const filtered=projects.filter(p=>(p.title+" "+p.kind+" "+p.content).toLowerCase().includes(query));$("all-projects").innerHTML=filtered.length?filtered.map(projectMarkup).join(""):'<div class="empty-state">Tidak ada proyek yang cocok atau belum ada proyek tersimpan.</div>';$("recent-projects").innerHTML=projects.length?projects.slice(0,3).map(projectMarkup).join(""):'<div class="empty-state">Belum ada proyek. Simpan ide pertamamu dari salah satu studio.</div>'}
document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.page)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.go)));
$("mode-toggle").addEventListener("click",()=>setMode(currentMode==="online"?"offline":"online"));
$("settings-mode").addEventListener("click",()=>setMode(currentMode==="online"?"offline":"online"));
$("menu-toggle").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
document.querySelectorAll(".save-project").forEach(b=>b.addEventListener("click",()=>{
 let kind=b.dataset.kind,title="",content="";
 if(kind==="Gambar"){title="Prompt gambar: "+($("image-prompt").value.trim().slice(0,35)||"Tanpa judul");content=$("image-prompt").value.trim()+"\nGaya: "+$("image-style").value}
 if(kind==="Video"){title=$("video-title").value.trim()||"Rencana video";content=$("video-scenes").value.trim()}
 if(kind==="Audio"){title=$("audio-title").value.trim()||"Naskah audio";content=$("audio-script").value.trim()}
 if(kind==="Cerita"){title=$("story-title").value.trim()||"Cerita baru";content=$("story-content").value.trim()}
 if(!content){showToast("Isi deskripsi terlebih dahulu.");return}addProject(kind,title,content)
}));
$("project-search").addEventListener("input",renderProjects);
document.addEventListener("click",e=>{
 const del=e.target.closest("[data-delete]");if(del){projects=projects.filter(p=>p.id!==del.dataset.delete);saveProjects();showToast("Proyek dihapus.");}
 const open=e.target.closest("[data-open]");if(open){const p=projects.find(x=>x.id===open.dataset.open);if(p){alert(p.title+"\n\n"+p.content)}}
});
$("export-data").addEventListener("click",()=>{const blob=new Blob([JSON.stringify({app:"Mona Studio",version:"0.1.0",projects},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="mona-studio-backup.json";a.click();URL.revokeObjectURL(a.href);showToast("Cadangan proyek diekspor.")});
$("import-data").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;try{const data=JSON.parse(await f.text());if(!Array.isArray(data.projects))throw Error();projects=[...data.projects,...projects];saveProjects();showToast("Cadangan berhasil diimpor.")}catch{showToast("File cadangan tidak valid.")}e.target.value=""});
$("clear-data").addEventListener("click",()=>{if(confirm("Hapus semua proyek Mona Studio dari browser ini? Ekspor cadangan dahulu jika diperlukan.")){projects=[];saveProjects();showToast("Data proyek dihapus.")}});
window.addEventListener("online",()=>setMode(currentMode));window.addEventListener("offline",()=>{$("connection-state").textContent="● Offline";$("connection-state").style.color="#e9bf79"});
setMode(currentMode);renderProjects();
if("serviceWorker" in navigator && location.protocol!=="file:"){window.addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js").catch(()=>{}))}
