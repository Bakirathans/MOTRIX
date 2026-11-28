(function (global) {
    "use strict";

    var VIEW_STORAGE_KEY = "bolbahi-view-mode";
    var SETTINGS_STORAGE_KEY = "bolbahi-settings";

    var DEFAULT_SETTINGS = {
        shopName: "Sri Murugan Bike Care",
        ownerName: "Mechanic",
        ttsEnabled: true,
        autoAnalyze: true
    };

    function loadSettings() {
        try {
            var raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
            if (!raw) return Object.assign({}, DEFAULT_SETTINGS);
            return Object.assign({}, DEFAULT_SETTINGS, JSON.parse(raw));
        } catch (err) {
            return Object.assign({}, DEFAULT_SETTINGS);
        }
    }

    function saveSettings(next) {
        var merged = Object.assign({}, DEFAULT_SETTINGS, next);
        try {
            localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(merged));
        } catch (err) {
            // Ignore storage errors
        }
        applySettingsToUi(merged);
        return merged;
    }

    function getInitials(name) {
        var parts = String(name || "B").trim().split(/\s+/);
        if (parts.length >= 2) {
            return (parts[0][0] + parts[1][0]).toUpperCase();
        }
        return String(name || "B").slice(0, 2).toUpperCase();
    }

    function applySettingsToUi(settings) {
        var shopNameEl = document.querySelector(".shop-name");
        var shopRoleEl = document.querySelector(".shop-role");
        var shopAvatarEl = document.querySelector(".shop-avatar");
        var dashHeadingEl = document.getElementById("dash-heading");

        if (shopNameEl) shopNameEl.textContent = settings.shopName;
        if (shopRoleEl) shopRoleEl.textContent = settings.ownerName || "Shop Owner";
        if (shopAvatarEl) shopAvatarEl.textContent = getInitials(settings.shopName);
        if (dashHeadingEl) dashHeadingEl.textContent = "Vanakkam, " + (settings.ownerName || "Mechanic");

        var shopInput = document.getElementById("settings-shop-name");
        var ownerInput = document.getElementById("settings-owner-name");
        var ttsToggle = document.getElementById("settings-tts-toggle");
        var autoToggle = document.getElementById("settings-auto-analyze-toggle");

        if (shopInput) shopInput.value = settings.shopName;
        if (ownerInput) ownerInput.value = settings.ownerName;
        if (ttsToggle) ttsToggle.checked = Boolean(settings.ttsEnabled);
        if (autoToggle) autoToggle.checked = Boolean(settings.autoAnalyze);
    }

    function isTtsEnabled() {
        return Boolean(loadSettings().ttsEnabled);
    }

    function isAutoAnalyzeEnabled() {
        return Boolean(loadSettings().autoAnalyze);
    }

    function initSettings() {
        var current = loadSettings();
        applySettingsToUi(current);

        var profileForm = document.getElementById("settings-profile-form");
        if (profileForm) {
            profileForm.addEventListener("submit", function (evt) {
                evt.preventDefault();
                var shopName = document.getElementById("settings-shop-name").value.trim() || DEFAULT_SETTINGS.shopName;
                var ownerName = document.getElementById("settings-owner-name").value.trim() || DEFAULT_SETTINGS.ownerName;
                var latest = loadSettings();
                latest.shopName = shopName;
                latest.ownerName = ownerName;
                saveSettings(latest);
                global.BolBahi.ui.showToast("Shop profile updated.");
            });
        }

        var ttsToggle = document.getElementById("settings-tts-toggle");
        if (ttsToggle) {
            ttsToggle.addEventListener("change", function () {
                var latest = loadSettings();
                latest.ttsEnabled = ttsToggle.checked;
                saveSettings(latest);
                if (!latest.ttsEnabled && global.BolBahi.speechOutput) {
                    global.BolBahi.speechOutput.stop();
                }
                global.BolBahi.ui.showToast(latest.ttsEnabled ? "Spoken responses enabled." : "Spoken responses muted.");
            });
        }

        var autoToggle = document.getElementById("settings-auto-analyze-toggle");
        if (autoToggle) {
            autoToggle.addEventListener("change", function () {
                var latest = loadSettings();
                latest.autoAnalyze = autoToggle.checked;
                saveSettings(latest);
                global.BolBahi.ui.showToast(latest.autoAnalyze ? "Auto-understand enabled." : "Auto-understand disabled.");
            });
        }

        var checkBackendBtn = document.getElementById("settings-check-backend-btn");
        if (checkBackendBtn) {
            checkBackendBtn.addEventListener("click", async function () {
                var statusEl = document.getElementById("settings-backend-status");
                if (statusEl) statusEl.textContent = "Checking...";
                try {
                    await global.BolBahi.api.checkHealth();
                    if (statusEl) statusEl.textContent = "Connected (SQLite)";
                    global.BolBahi.ui.showToast("Backend is UP and SQLite is connected.");
                } catch (err) {
                    if (statusEl) statusEl.textContent = "Offline";
                    global.BolBahi.ui.showToast(err.message || "Backend unreachable.");
                }
            });
        }

        var resetBtn = document.getElementById("settings-reset-btn");
        if (resetBtn) {
            resetBtn.addEventListener("click", function () {
                saveSettings(DEFAULT_SETTINGS);
                global.BolBahi.theme.setPreference("system");
                setViewMode("desktop");
                global.BolBahi.ui.showToast("Preferences reset to defaults.");
            });
        }
    }

    var SCREEN_TITLES = {
        dashboard: "Dashboard",
        voice: "Voice Assistant",
        jobs: "Job History",
        payments: "Payment Overview",
        settings: "Settings"
    };

    function setViewMode(mode) {
        var safeMode = mode === "mobile" ? "mobile" : "desktop";
        document.body.setAttribute("data-view", safeMode);
        try {
            localStorage.setItem(VIEW_STORAGE_KEY, safeMode);
        } catch (err) {
            // Ignore storage errors
        }
        document.querySelectorAll("[data-view-mode]").forEach(function (btn) {
            var active = btn.getAttribute("data-view-mode") === safeMode;
            btn.classList.toggle("is-active", active);
            btn.setAttribute("aria-pressed", active ? "true" : "false");
        });
    }

    function initViewMode() {
        var saved = "desktop";
        try {
            saved = localStorage.getItem(VIEW_STORAGE_KEY) || "desktop";
        } catch (err) {
            saved = "desktop";
        }
        setViewMode(saved);

        document.querySelectorAll("[data-view-mode]").forEach(function (btn) {
            btn.addEventListener("click", function () {
                setViewMode(btn.getAttribute("data-view-mode"));
            });
        });

        var returnBtn = document.getElementById("return-desktop-btn");
        if (returnBtn) {
            returnBtn.addEventListener("click", function () {
                setViewMode("desktop");
            });
        }
    }

    function navigateTo(screenId) {
        if (!SCREEN_TITLES[screenId]) return;

        if (screenId !== "voice" && global.BolBahi.voiceUi) {
            global.BolBahi.voiceUi.stopIfActive();
        }

        document.querySelectorAll(".screen").forEach(function (sec) {
            sec.classList.toggle("hidden", sec.id !== "screen-" + screenId);
        });

        document.querySelectorAll("[data-nav]").forEach(function (btn) {
            var isMatch = btn.getAttribute("data-nav") === screenId;
            if (btn.classList.contains("nav-item") || btn.classList.contains("mobile-nav-item") || btn.classList.contains("mobile-nav-voice")) {
                btn.classList.toggle("is-active", isMatch);
                if (isMatch) {
                    btn.setAttribute("aria-current", "page");
                } else {
                    btn.removeAttribute("aria-current");
                }
            }
        });

        var titleEl = document.getElementById("header-page-title");
        if (titleEl) {
            titleEl.textContent = SCREEN_TITLES[screenId];
        }

        var mainWrapper = document.querySelector(".main-wrapper");
        if (mainWrapper) {
            mainWrapper.scrollTop = 0;
        }
        window.scrollTo(0, 0);
    }

    function getTodayIso() {
        var now = new Date();
        return now.getFullYear() + "-" +
            String(now.getMonth() + 1).padStart(2, "0") + "-" +
            String(now.getDate()).padStart(2, "0");
    }

    function renderDashboard(jobs, paymentSummary, errorMessage) {
        var ui = global.BolBahi.ui;
        var dateEl = document.getElementById("dash-date");
        var statusBadge = document.getElementById("dash-backend-badge");

        if (dateEl) {
            dateEl.textContent = new Date().toLocaleDateString("en-IN", {
                weekday: "short",
                day: "numeric",
                month: "short"
            });
        }

        if (statusBadge) {
            if (errorMessage) {
                statusBadge.textContent = "Backend Offline";
                statusBadge.className = "badge badge-error";
            } else {
                statusBadge.textContent = "SQLite Connected";
                statusBadge.className = "badge badge-done";
            }
        }

        var list = Array.isArray(jobs) ? jobs : [];
        var todayIso = getTodayIso();

        var todayCount = list.filter(function (j) {
            return (j.createdAt && String(j.createdAt).indexOf(todayIso) === 0) ||
                   (j.pickupDate && String(j.pickupDate) === todayIso);
        }).length;
        var activeCount = list.filter(function (j) {
            return j.status === "PENDING" || j.status === "IN_PROGRESS";
        }).length;
        var completedCount = list.filter(function (j) {
            return j.status === "COMPLETED";
        }).length;
        var todayCollection = list.reduce(function (sum, j) {
            var isCreatedToday = j.createdAt && String(j.createdAt).indexOf(todayIso) === 0;
            return isCreatedToday ? sum + (Number(j.advanceAmount) || 0) : sum;
        }, 0);

        document.getElementById("kpi-today").textContent = errorMessage ? "--" : String(todayCount);
        document.getElementById("kpi-active").textContent = errorMessage ? "--" : String(activeCount);
        document.getElementById("kpi-completed").textContent = errorMessage ? "--" : String(completedCount);
        document.getElementById("kpi-pending").textContent = errorMessage || !paymentSummary
            ? "--"
            : ui.formatCurrency(paymentSummary.totalPendingAmount);

        var todayColEl = document.getElementById("kpi-today-collection");
        if (todayColEl) {
            todayColEl.textContent = errorMessage ? "--" : ui.formatCurrency(todayCollection);
        }

        var settingsBackendEl = document.getElementById("settings-backend-status");
        if (settingsBackendEl) {
            settingsBackendEl.textContent = errorMessage ? "Offline" : "Connected (SQLite)";
        }

        var recentContainer = document.getElementById("dash-recent-jobs");
        if (recentContainer) {
            recentContainer.innerHTML = "";
            if (errorMessage) {
                recentContainer.innerHTML = '<div class="voice-alert">' + ui.escapeHtml(errorMessage) + "</div>";
            } else if (list.length === 0) {
                recentContainer.innerHTML = '<p class="welcome-subtitle">No repair jobs saved yet. Tap "Speak to MOTRIX" to log your first job.</p>';
            } else {
                list.slice(0, 3).forEach(function (job) {
                    recentContainer.appendChild(global.BolBahi.jobs.renderJobRow(job));
                });
            }
        }
    }

    async function refreshAllViews() {
        var jobsResult = null;
        var paymentResult = null;
        var errorMsg = null;

        try {
            var results = await Promise.all([
                global.BolBahi.jobs.loadJobs(),
                global.BolBahi.payments.loadPendingPayments()
            ]);
            jobsResult = results[0];
            paymentResult = results[1];
        } catch (err) {
            errorMsg = err.message || "Unable to connect to Spring Boot backend.";
        }

        if (!jobsResult && global.BolBahi.jobs.getCachedJobs().length === 0 && !paymentResult) {
            try {
                await global.BolBahi.api.checkHealth();
            } catch (healthErr) {
                errorMsg = healthErr.message;
            }
        }

        renderDashboard(jobsResult, paymentResult, errorMsg);
    }

    function init() {
        global.BolBahi.theme.init();
        initViewMode();
        initSettings();
        global.BolBahi.ui.initModalHandlers();
        global.BolBahi.jobs.init();
        global.BolBahi.payments.init();
        global.BolBahi.voiceUi.init();

        document.querySelectorAll("[data-nav]").forEach(function (btn) {
            btn.addEventListener("click", function () {
                navigateTo(btn.getAttribute("data-nav"));
            });
        });

        var dashMic = document.getElementById("dash-mic-btn");
        if (dashMic) {
            dashMic.addEventListener("click", function () {
                navigateTo("voice");
            });
        }

        var mobileSearchBtn = document.getElementById("mobile-search-btn");
        if (mobileSearchBtn) {
            mobileSearchBtn.addEventListener("click", function () {
                navigateTo("jobs");
                var input = document.getElementById("jobs-search-input");
                if (input) input.focus();
            });
        }

        refreshAllViews();
    }

    global.BolBahi = global.BolBahi || {};
    global.BolBahi.app = {
        init: init,
        navigateTo: navigateTo,
        setViewMode: setViewMode,
        refreshAllViews: refreshAllViews,
        isTtsEnabled: isTtsEnabled,
        isAutoAnalyzeEnabled: isAutoAnalyzeEnabled
    };

    document.addEventListener("DOMContentLoaded", init);
})(window);
