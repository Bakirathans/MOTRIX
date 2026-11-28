(function (global) {
    "use strict";

    var synth = global.speechSynthesis || null;

    function isSupported() {
        return Boolean(synth && typeof global.SpeechSynthesisUtterance === "function");
    }

    function stop() {
        if (isSupported()) {
            try {
                synth.cancel();
            } catch (err) {
                // Ignore synthesis cancel errors
            }
        }
    }

    function pickVoice(langCode) {
        if (!isSupported()) return null;
        var voices = synth.getVoices ? synth.getVoices() : [];
        if (!voices || voices.length === 0) return null;

        var prefix = (langCode || "en-IN").toLowerCase().split("-")[0];
        var exact = voices.find(function (v) {
            return v.lang && v.lang.toLowerCase() === (langCode || "").toLowerCase();
        });
        if (exact) return exact;

        return voices.find(function (v) {
            return v.lang && v.lang.toLowerCase().indexOf(prefix) === 0;
        }) || null;
    }

    function speak(text, langCode, onStateChange) {
        var message = (text || "").trim();
        if (!message || !isSupported()) {
            if (typeof onStateChange === "function") onStateChange(false);
            return false;
        }

        if (global.BolBahi && global.BolBahi.app && !global.BolBahi.app.isTtsEnabled()) {
            if (typeof onStateChange === "function") onStateChange(false);
            return false;
        }

        // Never interrupt an active microphone recognition session
        if (global.BolBahi && global.BolBahi.voice && global.BolBahi.voice.getState() === "listening") {
            if (typeof onStateChange === "function") onStateChange(false);
            return false;
        }

        stop();
        try {
            var utterance = new global.SpeechSynthesisUtterance(message);
            var targetLang = langCode === "ta-IN" ? "ta-IN" : "en-IN";
            utterance.lang = targetLang;
            var voice = pickVoice(targetLang);
            if (voice) {
                utterance.voice = voice;
            }
            utterance.rate = 1.0;
            utterance.onstart = function () {
                if (typeof onStateChange === "function") onStateChange(true);
            };
            utterance.onend = function () {
                if (typeof onStateChange === "function") onStateChange(false);
            };
            utterance.onerror = function () {
                if (typeof onStateChange === "function") onStateChange(false);
            };
            synth.speak(utterance);
            return true;
        } catch (err) {
            if (typeof onStateChange === "function") onStateChange(false);
            return false;
        }
    }

    global.BolBahi = global.BolBahi || {};
    global.BolBahi.speechOutput = {
        isSupported: isSupported,
        speak: speak,
        stop: stop
    };
})(window);
