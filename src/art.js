export const icon = (name, className = '') => {
  const paths = {
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>',
    sparkle: '<path d="m12 2 2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z"/>',
    arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
    diagonal: '<path d="M6 18 18 6M6 6h12v12"/>',
    volume: '<path d="m11 5-6 4H2v6h3l6 4zM15 8q5 4 0 8M18 5q8 7 0 14"/>',
    mute: '<path d="m11 5-6 4H2v6h3l6 4zM16 9l6 6m0-6-6 6"/>',
    book: '<path d="M12 6C8 3 4 4 2 5v15c3-2 7-1 10 1 3-2 7-3 10-1V5c-2-1-6-2-10 1Zm0 0v15"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13m0-13C4 9 3 1 8 3c3 1 4 5 4 5Zm0 0c8 1 9-7 4-5-3 1-4 5-4 5Z"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    cookie: '<path d="M21 12A9 9 0 1 1 12 3c-1 3 1 5 4 4-1 3 2 6 5 5Z"/><path d="M7 9h.01M8 16h.01M13 13h.01M14 18h.01" stroke-width="3"/>',
    edit: '<path d="m16 3 5 5-12 12-6 1 1-6Zm-1 1 5 5M3 21h18"/>',
    refresh: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6 7a7 7 0 0 1 12-1l2 6M4 12l2 6a7 7 0 0 0 12-1"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    up: '<path d="M12 20V4m-6 6 6-6 6 6"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-12 5 2 2 4-4"/>',
    hanger: '<path d="M10 6a2.2 2.2 0 1 1 3.5 1.8c-1 .7-1.5 1.1-1.5 2.2v1L3 16a1.5 1.5 0 0 0 .7 2.9h16.6A1.5 1.5 0 0 0 21 16l-9-5"/>',
    pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    mail: '<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="m3 7 9 6 9-6"/>',
    sunset: '<path d="M3 17h18m-15-4a6 6 0 0 1 12 0M12 3v2M4 6l2 2m12 0 2-2M6 21h12"/>',
    orbit: '<circle cx="12" cy="12" r="4"/><ellipse cx="12" cy="12" rx="11" ry="4" transform="rotate(-33 12 12)"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-3 6-5 2 3-6 5-2Z"/>',
  };
  return `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.star}</svg>`;
};
