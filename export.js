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
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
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


export function exportRowsToCSV(rows, filename = "miidt_datos_filtrados.csv") {
  const headers = ["timestamp_iso", "hora_local", "device_group", "device_id", "sensor_key", "sensor_type", "session_id", "x", "y", "magnitud"];
  const body = rows.map(r => [
    safe(r.tsIso), safe(r.label), safe(r.devKey), safe(r.deviceId), safe(r.sensorKey), safe(r.sensorType), safe(r.sessionId), num(r.x), num(r.y), num(r.mag)
  ]);
  const csv = [headers, ...body].map(cols => cols.join(",")).join("\n");
  downloadBlob("\ufeff" + csv, filename, "text/csv;charset=utf-8;");
}

export function exportRowsToXLSX(rows, filename = "miidt_datos_filtrados.xlsx") {
  if (!window.XLSX) {
    exportRowsToCSV(rows, filename.replace(/\.xlsx$/i, ".csv"));
    return false;
  }
  const data = rows.map(r => ({
    timestamp_iso: r.tsIso,
    hora_local: r.label,
    grupo_dispositivo: r.devKey,
    device_id: r.deviceId,
    sensor_key: r.sensorKey,
    sensor_type: r.sensorType,
    session_id: r.sessionId,
    x: Number.isFinite(Number(r.x)) ? Number(r.x) : null,
    y: Number.isFinite(Number(r.y)) ? Number(r.y) : null,
    magnitud: Number.isFinite(Number(r.mag)) ? Number(r.mag) : null,
  }));
  const ws = window.XLSX.utils.json_to_sheet(data);
  ws["!cols"] = [
    { wch: 26 }, { wch: 12 }, { wch: 18 }, { wch: 22 }, { wch: 10 }, { wch: 18 }, { wch: 22 },
    { wch: 14 }, { wch: 14 }, { wch: 14 }
  ];
  const wb = window.XLSX.utils.book_new();
  window.XLSX.utils.book_append_sheet(wb, ws, "datos_filtrados");
  window.XLSX.writeFile(wb, filename);
  return true;
}

function downloadBlob(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}
