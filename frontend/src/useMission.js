import { useEffect, useState } from 'react';

const initial = { world: null, loading: true, busy: false, error: '', pairCode: '' };
const endings = [null, 'LIBERATION', 'RESONANCE', 'SILENCE'];
const percentage = value => Number.isFinite(value) && value >= 0 && value <= 100;

function validWorld(data) {
  return percentage(data?.integrity) && percentage(data.trust)
    && typeof data.aligned === 'boolean' && endings.includes(data.ending)
    && ['speaking', 'linked'].every(key => data[key] === undefined || typeof data[key] === 'boolean');
}

// Keep all requests for one tab under a single owner. A write can interrupt a
// read, but another write cannot slip in before React has rendered busy=true.
export function createMissionClient(publish, page = document) {
  let state = initial;
  let active = false;
  let pending, pollTimer, pairTimer, expiresAt;

  function update(patch) {
    state = { ...state, ...patch };
    if (!state.pairCode) clearTimeout(pairTimer);
    publish(state);
  }

  function cancelRead() {
    clearTimeout(pollTimer);
    if (pending && !state.busy) {
      pending.abort();
      pending = null;
    }
  }

  function refresh() {
    if (page.hidden || pending || !active) return;
    return request('');
  }

  function onVisibility() {
    if (page.hidden) return cancelRead();
    if (state.pairCode && Date.now() >= expiresAt) update({ pairCode: '' });
    refresh();
  }

  async function request(path, body) {
    if (!active || state.busy) return false;
    cancelRead();
    const controller = new AbortController();
    pending = controller;
    const timeout = setTimeout(() => controller.abort(), 10000);
    const sent = Date.now();
    if (path) {
      update({ busy: true, error: '', pairCode: path === '/action' ? state.pairCode : '' });
    }
    let retryRead = false;
    try {
      const response = await fetch('/api/mission' + (path || '?restore=true'), {
        signal: controller.signal,
        cache: 'no-store',
        ...(path && {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
      });
      if (controller !== pending) return false;
      if (response.status === 401 || (!path && response.status === 204)) {
        update({ world: null, pairCode: '', error: state.world ? 'Mission expired. Start again.' : '' });
        return false;
      }
      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        const detail = problem?.detail;
        throw new Error(typeof detail === 'string' && response.status < 500
          ? detail : 'Mission service unavailable (' + response.status + ').');
      }
      const data = await response.json();
      // A mutation may have superseded this read while its body was arriving.
      if (controller !== pending) return false;
      if (path === '/pair') {
        if (typeof data?.code !== 'string' || !/^\d{8}$/.test(data.code)
          || !Number.isInteger(data.expires_in) || data.expires_in <= 0 || data.expires_in > 120) {
          throw new Error('Invalid pairing response.');
        }
        expiresAt = sent + data.expires_in * 1000;
        const remaining = expiresAt - Date.now();
        if (remaining <= 0) throw new Error('Pairing code expired. Try again.');
        pairTimer = setTimeout(() => update({ pairCode: '' }), remaining);
        update({ pairCode: data.code });
      } else {
        if (!validWorld(data)) throw new Error('Invalid mission response.');
        const world = path === '/action' ? { ...state.world, ...data } : data;
        update({ world, error: '', pairCode: world.ending || world.linked ? '' : state.pairCode });
      }
      return true;
    } catch (error) {
      if (controller !== pending) return false;
      // Only retry GETs. A dropped POST response may still have changed the world.
      retryRead = true;
      const message = controller.signal.aborted ? 'Mission request timed out.'
        : error instanceof SyntaxError ? 'Invalid mission response.'
        : error instanceof TypeError ? 'Mission service unreachable.' : error.message;
      update({ error: message });
      return false;
    } finally {
      clearTimeout(timeout);
      if (controller === pending) {
        pending = null;
        if (state.loading || state.busy) update({ loading: false, busy: false });
        if (!page.hidden && (retryRead || (state.world && !state.world.ending))) {
          pollTimer = setTimeout(refresh, 2000);
        }
      }
    }
  }

  function subscribe() {
    active = true;
    page.addEventListener('visibilitychange', onVisibility);
    refresh();
    return () => {
      active = false;
      page.removeEventListener('visibilitychange', onVisibility);
      clearTimeout(pollTimer);
      clearTimeout(pairTimer);
      pending?.abort();
      pending = null;
    };
  }

  return {
    subscribe,
    start: () => request('/start', {}),
    act: (action, angle = 0) => request('/action', { action, angle }),
    pair: () => request('/pair', {}),
  };
}

export function useMission() {
  const [state, setState] = useState(initial);
  const [{ subscribe, start, act, pair }] = useState(() => createMissionClient(setState));
  useEffect(subscribe, [subscribe]);
  return { ...state, start, act, pair };
}

export default useMission;
