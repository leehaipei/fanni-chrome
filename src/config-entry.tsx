import React from "react";
import ReactDOM from "react-dom/client";
import { Button } from "@heroui/react";
import "./styles.css";

function ConfigEntry() {
  async function openSettings() {
    await chrome.tabs.create({ url: chrome.runtime.getURL("index.html") });
    window.close();
  }

  return (
    <main className="grid min-h-24 w-64 place-items-center overflow-hidden rounded-xl bg-background p-4">
      <Button className="gap-2" fullWidth variant="primary" onPress={() => void openSettings()}>
        <img alt="" className="h-5 w-5" src="/icon.png" />
        <span>进入配置</span>
      </Button>
    </main>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ConfigEntry />
  </React.StrictMode>,
);
