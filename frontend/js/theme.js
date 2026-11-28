(function (global) {
    "use strict";

    var STORAGE_KEY = "bolbahi-theme";
    var VALID_PREFS = ["system", "light", "dark"];
    var mediaQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

    function getPreference() {
        try {
            var stored = localStorage.getItem(STORAGE_KEY);
            return VALID_PREFS.indexOf(stored) !== -1 ? stored : "system";
        } catch (err) {
            return "system";
        }
    }

    function resolveTheme(preference) {
        if (preference === "light" || preference === "dark") {
            return preference;
        }
        return mediaQuery && mediaQuery.matches ? "dark" : "light";
    }

    function applyTheme(preference) {
        var resolved = resolveTheme(preference);
        document.documentElement.setAttribute("data-theme", resolved);
        syncButtons(preference);
    }

    function setPreference(preference) {
        var safePref = VALID_PREFS.indexOf(preference) !== -1 ? preference : "system";
        try {
            localStorage.setItem(STORAGE_KEY, safePref);
        } catch (err) {
            // Ignore storage errors in restricted environments
        }
        applyTheme(safePref);
    }

    function syncButtons(activePref) {
        var buttons = document.querySelectorAll("[data-theme-pref]");
        buttons.forEach(function (btn) {
            var isMatch = btn.getAttribute("data-theme-pref") === activePref;
            btn.classList.toggle("is-active", isMatch);
            btn.setAttribute("aria-pressed", isMatch ? "true" : "false");
        });
    }

    function init() {
        applyTheme(getPreference());

        document.querySelectorAll("[data-theme-pref]").forEach(function (btn) {
            btn.addEventListener("click", function () {
                setPreference(btn.getAttribute("data-theme-pref"));
            });
        });

        if (mediaQuery) {
            var onSystemChange = function () {
                if (getPreference() === "system") {
                    applyTheme("system");
                }
            };
            if (mediaQuery.addEventListener) {
                mediaQuery.addEventListener("change", onSystemChange);
            } else if (mediaQuery.addListener) {
                mediaQuery.addListener(onSystemChange);
            }
        }
    }

    global.BolBahi = global.BolBahi || {};
    global.BolBahi.theme = {
        init: init,
        getPreference: getPreference,
        setPreference: setPreference,
        resolveTheme: resolveTheme
    };
})(window);
