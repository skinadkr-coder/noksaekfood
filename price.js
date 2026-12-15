/* 시트 「고수표 녹색푸드 취급품목 및 단가표」 → 탭 「단가표_홈페이지연동용」
   웹에 게시(CSV). gid=0
   1행: 품목, 용도, 맛, 원산지, 규격, 단가, 비고
*/
const PRICE_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQsu3YxHGR0PhDiYXFuaGPq52YrdzzILcYl1msW8lBb0mWA0hwklzgphqzvUqokTujRtmLLdDWifpfp/pub?gid=0&single=true&output=csv";
const PRICE_SHEET_ID = "1he2b06z-uSRLIY3KCiyds8JlyqRBSsTEgyQaiiqJJLE";
const PRICE_SHEET_ID_ALT = "1he2b06z-uSRLIY3KCiyds8JlyqRBSsTEgyQaiiqJILE";
const PRICE_CSV_FALLBACKS = [
  "https://docs.google.com/spreadsheets/d/" + PRICE_SHEET_ID + "/gviz/tq?tqx=out:csv&gid=0",
  PRICE_CSV_URL,
  "https://docs.google.com/spreadsheets/d/" + PRICE_SHEET_ID + "/gviz/tq?tqx=out:csv&sheet=" + encodeURIComponent("단가표_홈페이지연동용"),
  "https://docs.google.com/spreadsheets/d/" + PRICE_SHEET_ID_ALT + "/gviz/tq?tqx=out:csv&gid=0",
  "https://docs.google.com/spreadsheets/d/" + PRICE_SHEET_ID_ALT + "/gviz/tq?tqx=out:csv&sheet=" + encodeURIComponent("단가표_홈페이지연동용")
];

(function () {
  "use strict";

  var USES = ["전체", "김치용", "한식용", "장용", "중식용", "베트남 장용"];
  var GUIDE_HEADERS = ["품목", "용도", "맛", "원산지", "규격", "단가", "비고"];
  var GUIDE_ROWS = [
    ["김치용", "김치용", "기본맛", "중국산", "2.5kg / 5kg / 10kg", "1000/20000/30000", "일반 배추김치 겉절이용"],
    ["청양 김치용", "김치용", "청양", "중국산", "2.5kg / 5kg / 10kg", "1000/20000/30001", "칼칼한 매운맛 김치용"],
    ["매운맛 김치용", "김치용", "매운맛", "중국산", "2.5kg / 5kg / 10kg", "1000/20000/30002", "강한 매운맛 김치용"],
    ["한식용", "한식용", "기본맛", "중국산", "2.5kg / 5kg / 10kg", "1000/20000/30003", "찌개 볶음 무침 기본용"],
    ["청양 한식용", "한식용", "청양", "중국산", "2.5kg / 5kg / 10kg", "1000/20000/30004", "얼큰한 한식 조리용"],
    ["매운맛 한식용", "한식용", "매운맛", "중국산", "2.5kg / 5kg / 10kg", "1000/20000/30005", "매운 한식 요리용"],
    ["장용", "장용", "기본맛", "중국산", "2.5kg / 5kg / 10kg", "1000/20000/30006", "양념장 다대기 소스용"],
    ["청양 장용", "장용", "청양", "중국산", "2.5kg / 5kg / 10kg", "1000/20000/30007", "청양 다대기 양념장용"],
    ["매운맛 장용", "장용", "매운맛", "중국산", "2.5kg / 5kg / 10kg", "1000/20000/30008", "매운 소스 장류 배합용"],
    ["국내산 김치용", "김치용", "기본맛", "국내산 100%", "2.5kg / 5kg / 10kg", "1000/20000/30009", "배추김치, 겉절이, 깍두기, 무생채"],
    ["국내산 청양 김치용", "김치용", "청양", "국내산 100%", "2.5kg / 5kg / 10kg", "1000/20000/30010", "매운 배추김치, 아구찜 해물찜, 얼큰 전골류"],
    ["중식용", "중식용", "매운맛", "엄선 수입산", "2.5kg / 5kg / 10kg", "1000/20000/30011", "짬뽕 마라 중식 화력 조리용"],
    ["베트남 장용", "베트남 장용", "매운맛", "엄선 수입산", "2.5kg / 5kg / 10kg", "1000/20000/30012", "고추기름 특제 매운 소스용"]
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

  function normalizeHeader(val) {
    return String(val || "").replace(/\s+/g, "").replace(/\*/g, "").trim();
  }

  function findHeaderRow(tableRows) {
    var need = { "품목": 1, "용도": 1, "단가": 1, "원산지": 1 };
    var i;
    for (i = 0; i < tableRows.length && i < 12; i++) {
      var hits = 0;
      tableRows[i].forEach(function (cell) {
        if (need[normalizeHeader(cell)]) hits += 1;
      });
      if (hits >= 2) return i;
    }
    return 0;
  }

  function columnIndex(headerRow) {
    var aliases = {
      "산지": "원산지",
      "원산": "원산지",
      "가격": "단가",
      "납품가": "단가",
      "단가표": "단가"
    };
    var map = {};
    headerRow.forEach(function (cell, idx) {
      var key = normalizeHeader(cell);
      key = aliases[key] || key;
      if (key && map[key] === undefined) map[key] = idx;
    });
    return map;
  }

  function mapSheetRows(tableRows) {
    var headAt = findHeaderRow(tableRows);
    var col = columnIndex(tableRows[headAt] || []);
    var mapped = [];
    var r;
    for (r = headAt + 1; r < tableRows.length; r++) {
      var src = tableRows[r];
      var item = col["품목"] !== undefined ? src[col["품목"]] : src[0];
      item = String(item || "").trim();
      if (!item || item === "품목") continue;
      mapped.push(GUIDE_HEADERS.map(function (name, idx) {
        if (col[name] !== undefined) {
          return src[col[name]] !== undefined ? String(src[col[name]]).trim() : "";
        }
        return src[idx] !== undefined ? String(src[idx]).trim() : "";
      }));
    }
    return mapped;
  }

  function withCacheBust(url) {
    var join = String(url).indexOf("?") >= 0 ? "&" : "?";
    return url + join + "_ts=" + Date.now();
  }

  function tableFromBody(text) {
    var sample = String(text || "").replace(/^\uFEFF/, "").trim();
    if (!sample || sample.charAt(0) === "<") throw new Error("html");
    var marker = "google.visualization.Query.setResponse";
    var markAt = sample.indexOf(marker);
    if (markAt !== -1) {
      var start = sample.indexOf("(", markAt);
      var end = sample.lastIndexOf(")");
      if (start < 0 || end <= start) throw new Error("gviz");
      var payload = JSON.parse(sample.slice(start + 1, end));
      var cols = ((payload.table && payload.table.cols) || []).map(function (col) {
        return (col && (col.label || col.id)) || "";
      });
      var gvizRows = ((payload.table && payload.table.rows) || []).map(function (row) {
        return ((row && row.c) || []).map(function (cell) {
          if (!cell) return "";
          if (cell.f != null && String(cell.f) !== "") return String(cell.f);
          if (cell.v == null) return "";
          return String(cell.v);
        });
      });
      return [cols].concat(gvizRows);
    }
    return parseCsv(sample);
  }

  function formatOnePrice(part) {
    var text = String(part || "").trim();
    var compact = text.replace(/\s+/g, "");
    if (!text || text === "-" || compact === "상담문의" || compact === "0") return "상담 문의";
    var digits = text
      .replace(/[₩￦원]/g, "")
      .replace(/,/g, "")
      .replace(/\.0+$/, "")
      .trim();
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
          } else if (idx === 3 || idx === 5) {
            val = String(val == null ? "" : val).trim();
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
        statusEl.textContent = "최신 단가를 준비하는 중입니다. 급하시면 010-6558-8977로 문의해 주세요.";
      }
      renderTable();
      return;
    }

    if (statusEl) {
      statusEl.textContent = "최신 단가를 불러오는 중입니다.";
    }

    function applyRows(mapped) {
      if (!mapped || mapped.length < 1) throw new Error("빈 단가표");
      headers = GUIDE_HEADERS.slice();
      rows = mapped;
      live = true;
      if (statusEl) {
        statusEl.textContent = "최신 단가를 보여 드리고 있습니다.";
      }
      renderTable();
    }

    function showGuideRows() {
      live = false;
      headers = GUIDE_HEADERS.slice();
      rows = GUIDE_ROWS.map(function (r) { return r.slice(); });
      if (statusEl) {
        statusEl.textContent = "원료 시세 및 공장 기준 단가 반영";
      }
      renderTable();
    }

    function parseBody(csvText) {
      var mapped = mapSheetRows(tableFromBody(csvText));
      if (!mapped || mapped.length < 1) throw new Error("빈 단가표");
      return mapped;
    }

    function fetchCsv(url) {
      return fetch(url, {
        cache: "no-store",
        credentials: "omit",
        redirect: "follow",
        headers: { "Cache-Control": "no-cache", Pragma: "no-cache" }
      }).then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        var finalUrl = String(res.url || "");
        if (/accounts\.google\.com/i.test(finalUrl)) throw new Error("redirect");
        return res.text();
      }).then(parseBody);
    }

    function readCsv(url) {
      return fetchCsv(withCacheBust(url)).catch(function () {
        return fetchCsv(url);
      });
    }

    function readJsonp(url) {
      return new Promise(function (resolve, reject) {
        var cb = "_noksaekPrice" + Date.now() + Math.floor(Math.random() * 1000);
        var script = document.createElement("script");
        var settled = false;
        function finish(err, data) {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          try { delete window[cb]; } catch (e) { window[cb] = undefined; }
          if (script.parentNode) script.parentNode.removeChild(script);
          if (err) reject(err);
          else resolve(data);
        }
        var timer = window.setTimeout(function () {
          finish(new Error("timeout"));
        }, 10000);
        window[cb] = function (payload) {
          try {
            var table = payload && payload.table;
            if (!table) throw new Error("gviz");
            var cols = (table.cols || []).map(function (col) {
              return (col && (col.label || col.id)) || "";
            });
            var body = (table.rows || []).map(function (row) {
              return ((row && row.c) || []).map(function (cell) {
                if (!cell) return "";
                if (cell.f != null && String(cell.f) !== "") return String(cell.f);
                if (cell.v == null) return "";
                return String(cell.v);
              });
            });
            var mapped = mapSheetRows([cols].concat(body));
            if (!mapped || mapped.length < 1) throw new Error("빈 단가표");
            finish(null, mapped);
          } catch (error) {
            finish(error);
          }
        };
        var cleaned = String(url).replace(/([?&])tqx=[^&]*/gi, "$1").replace(/[?&]$/, "");
        var join = cleaned.indexOf("?") >= 0 ? "&" : "?";
        script.src = cleaned + join + "tqx=" + encodeURIComponent("out:json;responseHandler:" + cb) + "&_ts=" + Date.now();
        script.onerror = function () { finish(new Error("jsonp")); };
        document.head.appendChild(script);
      });
    }

    function tryUrl(url) {
      return readCsv(url).catch(function () {
        if (/gviz\/tq/i.test(url)) return readJsonp(url);
        throw new Error("skip");
      });
    }

    PRICE_CSV_FALLBACKS.reduce(function (prev, url) {
      return prev.catch(function () {
        return tryUrl(url);
      });
    }, Promise.reject()).then(applyRows).catch(showGuideRows);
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