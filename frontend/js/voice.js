(function (global) {
    "use strict";

    var SpeechRecognitionCtor = global.SpeechRecognition || global.webkitSpeechRecognition || null;

    var recognition = null;
    var state = SpeechRecognitionCtor ? "idle" : "unsupported";
    // ta-IN recognizes Tamil as well as mixed Tamil-English (Tanglish) speech;
    // en-IN ignores Tamil audio completely.
    var language = "ta-IN";
    var finalTranscript = "";
    var interimTranscript = "";
    var manualStopRequested = false;
    var handlers = {
        onStateChange: function () {},
        onTranscriptChange: function () {},
        onError: function () {},
        onSpeechEnd: function () {}
    };

    function isSupported() {
        return Boolean(SpeechRecognitionCtor);
    }

    function getState() {
        return state;
    }

    function getLanguage() {
        return language;
    }

    function setLanguage(nextLang) {
        if (nextLang === "ta-IN" || nextLang === "en-IN") {
            language = nextLang;
        }
    }

    function setState(nextState) {
        state = nextState;
        handlers.onStateChange(nextState);
    }

    function mapRecognitionError(errorCode) {
        switch (errorCode) {
            case "not-allowed":
            case "service-not-allowed":
                return {
                    code: errorCode,
                    message: "Microphone permission was denied. Allow mic access in browser settings or type your job note below."
                };
            case "audio-capture":
                return {
                    code: errorCode,
                    message: "No microphone was detected. Connect a mic or use manual text entry below."
                };
            case "no-speech":
                return {
                    code: errorCode,
                    message: "No speech detected (silence). Tap Start Listening to try again, or type below."
                };
            case "network":
                return {
                    code: errorCode,
                    message: "Browser speech service encountered a network error. Check connectivity or type below."
                };
            case "aborted":
                return {
                    code: errorCode,
                    message: "Listening was stopped."
                };
            default:
                return {
                    code: errorCode || "unknown",
                    message: "Speech recognition could not complete. You can retry or type your note manually."
                };
        }
    }

    function start() {
        if (!isSupported()) {
            setState("unsupported");
            handlers.onError({
                code: "unsupported",
                message: "Web Speech API is not supported in this browser. Please use manual text entry below."
            });
            return false;
        }

        if (state === "listening" || state === "processing") {
            return false;
        }

        manualStopRequested = false;
        finalTranscript = "";
        interimTranscript = "";
        handlers.onTranscriptChange("", "");

        try {
            recognition = new SpeechRecognitionCtor();
            recognition.lang = language;
            recognition.continuous = false;
            recognition.interimResults = true;
            recognition.maxAlternatives = 1;

            recognition.onstart = function () {
                setState("listening");
            };

            recognition.onresult = function (event) {
                var interim = "";
                for (var i = event.resultIndex; i < event.results.length; i++) {
                    var result = event.results[i];
                    var text = result[0] && result[0].transcript ? result[0].transcript : "";
                    if (result.isFinal) {
                        var trimmed = text.trim();
                        if (trimmed) {
                            finalTranscript = finalTranscript ? (finalTranscript + " " + trimmed) : trimmed;
                        }
                    } else {
                        interim += text;
                    }
                }
                interimTranscript = interim.trim();
                handlers.onTranscriptChange(finalTranscript, interimTranscript);
            };

            recognition.onerror = function (event) {
                interimTranscript = "";
                handlers.onTranscriptChange(finalTranscript, "");
                if (manualStopRequested && event.error === "aborted") {
                    setState("idle");
                    return;
                }
                var mapped = mapRecognitionError(event.error);
                setState("error");
                handlers.onError(mapped);
            };

            recognition.onend = function () {
                interimTranscript = "";
                handlers.onTranscriptChange(finalTranscript, "");
                recognition = null;
                var captured = finalTranscript.trim();
                if (state !== "error" && state !== "unsupported") {
                    setState("idle");
                    if (captured) {
                        handlers.onSpeechEnd(captured);
                    }
                }
            };

            recognition.start();
            return true;
        } catch (err) {
            recognition = null;
            setState("error");
            handlers.onError({
                code: "start-failed",
                message: "Could not start microphone recognition. Use manual text entry below."
            });
            return false;
        }
    }

    function stop() {
        if (!recognition) {
            if (state === "listening") {
                setState("idle");
            }
            return;
        }
        manualStopRequested = true;
        setState("processing");
        try {
            recognition.stop();
        } catch (err) {
            recognition = null;
            setState("idle");
        }
    }

    function setFinalTranscript(text) {
        finalTranscript = text == null ? "" : String(text);
    }

    function reset() {
        finalTranscript = "";
        interimTranscript = "";
        if (state === "error") {
            setState(isSupported() ? "idle" : "unsupported");
        }
        handlers.onTranscriptChange("", "");
    }

    function configure(callbacks) {
        if (!callbacks) return;
        if (typeof callbacks.onStateChange === "function") handlers.onStateChange = callbacks.onStateChange;
        if (typeof callbacks.onTranscriptChange === "function") handlers.onTranscriptChange = callbacks.onTranscriptChange;
        if (typeof callbacks.onError === "function") handlers.onError = callbacks.onError;
        if (typeof callbacks.onSpeechEnd === "function") handlers.onSpeechEnd = callbacks.onSpeechEnd;
    }

    global.BolBahi = global.BolBahi || {};
    global.BolBahi.voice = {
        isSupported: isSupported,
        getState: getState,
        getLanguage: getLanguage,
        setLanguage: setLanguage,
        start: start,
        stop: stop,
        reset: reset,
        setFinalTranscript: setFinalTranscript,
        configure: configure
    };
})(window);
