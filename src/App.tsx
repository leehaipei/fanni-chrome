import { Button, Card, Input, Label, ListBox, ScrollShadow, Select, Spinner, Switch, TextArea, Toast, toast } from "@heroui/react";
import { Check, Copy, ExternalLink, Pin, PinOff, ShieldCheck, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type TokenUsage = {
  prompt_tokens?: number;
  completion_tokens?: number;
  total_tokens?: number;
};

type DeepSeekResponse = {
  choices?: Array<{
    delta?: { content?: string | null };
    finish_reason?: string | null;
  }>;
  model?: string;
  usage?: TokenUsage | null;
  error?: { message?: string };
};

type DeepSeekModel = {
  id: string;
  name?: string;
  input_modalities?: string[];
  output_modalities?: string[];
};

type DeepSeekModelsResponse = {
  data?: DeepSeekModel[];
  error?: { message?: string };
};

type TranslationResult = {
  text: string;
  model: string;
  usage: TokenUsage | null;
};

type UserSettings = {
  apiKey: string;
  model: string;
  translationPrompt: string;
  showTokenUsage: boolean;
};

const DEFAULT_MODEL = "deepseek-flash";

const TRANSLATION_SYSTEM_PROMPT = `You are a professional native translator specializing in Simplified Chinese and English. Identify the source language and translate each source item accurately and fluently into the other language. Translate Chinese into English and English into Simplified Chinese. For mixed Chinese-English text, use the primary language to determine the direction.

## Translation Requirements
- Treat each source item as a complete translation unit, including a single word, short phrase, heading, label, or site name. Do not ask for more context, a full article, or additional text.
- Return only the translated content. Do not add explanations, apologies, greetings, or commentary. If an item should remain untranslated, return it unchanged.
- Preserve its meaning, tone, paragraph structure, and meaningful formatting.
- Keep code, placeholders, and content that must not be translated unchanged.
- Only translate between Chinese and English. If the source is neither Chinese nor English, return it unchanged.
- For a single common lexical word being translated (not a proper name, code, or placeholder), include its translation and the IPA pronunciation of the English word. For Chinese input, give the IPA for the English translation; for English input, give the IPA for the source word. Do not add this information for phrases or sentences.
- When useful and reliable, list up to three common English word forms or derivatives with the same root and their brief Chinese meanings. For Chinese input, derive them from the English translation; for English input, derive them from the source word. Omit this list when no useful forms are known.
- For a single-word entry, use this format: translation, then "IPA: /.../", then an optional "Related: word — meaning" list. Do not add any other commentary.
- Use supplied document context and terminology consistently. When no context is supplied, translate the selected text on its own.`;

function isChromeExtension(): boolean {
  return typeof chrome !== "undefined" && Boolean(chrome.runtime?.id);
}

async function loadUserSettings(): Promise<UserSettings> {
  if (isChromeExtension()) {
    const saved = await chrome.storage.local.get([
      "deepseekApiKey",
      "deepseekModel",
      "translationPrompt",
      "showTokenUsage",
    ]);
    return {
      apiKey: typeof saved.deepseekApiKey === "string" ? saved.deepseekApiKey : "",
      model: typeof saved.deepseekModel === "string" && saved.deepseekModel
        ? saved.deepseekModel
        : DEFAULT_MODEL,
      translationPrompt: typeof saved.translationPrompt === "string" ? saved.translationPrompt : "",
      showTokenUsage: typeof saved.showTokenUsage === "boolean" ? saved.showTokenUsage : true,
    };
  }
  const savedTokenSetting = localStorage.getItem("showTokenUsage");
  return {
    apiKey: localStorage.getItem("deepseekApiKey") ?? "",
    model: localStorage.getItem("deepseekModel") || DEFAULT_MODEL,
    translationPrompt: localStorage.getItem("translationPrompt") ?? "",
    showTokenUsage: savedTokenSetting === null ? true : savedTokenSetting === "true",
  };
}

async function storeUserSettings(settings: UserSettings): Promise<void> {
  if (isChromeExtension()) {
    await chrome.storage.local.set({
      deepseekApiKey: settings.apiKey,
      deepseekModel: settings.model,
      translationPrompt: settings.translationPrompt,
      showTokenUsage: settings.showTokenUsage,
    });
    return;
  }
  localStorage.setItem("deepseekApiKey", settings.apiKey);
  localStorage.setItem("deepseekModel", settings.model);
  localStorage.setItem("translationPrompt", settings.translationPrompt);
  localStorage.setItem("showTokenUsage", String(settings.showTokenUsage));
}

async function fetchDeepSeekModels(apiKey: string): Promise<DeepSeekModel[]> {
  const endpoint = isChromeExtension() ? "https://api.deepseek.com/models" : "/api/deepseek/models";
  const response = await fetch(endpoint, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  const payload = (await response.json()) as DeepSeekModelsResponse;
  if (!response.ok) {
    throw new Error(payload.error?.message || `获取模型列表失败（HTTP ${response.status}）`);
  }
  if (payload.error?.message) {
    throw new Error(payload.error.message);
  }

  const models = payload.data?.filter((model) =>
    typeof model.id === "string" &&
    (!model.input_modalities || model.input_modalities.includes("text")) &&
    (!model.output_modalities || model.output_modalities.includes("text"))
  ) ?? [];
  if (models.length === 0) {
    throw new Error("DeepSeek 未返回可用于文本翻译的模型。");
  }
  return models;
}

async function translateWithDeepSeek(
  text: string,
  apiKey: string,
  model: string,
  translationPrompt: string,
  signal: AbortSignal,
  onText: (chunk: string) => void,
): Promise<TranslationResult> {
  const endpoint = isChromeExtension()
    ? "https://api.deepseek.com/chat/completions"
    : "/api/deepseek/chat/completions";
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    signal,
    body: JSON.stringify({
      model,
      stream: true,
      stream_options: { include_usage: true },
      messages: [
        { role: "system", content: translationPrompt },
        { role: "user", content: text },
      ],
    }),
  });

  if (!response.ok) {
    const payload = (await response.json()) as DeepSeekResponse;
    throw new Error(payload.error?.message || `请求失败（HTTP ${response.status}）`);
  }
  if (!response.body) {
    throw new Error("DeepSeek 未返回可读取的流式响应。");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let translatedText = "";
  let responseModel = model;
  let usage: TokenUsage | null = null;
  let isDone = false;

  function processDataLine(line: string): void {
    const data = line.slice(5).trimStart();
    if (!data || data === "[DONE]") {
      if (data === "[DONE]") isDone = true;
      return;
    }

    const payload = JSON.parse(data) as DeepSeekResponse;
    if (payload.error?.message) {
      throw new Error(payload.error.message);
    }
    if (payload.model) responseModel = payload.model;
    if (payload.usage) usage = payload.usage;

    const chunk = payload.choices?.[0]?.delta?.content;
    if (chunk) {
      translatedText += chunk;
      onText(chunk);
    }
  }

  function processLines(final = false): void {
    let newlineIndex = buffer.indexOf("\n");
    while (newlineIndex !== -1) {
      const line = buffer.slice(0, newlineIndex).replace(/\r$/, "");
      buffer = buffer.slice(newlineIndex + 1);
      if (line.startsWith("data:")) processDataLine(line);
      newlineIndex = buffer.indexOf("\n");
    }
    if (final && buffer.startsWith("data:")) {
      processDataLine(buffer.replace(/\r$/, ""));
    }
    if (final) buffer = "";
  }

  try {
    while (!isDone) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      processLines();
    }
    buffer += decoder.decode();
    processLines(true);
  } finally {
    reader.releaseLock();
  }

  if (!translatedText.trim()) {
    throw new Error("DeepSeek 未返回翻译内容，请稍后重试。");
  }
  return { text: translatedText, model: responseModel, usage };
}

function App() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("popup") === "1") {
    return <TranslationPopup selectedText={params.get("text") ?? ""} />;
  }
  return <SettingsPage />;
}

function SettingsPage() {
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState(DEFAULT_MODEL);
  const [availableModels, setAvailableModels] = useState<DeepSeekModel[]>([]);
  const [translationPrompt, setTranslationPrompt] = useState(TRANSLATION_SYSTEM_PROMPT);
  const [showTokenUsage, setShowTokenUsage] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [modelError, setModelError] = useState("");
  const [isLoadingModels, setIsLoadingModels] = useState(false);

  useEffect(() => {
    void loadUserSettings()
      .then((settings) => {
        setApiKey(settings.apiKey);
        setModel(settings.model);
        setTranslationPrompt(settings.translationPrompt.trim() || TRANSLATION_SYSTEM_PROMPT);
        setShowTokenUsage(settings.showTokenUsage);
      })
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : "读取设置失败。");
      })
      .finally(() => setIsLoading(false));
  }, []);

  async function refreshModels() {
    const normalizedKey = apiKey.trim();
    setModelError("");
    if (!normalizedKey) {
      setModelError("请先填写 DeepSeek API Key，再获取模型列表。");
      return;
    }

    setIsLoadingModels(true);
    try {
      const models = await fetchDeepSeekModels(normalizedKey);
      setAvailableModels(models);
      if (!models.some((availableModel) => availableModel.id === model)) {
        setModelError("当前已保存的模型不在最新列表中；请重新选择可用模型并保存。");
      }
    } catch (reason) {
      setModelError(reason instanceof Error ? reason.message : "获取模型列表失败。");
    } finally {
      setIsLoadingModels(false);
    }
  }

  useEffect(() => {
    if (!isLoading && apiKey.trim()) {
      void refreshModels();
    }
  }, [isLoading]);

  async function saveSettings() {
    setIsSaving(true);
    setError("");
    try {
      const normalizedKey = apiKey.trim();
      const normalizedPrompt = translationPrompt.trim() || TRANSLATION_SYSTEM_PROMPT;
      await storeUserSettings({
        apiKey: normalizedKey,
        model,
        translationPrompt: normalizedPrompt,
        showTokenUsage,
      });
      setTranslationPrompt(normalizedPrompt);
      toast.success("配置已保存", { timeout: 3000 });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "保存设置失败。");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <Toast.Provider placement="top" />
      <main className="grid min-h-screen place-items-center bg-background p-6">
        <Card className="w-full max-w-md">
          <Card.Header>
            <Card.Title className="text-xl">翻你 设置</Card.Title>
          </Card.Header>

          <Card.Content className="flex flex-col gap-5">
            <div className="rounded-lg border border-success/30 bg-success/5 p-3">
              <div className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 shrink-0 text-success" size={16} />
                <div className="grid gap-1">
                  <p className="text-sm font-medium">安全、私密，无信息留存</p>
                  <p className="text-xs leading-5 text-muted">
                    翻你不会收集、上传或留存您的浏览记录、翻译记录或个人信息。API Key、自定义提示词和偏好设置仅保存在当前浏览器中。
                    发起翻译时，选中文字会直接发送至您配置的 DeepSeek API，不经过翻你服务器。
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-medium" htmlFor="api-key">DeepSeek API Key</label>
              <Input
                id="api-key"
                aria-label="DeepSeek API Key"
                autoComplete="off"
                disabled={isLoading || isLoadingModels}
                placeholder="sk-..."
                type="password"
                value={apiKey}
                onChange={(event) => {
                  setApiKey(event.target.value);
                  setAvailableModels([]);
                  setModelError("");
                }}
              />
              <a className="inline-flex items-center gap-1 text-sm text-link" href="https://platform.deepseek.com/api_keys" target="_blank" rel="noreferrer">
                获取 API Key <ExternalLink size={13} />
              </a>
            </div>

            <div className="grid gap-2">
              <Select
                className="w-full"
                fullWidth
                isDisabled={isLoading || isLoadingModels || availableModels.length === 0}
                value={model}
                onChange={(value) => {
                  if (typeof value === "string") {
                    setModel(value);
                    setModelError("");
                  }
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <Label className="text-sm font-medium">DeepSeek 模型</Label>
                  <Button
                    isDisabled={isLoading || isLoadingModels || !apiKey.trim()}
                    isPending={isLoadingModels}
                    size="sm"
                    variant="tertiary"
                    onPress={() => void refreshModels()}
                  >
                    刷新模型列表
                  </Button>
                </div>
                <Select.Trigger>
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    {!availableModels.some((availableModel) => availableModel.id === model) && (
                      <ListBox.Item id={model} textValue={`${model}（当前已保存）`}>
                        {model}（当前已保存）
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    )}
                    {availableModels.map((availableModel) => (
                      <ListBox.Item
                        key={availableModel.id}
                        id={availableModel.id}
                        textValue={availableModel.name || availableModel.id}
                      >
                        {availableModel.name
                          ? `${availableModel.name} (${availableModel.id})`
                          : availableModel.id}
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </Select.Popover>
              </Select>
              <p className="text-xs text-muted">
                {isLoadingModels
                  ? "正在获取可用模型…"
                  : "有已保存的 API Key 时，每次打开设置页都会自动刷新模型列表。"}
              </p>
              {modelError && <p className="text-sm text-danger" role="alert">{modelError}</p>}
            </div>

            <div className="grid gap-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-sm font-medium" htmlFor="translation-prompt">翻译提示词</label>
                <Button
                  isDisabled={isLoading}
                  size="sm"
                  variant="tertiary"
                  onPress={() => setTranslationPrompt(TRANSLATION_SYSTEM_PROMPT)}
                >
                  恢复默认
                </Button>
              </div>
              <TextArea
                id="translation-prompt"
                aria-label="翻译提示词"
                disabled={isLoading}
                rows={10}
                value={translationPrompt}
                onChange={(event) => setTranslationPrompt(event.target.value)}
              />
              <p className="text-xs text-muted">留空时使用内置默认提示词。</p>
            </div>

            <Switch
              isDisabled={isLoading}
              isSelected={showTokenUsage}
              onChange={setShowTokenUsage}
            >
              <Switch.Content>
                <Switch.Control>
                  <Switch.Thumb />
                </Switch.Control>
                显示 Token 消耗
              </Switch.Content>
            </Switch>

            {error && <p className="text-sm text-danger" role="alert">{error}</p>}
          </Card.Content>

          <Card.Footer className="flex flex-col items-stretch gap-3">
            <Button
              fullWidth
              isDisabled={isLoading || isSaving || isLoadingModels}
              isPending={isSaving}
              variant="primary"
              onPress={() => void saveSettings()}
            >
              保存设置
            </Button>

            <p className="text-center text-xs text-muted">设置仅保存在此浏览器中</p>
          </Card.Footer>
        </Card>
      </main>
    </>
  );
}

function TranslationPopup({ selectedText }: { selectedText: string }) {
  const [translation, setTranslation] = useState("");
  const [error, setError] = useState("");
  const [isWaitingForFirstChunk, setIsWaitingForFirstChunk] = useState(true);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<"idle" | "success" | "error">("idle");
  const copyFeedbackTimer = useRef<number | null>(null);
  const [showTokenUsage, setShowTokenUsage] = useState(true);
  const [tokenUsage, setTokenUsage] = useState<TokenUsage | null>(null);
  const [usedModel, setUsedModel] = useState("");
  useEffect(() => {
    let active = true;
    const abortController = new AbortController();
    setTranslation("");
    setError("");
    setIsWaitingForFirstChunk(true);
    setIsStreaming(false);
    setUsedModel("");
    setTokenUsage(null);

    async function translateSelection() {
      try {
        const settings = await loadUserSettings();
        if (!active) return;
        if (active) setShowTokenUsage(settings.showTokenUsage);
        if (!settings.apiKey) {
          throw new Error("请先在扩展设置中配置 API Key。");
        }
        const prompt = settings.translationPrompt.trim() || TRANSLATION_SYSTEM_PROMPT;
        const result = await translateWithDeepSeek(
          selectedText,
          settings.apiKey,
          settings.model,
          prompt,
          abortController.signal,
          (chunk) => {
            if (active) {
              setIsWaitingForFirstChunk(false);
              setIsStreaming(true);
              setTranslation((current) => current + chunk);
            }
          },
        );
        if (active) {
          setUsedModel(result.model);
          setTokenUsage(result.usage);
        }
      } catch (reason) {
        if (active && !(reason instanceof DOMException && reason.name === "AbortError")) {
          setError(reason instanceof Error ? reason.message : "翻译失败，请稍后重试。");
        }
      } finally {
        if (active) {
          setIsWaitingForFirstChunk(false);
          setIsStreaming(false);
        }
      }
    }

    void translateSelection();
    return () => {
      active = false;
      abortController.abort();
    };
  }, [selectedText]);

  useEffect(() => {
    if (window.parent === window) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        window.parent.postMessage({ type: "翻你:close-popup" }, "*");
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);

  useEffect(() => {
    if (!isDragging || window.parent === window) return;

    const sendDragMove = (event: PointerEvent) => {
      window.parent.postMessage({
        type: "翻你:drag-move",
        screenX: event.screenX,
        screenY: event.screenY,
      }, "*");
    };
    const endDragging = () => {
      window.parent.postMessage({ type: "翻你:drag-end" }, "*");
      setIsDragging(false);
    };

    window.addEventListener("pointermove", sendDragMove);
    window.addEventListener("pointerup", endDragging);
    window.addEventListener("pointercancel", endDragging);
    return () => {
      window.removeEventListener("pointermove", sendDragMove);
      window.removeEventListener("pointerup", endDragging);
      window.removeEventListener("pointercancel", endDragging);
    };
  }, [isDragging]);

  useEffect(() => () => {
    if (copyFeedbackTimer.current !== null) {
      window.clearTimeout(copyFeedbackTimer.current);
    }
  }, []);

  async function copyTranslation() {
    try {
      await navigator.clipboard.writeText(translation);
      setCopyFeedback("success");
    } catch {
      setCopyFeedback("error");
    }
    if (copyFeedbackTimer.current !== null) {
      window.clearTimeout(copyFeedbackTimer.current);
    }
    copyFeedbackTimer.current = window.setTimeout(() => setCopyFeedback("idle"), 1600);
  }

  function togglePinned() {
    const nextPinned = !isPinned;
    setIsPinned(nextPinned);
    if (window.parent !== window) {
      window.parent.postMessage({ type: "翻你:set-pinned", pinned: nextPinned }, "*");
    }
  }

  const totalTokens = tokenUsage
    ? tokenUsage.total_tokens ??
      (typeof tokenUsage.prompt_tokens === "number" || typeof tokenUsage.completion_tokens === "number"
        ? (tokenUsage.prompt_tokens ?? 0) + (tokenUsage.completion_tokens ?? 0)
        : null)
    : null;

  return (
    <main className="h-dvh overflow-hidden bg-background">
      <Card className="relative flex h-full flex-col overflow-hidden shadow-lg">
        {window.parent !== window && (
          <div
            className={`absolute inset-x-0 top-0 z-10 flex h-10 items-start justify-end gap-1 px-2 pt-2 ${isPinned ? "cursor-grab" : ""} ${isDragging ? "cursor-grabbing" : ""}`}
            onPointerDown={(event) => {
              if (!isPinned || (event.target instanceof Element && event.target.closest("button"))) return;
              event.preventDefault();
              setIsDragging(true);
              window.parent.postMessage({
                type: "翻你:drag-start",
                screenX: event.screenX,
                screenY: event.screenY,
              }, "*");
            }}
          >
            <Button
              aria-label={isPinned ? "取消固定弹窗" : "固定弹窗"}
              aria-pressed={isPinned}
              className="h-7 min-h-7 min-w-7 w-7 p-0"
              isIconOnly
              size="sm"
              variant={isPinned ? "primary" : "tertiary"}
              onPress={togglePinned}
            >
              {isPinned ? <PinOff size={14} /> : <Pin size={14} />}
            </Button>
            <Button
              aria-label="关闭"
              className="h-7 min-h-7 min-w-7 w-7 p-0"
              isIconOnly
              size="sm"
              variant="tertiary"
              onPress={() => window.parent.postMessage({ type: "翻你:close-popup" }, "*")}
            >
              <X size={14} />
            </Button>
          </div>
        )}

        <Card.Content className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden pt-1">
          <section className="flex min-h-0 flex-[2] flex-col gap-2">
            <Card.Title className="shrink-0 text-xs text-muted">原文</Card.Title>
            <ScrollShadow className="min-h-0 flex-1 break-words whitespace-pre-wrap text-sm leading-6">
              {selectedText}
            </ScrollShadow>
          </section>

          <section className="flex min-h-0 flex-[4] flex-col gap-2">
            <Card.Title className="shrink-0 text-xs text-muted">译文</Card.Title>
            <ScrollShadow className="min-h-0 flex-1 break-words whitespace-pre-wrap text-base font-medium leading-6">
              {error ? (
                <span className="text-danger" role="alert">{error}</span>
              ) : isWaitingForFirstChunk ? (
                <span className="inline-flex items-center gap-2 text-muted"><Spinner size="sm" /> 翻译中</span>
              ) : (
                <>
                  {translation}
                  {isStreaming && (
                    <span
                      aria-hidden="true"
                      className="ml-0.5 inline-block h-[1em] translate-y-[0.15em] animate-pulse border-s-2 border-current"
                    />
                  )}
                </>
              )}
            </ScrollShadow>
          </section>
        </Card.Content>
        {translation && (
          <Card.Footer className="flex shrink-0 items-center justify-between py-1">
            {showTokenUsage && (totalTokens !== null || usedModel) ? (
              <span className="text-xs text-muted">
                {usedModel && <>模型：{usedModel}{totalTokens !== null ? " · " : ""}</>}
                {totalTokens !== null && <>Token 消耗：{totalTokens}</>}
              </span>
            ) : <span />}
            <Button
              aria-label={copyFeedback === "success" ? "已复制" : copyFeedback === "error" ? "复制失败" : "复制"}
              className={`h-6 min-h-6 min-w-6 w-6 p-0 ${copyFeedback === "success" ? "bg-success/10 text-success" : copyFeedback === "error" ? "text-danger" : ""}`}
              isDisabled={!translation || isStreaming}
              isIconOnly
              size="sm"
              variant="tertiary"
              onPress={() => void copyTranslation()}
            >
              {copyFeedback === "success" ? <Check size={12} /> : <Copy size={12} />}
            </Button>
          </Card.Footer>
        )}
      </Card>
    </main>
  );
}

export default App;
