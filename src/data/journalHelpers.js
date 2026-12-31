export function sortEntriesChronological(entries, direction = "asc") {
  const factor = direction === "desc" ? -1 : 1;
  return [...entries].sort((a, b) => {
    const dateCompare = a.date.localeCompare(b.date);
    if (dateCompare !== 0) return dateCompare * factor;
    return a.id.localeCompare(b.id) * factor;
  });
}

export function getUniqueSymptoms(entries) {
  const seen = new Set();
  for (const entry of entries) {
    if (entry.symptom?.trim()) {
      seen.add(entry.symptom.trim());
    }
  }
  return Array.from(seen).sort((a, b) => a.localeCompare(b));
}

export function filterEntriesBySymptom(entries, selectedSymptom) {
  if (!selectedSymptom || selectedSymptom === "ALL") {
    return entries;
  }
  return entries.filter(
    (entry) => entry.symptom.trim().toLowerCase() === selectedSymptom.trim().toLowerCase()
  );
}

export function getSymptomSummary(entries) {
  const ordered = sortEntriesChronological(entries, "asc");
  const map = new Map();

  for (const entry of ordered) {
    const key = entry.symptom.trim();
    if (!key) continue;
    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        symptom: key,
        count: 1,
        firstDate: entry.date,
        latestDate: entry.date,
        firstEntryId: entry.id
      });
    } else {
      existing.count += 1;
      existing.latestDate = entry.date;
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => b.count - a.count || a.firstDate.localeCompare(b.firstDate)
  );
}

export function getDateRange(entries) {
  if (entries.length === 0) return null;
  const ordered = sortEntriesChronological(entries, "asc");
  return {
    start: ordered[0].date,
    end: ordered[ordered.length - 1].date
  };
}

export function formatReadableDate(isoDate) {
  if (!isoDate) return "";
  const parts = isoDate.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

export function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}
