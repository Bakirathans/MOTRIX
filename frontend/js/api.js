(function (global) {
    "use strict";

    var DEFAULT_BASE_URL = "http://localhost:8080";

    function getBaseUrl() {
        if (global.BOLBAHI_API_BASE_URL !== undefined) {
            return global.BOLBAHI_API_BASE_URL;
        }
        // Behind Docker Nginx reverse proxy (port 3000 / 80), use same-origin /api
        if (typeof location !== "undefined" && (location.port === "3000" || location.port === "" || location.port === "80")) {
            return "";
        }
        return DEFAULT_BASE_URL;
    }

    async function request(path, options) {
        var url = getBaseUrl() + path;
        var fetchOptions = Object.assign({
            headers: {
                "Accept": "application/json",
                "Content-Type": "application/json"
            }
        }, options || {});

        var response;
        try {
            response = await fetch(url, fetchOptions);
        } catch (networkErr) {
            var offlineError = new Error("Cannot reach MOTRIX backend at " + getBaseUrl() + ". Ensure Spring Boot is running.");
            offlineError.isNetworkError = true;
            throw offlineError;
        }

        var data = null;
        var contentType = response.headers.get("content-type") || "";
        if (contentType.indexOf("application/json") !== -1) {
            try {
                data = await response.json();
            } catch (parseErr) {
                data = null;
            }
        }

        if (!response.ok) {
            var message = (data && data.message) ? data.message : ("Request failed with HTTP " + response.status);
            if (data && data.details) {
                var detailText = Object.values(data.details).join("; ");
                if (detailText) {
                    message += ": " + detailText;
                }
            }
            var apiError = new Error(message);
            apiError.status = response.status;
            apiError.payload = data;
            throw apiError;
        }

        return data;
    }

    function checkHealth() {
        return request("/api/health", { method: "GET" });
    }

    function getJobs(customerName) {
        var query = customerName && customerName.trim()
            ? "?customerName=" + encodeURIComponent(customerName.trim())
            : "";
        return request("/api/jobs" + query, { method: "GET" });
    }

    function getJobById(id) {
        return request("/api/jobs/" + encodeURIComponent(id), { method: "GET" });
    }

    function createJob(payload) {
        return request("/api/jobs", {
            method: "POST",
            body: JSON.stringify(payload)
        });
    }

    function updateJob(id, payload) {
        return request("/api/jobs/" + encodeURIComponent(id), {
            method: "PUT",
            body: JSON.stringify(payload)
        });
    }

    function updateJobStatus(id, status) {
        return request("/api/jobs/" + encodeURIComponent(id) + "/status", {
            method: "PATCH",
            body: JSON.stringify({ status: status })
        });
    }

    function getPendingPayments() {
        return request("/api/payments/pending", { method: "GET" });
    }

    global.BolBahi = global.BolBahi || {};
    global.BolBahi.api = {
        getBaseUrl: getBaseUrl,
        checkHealth: checkHealth,
        getJobs: getJobs,
        getJobById: getJobById,
        createJob: createJob,
        updateJob: updateJob,
        updateJobStatus: updateJobStatus,
        getPendingPayments: getPendingPayments
    };
})(window);
