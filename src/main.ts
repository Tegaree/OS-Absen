import "./style.css";
import { supabase } from "./supabase";
import type { Employee, Site } from "./supabase";
import {
  siteName,
  todayLocal,
  formatTime,
  formatDate,
  showToast,
} from "./utils";

const $ = <T extends HTMLElement>(sel: string): T =>
  document.querySelector<T>(sel)!;

const clockTime = $("#clock-time");
const clockDate = $("#clock-date");
const siteFilter = $("#site-filter") as HTMLSelectElement;
const employeeSelect = $("#employee-select") as HTMLSelectElement;
const employeeStatus = $("#employee-status");

const filterFrom = $("#filter-from") as HTMLInputElement;
const filterTo = $("#filter-to") as HTMLInputElement;
const filterSite = $("#filter-site") as HTMLSelectElement;
const btnReset = $("#btn-reset");
const rekapBody = $("#rekap-body");
const rekapCount = $("#rekap-count");
const employeeTableBody = $("#employee-table-body");

const toast = $("#toast");

let sites: Site[] = [];
let employees: Employee[] = [];
/** Cache absensi hari ini untuk semua karyawan (key = employee id). */
const todayStatus = new Map<string, { check_in: string | null; check_out: string | null }>();

// ================= Jam & tanggal realtime =================

function startClock(): void {
  const tick = () => {
    const now = new Date();
    clockTime.textContent = now.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    clockDate.textContent = now.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };
  tick();
  setInterval(tick, 1000);
}

/** Muat absensi semua karyawan untuk hari ini, lalu render ulang tabel. */
async function loadTodayStatuses(): Promise<void> {
  const { data, error } = await supabase
    .from("attendance")
    .select("employee_id, check_in, check_out")
    .eq("work_date", todayLocal());

  if (error) {
    console.error(error);
    return;
  }

  todayStatus.clear();
  for (const row of data ?? []) {
    todayStatus.set(row.employee_id, {
      check_in: row.check_in,
      check_out: row.check_out,
    });
  }
  renderEmployeeTable();
}

/** Badge status absensi untuk sel "Hari Ini" di tabel karyawan. */
function statusBadge(empId: string): string {
  const rec = todayStatus.get(empId);
  if (rec?.check_out) return '<span class="badge text-bg-primary">Selesai</span>';
  if (rec?.check_in) return '<span class="badge text-bg-success">Sedang bekerja</span>';
  return '<span class="badge text-bg-warning">Belum absen</span>';
}

/** Render tabel Data Karyawan (ID, nama, site, status hari ini). */
function renderEmployeeTable(): void {
  const selected = siteFilter.value;
  const list = employees.filter((e) => !selected || e.site_id === selected);

  if (!list.length) {
    employeeTableBody.innerHTML =
      '<tr><td colspan="4" class="text-center text-muted py-4">Tidak ada karyawan.</td></tr>';
    return;
  }

  employeeTableBody.innerHTML = list
    .map(
      (e) => `<tr>
        <td class="text-muted">${e.employee_id}</td>
        <td class="fw-semibold">${e.full_name}</td>
        <td>${siteName(e)}</td>
        <td>${statusBadge(e.id)}</td>
      </tr>`,
    )
    .join("");
}

/** Muat data master (site + karyawan) lalu isi semua dropdown. */
async function loadMasterData(): Promise<void> {
  const [{ data: sitesData, error: e1 }, { data: empsData, error: e2 }] =
    await Promise.all([
      supabase.from("sites").select("*").order("nama"),
      supabase
        .from("employees")
        .select("*, sites(nama)")
        .order("employee_id"),
    ]);

  if (e1 || e2) {
    showToast(toast, "Gagal memuat data karyawan. Periksa koneksi Supabase.", "danger");
    console.error(e1 ?? e2);
    return;
  }

  sites = (sitesData ?? []) as Site[];
  employees = (empsData ?? []) as Employee[];

  fillSiteOptions(siteFilter, /* withAll */ false);
  fillSiteOptions(filterSite, /* withAll */ true);
  fillEmployeeOptions();
  await loadTodayStatuses();
}

/** Isi dropdown site; opsional tambahkan opsi "Semua Site". */
function fillSiteOptions(select: HTMLSelectElement, withAll: boolean): void {
  select.innerHTML =
    (withAll ? '<option value="">Semua Site</option>' : "") +
    sites.map((s) => `<option value="${s.id}">${s.nama}</option>`).join("");
}

/** Isi dropdown karyawan sesuai filter site di tab Absen. */
function fillEmployeeOptions(): void {
  const selected = siteFilter.value;
  const list = employees.filter((e) => !selected || e.site_id === selected);

  employeeSelect.innerHTML = list.length
    ? list
        .map(
          (e) =>
            `<option value="${e.id}">${e.employee_id} — ${e.full_name} (${siteName(e)})</option>`,
        )
        .join("")
    : '<option value="">Tidak ada karyawan</option>';

  renderEmployeeStatus();
  renderEmployeeTable();
}

/** Ambil catatan absensi hari ini untuk satu karyawan (atau null). */
async function getTodayAttendance(employeeId: string) {
  const { data, error } = await supabase
    .from("attendance")
    .select("*")
    .eq("employee_id", employeeId)
    .eq("work_date", todayLocal())
    .maybeSingle();

  if (error) {
    console.error(error);
    showToast(toast, "Gagal membaca data absensi.", "danger");
  }
  return data;
}

/** Tampilkan kartu status absensi karyawan terpilih + tombol aksi. */
async function renderEmployeeStatus(): Promise<void> {
  const empId = employeeSelect.value;
  if (!empId) {
    employeeStatus.innerHTML = "";
    return;
  }

  const emp = employees.find((e) => e.id === empId);
  if (!emp) return;

  const record = await getTodayAttendance(empId);

  const masuk = record?.check_in as string | null;
  const pulang = record?.check_out as string | null;

  let badgeClass = "status-belum";
  let badgeText = "Belum absen hari ini";
  let buttons = "";

  if (pulang) {
    badgeClass = "status-selesai";
    badgeText = "Absensi hari ini sudah lengkap";
  } else if (masuk) {
    badgeClass = "status-masuk";
    badgeText = `Sudah absen masuk pukul ${formatTime(masuk)}`;
    buttons = `
      <button class="btn btn-danger" id="btn-checkout">
        <i class="bi bi-box-arrow-right me-1"></i>Absen Pulang
      </button>`;
  } else {
    buttons = `
      <button class="btn btn-success" id="btn-checkin">
        <i class="bi bi-box-arrow-in-right me-1"></i>Absen Masuk
      </button>`;
  }

  employeeStatus.innerHTML = `
    <div class="card shadow-sm status-card ${badgeClass}">
      <div class="card-body">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div>
            <h5 class="mb-1">
              ${emp.full_name}
              <span class="badge text-bg-secondary ms-1">${emp.employee_id}</span>
            </h5>
            <p class="mb-1 text-muted">
              <i class="bi bi-geo-alt me-1"></i>${siteName(emp)}
            </p>
            <p class="mb-0">
              <span class="badge text-bg-light border">${badgeText}</span>
              ${masuk ? `<span class="badge text-bg-success ms-1">Masuk ${formatTime(masuk)}</span>` : ""}
              ${pulang ? `<span class="badge text-bg-primary ms-1">Pulang ${formatTime(pulang)}</span>` : ""}
            </p>
          </div>
          <div class="d-grid gap-2">${buttons}</div>
        </div>
      </div>
    </div>`;

  $("#btn-checkin")?.addEventListener("click", () => checkIn(empId));
  $("#btn-checkout")?.addEventListener("click", () => checkOut(empId));
}

/** Validasi + catat absen masuk. */
async function checkIn(employeeId: string): Promise<void> {
  const existing = await getTodayAttendance(employeeId);

  if (existing?.check_in) {
    showToast(toast, "Anda sudah absen masuk hari ini. Tidak boleh dua kali.", "warning");
    return;
  }

  const { error } = await supabase.from("attendance").insert({
    employee_id: employeeId,
    work_date: todayLocal(),
    check_in: new Date().toISOString(),
  });

  if (error) {
    console.error(error);
    showToast(toast, "Gagal menyimpan absen masuk.", "danger");
    return;
  }

  showToast(toast, "Absen masuk berhasil dicatat.");
  await loadTodayStatuses();
  await renderEmployeeStatus();
  await renderRekap();
}

/** Validasi + catat absen pulang. */
async function checkOut(employeeId: string): Promise<void> {
  const existing = await getTodayAttendance(employeeId);

  if (!existing?.check_in) {
    showToast(toast, "Tidak bisa absen pulang sebelum absen masuk.", "warning");
    return;
  }
  if (existing.check_out) {
    showToast(toast, "Anda sudah absen pulang hari ini. Tidak boleh dua kali.", "warning");
    return;
  }

  const { error } = await supabase
    .from("attendance")
    .update({ check_out: new Date().toISOString() })
    .eq("id", existing.id);

  if (error) {
    console.error(error);
    showToast(toast, "Gagal menyimpan absen pulang.", "danger");
    return;
  }

  showToast(toast, "Absen pulang berhasil dicatat.");
  await loadTodayStatuses();
  await renderEmployeeStatus();
  await renderRekap();
}

/** Muat & render tabel riwayat dengan filter tanggal dan site. */
async function renderRekap(): Promise<void> {
  rekapBody.innerHTML = `<tr><td colspan="5" class="text-center py-4">
    <span class="spinner-border spinner-border-sm me-2"></span>Memuat…
  </td></tr>`;

  let query = supabase
    .from("attendance")
    .select("*, employees(employee_id, full_name, site_id, sites(nama))")
    .order("work_date", { ascending: false })
    .order("check_in", { ascending: false });

  if (filterFrom.value) query = query.gte("work_date", filterFrom.value);
  if (filterTo.value) query = query.lte("work_date", filterTo.value);
  if (filterSite.value) {
    // Filter berdasarkan site lewat daftar id karyawan pada site tsb.
    const ids = employees
      .filter((e) => e.site_id === filterSite.value)
      .map((e) => e.id);
    query = ids.length
      ? query.in("employee_id", ids)
      : query.eq("employee_id", "00000000-0000-0000-0000-000000000000");
  }

  const { data, error } = await query;

  if (error) {
    console.error(error);
    rekapBody.innerHTML =
      '<tr><td colspan="5" class="text-center text-danger py-4">Gagal memuat riwayat.</td></tr>';
    return;
  }

  const rows = data ?? [];
  rekapCount.textContent = `${rows.length} catatan absensi`;

  if (!rows.length) {
    rekapBody.innerHTML =
      '<tr><td colspan="5" class="text-center text-muted py-4">Tidak ada data absensi.</td></tr>';
    return;
  }

  rekapBody.innerHTML = rows
    .map((r: any) => {
      const emp = r.employees;
      const site = Array.isArray(emp?.sites) ? emp.sites[0]?.nama : emp?.sites?.nama;
      return `<tr>
        <td>${emp?.full_name ?? "-"} <small class="text-muted">${emp?.employee_id ?? ""}</small></td>
        <td>${site ?? "-"}</td>
        <td>${formatDate(r.work_date)}</td>
        <td><span class="badge text-bg-success">${formatTime(r.check_in)}</span></td>
        <td><span class="badge text-bg-primary">${formatTime(r.check_out)}</span></td>
      </tr>`;
    })
    .join("");
}

// ================= Event listeners =================

siteFilter.addEventListener("change", fillEmployeeOptions);
employeeSelect.addEventListener("change", renderEmployeeStatus);
[filterFrom, filterTo, filterSite].forEach((el) =>
  el.addEventListener("change", renderRekap),
);
btnReset.addEventListener("click", () => {
  filterFrom.value = "";
  filterTo.value = "";
  filterSite.value = "";
  renderRekap();
});

// ================= Inisialisasi =================

(async () => {
  startClock();
  await loadMasterData();
  await renderRekap();
})();
