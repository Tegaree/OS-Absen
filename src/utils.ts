import type { Employee } from "./supabase";

/** Ambil nama site dari hasil join PostgREST (bisa object atau array). */
export function siteName(emp: Employee): string {
  const s = emp.sites;
  if (!s) return "-";
  return Array.isArray(s) ? (s[0]?.nama ?? "-") : s.nama;
}

/** Tanggal hari ini dalam zona waktu lokal, format YYYY-MM-DD. */
export function todayLocal(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Jam HH:MM dari string ISO (timestamp). */
export function formatTime(iso: string | null): string {
  if (!iso) return "-";
  return new Date(iso).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Tanggal dd/mm/yyyy dari string YYYY-MM-DD. */
export function formatDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-");
  return `${d}/${m}/${y}`;
}

/** Tampilkan toast Bootstrap. */
export function showToast(
  toastEl: HTMLElement,
  message: string,
  type: "success" | "danger" | "warning" = "success",
): void {
  toastEl.className = `toast align-items-center border-0 text-bg-${type}`;
  toastEl.querySelector<HTMLElement>("#toast-body")!.textContent = message;
  const { Toast } = (window as any).bootstrap;
  Toast.getOrCreateInstance(toastEl).show();
}
