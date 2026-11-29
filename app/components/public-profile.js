'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Avatar, Icon, Notice } from './profile-elements';
import { api, WorkoutCards } from './profile-ui';
import { HistoryControls } from './history-controls';

export function PublicProfile({ username }) {
  const [query, setQuery] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ loading: true, data: null, error: '' });
  useEffect(() => {
    let active = true;
    api(`/api/users/${encodeURIComponent(username)}${query ? '?' + query : ''}`).then(data => {
      if (active) setState({ loading: false, data, error: '' });
    }).catch(e => { if (active) setState({ loading: false, data: null, error: e.message }); });
    return () => { active = false; };
  }, [username, query, attempt]);
  function apply(next) { if (next === query) return; setState({ loading: true, data: null, error: '' }); setQuery(next); }
  return <main className="page-shell"><Link className="back-link" href="/social"><Icon name="back" size={16} />Back to social</Link>
    {state.loading ? <p className="card loading-card" role="status">Loading profile…</p> : state.error ? <section className="card gate"><h1>Profile unavailable</h1><Notice error={state.error} /><p className="muted">This account may be private, blocked, or no longer available.</p><Link className="button" href="/login">Log in</Link><button className="button button-secondary" onClick={() => { setState({ loading: true, data: null, error: '' }); setAttempt(x => x + 1); }}>Try again</button></section> : <>
      <section className="card identity-card"><div className="profile-banner"><span>{state.data.user.is_public ? 'PUBLIC PROFILE' : 'FRIENDS-ONLY PROFILE'}</span><div className="banner-rings" aria-hidden="true" /></div><div className="identity-body"><div className="identity-avatar"><Avatar id={state.data.user.avatar} size={112} /></div><div className="identity-name"><h1>{state.data.user.full_name}</h1><p>@{state.data.user.username}</p></div></div></section>
      <dl className="profile-stats"><div className="card"><dt>Completed workouts</dt><dd>{state.data.stats.total_workouts}</dd></div><div className="card"><dt>Total workout time</dt><dd>{Math.floor(state.data.stats.total_minutes / 60)}<small>h </small>{state.data.stats.total_minutes % 60}<small>m</small></dd></div><div className="card"><dt>Friends</dt><dd>{state.data.stats.friend_count}</dd></div></dl>
      <section className="card form-section"><h2>Fitness goals</h2><p className="public-goals">{state.data.user.fitness_goals || 'No fitness goals added yet.'}</p><p className="muted">{state.data.user.experience_level || 'Experience not specified'} · {state.data.user.preferred_workout_minutes ? `${state.data.user.preferred_workout_minutes} min workouts` : 'Workout length not specified'} · {state.data.user.workouts_per_week ? `${state.data.user.workouts_per_week} workouts / week` : 'Weekly goal not specified'}</p></section>
      <section className="profile-section"><div className="section-heading"><h2>Workout history</h2></div><HistoryControls key={query} query={query} onApply={apply} /><p className="field-footnote history-results" role="status">{state.data.workouts.length} {query ? 'matching' : 'completed'} workout{state.data.workouts.length === 1 ? '' : 's'} · Totals above are all-time.</p><WorkoutCards items={state.data.workouts} publicView filtered={Boolean(query)} /></section>
    </>}
  </main>;
}
