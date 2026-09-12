(function (window, document) {
  "use strict";

  var reopenKey = "__aprapp_crisp_reopen__";
  var resetDoneKey = "__aprapp_crisp_reset_done__";

  function setState(value) {
    document.documentElement.setAttribute("data-support-widget", value);
  }

  function isChatOpen() {
    var toggle = document.querySelector("#crisp-chatbox [data-maximized]");
    return toggle && toggle.getAttribute("data-maximized") === "true";
  }

  function requestChatOpen() {
    setState("open-requested");
    window.$crisp = window.$crisp || [];
    window.$crisp.push(["do", "chat:open"]);

    var launcher = document.querySelector("#crisp-chatbox [data-maximized='false']");
    if (launcher) {
      launcher.click();
    }
  }

  function scheduleOpenRetries() {
    [700, 1800, 3200].forEach(function (delay) {
      window.setTimeout(requestChatOpen, delay);
    });
  }

  setState("ready");

  try {
    window.__APRAPP_CRISP_RESET_ATTEMPTED__ = window.sessionStorage.getItem(resetDoneKey) === "1";
    if (window.sessionStorage.getItem(reopenKey) === "1") {
      window.sessionStorage.removeItem(reopenKey);
      scheduleOpenRetries();
    }
  } catch (error) {
    // Some privacy modes disable web storage. Normal opening still works.
  }

  window.openCrispChat = function () {
    requestChatOpen();

    window.setTimeout(function () {
      if (isChatOpen() || window.__APRAPP_CRISP_RESET_ATTEMPTED__) {
        return;
      }

      window.__APRAPP_CRISP_RESET_ATTEMPTED__ = true;
      setState("reset-requested");

      try {
        window.sessionStorage.setItem(resetDoneKey, "1");
        window.sessionStorage.setItem(reopenKey, "1");
      } catch (error) {
        // Continue with the no-reload fallback below.
      }

      window.$crisp = window.$crisp || [];
      window.$crisp.push(["do", "session:reset", [true]]);

      scheduleOpenRetries();
    }, 2500);
  };
})(window, document);
