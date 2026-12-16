const $ = s => document.querySelector(s);
const configured = window.supabase && window.SUPABASE_URL.startsWith("https://") &&
  !window.SUPABASE_URL.includes("YOUR-PROJECT") && window.SUPABASE_ANON_KEY &&
  !window.SUPABASE_ANON_KEY.includes("YOUR_");
const db = configured ? window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY) : null;
let reservations = [];
const rupiah = n => new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n || 0);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function say(el, text, error=false){el.textContent=text;el.className="form-message"+(error?" error":"");}
async function showSession(){
  if(!db){say($("#login-message"),"Supabase belum dikonfigurasi. Periksa config.js.",true);return;}
  const {data:{session}} = await db.auth.getSession();
  $("#login-panel").hidden=!!session; $("#dashboard").hidden=!session;
  if(session) await loadReservations();
}
$("#login-form").addEventListener("submit",async e=>{
  e.preventDefault(); if(!db)return;
  const f=new FormData(e.currentTarget);
  const {error}=await db.auth.signInWithPassword({email:f.get("email"),password:f.get("password")});
  if(error){say($("#login-message"),"Login gagal. Periksa email dan password admin.",true);return;}
  await showSession();
});
$("#logout").addEventListener("click",async()=>{await db.auth.signOut();await showSession();});
$("#refresh").addEventListener("click",loadReservations);
$("#search-booking").addEventListener("input",renderRows);
$("#status-filter").addEventListener("change",renderRows);

async function loadReservations(){
  say($("#admin-message"),"Memuat data...");
  const {data,error}=await db.from("reservations").select("*").order("created_at",{ascending:false});
  if(error){say($("#admin-message"),"Tidak dapat memuat data. Pastikan akun ini sudah didaftarkan sebagai admin pada tabel admin_users.",true);return;}
  reservations=data||[];say($("#admin-message"),`${reservations.length} reservasi ditemukan.`);renderRows();
}
function renderRows(){
  const query=$("#search-booking").value.toLowerCase();
  const status=$("#status-filter").value;
  const list=reservations.filter(r=>(!status||r.status===status)&&(`${r.customer_name} ${r.booking_code} ${r.phone}`).toLowerCase().includes(query));
  const tbody=$("#reservation-rows");
  if(!list.length){tbody.innerHTML='<tr><td colspan="7">Belum ada data reservasi yang sesuai.</td></tr>';return;}
  tbody.innerHTML=list.map(r=>`<tr>
    <td><b>${esc(r.booking_code)}</b><br>${esc(r.customer_name)}<br><small>${esc(r.phone)}</small></td>
    <td>${esc(r.visit_date)}</td><td>
  ${r.booking_type === "Tiket Anak-anak & Dewasa" ||
    r.booking_type === "Tiket Anak-anak" ||
    r.booking_type === "Tiket Dewasa"
    ? `${r.child_quantity ?? 0} anak-anak<br>${r.adult_quantity ?? 0} dewasa<br><small>Total ${r.quantity} orang</small>`
    : `${esc(r.booking_type)}<br>${r.quantity} orang`
  }
</td>
    <td>${rupiah(r.total_amount)}</td><td>${esc(r.payment_status)}<br>${r.payment_proof_path?`<button class="small-link" data-proof="${esc(r.payment_proof_path)}">Lihat bukti</button>`:"<small>Belum ada bukti</small>"}</td>
    <td><select class="row-status" data-id="${esc(r.id)}"><option ${r.status==="Menunggu pembayaran"?"selected":""}>Menunggu pembayaran</option><option ${r.status==="Menunggu verifikasi"?"selected":""}>Menunggu verifikasi</option><option ${r.status==="Dikonfirmasi"?"selected":""}>Dikonfirmasi</option><option ${r.status==="Ditolak"?"selected":""}>Ditolak</option></select></td>
    <td><button class="small-button save-status" data-id="${esc(r.id)}">Simpan</button></td>
  </tr>`).join("");
  tbody.querySelectorAll(".save-status").forEach(b=>b.addEventListener("click",()=>saveStatus(b.dataset.id)));
  tbody.querySelectorAll(".small-link").forEach(b=>b.addEventListener("click",()=>viewProof(b.dataset.proof)));
}
async function saveStatus(id){
  const select=document.querySelector(`.row-status[data-id="${CSS.escape(id)}"]`);
  const next=select.value;
  const paymentStatus=next==="Dikonfirmasi"?"Terverifikasi":next==="Ditolak"?"Ditolak":next==="Menunggu verifikasi"?"Menunggu verifikasi":"Belum dibayar";
  const {error}=await db.from("reservations").update({status:next,payment_status:paymentStatus}).eq("id",id);
  if(error){say($("#admin-message"),"Gagal menyimpan status. Periksa kebijakan database.",true);return;}
  say($("#admin-message"),"Status reservasi berhasil diperbarui.");await loadReservations();
}
async function viewProof(path){
  const {data,error}=await db.storage.from("payment-proofs").createSignedUrl(path,120);
  if(error){say($("#admin-message"),"Bukti pembayaran tidak dapat dibuka.",true);return;}
  window.open(data.signedUrl,"_blank","noopener");
}
showSession();
