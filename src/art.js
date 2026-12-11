const eyes = (x = 81, y = 88, gap = 35) => `<ellipse cx="${x}" cy="${y}" rx="3.6" ry="5" fill="#302b36" stroke="none"/><ellipse cx="${x + gap}" cy="${y}" rx="3.6" ry="5" fill="#302b36" stroke="none"/>`;
const cheeks = (x = 69, y = 99, gap = 61) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="5" fill="#e8a3a1" stroke="none" opacity=".65"/><ellipse cx="${x + gap}" cy="${y}" rx="9" ry="5" fill="#e8a3a1" stroke="none" opacity=".65"/>`;
const drawings = {
  potato: `<ellipse cx="101" cy="158" rx="54" ry="7" fill="#dacfb4" opacity=".45" stroke="none"/><path d="M68 141l-7 13m64-13 8 13"/><path d="M52 86c1-31 25-50 52-48 29 2 50 23 49 53-1 31-13 56-48 56-37 0-55-23-53-61z" fill="#edce8b"/><path d="M97 38c-13-8-10-23-10-23s17 1 17 21c2-18 18-20 18-20s-1 18-18 22" fill="#95b28a"/>${eyes(79, 86, 41)}${cheeks(68,99,64)}<path d="M95 103h11"/><g fill="#c29c62" stroke="none"><circle cx="64" cy="72" r="2"/><circle cx="132" cy="67" r="2"/><circle cx="71" cy="121" r="2"/><circle cx="130" cy="120" r="2"/></g><path d="M51 105l-13 6m115-7 13 5"/>`,
  jelly: `<ellipse cx="99" cy="163" rx="47" ry="6" fill="#c0afd4" opacity=".3" stroke="none"/><path d="M67 104c-11 16 9 24-2 39m23-37c-9 21 8 33-1 48m22-48c12 21-9 29 0 45m24-49c13 16-9 28 2 39" stroke="#8c6ab0" stroke-width="10" fill="none"/><path d="M67 104c-11 16 9 24-2 39m23-37c-9 21 8 33-1 48m22-48c12 21-9 29 0 45m24-49c13 16-9 28 2 39" stroke="#c8adeb" stroke-width="5" fill="none"/><path d="M44 96c0-36 23-62 55-62s57 27 57 62c0 15-14 12-21 7-9 10-19 9-27 2-10 8-20 6-29-1-14 11-35 10-35-8z" fill="#c6ace8"/><path d="M58 72c6-15 15-22 24-25" fill="none" stroke="#e9ddfa" stroke-width="7"/><path d="M77 80l9 2m27 0 9-2"/>${cheeks(68,94,62)}<path d="M95 94q5 5 10 0" fill="none"/><path d="M154 40h8m-4-4v8M40 119h7m-3-4v8" stroke="#9c80bf" stroke-width="2"/>`,
  rice: `<ellipse cx="102" cy="159" rx="58" ry="6" fill="#d6c5b6" opacity=".4" stroke="none"/><path d="M90 42c5-10 16-10 22 0l49 82c8 14 0 26-17 26H57c-18 0-23-13-15-27z" fill="#fffaf0"/><path d="M82 123q18-4 37 0v27H82z" fill="#496657"/><path d="M77 82l12 5m22 0 12-5"/>${eyes(84,95,32)}${cheeks(70,109,60)}<path d="M95 112q5-5 10 0"/><path d="M45 115q-17-10-16 3 1 9 13 9m115-12q17-10 16 3c-1 9-13 9-13 9" fill="#fffaf0"/><g fill="#b7a78c" stroke="none"><ellipse cx="82" cy="61" rx="1.4" ry="2.4" transform="rotate(-25 82 61)"/><ellipse cx="121" cy="70" rx="1.4" ry="2.4"/><ellipse cx="60" cy="121" rx="1.4" ry="2.4"/><ellipse cx="137" cy="126" rx="1.4" ry="2.4"/></g>`,
  cloud: `<ellipse cx="99" cy="153" rx="52" ry="6" fill="#bbd0d3" opacity=".3" stroke="none"/><path d="M56 123c-25 0-29-37-7-45-7-25 22-43 41-29 11-25 47-13 47 9 28-4 41 24 26 42 8 21-10 31-30 25-20 15-43 12-54-1z" fill="#d2e7e9"/>${eyes(84,88,33)}${cheeks(72,101,57)}<path d="M98 103q4-3 8 0"/><path d="M70 121q5-10 14-6m42 6q-5-10-14-6" fill="none"/><path d="M50 139c-9 12-5 19 2 17 7-2 4-11-2-17z" fill="#88b9ce" stroke-width="2"/><path d="M145 38l5-8m11 17 8-2" stroke="#89abb9" stroke-width="2.5"/>`,
  ghost: `<ellipse cx="100" cy="161" rx="48" ry="6" fill="#c4bcaa" opacity=".3" stroke="none"/><path d="M51 140c3-19 1-43 6-65 4-24 20-38 43-38 25 0 43 17 46 42l6 61-15-7-12 12-15-10-14 11-15-11-16 9z" fill="#f5f0e6"/>${eyes(80,81,34)}${cheeks(68,95,57)}<path d="M94 98q5 5 10 0"/><path d="M127 103h25v24c-9 7-17 7-25 0z" fill="#ae8863"/><path d="M152 107h4c15 0 13 15-4 15" fill="none"/><path d="M136 92q-6-6 0-12m11 14q-6-6 0-12" stroke="#a69587" stroke-width="2" fill="none"/><path d="M63 106q-19 5-12 14c5 7 11 3 15-1m62-7q-12-3-13 4c-1 5 7 9 14 4" fill="#f5f0e6"/><path d="M53 30h8m-4-4v8" stroke="#ae8863" stroke-width="2"/>`,
  pudding: `<ellipse cx="100" cy="153" rx="65" ry="12" fill="#e4ddd3"/><ellipse cx="100" cy="148" rx="57" ry="7" fill="#faf5e8" stroke="none"/><path d="M66 63q34-15 68 0l15 66c-4 18-94 18-98 0z" fill="#f4d58d"/><path d="M66 63c0-16 68-16 68 0l4 18c-10-7-11 12-22 4-10-10-15 7-23-1-8-7-13 5-18-2-3-4-6-4-13-2z" fill="#be8251"/>${eyes(81,104,37)}${cheeks(69,117,61)}<path d="M96 119q5 6 11 0"/><path d="M57 109l-16-8m101 8 16-8"/><circle cx="104" cy="43" r="11" fill="#db847c"/><path d="M105 31q1-13 11-14" fill="none" stroke="#729069" stroke-width="3"/>`,
  cactus: `<ellipse cx="101" cy="159" rx="47" ry="6" fill="#c2c3af" opacity=".3" stroke="none"/><path d="M82 114V58c0-27 35-27 35 0v56m-35-20H62c-16 0-19-9-19-22V61c0-13 17-13 17 0v13h22m35 14h18V68c0-12 16-12 16 0v22c0 16-10 20-34 20" fill="#a9c49b"/><path d="M99 55v20m0 26v12M76 63l6 2m35-9 7-3m-79 26 7-2m90 5 8 3" stroke="#719068" stroke-width="2"/>${eyes(90,85,19)}<path d="M96 99q5 5 10 0" fill="none"/><path d="M69 115h64l-7 38H76z" fill="#d69f85"/><path d="M64 113h74v11H64z" fill="#e5b296"/><g fill="#dfa0b5" stroke-width="2"><ellipse cx="116" cy="34" rx="7" ry="10"/><ellipse cx="116" cy="34" rx="7" ry="10" transform="rotate(60 116 34)"/><ellipse cx="116" cy="34" rx="7" ry="10" transform="rotate(120 116 34)"/></g><circle cx="116" cy="34" r="5" fill="#edcd8a" stroke-width="2"/>`,
  octopus: `<ellipse cx="101" cy="160" rx="58" ry="6" fill="#d6b9c1" opacity=".3" stroke="none"/><path d="M52 105c-5-44 13-65 48-65s54 23 47 65c9-3 18 0 18 9 0 14-18 10-22 6 10 18 3 29-8 24l-15-13c6 25-13 29-20 4-8 27-26 20-20-4l-15 13c-13 7-17-7-9-24-10 7-24 7-24-7 0-9 13-12 20-8z" fill="#e6b1c2"/>${eyes(81,86,38)}${cheeks(69,99,61)}<path d="M95 102q5 7 12 0"/><path d="M65 49c-10-14 12-28 27-25 8-14 26-10 29 4 16-5 30 10 22 23-17-9-57-13-78-2z" fill="#8caf9f"/><path d="M111 22l7-10" fill="none" stroke="#688e80"/><path d="M160 47l3-10 3 10 10 3-10 3-3 10-3-10-10-3z" fill="#edcf79" stroke-width="2"/>`,
};

export function creatureArt(id, className = '', hidden = true) {
  return `<svg class="creature-art ${className}" viewBox="0 0 200 180" fill="none" stroke="#38313d" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round" ${hidden ? 'aria-hidden="true"' : 'role="img" aria-label="小生物插画"'}>${drawings[id] || drawings.potato}</svg>`;
}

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
  };
  return `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.star}</svg>`;
};

export function machineArt() {
  return `<svg class="machine-svg" viewBox="0 0 400 440" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="装满彩色扭蛋的紫色扭蛋机" role="img">
  <defs><linearGradient id="glass" x1="95" y1="58" x2="302" y2="261" gradientUnits="userSpaceOnUse"><stop stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#eee9ff" stop-opacity=".3"/></linearGradient><clipPath id="bowl"><path d="M92 159c0-61 48-109 108-109s108 48 108 109v59c-30 25-186 25-216 0z"/></clipPath><pattern id="cabinet-dots" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".7" fill="#6b4bb2" opacity=".18"/></pattern></defs>
  <ellipse cx="204" cy="416" rx="132" ry="15" fill="#ad93c8" opacity=".25"/>
  <path d="M105 386v22c0 11 26 11 26 0v-16m138-6v22c0 11 26 11 26 0v-16" fill="#6c4c99" stroke="#332a44" stroke-width="3"/>
  <path d="M89 242h222l13 143c1 14-8 21-23 21H100c-16 0-25-7-24-21z" fill="#b493de" stroke="#332a44" stroke-width="3"/>
  <path d="M89 242h222l13 143c1 14-8 21-23 21H100c-16 0-25-7-24-21z" fill="url(#cabinet-dots)"/>
  <path d="M101 250 90 382c-1 7 3 10 9 10" stroke="#d9c3f0" stroke-width="6" stroke-linecap="round"/>
  <path d="M92 159c0-61 48-109 108-109s108 48 108 109v59c-30 25-186 25-216 0z" fill="url(#glass)" stroke="#332a44" stroke-width="3"/>
  <g clip-path="url(#bowl)" class="capsules">
  ${[[120,210,-24,'#e7a6b8'],[172,216,15,'#aacaac'],[223,216,-12,'#f0d17e'],[276,208,29,'#b8a4db'],[143,169,22,'#efd17e'],[196,168,-21,'#b7cddf'],[250,167,15,'#eda9af'],[173,126,-20,'#b6a0d5'],[227,123,21,'#aacaac'],[209,83,-13,'#edb485']].map(([x,y,r,c],i)=>`<g class="capsule capsule-${i}" style="--ball-delay:${i*40}ms" transform="translate(${x} ${y}) rotate(${r})"><circle r="27" fill="#f8f4e9" stroke="#51445e" stroke-width="2.3"/><path d="M-27 0a27 27 0 0 1 54 0z" fill="${c}" stroke="#51445e" stroke-width="2.3"/><path d="M-15-13q5-7 13-7" stroke="#fff" opacity=".65" stroke-width="4" stroke-linecap="round"/><path d="M-9 11h.1m18 0h.1" stroke="#51445e" stroke-width="3.5" stroke-linecap="round"/><path d="M-3 16q3 3 6 0" stroke="#51445e" stroke-width="1.5" stroke-linecap="round"/></g>`).join('')}
  </g>
  <path d="M110 117c7-25 23-42 45-50" stroke="#fff" opacity=".8" stroke-width="10" stroke-linecap="round"/><path d="M107 137v14" stroke="#fff" opacity=".8" stroke-width="8" stroke-linecap="round"/>
  <path d="M91 219q109 24 218 0v24q-109 19-218 0z" fill="#d1b4eb" stroke="#332a44" stroke-width="3"/>
  <rect x="133" y="19" width="134" height="43" rx="11" fill="#f8f2dc" stroke="#332a44" stroke-width="3"/>
  <path d="m146 41 3-7 3 7-6-4h6z" fill="#8c66b4"/>
  <text x="201" y="46" text-anchor="middle" fill="#3e324d" font-size="17" font-family="Arial, sans-serif" font-weight="900" letter-spacing="2">HAPPY CLUB</text>
  <path d="m252 38 3-7 3 7-6-4h6z" fill="#8c66b4"/>
  <rect x="104" y="267" width="192" height="68" rx="11" fill="#f7f0df" stroke="#332a44" stroke-width="2.5"/>
  <rect x="119" y="283" width="40" height="10" rx="5" fill="#43374f"/><text x="139" y="315" text-anchor="middle" fill="#6f6177" font-family="Arial,sans-serif" font-size="10" font-weight="700">GOOD LUCK</text>
  <g class="machine-handle"><circle cx="240" cy="302" r="27" fill="#d7bde9" stroke="#332a44" stroke-width="2.5"/><circle cx="240" cy="302" r="19" fill="#c6a7df" stroke="#a080be" stroke-width="1.5"/><rect x="215" y="296" width="50" height="12" rx="6" fill="#f9f4e5" stroke="#332a44" stroke-width="2.5"/><path d="M222 299h31" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g>
  <path d="M149 361c0-12 101-12 101 0v25H149z" fill="#6b4e86" stroke="#332a44" stroke-width="2.5"/><path d="M156 363c0-6 87-6 87 0" stroke="#483451" stroke-width="5"/>
  <g class="exit-capsule" opacity="0"><circle cx="200" cy="375" r="18" fill="#fff3d8" stroke="#3b3048" stroke-width="2"/><path d="M182 375a18 18 0 0 1 36 0z" fill="#ebafbf" stroke="#3b3048" stroke-width="2"/></g>
  <rect x="277" y="353" width="25" height="36" rx="5" fill="#c6a6e2" stroke="#82649d" stroke-width="1.5"/><path d="M283 360h13m-13 6h13m-13 6h13m-13 6h13" stroke="#82649d" stroke-width="2" stroke-linecap="round"/>
  </svg>`;
}
