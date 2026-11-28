(function (global) {
    "use strict";

    var currentFilter = "all";
    var searchTerm = "";
    var cachedJobs = [];
    var isLoading = false;
    var loadError = null;

    function renderJobRow(job) {
        var ui = global.BolBahi.ui;
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "job-row";
        btn.innerHTML =
            '<div class="job-row-main">' +
                '<div class="job-customer">' + ui.escapeHtml(job.customerName) +
                (job.vehicleDetails ? ' <span style="font-weight:400;color:var(--text-muted);font-size:var(--text-xs);">&bull; ' + ui.escapeHtml(job.vehicleDetails) + "</span>" : "") +
                "</div>" +
                '<div class="job-desc">' + ui.escapeHtml(job.repairDescription) + "</div>" +
            "</div>" +
            '<div class="job-row-meta">' +
                '<span class="job-date">Pickup: ' + ui.escapeHtml(ui.formatDateLabel(job.pickupDate)) + "</span>" +
                '<span class="badge ' + ui.getStatusBadgeClass(job.status) + '">' + ui.getStatusLabel(job.status) + "</span>" +
            "</div>";

        btn.addEventListener("click", function () {
            ui.openJobModal(job);
        });
        return btn;
    }

    function render() {
        var container = document.getElementById("jobs-list-container");
        if (!container) return;

        if (isLoading) {
            container.innerHTML = '<div class="card"><p class="welcome-subtitle">Loading repair jobs from SQLite...</p></div>';
            return;
        }

        if (loadError) {
            container.innerHTML = '<div class="card"><p class="voice-alert">' + global.BolBahi.ui.escapeHtml(loadError) + "</p></div>";
            return;
        }

        var filtered = cachedJobs.filter(function (job) {
            var matchesStatus = currentFilter === "all" || job.status === currentFilter;
            var query = searchTerm.toLowerCase();
            var matchesQuery = !query ||
                (job.customerName && job.customerName.toLowerCase().indexOf(query) !== -1) ||
                (job.repairDescription && job.repairDescription.toLowerCase().indexOf(query) !== -1) ||
                (job.vehicleDetails && job.vehicleDetails.toLowerCase().indexOf(query) !== -1);
            return matchesStatus && matchesQuery;
        });

        container.innerHTML = "";
        if (filtered.length === 0) {
            container.innerHTML = '<div class="card"><p class="welcome-subtitle">No persisted repair jobs found.</p></div>';
            return;
        }

        filtered.forEach(function (job) {
            container.appendChild(renderJobRow(job));
        });
    }

    async function loadJobs() {
        isLoading = true;
        loadError = null;
        render();
        try {
            cachedJobs = await global.BolBahi.api.getJobs();
        } catch (err) {
            cachedJobs = [];
            loadError = err.message || "Failed to load repair jobs.";
        } finally {
            isLoading = false;
            render();
        }
        return cachedJobs;
    }

    function getCachedJobs() {
        return cachedJobs;
    }

    function init() {
        var searchInput = document.getElementById("jobs-search-input");
        if (searchInput) {
            searchInput.addEventListener("input", function () {
                searchTerm = searchInput.value.trim();
                render();
            });
        }

        document.querySelectorAll("[data-job-filter]").forEach(function (btn) {
            btn.addEventListener("click", function () {
                currentFilter = btn.getAttribute("data-job-filter");
                document.querySelectorAll("[data-job-filter]").forEach(function (pill) {
                    pill.classList.toggle("is-active", pill === btn);
                });
                render();
            });
        });
    }

    global.BolBahi = global.BolBahi || {};
    global.BolBahi.jobs = {
        init: init,
        loadJobs: loadJobs,
        render: render,
        renderJobRow: renderJobRow,
        getCachedJobs: getCachedJobs
    };
})(window);
