"use client";

import { getAccessToken } from "./auth-token";
import { refreshSession } from "@/context/services";

const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_URL?.trim() ||
    "http://localhost:3001/backend/v1";

/**
 * Fetch a CSV from the backend and trigger a browser download.
 * Retries once after refreshing the access token on a 401.
 */
export async function downloadCsv(
    path: string,
    filename: string,
): Promise<void> {
    const url = `${API_BASE_URL}${path}`;

    const doFetch = () =>
        fetch(url, {
            headers: {
                Authorization: `Bearer ${getAccessToken() ?? ""}`,
            },
        });

    let res = await doFetch();

    if (res.status === 401) {
        const refreshed = await refreshSession();
        if (refreshed.ok) {
            res = await doFetch();
        }
    }

    if (!res.ok) {
        throw new Error(`Export failed (${res.status})`);
    }

    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(blobUrl);
}

// --- Creator analytics (creator dashboard) ---------------------------------

export type AnalyticsExportKind = "sessions" | "summary";
export type AnalyticsExportPeriod = "today" | "week" | "month";

export async function downloadCreatorAnalyticsCsv(
    kind: AnalyticsExportKind,
    period: AnalyticsExportPeriod,
): Promise<void> {
    return downloadCsv(
        `/analytics/creator/${kind}/export?period=${period}`,
        `creator-${kind}-${period}.csv`,
    );
}

// --- Admin (admin dashboard, creators, creator detail) ----------------------

export async function downloadAdminOverviewCsv(days = 90): Promise<void> {
    return downloadCsv(
        `/admin/overview/export?days=${days}`,
        `admin-overview-${days}d.csv`,
    );
}

export async function downloadAdminCreatorsCsv(): Promise<void> {
    return downloadCsv(`/admin/creators/export`, "admin-creators.csv");
}

export async function downloadAdminCreatorSessionsCsv(
    creatorId: number,
    days = 90,
): Promise<void> {
    return downloadCsv(
        `/admin/creators/${creatorId}/sessions/export?days=${days}`,
        `creator-${creatorId}-sessions-${days}d.csv`,
    );
}

// --- Game leaderboards (user dashboard + admin all-games board) -------------

export async function downloadLeaderboardCsv(
    slug: string,
    day?: string,
    limit = 200,
): Promise<void> {
    const dayParam = day ? `&day=${day}` : "";
    return downloadCsv(
        `/games/${slug}/leaderboard/export?limit=${limit}${dayParam}`,
        `leaderboard-${slug}${day ? `-${day}` : ""}.csv`,
    );
}
