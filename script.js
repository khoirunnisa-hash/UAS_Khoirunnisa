let daftarAlat = [];
let dataPinjam = JSON.parse(localStorage.getItem("dataPinjam")) || [];

const form = document.getElementById("formPinjam");
const tabel = document.getElementById("tabelPinjam");
const pilihanAlat = document.getElementById("alat");

// Mengambil data alat menggunakan AJAX
$(document).ready(function () {
  $("#statusData").text("Memuat data alat...");

  $.ajax({
    url: "alat.json",
    method: "GET",
    dataType: "json",

    success: function (data) {
      daftarAlat = data;

      tampilkanAlat();
      isiPilihanAlat();

      $("#statusData").text("Data alat berhasil dimuat.");
    },

    error: function () {
      $("#statusData").text("Data alat gagal dimuat.");
    },
  });

  tampilkanPeminjaman();
});

// Menghitung stok yang tersedia
function hitungStok(id) {
  const alat = daftarAlat.find((item) => item.id === id);

  if (!alat) {
    return 0;
  }

  let jumlahDipinjam = 0;

  for (let data of dataPinjam) {
    if (data.idAlat !== id) {
      continue;
    }

    jumlahDipinjam += data.jumlah;
  }

  return alat.stok - jumlahDipinjam;
}

// Menampilkan katalog alat
function tampilkanAlat() {
  const kataKunci = $("#cariAlat").val().toLowerCase();
  const kategori = $("#filterKategori").val();

  $("#daftarAlat").empty();

  for (let alat of daftarAlat) {
    if (!alat.nama.toLowerCase().includes(kataKunci)) {
      continue;
    }

    if (kategori !== "semua" && alat.kategori !== kategori) {
      continue;
    }

    const stok = hitungStok(alat.id);

    let status = stok > 0 ? "Tersedia: " + stok : "Stok habis";

    let kartu = `
            <article class="card">
                <img src="${alat.gambar}" alt="${alat.nama}">

                <div class="card-body">
                    <span class="kategori">${alat.kategori}</span>

                    <h3>${alat.nama}</h3>

                    <p>${alat.spesifikasi}</p>

                    <span class="stok ${stok <= 0 ? "habis" : ""}">
                        ${status}
                    </span>

                    <button class="btn pilih-alat"
                        data-id="${alat.id}"
                        ${stok <= 0 ? "disabled" : ""}>
                        Pinjam Alat
                    </button>
                </div>
            </article>
        `;

    $("#daftarAlat").append(kartu);
  }

  if ($("#daftarAlat").children().length === 0) {
    $("#daftarAlat").append("<p>Alat yang dicari tidak ditemukan.</p>");
  }
}

// Mengisi pilihan alat pada formulir
function isiPilihanAlat() {
  const pilihanSebelumnya = pilihanAlat.value;

  pilihanAlat.innerHTML = '<option value="">Pilih alat</option>';

  for (let alat of daftarAlat) {
    const option = document.createElement("option");

    option.value = alat.id;
    option.textContent = alat.nama + " (Stok: " + hitungStok(alat.id) + ")";

    option.disabled = hitungStok(alat.id) <= 0;

    pilihanAlat.appendChild(option);
  }

  if (pilihanSebelumnya) {
    pilihanAlat.value = pilihanSebelumnya;
  }
}

// Event pencarian
$("#cariAlat").keyup(function () {
  tampilkanAlat();
});

$("#filterKategori").change(function () {
  tampilkanAlat();
});

// Event pada tombol yang dibuat secara dinamis
$("#daftarAlat").on("click", ".pilih-alat", function () {
  const id = $(this).data("id");

  $("#alat").val(id).trigger("change");

  bukaHalaman("peminjaman");
});

// Mengatur jumlah maksimal peminjaman
pilihanAlat.addEventListener("change", function () {
  const stok = hitungStok(Number(this.value));

  document.getElementById("jumlah").setAttribute("max", stok);
});

// Menampilkan notifikasi
function tampilkanPesan(teks, jenis) {
  $("#pesan")
    .stop(true, true)
    .removeClass("sukses error")
    .addClass(jenis)
    .text(teks)
    .fadeIn(300);
}

// Menentukan tanggal hari ini
const sekarang = new Date();

const hariIni =
  sekarang.getFullYear() +
  "-" +
  String(sekarang.getMonth() + 1).padStart(2, "0") +
  "-" +
  String(sekarang.getDate()).padStart(2, "0");

document.getElementById("tanggalPinjam").min = hariIni;
document.getElementById("tanggalKembali").min = hariIni;

document
  .getElementById("tanggalPinjam")
  .addEventListener("change", function () {
    document.getElementById("tanggalKembali").min = this.value || hariIni;
  });

// Memproses formulir peminjaman
form.addEventListener("submit", function (event) {
  event.preventDefault();

  const nama = document.getElementById("nama").value.trim();
  const nim = document.getElementById("nim").value.trim();
  const email = document.getElementById("email").value.trim();
  const telepon = document.getElementById("telepon").value.trim();
  const idAlat = Number(pilihanAlat.value);
  const jumlah = Number(document.getElementById("jumlah").value);
  const tanggalPinjam = document.getElementById("tanggalPinjam").value;
  const tanggalKembali = document.getElementById("tanggalKembali").value;
  const keperluan = document.getElementById("keperluan").value.trim();

  // Validasi input
  if (
    !nama ||
    !nim ||
    !email ||
    !telepon ||
    !idAlat ||
    !jumlah ||
    !tanggalPinjam ||
    !tanggalKembali ||
    !keperluan
  ) {
    tampilkanPesan("Semua kolom wajib diisi.", "error");
    return;
  }

  if (!/^[0-9]{12}$/.test(nim)) {
    tampilkanPesan("NIM harus terdiri dari 12 angka.", "error");
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    tampilkanPesan("Format email tidak valid.", "error");
    return;
  }

  if (!/^08[0-9]{8,11}$/.test(telepon)) {
    tampilkanPesan(
      "Nomor HP harus diawali 08 dan terdiri dari 10–13 angka.",
      "error",
    );
    return;
  }

  if (!Number.isInteger(jumlah) || jumlah < 1) {
    tampilkanPesan("Jumlah peminjaman tidak valid.", "error");
    return;
  }

  if (jumlah > hitungStok(idAlat)) {
    tampilkanPesan("Jumlah melebihi stok yang tersedia.", "error");
    return;
  }

  if (tanggalPinjam < hariIni) {
    tampilkanPesan("Tanggal peminjaman tidak boleh sebelum hari ini.", "error");
    return;
  }

  if (tanggalKembali < tanggalPinjam) {
    tampilkanPesan("Tanggal pengembalian tidak sesuai.", "error");
    return;
  }

  const alat = daftarAlat.find((item) => item.id === idAlat);

  if (!alat) {
    tampilkanPesan("Alat tidak ditemukan.", "error");
    return;
  }

  // Menambahkan data ke array
  const peminjaman = {
    id: Date.now(),
    nama: nama,
    nim: nim,
    email: email,
    telepon: telepon,
    idAlat: idAlat,
    namaAlat: alat.nama,
    jumlah: jumlah,
    tanggalPinjam: tanggalPinjam,
    tanggalKembali: tanggalKembali,
    keperluan: keperluan,
  };

  dataPinjam.push(peminjaman);

  simpanData();
  tampilkanPeminjaman();
  tampilkanAlat();

  form.reset();
  isiPilihanAlat();

  document.getElementById("tanggalKembali").min = hariIni;
  document.getElementById("jumlah").removeAttribute("max");

  tampilkanPesan("Peminjaman berhasil diajukan!", "sukses");
});

// Menyimpan data ke localStorage
function simpanData() {
  localStorage.setItem("dataPinjam", JSON.stringify(dataPinjam));
}

// Menampilkan riwayat peminjaman
function tampilkanPeminjaman() {
  tabel.innerHTML = "";

  if (dataPinjam.length === 0) {
    tabel.innerHTML = `
            <tr>
                <td colspan="8" class="kosong">
                    Belum ada data peminjaman.
                </td>
            </tr>
        `;

    return;
  }

  dataPinjam.forEach(function (data, index) {
    const baris = document.createElement("tr");

    const isi = [
      index + 1,
      data.nama,
      data.nim,
      data.namaAlat,
      data.jumlah,
      data.tanggalPinjam,
      data.tanggalKembali,
    ];

    for (let nilai of isi) {
      const kolom = document.createElement("td");

      kolom.textContent = nilai;
      baris.appendChild(kolom);
    }

    const aksi = document.createElement("td");
    const tombol = document.createElement("button");

    tombol.textContent = "Hapus";
    tombol.className = "hapus";
    tombol.dataset.id = data.id;

    aksi.appendChild(tombol);
    baris.appendChild(aksi);

    tabel.appendChild(baris);
  });
}

// Menghapus data menggunakan jQuery
$("#tabelPinjam").on("click", ".hapus", function () {
  const id = Number($(this).data("id"));

  if (confirm("Apakah kamu yakin ingin menghapus peminjaman ini?")) {
    dataPinjam = dataPinjam.filter((data) => data.id !== id);

    $(this).closest("tr").remove();

    simpanData();
    tampilkanPeminjaman();
    tampilkanAlat();
    isiPilihanAlat();

    pilihanAlat.dispatchEvent(new Event("change"));
  }
});

// Efek animasi pada panduan
$(".panduan-btn").click(function () {
  $(this).next(".panduan-isi").slideToggle(300);

  const ikon = $(this).find("span");

  if (ikon.text() === "+") {
    ikon.text("−");
  } else {
    ikon.text("+");
  }
});
// Navigasi halaman
let halamanAktif = "beranda";
let riwayatHalaman = [];

function bukaHalaman(halaman, simpanRiwayat = true) {
  if (simpanRiwayat && halaman !== halamanAktif) {
    riwayatHalaman.push(halamanAktif);
  }

  halamanAktif = halaman;

  if (halaman === "beranda") {
    $("main > section").show();
    $(".navigasi-kembali").hide();
  } else {
    $("main > section").hide();
    $("#" + halaman).fadeIn(250);
    $(".navigasi-kembali").show();
  }

  $("nav ul a").removeClass("active");

  $('nav ul a[href="#' + halaman + '"]').addClass("active");

  window.scrollTo({
    top: 0,
    behavior: "instant",
  });
}

$("nav a, .hero-text a").click(function (event) {
  event.preventDefault();

  const halaman = $(this).attr("href").substring(1);

  bukaHalaman(halaman);
});

// Tombol kembali
$("#btnKembali").click(function () {
  const sebelumnya = riwayatHalaman.pop() || "beranda";

  bukaHalaman(sebelumnya, false);
});

bukaHalaman("beranda", false);
