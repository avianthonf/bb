import { describe, expect, it } from "vitest";
import type { MachineSummary } from "@/server/api";
import type { OAuthGrantView } from "@/server/oauth";
import { appTarget, appTitle, deviceStatus } from "./dashboard-groups";

function device(
  id: string,
  overrides: Partial<MachineSummary> = {},
): MachineSummary {
  return {
    id,
    name: null,
    kind: null,
    subdomain: null,
    online: false,
    lastSeenAt: null,
    unused: false,
    createdAt: 0,
    ...overrides,
  };
}

describe("dashboard devices", () => {
  it("shows when a device was last used to the day", () => {
    const now = new Date(2026, 10, 6, 9, 0).getTime();
    const at = (day: number, hour: number) =>
      new Date(2026, 10, day, hour).getTime();
    expect(deviceStatus(device("a"), now)).toBe("Not used yet");
    expect(
      deviceStatus(device("b", { online: true, lastSeenAt: at(1, 9) }), now),
    ).toBe("Online");
    expect(deviceStatus(device("c", { lastSeenAt: at(6, 0) }), now)).toBe(
      "Today",
    );
    expect(deviceStatus(device("d", { lastSeenAt: at(5, 23) }), now)).toBe(
      "Yesterday",
    );
    expect(deviceStatus(device("e", { lastSeenAt: at(3, 10) }), now)).toBe(
      "3 days ago",
    );
  });
});

describe("dashboard connected apps", () => {
  function grant(pluginId: string | null): OAuthGrantView {
    return {
      id: "grant-1",
      clientId: "https://claude.ai/oauth/client.json",
      clientName: "Claude",
      serverId: "srv-1",
      serverHandle: "sawyer",
      scope: pluginId === null ? "bb" : `plugin:${pluginId}`,
      pluginId,
      createdAt: 0,
      lastUsedAt: null,
    };
  }

  it("names the plugin an app can reach, and only that plugin", () => {
    expect(appTitle(grant(null))).toBe("Claude · sawyer");
    expect(appTarget(grant(null))).toBe("sawyer");
    expect(appTitle(grant("antiphon"))).toBe(
      "Claude · sawyer · antiphon plugin",
    );
    expect(appTarget(grant("antiphon"))).toBe("the antiphon plugin on sawyer");
  });
});
