"use client";

import React, { useState } from "react";
import { Download } from "lucide-react";

/**
 * Small CSV download button. `onDownload` should call one of the
 * download* helpers from `@/lib/analytics-export`.
 */
export function ExportCsvButton({
    onDownload,
    label,
    title,
    variant = "default",
}: {
    onDownload: () => Promise<void>;
    label: string;
    title?: string;
    variant?: "default" | "compact";
}) {
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);

    async function handleClick() {
        if (busy) return;
        setBusy(true);
        setFailed(false);
        try {
            await onDownload();
        } catch {
            setFailed(true);
            window.setTimeout(() => setFailed(false), 2500);
        } finally {
            setBusy(false);
        }
    }

    if (variant === "compact") {
        return (
            <button
                type="button"
                title={title ?? label}
                onClick={() => void handleClick()}
                disabled={busy}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-background p-1.5 text-foreground transition-colors hover:bg-muted disabled:opacity-60"
            >
                <Download
                    className={`size-4 ${failed ? "text-destructive" : ""}`}
                />
            </button>
        );
    }

    return (
        <button
            type="button"
            title={title ?? label}
            onClick={() => void handleClick()}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-[12px] font-semibold text-foreground transition-colors hover:bg-muted disabled:opacity-60"
        >
            <Download
                className={`size-3.5 ${failed ? "text-destructive" : ""}`}
            />
            <span>
                {busy ? "Exporting…" : failed ? "Export failed" : label}
            </span>
        </button>
    );
}
