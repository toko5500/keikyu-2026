(function(){
  "use strict";
  const { LINES, MOCK_TRAINS, DAISHI_KAWASAKI_PLATFORMS = {} } = window.KEIKYU_MASTER;

  // =========================================================================
  // ODPT API 設定エリア（2026年度限定データ申請許可後にここへ設定を反映）
  // =========================================================================
  const ODPT_CONFIG = {
    useMock: false,
    endpoint: "https://api-challenge.odpt.org/api/v4/odpt:Train?odpt:operator=odpt.Operator:Keikyu",
    // 時刻表APIが異なるURLやカレンダー指定が必要な場合はここを調整
    timetableEndpoint: "https://api-challenge.odpt.org/api/v4/odpt:TrainTimetable?odpt:operator=odpt.Operator:Keikyu",
    consumerKey: "yvk31yn5n6ypcqb053tiu35vof1up7devf1erxpe1f9qbpfakadpane35rw9eo3a" // 発行されたアクセストークンをセット
  };

  const SEC = 45;
  const UNIT_KEY = "keikyu_2026_unit_map_v1";

  const TYPES = {
    Local: ["普通", "type-local"],
    Express: ["急行", "type-express"],
    AirportExpress: ["急行", "type-express"],
    LimitedExpress: ["特急", "type-limited"],
    RapidLimitedExpress: ["快特", "type-rapid"],
    AirportRapidLimitedExpress: ["✈快特", "type-airport"],
    MorningWing: ["モーニング・ウィング", "type-wing"],
    EveningWing: ["イブニング・ウィング", "type-wing"]
  };

  const ST_NAMES = {};
  const RAILWAY_TO_LINE = {};
  Object.values(LINES).forEach(line => {
    RAILWAY_TO_LINE[line.odptId] = line.id;
    line.stations.forEach(st => { ST_NAMES[st.slug] = st.name; });
  });
  Object.assign(ST_NAMES, {
    Sengakuji: "泉岳寺",
    Horinouchi: "堀ノ内",
    KeikyuKurihama: "京急久里浜",
    Miurakaigan: "三浦海岸",
    Kamiooka: "上大岡",
    KanagawaShimmachi: "神奈川新町",
    Kojimashinden: "小島新田",
    KawasakiDaishi: "川崎大師",
    Aoto: "青砥",
    KeiseiTakasago: "京成高砂",
    Oshiage: "押上",
    NishiMagome: "西馬込",
    KeiseiUeno: "京成上野",
    KeiseiFunabashi: "京成船橋",
    KeiseiTsudanuma: "京成津田沼",
    KeiseiSakura: "京成佐倉",
    Sogosando: "宗吾参道",
    KeiseiNarita: "京成成田",
    NaritaAirportTerminal1: "成田空港",
    NaritaAirportTerminal2and3: "空港第2ビル",
    AirportTerminal2: "空港第2ビル",
    HigashiNarita: "東成田",
    ShibayamaChiyoda: "芝山千代田",
    InzaiMakinohara: "印西牧の原",
    InbaNihonIdai: "印旛日本医大",
    ChibaNewTownChuo: "千葉ニュータウン中央",
    ShinKamagaya: "新鎌ヶ谷",
    HigashiMatsudo: "東松戸",
    KeiseiKanamachi: "京成金町"
  });

  const OWNERS = {
    Keikyu: "京浜急行電鉄（京急車）",
    Toei: "東京都交通局（都営車）",
    Keisei: "京成電鉄（京成車）",
    Hokuso: "北総鉄道（北総車）"
  };

  const $ = id => document.getElementById(id);
  const rootEl = $("appRoot");
  const cntPill = $("trainCountPill");
  const updEl = $("lastUpdated");
  const refBtn = $("manualRefreshBtn");
  const modeBtn = $("modeToggleBtn");
  const autoTg = $("autoRefreshToggle");
  const cdEl = $("countdownText");
  const banEl = $("statusBanner");
  const banMsg = $("statusBannerMsg");
  const retBtn = $("retryBtn");
  const tabsBar = $("lineTabsBar");
  const dirUpEl = $("dirUpLabel");
  const dirCenterEl = $("dirCenterLabel");
  const dirDownEl = $("dirDownLabel");

  // モーダル要素
  const modEl = $("trainModal"), modTit = $("modalTitle"), modList = $("modalDetailList"), modUnitEd = $("modalUnitEditor"), modCls = $("modalCloseBtn");
  const unitOpenBtn = $("unitOpenBtn"), unitModalEl = $("unitModal"), unitCloseBtn = $("unitCloseBtn"), unitAddOp = $("unitAddOp"), unitAddCar = $("unitAddCar"), unitAddBtn = $("unitAddBtn"), unitListContainer = $("unitListContainer"), unitCountLabel = $("unitCountLabel");
  const searchOpenBtn = $("searchOpenBtn"), searchModalEl = $("searchModal"), searchCloseBtn = $("searchCloseBtn"), searchInp = $("searchInp"), searchClearBtn = $("searchClearBtn"), searchInfoText = $("searchInfoText"), searchResults = $("searchResults");

  let activeLine = "all"; // 初期画面は全線路線図
  let allTrains = [];
  let destByTrainNum = new Map();
  let ttStatusText = "";
  let autoOn = true, leftSec = SEC, fetching = false;

  // 編成メモ保存（端末ローカル）
  let unitMap = {};
  try {
    const saved = JSON.parse(localStorage.getItem(UNIT_KEY) || "null");
    if (saved && typeof saved === "object") unitMap = saved;
  } catch (e) {}
  const saveUnits = () => { try { localStorage.setItem(UNIT_KEY, JSON.stringify(unitMap)); } catch (e) {} };

  const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const tail = id => typeof id === "string" ? (id.split(/[.:]/).pop() || id) : "";
  const trType = id => TYPES[tail(id)] ? { l: TYPES[tail(id)][0], c: TYPES[tail(id)][1] } : { l: tail(id) || "種別不明", c: "type-unknown" };
  const trSt = id => ST_NAMES[tail(id)] || tail(id) || "不明";
  const fmtDest = (f, trainNum = "") => {
    if (f) {
      const arr = (Array.isArray(f) ? f : [f])
        .map(v => {
          if (v && typeof v === "object") {
            return trSt(v["@id"] || v["odpt:station"] || v["dc:title"] || "");
          }
          return trSt(v);
        })
        .filter(Boolean);
      if (arr.length) return arr.join("・");
    }
    const num = String(trainNum || "").trim();
    if (num && destByTrainNum.has(num)) return destByTrainNum.get(num);
    return "行先未取得";
  };
  const dlyMin = s => (typeof s === "number" && s >= 60) ? Math.floor(s / 60) : 0;
  const fmtTime = d => [d.getHours(), d.getMinutes(), d.getSeconds()].map(v => String(v).padStart(2, "0")).join(":");

  function opKeyOf(num) {
    const m = String(num || "").toUpperCase().match(/(\d{1,2}(?:SH|[AHKTNC]))/);
    return m ? m[1] : String(num || "").toUpperCase();
  }
  function findUnit(num) {
    const k = opKeyOf(num);
    return unitMap[k] || unitMap[String(num || "").toUpperCase()] || "";
  }
  function isKeikyuCar(t) {
    const o = tail(t["odpt:trainOwner"]);
    if (o) return o === "Keikyu";
    return /(?:SH|[AHC])$/i.test(String(t["odpt:trainNumber"] || ""));
  }
  function ownerLabel(t) {
    const o = tail(t["odpt:trainOwner"]);
    return OWNERS[o] || (isKeikyuCar(t) ? OWNERS.Keikyu : "直通他社車両");
  }

  // 列車がどの路線に属するか判定
  function detectLineId(t) {
    const rw = t["odpt:railway"];
    if (rw && RAILWAY_TO_LINE[rw]) return RAILWAY_TO_LINE[rw];
    const fromSlug = tail(t["odpt:fromStation"]);
    for (const line of Object.values(LINES)) {
      if (line.stations.some(s => s.slug === fromSlug)) return line.id;
    }
    return "main";
  }

  // 進行方向判定（up: 上り/品川・泉岳寺方面, down: 下り/浦賀・三崎口・羽田方面）
  function detectDir(t, line) {
    const d = t["odpt:railDirection"] || "";
    if (d.includes("Inbound") || d.includes("Northbound")) return "up";
    if (d.includes("Outbound") || d.includes("Southbound")) return "down";
    const fSlug = tail(t["odpt:fromStation"]);
    const tSlug = tail(t["odpt:toStation"]);
    const fi = line.stations.findIndex(s => s.slug === fSlug);
    const ti = line.stations.findIndex(s => s.slug === tSlug);
    if (fi >= 0 && ti >= 0) return ti < fi ? "up" : "down";
    return "down";
  }

  // 列車時刻（HH:MM または現在時刻）から時（0-23）を取得
  function hourOfTrain(t) {
    const raw = t["odpt:departureTime"] || t["odpt:arrivalTime"] || "";
    const m = String(raw).match(/^(\d{1,2}):(\d{2})/);
    if (m) return parseInt(m[1], 10) % 24;
    if (t["dc:date"]) {
      const d = new Date(t["dc:date"]);
      if (!isNaN(d.getTime())) return d.getHours();
    }
    return new Date().getHours();
  }

  // 小島新田駅の発車番線（平日・土休日とも14時・15時台のみ2番線、それ以外は1番線）
  function kojishindenPlatform(t) {
    const h = hourOfTrain(t);
    return (h === 14 || h === 15) ? 2 : 1;
  }

  // 大師線：二駅手前（東門前駅）から小島新田駅の到着予定番線を返す
  function kojishindenPlan(t, dir, isRunning, line) {
    if (!line || line.id !== "daishi" || dir !== "down") return null;
    const idxMap = new Map(line.stations.map((s, i) => [s.slug, i]));
    const higashiIdx = idxMap.get("Higashimonzen");
    const fSlug = tail(t["odpt:fromStation"]);
    const tSlug = t["odpt:toStation"] ? tail(t["odpt:toStation"]) : "";
    const fi = idxMap.get(fSlug);
    const ti = tSlug ? idxMap.get(tSlug) : undefined;

    // 東門前駅以降、または東門前駅〜小島新田駅間の走行・停車列車を対象
    const atOrAfterHigashi =
      (fi !== undefined && fi >= higashiIdx) ||
      (ti !== undefined && ti >= higashiIdx);
    if (!atOrAfterHigashi) return null;

    return kojishindenPlatform(t);
  }

  // 大師線：京急川崎駅の番線判定（ローカル指定データ優先、未指定時は1番線）
  function daishiKawasakiTrack(t) {
    const num = String(t["odpt:trainNumber"] || "").trim();
    const key = opKeyOf(num);
    const spec = DAISHI_KAWASAKI_PLATFORMS[num] || DAISHI_KAWASAKI_PLATFORMS[key];
    if (spec === 1 || spec === 2 || spec === 3) return spec;
    if (typeof spec === "string") {
      const n = parseInt(spec.replace(/\D/g, ""), 10);
      if (n >= 1 && n <= 3) return n;
    }
    return 1;
  }

  // 列車バッジ生成
  function createTrainBadge(t, dir, isRunning, line) {
    const tp = trType(t["odpt:trainType"]);
    const num = t["odpt:trainNumber"] || "---";
    const dst = fmtDest(t["odpt:destinationStation"], num);
    const dm = dlyMin(t["odpt:delay"]);
    const kk = isKeikyuCar(t);
    const unit = findUnit(num);
    const planTrk = kojishindenPlan(t, dir, isRunning, line);

    const b = document.createElement("button");
    b.type = "button";
    b.className = `train-badge ${isRunning ? "is-running" : "is-stopped"} ${kk ? "is-keikyu" : ""}`;
    b.innerHTML =
      `<div class="badge-row-top">` +
        `<span class="train-type-chip ${esc(tp.c)}">${esc(tp.l)}</span>` +
        `<span class="train-num-badge">${esc(num)}</span>` +
        (unit ? `<span class="unit-badge">${esc(unit)}</span>` : "") +
      `</div>` +
      `<div class="badge-row-mid">` +
        `<span class="dest-wrap"><span class="dir-arrow ${dir}">${dir === "up" ? "↑" : "↓"}</span><span class="dest-name">${esc(dst)}行</span></span>` +
      `</div>` +
      `<div class="badge-row-bottom">` +
        `<span class="state-label ${isRunning ? "running" : ""}">${isRunning ? "走行中" : "停車中"}</span>` +
        (planTrk ? `<span class="plan-chip">小島${planTrk}番線予定</span>` : "") +
        (dm > 0 ? `<span class="delay-tag">+${dm}分</span>` : "") +
      `</div>`;
    b.addEventListener("click", () => openTrainModal(t, dir, isRunning, line));
    return b;
  }

  // 路線ごとのスロット集計
  function bucketLineTrains(line, trains) {
    const idxMap = new Map(line.stations.map((s, i) => [s.slug, i]));
    const stSlots = line.stations.map(() => ({ up: [], down: [] }));
    const segSlots = Array.from({ length: Math.max(0, line.stations.length - 1) }, () => ({ up: [], down: [] }));

    trains.forEach(t => {
      const fSlug = tail(t["odpt:fromStation"]);
      const tSlug = t["odpt:toStation"] ? tail(t["odpt:toStation"]) : "";
      const fi = idxMap.get(fSlug);
      const ti = tSlug ? idxMap.get(tSlug) : undefined;
      const dir = detectDir(t, line);

      if (!tSlug && fi !== undefined) {
        stSlots[fi][dir].push(t);
      } else if (fi !== undefined && ti !== undefined) {
        const u = Math.min(fi, ti);
        segSlots[Math.min(u, segSlots.length - 1)][dir].push(t);
      } else if (fi !== undefined) {
        const si = dir === "down" ? Math.min(fi, segSlots.length - 1) : Math.max(0, fi - 1);
        if (segSlots[si]) segSlots[si][dir].push(t);
        else stSlots[fi][dir].push(t);
      }
    });
    return { stSlots, segSlots };
  }

  // 初期画面：全線 路線図風カード構築
  function buildSchematicCard(line, lineTrains) {
    const { stSlots, segSlots } = bucketLineTrains(line, lineTrains);
    const card = document.createElement("section");
    card.className = "line-card";
    card.style.setProperty("--line-color", line.color);

    const head = document.createElement("div");
    head.className = "line-card-header";
    head.innerHTML =
      `<div class="line-card-title">` +
        `<span class="line-pill" style="background:${line.color}"></span>` +
        `<span>${esc(line.name)}</span>` +
        `<span class="train-count-pill">${lineTrains.length}本</span>` +
      `</div>` +
      `<button type="button" class="line-card-jump">詳細表示 →</button>`;
    head.querySelector(".line-card-jump").addEventListener("click", () => switchLineTab(line.id));
    card.appendChild(head);

    const list = document.createElement("div");
    list.className = "sch-list";

    line.stations.forEach((st, i) => {
      const row = document.createElement("div");
      row.className = `sch-row${i === 0 ? " is-first" : ""}${i === line.stations.length - 1 ? " is-last" : ""}`;

      const upCol = document.createElement("div");
      upCol.className = "sch-side up";
      stSlots[i].up.forEach(t => upCol.appendChild(createTrainBadge(t, "up", false, line)));

      const axis = document.createElement("div");
      axis.className = "sch-axis";
      const jctHtml = st.jct
        ? `<span class="sch-jct-tag" style="--jct-color:${st.jct.color}" data-jump="${esc(st.jct.line)}">${esc(st.jct.label)}</span>`
        : "";
      axis.innerHTML =
        `<div class="sch-st-box${st.jct ? " is-jct" : ""}">` +
          `<span class="sch-st-name${st.name.length >= 6 ? " long" : ""}">${esc(st.name)}</span>` +
          jctHtml +
        `</div>`;
      const jctBtn = axis.querySelector("[data-jump]");
      if (jctBtn && LINES[jctBtn.dataset.jump]) {
        jctBtn.style.cursor = "pointer";
        jctBtn.addEventListener("click", () => switchLineTab(jctBtn.dataset.jump));
      }

      const downCol = document.createElement("div");
      downCol.className = "sch-side down";
      stSlots[i].down.forEach(t => downCol.appendChild(createTrainBadge(t, "down", false, line)));

      row.append(upCol, axis, downCol);
      list.appendChild(row);

      if (i < line.stations.length - 1) {
        const sg = segSlots[i];
        const hasTr = sg.up.length > 0 || sg.down.length > 0;
        const segRow = document.createElement("div");
        segRow.className = `sch-seg${hasTr ? " has-tr" : ""}`;

        const sUp = document.createElement("div");
        sUp.className = "sch-side up";
        sg.up.forEach(t => sUp.appendChild(createTrainBadge(t, "up", true, line)));

        const sAx = document.createElement("div");
        sAx.className = "sch-axis";
        sAx.innerHTML = `<span class="sch-seg-dot"></span>`;

        const sDn = document.createElement("div");
        sDn.className = "sch-side down";
        sg.down.forEach(t => sDn.appendChild(createTrainBadge(t, "down", true, line)));

        segRow.append(sUp, sAx, sDn);
        list.appendChild(segRow);
      }
    });

    card.appendChild(list);
    return card;
  }

  // 単一路線詳細ビュー（タブ選択時・番線枠対応）
  function renderStationSide(colEl, trains, dir, line, st) {
    if (line.id === "daishi" && st.slug === "KeikyuKawasaki" && dir === "up") {
      const grouped = { 1: [], 2: [], 3: [] };
      trains.forEach(t => {
        grouped[daishiKawasakiTrack(t)].push(t);
      });
      [1, 2, 3].forEach(trk => {
        const g = document.createElement("div");
        g.className = "platform-group";
        const lbl = document.createElement("div");
        lbl.className = "platform-slot-label";
        lbl.textContent = `${trk}番線`;
        g.appendChild(lbl);
        if (grouped[trk].length) {
          grouped[trk].forEach(t => g.appendChild(createTrainBadge(t, dir, false, line)));
        } else {
          const emp = document.createElement("div");
          emp.className = "empty-bay-slot";
          emp.textContent = "空き";
          g.appendChild(emp);
        }
        colEl.appendChild(g);
      });
      return;
    }

    if (line.id === "daishi" && st.slug === "Kojimashinden" && dir === "down") {
      const grouped = { 1: [], 2: [] };
      trains.forEach(t => {
        grouped[kojishindenPlatform(t)].push(t);
      });
      [1, 2].forEach(trk => {
        const g = document.createElement("div");
        g.className = "platform-group";
        const lbl = document.createElement("div");
        lbl.className = "platform-slot-label";
        lbl.textContent = `${trk}番線`;
        g.appendChild(lbl);
        if (grouped[trk].length) {
          grouped[trk].forEach(t => g.appendChild(createTrainBadge(t, dir, false, line)));
        } else {
          const emp = document.createElement("div");
          emp.className = "empty-bay-slot";
          emp.textContent = "空き";
          g.appendChild(emp);
        }
        colEl.appendChild(g);
      });
      return;
    }

    trains.forEach(t => colEl.appendChild(createTrainBadge(t, dir, false, line)));
  }

  function renderSingleLine(line, lineTrains) {
    const { stSlots, segSlots } = bucketLineTrains(line, lineTrains);
    const wrap = document.createElement("div");
    wrap.className = "single-view-wrap";
    wrap.style.setProperty("--line-color", line.color);

    const topCap = document.createElement("div");
    topCap.className = "route-cap";
    topCap.innerHTML = `<span class="route-cap-badge">▲ ${esc(line.stations[0].name)}（始点）</span>`;
    wrap.appendChild(topCap);

    line.stations.forEach((st, i) => {
      const sr = document.createElement("div");
      sr.className = `station-row${i === 0 ? " first-station" : ""}${i === line.stations.length - 1 ? " last-station" : ""}`;

      const lc = document.createElement("div");
      lc.className = "track-col left";
      renderStationSide(lc, stSlots[i].up, "up", line, st);

      const cc = document.createElement("div");
      cc.className = "center-col";
      cc.innerHTML =
        `<div class="station-node">` +
          `<span class="st-name${st.name.length >= 6 ? " is-long" : ""}">${esc(st.name)}</span>` +
          (st.note ? `<div class="st-note">${esc(st.note)}</div>` : "") +
        `</div>`;

      const rc = document.createElement("div");
      rc.className = "track-col right";
      renderStationSide(rc, stSlots[i].down, "down", line, st);

      sr.append(lc, cc, rc);
      wrap.appendChild(sr);

      if (i < line.stations.length - 1) {
        const sg = segSlots[i];
        const has = sg.up.length > 0 || sg.down.length > 0;
        const sgr = document.createElement("div");
        sgr.className = `segment-row${has ? " has-trains" : ""}`;

        const sl = document.createElement("div");
        sl.className = "track-col left";
        sg.up.forEach(t => sl.appendChild(createTrainBadge(t, "up", true, line)));

        const sc = document.createElement("div");
        sc.className = "center-col";
        sc.innerHTML = `<span class="segment-dot"></span>`;

        const sr2 = document.createElement("div");
        sr2.className = "track-col right";
        sg.down.forEach(t => sr2.appendChild(createTrainBadge(t, "down", true, line)));

        sgr.append(sl, sc, sr2);
        wrap.appendChild(sgr);
      }
    });

    const botCap = document.createElement("div");
    botCap.className = "route-cap";
    botCap.innerHTML = `<span class="route-cap-badge">▼ ${esc(line.stations[line.stations.length - 1].name)}（終点）</span>`;
    wrap.appendChild(botCap);

    return wrap;
  }

  // 全体レンダリング
  function render() {
    const byLine = { main: [], airport: [], daishi: [], zushi: [], kurihama: [] };
    allTrains.forEach(t => {
      const lid = detectLineId(t);
      if (byLine[lid]) byLine[lid].push(t);
    });

    cntPill.textContent = `${allTrains.length}本`;
    $("cnt-all").textContent = allTrains.length;
    Object.keys(byLine).forEach(k => {
      const el = $("cnt-" + k);
      if (el) el.textContent = byLine[k].length;
    });

    rootEl.innerHTML = "";
    if (activeLine === "all") {
      dirUpEl.textContent = "↑ 上り（品川・泉岳寺方面）";
      dirCenterEl.textContent = "全線路線図";
      dirDownEl.textContent = "↓ 下り（浦賀・羽田・三崎口方面）";

      const intro = document.createElement("div");
      intro.className = "schematic-intro";
      intro.innerHTML = `<span><b>全線路線図モード</b>：分岐ラベルまたは上部タブから各路線の詳細表示へ切り替えられます。</span>`;
      rootEl.appendChild(intro);

      const grid = document.createElement("div");
      grid.className = "schematic-grid";
      grid.appendChild(buildSchematicCard(LINES.main, byLine.main));

      const branches = document.createElement("div");
      branches.className = "schematic-branches";
      ["airport", "daishi", "zushi", "kurihama"].forEach(id => {
        branches.appendChild(buildSchematicCard(LINES[id], byLine[id]));
      });
      grid.appendChild(branches);
      rootEl.appendChild(grid);
    } else {
      const line = LINES[activeLine];
      dirUpEl.textContent = line.upLabel;
      dirCenterEl.textContent = line.name;
      dirDownEl.textContent = line.downLabel;
      rootEl.appendChild(renderSingleLine(line, byLine[activeLine] || []));
    }
  }

  function switchLineTab(lineId) {
    activeLine = lineId;
    tabsBar.querySelectorAll(".line-tab").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.line === lineId);
    });
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  tabsBar.addEventListener("click", e => {
    const btn = e.target.closest(".line-tab");
    if (btn && btn.dataset.line) switchLineTab(btn.dataset.line);
  });

  // 列車詳細モーダル
  function openTrainModal(t, dir, isRunning, line) {
    const tp = trType(t["odpt:trainType"]);
    const num = t["odpt:trainNumber"] || "不明";
    const dst = fmtDest(t["odpt:destinationStation"], num);
    const fn = trSt(t["odpt:fromStation"]);
    const tn = t["odpt:toStation"] ? trSt(t["odpt:toStation"]) : null;
    const dm = dlyMin(t["odpt:delay"]);
    const opKey = opKeyOf(num);
    const curUnit = findUnit(num);
    const planTrk = kojishindenPlan(t, dir, isRunning, line);

    modTit.innerHTML = `<span class="train-type-chip ${esc(tp.c)}" style="font-size:12px;padding:2px 8px">${esc(tp.l)}</span><span>${esc(dst)}行</span>`;
    const rows = [
      ["列車番号", `<span class="train-num-badge" style="font-size:12px">${esc(num)}</span>${curUnit ? ` <span class="unit-badge" style="font-size:12px">${esc(curUnit)}</span>` : ""}`],
      ["走行路線", esc(line.name)],
      ["現在位置", esc(isRunning && tn ? `${fn} → ${tn} 走行中` : `${fn}駅 停車中`)],
      ["進行方向", esc(dir === "up" ? "上り（品川・泉岳寺方面）" : "下り（浦賀・羽田・三崎口方面）")],
      ["車両所属", esc(ownerLabel(t))],
      ["遅延状況", dm > 0 ? `<span class="delay-highlight">+${dm}分遅れ</span>` : "定時（遅れなし）"]
    ];
    if (planTrk) {
      rows.splice(3, 0, ["小島新田 着予定", `${planTrk}番線予定`]);
    }
    modList.innerHTML = rows.map(([k, v]) => `<li class="detail-item"><span class="detail-label">${esc(k)}</span><span class="detail-value">${v}</span></li>`).join("");

    modUnitEd.innerHTML =
      `<div class="unit-edit-box">` +
        `<div class="unit-edit-title">編成番号メモ（キー: ${esc(opKey)}）</div>` +
        `<div class="unit-form-row">` +
          `<input type="text" id="modUnitInp" class="unit-input" placeholder="例: 1001" value="${esc(curUnit)}" autocomplete="off">` +
          `<button type="button" id="modUnitSave" class="unit-save-btn">保存</button>` +
          (curUnit ? `<button type="button" id="modUnitDel" class="unit-del-btn">解除</button>` : "") +
        `</div>` +
      `</div>`;

    $("modUnitSave").addEventListener("click", () => {
      const val = $("modUnitInp").value.trim();
      if (val) unitMap[opKey] = val;
      else delete unitMap[opKey];
      saveUnits();
      modEl.classList.remove("open");
      render();
    });
    const delBtn = $("modUnitDel");
    if (delBtn) {
      delBtn.addEventListener("click", () => {
        delete unitMap[opKey];
        saveUnits();
        modEl.classList.remove("open");
        render();
      });
    }
    modEl.classList.add("open");
  }

  // 編成設定モーダル
  function renderUnitModal() {
    const entries = Object.entries(unitMap).sort((a, b) => a[0].localeCompare(b[0]));
    unitCountLabel.textContent = `${entries.length}件`;
    unitListContainer.innerHTML = entries.length
      ? entries.map(([op, car]) =>
          `<div class="unit-row-item">` +
            `<span class="unit-op-tag">${esc(op)}</span>` +
            `<span style="font-weight:800;flex:1">${esc(car)}</span>` +
            `<button type="button" class="unit-del-btn" data-del="${esc(op)}" style="padding:4px 8px">削除</button>` +
          `</div>`
        ).join("")
      : `<div style="font-size:12px;color:var(--txs)">登録はまだありません</div>`;

    unitListContainer.querySelectorAll("[data-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        delete unitMap[btn.dataset.del];
        saveUnits();
        renderUnitModal();
        render();
      });
    });
  }

  unitOpenBtn.addEventListener("click", () => { renderUnitModal(); unitModalEl.classList.add("open"); });
  unitCloseBtn.addEventListener("click", () => unitModalEl.classList.remove("open"));
  unitAddBtn.addEventListener("click", () => {
    const op = opKeyOf(unitAddOp.value.trim());
    const car = unitAddCar.value.trim();
    if (!op || !car) return;
    unitMap[op] = car;
    saveUnits();
    unitAddOp.value = "";
    unitAddCar.value = "";
    renderUnitModal();
    render();
  });

  // 全線検索モーダル
  function renderSearchModal() {
    const q = searchInp.value.trim().toUpperCase();
    const matched = allTrains.filter(t => {
      if (!q) return true;
      const num = String(t["odpt:trainNumber"] || "").toUpperCase();
      const unit = findUnit(num).toUpperCase();
      const dst = fmtDest(t["odpt:destinationStation"], num).toUpperCase();
      return num.includes(q) || unit.includes(q) || dst.includes(q);
    });
    searchInfoText.textContent = q ? `「${q}」の検索結果：${matched.length}件` : `全線在線中：${matched.length}本`;
    searchResults.innerHTML = matched.length
      ? matched.map(t => {
          const line = LINES[detectLineId(t)] || LINES.main;
          const num = t["odpt:trainNumber"] || "---";
          const unit = findUnit(num);
          const fn = trSt(t["odpt:fromStation"]);
          const tn = t["odpt:toStation"] ? trSt(t["odpt:toStation"]) : null;
          return `<div class="search-card is-rt">` +
            `<div style="display:flex;justify-content:space-between;align-items:center">` +
              `<div>${unit ? `<span class="unit-badge">${esc(unit)}</span> ` : ""}<span class="train-num-badge">${esc(num)}</span> <span style="font-size:11px;color:var(--txs)">(${esc(line.name)})</span></div>` +
              `<span class="train-type-chip ${esc(trType(t["odpt:trainType"]).c)}">${esc(trType(t["odpt:trainType"]).l)}</span>` +
            `</div>` +
            `<div class="search-station">${esc(tn ? `${fn} → ${tn} 走行中` : `${fn}駅 停車中`)}</div>` +
            `<div class="search-sub">${esc(fmtDest(t["odpt:destinationStation"], num))}行</div>` +
          `</div>`;
        }).join("")
      : `<div style="font-size:12px;color:var(--txs);text-align:center;padding:8px">該当する列車が見つかりません</div>`;
  }

  searchOpenBtn.addEventListener("click", () => { renderSearchModal(); searchModalEl.classList.add("open"); });
  searchCloseBtn.addEventListener("click", () => searchModalEl.classList.remove("open"));
  searchInp.addEventListener("input", renderSearchModal);
  searchClearBtn.addEventListener("click", () => { searchInp.value = ""; renderSearchModal(); });

  async function fetchTrainTimetableDest() {
    if (!ODPT_CONFIG.timetableEndpoint || !ODPT_CONFIG.consumerKey) return;
    try {
      const sep = ODPT_CONFIG.timetableEndpoint.includes("?") ? "&" : "?";
      const ttUrl = `${ODPT_CONFIG.timetableEndpoint}${sep}acl:consumerKey=${encodeURIComponent(ODPT_CONFIG.consumerKey)}`;
      const res = await fetch(ttUrl, { headers: { Accept: "application/json" }, cache: "no-store" });
      if (!res.ok) {
        ttStatusText = `時刻表API HTTP ${res.status}`;
        return;
      }
      const list = await res.json();
      if (!Array.isArray(list)) {
        ttStatusText = "時刻表API 形式不正";
        return;
      }
      destByTrainNum.clear();
      list.forEach(item => {
        const tNum = item["odpt:trainNumber"];
        const destArr = item["odpt:destinationStation"];
        if (!tNum || !destArr) return;
        const names = (Array.isArray(destArr) ? destArr : [destArr]).map(trSt).filter(Boolean);
        if (names.length) destByTrainNum.set(String(tNum), names.join("・"));
      });
      ttStatusText = destByTrainNum.size ? "" : "時刻表に行先なし";
      render();
    } catch (e) {
      ttStatusText = "時刻表API 未取得";
    }
  }

  // データ取得（モック / ODPT API切替対応）
  async function loadData() {
    if (fetching) return;
    fetching = true;
    refBtn.disabled = true;
    refBtn.classList.add("is-loading");

    try {
      if (ODPT_CONFIG.useMock || !ODPT_CONFIG.consumerKey) {
        allTrains = MOCK_TRAINS;
        banEl.className = "status-banner info";
        banMsg.textContent = "ODPT京急データ取得前はダミー（モック）データで表示しています。";
        modeBtn.textContent = "モック中";
      } else {
        const sep = ODPT_CONFIG.endpoint.includes("?") ? "&" : "?";
        const url = `${ODPT_CONFIG.endpoint}${sep}acl:consumerKey=${encodeURIComponent(ODPT_CONFIG.consumerKey)}`;
        const res = await fetch(url, { headers: { Accept: "application/json" }, cache: "no-store" });
        if (!res.ok) throw new Error("HTTP " + res.status);
        const data = await res.json();
        if (!Array.isArray(data)) throw new Error("Invalid JSON");
        allTrains = data;
        await fetchTrainTimetableDest();
        if (ttStatusText) {
          banEl.className = "status-banner info";
          banMsg.textContent = `在線データは取得済み（${ttStatusText}のため行先は未取得表示です）。`;
        } else {
          banEl.className = "status-banner";
          banMsg.textContent = "";
        }
        modeBtn.textContent = "ODPT本番";
      }
      render();
      updEl.textContent = `最終更新 ${fmtTime(new Date())}`;
      if (searchModalEl.classList.contains("open")) renderSearchModal();
    } catch (err) {
      console.error("[Keikyu ODPT fetch error]", err);
      banEl.className = "status-banner error";
      banMsg.textContent = `京急データの取得に失敗しました（${err && err.message ? err.message : "2027年度以降のデータ終了・通信エラー等"}）。`;
      updEl.textContent = "取得エラー";
    } finally {
      fetching = false;
      refBtn.disabled = false;
      refBtn.classList.remove("is-loading");
      leftSec = SEC;
      cdEl.textContent = autoOn ? `自動 ${leftSec}s` : "自動 OFF";
    }
  }

  modeBtn.addEventListener("click", () => {
    if (!ODPT_CONFIG.consumerKey) {
      alert("ODPTのアクセストークン未設定のためモック表示中です。app.js 内の ODPT_CONFIG.consumerKey を設定すると本番切替できます。");
      return;
    }
    ODPT_CONFIG.useMock = !ODPT_CONFIG.useMock;
    loadData();
  });

  refBtn.addEventListener("click", loadData);
  retBtn.addEventListener("click", loadData);
  autoTg.addEventListener("change", e => {
    autoOn = e.target.checked;
    leftSec = SEC;
    cdEl.textContent = autoOn ? `自動 ${leftSec}s` : "自動 OFF";
  });
  modCls.addEventListener("click", () => modEl.classList.remove("open"));
  [modEl, unitModalEl, searchModalEl].forEach(m => m.addEventListener("click", e => { if (e.target === m) m.classList.remove("open"); }));
  document.addEventListener("keydown", e => { if (e.key === "Escape") [modEl, unitModalEl, searchModalEl].forEach(m => m.classList.remove("open")); });
  setInterval(() => {
    if (!autoOn || fetching) return;
    if (--leftSec <= 0) loadData();
    else cdEl.textContent = `自動 ${leftSec}s`;
  }, 1000);

  loadData();
})();
