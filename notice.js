/* 공지사항 탭: Apps Script 웹 앱 JSONP (notices)
   1행: 표시여부, 공지ID, 제목, 내용
   표시여부는 ON 일 때만 홈·단가표 공지 영역에 표시합니다.
*/
const NOTICE_APP_URL = "https://script.google.com/macros/s/AKfycbxHFJGnp4CAZteUSyFlTuPv757sf_BPFfgWjZoBfG0UzW3B0ps4kDkgphQS1YsK3V1Lqw/exec";
const NOTICE_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQF7utkvZ4H0FYWZHM1q2QQaUyod9v8z3TVxkboJ5-KSSdu0OZnNgQomxyVW1iESnQ2jElR3R3jO_xE/pub?gid=1213214096&single=true&output=csv";

(function () {
  "use strict";

  var HIDE_KEY = "noksaekfood.notice.hide";
  var SESSION_KEY = "noksaekfood.notice.closed";
  var PRICE_LEAD = "당사는 정직한 가격으로 함께 상생하기 위해 실시간 합리적인 납품가를 투명하게 공개합니다.";
  var PRICE_BASIS = "원료 시세 및 공장 기준 단가 반영";
  var FALLBACK = {
    id: "default-notice",
    title: "실시간 납품단가 안내",
    body: PRICE_BASIS + "\n업소용 단가와 규격, 샘플, OEM은 문의로 안내합니다.\n전화 010-6558-8977 · 실시간 단가는 단가표에서 확인하실 수 있습니다."
  };

  var root = document.getElementById("site-notice");
  var current = FALLBACK;
  var wired = false;

  shutNotice(root);
  window.noksaekApplyNotices = applyNoticePayload;

  loadAppJsonp()
    .then(applyNoticePayload)
    .catch(function () {
      return loadCsvNotice().then(function (notice) {
        applyNoticeList(notice && isOn(notice.visible) && notice.title ? [notice] : []);
      });
    })
    .catch(function () {
      applyNoticeList([]);
    });

  function sheetReady(url) {
    var value = String(url || "").trim();
    return /^https?:\/\//i.test(value) && value.indexOf("여기에_") === -1;
  }

  function isOn(value) {
    return String(value || "").trim().toUpperCase() === "ON";
  }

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
    return tableRows;
  }

  function columnIndex(headers, name) {
    var target = String(name || "").replace(/\s/g, "").toLowerCase();
    for (var i = 0; i < headers.length; i++) {
      if (String(headers[i]).replace(/\s/g, "").toLowerCase() === target) return i;
    }
    return -1;
  }

  function cell(row, index) {
    if (index < 0 || !row || index >= row.length) return "";
    return String(row[index] || "").trim();
  }

  function parseNotice(text) {
    var rows = parseCsv(text).filter(function (row) {
      return row.some(function (value) { return String(value).trim() !== ""; });
    });
    if (rows.length < 2) return null;
    var headers = rows[0];
    var data = rows[1];
    var visibleIndex = columnIndex(headers, "표시여부");
    var idIndex = columnIndex(headers, "공지ID");
    var titleIndex = columnIndex(headers, "제목");
    var bodyIndex = columnIndex(headers, "내용");
    if (visibleIndex < 0 || idIndex < 0 || titleIndex < 0 || bodyIndex < 0) return null;
    return {
      visible: cell(data, visibleIndex),
      id: cell(data, idIndex),
      title: cell(data, titleIndex),
      body: cell(data, bodyIndex)
    };
  }

  function ensureRoot() {
    if (root && root.isConnected) return root;
    root = document.getElementById("site-notice");
    if (root) return root;
    root = document.createElement("div");
    root.id = "site-notice";
    root.className = "notice-modal";
    root.innerHTML = '<div class="notice-backdrop" data-notice-close></div>'
      + '<div class="notice-dialog" role="dialog" aria-modal="true" aria-labelledby="notice-title">'
      + '<div class="notice-head"><div><p class="notice-kicker">공지</p><h2 id="notice-title"></h2></div>'
      + '<button class="notice-x" type="button" aria-label="닫기">×</button></div>'
      + '<div class="notice-body"></div>'
      + '<div class="notice-foot"><label class="notice-today"><input class="notice-check" type="checkbox"><span>오늘 하루 보지 않기</span></label>'
      + '<a class="notice-confirm" href="./price.html">확인</a></div></div>';
    document.body.appendChild(root);
    return root;
  }

  function isPriceNotice(title) {
    return /납품단가|단가/.test(String(title || ""));
  }

  function polishBody(text) {
    var value = String(text || "").replace(/\\n/g, "\n").replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
    var compact = value.replace(/\s+/g, "");
    if (!compact) return PRICE_BASIS;
    if (/연습|테스트|임시|밤12시/.test(compact) && compact.length <= 40) return PRICE_BASIS;
    return value;
  }

  function fillBody(container, title, text) {
    container.textContent = "";
    if (isPriceNotice(title)) {
      var lead = document.createElement("p");
      lead.className = "notice-lead";
      lead.textContent = PRICE_LEAD;
      container.appendChild(lead);
    }
    var normalized = polishBody(text);
    var paragraph = document.createElement("p");
    paragraph.className = "notice-copy";
    var parts = normalized.split(/(\n|\|)/);
    parts.forEach(function (part) {
      if (part === "\n" || part === "|") paragraph.appendChild(document.createElement("br"));
      else if (part) paragraph.appendChild(document.createTextNode(part));
    });
    container.appendChild(paragraph);
  }

  function showNotice(notice) {
    var modal = ensureRoot();
    current = {
      id: String(notice.id || ""),
      title: String(notice.title || ""),
      body: polishBody(notice.body)
    };
    var heading = modal.querySelector("#notice-title");
    var body = modal.querySelector(".notice-body");
    if (heading) heading.textContent = current.title;
    if (body) fillBody(body, current.title, current.body);
    wire(modal);
    document.body.appendChild(modal);
    modal.classList.add("is-open");
    modal.removeAttribute("hidden");
    modal.style.display = "flex";
    modal.style.zIndex = "9999";
    document.body.classList.add("is-locked");
    var closeX = modal.querySelector(".notice-x");
    if (closeX) closeX.focus();
  }

  function shutNotice(node) {
    var modal = node || root;
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.removeAttribute("hidden");
    modal.style.display = "none";
    if (!document.querySelector(".site-header.is-open")) {
      document.body.classList.remove("is-locked");
    }
  }

  function wire(modal) {
    if (wired) return;
    wired = true;
    var backdrop = modal.querySelector(".notice-backdrop");
    var dialog = modal.querySelector(".notice-dialog");
    var closeX = modal.querySelector(".notice-x");
    var checkbox = modal.querySelector(".notice-check");
    var confirmBtn = modal.querySelector(".notice-confirm");

    function closeNotice() {
      if (checkbox && checkbox.checked) {
        try {
          localStorage.setItem(HIDE_KEY, JSON.stringify({
            id: current.id,
            day: todayKey()
          }));
        } catch (error) { /* 저장을 못 해도 이번 화면은 닫습니다 */ }
      }
      try { sessionStorage.setItem(SESSION_KEY, current.id); } catch (error) { /* 같은 방문 동안만 기억 */ }
      shutNotice(modal);
    }

    if (closeX) closeX.addEventListener("click", closeNotice);
    if (confirmBtn) confirmBtn.addEventListener("click", function () {
      if (checkbox && checkbox.checked) {
        try {
          localStorage.setItem(HIDE_KEY, JSON.stringify({
            id: current.id,
            day: todayKey()
          }));
        } catch (error) { /* 저장을 못 해도 단가표로 이동합니다 */ }
      }
      try { sessionStorage.setItem(SESSION_KEY, current.id); } catch (error) { /* 같은 방문 동안만 기억 */ }
    });
    if (backdrop) backdrop.addEventListener("click", closeNotice);
    if (dialog) {
      dialog.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
          event.preventDefault();
          closeNotice();
          return;
        }
        if (event.key !== "Tab") return;
        var items = [closeX, checkbox, confirmBtn].filter(Boolean);
        if (!items.length) return;
        var first = items[0];
        var last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      });
    }
  }

  function todayKey() {
    var date = new Date();
    var month = String(date.getMonth() + 1);
    var day = String(date.getDate());
    if (month.length < 2) month = "0" + month;
    if (day.length < 2) day = "0" + day;
    return date.getFullYear() + "-" + month + "-" + day;
  }

  function hiddenForToday(id) {
    try {
      var saved = JSON.parse(localStorage.getItem(HIDE_KEY) || "null");
      return !!(saved && String(saved.id) === String(id) && saved.day === todayKey());
    } catch (error) {
      return false;
    }
  }

  function closedThisVisit(id) {
    try {
      return sessionStorage.getItem(SESSION_KEY) === String(id);
    } catch (error) {
      return false;
    }
  }

  function parseOnNotices(grid) {
    if (!grid) return [];
    if (!Array.isArray(grid)) return [];
    if (!grid.length) return [];
    if (!Array.isArray(grid[0])) {
      return grid.map(function (row) {
        return {
          visible: String(row && (row["표시여부"] || row.visible) || "").trim(),
          id: String(row && (row["공지ID"] || row.id) || "").trim(),
          title: String(row && (row["제목"] || row.title) || "").trim(),
          body: String(row && (row["내용"] || row.body) || "").trim()
        };
      }).filter(function (notice) {
        return isOn(notice.visible) && notice.title;
      });
    }
    var rows = grid.filter(function (row) {
      return Array.isArray(row) && row.some(function (value) { return String(value).trim() !== ""; });
    });
    if (rows.length < 2) return [];
    var headers = rows[0];
    var visibleIndex = columnIndex(headers, "표시여부");
    var idIndex = columnIndex(headers, "공지ID");
    var titleIndex = columnIndex(headers, "제목");
    var bodyIndex = columnIndex(headers, "내용");
    if (visibleIndex < 0) visibleIndex = 0;
    if (idIndex < 0) idIndex = 1;
    if (titleIndex < 0) titleIndex = 2;
    if (bodyIndex < 0) bodyIndex = 3;
    var list = [];
    for (var i = 1; i < rows.length; i++) {
      var notice = {
        visible: cell(rows[i], visibleIndex),
        id: cell(rows[i], idIndex),
        title: cell(rows[i], titleIndex),
        body: cell(rows[i], bodyIndex)
      };
      if (isOn(notice.visible) && notice.title) list.push(notice);
    }
    return list;
  }

  function fillBoardCopy(paragraph, text) {
    paragraph.textContent = "";
    var normalized = String(text || "").replace(/\\n/g, "\n").replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
    var parts = normalized.split(/(\n|\|)/);
    parts.forEach(function (part) {
      if (part === "\n" || part === "|") paragraph.appendChild(document.createElement("br"));
      else if (part) paragraph.appendChild(document.createTextNode(part));
    });
  }

  function renderSheetBoards(list) {
    var boards = document.querySelectorAll("[data-sheet-notice]");
    for (var i = 0; i < boards.length; i++) {
      var board = boards[i];
      var mount = board.querySelector("[data-sheet-notice-list]") || board;
      mount.textContent = "";
      if (!list.length) {
        board.hidden = true;
        continue;
      }
      board.hidden = false;
      list.forEach(function (notice) {
        var item = document.createElement("article");
        item.className = "sheet-notice-item";
        var heading = document.createElement("h3");
        heading.textContent = notice.title;
        var copy = document.createElement("p");
        fillBoardCopy(copy, notice.body);
        item.appendChild(heading);
        item.appendChild(copy);
        mount.appendChild(item);
      });
    }
  }

  function applyNoticeList(list) {
    renderSheetBoards(list);
    var first = list[0];
    if (!first || !first.title) {
      shutNotice(root);
      return;
    }
    if (hiddenForToday(first.id) || closedThisVisit(first.id)) {
      shutNotice(root);
      return;
    }
    showNotice(first);
  }

  function applyNoticePayload(payload) {
    applyNoticeList(parseOnNotices(payload && payload.notices));
  }

  function loadAppJsonp() {
    return new Promise(function (resolve, reject) {
      if (!sheetReady(NOTICE_APP_URL)) {
        reject(new Error("url"));
        return;
      }
      var cb = "_noksaekNotice" + Date.now() + Math.floor(Math.random() * 1000);
      var script = document.createElement("script");
      var settled = false;
      var url = NOTICE_APP_URL + "?callback=" + encodeURIComponent(cb) + "&_t=" + Date.now();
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
      }, 8000);
      window[cb] = function (payload) {
        finish(null, payload);
      };
      script.src = url;
      script.onerror = function () { finish(new Error("jsonp")); };
      (document.body || document.head).appendChild(script);
    });
  }

  function loadCsvNotice() {
    if (!sheetReady(NOTICE_CSV_URL)) return Promise.reject(new Error("url"));
    return fetch(NOTICE_CSV_URL, { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("status");
        return response.text();
      })
      .then(function (text) {
        var sample = String(text || "").replace(/^\uFEFF/, "").trim();
        if (!sample || sample.charAt(0) === "<") throw new Error("html");
        var notice = parseNotice(sample);
        if (!notice) throw new Error("parse");
        return notice;
      });
  }
})();
