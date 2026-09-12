(function (window, document) {
  "use strict";

  function isChatOpen() {
    var toggle = document.querySelector("#crisp-chatbox [data-maximized]");
    return toggle && toggle.getAttribute("data-maximized") === "true";
  }

  function requestChatOpen() {
    window.$crisp = window.$crisp || [];
    window.$crisp.push(["do", "chat:open"]);

    var launcher = document.querySelector("#crisp-chatbox [data-maximized='false']");
    if (launcher) {
      launcher.click();
    }
  }

  window.openCrispChat = function () {
    requestChatOpen();

    window.setTimeout(function () {
      if (isChatOpen() || window.__APRAPP_CRISP_RESET_ATTEMPTED__) {
        return;
      }

      window.__APRAPP_CRISP_RESET_ATTEMPTED__ = true;
      window.$crisp = window.$crisp || [];
      window.$crisp.push(["do", "session:reset"]);

      [700, 1800, 3200].forEach(function (delay) {
        window.setTimeout(requestChatOpen, delay);
      });
    }, 2500);
  };
})(window, document);
