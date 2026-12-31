import React, { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, ExternalLink, Printer, X } from "lucide-react";

const dataModules = import.meta.glob("./data/*.js", { eager: true });

const FALLBACK_SOURCES = {
  "cdc-heat-meds": {
    id: "cdc-heat-meds",
    title: "Heat and Medications: Information for Clinicians",
    org: "CDC",
    url: "https://www.cdc.gov/heat-health/hcp/clinical-guidance/heat-and-medications-guidance-for-clinicians.html",
    summary:
      "Clinical guidance noting medication classes that may affect thermoregulation or hydration during periods of high heat, supporting proactive pharmacist review.",
    reviewNote:
      "Review prompt only. Do not alter, pause, or discontinue medications without clinician evaluation."
  },
  "fda-insulin-storage": {
    id: "fda-insulin-storage",
    title: "Information Regarding Insulin Storage and Switching Between Products in an Emergency",
    org: "FDA",
    url: "https://www.fda.gov/drugs/emergency-preparedness-drugs/information-regarding-insulin-storage-and-switching-between-products-emergency",
    summary:
      "Reference guidance for pharmacists and patients reviewing storage precautions for temperature-sensitive medications during extreme heat or power disruptions.",
    reviewNote:
      "Always verify the specific product label inserted by the manufacturer before counseling."
  },
  "who-heat-health": {
    id: "who-heat-health",
    title: "Heat and Health Fact Sheet",
    org: "WHO",
    url: "https://www.who.int/news-room/fact-sheets/detail/climate-change-heat-and-health",
    summary:
      "Overview of heat-health risks, vulnerable groups, and community preparedness steps recommended during heatwaves.",
    reviewNote:
      "General preparedness guidance for structuring patient check-in prompts."
  }
};

const FALLBACK_SCENARIOS = [
  {
    scenarioId: "mild-week",
    label: "Mild Week",
    badge: "Sample Forecast",
    cityLabel: "Sample District A",
    description: "Seasonal temperatures with no active heat alert. Queue remains clear.",
    triggerLevelsActive: [],
    isSample: true,
    days: [
      { date: "2027-07-01", label: "Thu", maxC: 25, minC: 16, heatAlert: "none" },
      { date: "2027-07-02", label: "Fri", maxC: 26, minC: 17, heatAlert: "none" },
      { date: "2027-07-03", label: "Sat", maxC: 24, minC: 16, heatAlert: "none" },
      { date: "2027-07-04", label: "Sun", maxC: 25, minC: 15, heatAlert: "none" },
      { date: "2027-07-05", label: "Mon", maxC: 26, minC: 17, heatAlert: "none" },
      { date: "2027-07-06", label: "Tue", maxC: 27, minC: 17, heatAlert: "none" },
      { date: "2027-07-07", label: "Wed", maxC: 25, minC: 16, heatAlert: "none" }
    ]
  },
  {
    scenarioId: "heatwave-advisory",
    label: "Heat Advisory",
    badge: "Sample Forecast",
    cityLabel: "Sample District A",
    description: "Consecutive 33 to 35 C days triggering advisory-level pharmacy review tasks.",
    triggerLevelsActive: ["advisory"],
    isSample: true,
    days: [
      { date: "2027-07-01", label: "Thu", maxC: 30, minC: 20, heatAlert: "none" },
      { date: "2027-07-02", label: "Fri", maxC: 33, minC: 22, heatAlert: "advisory" },
      { date: "2027-07-03", label: "Sat", maxC: 34, minC: 23, heatAlert: "advisory" },
      { date: "2027-07-04", label: "Sun", maxC: 35, minC: 23, heatAlert: "advisory" },
      { date: "2027-07-05", label: "Mon", maxC: 33, minC: 22, heatAlert: "advisory" },
      { date: "2027-07-06", label: "Tue", maxC: 30, minC: 20, heatAlert: "none" },
      { date: "2027-07-07", label: "Wed", maxC: 28, minC: 19, heatAlert: "none" }
    ]
  },
  {
    scenarioId: "extreme-heat",
    label: "Extreme Heat",
    badge: "Sample Forecast",
    cityLabel: "Sample District A",
    description: "Multi-day 39 to 41 C peak triggering advisory, warning, and extreme review queues.",
    triggerLevelsActive: ["advisory", "warning", "extreme"],
    isSample: true,
    days: [
      { date: "2027-07-01", label: "Thu", maxC: 34, minC: 23, heatAlert: "advisory" },
      { date: "2027-07-02", label: "Fri", maxC: 37, minC: 25, heatAlert: "warning" },
      { date: "2027-07-03", label: "Sat", maxC: 40, minC: 27, heatAlert: "extreme" },
      { date: "2027-07-04", label: "Sun", maxC: 41, minC: 28, heatAlert: "extreme" },
      { date: "2027-07-05", label: "Mon", maxC: 39, minC: 26, heatAlert: "extreme" },
      { date: "2027-07-06", label: "Tue", maxC: 36, minC: 24, heatAlert: "warning" },
      { date: "2027-07-07", label: "Wed", maxC: 33, minC: 22, heatAlert: "advisory" }
    ]
  }
];

const FALLBACK_CASES = [
  {
    id: "syn-101",
    refCode: "SYN-101",
    patientLabel: "Case A (Synthetic)",
    ageBand: "70+ years",
    medication: "Diuretic class (example)",
    category: "Fluid balance review",
    triggerLevel: "advisory",
    reviewPrompt: "Confirm whether the patient has a heat-week hydration check-in plan at pickup.",
    sourceId: "cdc-heat-meds",
    checklistItem: "Provide plain-language hydration and heat-warning check-in sheet."
  },
  {
    id: "syn-102",
    refCode: "SYN-102",
    patientLabel: "Case B (Synthetic)",
    ageBand: "60 to 69 years",
    medication: "Anticholinergic class (example)",
    category: "Thermoregulation review",
    triggerLevel: "advisory",
    reviewPrompt: "Review heat-safety counseling cues related to reduced heat tolerance during outdoor errands.",
    sourceId: "cdc-heat-meds",
    checklistItem: "Remind patient of early heat-exhaustion warning signs and local cooling options."
  },
  {
    id: "syn-103",
    refCode: "SYN-103",
    patientLabel: "Case C (Synthetic)",
    ageBand: "45 to 59 years",
    medication: "Temperature-sensitive injectable (example)",
    category: "Storage review",
    triggerLevel: "warning",
    reviewPrompt: "Ask whether the patient has insulated transport and backup cooling if power outages occur.",
    sourceId: "fda-insulin-storage",
    checklistItem: "Confirm product-label storage steps for home transit during peak afternoon heat."
  },
  {
    id: "syn-104",
    refCode: "SYN-104",
    patientLabel: "Case D (Synthetic)",
    ageBand: "75+ years",
    medication: "Beta-blocker class (example)",
    category: "Symptom awareness review",
    triggerLevel: "warning",
    reviewPrompt: "Flag for pharmacist check on whether caregiver contact details are current ahead of warning days.",
    sourceId: "who-heat-health",
    checklistItem: "Verify emergency caregiver contact and heat-check schedule."
  },
  {
    id: "syn-105",
    refCode: "SYN-105",
    patientLabel: "Case E (Synthetic)",
    ageBand: "65+ years",
    medication: "Multiple heat-flagged classes (example)",
    category: "Priority outreach review",
    triggerLevel: "extreme",
    reviewPrompt: "Schedule a brief pharmacist outreach call before peak extreme-heat days to review the care plan.",
    sourceId: "cdc-heat-meds",
    checklistItem: "Complete pre-heatwave phone check-in and confirm escalation contact."
  },
  {
    id: "syn-106",
    refCode: "SYN-106",
    patientLabel: "Case F (Synthetic)",
    ageBand: "Under 12 years",
    medication: "Emergency rescue device (example)",
    category: "Carry-storage review",
    triggerLevel: "extreme",
    reviewPrompt: "Remind caregiver to verify manufacturer storage notes rather than leaving devices in parked vehicles.",
    sourceId: "who-heat-health",
    checklistItem: "Share heat-week carry and storage reminder with caregiver."
  }
];

function resolveDataContract() {
  const sourcesMod = dataModules["./data/sources.js"];
  const fixturesMod = dataModules["./data/fixtures.js"];
  const adapterMod = dataModules["./data/forecastAdapter.js"];

  const sources = sourcesMod?.SOURCES ?? FALLBACK_SOURCES;
  const rawCases = fixturesMod?.SYNTHETIC_CASES ?? fixturesMod?.cases ?? FALLBACK_CASES;
  const rawScenarios = fixturesMod?.SCENARIOS ?? fixturesMod?.scenarios ?? FALLBACK_SCENARIOS;

  const scenarios = rawScenarios.map((s) => ({
    scenarioId: s.scenarioId ?? s.id,
    label: s.label ?? s.name,
    badge: s.badge ?? "Sample Forecast",
    cityLabel: s.cityLabel ?? "Sample District A",
    description: s.description ?? "",
    triggerLevelsActive: Array.isArray(s.triggerLevelsActive) ? s.triggerLevelsActive : [],
    isSample: true,
    days: Array.isArray(s.days) ? s.days : []
  }));

  const getForecast = (scenarioId) => {
    if (typeof adapterMod?.getForecast === "function") {
      const result = adapterMod.getForecast(scenarioId);
      if (result) {
        return {
          scenarioId: result.scenarioId ?? result.id ?? scenarioId,
          label: result.label ?? result.name ?? scenarioId,
          badge: result.badge ?? "Sample Forecast",
          cityLabel: result.cityLabel ?? "Sample District A",
          description: result.description ?? "",
          triggerLevelsActive: Array.isArray(result.triggerLevelsActive)
            ? result.triggerLevelsActive
            : [],
          isSample: result.isSample ?? true,
          days: Array.isArray(result.days) ? result.days : []
        };
      }
    }
    return scenarios.find((s) => s.scenarioId === scenarioId) ?? scenarios[0];
  };

  const usingExternalData = Boolean(sourcesMod && fixturesMod && adapterMod);
  return { sources, cases: rawCases, scenarios, getForecast, usingExternalData };
}

const STORAGE_KEYS = {
  scenario: "heatrx.scenarioId",
  marked: "heatrx.markedIds"
};

function readInitialScenario(scenarios) {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEYS.scenario);
    if (saved && scenarios.some((s) => s.scenarioId === saved)) {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted browsing contexts.
  }
  return scenarios[0]?.scenarioId ?? "mild-week";
}

function readInitialMarked() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.marked);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? new Set(parsed) : new Set();
  } catch {
    return new Set();
  }
}

export default function App() {
  const { sources, cases, scenarios, getForecast, usingExternalData } = useMemo(
    () => resolveDataContract(),
    []
  );

  const [scenarioId, setScenarioId] = useState(() => readInitialScenario(scenarios));
  const [markedIds, setMarkedIds] = useState(() => readInitialMarked());
  const [filter, setFilter] = useState("all");
  const [activeSourceId, setActiveSourceId] = useState(null);
  const closeButtonRef = useRef(null);
  const lastTriggerRef = useRef(null);

  const forecast = useMemo(() => getForecast(scenarioId), [getForecast, scenarioId]);
  const scenarioIndex = Math.max(
    0,
    scenarios.findIndex((s) => s.scenarioId === forecast.scenarioId)
  );

  const activeCases = useMemo(() => {
    const activeLevels = new Set(forecast.triggerLevelsActive);
    return cases.filter((c) => activeLevels.has(c.triggerLevel));
  }, [cases, forecast.triggerLevelsActive]);

  const visibleCases = useMemo(() => {
    if (filter === "marked") {
      return activeCases.filter((c) => markedIds.has(c.id));
    }
    return activeCases;
  }, [activeCases, filter, markedIds]);

  const markedActiveCases = useMemo(
    () => activeCases.filter((c) => markedIds.has(c.id)),
    [activeCases, markedIds]
  );

  const citedSources = useMemo(() => {
    const ids = new Set(markedActiveCases.map((c) => c.sourceId));
    return Array.from(ids)
      .map((id) => sources[id])
      .filter(Boolean);
  }, [markedActiveCases, sources]);

  const activeSource = activeSourceId ? sources[activeSourceId] ?? null : null;

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.scenario, scenarioId);
    } catch {
      // Ignore storage write errors.
    }
  }, [scenarioId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.marked, JSON.stringify(Array.from(markedIds)));
    } catch {
      // Ignore storage write errors.
    }
  }, [markedIds]);

  useEffect(() => {
    if (!activeSourceId) return undefined;

    closeButtonRef.current?.focus();

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setActiveSourceId(null);
        lastTriggerRef.current?.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeSourceId]);

  const toggleMark = (caseId) => {
    setMarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(caseId)) {
        next.delete(caseId);
      } else {
        next.add(caseId);
      }
      return next;
    });
  };

  const clearMarked = () => {
    setMarkedIds(new Set());
  };

  const openSource = (sourceId, event) => {
    lastTriggerRef.current = event.currentTarget;
    setActiveSourceId(sourceId);
  };

  const closeSource = () => {
    setActiveSourceId(null);
    lastTriggerRef.current?.focus();
  };

  const handlePrint = () => {
    window.print();
  };

  const maxTempScale = 44;
  const minTempScale = 16;

  return (
    <>
      <div className="app-shell no-print">
        <header className="site-header">
          <div className="brand-block">
            <h1>HeatRx</h1>
            <p className="brand-subtitle">
              Pre-heatwave pharmacist review queue and follow-up checklist
            </p>
          </div>
          <div className="header-actions">
            <span className="sample-disclosure">
              {usingExternalData
                ? "Sample forecast (synthetic cases)"
                : "Preview data (synthetic cases)"}
            </span>
            <button
              type="button"
              className="btn-primary"
              onClick={handlePrint}
              disabled={markedActiveCases.length === 0}
              aria-describedby={markedActiveCases.length === 0 ? "print-hint" : undefined}
            >
              <Printer size={16} aria-hidden="true" />
              Print Checklist ({markedActiveCases.length})
            </button>
            {markedActiveCases.length === 0 ? (
              <span id="print-hint" className="sr-only">
                Mark at least one active case to enable printing.
              </span>
            ) : null}
          </div>
        </header>

        <main>
          <section className="forecast-section" aria-labelledby="forecast-heading">
            <div className="forecast-top">
              <div>
                <h2 id="forecast-heading" className="section-label">
                  7-Day Forecast: {forecast.cityLabel}
                </h2>
                <p className="forecast-meta">{forecast.description}</p>
              </div>

              <div
                className="scenario-switcher"
                role="group"
                aria-label="Sample forecast scenarios"
              >
                <span
                  className="scenario-glider"
                  aria-hidden="true"
                  style={{ transform: `translateX(${scenarioIndex * 100}%)` }}
                />
                {scenarios.map((scenario) => (
                  <button
                    key={scenario.scenarioId}
                    type="button"
                    className="scenario-btn"
                    aria-pressed={scenario.scenarioId === forecast.scenarioId}
                    onClick={() => setScenarioId(scenario.scenarioId)}
                  >
                    {scenario.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="timeline-grid" aria-label="Daily high temperatures">
              {forecast.days.map((day) => {
                const ratio = Math.max(
                  0.12,
                  Math.min(1, (day.maxC - minTempScale) / (maxTempScale - minTempScale))
                );
                return (
                  <div className="day-cell" key={day.date}>
                    <span className="day-temp-max">{day.maxC}°C</span>
                    <div className="bar-track" aria-hidden="true">
                      <div
                        className="bar-fill"
                        data-alert={day.heatAlert}
                        style={{ height: `${Math.round(ratio * 100)}%` }}
                      />
                    </div>
                    <span className="day-label">{day.label}</span>
                    <span className="day-alert-tag" data-alert={day.heatAlert}>
                      {day.heatAlert === "none" ? "Baseline" : day.heatAlert}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="workspace-grid" aria-labelledby="queue-heading">
            <div>
              <div className="queue-header">
                <div>
                  <h2 id="queue-heading" className="section-label">
                    Review Queue
                  </h2>
                  <p className="forecast-meta" aria-live="polite">
                    {activeCases.length} triggered for {forecast.label}, {markedActiveCases.length}{" "}
                    marked for follow-up
                  </p>
                </div>

                <div className="filter-row" role="group" aria-label="Queue filter">
                  <button
                    type="button"
                    className="filter-btn"
                    aria-pressed={filter === "all"}
                    onClick={() => setFilter("all")}
                  >
                    All Active ({activeCases.length})
                  </button>
                  <button
                    type="button"
                    className="filter-btn"
                    aria-pressed={filter === "marked"}
                    onClick={() => setFilter("marked")}
                  >
                    Marked ({markedActiveCases.length})
                  </button>
                </div>
              </div>

              {visibleCases.length === 0 ? (
                <div className="empty-state">
                  <h3>
                    {activeCases.length === 0
                      ? "No heat-triggered review tasks for this forecast"
                      : "No active cases are marked for follow-up yet"}
                  </h3>
                  <p>
                    {activeCases.length === 0
                      ? "The selected sample forecast stays within baseline temperatures. Switch to Heat Advisory or Extreme Heat to populate the pre-heatwave review queue."
                      : "Switch back to All Active and mark synthetic cases to add them to your printable pharmacist checklist."}
                  </p>
                  {activeCases.length === 0 ? (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setScenarioId(scenarios[1]?.scenarioId ?? "heatwave-advisory")}
                    >
                      Preview Heat Advisory
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setFilter("all")}
                    >
                      Show All Active
                    </button>
                  )}
                </div>
              ) : (
                <div className="queue-list">
                  {visibleCases.map((item, idx) => {
                    const isMarked = markedIds.has(item.id);
                    const hasSource = Boolean(sources[item.sourceId]);
                    return (
                      <article
                        className="case-row"
                        key={`${forecast.scenarioId}-${item.id}`}
                        style={{ animationDelay: `${Math.min(idx, 6) * 30}ms` }}
                      >
                        <div>
                          <div className="case-meta-line">
                            <span className="case-ref">{item.refCode}</span>
                            <span className="level-tag" data-level={item.triggerLevel}>
                              {item.triggerLevel}
                            </span>
                            <span className="case-age">{item.ageBand}</span>
                          </div>
                          <h3 className="case-title">{item.medication}</h3>
                          <p className="case-prompt">{item.reviewPrompt}</p>
                        </div>

                        <div className="case-actions">
                          <button
                            type="button"
                            className="mark-btn"
                            aria-pressed={isMarked}
                            onClick={() => toggleMark(item.id)}
                          >
                            <svg
                              className="check-icon"
                              viewBox="0 0 20 20"
                              fill="none"
                              aria-hidden="true"
                            >
                              <rect
                                x="2"
                                y="2"
                                width="16"
                                height="16"
                                rx="3"
                                stroke="currentColor"
                                strokeWidth="1.6"
                              />
                              <path
                                className="check-path"
                                d="M5.5 10.3L8.6 13.4L14.5 7.2"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                            {isMarked ? "Marked" : "Mark for Follow-Up"}
                          </button>

                          {hasSource ? (
                            <button
                              type="button"
                              className="source-link-btn"
                              onClick={(event) => openSource(item.sourceId, event)}
                            >
                              <BookOpen size={14} aria-hidden="true" />
                              View Source
                            </button>
                          ) : null}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            <aside className="checklist-panel" aria-labelledby="checklist-heading">
              <h2 id="checklist-heading">Follow-Up Checklist</h2>
              <p className="checklist-sub">
                {markedActiveCases.length === 0
                  ? "Mark cases from the queue to assemble a printable pre-heatwave checklist."
                  : `${markedActiveCases.length} case${markedActiveCases.length === 1 ? "" : "s"} queued for ${forecast.label}.`}
              </p>

              {markedActiveCases.length > 0 ? (
                <ul className="checklist-items">
                  {markedActiveCases.map((item) => (
                    <li key={item.id}>
                      <span className="checklist-ref">
                        {item.refCode}: {item.medication}
                      </span>
                      {item.checklistItem}
                    </li>
                  ))}
                </ul>
              ) : null}

              <button
                type="button"
                className="btn-primary"
                onClick={handlePrint}
                disabled={markedActiveCases.length === 0}
              >
                <Printer size={16} aria-hidden="true" />
                Print Action Sheet
              </button>

              {markedIds.size > 0 ? (
                <button
                  type="button"
                  className="btn-secondary checklist-clear"
                  onClick={clearMarked}
                >
                  Clear Selections
                </button>
              ) : null}
            </aside>
          </section>
        </main>

        <footer className="site-footer">
          <strong>Prototype scope:</strong> HeatRx uses labeled sample forecasts and synthetic
          cases to demonstrate how heatwave alerts can organize pharmacist review tasks. It does not
          calculate patient-specific risk scores, storage thresholds, or medication changes. Always
          rely on clinical judgment and official product labeling.
        </footer>
      </div>

      {activeSource ? (
        <div
          className="drawer-backdrop no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeSource();
            }
          }}
        >
          <div className="drawer-panel">
            <div className="drawer-top">
              <div>
                <span className="drawer-org">{activeSource.org} Reference</span>
                <h2 id="drawer-title" className="drawer-title">
                  {activeSource.title}
                </h2>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                className="icon-btn"
                aria-label="Close source panel"
                onClick={closeSource}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <p>{activeSource.summary}</p>

            <div className="drawer-note">
              <strong>Review note:</strong> {activeSource.reviewNote}
            </div>

            <a
              className="drawer-link"
              href={activeSource.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open Official Source
              <ExternalLink size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      ) : null}

      <section className="print-only" aria-label="Printable Pre-Heatwave Action Checklist">
        <div className="print-header">
          <h1>HeatRx: Pre-Heatwave Pharmacist Review Checklist</h1>
          <p>
            <strong>Scenario:</strong> {forecast.label} ({forecast.cityLabel}), sample forecast
          </p>
          <p>
            <strong>Cases selected:</strong> {markedActiveCases.length} synthetic case
            {markedActiveCases.length === 1 ? "" : "s"}
          </p>
        </div>

        <ul className="print-list">
          {markedActiveCases.map((item) => (
            <li className="print-item" key={item.id}>
              <div className="print-box" />
              <div>
                <h3>
                  {item.refCode}: {item.medication} (
                  {item.triggerLevel.charAt(0).toUpperCase() + item.triggerLevel.slice(1)})
                </h3>
                <p>{item.checklistItem}</p>
                <p>Review prompt: {item.reviewPrompt}</p>
              </div>
            </li>
          ))}
        </ul>

        {citedSources.length > 0 ? (
          <div className="print-sources">
            <strong>Supporting Guidance Sources</strong>
            <ul>
              {citedSources.map((source) => (
                <li key={source.id}>
                  {source.org}: {source.title} ({source.url})
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <p className="print-disclaimer">
          Synthetic demo checklist. Forecast triggers review tasks only and does not provide
          patient-specific risk scoring, storage thresholds, or medication-change instructions.
        </p>
      </section>
    </>
  );
}
