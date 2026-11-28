(function () {
  "use strict";

  const D = window.InspectDemoData;
  const S = window.InspectScore;
  const SCOPE = (function () {
    const dir = window.location.pathname.replace(/[^/]*$/, "").replace(/^\/+|\/+$/g, "");
    return dir ? dir.replace(/[^A-Za-z0-9_-]+/g, "_") : "root";
  })();
  const KEY = SCOPE + ":inspect-demo-state";
  const PHOTO_DB = SCOPE + ":inspect-demo-photos";
  const SCHEMA = 2;
  const HOUR = 3600000;
  const MIN = 60000;
  const SYNC_MS = 5000;
  const CATALOG = Object.freeze({ areas: D.areas, items: D.items, parts: D.parts, paintArea: D.paintArea });
  const FONT_CSS = "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css";
  const TAB_KEY = SCOPE + ":inspect-demo-tab";
  const PENDING = ["compress", "uploading", "failed"];
  const STUCK = ["error", "lost"];
  const BLOCKING = PENDING.concat(STUCK);
  const STALE_MS = 10000;
  const MEASURE_REASONS = ["이 측정기로 잴 수 없는 부위", "표면 상태 때문에 재지 못함"];
  const NOTE_TEXT = {
    storage: "이 브라우저에서는 저장이 막혀 있어 새로 고치면 처음 상태로 돌아갑니다.",
    reset: "저장된 내용이 맞지 않아 처음 상태로 되돌렸습니다.",
  };
  const REVOKE_NOTE = "회수 뒤에는 주소를 새로 열어도 내용이 보이지 않습니다. 열려 있던 화면은 다음 상태 확인 때 닫힙니다. 이미 저장했거나 캡처한 내용은 회수되지 않습니다.";

  const $app = document.getElementById("app");
  const $band = document.getElementById("band");
  const $toast = document.getElementById("toast");
  const $lightbox = document.getElementById("lightbox");
  const $confirm = document.getElementById("confirm");
  const desktopQuery = window.matchMedia("(min-width: 1024px)");
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  const ICONS = {
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/>',
    alert: '<path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    octagon: '<path d="M7.9 2h8.2L22 7.9v8.2L16.1 22H7.9L2 16.1V7.9Z"/><path d="m15 9-6 6M9 9l6 6"/>',
    minusCircle: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.6 2.6 0 0 1 5 .9c0 1.7-2.5 2.2-2.5 3.9"/><path d="M12 17h.01"/>',
    camera: '<path d="M14.5 4h-5L7.5 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3.5Z"/><circle cx="12" cy="13" r="3.5"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    chevDown: '<path d="m6 9 6 6 6-6"/>',
    chevLeft: '<path d="m15 18-6-6 6-6"/>',
    chevRight: '<path d="m9 18 6-6-6-6"/>',
    rotate: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    refresh: '<path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 21v-5h5"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/>',
    ban: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
    upload: '<path d="M12 15V3"/><path d="m7 8 5-5 5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',
    wifiOff: '<path d="m2 2 20 20"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M5 12.9a10 10 0 0 1 5.2-2.8"/><path d="M19 12.9a10 10 0 0 0-2.4-1.6"/><path d="M2 8.8a15 15 0 0 1 4.2-2.6"/><path d="M22 8.8A15 15 0 0 0 11 5"/><path d="M12 20h.01"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    pencil: '<path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h6"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    loader: '<path d="M12 3a9 9 0 1 0 9 9"/>',
  };

  function icon(name, cls) {
    return '<svg class="ico' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + ICONS[name] + "</svg>";
  }

  function esc(value) {
    return String(value === null || value === undefined ? "" : value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }

  const pad = (n) => String(n).padStart(2, "0");
  const fmtNum = (n) => Number(n).toLocaleString("ko-KR");

  function fmtDate(ms) {
    const d = new Date(ms);
    return d.getFullYear() + "년 " + (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }

  function fmtDay(ms) {
    const d = new Date(ms);
    return (d.getMonth() + 1) + "월 " + d.getDate() + "일";
  }

  function fmtAgo(ms) {
    const now = Date.now();
    const diff = now - ms;
    const d = new Date(ms);
    const time = pad(d.getHours()) + ":" + pad(d.getMinutes());
    if (diff < MIN) return "방금 전";
    if (diff < HOUR) return Math.floor(diff / MIN) + "분 전";
    const today = new Date(now);
    const startToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    if (ms >= startToday) return Math.floor(diff / HOUR) + "시간 전";
    if (ms >= startToday - 24 * HOUR) return "어제 " + time;
    return fmtDay(ms) + " " + time;
  }

  function fmtBytes(bytes) {
    if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + "MB";
    return Math.max(1, Math.round(bytes / 1024)) + "KB";
  }

  const ITEM_LABEL = { caution: "주의", bad: "불량", sheet: "판금", replace: "교환", na: "해당 없음", skip: "점검 못 함", unset: "미확인" };
  const JUDGE_LABEL = { ok: "정상", paint: "도색", sheet: "판금", replace: "교환", unset: "미확인" };
  const FLAG_LABEL = { within: "기준 이내", over: "기준 초과", high: "크게 초과", none: "측정 안 함" };
  const FLAG_SEV = { within: "ok", over: "warn", high: "bad", none: "na" };
  const SEV_ICON = { ok: "checkCircle", warn: "alert", bad: "octagon", na: "minusCircle", skip: "help" };
  const STATUS = {
    draft: { label: "입력 중", cls: "na", icon: "pencil" },
    done: { label: "입력 완료", cls: "neutral", icon: "check" },
    issued: { label: "발급됨", cls: "accent", icon: "link" },
  };

  function sevOf(state) {
    if (state === "ok") return "ok";
    if (state === "caution" || state === "paint") return "warn";
    if (state === "bad" || state === "sheet" || state === "replace") return "bad";
    if (state === "skip") return "skip";
    return "na";
  }

  function itemLabel(item, state) {
    if (state === "ok") return item && item.kind === "frame" ? "정상" : "양호";
    return ITEM_LABEL[state] || state;
  }

  function badge(sev, text) {
    return '<span class="badge ' + sev + '" data-badge="' + sev + '">' + icon(SEV_ICON[sev] || "info") + esc(text) + "</span>";
  }

  function statusBadge(status) {
    const s = STATUS[status];
    return '<span class="badge ' + s.cls + '" data-badge="' + status + '">' + icon(s.icon) + s.label + "</span>";
  }

  const branchName = (id) => (D.branches.find((b) => b.id === id) || { name: "" }).name;
  const staffById = (id) => D.staff.find((s) => s.id === id) || null;
  const maskName = (name) => (name ? name.charAt(0) + "○○" : "");
  const itemById = (catalog, id) => catalog.items.find((i) => i.id === id) || null;
  const areaName = (catalog, id) => (catalog.areas.find((a) => a.id === id) || { name: "" }).name;

  const photoStore = (function () {
    const memory = new Map();
    const urls = new Map();
    let dbPromise = null;
    let memoryOnly = false;

    function open() {
      if (dbPromise) return dbPromise;
      dbPromise = new Promise((resolve) => {
        try {
          const req = window.indexedDB.open(PHOTO_DB, 1);
          req.onupgradeneeded = () => req.result.createObjectStore("photos");
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => { memoryOnly = true; resolve(null); };
          req.onblocked = () => { memoryOnly = true; resolve(null); };
        } catch {
          memoryOnly = true;
          resolve(null);
        }
      });
      return dbPromise;
    }

    async function put(id, blob) {
      memory.set(id, blob);
      const db = await open();
      if (!db) return "memory";
      const saved = await new Promise((resolve) => {
        try {
          const tx = db.transaction("photos", "readwrite");
          tx.objectStore("photos").put(blob, id);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
          tx.onabort = () => resolve(false);
        } catch {
          resolve(false);
        }
      });
      return saved ? "saved" : "failed";
    }

    function forget(id) {
      memory.delete(id);
    }

    async function get(id) {
      if (memory.has(id)) return memory.get(id);
      const db = await open();
      if (!db) return null;
      return new Promise((resolve) => {
        try {
          const req = db.transaction("photos").objectStore("photos").get(id);
          req.onsuccess = () => {
            if (req.result) memory.set(id, req.result);
            resolve(req.result || null);
          };
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
    }

    async function url(id) {
      if (urls.has(id)) return urls.get(id);
      const blob = await get(id);
      if (!blob) return null;
      const u = URL.createObjectURL(blob);
      urls.set(id, u);
      return u;
    }

    async function has(id) {
      return Boolean(await get(id));
    }

    async function del(id) {
      memory.delete(id);
      const db = await open();
      if (!db) return;
      await new Promise((resolve) => {
        try {
          const tx = db.transaction("photos", "readwrite");
          tx.objectStore("photos").delete(id);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
    }

    async function clear() {
      memory.clear();
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
      const db = await open();
      if (!db) return;
      await new Promise((resolve) => {
        try {
          const tx = db.transaction("photos", "readwrite");
          tx.objectStore("photos").clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
    }

    return { put, get, has, del, url, clear, forget, isMemoryOnly: () => memoryOnly };
  })();

  function makeSnapshot(vehicle, rule, slug, edition, at, firstAt) {
    const inspector = staffById(vehicle.inspector);
    return S.snapshotReport({
      vehicle,
      rule,
      catalog: CATALOG,
      branchName: branchName(vehicle.branch),
      inspector: inspector ? maskName(inspector.name) : "",
      issuedAt: at,
      firstIssuedAt: firstAt,
      edition,
      slug,
    });
  }

  function buildInitial(now) {
    const rule = Object.assign(S.clone(D.rules[0]), { createdAt: now - 30 * 24 * HOUR });
    const vehicles = D.vehicles.map((source) => {
      const copy = S.clone(source);
      const seed = copy.seed;
      delete copy.seed;
      return Object.assign(copy, {
        uploads: [],
        completed: seed.completed,
        log: [{ type: "submit", at: Math.round(now - seed.inspectedHoursAgo * HOUR), by: source.inspector }],
      });
    });
    const reports = D.vehicles
      .filter((v) => v.seed.issue)
      .map((v) => {
        const issue = v.seed.issue;
        const vehicle = vehicles.find((x) => x.id === v.id);
        const issuedAt = Math.round(now - issue.hoursAgo * HOUR);
        const events = [
          { type: "issue", at: issuedAt, edition: 1 },
          { type: "send", at: issuedAt + issue.sentAfterMinutes * MIN, edition: 1, phone: D.demoPhone, demo: false },
        ].concat(issue.viewsHoursAgo.map((h) => ({ type: "view", at: Math.round(now - h * HOUR), edition: 1 })));
        return {
          slug: issue.slug,
          vehicleId: v.id,
          createdAt: issuedAt,
          revokedAt: null,
          editions: [{ n: 1, issuedAt, snapshot: makeSnapshot(vehicle, rule, issue.slug, 1, issuedAt, issuedAt) }],
          events,
        };
      });
    return {
      schema: SCHEMA,
      rules: [rule],
      vehicles,
      reports,
      session: null,
      lastSlug: D.firstSlug,
      ui: { branch: "all", loginBranch: "masan", weak: false },
      queue: [],
    };
  }

  const isObj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
  const isInt = (x) => Number.isInteger(x);

  function validRule(r, i) {
    if (!isObj(r) || r.version !== i + 1 || !isObj(r.weights) || !isObj(r.deduct) || !isObj(r.grades) || !isObj(r.paint) || !isObj(r.cap)) return false;
    if (!D.areas.every((a) => isInt(r.weights[a.id]))) return false;
    if (!Object.keys(D.rules[0].deduct).every((k) => isInt(r.deduct[k]))) return false;
    return typeof r.cap.enabled === "boolean" && S.validateRule(r).ok;
  }

  function validInspection(insp) {
    if (!isObj(insp) || !isObj(insp.items) || !isObj(insp.panels) || !isObj(insp.confirmed)) return false;
    const itemsOk = Object.entries(insp.items).every(([id, e]) => {
      const item = D.items.find((i) => i.id === id);
      return item && isObj(e) && (e.state === undefined || S.ITEM_STATES[item.kind === "frame" ? "frame" : "state"].includes(e.state));
    });
    const panelsOk = Object.entries(insp.panels).every(([id, e]) => D.parts.some((p) => p.id === id) && isObj(e) &&
      (e.judge === undefined || S.PANEL_JUDGES.includes(e.judge)) && (e.value === null || e.value === undefined || (Number.isFinite(e.value) && e.value >= 0)));
    return itemsOk && panelsOk && Object.keys(insp.confirmed).every((k) => D.areas.some((a) => a.id === k));
  }

  const isStr = (x) => typeof x === "string";
  const isNum = (x) => typeof x === "number" && Number.isFinite(x);

  function validSnapRule(r, catalog) {
    if (!isObj(r) || !isInt(r.version) || r.version < 1) return false;
    if (!isObj(r.weights) || !isObj(r.deduct) || !isObj(r.grades) || !isObj(r.paint) || !isObj(r.cap)) return false;
    if (!catalog.areas.every((a) => isInt(r.weights[a.id]))) return false;
    if (!Object.keys(D.rules[0].deduct).every((k) => isInt(r.deduct[k]))) return false;
    if (!["A", "B", "C"].every((g) => isInt(r.grades[g])) || !isInt(r.paint.limit) || !isInt(r.paint.high)) return false;
    return typeof r.cap.enabled === "boolean" && S.GRADE_ORDER.includes(r.cap.grade) && S.validateRule(r).ok;
  }

  function validCatalog(c) {
    if (!isObj(c) || !Array.isArray(c.areas) || !Array.isArray(c.items) || !Array.isArray(c.parts)) return false;
    if (!c.areas.length || !c.areas.every((a) => isObj(a) && isStr(a.id) && isStr(a.name))) return false;
    const areaIds = new Set(c.areas.map((a) => a.id));
    if (!c.items.every((i) => isObj(i) && isStr(i.id) && isStr(i.name) && areaIds.has(i.area) && isStr(i.kind))) return false;
    if (!c.parts.every((p) => isObj(p) && isStr(p.id) && isStr(p.name))) return false;
    return D.parts.every((p) => c.parts.some((x) => x.id === p.id));
  }

  function validResult(r, catalog) {
    if (!isObj(r) || !isInt(r.total) || r.total < 0 || r.total > 100 || !S.GRADE_ORDER.includes(r.grade) || typeof r.capped !== "boolean") return false;
    if (!isInt(r.deductedTotal) || !Array.isArray(r.areas) || !Array.isArray(r.panels) || !Array.isArray(r.deductions) || !Array.isArray(r.skipped)) return false;
    if (r.areas.length !== catalog.areas.length || !catalog.areas.every((a) => r.areas.some((x) => isObj(x) && x.id === a.id && isStr(x.name) && isInt(x.weight) && isInt(x.score) && isInt(x.deducted)))) return false;
    if (r.panels.length !== catalog.parts.length) return false;
    const panelsOk = catalog.parts.every((p) => r.panels.some((x) => isObj(x) && x.part === p.id && isStr(x.name) && Object.prototype.hasOwnProperty.call(JUDGE_LABEL, x.judge) &&
      (x.value === null || isNum(x.value)) && Object.prototype.hasOwnProperty.call(FLAG_LABEL, x.flag) && isInt(x.points)));
    if (!panelsOk) return false;
    const areaIds = new Set(catalog.areas.map((a) => a.id));
    return r.deductions.every((d) => isObj(d) && isStr(d.key) && isStr(d.label) && isStr(d.ref) && isStr(d.state) && isInt(d.points) && areaIds.has(d.area) &&
      (d.kind === "item" ? catalog.items.some((i) => i.id === d.ref) : d.kind === "panel" && catalog.parts.some((p) => p.id === d.ref) && Object.prototype.hasOwnProperty.call(JUDGE_LABEL, d.state)));
  }

  function validSnapshot(snap) {
    if (!isObj(snap) || !validCatalog(snap.catalog) || !validSnapRule(snap.rule, snap.catalog) || !validResult(snap.result, snap.catalog)) return false;
    const v = snap.vehicle;
    if (!isObj(v) || !["label", "model", "engine", "color", "plate"].every((k) => isStr(v[k])) || !isNum(v.year) || !isNum(v.km)) return false;
    if (!Array.isArray(snap.photos) || !snap.photos.every((p) => isObj(p) && isStr(p.id) && isStr(p.caption) && (p.kind === "upload" || isStr(p.src)))) return false;
    return validInspection(snap.inspection) && isInt(snap.edition) && snap.edition >= 1 && isNum(snap.issuedAt) && isNum(snap.firstIssuedAt) &&
      isStr(snap.slug) && isStr(snap.branchName) && isStr(snap.inspector);
  }

  function validState(s) {
    if (!isObj(s) || s.schema !== SCHEMA) return false;
    if (!Array.isArray(s.rules) || !s.rules.length || !s.rules.every(validRule)) return false;
    if (!Array.isArray(s.vehicles) || s.vehicles.length !== D.vehicles.length) return false;
    const ids = new Set();
    for (const v of s.vehicles) {
      if (!isObj(v) || !D.vehicles.some((x) => x.id === v.id) || ids.has(v.id)) return false;
      ids.add(v.id);
      if (!D.branches.some((b) => b.id === v.branch) || !staffById(v.inspector) || !validInspection(v.inspection)) return false;
      if (!Array.isArray(v.photos) || !Array.isArray(v.uploads) || !Array.isArray(v.log)) return false;
      if (!v.uploads.every((u) => isObj(u) && typeof u.id === "string" && isInt(u.w) && isInt(u.h))) return false;
    }
    if (!Array.isArray(s.reports)) return false;
    const slugs = new Set();
    for (const r of s.reports) {
      if (!isObj(r) || typeof r.slug !== "string" || slugs.has(r.slug) || !ids.has(r.vehicleId)) return false;
      slugs.add(r.slug);
      if (!(r.revokedAt === null || Number.isFinite(r.revokedAt)) || !Array.isArray(r.events) || !Array.isArray(r.editions) || !r.editions.length) return false;
      if (!r.editions.every((e, i) => isObj(e) && e.n === i + 1 && validSnapshot(e.snapshot))) return false;
    }
    if (typeof s.lastSlug !== "string" || (s.reports.length && !slugs.has(s.lastSlug))) return false;
    if (!(s.session === null || (isObj(s.session) && staffById(s.session.staffId)))) return false;
    if (!isObj(s.ui) || !(s.ui.branch === "all" || D.branches.some((b) => b.id === s.ui.branch)) || !D.branches.some((b) => b.id === s.ui.loginBranch) || typeof s.ui.weak !== "boolean") return false;
    if (!Array.isArray(s.queue) || !s.queue.every((j) => isObj(j) && typeof j.id === "string" && ids.has(j.vehicleId) && typeof j.status === "string")) return false;
    return true;
  }

  function readStored() {
    let raw = null;
    try {
      raw = window.localStorage.getItem(KEY);
    } catch {
      return { state: null, problem: false, raw: null };
    }
    if (!raw) return { state: null, problem: false, raw };
    try {
      const parsed = JSON.parse(raw);
      return validState(parsed) ? { state: parsed, problem: false, raw } : { state: null, problem: true, raw };
    } catch {
      return { state: null, problem: true, raw };
    }
  }

  let storageBlocked = false;
  let lastSaved = null;
  const notes = [];
  const dismissed = new Set();
  let bandReady = false;

  function showNote(id) {
    if (dismissed.has(id) || notes.includes(id)) return;
    notes.push(id);
    if (bandReady) $band.innerHTML = renderBand(parseRoute());
  }

  function persist() {
    const json = JSON.stringify(state);
    try {
      window.localStorage.setItem(KEY, json);
      lastSaved = json;
      return true;
    } catch {
      storageBlocked = true;
      showNote("storage");
      return false;
    }
  }

  function clearStored() {
    try {
      window.localStorage.removeItem(KEY);
      return true;
    } catch {
      return false;
    }
  }

  const boot = readStored();
  let state = boot.state || buildInitial(Date.now());
  let currentKey = null;
  let ruleDraft = null;
  let uploadSeq = 0;
  let lastTouch = 0;
  const running = new Set();
  const compressing = new Set();
  let lb = null;
  const tabId = (function () {
    try {
      const saved = window.sessionStorage.getItem(TAB_KEY);
      if (saved) return saved;
      const id = makeSlug();
      window.sessionStorage.setItem(TAB_KEY, id);
      return id;
    } catch {
      return makeSlug();
    }
  })();
  if (boot.problem) notes.push("reset");
  state = Object.assign({}, state, { queue: (state.queue || []).filter((j) => BLOCKING.includes(j.status)) });
  persist();
  const paintSel = { customer: null, staff: "hood" };

  const latestRule = () => state.rules[state.rules.length - 1];
  const vehicleById = (id) => state.vehicles.find((v) => v.id === id) || null;
  const reportBySlug = (slug) => state.reports.find((r) => r.slug === slug) || null;
  const reportsOf = (vehicleId) => state.reports.filter((r) => r.vehicleId === vehicleId).sort((a, b) => a.createdAt - b.createdAt);
  const activeReport = (vehicleId) => reportsOf(vehicleId).filter((r) => !r.revokedAt).pop() || null;
  const latestReport = (vehicleId) => reportsOf(vehicleId).pop() || null;
  const currentEdition = (report) => report.editions[report.editions.length - 1];
  const editionOf = (report, n) => report.editions.find((e) => e.n === n) || null;
  const liveScore = (v) => S.computeScore(v.inspection, latestRule(), CATALOG);
  const readinessOf = (v) => S.readiness(v.inspection, CATALOG);
  const statusOf = (v) => (activeReport(v.id) ? "issued" : v.completed ? "done" : "draft");
  const opensOf = (report) => (report ? report.events.filter((e) => e.type === "view") : []);
  const queueOf = (vehicleId) => (state.queue || []).filter((j) => j.vehicleId === vehicleId);
  const pendingOf = (vehicleId) => queueOf(vehicleId).filter((j) => BLOCKING.includes(j.status));
  const runningOf = (vehicleId) => queueOf(vehicleId).filter((j) => PENDING.includes(j.status)).length;
  const stuckOf = (vehicleId) => queueOf(vehicleId).filter((j) => STUCK.includes(j.status)).length;
  const stuckText = (n) => "올리지 못한 사진 " + n + "장이 있습니다";
  const jobById = (id) => (state.queue || []).find((j) => j.id === id) || null;
  const pendingText = (n) => "사진 " + n + "장이 아직 올라가는 중입니다";

  function setState(next, opts) {
    state = next;
    persist();
    if (!opts || opts.render !== false) render();
  }

  function withVehicle(base, id, fn) {
    return Object.assign({}, base, { vehicles: base.vehicles.map((v) => (v.id === id ? fn(v) : v)) });
  }

  function withReport(base, slug, fn) {
    return Object.assign({}, base, { reports: base.reports.map((r) => (r.slug === slug ? fn(r) : r)) });
  }

  function pushEvent(report, event) {
    return Object.assign({}, report, { events: report.events.concat(event) });
  }

  function withInspection(v, fn) {
    return Object.assign({}, v, { inspection: fn(v.inspection), completed: false });
  }

  function makeSlug() {
    const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
    const bytes = new Uint8Array(12);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
  }

  function reportUrl(slug) {
    return location.origin + location.pathname + "#/r/" + slug;
  }

  function staleInfo(v) {
    const active = activeReport(v.id);
    if (!active) return null;
    const shown = currentEdition(active);
    const contentChanged = shown.snapshot.fingerprint !== S.fingerprint(v, CATALOG);
    const ruleChanged = shown.snapshot.rule.version !== latestRule().version;
    if (!contentChanged && !ruleChanged) return null;
    return { active, shown, contentChanged, ruleChanged };
  }

  function allPhotos(v) {
    const uploads = (v.uploads || []).map((u) => Object.assign({ kind: "upload" }, u));
    const samples = (v.photos || []).map((p) => Object.assign({ kind: "sample" }, p));
    return uploads.concat(samples);
  }

  function parseRoute() {
    const hash = location.hash.replace(/^#/, "") || "/";
    const parts = hash.split("/").filter(Boolean);
    if (parts[0] === "r" && parts[1]) return { name: "report", slug: parts[1] };
    if (parts[0] === "preview" && parts[1]) return { name: "preview", slug: parts[1], n: Number(parts[2]) || 0 };
    if (parts[0] === "staff") {
      if (parts[1] === "v" && parts[2]) {
        const tab = ["items", "paint", "photos"].includes(parts[3]) ? parts[3] : "items";
        return { name: "staffVehicle", id: parts[2], tab };
      }
      return { name: "staff" };
    }
    if (parts[0] === "admin") {
      if (parts[1] === "v" && parts[2]) return { name: "adminVehicle", id: parts[2] };
      if (parts[1] === "rules") return { name: "adminRules" };
      if (parts[1] === "team") return { name: "adminTeam" };
      return { name: "adminList" };
    }
    return { name: "home" };
  }

  function roleOf(route) {
    if (route.name === "report") return "customer";
    if (route.name === "staff" || route.name === "staffVehicle") return "staff";
    return "admin";
  }

  const TITLES = { customer: "고객 리포트", staff: "직원 입력", admin: "관리자" };

  function firstPanelPick(snap) {
    const d = snap ? snap.result.deductions.find((x) => x.kind === "panel") : null;
    return d ? d.ref : "hood";
  }

  function onEnter(route) {
    if (route.name === "report") {
      const report = reportBySlug(route.slug);
      if (report && !report.revokedAt) {
        const n = currentEdition(report).n;
        const next = withReport(state, report.slug, (r) => pushEvent(r, { type: "view", at: Date.now(), edition: n }));
        state = Object.assign({}, next, { lastSlug: report.slug });
        persist();
      }
      paintSel.customer = firstPanelPick(report && !report.revokedAt ? currentEdition(report).snapshot : null);
    }
    if (route.name === "preview") {
      const report = reportBySlug(route.slug);
      const ed = report ? editionOf(report, route.n) || currentEdition(report) : null;
      paintSel.customer = firstPanelPick(ed ? ed.snapshot : null);
    }
    if (route.name === "adminRules") ruleDraft = S.clone(latestRule());
  }

  function render() {
    const route = parseRoute();
    if (route.name === "home") {
      location.replace("#/r/" + state.lastSlug);
      return;
    }
    const key = location.hash;
    const routeChanged = key !== currentKey;
    const firstRender = currentKey === null;
    currentKey = key;
    if (routeChanged) onEnter(route);
    const active = document.activeElement;
    const focusKey = active && active.dataset ? active.dataset.fk : null;
    const scrollY = window.scrollY;
    if (routeChanged) closeLightbox();
    $band.innerHTML = renderBand(route);
    bandReady = true;
    $app.innerHTML = renderRoute(route);
    if (route.name === "adminRules") refreshRuleDerived();
    document.title = TITLES[roleOf(route)] + " · 차량 검수 리포트 시연";
    hydrateBlobs($app);
    if (routeChanged) {
      window.scrollTo(0, 0);
      if (!firstRender) $app.focus({ preventScroll: true });
    } else {
      window.scrollTo(0, scrollY);
      if (focusKey) {
        const el = $app.querySelector('[data-fk="' + focusKey + '"]') || $band.querySelector('[data-fk="' + focusKey + '"]');
        if (el) el.focus({ preventScroll: true });
      }
    }
  }

  function renderBand(route) {
    const role = roleOf(route);
    const links = [
      ["customer", "고객 리포트", "#/r/" + state.lastSlug],
      ["staff", "직원 입력", "#/staff"],
      ["admin", "관리자", "#/admin"],
    ];
    return '<div class="band-inner">' +
      '<p class="band-note"><span class="band-tag">시연판</span>가상 데이터 · 실제 발송 없음</p>' +
      '<nav class="roleswitch" aria-label="역할 바꾸기">' +
      links.map(([id, label, href]) => '<a href="' + href + '"' + (role === id ? ' aria-current="page"' : "") + ' data-role="' + id + '">' + label + "</a>").join("") +
      "</nav>" +
      '<button type="button" class="band-reset" data-act="reset" data-fk="reset">' + icon("rotate", "ico-s") + "처음 상태로</button>" +
      "</div>" +
      (notes.length
        ? '<div class="sys-notes">' + notes.map((id) => '<p class="sys-note" role="alert" data-sysnote="' + id + '">' + icon("alert") + "<span>" + NOTE_TEXT[id] + "</span>" +
          '<button type="button" class="btn btn-s" data-act="dismiss-note" data-note="' + id + '" data-fk="note-' + id + '">닫기</button></p>').join("") + "</div>"
        : "");
  }

  function renderRoute(route) {
    switch (route.name) {
      case "report": return renderCustomer(route);
      case "preview": return renderPreview(route);
      case "staff": return state.session ? renderStaffList() : renderStaffLogin();
      case "staffVehicle": return state.session ? renderStaffVehicle(route) : renderStaffLogin();
      case "adminVehicle": return renderAdminVehicle(route);
      case "adminRules": return renderAdminRules();
      case "adminTeam": return renderAdminTeam();
      default: return renderAdminList();
    }
  }

  const GUIDE = {
    customer: [
      "도면에서 <b>왼쪽 뒤 펜더</b>를 눌러 보세요. 검수자 판정과 측정값, 그 부위 사진이 아래에 나옵니다.",
      "<b>점수가 깎인 이유</b>에서 사진 보기를 누르면 해당 사진으로 이동합니다.",
      "맨 아래 <b>발급 정보</b>에 발급 시각, 리포트 판, 점수 기준 판이 적혀 있습니다.",
      "위쪽 <b>관리자</b>로 바꾸면 이 주소가 열린 횟수가 1회 늘어 있습니다.",
    ],
    staff: [
      "지점과 이름을 고르면 들어갑니다. 시연은 비밀번호가 없습니다.",
      "<b>항목</b> 탭에서 아무 항목이나 <b>불량</b>을 눌러 보세요. 아래 예상 점수가 그 감점만큼 바뀝니다.",
      "<b>예시 차량 D</b>는 확인 안 된 영역이 남아 있어 제출 버튼이 잠겨 있습니다. 영역마다 확인 완료를 눌러 보세요.",
      "<b>도막</b> 탭에서는 검수자가 판정을 고르고 숫자는 근거로 넣습니다. 숫자만 바꾸면 점수는 그대로입니다.",
    ],
    preview: [
      "그 판이 공개될 때의 내용 그대로입니다.",
      "검수 내용이나 점수 기준이 나중에 바뀌어도 이 판은 바뀌지 않습니다.",
      "관리자 미리 보기는 주소 열림 기록에 남지 않습니다.",
    ],
  };

  function stage(inner, guide) {
    const list = "<ol>" + guide.map((g) => "<li><span>" + g + "</span></li>").join("") + "</ol>";
    const head = icon("info") + "이 화면에서 눌러 볼 것";
    const guideHtml = desktopQuery.matches
      ? '<aside class="guide" aria-label="이 화면에서 눌러 볼 것"><p class="guide-h">' + head + "</p>" + list + "</aside>"
      : '<aside class="guide" aria-label="이 화면에서 눌러 볼 것"><details><summary>' + head + icon("chevDown", "chev") + "</summary>" + list + "</details></aside>";
    return '<div class="stage"><div class="phone">' + inner + "</div>" + guideHtml + "</div>";
  }

  function photoImg(p, alt, eager) {
    const lazy = eager ? "" : ' loading="lazy"';
    if (p.kind === "upload") {
      return '<img data-blob="' + esc(p.id) + '" alt="' + esc(alt) + '" width="' + (p.w || 1600) + '" height="' + (p.h || 1200) + '"' + lazy + ' decoding="async">';
    }
    return '<img src="' + esc(p.src) + '" alt="' + esc(alt) + '" width="1200" height="900"' + lazy + ' decoding="async" data-sample="' + esc(p.id) + '">';
  }

  function photoCaption(p) {
    const tag = p.kind === "upload" ? "직원 촬영" : "예시 이미지";
    return '<span class="sample-tag">' + tag + "</span>" + esc(p.caption);
  }

  async function hydrateBlobs(root) {
    const imgs = Array.from(root.querySelectorAll("img[data-blob]:not([src])"));
    for (const img of imgs) {
      const url = await photoStore.url(img.dataset.blob);
      if (url) {
        img.src = url;
      } else {
        const holder = img.closest(".photo-frame");
        if (holder) holder.outerHTML = '<p class="missing">이 브라우저에 사진이 남아 있지 않습니다</p>';
      }
    }
  }

  function goneView(reason, title, text) {
    return '<div class="gone" data-view="gone" data-reason="' + reason + '">' + icon("ban") + "<h1>" + title + "</h1><p>" + text + "</p></div>";
  }

  function renderCustomer(route) {
    const report = reportBySlug(route.slug);
    let body;
    if (!report) {
      body = goneView("missing", "찾을 수 없는 주소입니다", "주소를 다시 확인해 주세요. 담당자가 보낸 알림톡의 버튼으로 들어오면 정확합니다.");
    } else if (report.revokedAt) {
      body = goneView("revoked", "더 이상 볼 수 없는 리포트입니다", "판매가 끝났거나 담당자가 주소를 회수했습니다. 궁금한 점은 담당 지점으로 문의해 주세요.");
    } else {
      body = reportView(currentEdition(report).snapshot, false);
    }
    return stage(body, GUIDE.customer);
  }

  function renderPreview(route) {
    const report = reportBySlug(route.slug);
    const ed = report ? editionOf(report, route.n) : null;
    if (!report || !ed) return adminShell("list", '<p class="empty-state">찾을 수 없는 판입니다.</p>');
    const band = '<div class="preview-band"><span>관리자 미리 보기 · ' + ed.n + "판 공개 당시 내용</span>" +
      '<a class="btn btn-s" href="#/admin/v/' + esc(report.vehicleId) + '">돌아가기</a></div>';
    return stage(band + reportView(ed.snapshot, true), GUIDE.preview);
  }

  function linkedPhoto(snap, kind, ref) {
    const type = kind === "panel" ? "part" : "item";
    return snap.photos.find((p) => p.link && p.link.type === type && p.link.id === ref) || null;
  }

  function editionLine(s) {
    return s.edition > 1 ? fmtDay(s.issuedAt) + " 갱신 · " + s.edition + "판" : fmtDay(s.issuedAt) + " 발급 · 1판";
  }

  function reportView(s, preview) {
    const r = s.result;
    const hero = s.photos.find((p) => p.hero) || s.photos[0] || null;
    const rule = s.rule;
    const v = s.vehicle;
    const gradeRanges = [
      ["A", rule.grades.A + "점 이상"],
      ["B", rule.grades.B + "~" + (rule.grades.A - 1) + "점"],
      ["C", rule.grades.C + "~" + (rule.grades.B - 1) + "점"],
      ["D", (rule.grades.C - 1) + "점 이하"],
    ];
    const head = '<header class="r-head"><p class="r-brand">귀사 상호</p><h1 class="r-title">차량 검수 리포트</h1>' +
      '<p class="r-meta" data-edition-line>' + editionLine(s) + "</p></header>";
    const heroHtml = hero
      ? '<figure class="r-hero"><div class="photo-frame">' + photoImg(hero, v.label + " " + hero.caption, true) + '</div><figcaption class="cap">' + photoCaption(hero) + "</figcaption></figure>"
      : "";
    const car = '<section class="sec sec-first" aria-labelledby="h-car"><h2 class="car-name" id="h-car">' + esc(v.label) + "</h2>" +
      '<p class="car-sub">' + esc(v.model) + " · " + esc(v.engine) + "</p>" +
      '<dl class="car-spec">' +
      "<div><dt>연식</dt><dd>" + v.year + "년식</dd></div>" +
      "<div><dt>주행거리</dt><dd>" + fmtNum(v.km) + "km</dd></div>" +
      "<div><dt>색상</dt><dd>" + esc(v.color) + "</dd></div>" +
      "<div><dt>차량 번호</dt><dd>" + esc(v.plate) + "<small>예시 번호</small></dd></div>" +
      "</dl></section>";

    const capNote = r.capped
      ? '<p class="cap-note">' + icon("alert") + "<span>골격 부위에 판금·교환이 있어 점수는 " + r.total + "점이지만 등급은 " + rule.cap.grade + "등급을 넘지 않습니다.</span></p>"
      : "";
    const skipChip = r.skipped.length
      ? '<p class="skip-chip" data-skip-count="' + r.skipped.length + '">' + badge("skip", "점검 못 한 항목 " + r.skipped.length + "개") + "</p>"
      : "";
    const score = '<section class="sec" aria-labelledby="h-score"><h2 id="h-score">종합 점수</h2>' +
      '<div class="score-main"><div><p class="score-num" data-total="' + r.total + '"><span>' + r.total + '</span><span class="unit">점</span><span class="of">100점 만점 · 점수 기준 v' + rule.version + "</span></p>" + skipChip + "</div>" +
      '<p class="grade-badge" data-grade="' + r.grade + '"><b>' + r.grade + "</b><span>등급</span></p></div>" +
      '<p class="score-line" data-lost="' + (100 - r.total) + '">' + (r.total < 100 ? "감점 " + r.deductions.length + "건으로 100점에서 " + (100 - r.total) + "점이 깎였습니다." : "깎인 점수가 없습니다.") +
      (r.deductedTotal > 100 - r.total ? " 영역 하한으로 일부 감점은 반영되지 않았습니다." : "") +
      (r.skipped.length ? " 점검 못 한 항목은 점수에 넣지 않았습니다." : "") + "</p>" +
      capNote +
      '<ol class="grade-scale" aria-label="등급 구간">' + gradeRanges.map(([g, t]) => "<li" + (g === r.grade ? ' aria-current="true"' : "") + "><b>" + g + "</b>" + t + "</li>").join("") + "</ol>" +
      '<h3 class="sub-h">영역별 점수</h3><ul class="area-bars">' +
      r.areas.map((a) => {
        const pct = a.weight ? Math.round((a.score / a.weight) * 100) : 0;
        return '<li data-area="' + a.id + '"><div class="ab-row"><span>' + esc(a.name) + '</span><span class="num"><b>' + a.score + "</b><small> / " + a.weight + "</small></span></div>" +
          '<div class="bar" role="img" aria-label="' + esc(a.name) + " " + a.weight + "점 만점에 " + a.score + '점"><i style="width:' + pct + '%"></i></div></li>';
      }).join("") +
      "</ul>" + howScored(rule, s.catalog) + "</section>";

    const reasons = '<section class="sec" aria-labelledby="h-reasons"><h2 id="h-reasons">점수가 깎인 이유 <span class="count">' + r.deductions.length + "건</span></h2>" +
      (r.deductions.length
        ? '<ul class="reasons">' + r.deductions.map((d) => reasonRow(s, d)).join("") + "</ul>"
        : '<p class="empty-note">깎인 항목이 없습니다.</p>') +
      "</section>";

    const selected = r.panels.find((p) => p.part === paintSel.customer) || r.panels.find((p) => p.part === "hood");
    const paint = '<section class="sec" aria-labelledby="h-paint"><h2 id="h-paint">판금·도막</h2>' +
      '<p class="sec-desc">부위를 누르면 검수자 판정과 도막 측정값이 아래에 나옵니다. 측정값 단위는 ㎛(마이크로미터)입니다.</p>' +
      '<div class="map-wrap" data-map="customer">' + carMap(r.panels, selected.part, "customer") + "</div>" +
      legend(rule) +
      "<div data-panel-wrap>" + partPanel(s, selected) + "</div></section>";

    const items = '<section class="sec" aria-labelledby="h-items"><h2 id="h-items">검수 항목 전체 <span class="count">' + s.catalog.items.length + "항목</span></h2>" +
      '<p class="sec-desc">영역을 누르면 항목별 결과가 펼쳐집니다.</p><div class="acc">' +
      s.catalog.areas.map((a) => areaAccordion(s, a)).join("") + "</div></section>";

    const gallery = '<section class="sec" aria-labelledby="h-gallery"><h2 id="h-gallery">사진 모아 보기 <span class="count">' + s.photos.length + "장</span></h2>" +
      (s.photos.length
        ? '<p class="sec-desc">누르면 크게 볼 수 있습니다.</p><div class="gallery">' + s.photos.map((p, i) =>
          '<button type="button" class="g-item" data-act="open-photo" data-index="' + i + '" data-photo-id="' + esc(p.id) + '" data-fk="g-' + esc(p.id) + '">' +
          '<div class="photo-frame">' + photoImg(p, v.label + " " + p.caption, false) + '</div><span class="cap">' + photoCaption(p) + "</span></button>").join("") + "</div>"
        : '<p class="empty-note">등록된 사진이 없습니다.</p>') +
      "</section>";

    const issue = '<section class="sec" aria-labelledby="h-issue"><h2 id="h-issue">발급 정보</h2><dl class="issue-dl">' +
      "<dt>처음 발급</dt><dd>" + fmtDate(s.firstIssuedAt) + "</dd>" +
      (s.edition > 1 ? "<dt>마지막 갱신</dt><dd>" + fmtDate(s.issuedAt) + "</dd>" : "") +
      '<dt>리포트 판</dt><dd data-edition="' + s.edition + '">' + s.edition + "판</dd>" +
      '<dt>점수 기준</dt><dd data-rule-version="' + rule.version + '">v' + rule.version + " (예시 기준)</dd>" +
      "<dt>검수 지점</dt><dd>" + esc(s.branchName) + " (예시 지점)</dd>" +
      "<dt>검수자</dt><dd>" + esc(s.inspector) + "</dd></dl>" +
      '<div class="issue-notes"><p>' + icon("refresh") + "<span>발급 뒤 내용이 바뀌면 새 판으로 다시 안내합니다.</span></p>" +
      "<p>" + icon("clock") + "<span>이 주소가 열린 시각이 기록됩니다.</span></p></div></section>";

    const legal = '<p class="legal">' + icon("shield") + "<span>이 리포트는 자체 검수 결과이며 법정 성능·상태점검기록부를 대신하지 않습니다.</span></p>";
    const call = preview ? "" : '<div class="callbar"><p>궁금한 점은 담당자에게</p><button type="button" class="btn btn-primary" data-act="call">' + icon("phone") + "담당자에게 전화</button></div>";

    return '<article data-view="report" data-slug="' + esc(s.slug) + '" data-total="' + r.total + '" data-grade="' + r.grade + '" data-rule-version="' + rule.version + '" data-edition="' + s.edition + '">' +
      head + heroHtml + car + score + reasons + paint + items + gallery + issue + legal + call + "</article>";
  }

  function howScored(rule, catalog) {
    const rows = catalog.areas.map((a) => "<li><span>" + esc(a.name) + "</span><span>" + rule.weights[a.id] + "점</span></li>").join("");
    const d = rule.deduct;
    return '<div class="acc"><details><summary>점수는 이렇게 매깁니다<span class="acc-meta">' + icon("chevDown", "chev") + "</span></summary>" +
      "<ul><li><span>영역마다 만점이 있고 그 안에서 감점합니다</span></li>" + rows +
      "<li><span>주의 " + d.caution + "점 · 불량 " + d.bad + "점 감점</span></li>" +
      "<li><span>골격 판금 " + d.sheet + "점 · 교환 " + d.replace + "점 감점</span></li>" +
      "<li><span>외판은 검수자 판정으로 도색 " + d.panelPaint + "점 · 판금 " + d.panelSheet + "점 · 교환 " + d.panelReplace + "점 감점(부위마다)</span></li>" +
      "<li><span>도막 측정값은 판정의 근거로만 보여 드리고 점수에 넣지 않습니다</span></li>" +
      "<li><span>해당 없음·점검 못 함은 점수에 넣지 않으며, 영역 점수는 0점 아래로 내려가지 않습니다</span></li></ul></details></div>";
  }

  function reasonRow(s, d) {
    const item = d.kind === "item" ? itemById(s.catalog, d.ref) : null;
    const sev = sevOf(d.state);
    const label = d.kind === "panel"
      ? "검수자 판정 " + JUDGE_LABEL[d.state] + (d.value !== null ? " · " + d.value + "㎛(" + FLAG_LABEL[d.flag] + ")" : " · 측정 안 함")
      : itemLabel(item, d.state);
    const entry = d.kind === "panel" ? s.inspection.panels[d.ref] : s.inspection.items[d.ref];
    const memo = entry && entry.memo ? '<p class="reason-memo">' + esc(entry.memo) + "</p>" : "";
    const photo = linkedPhoto(s, d.kind, d.ref);
    return '<li class="reason" data-ded="' + esc(d.key) + '">' +
      '<span class="st-ico ' + sev + '">' + icon(SEV_ICON[sev]) + "</span>" +
      '<div><p class="reason-title">' + esc(d.label) + '</p><p class="reason-sub">' + esc(areaName(s.catalog, d.area)) + " · " + esc(label) + "</p>" + memo + "</div>" +
      '<p class="reason-pts" data-points="' + d.points + '">−' + d.points + "점</p>" +
      (photo ? '<button type="button" class="btn btn-s reason-go" data-act="goto-photo" data-photo="' + esc(photo.id) + '">' + icon("image") + "사진 보기</button>" : "") +
      "</li>";
  }

  function areaAccordion(s, area) {
    const items = s.catalog.items.filter((i) => i.area === area.id);
    const stateOf = (i) => (s.inspection.items[i.id] || { state: "ok" }).state;
    const flagged = items.filter((i) => ["caution", "bad", "sheet", "replace"].includes(stateOf(i)));
    const skipped = items.filter((i) => stateOf(i) === "skip");
    const meta = (flagged.length ? badge(flagged.some((i) => sevOf(stateOf(i)) === "bad") ? "bad" : "warn", "이상 " + flagged.length) : badge("ok", "이상 없음")) +
      (skipped.length ? badge("skip", "점검 못 함 " + skipped.length) : "");
    return '<details data-acc="' + area.id + '"><summary>' + esc(area.name) + '<span class="acc-meta">' + items.length + "항목 " + meta + icon("chevDown", "chev") + "</span></summary><ul>" +
      items.map((i) => {
        const entry = s.inspection.items[i.id] || { state: "ok" };
        return '<li data-item-result="' + i.id + '" data-state="' + entry.state + '"><span>' + esc(i.name) + (entry.memo ? '<span class="memo">' + esc(entry.memo) + "</span>" : "") + "</span>" + badge(sevOf(entry.state), itemLabel(i, entry.state)) + "</li>";
      }).join("") + "</ul></details>";
  }

  function legend(rule) {
    return '<ul class="legend" aria-label="검수자 판정 색">' +
      '<li><span class="sw ok" aria-hidden="true"></span><span><b>정상</b></span></li>' +
      '<li><span class="sw paint" aria-hidden="true"></span><span><b>도색</b> −' + rule.deduct.panelPaint + "점</span></li>" +
      '<li><span class="sw sheet" aria-hidden="true"></span><span><b>판금</b> −' + rule.deduct.panelSheet + "점</span></li>" +
      '<li><span class="sw replace" aria-hidden="true"></span><span><b>교환</b> −' + rule.deduct.panelReplace + "점</span></li></ul>" +
      '<p class="legend-note">색은 검수자 판정입니다. 숫자는 도막 측정값으로, ' + rule.paint.limit + "㎛를 넘으면 기준 초과, " + rule.paint.high + "㎛를 넘으면 크게 초과로 표시합니다. 점수는 판정으로만 매깁니다.</p>";
  }

  function partPanel(s, row) {
    const rule = s.rule;
    const sev = sevOf(row.judge);
    const entry = s.inspection.panels[row.part] || {};
    const valueHtml = row.value !== null
      ? row.value + "<small>㎛</small>"
      : "측정 안 함";
    const flag = row.value !== null ? badge(FLAG_SEV[row.flag], FLAG_LABEL[row.flag]) + '<span class="muted">기준 ' + rule.paint.limit + "㎛</span>" : "";
    const pts = S.panelPoints(row.judge, rule);
    const judgeText = row.judge === "ok"
      ? "검수자가 정상으로 판정했습니다."
      : "검수자가 " + JUDGE_LABEL[row.judge] + "으로 판정했습니다. 외판·도막 영역에서 " + pts + "점이 깎였습니다.";
    const evidence = row.value !== null ? " 측정값은 판정의 근거로 함께 보여 드립니다." : " 이 부위는 도막 측정값 없이 판정했습니다.";
    const photo = linkedPhoto(s, "panel", row.part);
    return '<div class="part-panel" data-panel-part="' + row.part + '" data-panel-judge="' + row.judge + '" aria-live="polite">' +
      '<div class="pp-body"><div class="pp-top"><p class="pp-name">' + esc(row.name) + "</p>" + badge(sev, JUDGE_LABEL[row.judge]) + "</div>" +
      '<p class="pp-value" data-panel-value="' + (row.value === null ? "" : row.value) + '">' + valueHtml + "</p>" +
      (flag ? '<p class="pi-flag" data-panel-flag="' + row.flag + '">' + flag + "</p>" : "") +
      (row.value === null && row.reason ? '<p class="pi-flag" data-panel-reason="' + esc(row.reason) + '">' + badge("na", "측정 안 함") + "<span>사유: " + esc(row.reason) + "</span></p>" : "") +
      '<p class="pp-rule">' + judgeText + evidence + "</p>" +
      (entry.memo ? '<p class="reason-memo">' + esc(entry.memo) + "</p>" : "") + "</div>" +
      (photo ? '<figure class="pp-photo"><div class="photo-frame">' + photoImg(photo, s.vehicle.label + " " + photo.caption, false) + '</div><figcaption class="cap">' + photoCaption(photo) + "</figcaption></figure>" : "") +
      "</div>";
  }

  const MAP = {
    "front-bumper": { d: "M132 28H248Q264 28 264 44V72Q264 78 258 78H122Q116 78 116 72V44Q116 28 132 28Z", x: 190, y: [45, 59, 72] },
    hood: { d: "M124 82H256Q262 82 262 88L264 176Q264 182 258 182H122Q116 182 116 176L118 88Q118 82 124 82Z", x: 190, y: [116, 138, 156] },
    roof: { d: "M140 216H240Q250 216 250 226V314Q250 324 240 324H140Q130 324 130 314V226Q130 216 140 216Z", x: 190, y: [252, 274, 292] },
    trunk: { d: "M124 356H256Q262 356 262 362V414Q262 420 256 420H124Q118 420 118 414V362Q118 356 124 356Z", x: 190, y: [375, 395, 411] },
    "rear-bumper": { d: "M122 424H258Q264 424 264 430V458Q264 474 248 474H132Q116 474 116 458V430Q116 424 122 424Z", x: 190, y: [440, 454, 467] },
    "lf-fender": { d: "M32 82H92Q98 82 98 88V154Q98 160 92 160H32Q26 160 26 154V140A22 22 0 0 0 26 96V88Q26 82 32 82Z", x: 72, y: [106, 126, 143] },
    "lf-door": { d: "M32 164H92Q98 164 98 170V252Q98 258 92 258H32Q26 258 26 252V170Q26 164 32 164Z", x: 62, y: [191, 211, 228] },
    "lr-door": { d: "M32 262H92Q98 262 98 268V330Q98 336 92 336H32Q26 336 26 330V268Q26 262 32 262Z", x: 62, y: [281, 301, 318] },
    "lr-fender": { d: "M32 340H92Q98 340 98 346V464Q98 470 92 470H32Q26 470 26 464V395A22 22 0 0 0 26 351V346Q26 340 32 340Z", x: 62, y: [418, 438, 455] },
  };
  const MIRROR = { "rf-fender": "lf-fender", "rf-door": "lf-door", "rr-door": "lr-door", "rr-fender": "lr-fender" };

  function carMap(rows, selected, mode) {
    const parts = rows.map((row) => {
      const mirrorOf = MIRROR[row.part];
      const geo = MAP[mirrorOf || row.part];
      const x = mirrorOf ? 380 - geo.x : geo.x;
      const part = D.parts.find((p) => p.id === row.part);
      const transform = mirrorOf ? ' transform="matrix(-1 0 0 1 380 0)"' : "";
      const valueText = row.value === null
        ? '<text class="p-none" x="' + x + '" y="' + geo.y[1] + '">측정 안 함</text>'
        : '<text class="p-val" x="' + x + '" y="' + geo.y[1] + '">' + row.value + (row.flag === "over" || row.flag === "high" ? '<tspan class="p-flag ' + row.flag + '" dx="2">초과</tspan>' : "") + "</text>";
      const aria = row.name + " 검수자 판정 " + JUDGE_LABEL[row.judge] + ", " + (row.value === null ? "측정 안 함" : row.value + "㎛ " + FLAG_LABEL[row.flag]);
      return '<g class="part v-' + row.judge + '" role="button" tabindex="0" aria-pressed="' + (row.part === selected) + '" aria-label="' + esc(aria) + '"' +
        ' data-act="part" data-mode="' + mode + '" data-part="' + row.part + '" data-value="' + (row.value === null ? "" : row.value) + '" data-judge="' + row.judge + '" data-fk="part-' + mode + "-" + row.part + '">' +
        '<path class="shape" d="' + geo.d + '"' + transform + "/>" +
        '<text class="p-name" x="' + x + '" y="' + geo.y[0] + '">' + esc(part.short) + "</text>" + valueText +
        '<text class="p-ver" x="' + x + '" y="' + geo.y[2] + '">' + JUDGE_LABEL[row.judge] + "</text></g>";
    }).join("");
    const wheels = [[26, 118], [26, 373], [354, 118], [354, 373]]
      .map(([cx, cy]) => '<circle class="tire" cx="' + cx + '" cy="' + cy + '" r="17"/><circle class="hub" cx="' + cx + '" cy="' + cy + '" r="7"/>').join("");
    return '<svg class="car-map" viewBox="0 0 380 500" role="group" aria-label="위에서 본 차체 전개도. 부위를 누르면 판정과 도막 측정값이 나옵니다.">' +
      '<g aria-hidden="true"><text class="dir" x="190" y="18">앞</text><text class="dir" x="190" y="494">뒤</text>' +
      '<text class="dir" x="62" y="73">왼쪽</text><text class="dir" x="318" y="73">오른쪽</text>' + wheels +
      '<path class="glass" d="M118 186H262L250 212H130Z"/><path class="glass" d="M130 328H250L262 352H118Z"/></g>' +
      parts + "</svg>";
  }

  function adminShell(active, inner) {
    const tabs = [
      ["list", "차량 목록", "#/admin"],
      ["rules", "점수 기준표", "#/admin/rules"],
      ["team", "지점·직원", "#/admin/team"],
    ];
    return '<div class="admin"><header class="a-head"><div class="a-head-in"><div class="a-brand"><b>귀사 상호 관리자</b><span>모든 지점 · 시연은 로그인 생략</span></div>' +
      '<nav class="a-tabs" aria-label="관리자 메뉴">' + tabs.map(([id, label, href]) => '<a href="' + href + '"' + (active === id ? ' aria-current="page"' : "") + ">" + label + "</a>").join("") + "</nav></div></header>" +
      '<div class="a-body">' + inner + "</div></div>";
  }

  function eventText(e) {
    const snap = e.report ? (editionOf(e.report, e.edition) || {}).snapshot : null;
    const scoreLine = snap ? "점수 기준 v" + snap.rule.version + " · " + snap.result.total + "점 " + snap.result.grade + "등급" : "";
    switch (e.type) {
      case "issue": return { ico: "link", title: "1판 발급", short: "1판 발급", sub: scoreLine, view: { label: "이 판 내용 보기", slug: e.slug, n: e.edition } };
      case "update": return { ico: "refresh", title: e.edition + "판으로 다시 발급 (같은 주소)", short: e.edition + "판 발급", sub: scoreLine, view: { label: "이 판 내용 보기", slug: e.slug, n: e.edition } };
      case "send": return { ico: "send", title: "알림톡 발송 · " + e.edition + "판", short: "알림톡 발송", sub: e.phone + (e.demo ? " · 시연이라 실제로 보내지 않음" : " · 가상 기록"), view: { label: "발송 당시 내용 보기", slug: e.slug, n: e.edition } };
      case "view": return { ico: "eye", title: "주소 열림 · " + e.edition + "판", short: "주소 열림", sub: "" };
      case "revoke": return { ico: "ban", title: "주소 회수", short: "주소 회수", sub: "회수 뒤에는 주소를 새로 열어도 내용이 보이지 않습니다" };
      case "submit": {
        const who = staffById(e.by);
        return { ico: "pencil", title: "검수 제출", short: "검수 제출", sub: who ? who.name : "" };
      }
      case "photo": {
        const who = staffById(e.by);
        return { ico: "camera", title: "사진 올림", short: "사진 올림", sub: (who ? who.name + " · " : "") + (e.count || 1) + "장" };
      }
      default: return { ico: "info", title: e.type, short: e.type, sub: "" };
    }
  }

  function timelineOf(v) {
    const events = [];
    reportsOf(v.id).forEach((r) => r.events.forEach((e) => events.push(Object.assign({}, e, { slug: r.slug, report: r }))));
    (v.log || []).forEach((e) => events.push(Object.assign({}, e)));
    return events.sort((a, b) => b.at - a.at);
  }

  function renderAdminList() {
    const filter = state.ui.branch;
    const count = (b) => state.vehicles.filter((v) => b === "all" || v.branch === b).length;
    const chips = [["all", "전체"]].concat(D.branches.map((b) => [b.id, b.name]));
    const list = state.vehicles.filter((v) => filter === "all" || v.branch === filter);
    const rows = list.map((v) => {
      const active = activeReport(v.id);
      const latest = latestReport(v.id);
      const opens = opensOf(latest).length;
      const stale = staleInfo(v);
      const shown = active ? currentEdition(active).snapshot.result : liveScore(v);
      const tag = active ? currentEdition(active).n + "판" : "예상";
      const last = timelineOf(v)[0];
      const lastText = last ? eventText(last).short + " · " + fmtAgo(last.at) : "기록 없음";
      return '<tr data-vehicle="' + v.id + '">' +
        '<td class="c-car"><a class="row-link" href="#/admin/v/' + v.id + '"><b>' + esc(v.label) + "</b><span>" + esc(v.plate) + " · " + esc(v.model) + "</span></a></td>" +
        '<td class="c-branch">' + branchName(v.branch) + "</td>" +
        '<td class="c-status">' + statusBadge(statusOf(v)) + "</td>" +
        '<td class="c-pts num pts-cell" data-score="' + shown.total + '"><span class="cell-label">점수</span><b>' + shown.total + '</b><span class="g">' + shown.grade + '</span><span class="pts-tag">' + tag + "</span>" + (stale ? '<span class="diff-flag">발급 뒤 바뀜</span>' : "") + "</td>" +
        '<td class="c-views num" data-views="' + opens + '"><span class="cell-label">주소 열림</span>' + (latest ? opens + "회" : "—") + "</td>" +
        '<td class="c-act act-cell">' + esc(lastText) + "</td></tr>";
    }).join("");
    const table = list.length
      ? '<div class="card v-table-wrap"><table class="v-table"><thead><tr><th scope="col">차량</th><th scope="col" class="c-branch">지점</th><th scope="col">상태</th><th scope="col" class="num">점수</th><th scope="col" class="num">주소 열림</th><th scope="col">최근 활동</th></tr></thead><tbody>' + rows + "</tbody></table></div>"
      : '<div class="card card-pad"><p class="empty-state">이 지점에는 차량이 없습니다.</p></div>';
    return adminShell("list",
      '<div class="a-title"><h1>차량 목록</h1><p>지점은 모두 예시 지점입니다 · 점수는 발급한 판, 발급 전이면 예상 점수</p></div>' +
      '<div class="chips" role="group" aria-label="지점으로 거르기">' + chips.map(([id, label]) => '<button type="button" aria-pressed="' + (filter === id) + '" data-act="branch-filter" data-branch="' + id + '" data-fk="chip-' + id + '">' + label + "<small>" + count(id) + "</small></button>").join("") + "</div>" +
      table);
  }

  function renderAdminVehicle(route) {
    const v = vehicleById(route.id);
    if (!v) return adminShell("list", '<a class="back" href="#/admin">' + icon("chevLeft") + '차량 목록</a><p class="empty-state">찾을 수 없는 차량입니다.</p>');
    const inspector = staffById(v.inspector);
    const active = activeReport(v.id);
    const latest = latestReport(v.id);
    const stale = staleInfo(v);
    const live = liveScore(v);
    const rule = latestRule();
    const ready = readinessOf(v);
    const pending = pendingOf(v.id).length;
    const canIssue = ready.ready && pending === 0;
    const blockNote = (ready.ready
      ? ""
      : '<p class="block-note" data-issue-block="' + ready.missingAreas.length + '">' + icon("alert") + "<span>확인 안 된 영역 " + ready.missingAreas.length + "곳(" + esc(ready.missingNames.join(", ")) + ")이 있어 발급할 수 없습니다. 직원이 영역마다 확인 완료를 눌러야 합니다.</span></p>") +
      (pending
        ? '<p class="block-note" data-photo-block="' + pending + '">' + icon("upload") + "<span>" + photoBlockText(v.id) + "</span></p>"
        : "");

    let staleHtml = "";
    if (stale) {
      const reasons = [];
      if (stale.contentChanged) reasons.push("발급 뒤 직원이 검수 내용을 고쳤습니다.");
      if (stale.ruleChanged) reasons.push("점수 기준이 v" + stale.shown.snapshot.rule.version + "에서 v" + rule.version + "로 바뀌었습니다.");
      staleHtml = '<div class="stale" data-stale="' + (stale.contentChanged ? "content" : "rule") + '">' + icon("alert") +
        "<b>" + (stale.contentChanged ? "발급 뒤 수정됨" : "점수 기준 바뀜") + " — 현재 고객용 주소에 공개된 판: " + stale.shown.n + "판</b>" +
        '<p class="stale-text">' + reasons.join(" ") + " 공개된 판은 " + stale.shown.snapshot.result.total + "점, 지금 내용과 기준으로는 " + live.total + "점입니다. 다시 발급하면 같은 주소에 " + (stale.shown.n + 1) + "판이 공개됩니다.</p>" +
        '<button type="button" class="btn btn-primary" data-act="issue" data-vehicle="' + v.id + '"' + (canIssue ? "" : " disabled") + ">" + icon("refresh") + "다시 발급</button>" + blockNote + "</div>";
    }

    let addr;
    if (active) {
      const shown = currentEdition(active);
      const snap = shown.snapshot;
      addr = '<div class="url-row"><label class="vh" for="report-url">고객용 리포트 주소</label><input id="report-url" class="input" readonly value="' + esc(reportUrl(active.slug)) + '" data-report-url data-slug="' + esc(active.slug) + '">' +
        '<button type="button" class="btn" data-act="copy" data-fk="copy">' + icon("copy") + "복사</button></div>" +
        '<p class="r-info" data-shown-edition="' + shown.n + '">공개 중: ' + shown.n + "판 · " + fmtDate(shown.issuedAt) + (shown.n > 1 ? " 갱신" : " 발급") + " · 점수 기준 v" + snap.rule.version + " · " + snap.result.total + "점 " + snap.result.grade + "등급" +
        (snap.result.skipped.length ? " · 점검 못 함 " + snap.result.skipped.length + "개" : "") + "</p>" +
        '<div class="actions"><a class="btn" href="#/r/' + esc(active.slug) + '">' + icon("eye") + "고객 화면 열기</a>" +
        '<button type="button" class="btn btn-danger" data-act="revoke" data-vehicle="' + v.id + '">' + icon("ban") + "주소 회수</button></div>" +
        '<p class="revoke-note">' + REVOKE_NOTE + "</p>";
    } else {
      const revoked = latest && latest.revokedAt;
      addr = '<p class="empty-state">' + (revoked ? "주소를 회수했습니다. " + REVOKE_NOTE : "아직 발급하지 않았습니다. 발급하면 이 차량 전용 주소가 만들어집니다.") + "</p>" +
        '<div class="actions"><button type="button" class="btn btn-primary" data-act="issue" data-vehicle="' + v.id + '"' + (canIssue ? "" : " disabled") + ">" + icon("link") + (revoked ? "새 주소로 발급" : "리포트 발급") + "</button></div>" + blockNote;
    }
    const addrCard = '<section class="card card-pad" aria-labelledby="h-addr"><h2 id="h-addr">고객용 리포트 주소</h2>' + addr + "</section>";

    const shownSnap = active ? currentEdition(active).snapshot : null;
    const kakao = '<section class="card card-pad" aria-labelledby="h-kakao"><h2 id="h-kakao">알림톡 보내기</h2>' +
      '<div class="phone-fld"><label class="fld" for="kakao-phone"><span>고객 휴대폰 번호</span></label><input id="kakao-phone" class="input" value="' + D.demoPhone + '" disabled aria-describedby="kakao-phone-note">' +
      '<p class="r-info" id="kakao-phone-note">시연에서는 예시 번호로 고정되어 바꿀 수 없습니다.</p></div>' +
      (shownSnap
        ? '<div class="kakao" aria-label="알림톡 미리 보기"><p class="k-top">알림톡 도착</p><div class="k-body"><p class="k-title">' + (shownSnap.edition > 1 ? "차량 검수 리포트 갱신 안내" : "차량 검수 리포트 안내") + "</p>" +
          "<p>안녕하세요, 고객님. 귀사 상호입니다. 문의하신 차량의 검수 리포트" + (shownSnap.edition > 1 ? "가 " + shownSnap.edition + "판으로 갱신되었습니다." : "를 보내 드립니다.") + "</p>" +
          "<ul><li>차량: " + esc(shownSnap.vehicle.label) + " (" + shownSnap.vehicle.year + "년식)</li><li>종합 점수: " + shownSnap.result.total + "점 (" + shownSnap.result.grade + "등급)</li><li>검수 지점: " + esc(shownSnap.branchName) + "</li></ul>" +
          '<p>사진과 부위별 도막 수치는 아래 버튼에서 확인하세요.</p></div><p class="k-btn">리포트 보기</p></div>' +
          '<p class="k-from">보내는 곳: 귀사 상호 카카오톡 채널 · 보내는 판: ' + shownSnap.edition + "판</p>" +
          '<div class="actions"><button type="button" class="btn btn-primary" data-act="send" data-vehicle="' + v.id + '">' + icon("send") + "알림톡 보내기</button></div>" +
          '<p class="r-info">시연에서는 실제로 보내지 않습니다. 보낸 기록과 그때의 판 번호만 남깁니다.</p>'
        : '<p class="empty-state">리포트를 발급하면 알림톡 미리 보기가 나옵니다.</p>') +
      "</section>";

    const opens = opensOf(latest);
    const summary = latest
      ? opens.length ? "주소 열림 " + opens.length + "회 · 마지막 " + fmtAgo(opens[opens.length - 1].at) : "아직 주소가 열린 기록이 없습니다"
      : "발급 전입니다";
    const events = timelineOf(v).slice(0, 24);
    const timeline = '<section class="card card-pad" aria-labelledby="h-tl"><h2 id="h-tl">발송·열림 기록</h2><p class="tl-summary" data-open-summary="' + opens.length + '">' + icon("eye") + esc(summary) + "</p>" +
      '<ol class="timeline">' + events.map((e) => {
        const t = eventText(e);
        return '<li class="tl" data-ev="' + e.type + '"><span class="tl-ico">' + icon(t.ico) + "</span><div><b>" + esc(t.title) + "</b><p>" + esc((t.sub ? t.sub + " · " : "") + fmtAgo(e.at)) + "</p>" +
          (t.view ? '<a class="btn btn-s" href="#/preview/' + esc(t.view.slug) + "/" + t.view.n + '" data-preview-edition="' + t.view.n + '">' + icon("file") + t.view.label + "</a>" : "") + "</div></li>";
      }).join("") + "</ol></section>";

    const scoreCard = '<section class="card card-pad" aria-labelledby="h-live"><h2 id="h-live">지금 내용으로 계산한 예상 점수</h2>' +
      '<p class="mini-score"><b data-live-score="' + live.total + '">' + live.total + "</b>점 " + live.grade + '등급 <span class="muted">· 점수 기준 v' + rule.version + "</span></p>" +
      '<p class="r-info">고객에게 나가는 점수는 발급할 때의 점수 기준으로 계산해 그 판에 고정합니다.</p>' +
      '<ul class="mini-areas">' + live.areas.map((a) => "<li><span>" + esc(a.name) + (a.confirmed ? "" : " · 확인 전") + "</span><span>" + a.score + " / " + a.weight + "</span></li>").join("") + "</ul></section>";

    const head = '<a class="back" href="#/admin">' + icon("chevLeft") + "차량 목록</a>" +
      '<div class="d-head"><h1>' + esc(v.label) + " " + statusBadge(statusOf(v)) + "</h1>" +
      "<p>" + esc(v.plate) + " · " + esc(v.model) + " · " + esc(v.engine) + " · " + branchName(v.branch) + "(예시 지점) · 검수 " + esc(inspector ? inspector.name : "") + "</p></div>";

    return adminShell("list", head + staleHtml + '<div class="d-grid"><div class="d-col">' + addrCard + kakao + '</div><div class="d-col">' + timeline + scoreCard + "</div></div>");
  }

  const RULE_FIELDS = {
    weights: D.areas.map((a) => ["weights." + a.id, a.name, 1]),
    deduct: [
      ["deduct.caution", "주의", 1],
      ["deduct.bad", "불량", 1],
      ["deduct.sheet", "골격 판금", 1],
      ["deduct.replace", "골격 교환", 1],
      ["deduct.panelPaint", "외판 도색(부위마다)", 1],
      ["deduct.panelSheet", "외판 판금(부위마다)", 1],
      ["deduct.panelReplace", "외판 교환(부위마다)", 1],
    ],
    grades: [["grades.A", "A등급 하한", 1], ["grades.B", "B등급 하한", 1], ["grades.C", "C등급 하한", 1]],
    paint: [["paint.limit", "기준 초과 표시(㎛)", 10], ["paint.high", "크게 초과 표시(㎛)", 10]],
  };

  function getPath(obj, path) {
    return path.split(".").reduce((o, k) => (o ? o[k] : undefined), obj);
  }

  function setPath(obj, path, value) {
    const [head, ...rest] = path.split(".");
    const copy = Object.assign({}, obj);
    copy[head] = rest.length ? setPath(obj[head], rest.join("."), value) : value;
    return copy;
  }

  function stepperField(path, label, step) {
    const id = "rf-" + path.replace(".", "-");
    const value = getPath(ruleDraft, path);
    return '<div class="stp-field"><label for="' + id + '">' + esc(label) + "</label>" +
      '<div class="stepper"><button type="button" data-act="step" data-path="' + path + '" data-step="' + -step + '" aria-label="' + esc(label) + " " + step + ' 줄이기" data-fk="stm-' + path + '">−</button>' +
      '<input class="input" id="' + id + '" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="4" data-rule="' + path + '" value="' + (Number.isFinite(value) ? value : "") + '" data-fk="in-' + path + '">' +
      '<button type="button" data-act="step" data-path="' + path + '" data-step="' + step + '" aria-label="' + esc(label) + " " + step + ' 늘리기" data-fk="stp-' + path + '">+</button></div></div>';
  }

  function renderAdminRules() {
    const cur = latestRule();
    const next = cur.version + 1;
    const fs = (key, title, desc, cls) => '<fieldset class="rf"><legend>' + title + "</legend>" + (desc ? '<p class="rf-desc">' + desc + "</p>" : "") +
      '<div class="rf-grid ' + (cls || "") + '">' + RULE_FIELDS[key].map(([p, l, s]) => stepperField(p, l, s)).join("") + "</div>" +
      (key === "weights" ? '<p class="sum-line" data-sum></p>' : "") + '<p class="rf-err" data-err="' + key + '" hidden></p></fieldset>';
    const cap = '<fieldset class="rf"><legend>상한 규칙</legend><div class="switch-field"><p>골격 부위에 판금·교환이 하나라도 있으면 등급은 <b>' + esc(ruleDraft.cap.grade) + "등급</b>을 넘지 못합니다.</p>" +
      '<button type="button" class="switch" role="switch" aria-checked="' + ruleDraft.cap.enabled + '" data-act="cap-toggle" data-fk="cap"><span class="track" aria-hidden="true"></span><span class="state">' + (ruleDraft.cap.enabled ? "켜짐" : "꺼짐") + '</span><span class="vh">상한 규칙</span></button></div></fieldset>';
    const versions = '<section class="card card-pad" aria-labelledby="h-ver"><h2 id="h-ver">기준표 판 기록</h2><ul class="versions">' +
      state.rules.slice().reverse().map((r) => "<li><span><b>v" + r.version + "</b>" + (r.version === cur.version ? " · 지금 적용 중" : "") + '</span><span class="muted">' + (r.version === 1 ? "처음 기준 · " : "") + fmtDate(r.createdAt) + "</span></li>").join("") +
      "</ul></section>";
    const preview = '<section class="card card-pad" aria-labelledby="h-pv"><h2 id="h-pv">바꾸기 전 미리 보기</h2><p class="rf-desc">예시 차량 4대를 지금 기준(v' + cur.version + ")과 고친 기준으로 다시 계산합니다.</p>" +
      '<table class="pv-table"><thead><tr><th scope="col">차량</th><th scope="col">지금 v' + cur.version + '</th><th scope="col">새 기준</th><th scope="col">차이</th><th scope="col">등급</th></tr></thead><tbody data-preview></tbody></table></section>';
    const body = '<div class="a-title"><h1>점수 기준표</h1><p>지금 적용 중: 점수 기준 v' + cur.version + "</p></div>" +
      '<p class="rule-note">' + icon("info") + "<span><b>예시 기준 — 귀사 회의 결과로 숫자만 바꿉니다.</b> 저장하면 새 판(v" + next + ")이 되고, 이후 발급부터 그 판으로 계산합니다. 이미 발급한 리포트는 다시 발급하기 전까지 그대로입니다.</span></p>" +
      '<div class="rules-grid"><div class="d-col">' +
      fs("weights", "영역 가중치", "여섯 영역의 만점입니다. 합이 100이어야 저장됩니다.", "two") +
      fs("deduct", "상태별 기본 감점", "항목 하나, 부위 하나마다 깎는 점수입니다. 해당 없음·점검 못 함은 깎지 않습니다.") +
      fs("grades", "등급 구간", "C등급 하한보다 낮으면 D등급입니다.") +
      fs("paint", "도막 측정값 표시", "측정값은 점수에 쓰지 않고, 이 값을 넘으면 표시만 붙입니다.") +
      cap + '</div><div class="rules-side">' + preview + versions + "</div></div>" +
      '<div class="savebar"><p data-sum-line></p><button type="button" class="btn btn-primary" data-act="rule-save" data-fk="rule-save">새 판으로 저장(v' + next + ")</button></div>";
    return adminShell("rules", body);
  }

  function refreshRuleDerived() {
    const root = $app;
    if (!ruleDraft || !root.querySelector("[data-preview]")) return;
    const cur = latestRule();
    const check = S.validateRule(ruleDraft);
    const sum = check.weightSum;
    const sumOk = sum === 100;
    root.querySelectorAll("[data-sum]").forEach((el) => {
      el.className = "sum-line " + (sumOk ? "ok" : "bad");
      el.dataset.sum = String(sum);
      el.innerHTML = icon(sumOk ? "checkCircle" : "alert") + "합계 " + (Number.isFinite(sum) ? sum : "—") + " / 100";
    });
    const line = root.querySelector("[data-sum-line]");
    if (line) line.textContent = check.ok ? "가중치 합계 100 · 저장할 수 있습니다" : "저장할 수 없습니다 · " + check.errors[0].message.split(".")[0];
    ["weights", "deduct", "grades", "paint"].forEach((key) => {
      const el = root.querySelector('[data-err="' + key + '"]');
      const errs = check.errors.filter((e) => e.field === key);
      if (el) {
        el.hidden = errs.length === 0;
        el.textContent = errs.map((e) => e.message).join(" ");
        el.setAttribute("role", errs.length ? "alert" : "status");
      }
    });
    root.querySelectorAll("[data-rule]").forEach((input) => {
      const key = input.dataset.rule.split(".")[0];
      input.setAttribute("aria-invalid", String(check.errors.some((e) => e.field === key)));
    });
    const save = root.querySelector('[data-act="rule-save"]');
    if (save) save.disabled = !check.ok;
    const tbody = root.querySelector("[data-preview]");
    tbody.innerHTML = state.vehicles.map((v) => {
      const before = S.computeScore(v.inspection, cur, CATALOG);
      const after = check.ok ? S.computeScore(v.inspection, ruleDraft, CATALOG) : null;
      const diff = after ? after.total - before.total : null;
      const changed = after && (diff !== 0 || after.grade !== before.grade);
      return '<tr data-pv="' + v.id + '"' + (changed ? ' class="changed"' : "") + "><td>" + esc(v.label.replace("예시 ", "")) + '</td><td data-before="' + before.total + '">' + before.total + "점 " + before.grade + "</td>" +
        '<td data-after="' + (after ? after.total : "") + '">' + (after ? after.total + "점 " + after.grade : "—") + "</td>" +
        '<td class="' + (diff > 0 ? "up" : diff < 0 ? "down" : "") + '">' + (diff === null ? "—" : diff > 0 ? "+" + diff : diff < 0 ? "−" + Math.abs(diff) : "0") + "</td>" +
        "<td>" + (after ? (after.grade !== before.grade ? '<span class="gchg">' + before.grade + " → " + after.grade + "</span>" : "그대로") : "—") + "</td></tr>";
    }).join("");
  }

  function renderAdminTeam() {
    const blocks = D.branches.map((b) => {
      const people = D.staff.filter((s) => s.branch === b.id);
      return '<section class="card card-pad" aria-labelledby="h-team-' + b.id + '"><div class="team-head"><h2 id="h-team-' + b.id + '">' + b.name + ' <span class="muted">예시 지점</span></h2>' +
        '<span class="badge neutral" data-badge="count">' + icon("check") + "직원 " + people.length + "명</span></div><ul>" +
        people.map((p) => '<li class="team-row"><div><b>' + esc(p.name) + "</b><br><span>" + esc(p.role) + " · 사용 중</span></div>" +
          '<button type="button" class="btn btn-s" data-act="demo-only">비활성</button></li>').join("") + "</ul></section>";
    }).join("");
    return adminShell("team",
      '<div class="a-title"><h1>지점·직원</h1><p>관리자는 모든 지점을, 직원은 자기 지점 차량만 봅니다</p></div>' +
      '<div class="team-actions"><button type="button" class="btn btn-primary" data-act="demo-only">지점 추가</button><button type="button" class="btn" data-act="demo-only">직원 추가</button></div>' +
      '<div class="team">' + blocks + "</div>");
  }

  function renderStaffLogin() {
    const b = state.ui.loginBranch;
    const people = D.staff.filter((s) => s.branch === b);
    return stage('<div class="s-body" data-view="staff-login"><p class="eyebrow">귀사 상호 · 검수 입력</p><h1>직원 로그인</h1>' +
      '<h2 class="field-label" id="lb-branch">지점 <span class="muted">(예시 지점)</span></h2>' +
      '<div class="seg" role="radiogroup" aria-labelledby="lb-branch">' + D.branches.map((br) => '<button type="button" role="radio" aria-checked="' + (br.id === b) + '" data-act="login-branch" data-branch="' + br.id + '" data-fk="lb-' + br.id + '">' + br.name + "</button>").join("") + "</div>" +
      '<h2 class="field-label">이름</h2><div class="staff-grid">' + people.map((p) => '<button type="button" class="staff-btn" data-act="login" data-staff="' + p.id + '"><b>' + esc(p.name) + "</b><span>" + esc(p.role) + "</span></button>").join("") + "</div>" +
      '<p class="login-note">' + icon("info") + "<span>시연에서는 비밀번호 없이 지점과 이름만 고릅니다. 실제로는 직원마다 아이디와 비밀번호로 들어가고, 자기 지점 차량만 보입니다.</span></p></div>", GUIDE.staff);
  }

  function renderStaffList() {
    const me = staffById(state.session.staffId);
    const list = state.vehicles.filter((v) => v.branch === me.branch);
    const rows = list.map((v) => {
      const r = liveScore(v);
      const ready = readinessOf(v);
      return '<li><a class="v-row" href="#/staff/v/' + v.id + '/items" data-vehicle="' + v.id + '"><b>' + esc(v.label) + '</b><span class="sub">' + esc(v.plate) + " · " + (ready.ready ? "모든 영역 확인 완료" : "확인 안 된 영역 " + ready.missingAreas.length + "곳") + "</span>" +
        '<span class="right">' + statusBadge(statusOf(v)) + '<span class="pts">예상 ' + r.total + "점 " + r.grade + "</span></span></a></li>";
    }).join("");
    return stage('<div data-view="staff-list"><header class="s-head"><div><p class="eyebrow">' + branchName(me.branch) + " · " + esc(me.name) + "</p><h1>내 지점 차량</h1></div>" +
      '<button type="button" class="btn btn-s" data-act="logout">나가기</button></header>' +
      '<ul class="v-list">' + rows + '</ul><p class="list-hint">다른 지점 차량은 이 화면에 나오지 않습니다.</p></div>', GUIDE.staff);
  }

  function tabMeta(v, r) {
    const flagged = r.deductions.filter((d) => d.kind === "item").length;
    const ready = readinessOf(v);
    const judged = r.panels.filter((p) => p.judge !== "unset").length;
    return {
      items: ready.ready ? (flagged ? "이상 " + flagged : "이상 없음") : "확인 전 " + ready.missingAreas.length,
      paint: "판정 " + judged + "/" + r.panels.length,
      photos: allPhotos(v).length + "장",
    };
  }

  function renderStaffVehicle(route) {
    const me = staffById(state.session.staffId);
    const v = vehicleById(route.id);
    if (!v || v.branch !== me.branch) {
      return stage('<div class="gone" data-view="gone" data-reason="branch">' + icon("ban") + "<h1>내 지점 차량이 아닙니다</h1><p>직원은 자기 지점 차량만 열 수 있습니다.</p>" +
        '<a class="btn" href="#/staff">목록으로</a></div>', GUIDE.staff);
    }
    const r = liveScore(v);
    const meta = tabMeta(v, r);
    const tabs = [["items", "항목"], ["paint", "도막"], ["photos", "사진"]];
    const nav = '<nav class="steps" aria-label="검수 입력 단계">' + tabs.map(([id, label], i) =>
      '<a href="#/staff/v/' + v.id + "/" + id + '"' + (route.tab === id ? ' aria-current="page"' : "") + ' data-tab="' + id + '">' + (i + 1) + ". " + label + " <small data-tab-meta>" + meta[id] + "</small></a>").join("") + "</nav>";
    let panel;
    if (route.tab === "paint") panel = staffPaint(v, r);
    else if (route.tab === "photos") panel = staffPhotos(v);
    else panel = staffItems(v, r);
    const head = '<header class="s-head"><a class="back" href="#/staff">' + icon("chevLeft") + '목록</a><div><p class="eyebrow">' + esc(v.plate) + "</p><h1>" + esc(v.label) + "</h1></div></header>";
    return stage('<div data-view="staff-vehicle" data-vehicle="' + v.id + '" data-tab="' + route.tab + '">' + head + nav + panel + dockHtml(v, r) + "</div>", GUIDE.staff);
  }

  function dockHtml(v, r) {
    const ready = readinessOf(v);
    const pending = pendingOf(v.id).length;
    const run = runningOf(v.id);
    const stuck = stuckOf(v.id);
    const notesHtml = [];
    if (run) notesHtml.push('<p class="dock-note" data-pending="' + run + '">' + icon("upload") + "<span>" + pendingText(run) + " · 다 올라간 뒤 제출할 수 있습니다</span></p>");
    if (stuck) notesHtml.push('<p class="dock-note" data-photo-stuck="' + stuck + '">' + icon("alert") + "<span>" + stuckText(stuck) + " · 다시 시도하거나 '이 사진 빼기'를 눌러야 제출할 수 있습니다</span></p>");
    if (!ready.ready) notesHtml.push('<p class="dock-note" data-missing="' + ready.missingAreas.length + '">' + icon("alert") + "<span>확인 안 된 영역 " + ready.missingAreas.length + "곳 · " + esc(ready.missingNames.join(", ")) + "</span></p>");
    if (!notesHtml.length && r.skipped.length) notesHtml.push('<p class="dock-note info" data-missing="0">' + icon("help") + "<span>점검 못 한 항목 " + r.skipped.length + "개 · 고객 리포트에 그대로 표시됩니다</span></p>");
    const canSubmit = ready.ready && pending === 0;
    return '<div class="dock" data-dock>' + notesHtml.join("") + '<div class="dock-row"><p class="dock-score" data-dock-score="' + r.total + '">예상 점수 <b>' + r.total + '</b>점 · <span class="g">' + r.grade + "등급</span></p>" +
      '<button type="button" class="btn btn-primary" data-act="submit" data-vehicle="' + v.id + '"' + (canSubmit ? "" : " disabled") + ">" + icon("check") + "제출</button></div></div>";
  }

  function choiceButtons(kind, groupLabel, current, opts, act, attr) {
    return '<div class="choice ' + kind + '" role="radiogroup" aria-label="' + esc(groupLabel) + '">' + opts.map(([k, label, cls]) =>
      '<button type="button" role="radio" class="' + cls + '" aria-checked="' + (current === k) + '" data-act="' + act + '" ' + attr + ' data-value="' + k + '" data-fk="' + act + "-" + attr.replace(/\W+/g, "") + "-" + k + '">' +
      (current === k ? icon("check") : "") + label + "</button>").join("") + "</div>";
  }

  function itemOptions(item) {
    return item.kind === "frame"
      ? [["ok", "정상", "t-ok"], ["sheet", "판금", "t-warn"], ["replace", "교환", "t-bad"], ["na", "해당 없음", "t-na"], ["skip", "점검 못 함", "t-skip"]]
      : [["ok", "양호", "t-ok"], ["caution", "주의", "t-warn"], ["bad", "불량", "t-bad"], ["na", "해당 없음", "t-na"], ["skip", "점검 못 함", "t-skip"]];
  }

  function areaConfirm(v, area, r) {
    if (r.areas.find((a) => a.id === area.id).confirmed) {
      return '<div class="area-confirm" data-confirm="' + area.id + '" data-confirmed="true"><p class="area-done">' + icon("checkCircle") + area.name + " 확인 완료</p></div>";
    }
    const unsetItems = D.items.filter((i) => i.area === area.id && r.unset.includes(i.id)).length;
    const unsetParts = area.id === D.paintArea ? r.panels.filter((p) => p.judge === "unset").length : 0;
    const what = unsetParts ? unsetItems + "항목과 도막 " + unsetParts + "부위" : unsetItems + "항목";
    return '<div class="area-confirm" data-confirm="' + area.id + '" data-confirmed="false"><button type="button" class="btn btn-block" data-act="confirm-area" data-area="' + area.id + '" data-fk="confirm-' + area.id + '">' + icon("check") + area.name + " 확인 완료</button>" +
      "<p>" + (unsetItems || unsetParts ? "누르지 않은 " + what + "은 " + (area.id === "frame" ? "정상" : "양호·정상") + "으로 확인됩니다." : "모든 항목을 골랐습니다. 확인 완료를 눌러 마칩니다.") + "</p></div>";
  }

  function staffItems(v, r) {
    const photos = allPhotos(v);
    const intro = '<p class="sec-desc s-intro">이상 있는 항목만 누르고, 영역 끝의 확인 완료를 누르세요. 확인 안 된 영역이 있으면 제출과 발급이 막힙니다. 예상 점수는 지금 점수 기준(v' + latestRule().version + ")으로 계산합니다.</p>";
    return intro + D.areas.map((area) => {
      const a = r.areas.find((x) => x.id === area.id);
      const rows = D.items.filter((i) => i.area === area.id).map((item) => {
        const st = S.itemState(v.inspection, item);
        const entry = v.inspection.items[item.id] || {};
        const extra = st !== "ok" && st !== "unset" && st !== "na"
          ? '<div class="item-extra"><label class="fld"><span>메모</span><textarea class="textarea" rows="2" data-memo="' + item.id + '" data-fk="memo-' + item.id + '" placeholder="' + (st === "skip" ? "예: 리프트가 없어 하부를 못 봄" : "예: 위치와 크기를 적어 주세요") + '">' + esc(entry.memo || "") + "</textarea></label>" +
            (st !== "skip" ? '<label class="fld"><span>연결 사진</span><span class="select-wrap"><select class="select" data-link-item="' + item.id + '" data-fk="link-' + item.id + '"><option value="">연결 안 함</option>' +
            photos.map((p) => '<option value="' + esc(p.id) + '"' + (p.link && p.link.type === "item" && p.link.id === item.id ? " selected" : "") + ">" + esc(p.caption) + "</option>").join("") +
            "</select>" + icon("chevDown") + "</span></label>" : "") + "</div>"
          : "";
        return '<li class="item-row" data-item-row="' + item.id + '" data-state="' + st + '"><p class="item-name">' + esc(item.name) + "</p>" +
          choiceButtons("st5", item.name + " 상태", st, itemOptions(item), "set-state", 'data-item="' + item.id + '"') + extra + "</li>";
      }).join("");
      return '<section class="area-block" aria-labelledby="ah-' + area.id + '" data-area-block="' + area.id + '"><h2 id="ah-' + area.id + '">' + esc(area.name) + '<span class="num" data-area-score="' + area.id + '">' + a.score + " / " + a.weight + "</span></h2>" +
        '<p class="area-head">' + (a.confirmed ? badge("ok", "확인 완료") : badge("na", "확인 전")) + "</p>" +
        '<ul class="item-list">' + rows + "</ul>" + areaConfirm(v, area, r) + "</section>";
    }).join("");
  }

  function staffPaint(v, r) {
    const sel = paintSel.staff;
    const row = r.panels.find((p) => p.part === sel) || r.panels.find((p) => p.part === "hood");
    const part = D.parts.find((p) => p.id === row.part);
    const rule = latestRule();
    const judgeOpts = [["ok", "정상", "t-ok"], ["paint", "도색", "t-warn"], ["sheet", "판금", "t-bad"], ["replace", "교환", "t-bad"]];
    const valueBlock = '<label class="fld-label" for="paint-input">② 도막 측정값</label><div class="pi-row"><div class="pi-field"><input id="paint-input" class="input" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" enterkeyhint="next" data-paint-input="' + part.id + '" value="' + (row.value === null ? "" : row.value) + '" aria-describedby="paint-flag" placeholder="측정 안 함"><span class="unit">㎛</span></div>' +
      '<button type="button" class="btn" data-act="no-measure" data-part="' + part.id + '">측정 안 함</button></div>' +
      '<p class="pi-flag" id="paint-flag" data-paint-flag="' + row.flag + '">' + flagHtml(row, rule) + "</p>" +
      '<div data-reason-wrap="' + part.id + '" data-shown="' + (row.value === null) + '">' + reasonField(row) + "</div>";
    const judged = r.panels.filter((p) => p.judge !== "unset").length;
    const measured = r.panels.filter((p) => p.value !== null).length;
    const panelArea = D.areas.find((a) => a.id === D.paintArea);
    return '<div class="s-body"><p class="sec-desc">부위를 누르고 ① 검수자 판정을 고른 뒤 ② 측정기 숫자를 넣으세요. 점수는 판정으로만 매기고, 숫자는 근거로 보여 줍니다.</p>' +
      '<div class="map-wrap" data-map="staff">' + carMap(r.panels, row.part, "staff") + "</div>" + legend(rule) +
      '<div class="paint-input" data-paint-panel="' + part.id + '"><p class="pi-title">' + esc(part.name) + "</p>" +
      '<p class="fld-label" id="judge-label">① 검수자 판정</p>' + choiceButtons("judge4", part.name + " 검수자 판정", row.judge, judgeOpts, "judge", 'data-part="' + part.id + '"') +
      valueBlock +
      '<div class="pi-nav"><button type="button" class="btn" data-act="paint-step" data-step="-1">' + icon("chevLeft") + "이전 부위</button>" +
      '<button type="button" class="btn" data-act="paint-step" data-step="1">다음 부위' + icon("chevRight") + "</button></div>" +
      '<p class="pi-progress" data-paint-progress>판정 ' + judged + " / " + r.panels.length + " 부위 · 측정 " + measured + "부위</p></div>" +
      '<div class="area-block paint-confirm">' + areaConfirm(v, panelArea, r) + "</div></div>";
  }

  function reasonField(row) {
    if (row.value !== null) return "";
    const options = MEASURE_REASONS.concat(row.reason && !MEASURE_REASONS.includes(row.reason) ? [row.reason] : []);
    return '<label class="fld reason-fld"><span>측정 안 함 사유</span><span class="select-wrap"><select class="select" data-reason="' + row.part + '" data-fk="reason-' + row.part + '">' +
      '<option value="">사유 적지 않음</option>' + options.map((t) => '<option value="' + esc(t) + '"' + (row.reason === t ? " selected" : "") + ">" + esc(t) + "</option>").join("") +
      "</select>" + icon("chevDown") + "</span></label>";
  }

  function flagHtml(row, rule) {
    if (row.value === null) return badge("na", "측정 안 함");
    return badge(FLAG_SEV[row.flag], FLAG_LABEL[row.flag]) + "<span>기준 " + rule.paint.limit + "㎛ · 크게 초과 " + rule.paint.high + "㎛ · 점수와 무관</span>";
  }

  function staffPhotos(v) {
    const active = activeReport(v.id);
    const photos = allPhotos(v);
    const shown = active ? currentEdition(active) : null;
    const notInReport = shown ? (v.uploads || []).filter((u) => !shown.snapshot.photos.some((p) => p.id === u.id)).length : 0;
    const linkOptions = (p) => {
      const items = D.items.filter((i) => ["caution", "bad", "sheet", "replace"].includes(S.itemState(v.inspection, i)));
      const cur = p.link ? p.link.type + ":" + p.link.id : "";
      return '<option value="">연결 안 함</option>' +
        (items.length ? '<optgroup label="이상 있는 항목">' + items.map((i) => '<option value="item:' + i.id + '"' + (cur === "item:" + i.id ? " selected" : "") + ">" + esc(i.name) + "</option>").join("") + "</optgroup>" : "") +
        '<optgroup label="외판 부위">' + D.parts.map((x) => '<option value="part:' + x.id + '"' + (cur === "part:" + x.id ? " selected" : "") + ">" + esc(x.name) + "</option>").join("") + "</optgroup>";
    };
    const thumbs = photos.map((p) => {
      const meta = p.kind === "upload"
        ? '<p class="thumb-meta" data-upload-size="' + p.size + '" data-upload-w="' + p.w + '" data-upload-h="' + p.h + '">' + fmtBytes(p.origSize) + " → " + fmtBytes(p.size) + " · " + p.w + "×" + p.h + "</p>" +
          '<label class="fld"><span>연결</span><span class="select-wrap"><select class="select" data-link-photo="' + esc(p.id) + '" data-fk="lp-' + esc(p.id) + '">' + linkOptions(p) + "</select>" + icon("chevDown") + "</span></label>"
        : '<p class="thumb-meta">' + (p.link ? "연결: " + esc(linkLabel(p.link)) : "연결 없음") + "</p>";
      return '<figure class="thumb" data-thumb="' + esc(p.id) + '"><div class="photo-frame">' + photoImg(p, v.label + " " + p.caption, false) + '</div><figcaption class="cap">' + photoCaption(p) + "</figcaption>" + meta + "</figure>";
    }).join("");
    const notice = notInReport
      ? '<div class="notice" data-photo-notice>' + icon("info") + "<span>새로 올린 사진 " + notInReport + "장은 공개 중인 " + shown.n + "판에 아직 실리지 않았습니다. 관리자가 다시 발급하면 같은 주소에 새 판으로 실립니다.</span>" +
        '<a class="btn" href="#/admin/v/' + v.id + '">관리자 화면에서 다시 발급</a></div>'
      : "";
    return '<div class="s-body"><div class="ph-actions">' +
      '<input type="file" id="ph-file" class="vh" accept="image/*" capture="environment" multiple data-file="' + v.id + '">' +
      '<label for="ph-file" class="btn btn-primary btn-block file-label">' + icon("camera") + "카메라로 찍기 · 여러 장 가능</label>" +
      '<div class="switch-row"><p>올리다 끊기면 어떻게 되는지 보려면 켜 보세요.</p><button type="button" class="switch" role="switch" aria-checked="' + state.ui.weak + '" data-act="weak" data-fk="weak"><span class="track" aria-hidden="true"></span>전파 약함 흉내<span class="state">' + (state.ui.weak ? "켜짐" : "꺼짐") + "</span></button></div></div>" +
      '<p class="sec-desc">찍은 사진은 긴 변 1,600픽셀로 줄여서 올립니다. 줄이기 전과 후 용량이 아래에 나옵니다.' + (photoStore.isMemoryOnly() ? " 이 브라우저는 사진을 화면을 닫기 전까지만 보관합니다." : "") + "</p>" +
      '<ul class="queue" id="queue" data-queue="' + v.id + '">' + queueHtml(v.id) + "</ul>" + notice +
      '<h2 class="sub-title">이 차량 사진 <span class="count">' + photos.length + "장</span></h2>" +
      (photos.length ? '<div class="thumbs">' + thumbs + "</div>" : '<p class="empty-note">아직 사진이 없습니다. 위 버튼으로 찍어 올리세요.</p>') + "</div>";
  }

  function linkLabel(link) {
    if (link.type === "part") return (D.parts.find((p) => p.id === link.id) || { name: "" }).name;
    return (D.items.find((i) => i.id === link.id) || { name: "" }).name;
  }

  function queueHtml(vehicleId) {
    return queueOf(vehicleId).map((j) => {
      const map = {
        compress: [icon("loader", "ico-s"), j.resumed ? "새로 고침 전 사진을 다시 줄이는 중" : "줄이는 중", "st-run", ""],
        uploading: [icon("upload", "ico-s"), (j.resumed ? "새로 고침 뒤 이어서 올리는 중 " : j.attempt > 1 ? "다시 올리는 중 " : "올리는 중 ") + j.progress + "%", "st-run", ""],
        failed: [icon("wifiOff", "ico-s"), "전송 실패 · " + j.retryIn + "초 뒤 다시 올립니다", "st-bad", "failed"],
        done: [icon("checkCircle", "ico-s"), "올림 완료" + (j.attempt > 1 ? " · 다시 올려서 성공" : ""), "st-ok", "done"],
        error: [icon("alert", "ico-s"), j.errorKind === "save" ? "이 브라우저에 사진을 저장하지 못했습니다 · 다시 시도하거나 빼 주세요" : "사진으로 읽을 수 없는 파일입니다 · 다시 시도하거나 빼 주세요", "st-bad", "failed"],
        lost: [icon("alert", "ico-s"), "이 브라우저에 사진이 남아 있지 않습니다 · 빼고 다시 찍어 주세요", "st-bad", "failed"],
      }[j.status] || [icon("alert", "ico-s"), "알 수 없는 상태", "st-bad", "failed"];
      return '<li class="q-item ' + map[3] + '" data-job="' + j.id + '" data-status="' + j.status + '" data-attempts="' + j.attempt + '"' + (j.failedOnce ? ' data-failed-once="true"' : "") + (j.resumed ? ' data-resumed="true"' : "") + ">" +
        '<div class="q-top"><span class="q-name">' + esc(j.name) + '</span><span class="q-size" data-orig="' + j.origSize + '" data-size="' + j.size + '">' + fmtBytes(j.origSize) + " → " + (j.size ? fmtBytes(j.size) : "…") + "</span></div>" +
        '<div class="q-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + j.progress + '" aria-label="' + esc(j.name) + ' 올리기"><i style="width:' + j.progress + '%"></i></div>' +
        '<p class="q-status ' + map[2] + '">' + map[0] + map[1] + "</p>" +
        (STUCK.includes(j.status)
          ? '<div class="q-acts">' + (j.status === "error" ? '<button type="button" class="btn btn-s" data-act="retry-photo" data-job-id="' + j.id + '">' + icon("refresh") + "다시 시도</button>" : "") +
            '<button type="button" class="btn btn-s" data-act="drop-photo" data-job-id="' + j.id + '">' + icon("x") + "이 사진 빼기</button></div>"
          : "") + "</li>";
    }).join("");
  }

  function refreshQueue() {
    const el = document.getElementById("queue");
    if (el) el.innerHTML = queueHtml(el.dataset.queue);
  }

  function jobChanged(vehicleId, statusChanged) {
    const route = parseRoute();
    if (statusChanged && route.name === "adminVehicle" && route.id === vehicleId) {
      render();
      return;
    }
    refreshQueue();
    if (statusChanged && route.name === "staffVehicle" && route.id === vehicleId) {
      const v = vehicleById(vehicleId);
      const dock = $app.querySelector("[data-dock]");
      if (dock) dock.outerHTML = dockHtml(v, liveScore(v));
    }
  }

  function updateJob(id, patch, save) {
    const before = jobById(id);
    if (!before) return;
    state = Object.assign({}, state, { queue: state.queue.map((j) => (j.id === id ? Object.assign({}, j, patch) : j)) });
    if (save) persist();
    jobChanged(before.vehicleId, patch.status !== undefined && patch.status !== before.status);
  }

  function loadViaImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("이미지를 읽지 못했습니다")); };
      img.src = url;
    });
  }

  async function loadBitmap(file) {
    if (typeof window.createImageBitmap !== "function") return loadViaImage(file);
    try {
      return await window.createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      return loadViaImage(file);
    }
  }

  async function compressImage(file) {
    const source = await loadBitmap(file);
    const sw = source.width || source.naturalWidth;
    const sh = source.height || source.naturalHeight;
    const scale = Math.min(1, 1600 / Math.max(sw, sh));
    const w = Math.max(1, Math.round(sw * scale));
    const h = Math.max(1, Math.round(sh * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d").drawImage(source, 0, 0, w, h);
    if (typeof source.close === "function") source.close();
    const blob = await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("압축하지 못했습니다"))), "image/jpeg", 0.8));
    return { blob, w, h };
  }

  async function enqueue(vehicleId, file) {
    uploadSeq += 1;
    const now = Date.now();
    const job = {
      id: "u" + now.toString(36) + uploadSeq + tabId.slice(0, 4),
      vehicleId,
      name: file.name || "사진 " + uploadSeq + ".jpg",
      origSize: file.size,
      size: 0, w: 0, h: 0,
      status: "compress", progress: 0, attempt: 1, retryIn: 0, failAt: null, failedOnce: false, resumed: false,
      ordinal: uploadSeq,
      owner: tabId,
      by: state.session ? state.session.staffId : null,
      touchedAt: now,
    };
    state = Object.assign({}, state, { queue: (state.queue || []).concat(job) });
    persist();
    jobChanged(vehicleId, true);
    compressing.add(job.id);
    await photoStore.put(job.id + ":orig", file);
    compressJob(job.id, file);
  }

  function compressJob(id, source) {
    compressing.add(id);
    compressImage(source)
      .then(async (out) => {
        const saved = await photoStore.put(id, out.blob);
        if (saved === "failed") {
          photoStore.forget(id);
          compressing.delete(id);
          updateJob(id, { status: "error", errorKind: "save", touchedAt: Date.now() }, true);
          return;
        }
        await photoStore.del(id + ":orig");
        compressing.delete(id);
        const job = jobById(id);
        if (!job) return;
        const failAt = state.ui.weak && job.ordinal % 2 === 1 && !job.resumed ? 55 : null;
        updateJob(id, { size: out.blob.size, w: out.w, h: out.h, status: "uploading", failAt, touchedAt: Date.now() }, true);
        drive(id);
      })
      .catch(() => {
        compressing.delete(id);
        updateJob(id, { status: "error", errorKind: "read", touchedAt: Date.now() }, true);
      });
  }

  function drive(id) {
    if (running.has(id)) return;
    running.add(id);
    const step = () => {
      const job = jobById(id);
      if (!job || job.owner !== tabId || (job.status !== "uploading" && job.status !== "failed")) {
        running.delete(id);
        return;
      }
      const now = Date.now();
      if (job.status === "failed") {
        if (job.retryIn > 1) {
          updateJob(id, { retryIn: job.retryIn - 1, touchedAt: now }, true);
          window.setTimeout(step, 1000);
          return;
        }
        updateJob(id, { status: "uploading", progress: 0, attempt: job.attempt + 1, failAt: null, touchedAt: now }, true);
        window.setTimeout(step, 140);
        return;
      }
      const next = Math.min(100, job.progress + 10 + Math.floor(Math.random() * 6));
      if (job.failAt !== null && next >= job.failAt) {
        updateJob(id, { status: "failed", progress: job.failAt, retryIn: 3, failedOnce: true, touchedAt: now }, true);
        window.setTimeout(step, 1000);
        return;
      }
      if (next >= 100) {
        running.delete(id);
        finishUpload(id);
        return;
      }
      const save = now - lastTouch > 1000;
      if (save) lastTouch = now;
      updateJob(id, { progress: next, touchedAt: now }, save);
      window.setTimeout(step, 140);
    };
    const first = jobById(id);
    window.setTimeout(step, first && first.status === "failed" ? 1000 : 140);
  }

  async function photoSize(blob) {
    const source = await loadBitmap(blob);
    const size = { w: source.width || source.naturalWidth, h: source.height || source.naturalHeight };
    if (typeof source.close === "function") source.close();
    return size;
  }

  async function resumeJobs() {
    const now = Date.now();
    const jobs = (state.queue || []).filter((j) => PENDING.includes(j.status) && !running.has(j.id) && !compressing.has(j.id) &&
      (j.owner === tabId || now - (j.touchedAt || 0) > STALE_MS));
    let resumed = 0;
    for (const job of jobs) {
      compressing.add(job.id);
      const compressed = await photoStore.get(job.id);
      const original = compressed ? null : await photoStore.get(job.id + ":orig");
      const size = compressed && !(job.w && job.h) ? await photoSize(compressed).catch(() => null) : null;
      compressing.delete(job.id);
      const current = jobById(job.id);
      if (!current || !PENDING.includes(current.status)) continue;
      if (compressed) {
        await photoStore.del(job.id + ":orig");
        const patch = { owner: tabId, resumed: true, touchedAt: Date.now(), size: compressed.size };
        if (size) Object.assign(patch, size);
        if (current.status === "compress") Object.assign(patch, { status: "uploading", progress: 0, failAt: null });
        if (current.status === "failed") patch.retryIn = 3;
        updateJob(job.id, patch, true);
        drive(job.id);
        resumed++;
      } else if (original) {
        updateJob(job.id, { owner: tabId, resumed: true, status: "compress", progress: 0, touchedAt: Date.now() }, true);
        compressJob(job.id, original);
        resumed++;
      } else {
        updateJob(job.id, { owner: tabId, status: "lost" }, true);
      }
    }
    return resumed;
  }

  async function retryPhoto(id) {
    const job = jobById(id);
    if (!job || !STUCK.includes(job.status)) return;
    const original = await photoStore.get(id + ":orig");
    if (!original) {
      updateJob(id, { status: "lost", owner: tabId }, true);
      return;
    }
    updateJob(id, { status: "compress", errorKind: null, progress: 0, owner: tabId, resumed: false, touchedAt: Date.now() }, true);
    compressJob(id, original);
  }

  async function dropPhoto(id) {
    const job = jobById(id);
    if (!job || !STUCK.includes(job.status)) return;
    state = Object.assign({}, state, { queue: state.queue.filter((j) => j.id !== id) });
    persist();
    await photoStore.del(id);
    await photoStore.del(id + ":orig");
    jobChanged(job.vehicleId, true);
    toast("올리지 못한 사진을 목록에서 뺐습니다.");
  }

  function finishUpload(id) {
    const job = jobById(id);
    if (!job) return;
    const v = vehicleById(job.vehicleId);
    const exists = (v.uploads || []).some((u) => u.id === id);
    const now = Date.now();
    let next = state;
    if (!exists) {
      const upload = { id, name: job.name, origSize: job.origSize, size: job.size, w: job.w, h: job.h, at: now, link: null, caption: "검수 사진 " + ((v.uploads || []).length + 1) };
      next = withVehicle(state, job.vehicleId, (veh) => Object.assign({}, veh, {
        uploads: (veh.uploads || []).concat(upload),
        log: (veh.log || []).concat({ type: "photo", at: now, by: job.by, count: 1 }),
      }));
    }
    state = Object.assign({}, next, { queue: next.queue.map((j) => (j.id === id ? Object.assign({}, j, { status: "done", progress: 100, touchedAt: now }) : j)) });
    persist();
    const route = parseRoute();
    const here = (route.name === "staffVehicle" && route.id === job.vehicleId && route.tab === "photos") || (route.name === "adminVehicle" && route.id === job.vehicleId);
    if (here) render();
    else jobChanged(job.vehicleId, true);
  }

  function setItemState(vehicleId, itemId, value) {
    setState(withVehicle(state, vehicleId, (v) => withInspection(v, (insp) => {
      const items = Object.assign({}, insp.items);
      const prev = items[itemId] || {};
      items[itemId] = prev.memo ? { state: value, memo: prev.memo } : { state: value };
      return Object.assign({}, insp, { items });
    })));
  }

  function setPanel(vehicleId, partId, patch) {
    return withVehicle(state, vehicleId, (v) => withInspection(v, (insp) => {
      const panels = Object.assign({}, insp.panels);
      panels[partId] = Object.assign({}, panels[partId], patch);
      return Object.assign({}, insp, { panels });
    }));
  }

  function confirmArea(vehicleId, areaId) {
    setState(withVehicle(state, vehicleId, (v) => withInspection(v, (insp) => Object.assign({}, insp, {
      confirmed: Object.assign({}, insp.confirmed, { [areaId]: true }),
    }))));
  }

  function refreshPaint(vehicleId) {
    const v = vehicleById(vehicleId);
    const r = liveScore(v);
    const rule = latestRule();
    const wrap = $app.querySelector('[data-map="staff"]');
    if (wrap) wrap.innerHTML = carMap(r.panels, paintSel.staff, "staff");
    const row = r.panels.find((p) => p.part === paintSel.staff);
    const flag = $app.querySelector("[data-paint-flag]");
    if (flag && row) {
      flag.dataset.paintFlag = row.flag;
      flag.innerHTML = flagHtml(row, rule);
    }
    const reasonWrap = $app.querySelector("[data-reason-wrap]");
    if (reasonWrap && row) {
      const html = reasonField(row);
      if (reasonWrap.dataset.shown !== String(Boolean(html))) {
        reasonWrap.innerHTML = html;
        reasonWrap.dataset.shown = String(Boolean(html));
      }
    }
    const progress = $app.querySelector("[data-paint-progress]");
    if (progress) progress.textContent = "판정 " + r.panels.filter((p) => p.judge !== "unset").length + " / " + r.panels.length + " 부위 · 측정 " + r.panels.filter((p) => p.value !== null).length + "부위";
    const meta = tabMeta(v, r);
    const tabMetaEl = $app.querySelector('[data-tab="paint"] [data-tab-meta]');
    if (tabMetaEl) tabMetaEl.textContent = meta.paint;
    const dock = $app.querySelector("[data-dock]");
    if (dock) dock.outerHTML = dockHtml(v, r);
  }

  function toast(message) {
    $toast.innerHTML = "";
    const el = document.createElement("p");
    el.className = "toast";
    el.textContent = message;
    $toast.appendChild(el);
    window.clearTimeout(toast.timer);
    toast.timer = window.setTimeout(() => { $toast.innerHTML = ""; }, 3600);
  }

  function confirmDialog(opts) {
    return new Promise((resolve) => {
      $confirm.innerHTML = '<div class="cf-body"><h2 id="confirm-title">' + esc(opts.title) + "</h2>" + (opts.bodyHtml || "<p>" + esc(opts.body) + "</p>") + "</div>" +
        '<div class="cf-actions"><button type="button" class="btn" data-cf="no">취소</button><button type="button" class="btn ' + (opts.danger ? "btn-danger" : "btn-primary") + '" data-cf="yes">' + esc(opts.ok) + "</button></div>";
      const done = (answer) => {
        $confirm.removeEventListener("click", onClick);
        $confirm.removeEventListener("cancel", onCancel);
        if ($confirm.open) $confirm.close();
        resolve(answer);
      };
      const onClick = (e) => {
        const btn = e.target.closest("[data-cf]");
        if (btn) done(btn.dataset.cf === "yes");
        else if (e.target === $confirm) done(false);
      };
      const onCancel = (e) => { e.preventDefault(); done(false); };
      $confirm.addEventListener("click", onClick);
      $confirm.addEventListener("cancel", onCancel);
      $confirm.showModal();
      const first = $confirm.querySelector('[data-cf="yes"]');
      if (first) first.focus();
    });
  }

  function currentSnapshotPhotos() {
    const route = parseRoute();
    const report = route.name === "report" || route.name === "preview" ? reportBySlug(route.slug) : null;
    if (!report) return [];
    const ed = route.name === "preview" ? editionOf(report, route.n) : currentEdition(report);
    return ed ? ed.snapshot.photos : [];
  }

  function currentSnapshot() {
    const route = parseRoute();
    const report = route.name === "report" || route.name === "preview" ? reportBySlug(route.slug) : null;
    if (!report) return null;
    const ed = route.name === "preview" ? editionOf(report, route.n) : currentEdition(report);
    return ed ? ed.snapshot : null;
  }

  function closeLightbox() {
    lb = null;
    if ($lightbox.open) $lightbox.close();
    $lightbox.innerHTML = "";
  }

  function openLightbox(photos, index) {
    lb = { photos, index };
    drawLightbox();
    if (!$lightbox.open) $lightbox.showModal();
  }

  function drawLightbox() {
    const p = lb.photos[lb.index];
    $lightbox.innerHTML = '<div class="lb-top"><p>' + photoCaption(p) + ' <span class="muted">' + (lb.index + 1) + " / " + lb.photos.length + "</span></p>" +
      '<button type="button" class="icon-btn" data-act="lb-close" aria-label="닫기">' + icon("x") + "</button></div>" +
      '<div class="lb-img"><div class="photo-frame">' + photoImg(p, p.caption, true) + "</div></div>" +
      '<div class="lb-nav"><button type="button" class="btn" data-act="lb-move" data-step="-1">' + icon("chevLeft") + "이전 사진</button>" +
      '<button type="button" class="btn" data-act="lb-move" data-step="1">다음 사진' + icon("chevRight") + "</button></div>";
    hydrateBlobs($lightbox);
  }

  async function copyText(text, input) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      if (!input) return false;
      input.select();
      try {
        return document.execCommand("copy");
      } catch {
        return false;
      }
    }
  }

  function photoBlockText(vehicleId) {
    const run = runningOf(vehicleId);
    const stuck = stuckOf(vehicleId);
    const parts = [];
    if (run) parts.push(pendingText(run) + ". 다 올라간 뒤 발급할 수 있습니다.");
    if (stuck) parts.push(stuckText(stuck) + ". 직원이 다시 시도하거나 '이 사진 빼기'를 눌러야 발급할 수 있습니다.");
    return parts.join(" ");
  }

  function issueBlock(vehicleId) {
    const ready = readinessOf(vehicleById(vehicleId));
    if (!ready.ready) return "확인 안 된 영역이 있어 발급할 수 없습니다: " + ready.missingNames.join(", ");
    const pending = pendingOf(vehicleId).length;
    if (pending) return photoBlockText(vehicleId);
    return "";
  }

  function issueReport(vehicleId) {
    const blocked = issueBlock(vehicleId);
    if (blocked) {
      toast(blocked);
      render();
      return;
    }
    const v = vehicleById(vehicleId);
    const now = Date.now();
    const rule = latestRule();
    const active = activeReport(vehicleId);
    let next;
    let n;
    if (active) {
      n = currentEdition(active).n + 1;
      const snap = makeSnapshot(v, rule, active.slug, n, now, active.editions[0].issuedAt);
      next = withReport(state, active.slug, (r) => pushEvent(Object.assign({}, r, { editions: r.editions.concat({ n, issuedAt: now, snapshot: snap }) }), { type: "update", at: now, edition: n }));
      next = Object.assign({}, next, { lastSlug: active.slug });
    } else {
      n = 1;
      const slug = makeSlug();
      const report = { slug, vehicleId, createdAt: now, revokedAt: null, editions: [{ n: 1, issuedAt: now, snapshot: makeSnapshot(v, rule, slug, 1, now, now) }], events: [{ type: "issue", at: now, edition: 1 }] };
      next = Object.assign({}, state, { reports: state.reports.concat(report), lastSlug: slug });
    }
    next = withVehicle(next, vehicleId, (x) => Object.assign({}, x, { completed: true }));
    setState(next);
    toast(active ? "같은 주소에 " + n + "판을 공개했습니다." : "리포트 1판을 발급했습니다. 이 차량 전용 주소가 만들어졌습니다.");
  }

  async function issueFlow(vehicleId) {
    const v = vehicleById(vehicleId);
    const blocked = issueBlock(vehicleId);
    if (blocked) {
      toast(blocked);
      return;
    }
    const r = liveScore(v);
    const rule = latestRule();
    const active = activeReport(vehicleId);
    const n = active ? currentEdition(active).n + 1 : 1;
    const names = r.skipped.map((id) => (D.items.find((i) => i.id === id) || { name: id }).name);
    const body = '<dl class="cf-dl"><dt>공개할 판</dt><dd>' + n + "판" + (active ? " (같은 주소)" : " (새 주소)") + "</dd>" +
      "<dt>점수</dt><dd>" + r.total + "점 " + r.grade + "등급 · 기준 v" + rule.version + "</dd>" +
      '<dt>점검 못 한 항목</dt><dd data-cf-skip="' + names.length + '">' + names.length + "개</dd></dl>" +
      (names.length
        ? "<p>" + esc(names.join(", ")) + "은 고객 리포트에 '점검 못 함'으로 그대로 표시되고, 종합 점수 옆에 개수가 붙습니다.</p>"
        : "<p>점검 못 한 항목이 없습니다.</p>") +
      "<p>위 내용을 확인했으면 발급하세요.</p>";
    const ok = await confirmDialog({ title: active ? "다시 발급할까요?" : "리포트를 발급할까요?", bodyHtml: body, ok: active ? "확인하고 다시 발급" : "확인하고 발급" });
    if (ok) issueReport(vehicleId);
  }

  function reportSignature(slug) {
    const r = reportBySlug(slug);
    if (!r) return "none";
    return r.revokedAt ? "revoked" : "e" + currentEdition(r).n;
  }

  function syncFromStorage() {
    if (storageBlocked) return;
    const stored = readStored();
    if (!stored.state || stored.raw === lastSaved) return;
    lastSaved = stored.raw;
    const route = parseRoute();
    const before = route.name === "report" ? reportSignature(route.slug) : null;
    state = stored.state;
    resumeJobs();
    if (route.name === "report") {
      const after = reportSignature(route.slug);
      if (after !== before) {
        closeLightbox();
        render();
      }
      return;
    }
    const typing = document.activeElement && document.activeElement.matches && document.activeElement.matches("input, textarea, select");
    if (!typing) render();
  }

  const actions = {
    reset: async () => {
      const ok = await confirmDialog({ title: "처음 상태로 되돌릴까요?", body: "시연 중에 바꾼 검수 내용, 발급, 기준표, 올린 사진이 모두 지워집니다.", ok: "되돌리기", danger: true });
      if (!ok) return;
      clearStored();
      await photoStore.clear();
      uploadSeq = 0;
      running.clear();
      state = buildInitial(Date.now());
      persist();
      currentKey = null;
      const target = "#/r/" + state.lastSlug;
      if (location.hash === target) render();
      else location.hash = target;
      toast("처음 상태로 되돌렸습니다.");
    },
    call: () => toast("시연에서는 전화를 걸지 않습니다. 실제 리포트에서는 담당 지점 번호로 연결됩니다."),
    "demo-only": () => toast("시연에서는 바꾸지 않습니다. 실제 시스템에서는 여기서 지점과 직원을 추가하고, 비활성으로 바꾼 직원은 로그인할 수 없습니다."),
    part: (el) => {
      if (el.dataset.mode === "staff") {
        paintSel.staff = el.dataset.part;
        render();
        const input = document.getElementById("paint-input");
        if (input) input.focus({ preventScroll: true });
        return;
      }
      paintSel.customer = el.dataset.part;
      const snap = currentSnapshot();
      if (!snap) return;
      const row = snap.result.panels.find((p) => p.part === paintSel.customer);
      $app.querySelectorAll('[data-map="customer"] .part').forEach((g) => g.setAttribute("aria-pressed", String(g.dataset.part === paintSel.customer)));
      const wrap = $app.querySelector("[data-panel-wrap]");
      if (wrap && row) {
        wrap.innerHTML = partPanel(snap, row);
        hydrateBlobs(wrap);
      }
    },
    "goto-photo": (el) => {
      const target = $app.querySelector('.g-item[data-photo-id="' + el.dataset.photo + '"]');
      if (!target) return;
      target.scrollIntoView({ block: "center", behavior: motionQuery.matches ? "auto" : "smooth" });
      target.focus({ preventScroll: true });
      target.classList.add("flash");
      window.setTimeout(() => target.classList.remove("flash"), 1800);
    },
    "open-photo": (el) => openLightbox(currentSnapshotPhotos(), Number(el.dataset.index)),
    "lb-close": () => $lightbox.close(),
    "retry-photo": (el) => {
      retryPhoto(el.dataset.jobId);
    },
    "drop-photo": (el) => {
      dropPhoto(el.dataset.jobId);
    },
    "dismiss-note": (el) => {
      const id = el.dataset.note;
      dismissed.add(id);
      notes.splice(notes.indexOf(id), 1);
      $band.innerHTML = renderBand(parseRoute());
    },
    "lb-move": (el) => {
      if (!lb || !$lightbox.open) return;
      lb = Object.assign({}, lb, { index: (lb.index + Number(el.dataset.step) + lb.photos.length) % lb.photos.length });
      drawLightbox();
    },
    "login-branch": (el) => setState(Object.assign({}, state, { ui: Object.assign({}, state.ui, { loginBranch: el.dataset.branch }) })),
    login: (el) => {
      setState(Object.assign({}, state, { session: { staffId: el.dataset.staff } }), { render: false });
      if (location.hash === "#/staff") render();
      else location.hash = "#/staff";
    },
    logout: () => setState(Object.assign({}, state, { session: null })),
    "set-state": (el) => setItemState(parseRoute().id, el.dataset.item, el.dataset.value),
    "confirm-area": (el) => confirmArea(parseRoute().id, el.dataset.area),
    judge: (el) => setState(setPanel(parseRoute().id, el.dataset.part, { judge: el.dataset.value })),
    "no-measure": (el) => {
      state = setPanel(parseRoute().id, el.dataset.part, { value: null });
      persist();
      const input = document.getElementById("paint-input");
      if (input) input.value = "";
      refreshPaint(parseRoute().id);
    },
    "paint-step": (el) => {
      const order = D.measureOrder;
      const idx = order.indexOf(paintSel.staff);
      const step = Number(el.dataset.step);
      paintSel.staff = order[idx === -1 ? 0 : (idx + step + order.length) % order.length];
      render();
    },
    weak: () => setState(Object.assign({}, state, { ui: Object.assign({}, state.ui, { weak: !state.ui.weak }) })),
    submit: (el) => {
      const id = el.dataset.vehicle;
      const v = vehicleById(id);
      const ready = readinessOf(v);
      if (!ready.ready) {
        toast("확인 안 된 영역이 남아 있습니다: " + ready.missingNames.join(", "));
        return;
      }
      const pending = pendingOf(id).length;
      if (pending) {
        toast(stuckOf(id) ? stuckText(stuckOf(id)) + ". 다시 시도하거나 '이 사진 빼기'를 눌러 주세요." : pendingText(pending) + ". 다 올라간 뒤 제출해 주세요.");
        return;
      }
      const by = state.session ? state.session.staffId : null;
      setState(withVehicle(state, id, (x) => Object.assign({}, x, { completed: true, log: (x.log || []).concat({ type: "submit", at: Date.now(), by }) })));
      const stale = staleInfo(vehicleById(id));
      toast(stale && stale.contentChanged ? "제출했습니다. 공개된 판과 내용이 달라 관리자 화면에 '발급 뒤 수정됨'으로 표시됩니다." : "제출했습니다.");
    },
    "branch-filter": (el) => setState(Object.assign({}, state, { ui: Object.assign({}, state.ui, { branch: el.dataset.branch }) })),
    issue: (el) => issueFlow(el.dataset.vehicle),
    revoke: async (el) => {
      const id = el.dataset.vehicle;
      const active = activeReport(id);
      if (!active) return;
      const ok = await confirmDialog({ title: "주소를 회수할까요?", body: REVOKE_NOTE, ok: "회수", danger: true });
      if (!ok) return;
      const at = Date.now();
      setState(withReport(state, active.slug, (r) => pushEvent(Object.assign({}, r, { revokedAt: at }), { type: "revoke", at, edition: currentEdition(r).n })));
      toast("주소를 회수했습니다.");
    },
    copy: async () => {
      const input = $app.querySelector("[data-report-url]");
      if (!input) return;
      const ok = await copyText(input.value, input);
      toast(ok ? "주소를 복사했습니다." : "복사가 막혀 있습니다. 주소 칸을 길게 눌러 복사해 주세요.");
    },
    send: (el) => {
      const active = activeReport(el.dataset.vehicle);
      if (!active) return;
      const n = currentEdition(active).n;
      setState(withReport(state, active.slug, (r) => pushEvent(r, { type: "send", at: Date.now(), edition: n, phone: D.demoPhone, demo: true })));
      toast("시연에서는 실제로 보내지 않습니다. 발송 기록과 " + n + "판 번호만 남겼습니다.");
    },
    step: (el) => {
      const path = el.dataset.path;
      const cur = Number(getPath(ruleDraft, path));
      const nextVal = Math.max(0, (Number.isFinite(cur) ? cur : 0) + Number(el.dataset.step));
      ruleDraft = setPath(ruleDraft, path, nextVal);
      const input = $app.querySelector('[data-rule="' + path + '"]');
      if (input) input.value = String(nextVal);
      refreshRuleDerived();
    },
    "cap-toggle": () => {
      ruleDraft = setPath(ruleDraft, "cap.enabled", !ruleDraft.cap.enabled);
      render();
    },
    "rule-save": () => {
      const check = S.validateRule(ruleDraft);
      if (!check.ok) {
        toast(check.errors[0].message);
        return;
      }
      const saved = S.nextRuleVersion(latestRule(), ruleDraft, Date.now());
      state = Object.assign({}, state, { rules: state.rules.concat(S.clone(saved)) });
      persist();
      ruleDraft = S.clone(latestRule());
      render();
      toast("점수 기준 v" + saved.version + "를 저장했습니다. 이후 발급부터 v" + saved.version + "로 계산합니다. 이미 발급한 리포트는 다시 발급하기 전까지 그대로입니다.");
    },
  };

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el || el.disabled) return;
    const fn = actions[el.dataset.act];
    if (!fn) return;
    e.preventDefault();
    fn(el, e);
  });

  document.addEventListener("keydown", (e) => {
    const el = e.target.closest && e.target.closest('g[data-act="part"]');
    if (!el) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      actions.part(el);
    }
  });

  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.matches("[data-rule]")) {
      const digits = t.value.replace(/\D/g, "").slice(0, 4);
      if (digits !== t.value) t.value = digits;
      ruleDraft = setPath(ruleDraft, t.dataset.rule, digits === "" ? NaN : Number(digits));
      refreshRuleDerived();
      return;
    }
    if (t.matches("[data-paint-input]")) {
      const id = parseRoute().id;
      const digits = t.value.replace(/\D/g, "").slice(0, 4);
      if (digits !== t.value) t.value = digits;
      state = setPanel(id, t.dataset.paintInput, { value: digits === "" ? null : Number(digits) });
      persist();
      refreshPaint(id);
      return;
    }
    if (t.matches("[data-memo]")) {
      const id = parseRoute().id;
      const itemId = t.dataset.memo;
      state = withVehicle(state, id, (v) => Object.assign({}, v, {
        inspection: Object.assign({}, v.inspection, { items: Object.assign({}, v.inspection.items, { [itemId]: Object.assign({}, v.inspection.items[itemId], { memo: t.value }) }) }),
      }));
      persist();
    }
  });

  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.matches("[data-file]")) {
      Array.from(t.files || []).forEach((f) => enqueue(t.dataset.file, f));
      t.value = "";
      return;
    }
    if (t.matches("[data-reason]")) {
      state = setPanel(parseRoute().id, t.dataset.reason, { reason: t.value });
      persist();
      return;
    }
    if (t.matches("[data-link-item]")) {
      const itemId = t.dataset.linkItem;
      setState(withVehicle(state, parseRoute().id, (v) => relink(v, t.value, { type: "item", id: itemId }, itemId)));
      return;
    }
    if (t.matches("[data-link-photo]")) {
      const [type, id] = t.value ? t.value.split(":") : [null, null];
      setState(withVehicle(state, parseRoute().id, (v) => Object.assign({}, v, {
        uploads: (v.uploads || []).map((u) => (u.id === t.dataset.linkPhoto ? Object.assign({}, u, { link: type ? { type, id } : null, caption: type ? linkLabel({ type, id }) : u.caption }) : u)),
      })));
    }
  });

  function relink(v, photoId, link, itemId) {
    const unlink = (p) => (p.link && p.link.type === "item" && p.link.id === itemId ? Object.assign({}, p, { link: null }) : p);
    const apply = (p) => (p.id === photoId ? Object.assign({}, p, { link }) : unlink(p));
    return Object.assign({}, v, { photos: (v.photos || []).map(apply), uploads: (v.uploads || []).map(apply) });
  }

  $lightbox.addEventListener("click", (e) => {
    if (e.target === $lightbox) $lightbox.close();
  });
  $lightbox.addEventListener("close", () => {
    lb = null;
    $lightbox.innerHTML = "";
  });
  $lightbox.addEventListener("keydown", (e) => {
    if (!lb || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
    lb = Object.assign({}, lb, { index: (lb.index + (e.key === "ArrowRight" ? 1 : -1) + lb.photos.length) % lb.photos.length });
    drawLightbox();
  });

  document.querySelector(".skip").addEventListener("click", (e) => {
    e.preventDefault();
    $app.focus({ preventScroll: true });
    $app.scrollIntoView({ block: "start" });
  });
  window.addEventListener("hashchange", render);
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) syncFromStorage();
  });
  window.setInterval(syncFromStorage, SYNC_MS);
  desktopQuery.addEventListener("change", render);
  render();
  const fontLink = document.createElement("link");
  fontLink.rel = "stylesheet";
  fontLink.href = FONT_CSS;
  document.head.appendChild(fontLink);
  resumeJobs().then((n) => {
    if (n) toast("새로 고치기 전에 올리던 사진 " + n + "장을 이어서 올립니다.");
  });
})();
