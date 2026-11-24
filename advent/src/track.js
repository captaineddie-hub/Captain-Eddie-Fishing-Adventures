// Anonymous funnel counts: the Floot wrapper page forwards these to Floot Analytics (custom events).
export function track(ev, data) {
  try { if (window.parent !== window) window.parent.postMessage({ tiki: 1, ev, data: data || {} }, "*"); } catch (e) {}
}
