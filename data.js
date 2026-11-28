(function (root) {
  "use strict";

  const areas = [
    { id: "frame", name: "골격·사고 부위" },
    { id: "panel", name: "외판·도막" },
    { id: "power", name: "엔진·변속기" },
    { id: "chassis", name: "하체·제동·조향" },
    { id: "interior", name: "실내·전장" },
    { id: "tire", name: "타이어·소모품" },
  ];

  const items = [
    { id: "f-front-panel", area: "frame", kind: "frame", name: "앞 패널(라디에이터 서포트)" },
    { id: "f-wheelhouse", area: "frame", kind: "frame", name: "앞 휠하우스" },
    { id: "f-side-member", area: "frame", kind: "frame", name: "사이드 멤버" },
    { id: "f-pillar", area: "frame", kind: "frame", name: "필러(A·B·C)" },
    { id: "f-floor", area: "frame", kind: "frame", name: "대시·플로어 패널" },
    { id: "f-rear-panel", area: "frame", kind: "frame", name: "리어 패널·트렁크 바닥" },
    { id: "p-front-bumper", area: "panel", kind: "state", name: "앞 범퍼 외관" },
    { id: "p-rear-bumper", area: "panel", kind: "state", name: "뒤 범퍼 외관" },
    { id: "p-dent", area: "panel", kind: "state", name: "문·펜더 찌그러짐" },
    { id: "p-glass", area: "panel", kind: "state", name: "유리·선루프" },
    { id: "p-lamp", area: "panel", kind: "state", name: "전조등·후미등" },
    { id: "e-idle", area: "power", kind: "state", name: "시동·공회전" },
    { id: "e-oil-leak", area: "power", kind: "state", name: "엔진 오일 누유" },
    { id: "e-coolant", area: "power", kind: "state", name: "냉각수 누수" },
    { id: "e-shift", area: "power", kind: "state", name: "변속 충격·소음" },
    { id: "e-exhaust", area: "power", kind: "state", name: "배기가스 색·냄새" },
    { id: "e-hoses", area: "power", kind: "state", name: "엔진룸 배선·호스" },
    { id: "c-brake", area: "chassis", kind: "state", name: "브레이크 패드·디스크" },
    { id: "c-suspension", area: "chassis", kind: "state", name: "쇼크업소버·현가장치" },
    { id: "c-steering", area: "chassis", kind: "state", name: "조향 유격·소음" },
    { id: "c-underbody", area: "chassis", kind: "state", name: "하체 부식·오일 흔적" },
    { id: "c-boot", area: "chassis", kind: "state", name: "등속 조인트 부트" },
    { id: "i-cluster", area: "interior", kind: "state", name: "계기판 경고등" },
    { id: "i-aircon", area: "interior", kind: "state", name: "에어컨·히터" },
    { id: "i-seat", area: "interior", kind: "state", name: "시트·내장재" },
    { id: "i-window", area: "interior", kind: "state", name: "전동 창문·사이드 미러" },
    { id: "i-media", area: "interior", kind: "state", name: "오디오·후방 카메라" },
    { id: "t-front", area: "tire", kind: "state", name: "앞 타이어 마모" },
    { id: "t-rear", area: "tire", kind: "state", name: "뒤 타이어 마모" },
    { id: "t-wheel", area: "tire", kind: "state", name: "휠 긁힘·변형" },
    { id: "t-wiper", area: "tire", kind: "state", name: "와이퍼·소모품 교환 주기" },
    { id: "t-battery", area: "tire", kind: "state", name: "배터리 상태" },
  ];

  const parts = [
    { id: "front-bumper", name: "앞 범퍼", short: "앞 범퍼" },
    { id: "hood", name: "보닛", short: "보닛" },
    { id: "roof", name: "루프", short: "루프" },
    { id: "trunk", name: "트렁크", short: "트렁크" },
    { id: "rear-bumper", name: "뒤 범퍼", short: "뒤 범퍼" },
    { id: "lf-fender", name: "왼쪽 앞 펜더", short: "앞 펜더" },
    { id: "lf-door", name: "왼쪽 앞문", short: "앞문" },
    { id: "lr-door", name: "왼쪽 뒷문", short: "뒷문" },
    { id: "lr-fender", name: "왼쪽 뒤 펜더", short: "뒤 펜더" },
    { id: "rf-fender", name: "오른쪽 앞 펜더", short: "앞 펜더" },
    { id: "rf-door", name: "오른쪽 앞문", short: "앞문" },
    { id: "rr-door", name: "오른쪽 뒷문", short: "뒷문" },
    { id: "rr-fender", name: "오른쪽 뒤 펜더", short: "뒤 펜더" },
  ];

  const measureOrder = [
    "front-bumper", "hood", "lf-fender", "lf-door", "lr-door", "lr-fender", "trunk",
    "rear-bumper", "rr-fender", "rr-door", "rf-door", "rf-fender", "roof",
  ];

  const ruleV1 = {
    version: 1,
    createdAt: null,
    weights: { frame: 25, panel: 20, power: 20, chassis: 15, interior: 10, tire: 10 },
    deduct: { caution: 2, bad: 5, sheet: 8, replace: 12, panelPaint: 2, panelSheet: 4, panelReplace: 6 },
    grades: { A: 90, B: 80, C: 70 },
    paint: { limit: 180, high: 300 },
    cap: { enabled: true, grade: "B" },
  };

  const ALL_AREAS = { frame: true, panel: true, power: true, chassis: true, interior: true, tire: true };

  const NOT_MEASURABLE = "이 측정기로 잴 수 없는 부위";
  const unmeasured = { "front-bumper": NOT_MEASURABLE, "rear-bumper": NOT_MEASURABLE };

  function panelSet(values, judges, memos) {
    const out = {};
    parts.forEach((p) => {
      const entry = { judge: (judges && judges[p.id]) || "ok", value: values[p.id] !== undefined ? values[p.id] : null };
      if (memos && memos[p.id]) entry.memo = memos[p.id];
      if (entry.value === null && unmeasured[p.id]) entry.reason = unmeasured[p.id];
      out[p.id] = entry;
    });
    return out;
  }

  const branches = [
    { id: "masan", name: "마산점" },
    { id: "changwon", name: "창원점" },
    { id: "gimhae", name: "김해점" },
  ];

  const staff = [
    { id: "s-masan-1", branch: "masan", name: "정민준", role: "검수 담당" },
    { id: "s-masan-2", branch: "masan", name: "오예린", role: "검수 담당" },
    { id: "s-changwon-1", branch: "changwon", name: "최시우", role: "검수 담당" },
    { id: "s-changwon-2", branch: "changwon", name: "한지원", role: "지점 관리자" },
    { id: "s-gimhae-1", branch: "gimhae", name: "이서진", role: "검수 담당" },
    { id: "s-gimhae-2", branch: "gimhae", name: "김하늘", role: "검수 담당" },
  ];

  const vehicles = [
    {
      id: "A",
      label: "예시 차량 A",
      model: "준대형 세단",
      engine: "2.5 가솔린",
      year: 2021,
      km: 48210,
      color: "흰색",
      plate: "12가 3456",
      branch: "masan",
      inspector: "s-masan-1",
      inspection: {
        confirmed: ALL_AREAS,
        items: {
          "p-rear-bumper": { state: "caution", memo: "오른쪽 아래 3cm 흠집, 도장면까지 긁힘" },
          "t-front": { state: "caution", memo: "앞 타이어 남은 홈 3.2mm, 교체 시기가 가까움" },
        },
        panels: panelSet({
          hood: 112, roof: 104, trunk: 118,
          "lf-fender": 121, "lf-door": 109, "lr-door": 115, "lr-fender": 236,
          "rf-fender": 117, "rf-door": 111, "rr-door": 108, "rr-fender": 124,
        }, { "lr-fender": "paint" }, { "lr-fender": "뒤 펜더 아래쪽 도색 흔적, 판금 흔적은 없음" }),
      },
      photos: [
        { id: "a-front", src: "assets/a-front.webp", caption: "전면 45도 외관", link: null, hero: true },
        { id: "a-rear", src: "assets/a-rear.webp", caption: "후면 45도 외관", link: null },
        { id: "a-fender-gauge", src: "assets/a-fender-gauge.webp", caption: "왼쪽 뒤 펜더 도막 측정", link: { type: "part", id: "lr-fender" } },
        { id: "a-scratch", src: "assets/a-scratch.webp", caption: "뒤 범퍼 흠집", link: { type: "item", id: "p-rear-bumper" } },
        { id: "a-tire", src: "assets/a-tire.webp", caption: "앞 타이어·휠", link: { type: "item", id: "t-front" } },
        { id: "a-engine", src: "assets/a-engine.webp", caption: "엔진룸", link: { type: "item", id: "e-hoses" } },
        { id: "a-underbody", src: "assets/a-underbody.webp", caption: "하체", link: { type: "item", id: "c-underbody" } },
        { id: "a-interior", src: "assets/a-interior.webp", caption: "운전석·계기판", link: { type: "item", id: "i-cluster" } },
      ],
      seed: {
        completed: true,
        inspectedHoursAgo: 27.5,
        issue: { slug: "h4kq7m2xr9tv", hoursAgo: 26.2, sentAfterMinutes: 4, viewsHoursAgo: [19.4] },
      },
    },
    {
      id: "B",
      label: "예시 차량 B",
      model: "중형 SUV",
      engine: "2.2 디젤",
      year: 2020,
      km: 71940,
      color: "회색",
      plate: "34나 7812",
      branch: "changwon",
      inspector: "s-changwon-1",
      inspection: {
        confirmed: ALL_AREAS,
        items: {
          "e-oil-leak": { state: "caution", memo: "오일팬 주변 미세 습기" },
          "e-shift": { state: "caution", memo: "2단 변속 때 약한 충격" },
          "c-brake": { state: "caution", memo: "앞 패드 남은 두께 4mm" },
          "i-aircon": { state: "caution", memo: "찬바람 약함, 냉매 점검 필요" },
          "t-rear": { state: "caution", memo: "뒤 타이어 편마모" },
        },
        panels: panelSet({
          hood: 126, roof: 119, trunk: 131,
          "lf-fender": 128, "lf-door": 122, "lr-door": 125, "lr-fender": 133,
          "rf-fender": 129, "rf-door": 214, "rr-door": 198, "rr-fender": 127,
        }, { "rf-door": "paint", "rr-door": "paint" }),
      },
      photos: [],
      seed: {
        completed: true,
        inspectedHoursAgo: 52,
        issue: { slug: "p8wn3c6jy2fd", hoursAgo: 49.6, sentAfterMinutes: 7, viewsHoursAgo: [47.1, 30.5, 6.2] },
      },
    },
    {
      id: "C",
      label: "예시 차량 C",
      model: "준중형 해치백",
      engine: "1.6 가솔린",
      year: 2019,
      km: 63380,
      color: "빨간색",
      plate: "56다 2049",
      branch: "gimhae",
      inspector: "s-gimhae-1",
      inspection: {
        confirmed: ALL_AREAS,
        items: {
          "f-rear-panel": { state: "sheet", memo: "리어 패널 아래쪽 판금 흔적" },
        },
        panels: panelSet({
          hood: 108, roof: 102, trunk: 176,
          "lf-fender": 113, "lf-door": 106, "lr-door": 110, "lr-fender": 119,
          "rf-fender": 115, "rf-door": 104, "rr-door": 112, "rr-fender": 121,
        }),
      },
      photos: [],
      seed: { completed: true, inspectedHoursAgo: 5.3, issue: null },
    },
    {
      id: "D",
      label: "예시 차량 D",
      model: "경형 승합",
      engine: "1.0 가솔린",
      year: 2017,
      km: 118460,
      color: "하늘색",
      plate: "78라 6301",
      branch: "masan",
      inspector: "s-masan-2",
      inspection: {
        confirmed: { frame: true, panel: true, power: true, chassis: true },
        items: {
          "e-oil-leak": { state: "bad", memo: "헤드 커버 개스킷 누유" },
          "e-shift": { state: "bad", memo: "후진 때 큰 충격" },
          "c-brake": { state: "bad", memo: "디스크 편마모, 제동 때 떨림" },
          "t-front": { state: "bad", memo: "앞 타이어 남은 홈 1.4mm" },
          "t-rear": { state: "bad", memo: "뒤 타이어 옆면 갈라짐" },
          "t-wheel": { state: "caution", memo: "오른쪽 앞 휠 긁힘" },
        },
        panels: panelSet({
          hood: 342, roof: 117, trunk: 124,
          "lf-fender": 131, "lf-door": 126, "lr-door": 119, "lr-fender": 128,
          "rf-fender": 122, "rf-door": 118, "rr-door": null, "rr-fender": null,
        }, { hood: "sheet" }, { hood: "보닛 앞쪽 판금 흔적" }),
      },
      photos: [],
      seed: { completed: false, inspectedHoursAgo: 0.8, issue: null },
    },
  ];

  root.InspectDemoData = Object.freeze({
    areas,
    items,
    parts,
    paintArea: "panel",
    measureOrder,
    rules: [ruleV1],
    branches,
    staff,
    vehicles,
    demoPhone: "010-0000-0000",
    firstSlug: "h4kq7m2xr9tv",
  });
})(globalThis);
