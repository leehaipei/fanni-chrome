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
        "height:min(380px,calc(100vh - 32px))",
        "max-width:100%",
        "overflow:hidden",
        "border-radius:20px",
        "box-shadow:0 12px 32px rgb(0 0 0 / 0.22)",
        "pointer-events:auto",
        "background:transparent",
      ].join(";"));

      const frame = document.createElement("iframe");
      frame.title = "翻你划词翻译";
      frame.allow = "clipboard-write";
      frame.setAttribute("style", "display:block;width:100%;height:100%;border:0;background:transparent");
      const pageUrl = new URL(extensionPageUrl);
      pageUrl.searchParams.set("text", text);
      pageUrl.searchParams.set("popup", "1");
      frame.src = pageUrl.toString();

      let isPinned = false;
      let isDragging = false;
      let dragStartX = 0;
      let dragStartY = 0;
      let dragStartLeft = 0;
      let dragStartTop = 0;

      const moveDialog = (screenX, screenY) => {
        const bounds = dialog.getBoundingClientRect();
        const maxLeft = Math.max(0, window.innerWidth - bounds.width);
        const maxTop = Math.max(0, window.innerHeight - bounds.height);
        dialog.style.left = `${Math.min(Math.max(0, dragStartLeft + screenX - dragStartX), maxLeft)}px`;
        dialog.style.top = `${Math.min(Math.max(0, dragStartTop + screenY - dragStartY), maxTop)}px`;
      };
      const positionDialog = () => {
        const bounds = dialog.getBoundingClientRect();
        overlay.style.display = "block";
        dialog.style.position = "fixed";
        dialog.style.left = `${bounds.left}px`;
        dialog.style.top = `${bounds.top}px`;
        return bounds;
      };
      const onDragMove = (event) => {
        if (isDragging) moveDialog(event.screenX, event.screenY);
      };
      const stopDragging = () => {
        isDragging = false;
        document.removeEventListener("pointermove", onDragMove, true);
        document.removeEventListener("pointerup", stopDragging, true);
        document.removeEventListener("pointercancel", stopDragging, true);
      };
      const setPinned = (pinned) => {
        isPinned = pinned;
        if (isPinned) {
          positionDialog();
        } else {
          stopDragging();
        }
      };
      const onMessage = (event) => {
        if (event.source !== frame.contentWindow) return;
        if (event.data?.type === "翻你:close-popup") close();
        if (event.data?.type === "翻你:set-pinned" && typeof event.data.pinned === "boolean") {
          setPinned(event.data.pinned);
        }
        if (event.data?.type === "翻你:drag-start") {
          const { screenX, screenY } = event.data;
          if (!Number.isFinite(screenX) || !Number.isFinite(screenY)) return;
          const bounds = positionDialog();
          dragStartX = screenX;
          dragStartY = screenY;
          dragStartLeft = bounds.left;
          dragStartTop = bounds.top;
          isDragging = true;
          document.addEventListener("pointermove", onDragMove, true);
          document.addEventListener("pointerup", stopDragging, true);
          document.addEventListener("pointercancel", stopDragging, true);
        }
        if (event.data?.type === "翻你:drag-move" && isDragging) {
          const { screenX, screenY } = event.data;
          if (Number.isFinite(screenX) && Number.isFinite(screenY)) moveDialog(screenX, screenY);
        }
        if (event.data?.type === "翻你:drag-end") stopDragging();
      };
      const onEscape = (event) => {
        if (event.key === "Escape") close();
      };
      const onPointerDown = (event) => {
        if (!isPinned && !dialog.contains(event.target)) close();
      };
      const close = () => {
        stopDragging();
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
