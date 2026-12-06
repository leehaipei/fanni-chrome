const MENU_ID = "translate-selection-with-deepseek";

chrome.runtime.onInstalled.addListener(async () => {
  await chrome.contextMenus.removeAll();
  chrome.contextMenus.create({
    id: MENU_ID,
    title: "使用「翻你」翻译所选内容",
    contexts: ["selection"],
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const selectedText = info.selectionText?.trim();
  if (info.menuItemId !== MENU_ID || !selectedText || typeof tab?.id !== "number") {
    return;
  }

  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    args: [chrome.runtime.getURL("index.html"), selectedText],
    func: (extensionPageUrl, text) => {
      document.getElementById("翻你-translator-overlay")?.dispatchEvent(
        new Event("翻你:close"),
      );

      const overlay = document.createElement("div");
      overlay.id = "翻你-translator-overlay";
      overlay.setAttribute("style", [
        "position:fixed",
        "inset:0",
        "z-index:2147483647",
        "display:grid",
        "place-items:center",
        "padding:16px",
        "pointer-events:none",
      ].join(";"));

      const dialog = document.createElement("div");
      dialog.setAttribute("role", "dialog");
      dialog.setAttribute("aria-label", "翻你划词翻译");
      dialog.setAttribute("style", [
        "width:min(440px,calc(100vw - 32px))",
        "height:min(340px,calc(100vh - 32px))",
        "max-width:100%",
        "overflow:hidden",
        "border-radius:20px",
        "box-shadow:0 12px 32px rgb(0 0 0 / 0.22)",
        "pointer-events:auto",
        "background:transparent",
      ].join(";"));

      const frame = document.createElement("iframe");
      frame.title = "翻你划词翻译";
      frame.setAttribute("style", "display:block;width:100%;height:100%;border:0;background:transparent");
      const pageUrl = new URL(extensionPageUrl);
      pageUrl.searchParams.set("text", text);
      pageUrl.searchParams.set("popup", "1");
      frame.src = pageUrl.toString();

      const onMessage = (event) => {
        if (event.source === frame.contentWindow && event.data?.type === "翻你:close-popup") {
          close();
        }
      };
      const onEscape = (event) => {
        if (event.key === "Escape") close();
      };
      const onPointerDown = (event) => {
        if (!dialog.contains(event.target)) close();
      };
      const close = () => {
        overlay.removeEventListener("翻你:close", close);
        window.removeEventListener("message", onMessage);
        document.removeEventListener("keydown", onEscape, true);
        document.removeEventListener("pointerdown", onPointerDown, true);
        overlay.remove();
      };

      overlay.addEventListener("翻你:close", close);
      window.addEventListener("message", onMessage);
      document.addEventListener("keydown", onEscape, true);
      document.addEventListener("pointerdown", onPointerDown, true);
      dialog.append(frame);
      overlay.append(dialog);
      document.documentElement.append(overlay);
    },
  });
});
