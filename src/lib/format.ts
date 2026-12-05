// Amounts are integer kobo everywhere (same as the backend).
export const naira = (kobo = 0) => '₦' + (kobo / 100).toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const toKobo = (v: string | number) => Math.round(Number(v) * 100);
export const dateOf = (d: any) => new Date(d).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
export const dateTimeOf = (d: any) => new Date(d).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const timeOf = (d: any) => new Date(d).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' });
export const ago = (d: any) => { const s = (Date.now() - +new Date(d)) / 1000; return s < 60 ? 'just now' : s < 3600 ? `${Math.floor(s / 60)}m ago` : s < 86400 ? `${Math.floor(s / 3600)}h ago` : dateOf(d); };
export const words = (s = '') => String(s).replace(/_/g, ' ');
export const pctOf = (a = 0, b = 1) => Math.min(100, Math.round((a / (b || 1)) * 100));
export const normLink = (l = '') => { l = l.trim(); return !l ? undefined : /^https?:\/\//i.test(l) ? l : 'https://' + l; };
