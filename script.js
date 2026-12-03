const $ = (selector) => document.querySelector(selector);
const clientReady = window.supabase && window.SUPABASE_URL.startsWith("https://") &&
  !window.SUPABASE_URL.includes("YOUR-PROJECT") &&
  window.SUPABASE_ANON_KEY && !window.SUPABASE_ANON_KEY.includes("YOUR_");
const db = clientReady ? window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY) : null;
const PRICE = { "Tiket Masuk": Number(window.APP_CONFIG?.ticketPrice || 10000), "Paket Wisata": Number(window.APP_CONFIG?.packagePrice || 25000) };

function rupiah(value) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
}
function updateTotal() {
  const type = $("#booking-type").value;
  const quantity = Math.max(1, Number($('[name="quantity"]').value || 1));
  $("#estimated-total").textContent = rupiah((PRICE[type] || 0) * quantity);
}
$("#year").textContent = new Date().getFullYear();
const dateInput = $('[name="visit_date"]');
dateInput.min = new Date().toISOString().slice(0, 10);
$("#booking-type").addEventListener("change", updateTotal);
$('[name="quantity"]').addEventListener("input", updateTotal);
document.querySelectorAll(".choose-ticket").forEach(button => button.addEventListener("click", () => {
  $("#booking-type").value = button.dataset.kind === "package" ? "Paket Wisata" : "Tiket Masuk";
  updateTotal();
  $("#reservasi").scrollIntoView({ behavior: "smooth" });
}));
$("#close-dialog").addEventListener("click", () => $("#success-dialog").close());

$("#reservation-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = $("#form-message");
  const submit = $("#submit-booking");
  message.textContent = "";
  message.className = "form-message";
  if (!db) {
    message.textContent = "Koneksi Supabase belum diatur. Isi URL dan anon key di file config.js terlebih dahulu.";
    message.classList.add("error");
    return;
  }
  const form = event.currentTarget;
  const data = new FormData(form);
  const quantity = Number(data.get("quantity"));
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
    message.textContent = "Jumlah pengunjung harus antara 1 sampai 100.";
    message.classList.add("error"); return;
  }
  const visitDate = data.get("visit_date");
  if (visitDate < new Date().toISOString().slice(0, 10)) {
    message.textContent = "Tanggal kunjungan tidak boleh di masa lalu.";
    message.classList.add("error"); return;
  }
  const proof = $("#payment-proof").files[0];
  if (proof && (!["image/jpeg", "image/png", "image/webp"].includes(proof.type) || proof.size > 3 * 1024 * 1024)) {
    message.textContent = "Bukti transfer harus JPG, PNG, atau WEBP dan maksimal 3 MB.";
    message.classList.add("error"); return;
  }
  submit.disabled = true; submit.textContent = "Mengirim...";
  try {
    const bookingCode = "KR-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
    const reservationId = crypto.randomUUID();
    let proofPath = null;
    if (proof) {
      const ext = proof.name.split(".").pop().toLowerCase();
      proofPath = `${reservationId}/${crypto.randomUUID()}.${ext}`;
      const { error: uploadError } = await db.storage.from("payment-proofs").upload(proofPath, proof, { contentType: proof.type, upsert: false });
      if (uploadError) throw uploadError;
    }
    const row = {
      id: reservationId,
      booking_code: bookingCode,
      payment_proof_path: proofPath,
      payment_status: proofPath ? "Menunggu verifikasi" : "Belum dibayar",
      customer_name: String(data.get("customer_name")).trim(),
      phone: String(data.get("phone")).trim(),
      email: String(data.get("email") || "").trim() || null,
      visit_date: visitDate,
      booking_type: data.get("booking_type"),
      package_name: String(data.get("package_name") || "").trim() || null,
      quantity,
      unit_price: PRICE[data.get("booking_type")],
      total_amount: PRICE[data.get("booking_type")] * quantity,
      notes: String(data.get("notes") || "").trim() || null,
      status: "Menunggu pembayaran"
    };
    const { error } = await db.from("reservations").insert(row);
if (error) throw error;
$("#booking-code").textContent = bookingCode;
    if (error) throw error;
    $("#success-dialog").showModal();
    form.reset(); dateInput.min = new Date().toISOString().slice(0, 10); updateTotal();
  } catch (error) {
    console.error(error);
    message.textContent = "Reservasi belum berhasil dikirim. Periksa koneksi dan pengaturan database, lalu coba lagi.";
    message.classList.add("error");
  } finally {
    submit.disabled = false; submit.innerHTML = 'Kirim reservasi <span>→</span>';
  }
});
updateTotal();
