import React, { useEffect, useMemo, useState } from "react";
import { ArrowUpDown, Calendar, Plus, Printer, RotateCcw, Trash2 } from "lucide-react";
import {
  INTENSITY_LEVELS,
  SAMPLE_ENTRIES,
  SYMPTOM_OPTIONS
} from "./data/journalFixtures.js";
import {
  filterEntriesBySymptom,
  formatReadableDate,
  getDateRange,
  getSymptomSummary,
  getUniqueSymptoms,
  pluralize,
  sortEntriesChronological
} from "./data/journalHelpers.js";

const STORAGE_KEY = "sidenote.entries.v1";

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function loadInitialEntries() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fall back to sample entries if localStorage is unavailable.
  }
  return SAMPLE_ENTRIES;
}

export default function App() {
  const [entries, setEntries] = useState(loadInitialEntries);
  const [view, setView] = useState("timeline");
  const [selectedSymptom, setSelectedSymptom] = useState("ALL");
  const [sortDirection, setSortDirection] = useState("asc");
  const [statusMessage, setStatusMessage] = useState("");

  // Form state
  const [date, setDate] = useState(getTodayIso);
  const [medication, setMedication] = useState("");
  const [symptom, setSymptom] = useState("");
  const [intensity, setIntensity] = useState("Mild");
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // Ignore storage quota or access errors.
    }
  }, [entries]);

  useEffect(() => {
    if (!statusMessage) return undefined;
    const timer = window.setTimeout(() => setStatusMessage(""), 3200);
    return () => window.clearTimeout(timer);
  }, [statusMessage]);

  const hasSampleEntries = useMemo(() => entries.some((entry) => entry.isSample), [entries]);
  const symptomSummary = useMemo(() => getSymptomSummary(entries), [entries]);
  const uniqueSymptoms = useMemo(() => getUniqueSymptoms(entries), [entries]);
  const dateRange = useMemo(() => getDateRange(entries), [entries]);

  const filteredAndSorted = useMemo(() => {
    const filtered = filterEntriesBySymptom(entries, selectedSymptom);
    return sortEntriesChronological(filtered, sortDirection);
  }, [entries, selectedSymptom, sortDirection]);

  const visibleDateRange = useMemo(
    () => getDateRange(filteredAndSorted),
    [filteredAndSorted]
  );

  const firstMentionBySymptom = useMemo(() => {
    const map = new Map();
    for (const item of symptomSummary) {
      map.set(item.symptom.toLowerCase(), item.firstEntryId);
    }
    return map;
  }, [symptomSummary]);

  const activeSummary = useMemo(() => {
    if (selectedSymptom === "ALL") return null;
    return symptomSummary.find(
      (item) => item.symptom.toLowerCase() === selectedSymptom.toLowerCase()
    ) ?? null;
  }, [symptomSummary, selectedSymptom]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const cleanedSymptom = symptom.trim();
    if (!date) {
      setFormError("Choose a date for this check-in.");
      return;
    }
    if (!cleanedSymptom) {
      setFormError("Pick a symptom or type what you noticed.");
      return;
    }

    const newEntry = {
      id: `entry-${Date.now()}`,
      date,
      medication: medication.trim(),
      symptom: cleanedSymptom,
      intensity,
      note: note.trim(),
      isSample: false
    };

    setEntries((prev) => [...prev, newEntry]);
    setMedication("");
    setSymptom("");
    setIntensity("Mild");
    setNote("");
    setFormError("");
    setSelectedSymptom("ALL");
    setView("timeline");
    setStatusMessage(`Saved ${cleanedSymptom} check-in for ${formatReadableDate(date)}.`);
  };

  const handleDelete = (entryId) => {
    setEntries((prev) => {
      const next = prev.filter((item) => item.id !== entryId);
      const remainingSymptoms = getUniqueSymptoms(next);
      if (
        selectedSymptom !== "ALL" &&
        !remainingSymptoms.some((s) => s.toLowerCase() === selectedSymptom.toLowerCase())
      ) {
        setSelectedSymptom("ALL");
      }
      return next;
    });
  };

  const handleLoadSamples = () => {
    setEntries((prev) => {
      const existingIds = new Set(prev.map((item) => item.id));
      const missingSamples = SAMPLE_ENTRIES.filter((sample) => !existingIds.has(sample.id));
      return missingSamples.length > 0 ? [...prev, ...missingSamples] : prev;
    });
    setSelectedSymptom("ALL");
    setStatusMessage("Added fictional sample entries without replacing your notes.");
  };

  const handleClearAll = () => {
    setEntries([]);
    setSelectedSymptom("ALL");
    setStatusMessage("Cleared all entries from this browser.");
  };

  const toggleSort = () => {
    setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      <div className="app-shell no-print">
        <header className="site-header">
          <div className="brand-block">
            <h1>SideNote</h1>
            <p className="brand-subtitle">
              Log medication side-effect observations over time and share a dated timeline at your
              next appointment.
            </p>
          </div>

          <div className="header-actions">
            {hasSampleEntries ? (
              <span className="sample-tag">Contains fictional sample entries</span>
            ) : null}
            <button
              type="button"
              className="btn-primary"
              onClick={handlePrint}
              disabled={entries.length === 0}
              aria-describedby={entries.length === 0 ? "print-disabled-note" : undefined}
            >
              <Printer size={16} aria-hidden="true" />
              Print Summary
            </button>
            {entries.length === 0 ? (
              <span id="print-disabled-note" className="sr-only">
                Log at least one check-in to print a care-team summary.
              </span>
            ) : null}
          </div>
        </header>

        <main>
          <div className="view-bar">
            <div className="view-switcher" role="group" aria-label="Workspace view">
              <span
                className="view-glider"
                aria-hidden="true"
                style={{ transform: view === "log" ? "translateX(100%)" : "translateX(0)" }}
              />
              <button
                type="button"
                className="view-btn"
                aria-pressed={view === "timeline"}
                onClick={() => setView("timeline")}
              >
                <Calendar size={16} aria-hidden="true" />
                Timeline ({entries.length})
              </button>
              <button
                type="button"
                className="view-btn"
                aria-pressed={view === "log"}
                onClick={() => setView("log")}
              >
                <Plus size={16} aria-hidden="true" />
                Log Check-In
              </button>
            </div>

            {statusMessage ? (
              <div className="toast-inline" role="status" aria-live="polite">
                {statusMessage}
              </div>
            ) : null}
          </div>

          {view === "log" ? (
            <section className="log-card" aria-labelledby="log-heading">
              <h2 id="log-heading">Log a check-in</h2>
              <p className="log-intro">
                Record what you noticed in your own words. Entries stay inside this browser.
              </p>

              <form onSubmit={handleSubmit} noValidate>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="entry-date">Date</label>
                    <input
                      id="entry-date"
                      type="date"
                      value={date}
                      onChange={(event) => {
                        setDate(event.target.value);
                        if (formError) setFormError("");
                      }}
                      required
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="entry-med">
                      Medication label <span className="optional-note">(optional)</span>
                    </label>
                    <input
                      id="entry-med"
                      type="text"
                      placeholder="Example: Morning prescription"
                      value={medication}
                      onChange={(event) => setMedication(event.target.value)}
                    />
                  </div>

                  <div className="field field-full">
                    <span className="field-legend">Symptom</span>
                    <div className="symptom-picker" role="group" aria-label="Common symptoms">
                      {SYMPTOM_OPTIONS.map((option) => (
                        <button
                          key={option}
                          type="button"
                          className="symptom-chip"
                          aria-pressed={symptom.toLowerCase() === option.toLowerCase()}
                          onClick={() => {
                            setSymptom(option);
                            if (formError) setFormError("");
                          }}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                    <label htmlFor="entry-symptom" className="sr-only">
                      Or type a symptom
                    </label>
                    <input
                      id="entry-symptom"
                      type="text"
                      placeholder="Or type another symptom"
                      value={symptom}
                      onChange={(event) => {
                        setSymptom(event.target.value);
                        if (formError) setFormError("");
                      }}
                    />
                  </div>

                  <div className="field field-full">
                    <span className="field-legend">How strong did it feel?</span>
                    <div className="intensity-row" role="group" aria-label="Observation intensity">
                      {INTENSITY_LEVELS.map((level) => (
                        <button
                          key={level}
                          type="button"
                          className="intensity-btn"
                          data-level={level}
                          aria-pressed={intensity === level}
                          onClick={() => setIntensity(level)}
                        >
                          {level}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="field field-full">
                    <label htmlFor="entry-note">
                      Note <span className="optional-note">(optional)</span>
                    </label>
                    <textarea
                      id="entry-note"
                      placeholder="Time of day, meals, sleep, or anything you want to remember for your appointment."
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                    />
                  </div>
                </div>

                {formError ? (
                  <p className="form-error" role="alert">
                    {formError}
                  </p>
                ) : null}

                <div className="form-actions">
                  <button type="submit" className="btn-primary">
                    Save Check-In
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setView("timeline")}
                  >
                    Back to Timeline
                  </button>
                </div>
              </form>
            </section>
          ) : (
            <section className="workspace-grid" aria-labelledby="timeline-heading">
              <div>
                <div className="timeline-controls">
                  <div>
                    <h2 id="timeline-heading" className="section-heading">
                      Chronological Timeline
                    </h2>
                    <p className="section-meta" aria-live="polite">
                      {filteredAndSorted.length === 0
                        ? "No entries match this view"
                        : `${pluralize(filteredAndSorted.length, "entry", "entries")}${
                            visibleDateRange
                              ? ` from ${formatReadableDate(visibleDateRange.start)} to ${formatReadableDate(visibleDateRange.end)}`
                              : ""
                          }`}
                    </p>
                  </div>

                  {entries.length > 1 ? (
                    <button type="button" className="sort-btn" onClick={toggleSort}>
                      <ArrowUpDown size={14} aria-hidden="true" />
                      {sortDirection === "asc" ? "Oldest first" : "Newest first"}
                    </button>
                  ) : null}
                </div>

                {uniqueSymptoms.length > 0 ? (
                  <div className="filter-chips" role="group" aria-label="Filter by symptom">
                    <button
                      type="button"
                      className="chip-btn"
                      aria-pressed={selectedSymptom === "ALL"}
                      onClick={() => setSelectedSymptom("ALL")}
                    >
                      All ({entries.length})
                    </button>
                    {uniqueSymptoms.map((name) => {
                      const key = name.trim().toLowerCase();
                      const count = symptomSummary.find((s) => s.key === key)?.count ?? 0;
                      const isActive =
                        selectedSymptom !== "ALL" &&
                        selectedSymptom.trim().toLowerCase() === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          className="chip-btn"
                          aria-pressed={isActive}
                          onClick={() => setSelectedSymptom(name)}
                        >
                          {name} ({count})
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                {activeSummary ? (
                  <div className="first-logged-banner">
                    <strong>
                      First logged mention of {activeSummary.symptom} ({pluralize(activeSummary.count, "entry", "entries")})
                    </strong>
                    <span className="first-logged-date">
                      {formatReadableDate(activeSummary.firstDate)}
                    </span>
                  </div>
                ) : null}

                {filteredAndSorted.length === 0 ? (
                  <div className="empty-state">
                    <h3>No check-ins recorded yet</h3>
                    <p>
                      Start logging daily observations to build a timeline for your next
                      appointment, or load the fictional sample entries to explore how filtering and
                      printing work.
                    </p>
                    <div className="empty-actions">
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => setView("log")}
                      >
                        Log First Check-In
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={handleLoadSamples}
                      >
                        <RotateCcw size={15} aria-hidden="true" />
                        Load Sample Entries
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="timeline-list">
                    {filteredAndSorted.map((entry) => {
                      const isFirstForSymptom =
                        firstMentionBySymptom.get(entry.symptom.toLowerCase()) === entry.id;
                      const highlightFirst = selectedSymptom !== "ALL" && isFirstForSymptom;

                      return (
                        <article
                          className={`entry-row${highlightFirst ? " is-first" : ""}`}
                          key={entry.id}
                        >
                          <div className="entry-date">{formatReadableDate(entry.date)}</div>

                          <div className="entry-body">
                            <div className="entry-head">
                              <h3 className="entry-symptom">{entry.symptom}</h3>
                              <span className="intensity-badge" data-level={entry.intensity}>
                                {entry.intensity}
                              </span>
                              {highlightFirst ? (
                                <span className="first-badge">First logged</span>
                              ) : null}
                            </div>
                            {entry.medication ? (
                              <p className="entry-med">{entry.medication}</p>
                            ) : null}
                            {entry.note ? <p className="entry-note">{entry.note}</p> : null}
                          </div>

                          <button
                            type="button"
                            className="remove-btn"
                            aria-label={`Remove ${entry.symptom} entry from ${formatReadableDate(entry.date)}`}
                            onClick={() => handleDelete(entry.id)}
                          >
                            <Trash2 size={16} aria-hidden="true" />
                          </button>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>

              <aside className="summary-panel" aria-labelledby="summary-heading">
                <h2 id="summary-heading">Appointment Summary</h2>
                <p className="summary-sub">
                  {symptomSummary.length === 0
                    ? "Symptom counts and first logged dates will appear here."
                    : "Select a symptom to jump to its timeline and first logged date."}
                </p>

                {symptomSummary.length > 0 ? (
                  <ul className="summary-list">
                    {symptomSummary.map((item) => {
                      const isActive =
                        selectedSymptom !== "ALL" &&
                        selectedSymptom.trim().toLowerCase() === item.key;
                      return (
                        <li key={item.key}>
                          <button
                            type="button"
                            className="summary-item"
                            aria-pressed={isActive}
                            onClick={() =>
                              setSelectedSymptom((prev) =>
                                prev !== "ALL" && prev.trim().toLowerCase() === item.key
                                  ? "ALL"
                                  : item.symptom
                              )
                            }
                          >
                            <span>
                              <span className="summary-name">{item.symptom}</span>
                              <span className="summary-first">
                                First: {formatReadableDate(item.firstDate)}
                              </span>
                            </span>
                            <span className="summary-count">{item.count}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}

                <div className="summary-actions">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={handlePrint}
                    disabled={entries.length === 0}
                  >
                    <Printer size={16} aria-hidden="true" />
                    Print Care-Team Summary
                  </button>
                  {entries.length > 0 ? (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={handleClearAll}
                    >
                      Clear Entries
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={handleLoadSamples}
                    >
                      Load Sample Entries
                    </button>
                  )}
                </div>
              </aside>
            </section>
          )}
        </main>

        <footer className="site-footer">
          <strong>Important note:</strong> SideNote stores personal observations inside this
          browser only. It does not determine what caused a symptom, diagnose a condition, or give
          medication advice. Share your timeline with a qualified clinician before changing any
          treatment.
        </footer>
      </div>

      <section className="print-only" aria-label="Printable Care-Team Summary">
        <div className="print-header">
          <h1>SideNote: Medication Observation Summary</h1>
          {dateRange ? (
            <p>
              <strong>Date range:</strong> {formatReadableDate(dateRange.start)} to{" "}
              {formatReadableDate(dateRange.end)} ({pluralize(entries.length, "entry", "entries")})
            </p>
          ) : null}
          {hasSampleEntries ? (
            <p>
              <strong>Note:</strong> Includes fictional sample entries for demonstration.
            </p>
          ) : null}
        </div>

        <h2 className="print-section-title">Symptom Overview</h2>
        <table className="print-table">
          <thead>
            <tr>
              <th>Symptom</th>
              <th>Count</th>
              <th>First logged</th>
              <th>Latest logged</th>
            </tr>
          </thead>
          <tbody>
            {symptomSummary.map((item) => (
              <tr key={item.symptom}>
                <td>{item.symptom}</td>
                <td>{item.count}</td>
                <td>{formatReadableDate(item.firstDate)}</td>
                <td>{formatReadableDate(item.latestDate)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2 className="print-section-title">Dated Observations</h2>
        <table className="print-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Symptom</th>
              <th>Intensity</th>
              <th>Medication label</th>
              <th>Note</th>
            </tr>
          </thead>
          <tbody>
            {sortEntriesChronological(entries, "asc").map((entry) => (
              <tr key={entry.id}>
                <td>{formatReadableDate(entry.date)}</td>
                <td>{entry.symptom}</td>
                <td>{entry.intensity}</td>
                <td>{entry.medication || "Not noted"}</td>
                <td>{entry.note || "No note"}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="print-disclaimer">
          This summary lists personal observations recorded by the user. It does not determine
          causation or provide medical advice.
        </p>
      </section>
    </>
  );
}
