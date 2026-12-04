// 本地日期（YYYY-MM-DD）。不用 toISOString()，否则东八区凌晨会算成前一天。
export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// 只接受 YYYY-MM-DD，避免 CSV 里的脏值进入 date 字段。
export function validDateOrToday(value: string | undefined): string {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value.trim()) ? value.trim() : todayISO();
}
