'use client';
import { useState } from 'react';
import { Notice } from './profile-elements';

export function HistoryControls({ query = '', onApply }) {
  const params = new URLSearchParams(query);
  const [error, setError] = useState('');
  function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    if (values.from && values.to && values.from > values.to) { setError('Start date must be on or before end date.'); return; }
    if (values.minMinutes && values.maxMinutes && Number(values.minMinutes) > Number(values.maxMinutes)) { setError('Minimum duration must not exceed maximum duration.'); return; }
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries(values)) if (value.trim()) next.set(key, value.trim());
    setError(''); onApply(next.toString());
  }
  return <form className="card history-filters" onSubmit={submit}>
    <div className="section-heading"><h2>Filter workouts</h2>{query && <button type="button" className="text-link" onClick={() => { setError(''); onApply(''); }}>Clear filters</button>}</div>
    <div className="history-filter-grid">
      <label className="field"><span>From date</span><input name="from" type="date" defaultValue={params.get('from') || ''} /></label>
      <label className="field"><span>To date</span><input name="to" type="date" defaultValue={params.get('to') || ''} /></label>
      <label className="field"><span>Min. minutes</span><input name="minMinutes" type="number" min="0" max="1440" defaultValue={params.get('minMinutes') || ''} placeholder="Any" /></label>
      <label className="field"><span>Max. minutes</span><input name="maxMinutes" type="number" min="0" max="1440" defaultValue={params.get('maxMinutes') || ''} placeholder="Any" /></label>
      <label className="field"><span>Workout type</span><select name="type" defaultValue={params.get('type') || ''}><option value="">All types</option><option value="strength">Strength</option><option value="cardio">Cardio</option><option value="mixed">Mixed</option><option value="unclassified">Unclassified</option></select></label>
      <label className="field"><span>Exercise name</span><input name="exercise" maxLength={120} defaultValue={params.get('exercise') || ''} placeholder="e.g. squat" /></label>
    </div><div className="filter-footer"><p className="field-footnote">Type is based on the exercises recorded. Mixed includes cardio and strength. Date and duration limits are inclusive.</p><button className="button">Apply filters</button></div><Notice error={error} />
  </form>;
}
