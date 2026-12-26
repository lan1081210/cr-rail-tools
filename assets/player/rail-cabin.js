/* Interior passenger displays. All channels and transitions use the same
   millisecond clock as the live preview and the video encoder. */
(() => {
  'use strict';
  let sequence = 0;
  const string = value => String(value ?? '').replace(/[\r\n]+/g, ' ');
  const colors = {blue:'#029aff', green:'#32ce6a', red:'#ef463c'};
  const family = 'Arial, Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif';

  function cycle(type, config) {
    const pages = [];
    const mode = config.cabinMode || 'speed';
    const speedMs = Math.round(1000 * Number(config.speedSeconds ?? 10));
    if (type === 'afz') {
      pages.push({field:'train', ms:speedMs / 2}, {field:'temperature', ms:speedMs / 2});
    } else {
      if (type === 'bfz' && mode !== 'message') pages.push({field:'speed', ms:speedMs});
      if (type === 'orange' || mode === 'message') {
        for (const field of config.firstLanguage === 'en' ? ['en','zh'] : ['zh','en']) {
          const ms = Math.round(1000 * Number(config[field + 'Seconds']));
          if (ms > 0) pages.push({field, ms});
        }
      }
    }
    const duration = pages.reduce((sum, page) => sum + page.ms, 0);
    if (duration > 0) return {pages, duration};
    const ms = Number(config.duration) * 1000 || 10000;
    return {pages:[{field:'zh', ms}], duration:ms};
  }

  function timeLabel(base, ms) {
    const [h, m] = base.split(':').map(Number);
    const now = (h * 60 + m + Math.floor(ms / 60000)) % 1440;
    return String(Math.floor(now / 60)).padStart(2,'0') + ':' + String(now % 60).padStart(2,'0');
  }

  function targetSpeed(config) {
    return string(config.endSpeed).trim() === '' ? Number(config.speed ?? 0) : Number(config.endSpeed);
  }

  function speedAt(config, fraction) {
    const from = Number(config.speed ?? 0);
    const to = targetSpeed(config);
    // Hold the endpoints so both can be read, including the final frame.
    const progress = Math.max(0, Math.min(1, (fraction - .08) / .8));
    return String(Math.round(from + (to - from) * progress));
  }

  function statusPanel(id) {
    return `<g id="${id}-status">
      <g id="${id}-restroom">
        <path d="M48 2V86" stroke="#5682a0" stroke-width="2"/>
        <circle cx="18" cy="8" r="7"/><circle cx="83" cy="8" r="7"/>
        <path d="M0 24Q0 17 8 17H28Q36 17 36 24V49A3 3 0 0 1 30 49V27H28V81A4.6 4.6 0 0 1 19 81V52H17V81A4.6 4.6 0 0 1 8 81V27H6V49A3 3 0 0 1 0 49Z"/>
        <path d="M64 50Q60 49 62 45L70 22Q71 17 75 17H91Q95 17 96 22L104 45Q106 49 102 50Q100 51 98 47L91 27H90L101 57H92V81A4 4 0 0 1 84 81V57H82V81A4 4 0 0 1 74 81V57H65L76 27H75L68 47Q67 51 64 50Z"/>
      </g>
      <g id="${id}-no-smoking" fill="none">
        <circle r="42" fill="#071117" stroke="#e6372d" stroke-width="8"/>
        <path stroke="#c3dfdf" stroke-width="5" d="M-28 6H15 M-28 12H15 M19 4V14 M24 4V14"/>
        <path stroke="#b7d5db" stroke-width="3" d="M19 0C20-10 0-13 11-24 M24 0C26-13 6-16 20-26"/>
        <path stroke="#e6372d" stroke-width="8" d="M-30-30L30 30"/>
      </g>
    </g>`;
  }

  function setStatus(part, color, x, y, scale, reverse = false) {
    const hasWC = color !== 'off';
    part('status').setAttribute('transform', `translate(${x} ${y}) scale(${scale})`);
    const wc = part('restroom');
    wc.setAttribute('display', hasWC ? 'inline' : 'none');
    wc.setAttribute('transform', 'translate(-111 -43)');
    wc.setAttribute('fill', colors[color] || colors.blue);
    part('no-smoking').setAttribute('transform',
      'translate(' + (hasWC ? 64 : 0) + ' 0)' + (reverse ? ' scale(-1 1)' : ''));
  }

  // Both displays use upright digits. Keep the wider BFZ proportions without
  // reproducing the camera perspective of the reference footage.
  const numerals = [
    'M44 0C76 0 87 19 87 50S76 100 44 100S1 81 1 50S12 0 44 0ZM44 20C34 20 31 29 31 50S34 80 44 80S57 71 57 50S54 20 44 20Z',
    'M0 22Q21 16 31 1H54V99H24V37Q13 43 0 46Z',
    'M2 33Q4 0 44 0C69 0 83 10 83 29Q83 49 58 63L38 76H85V99H0Q1 80 21 64L45 45Q56 37 56 30C56 16 32 13 31 35Z',
    'M4 27Q10 0 43 0Q79 0 79 25Q79 40 66 45Q85 49 85 68Q85 100 43 100Q6 100 0 69L29 66Q31 80 43 80Q56 80 56 67Q56 53 32 57V39Q53 42 53 29Q53 19 43 19Q33 19 31 31Z',
    'M49 1H77V59H89V80H77V99H49V80H0V57ZM49 31L25 59H49Z',
    'M15 1H80V23H36L33 36Q53 27 71 37Q87 46 87 65Q87 100 43 100Q8 100 0 73L29 69Q33 80 44 80Q58 80 58 65Q58 51 44 51Q34 51 29 59L5 55Z',
    'M84 25L56 28Q54 19 45 19Q31 19 30 44Q36 35 56 35Q87 35 87 65Q87 100 46 100Q1 100 1 51Q1 0 46 0Q78 0 84 25ZM44 53Q30 53 30 67Q30 81 44 81Q58 81 58 67Q58 53 44 53Z',
    'M1 1H85V20Q50 51 45 99H14Q20 58 52 25H1Z',
    'M18 46Q5 40 5 25Q5 0 44 0Q82 0 82 25Q82 40 69 46Q87 51 87 70Q87 100 44 100Q1 100 1 70Q1 51 18 46ZM44 18Q32 18 32 29Q32 39 44 39Q55 39 55 29Q55 18 44 18ZM44 56Q30 56 30 69Q30 81 44 81Q58 81 58 69Q58 56 44 56Z',
    'M4 75L32 72Q34 81 43 81Q57 81 58 56Q52 65 32 65Q1 65 1 35Q1 0 42 0Q87 0 87 49Q87 100 42 100Q10 100 4 75ZM44 47Q58 47 58 33Q58 19 44 19Q30 19 30 33Q30 47 44 47Z'
  ];

  const afzCoach = [...numerals];
  afzCoach[0] = 'M44 0C75 0 85 19 85 50S75 100 44 100S3 81 3 50S13 0 44 0ZM44 17C31 17 29 28 29 50S31 83 44 83S59 72 59 50S57 17 44 17Z';
  afzCoach[3] = 'M3 26Q9 0 42 0C64 0 79 10 79 25Q79 39 64 45Q84 50 84 68C84 87 68 100 42 100Q8 100 0 71L26 68Q29 82 42 82Q57 82 57 68Q57 53 32 56L34 39Q53 40 53 29Q53 18 42 18Q31 18 29 30Z';

  function coachNumber(layer, value, afz = false) {
    const chars = Array.from(value).filter(ch => /\d/.test(ch));
    const paths = afz ? afzCoach : numerals;
    const advance = ch => (ch === '1' ? 58 : 91) + (afz ? 5 : 0);
    const span = chars.reduce((w, ch) => w + advance(ch), 0);
    let x = -span / 2;
    layer.innerHTML = chars.map(ch => {
      const left = x;
      x += advance(ch);
      return `<path transform="translate(${left} 0)" d="${paths[ch]}"/>`;
    }).join('');
    layer.setAttribute('transform', afz
      ? 'translate(105 49) scale(' + Math.min(.81,162/span) + ' 1.02)'
      : 'translate(132 40) scale(' + Math.min(1.42,222/span) + ' 1.32)');
    layer.setAttribute('aria-label',value);
  }

  // Upright filled outlines preserve the flat cuts and the different weights
  // of the two readouts even when the host has different system fonts.
  // BFZ has a 64 x 100 cell and a broad, heavy waist on the 3.
  const speedDigits = [
    'M32 0C56 0 65 17 65 50S56 100 32 100S-1 83-1 50S8 0 32 0ZM32 17C21 17 19 29 19 50S21 83 32 83S45 71 45 50S43 17 32 17Z',
    'M3 25L32 2H51V99H30V26L14 39Z',
    'M2 13Q15 0 34 0C52 0 63 10 63 27C63 41 56 50 40 65L23 81H65V99H0V83L26 57C39 44 43 38 43 30C43 22 38 18 30 18Q20 18 12 27Z',
    'M1 11Q13 0 33 0C51 0 62 10 62 25Q62 41 48 47C59 50 65 58 65 70C65 90 50 100 28 100Q12 100 1 94V76Q14 83 27 83C39 83 45 79 45 69C45 59 37 56 23 56H13V40H24C37 40 42 36 42 28Q42 17 29 17Q18 17 10 24Z',
    'M37 1H56V60H66V77H56V99H37V77H0V62ZM37 28L17 60H37Z',
    'M9 2H61V20H25L23 38Q28 36 35 36C54 36 65 47 65 66C65 88 51 100 27 100Q12 100 1 94V76Q13 83 26 83C39 83 45 78 45 67Q45 52 28 52Q20 52 14 55L5 50Z',
    'M59 2V19Q54 17 45 17C28 17 20 26 19 43Q26 34 39 34C56 34 65 46 65 65C65 87 53 100 33 100C11 100-1 84-1 55C-1 19 14 0 44 0Q52 0 59 2ZM33 50Q19 50 19 66C19 76 25 84 33 84Q46 84 46 66Q46 50 33 50Z',
    'M0 2H65V16L30 99H8L44 20H0Z',
    'M15 47Q2 40 2 25C2 10 14 0 32 0S62 10 62 25Q62 40 48 47Q65 55 65 71C65 89 52 100 32 100S-1 89-1 71Q-1 56 15 47ZM32 16Q21 16 21 26Q21 35 33 40Q43 35 43 26Q43 16 32 16ZM31 55Q18 62 18 71Q18 84 32 84Q46 84 46 71Q46 62 31 55Z',
    'M5 98V81Q10 83 19 83C36 83 44 74 45 57Q38 66 25 66C8 66-1 54-1 35C-1 13 11 0 31 0C53 0 65 16 65 45C65 81 50 100 20 100Q12 100 5 98ZM31 50Q45 50 45 34C45 24 39 16 31 16Q18 16 18 34Q18 50 31 50Z'
  ];
  // AFZ has narrower, lighter figures, a curved flag on 1 and an open
  // left edge on both bowls of 3. Its 4 extends beyond the usual cell.
  const ringDigits = [
    'M27 0C48 0 55 18 55 50S48 100 27 100S-1 82-1 50S6 0 27 0ZM27 11C15 11 11 24 11 50S15 89 27 89S43 76 43 50S39 11 27 11Z',
    'M10 17Q24 12 34 1H42V99H30V19Q21 25 10 28Z',
    'M2 10Q13 0 27 0C44 0 54 11 54 27C54 44 42 53 30 62C19 70 12 77 12 88H55V99H0V91C0 73 9 64 24 53C36 44 42 38 42 28C42 17 36 11 26 11Q13 11 2 22Z',
    'M2 6Q11 0 25 0C41 0 52 10 52 25Q52 41 39 47Q55 52 55 71C55 89 42 100 24 100Q11 100 1 94V81Q13 89 24 89C36 89 43 82 43 71C43 59 35 53 20 53H8V42H20C33 42 40 36 40 26C40 16 34 11 24 11Q13 11 2 18Z',
    'M34 1H45V65H56V76H45V99H33V76H-3V65Q18 34 34 1ZM33 23Q22 46 10 65H33Z',
    'M4 1H50V12H15V40Q19 39 25 39C45 39 55 50 55 69C55 88 42 100 24 100Q11 100 1 94V81Q12 89 24 89C36 89 43 81 43 69C43 56 35 50 22 50H4Z',
    'M49 2V14Q43 11 37 11C19 11 12 26 11 47Q18 37 31 37C46 37 55 49 55 67C55 87 44 100 28 100C9 100-1 84-1 55C-1 19 12 0 36 0Q44 0 49 2ZM28 48C18 48 11 57 11 67C11 79 18 89 28 89S43 81 43 68S38 48 28 48Z',
    'M0 1H55V10Q28 56 20 99H7Q17 52 41 12H0Z',
    'M13 46Q1 39 1 25C1 10 12 0 27 0S53 10 53 25Q53 39 41 46Q56 53 56 71C56 88 44 100 27 100S-2 88-2 71Q-2 53 13 46ZM27 11C18 11 13 17 13 26S19 41 27 41S41 35 41 26S36 11 27 11ZM27 52C17 52 10 60 10 71S17 89 27 89S44 82 44 71S37 52 27 52Z',
    'M5 98V86Q11 89 17 89C35 89 42 74 43 53Q36 63 23 63C8 63-1 51-1 33C-1 13 10 0 26 0C45 0 55 16 55 45C55 81 42 100 18 100Q10 100 5 98ZM26 52C36 52 43 43 43 33C43 21 36 11 26 11S11 19 11 32S16 52 26 52Z'
  ];
  function speedLabel(layer, speed, afz) {
    if (layer.getAttribute('aria-label') === speed) return;
    const paths = afz ? ringDigits : speedDigits;
    // Fixed advances keep adjacent digits stationary as the speed changes.
    const advance = afz ? 63 : 71;
    const start = -(advance * (speed.length - 1) + (afz ? 54 : 64)) / 2;
    layer.innerHTML = Array.from(speed, (ch,i) =>
      '<path transform="translate(' + (start + i * advance) + ' 0)" d="' + paths[Number(ch)] + '"/>').join('');
    layer.setAttribute('aria-label',speed);
  }

  function lcd(id, type) {
    const bfz = type === 'bfz';
    const markup = bfz ? `
      <linearGradient id="${id}-arch-ends">
        <stop stop-color="#050c12"/>
        <stop offset=".15" stop-color="currentColor"/>
        <stop offset=".85" stop-color="currentColor"/>
        <stop offset="1" stop-color="#050c12"/>
      </linearGradient>
      <linearGradient id="${id}-rule">
        <stop stop-color="#0089ff" stop-opacity="0"/><stop offset=".5" stop-color="#00a6ff"/>
        <stop offset="1" stop-color="#0089ff" stop-opacity="0"/>
      </linearGradient>
      <clipPath id="${id}-window"><rect x="305" y="0" width="830" height="110"/></clipPath>` : `
      <clipPath id="${id}-visible">
        <path d="M510 45L696 105L882 45V190H510Z"/>
      </clipPath>`;
    return `
      <defs>${markup}</defs>
      <rect width="1400" height="200" fill="#050c12"/>
      <g font-family="${family}" font-style="normal" fill="${bfz ? '#009cff' : '#05a8ef'}">
        ${bfz ? bfzPanel(id) : afzPanel(id)}
        ${statusPanel(id)}
      </g>`;
  }

  // Five levels for the centre and four symmetric pairs. Only the two
  // end blocks fade outwards, within their own contours. Hold the peak twice.
  function archBlue(percent) {
    const value = percent / 100;
    return `rgb(${Math.round(5 - 5*value)},${Math.round(12 + 144*value)},${Math.round(18 + 237*value)})`;
  }
  const archFrames = [
    [42, 35, 25, 18, 14],
    [75, 65, 43, 26, 18],
    [90, 82, 60, 36, 24],
    [97, 93, 76, 49, 34],
    [100,97, 87, 66, 48]
  ].map(row => row.map(archBlue));
  // Pulse the fixed reading with the arch, but keep it legible at the low step.
  const speedFills = [84,89,94,97,100].map(archBlue);

  function animateArch(part, ms, fixed) {
    const index = Math.min(4, Math.floor(ms / 300) % 6);
    const arch = part('arch'), digits = part('speed');
    const fill = fixed ? speedFills[index] : '#009cff';
    if (digits.getAttribute('fill') !== fill) digits.setAttribute('fill',fill);
    if (arch.getAttribute('data-level') === String(index)) return;
    arch.setAttribute('data-level',index);
    const frame = archFrames[index];
    for (let i=0; i<4; i++) arch.children[i].setAttribute('fill',frame[i]);
    part('arch-ends').setAttribute('color',frame[4]);
  }

  function bfzPanel(id) {
    return `
      <g id="${id}-readout" text-anchor="middle">
        <text id="${id}-clock" x="1268" y="65" font-size="64"/>
        <text id="${id}-message-carriage" x="132" y="171" font-size="190"/>
      </g>
      <g id="${id}-speed-panel" font-weight="700" text-anchor="middle">
        <g id="${id}-carriage" fill-rule="evenodd"/>
        <g id="${id}-arch" transform="translate(700 0)" stroke="#050c12" stroke-width="4" stroke-linejoin="round">
          <path d="M-81 5H81L72 29Q0 25 -72 29Z"/>
          <path d="M81 5H172L150 35Q111 31 72 29Z M-81 5H-172L-150 35Q-111 31 -72 29Z"/>
          <path d="M172 5H258L216 43Q183 38 150 35Z M-172 5H-258L-216 43Q-183 38 -150 35Z"/>
          <path d="M258 5H344L276 54Q246 48 216 43Z M-258 5H-344L-276 54Q-246 48 -216 43Z"/>
          <path fill="url(#${id}-arch-ends)" d="M344 5H404V84Q339 66 276 54Z M-344 5H-404V84Q-339 66 -276 54Z"/>
        </g>
        <text id="${id}-train" x="386" y="151" font-family="Verdana, DejaVu Sans, ${family}" font-size="56"/>
        <g id="${id}-speed" transform="translate(700 60) scale(1 .95)" fill-rule="evenodd"/>
        <path aria-label="km/h" transform="translate(857 97)" d="M0 0H10V30L21 15H33L19 32L34 54H22L13 39L10 42V54H0Z
          M37 15H46V19Q50 14 57 14Q64 14 67 20Q71 14 79 14Q92 14 92 29V54H82V30Q82 23 76 23Q69 23 69 32V54H59V30Q59 23 53 23Q47 23 47 32V54H37Z
          M95 54L114 0H123L104 54Z M127 0H137V19Q141 14 147 14Q160 14 160 29V54H150V31Q150 23 144 23Q137 23 137 33V54H127Z"/>
        <path d="M301 188H1099" fill="none" stroke="#0085db" stroke-width="6"/>
      </g>
      <g id="${id}-message-panel" font-weight="bold">
        <g clip-path="url(#${id}-window)">
          <text id="${id}-message" y="85" font-size="65" style="white-space:pre"/>
        </g>
        <path d="M287 116 Q704 107 1140 116 Q704 125 287 116" fill="url(#${id}-rule)"/>
        <text id="${id}-inside" x="538" y="178" font-size="48" text-anchor="middle"/>
        <text id="${id}-outside" x="924" y="178" font-size="48" text-anchor="middle"/>
      </g>`;
  }

  // AFZ's side readouts have a horizontal flag on 1 and a spur on G.
  // Use tabular figures so the clock never shifts when a minute changes.
  const sideFace = {
    G:'M86 32C82 15 68 7 49 7C25 7 9 24 9 50S25 93 49 93Q73 93 86 72M48 53H86V96',
    0:'M37 7C19 7 11 22 11 50S19 93 37 93S63 78 63 50S55 7 37 7Z',
    1:'M14 28Q37 28 41 9H43V98',
    2:'M11 35Q12 7 37 7Q62 7 62 30C62 56 12 60 11 92H65',
    3:'M12 31Q14 7 37 7Q60 7 60 28Q60 48 35 48H29M36 48Q64 48 64 70Q64 93 36 93Q12 93 9 67',
    4:'M51 98V8H49L8 68H67',
    5:'M60 9H19L14 47Q22 38 37 38C53 38 64 49 64 65S53 93 37 93Q16 93 10 73',
    6:'M61 27Q56 7 38 7Q11 7 11 56Q11 93 38 93C54 93 64 82 64 66S54 40 38 40Q19 40 11 60',
    7:'M9 9H64V11Q28 52 23 98',
    8:'M37 7C22 7 13 15 13 27S22 47 37 47S61 39 61 27S52 7 37 7ZM37 47C20 47 10 56 10 70S20 93 37 93S64 84 64 70S54 47 37 47Z',
    9:'M13 73Q18 93 36 93Q63 93 63 44Q63 7 36 7C20 7 10 18 10 34S20 60 36 60Q55 60 63 40',
    ':':'M7 36H21M7 90H21'
  };

  function dialLabel(group, value, maxWidth, temperature) {
    if (group.getAttribute('aria-label') === value) return;
    group.setAttribute('aria-label',value);
    if (!/^(?:G?\d+|\d\d:\d\d)$/.test(value)) {
      // Keep temperature labels and arbitrary user-supplied train names as text.
      group.innerHTML = temperature
        ? '<text y="122" font-size="61" text-anchor="middle" stroke-width="1.4"/>'
        : '<text y="129" font-size="86" text-anchor="middle" stroke-width="1.4"/>';
      put(group.firstElementChild,value,maxWidth);
      return;
    }
    let width = 0;
    const glyphs = Array.from(value, ch => {
      const x = width;
      width += ch === 'G' ? 97 : ch === ':' ? 28 : 74;
      return `<path transform="translate(${x} 0)" d="${sideFace[ch]}"/>`;
    }).join('');
    group.innerHTML = `<g transform="translate(0 66) scale(${Math.min(.64,maxWidth/width)} .64) translate(${-width/2} 0)"
      fill="none" stroke-width="13">${glyphs}</g>`;
  }

  // Project a rotating dial onto a fixed ellipse. The front runs right to
  // left below the units, independently of the two information pages.
  function afzPanel(id) {
    const arc = (r, ...angles) => angles.map(a => (r*Math.PI*a/180).toFixed(3)).join(' ');
    return `
      <g id="${id}-carriage" fill-rule="evenodd"/>
      <g stroke="#05a8ef" stroke-linejoin="round">
        <g id="${id}-left" transform="translate(373 0)"/>
        <g id="${id}-right" transform="translate(1010 0)"/>
      </g>
      <g clip-path="url(#${id}-visible)">
        <g transform="translate(696 105) scale(1 .416)" fill="none">
          <circle r="133" stroke="#003960" stroke-width="20"/>
          <circle r="133" stroke="#007ec2" stroke-width="18" stroke-dasharray="${arc(133,6.85,.65)}"/>
          <circle r="116" stroke="#0096df" stroke-width="2.6"/>
          <g id="${id}-rim" stroke="#00a9ff">
            <circle r="168" stroke-width="3.8" stroke-dasharray="${arc(168,84,9,43,32,95,20,65,12)}"/>
          </g>
          <g id="${id}-tick" stroke-width="18">
            <circle r="133" stroke="#51dcd4" stroke-dasharray="${arc(133,6.85,353.15)}"/>
          </g>
        </g>
      </g>
      <g id="${id}-speed" transform="translate(696 14) scale(.84)" fill-rule="evenodd"/>
      <path aria-label="km/h" transform="translate(652 101)" d="M0 0H4V19L13 10H19L9 20L19 32H13L4 21V32H0Z
        M21 10H25V13Q28 9 32 9Q36 9 38 13Q41 9 45 9Q52 9 52 17V32H48V18Q48 13 44 13Q39 13 39 19V32H35V18Q35 13 31 13Q25 13 25 20V32H21Z
        M53 34L64 0H68L57 34Z M70 0H74V13Q77 9 81 9Q88 9 88 18V32H84V19Q84 13 80 13Q74 13 74 20V32H70Z"/>`;
  }

  function animateDial(part,ms) {
    // Compensate for the two apparent 2x passes in the recording. One
    // rim turn and two highlight laps per 10 s, independent of page length.
    const phase = (ms % 10000) / 10000;
    part('rim').setAttribute('transform','rotate(' + (phase * 360).toFixed(2) + ')');
    const index = Math.floor(phase * 96) % 48;
    part('tick').setAttribute('transform','rotate(' + (index * 7.5 - 37.5) + ')');
  }

  // The orange panel has full-width Chinese cells and fixed half-width
  // Latin cells. Put the two stops low on the left of the Chinese colon.
  const coachFace = {height:32, get(character) {
    if (character === '：') {
      const rows = new Uint32Array(32);
      for (const top of [15,23]) rows.fill(0x1e000000, top, top + 5);
      return {width:32, rows};
    }
    if (character === '。') {
      const rows = new Uint32Array(32);
      rows.set([0x0f00,0x1980,0x30c0,0x30c0,0x30c0,0x30c0,0x1980,0x0f00], 22);
      return {width:16, rows};
    }
    const glyph = window.RailSong?.get(character);
    if (!glyph || character.charCodeAt(0) > 127 || /[0-9]/.test(character)) return glyph;
    // Give km/h the speed digits' baseline. Keep the descenders of g, p
    // and similar letters inside the cell when fitting English messages.
    const lower = /[a-z]/.test(character);
    const slash = character === '/';
    const rows = glyph.rows.map((bits,y) => {
      if (lower) bits = glyph.rows[Math.round(y <= 26 ? y * 24 / 26 : 24 + (y - 26) * 7 / 5)];
      if (slash) bits = glyph.rows[Math.round((y - 1) * 31 / 28)];
      if (glyph.width <= 16 && !slash) return bits << ((16 - glyph.width) >> 1);
      let row = 0;
      for (let x = 0; x < 16; x++) {
        const column = Math.floor((x + .5) * glyph.width / 16);
        row = (row << 1) | ((bits >>> (glyph.width - 1 - column)) & 1);
      }
      return row;
    });
    return {width:16, rows};
  }};

  // LED columns between the fixed coach number and the no-smoking sign.
  const tickerLeft = 90, tickerRight = 350;
  function orangePanel(id) {
    return `
      <defs>
        <pattern id="${id}-off" patternUnits="userSpaceOnUse" width="1" height="1">
          <circle cx=".5" cy=".5" r=".38" fill="#19110e"/>
        </pattern>
        <pattern id="${id}-lamp" patternUnits="userSpaceOnUse" width="1" height="1">
          <circle cx=".5" cy=".5" r=".48" fill="#ff845c"/>
        </pattern>
        <clipPath id="${id}-window"><rect x="${tickerLeft}" width="${tickerRight-tickerLeft}" height="44"/></clipPath>
      </defs>
      <rect width="1200" height="120" fill="#0a0908"/>
      <g transform="scale(${1200/432} ${120/44})">
        <rect width="432" height="44" fill="url(#${id}-off)"/>
        <g fill="url(#${id}-lamp)">
          <g id="${id}-carriage"><g/></g>
          <g clip-path="url(#${id}-window)">
            <g id="${id}-message"><g/></g>
          </g>
        </g>
      </g>
      <g id="${id}-no-smoking" aria-label="禁止吸烟" transform="translate(1122 60) scale(.65)"
         fill="none" stroke="#ff845c">
        <circle r="54" stroke-width="5.5" fill="#0a0908"/>
        <g fill="#f5faff" stroke="none">
          <path fill-rule="evenodd" d="M-15 21L16 -27C22 -39 43 -30 36 -16L10 33
            C2 50 -23 39 -15 21ZM-1 13L10 18L29 -19C33 -26 25 -30 22 -24Z"/>
          <path d="M-47 -10C-45 -29 -20 -40 -6 -29C6 -20 2 -6 -9 0
            L-22 8Q-16 14 -15 23L-27 10C-34 1 -21 -2 -13 -7
            C-3 -12 -5 -22 -11 -26Q-21 -34 -33 -25
            Q-15 -26 -14 -17C-12 -8 -32 -5 -28 4Q-27 11 -22 24
            C-39 7 -38 0 -25 -9C-13 -17 -24 -25 -47 -10Z"/>
        </g>
        <path d="M-42 -34L42 34" stroke-width="7"/>
      </g>`;
  }

  // Flutter configures a platform view before inserting it into the DOM.
  // Detached SVG text has no layout yet, even for a long announcement.
  let measureContext;
  function textWidth(node) {
    if (!node.textContent) return 0;
    const measured = node.isConnected ? node.getComputedTextLength() : 0;
    if (measured > 0) return measured;
    measureContext ??= document.createElement('canvas').getContext('2d');
    const attr = key => node.closest('[' + key + ']')?.getAttribute(key);
    measureContext.font = (attr('font-weight') || 'normal') + ' ' +
      attr('font-size') + 'px ' + (attr('font-family') || family);
    const spacing = Number(node.getAttribute('letter-spacing')) || 0;
    return measureContext.measureText(node.textContent).width + spacing * Array.from(node.textContent).length;
  }

  function put(node, value, width) {
    if (node.textContent === value) return;
    node.textContent = value;
    node.removeAttribute('textLength');
    if (textWidth(node) > width) {
      node.setAttribute('textLength',width);
      node.setAttribute('lengthAdjust','spacingAndGlyphs');
    }
  }

  function sharedMessage(config, field, speed) {
    return string(config[field]).replaceAll('{train}', () => string(config.train)).replaceAll('{speed}', speed);
  }

  function setTemperature(part, config, english) {
    const inner = (english ? 'IN TEMP ' : '内温 ') + config.insideTemp + '°C';
    const outer = (english ? 'EX TEMP ' : '外温 ') + config.outsideTemp + '°C';
    put(part('inside'), inner, 360);
    put(part('outside'), outer, 360);
  }

  function mount(type, width, height, host, initialConfig) {
    const id = 'rail-cabin-' + ++sequence;
    const orange = type === 'orange';
    host.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"
      preserveAspectRatio="xMidYMid meet" role="img" style="display:block;width:100%;height:100%;overflow:hidden">
        ${orange ? orangePanel(id) : lcd(id,type)}
      </svg>`;
    const root = host.firstElementChild;
    const cache = new Map();
    function part(name) {
      if (!cache.has(name)) cache.set(name, root.querySelector('#' + id + '-' + name));
      return cache.get(name);
    }
    function ledLine(name) {
      return RailTemplates.matrixLine(part(name).firstElementChild, root.querySelector('defs'),
          id + '-' + name, {scaleX:1, letterSpacing:0}, coachFace.height, coachFace);
    }
    const writeCar = orange && ledLine('carriage');
    const writeMessage = orange && ledLine('message');
    let schedule, previousField, previousValue, messageWidth, state;

    function configure(config) {
      schedule = cycle(type, config);
      previousField = previousValue = null;
      const car = string(config.carriage);
      if (orange) {
        const w = writeCar(car).width;
        const scale = Math.min(1, 64 / w);
        part('carriage').setAttribute('transform', `translate(${Math.round(36 - w * scale / 2)} 22) scale(${scale} 1)`);
        part('carriage').setAttribute('aria-label',car);
      } else if (type === 'bfz') {
        const message = config.cabinMode === 'message';
        setStatus(part,config.restroom || 'blue',1268,132,1,message);
        part('readout').setAttribute('font-weight', message ? '700' : '400');
        put(part('message-carriage'), message ? car : '', 222);
        part('speed-panel').style.display = message ? 'none' : '';
        part('message-panel').style.display = message ? '' : 'none';
        if (!message) {
          coachNumber(part('carriage'),car);
          put(part('train'), string(config.train), 246);
        }
      } else {
        coachNumber(part('carriage'),car.padStart(2,'0'),true);
        setStatus(part,config.restroom || 'green',1268,100,1.03,true);
      }
    }

    function scroll(config, field, progress, speed, duration, changed) {
      const message = sharedMessage(config, field, speed);
      const line = part('message');
      if (changed || message !== previousValue) {
        previousValue = message;
        line.setAttribute('aria-label', message);
        if (orange) {
          // Reserve the same columns when acceleration crosses 9 or 99.
          const digits = Math.max(string(config.speed).length, string(config.endSpeed).length);
          messageWidth = writeMessage(sharedMessage(config, field, speed.padStart(digits))).width;
        } else {
          const english = field === 'en';
          line.setAttribute('font-size',english ? 69 : 62);
          line.setAttribute('letter-spacing',english ? 0 : 4);
          line.setAttribute('font-weight',english ? '700' : '400');
          line.setAttribute('stroke','#009cff');
          line.setAttribute('stroke-width',english ? '.65' : '1');
          line.textContent = message;
          messageWidth = textWidth(line);
        }
      }
      let x;
      if (orange) {
        // Allow one frame at 25 fps for the tail to clear before the next language.
        const distance = tickerRight - tickerLeft + messageWidth;
        const travel = Math.min(1, progress * duration / (duration - Math.min(40, duration * .04)));
        x = Math.round(config.galleryPreview
          ? Math.max(tickerLeft, (tickerLeft + tickerRight - messageWidth) / 2)
          : tickerRight - distance * travel);
        line.setAttribute('transform', `translate(${x} 22)`);
      } else {
        // The Chinese clip opens four characters into the message. English
        // enters from the right after the temperature labels switch over.
        const start = field === 'en' ? 830 : 830 - Math.min(258, messageWidth);
        const lead = field === 'en' ? Math.min(.03,130 / duration) : 0;
        const rest = Math.min(.08,520 / duration);
        const travel = Math.min(1,Math.max(0,(progress - lead) / (1 - lead - rest)));
        x = 305 + (config.galleryPreview ? Math.max(0, (830 - messageWidth) / 2)
          : start - (start + messageWidth + 3) * travel);
        line.setAttribute('x', x.toFixed(2));
      }
      return message;
    }

    function draw(ms, config) {
      const elapsed = ms % schedule.duration;
      const speed = speedAt(config, elapsed / schedule.duration);
      const clock = timeLabel(string(config.clock || '00:00'),ms);
      let local = elapsed, page;
      for (const candidate of schedule.pages) {
        page = candidate;
        if (local < page.ms) break;
        local -= page.ms;
      }
      const field = page.field, progress = local / page.ms;
      const changed = field !== previousField;
      previousField = field;
      const scrolling = field === 'zh' || field === 'en';
      if (type === 'bfz') {
        put(part('clock'), clock, 240);
        if (!scrolling) animateArch(part,config.galleryPreview ? 1200 : ms,
          targetSpeed(config) === Number(config.speed ?? 0));
        if (scrolling && changed) setTemperature(part, config, field === 'en');
      }
      if (type === 'afz') {
        const temperature = field === 'temperature';
        dialLabel(part('left'), temperature ? '车内' + config.insideTemp + '°C' : string(config.train), 278, temperature);
        dialLabel(part('right'), temperature ? '车外' + config.outsideTemp + '°C' : clock, 264, temperature);
        animateDial(part,config.galleryPreview ? 0 : ms);
      }
      if (scrolling) {
        const message = scroll(config,field,progress,speed,page.ms,changed);
        root.setAttribute('aria-label',[config.carriage + '车',message].join('，'));
      } else {
        speedLabel(part('speed'),speed,type === 'afz');
        root.setAttribute('aria-label',[config.carriage + '车',config.train,clock,speed + ' km/h'].join('，'));
      }
      state = {field, progress, speed, clock, language:field, scrolling};
    }
    return RailTemplates.timedPlayer(root,initialConfig,draw,configure,() => state);
  }

  function display(type, width, height) {
    return Object.freeze({
      width, height, mount: (host, config) => mount(type,width,height,host,config),
      duration: config => cycle(type,config).duration / 1000
    });
  }
  window.RailCabin = Object.freeze({
    bfz:display('bfz',1400,200),
    afz:display('afz',1400,200),
    orange:display('orange',1200,120)
  });
})();
