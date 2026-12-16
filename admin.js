/* SpaQue - Dashboard admin
   Tugasnya hanya memantau dan menjalankan antrean:
   Terima -> Mulai layani -> Selesai, atau Batal.
   Perubahan langsung tampil di halaman Antrean pelanggan. */
(function () {
  "use strict";
  if (typeof bolehLanjut === "undefined" || !bolehLanjut) return;

  var S = SpaQue;
  S.pasangNavbarAdmin();

  var filter = "semua";

  function badge(status) {
    return '<span class="badge ' + status + '">' + S.LABEL_STATUS[status] + "</span>";
  }

  function namaPelanggan(p) {
    var u = S.cariPengguna(p.penggunaId);
    return u ? u.nama : "(dihapus)";
  }

  function tombolAksi(p) {
    var id = ' data-id="' + p.id + '"';
    var batal = '<button type="button" class="btn-kecil bahaya" data-aksi="batal"' + id + ">Batal</button>";
    if (p.status === "menunggu") return '<button type="button" class="btn-kecil" data-aksi="diterima"' + id + ">Terima</button>" + batal;
    if (p.status === "diterima") return '<button type="button" class="btn-kecil gelap" data-aksi="berlangsung"' + id + ">Mulai layani</button>" + batal;
    if (p.status === "berlangsung") return '<button type="button" class="btn-kecil" data-aksi="selesai"' + id + ">Selesai</button>" + batal;
    return '<span style="color:var(--muted)">—</span>';
  }

  function render() {
    var set = S.pengaturan();
    var hari = S.pesananHariIni();
    var aktif = hari.filter(function (p) { return p.status !== "batal"; });
    var jumlah = function (st) { return hari.filter(function (p) { return p.status === st; }).length; };

    document.getElementById("tgl-admin").textContent = S.tanggalPanjang(S.hariIni()) + "  ·  Ringkasan dan kendali antrean hari ini";
    document.getElementById("info-kapasitas").innerHTML =
      '<span class="chip">' + set.jumlahTerapis + " terapis</span>" +
      '<span class="chip">Buka ' + S.tampilJam(set.jamBuka) + " – " + S.tampilJam(set.jamTutup) + "</span>";

    /* Kartu ringkasan */
    var kartu = [
      ["Total antrean hari ini", aktif.length, jumlah("batal") + " dibatalkan", "var(--forest)"],
      ["Menunggu dan diterima", jumlah("menunggu") + jumlah("diterima"), "siap dijalankan", "#c79a2b"],
      ["Sedang berlangsung", jumlah("berlangsung"), "dari kapasitas " + set.jumlahTerapis + " terapis", "var(--sage)"],
      ["Selesai", jumlah("selesai"), "hari ini", "#9aa39b"]
    ];
    document.getElementById("stat-admin").innerHTML = kartu.map(function (k) {
      return '<div class="kartu-stat"><div class="label"><i style="background:' + k[3] + '"></i>' + k[0] + "</div>" +
        '<div class="isi"><span class="angka">' + k[1] + '</span><span class="ket">' + k[2] + "</span></div></div>";
    }).join("");

    /* Grafik per jam (pesanan tidak dibatalkan, berdasarkan jam mulai) */
    var buka = parseInt(set.jamBuka, 10), tutup = parseInt(set.jamTutup, 10);
    var hitung = {}, maks = 2;
    aktif.forEach(function (p) {
      var j = parseInt(p.jamMulai, 10);
      hitung[j] = (hitung[j] || 0) + 1;
      if (hitung[j] > maks) maks = hitung[j];
    });
    var jamSekarang = new Date().getHours();
    var tinggi = 190 - 28;
    var garis = "", kolom = "";
    var langkahGaris = maks <= 4 ? 1 : Math.ceil(maks / 4);
    for (var v = 0; v <= maks; v += langkahGaris) {
      garis += '<div class="garis' + (v === 0 ? " dasar" : "") + '" style="bottom:' + (v / maks * tinggi) + 'px"><span>' + v + "</span></div>";
    }
    for (var j = buka; j < tutup; j++) {
      var n = hitung[j] || 0;
      kolom += '<div class="kolom">' + (n ? '<div class="batang' + (j === jamSekarang ? " kini" : "") + '" style="height:' + (n / maks * tinggi) + 'px"><b>' + n + "</b></div>" : "") +
        '<span class="jam">' + S.dua(j) + ".00</span></div>";
    }
    document.getElementById("grafik").innerHTML = garis + '<div class="kolom-wrap">' + kolom + "</div>";

    /* Aksi cepat */
    var dilayani = S.sedangDilayani();
    var tunggu = S.daftarTunggu();
    var berikut = tunggu.filter(function (p) { return p.status === "diterima"; })[0] || tunggu[0];
    var cepat = '<p class="label-kecil">SEDANG DILAYANI</p>';
    cepat += dilayani.length ? dilayani.map(function (p) {
      return '<div class="item-cepat"><b>' + S.esc(p.kode) + "</b><span>" + S.esc(namaPelanggan(p)) + '</span><button type="button" class="btn-kecil" data-aksi="selesai" data-id="' + p.id + '">Selesai</button></div>';
    }).join("") : '<p class="tidak-ada">Belum ada yang dilayani.</p>';
    cepat += '<p class="label-kecil">BERIKUTNYA</p>';
    cepat += berikut ? '<div class="item-cepat putih"><b>' + S.esc(berikut.kode) + "</b><span>" + S.esc(namaPelanggan(berikut)) + '</span>' +
      (berikut.status === "diterima"
        ? '<button type="button" class="btn-kecil gelap" data-aksi="berlangsung" data-id="' + berikut.id + '">Mulai layani</button>'
        : '<button type="button" class="btn-kecil" data-aksi="diterima" data-id="' + berikut.id + '">Terima</button>') + "</div>"
      : '<p class="tidak-ada">Tidak ada antrean menunggu.</p>';
    document.getElementById("aksi-cepat").innerHTML = cepat;

    /* Filter dan tabel */
    var pilihan = ["semua"].concat(S.STATUS);
    document.getElementById("filter").innerHTML = pilihan.map(function (f) {
      return '<button type="button" class="chip-filter" data-filter="' + f + '" aria-pressed="' + (f === filter) + '">' + (f === "semua" ? "Semua" : S.LABEL_STATUS[f]) + "</button>";
    }).join("");

    var tampil = hari.filter(function (p) { return filter === "semua" || p.status === filter; });
    document.getElementById("isi-tabel").innerHTML = tampil.map(function (p) {
      return '<tr><td class="kode">' + S.esc(p.kode) + "</td><td>" + S.esc(namaPelanggan(p)) + "</td><td>" + S.esc(S.cariLayanan(p.layananId).nama) + "</td>" +
        "<td>" + S.rentangJam(p) + '</td><td class="redup">' + S.LABEL_JENIS[p.jenis] + "</td><td>" + badge(p.status) + '</td><td><div class="aksi">' + tombolAksi(p) + "</div></td></tr>";
    }).join("");
    var kosong = document.getElementById("tabel-kosong");
    kosong.classList.toggle("sembunyi", tampil.length > 0);
    if (!tampil.length && hari.length) kosong.querySelector("h3").textContent = "Tidak ada pesanan dengan status ini";
    if (!hari.length) kosong.querySelector("h3").textContent = "Belum ada pesanan hari ini";
  }

  /* Satu pendengar untuk semua tombol aksi dan filter */
  document.addEventListener("click", function (e) {
    var aksi = e.target.closest("[data-aksi]");
    if (aksi) {
      var hasil = S.ubahStatus(aksi.dataset.id, aksi.dataset.aksi);
      if (!hasil.ok) S.toast(hasil.pesan, "error");
      else S.toast(hasil.pesanan.kode + ": " + S.LABEL_STATUS[hasil.pesanan.status], "sukses");
      render();
      return;
    }
    var f = e.target.closest("[data-filter]");
    if (f) { filter = f.dataset.filter; render(); }
  });

  document.getElementById("isi-contoh").addEventListener("click", function () {
    S.isiDataContoh();
    S.toast("Data contoh untuk hari ini sudah diisi.", "sukses");
    render();
  });

  document.getElementById("hapus-semua").addEventListener("click", function () {
    if (!window.confirm("Hapus semua pesanan? Tindakan ini tidak bisa dibatalkan.")) return;
    S.hapusSemuaPesanan();
    S.toast("Semua pesanan dihapus.", "info");
    render();
  });

  S.perbarui(render);
})();
