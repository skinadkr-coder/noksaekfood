/* 공지 팝업 — 아래 객체만 고치면 됩니다.
   enabled를 false로 두면 팝업을 띄우지 않습니다.
   id, title, body 중 하나라도 바꾸면, 이전에 숨긴 방문자에게도 다시 보입니다.
*/
var SITE_NOTICE = {
  enabled: true,
  id: "2026-12-06-supply",
  title: "납품·단가 안내",
  body: [
    "업소용 단가와 규격, 샘플, OEM은 문의로 안내합니다.",
    "전화 010-6558-8977 · 실시간 단가는 단가표에서 확인하실 수 있습니다."
  ]
};

(function () {
  "use strict";

  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector("#site-nav");
  var dim = document.querySelector(".nav-dim");
  var drawerClose = document.querySelector(".app-drawer-close");
  var page = document.body.getAttribute("data-page") || "";

  document.querySelectorAll("[data-back]").forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      var sameOrigin = false;
      try {
        sameOrigin = document.referrer && new URL(document.referrer).origin === location.origin;
      } catch (error) {
        sameOrigin = false;
      }
      if (sameOrigin && history.length > 1) {
        history.back();
        return;
      }
      var category = "";
      try {
        category = new URLSearchParams(location.search).get("category") || "";
      } catch (error) {
        category = "";
      }
      location.href = category ? "./products.html" : "./index.html";
    });
  });

  document.querySelectorAll("[data-nav]").forEach(function (link) {
    if (link.getAttribute("data-nav") === page) {
      link.classList.add("is-active");
      link.setAttribute("aria-current", "page");
    }
  });

  function closeMenu() {
    if (!header || !toggle) return;
    header.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    var label = toggle.querySelector(".sr-only");
    if (label) label.textContent = "메뉴 열기";
    if (dim) dim.hidden = true;
    document.body.classList.remove("is-locked");
  }

  function openMenu() {
    header.classList.add("is-open");
    toggle.setAttribute("aria-expanded", "true");
    var label = toggle.querySelector(".sr-only");
    if (label) label.textContent = "메뉴 닫기";
    if (dim) dim.hidden = false;
    document.body.classList.add("is-locked");
    if (drawerClose) drawerClose.focus();
  }

  if (toggle && nav && header) {
    toggle.addEventListener("click", function () {
      if (header.classList.contains("is-open")) closeMenu();
      else openMenu();
    });

    if (drawerClose) {
      drawerClose.addEventListener("click", function () {
        closeMenu();
        toggle.focus();
      });
    }

    if (dim) {
      dim.addEventListener("click", function () {
        closeMenu();
        toggle.focus();
      });
    }

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        setTimeout(closeMenu, 0);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && header.classList.contains("is-open")) {
        closeMenu();
        toggle.focus();
      }
    });

    document.addEventListener("click", function (event) {
      if (!header.contains(event.target)) closeMenu();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 980) closeMenu();
    });
  }

  document.querySelectorAll("[data-app-back]").forEach(function (link) {
    link.addEventListener("click", function (event) {
      if (window.history.length > 1) {
        event.preventDefault();
        window.history.back();
      }
    });
  });

  var dialog = document.getElementById("lightbox");
  if (dialog) {
    var full = dialog.querySelector("img");
    var caption = dialog.querySelector("figcaption");
    var closer = dialog.querySelector(".lightbox-close");

    document.addEventListener("click", function (event) {
      var trigger = event.target.closest("[data-lightbox]");
      if (!trigger) return;
      var source = trigger.getAttribute("data-lightbox");
      var img = trigger.querySelector("img");
      full.src = source;
      full.alt = trigger.getAttribute("data-alt") || (img ? img.alt : "");
      caption.textContent = trigger.getAttribute("data-caption") || "";
      if (typeof dialog.showModal === "function") dialog.showModal();
    });

    if (closer) closer.addEventListener("click", function () { dialog.close(); });

    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) dialog.close();
    });

    dialog.addEventListener("close", function () {
      full.removeAttribute("src");
    });
  }

  var catalog = document.getElementById("catalog-body");
  if (catalog) {
    var rows = Array.prototype.slice.call(catalog.querySelectorAll("tr"));
    var originButtons = Array.prototype.slice.call(document.querySelectorAll("[data-origin-filter]"));
    var grindButtons = Array.prototype.slice.call(document.querySelectorAll("[data-grind-filter]"));
    var empty = document.getElementById("catalog-empty");
    var count = document.getElementById("catalog-count");
    var wrap = document.getElementById("catalog-wrap");
    var originLabel = { all: "", domestic: "국내산 100%", import: "엄선 수입산" };
    var grindLabel = { all: "", kimchi: "김치용", hansik: "한식용", jang: "장용", chinese: "중식용", vietnam: "베트남 장용" };
    var hashOrigin = { domestic: "domestic", import: "import", china: "import" };
    var hashGrind = { kimchi: "kimchi", coarse: "kimchi", hansik: "hansik", cook: "hansik", mid: "hansik", jang: "jang", fine: "jang", dadaegi: "jang", chinese: "chinese", vietnam: "vietnam" };
    var categoryMap = {
      kimchi: "kimchi",
      hansik: "hansik",
      korean: "hansik",
      cooking: "hansik",
      cook: "hansik",
      jang: "jang",
      jangyong: "jang",
      dadaegi: "jang",
      fine: "jang",
      chinese: "chinese",
      china: "chinese",
      vietnam: "vietnam",
      vn: "vietnam",
      all: "all"
    };
    var categoryTitle = {
      kimchi: "김치용 품목",
      hansik: "한식용 품목",
      jang: "장용 품목",
      chinese: "중식용 품목",
      vietnam: "베트남 장용 품목",
      all: "전체 품목"
    };
    var categoryLead = {
      kimchi: "배추김치, 겉절이, 깍두기처럼 고추 결이 살아야 하는 양념입니다. 기본맛, 청양, 매운맛으로 나뉩니다.",
      hansik: "한식당과 식자재의 무침, 볶음, 찌개에 맞춘 기본 한식 조리용입니다. 기본맛, 청양, 매운맛으로 나뉩니다.",
      jang: "다대기, 양념장, 소스, 장류처럼 색과 농도, 풀림이 중요한 배합용입니다. 기본맛, 청양, 매운맛으로 나뉩니다.",
      chinese: "중식 요리, 중식 소스, 볶음 요리에 맞춘 용도입니다. 기본맛, 청양, 매운맛으로 나뉩니다.",
      vietnam: "현장에서 베트남 장용 또는 베트남 미분으로 부르는 고매운맛 전용 라인입니다.",
      all: "김치용·한식용·장용·중식용과 베트남 장용(미분)입니다. 원산지와 용도를 누르면 목록이 바로 걸러집니다."
    };

    function setPressed(buttons, attr, value) {
      buttons.forEach(function (button) {
        var on = button.getAttribute(attr) === value;
        button.classList.toggle("is-active", on);
        button.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }

    function selected(buttons, attr) {
      var value = "all";
      buttons.forEach(function (button) {
        if (button.classList.contains("is-active")) value = button.getAttribute(attr) || "all";
      });
      return value;
    }

    function applyCatalog() {
      var origin = selected(originButtons, "data-origin-filter");
      var grind = selected(grindButtons, "data-grind-filter");
      var visible = 0;

      rows.forEach(function (row) {
        var matchOrigin = origin === "all" || row.getAttribute("data-origin") === origin;
        var matchGrind = grind === "all" || row.getAttribute("data-grind") === grind;
        var show = matchOrigin && matchGrind;
        row.hidden = !show;
        if (show) visible += 1;
      });

      if (count) {
        var parts = [];
        if (originLabel[origin]) parts.push(originLabel[origin]);
        if (grindLabel[grind]) parts.push(grindLabel[grind]);
        var prefix = parts.length ? parts.join(" · ") + " " : "";
        count.textContent = prefix + visible + "개 품목";
      }
      if (empty) empty.hidden = visible !== 0;
      if (wrap) wrap.hidden = visible === 0;
      syncCategoryHeading();
    }

    function queryCategory() {
      var value = "";
      try {
        value = new URLSearchParams(location.search).get("category") || "";
      } catch (error) {
        value = "";
      }
      return categoryMap[value] || "";
    }

    function syncCategoryHeading() {
      if (!document.documentElement.classList.contains("is-category")) return;
      var grind = selected(grindButtons, "data-grind-filter");
      var title = document.getElementById("catalog-title");
      var lead = document.getElementById("catalog-lead");
      if (title && categoryTitle[grind]) title.textContent = categoryTitle[grind];
      if (lead && categoryLead[grind]) lead.textContent = categoryLead[grind];
      if (categoryTitle[grind]) document.title = categoryTitle[grind] + " | 고수표 · 녹색푸드";
    }

    function clearHash() {
      if (!location.hash) return;
      history.replaceState(null, "", location.pathname + location.search);
    }

    function bindGroup(buttons, attr) {
      buttons.forEach(function (button) {
        button.addEventListener("click", function () {
          setPressed(buttons, attr, button.getAttribute(attr));
          applyCatalog();
          clearHash();
        });
      });
    }

    function scrollToSection(el) {
      if (!el) return;
      var header = document.querySelector(".site-header");
      var offset = (header ? header.offsetHeight : 76) + 18;
      var top = el.getBoundingClientRect().top + window.pageYOffset - offset;
      window.scrollTo(0, Math.max(0, top));
    }

    function jumpTarget() {
      var hash = (location.hash || "").replace("#", "");
      var known = hash === "" || hash === "catalog" || hash === "oem" || hash === "supply" || hashOrigin[hash] || hashGrind[hash];
      if (known) {
        setPressed(originButtons, "data-origin-filter", hashOrigin[hash] || "all");
        setPressed(grindButtons, "data-grind-filter", hashGrind[hash] || "all");
      }
      if (hash === "oem" || hash === "supply") return document.getElementById("supply");
      if (hashOrigin[hash] || hashGrind[hash] || hash === "catalog") return document.getElementById("catalog");
      return null;
    }

    bindGroup(originButtons, "data-origin-filter");
    bindGroup(grindButtons, "data-grind-filter");

    document.querySelectorAll("[data-grind-jump]").forEach(function (link) {
      link.addEventListener("click", function (event) {
        var grind = link.getAttribute("data-grind-jump");
        var origin = link.getAttribute("data-origin-jump");
        var catalogSection = document.getElementById("catalog");
        if (catalogSection) event.preventDefault();
        clearHash();
        if (grind) {
          setPressed(grindButtons, "data-grind-filter", grind);
          if (!origin) setPressed(originButtons, "data-origin-filter", "all");
        }
        if (origin) setPressed(originButtons, "data-origin-filter", origin);
        applyCatalog();
        if (catalogSection) scrollToSection(catalogSection);
      });
    });

    var openedCategory = queryCategory();
    if (openedCategory) {
      document.documentElement.classList.add("is-category");
      setPressed(originButtons, "data-origin-filter", "all");
      setPressed(grindButtons, "data-grind-filter", openedCategory);
      applyCatalog();
      window.scrollTo(0, 0);
      window.addEventListener("load", function () { window.scrollTo(0, 0); });
    } else {
      var initialJump = jumpTarget();
      applyCatalog();
      if (initialJump) {
        scrollToSection(initialJump);
        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(function () { scrollToSection(initialJump); });
        }
      }
    }

    window.addEventListener("hashchange", function () {
      var next = jumpTarget();
      applyCatalog();
      if (next) scrollToSection(next);
    });
  }

  var form = document.getElementById("inquiry-form");
  if (form) {
    var result = document.getElementById("form-result");
    var resultBody = document.getElementById("form-result-body");
    var mailLink = document.getElementById("form-mail");
    var copyBtn = document.getElementById("form-copy");
    var composed = "";

    function fieldError(input, message) {
      var wrap = input.closest(".field") || input.closest(".check-field");
      var slot = wrap ? wrap.querySelector(".field-error") : null;
      input.setAttribute("aria-invalid", message ? "true" : "false");
      if (slot) slot.textContent = message || "";
      return !message;
    }

    function validate() {
      var ok = true;
      var company = form.company;
      var name = form.name;
      var phone = form.phone;
      var email = form.email;
      var type = form.type;
      var message = form.message;
      var agree = form.agree;
      var phoneOk = /^0\d{8,10}$/.test(phone.value.replace(/\D/g, ""));
      var emailOk = !email.value.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());

      ok = fieldError(company, company.value.trim() ? "" : "업체명을 입력해 주세요.") && ok;
      ok = fieldError(name, name.value.trim() ? "" : "담당자명을 입력해 주세요.") && ok;
      ok = fieldError(phone, phoneOk ? "" : "전화번호를 확인해 주세요. 예: 010-6558-8977") && ok;
      ok = fieldError(email, emailOk ? "" : "이메일 형식을 확인해 주세요.") && ok;
      ok = fieldError(type, type.value ? "" : "문의 유형을 선택해 주세요.") && ok;
      ok = fieldError(message, message.value.trim() ? "" : "문의 내용을 입력해 주세요.") && ok;
      ok = fieldError(agree, agree.checked ? "" : "문의 응대를 위한 개인정보 수집에 동의해 주세요.") && ok;
      return ok;
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!validate()) {
        var invalid = form.querySelector("[aria-invalid='true']");
        if (invalid) invalid.focus();
        result.hidden = true;
        return;
      }

      var data = new FormData(form);
      var lines = [
        "고수표(녹색푸드) 홈페이지 문의",
        "문의 유형: " + data.get("type"),
        "업체명: " + data.get("company").trim(),
        "담당자: " + data.get("name").trim(),
        "연락처: " + data.get("phone").trim(),
        "이메일: " + (data.get("email").trim() || "-"),
        "관심 품목: " + (data.get("item") || "-"),
        "희망 수량·규격: " + (data.get("amount").trim() || "-"),
        "",
        data.get("message").trim()
      ];
      composed = lines.join("\n");
      var subject = "[고수표] " + data.get("type") + " - " + data.get("company").trim();
      var href = "mailto:skinadkr@gmail.com?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(composed);
      resultBody.textContent = composed;
      mailLink.href = href;
      result.hidden = false;
      result.scrollIntoView({ behavior: "smooth", block: "nearest" });
      window.location.href = href;
    });

    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        var done = function () { copyBtn.textContent = "내용을 복사했습니다"; };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(composed).then(done).catch(function () {
            resultBody.focus();
          });
        }
      });
    }
  }

  var copyToast = document.getElementById("copy-toast");
  var copyTimer = 0;

  function showCopyToast() {
    if (!copyToast) return;
    copyToast.hidden = false;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(function () {
      copyToast.hidden = true;
    }, 2200);
  }

  function copyAddress(address) {
    function fallback() {
      var field = document.createElement("textarea");
      field.value = address;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.left = "-9999px";
      document.body.appendChild(field);
      field.select();
      try { document.execCommand("copy"); } catch (error) { /* 클립보드를 열 수 없으면 안내만 유지 */ }
      document.body.removeChild(field);
      showCopyToast();
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(address).then(showCopyToast).catch(fallback);
    } else {
      fallback();
    }
  }

  document.querySelectorAll(".email-copy").forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      copyAddress(link.getAttribute("data-email") || "skinadkr@gmail.com");
    });
  });
})();

(function () {
  "use strict";

  var notice = window.SITE_NOTICE;
  if (!notice || notice.enabled === false) return;

  var title = String(notice.title || "").trim();
  var paragraphs = noticeParagraphs(notice.body);
  if (!title || !paragraphs.length) return;

  var hideKey = "noksaekfood.notice.hide";
  var sessionKey = "noksaekfood.notice.closed";
  var mark = noticeStamp(notice.id, title, paragraphs);
  if (hiddenForToday(hideKey, mark) || closedThisVisit(sessionKey, mark)) return;

  var root = document.createElement("div");
  root.className = "notice-modal";
  root.hidden = true;

  var backdrop = document.createElement("div");
  backdrop.className = "notice-backdrop";

  var dialog = document.createElement("div");
  dialog.className = "notice-dialog";
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-labelledby", "notice-title");

  var head = document.createElement("div");
  head.className = "notice-head";

  var headingWrap = document.createElement("div");
  var kicker = document.createElement("p");
  kicker.className = "notice-kicker";
  kicker.textContent = "공지";
  var heading = document.createElement("h2");
  heading.id = "notice-title";
  heading.textContent = title;
  headingWrap.appendChild(kicker);
  headingWrap.appendChild(heading);

  var closeX = document.createElement("button");
  closeX.type = "button";
  closeX.className = "notice-x";
  closeX.setAttribute("aria-label", "닫기");
  closeX.textContent = "×";

  head.appendChild(headingWrap);
  head.appendChild(closeX);

  var body = document.createElement("div");
  body.className = "notice-body";
  paragraphs.forEach(function (text) {
    var p = document.createElement("p");
    p.textContent = text;
    body.appendChild(p);
  });

  var foot = document.createElement("div");
  foot.className = "notice-foot";

  var label = document.createElement("label");
  label.className = "notice-today";
  var checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "notice-check";
  var labelText = document.createElement("span");
  labelText.textContent = "오늘 하루 보지 않기";
  label.appendChild(checkbox);
  label.appendChild(labelText);

  var confirmBtn = document.createElement("button");
  confirmBtn.type = "button";
  confirmBtn.className = "notice-confirm";
  confirmBtn.textContent = "확인";

  foot.appendChild(label);
  foot.appendChild(confirmBtn);
  dialog.appendChild(head);
  dialog.appendChild(body);
  dialog.appendChild(foot);
  root.appendChild(backdrop);
  root.appendChild(dialog);
  document.body.appendChild(root);

  var lastFocus = null;

  function openNotice() {
    lastFocus = document.activeElement;
    root.hidden = false;
    document.body.classList.add("is-locked");
    closeX.focus();
  }

  function closeNotice() {
    if (checkbox.checked) {
      try {
        localStorage.setItem(hideKey, JSON.stringify({
          stamp: mark,
          day: todayKey(),
          id: String(notice.id || "")
        }));
      } catch (error) { /* 저장을 못 해도 이번 화면은 닫습니다 */ }
    }
    try { sessionStorage.setItem(sessionKey, mark); } catch (error) { /* 같은 방문 동안만 기억 */ }
    root.hidden = true;
    if (!document.querySelector(".site-header.is-open")) {
      document.body.classList.remove("is-locked");
    }
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  closeX.addEventListener("click", closeNotice);
  confirmBtn.addEventListener("click", closeNotice);
  backdrop.addEventListener("click", closeNotice);

  dialog.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeNotice();
      return;
    }
    if (event.key !== "Tab") return;
    var items = [closeX, checkbox, confirmBtn];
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

  openNotice();

  function noticeParagraphs(value) {
    if (Array.isArray(value)) {
      return value.map(function (item) { return String(item || "").trim(); }).filter(Boolean);
    }
    return String(value || "").split(/\n{2,}/).map(function (item) {
      return item.trim();
    }).filter(Boolean);
  }

  function noticeStamp(id, headingText, lines) {
    return String(id || "") + "\n" + headingText + "\n" + lines.join("\n");
  }

  function todayKey() {
    var date = new Date();
    var month = String(date.getMonth() + 1);
    var day = String(date.getDate());
    if (month.length < 2) month = "0" + month;
    if (day.length < 2) day = "0" + day;
    return date.getFullYear() + "-" + month + "-" + day;
  }

  function hiddenForToday(key, stamp) {
    try {
      var saved = JSON.parse(localStorage.getItem(key) || "null");
      return !!(saved && saved.stamp === stamp && saved.day === todayKey());
    } catch (error) {
      return false;
    }
  }

  function closedThisVisit(key, stamp) {
    try {
      return sessionStorage.getItem(key) === stamp;
    } catch (error) {
      return false;
    }
  }
})();
