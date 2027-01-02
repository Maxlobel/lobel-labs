// Each cover is laid out at 800 × 450. Scale both the illustration and type with the card.
const inks = [
  ['#133b5b','#246392','#73b0cc','#bcdeeb','#ff522e'],
  ['#3a2032','#854352','#e17955','#ffc178','#ffdc84'],
  ['#0e4143','#227776','#74b7ab','#b0e0c7','#ffba40'],
  ['#221e48','#544689','#a88dcb','#f6acaa','#ff6c4d'],
  ['#191d28','#3a4d67','#88a0aa','#e0d5b5','#ff5830']
]
function alpine(p, i) {
  const [ink,mid,haze,sky,red] = p
  let seed=177+i
  function roll(){seed=seed*16807%2147483647;return seed/2147483647}
  const trees=Array.from({length:180},(_,n)=>{
    const x=roll()*820, y=408-Math.pow(x/810,3)*95+roll()*105
    const s=(y-280+roll()*80)/170
    return '<path transform="translate('+x+' '+y+') scale('+s+')" fill="'+(n<70?mid:ink)+'" d="M0 -51L-6 -26L-3 -29L-10 -11L-6 -14L-14 0H14L6 -14L10 -11L3 -29L6 -26Z"/>'
  }).join('')
  const cabin=`<g stroke="#102a3e" stroke-width="5" stroke-linejoin="round">
    <path fill="none" stroke-width="10" d="M-12 -85h24v45L-10 -12V2"/>
    <path fill="#102a3e" d="M-32 -77l58 -17 2 9 -58 17z"/>
    <path fill="${red}" d="M-81 8Q-96 32 -95 98L-82 146Q-12 169 73 146L90 110Q97 43 80 10L29 -3Z"/>
    <path fill="#c63527" stroke="none" d="M35 12L79 14Q94 60 87 110L71 145L31 153Z"/>
    <path fill="#102a3e" d="M-78 8L-69 -2L27 -11L76 0L81 10L31 5Z"/>
    <path fill="#183850" d="M-74 23L27 19L28 103L-82 97Q-85 51 -74 23ZM40 21L73 26Q82 57 78 96L39 103Z"/>
    <path stroke="none" fill="#6995ac" d="M-72 26L-15 23L-81 81Q-81 48 -72 26M0 23H16L-58 95H-72ZM44 25L72 30L43 66Z"/>
    <path fill="none" d="M-30 22L-32 100M61 23V100M32 6V152"/>
    <path stroke="#fff8df" d="M-88 113L32 121L83 112" fill="none"/>
  </g>`
  return `<rect width="800" height="450" fill="${mid}"/>
    <circle cx="599" cy="155" r="116" fill="${i%5===0?'#ffc956':red}"/>
    <path fill="${sky}" d="M365 178l75 -6 58 2 9 -8 58 8 -34 4ZM560 113l66 -4 26 -6 22 2 18 5 108 3ZM0 207l135 -15 143 10 128 -9 92 14 95 -8 101 5 106 -12v258H0Z"/>
    <path fill="${haze}" d="M0 252L66 180L130 216L214 139L282 196L354 158L449 220L534 166L600 201L730 132L800 180V450H0Z"/>
    <path fill="#fff9ea" d="M0 296L101 251L187 274L244 208L311 248L432 175L450 181L504 123L529 153L550 158L637 243L699 198L800 244V450H0Z"/>
    <path fill="${haze}" d="M504 123L530 151L554 158L650 250L590 235L563 207L542 198L522 159L513 179L529 210L498 175L469 219L486 181L459 198ZM451 183L406 240L424 206L380 226L433 176ZM489 235L515 205L574 260L538 246L529 226L503 255L457 270Z"/>
    <path fill="${mid}" d="M0 267L84 292L164 274L326 340Q432 313 460 281L509 266L544 279L615 252L637 259L723 207L800 219V450H0Z"/>
    <path fill="${sky}" d="M320 364Q479 356 520 309L619 294L666 265L742 254L800 232V450H0V297Z"/>
    <path fill="#fffaf0" d="M800 271Q530 303 552 339Q567 354 401 371L377 401L508 378L427 420L500 450H800V363L631 374L726 333L582 342Q593 319 800 271Z"/>
    ${trees}
    <path fill="${ink}" d="M0 284L434 450H0ZM800 337L480 450H800Z"/>
    <g stroke="#102a3e" stroke-width="4"><path d="M267 208L840 9M250 189L840 -16"/></g>
    <g transform="translate(458 208) scale(.32)">${cabin}</g>
    <g transform="translate(660 178) scale(1.13)">${cabin}</g>
    <path fill="${ink}" opacity=".72" d="M0 0L410 0L300 450H0Z"/>`
}

function graphic(p,i) {
  const [ink,mid,haze,sky,accent]=p
  const object=[
    '<circle r="147" fill="'+accent+'"/><path d="M-55 -86L92 0L-55 86Z" fill="'+ink+'"/>',
    '<g fill="'+accent+'" transform="rotate(-12)"><rect x="-130" y="-119" width="264" height="264" rx="22"/><path fill="'+ink+'" d="M-98 97V-15H-53V97ZM-23 97V-58H22V97ZM52 97V-90H97V97Z"/></g>',
    '<circle r="150" fill="'+sky+'"/><circle r="113" fill="'+ink+'"/><circle r="79" fill="'+sky+'"/><circle r="42" fill="'+accent+'"/><path stroke="'+ink+'" stroke-width="17" d="M0 0L171 -171"/>',
    '<path fill="'+accent+'" d="M-42 -171H120L9 -39H135L-98 185L-26 32H-151Z"/>'
  ][i%4]
  return `<rect width="800" height="450" fill="${ink}"/><circle cx="640" cy="220" r="292" fill="${mid}"/>
    <g transform="translate(606 224)" stroke="${haze}" stroke-width="2" fill="none">${[170,180,190,200,210,220,230].map(r=>'<circle r="'+r+'"/>').join('')}${object}</g>`
}

export function cover(idea,escape) {
  const i=idea.art, p=inks[i%5], lines=idea.words
  const type=lines.map((w,n)=>{
    const small=w==='VS'
    const width=small?74:Math.min(406,w.length*86)
    const y=(450-lines.length*112)/2+98+n*112
    if(small) return `<rect x="148" y="${y-75}" width="112" height="83" rx="10" fill="#ff5232"/><text x="167" y="${y-8}" textLength="74" lengthAdjust="spacingAndGlyphs" font-size="80">VS</text>`
    return `<text stroke="${p[0]}" stroke-width="12" paint-order="stroke" x="42" y="${y}" textLength="${width}" lengthAdjust="spacingAndGlyphs" font-size="142">${escape(w.toUpperCase())}</text>`
  }).join('')
  return `<svg class="cover" viewBox="0 0 800 450" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    ${idea.alpine?alpine(p,i):graphic(p,i)}
    <g transform="rotate(-6 220 220)" fill="#fff9e9" font-family="Impact,Arial,sans-serif" font-weight="1000" letter-spacing="-6">${type}</g>
  </svg>`
}
