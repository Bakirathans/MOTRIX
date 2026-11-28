(function (global) {
    "use strict";

    var STATE_META = {
        idle: { badge: "Idle", badgeClass: "badge-active", status: "Tap Speak English or Speak Tamil and say your command." },
        listening: { badge: "Listening...", badgeClass: "badge-ready", status: "Microphone active. Stops automatically when you finish speaking." },
        processing: { badge: "Processing", badgeClass: "badge-warn", status: "Finalizing recognized speech..." },
        error: { badge: "Attention Needed", badgeClass: "badge-error", status: "Voice capture stopped. You can retry or type manually." },
        unsupported: { badge: "Manual Mode", badgeClass: "badge-warn", status: "Speech recognition unavailable in this browser. Type your command below." }
    };

    var isSubmitting = false;
    var pendingStatusTarget = null;

    function renderMicState(state) {
        var meta = STATE_META[state] || STATE_META.idle;
        var badge = document.getElementById("voice-state-badge");
        var statusText = document.getElementById("voice-status-text");
        var micBtn = document.getElementById("voice-mic-btn");
        var waveform = document.getElementById("voice-waveform");
        var startEnBtn = document.getElementById("voice-start-en-btn");
        var startTaBtn = document.getElementById("voice-start-ta-btn");
        var stopBtn = document.getElementById("voice-stop-btn");
        var retryBtn = document.getElementById("voice-retry-btn");

        if (badge) {
            badge.textContent = meta.badge;
            badge.className = "badge " + meta.badgeClass;
        }
        if (statusText) statusText.textContent = meta.status;
        if (micBtn) {
            micBtn.classList.toggle("is-listening", state === "listening");
            micBtn.disabled = state === "unsupported" || state === "processing";
        }
        if (waveform) waveform.classList.toggle("is-listening", state === "listening");
        var disableStart = state === "listening" || state === "processing" || state === "unsupported";
        if (startEnBtn) startEnBtn.disabled = disableStart;
        if (startTaBtn) startTaBtn.disabled = disableStart;
        if (stopBtn) stopBtn.disabled = state !== "listening";
        if (retryBtn) retryBtn.classList.toggle("hidden", state !== "error");
    }

    function showErrorBanner(message) {
        var banner = document.getElementById("voice-error-banner");
        var text = document.getElementById("voice-error-message");
        if (!banner || !text) return;
        if (message) {
            text.textContent = message;
            banner.classList.remove("hidden");
        } else {
            banner.classList.add("hidden");
        }
    }

    function renderTranscript(finalText, interimText) {
        var editor = document.getElementById("voice-transcript-input");
        var interimEl = document.getElementById("voice-interim-text");
        if (editor && editor.value !== finalText) {
            editor.value = finalText;
        }
        if (interimEl) {
            if (interimText) {
                interimEl.textContent = interimText;
                interimEl.classList.remove("transcript-placeholder");
            } else {
                interimEl.textContent = "Live interim words will appear here while speaking...";
                interimEl.classList.add("transcript-placeholder");
            }
        }
    }

    function showResponse(text, speakAloud) {
        var box = document.getElementById("voice-spoken-box");
        var msgEl = document.getElementById("voice-spoken-text");
        var stopSpeakBtn = document.getElementById("voice-stop-speak-btn");
        if (box && msgEl) {
            msgEl.textContent = text;
            box.classList.remove("hidden");
        }
        if (speakAloud && global.BolBahi.speechOutput) {
            var editor = document.getElementById("voice-transcript-input");
            var detectedLang = global.BolBahi.nlu && editor
                ? global.BolBahi.nlu.detectLanguage(editor.value || text)
                : "en-IN";
            global.BolBahi.speechOutput.speak(text, detectedLang, function (isSpeaking) {
                if (stopSpeakBtn) {
                    stopSpeakBtn.classList.toggle("hidden", !isSpeaking);
                }
            });
        }
    }

    function hideAllActionPanels() {
        [
            "voice-idle-guide",
            "voice-confirm-form",
            "voice-status-confirm-card",
            "voice-query-results",
            "voice-api-loading"
        ].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.classList.add("hidden");
        });
    }

    function setIntentBadge(intent) {
        var badge = document.getElementById("voice-intent-badge");
        if (!badge) return;
        badge.textContent = intent || "Ready";
        badge.className = "badge " + (intent && intent !== "UNKNOWN" ? "badge-ready" : "badge-sample");
    }

    function showCreateConfirmation(fields) {
        hideAllActionPanels();
        var form = document.getElementById("voice-confirm-form");
        if (!form) return;

        var custEl = document.getElementById("vc-customer");
        var vehEl = document.getElementById("vc-vehicle");
        var repEl = document.getElementById("vc-repair");
        var advEl = document.getElementById("vc-advance");
        var totEl = document.getElementById("vc-total");
        var pickEl = document.getElementById("vc-pickup");

        custEl.value = fields.customerName || "";
        vehEl.value = fields.vehicleDetails || "";
        repEl.value = fields.repairDescription || "";
        advEl.value = fields.advanceAmount !== null && fields.advanceAmount !== undefined ? fields.advanceAmount : 0;
        totEl.value = fields.totalAmount !== null && fields.totalAmount !== undefined ? fields.totalAmount : "";
        pickEl.value = fields.pickupDate || "";

        [custEl, repEl, advEl, pickEl].forEach(function (el) {
            el.classList.remove("is-uncertain");
        });

        if (fields.uncertainFields) {
            if (fields.uncertainFields.indexOf("customerName") !== -1) custEl.classList.add("is-uncertain");
            if (fields.uncertainFields.indexOf("repairDescription") !== -1) repEl.classList.add("is-uncertain");
            if (fields.uncertainFields.indexOf("pickupDate") !== -1) pickEl.classList.add("is-uncertain");
            if (fields.uncertainFields.indexOf("advanceAmount") !== -1) advEl.classList.add("is-uncertain");
        }

        form.classList.remove("hidden");
        if (fields.uncertainFields && fields.uncertainFields.length > 0) {
            showResponse("Please review highlighted fields before saving.", true);
        } else {
            showResponse("Job details extracted. Please confirm to save.", true);
        }
    }

    function renderQueryJobsList(title, jobs, emptyMessage, spokenText) {
        hideAllActionPanels();
        var container = document.getElementById("voice-query-results");
        if (!container) return;

        var ui = global.BolBahi.ui;
        container.innerHTML = '<div class="section-header" style="margin-bottom:var(--space-2);"><h3 class="section-title" style="font-size:1rem;">' + ui.escapeHtml(title) + "</h3></div>";

        if (!jobs || jobs.length === 0) {
            var p = document.createElement("p");
            p.className = "welcome-subtitle";
            p.textContent = emptyMessage;
            container.appendChild(p);
        } else {
            var stack = document.createElement("div");
            stack.className = "list-stack";
            jobs.forEach(function (job) {
                stack.appendChild(global.BolBahi.jobs.renderJobRow(job));
            });
            container.appendChild(stack);
        }

        container.classList.remove("hidden");
        showResponse(spokenText, true);
        if (global.BolBahi.voice) {
            global.BolBahi.voice.reset();
        }
    }

    function renderStatusConfirmCard(job, proposedStatus) {
        hideAllActionPanels();
        pendingStatusTarget = job;
        var card = document.getElementById("voice-status-confirm-card");
        if (!card) return;

        var ui = global.BolBahi.ui;
        document.getElementById("vsc-job-label").textContent =
            "#" + job.id + " — " + job.customerName + " (" + job.repairDescription + ")";
        document.getElementById("vsc-current-status").textContent = ui.getStatusLabel(job.status);
        document.getElementById("vsc-proposed-select").value = proposedStatus || "COMPLETED";

        card.classList.remove("hidden");
        showResponse("Confirm status update for " + job.customerName + ".", true);
    }

    function renderDisambiguationList(jobs, proposedStatus, settlePayment) {
        hideAllActionPanels();
        var container = document.getElementById("voice-query-results");
        if (!container) return;

        var ui = global.BolBahi.ui;
        container.innerHTML =
            '<div class="section-header" style="margin-bottom:var(--space-2);">' +
            '<h3 class="section-title" style="font-size:1rem;">Multiple Jobs Found — Select One</h3>' +
            "</div>";

        var stack = document.createElement("div");
        stack.className = "list-stack";
        jobs.forEach(function (job) {
            var btn = document.createElement("button");
            btn.type = "button";
            btn.className = "job-row";
            btn.innerHTML =
                '<div class="job-row-main"><div class="job-customer">#' + ui.escapeHtml(job.id) + " " + ui.escapeHtml(job.customerName) + "</div>" +
                '<div class="job-desc">' + ui.escapeHtml(job.repairDescription) + "</div></div>" +
                '<span class="badge ' + ui.getStatusBadgeClass(job.status) + '">' + ui.getStatusLabel(job.status) + "</span>";
            btn.addEventListener("click", async function () {
                await applyStatusUpdate(job, proposedStatus, settlePayment);
            });
            stack.appendChild(btn);
        });
        container.appendChild(stack);
        container.classList.remove("hidden");
        showResponse("Multiple matching jobs found. Tap the job to update.", true);
    }

    async function applyStatusUpdate(job, nextStatus, settlePayment) {
        if (isSubmitting) return;
        isSubmitting = true;
        try {
            var updated;
            if (settlePayment && job.totalAmount !== null && job.totalAmount !== undefined) {
                updated = await global.BolBahi.api.updateJob(job.id, {
                    status: nextStatus,
                    advanceAmount: Number(job.totalAmount)
                });
            } else {
                updated = await global.BolBahi.api.updateJobStatus(job.id, nextStatus);
            }
            pendingStatusTarget = null;
            await global.BolBahi.app.refreshAllViews();
            var msg = (settlePayment && updated.totalAmount !== null)
                ? "Marked " + updated.customerName + " job " + global.BolBahi.ui.getStatusLabel(updated.status) + " and settled payment."
                : "Updated " + updated.customerName + " job status to " + global.BolBahi.ui.getStatusLabel(updated.status) + ".";
            renderQueryJobsList("Status Updated (#" + updated.id + ")", [updated], "", msg);
            global.BolBahi.ui.showToast("Updated job #" + updated.id + " (" + global.BolBahi.ui.getStatusLabel(updated.status) + ").");
        } catch (err) {
            showErrorBanner(err.message || "Failed to update job status.");
        } finally {
            isSubmitting = false;
        }
    }

    async function findJobsWithTamilFallback(customerName) {
        var matches = await global.BolBahi.api.getJobs(customerName);
        if ((!matches || matches.length === 0) && customerName && /[\u0B80-\u0BFF]/.test(customerName)) {
            var latinName = global.BolBahi.nlu.transliterateTamilToLatin(customerName);
            if (latinName && latinName !== customerName) {
                matches = await global.BolBahi.api.getJobs(latinName);
            }
        }
        return matches;
    }

    async function handleAnalyzeCommand() {
        var editor = document.getElementById("voice-transcript-input");
        var transcript = editor ? editor.value.trim() : "";

        showErrorBanner("");
        if (!transcript) {
            showErrorBanner("Transcript is empty. Please speak or type a command first.");
            return;
        }

        var parsed = global.BolBahi.nlu.parseCommand(transcript);
        var INTENTS = global.BolBahi.nlu.INTENTS;
        setIntentBadge(parsed.intent);

        var activeLangLabel = document.getElementById("voice-active-lang");
        if (activeLangLabel && global.BolBahi.nlu.detectLanguage) {
            var detected = global.BolBahi.nlu.detectLanguage(transcript);
            activeLangLabel.textContent = detected === "ta-IN" ? "Auto: Tamil (ta-IN)" : "Auto: English (en-IN)";
        }

        if (parsed.intent === INTENTS.CREATE_JOB) {
            showCreateConfirmation(parsed.fields);
            return;
        }

        if (parsed.intent === INTENTS.UNKNOWN) {
            hideAllActionPanels();
            document.getElementById("voice-idle-guide").classList.remove("hidden");
            showErrorBanner("Could not understand that command. Try: 'Kumar oda bike repair-ku vandhirukku, 500 advance, nalaikku pickup.' or 'Yaaru balance kudukkanum?'");
            showResponse("Sorry, I did not understand that command.", true);
            return;
        }

        hideAllActionPanels();
        document.getElementById("voice-api-loading").classList.remove("hidden");

        try {
            if (parsed.intent === INTENTS.SEARCH_JOB || parsed.intent === INTENTS.CHECK_JOB_STATUS) {
                var queryName = parsed.fields.customerName;
                if (!queryName) {
                    hideAllActionPanels();
                    document.getElementById("voice-idle-guide").classList.remove("hidden");
                    showErrorBanner("Customer name missing. Please include the customer name (e.g. 'Kumar oda bike status enna?').");
                    return;
                }
                var matches = await findJobsWithTamilFallback(queryName);
                var spoken = matches.length === 0
                    ? ("No jobs found for " + queryName + ".")
                    : ("Found " + matches.length + " job" + (matches.length > 1 ? "s" : "") + " for " + queryName + ". Latest status is " + global.BolBahi.ui.getStatusLabel(matches[0].status) + ".");
                renderQueryJobsList("Matching Jobs for " + queryName, matches, "No persisted jobs found for " + queryName + ".", spoken);
            } else if (parsed.intent === INTENTS.CHECK_PENDING_PAYMENTS) {
                var summary = await global.BolBahi.api.getPendingPayments();
                var count = summary.pendingJobsCount || 0;
                var spokenPay = count === 0
                    ? "No pending payments with known totals."
                    : (count + " job" + (count > 1 ? "s have" : " has") + " pending balances.");
                renderQueryJobsList(
                    "Pending Payments (Total: " + global.BolBahi.ui.formatCurrency(summary.totalPendingAmount) + ")",
                    summary.pendingJobs || [],
                    "No jobs with outstanding balances.",
                    spokenPay
                );
            } else if (parsed.intent === INTENTS.CHECK_TODAY_PENDING_WORK) {
                var allJobs = await global.BolBahi.api.getJobs();
                var now = new Date();
                var todayIso = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
                var todayPending = allJobs.filter(function (j) {
                    var isOpen = j.status !== "COMPLETED";
                    var isToday = (j.pickupDate === todayIso) || (j.createdAt && String(j.createdAt).indexOf(todayIso) === 0);
                    return isOpen && isToday;
                });
                var spokenToday = todayPending.length === 0
                    ? "No pending work scheduled for today."
                    : ("You have " + todayPending.length + " pending job" + (todayPending.length > 1 ? "s" : "") + " for today.");
                renderQueryJobsList("Today's Pending Work (" + todayIso + ")", todayPending, "No open jobs scheduled or logged for today.", spokenToday);
            } else if (parsed.intent === INTENTS.UPDATE_JOB_STATUS) {
                var targetName = parsed.fields.customerName;
                var candidates = targetName
                    ? await findJobsWithTamilFallback(targetName)
                    : await global.BolBahi.api.getJobs();
                if (!candidates || candidates.length === 0) {
                    hideAllActionPanels();
                    document.getElementById("voice-idle-guide").classList.remove("hidden");
                    showErrorBanner("No matching repair jobs found to update.");
                    showResponse("No matching job found.", true);
                    return;
                }
                if (candidates.length === 1) {
                    await applyStatusUpdate(candidates[0], parsed.fields.proposedStatus, parsed.fields.settlePayment);
                } else {
                    renderDisambiguationList(candidates, parsed.fields.proposedStatus, parsed.fields.settlePayment);
                }
            }
        } catch (err) {
            hideAllActionPanels();
            document.getElementById("voice-idle-guide").classList.remove("hidden");
            showErrorBanner(err.message || "Backend request failed. Your transcript is preserved.");
        }
    }

    async function handleCreateSubmit(evt) {
        evt.preventDefault();
        if (isSubmitting) return;

        showErrorBanner("");
        var custEl = document.getElementById("vc-customer");
        var vehEl = document.getElementById("vc-vehicle");
        var repEl = document.getElementById("vc-repair");
        var advEl = document.getElementById("vc-advance");
        var totEl = document.getElementById("vc-total");
        var pickEl = document.getElementById("vc-pickup");

        [custEl, repEl, advEl, totEl, pickEl].forEach(function (el) {
            el.classList.remove("is-uncertain");
        });

        var customerName = custEl.value.trim();
        var vehicleDetails = vehEl.value.trim();
        var repairDescription = repEl.value.trim();
        var advanceAmount = advEl.value.trim() === "" ? 0 : Number(advEl.value);
        var totalAmount = totEl.value.trim() === "" ? null : Number(totEl.value);
        var pickupDate = pickEl.value.trim() || null;

        if (!customerName) {
            custEl.classList.add("is-uncertain");
            showErrorBanner("Customer name is required.");
            custEl.focus();
            return;
        }
        if (!repairDescription) {
            repEl.classList.add("is-uncertain");
            showErrorBanner("Repair description is required.");
            repEl.focus();
            return;
        }
        if (Number.isNaN(advanceAmount) || advanceAmount < 0) {
            advEl.classList.add("is-uncertain");
            showErrorBanner("Advance amount must be zero or positive.");
            advEl.focus();
            return;
        }
        if (totalAmount !== null && (Number.isNaN(totalAmount) || totalAmount < 0)) {
            totEl.classList.add("is-uncertain");
            showErrorBanner("Total amount must be zero or positive.");
            totEl.focus();
            return;
        }
        if (totalAmount !== null && advanceAmount > totalAmount) {
            advEl.classList.add("is-uncertain");
            showErrorBanner("Advance amount cannot exceed total amount.");
            advEl.focus();
            return;
        }

        var saveBtn = document.getElementById("vc-save-btn");
        isSubmitting = true;
        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.textContent = "Saving...";
        }

        try {
            var created = await global.BolBahi.api.createJob({
                customerName: customerName,
                vehicleDetails: vehicleDetails || null,
                repairDescription: repairDescription,
                totalAmount: totalAmount,
                advanceAmount: advanceAmount,
                pickupDate: pickupDate
            });

            await global.BolBahi.app.refreshAllViews();
            hideAllActionPanels();
            renderQueryJobsList(
                "Saved Repair Job #" + created.id,
                [created],
                "",
                "Saved repair job for " + created.customerName + "."
            );
            global.BolBahi.ui.showToast("Saved job #" + created.id + " to SQLite.");
        } catch (err) {
            showErrorBanner(err.message || "Failed to save repair job. Your transcript and edits are preserved.");
        } finally {
            isSubmitting = false;
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.textContent = "Confirm and Save";
            }
        }
    }

    async function handleStatusConfirm() {
        if (isSubmitting || !pendingStatusTarget) return;
        var select = document.getElementById("vsc-proposed-select");
        var nextStatus = select ? select.value : "COMPLETED";
        var btn = document.getElementById("vsc-confirm-btn");

        isSubmitting = true;
        if (btn) {
            btn.disabled = true;
            btn.textContent = "Updating...";
        }

        try {
            var updated = await global.BolBahi.api.updateJobStatus(pendingStatusTarget.id, nextStatus);
            pendingStatusTarget = null;
            await global.BolBahi.app.refreshAllViews();
            renderQueryJobsList(
                "Status Updated (#" + updated.id + ")",
                [updated],
                "",
                "Updated " + updated.customerName + " job status to " + global.BolBahi.ui.getStatusLabel(updated.status) + "."
            );
            global.BolBahi.ui.showToast("Updated job #" + updated.id + " status.");
        } catch (err) {
            showErrorBanner(err.message || "Failed to update job status.");
        } finally {
            isSubmitting = false;
            if (btn) {
                btn.disabled = false;
                btn.textContent = "Confirm Status Update";
            }
        }
    }

    function stopIfActive() {
        var voice = global.BolBahi.voice;
        if (voice && voice.getState() === "listening") {
            voice.stop();
        }
        if (global.BolBahi.speechOutput) {
            global.BolBahi.speechOutput.stop();
        }
    }

    function init() {
        var voice = global.BolBahi.voice;
        var startEnBtn = document.getElementById("voice-start-en-btn");
        var startTaBtn = document.getElementById("voice-start-ta-btn");
        var stopBtn = document.getElementById("voice-stop-btn");
        var micBtn = document.getElementById("voice-mic-btn");
        var clearBtn = document.getElementById("voice-clear-btn");
        var retryBtn = document.getElementById("voice-retry-btn");
        var activeLangLabel = document.getElementById("voice-active-lang");
        var analyzeBtn = document.getElementById("voice-analyze-btn");
        var editor = document.getElementById("voice-transcript-input");
        var confirmForm = document.getElementById("voice-confirm-form");
        var editBtn = document.getElementById("vc-edit-btn");
        var cancelBtn = document.getElementById("voice-cancel-btn");
        var statusConfirmBtn = document.getElementById("vsc-confirm-btn");
        var statusCancelBtn = document.getElementById("vsc-cancel-btn");
        var stopSpeakBtn = document.getElementById("voice-stop-speak-btn");

        voice.configure({
            onStateChange: function (nextState) {
                renderMicState(nextState);
                if (nextState === "listening") {
                    showErrorBanner("");
                    if (global.BolBahi.speechOutput) global.BolBahi.speechOutput.stop();
                }
            },
            onTranscriptChange: function (finalText, interimText) {
                renderTranscript(finalText, interimText);
            },
            onError: function (err) {
                showErrorBanner(err && err.message ? err.message : "Speech recognition error.");
            },
            onSpeechEnd: function () {
                if (!global.BolBahi.app || global.BolBahi.app.isAutoAnalyzeEnabled()) {
                    handleAnalyzeCommand();
                }
            }
        });

        function startWithLanguage(langCode) {
            showErrorBanner("");
            voice.setLanguage(langCode);
            if (activeLangLabel) {
                activeLangLabel.textContent = langCode === "ta-IN" ? "Tamil (ta-IN)" : "English (en-IN)";
            }
            voice.start();
        }

        if (startEnBtn) startEnBtn.addEventListener("click", function () { startWithLanguage("en-IN"); });
        if (startTaBtn) startTaBtn.addEventListener("click", function () { startWithLanguage("ta-IN"); });
        if (stopBtn) stopBtn.addEventListener("click", function () { voice.stop(); });
        if (micBtn) {
            micBtn.addEventListener("click", function () {
                if (voice.getState() === "listening") voice.stop();
                else startWithLanguage(voice.getLanguage());
            });
        }
        if (retryBtn) retryBtn.addEventListener("click", function () { startWithLanguage(voice.getLanguage()); });
        if (clearBtn) {
            clearBtn.addEventListener("click", function () {
                voice.reset();
                showErrorBanner("");
                setIntentBadge("Ready");
                hideAllActionPanels();
                document.getElementById("voice-idle-guide").classList.remove("hidden");
                if (editor) editor.focus();
            });
        }
        if (editor) {
            editor.addEventListener("input", function () {
                voice.setFinalTranscript(editor.value);
            });
        }
        if (analyzeBtn) analyzeBtn.addEventListener("click", handleAnalyzeCommand);
        if (confirmForm) confirmForm.addEventListener("submit", handleCreateSubmit);
        if (editBtn) {
            editBtn.addEventListener("click", function () {
                var cust = document.getElementById("vc-customer");
                if (cust) cust.focus();
            });
        }
        if (cancelBtn) {
            cancelBtn.addEventListener("click", function () {
                hideAllActionPanels();
                document.getElementById("voice-idle-guide").classList.remove("hidden");
                showResponse("Save cancelled. Your transcript is still available to edit.", false);
            });
        }
        if (statusConfirmBtn) statusConfirmBtn.addEventListener("click", handleStatusConfirm);
        if (statusCancelBtn) {
            statusCancelBtn.addEventListener("click", function () {
                pendingStatusTarget = null;
                hideAllActionPanels();
                document.getElementById("voice-idle-guide").classList.remove("hidden");
            });
        }
        if (stopSpeakBtn) {
            stopSpeakBtn.addEventListener("click", function () {
                if (global.BolBahi.speechOutput) global.BolBahi.speechOutput.stop();
                stopSpeakBtn.classList.add("hidden");
            });
        }

        if (!voice.isSupported()) {
            renderMicState("unsupported");
            showErrorBanner("Web Speech API (SpeechRecognition) is not supported in this browser. Type your command manually below.");
        } else {
            renderMicState("idle");
        }
    }

    global.BolBahi = global.BolBahi || {};
    global.BolBahi.voiceUi = {
        init: init,
        stopIfActive: stopIfActive
    };
})(window);
