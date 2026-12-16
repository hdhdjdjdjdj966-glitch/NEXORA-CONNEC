// NEXORA CONNECT — navigation, page refresh, and guide link fixes.
(function () {
  "use strict";

  // Clean up the stray literal "\n" text that sat between </head> and <body>.
  Array.prototype.slice.call(document.body.childNodes).forEach(function (node) {
    if (node.nodeType === 3 && node.nodeValue.trim() === "\\n") node.parentNode.removeChild(node);
  });

  // The project's sb_publishable_ key is rejected by the Supabase gateway
  // ("Invalid API key") while the legacy public anon client key is accepted.
  // Both are public browser keys; no privileged secret is stored here.
  var REJECTED_PUBLIC_KEY = "sb_publishable_T3tUbLp25AUUuWWO25CbOw_iw6YDWN2";
  var WORKING_PUBLIC_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVlZGp2ZW5pcmxscGN3YWFzYmpuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxMTIwMzEsImV4cCI6MjExMjY4ODAzMX0.2FYRkMz1N85Mnl6n8QfZ3PTAIRT98SkqGAoUYEeFKvw";
  var SUPABASE_ORIGIN = "https://eedjvenirllpcwaasbjn.supabase.co/";
  var nativeFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    try {
      var url = typeof input === "string" ? input : (input && input.url) || "";
      if (url.indexOf(SUPABASE_ORIGIN) === 0 && init && init.headers) {
        var headers = {};
        Object.keys(init.headers).forEach(function (name) { headers[name] = init.headers[name]; });
        if (headers.apikey === REJECTED_PUBLIC_KEY) headers.apikey = WORKING_PUBLIC_KEY;
        if (headers.Authorization === "Bearer " + REJECTED_PUBLIC_KEY) headers.Authorization = "Bearer " + WORKING_PUBLIC_KEY;
        init = Object.assign({}, init, { headers: headers });
      }
    } catch (error) {}
    return nativeFetch(input, init);
  };

  function currentPage() {
    var active = document.querySelector(".nav-link.active");
    return active ? active.getAttribute("data-page") : "overview";
  }

  function allowedPage(page) {
    if (page === "guide") return true;
    return Array.prototype.some.call(document.querySelectorAll(".nav-link"), function (link) {
      return link.getAttribute("data-page") === page;
    });
  }

  function routeFromHash() {
    var route = window.location.hash.replace(/^#/, "");
    return allowedPage(route) ? route : "overview";
  }

  // Wrap showPage to keep the URL hash in sync and support Back/Forward.
  var baseShowPage = window.showPage;
  if (typeof baseShowPage === "function") {
    window.showPage = function (page, fromHistory) {
      baseShowPage.call(this, page, fromHistory);
      var addButton = document.getElementById("genericAddBtn");
      if (addButton && page === "guide") addButton.classList.add("hidden");
      if (page === "guide") {
        var host = document.getElementById("genericContent");
        if (host) {
          Array.prototype.forEach.call(host.querySelectorAll("a[href^='docs/']"), function (link) {
            var relative = link.getAttribute("href");
            link.href = "https://github.com/rhvx13/NEXORA-CONNECT/blob/main/" + relative;
            link.target = "_blank";
            link.rel = "noopener";
          });
        }
      }
      if (!fromHistory && window.location.hash !== "#" + page) {
        try { history.pushState(null, "", "#" + page); } catch (error) {}
      }
    };
  }

  // After workspace data loads, refresh the page the user is looking at.
  var baseLoad = window.nxLoad;
  if (typeof baseLoad === "function") {
    window.nxLoad = async function () {
      var result = await baseLoad.apply(this, arguments);
      try {
        var signedIn = !document.getElementById("nxSignOut").classList.contains("hidden");
        var page = currentPage();
        if (signedIn && page && page !== "overview") {
          if (["guide", "connections", "notifications", "plans", "launch"].indexOf(page) !== -1) {
            if (typeof window.renderBusinessPage === "function") window.renderBusinessPage(page);
          } else if (typeof window.nxRenderDataPage === "function") {
            await window.nxRenderDataPage(page);
          }
        }
      } catch (error) {
        console.warn("NEXORA: could not refresh the open workspace page.", error);
      }
      return result;
    };
  }

  window.addEventListener("popstate", function () {
    if (typeof window.showPage === "function") window.showPage(routeFromHash(), true);
  });
  window.addEventListener("hashchange", function () {
    if (typeof window.showPage === "function") window.showPage(routeFromHash(), true);
  });
})();
