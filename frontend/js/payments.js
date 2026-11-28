(function (global) {
    "use strict";

    var summary = null;
    var isLoading = false;
    var loadError = null;

    function render() {
        var ui = global.BolBahi.ui;
        var container = document.getElementById("payments-list-container");
        var pendingEl = document.getElementById("pay-total-pending");
        var advanceEl = document.getElementById("pay-total-advance");
        var countEl = document.getElementById("pay-settled-count");

        if (isLoading) {
            if (container) container.innerHTML = '<p class="welcome-subtitle">Loading pending payments...</p>';
            return;
        }

        if (loadError) {
            if (pendingEl) pendingEl.textContent = "--";
            if (advanceEl) advanceEl.textContent = "--";
            if (countEl) countEl.textContent = "--";
            if (container) container.innerHTML = '<div class="voice-alert">' + ui.escapeHtml(loadError) + "</div>";
            return;
        }

        var data = summary || { totalPendingAmount: 0, totalAdvanceAmount: 0, pendingJobsCount: 0, pendingJobs: [] };

        if (pendingEl) pendingEl.textContent = ui.formatCurrency(data.totalPendingAmount);
        if (advanceEl) advanceEl.textContent = ui.formatCurrency(data.totalAdvanceAmount);
        if (countEl) countEl.textContent = String(data.pendingJobsCount);

        if (!container) return;
        container.innerHTML = "";

        if (!data.pendingJobs || data.pendingJobs.length === 0) {
            container.innerHTML = '<p class="welcome-subtitle">No outstanding balances with known total amounts.</p>';
            return;
        }

        data.pendingJobs.forEach(function (job) {
            var advance = Number(job.advanceAmount) || 0;
            var statusLabel = advance > 0 ? "Partial Advance" : "Pending";
            var statusClass = advance > 0 ? "badge-warn" : "badge-error";

            var row = document.createElement("button");
            row.type = "button";
            row.className = "job-row";
            row.innerHTML =
                '<div class="job-row-main">' +
                    '<div class="job-customer">' + ui.escapeHtml(job.customerName) + "</div>" +
                    '<div class="job-desc">' + ui.escapeHtml(job.repairDescription) + " &bull; Advance: " + ui.formatCurrency(advance) + "</div>" +
                "</div>" +
                '<div class="job-row-meta">' +
                    '<span class="job-date" style="font-weight:600;color:var(--text-primary);">Due: ' + ui.formatCurrency(job.balanceAmount) + "</span>" +
                    '<span class="badge ' + statusClass + '">' + statusLabel + "</span>" +
                "</div>";
            row.addEventListener("click", function () {
                ui.openJobModal(job);
            });
            container.appendChild(row);
        });
    }

    async function loadPendingPayments() {
        isLoading = true;
        loadError = null;
        render();
        try {
            summary = await global.BolBahi.api.getPendingPayments();
        } catch (err) {
            summary = null;
            loadError = err.message || "Failed to load pending payments.";
        } finally {
            isLoading = false;
            render();
        }
        return summary;
    }

    function getSummary() {
        return summary;
    }

    function init() {
        render();
    }

    global.BolBahi = global.BolBahi || {};
    global.BolBahi.payments = {
        init: init,
        loadPendingPayments: loadPendingPayments,
        render: render,
        getSummary: getSummary
    };
})(window);
