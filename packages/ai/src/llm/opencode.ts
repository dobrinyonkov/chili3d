// Part of the Chili3d Project, under the AGPL-3.0 License.
// See LICENSE file in the project root for full license information.

/**
 * OpenCode's gateway routes requests per conversation and refuses a request without an
 * `x-opencode-session` header (`400 MissingSessionID`). The session is the caller's to name, so one
 * id per provider instance keeps a chat conversation on one route, which is also what the gateway's
 * cache-affinity wants. The browser reaches the gateway through the same-origin Pages Function
 * under `/api/opencode` (the gateway sends no CORS headers of its own).
 */
export function isOpenCodeBaseURL(url: string): boolean {
    if (url.startsWith("/api/opencode")) return true;
    try {
        const { hostname, pathname } = new URL(url, "http://localhost");
        return (
            hostname === "opencode.ai" ||
            hostname.endsWith(".opencode.ai") ||
            pathname.startsWith("/api/opencode")
        );
    } catch {
        return false;
    }
}

/** A root-relative base URL is resolved against the page's origin, so a deployment can point at
 * its own same-origin OpenCode proxy without baking the host into the app. */
export function resolveBaseURL(baseURL: string | undefined, fallback: string): string {
    const raw = baseURL?.trim() || fallback;
    const absolute =
        raw.startsWith("/") && typeof location !== "undefined" ? `${location.origin}${raw}` : raw;
    return absolute.replace(/\/+$/, "");
}

export function openCodeHeaders(baseURL: string): Record<string, string> | undefined {
    if (!isOpenCodeBaseURL(baseURL)) return undefined;
    return {
        "x-opencode-session": crypto.randomUUID(),
        "x-opencode-client": "chili3d",
    };
}
