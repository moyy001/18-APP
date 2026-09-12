(function (window, document) {
  "use strict";

  window.openCrispChat = function () {
    window.$crisp = window.$crisp || [];
    window.$crisp.push(["do", "chat:open"]);

    window.setTimeout(function () {
      var toggle = document.querySelector("#crisp-chatbox [data-maximized]");
      var isOpen = toggle && toggle.getAttribute("data-maximized") === "true";

      if (isOpen || window.__APRAPP_CRISP_RESET_ATTEMPTED__) {
        return;
      }

      window.__APRAPP_CRISP_RESET_ATTEMPTED__ = true;
      window.$crisp.push(["do", "session:reset"]);
      window.setTimeout(function () {
        window.$crisp.push(["do", "chat:open"]);
      }, 600);
    }, 2500);
  };
})(window, document);
