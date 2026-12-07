const PRICE_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQF7utkvZ4H0FYWZHM1q2QQaUyod9v8z3TVxkboJ5-KSSdu0OZnNgQomxyVW1iESnQ2jElR3R3jO_xE/pub?gid=1362587379&single=true&output=csv";

(function () {
  "use strict";

  var USES = ["전체", "김치용", "한식용", "장용", "중식용", "베트남 장용"];
  var GUIDE_HEADERS = ["품목", "용도", "맛", "원산지", "규격", "단가", "비고"];
  var GUIDE_ROWS = [
    ["김치용", "김치용", "기본맛", "상담 시 안내", "2.5kg / 5kg / 10kg", "-", "작성 예시 · 실시간 단가 반영 전"],
    ["청양 김치용", "김치용", "청양", "상담 시 안내", "2.5kg / 5kg / 10kg", "-", "작성 예시 · 실시간 단가 반영 전"],
    ["매운맛 김치용", "김치용", "매운맛", "상담 시 안내", "2.5kg / 5kg / 10kg", "-", "작성 예시 · 실시간 단가 반영 전"],
    ["한식용", "한식용", "기본맛", "상담 시 안내", "2.5kg / 5kg / 10kg", "-", "작성 예시 · 실시간 단가 반영 전"],
    ["청양 한식용", "한식용", "청양", "상담 시 안내", "2.5kg / 5kg / 10kg", "-", "작성 예시 · 실시간 단가 반영 전"],
    ["매운맛 한식용", "한식용", "매운맛", "상담 시 안내", "2.5kg / 5kg / 10kg", "-", "작성 예시 · 실시간 단가 반영 전"],
    ["장용", "장용", "기본맛", "상담 시 안내", "2.5kg / 5kg / 10kg", "-", "작성 예시 · 실시간 단가 반영 전"],
    ["청양 장용", "장용", "청양", "상담 시 안내", "2.5kg / 5kg / 10kg", "-", "작성 예시 · 실시간 단가 반영 전"],
    ["매운맛 장용", "장용", "매운맛", "상담 시 안내", "2.5kg / 5kg / 10kg", "-", "작성 예시 · 실시간 단가 반영 전"],
    ["중식용", "중식용", "기본맛", "상담 시 안내", "2.5kg / 5kg / 10kg", "-", "작성 예시 · 실시간 단가 반영 전"],
    ["청양 중식용", "중식용", "청양", "상담 시 안내", "2.5kg / 5kg / 10kg", "-", "작성 예시 · 실시간 단가 반영 전"],
    ["매운맛 중식용", "중식용", "매운맛", "상담 시 안내", "2.5kg / 5kg / 10kg", "-", "작성 예시 · 실시간 단가 반영 전"],
    ["베트남 장용(미분)", "베트남 장용", "매운맛", "상담 시 안내", "2.5kg / 5kg / 10kg", "-", "작성 예시 · 실시간 단가 반영 전"]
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

  function sheetReady(url) {
    return typeof url === "string" &&
      url.indexOf("http") === 0 &&
      url.indexOf("여기에_") === -1 &&
      url.indexOf("붙여넣기") === -1;
  }

  function parseCsv(text) {
    var data = String(text || "").replace(/^\uFEFF/, "");
    var tableRows = [];
    var row = [];
    var cell = "";
    var inQuotes = false;

    for (var i = 0; i < data.length; i++) {
      var ch = data[i];
      var next = data[i + 1];

      if (inQuotes) {
        if (ch === '"' && next === '"') {
          cell += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(cell.trim());
        cell = "";
      } else if (ch === "\r" && next === "\n") {
        row.push(cell.trim());
        tableRows.push(row);
        row = [];
        cell = "";
        i++;
      } else if (ch === "\n" || ch === "\r") {
        row.push(cell.trim());
        tableRows.push(row);
        row = [];
        cell = "";
      } else {
        cell += ch;
      }
    }

    if (cell.length > 0 || row.length > 0) {
      row.push(cell.trim());
      tableRows.push(row);
    }

    return tableRows.filter(function (r) {
      return r.some(function (c) { return c !== ""; });
    });
  }

  function normalizeUse(val) {
    var v = String(val || "").replace(/\s+/g, "").trim();
    if (!v) return "";
    if (v === "김치" || v === "김치용") return "김치용";
    if (v === "한식" || v === "한식용") return "한식용";
    if (v === "장" || v === "장용") return "장용";
    if (v === "중식" || v === "중식용") return "중식용";
    if (v === "베트남장" || v === "베트남장용") return "베트남 장용";
    return String(val || "").trim();
  }

  function formatOnePrice(part) {
    var text = String(part || "").trim();
    var compact = text.replace(/\s+/g, "");
    if (!text || text === "-" || compact === "상담문의" || compact === "0") return "상담 문의";
    var digits = text.replace(/,/g, "").replace(/원/g, "").trim();
    if (!/^\d+$/.test(digits)) return text;
    var num = Number(digits);
    if (!isFinite(num) || num === 0) return "상담 문의";
    return num.toLocaleString("ko-KR") + "원";
  }

  function formatPrice(val) {
    var raw = String(val || "").trim();
    var compact = raw.replace(/\s+/g, "");
    if (!raw || raw === "-" || compact === "상담문의" || compact === "0") return "상담 문의";
    if (raw.indexOf("/") !== -1) {
      return raw.split("/").map(formatOnePrice).join(" / ");
    }
    return formatOnePrice(raw);
  }

  function filteredRows() {
    var q = String(query || "").trim().toLowerCase();
    return rows.filter(function (row) {
      var useVal = normalizeUse(row[1]);
      if (useFilter !== "전체" && useVal !== useFilter) {
        return false;
      }
      if (!q) return true;
      return row.some(function (cell) {
        return String(cell || "").toLowerCase().indexOf(q) !== -1;
      });
    });
  }

  function renderTable() {
    if (!table) return;
    var thead = table.querySelector("thead");
    var tbody = table.querySelector("tbody");
    var list = filteredRows();

    if (thead) {
      thead.innerHTML = "<tr>" + headers.map(function (h, idx) {
        var cls = idx === 5 ? ' class="num-col"' : "";
        return "<th" + cls + ">" + escapeHtml(h || "") + "</th>";
      }).join("") + "</tr>";
    }

    if (tbody) {
      tbody.innerHTML = list.map(function (row) {
        return "<tr>" + headers.map(function (_, idx) {
          var val = row[idx] !== undefined ? row[idx] : "";
          if (idx === 1) {
            val = normalizeUse(val) || val;
          } else if (idx === 5) {
            val = formatPrice(val);
          }
          var cls = idx === 5 ? ' class="num-col"' : "";
          return "<td" + cls + ">" + escapeHtml(val) + "</td>";
        }).join("") + "</tr>";
      }).join("");
    }

    if (countEl) {
      countEl.textContent = "총 " + list.length + "개 품목";
    }

    if (emptyEl) {
      emptyEl.hidden = list.length > 0;
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function setActiveFilter(nextUse) {
    useFilter = nextUse || "전체";
    filters.forEach(function (btn) {
      var btnUse = normalizeUse(btn.getAttribute("data-price-use")) || "전체";
      var active = btnUse === useFilter;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    renderTable();
  }

  function loadPrices() {
    if (!sheetReady(PRICE_CSV_URL)) {
      live = false;
      headers = GUIDE_HEADERS.slice();
      rows = GUIDE_ROWS.map(function (r) { return r.slice(); });
      if (statusEl) {
        statusEl.textContent = "구글 시트(CSV) 연결 대기 중 · 작성 예시 화면 표시 중";
      }
      renderTable();
      return;
    }

    if (statusEl) {
      statusEl.textContent = "구글 스프레드시트 단가표를 불러오는 중입니다...";
    }

    fetch(PRICE_CSV_URL, { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.text();
      })
      .then(function (csvText) {
        var parsed = parseCsv(csvText);
        if (!parsed || parsed.length < 2) {
          throw new Error("빈 단가표");
        }
        headers = parsed[0].map(function (h, i) {
          return h || GUIDE_HEADERS[i] || "";
        });
        rows = parsed.slice(1).map(function (r) {
          return headers.map(function (_, idx) {
            return r[idx] !== undefined ? r[idx] : "";
          });
        });
        live = true;
        if (statusEl) {
          statusEl.textContent = "구글 스프레드시트 실시간 단가표 연동됨";
        }
        renderTable();
      })
      .catch(function () {
        live = false;
        headers = GUIDE_HEADERS.slice();
        rows = GUIDE_ROWS.map(function (r) { return r.slice(); });
        if (statusEl) {
          statusEl.textContent = "시트 불러오기 실패 · 기본 안내 표 표시 중";
        }
        renderTable();
      });
  }

  filters.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var nextUse = normalizeUse(btn.getAttribute("data-price-use")) || "전체";
      setActiveFilter(nextUse);
    });
  });

  if (searchEl) {
    searchEl.addEventListener("input", function () {
      query = searchEl.value || "";
      renderTable();
    });
  }

  if (retryEl) {
    retryEl.addEventListener("click", function () {
      loadPrices();
    });
  }

  setActiveFilter("전체");
  loadPrices();
})();