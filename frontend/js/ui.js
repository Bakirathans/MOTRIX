(function (global) {
    "use strict";

    function formatCurrency(amount) {
        if (amount === null || amount === undefined || amount === "") {
            return "Unknown";
        }
        var num = Number(amount);
        if (Number.isNaN(num)) {
            return "Unknown";
        }
        return "\u20B9" + num.toLocaleString("en-IN", { maximumFractionDigits: 2 });
    }

    function escapeHtml(text) {
        var div = document.createElement("div");
        div.textContent = text == null ? "" : String(text);
        return div.innerHTML;
    }

    function getStatusBadgeClass(status) {
        if (status === "IN_PROGRESS") return "badge-warn";
        if (status === "COMPLETED") return "badge-done";
        return "badge-active";
    }

    function getStatusLabel(status) {
        if (status === "IN_PROGRESS") return "In Progress";
        if (status === "COMPLETED") return "Completed";
        return "Pending";
    }

    function formatDateLabel(dateStr) {
        if (!dateStr) return "Not set";
        return String(dateStr);
    }

    function showToast(message) {
        var region = document.getElementById("toast-region");
        if (!region) return;

        var toast = document.createElement("div");
        toast.className = "toast";
        toast.setAttribute("role", "status");
        toast.innerHTML =
            "<span>" + escapeHtml(message) + "</span>" +
            '<button type="button" class="btn btn-ghost btn-sm" aria-label="Dismiss notification">&times;</button>';

        var closeBtn = toast.querySelector("button");
        closeBtn.addEventListener("click", function () {
            toast.remove();
        });

        region.appendChild(toast);
        setTimeout(function () {
            if (toast.parentNode) {
                toast.remove();
            }
        }, 4000);
    }

    function openJobModal(job) {
        var backdrop = document.getElementById("job-modal");
        var body = document.getElementById("job-modal-body");
        if (!backdrop || !body || !job) return;

        var totalValue = job.totalAmount !== null && job.totalAmount !== undefined ? job.totalAmount : "";
        var advanceValue = job.advanceAmount !== null && job.advanceAmount !== undefined ? job.advanceAmount : 0;
        var balanceDisplay = job.balanceAmount !== null && job.balanceAmount !== undefined
            ? formatCurrency(job.balanceAmount)
            : "Unknown (total not set)";

        body.innerHTML =
            '<div class="detail-list">' +
                '<div><div class="detail-item-label">Customer</div><div class="detail-item-value">' + escapeHtml(job.customerName) + "</div></div>" +
                '<div><div class="detail-item-label">Vehicle</div><div class="detail-item-value">' + escapeHtml(job.vehicleDetails || "Not specified") + "</div></div>" +
                '<div><div class="detail-item-label">Job ID</div><div class="detail-item-value">#' + escapeHtml(job.id) + "</div></div>" +
                '<div><div class="detail-item-label">Pickup Date</div><div class="detail-item-value">' + escapeHtml(formatDateLabel(job.pickupDate)) + "</div></div>" +
                '<div><div class="detail-item-label">Current Balance</div><div class="detail-item-value">' + balanceDisplay + "</div></div>" +
                '<div><div class="detail-item-label">Status</div><div class="detail-item-value"><span class="badge ' + getStatusBadgeClass(job.status) + '">' + getStatusLabel(job.status) + "</span></div></div>" +
            "</div>" +
            '<div style="margin-bottom:var(--space-4);">' +
                '<div class="detail-item-label">Repair Description</div>' +
                '<div class="detail-item-value" style="margin-top:4px;">' + escapeHtml(job.repairDescription) + "</div>" +
            "</div>" +
            '<form id="modal-edit-job-form" style="border-top:1px solid var(--border-subtle);padding-top:var(--space-4);">' +
                '<div class="confirm-form-grid">' +
                    '<div>' +
                        '<label for="modal-job-status" class="field-label">Update Status</label>' +
                        '<select id="modal-job-status" class="select-field">' +
                            '<option value="PENDING"' + (job.status === "PENDING" ? " selected" : "") + '>Pending</option>' +
                            '<option value="IN_PROGRESS"' + (job.status === "IN_PROGRESS" ? " selected" : "") + '>In Progress</option>' +
                            '<option value="COMPLETED"' + (job.status === "COMPLETED" ? " selected" : "") + '>Completed / Delivered</option>' +
                        '</select>' +
                    '</div>' +
                    '<div>' +
                        '<label for="modal-job-total" class="field-label">Total Bill (&#8377;)</label>' +
                        '<input id="modal-job-total" class="input-field" type="number" min="0" step="0.01" value="' + escapeHtml(totalValue) + '" placeholder="Optional">' +
                    '</div>' +
                    '<div>' +
                        '<label for="modal-job-advance" class="field-label">Paid / Advance (&#8377;)</label>' +
                        '<input id="modal-job-advance" class="input-field" type="number" min="0" step="0.01" value="' + escapeHtml(advanceValue) + '">' +
                    '</div>' +
                '</div>' +
                '<div id="modal-edit-error" class="voice-alert hidden" style="margin-bottom:var(--space-3);"></div>' +
                '<div class="confirm-actions">' +
                    '<button type="submit" class="btn btn-primary" id="modal-save-btn">Save Changes</button>' +
                '</div>' +
            "</form>";

        var form = document.getElementById("modal-edit-job-form");
        if (form) {
            form.addEventListener("submit", async function (evt) {
                evt.preventDefault();
                var errBox = document.getElementById("modal-edit-error");
                var saveBtn = document.getElementById("modal-save-btn");
                var nextStatus = document.getElementById("modal-job-status").value;
                var totalRaw = document.getElementById("modal-job-total").value.trim();
                var advRaw = document.getElementById("modal-job-advance").value.trim();

                var nextTotal = totalRaw === "" ? null : Number(totalRaw);
                var nextAdvance = advRaw === "" ? 0 : Number(advRaw);

                errBox.classList.add("hidden");
                if (nextAdvance < 0 || (nextTotal !== null && nextTotal < 0)) {
                    errBox.textContent = "Amounts must not be negative.";
                    errBox.classList.remove("hidden");
                    return;
                }
                if (nextTotal !== null && nextAdvance > nextTotal) {
                    errBox.textContent = "Paid/Advance amount cannot exceed Total Bill.";
                    errBox.classList.remove("hidden");
                    return;
                }

                saveBtn.disabled = true;
                saveBtn.textContent = "Saving...";
                try {
                    await global.BolBahi.api.updateJob(job.id, {
                        status: nextStatus,
                        totalAmount: nextTotal,
                        advanceAmount: nextAdvance
                    });
                    await global.BolBahi.app.refreshAllViews();
                    closeJobModal();
                    showToast("Updated job #" + job.id + " successfully.");
                } catch (err) {
                    errBox.textContent = err.message || "Failed to update job.";
                    errBox.classList.remove("hidden");
                    saveBtn.disabled = false;
                    saveBtn.textContent = "Save Changes";
                }
            });
        }

        backdrop.classList.remove("hidden");
        var closeBtn = document.getElementById("job-modal-close");
        if (closeBtn) closeBtn.focus();
    }

    function closeJobModal() {
        var backdrop = document.getElementById("job-modal");
        if (backdrop) {
            backdrop.classList.add("hidden");
        }
    }

    function initModalHandlers() {
        var backdrop = document.getElementById("job-modal");
        var closeBtn = document.getElementById("job-modal-close");
        if (closeBtn) {
            closeBtn.addEventListener("click", closeJobModal);
        }
        if (backdrop) {
            backdrop.addEventListener("click", function (evt) {
                if (evt.target === backdrop) {
                    closeJobModal();
                }
            });
        }
        document.addEventListener("keydown", function (evt) {
            if (evt.key === "Escape") {
                closeJobModal();
            }
        });
    }

    global.BolBahi = global.BolBahi || {};
    global.BolBahi.ui = {
        formatCurrency: formatCurrency,
        escapeHtml: escapeHtml,
        getStatusBadgeClass: getStatusBadgeClass,
        getStatusLabel: getStatusLabel,
        formatDateLabel: formatDateLabel,
        showToast: showToast,
        openJobModal: openJobModal,
        closeJobModal: closeJobModal,
        initModalHandlers: initModalHandlers
    };
})(window);
