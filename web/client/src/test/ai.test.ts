import { afterEach, describe, expect, it, vi } from "vitest";

const generateContentMock = vi.fn(async () => ({
  response: { text: () => "Cloud fallback sentence about _____." },
}));

vi.mock("firebase/app", () => ({
  initializeApp: vi.fn(() => ({})),
}));

vi.mock("firebase/app-check", () => ({
  initializeAppCheck: vi.fn(),
  ReCaptchaEnterpriseProvider: vi.fn(),
}));

vi.mock("firebase/ai", () => ({
  getAI: vi.fn(() => ({})),
  GoogleAIBackend: vi.fn(),
  InferenceMode: { PREFER_ON_DEVICE: "prefer_on_device", ONLY_IN_CLOUD: "only_in_cloud" },
  getGenerativeModel: vi.fn(() => ({ generateContent: generateContentMock })),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  vi.resetModules();
});

describe("Hybrid AI routing and spoiler guard", () => {
  it("runs on-device, strips asterisks, and redacts leaked target words when LanguageModel is available", async () => {
    vi.stubGlobal("LanguageModel", {
      availability: async () => "available",
      create: async () => ({
        prompt: async (text: string) =>
          text === "Hi" ? "Hi" : "**I found a letter in the mailbox.**",
        destroy: () => {},
      }),
    });

    const { generateContextSentence } = await import("@/lib/ai");
    const res = await generateContextSentence("手紙", "tegami", "letter", "toilet paper", "Japanese", false);

    expect(res.source).toBe("on-device");
    expect(res.data).toBe("I found a _____ in the mailbox.");
    expect(generateContentMock).not.toHaveBeenCalled();
  });

  it("bypasses local Nano and routes to Cloud when forceCloud is true", async () => {
    vi.stubGlobal("LanguageModel", {
      availability: async () => "available",
      create: vi.fn(),
    });

    const { generateContextSentence } = await import("@/lib/ai");
    const res = await generateContextSentence("手紙", "tegami", "letter", "toilet paper", "Japanese", true);

    expect(res.source).toBe("cloud");
    expect(generateContentMock).toHaveBeenCalledTimes(1);
  });
});