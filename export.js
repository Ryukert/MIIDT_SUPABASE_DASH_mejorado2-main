export function exportLogToCSV(rows, filename = "miidt_log.csv") {
  const headers = ["hora_local", "device", "sensor", "x", "y", "magnitud"];
  const body = rows.map(r => [
    safe(r.label),
    safe(r.device),
    safe(r.sensor),
    num(r.x),
    num(r.y),
    num(r.mag),
  ]);

  const csv = [headers, ...body].map(cols => cols.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();

  setTimeout(() => URL.revokeObjectURL(url), 500);
}

function safe(v) {
  const s = String(v ?? "").replaceAll('"', '""');
  return `"${s}"`;
}

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? String(n) : "";
}
