/* Approved launch-route cutover. Explicit legacy documents and embedded Core
 * remain unchanged. No account, storage, cache or SRS access. */
(() => {
  if (window !== window.top) return;
  const { pathname, search, hash } = location;
  const rootLaunch = pathname.endsWith('/') && search === '' && hash === '';
  const oldInstalledLaunch = pathname.endsWith('/cloud.html') && search === '?source=homescreen' && hash === '';
  if (!rootLaunch && !oldInstalledLaunch) return;

  // Location replacement is asynchronous. Deny subsequent legacy scripts and
  // connections in this outgoing document BEFORE navigation, including cached
  // external scripts. This policy applies only to the launch document.
  const policy = document.createElement('meta');
  policy.httpEquiv = 'Content-Security-Policy';
  policy.content = "script-src 'none'; connect-src 'none'; worker-src 'none'; object-src 'none'; frame-src 'none'; form-action 'none'";
  document.head.append(policy);
  location.replace(new URL('./journey.html' + (oldInstalledLaunch ? '?source=homescreen' : ''), location.href).href);
})();
