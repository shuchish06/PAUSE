// CONFIGURATION
let settings = {
    mode: 'time', // 'time' or 'count'
    limit: 15,    // Default limit
    currentUsage: 0,
    blockedUntil: 0
};

let trackingInterval = null;
let currentUrl = '';
let lastVideoId = '';

// 1. INITIALIZATION: Load settings from storage
function init() {
    chrome.storage.local.get(['mode', 'limit', 'currentUsage', 'blockedUntil', 'lastReset'], (data) => {
        if (data.mode) settings.mode = data.mode;
        if (data.limit) settings.limit = data.limit;
        if (data.currentUsage) settings.currentUsage = data.currentUsage;
        if (data.blockedUntil) settings.blockedUntil = data.blockedUntil;
        
        // Reset usage if it's a new day (optional, but good practice) or manual reset needed? 
        // For this MVP, we focus on the 8-hour block logic.
        
        // Start the watcher
        setInterval(checkStatus, 1000); 
    });
}

// 2. THE WATCHER: Runs every second
function checkStatus() {
    // A. Check if we are currently blocked
    if (Date.now() < settings.blockedUntil) {
        if (isShortsOrReels()) {
            showBlockingOverlay();
        }
        return; // Stop here if blocked
    } else if (settings.blockedUntil > 0 && Date.now() > settings.blockedUntil) {
        // Block time expired, reset everything
        settings.blockedUntil = 0;
        settings.currentUsage = 0;
        chrome.storage.local.set({ blockedUntil: 0, currentUsage: 0 });
        removeBlockingOverlay();
    }

    // B. Check if we are watching Shorts/Reels
    if (isShortsOrReels()) {
        trackUsage();
    }
}

// 3. DETECTOR: Are we on a restricted page?
function isShortsOrReels() {
    const url = window.location.href;
    return url.includes('/shorts/') || url.includes('/reels/');
}

// 4. TRACKING LOGIC
function trackUsage() {
    const url = window.location.href;

    // TIME MODE: Count seconds
    if (settings.mode === 'time') {
        // We run this function every 1 second, so simply increment
        settings.currentUsage += (1 / 60); // Add 1 second (converted to minutes)
        
        // Save progress every 5 seconds (to avoid spamming storage)
        if (Math.floor(settings.currentUsage) % 5 === 0) {
             chrome.storage.local.set({ currentUsage: settings.currentUsage });
        }
    } 
    
    // COUNT MODE: Count videos
    else if (settings.mode === 'count') {
        // If the URL changed since last check, it's a new video
        if (url !== currentUrl) {
            currentUrl = url;
            settings.currentUsage += 1;
            chrome.storage.local.set({ currentUsage: settings.currentUsage });
            console.log(`Video Count: ${settings.currentUsage} / ${settings.limit}`);
        }
    }

    // CHECK LIMIT
    if (settings.currentUsage >= settings.limit) {
        activateBlock();
    }
}

// 5. ACTIVATE THE 8-HOUR BLOCK
function activateBlock() {
    const eightHours = 8 * 60 * 60 * 1000;
    const releaseTime = Date.now() + eightHours;
    
    settings.blockedUntil = releaseTime;
    chrome.storage.local.set({ blockedUntil: releaseTime });
    
    showBlockingOverlay();
}

// 6. THE UI: Create the "Go Away" screen
function showBlockingOverlay() {
    if (document.getElementById('focus-guard-overlay')) return; // Already exists

    const overlay = document.createElement('div');
    overlay.id = 'focus-guard-overlay';
    overlay.innerHTML = `
        <div style="text-align:center;">
            <h1 style="font-size: 40px; margin-bottom: 20px;">🚫 Time's Up!</h1>
            <p style="font-size: 20px;">You've hit your limit.</p>
            <p style="font-size: 16px; color: #ccc;">Come back in 8 hours.</p>
        </div>
    `;

    // Apply styles via JS to avoid needing a separate CSS file
    Object.assign(overlay.style, {
        position: 'fixed',
        top: '0',
        left: '0',
        width: '100vw',
        height: '100vh',
        backgroundColor: 'rgba(0, 0, 0, 0.95)',
        zIndex: '999999',
        color: 'white',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        fontFamily: 'Arial, sans-serif',
        pointerEvents: 'all' // Stops clicks from going through to the video
    });

    document.body.appendChild(overlay);
    
    // Attempt to pause video (YouTube/Instagram specific)
    const videos = document.querySelectorAll('video');
    videos.forEach(v => v.pause());
}

function removeBlockingOverlay() {
    const overlay = document.getElementById('focus-guard-overlay');
    if (overlay) overlay.remove();
}

// Start the engine
init(); 