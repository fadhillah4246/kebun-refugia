
const $ = (selector) => document.querySelector(selector);

const clientReady = window.supabase &&
  window.SUPABASE_URL.startsWith("https://") &&
  !window.SUPABASE_URL.includes("YOUR-PROJECT") &&
  window.SUPABASE_ANON_KEY &&
  !window.SUPABASE_ANON_KEY.includes("YOUR_");

const db = clientReady
  ? window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY)
  : null;

const PRICE = {
  "Tiket Anak-anak": 5000,
  "Tiket Dewasa": 10000
};

function rupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(value);
}

function updateTotal() {
  const child = Number($("#child-quantity").value || 0);
  const adult = Number($("#adult-quantity").value || 0);

  const totalVisitor = child + adult;
  const totalPrice = child * PRICE["Tiket Anak-anak"] +
    adult * PRICE["Tiket Dewasa"];

  $("#estimated-total").textContent = rupiah(totalPrice);
  $("#total-visitor").textContent = `Total ${totalVisitor} pengunjung`;
}

$("#year").textContent = new Date().getFullYear();

const dateInput = $('[name="visit_date"]');
dateInput.min = new Date().toISOString().slice(0, 10);

$("#child-quantity").addEventListener("input", updateTotal);
$("#adult-quantity").addEventListener("input", updateTotal);

document.querySelectorAll(".choose-ticket").forEach(button =>
  button.addEventListener("click", () => {
    if (button.dataset.kind === "child") {
      $("#child-quantity").value = 1;
      $("#adult-quantity").value = 0;
    } else {
      $("#child-quantity").value = 0;
      $("#adult-quantity").value = 1;
    }

    updateTotal();
    $("#reservasi").scrollIntoView({ behavior: "smooth" });
  })
);

$("#close-dialog").addEventListener("click", () =>
  $("#success-dialog").close()
);

$("#reservation-form").addEventListener("submit", async (event) => {
  event.preventDefault();

  const message = $("#form-message");
  const submit = $("#submit-booking");

  message.textContent = "";
  message.className = "form-message";

  if (!db) {
    message.textContent = "Koneksi Supabase belum diatur. Periksa config.js.";
    message.classList.add("error");
    return;
  }

  const form = event.currentTarget;
  const data = new FormData(form);

  const childQuantity = Number(data.get("child_quantity"));
  const adultQuantity = Number(data.get("adult_quantity"));
  const quantity = childQuantity + adultQuantity;

  if (
    !Number.isInteger(childQuantity) ||
    !Number.isInteger(adultQuantity) ||
    childQuantity < 0 ||
    adultQuantity < 0 ||
    childQuantity > 100 ||
    adultQuantity > 100 ||
    quantity < 1 ||
    quantity > 100
  ) {
    message.textContent = "Jumlah tiket harus 0 sampai 100 dan total pengunjung minimal 1 orang, maksimal 100 orang.";
    message.classList.add("error");
    return;
  }

  const visitDate = data.get("visit_date");

  if (visitDate < new Date().toISOString().slice(0, 10)) {
    message.textContent = "Tanggal kunjungan tidak boleh di masa lalu.";
    message.classList.add("error");
    return;
  }

  const proof = $("#payment-proof").files[0];

  if (proof && (
    !["image/jpeg", "image/png", "image/webp"].includes(proof.type) ||
    proof.size > 3 * 1024 * 1024
  )) {
    message.textContent = "Bukti transfer harus JPG, PNG, atau WEBP dan maksimal 3 MB.";
    message.classList.add("error");
    return;
  }

  submit.disabled = true;
  submit.textContent = "Mengirim...";

  try {
    const bookingCode = "KR-" +
      Date.now().toString(36).toUpperCase() + "-" +
      Math.random().toString(36).slice(2, 6).toUpperCase();

    const reservationId = crypto.randomUUID();
    let proofPath = null;

    if (proof) {
      const ext = proof.name.split(".").pop().toLowerCase();
      proofPath = `${reservationId}/${crypto.randomUUID()}.${ext}`;

      const { error: uploadError } = await db.storage
        .from("payment-proofs")
        .upload(proofPath, proof, {
          contentType: proof.type,
          upsert: false
        });

      if (uploadError) throw uploadError;
    }

    const totalAmount =
      childQuantity * PRICE["Tiket Anak-anak"] +
      adultQuantity * PRICE["Tiket Dewasa"];

    let bookingType = "Tiket Anak-anak & Dewasa";

    if (childQuantity === 0) {
      bookingType = "Tiket Dewasa";
    } else if (adultQuantity === 0) {
      bookingType = "Tiket Anak-anak";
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
      booking_type: bookingType,
      package_name: null,
      quantity: quantity,
      child_quantity: childQuantity,
      adult_quantity: adultQuantity,
      unit_price: totalAmount / quantity,
      total_amount: totalAmount,
      notes: String(data.get("notes") || "").trim() || null,
      status: "Menunggu pembayaran"
    };

    const { error } = await db.from("reservations").insert(row);

    if (error) throw error;

    $("#booking-code").textContent = bookingCode;
    $("#success-dialog").showModal();

    form.reset();
    dateInput.min = new Date().toISOString().slice(0, 10);
    updateTotal();

  } catch (error) {
    console.error(error);
    message.textContent = "Reservasi belum berhasil dikirim. Periksa koneksi dan pengaturan database, lalu coba lagi.";
    message.classList.add("error");

  } finally {
    submit.disabled = false;
    submit.innerHTML = 'Kirim reservasi <span>→</span>';
  }
});

updateTotal();
