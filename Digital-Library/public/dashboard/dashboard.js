 /*Profil*/
const user = JSON.parse(localStorage.getItem("user"));
let dataKategori = [];

 
 
 
 
 /* ============================================
       KONFIGURASI & KONSTANTA
       ============================================ */
    const ITEMS_PER_PAGE = 5;           // Jumlah item per halaman
    const DENDA_PER_HARI = 2000;        // Denda keterlambatan per hari
    const STORAGE_KEYS = {               // Key LocalStorage
        books: 'lib_books',
        members: 'lib_members',
        categories: 'lib_categories',
        borrowings: 'lib_borrowings',
        activities: 'lib_activities'
    };

    /* State untuk setiap halaman (pagination, search, filter) */
    const state = {
        buku: { page: 1, search: '', filterKategori: '', filterStatus: '' },
        anggota: { page: 1, search: '' },
        kategori: { page: 1, search: '' },
        peminjaman: { page: 1, search: '', filterStatus: '' },
        pengembalian: { page: 1, search: '' },
        riwayat: { page: 1, search: '' }
    };

    /* Judul halaman untuk navbar */
    const pageTitles = {
        dashboard: 'Dashboard',
        buku: 'Data Buku',
        anggota: 'Data Anggota',
        kategori: 'Data Kategori',
        peminjaman: 'Peminjaman',
        pengembalian: 'Pengembalian',
        riwayat: 'Riwayat Transaksi'
    };

    /* Referensi chart.js agar bisa di-destroy saat update */
    let chartKategori = null, chartStatus = null, chartAktivitas = null;

    /* ============================================
       FUNGSI UTILITAS UMUM
       ============================================ */

    /* Generate ID baru berdasarkan prefix dan data yang ada */
    function generateId(prefix, data) {
        if (!data || data.length === 0) return prefix + '001';
        const nums = data.map(d => {
            const n = d.id.replace(prefix, '');
            return parseInt(n) || 0;
        });
        const max = Math.max(...nums);
        return prefix + String(max + 1).padStart(3, '0');
    }

    /* Format tanggal ke format Indonesia (DD/MM/YYYY) */
    function formatTanggal(dateStr) {
        if (!dateStr) return '-';
        const d = new Date(dateStr);
        return d.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
    }

    /* Format mata uang Rupiah */
    function formatRupiah(num) {
        return 'Rp' + (num || 0).toLocaleString('id-ID');
    }

    /* Hitung selisih hari antara dua tanggal */
    function selisihHari(date1, date2) {
        const d1 = new Date(date1), d2 = new Date(date2);
        const diff = d2 - d1;
        return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
    }

    /* Escape HTML untuk mencegah XSS */
    function escapeHtml(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    /* ============================================
       FUNGSI AKSES DATA (LOCALSTORAGE)
       ============================================ */

    /* Mengambil data dari LocalStorage */
    function getData(key) {
        try {
            return JSON.parse(localStorage.getItem(key)) || [];
        } catch { return []; }
    }

    /* Menyimpan data ke LocalStorage */
    function saveData(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    }

    /* Shortcut untuk setiap entitas */
    function getBooks() { return getData(STORAGE_KEYS.books); }
    function saveBooks(d) { saveData(STORAGE_KEYS.books, d); }
    function getMembers() { return getData(STORAGE_KEYS.members); }
    function saveMembers(d) { saveData(STORAGE_KEYS.members, d); }
    function getCategories() { return getData(STORAGE_KEYS.categories); }
    function saveCategories(d) { saveData(STORAGE_KEYS.categories, d); }
    function getBorrowings() { return getData(STORAGE_KEYS.borrowings); }
    function saveBorrowings(d) { saveData(STORAGE_KEYS.borrowings, d); }
    function getActivities() { return getData(STORAGE_KEYS.activities); }
    function saveActivities(d) { saveData(STORAGE_KEYS.activities, d); }

    /* Menambah aktivitas baru */
    function addActivity(type, message) {
        const acts = getActivities();
        acts.unshift({ type, message, time: new Date().toISOString() });
        if (acts.length > 50) acts.length = 50; // Batasi 50 aktivitas terbaru
        saveActivities(acts);
    }

    /* ============================================
       FUNGSI UI UMUM
       ============================================ */

    /* Menampilkan toast notifikasi */
    function showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        const icons = { success: 'fa-check-circle', error: 'fa-times-circle', warning: 'fa-exclamation-triangle' };
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `<i class="fas ${icons[type] || icons.success}" style="font-size:18px"></i><span>${escapeHtml(message)}</span>`;
        container.appendChild(toast);
        /* Auto-hilang setelah 3 detik */
        setTimeout(() => {
            toast.style.animation = 'toastOut 0.4s ease forwards';
            setTimeout(() => toast.remove(), 400);
        }, 3000);
    }

    /* Menampilkan dialog konfirmasi (mengembalikan Promise) */
function showConfirm(title, message, okText = "Hapus", type = "delete") {

    return new Promise((resolve) => {

        document.getElementById("confirm-title").textContent = title;
        document.getElementById("confirm-message").textContent = message;

        const overlay = document.getElementById("confirm-overlay");
        const okBtn = document.getElementById("confirm-ok");
        const cancelBtn = document.getElementById("confirm-cancel");
        const icon = document.getElementById("confirm-icon");

        // Tulisan tombol
        okBtn.textContent = okText;

        if (type === "return") {

            icon.innerHTML = `<i class="fas fa-undo"></i>`;

            okBtn.className = "btn btn-success";

        } else {

            icon.innerHTML = `<i class="fas fa-trash-alt"></i>`;

            okBtn.className = "btn btn-danger";

        }

        overlay.classList.add("show");

        function cleanup() {

            overlay.classList.remove("show");

            okBtn.replaceWith(okBtn.cloneNode(true));
            cancelBtn.replaceWith(cancelBtn.cloneNode(true));

        }

        document.getElementById("confirm-ok")
            .addEventListener("click", () => {

                cleanup();
                resolve(true);

            });

        document.getElementById("confirm-cancel")
            .addEventListener("click", () => {

                cleanup();
                resolve(false);

            });

    });

};

    /* Menampilkan/menyembunyikan loading */
    function showLoading() { document.getElementById('loading-overlay').classList.add('show'); }
    function hideLoading() { document.getElementById('loading-overlay').classList.remove('show'); }

    /* Simpan dengan efek loading */
    async function saveWithLoading(fn) {
        showLoading();
        await new Promise(r => setTimeout(r, 350));
        fn();
        hideLoading();
    }

    /* Membuka modal */
    function openModal(title, bodyHtml, footerHtml) {
        document.getElementById('modal-title').textContent = title;
        document.getElementById('modal-body').innerHTML = bodyHtml;
        document.getElementById('modal-footer').innerHTML = footerHtml || '';
        document.getElementById('modal-overlay').classList.add('show');
    }

    /* Menutup modal */
    function closeModal() {
        document.getElementById('modal-overlay').classList.remove('show');
    }

    /* Merender komponen paginasi */
    function renderPagination(containerId, totalItems, currentPage, callback) {
        const container = document.getElementById(containerId);
        if (!container) return;
        const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);
        if (totalPages <= 1) { container.innerHTML = `<span class="pagination-info">Menampilkan ${totalItems} data</span><div></div>`; return; }
        const start = (currentPage - 1) * ITEMS_PER_PAGE + 1;
        const end = Math.min(currentPage * ITEMS_PER_PAGE, totalItems);
        let html = `<span class="pagination-info">Menampilkan ${start}-${end} dari ${totalItems} data</span><div class="pagination">`;
        /* Tombol sebelumnya */
        html += `<button class="page-btn" ${currentPage === 1 ? 'disabled' : ''} onclick="${callback}(${currentPage - 1})"><i class="fas fa-chevron-left"></i></button>`;
        /* Nomor halaman */
        for (let i = 1; i <= totalPages; i++) {
            if (totalPages > 7 && i > 2 && i < totalPages - 1 && Math.abs(i - currentPage) > 1) {
                if (i === 3 || i === totalPages - 2) html += `<span class="page-btn" style="border:none;cursor:default">...</span>`;
                continue;
            }
            html += `<button class="page-btn ${i === currentPage ? 'active' : ''}" onclick="${callback}(${i})">${i}</button>`;
        }
        /* Tombol berikutnya */
        html += `<button class="page-btn" ${currentPage === totalPages ? 'disabled' : ''} onclick="${callback}(${currentPage + 1})"><i class="fas fa-chevron-right"></i></button>`;
        html += '</div>';
        container.innerHTML = html;
    }

    /* Mendapatkan data yang sudah difilter dan dipaginasi */
    function paginate(data, page) {
        const start = (page - 1) * ITEMS_PER_PAGE;
        return data.slice(start, start + ITEMS_PER_PAGE);
    }

    /* ============================================
       NAVIGASI
       ============================================ */

    /* Navigasi ke halaman tertentu */
    function navigateTo(page) {
        /* Sembunyikan semua halaman */
        document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
        /* Tampilkan halaman yang dipilih */
        const target = document.getElementById('page-' + page);
        if (target) target.classList.add('active');
        /* Update sidebar active state */
        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
        const navItem = document.querySelector(`.nav-item[data-page="${page}"]`);
        if (navItem) navItem.classList.add('active');
        /* Update judul navbar */
        document.getElementById('navbar-title').textContent = pageTitles[page] || 'Dashboard';
        /* Tutup sidebar di mobile */
        closeMobileSidebar();
        /* Render konten halaman yang dipilih */
        switch (page) {
            case 'dashboard': renderDashboard(); break;
            case 'buku': renderBuku(); break;
            case 'anggota': renderAnggota(); break;
            case 'kategori': renderKategori(); break;
            case 'peminjaman': renderPeminjaman(); break;
            case 'pengembalian': renderPengembalian(); break;
            case 'riwayat': renderRiwayat(); break;
        }
    }

    /* Toggle sidebar (desktop: collapse, mobile: overlay) */
    function toggleSidebar() {
        if (window.innerWidth <= 1024) {
            document.getElementById('sidebar').classList.toggle('mobile-open');
            document.getElementById('sidebar-overlay').classList.toggle('show');
        } else {
            document.getElementById('sidebar').classList.toggle('collapsed');
            document.getElementById('main-wrapper').classList.toggle('expanded');
        }
    }

    /* Tutup sidebar di mobile */
    function closeMobileSidebar() {
        document.getElementById('sidebar').classList.remove('mobile-open');
        document.getElementById('sidebar-overlay').classList.remove('show');
    }

    /* Update tanggal di navbar */
    function updateNavbarDate() {
        const now = new Date();
        document.getElementById('navbar-date').textContent = now.toLocaleDateString('id-ID', {
            weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
        });
    }

    /* ============================================
       DASHBOARD
       ============================================ */

    /* Render seluruh komponen dashboard */
   async function renderDashboard() {

    const response = await fetch("http://localhost:3000/api/dashboard");
    const result = await response.json();

    if (!result.success) {

        showToast(result.message, "error");
        return;

    }

    const d = result.data;

    document.getElementById("stats-grid").innerHTML = `

        <div class="stat-card">
            <div class="stat-icon blue">
                <i class="fas fa-book"></i>
            </div>
            <div class="stat-info">
                <h3>${d.totalBuku}</h3>
                <p>Total Buku</p>
            </div>
        </div>

        <div class="stat-card">
            <div class="stat-icon cyan">
                <i class="fas fa-users"></i>
            </div>
            <div class="stat-info">
                <h3>${d.totalAnggota}</h3>
                <p>Total Anggota</p>
            </div>
        </div>

        <div class="stat-card">
            <div class="stat-icon indigo">
                <i class="fas fa-tags"></i>
            </div>
            <div class="stat-info">
                <h3>${d.totalKategori}</h3>
                <p>Total Kategori</p>
            </div>
        </div>

        <div class="stat-card">
            <div class="stat-icon orange">
                <i class="fas fa-book-open"></i>
            </div>
            <div class="stat-info">
                <h3>${d.totalDipinjam}</h3>
                <p>Buku Dipinjam</p>
            </div>
        </div>

        <div class="stat-card">
            <div class="stat-icon green">
                <i class="fas fa-book-bookmark"></i>
            </div>
            <div class="stat-info">
                <h3>${d.bukuTersedia ?? 0}</h3>
                <p>Buku Tersedia</p>
            </div>
        </div>

        <div class="stat-card">
            <div class="stat-icon purple">
                <i class="fas fa-rotate-left"></i>
            </div>
            <div class="stat-info">
                <h3>${d.totalDikembalikan}</h3>
                <p>Total Pengembalian</p>
            </div>
        </div>

    `;
await renderChartKategori();
await renderChartStatus();
await renderChartAktivitas();
await renderActivityList();
};

    /* Grafik batang: buku per kategori */
  async function renderChartKategori() {

    const response = await fetch("http://localhost:3000/api/dashboard/chart-kategori");
    const result = await response.json();

    if (!result.success) return;

    const ctx = document.getElementById("chart-kategori");

    if (chartKategori) chartKategori.destroy();

    const labels = result.data.map(item => item.nama_kategori);
    const data = result.data.map(item => item.jumlah);

    const colors = [
        "#1565C0",
        "#0D47A1",
        "#1976D2",
        "#2196F3",
        "#42A5F5",
        "#1E88E5",
        "#0097A7",
        "#00838F",
        "#006064",
        "#0277BD"
    ];

    chartKategori = new Chart(ctx, {
        type: "bar",
        data: {
            labels: labels,
            datasets: [{
                label: "Jumlah Buku",
                data: data,
                backgroundColor: data.map((_, i) => colors[i % colors.length]),
                borderRadius: 6,
                maxBarThickness: 50
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    });

};

    /* Grafik donut: status ketersediaan */
async function renderChartStatus() {

    const response = await fetch("http://localhost:3000/api/dashboard/chart-status");
    const result = await response.json();

    if (!result.success) return;

    const ctx = document.getElementById("chart-status");

    if (chartStatus) chartStatus.destroy();

    chartStatus = new Chart(ctx, {
        type: "doughnut",
        data: {
            labels: ["Tersedia", "Dipinjam"],
            datasets: [{
                data: [
                    result.data.tersedia,
                    result.data.dipinjam
                ],
                backgroundColor: [
                    "#2E7D32",
                    "#E65100"
                ],
                borderWidth: 0,
                spacing: 2
            }]
        },
        options: {
            responsive: true,
            cutout: "65%",
            plugins: {
                legend: {
                    position: "bottom",
                    labels: {
                        padding: 20,
                        usePointStyle: true,
                        pointStyle: "circle"
                    }
                }
            }
        }
    });

};

    /* Grafik garis: aktivitas peminjaman 6 bulan terakhir */
async function renderChartAktivitas() {

    const response = await fetch("http://localhost:3000/api/dashboard/chart-aktivitas");
    const result = await response.json();

    if (!result.success) return;

    const ctx = document.getElementById("chart-aktivitas");

    if (chartAktivitas) chartAktivitas.destroy();

    const months = [];
    const pinjamData = [];
    const kembaliData = [];

    const now = new Date();

    for (let i = 5; i >= 0; i--) {

        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);

        const bulan = d.getMonth();
        const tahun = d.getFullYear();

        months.push(
            d.toLocaleDateString("id-ID", {
                month: "short",
                year: "numeric"
            })
        );

        pinjamData.push(

            result.data.filter(item => {

                const t = new Date(item.tanggal_pinjam);

                return t.getMonth() === bulan &&
                       t.getFullYear() === tahun;

            }).length

        );

        kembaliData.push(

            result.data.filter(item => {

                if (!item.tanggal_dikembalikan) return false;

                const t = new Date(item.tanggal_dikembalikan);

                return t.getMonth() === bulan &&
                       t.getFullYear() === tahun;

            }).length

        );

    }

    chartAktivitas = new Chart(ctx, {

        type: "line",

        data: {

            labels: months,

            datasets: [

                {
                    label: "Peminjaman",
                    data: pinjamData,
                    borderColor: "#1565C0",
                    backgroundColor: "rgba(21,101,192,0.1)",
                    fill: true,
                    tension: 0.4,
                    pointRadius: 5,
                    pointBackgroundColor: "#1565C0"
                },

                {
                    label: "Pengembalian",
                    data: kembaliData,
                    borderColor: "#2E7D32",
                    backgroundColor: "rgba(46,125,50,0.1)",
                    fill: true,
                    tension: 0.4,
                    pointRadius: 5,
                    pointBackgroundColor: "#2E7D32"
                }

            ]

        },

        options: {

            responsive: true,

            scales: {

                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                },

                x: {
                    grid: {
                        display: false
                    }
                }

            },

            plugins: {

                legend: {

                    position: "bottom",

                    labels: {

                        padding: 20,
                        usePointStyle: true,
                        pointStyle: "circle"

                    }

                }

            }

        }

    });

};

    /* Render daftar aktivitas terbaru */
 async function renderActivityList() {

    const response = await fetch("http://localhost:3000/api/dashboard/aktivitas-terbaru");
    const result = await response.json();

    if (!result.success) return;

    const list = document.getElementById("activity-list");

    if (result.data.length === 0) {

        list.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-inbox"></i>
                <p>Belum ada aktivitas</p>
            </div>
        `;

        return;
    }

    list.innerHTML = result.data.map(a => {

        let dotClass = "borrow";
        let message = "";

        if (a.status === "Dipinjam") {

            dotClass = "borrow";
            message = `${escapeHtml(a.nama)} meminjam buku "${escapeHtml(a.judul)}"`;

        } else {

            dotClass = "return";
            message = `${escapeHtml(a.nama)} mengembalikan buku "${escapeHtml(a.judul)}"`;

        }

        const waktu = (a.tanggal_dikembalikan || a.tanggal_pinjam)
            .replace(" ", "T");
            console.log("WAKTU API :", waktu);
            console.log("DATE API  :", new Date(waktu));
            console.log("NOW       :", new Date());
            console.log("SELISIH(ms):", new Date() - new Date(waktu));
        const timeAgo = getTimeAgo(new Date(waktu));

        return `
            <li class="activity-item">
                <div class="activity-dot ${dotClass}"></div>

                <div>
                    <div class="activity-text">${message}</div>
                    <div class="activity-time">${timeAgo}</div>
                </div>

            </li>
        `;

    }).join("");

};

    /* Waktu relatif (misal: "5 menit yang lalu") */
    function getTimeAgo(date) {
        const now = new Date(), diff = now - date;
        const mins = Math.floor(diff / 60000);
        if (mins < 1) return 'Baru saja';
        if (mins < 60) return `${mins} menit yang lalu`;
        const hrs = Math.floor(mins / 60);
        if (hrs < 24) return `${hrs} jam yang lalu`;
        const days = Math.floor(hrs / 24);
        if (days < 30) return `${days} hari yang lalu`;
        return formatTanggal(date.toISOString().split('T')[0]);
    }

    /* ============================================
       DATA BUKU
       ============================================ */

    /* Render halaman data buku (tabel + paginasi) */
async function renderBuku() {

    const response = await fetch("http://localhost:3000/api/buku");
    const result = await response.json();

    let data = result.data || [];

    const s = state.buku;

    // SEARCH
    if (s.search) {

        const q = s.search.toLowerCase();

        data = data.filter(b =>
            ("BK" + String(b.id).padStart(5, "0")).toLowerCase().includes(q) ||
            b.judul.toLowerCase().includes(q) ||
            b.penulis.toLowerCase().includes(q) ||
            b.penerbit.toLowerCase().includes(q) ||
            String(b.tahun).includes(q) ||
            (b.nama_kategori ?? "").toLowerCase().includes(q)
        );

    }

    // FILTER KATEGORI
    if (s.filterKategori) {
        data = data.filter(b => b.kategori_id == s.filterKategori);
    }

    // FILTER STATUS
    if (s.filterStatus) {

        data = data.filter(b => {

            const status = b.stok > 0 ? "Tersedia" : "Habis";

            return status == s.filterStatus;

        });

    }

    const tbody = document.getElementById("tbody-buku");

    if (data.length == 0) {

        tbody.innerHTML = `
        <tr>
            <td colspan="9">
                Tidak ada data buku
            </td>
        </tr>
        `;

        return;

    }

    tbody.innerHTML = data.map((b) => {

        const status = b.stok > 0 ? "Tersedia" : "Habis";

        const badgeClass =
            status == "Tersedia"
                ? "badge-success"
                : "badge-danger";

        return `

        <tr>

            <td>BK${String(b.id).padStart(5,"0")}</td>

            <td>${b.judul}</td>

            <td>${b.penulis}</td>

            <td>${b.penerbit}</td>

            <td>${b.tahun}</td>

            <td>${b.nama_kategori ?? "-"}</td>

            <td>${b.stok}</td>

            <td>

                <span class="badge ${badgeClass}">
                    ${status}
                </span>

            </td>

            <td>

                <div class="action-btns">

                    <button
                        class="btn-action view"
                        onclick="detailBuku(${b.id})">
                        <i class="fas fa-eye"></i>
                    </button>

                    <button
                        class="btn-action edit"
                        onclick="editBuku(${b.id})">
                        <i class="fas fa-pen"></i>
                    </button>

                    <button
                        class="btn-action delete"
                        onclick="deleteBuku(${b.id})">
                        <i class="fas fa-trash"></i>
                    </button>

                </div>

            </td>

        </tr>

        `;

    }).join("");

};

    /* Update opsi dropdown kategori pada filter buku */
    function updateKategoriFilter() {
        const cats = getCategories();
        const sel = document.getElementById('filter-kategori-buku');
        const current = sel.value;
        sel.innerHTML = '<option value="">Semua Kategori</option>' + cats.map(c => `<option value="${c.id}" ${c.id === current ? 'selected' : ''}>${escapeHtml(c.nama)}</option>`).join('');
    }

    /* Pencarian realtime buku */
    function searchBuku(val) { state.buku.search = val; state.buku.page = 1; renderBuku(); }
    function filterBukuKategori(val) { state.buku.filterKategori = val; state.buku.page = 1; renderBuku(); }
    function filterBukuStatus(val) { state.buku.filterStatus = val; state.buku.page = 1; renderBuku(); }
    function goToBukuPage(p) { state.buku.page = p; renderBuku(); }

    /* Buka modal tambah buku */
async function openBukuModal(editId = null) {

    const isEdit = !!editId;
    let book = null;

    // Ambil data buku jika mode edit
    if (isEdit) {

        const response = await fetch("http://localhost:3000/api/buku");
        const result = await response.json();

        book = result.data.find(b => b.id == editId);

    }

    // Ambil data kategori dari database
    const responseKategori = await fetch("http://localhost:3000/api/kategori");
    const resultKategori = await responseKategori.json();

    const cats = resultKategori.data || [];

    // Buat option kategori
    const catOptions =
        '<option value="">Pilih Kategori</option>' +
        cats.map(c => `
            <option value="${c.id}"
                ${book && book.kategori_id == c.id ? "selected" : ""}>
                ${c.nama_kategori}
            </option>
        `).join("");

    const body = `
        <div class="form-row">

            <div class="form-group">
                <label>Judul <span class="required">*</span></label>
                <input
                    class="form-control"
                    id="f-buku-judul"
                    value="${book ? escapeHtml(book.judul) : ''}">
                <div class="form-error" id="err-buku-judul"></div>
            </div>

            <div class="form-group">
                <label>Penulis <span class="required">*</span></label>
                <input
                    class="form-control"
                    id="f-buku-penulis"
                    value="${book ? escapeHtml(book.penulis) : ''}">
                <div class="form-error" id="err-buku-penulis"></div>
            </div>

        </div>

        <div class="form-row">

            <div class="form-group">
                <label>Penerbit <span class="required">*</span></label>
                <input
                    class="form-control"
                    id="f-buku-penerbit"
                    value="${book ? escapeHtml(book.penerbit) : ''}">
                <div class="form-error" id="err-buku-penerbit"></div>
            </div>

            <div class="form-group">
                <label>Tahun Terbit <span class="required">*</span></label>
                <input
                    type="number"
                    class="form-control"
                    id="f-buku-tahun"
                    min="1900"
                    max="2099"
                    value="${book ? book.tahun : ''}">
                <div class="form-error" id="err-buku-tahun"></div>
            </div>

        </div>

        <div class="form-row">

            <div class="form-group">
                <label>Kategori <span class="required">*</span></label>
                <select class="form-control" id="f-buku-kategori">
                    ${catOptions}
                </select>
                <div class="form-error" id="err-buku-kategori"></div>
            </div>

            <div class="form-group">
                <label>Stok <span class="required">*</span></label>
                <input
                    type="number"
                    class="form-control"
                    id="f-buku-stok"
                    min="0"
                    value="${book ? book.stok : ''}">
                <div class="form-error" id="err-buku-stok"></div>
            </div>

        </div>
    `;

    const footer = `
        <button class="btn btn-outline" onclick="closeModal()">Batal</button>
        <button class="btn btn-primary" onclick="saveBuku('${editId || ''}')">
            <i class="fas fa-save"></i>
            ${isEdit ? "Update" : "Simpan"}
        </button>
    `;

    openModal(
        isEdit ? "Edit Buku" : "Tambah Buku Baru",
        body,
        footer
    );

};

    /* Validasi dan simpan buku */
async function saveBuku(editId = "") {

    const judul = document.getElementById("f-buku-judul").value.trim();
    const penulis = document.getElementById("f-buku-penulis").value.trim();
    const penerbit = document.getElementById("f-buku-penerbit").value.trim();
    const tahun = document.getElementById("f-buku-tahun").value.trim();
    const kategori_id = document.getElementById("f-buku-kategori").value;
    const stok = document.getElementById("f-buku-stok").value.trim();

    let valid = true;

    if (!judul) {
        showFieldError("err-buku-judul", "Judul wajib diisi");
        valid = false;
    } else {
        hideFieldError("err-buku-judul");
    }

    if (!penulis) {
        showFieldError("err-buku-penulis", "Penulis wajib diisi");
        valid = false;
    } else {
        hideFieldError("err-buku-penulis");
    }

    if (!penerbit) {
        showFieldError("err-buku-penerbit", "Penerbit wajib diisi");
        valid = false;
    } else {
        hideFieldError("err-buku-penerbit");
    }

    if (!tahun) {
        showFieldError("err-buku-tahun", "Tahun wajib diisi");
        valid = false;
    } else {
        hideFieldError("err-buku-tahun");
    }

    if (!kategori_id) {
        showFieldError("err-buku-kategori", "Kategori wajib dipilih");
        valid = false;
    } else {
        hideFieldError("err-buku-kategori");
    }

    if (stok === "" || parseInt(stok) < 0) {
        showFieldError("err-buku-stok", "Stok tidak valid");
        valid = false;
    } else {
        hideFieldError("err-buku-stok");
    }

    if (!valid) return;

    let url = "http://localhost:3000/api/buku";
    let method = "POST";

    if (editId) {
        url = `http://localhost:3000/api/buku/${editId}`;
        method = "PUT";
    }

    const response = await fetch(url, {

        method,

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({

            judul,
            penulis,
            penerbit,
            tahun,
            kategori_id,
            stok

        })

    });

    const result = await response.json();

    showToast(result.message);

    if (result.success) {

        closeModal();

        renderBuku();

    }

};

    /* Buka modal edit buku */
    function editBuku(id) { openBukuModal(id); };

    /* Hapus buku dengan konfirmasi */
  async function deleteBuku(id) {

    const response = await fetch("http://localhost:3000/api/buku");
    const result = await response.json();
    const book = result.data.find(b => b.id == id);
    if (!book) return;
    const ok = await showConfirm(
        "Hapus Buku",
        `Apakah Anda yakin ingin menghapus buku "${book.judul}"?`
    );
    if (!ok) return;
    console.log("lanjut hapus");
    console.log("Memanggil API delete");
    const hapus = await fetch(`http://localhost:3000/api/buku/${id}`, {
        method: "DELETE"
    });
    const hasil = await hapus.json();
    showToast(hasil.message);
    if (hasil.success) {
        renderBuku();
    }
};

    /* Tampilkan detail buku */
async function detailBuku(id) {

    const response = await fetch("http://localhost:3000/api/buku");
    const result = await response.json();

    const b = result.data.find(x => x.id == id);

    if (!b) return;

    const status = b.stok > 0 ? "Tersedia" : "Habis";
    const badgeClass = status == "Tersedia"
        ? "badge-success"
        : "badge-danger";

    const body = `
        <div class="detail-grid">

            <div class="detail-item">
                <label>ID Buku</label>
                <p>BK${String(b.id).padStart(5, "0")}</p>
            </div>

            <div class="detail-item">
                <label>Status</label>
                <p>
                    <span class="badge ${badgeClass}">
                        ${status}
                    </span>
                </p>
            </div>

            <div class="detail-full detail-item">
                <label>Judul</label>
                <p>${escapeHtml(b.judul)}</p>
            </div>

            <div class="detail-item">
                <label>Penulis</label>
                <p>${escapeHtml(b.penulis)}</p>
            </div>

            <div class="detail-item">
                <label>Penerbit</label>
                <p>${escapeHtml(b.penerbit)}</p>
            </div>

            <div class="detail-item">
                <label>Tahun Terbit</label>
                <p>${b.tahun}</p>
            </div>

            <div class="detail-item">
                <label>Kategori</label>
                <p>${escapeHtml(b.nama_kategori ?? "-")}</p>
            </div>

            <div class="detail-full detail-item">
                <label>Stok</label>
                <p><strong>${b.stok}</strong> Buku</p>
            </div>

        </div>
    `;

    openModal(
        "Detail Buku",
        body,
        `<button class="btn btn-outline" onclick="closeModal()">Tutup</button>`
    );

};

    /* ============================================
       DATA ANGGOTA
       ============================================ */

    /* Render halaman data anggota */
async function renderAnggota() {

    const response = await fetch("http://localhost:3000/api/anggota");
    const result = await response.json();

    let data = result.data || [];

    const s = state.anggota;

    // SEARCH
    if (s.search) {

        const q = s.search.toLowerCase();

        data = data.filter(a =>

            ("AG" + String(a.id).padStart(3, "0")).toLowerCase().includes(q) ||

            a.nama.toLowerCase().includes(q) ||

            a.nim.toLowerCase().includes(q) ||

            (a.email ?? "").toLowerCase().includes(q) ||

            (a.telepon ?? "").toLowerCase().includes(q) ||

            (a.alamat ?? "").toLowerCase().includes(q)

        );

    }

    const tbody = document.getElementById("tbody-anggota");

    if (data.length == 0) {

        tbody.innerHTML = `
        <tr>
            <td colspan="7">
                Tidak ada data anggota
            </td>
        </tr>
        `;

        return;

    }

    tbody.innerHTML = data.map((a) => {

        return `
        <tr>

            <td>AG${String(a.id).padStart(3,"0")}</td>

            <td>${a.nama}</td>

            <td>${a.nim}</td>

            <td>${a.alamat ?? "-"}</td>

            <td>${a.telepon ?? "-"}</td>

            <td>${a.email ?? "-"}</td>

            <td>

                <div class="action-btns">

                    <button
                        class="btn-action view"
                        onclick="detailAnggota(${a.id})">
                        <i class="fas fa-eye"></i>
                    </button>

                    <button
                        class="btn-action edit"
                        onclick="editAnggota(${a.id})">
                        <i class="fas fa-pen"></i>
                    </button>

                    <button
                        class="btn-action delete"
                        onclick="deleteAnggota(${a.id})">
                        <i class="fas fa-trash"></i>
                    </button>

                </div>

            </td>

        </tr>
        `;

    }).join("");

};

    function searchAnggota(val) { state.anggota.search = val; state.anggota.page = 1; renderAnggota(); }
    function goToAnggotaPage(p) { state.anggota.page = p; renderAnggota(); }

    /* Buka modal tambah/edit anggota */
async function openAnggotaModal(editId = null) {

    const isEdit = !!editId;
    let m = null;

    if (isEdit) {

        const response = await fetch("http://localhost:3000/api/anggota");
        const result = await response.json();

        m = result.data.find(x => x.id == editId);

    }

    const body = `

        <div class="form-group">

            <label>Nama Lengkap <span class="required">*</span></label>

            <input
                class="form-control"
                id="f-anggota-nama"
                value="${m ? escapeHtml(m.nama) : ""}">

            <div class="form-error" id="err-anggota-nama"></div>

        </div>

        <div class="form-group">

            <label>NIM <span class="required">*</span></label>

            <input
                class="form-control"
                id="f-anggota-nim"
                value="${m ? escapeHtml(m.nim) : ""}">

            <div class="form-error" id="err-anggota-nim"></div>

        </div>

        <div class="form-group">

            <label>Nomor HP <span class="required">*</span></label>

            <input
                class="form-control"
                id="f-anggota-hp"
                value="${m ? escapeHtml(m.telepon ?? "") : ""}">

            <div class="form-error" id="err-anggota-hp"></div>

        </div>

        <div class="form-group">

            <label>Alamat <span class="required">*</span></label>

            <textarea
                class="form-control"
                id="f-anggota-alamat"
                rows="2">${m ? escapeHtml(m.alamat ?? "") : ""}</textarea>

            <div class="form-error" id="err-anggota-alamat"></div>

        </div>

        <div class="form-group">
            <label>Email <span class="required">*</span></label>
            <input
                type="email"
                class="form-control"
                id="f-anggota-email"
                value="${m ? escapeHtml(m.email ?? "") : ""}">
            <div class="form-error" id="err-anggota-email"></div>
        </div>
    `;
    const footer = `
        <button
            class="btn btn-outline"
            onclick="closeModal()">
            Batal
        </button>

        <button
            class="btn btn-primary"
            onclick="saveAnggota('${editId || ""}')">
            <i class="fas fa-save"></i>
            ${isEdit ? "Update" : "Simpan"}
        </button>
    `;
    openModal(
        isEdit ? "Edit Anggota" : "Tambah Anggota Baru",
        body,
        footer
    );
};

    /* Validasi dan simpan anggota */
  async function saveAnggota(editId) {

    const nama = document.getElementById("f-anggota-nama").value.trim();
    const nim = document.getElementById("f-anggota-nim").value.trim();
    const telepon = document.getElementById("f-anggota-hp").value.trim();
    const alamat = document.getElementById("f-anggota-alamat").value.trim();
    const email = document.getElementById("f-anggota-email").value.trim();

    let valid = true;

    if (!nama) {
        showFieldError("err-anggota-nama", "Nama wajib diisi");
        valid = false;
    } else {
        hideFieldError("err-anggota-nama");
    }

    if (!nim) {
        showFieldError("err-anggota-nim", "NIM wajib diisi");
        valid = false;
    } else {
        hideFieldError("err-anggota-nim");
    }

    if (!telepon) {
        showFieldError("err-anggota-hp", "Nomor HP wajib diisi");
        valid = false;
    } else {
        hideFieldError("err-anggota-hp");
    }

    if (!alamat) {
        showFieldError("err-anggota-alamat", "Alamat wajib diisi");
        valid = false;
    } else {
        hideFieldError("err-anggota-alamat");
    }

    if (!email) {
        showFieldError("err-anggota-email", "Email wajib diisi");
        valid = false;
    } else {
        hideFieldError("err-anggota-email");
    }

    if (!valid) return;

    const data = {
        nama,
        nim,
        email,
        telepon,
        alamat
    };

    let response;

    if (editId) {
        response = await fetch(`http://localhost:3000/api/anggota/${editId}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });
    } else {
        response = await fetch("http://localhost:3000/api/anggota", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });
    }
    const result = await response.json();

    if (result.success) {
        showToast(result.message);
        closeModal();
        renderAnggota();
    } else {
        showToast(result.message, "error");
    }
};

    function editAnggota(id) { openAnggotaModal(id); }

async function deleteAnggota(id) {

    const response = await fetch("http://localhost:3000/api/anggota");
    const result = await response.json();

    const anggota = result.data.find(a => a.id == id);

    if (!anggota) return;

    const ok = await showConfirm(
        "Hapus Anggota",
        `Apakah Anda yakin ingin menghapus anggota "${anggota.nama}"?`
    );

    if (!ok) return;

    const responseHapus = await fetch(
        `http://localhost:3000/api/anggota/${id}`,
        {
            method: "DELETE"
        }
    );

    const hasil = await responseHapus.json();

    showToast(hasil.message);

    if (hasil.success) {

        renderAnggota();

    }

};
    async function detailAnggota(id) {

    const response = await fetch("http://localhost:3000/api/anggota");
    const result = await response.json();

    const m = result.data.find(x => x.id == id);

    if (!m) return;

    const body = `
        <div class="detail-grid">

            <div class="detail-item">
                <label>ID Anggota</label>
                <p>AG${String(m.id).padStart(3, "0")}</p>
            </div>

            <div class="detail-item">
                <label>NIM</label>
                <p>${escapeHtml(m.nim)}</p>
            </div>

            <div class="detail-full detail-item">
                <label>Nama Lengkap</label>
                <p>${escapeHtml(m.nama)}</p>
            </div>

            <div class="detail-item">
                <label>Nomor HP</label>
                <p>${escapeHtml(m.telepon ?? "-")}</p>
            </div>

            <div class="detail-item">
                <label>Email</label>
                <p>${escapeHtml(m.email ?? "-")}</p>
            </div>

            <div class="detail-full detail-item">
                <label>Alamat</label>
                <p>${escapeHtml(m.alamat ?? "-")}</p>
            </div>

        </div>
    `;
    openModal(
        "Detail Anggota",
        body,
        `<button class="btn btn-outline" onclick="closeModal()">Tutup</button>`
    );
};

    /* ============================================
       DATA KATEGORI
       ============================================ */

    /* Render halaman data kategori */
async function renderKategori() {

    const response = await fetch("http://localhost:3000/api/kategori");
    const result = await response.json();

    let data = result.data || [];

    const s = state.kategori;

    // SEARCH
    if (s.search) {

        const q = s.search.toLowerCase();

        data = data.filter(c =>
            c.nama_kategori.toLowerCase().includes(q) ||
            (c.deskripsi ?? "").toLowerCase().includes(q) ||
            ("KTG" + String(c.id).padStart(3, "0")).toLowerCase().includes(q)
        );

    }

    const tbody = document.getElementById("tbody-kategori");

    if (data.length == 0) {

        tbody.innerHTML = `
        <tr>
            <td colspan="5">
                Tidak ada data kategori
            </td>
        </tr>
        `;

        return;

    }

    tbody.innerHTML = data.map((c) => {

        return `

        <tr>

            <td>KTG${String(c.id).padStart(3,"0")}</td>

            <td>${c.nama_kategori}</td>

            <td>${c.deskripsi ?? "-"}</td>

            <td>-</td>

            <td>

                <div class="action-btns">

                    <button
                        class="btn-action edit"
                        onclick="editKategori(${c.id})">
                        <i class="fas fa-pen"></i>
                    </button>

                    <button
                        class="btn-action delete"
                        onclick="deleteKategori(${c.id})">
                        <i class="fas fa-trash"></i>
                    </button>

                </div>

            </td>

        </tr>

        `;

    }).join("");

};

    function searchKategori(val) { state.kategori.search = val; state.kategori.page = 1; renderKategori(); }
    function goToKategoriPage(p) { state.kategori.page = p; renderKategori(); }

    /*===== Buka modal tambah/edit kategori =====*/
   function openKategoriModal(editId = null) {

    const isEdit = !!editId;

    const c = isEdit
        ? dataKategori.find(x => x.id == editId)
        : null;

    const body = `
        <div class="form-group">
            <label>Nama Kategori <span class="required">*</span></label>

            <input
                class="form-control"
                id="f-kat-nama"
                value="${c ? c.nama_kategori : ""}">

            <div class="form-error" id="err-kat-nama"></div>
        </div>

        <div class="form-group">
            <label>Deskripsi</label>

            <textarea
                class="form-control"
                id="f-kat-desk"
                rows="3">${c ? c.deskripsi : ""}</textarea>
        </div>
    `;

    const footer = `
        <button class="btn btn-outline" onclick="closeModal()">Batal</button>

        <button class="btn btn-primary" onclick="saveKategori('${editId || ""}')">
            <i class="fas fa-save"></i>
            ${isEdit ? "Update" : "Simpan"}
        </button>
    `;

    openModal(
        isEdit ? "Edit Kategori" : "Tambah Kategori Baru",
        body,
        footer
    );
}

  async function saveKategori(editId = "") {

    const nama = document.getElementById("f-kat-nama").value.trim();
    const deskripsi = document.getElementById("f-kat-desk").value.trim();

    let valid = true;

    if (!nama) {
        showFieldError("err-kat-nama", "Nama kategori wajib diisi");
        valid = false;
    } else {
        hideFieldError("err-kat-nama");
    }
    if (!valid) return;
    let url = "http://localhost:3000/api/kategori";
    let method = "POST";
    if (editId) {
        url = `http://localhost:3000/api/kategori/${editId}`;
        method = "PUT";
    }
    const response = await fetch(url, {
        method,
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            nama_kategori: nama,
            deskripsi: deskripsi
        })
    });
    const result = await response.json();
    showToast(result.message);
    if (result.success) {
        closeModal();
        renderKategori();
    }

}

    function editKategori(id) { openKategoriModal(id); }

    async function deleteKategori(id) {

    const ok = await showConfirm(
        "Hapus Kategori",
        "Apakah Anda yakin ingin menghapus kategori ini?"
    );

    if (!ok) return;

    const response = await fetch(`http://localhost:3000/api/kategori/${id}`, {
        method: "DELETE"
    });

    const result = await response.json();

    showToast(result.message);

    if (result.success) {
        renderKategori();
    }

}
    /* ============================================
       PEMINJAMAN
       ============================================ */

    /* Render halaman peminjaman */
async function renderPeminjaman() {

    const response = await fetch("http://localhost:3000/api/peminjaman");
    const result = await response.json();

    let data = result.data || [];

    const s = state.peminjaman;

    // SEARCH
    if (s.search) {

        const q = s.search.toLowerCase();

        data = data.filter(p =>

            ("PJ" + String(p.id).padStart(3, "0")).toLowerCase().includes(q) ||

            p.nama.toLowerCase().includes(q) ||

            p.judul.toLowerCase().includes(q)

        );

    }

    // FILTER STATUS
    if (s.filterStatus) {

        data = data.filter(p => p.status == s.filterStatus);

    }

    data.sort((a, b) => new Date(b.tanggal_pinjam) - new Date(a.tanggal_pinjam));

    const tbody = document.getElementById("tbody-peminjaman");

    if (data.length == 0) {

        tbody.innerHTML = `
        <tr>
            <td colspan="7">
                Tidak ada data peminjaman
            </td>
        </tr>
        `;

        return;

    }

    tbody.innerHTML = data.map(p => {

        const badgeClass =
            p.status == "Dipinjam"
                ? "badge-warning"
                : "badge-success";

        return `

        <tr>

            <td>PMJ${String(p.id).padStart(5,"0")}</td>

            <td>${p.nama}</td>

            <td>${p.judul}</td>

            <td>${formatTanggal(p.tanggal_pinjam)}</td>

            <td>${formatTanggal(p.tanggal_kembali)}</td>

            <td>

                <span class="badge ${badgeClass}">
                    ${p.status}
                </span>

            </td>

            <td>

               <div class="action-btns">

                    <button
                        class="btn-action view"
                        title="Detail"
                        onclick="detailPeminjaman(${p.id})">
                        <i class="fas fa-eye"></i>
                    </button>

                    <button
                        class="btn-action edit"
                        title="Edit"
                        onclick="editPeminjaman(${p.id})"
                        ${p.status == "Dikembalikan" ? "disabled" : ""}>
                        <i class="fas fa-pen"></i>
                    </button>

                    <button
                        class="btn-action return"
                        title="Kembalikan"
                        onclick="kembalikanPeminjaman(${p.id})"
                        ${p.status == "Dikembalikan" ? "disabled" : ""}>
                        <i class="fas fa-undo"></i>
                    </button>

                    <button
                        class="btn-action delete"
                        title="Hapus"
                        onclick="deletePeminjaman(${p.id})">
                        <i class="fas fa-trash"></i>
                    </button>

                </div>

            </td>

        </tr>

        `;

    }).join("");

};

    function searchPeminjaman(val) { state.peminjaman.search = val; state.peminjaman.page = 1; renderPeminjaman(); }
    function filterPeminjamanStatus(val) { state.peminjaman.filterStatus = val; state.peminjaman.page = 1; renderPeminjaman(); }
    function goToPeminjamanPage(p) { state.peminjaman.page = p; renderPeminjaman(); }

    /* Buka modal tambah/edit peminjaman */
    async function openPeminjamanModal(editId = null) {

    const isEdit = !!editId;

    let pinjam = null;

    if (isEdit) {

        const response = await fetch("http://localhost:3000/api/peminjaman");
        const result = await response.json();

        pinjam = result.data.find(p => p.id == editId);
        console.log("pinjam");

    }

    // Ambil anggota
    const responseAnggota = await fetch("http://localhost:3000/api/anggota");
    const resultAnggota = await responseAnggota.json();

    // Ambil buku
    const responseBuku = await fetch("http://localhost:3000/api/buku");
    const resultBuku = await responseBuku.json();

    const anggota = resultAnggota.data || [];

    // Hanya tampilkan buku yang stoknya masih ada
    const buku = (resultBuku.data || []).filter(b => b.stok > 0);

    const now = new Date();

    const today =
        now.getFullYear() + "-" +
        String(now.getMonth() + 1).padStart(2, "0") + "-" +
        String(now.getDate()).padStart(2, "0");

    const memberOpts =
        `<option value="">Pilih Anggota</option>` +

        anggota.map(a => `

            <option
                value="${a.id}"
                ${pinjam && pinjam.anggota_id == a.id ? "selected" : ""}>

                ${a.nama} (AG${String(a.id).padStart(3,"0")})

            </option>

        `).join("");

    const bookOpts =
        `<option value="">Pilih Buku</option>` +

        buku.map(b => `

            <option
                value="${b.id}"
                ${pinjam && pinjam.buku_id == b.id ? "selected" : ""}>

                ${b.judul} (Stok : ${b.stok})

            </option>

        `).join("");

    const body = `

        <div class="form-group">

            <label>Anggota <span class="required">*</span></label>

            <select
                class="form-control"
                id="f-pinjam-member"
                ${isEdit ? "disabled" : ""}>

                ${memberOpts}

            </select>

            <div class="form-error" id="err-pinjam-member"></div>

        </div>

        <div class="form-group">

            <label>Buku <span class="required">*</span></label>

            <select
                class="form-control"
                id="f-pinjam-book"
                ${isEdit ? "disabled" : ""}>

                ${bookOpts}

            </select>

            <div class="form-error" id="err-pinjam-book"></div>

        </div>

        <div class="form-row">

            <div class="form-group">

                <label>Tanggal Pinjam</label>

                <input
                    type="date"
                    class="form-control"
                    id="f-pinjam-tgl"
                    value="${pinjam ? 
                        pinjam.tanggal_pinjam.split('T')[0] : today}">

            </div>

            <div class="form-group">

                <label>Tanggal Kembali</label>

                <input
                    type="date"
                    class="form-control"
                    id="f-pinjam-tglk"
                    value="${pinjam ? pinjam.tanggal_kembali.split('T')[0] : ""}">

            </div>

        </div>

    `;

    const footer = `

        <button
            class="btn btn-outline"
            onclick="closeModal()">
            Batal
        </button>

        <button
            class="btn btn-primary"
            onclick="savePeminjaman('${editId || ""}')">

            <i class="fas fa-save"></i>

            ${isEdit ? "Update" : "Simpan"}

        </button>

    `;

    openModal(
        isEdit ? "Edit Peminjaman" : "Tambah Peminjaman Baru",
        body,
        footer
    );

};

  async function savePeminjaman(editId) {

    const anggota_id = document.getElementById("f-pinjam-member").value;
    const buku_id = document.getElementById("f-pinjam-book").value;
    const tanggalPinjamInput = document.getElementById("f-pinjam-tgl").value;

    const now = new Date();
    
    console.log("ISI INPUT=", tanggalPinjamInput);
    const tanggal_pinjam =
        tanggalPinjamInput + " " +
        String(now.getHours()).padStart(2, "0") + ":" +
        String(now.getMinutes()).padStart(2, "0") + ":" +
        String(now.getSeconds()).padStart(2, "0");
    const tanggal_kembali = document.getElementById("f-pinjam-tglk").value;

    let valid = true;

    if (!anggota_id) {
        showFieldError("err-pinjam-member", "Anggota wajib dipilih");
        valid = false;
    } else {
        hideFieldError("err-pinjam-member");
    }

    if (!buku_id) {
        showFieldError("err-pinjam-book", "Buku wajib dipilih");
        valid = false;
    } else {
        hideFieldError("err-pinjam-book");
    }

    if (!tanggal_pinjam) {
        showFieldError("err-pinjam-tgl", "Tanggal pinjam wajib diisi");
        valid = false;
    } else {
        hideFieldError("err-pinjam-tgl");
    }

    if (!tanggal_kembali) {
        showFieldError("err-pinjam-tglk", "Tanggal kembali wajib diisi");
        valid = false;
    } else {
        hideFieldError("err-pinjam-tglk");
    }

    if (valid && new Date(tanggal_kembali) <= new Date(tanggal_pinjam)) {

        showFieldError(
            "err-pinjam-tglk",
            "Tanggal kembali harus setelah tanggal pinjam"
        );

        valid = false;

    }

    if (!valid) return;

    const data = {
        anggota_id,
        buku_id,
        tanggal_pinjam,
        tanggal_kembali
    };

    let response;

    if (editId) {

        response = await fetch(
            `http://localhost:3000/api/peminjaman/${editId}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                
                body: JSON.stringify(data)
            }
        );

    } else {
            console.log("data dikirim", data);
        response = await fetch(
            "http://localhost:3000/api/peminjaman",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(data)
            }
        );

    }

    const result = await response.json();

    if (result.success) {

        showToast(result.message);

        closeModal();

        renderPeminjaman();

        renderBuku();

    } else {

        showToast(result.message, "error");

    }

};

    function editPeminjaman(id) { openPeminjamanModal(id); };

async function deletePeminjaman(id) {

    const response = await fetch("http://localhost:3000/api/peminjaman");
    const result = await response.json();

    const pinjam = result.data.find(p => p.id == id);

    if (!pinjam) return;

    const ok = await showConfirm(
        "Hapus Peminjaman",
        `Apakah Anda yakin ingin menghapus peminjaman "${pinjam.judul}"?`
    );

    if (!ok) return;

    const hapus = await fetch(
        `http://localhost:3000/api/peminjaman/${id}`,
        {
            method: "DELETE"
        }
    );

    const hasil = await hapus.json();

    if (hasil.success) {

        showToast(hasil.message);

        renderPeminjaman();

        renderBuku();

    } else {

        showToast(hasil.message, "error");

    }

};

/*====kembalikan buku====*/
async function kembalikanPeminjaman(id) {

    const ok = await showConfirm(
        "Pengembalian Buku",
        "Yakin buku ini akan dikembalikan?",
        "Kembalikan",
        "return"
    );

    if (!ok) return;

    const response = await fetch(
        `http://localhost:3000/api/peminjaman/kembali/${id}`,
        {
            method: "PUT"
        }
    );

    const result = await response.json();

        if (result.success) {

        showToast(result.message);

        await renderPeminjaman();

        await renderPengembalian();

        await renderBuku();

    } else {

        showToast(result.message, "error");

    }

};

async function detailPeminjaman(id) {

    const response = await fetch("http://localhost:3000/api/peminjaman");
    const result = await response.json();

    const p = result.data.find(x => x.id == id);

    if (!p) return;

    const badgeClass =
        p.status == "Dipinjam"
            ? "badge-warning"
            : "badge-success";

    const body = `

        <div class="detail-grid">

            <div class="detail-item">
                <label>ID Peminjaman</label>
                <p>PMJ${String(p.id).padStart(6,"0")}</p>
            </div>

            <div class="detail-item">
                <label>Status</label>
                <p>
                    <span class="badge ${badgeClass}">
                        ${p.status}
                    </span>
                </p>
            </div>

            <div class="detail-item">
                <label>Nama Anggota</label>
                <p>${p.nama}</p>
            </div>

            <div class="detail-item">
                <label>Judul Buku</label>
                <p>${p.judul}</p>
            </div>

            <div class="detail-item">
                <label>Tanggal Pinjam</label>
                <p>${formatTanggal(p.tanggal_pinjam)}</p>
            </div>

            <div class="detail-item">
                <label>Tanggal Kembali</label>
                <p>${formatTanggal(p.tanggal_kembali)}</p>
            </div>

        </div>

    `;

    openModal(
        "Detail Peminjaman",
        body,
        `<button class="btn btn-outline" onclick="closeModal()">Tutup</button>`
    );

};

    /* ============================================
       PENGEMBALIAN
       ============================================ */

    /* Render halaman pengembalian (hanya yang sudah dikembalikan) */
async function renderPengembalian() {

    const response = await fetch("http://localhost:3000/api/pengembalian");
    const result = await response.json();

    let data = result.data || [];

    const s = state.pengembalian;

    if (s.search) {

        const q = s.search.toLowerCase();

        data = data.filter(p =>

            ("PMJ" + String(p.id).padStart(6, "0")).toLowerCase().includes(q) ||

            p.nama.toLowerCase().includes(q) ||

            p.judul.toLowerCase().includes(q)

        );

    }

    const tbody = document.getElementById("tbody-pengembalian");

    if (data.length == 0) {

        tbody.innerHTML = `
            <tr>
                <td colspan="10">
                    Tidak ada data pengembalian
                </td>
            </tr>
        `;

        return;

    }

    tbody.innerHTML = data.map(p => {

        // Hitung keterlambatan
        const terlambat = Math.max(
            0,
            selisihHari(
                p.tanggal_kembali,
                new Date().toISOString().split("T")[0]
            )-1
        );

        // Contoh denda Rp2.000 / hari
        const denda = terlambat * 2000;

        return `

        <tr>

            <td>PMJ${String(p.id).padStart(6,"0")}</td>

            <td>${p.nama}</td>

            <td>${p.judul}</td>

            <td>${formatTanggal(p.tanggal_pinjam)}</td>

            <td>${formatTanggal(p.tanggal_kembali)}</td>

            <td>-</td>

            <td>
                ${
                    terlambat > 0
                    ? `<span class="badge badge-danger">${terlambat} Hari</span>`
                    : `<span class="badge badge-success">Tepat Waktu</span>`
                }
            </td>

            <td>
                ${
                    denda > 0
                    ? `<strong style="color:var(--danger)">
                        ${formatRupiah(denda)}
                      </strong>`
                    : "-"
                }
            </td>

            <td>
                <span class="badge badge-warning">
                    ${p.status}
                </span>
            </td>

            <td>

                <div class="action-btns">

                    <button
                        class="btn-action view"
                        title="Detail"
                        onclick="detailPeminjaman(${p.id})">

                        <i class="fas fa-eye"></i>

                    </button>

                    <button
                        class="btn-action return"
                        title="Kembalikan"
                        onclick="kembalikanPeminjaman(${p.id})">

                        <i class="fas fa-undo"></i>

                    </button>

                </div>

            </td>

        </tr>

        `;

    }).join("");

};

    function searchPengembalian(val) { state.pengembalian.search = val; state.pengembalian.page = 1; renderPengembalian(); }
    function goToPengembalianPage(p) { state.pengembalian.page = p; renderPengembalian(); }

    /* Buka modal proses pengembalian */
    function openPengembalianModal() {
        const activeBorrows = getBorrowings().filter(b => b.status === 'Dipinjam');
        if (activeBorrows.length === 0) { showToast('Tidak ada buku yang sedang dipinjam', 'warning'); return; }
        const today = new Date().toISOString().split('T')[0];
        const opts = '<option value="">Pilih Peminjaman</option>' + activeBorrows.map(b =>
            `<option value="${b.id}">${b.id} - ${b.memberNama} / ${b.bookJudul} (Kembali: ${formatTanggal(b.tanggalKembali)})</option>`
        ).join('');
        const body = `
            <div class="form-group"><label>Pilih Peminjaman <span class="required">*</span></label>
                <select class="form-control" id="f-kembali-id" onchange="onSelectPengembalian()">${opts}</select>
                <div class="form-error" id="err-kembali-id"></div>
            </div>
            <div id="kembali-detail" style="display:none">
                <div class="detail-grid" style="margin-bottom:18px">
                    <div class="detail-item"><label>Anggota</label><p id="kembali-anggota">-</p></div>
                    <div class="detail-item"><label>Buku</label><p id="kembali-buku">-</p></div>
                    <div class="detail-item"><label>Tgl Pinjam</label><p id="kembali-tglpinjam">-</p></div>
                    <div class="detail-item"><label>Tgl Kembali</label><p id="kembali-tglkembali">-</p></div>
                </div>
                <div class="form-group"><label>Tanggal Dikembalikan <span class="required">*</span></label>
                    <input type="date" class="form-control" id="f-kembali-tgl" value="${today}" onchange="hitungDenda()">
                    <div class="form-error" id="err-kembali-tgl"></div>
                </div>
                <div style="padding:14px;background:var(--bg);border-radius:8px;margin-top:10px">
                    <div style="display:flex;justify-content:space-between;margin-bottom:8px"><span style="color:var(--text-secondary);font-size:13px">Lama Terlambat</span><strong id="kembali-terlambat">0 hari</strong></div>
                    <div style="display:flex;justify-content:space-between"><span style="color:var(--text-secondary);font-size:13px">Denda</span><strong id="kembali-denda" style="color:var(--danger)">Rp0</strong></div>
                </div>
            </div>`;
        const footer = `
            <button class="btn btn-outline" onclick="closeModal()">Batal</button>
            <button class="btn btn-success" onclick="prosesPengembalian()"><i class="fas fa-check"></i> Proses Pengembalian</button>`;
        openModal('Proses Pengembalian', body, footer);
    }

    /* Saat peminjaman dipilih di modal pengembalian, tampilkan detail */
    function onSelectPengembalian() {
        const borrowId = document.getElementById('f-kembali-id').value;
        const detail = document.getElementById('kembali-detail');
        if (!borrowId) { detail.style.display = 'none'; return; }
        const b = getBorrowings().find(x => x.id === borrowId);
        if (!b) return;
        detail.style.display = 'block';
        document.getElementById('kembali-anggota').textContent = b.memberNama;
        document.getElementById('kembali-buku').textContent = b.bookJudul;
        document.getElementById('kembali-tglpinjam').textContent = formatTanggal(b.tanggalPinjam);
        document.getElementById('kembali-tglkembali').textContent = formatTanggal(b.tanggalKembali);
        hitungDenda();
    }

    /* Hitung denda secara realtime */
    function hitungDenda() {
        const borrowId = document.getElementById('f-kembali-id').value;
        const tglDikembalikan = document.getElementById('f-kembali-tgl').value;
        if (!borrowId || !tglDikembalikan) return;
        const b = getBorrowings().find(x => x.id === borrowId);
        if (!b) return;
        const terlambat = selisihHari(b.tanggalKembali, tglDikembalikan);
        const denda = terlambat * DENDA_PER_HARI;
        document.getElementById('kembali-terlambat').textContent = terlambat + ' hari';
        document.getElementById('kembali-terlambat').style.color = terlambat > 0 ? 'var(--danger)' : 'var(--success)';
        document.getElementById('kembali-denda').textContent = formatRupiah(denda);
    }

    /* Proses pengembalian buku */
    function prosesPengembalian() {
        const borrowId = document.getElementById('f-kembali-id').value;
        const tglDikembalikan = document.getElementById('f-kembali-tgl').value;
        let valid = true;
        if (!borrowId) { showFieldError('err-kembali-id', 'Pilih peminjaman'); valid = false; } else hideFieldError('err-kembali-id');
        if (!tglDikembalikan) { showFieldError('err-kembali-tgl', 'Tanggal dikembalikan wajib diisi'); valid = false; } else hideFieldError('err-kembali-tgl');
        if (!valid) return;

        const borrowings = getBorrowings();
        const idx = borrowings.findIndex(b => b.id === borrowId);
        if (idx === -1) return;
        const b = borrowings[idx];
        const terlambat = selisihHari(b.tanggalKembali, tglDikembalikan);
        const denda = terlambat * DENDA_PER_HARI;

        saveWithLoading(() => {
            /* Update data peminjaman */
            borrowings[idx].status = 'Dikembalikan';
            borrowings[idx].tanggalDikembalikan = tglDikembalikan;
            borrowings[idx].denda = denda;
            saveBorrowings(borrowings);
            /* Tambah stok buku */
            const books = getBooks();
            const book = books.find(x => x.id === b.bookId);
            if (book) { book.stok++; saveBooks(books); }
            /* Catat aktivitas */
            addActivity('return', `${b.memberNama} mengembalikan buku "${b.bookJudul}"${denda > 0 ? ` (Denda: ${formatRupiah(denda)})` : ''}`);
            showToast('Pengembalian berhasil diproses');
            closeModal();
            renderPengembalian();
        });
    }

    function detailPengembalian(id) { detailPeminjaman(id); }

    /* ============================================
       RIWAYAT
       ============================================ */

    /* Render halaman riwayat */
async function renderRiwayat() {

    const response = await fetch("http://localhost:3000/api/riwayat");
    const result = await response.json();

    let data = result.data || [];

    const s = state.riwayat;

    // Pencarian
    if (s.search) {

        const q = s.search.toLowerCase();

        data = data.filter(b =>
            b.nama.toLowerCase().includes(q) ||
            b.judul.toLowerCase().includes(q) ||
            String(b.id).includes(q)
        );
    }

    // Filter tanggal
    const filterTgl = document.getElementById("filter-tgl-riwayat").value;
    if (filterTgl) {
        data = data.filter(b =>
            b.tanggal_pinjam?.split("T")[0] === filterTgl ||
            (b.tanggal_dikembalikan &&
                b.tanggal_dikembalikan.split("T")[0] === filterTgl)
        );

    }
    // Filter bulan
    const filterBulan = document.getElementById("filter-bulan-riwayat").value;
    if (filterBulan) {
        data = data.filter(b => {
            const d = new Date(b.tanggal_pinjam);
            return String(d.getMonth() + 1).padStart(2, "0") === filterBulan;
        });

    }
    // Filter tahun
    const filterTahun = document.getElementById("filter-tahun-riwayat").value;

    if (filterTahun) {
        data = data.filter(b =>
            new Date(b.tanggal_pinjam).getFullYear() == filterTahun
        );

    }

    // Urutkan terbaru
    data.sort((a, b) => b.id - a.id);
    const pageData = paginate(data, s.page);
    const tbody = document.getElementById("tbody-riwayat");

    if (pageData.length === 0) {

        tbody.innerHTML = `
            <tr>
                <td colspan="10">
                    <div class="empty-state">
                        <i class="fas fa-clock-rotate-left"></i>
                        <p>Tidak ada data riwayat</p>
                    </div>
                </td>
            </tr>
        `;
    } else {
        tbody.innerHTML = pageData.map(b => {
            const lamaPinjam = selisihHari(
                b.tanggal_pinjam,
                b.tanggal_dikembalikan
            );
                return `
                <tr>
                    <td>
                        PMJ${String(b.id).padStart(6, "0")}
                    </td>
                    <td>
                        ${escapeHtml(b.nama)}
                    </td>
                    <td>
                        ${escapeHtml(b.judul)}
                    </td>
                    <td>
                        ${formatTanggal(b.tanggal_pinjam)}
                    </td>
                    <td>
                        ${formatTanggal(b.tanggal_kembali)}
                    </td>
                    <td>
                        ${formatTanggal(b.tanggal_dikembalikan)}
                    </td>
                    <td>
                        ${selisihHari(b.tanggal_pinjam, b.tanggal_dikembalikan)} Hari
                    </td>
                    <td>
                        ${
                            b.denda > 0
                            ? `<strong style="color:var(--danger)">
                                ${formatRupiah(b.denda)}
                            </strong>`
                            : "-"
                        }
                    </td>
                    <td>
                        <span class="badge badge-success">
                            ${b.status}
                        </span>
                    </td>
                    <td>
                        <div class="action-btns">
                            <button
                                class="btn-action view"
                                title="Detail"
                                onclick="detailRiwayat(${b.id})">
                                <i class="fas fa-eye"></i>
                            </button>
                        </div>
                    </td>
                </tr>
                `;
        }).join("");

    }
    renderPagination(
        "pagination-riwayat",
        data.length,
        s.page,
        "goToRiwayatPage"
    );
    updateTahunFilter();

};

//======================
//DetailRiwayat
//======================
async function detailRiwayat(id) {

    const response = await fetch("http://localhost:3000/api/riwayat");
    const result = await response.json();

    const r = result.data.find(x => x.id == id);

    if (!r) return;

    const lamaPinjam = selisihHari(
        r.tanggal_pinjam,
        r.tanggal_dikembalikan
    );

    const body = `

        <div class="detail-grid">

            <div class="detail-item">
                <label>ID Peminjaman</label>
                <p>PMJ${String(r.id).padStart(6,"0")}</p>
            </div>

            <div class="detail-item">
                <label>Nama Anggota</label>
                <p>${r.nama}</p>
            </div>

            <div class="detail-item">
                <label>Judul Buku</label>
                <p>${r.judul}</p>
            </div>

            <div class="detail-item">
                <label>Tanggal Pinjam</label>
                <p>${formatTanggal(r.tanggal_pinjam)}</p>
            </div>

            <div class="detail-item">
                <label>Tanggal Kembali</label>
                <p>${formatTanggal(r.tanggal_kembali)}</p>
            </div>

            <div class="detail-item">
                <label>Tanggal Dikembalikan</label>
                <p>${formatTanggal(r.tanggal_dikembalikan)}</p>
            </div>

            <div class="detail-item">
                <label>Lama Pinjam</label>
                <p>${lamaPinjam} Hari</p>
            </div>

            <div class="detail-item">
                <label>Denda</label>
                <p>${formatRupiah(r.denda)}</p>
            </div>

            <div class="detail-item">
                <label>Status</label>
                <p>
                    <span class="badge badge-success">
                        ${r.status}
                    </span>
                </p>
            </div>

        </div>

    `;

    openModal(
        "Detail Riwayat",
        body,
        `<button class="btn btn-outline" onclick="closeModal()">Tutup</button>`
    );

};

    function searchRiwayat(val) { state.riwayat.search = val; state.riwayat.page = 1; renderRiwayat(); }
    function filterRiwayat() { state.riwayat.page = 1; renderRiwayat(); }
    function goToRiwayatPage(p) { state.riwayat.page = p; renderRiwayat(); }

    /* Update opsi dropdown tahun di filter riwayat */
    function updateTahunFilter() {
        const sel = document.getElementById('filter-tahun-riwayat');
        const current = sel.value;
        const years = new Set();
        getBorrowings().forEach(b => years.add(new Date(b.tanggalPinjam).getFullYear()));
        const now = new Date().getFullYear();
        years.add(now);
        sel.innerHTML = '<option value="">Semua Tahun</option>' + [...years].sort((a, b) => b - a).map(y => `<option value="${y}" ${String(y) === current ? 'selected' : ''}>${y}</option>`).join('');
    }

    /* ============================================
       HELPER: TAMPILKAN/SEMBUNYIKAN ERROR FIELD
       ============================================ */
    function showFieldError(id, msg) {
        const el = document.getElementById(id);
        if (!el) return;
        el.textContent = msg;
        el.classList.add('show');
        /* Tandai input sebelumnya dengan class error */
        const input = el.previousElementSibling;
        if (input && (input.classList.contains('form-control'))) input.classList.add('error');
    }

    function hideFieldError(id) {
        const el = document.getElementById(id);
        if (!el) return;
        el.textContent = '';
        el.classList.remove('show');
        const input = el.previousElementSibling;
        if (input && input.classList.contains('form-control')) input.classList.remove('error');
    }

    /* ============================================
       SEED DATA (hanya jika LocalStorage kosong)
       ============================================ */
    function seedData() {
        /* Jika sudah ada data, tidak perlu seed */
        if (localStorage.getItem(STORAGE_KEYS.categories)) return;

        /* Data kategori */
        const categories = [
            { id: 'K001', nama: 'Fiksi', deskripsi: 'Buku-buku cerita fiksi dan novel' },
            { id: 'K002', nama: 'Non-Fiksi', deskripsi: 'Buku pengetahuan dan edukasi' },
            { id: 'K003', nama: 'Sains', deskripsi: 'Buku sains dan teknologi' },
            { id: 'K004', nama: 'Sejarah', deskripsi: 'Buku sejarah dan budaya' },
            { id: 'K005', nama: 'Agama', deskripsi: 'Buku agama dan spiritualitas' }
        ];
        saveCategories(categories);

        /* Data buku */
        const books = [
            { id: 'B001', judul: 'Laskar Pelangi', penulis: 'Andrea Hirata', penerbit: 'Bentang Pustaka', tahunTerbit: 2005, kategoriId: 'K001', kategoriNama: 'Fiksi', stok: 5 },
            { id: 'B002', judul: 'Bumi Manusia', penulis: 'Pramoedya Ananta Toer', penerbit: 'Hasta Mitra', tahunTerbit: 1980, kategoriId: 'K001', kategoriNama: 'Fiksi', stok: 3 },
            { id: 'B003', judul: 'Sapiens', penulis: 'Yuval Noah Harari', penerbit: 'Harper', tahunTerbit: 2015, kategoriId: 'K002', kategoriNama: 'Non-Fiksi', stok: 4 },
            { id: 'B004', judul: 'Cosmos', penulis: 'Carl Sagan', penerbit: 'Random House', tahunTerbit: 1980, kategoriId: 'K003', kategoriNama: 'Sains', stok: 2 },
            { id: 'B005', judul: 'Sejarah Indonesia Modern', penulis: 'M.C. Ricklefs', penerbit: 'Serambi', tahunTerbit: 2005, kategoriId: 'K004', kategoriNama: 'Sejarah', stok: 3 },
            { id: 'B006', judul: 'Atomic Habits', penulis: 'James Clear', penerbit: 'Avery', tahunTerbit: 2018, kategoriId: 'K002', kategoriNama: 'Non-Fiksi', stok: 6 },
            { id: 'B007', judul: 'A Brief History of Time', penulis: 'Stephen Hawking', penerbit: 'Bantam', tahunTerbit: 1988, kategoriId: 'K003', kategoriNama: 'Sains', stok: 2 },
            { id: 'B008', judul: 'Laut Bercerita', penulis: 'Leila S. Chudori', penerbit: 'KPG', tahunTerbit: 2017, kategoriId: 'K001', kategoriNama: 'Fiksi', stok: 4 }
        ];
        saveBooks(books);

        /* Data anggota */
        const members = [
            { id: 'M001', nama: 'Ahmad Fauzi', jenisKelamin: 'Laki-laki', alamat: 'Jl. Merdeka No. 10, Jakarta', nomorHP: '081234567890', email: 'ahmad@email.com' },
            { id: 'M002', nama: 'Siti Nurhaliza', jenisKelamin: 'Perempuan', alamat: 'Jl. Sudirman No. 25, Bandung', nomorHP: '082345678901', email: 'siti@email.com' },
            { id: 'M003', nama: 'Budi Santoso', jenisKelamin: 'Laki-laki', alamat: 'Jl. Gatot Subroto No. 15, Surabaya', nomorHP: '083456789012', email: 'budi@email.com' },
            { id: 'M004', nama: 'Dewi Lestari', jenisKelamin: 'Perempuan', alamat: 'Jl. Ahmad Yani No. 8, Yogyakarta', nomorHP: '084567890123', email: 'dewi@email.com' },
            { id: 'M005', nama: 'Rizky Pratama', jenisKelamin: 'Laki-laki', alamat: 'Jl. Diponegoro No. 30, Semarang', nomorHP: '085678901234', email: 'rizky@email.com' }
        ];
        saveMembers(members);

        /* Data peminjaman (beberapa sudah dikembalikan, beberapa aktif) */
        const borrowings = [
            { id: 'P001', memberId: 'M001', memberNama: 'Ahmad Fauzi', bookId: 'B001', bookJudul: 'Laskar Pelangi', tanggalPinjam: '2024-12-01', tanggalKembali: '2024-12-08', tanggalDikembalikan: '2024-12-07', denda: 0, status: 'Dikembalikan' },
            { id: 'P002', memberId: 'M002', memberNama: 'Siti Nurhaliza', bookId: 'B003', bookJudul: 'Sapiens', tanggalPinjam: '2024-12-05', tanggalKembali: '2024-12-12', tanggalDikembalikan: '2024-12-15', denda: 6000, status: 'Dikembalikan' },
            { id: 'P003', memberId: 'M003', memberNama: 'Budi Santoso', bookId: 'B006', bookJudul: 'Atomic Habits', tanggalPinjam: '2024-12-10', tanggalKembali: '2024-12-17', tanggalDikembalikan: null, denda: 0, status: 'Dipinjam' },
            { id: 'P004', memberId: 'M004', memberNama: 'Dewi Lestari', bookId: 'B002', bookJudul: 'Bumi Manusia', tanggalPinjam: '2024-12-12', tanggalKembali: '2024-12-19', tanggalDikembalikan: null, denda: 0, status: 'Dipinjam' },
            { id: 'P005', memberId: 'M005', memberNama: 'Rizky Pratama', bookId: 'B004', bookJudul: 'Cosmos', tanggalPinjam: '2024-12-08', tanggalKembali: '2024-12-15', tanggalDikembalikan: '2024-12-14', denda: 0, status: 'Dikembalikan' }
        ];
        saveBorrowings(borrowings);

        /* Aktivitas awal */
        const activities = [
            { type: 'return', message: 'Rizky Pratama mengembalikan buku "Cosmos"', time: new Date('2024-12-14T10:00:00').toISOString() },
            { type: 'borrow', message: 'Dewi Lestari meminjam buku "Bumi Manusia"', time: new Date('2024-12-12T09:00:00').toISOString() },
            { type: 'borrow', message: 'Budi Santoso meminjam buku "Atomic Habits"', time: new Date('2024-12-10T14:00:00').toISOString() },
            { type: 'return', message: 'Siti Nurhaliza mengembalikan buku "Sapiens" (Denda: Rp6.000)', time: new Date('2024-12-15T11:00:00').toISOString() },
            { type: 'return', message: 'Ahmad Fauzi mengembalikan buku "Laskar Pelangi"', time: new Date('2024-12-07T08:00:00').toISOString() },
            { type: 'add', message: 'Buku baru "Laut Bercerita" ditambahkan', time: new Date('2024-12-01T07:00:00').toISOString() }
        ];
        saveActivities(activities);
    }

    /* ============================================
       INISIALISASI APLIKASI
       ============================================ */
    function init() {
        /* Seed data jika belum ada */
        seedData();
        /* Set tanggal di navbar */
        updateNavbarDate();
        /* Render halaman awal (Dashboard) */
        renderDashboard();
        /* Update jam setiap menit */
        setInterval(updateNavbarDate, 60000);
    }

    /* Jalankan saat DOM siap */
    document.addEventListener('DOMContentLoaded', init);

    /*=====================
    Profil
    =====================*/
    function toggleProfile(){

        const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
        localStorage.removeItem("user");
        window.location.href = "/index.html";
    });
}

    const popup=document.getElementById("profile-popup");

    popup.classList.toggle("show");

    let user=JSON.parse(localStorage.getItem("user"));

    if(!user)
        return;

    document.getElementById("profile-name").innerHTML=user.nama;
    document.getElementById("profile-role").innerHTML=user.role;
    document.getElementById("profile-email").innerHTML=user.email;
    document.getElementById("profile-id").innerHTML="P"+String(user.id).padStart(4,"0");

}

/*======Tutup Profil====== */
window.onclick=function(e){

    if(!e.target.closest(".profile-container")){

        document
        .getElementById("profile-popup")
        .classList.remove("show");

    }

}