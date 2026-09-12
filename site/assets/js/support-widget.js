(function (window, document) {
  "use strict";

  function setState(value) {
    document.documentElement.setAttribute("data-support-widget", value);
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
    [700, 1800].forEach(function (delay) {
      window.setTimeout(requestChatOpen, delay);
    });
  }

  setState("ready");

  window.openCrispChat = function () {
    requestChatOpen();
    scheduleOpenRetries();
  };
})(window, document);
