chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message && message.type === "DOWNLOAD_TEXT") {
        const blob = new Blob([message.text], { type: "application/x-ndjson" });
        const url = URL.createObjectURL(blob);

        chrome.downloads.download(
            {
                url,
                filename: message.filename || "recording.jsonl",
                saveAs: true
            },
            () => {
                // Revoke later to allow download to start.
                setTimeout(() => URL.revokeObjectURL(url), 10_000);
            }
        );

        sendResponse({ ok: true });
        return true;
    }
    return false;
});