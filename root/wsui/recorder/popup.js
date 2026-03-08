async function sendToActiveTab(message) {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const tab = tabs[0];
    if (!tab || !tab.id) throw new Error("No active tab.");
    return chrome.tabs.sendMessage(tab.id, message);
}

function setStatus(text) {
    const status = document.getElementById("status");
    status.textContent = text;
}

async function refreshStatus() {
    try {
        const response = await sendToActiveTab({ type: "RECORDER_STATUS" });
        setStatus(
            `Recording: ${response.isRecording}\n` +
            `Records: ${response.recordCount}\n` +
            `Session: ${response.sessionId || "(none)"}`
        );
    } catch (error) {
        setStatus(`Could not reach content script.\nOpen a normal webpage tab.\n${String(error)}`);
    }
}

document.getElementById("startButton").addEventListener("click", async () => {
    await sendToActiveTab({ type: "RECORDER_START" });
    await refreshStatus();
});

document.getElementById("stopButton").addEventListener("click", async () => {
    await sendToActiveTab({ type: "RECORDER_STOP" });
    await refreshStatus();
});

document.getElementById("downloadButton").addEventListener("click", async () => {
    const response = await sendToActiveTab({ type: "RECORDER_EXPORT" });
    // background does the download
    await chrome.runtime.sendMessage({
        type: "DOWNLOAD_TEXT",
        filename: response.filename,
        text: response.jsonl
    });
    await refreshStatus();
});

document.getElementById("clearButton").addEventListener("click", async () => {
    await sendToActiveTab({ type: "RECORDER_CLEAR" });
    await refreshStatus();
});

refreshStatus();