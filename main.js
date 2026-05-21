import { $id, setDot } from "./dom.js";
import { wireBasicControls } from "./controls.js";
import { createLogTable } from "./logTable.js";

import { createSbClient, loadSupabaseCfg, saveSupabaseCfg } from "./supabase.js";
import { pickSensorKey } from "./sensors.js";

import { createChartsByDevice, pushPoint, redraw } from "./charts.js";
import { rmsMag, fmt } from "./rms.js";

import { fetchHistory } from "./history.js";
import { exportLogToCSV, exportRowsToCSV, exportRowsToXLSX } from "./export.js";
import { startSimulator, stopSimulator } from "./simulator.js";
import { subscribeRealtime } from "./supabaseLive.js";

import { loadFirebaseCfg, saveFirebaseCfg, createFbClient } from "./firebase.js";
import { fetchFirebaseHistory } from "./firebaseHistory.js";
import { subscribeFirebaseRealtime } from "./firebaseLive.js";

// ---------------- UI
const ui = {
  dbSource: $id("dbSource"),
  supabaseCfg: $id("supabaseCfg"),
  firebaseCfg: $id("firebaseCfg"),

  sbUrl: $id("sbUrl"),
  sbAnon: $id("sbAnon"),
  sbTable: $id("sbTable"),

  fbApiKey: $id("fbApiKey"),
  fbAuthDomain: $id("fbAuthDomain"),
  fbDbUrl: $id("fbDbUrl"),
  fbPath: $id("fbPath"),
  fbTsField: $id("fbTsField"),
  limitLast: $id("limitLast"),
  sessionId: $id("sessionId"),
  btnConnect: $id("btnConnect"),
  btnDisconnect: $id("btnDisconnect"),

  dotDb: $id("dotDb"),
  dotRt: $id("dotRt"),
  dbStatus: $id("dbStatus"),
  dbStatusHero: $id("dbStatusHero"),
  rtStatus: $id("rtStatus"),
  sourceBadge: $id("sourceBadge"),
  sessionBadge: $id("sessionBadge"),
  totalSamples: $id("totalSamples"),
  totalSamplesMini: $id("totalSamplesMini"),
  pcSamples: $id("pcSamples"),
  rpiSamples: $id("rpiSamples"),
  lastSeen: $id("lastSeen"),
  activeDevice: $id("activeDevice"),
  activeSensor: $id("activeSensor"),

  pauseBtn: $id("pauseBtn"),
  clearBtn: $id("clearBtn"),
  exportBtn: $id("exportBtn"),
  simBtn: $id("simBtn"),

  winSel: $id("winSel"),
  decSel: $id("decSel"),
  winLabel: $id("winLabel"),
  decLabel: $id("decLabel"),

  autoScroll: $id("autoScroll"),
  logScroll: $id("logScroll"),
  logBody: $id("logBody"),

  btnSetBaseline: $id("btnSetBaseline"),
  btnClearBaseline: $id("btnClearBaseline"),
  rmsNow: $id("rmsNow"),
  rmsBase: $id("rmsBase"),
  rmsRatio: $id("rmsRatio"),
  noticeBox: $id("noticeBox"),
  noticeText: $id("noticeText"),
  currentMode: $id("currentMode"),
  streamState: $id("streamState"),
  sampleAge: $id("sampleAge"),
  uiState: $id("uiState"),
  tzBadge: $id("tzBadge"),
  healthScore: $id("healthScore"),
  healthState: $id("healthState"),
  filterDevice: $id("filterDevice"),
  filterSensor: $id("filterSensor"),
  filterDateStart: $id("filterDateStart"),
  filterDateEnd: $id("filterDateEnd"),
  filterTimeStart: $id("filterTimeStart"),
  filterTimeEnd: $id("filterTimeEnd"),
  filterSearch: $id("filterSearch"),
  btnApplyFilters: $id("btnApplyFilters"),
  btnExportFilteredCsv: $id("btnExportFilteredCsv"),
  btnExportFilteredXlsx: $id("btnExportFilteredXlsx"),
  filteredCount: $id("filteredCount"),
  filterSummary: $id("filterSummary"),

  // ===== KPI IDs =====
  pc_first_A_t: $id("pc_first_A_t"), pc_first_A_x: $id("pc_first_A_x"), pc_first_A_y: $id("pc_first_A_y"),
  pc_first_B_t: $id("pc_first_B_t"), pc_first_B_x: $id("pc_first_B_x"), pc_first_B_y: $id("pc_first_B_y"),
  pc_first_C_t: $id("pc_first_C_t"), pc_first_C_x: $id("pc_first_C_x"), pc_first_C_y: $id("pc_first_C_y"),

  pc_last_A_t: $id("pc_last_A_t"), pc_last_A_x: $id("pc_last_A_x"), pc_last_A_y: $id("pc_last_A_y"),
  pc_last_B_t: $id("pc_last_B_t"), pc_last_B_x: $id("pc_last_B_x"), pc_last_B_y: $id("pc_last_B_y"),
  pc_last_C_t: $id("pc_last_C_t"), pc_last_C_x: $id("pc_last_C_x"), pc_last_C_y: $id("pc_last_C_y"),

  rpi_first_A_t: $id("rpi_first_A_t"), rpi_first_A_x: $id("rpi_first_A_x"), rpi_first_A_y: $id("rpi_first_A_y"),
  rpi_first_B_t: $id("rpi_first_B_t"), rpi_first_B_x: $id("rpi_first_B_x"), rpi_first_B_y: $id("rpi_first_B_y"),
  rpi_first_C_t: $id("rpi_first_C_t"), rpi_first_C_x: $id("rpi_first_C_x"), rpi_first_C_y: $id("rpi_first_C_y"),

  rpi_last_A_t: $id("rpi_last_A_t"), rpi_last_A_x: $id("rpi_last_A_x"), rpi_last_A_y: $id("rpi_last_A_y"),
  rpi_last_B_t: $id("rpi_last_B_t"), rpi_last_B_x: $id("rpi_last_B_x"), rpi_last_B_y: $id("rpi_last_B_y"),
  rpi_last_C_t: $id("rpi_last_C_t"), rpi_last_C_x: $id("rpi_last_C_x"), rpi_last_C_y: $id("rpi_last_C_y"),
};

// ---------------- state
let sb = null;
let sub = null;
let fb = null;

let paused = false;
let simOn = false;

let maxPoints = Number(ui.winSel.value || 400);
let decimation = Number(ui.decSel.value || 1);

ui.winLabel.textContent = String(maxPoints);
ui.decLabel.textContent = String(decimation);

const chartsByDevice = createChartsByDevice();

const log = createLogTable({
  tbodyEl: ui.logBody,
  scrollEl: ui.logScroll,
  autoScrollEl: ui.autoScroll,
  maxRows: 250
});

const buffersByDevice = {
  PC:  { A: [], B: [], C: [] },
  RPI: { A: [], B: [], C: [] },
};

let baselineRms = null;
let decCounter = 0;
const overview = { total: 0, PC: 0, RPI: 0, lastSeen: '-', activeDevice: '-', activeSensor: '-' };
const capturedRows = [];
let filteredRowsCache = [];

// KPI: “primera lectura” solo 1 vez por device/sensor
const kpiFirstSet = { PC: { A:false, B:false, C:false }, RPI: { A:false, B:false, C:false } };

// Mapeo real de device_id -> PC/RPI (auto)
const deviceIdMap = new Map(); // device_id exacto -> "PC" | "RPI"
const UI_PREFS_LS = "MIIDT_UI_PREFS_v2";
let lastSampleTsMs = null;
let busy = false;

// ---------------- helpers
function setDb(on) {
  ui.dbStatus.textContent = on ? "ON" : "OFF";
  ui.dbStatusHero.textContent = on ? "Conectado" : "Desconectado";
  setDot(ui.dotDb, on ? "ok" : "bad");
}

function setRt(status) {
  const ok = status === "SUBSCRIBED";
  ui.rtStatus.textContent = ok ? "ON" : (status || "OFF");
  setDot(ui.dotRt, ok ? "ok" : (status ? "warn" : "bad"));
  if (ui.streamState) {
    ui.streamState.textContent = ok ? "Realtime activo" : (status ? `Realtime: ${status}` : "En espera");
  }
}

function setBusy(isBusy, label = "Conectar") {
  busy = isBusy;
  if (ui.btnConnect) {
    ui.btnConnect.disabled = isBusy;
    ui.btnConnect.textContent = isBusy ? "Conectando..." : label;
  }
  if (ui.btnDisconnect) ui.btnDisconnect.disabled = isBusy;
  if (ui.uiState) ui.uiState.textContent = isBusy ? "Procesando" : (paused ? "Pausada" : "Activa");
}

function setNotice(text, type = "info") {
  if (!ui.noticeBox || !ui.noticeText) return;
  ui.noticeBox.className = `notice ${type} mt-3`;
  ui.noticeText.textContent = text;
}

function fmt6(v){
  const n = Number(v);
  if (!Number.isFinite(n)) return "-";
  return n.toFixed(6);
}

// ✅ Hora local del navegador, útil si el panel se opera desde Tijuana, Guerrero u otra sede.
function fmtLocalHHMMSS(ts){
  const d = ts instanceof Date ? ts : new Date(ts);
  if (isNaN(d)) return "-";
  return new Intl.DateTimeFormat('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(d);
}

function fmtLocalDate(ts){
  const d = ts instanceof Date ? ts : new Date(ts);
  if (isNaN(d)) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function fmtLocalTimeHM(ts){
  const d = ts instanceof Date ? ts : new Date(ts);
  if (isNaN(d)) return "";
  return `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;
}

function fmtLocalLabel(ts){
  return fmtLocalHHMMSS(ts);
}

// ✅ Si falta algún id, NO romper
function setText(el, value){
  if (!el) return;
  el.textContent = value;
}

function saveUiPrefs(){
  try {
    localStorage.setItem(UI_PREFS_LS, JSON.stringify({
      limitLast: ui.limitLast?.value || "2000",
      sessionId: ui.sessionId?.value || "",
      winSel: ui.winSel?.value || "400",
      decSel: ui.decSel?.value || "1",
      autoScroll: !!ui.autoScroll?.checked,
    }));
  } catch {}
}

function loadUiPrefs(){
  try {
    const raw = localStorage.getItem(UI_PREFS_LS);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function updateSampleAgeUI(){
  if (!ui.sampleAge) return;
  if (!lastSampleTsMs) {
    ui.sampleAge.textContent = "-";
    return;
  }
  const sec = Math.max(0, Math.floor((Date.now() - lastSampleTsMs) / 1000));
  if (sec < 5) ui.sampleAge.textContent = `${sec}s`;
  else if (sec < 60) ui.sampleAge.textContent = `${sec}s`;
  else {
    const min = Math.floor(sec / 60);
    const rem = sec % 60;
    ui.sampleAge.textContent = `${min}m ${rem}s`;
  }
}

function updateOverviewUI(){
  ui.totalSamples.textContent = String(overview.total);
  ui.totalSamplesMini.textContent = String(overview.total);
  ui.pcSamples.textContent = String(overview.PC);
  ui.rpiSamples.textContent = String(overview.RPI);
  ui.lastSeen.textContent = overview.lastSeen;
  ui.activeDevice.textContent = overview.activeDevice;
  ui.activeSensor.textContent = overview.activeSensor;
}

function setHealthState(ratio){
  if (!ui.healthScore || !ui.healthState) return;
  ui.healthScore.classList.remove('health-ok','health-warn','health-risk');
  ui.healthState.classList.remove('health-ok','health-warn','health-risk');
  if (!Number.isFinite(ratio)) {
    ui.healthScore.textContent = 'Sin baseline';
    ui.healthState.textContent = 'Pendiente';
    return;
  }
  ui.healthScore.textContent = `${ratio.toFixed(3)}×`;
  if (ratio < 1.25) {
    ui.healthState.textContent = 'Normal';
    ui.healthScore.classList.add('health-ok');
    ui.healthState.classList.add('health-ok');
  } else if (ratio < 1.75) {
    ui.healthState.textContent = 'Vigilancia';
    ui.healthScore.classList.add('health-warn');
    ui.healthState.classList.add('health-warn');
  } else {
    ui.healthState.textContent = 'Revisar señal';
    ui.healthScore.classList.add('health-risk');
    ui.healthState.classList.add('health-risk');
  }
}

function getFilteredRows(){
  const dev = ui.filterDevice?.value || 'all';
  const sensor = ui.filterSensor?.value || 'all';
  const d0 = ui.filterDateStart?.value || '';
  const d1 = ui.filterDateEnd?.value || '';
  const t0 = ui.filterTimeStart?.value || '';
  const t1 = ui.filterTimeEnd?.value || '';
  const q = String(ui.filterSearch?.value || '').trim().toLowerCase();

  return capturedRows.filter(r => {
    if (dev !== 'all' && r.devKey !== dev) return false;
    if (sensor !== 'all' && r.sensorKey !== sensor) return false;
    if (d0 && r.localDate < d0) return false;
    if (d1 && r.localDate > d1) return false;
    if (t0 && r.localTime < t0) return false;
    if (t1 && r.localTime > t1) return false;
    if (q) {
      const hay = `${r.deviceId} ${r.sensorType} ${r.sessionId} ${r.devKey}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function updateFilterSummary(){
  filteredRowsCache = getFilteredRows();
  if (ui.filteredCount) ui.filteredCount.textContent = String(filteredRowsCache.length);
  if (!ui.filterSummary) return;
  const parts = [];
  const dev = ui.filterDevice?.value || 'all';
  const sensor = ui.filterSensor?.value || 'all';
  if (dev !== 'all') parts.push(`dispositivo ${dev}`);
  if (sensor !== 'all') parts.push(`sensor ${sensor}`);
  if (ui.filterDateStart?.value || ui.filterDateEnd?.value) parts.push(`fecha ${ui.filterDateStart?.value || 'inicio'} a ${ui.filterDateEnd?.value || 'fin'}`);
  if (ui.filterTimeStart?.value || ui.filterTimeEnd?.value) parts.push(`hora ${ui.filterTimeStart?.value || '00:00'} a ${ui.filterTimeEnd?.value || '23:59'}`);
  if (ui.filterSearch?.value) parts.push(`búsqueda "${ui.filterSearch.value}"`);
  ui.filterSummary.textContent = parts.length
    ? `Filtro activo: ${parts.join(' · ')}. Registros listos para exportar: ${filteredRowsCache.length}.`
    : `Sin filtros aplicados. Registros capturados listos para exportar: ${filteredRowsCache.length}.`;
}

function resetOverview(){
  overview.total = 0;
  overview.PC = 0;
  overview.RPI = 0;
  overview.lastSeen = '-';
  overview.activeDevice = '-';
  overview.activeSensor = '-';
  lastSampleTsMs = null;
  if (ui.currentMode) ui.currentMode.textContent = 'Sin conexión';
  if (ui.streamState) ui.streamState.textContent = 'En espera';
  updateOverviewUI();
  updateSampleAgeUI();
}

// ✅ Auto-detectar los 2 device_id usando el histórico (sirve para Supabase y Firebase)
function detectDeviceIdsFromRows(rows){
  deviceIdMap.clear();

  const uniq = [];
  const seen = new Set();
  const tail = (rows || []).slice(-3000).reverse();
  for (const r of tail) {
    const id = String(r?.device_id || "").trim();
    if (!id) continue;
    if (!seen.has(id)) { seen.add(id); uniq.push(id); }
    if (uniq.length >= 4) break;
  }

  let pc = null, rpi = null;
  for (const id of uniq) {
    const s = id.toLowerCase();
    if (!rpi && s.includes("rpi")) rpi = id;
    if (!pc && s.includes("pc")) pc = id;
  }
  if (!pc && uniq[0]) pc = uniq[0];
  if (!rpi && uniq[1]) rpi = uniq[1];
  if (pc && rpi && pc === rpi && uniq[1]) rpi = uniq[1];

  if (pc) deviceIdMap.set(pc, "PC");
  if (rpi) deviceIdMap.set(rpi, "RPI");
}

function deviceKeyFromId(deviceId) {
  const id = String(deviceId || "").trim();
  if (!id) return null;

  if (deviceIdMap.has(id)) return deviceIdMap.get(id);

  const s = id.toLowerCase();
  if (s.includes("rpi")) return "RPI";
  if (s.includes("pc")) return "PC";

  return null;
}

function updateKpi(devKey, key, ts, x, y) {
  const prefix = devKey === "PC" ? "pc" : "rpi";
  const T = fmtLocalHHMMSS(ts);
  const X = fmt6(x);
  const Y = fmt6(y);

  if (!kpiFirstSet[devKey][key]) {
    setText(ui[`${prefix}_first_${key}_t`], T);
    setText(ui[`${prefix}_first_${key}_x`], X);
    setText(ui[`${prefix}_first_${key}_y`], Y);
    kpiFirstSet[devKey][key] = true;
  }

  setText(ui[`${prefix}_last_${key}_t`], T);
  setText(ui[`${prefix}_last_${key}_x`], X);
  setText(ui[`${prefix}_last_${key}_y`], Y);
}

function updateRmsUI() {
  const rmsRpiC = rmsMag(buffersByDevice.RPI.C);
  const rmsPcC  = rmsMag(buffersByDevice.PC.C);
  const rms = Number.isFinite(rmsRpiC) ? rmsRpiC : rmsPcC;

  ui.rmsNow.textContent = fmt(rms);
  ui.rmsBase.textContent = fmt(baselineRms);

  if (Number.isFinite(rms) && Number.isFinite(baselineRms) && baselineRms > 0) {
    const ratio = rms / baselineRms;
    ui.rmsRatio.textContent = ratio.toFixed(3);
    setHealthState(ratio);
  } else {
    ui.rmsRatio.textContent = "-";
    setHealthState(null);
  }
}

function clearAll() {
  kpiFirstSet.PC = { A:false, B:false, C:false };
  kpiFirstSet.RPI = { A:false, B:false, C:false };

  for (const dev of ["pc","rpi"]) {
    for (const k of ["A","B","C"]) {
      setText(ui[`${dev}_first_${k}_t`], "-");
      setText(ui[`${dev}_first_${k}_x`], "-");
      setText(ui[`${dev}_first_${k}_y`], "-");
      setText(ui[`${dev}_last_${k}_t`], "-");
      setText(ui[`${dev}_last_${k}_x`], "-");
      setText(ui[`${dev}_last_${k}_y`], "-");
    }
  }

  for (const devKey of ["PC", "RPI"]) {
    for (const k of ["A","B","C"]) {
      buffersByDevice[devKey][k].length = 0;

      const ch = chartsByDevice[devKey][k];
      ch.data.labels = [];
      ch.data.datasets[0].data = [];
      ch.data.datasets[1].data = [];
      redraw(ch);
    }
  }

  log.clear();
  capturedRows.length = 0;
  updateFilterSummary();
  resetOverview();
  updateRmsUI();
  setNotice('Vista limpia. Puedes volver a cargar histórico o continuar con realtime.', 'info');
}

function ingestRow(row) {
  if (paused) return;

  decCounter++;
  if (decimation > 1 && (decCounter % decimation !== 0)) return;

  const devKey = deviceKeyFromId(row.device_id);
  if (!devKey) return;

  const ts = row.ts ? new Date(row.ts) : new Date();

  // Hora local (MX) para tabla, KPIs y gráficas
  const labelLocal = fmtLocalLabel(ts);

  const sensorType = row.sensor_type ?? row.sensor ?? "lsm6dsox";
  const key = pickSensorKey(sensorType);

  const x = Number(row.x_value ?? row.x ?? 0);
  const y = Number(row.y_value ?? row.y ?? 0);

  // KPI
  updateKpi(devKey, key, ts, x, y);

  // buffers + chart (también con etiqueta UTC)
  const point = { t: ts.getTime(), x, y, label: labelLocal, sensor: sensorType, device: row.device_id };
  const mag = Math.hypot(x, y);
  capturedRows.push({
    tsMs: ts.getTime(),
    tsIso: ts.toISOString(),
    label: labelLocal,
    localDate: fmtLocalDate(ts),
    localTime: fmtLocalTimeHM(ts),
    devKey,
    deviceId: row.device_id || devKey,
    sensorKey: key,
    sensorType,
    sessionId: row.session_id || '',
    x, y, mag,
  });
  if (capturedRows.length % 25 === 0 || capturedRows.length < 10) updateFilterSummary();

  const buf = buffersByDevice[devKey][key];
  buf.push(point);
  while (buf.length > maxPoints) buf.shift();

  const chart = chartsByDevice[devKey][key];
  pushPoint(chart, labelLocal, x, y, maxPoints);
  redraw(chart);

  // log
  log.push({ label: labelLocal, device: row.device_id || devKey, sensor: `${devKey} • ${sensorType}`, x, y, mag });

  overview.total += 1;
  overview[devKey] += 1;
  overview.lastSeen = labelLocal;
  overview.activeDevice = row.device_id || devKey;
  overview.activeSensor = sensorType;
  lastSampleTsMs = ts.getTime();
  if (ui.currentMode) ui.currentMode.textContent = simOn ? 'Simulación local' : `Conectado a ${ui.sourceBadge.textContent}`;
  if (ui.streamState) ui.streamState.textContent = paused ? 'Pausado por usuario' : 'Recibiendo datos';
  updateOverviewUI();
  updateSampleAgeUI();

  updateRmsUI();
}

// ---------------- connect
// ---------------- source selector UI
const DB_SOURCE_LS = "MIIDT_DB_SOURCE_v1";

function applySourceUI(src){
  const isFb = src === 'firebase';
  ui.supabaseCfg?.classList.toggle('hidden', isFb);
  ui.firebaseCfg?.classList.toggle('hidden', !isFb);
}

// ---------------- connect (Supabase o Firebase)
async function connectSelected() {
  if (busy) return;
  const src = (ui.dbSource?.value || 'supabase').trim();
  localStorage.setItem(DB_SOURCE_LS, src);
  applySourceUI(src);
  ui.sourceBadge.textContent = src === 'firebase' ? 'Firebase RTDB' : 'Supabase';
  ui.sessionBadge.textContent = ui.sessionId.value.trim() || 'Sin filtro';

  const limitLast = Number(ui.limitLast.value || 2000);
  const sessionId = ui.sessionId.value.trim();
  saveUiPrefs();

  await disconnectAll();
  clearAll();
  setBusy(true);
  setNotice(`Intentando conectar con ${src === 'firebase' ? 'Firebase RTDB' : 'Supabase'}...`, 'info');

  try {
    let data = [];

    if (src === 'firebase') {
      const fbCfg = {
        apiKey: ui.fbApiKey.value.trim(),
        authDomain: ui.fbAuthDomain.value.trim(),
        databaseURL: ui.fbDbUrl.value.trim(),
        path: ui.fbPath.value.trim() || 'sensor_data',
        tsField: ui.fbTsField.value.trim() || 'timestamp',
      };

      if (!fbCfg.apiKey || !fbCfg.authDomain || !fbCfg.databaseURL) {
        alert('Falta apiKey / authDomain / databaseURL de Firebase');
        return;
      }

      saveFirebaseCfg(fbCfg);
      fb = await createFbClient(fbCfg);
      setDb(true);
      setRt('');
      if (ui.currentMode) ui.currentMode.textContent = 'Firebase RTDB';

      data = await fetchFirebaseHistory({
        fb,
        path: fbCfg.path,
        tsField: fbCfg.tsField,
        limitLast,
        sessionId,
      });

      detectDeviceIdsFromRows(data);
      for (const row of data) ingestRow(row);

      try { if (sub) await sub.stop(); } catch {}
      sub = subscribeFirebaseRealtime({
        fb,
        path: fbCfg.path,
        tsField: fbCfg.tsField,
        sessionId,
        onStatus: setRt,
        onInsert: (row) => {
          if (sessionId && String(row?.session_id || '').trim() !== String(sessionId).trim()) return;
          ingestRow(row);
        },
      });

    } else {
      const url = ui.sbUrl.value.trim();
      const anon = ui.sbAnon.value.trim();
      const table = ui.sbTable.value.trim() || "sensor_data";

      if (!url || !anon) {
        alert("Pon tu Supabase URL y tu Anon Key.");
        return;
      }

      saveSupabaseCfg({ url, anon, table });
      sb = createSbClient(url, anon);
      if (ui.currentMode) ui.currentMode.textContent = 'Supabase';

      // Ping rápido
      const { error } = await sb.from(table).select("ts").limit(1);
      if (error) throw error;
      setDb(true);

      data = await fetchHistory({ sb, table, limitLast, sessionId });

      detectDeviceIdsFromRows(data);
      for (const row of data) ingestRow(row);

      try { if (sub) await sub.stop(); } catch {}
      sub = subscribeRealtime({
        sb,
        table,
        onStatus: setRt,
        onInsert: (row) => {
          if (sessionId && String(row?.session_id || '').trim() !== String(sessionId).trim()) return;
          ingestRow(row);
        },
      });
    }

    setNotice(`Conexión establecida. Histórico cargado: ${data.length} registros visibles.`, 'ok');
  } catch (e) {
    console.error(e);
    setNotice(`Error conectando: ${e?.message || e}`, 'error');
    alert(`Error conectando: ${e?.message || e}`);
    await disconnectAll();
  } finally {
    setBusy(false, 'Conectar');
  }
}

// ---------------- disconnect
async function disconnectAll() {
  try { if (sub) await sub.stop(); } catch {}
  sub = null;

  try { if (sb) await sb.removeAllChannels(); } catch {}
  sb = null;

  fb = null;

  setDb(false);
  setRt("");
  if (ui.currentMode) ui.currentMode.textContent = 'Sin conexión';
  if (ui.streamState) ui.streamState.textContent = 'En espera';
  lastSampleTsMs = null;
  updateSampleAgeUI();
}

// ---------------- wire
ui.btnConnect.addEventListener("click", connectSelected);
ui.btnDisconnect.addEventListener("click", disconnectAll);

wireBasicControls({
  ui,
  onPause: () => {
    paused = !paused;
    ui.pauseBtn.textContent = paused ? "Reanudar" : "Pausar";
    if (ui.uiState) ui.uiState.textContent = paused ? 'Pausada' : 'Activa';
    if (ui.streamState) ui.streamState.textContent = paused ? 'Pausado por usuario' : (sub || simOn ? 'Recibiendo datos' : 'En espera');
    setNotice(paused ? 'La visualización quedó en pausa. Los nuevos puntos no se agregan hasta reanudar.' : 'Visualización reanudada.', paused ? 'warn' : 'ok');
  },
  onClear: () => clearAll(),
  onExport: () => {
    exportLogToCSV(log.getRows(), "miidt_log.csv");
    setNotice('CSV exportado con las filas visibles del log.', 'ok');
  },
  onSimToggle: () => {
    simOn = !simOn;
    ui.simBtn.textContent = simOn ? "Simulador ON" : "Simulador OFF";
    if (ui.currentMode) ui.currentMode.textContent = simOn ? 'Simulación local' : (sb || fb ? `Conectado a ${ui.sourceBadge.textContent}` : 'Sin conexión');
    if (ui.streamState) ui.streamState.textContent = simOn ? 'Generando muestras simuladas' : (sb || fb ? 'Recibiendo datos' : 'En espera');
    setNotice(simOn ? 'Simulador local activado.' : 'Simulador local desactivado.', simOn ? 'warn' : 'info');
    if (simOn) {
      startSimulator({
        onSample: (r) => ingestRow({
          ts: r.ts,
          device_id: "pc_simulator",
          sensor_type: r.sensor_type,
          x_value: r.x_value,
          y_value: r.y_value
        })
      });
    } else {
      stopSimulator();
    }
  },
  onWinChange: (v) => {
    maxPoints = v;
    ui.winLabel.textContent = String(maxPoints);
    saveUiPrefs();
    for (const devKey of ["PC", "RPI"]) {
      for (const k of ["A","B","C"]) {
        const buf = buffersByDevice[devKey][k];
        while (buf.length > maxPoints) buf.shift();
      }
    }
    updateRmsUI();
  },
  onDecChange: (v) => {
    decimation = Math.max(1, v);
    ui.decLabel.textContent = String(decimation);
    saveUiPrefs();
  },
  onBaselineSet: () => {
    const rpiC = rmsMag(buffersByDevice.RPI.C);
    const pcC  = rmsMag(buffersByDevice.PC.C);
    baselineRms = Number.isFinite(rpiC) ? rpiC : pcC;
    updateRmsUI();
    setNotice('Baseline RMS capturado con las muestras visibles actuales.', 'ok');
  },
  onBaselineClear: () => {
    baselineRms = null;
    updateRmsUI();
    setNotice('Baseline RMS eliminado.', 'info');
  },
});

ui.btnApplyFilters?.addEventListener('click', () => {
  updateFilterSummary();
  setNotice(`Filtros aplicados. Registros encontrados: ${filteredRowsCache.length}.`, filteredRowsCache.length ? 'ok' : 'warn');
});

for (const el of [ui.filterDevice, ui.filterSensor, ui.filterDateStart, ui.filterDateEnd, ui.filterTimeStart, ui.filterTimeEnd, ui.filterSearch]) {
  el?.addEventListener('change', updateFilterSummary);
  el?.addEventListener('input', updateFilterSummary);
}

ui.btnExportFilteredCsv?.addEventListener('click', () => {
  updateFilterSummary();
  exportRowsToCSV(filteredRowsCache, `miidt_datos_${new Date().toISOString().slice(0,10)}.csv`);
  setNotice(`CSV filtrado exportado con ${filteredRowsCache.length} registros.`, 'ok');
});

ui.btnExportFilteredXlsx?.addEventListener('click', () => {
  updateFilterSummary();
  const ok = exportRowsToXLSX(filteredRowsCache, `miidt_datos_${new Date().toISOString().slice(0,10)}.xlsx`);
  setNotice(ok ? `Excel exportado con ${filteredRowsCache.length} registros.` : 'No se pudo cargar SheetJS; se exportó CSV como respaldo.', ok ? 'ok' : 'warn');
});

// ---------------- boot
(function boot() {
  setDb(false); setRt("");
  if (ui.tzBadge) ui.tzBadge.textContent = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local';
  resetOverview();
  updateFilterSummary();
  setNotice('Listo para conectar. Las credenciales se guardan solo en este navegador.', 'info');
  const src = localStorage.getItem(DB_SOURCE_LS) || 'supabase';
  if (ui.dbSource) ui.dbSource.value = src;
  applySourceUI(src);
  ui.sourceBadge.textContent = src === 'firebase' ? 'Firebase RTDB' : 'Supabase';
  ui.sessionBadge.textContent = 'Sin filtro';

  const prefs = loadUiPrefs();
  if (prefs?.limitLast) ui.limitLast.value = prefs.limitLast;
  if (typeof prefs?.sessionId === 'string') ui.sessionId.value = prefs.sessionId;
  if (prefs?.winSel) ui.winSel.value = prefs.winSel;
  if (prefs?.decSel) ui.decSel.value = prefs.decSel;
  if (typeof prefs?.autoScroll === 'boolean' && ui.autoScroll) ui.autoScroll.checked = prefs.autoScroll;
  maxPoints = Number(ui.winSel.value || 400);
  decimation = Number(ui.decSel.value || 1);
  ui.winLabel.textContent = String(maxPoints);
  ui.decLabel.textContent = String(decimation);

  // Supabase
  const cfg = loadSupabaseCfg();
  if (cfg?.url) ui.sbUrl.value = cfg.url;
  if (cfg?.anon) ui.sbAnon.value = cfg.anon;
  if (cfg?.table) ui.sbTable.value = cfg.table;

  // Firebase
  const fbc = loadFirebaseCfg();
  if (fbc?.apiKey) ui.fbApiKey.value = fbc.apiKey;
  if (fbc?.authDomain) ui.fbAuthDomain.value = fbc.authDomain;
  if (fbc?.databaseURL) ui.fbDbUrl.value = fbc.databaseURL;
  if (fbc?.path) ui.fbPath.value = fbc.path;
  if (fbc?.tsField) ui.fbTsField.value = fbc.tsField;

  // Cambio inmediato al seleccionar
  ui.dbSource?.addEventListener('change', () => {
    const v = ui.dbSource.value;
    localStorage.setItem(DB_SOURCE_LS, v);
    applySourceUI(v);
    ui.sourceBadge.textContent = v === 'firebase' ? 'Firebase RTDB' : 'Supabase';
    saveUiPrefs();
  });

  ui.limitLast?.addEventListener('change', saveUiPrefs);
  ui.sessionId?.addEventListener('input', saveUiPrefs);
  ui.autoScroll?.addEventListener('change', saveUiPrefs);
  setInterval(updateSampleAgeUI, 1000);
})();
