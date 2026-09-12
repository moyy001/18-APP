(function () {
    "use strict";

    var websiteId = String(window.CRISP_WEBSITE_ID || "").trim();
    if (!/^[0-9a-f-]{36}$/i.test(websiteId)) return;

    // Keep "iframe" on the current Pages domain. Use "native" only after
    // verifying that Crisp accepts WebSocket connections from your own domain.
    var integrationMode = "iframe";
    if (integrationMode === "native") {
        window.$crisp = window.$crisp || [];
        window.CRISP_COOKIE_DOMAIN = window.location.hostname;
        var sdkScript = document.createElement("script");
        sdkScript.src = "https://client.crisp.chat/l.js";
        sdkScript.async = true;
        sdkScript.setAttribute("data-cfasync", "false");
        document.head.appendChild(sdkScript);
        return;
    }

    var chatUrl = "https://go.crisp.chat/chat/embed/?website_id=" + encodeURIComponent(websiteId);
    var style = document.createElement("style");
    style.textContent = [
        "#aprapp-crisp-root{position:fixed;right:24px;bottom:20px;z-index:2147483000;font-family:Arial,sans-serif}",
        "#aprapp-crisp-launcher,#aprapp-crisp-close{display:flex;align-items:center;justify-content:center;width:54px;height:54px;padding:0;border:0;border-radius:50%;background:#1972f5;color:#fff;box-shadow:0 5px 20px rgba(0,0,0,.24);cursor:pointer}",
        "#aprapp-crisp-launcher:hover,#aprapp-crisp-close:hover{background:#0f63df}",
        "#aprapp-crisp-launcher:focus-visible,#aprapp-crisp-close:focus-visible{outline:3px solid #fff;outline-offset:3px}",
        "#aprapp-crisp-panel{position:absolute;right:0;bottom:70px;width:360px;height:610px;padding:0;box-sizing:border-box;overflow:hidden;border-radius:14px;background:#fff;box-shadow:0 12px 46px rgba(0,0,0,.28);opacity:0;pointer-events:none;transform:translateY(14px) scale(.985);transition:opacity .18s ease,transform .18s ease}",
        "#aprapp-crisp-root[data-open='true'] #aprapp-crisp-panel{opacity:1;pointer-events:auto;transform:none}",
        "#aprapp-crisp-frame{display:block;width:100%;height:100%;border:0;background:#fff}",
        "#aprapp-crisp-close{position:absolute;right:0;bottom:0}",
        "#aprapp-crisp-close[hidden]{display:none!important}",
        "#aprapp-crisp-root[data-open='true'] #aprapp-crisp-launcher{display:none}",
        "@media(max-width:539px),(max-height:719px){#aprapp-crisp-panel{width:320px;height:490px}}",
        "@media(max-width:479px),(max-height:599px){#aprapp-crisp-root{inset:0;right:0;bottom:0;pointer-events:none}#aprapp-crisp-panel{inset:0;width:100%;height:100%;height:100dvh;max-height:none;border-radius:0}#aprapp-crisp-launcher{position:absolute;right:18px;bottom:18px;pointer-events:auto}#aprapp-crisp-close{right:14px;bottom:14px;width:54px;height:54px;pointer-events:auto}}"
    ].join("");
    document.head.appendChild(style);

    var root = document.createElement("div");
    root.id = "aprapp-crisp-root";
    root.setAttribute("data-open", "false");
    root.innerHTML =
        '<button id="aprapp-crisp-launcher" type="button" aria-label="打开在线客服" title="在线客服">' +
            '<svg width="29" height="29" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/></svg>' +
        '</button>' +
        '<section id="aprapp-crisp-panel" role="dialog" aria-label="Crisp 在线客服" aria-hidden="true" inert>' +
            '<iframe id="aprapp-crisp-frame" title="Crisp 在线客服" loading="eager" src="' + chatUrl + '" allow="microphone; clipboard-write"></iframe>' +
        '</section>' +
        '<button id="aprapp-crisp-close" type="button" aria-label="关闭在线客服" title="关闭在线客服" hidden>' +
            '<svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M6 6l12 12M18 6 6 18"/></svg>' +
        '</button>';
    document.body.appendChild(root);

    var launcher = document.getElementById("aprapp-crisp-launcher");
    var panel = document.getElementById("aprapp-crisp-panel");
    var closeButton = document.getElementById("aprapp-crisp-close");
    var frame = document.getElementById("aprapp-crisp-frame");

    function ensureChatLoaded() {
        if (!frame.getAttribute("src")) frame.setAttribute("src", chatUrl);
    }

    function openChat() {
        ensureChatLoaded();
        panel.setAttribute("aria-hidden", "false");
        panel.removeAttribute("inert");
        closeButton.hidden = false;
        root.setAttribute("data-open", "true");
        closeButton.focus();
    }

    function closeChat() {
        panel.setAttribute("aria-hidden", "true");
        panel.setAttribute("inert", "");
        closeButton.hidden = true;
        root.setAttribute("data-open", "false");
        launcher.focus();
    }

    window.openCrispChat = openChat;
    window.closeCrispChat = closeChat;
    launcher.addEventListener("click", openChat);
    closeButton.addEventListener("click", closeChat);
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && root.getAttribute("data-open") === "true") closeChat();
    });

    var crispQueue = Array.isArray(window.$crisp) ? window.$crisp : [];
    var queuedCommands = crispQueue.slice();
    var nativePush = Array.prototype.push;
    crispQueue.length = 0;
    crispQueue.push = function () {
        for (var i = 0; i < arguments.length; i += 1) {
            var command = arguments[i];
            if (Array.isArray(command) && command[0] === "do" && command[1] === "chat:open") {
                openChat();
            } else if (Array.isArray(command) && command[0] === "do" && command[1] === "chat:close") {
                closeChat();
            } else {
                nativePush.call(crispQueue, command);
            }
        }
        return crispQueue.length;
    };
    window.$crisp = crispQueue;
    for (var j = 0; j < queuedCommands.length; j += 1) crispQueue.push(queuedCommands[j]);

})();
