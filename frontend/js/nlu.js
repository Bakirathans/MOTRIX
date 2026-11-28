(function (root) {
    "use strict";

    var INTENTS = {
        CREATE_JOB: "CREATE_JOB",
        SEARCH_JOB: "SEARCH_JOB",
        CHECK_JOB_STATUS: "CHECK_JOB_STATUS",
        CHECK_PENDING_PAYMENTS: "CHECK_PENDING_PAYMENTS",
        CHECK_TODAY_PENDING_WORK: "CHECK_TODAY_PENDING_WORK",
        UPDATE_JOB_STATUS: "UPDATE_JOB_STATUS",
        UNKNOWN: "UNKNOWN"
    };

    var KNOWN_VEHICLES = [
        "honda activa", "activa", "honda shine", "shine",
        "bajaj pulsar", "pulsar", "tvs apache", "apache",
        "royal enfield", "classic 350", "splendor", "scooty",
        "scooter", "motorcycle", "bike", "car", "பைக்", "ஸ்கூட்டர்", "வண்டி"
    ];

    function toIsoDate(date) {
        var year = date.getFullYear();
        var month = String(date.getMonth() + 1).padStart(2, "0");
        var day = String(date.getDate()).padStart(2, "0");
        return year + "-" + month + "-" + day;
    }

    function capitalizeWords(text) {
        return text
            .trim()
            .split(/\s+/)
            .map(function (word) {
                if (!word) return "";
                // Preserve non-Latin scripts (e.g., Tamil) as-is
                if (/[^\u0000-\u007F]/.test(word)) return word;
                return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
            })
            .join(" ");
    }

    /**
     * Step 1: Deterministic intent detection (separate from field extraction).
     */
    function detectIntent(rawTranscript) {
        var text = (rawTranscript || "").trim();
        if (!text) {
            return INTENTS.UNKNOWN;
        }
        var lower = text.toLowerCase();

        // Pending payments queries (English, Tanglish, Tamil)
        if (/(balance|pending payment|payments|yaaru.*kudukkanum|payment due|who owes|how much pending|unpaid|பேலன்ஸ்|பாக்கி|கொடுக்கணும்|கட்டணும்)/i.test(lower)) {
            return INTENTS.CHECK_PENDING_PAYMENTS;
        }

        // Today's pending work queries
        if (/(innaikku|today|இன்னைக்கு|இன்று).*(pending|work|jobs|enna|வேலை|பெண்டிங்)|(pending|work|jobs).*(today|innaikku|இன்று)/i.test(lower)) {
            return INTENTS.CHECK_TODAY_PENDING_WORK;
        }

        // Status check queries
        if (/(status enna|what is.*status|status of|check status|job status|ready aayiducha|is .* ready|\bstatus\b|ஸ்டேட்டஸ்|ரெடியா|ஆயிடுச்சா)/i.test(lower) &&
            !/(complete|completed|delivered|in progress|mark .*)/i.test(lower)) {
            return INTENTS.CHECK_JOB_STATUS;
        }

        // Status update commands
        if (/(complete aayiduchu|completed|mark .* complete|done aayiduchu|finish aayiduchu|delivered|delivery done|handed over|in progress|start repair|started work|work started|முடிஞ்சது|முடிந்துவிட்டது|கம்ப்ளீட்|தயார்|டெலிவரி ஆயிடுச்சு|டெலிவரி பண்ணிட்டேன்|கொடுத்துட்டேன்)/i.test(lower) &&
            !/(vandhirukku|came for|came in|new job|add job|வந்திருக்கு|வந்தது|வந்தோம்|வந்தான்)/i.test(lower)) {
            return INTENTS.UPDATE_JOB_STATUS;
        }

        // Search queries
        if (/^(search|find|show|lookup|look up|get|தேடு|காட்டு)\b/i.test(lower) || /\b(search|find)\s+[a-z]+/i.test(lower)) {
            return INTENTS.SEARCH_JOB;
        }

        // Create job commands (English, Tanglish, Tamil)
        if (/(vandhirukku|came for|came in|came to|dropped off|new job|add job|repair-ku|repair ku|service|advance|pickup|oil change|brake|clutch|chain|punctur|fix|issue|பஞ்சர்|வந்திருக்கு|வந்தது|வந்தோம்|வந்தான்|சர்வீஸ்|ரிப்பேர்|அட்வான்ஸ்|டெலிவரி|பிக்கப்)/i.test(lower)) {
            return INTENTS.CREATE_JOB;
        }

        return INTENTS.UNKNOWN;
    }

    function extractCustomerName(text) {
        // 1. Tanglish: "Kumar oda ...", "Kumar ki ..."
        var tanglishMatch = text.match(/^([A-Za-z][A-Za-z\s]{1,30}?)\s+(?:oda|ki)\b/i);
        if (tanglishMatch) {
            return capitalizeWords(tanglishMatch[1]);
        }

        // 2. English possessive: "Kumar's bike ..."
        var possessiveMatch = text.match(/([A-Za-z][A-Za-z\s]{1,30}?)'s\b/i);
        if (possessiveMatch) {
            return capitalizeWords(possessiveMatch[1].replace(/^(search|find|check|show|for|mark|update|set)\s+/i, ""));
        }

        // 3. English subject: "Kumar came for ...", "Kumar paid his payment..."
        var englishSubjectMatch = text.match(/^([A-Za-z][A-Za-z\s]{1,25}?)\s+(?:came|dropped|left|brought|needs|wants|paid|settled|cleared)\b/i);
        if (englishSubjectMatch) {
            var subj = englishSubjectMatch[1].trim();
            if (!/^(the|a|an|my|this|that|he|she|customer|bike|scooter|motorcycle|vehicle|car)$/i.test(subj)) {
                return capitalizeWords(subj);
            }
        }

        // 4. Search / status / create-for / update patterns: "search Kumar", "status for Kumar", "status of Kumar", "check Kumar status", "mark Raja delivered"
        var searchMatch = text.match(/(?:search|find|show|check|customer|delivered|mark|(?:status|job|repair)\s+(?:for|of))\s+([A-Za-z][A-Za-z\s]{1,25}?)(?:\s+(?:bike|car|job|status|repair|came|service|delivered|completed|in progress)|[?.!]|$)/i);
        if (searchMatch) {
            var candidate = searchMatch[1].trim();
            if (!/^(the|a|an|all|pending|today|bike|car|job|brake|engine|clutch|chain|service|repair|completed|delivered|status)$/i.test(candidate)) {
                return capitalizeWords(candidate);
            }
        }

        // 4b. "<Name> bike/car ..." or "<Name> status": "Raja bike delivered", "Kumar status"
        var nameBeforeVehicleMatch = text.match(/^([A-Za-z][A-Za-z\s]{1,25}?)\s+(?:(?:bike|car|scooter|motorcycle|vehicle|job)\s+(?:delivered|completed|done|ready|status|is|has|tire|tyre|punctur|brake|engine|clutch|chain|service|repair)|status\b)/i);
        if (nameBeforeVehicleMatch) {
            var nameCand = nameBeforeVehicleMatch[1].trim();
            if (!/^(the|a|an|my|this|that|his|her|andha|check|what|is|how)$/i.test(nameCand) &&
                !/^(what|how|check)\b/i.test(nameCand)) {
                return capitalizeWords(nameCand);
            }
        }

        // 5. Tamil script name before bike/vehicle/service/status: "குமார் பைக் சர்வீஸ்...", "குமார் ஸ்டேட்டஸ்"
        var tamilNameMatch = text.match(/^([\u0B80-\u0BFF]{2,25})\s+(?:பைக்|வண்டி|ஸ்கூட்டர்|சர்வீஸ்|ரிப்பேர்|இன்னைக்கு|அவனோட|அவளோட|ஸ்டேட்டஸ்|ஜாப்|வேலை|நிலை)/);
        if (tamilNameMatch) {
            return tamilNameMatch[1].trim();
        }

        // 6. Latin name followed by Tamil words: "RAJA இன்னைக்கு அவனோட பைக்..."
        var mixedNameMatch = text.match(/^([A-Za-z][A-Za-z\s]{1,25}?)\s+[\u0B80-\u0BFF]/);
        if (mixedNameMatch) {
            var mixedCandidate = mixedNameMatch[1].trim();
            if (!/^(search|find|show|mark|check|add|new|today|tomorrow|bike|scooter|total|advance)$/i.test(mixedCandidate)) {
                return capitalizeWords(mixedCandidate);
            }
        }

        return "";
    }

    function extractVehicleDetails(text) {
        var lower = text.toLowerCase();
        for (var i = 0; i < KNOWN_VEHICLES.length; i++) {
            if (lower.indexOf(KNOWN_VEHICLES[i]) !== -1) {
                if (KNOWN_VEHICLES[i] === "பைக்" || KNOWN_VEHICLES[i] === "வண்டி") return "Bike";
                if (KNOWN_VEHICLES[i] === "ஸ்கூட்டர்") return "Scooter";
                return capitalizeWords(KNOWN_VEHICLES[i]);
            }
        }
        return "";
    }

    function parseNumericToken(rawNum, hasKSuffix) {
        var cleaned = String(rawNum).replace(/,/g, "");
        var val = Number(cleaned);
        if (Number.isNaN(val)) return null;
        return hasKSuffix ? val * 1000 : val;
    }

    function extractAmountNearKeyword(text, keywordsRegex) {
        // Supports: "500 advance", "1k in advance", "1.5k as advance", "₹1,500 advance", "advance 1k", "advance of 500"
        var numPattern = "(\\d+(?:,\\d{3})*(?:\\.\\d{1,2})?)\\s*(k)?";
        var matchBefore = text.match(new RegExp("(?:rs\\.?|inr|₹)?\\s*" + numPattern + "\\s*(?:rs|rupees)?\\s*(?:in|as|for|paid)?\\s*" + keywordsRegex, "i"));
        if (matchBefore) {
            return parseNumericToken(matchBefore[1], Boolean(matchBefore[2]));
        }
        var matchAfter = text.match(new RegExp(keywordsRegex + "\\s*(?:is|was|are|were|of|paid|:)?\\s*(?:rs\\.?|inr|₹)?\\s*" + numPattern, "i"));
        if (matchAfter) {
            return parseNumericToken(matchAfter[1], Boolean(matchAfter[2]));
        }
        return null;
    }

    function extractPickupDate(text, referenceDate) {
        var base = referenceDate ? new Date(referenceDate.getTime()) : new Date();
        var lower = text.toLowerCase();

        if (/(?:\btoday\b|\binnaikku\b|\bindru\b|இன்னைக்கு|இன்று)/i.test(lower)) {
            return { value: toIsoDate(base), label: "Today (" + toIsoDate(base) + ")", ambiguous: false };
        }
        if (/(?:\btomorrow\b|\bnalaikku\b|\bnalai\b|\bkal\b|நாளைக்கு|நாளை)/i.test(lower)) {
            var next = new Date(base.getTime());
            next.setDate(next.getDate() + 1);
            return { value: toIsoDate(next), label: "Tomorrow (" + toIsoDate(next) + ")", ambiguous: false };
        }

        var isoMatch = text.match(/\b(\d{4}-\d{2}-\d{2})\b/);
        if (isoMatch) {
            return { value: isoMatch[1], label: isoMatch[1], ambiguous: false };
        }

        if (/\b(next week|later|soon|sometime)\b/i.test(lower)) {
            return { value: null, label: "", ambiguous: true };
        }

        return { value: null, label: "", ambiguous: false };
    }

    function extractRepairDescription(text) {
        var lower = text.toLowerCase();
        var repairPatterns = [
            { regex: /\bengine service\b/i, label: "Engine service" },
            { regex: /\bfull service\b/i, label: "Full service" },
            { regex: /\boil change\b|ஆயில்/i, label: "Oil change" },
            { regex: /\bbrake\b|பிரேக்/i, label: "Brake repair" },
            { regex: /\bclutch\b|கிளட்ச்/i, label: "Clutch repair" },
            { regex: /\bchain\b|செயின்/i, label: "Chain sprocket repair" },
            { regex: /\bcarburetor\b/i, label: "Carburetor tuning" },
            { regex: /\bpunctur(?:e|ed|ing)\b|பஞ்சர்/i, label: "Puncture repair" },
            { regex: /\bservice\b|சர்வீஸ்/i, label: "Bike service" },
            { regex: /\brepair(?:-ku)?\b|ரிப்பேர்/i, label: "Bike repair" }
        ];

        for (var i = 0; i < repairPatterns.length; i++) {
            if (repairPatterns[i].regex.test(lower)) {
                return repairPatterns[i].label;
            }
        }
        return "";
    }

    /**
     * Step 2: Field extraction for CREATE_JOB mapped to Phase 03 CreateJobRequest DTO.
     */
    function extractCreateJobFields(rawTranscript, referenceDate) {
        var text = (rawTranscript || "").trim();
        var customerName = extractCustomerName(text);
        var vehicleDetails = extractVehicleDetails(text);
        var repairDescription = extractRepairDescription(text);

        var advanceParsed = extractAmountNearKeyword(text, "(?:advance|adv|அட்வான்ஸ்|முன்பணம்)");
        var totalParsed = extractAmountNearKeyword(text, "(?:total amount|total|bill|estimate|amount|டோட்டல் அமௌன்ட்|டோட்டல்|அமௌன்ட்|மொத்தம்|பில்)");

        var advanceAmount = advanceParsed !== null ? advanceParsed : 0;
        var totalAmount = totalParsed !== null ? totalParsed : null;

        var pickup = extractPickupDate(text, referenceDate);

        var uncertainFields = [];
        if (!customerName) uncertainFields.push("customerName");
        if (!repairDescription) uncertainFields.push("repairDescription");
        if (pickup.ambiguous) uncertainFields.push("pickupDate");
        if (advanceAmount < 0 || (totalAmount !== null && (totalAmount < 0 || advanceAmount > totalAmount))) {
            uncertainFields.push("advanceAmount");
        }

        return {
            customerName: customerName,
            vehicleDetails: vehicleDetails,
            repairDescription: repairDescription,
            totalAmount: totalAmount,
            advanceAmount: advanceAmount,
            pickupDate: pickup.value,
            uncertainFields: uncertainFields
        };
    }

    function extractStatusUpdate(rawTranscript) {
        var text = (rawTranscript || "").trim();
        var lower = text.toLowerCase();
        var proposedStatus = "COMPLETED";
        if (/(in progress|in_progress|start|started|working)/i.test(lower)) {
            proposedStatus = "IN_PROGRESS";
        } else if (/\bpending\b/i.test(lower)) {
            proposedStatus = "PENDING";
        }

        return {
            customerName: extractCustomerName(text),
            vehicleDetails: extractVehicleDetails(text),
            proposedStatus: proposedStatus,
            settlePayment: /(?:paid\s+(?:his|her|the|full|all)?\s*(?:payment|balance|due|bill|amount)|settled|full\s+payment)/i.test(lower)
        };
    }

    function parseCommand(rawTranscript, referenceDate) {
        var intent = detectIntent(rawTranscript);
        var result = {
            transcript: (rawTranscript || "").trim(),
            intent: intent,
            fields: null
        };

        if (intent === INTENTS.CREATE_JOB) {
            result.fields = extractCreateJobFields(rawTranscript, referenceDate);
        } else if (intent === INTENTS.SEARCH_JOB || intent === INTENTS.CHECK_JOB_STATUS) {
            result.fields = {
                customerName: extractCustomerName(rawTranscript)
            };
        } else if (intent === INTENTS.UPDATE_JOB_STATUS) {
            result.fields = extractStatusUpdate(rawTranscript);
        }

        return result;
    }

    var TAMIL_CONSONANTS = {
        "க": "k", "ங": "ng", "ச": "s", "ஞ": "nj", "ட": "t", "ண": "n",
        "த": "th", "ந": "n", "ப": "p", "ம": "m", "ய": "y", "ர": "r",
        "ல": "l", "வ": "v", "ழ": "zh", "ள": "l", "ற": "r", "ன": "n",
        "ஜ": "j", "ஷ": "sh", "ஸ": "s", "ஹ": "h"
    };

    var TAMIL_VOWEL_SIGNS = {
        "ா": "a", "ி": "i", "ீ": "ee", "ு": "u", "ூ": "oo",
        "ெ": "e", "ே": "e", "ை": "ai", "ொ": "o", "ோ": "o", "ௌ": "au",
        "்": ""
    };

    var TAMIL_VOWELS = {
        "அ": "a", "ஆ": "aa", "இ": "i", "ஈ": "ee", "உ": "u", "ஊ": "oo",
        "எ": "e", "ஏ": "e", "ஐ": "ai", "ஒ": "o", "ஓ": "o", "ஔ": "au"
    };

    var COMMON_TAMIL_NAMES = {
        "குமார்": "kumar",
        "ராஜா": "raja",
        "சுரேஷ்": "suresh",
        "ரவி": "ravi",
        "கார்த்திக்": "karthik",
        "இம்ரான்": "imran",
        "முருகன்": "murugan",
        "அருண்": "arun",
        "விஜய்": "vijay"
    };

    function transliterateTamilToLatin(text) {
        var input = (text || "").trim();
        if (!input) return "";
        if (COMMON_TAMIL_NAMES[input]) return COMMON_TAMIL_NAMES[input];

        var out = "";
        for (var i = 0; i < input.length; i++) {
            var ch = input[i];
            if (TAMIL_VOWELS[ch] !== undefined) {
                out += TAMIL_VOWELS[ch];
            } else if (TAMIL_CONSONANTS[ch] !== undefined) {
                var next = input[i + 1];
                if (next && TAMIL_VOWEL_SIGNS[next] !== undefined) {
                    out += TAMIL_CONSONANTS[ch] + TAMIL_VOWEL_SIGNS[next];
                    i++;
                } else {
                    out += TAMIL_CONSONANTS[ch] + "a";
                }
            } else {
                out += ch;
            }
        }
        return out;
    }

    function detectLanguage(rawTranscript) {
        var text = (rawTranscript || "").trim();
        if (/[\u0B80-\u0BFF]/.test(text)) {
            return "ta-IN";
        }
        return "en-IN";
    }

    var nluApi = {
        INTENTS: INTENTS,
        detectIntent: detectIntent,
        detectLanguage: detectLanguage,
        transliterateTamilToLatin: transliterateTamilToLatin,
        extractCreateJobFields: extractCreateJobFields,
        extractStatusUpdate: extractStatusUpdate,
        parseCommand: parseCommand
    };

    if (typeof module !== "undefined" && module.exports) {
        module.exports = nluApi;
    } else {
        root.BolBahi = root.BolBahi || {};
        root.BolBahi.nlu = nluApi;
    }
})(typeof window !== "undefined" ? window : globalThis);
