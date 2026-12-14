type ChatMessage = {
  role: "system" | "user";
  content: string;
};

type ProviderConfig = {
  name: string;
  apiKey: string;
  model: string;
  url: string;
  jsonMode: boolean;
};

type ProviderPayload = {
  choices?: Array<{
    message?: {
      content?: unknown;
    };
  }>;
};

class ProviderError extends Error {
  retryable: boolean;

  constructor(message: string, retryable = false) {
    super(message);
    this.name = "ProviderError";
    this.retryable = retryable;
  }
}

const RETRYABLE_STATUSES = new Set([
  408, 409, 425, 429, 500, 502, 503, 504,
]);

const MAX_ATTEMPTS = 2;

// Provider-specific timeouts. Gemini gets more time for Hydrogen;
// NVIDIA and Groq retain their existing limits.
const PROVIDER_TIMEOUTS: Record<string, number> = {
  Gemini: 45000,
  NVIDIA: 60000,
  Groq: 20000,
};

function getProviderTimeout(provider: ProviderConfig): number {
  return PROVIDER_TIMEOUTS[provider.name] ?? 30000;
}

function env(name: string): string {
  return (process.env[name] || "").trim();
}

function getProviders(): ProviderConfig[] {
  const legacyGemini =
    env("AI_PROVIDER").toLowerCase() === "gemini" &&
    !env("GEMINI_API_KEY");

  const geminiKey =
    env("GEMINI_API_KEY") ||
    (legacyGemini ? env("AI_API_KEY") : "");

  const geminiModel =
    env("GEMINI_MODEL") ||
    (legacyGemini ? env("AI_MODEL") : "") ||
    "gemini-3.5-flash-lite";

  const providers: ProviderConfig[] = [
    {
      name: "Gemini",
      apiKey: geminiKey,
      model: geminiModel,
      url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      jsonMode: true,
    },
    {
      name: "NVIDIA",
      apiKey: env("NVIDIA_API_KEY"),
      model:
        env("NVIDIA_MODEL") ||
        "nvidia/nemotron-3.5-super-vl-120b-a12b",
      url: "https://integrate.api.nvidia.com/v1/chat/completions",
      jsonMode: false,
    },
    {
      name: "Groq",
      apiKey: env("GROQ_API_KEY"),
      model: env("GROQ_MODEL") || "openai/gpt-oss-120b",
      url: "https://api.groq.com/openai/v1/chat/completions",
      jsonMode: true,
    },
  ];

  return providers.filter((provider) => provider.apiKey);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractContent(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value)) {
    return value
      .map((part) => {
        if (typeof part === "string") return part;

        if (
          part &&
          typeof part === "object" &&
          "text" in part &&
          typeof part.text === "string"
        ) {
          return part.text;
        }

        return "";
      })
      .join("");
  }

  return "";
}

function parseModelJson(content: string): Record<string, unknown> {
  let cleaned = content.trim();

  cleaned = cleaned
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");

  if (firstBrace === -1 || lastBrace <= firstBrace) {
    throw new ProviderError(
      "The provider returned no valid JSON object.",
      true
    );
  }

  cleaned = cleaned.slice(firstBrace, lastBrace + 1);

  let parsed: unknown;

  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new ProviderError(
      "The provider returned malformed JSON.",
      true
    );
  }

  if (
    !parsed ||
    typeof parsed !== "object" ||
    Array.isArray(parsed)
  ) {
    throw new ProviderError(
      "The provider returned an unexpected response format.",
      true
    );
  }

  return parsed as Record<string, unknown>;
}

async function requestProvider(
  provider: ProviderConfig,
  messages: ChatMessage[]
): Promise<Record<string, unknown>> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const requestBody: Record<string, unknown> = {
        model: provider.model,
        messages,
        temperature: 0.2,
      };

      // Nemotron's default reasoning effort is high. Disable extended
      // reasoning for this latency-sensitive resume-writing workflow.
      if (provider.name === "NVIDIA") {
        requestBody.reasoning_effort = "none";
      }

      // Gemini 4 Hydrogen defaults to high reasoning. LOW is the
      // lighter supported setting for this OpenAI-compatible endpoint.
      if (provider.name === "Gemini") {
        requestBody.reasoning_effort = "low";
      }

      if (provider.jsonMode) {
        requestBody.response_format = {
          type: "json_object",
        };
      }

      const response = await fetch(provider.url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${provider.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
        signal: AbortSignal.timeout(getProviderTimeout(provider)),
        cache: "no-store",
      });

      if (!response.ok) {
        const detail = (await response.text()).slice(0, 300);
        const retryable = RETRYABLE_STATUSES.has(response.status);

        throw new ProviderError(
          `${provider.name} returned HTTP ${response.status}: ${detail}`,
          retryable
        );
      }

      const payload = (await response.json()) as ProviderPayload;
      const content = extractContent(
        payload.choices?.[0]?.message?.content
      );

      if (!content) {
        throw new ProviderError(
          `${provider.name} returned an empty response.`,
          true
        );
      }

      return parseModelJson(content);
    } catch (error) {
      lastError = error;

      // Do not spend another full timeout retrying a timed-out request.
      const isTimeout =
        error instanceof Error &&
        (error.name === "TimeoutError" || error.name === "AbortError");

      const retryable =
        !isTimeout &&
        (error instanceof ProviderError
          ? error.retryable
          : false);

      if (!retryable || attempt === MAX_ATTEMPTS) {
        break;
      }

      await sleep(700 * attempt);
    }
  }

  if (lastError instanceof Error) {
    throw lastError;
  }

  throw new Error(`${provider.name} request failed.`);
}

export async function createChatCompletion(
  messages: ChatMessage[]
): Promise<Record<string, unknown>> {
  const providers = getProviders();

  if (providers.length === 0) {
    throw new Error(
      "AI is not configured. Set GEMINI_API_KEY, NVIDIA_API_KEY or GROQ_API_KEY in .env.local."
    );
  }

  const failures: string[] = [];

  // Priority: Gemini → NVIDIA → Groq.
  for (const provider of providers) {
    const startedAt = Date.now();

    try {
      console.info(`AlignCV: trying ${provider.name}`, {
        model: provider.model,
        timeoutMs: getProviderTimeout(provider),
      });

      const result = await requestProvider(provider, messages);

      console.info(
        `AlignCV: ${provider.name} succeeded in ${Date.now() - startedAt}ms`
      );

      return result;
    } catch (error) {
      const detail =
        error instanceof Error
          ? error.message
          : "Unknown provider error";

      console.error("AlignCV provider failed", {
        provider: provider.name,
        elapsedMs: Date.now() - startedAt,
        error: detail,
      });

      failures.push(provider.name);
    }
  }

  console.error(
    "AlignCV: all configured AI providers failed",
    failures
  );

  throw new Error(
    "All configured AI providers failed. Please try again shortly."
  );
}
