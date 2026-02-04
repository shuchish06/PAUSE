document.addEventListener('DOMContentLoaded', () => {
  const modeSelect = document.getElementById('modeSelect');
  const limitInput = document.getElementById('limitInput');
  const limitLabel = document.getElementById('limitLabel');
  const saveBtn = document.getElementById('saveBtn');
  const status = document.getElementById('status');

  // Load saved settings when popup opens
  chrome.storage.local.get(['mode', 'limit'], (data) => {
    if (data.mode) modeSelect.value = data.mode;
    if (data.limit) limitInput.value = data.limit;
    updateLabel();
  });

  // Update label text based on selection
  modeSelect.addEventListener('change', updateLabel);

  function updateLabel() {
    if (modeSelect.value === 'time') {
      limitLabel.textContent = "Limit (Minutes):";
    } else {
      limitLabel.textContent = "Limit (Bloct at limit Videos):";
    }
  }

  // Save settings
  saveBtn.addEventListener('click', () => {
    const mode = modeSelect.value;
    const limit = parseInt(limitInput.value);

    if (!limit || limit < 1) {
      status.textContent = "Please enter a valid number.";
      status.style.color = "red";
      return;
    }

    // Save to Chrome Storage
    // We also reset the 'currentUsage' so the new limit applies fresh
    chrome.storage.local.set({
      mode: mode,
      limit: limit,
      currentUsage: 0, 
      lastReset: Date.now() 
    }, () => {
      status.textContent = "Settings Saved!";
      status.style.color = "green";
      setTimeout(() => status.textContent = "", 2000);
    });
  });
});