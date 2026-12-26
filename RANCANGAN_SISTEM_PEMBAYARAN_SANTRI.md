RANCANGAN SISTEM PEMBAYARAN SANTRI

Dokumen Aturan Bisnis dan Kebutuhan Awal — Versi 1

Status: Dasar aturan bisnis yang telah disepakati
Bahasa: Indonesia
Mata uang: Rupiah (IDR)
Zona waktu: Asia/Jakarta

«Dokumen ini menjadi landasan pembahasan fitur dan penyusunan prompt pembangunan aplikasi. Bagian yang belum diputuskan ditandai sebagai BELUM DITENTUKAN dan tidak boleh diasumsikan oleh pengembang.»

---

1. TUJUAN DAN KONSEP APLIKASI

Aplikasi digunakan untuk mengelola pembayaran santri sekaligus pencatatan kas dan keuangan pesantren.

Tujuan utama:

- Mengelola data santri.
- Membuat dan mengelola tagihan bulanan serta nonbulanan.
- Mencatat pembayaran tunai dan transfer.
- Mengelola potongan, keringanan, dan tunggakan.
- Mencatat pemasukan selain pembayaran santri dan pengeluaran.
- Mencatat uang yang dipegang setiap petugas atau pengguna sesuai hak akses.
- Mencatat proses setoran dari Petugas ke Admin, kemudian Admin ke Pimpinan.
- Menyediakan laporan dan riwayat aktivitas.

Konsep Master Template

Setiap pesantren menggunakan instalasi terpisah:

- Project Supabase sendiri.
- Repository GitHub sendiri.
- Database dan penyimpanan sendiri.
- Identitas dan konfigurasi sendiri.

Data antarpesantren tidak boleh bercampur.

---

2. PENGGUNA DAN HAK AKSES

Terdapat tiga peran utama.

A. Pimpinan

- Melihat dashboard.
- Melihat data santri.
- Melihat tagihan dan tunggakan.
- Melihat transaksi.
- Melihat laporan.
- Melihat riwayat aktivitas.
- Menerima dan mengonfirmasi setoran dari Admin.

Pimpinan pada dasarnya hanya memiliki akses melihat data. Namun, Pimpinan memiliki izin khusus untuk mengonfirmasi penerimaan setoran.

B. Admin

- Mengelola data santri.
- Mengelola kelas dan kamar.
- Mengelola pengguna.
- Membuat dan mengatur tagihan.
- Mengatur potongan dan keringanan.
- Memantau pembayaran.
- Menyetujui atau menolak pembatalan transaksi.
- Menerima setoran dari Petugas.
- Menyerahkan setoran kepada Pimpinan dan mencatat prosesnya.
- Mengelola pemasukan lain dan pengeluaran sesuai kewenangan.

C. Petugas

- Mencari dan memilih santri.
- Melihat tagihan dan informasi pembayaran.
- Mencatat pembayaran.
- Melihat riwayat transaksi yang diperlukan.
- Mengajukan pembatalan transaksi dengan alasan.
- Mencatat dan mencocokkan uang yang dipegang dengan catatan aplikasi.
- Menyetorkan uang kepada Admin.

Hak akses harus benar-benar dibatasi melalui database, bukan hanya dengan menyembunyikan menu atau tombol pada tampilan.

---

3. PENGELOLAAN DATA SANTRI

A. Data utama santri

1. NIK — wajib.
2. NIS — dibuat otomatis, tetapi dapat diedit.
3. Nama lengkap — wajib.
4. Alamat.
5. Kelas.
6. Kamar.
7. Jenis kelamin — laki-laki/perempuan.
8. Tahun masuk — opsional.
9. Foto — wajib.
10. QR Code — dibuat otomatis.

Format NIS yang direncanakan:

Tiga huruf pertama nama lembaga tanpa spasi, menggunakan huruf kapital, diikuti komponen tanggal/waktu dan empat karakter unik.

Detail format final perlu dipastikan saat implementasi.

B. Pengelolaan kelas dan kamar

- Admin membuat dan mengelola daftar kelas dan kamar terlebih dahulu.
- Petugas memilih kelas dan kamar dari daftar saat menambahkan atau mengubah data santri.
- Admin dapat menambah, mengubah nama, atau menonaktifkan daftar kelas dan kamar.
- Daftar yang sama digunakan untuk menentukan sasaran tagihan dan potongan.
- Perubahan kelas atau kamar santri berlaku untuk penentuan tagihan berikutnya.
- Tagihan yang sudah ditugaskan tetap tersimpan sesuai penugasan saat dibuat.

C. Daftar dan detail santri

Tabel santri menampilkan:

- Foto.
- NIK.
- NIS.
- Nama.
- Alamat.
- Kelas.
- Kamar.
- Jenis kelamin.
- Tahun masuk.

Detail santri memiliki tiga bagian utama:

1. Profil.
2. Transaksi, yang terdiri dari tagihan/tunggakan dan riwayat transaksi.
3. Potongan, berisi riwayat potongan santri.

Pencarian dapat menggunakan nama, NIK, NIS, kelas, kamar, dan data terkait lainnya.

QR Code membantu menemukan santri dengan cepat, tetapi tidak boleh membocorkan informasi keuangan tanpa pemeriksaan hak akses.

D. Santri keluar atau lulus

- Santri diarsipkan.
- Santri tidak menerima tagihan baru.
- Tunggakan yang masih ada tetap disimpan.
- Riwayat transaksi dan potongan tetap tersedia.
- Data santri tidak dihapus permanen.

---

4. TAHUN AJARAN

Aplikasi memiliki pengaturan tahun ajaran aktif.

Tahun ajaran digunakan sebagai salah satu dasar pengelompokan tagihan dan laporan.

---

5. PENGELOLAAN JENIS TAGIHAN

Aplikasi memiliki tiga kelompok pengelolaan tagihan.

A. Tagihan bulanan

Tagihan yang berulang setiap bulan.

Data yang dikelola:

- ID tagihan.
- Nama tagihan.
- Tanggal jatuh tempo setiap bulan.
- Tanggal mulai kewajiban pembayaran.
- Nominal.
- Tanggal penonaktifan.
- Sasaran santri.
- Keterangan.

Tagihan bulanan dibentuk otomatis berdasarkan aturan aktif dan sasaran yang berlaku.

Jika tagihan dinonaktifkan:

- Sistem berhenti membentuk tagihan baru setelah tanggal efektif penonaktifan.
- Tagihan yang sudah terbentuk tetap tersimpan.
- Tunggakan tetap tersimpan dan tidak otomatis dihapus.

B. Katalog jenis tagihan nonbulanan

Katalog berisi jenis tagihan yang dapat digunakan berulang kali.

Contoh:

- Uang ujian.
- Uang daftar ulang.
- Uang kegiatan.
- Uang pembangunan.
- Uang perlengkapan.

Data yang dikelola:

- ID jenis tagihan.
- Nama.
- Nominal.
- Status aktif/nonaktif.
- Keterangan.

Jenis tagihan katalog belum menjadi kewajiban santri sebelum Admin membuat penugasan.

C. Penugasan tagihan nonbulanan

Admin memilih jenis tagihan dari katalog, kemudian menentukan:

- Nominal yang digunakan.
- Tanggal jatuh tempo.
- Sasaran santri.
- Keterangan.

Satu jenis tagihan katalog dapat digunakan pada beberapa penugasan berbeda.

D. Sasaran tagihan

Sasaran dapat berupa:

- Semua santri yang memenuhi ketentuan.
- Satu atau beberapa kamar.
- Satu atau beberapa kelas.
- Kombinasi kelas dan kamar.

Aturan pemilihan sasaran:

- Beberapa kamar dalam kategori kamar menggunakan logika ATAU (OR).
- Beberapa kelas dalam kategori kelas menggunakan logika ATAU (OR).
- Jika kelas dan kamar dipilih bersama, kategori kelas dan kategori kamar digabung menggunakan logika DAN (AND).

Contoh:

Kamar 1 ATAU Kamar 2 DAN Kelas 1.

Artinya, santri harus berada di salah satu dari dua kamar tersebut sekaligus berada di Kelas 1.

Perubahan kelas atau kamar santri berlaku untuk penentuan tagihan berikutnya. Penugasan tagihan yang sudah dibuat tidak dipindahkan atau diubah hanya karena santri pindah kelompok.

E. Santri baru

Untuk santri yang masuk di tengah bulan atau tahun ajaran:

- Admin menentukan tagihan yang berlaku bagi santri tersebut.
- Sistem menyediakan cara bagi Admin untuk menetapkan tagihan yang relevan.
- Sistem tidak boleh otomatis menganggap semua santri baru memiliki kewajiban yang sama tanpa mempertimbangkan keputusan Admin.

---

6. KENAIKAN ATAU PERUBAHAN NOMINAL TAGIHAN BULANAN

Aturan yang disepakati: penyesuaian otomatis tagihan yang sudah terbentuk, termasuk tagihan beberapa bulan ke depan.

Ketika Admin menaikkan nominal tagihan bulanan dan menentukan tanggal efektif:

1. Sistem menerapkan nominal baru pada tagihan yang terkena perubahan sesuai tanggal efektif.
2. Tagihan periode yang sudah terbentuk untuk bulan berjalan dan bulan-bulan mendatang yang termasuk cakupan perubahan dihitung ulang.
3. Pembayaran yang sudah diterima tidak dihapus atau diubah.
4. Jika pembayaran yang tercatat lebih kecil daripada nominal tagihan baru, tagihan otomatis berstatus DIBAYAR SEBAGIAN.
5. Selisihnya menjadi kekurangan atau kewajiban santri.
6. Jika pembayaran yang tercatat sama dengan nominal baru, tagihan tetap berstatus LUNAS.
7. Jika pembayaran yang tercatat lebih besar daripada nominal baru, sistem tidak boleh diam-diam menghapus atau mengubah catatan pembayaran. Penanganan kelebihan akibat penurunan nominal perlu aturan tersendiri.
8. Riwayat nominal sebelum dan sesudah perubahan, tanggal efektif, Admin yang melakukan perubahan, dan dampaknya harus tercatat.

Contoh kenaikan SPP

Santri telah membayar tiga bulan sekaligus dengan nominal lama Rp300.000 per bulan.

Kemudian Admin menaikkan SPP menjadi Rp350.000 per bulan.

Periode| Tagihan baru| Sudah dibayar| Kekurangan
Januari| Rp300.000| Rp300.000| Rp0
Februari| Rp350.000| Rp300.000| Rp50.000
Maret| Rp350.000| Rp300.000| Rp50.000

Total kekurangan: Rp100.000.

Januari tetap menggunakan nominal lama apabila tidak termasuk periode yang terkena tanggal efektif kenaikan.

Keringanan atas selisih kenaikan

Jika lembaga tidak ingin menagih selisih kenaikan untuk tagihan yang sudah dibuat atau sudah dibayar di muka:

- Admin dapat memberikan potongan atau keringanan pada tagihan terkait.
- Keringanan dapat menutup seluruh atau sebagian kekurangan.
- Keringanan harus tercatat sebagai potongan/keringanan, bukan menghapus riwayat kenaikan.
- Setelah keringanan diterapkan, sistem menghitung ulang sisa kewajiban.

---

7. POTONGAN DAN KERINGANAN

Jenis potongan:

1. Nominal tetap.
2. Persentase dari nominal awal tagihan.

Potongan dapat diberikan kepada individu maupun kelompok.

Data potongan:

- ID potongan.
- Jenis tagihan.
- Santri atau kelompok sasaran.
- Alamat, kelas, dan kamar jika sasaran perorangan.
- Tanggal mulai.
- Tanggal berakhir.
- Jenis potongan.
- Nilai potongan.
- Status aktif/nonaktif.

Aturan:

1. Satu santri hanya boleh memiliki satu potongan untuk satu tagihan.
2. Potongan tidak boleh melebihi nominal tagihan.
3. Potongan persentase dihitung dari nominal awal tagihan.
4. Jika potongan dinonaktifkan ketika tagihan bulan berjalan sudah terbentuk tetapi belum dibayar, tagihan tersebut kembali ke nominal normal.
5. Perubahan nominal kewajiban akibat pengaktifan atau penonaktifan potongan harus tercatat dalam riwayat.
6. Riwayat potongan tidak dihapus.

---

8. SISTEM PEMBAYARAN

Metode pembayaran:

- Tunai.
- Transfer.

Untuk pembayaran transfer, Petugas hanya mencatat pembayaran setelah memastikan uang benar-benar masuk.

Tidak ada alur konfirmasi pembayaran oleh wali santri.

A. Pembayaran sebagian

Santri diperbolehkan membayar secara bertahap.

Contoh:

Tagihan SPP: Rp500.000.

- Pembayaran pertama: Rp200.000.
- Pembayaran kedua: Rp100.000.
- Sisa kewajiban: Rp200.000.

Aturan:

- Pembayaran sebagian diperbolehkan.
- Sisa pembayaran tetap menjadi kewajiban.
- Tagihan yang melewati tanggal jatuh tempo otomatis masuk tunggakan.
- Pembayaran tidak boleh melebihi sisa kewajiban.
- Satu transaksi dapat digunakan untuk membayar beberapa tagihan.
- Alokasi pembayaran untuk masing-masing tagihan tidak boleh melebihi sisa tagihan tersebut.
- Setiap transaksi mencatat santri, Petugas, waktu, metode, nominal, dan rincian alokasi tagihan.
- Proses pencatatan harus mencegah pembayaran ganda dan menjaga konsistensi saldo.

B. Pembayaran beberapa bulan ke depan

- Petugas dapat memilih beberapa periode tagihan bulanan sekaligus.
- Setiap periode dicatat sebagai kewajiban/tagihan tersendiri.
- Pembayaran sekaligus dialokasikan ke periode-periode yang dipilih.
- Status lunas atau sebagian dihitung per periode.
- Jika nominal tagihan berubah kemudian, aturan pada Bagian 6 berlaku untuk tagihan periode mendatang yang sudah terbentuk.
- Sistem harus menampilkan dengan jelas periode yang sudah dibayar, dibayar sebagian, atau masih memiliki kekurangan.

C. Bukti pembayaran

Setiap transaksi berhasil menghasilkan bukti pembayaran yang berisi:

- Identitas dan logo pesantren.
- Nomor transaksi.
- Identitas santri.
- Tanggal pembayaran.
- Nama Petugas.
- Metode pembayaran.
- Rincian tagihan/periode.
- Nominal dibayar.
- Sisa kewajiban jika ada.

---

9. PEMBATALAN TRANSAKSI

Pembatalan tidak boleh dilakukan dengan menghapus transaksi begitu saja.

Alur:

1. Petugas memilih transaksi.
2. Petugas mengajukan pembatalan disertai alasan.
3. Admin memeriksa pengajuan.
4. Admin menyetujui atau menolak.
5. Jika disetujui, transaksi berstatus BATAL.
6. Kewajiban santri dikembalikan sesuai nominal transaksi yang dibatalkan.
7. Bukti transaksi lama tetap tersedia dan diberi status BATAL.

Pengajuan, alasan, keputusan, pelaku, dan waktunya harus tercatat.

Transaksi tidak dihapus permanen.

---

10. PEMASUKAN SELAIN PEMBAYARAN SANTRI DAN PENGELUARAN

Aplikasi juga harus dapat mencatat:

- Pemasukan pesantren selain pembayaran santri.
- Pengeluaran pesantren.

Setiap catatan setidaknya perlu memiliki:

- Tanggal.
- Kategori atau jenis.
- Keterangan.
- Nominal.
- Metode atau sumber/destinasi uang.
- Pencatat.
- Bukti transaksi jika tersedia.

Rincian kategori, alur persetujuan, dan batas hak akses untuk pemasukan/pengeluaran masih perlu dibahas.

---

11. KAS, PENCOCOKAN UANG, DAN SETORAN BERJENJANG

Aplikasi harus dapat membandingkan:

- Uang menurut catatan aplikasi.
- Uang yang benar-benar dipegang pengguna.
- Uang yang sudah diserahkan kepada pengguna berikutnya.
- Uang yang berada di rekening atau tempat penyimpanan lain, jika dicatat.

Setiap hak akses yang memegang uang perlu memiliki pencatatan saldo atau uang yang menjadi tanggung jawabnya dan fitur pencocokan dengan uang nyata.

A. Alur setoran

1. Petugas menyerahkan uang kepada Admin.
2. Admin menghitung dan mengonfirmasi penerimaan.
3. Admin menyerahkan uang kepada Pimpinan.
4. Pimpinan menghitung dan mengonfirmasi penerimaan.

B. Data serah terima

Setiap serah terima mencatat:

- Penyerah dan penerima.
- Tanggal dan waktu.
- Nominal menurut aplikasi.
- Nominal aktual yang diserahkan atau diterima.
- Selisih.
- Keterangan atau alasan selisih.
- Bukti atau catatan pendukung.

Pimpinan mendapat izin khusus untuk mengonfirmasi penerimaan setoran, meskipun secara umum perannya hanya melihat.

Uang tunai dan transfer harus dibedakan. Uang transfer yang masuk rekening tidak boleh dianggap sebagai uang tunai yang dipegang Petugas.

Rincian saldo awal, rekening/kas tujuan, siapa yang boleh mencatat pemasukan/pengeluaran, dan mekanisme koreksi selisih masih perlu dibahas.

---

12. REKAP KAS PETUGAS

Rekap minimal:

- Jumlah transaksi.
- Total pembayaran tunai.
- Total pembayaran transfer.
- Total pembayaran keseluruhan.
- Rekap per tanggal.
- Rekap per Petugas.

Rekap transaksi pembayaran berbeda dari proses serah terima/setoran. Keduanya harus dapat ditelusuri.

---

13. DASHBOARD, PEMBERITAHUAN, DAN LAPORAN

A. Dashboard

Dashboard menampilkan ringkasan sesuai peran, termasuk:

- Jumlah santri aktif.
- Total tagihan.
- Total pembayaran.
- Total tunggakan.
- Pembayaran hari ini.
- Grafik pembayaran.
- Ringkasan metode pembayaran.
- Aktivitas terbaru.
- Ringkasan kas dan setoran sesuai hak akses.

Dashboard Petugas berfokus pada pekerjaan dan transaksi miliknya.

B. Pemberitahuan

Pengingat jatuh tempo muncul di:

- Dashboard.
- Pemberitahuan di dalam aplikasi.

Integrasi WhatsApp belum menjadi bagian dari rancangan yang disepakati.

C. Laporan

Laporan yang direncanakan:

- Laporan pembayaran.
- Laporan tunggakan.
- Laporan tagihan.
- Laporan potongan/keringanan.
- Laporan transaksi batal.
- Laporan kas Petugas.
- Laporan pemasukan lain.
- Laporan pengeluaran.
- Laporan saldo kas dan pencocokan uang.
- Laporan setoran berjenjang.
- Laporan aktivitas pengguna.

Laporan dapat difilter berdasarkan tanggal, santri, kelas, kamar, jenis tagihan, Petugas, metode pembayaran, dan dimensi lain yang relevan.

Ekspor PDF dan Excel disetujui.

---

14. FITUR TAMBAHAN YANG TELAH DISETUJUI

1. Pencarian santri cepat dan QR.
2. Pencatatan pembayaran satu halaman.
3. Bukti pembayaran otomatis.
4. Rekap kas Petugas.
5. Penugasan tagihan massal.
6. Riwayat perubahan tagihan.
7. Laporan tunggakan otomatis.
8. Pembatalan transaksi dengan persetujuan.
9. Riwayat aktivitas pengguna.
10. Hak akses berdasarkan peran.
11. Satu transaksi untuk beberapa tagihan.
12. Pembayaran tunai dan transfer.
13. Filter data.
14. Status keuangan santri.
15. Ekspor PDF dan Excel.
16. Pengingat jatuh tempo.
17. Pengarsipan santri.
18. Pencadangan data.

---

15. PENGATURAN IDENTITAS DAN KONFIGURASI

Pengaturan yang direncanakan:

- Nama pesantren.
- Logo.
- Alamat.
- Tahun ajaran aktif.
- Daftar kelas.
- Daftar kamar.
- Pengguna dan hak akses.
- Pengaturan tagihan.

---

16. TEKNOLOGI DAN DESAIN YANG DIRENCANAKAN

A. Teknologi

Bagian| Teknologi
Frontend| HTML5, CSS3, JavaScript modern
Database| Supabase PostgreSQL
Login| Supabase Auth
Penyimpanan| Supabase Storage
Backend aman| Supabase RPC dan RLS
Hosting frontend| GitHub Pages
Pengalaman perangkat| PWA
Zona waktu| Asia/Jakarta
Bahasa| Indonesia
Mata uang| Rupiah (IDR)

Tidak boleh menanamkan service-role key atau rahasia server di frontend.

B. Desain

Palet warna:

- Deep Navy: "#071B3A"
- Gold: "#D4AF5F"
- Background: "#F5F7FA"

Pedoman tampilan:

- Mobile-first dan responsif.
- Mendukung HP, tablet, dan desktop.
- Kartu statistik dua kolom pada HP.
- Navigasi bawah pada HP.
- Dashboard desktop dapat memakai empat kolom jika ruang mencukupi.
- Tidak memakai carousel horizontal untuk kartu statistik utama.
- Animasi ringan dan konsisten.
- Memiliki tampilan loading, empty, success, dan error.
- Mendukung reduced motion.

---

17. KEAMANAN, AUDIT, DAN PENCADANGAN

Ketentuan wajib:

- RLS diberlakukan pada tabel yang berisi data aplikasi.
- Foto santri disimpan di storage privat.
- Riwayat transaksi tidak dihapus permanen.
- Perubahan tagihan, potongan, pembayaran, pembatalan, dan setoran harus dapat diaudit.
- Operasi pembayaran dan pembatalan harus menjaga konsistensi data.
- Sistem harus mencegah transaksi ganda.
- Backup data harus tersedia.
- Pengguna hanya dapat mengakses tindakan sesuai perannya.
- Perubahan nominal tagihan harus memiliki catatan sebelum dan sesudah perubahan.
- Pencocokan uang harus dapat ditelusuri berdasarkan pengguna dan periode.

---

18. HAL YANG BELUM DIPUTUSKAN DAN HARUS DIBAHAS PADA TAHAP FITUR

Daftar berikut sengaja dibiarkan terbuka agar tidak ada asumsi sepihak:

1. Rincian menu dan halaman final untuk setiap peran.
2. Kategori pemasukan selain pembayaran santri.
3. Kategori pengeluaran dan apakah memerlukan persetujuan.
4. Saldo awal kas Petugas, Admin, Pimpinan, dan rekening.
5. Apakah semua pemasukan/pengeluaran masuk ke alur setoran yang sama atau memiliki alur berbeda.
6. Mekanisme pencocokan uang: harian, setiap pergantian Petugas, atau sesuai kebutuhan.
7. Prosedur ketika uang aktual berbeda dari catatan aplikasi.
8. Penanganan penurunan nominal tagihan jika tagihan yang sudah dibayar lebih besar daripada nominal baru.
9. Detail tanggal efektif perubahan tagihan dan pilihan cakupan periode yang terkena perubahan.
10. Detail aturan pembentukan tagihan untuk santri baru yang ditentukan Admin.
11. Detail cetak/unduh bukti pembayaran dan laporan.
12. Detail pencadangan dan pemulihan data.
13. Detail kapasitas dan batas penggunaan Supabase.
14. Detail saldo dan perpindahan uang antarpengguna.
15. Prosedur koreksi transaksi keuangan selain pembatalan pembayaran.

---

CATATAN PENTING UNTUK AI PENGEMBANG

Dokumen ini merupakan sumber aturan bisnis awal.

AI atau pengembang yang melanjutkan proyek wajib mengikuti ketentuan berikut:

1. Jangan mengubah keputusan yang telah disepakati tanpa meminta persetujuan pengguna.
2. Jangan menganggap bagian BELUM DIPUTUSKAN sebagai izin untuk menentukan aturan sendiri.
3. Sebelum membuat kode, uraikan rancangan menu, alur pengguna, struktur data, dan dampak perubahan nominal/tagihan untuk ditinjau.
4. Jangan membuat data contoh atau dummy di lingkungan produksi.
5. Jangan mengklaim aplikasi telah diuji jika belum benar-benar diuji.
6. Jangan mengubah database atau project lama milik pengguna tanpa instruksi yang jelas.
7. Utamakan keamanan dan konsistensi transaksi.
8. Utamakan kemudahan penggunaan melalui HP.
9. Utamakan teknologi yang ringan dan biaya operasional yang hemat.
10. Berikan kode lengkap dan instruksi yang jelas karena pengguna masih dalam tahap belajar pemrograman.
11. Jangan menaruh kunci rahasia Supabase di frontend.
12. Semua perubahan uang harus memiliki jejak audit.
13. Jangan menghapus riwayat keuangan secara permanen.
14. Pastikan perhitungan pembayaran, tunggakan, potongan, dan setoran saling konsisten.

---

AKHIR DOKUMEN RANCANGAN V1

Dokumen ini akan dilanjutkan dengan pembahasan fitur, struktur menu, alur kerja, tampilan, dan detail operasional sebelum pembuatan prompt utama pembangunan aplikasi.
