const PRICE_CSV_URL = "여기에_CSV_링크_붙여넣기";

(function () {
  "use strict";

  var USES = ["전체", "김치용", "한식용", "장용", "중식용", "베트남 장용"];
  var GUIDE_HEADERS = ["품목", "용도", "맛", "원산지", "규격", "단가", "비고"];
  var GUIDE_ROWS = [
    ["김치용", "김치용", "기본맛", "상담 시 안내", "3kg / 10kg", "—", "작성 예시 · 실시간 단가 아님"],
    ["청양 한식용", "한식용", "청양", "상담 시 안내", "3kg / 10kg", "—", "작성 예시 · 실시간 단가 아님"],
    ["매운맛 장용", "장용", "매운맛", "상담 시 안내", "3kg / 10kg", "—", "작성 예시 · 실시간 단가 아님"],
    ["중식용", "중식용", "기본맛", "상담 시 안내", "3kg / 10kg", "—", "작성 예시 · 실시간 단가 아님"],
    ["베트남 장용(미분)", "베트남 장용", "매운맛", "상담 시 안내", "3kg / 10kg", "—", "작성 예시 · 실시간 단가 아님"]
  ];

  var board = document.getElementById("price-board");
  if (!board) return;

  var statusEl = document.getElementById("price-status");
  var countEl = document.getElementById("price-count");
  var table = document.getElementById("price-table");
  var emptyEl = document.getElementById("price-empty");
  var searchEl = document.getElementById("price-search");
  var retryEl = document.getElementById("price-retry");
  var filters = Array.prototype.slice.call(board.querySelectorAll("[data-price-use]"));

  var headers = GUIDE_HEADERS.slice();
  var rows = GUIDE_ROWS.map(function (row) { return row.slice(); });
  var live = false;
  var useFilter = "전체";
  var query = "";

  function parseCsv(text) {
    var data = String(text || "").replace(/^\uFEFF/, "");
    var tableRows = [];
    var row = [];
    var cell = "";
    var quoted = false;

    for (var i = 0; i < data.length; i++) {
      var ch = data.charAt(i);
      if (quoted) {
        if (ch === '"') {
          if (data.charAt(i + 1) === '"') {
            cell += '"';
            i += 1;
          } else {
            quoted = false;
          }
        } else {
          cell += ch;
        }
      } else if (ch === '"') {
        quoted = true;
      } else if (ch === ",") {
        row.push(cell);
        cell = "";
      } else if (ch === "\n") {
        row.push(cell);
        tableRows.push(row);
        row = [];
        cell = "";
      } else if (ch !== "\r") {
        cell += ch;
      }
    }
    if (cell.length || row.length) {
      row.push(cell);
      tableRows.push(row);
    }
    return tableRows.filter(function (item) {
      return item.some(function (value) { return String(value).trim() !== ""; });
    });
  }

  function useIndex(headerRow) {
    for (var i = 0; i < headerRow.length; i++) {
      if (String(headerRow[i]).replace(/\s/g, "").indexOf("용도") !== -1) return i;
    }
    return -1;
  }

  function matchesUse(cells, index) {
    if (useFilter === "전체") return true;
    var source = index >= 0 ? String(cells[index] || "") : cells.join(" ");
    var compact = source.replace(/\s/g, "");
    if (useFilter === "베트남 장용") return compact.indexOf("베트남") !== -1;
    if (useFilter === "장용") return compact.indexOf("장용") !== -1 && compact.indexOf("베트남") === -1;
    return compact.indexOf(useFilter) !== -1;
  }

  function matchesQuery(cells) {
    if (!query) return true;
    return cells.join(" ").toLowerCase().indexOf(query) !== -1;
  }

  function setStatus(kind, message) {
    statusEl.className = "price-status" + (kind ? " is-" + kind : "");
    statusEl.textContent = message;
  }

  function render() {
    var head = table.querySelector("thead");
    var body = table.querySelector("tbody");
    var index = useIndex(headers);
    head.innerHTML = "";
    body.innerHTML = "";

    var headRow = document.createElement("tr");
    headers.forEach(function (header) {
      var cell = document.createElement("th");
      cell.scope = "col";
      cell.textContent = header || "항목";
      headRow.appendChild(cell);
    });
    head.appendChild(headRow);

    var visible = 0;
    rows.forEach(function (source) {
      var cells = headers.map(function (_, i) { return source[i] == null ? "" : String(source[i]); });
      if (!matchesUse(cells, index) || !matchesQuery(cells)) return;
      visible += 1;
      var tr = document.createElement("tr");
      cells.forEach(function (value, i) {
        var label = headers[i] || "항목";
        var cell = document.createElement(i === 0 ? "th" : "td");
        if (i === 0) cell.scope = "row";
        else cell.setAttribute("data-label", label);
        var compact = label.replace(/\s/g, "");
        if (compact.indexOf("단가") !== -1 || compact.indexOf("가격") !== -1) cell.className = "is-price";
        cell.textContent = value.trim() || "—";
        tr.appendChild(cell);
      });
      body.appendChild(tr);
    });

    var prefix = useFilter === "전체" ? "" : useFilter + " ";
    countEl.textContent = prefix + visible + "개 단가" + (live ? "" : " · 예시");
    emptyEl.hidden = visible !== 0;
    table.hidden = visible === 0;
  }

  function showGuide(kind, message) {
    live = false;
    headers = GUIDE_HEADERS.slice();
    rows = GUIDE_ROWS.map(function (row) { return row.slice(); });
    setStatus(kind, message);
    render();
  }

  function applySheet(text) {
    var parsed = parseCsv(text);
    if (!parsed.length || parsed[0].join("").indexOf("<") !== -1) {
      throw new Error("csv");
    }
    headers = parsed[0].map(function (header) { return String(header).trim(); });
    rows = parsed.slice(1).filter(function (row) {
      return row.some(function (value) { return String(value).trim() !== ""; });
    });
    if (!headers.length || !rows.length) throw new Error("empty");
    live = true;
    var now = new Date();
    var stamp = now.getFullYear() + "." + (now.getMonth() + 1) + "." + now.getDate() + " " +
      String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
    setStatus("live", "구글 시트에서 불러왔습니다. " + stamp);
    render();
  }

  function loadPrices() {
    var url = String(PRICE_CSV_URL || "").trim();
    if (!/^https?:\/\//i.test(url)) {
      showGuide("wait", "아직 구글 시트 주소가 연결되지 않았습니다. price.js 맨 위의 PRICE_CSV_URL에 ‘웹에 게시’ CSV 링크를 넣으면 이 표가 시트 단가로 바뀝니다. 아래는 열 구성 예시이며 실제 단가가 아닙니다.");
      return;
    }
    setStatus("wait", "단가표를 불러오는 중입니다.");
    fetch(url, { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("http");
        return response.text();
      })
      .then(applySheet)
      .catch(function () {
        showGuide("error", "단가표를 불러오지 못했습니다. 시트 공개 범위와 네트워크를 확인한 뒤 다시 시도해 주세요. 아래는 열 구성 예시이며 실제 단가가 아닙니다.");
      });
  }

  filters.forEach(function (button) {
    button.addEventListener("click", function () {
      useFilter = button.getAttribute("data-price-use") || "전체";
      filters.forEach(function (item) {
        var on = item === button;
        item.classList.toggle("is-active", on);
        item.setAttribute("aria-pressed", on ? "true" : "false");
      });
      render();
    });
  });

  searchEl.addEventListener("input", function () {
    query = searchEl.value.trim().toLowerCase();
    render();
  });

  retryEl.addEventListener("click", loadPrices);
  loadPrices();
})();
