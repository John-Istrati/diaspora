export type AiProvider = "openai" | "anthropic";

type AskAssistantInput = {
  provider: AiProvider;
  userMessage: string;
  systemPrompt: string;
};

type AskAssistantResult = {
  provider: AiProvider;
  model: string;
  text: string;
};

function parseOpenAiText(payload: unknown) {
  if (!payload || typeof payload !== "object") return "";
  const candidate = payload as {
    output_text?: string;
    output?: Array<{ content?: Array<{ text?: string }> }>;
  };

  if (typeof candidate.output_text === "string" && candidate.output_text.trim()) {
    return candidate.output_text.trim();
  }

  const firstText = candidate.output
    ?.flatMap((item) => item.content ?? [])
    .map((item) => item.text ?? "")
    .find((item) => item.trim().length > 0);

  return firstText?.trim() ?? "";
}

function parseAnthropicText(payload: unknown) {
  if (!payload || typeof payload !== "object") return "";
  const candidate = payload as { content?: Array<{ type?: string; text?: string }> };
  const first = candidate.content?.find((item) => item.type === "text" && item.text?.trim());
  return first?.text?.trim() ?? "";
}

export function getAvailableAiProviders(): AiProvider[] {
  const providers: AiProvider[] = [];
  if (process.env.OPENAI_API_KEY) providers.push("openai");
  if (process.env.ANTHROPIC_API_KEY) providers.push("anthropic");
  return providers;
}

async function askOpenAi(userMessage: string, systemPrompt: string): Promise<AskAssistantResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY lipsește din environment.");
  }

  const model = process.env.OPENAI_MODEL ?? "gpt-4.1-mini";

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      input: [
        {
          role: "system",
          content: [{ type: "input_text", text: systemPrompt }]
        },
        {
          role: "user",
          content: [{ type: "input_text", text: userMessage }]
        }
      ],
      max_output_tokens: 1200
    })
  });

  const payload = (await response.json()) as unknown;
  if (!response.ok) {
    const message =
      typeof payload === "object" && payload && "error" in payload
        ? JSON.stringify((payload as { error?: unknown }).error)
        : `HTTP ${response.status}`;
    throw new Error(`OpenAI error: ${message}`);
  }

  const text = parseOpenAiText(payload);
  if (!text) {
    throw new Error("OpenAI nu a returnat text util.");
  }

  return {
    provider: "openai",
    model,
    text
  };
}

async function askAnthropic(userMessage: string, systemPrompt: string): Promise<AskAssistantResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY lipsește din environment.");
  }

  const model = process.env.ANTHROPIC_MODEL ?? "claude-3-7-sonnet-latest";

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json"
    },
    body: JSON.stringify({
      model,
      max_tokens: 1200,
      system: systemPrompt,
      messages: [
        {
          role: "user",
          content: userMessage
        }
      ]
    })
  });

  const payload = (await response.json()) as unknown;
  if (!response.ok) {
    const message =
      typeof payload === "object" && payload && "error" in payload
        ? JSON.stringify((payload as { error?: unknown }).error)
        : `HTTP ${response.status}`;
    throw new Error(`Anthropic error: ${message}`);
  }

  const text = parseAnthropicText(payload);
  if (!text) {
    throw new Error("Anthropic nu a returnat text util.");
  }

  return {
    provider: "anthropic",
    model,
    text
  };
}

export async function askAssistant({
  provider,
  userMessage,
  systemPrompt
}: AskAssistantInput): Promise<AskAssistantResult> {
  if (provider === "openai") {
    return askOpenAi(userMessage, systemPrompt);
  }
  return askAnthropic(userMessage, systemPrompt);
}
