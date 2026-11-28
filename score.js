(function (root) {
  "use strict";

  const GRADE_ORDER = ["A", "B", "C", "D"];
  const FRAME_HITS = ["sheet", "replace"];
  const ITEM_STATES = {
    state: ["ok", "caution", "bad", "na", "skip"],
    frame: ["ok", "sheet", "replace", "na", "skip"],
  };
  const PANEL_JUDGES = ["ok", "paint", "sheet", "replace"];

  function clone(value) {
    return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  }

  function deepFreeze(value) {
    if (value && typeof value === "object" && !Object.isFrozen(value)) {
      Object.values(value).forEach(deepFreeze);
      Object.freeze(value);
    }
    return value;
  }

  function stableStringify(value) {
    if (value === null || typeof value !== "object") return JSON.stringify(value);
    if (Array.isArray(value)) return "[" + value.map(stableStringify).join(",") + "]";
    const keys = Object.keys(value).filter((k) => value[k] !== undefined).sort();
    return "{" + keys.map((k) => JSON.stringify(k) + ":" + stableStringify(value[k])).join(",") + "}";
  }

  function weightSum(rule) {
    return Object.values(rule.weights).reduce((sum, w) => sum + Number(w), 0);
  }

  function isConfirmed(inspection, areaId) {
    return Boolean(inspection && inspection.confirmed && inspection.confirmed[areaId]);
  }

  function itemState(inspection, item) {
    const entry = inspection && inspection.items ? inspection.items[item.id] : null;
    if (entry && entry.state) return entry.state;
    return isConfirmed(inspection, item.area) ? "ok" : "unset";
  }

  function panelEntry(inspection, part, paintArea) {
    const entry = inspection && inspection.panels ? inspection.panels[part.id] : null;
    const judge = entry && entry.judge ? entry.judge : isConfirmed(inspection, paintArea) ? "ok" : "unset";
    const raw = entry ? entry.value : null;
    const value = raw === null || raw === undefined || raw === "" || !Number.isFinite(Number(raw)) ? null : Number(raw);
    const reason = value === null && entry && entry.reason ? entry.reason : "";
    return { judge, value, memo: entry && entry.memo ? entry.memo : "", reason };
  }

  function paintFlag(value, rule) {
    if (value === null || value === undefined) return "none";
    if (value > rule.paint.high) return "high";
    if (value > rule.paint.limit) return "over";
    return "within";
  }

  function itemPoints(item, state, rule) {
    if (item.kind === "frame") {
      if (state === "sheet") return rule.deduct.sheet;
      if (state === "replace") return rule.deduct.replace;
      return 0;
    }
    if (state === "caution") return rule.deduct.caution;
    if (state === "bad") return rule.deduct.bad;
    return 0;
  }

  function panelPoints(judge, rule) {
    if (judge === "paint") return rule.deduct.panelPaint;
    if (judge === "sheet") return rule.deduct.panelSheet;
    if (judge === "replace") return rule.deduct.panelReplace;
    return 0;
  }

  function gradeFor(total, rule) {
    if (total >= rule.grades.A) return "A";
    if (total >= rule.grades.B) return "B";
    if (total >= rule.grades.C) return "C";
    return "D";
  }

  function capGrade(grade, ceiling) {
    return GRADE_ORDER.indexOf(grade) < GRADE_ORDER.indexOf(ceiling) ? ceiling : grade;
  }

  function computeScore(inspection, rule, catalog) {
    const areaIndex = new Map(catalog.areas.map((a, i) => [a.id, i]));
    const states = catalog.items.map((item) => ({ item, state: itemState(inspection, item) }));

    const itemDeductions = states
      .map(({ item, state }) => ({ key: "item:" + item.id, kind: "item", area: item.area, ref: item.id, label: item.name, state, points: itemPoints(item, state, rule), value: null, flag: null }))
      .filter((d) => d.points > 0);

    const panels = catalog.parts.map((part) => {
      const e = panelEntry(inspection, part, catalog.paintArea);
      return { part: part.id, name: part.name, judge: e.judge, value: e.value, flag: paintFlag(e.value, rule), memo: e.memo, reason: e.reason, points: panelPoints(e.judge, rule) };
    });

    const panelDeductions = panels
      .filter((p) => p.points > 0)
      .map((p) => ({ key: "panel:" + p.part, kind: "panel", area: catalog.paintArea, ref: p.part, label: p.name, state: p.judge, points: p.points, value: p.value, flag: p.flag }));

    const deductions = itemDeductions
      .concat(panelDeductions)
      .sort((a, b) => areaIndex.get(a.area) - areaIndex.get(b.area));

    const areas = catalog.areas.map((area) => {
      const weight = Number(rule.weights[area.id]) || 0;
      const deducted = deductions.filter((d) => d.area === area.id).reduce((sum, d) => sum + d.points, 0);
      return { id: area.id, name: area.name, weight, deducted, score: Math.max(0, weight - deducted), confirmed: isConfirmed(inspection, area.id) };
    });

    const total = areas.reduce((sum, a) => sum + a.score, 0);
    const rawGrade = gradeFor(total, rule);
    const frameHit = states.some(({ item, state }) => item.kind === "frame" && FRAME_HITS.includes(state));
    const grade = rule.cap.enabled && frameHit ? capGrade(rawGrade, rule.cap.grade) : rawGrade;
    const pick = (s) => states.filter((x) => x.state === s).map((x) => x.item.id);

    return deepFreeze({
      ruleVersion: rule.version,
      total,
      rawGrade,
      grade,
      capped: grade !== rawGrade,
      frameHit,
      areas,
      deductions,
      deductedTotal: deductions.reduce((sum, d) => sum + d.points, 0),
      panels,
      skipped: pick("skip"),
      notApplicable: pick("na"),
      unset: pick("unset"),
    });
  }

  function readiness(inspection, catalog) {
    const missing = catalog.areas.filter((a) => !isConfirmed(inspection, a.id));
    return { ready: missing.length === 0, missingAreas: missing.map((a) => a.id), missingNames: missing.map((a) => a.name) };
  }

  function normalizeInspection(inspection, catalog) {
    const items = {};
    catalog.items.forEach((item) => {
      const state = itemState(inspection, item);
      const entry = inspection && inspection.items ? inspection.items[item.id] : null;
      items[item.id] = state !== "ok" && entry && entry.memo ? { state, memo: entry.memo } : { state };
    });
    const panels = {};
    catalog.parts.forEach((part) => {
      const e = panelEntry(inspection, part, catalog.paintArea);
      const entry = { judge: e.judge, value: e.value };
      if (e.judge !== "ok" && e.memo) entry.memo = e.memo;
      if (e.reason) entry.reason = e.reason;
      panels[part.id] = entry;
    });
    const confirmed = {};
    catalog.areas.forEach((a) => { confirmed[a.id] = isConfirmed(inspection, a.id); });
    return { confirmed, items, panels };
  }

  function isWholeNumber(v, min, max) {
    return Number.isInteger(v) && v >= min && v <= max;
  }

  function validateRule(rule) {
    const errors = [];
    const sum = weightSum(rule);
    const weightsOk = Object.values(rule.weights).every((w) => isWholeNumber(w, 0, 100));
    if (!weightsOk) errors.push({ field: "weights", message: "가중치는 0부터 100 사이의 정수로 넣어 주세요." });
    if (sum !== 100) errors.push({ field: "weights", message: "영역 가중치 합이 100이어야 저장할 수 있습니다. 지금 합계는 " + (Number.isFinite(sum) ? sum : "계산 불가") + "입니다." });
    if (!Object.values(rule.deduct).every((d) => isWholeNumber(d, 0, 100))) {
      errors.push({ field: "deduct", message: "감점은 0부터 100 사이의 정수로 넣어 주세요." });
    }
    const g = rule.grades;
    const gradesOk = [g.A, g.B, g.C].every((v) => isWholeNumber(v, 1, 100)) && g.A > g.B && g.B > g.C;
    if (!gradesOk) errors.push({ field: "grades", message: "등급 하한은 A가 B보다, B가 C보다 커야 합니다." });
    const p = rule.paint;
    const paintOk = isWholeNumber(p.limit, 1, 2000) && isWholeNumber(p.high, 1, 2000) && p.limit < p.high;
    if (!paintOk) errors.push({ field: "paint", message: "크게 초과 표시 값은 기준 초과 표시 값보다 커야 합니다." });
    if (!GRADE_ORDER.includes(rule.cap.grade)) errors.push({ field: "cap", message: "상한 등급이 올바르지 않습니다." });
    return { ok: errors.length === 0, weightSum: sum, errors };
  }

  function nextRuleVersion(previous, draft, createdAt) {
    const check = validateRule(draft);
    if (!check.ok) throw new Error(check.errors[0].message);
    const next = clone(draft);
    next.version = previous.version + 1;
    next.createdAt = createdAt;
    return deepFreeze(next);
  }

  function fingerprint(vehicle, catalog) {
    return stableStringify({
      inspection: normalizeInspection(vehicle.inspection, catalog),
      photos: (vehicle.photos || []).concat(vehicle.uploads || []).map((p) => ({ id: p.id, link: p.link || null })),
    });
  }

  function snapshotReport(input) {
    const vehicle = input.vehicle;
    const rule = clone(input.rule);
    const catalog = clone(input.catalog);
    const inspection = normalizeInspection(vehicle.inspection, catalog);
    const photos = (vehicle.photos || []).map((p) => Object.assign({ kind: "sample" }, clone(p)))
      .concat((vehicle.uploads || []).map((u) => ({ id: u.id, kind: "upload", caption: u.caption, link: u.link ? clone(u.link) : null, w: u.w, h: u.h, size: u.size })));
    return deepFreeze({
      slug: input.slug,
      edition: input.edition,
      issuedAt: input.issuedAt,
      firstIssuedAt: input.firstIssuedAt === undefined ? input.issuedAt : input.firstIssuedAt,
      vehicle: {
        id: vehicle.id, label: vehicle.label, model: vehicle.model, engine: vehicle.engine,
        year: vehicle.year, km: vehicle.km, color: vehicle.color, plate: vehicle.plate,
      },
      branchName: input.branchName,
      inspector: input.inspector,
      inspection,
      photos,
      catalog,
      rule,
      result: computeScore(inspection, rule, catalog),
      fingerprint: fingerprint(vehicle, catalog),
    });
  }

  function previewRuleChange(vehicles, fromRule, toRule, catalog) {
    return vehicles.map((v) => {
      const before = computeScore(v.inspection, fromRule, catalog);
      const after = computeScore(v.inspection, toRule, catalog);
      return {
        vehicleId: v.id,
        label: v.label,
        before: { total: before.total, grade: before.grade },
        after: { total: after.total, grade: after.grade },
        diff: after.total - before.total,
        gradeChanged: before.grade !== after.grade,
      };
    });
  }

  root.InspectScore = Object.freeze({
    GRADE_ORDER,
    ITEM_STATES,
    PANEL_JUDGES,
    clone,
    deepFreeze,
    stableStringify,
    weightSum,
    itemState,
    panelEntry,
    paintFlag,
    itemPoints,
    panelPoints,
    gradeFor,
    computeScore,
    readiness,
    normalizeInspection,
    validateRule,
    nextRuleVersion,
    fingerprint,
    snapshotReport,
    previewRuleChange,
  });
})(globalThis);
