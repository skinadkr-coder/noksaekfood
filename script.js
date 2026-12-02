(function () {
  "use strict";

  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector("#site-nav");
  var page = document.body.getAttribute("data-page") || "";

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
    document.body.classList.remove("is-locked");
  }

  function openMenu() {
    header.classList.add("is-open");
    toggle.setAttribute("aria-expanded", "true");
    var label = toggle.querySelector(".sr-only");
    if (label) label.textContent = "메뉴 닫기";
    document.body.classList.add("is-locked");
  }

  if (toggle && nav && header) {
    toggle.addEventListener("click", function () {
      if (header.classList.contains("is-open")) closeMenu();
      else openMenu();
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        setTimeout(closeMenu, 0);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeMenu();
    });

    document.addEventListener("click", function (event) {
      if (!header.contains(event.target)) closeMenu();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 980) closeMenu();
    });
  }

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

  var grid = document.getElementById("product-grid");
  if (grid) {
    var cards = Array.prototype.slice.call(grid.querySelectorAll(".product-card"));
    var search = document.getElementById("product-search");
    var empty = document.getElementById("product-empty");
    var count = document.getElementById("product-count");
    var buttons = Array.prototype.slice.call(document.querySelectorAll(".filter-btn"));

    function normalize(value) {
      return (value || "").toLowerCase().replace(/\s+/g, "");
    }

    function applyFilter() {
      var active = document.querySelector(".filter-btn.is-active");
      var category = active ? active.getAttribute("data-filter") : "all";
      var query = normalize(search ? search.value : "");
      var visible = 0;

      cards.forEach(function (card) {
        var cats = (card.getAttribute("data-category") || "").split(/\s+/);
        var hay = normalize(card.getAttribute("data-search"));
        var matchCat = category === "all" || cats.indexOf(category) !== -1;
        var matchQuery = !query || hay.indexOf(query) !== -1;
        var show = matchCat && matchQuery;
        card.hidden = !show;
        if (show) visible += 1;
      });

      if (count) {
        count.textContent = visible ? visible + "개 품목" : "검색 결과가 없습니다";
      }
      if (empty) empty.hidden = visible !== 0;
    }

    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        buttons.forEach(function (other) {
          other.classList.remove("is-active");
          other.setAttribute("aria-pressed", "false");
        });
        button.classList.add("is-active");
        button.setAttribute("aria-pressed", "true");
        applyFilter();
      });
    });

    if (search) search.addEventListener("input", applyFilter);
    applyFilter();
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
      ok = fieldError(phone, phoneOk ? "" : "전화번호를 확인해 주세요. 예: 010-2249-5554") && ok;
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
      var href = "mailto:green_market01@naver.com?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(composed);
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
      copyAddress(link.getAttribute("data-email") || "green_market01@naver.com");
    });
  });
})();
