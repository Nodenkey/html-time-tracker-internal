(function () {
  "use strict";

  function getApiBaseUrl() {
    var body = document.body;
    var fromDataAttr = body && body.getAttribute("data-api-base-url");
    if (fromDataAttr && fromDataAttr.trim() !== "") {
      return fromDataAttr.trim();
    }
    if (window.API_BASE_URL && typeof window.API_BASE_URL === "string") {
      return window.API_BASE_URL;
    }
    return "http://localhost:8000";
  }

  var API_BASE_URL = getApiBaseUrl();

  async function apiPostEntry(entry) {
    var response;
    try {
      response = await fetch(API_BASE_URL + "/api/v1/entries", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(entry),
      });
    } catch (networkError) {
      throw new Error("Network error while creating entry");
    }

    var text = await response.text();
    var data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch (parseError) {
      // ignore JSON parse errors; fall back to generic message
    }

    if (!response.ok) {
      var message =
        (data && (data.detail || data.message)) ||
        "Failed to create entry (" + response.status + ")";
      throw new Error(message);
    }

    return data;
  }

  async function apiGetEntries(filters) {
    var url = new URL(API_BASE_URL + "/api/v1/entries", window.location.origin);
    if (filters && filters.date) {
      url.searchParams.set("date", filters.date);
    }
    if (filters && filters.person) {
      url.searchParams.set("person", filters.person);
    }

    var response;
    try {
      response = await fetch(url.toString(), {
        method: "GET",
      });
    } catch (networkError) {
      throw new Error("Network error while loading entries");
    }

    var text = await response.text();
    var data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch (parseError) {
      // ignore JSON parse errors; fall back to generic message
    }

    if (!response.ok) {
      var message =
        (data && (data.detail || data.message)) ||
        "Failed to load entries (" + response.status + ")";
      throw new Error(message);
    }

    return Array.isArray(data) ? data : [];
  }

  function bindLogTimeForm() {
    var form = document.getElementById("log-time-form");
    if (!form) return;

    var submitButton = document.getElementById("log-time-submit");
    var statusEl = document.getElementById("log-time-message");

    function setStatus(message, type) {
      if (!statusEl) return;
      statusEl.textContent = message || "";
      statusEl.className = "status" + (type ? " " + type : "");
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var date = form.date.value.trim();
      var person = form.person.value.trim();
      var team = form.team.value.trim();
      var description = form.description.value.trim();
      var durationRaw = form.duration_hours.value;
      var duration = durationRaw === "" ? NaN : Number(durationRaw);

      if (!date || !person || !team || !description || !durationRaw) {
        setStatus("Please fill in all required fields.", "error");
        return;
      }

      if (!isFinite(duration) || duration <= 0) {
        setStatus("Hours must be a positive number.", "error");
        return;
      }

      var payload = {
        date: date,
        person: person,
        team: team,
        description: description,
        duration_hours: duration,
      };

      if (submitButton) submitButton.disabled = true;
      setStatus("Saving entry...", "info");

      apiPostEntry(payload)
        .then(function () {
          form.reset();
          setStatus("Entry saved. You can log another or view entries.", "success");
        })
        .catch(function (error) {
          setStatus(error.message || "Failed to save entry.", "error");
        })
        .finally(function () {
          if (submitButton) submitButton.disabled = false;
        });
    });
  }

  function renderEntries(entries) {
    var tbody = document.getElementById("entries-tbody");
    var countEl = document.getElementById("entries-count");
    if (!tbody) return;

    tbody.innerHTML = "";

    if (!entries || entries.length === 0) {
      var row = document.createElement("tr");
      var cell = document.createElement("td");
      cell.colSpan = 5;
      cell.textContent = "No entries found.";
      cell.className = "muted";
      row.appendChild(cell);
      tbody.appendChild(row);
      if (countEl) countEl.textContent = "0 entries";
      return;
    }

    entries.forEach(function (entry) {
      var row = document.createElement("tr");

      function addCell(text) {
        var cell = document.createElement("td");
        cell.textContent = text;
        row.appendChild(cell);
      }

      addCell(entry.date || "");
      addCell(entry.person || "");
      addCell(entry.team || "");
      addCell(entry.description || "");
      addCell(
        typeof entry.duration_hours === "number"
          ? entry.duration_hours.toString()
          : ""
      );

      tbody.appendChild(row);
    });

    if (countEl) {
      var label = entries.length === 1 ? "1 entry" : entries.length + " entries";
      countEl.textContent = label;
    }
  }

  function bindEntriesView() {
    var filterForm = document.getElementById("entries-filter-form");
    var clearButton = document.getElementById("clear-filters");
    var statusEl = document.getElementById("entries-status");

    if (!filterForm) return;

    function setStatus(message, type) {
      if (!statusEl) return;
      statusEl.textContent = message || "";
      statusEl.className = "status" + (type ? " " + type : "");
    }

    async function loadEntriesFromFilters() {
      var date = filterForm["date"].value;
      var person = filterForm["person"].value.trim();

      var filters = {};
      if (date) filters.date = date;
      if (person) filters.person = person;

      setStatus("Loading entries...", "info");

      try {
        var entries = await apiGetEntries(filters);
        renderEntries(entries);
        if (!entries || entries.length === 0) {
          setStatus("No entries found for the selected filters.", "info");
        } else {
          setStatus("", "");
        }
      } catch (error) {
        setStatus(error.message || "Failed to load entries.", "error");
      }
    }

    filterForm.addEventListener("submit", function (event) {
      event.preventDefault();
      loadEntriesFromFilters();
    });

    if (clearButton) {
      clearButton.addEventListener("click", function () {
        filterForm.reset();
        loadEntriesFromFilters();
      });
    }

    loadEntriesFromFilters();
  }

  document.addEventListener("DOMContentLoaded", function () {
    bindLogTimeForm();
    bindEntriesView();
  });
})();
