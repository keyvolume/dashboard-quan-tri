/**
 * Hash-based Router hỗ trợ query params (#schedule?status=pending)
 */

export function parseHashRoute(hashStr = window.location.hash) {
  const clean = String(hashStr || '').replace(/^#/, '').trim();
  if (!clean) return { route: 'dashboard', params: {} };
  const [routePart, queryPart] = clean.split('?');
  const route = (routePart || 'dashboard').toLowerCase();
  const params = {};
  if (queryPart) {
    const search = new URLSearchParams(queryPart);
    for (const [key, value] of search.entries()) {
      params[key] = value;
    }
  }
  return { route, params };
}

export function buildHash(route, params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') sp.set(k, String(v));
  });
  const qs = sp.toString();
  return `#${route}${qs ? `?${qs}` : ''}`;
}

export function createRouter({ modules, defaultRoute = 'dashboard', onRouteChange }) {
  const moduleMap = new Map(modules.map((m) => [m.route, m]));
  let current = null;

  function resolve(hashStr) {
    const parsed = parseHashRoute(hashStr);
    const mod = moduleMap.get(parsed.route) || moduleMap.get(defaultRoute) || modules[0];
    return { module: mod, route: mod.route, params: parsed.params };
  }

  function handleChange() {
    const next = resolve(window.location.hash);
    current = next;
    if (typeof onRouteChange === 'function') {
      onRouteChange(next);
    }
  }

  function navigate(route, params = {}) {
    const targetHash = buildHash(route, params);
    if (window.location.hash === targetHash) {
      handleChange();
    } else {
      window.location.hash = targetHash;
    }
  }

  function start() {
    window.addEventListener('hashchange', handleChange);
    handleChange();
  }

  return {
    start,
    navigate,
    getCurrent: () => current,
  };
}
