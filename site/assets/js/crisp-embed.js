(function () {
    "use strict";

    var websiteId = String(window.CRISP_WEBSITE_ID || "").trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(websiteId)) return;

    // Native Crisp SDK. Preserve commands queued by page buttons before it loads.
    window.CRISP_WEBSITE_ID = websiteId;
    window.$crisp = window.$crisp || [];
    window.openCrispChat = function () { window.$crisp.push(["do", "chat:open"]); };
    window.closeCrispChat = function () { window.$crisp.push(["do", "chat:close"]); };

    if (document.querySelector('script[src="https://client.crisp.chat/l.js"]')) return;
    var sdkScript = document.createElement("script");
    sdkScript.src = "https://client.crisp.chat/l.js";
    sdkScript.async = true;
    sdkScript.setAttribute("data-cfasync", "false");
    document.head.appendChild(sdkScript);
})();
