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
  const [addingFriend, setAddingFriend] = useState(false);
  const [friendError, setFriendError] = useState('');
  useEffect(() => {
    let active = true;
    api(`/api/users/${encodeURIComponent(username)}${query ? '?' + query : ''}`).then(data => {
      if (active) setState({ loading: false, data, error: '' });
    }).catch(e => { if (active) setState({ loading: false, data: null, error: e.message }); });
    return () => { active = false; };
  }, [username, query, attempt]);
  function reload() {
    setState({ loading: true, data: null, error: '' });
    setAttempt(value => value + 1);
  }
  async function addFriend() {
    setAddingFriend(true);
    setFriendError('');
    try {
      await api('/api/social/friends', 'POST', { friendId: state.data.user.id });
      reload();
    } catch (error) {
      setFriendError(error.message);
    } finally {
      setAddingFriend(false);
    }
  }
  function apply(next) { if (next === query) return; setState({ loading: true, data: null, error: '' }); setQuery(next); }
  return <main className="page-shell"><Link className="back-link" href="/social"><Icon name="back" size={16} />Back to social</Link>
    {state.loading ? <p className="card loading-card" role="status">Loading profile…</p> : state.error ? <section className="card gate"><h1>Profile unavailable</h1><Notice error={state.error} /><Link className="button" href="/login">Log in</Link><button className="button button-secondary" onClick={reload}>Try again</button></section> : <>
      <section className="card identity-card">
        <div className="profile-banner">
          {!state.data.restricted && <span>{state.data.user.is_public ? 'PUBLIC PROFILE' : 'FRIENDS-ONLY PROFILE'}</span>}
          <div className="banner-rings" aria-hidden="true" />
        </div>
        <div className="identity-body">
          <div className="identity-avatar"><Avatar id={state.data.user.avatar} size={112} /></div>
          <div className="identity-name"><h1>{state.data.user.full_name}</h1><p>@{state.data.user.username}</p></div>
          {state.data.friendship !== 'self' && <div className="profile-friend-action">
            {state.data.friendship === 'can-add' && <button type="button" className="button" onClick={addFriend} disabled={addingFriend}>{addingFriend ? 'Adding…' : 'Add friend'}</button>}
            {state.data.friendship === 'friends' && <span className="profile-friend-status"><Icon name="check" size={16} />Friends</span>}
            {state.data.friendship === 'signed-out' && <Link className="button" href="/login">Log in to add friend</Link>}
            {friendError && <Notice error={friendError} />}
          </div>}
        </div>
      </section>
      {state.data.restricted ? <section className="card gate">
        <Icon name="lock" size={28} />
        <h2>This is a private account</h2>
      </section> : <>
      <dl className="profile-stats"><div className="card"><dt>Completed workouts</dt><dd>{state.data.stats.total_workouts}</dd></div><div className="card"><dt>Total workout time</dt><dd>{Math.floor(state.data.stats.total_minutes / 60)}<small>h </small>{state.data.stats.total_minutes % 60}<small>m</small></dd></div><div className="card"><dt>Friends</dt><dd>{state.data.stats.friend_count}</dd></div></dl>
      <section className="card form-section"><h2>Fitness goals</h2><p className="public-goals">{state.data.user.fitness_goals || 'No fitness goals added yet.'}</p><p className="muted">{state.data.user.experience_level || 'Experience not specified'} · {state.data.user.preferred_workout_minutes ? `${state.data.user.preferred_workout_minutes} min workouts` : 'Workout length not specified'} · {state.data.user.workouts_per_week ? `${state.data.user.workouts_per_week} workouts / week` : 'Weekly goal not specified'}</p></section>
      <section className="profile-section"><div className="section-heading"><h2>Workout history</h2></div><HistoryControls key={query} query={query} onApply={apply} /><p className="field-footnote history-results" role="status">{state.data.workouts.length} {query ? 'matching' : 'completed'} workout{state.data.workouts.length === 1 ? '' : 's'} · Totals above are all-time.</p><WorkoutCards items={state.data.workouts} publicView filtered={Boolean(query)} /></section>
      </>}
    </>}
  </main>;
}
