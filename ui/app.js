// Workwood window. Draws what the service reports and sends back what you do.
// Lucide's icons (lucide.dev, ISC), but for a few drawn for this app.
const P={
  'need':'<path d="M19.4 14.9C20.2 16.4 21 17 21 17H3s3-2 3-9c0-3.3 2.7-6 6-6 .7 0 1.3.1 1.9.3"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/><circle cx="18" cy="8" r="3"/>',
  'panel-open':'<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m14 9 3 3-3 3"/>',
  'folder-open':'<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>',
  bell:'<path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20h4"/>',
  history:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  cold:'<path d="M2 12h20M12 2v20M20 16l-4-4 4-4M4 8l4 4-4 4M16 4l-4 4-4-4M8 20l4-4 4 4"/>',
  planned:'<circle cx="12" cy="12" r="9" stroke-dasharray="3.5 3.57"/><path d="M12 8v8M8 12h8"/>',from:'<path d="m15 10 5 5-5 5"/><path d="M4 4v7a4 4 0 0 0 4 4h12"/>',
  minus:'<path d="M5 12h14"/>',
  next:'<path d="M4 6h16"/><path d="M4 12h9"/><path d="M4 18h9"/><path d="m17 12 4 3-4 3z"/>',
  plus:'<path d="M5 12h14"/><path d="M12 5v14"/>',
  pr:'<circle cx="6" cy="6" r="2.2"/><circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="18" r="2.2"/><path d="M6 8.2v7.6M18 15.8V9a3 3 0 0 0-3-3h-4m2-2-2 2 2 2"/>',
  merge:'<circle cx="6" cy="6" r="2.2"/><circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="12" r="2.2"/><path d="M6 8.2v7.6M6 8c0 3 3 4 9.8 4"/>',
  issue:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>',
  issuex:'<circle cx="12" cy="12" r="8"/><path d="m9 12 2 2 4-4"/>',
  chat:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  term:'<path d="m7 11 2-2-2-2"/><path d="M11 13h4"/><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/>',
  diff:'<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M9 10h6"/><path d="M12 13V7"/><path d="M9 17h6"/>',
  code:'<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
  point:'<path d="m12.6 12.6 1.8 8.1a.5.5 0 0 0 .9.1l1.6-3a1 1 0 0 1 .5-.4l3-1.6a.5.5 0 0 0-.1-.9l-8.1-1.8a.4.4 0 0 0-.5.5Z" transform="translate(-1 -1)"/><path d="M5 3v3M2 5h3M8.5 5H8M4.5 9.5 6 8M9.5 4.5 8 6"/>',
  phone:'<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>',
  tablet:'<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M12 18h.01"/>',
  clip:'<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',   // drawn edge to edge, so shrunk to sit at the size of the composer's other marks
  up:'<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>','arrow-down':'<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
  max:'<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/>',
  zoomout:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11h6"/>',
  min:'<polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" x2="21" y1="10" y2="3"/><line x1="3" x2="10" y1="21" y2="14"/>',
  ext:'<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  x:'<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  alert:'<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
  refresh:'<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
  zap:'<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  flask:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8"/>',box:'<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>',commit:'<circle cx="12" cy="12" r="3.5"/><path d="M3 12h5.5M15.5 12H21"/>',pencil:'<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
  archive:'<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"/>',
  trash:'<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
  dots:'<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  pin:'<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
  kebab:'<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>',
  rewind:'<path d="M11 6.5v11L3.5 12z"/><path d="M20.5 6.5v11L13 12z"/>',
  download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  file:'<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  cog:'<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  cline:'<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="m19 9-5 5-4-4-3 3"/>',
  ctable:'<path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2V9M9 21H5a2 2 0 0 1-2-2V9m0 0h18"/>',
  palette:'<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/>',info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
 'chev-d':'<path d="m6 9 6 6 6-6"/>',
  'chev-u':'<path d="m18 15-6-6-6 6"/>',
  shuffle:'<path d="M3 7h4l10 10h4m-3-3 3 3-3 3M3 17h4l2.500-2.500M14.500 9.500 17 7h4m-3-3 3 3-3 3"/>',
  'arrow-r':'<path d="M5 12h13M13 6l6 6-6 6"/>',compress:'<path d="M8 3v5H3M16 21v-5h5M3 8l6-6M21 16l-6 6"/>',
  'chev-r':'<path d="m9 18 6-6-6-6"/>',
  star:'<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
  lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
  'chev-l':'<path d="m15 18-6-6 6-6"/>',
  play:'<path d="M6 4l14 8-14 8z"/>',
  globe:'<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  server:'<rect width="20" height="8" x="2" y="2" rx="2"/><rect width="20" height="8" x="2" y="14" rx="2"/><path d="M6 6h.01M6 18h.01"/>',
  folder:'<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  'folder-plus':'<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2zM12 11v6M9 14h6"/>',
  user:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="10" r="3"/><path d="M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662"/>',
  mic:'<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>',
  list:'<path d="M3 12h.01"/><path d="M3 18h.01"/><path d="M3 6h.01"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M8 6h13"/>',
  gauge:'<path d="M12 14l4-4"/><path d="M3.3 17a9 9 0 1 1 17.4 0"/>',
  cpu:'<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  pulse:'<path d="M4 12h3l2-6 4 12 2-6h5"/>',
  eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7"/><circle cx="12" cy="12" r="3"/>',
  spk:'<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" stroke-linejoin="round"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  rplay:'<path d="M9 5.4v13.2c0 .8.9 1.3 1.6.8l9.6-6.6c.6-.4.6-1.2 0-1.6L10.6 4.6C9.9 4.1 9 4.6 9 5.4z" fill="currentColor" stroke="none"/>',
  rpause:'<rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" stroke="none"/>',
  rback:'<g fill="currentColor" stroke="none"><rect x="5" y="5.5" width="2.6" height="13" rx="1"/><path d="M19 6.6v10.8c0 .8-.9 1.2-1.5.8l-7.9-5.4a1 1 0 0 1 0-1.6l7.9-5.4c.6-.4 1.5 0 1.5.8z"/></g>',
  rfwd:'<g fill="currentColor" stroke="none"><rect x="16.4" y="5.5" width="2.6" height="13" rx="1"/><path d="M5 6.6v10.8c0 .8.9 1.2 1.5.8l7.9-5.4a1 1 0 0 0 0-1.6L6.5 5.8C5.9 5.4 5 5.8 5 6.6z"/></g>',
  image:'<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  film:'<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/>',
  shield:'<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  layers:'<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
  copy:'<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  stop:'<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" stroke="none"/>',
  stopo:'<rect x="5" y="5" width="14" height="14" rx="2"/>',
  tuck:'<path d="M21 10V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h4"/><rect x="13" y="13" width="8" height="6" rx="1.5" fill="currentColor"/>',
  check:'<path d="M20 6 9 17l-5-5"/>',
  panel:'<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m16 15-3-3 3-3"/>',
  spark:'<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" fill="currentColor"/>',
  tree:'<path d="M9 20H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v5"/><circle cx="13" cy="12" r="2"/><path d="M18 19c-2.8 0-5-2.2-5-5v8"/><circle cx="20" cy="19" r="2"/>',
  slash:'<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/><path d="M4 17v2"/><path d="M5 18H3"/>',
  done:'<circle cx="12" cy="12" r="9"/><path d="m8 12.5 3 3 5-6"/>',
  search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  monitor:'<path d="M10 7.75a.75.75 0 0 1 1.142-.638l3.664 2.249a.75.75 0 0 1 0 1.278l-3.664 2.25a.75.75 0 0 1-1.142-.64z"/><path d="M12 17v4"/><path d="M8 21h8"/><rect x="2" y="3" width="20" height="14" rx="2"/>',
  branch:'<line x1="6" x2="6" y1="3" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
  moon:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  chevL:'<path d="m15 18-6-6 6-6"/>',chevR:'<path d="m9 18 6-6-6-6"/>',
  panes:'<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="M15 3v18"/>',
  undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11"/>',
  sparkles:'<path d="M9.94 15.5A2 2 0 0 0 8.5 14.06l-6.14-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.14a.5.5 0 0 1 .96 0l1.58 6.14A2 2 0 0 0 15.5 9.94l6.14 1.58a.5.5 0 0 1 0 .96L15.5 14.06a2 2 0 0 0-1.44 1.44l-1.58 6.14a.5.5 0 0 1-.96 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/>',
  pad:'<path d="M7 8h10a5 5 0 0 1 4.8 6.4l-.6 2.1a2.6 2.6 0 0 1-4.5 1L15 15.500H9l-1.700 2a2.600 2.600 0 0 1-4.500-1l-.6-2.100A5 5 0 0 1 7 8z"/><path d="M8 10.500v3"/><path d="M6.500 12h3"/><path d="M15.500 11h.01"/><path d="M17.500 13h.01"/>',
  cup:'<path d="M8 21h8M12 17v4M7 4h10v6a5 5 0 0 1-10 0z"/><path d="M7 6H4v1.500A3.500 3.500 0 0 0 7.200 11"/><path d="M17 6h3v1.500a3.500 3.500 0 0 1-3.200 3.500"/>',
  fish:'<path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6Z"/><path d="M18 12v.5"/><path d="M2 7l4.5 5L2 17"/>',
  home:'<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  sliders:'<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>',
  flag:'<path d="M5 21V4M5 4h12l-2.5 4L17 12H5"/>',
  link:'<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>'
};
const svg=(n,c='')=>`<svg viewBox="0 0 24 24" class="${c}">${P[n]||''}</svg>`;
const hydrate=(r=document)=>r.querySelectorAll('[data-i]').forEach(e=>{e.innerHTML=svg(e.dataset.i)});
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TOKEN=document.body.dataset.token,PHONE=document.body.dataset.phone==='1';
// One of the Wall's panes: this page in a frame of the window's, showing one session (or a new one). See PANEUP.
const PANE=!PHONE&&parent!==window&&new URLSearchParams(location.search).get('pane')||null,UP=PANE?parent.WW.up:null;
if(PANE&&parent.workwood)window.workwood={pickFolder:parent.workwood.pickFolder,pathFor:parent.workwood.pathFor};
/* ---------- the window's own buttons (design/round130.html, shell/title-bar.cjs) ----------
   The app's window has no title bar: Minimise, Maximise and Close lie over the end of the top row (on a Mac, over the
   sidebar), and what is empty in that row moves the window. `page-bar` on the page turns that on; a browser has none of it.
   The system draws the buttons in one colour, so it is told when they lie on something dark. */
const BAR=!PHONE&&!PANE&&window.workwood?.bar||null;let barWas=null;
if(BAR){document.documentElement.classList.add('page-bar');if(BAR.on==='darwin')document.documentElement.classList.add('page-mac')}
function barDark(){if(!BAR)return;
  const th=document.documentElement.dataset.theme!=='light',d=!$('lbx').hidden||inWall()&&!!WL.over||(isHome()&&!V.page?nightLook(inWall()?wallKind():lookOf().kind,th):th);
  if(d!==barWas){barWas=d;BAR.dark(d)}}
async function api(path,body){
  const r=await fetch('/api/'+path,{method:body?'POST':'GET',headers:{'x-workwood-token':TOKEN,'content-type':'application/json'},body:body?JSON.stringify(body):undefined});
  const j=await r.json().catch(()=>({}));
  if(r.status===401&&j.unpaired&&PHONE)phGone();
  if(!r.ok)throw new Error(j.error||'Something went wrong.');
  return j;
}

/* ---------- state ---------- */
const A={profiles:[],sessions:[],projects:[],next:null,ready:false,fresh:false,preview:null};           // from the service
const V={sel:null,isNew:false,items:[],run:null,context:null,loading:false,     // what the window shows
  project:null,profile:null,mk:false,find:'',
  used:{model:'',effort:'',mode:''},pick:{},def:{model:'',effort:'',mode:''},   // what the open session last ran on; what you chose instead, per session ('new' for one not started)
  shut:JSON.parse(localStorage.getItem('ww.shut')||'{}'),fold:JSON.parse(localStorage.getItem('ww.fold')||'{}'),fam:new Set(JSON.parse(localStorage.getItem('ww.fam')||'[]')),plan:null,finSel:null,more:JSON.parse(localStorage.getItem('ww.more')||'{}'),hd:new Map(),tkText:new Map(),openTools:new Set(),chAuto:new Set(),codeOpen:new Set(),codeShut:new Set(),outOpen:new Set(),outFull:new Map(),cmdAll:new Set(),subAll:new Set(),repAll:new Set(),trayOpen:false,page:null,seenEv:{},task:null,
  q:{id:null,step:0,picks:{},typed:{},show:{},auto:null},dismissed:null,busy:false,
  work:[],pv:null,full:false,
  pend:null,                                                                       // a message you just sent, shown at once until the service reports it back
  qLocal:[],qGone:new Set(),qNow:null,                                             // the queue: sends still on their way, ones being taken back, the one sent now
  att:[],                                                                          // files waiting to go with the next message
  ch:null,side:null,sk:{key:null,list:null,err:null},chFile:null,chDiff:null,                                    // changed files in the project; the changes panel
  views:{},                                                                        // session -> 'chat' or 'term'
  place:null,ans:null,skOpen:false,costs:{},filesOpen:new Set(),menuFor:null,renaming:null,renameText:'',caret:0,
  // a thread: the sessions this one continues, those of them loaded, how many show above it, one looked at on its own, open handoffs
  thread:null,handing:null,older:new Map(),shown:0,focus:null,hopen:new Set(),olOpen:new Set(),hpick:{}};
// Find in the conversation (Ctrl F): the matches in order, the one you're on, and the steps it opened to show one.
const FD={list:[],i:-1,cur:null,open:null,hidden:0,earlier:[],turns:new Map(),t:0};  // session actions                                                    // files the agent made; the one shown in the side panel
// The models Claude Code offers, as its own /model menu lists them (loadModels); older ones under "More models". Until
// it has answered, the ones it had when this was written.
// A row: [id, name, about, alias, family, version]. A family's row (with its alias) always means its newest version; the
// older ones (MORE) are versions as they are.
let MODELS=[['','Default','Whatever Claude Code picks'],['claude-fable-5-2','Fable 5.2','For your toughest challenges','fable','Fable','5.2'],['claude-opus-5-5','Opus 5.5','For complex work and everyday tasks','opus','Opus','5.5'],['claude-sonnet-5-5','Sonnet 5.5','Most efficient for simpler tasks','sonnet','Sonnet','5.5'],['claude-haiku-5-5','Haiku 5.5','Fastest for quick answers','haiku','Haiku','5.5']],MORE=[];
const mrowOf=m=>[m.id,m.name,m.about,m.alias||null,m.family||m.name,m.version||''];
// A family's mark: its letter in its own colour.
const FAMHUE={fable:28,opus:262,sonnet:205,haiku:150};
const famOf=id=>{const r=[...MODELS,...MORE].find(m=>m[0]===id);return (r?.[4]||modelName(id||'').split(' ')[0]||'?')};
const glyph=(id,c='')=>{const f=famOf(id),h=FAMHUE[f.toLowerCase()]??hueOf(f);return `<span class="mgl ${c}" style="--h:${h}" data-l="${esc(f[0]||'?')}"></span>`};   // the letter from CSS, so it is no part of the row's text
const ML={key:null,busy:null};   // which profile and Claude Code the lists are for
function loadModels(){
  const prof=curProfile()||startProfile()?.name||'',key=prof+'|'+(A.claudeCode?.installed||'');
  if(ML.key===key||ML.busy===key)return;ML.busy=key;
  api('models?profile='+encodeURIComponent(prof)).then(r=>{
    if(!r.models?.length)return;ML.key=key;
    MODELS=[MODELS[0],...r.models.filter(m=>!m.more).map(mrowOf)];MORE=r.models.filter(m=>m.more).map(mrowOf);
    freshDef();renderComposer();if(!$('mModel').hidden)renderMenus();renderSettings();
  }).catch(()=>{}).finally(()=>{if(ML.busy===key)ML.busy=null});
}
// Permission modes, in the order Shift+Tab goes through them. Bypass only once it is turned on in Settings.
const MODES=[['default','Ask','Asks before edits and commands'],['acceptEdits','Accept edits','Edits freely, asks before commands'],['plan','Plan','Changes nothing until you approve'],['auto','Auto','Approves what is safe, asks otherwise'],['bypassPermissions','Bypass','Never asks. Turned on in Settings']];
const EFFORTS=[['','Default','Whatever Claude Code picks'],['low','Low','Quick answers, least of your limit'],['medium','Medium','A balance for routine work'],['high','High','Thinks longer on each step'],['xhigh','Extra','For hard problems'],['max','Max','Slowest, uses the most of your limit']];

/* ---------- small helpers ---------- */
// The model and effort the next message goes out with: your choice for this session if you made one, else what it last used.
const pickKey=()=>V.isNew?'new':V.sel;
// A new session in a project starts on what the project's last session ran on (V.last), until you pick or press "Use default".
const curModel=()=>V.pick[pickKey()]?.model??(V.isNew?V.last?.model||'':V.used.model||'');
const curEffort=()=>V.pick[pickKey()]?.effort??(V.isNew?V.last?.effort||'':V.used.effort||'');
// Whether the last session's model or effort is in use where your default would be.
const fromLast=()=>{if(!V.isNew||!V.last)return false;const p=V.pick.new||{};
  return (p.model==null&&!!V.last.model&&V.last.model!==V.def.model)||(p.effort==null&&!!V.last.effort&&V.last.effort!==V.def.effort)};
const useDefault=()=>{V.last=null;closePops();renderComposer()};
// The permission mode: one you picked that has not reached a run yet, else what the session is in, else the profile's default.
const shownMode=()=>V.pick[pickKey()]?.mode||(V.isNew?'':V.used.mode)||V.def.mode||'default';
const modeName=m=>MODES.find(x=>x[0]===m)?.[1]||m;
const modeList=()=>MODES.filter(([v])=>v!=='bypassPermissions'||A.prefs?.bypass||shownMode()===v);
async function pickMode(m){
  closePops();if(m===shownMode()&&!V.pick[pickKey()]?.mode)return renderComposer();
  if(V.isNew){choose('mode',m);return renderComposer()}
  const id=V.sel;choose('mode',m);renderComposer();
  try{const r=await api(`sessions/${id}/mode`,{mode:m});if(r.live&&V.sel===id){V.used.mode=m;delete V.pick[id].mode}}   // a running session takes it at once; otherwise it goes with your next message
  catch(e){if(V.pick[id])delete V.pick[id].mode;oops(e.message)}
  renderComposer();
}
const choose=(k,v)=>{V.pick[pickKey()]={...V.pick[pickKey()],[k]:v};planSet()};
// What the pickers show: always the real model and effort. A leading * marks the default, the one your Claude Code settings give.
const shownModel=()=>curModel()||V.def.model||'',shownEffort=()=>curEffort()||V.def.effort||'';
const defName=()=>{const m=V.def.model?modelName(V.def.model):'Claude Code\'s choice',e=EFFORTS.find(x=>x[0]===V.def.effort)?.[1];return m+(e&&V.def.effort&&V.last?.effort&&V.last.effort!==V.def.effort?' · '+e:'')};
async function loadDefaults(){ // for a session not started yet: depends on the project and the profile
  const key=V.project+'|'+V.profile;V.last=null;
  try{const d=await api(`defaults?cwd=${encodeURIComponent(V.project||'')}&profile=${encodeURIComponent(V.profile||'')}`);if(V.isNew&&key===V.project+'|'+V.profile){V.def=defOf(d);V.last=d.last||null;freshDef();renderComposer()}}catch{}
}
// Claude Code's defaults as the window keeps them: follows names the family an alias default keeps to its newest of;
// from says the project's settings set the model.
const defOf=d=>({model:d?.model||'',effort:d?.effort||'',mode:d?.mode||'',follows:d?.follows||'',from:d?.modelFrom||''});
// A default that follows a family means its newest version. The service may have answered before Claude Code said which
// that is, so it is put right once the list is here. A last session on an older version of that family ran on what was
// the newest then: a new session goes on with the default, not with the version it has left behind.
function freshDef(){
  const f=V.def.follows,now=ML.key&&f&&MODELS.find(r=>r[3]===f)?.[0];if(!now)return;
  V.def.model=now;
  if(V.last?.model&&V.last.model!==now&&famOf(V.last.model).toLowerCase()===f)V.last={...V.last,model:null};
}
// "claude-opus-5-5[1m]" reads as "Opus 5.5 (1M)"
const modelName=id=>{const known=MODELS.find(m=>m[0]===id)||MORE.find(m=>m[0]===id);if(known)return known[1];const big=/\[1m\]/i.test(id),p=id.replace(/\[1m\]/i,'').replace(/^claude-/,'').replace(/-\d{8}$/,'').split('-');
  const nums=p.filter(x=>/^\d+$/.test(x)),words=p.filter(x=>!/^\d+$/.test(x));return (words.map(w=>w[0].toUpperCase()+w.slice(1)).join(' ')+(nums.length?' '+nums.join('.'):'')+(big?' (1M)':'')).trim()||id};
const hueOf=name=>{let h=0;for(const c of String(name))h=(h*31+c.charCodeAt(0))>>>0;return h%360};
const monogram=name=>(String(name).match(/[\p{L}\p{N}]/u)?.[0]||'?').toUpperCase();
const tile=(name,c='')=>`<span class="tile ${c}" style="--h:${hueOf(name)}">${esc(monogram(name))}`;
// A session's colour (design/round119.html, round126.html): its project's, unless you gave it one of its own. A tile is always the project's;
// in a list a small square has the colour you gave.
const cmOf=s=>s.color?`<i class="cm" data-col="${s.color}"></i>`:'';
const COLS=[['rose','Rose'],['orchid','Orchid'],['blue','Blue'],['sky','Sky'],['teal','Teal'],['olive','Olive']];
const colOf=s=>s.color?`data-col="${s.color}"`:`data-col="project" style="--h:${hueOf(s.project)}"`;
const swatches=s=>`<div class="cols" role="group" aria-label="Colour">${[...COLS,['',"The project's colour"]].map(([k,n])=>`<button data-setcol="${k}"${k?` data-col="${k}"`:''} class="${(s.color||'')===k?'on':''}" aria-label="${n}" aria-pressed="${(s.color||'')===k}" data-tip="${n}">${k?'':tile(s.project)+'</span>'}</button>`).join('')}</div>`;
function setCol(s,c){if((s.color||'')===c)return;const was=s.color;s.color=c;render();if(inWall())renderWall();api(`sessions/${s.id}/color`,{color:c}).catch(e=>{s.color=was;render();if(inWall())renderWall();oops(e.message)})}
const ago=mts=>{const s=Math.max(0,Date.now()/1000-mts);return s<90?'now':s<3600?Math.round(s/60)+'m':s<86400?Math.round(s/3600)+'h':Math.round(s/86400)+'d'};
const until=ts=>{const s=Math.max(0,ts-Date.now()/1000);return s<3600?Math.max(1,Math.round(s/60))+'m':s<86400?Math.floor(s/3600)+'h '+Math.round(s%3600/60)+'m':Math.round(s/86400)+'d'};
const dur=ms=>{const s=Math.round(ms/1000);return s<60?s+'s':Math.floor(s/60)+'m '+String(s%60).padStart(2,'0')+'s'};
// The formatters are made once: a long conversation writes thousands of times each time it is drawn.
const clockF=new Intl.DateTimeFormat([],{hour:'2-digit',minute:'2-digit'}),dayF=new Intl.DateTimeFormat([],{weekday:'short',day:'numeric',month:'short'});
const clock=ts=>{const d=new Date(ts);return isNaN(d)?'':clockF.format(d)};
// A reset time in full, for hovering over the relative one: "Tue 25 Nov, 14:30".
// When you sent a message, in full, for hovering over its time: "Thu 10 Dec, 09:41".
const dayAt=ts=>dayF.format(new Date(ts))+', '+clock(ts);
const fullAt=ts=>new Date(ts*1000).toLocaleDateString([],{weekday:'short',day:'numeric',month:'short'})+', '+clock(ts*1000);
const selSession=()=>A.sessions.find(s=>s.id===V.sel)||null;
const profile=n=>A.profiles.find(p=>p.name===n);
const startProfile=()=>A.profiles.find(p=>p.name===A.prefs?.defaultProfile)||globalProfile();
const globalProfile=()=>A.profiles.find(p=>p.global)||A.profiles[0];
// Draws a part again only when it would come out different (or something changed it since). Every update from any session
// redraws the page: a button replaced by an equal one between press and release never gets its click.
function fill(el,h){if(el._in===h&&el._out===el.innerHTML)return;el.innerHTML=h;el._in=h;el._out=el.innerHTML}
// The line under the box that says what went wrong: gone after a moment, or, with `keep`, when you close it.
function oops(msg,keep){if(msg&&inWall())return wallSay(msg);const o=$('oops');o.textContent=msg||'';o.hidden=!msg;o.classList.toggle('keep',!!(msg&&keep));if(!msg)return;
  if(keep){o.insertAdjacentHTML('beforeend',`${PHONE?'':'<button class="rpl" data-report>Report</button>'}<button class="ib" aria-label="Close" data-tip="Close">${svg('x')}</button>`);o.lastChild.onclick=()=>{hideTip();oops('')}}
  else setTimeout(()=>{if(o.textContent===msg&&!o.classList.contains('keep'))o.hidden=true},8000)}
// What went wrong in the page, for the log (~/.cache/workwood/workwood.log): names of controls and errors, never what you wrote.
let noteN=0;setInterval(()=>{noteN=0},60000);
const pageNote=t=>{if(++noteN<=20)api('note',{text:String(t).slice(0,400),sid:V.isNew?null:V.sel}).catch(()=>{})};
// Where it happened: the innermost functions, with their lines.
const errAt=e=>[...String(e?.stack||'').matchAll(/at (?:async )?([\w$.<>]+) \((?:[^)]*\/)?([\w.-]+?)(?:\?[^:)]*)?:(\d+):\d+\)/g)].slice(0,5).map(m=>`${m[1]} ${m[2]}:${m[3]}`).join(' < ');
addEventListener('error',e=>{if(e.message&&!/^ResizeObserver/.test(e.message))pageNote(`error: ${e.message} (${String(e.filename||'').split(/[/?]/).at(-1)||'page'}:${e.lineno}) ${errAt(e.error)}`)});
addEventListener('unhandledrejection',e=>pageNote(`error: ${e.reason?.message||e.reason} ${errAt(e.reason)}`));

// A path to a page, picture, video or PDF, as an answer writes it in code or a link: one you can open in the preview.
const PVPATH=/^(?:~?\/|\.{1,2}\/)?[^\s:`'"<>|*?]+\.(?:html?|svg|png|jpe?g|gif|webp|avif|mp4|webm|mov|m4v|pdf)$/i;
// Any other file or folder a message names, perhaps with :line after it: a link to VS Code once it turns out to be there.
// In a code span or link anything path-shaped counts; in plain text it needs a folder in it and a file's extension.
const EDPATH=/^(?!-)(?:~?\/|\.{1,2}\/)?[\w@.+-]+(?:\/[\w@.+-]+)*\/?(?::\d+(?::\d+)?)?$/,EDLIKE=p=>EDPATH.test(p)&&!/^\d+([.:]\d+)*$/.test(p)&&(p.includes('/')||/\.[A-Za-z]\w{0,7}(?::\d+(?::\d+)?)?$/.test(p));
const TXPATH=/(<a\b[\s\S]*?<\/a>|<[^>]+>)|(?<![\w\/.~:@+-])((?:~|\.{1,2})?\/?[\w@.+-]+(?:\/[\w@.+-]+)+\.[A-Za-z]\w{0,7}(?::\d+(?::\d+)?)?)(?![\w\/])/g;
let noPaths=false;   // a plan's text has no session yet to open its files from
const pathTag=(tag,p,inner)=>noPaths?null:PVPATH.test(p)?`<${tag} class="fl" data-fpath="${esc(p)}">${inner}</${tag}>`:EDLIKE(p)&&!PHONE?`<${tag} class="ep" data-epath="${esc(p)}">${inner}</${tag}>`:null;
// A web address in a reply. A GitHub pull request or issue is a chip with its state (asked of gh by the service); a
// port on this PC is the tray's chip, green while something answers there (on the phone it goes through the PC, see
// service/links.mjs); anything else is a link. All open in your browser.
const GHU=/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/(pull|issues)\/(\d+)(?=$|[\/?#])/;
const LOCU=/^(?:(https?):\/\/)?(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1?\]):(\d{1,5})(\/\S*)?$/i;
const WEBU=/^(?:https?:\/\/\S+|(?:localhost|127\.0\.0\.1):\d{1,5}(?:\/\S*)?)$/i;
const BAREU=/(?<![\w\/.@:%~=-])(https?:\/\/[^\s<>"'`\u0001]+|(?:localhost|127\.0\.0\.1):\d{2,5}(?!\d)(?:\/[^\s<>"'`\u0001]*)?)/gi;
const PRU=/https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+/g;
const GHS=new Map(),GHW=new Set();   // pull request or issue -> { kind, state, title, at }; the ones being asked
// One still open (or a draft, or not known) can change on GitHub while the window stays open: it is asked again once its
// answer is older than the service keeps one (5 minutes), and fresh when a session is opened or the window comes back.
// Merged and closed are final.
const GH_LIFE=5*60_000,GH_FRESH=15_000;
const ghStale=(k,age)=>{const g=GHS.get(k);return !g||(g.state!=='merged'&&g.state!=='closed'&&performance.now()-g.at>age)};
const PORTS=new Map();               // port -> { live, at }
const GHMARK='<svg viewBox="0 0 16 16" class="gm"><path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.92-.89-1.17-.89-1.17-.73-.5.06-.49.06-.49.8.06 1.23.83 1.23.83.71 1.23 1.87.87 2.33.67.07-.52.28-.87.5-1.07-1.78-.2-3.65-.89-3.65-3.95 0-.87.31-1.59.83-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 8 0Z"/></svg>';
// A trailing full stop, comma, bracket or emphasis belongs to the sentence, not the address.
function trimUrl(u){let r='';for(;;){const c=u.at(-1),n=ch=>(u.match(new RegExp('\\'+ch,'g'))||[]).length;
  if(/[.,;:!?*_'"]/.test(c)||(c===')'&&n('(')<n(')'))||(c===']'&&n('[')<n(']'))){r=c+r;u=u.slice(0,-1)}else return [u,r]}}
const ghIcon=(kind,st)=>st==='merged'?'merge':kind==='pr'?'pr':st==='closed'?'issuex':'issue';
const ghKey=u=>{const m=GHU.exec(u);return m?m[0]:null};
function ghChip(u){const m=GHU.exec(u),key=m[0],repo=m[1]+'/'+m[2],kind=m[3]==='pull'?'pr':'issue',g=GHS.get(key);
  return `<a class="gh ${g?.state||''}" href="${esc(u)}" target="_blank" rel="noopener" data-url="${esc(u)}" data-gh="${esc(key)}" data-kind="${kind}">${GHMARK}${repo.toLowerCase()!==(V.place?.repo||'').toLowerCase()?`<span class="rp">${esc(repo)}</span>`:''}${svg(ghIcon(kind,g?.state),'st')}#${m[4]}</a>`}
const portHref=(p,path,scheme)=>PHONE?`${location.origin}/port/${p}${path||'/'}`:`${scheme||'http'}://localhost:${p}${path||'/'}`;
function portChip(u){const m=LOCU.exec(u),p=+m[2],path=m[3]&&m[3]!=='/'?m[3]:'',k=PORTS.get(p),href=portHref(p,path,m[1]);
  return `<a class="prt wp${k?(k.live?' live':' n'):''}" href="${esc(href)}" target="_blank" rel="noopener" data-url="${esc(href)}" data-port="${p}"><span class="ad">${esc(PHONE?location.hostname:'localhost')}:</span>${p}${path?`<span class="ad">${esc(path.length>28?path.slice(0,26)+'…':path)}</span>`:''}${svg('ext')}</a>`}
// `text` is markup already (a Markdown link's words); none: the address itself, in code when it was written in code.
function webLink(u,text=null,code=false){
  if(GHU.test(u))return ghChip(u);
  const lm=LOCU.exec(u);if(lm&&+lm[2]>0&&+lm[2]<65536)return portChip(u);
  if(!/^https?:\/\/[^\s/]/i.test(u))return null;
  return `<a class="wl" href="${esc(u)}" target="_blank" rel="noopener" data-url="${esc(u)}">${text??(code?`<code>${esc(u)}</code>`:esc(u))}${svg('ext')}</a>`}
// What a pull request or issue is now, and whether ports answer: asked once the links are on screen, then painted in place.
let lookT=0,ghOpened=false;   // a session was just opened: its links are asked fresh
function linkLook(){clearTimeout(lookT);lookT=setTimeout(()=>{
  if(ghOpened){ghOpened=false;ghFresh()}
  const gh=new Set(),ports=new Set(),now=performance.now();
  document.querySelectorAll('a[data-gh]').forEach(a=>{const k=a.dataset.gh;if(ghStale(k,GH_LIFE)&&!GHW.has(k))gh.add(k)});
  document.querySelectorAll('a[data-port]').forEach(a=>{const p=+a.dataset.port,k=PORTS.get(p);if(!k||(!k.wait&&now-k.at>8000))ports.add(p)});
  if(gh.size)ghAsk([...gh]);
  if(ports.size){const l=[...ports];for(const p of l)PORTS.set(p,{...PORTS.get(p),wait:true,at:now});
    api('ports?p='+l.join(',')).then(r=>{for(const p of l)PORTS.set(p,{live:!!r[p],at:performance.now()});paintLinks()}).catch(()=>{for(const p of l)PORTS.delete(p)})}
},60)}
function ghAsk(keys,fresh=false){keys=keys.filter(k=>!GHW.has(k));if(!keys.length)return;keys.forEach(k=>GHW.add(k));
  api('gh?'+keys.map(k=>'u='+encodeURIComponent(k)).join('&')+(fresh?'&fresh=1':'')).then(r=>{const at=performance.now();for(const [k,v] of Object.entries(r))GHS.set(k,{...v,at})}).catch(()=>{})
    .finally(()=>{keys.forEach(k=>GHW.delete(k));paintLinks()})}
function paintLinks(){
  document.querySelectorAll('a[data-gh]').forEach(a=>{const g=GHS.get(a.dataset.gh);if(!g)return;
    for(const c of ['open','draft','merged','closed'])a.classList.toggle(c,g.state===c);
    const st=a.querySelector('svg.st'),ic=ghIcon(a.dataset.kind,g.state);if(st&&st.dataset.ic!==ic){st.outerHTML=svg(ic,'st');a.querySelector('svg.st').dataset.ic=ic}});
  document.querySelectorAll('a[data-port]').forEach(a=>{const k=PORTS.get(+a.dataset.port);if(!k||k.live==null)return;a.classList.toggle('live',k.live);a.classList.toggle('n',!k.live)});
  if(!$('lcard').hidden&&lcFor)lcFill(lcFor);
}
// The pull requests this session (and its thread, before it) named, the newest last: what the service read from the whole
// history, then what is on screen (which may have come since). Read as the service's prsIn() reads them: links in the
// answers, and the ones the agent worked on with gh (a bare number is in the repository the folder pushes to).
const PRAPI=/\brepos\/([\w.-]+)\/([\w.-]+)\/pulls\/(\d+)/g,PRGH=/\bgh\s+pr\s+(?:view|checks|merge|ready|review|comment|edit|diff|checkout|close|reopen|update-branch)\b([^;&|\n]*)/g;
function prRefs(cmd,repo){const out=[],at=(i,u)=>out.push([i,u]);
  for(const m of cmd.matchAll(PRU))at(m.index,m[0]);
  for(const m of cmd.matchAll(PRAPI))at(m.index,`https://github.com/${m[1]}/${m[2]}/pull/${m[3]}`);
  for(const m of cmd.matchAll(PRGH)){const rest=m[1],r=/(?:^|\s)(?:-R|--repo)[\s=]+([\w.-]+\/[\w.-]+)(?=\s|$)/.exec(rest)?.[1]||repo;
    const n=/(?:^|\s)#?(\d+)(?=\s|$)/.exec(rest.replace(/(?:^|\s)(?:-R|--repo|--json|--jq|-q|-t|--template|-b|--body|--title)[\s=]+('[^']*'|"[^"]*"|\S+)/g,' '))?.[1];
    if(r&&n)at(m.index,`https://github.com/${r}/pull/${n}`)}
  return out.sort((x,y)=>x[0]-y[0]).map(x=>x[1])}
function sessionPrs(){const seen=new Map(),add=u=>{seen.delete(u);seen.set(u,1)};
  for(const u of V.prs||[])add(u);
  for(const it of V.items){if(it.kind==='assistant'&&typeof it.text==='string')for(const [u] of it.text.matchAll(PRU))add(u);
    if(it.kind==='tools')for(const t of it.tools||[])if(typeof t.cmd==='string')prRefs(t.cmd,V.place?.repo||null).forEach(add)}
  return [...seen.keys()]}
const ghLabel=k=>{const m=GHU.exec(k);return m?(m[1]+'/'+m[2]).toLowerCase()===(V.place?.repo||'').toLowerCase()?'#'+m[4]:`${m[1]}/${m[2]}#${m[4]}`:k};
const ghWord=g=>!g?.state?'':g.state==='open'?(g.kind==='pr'?'Open':'Open issue'):g.state==='draft'?'Draft':g.state==='merged'?'Merged':g.reason?'Closed, '+g.reason:'Closed';
function renderPrs(){const el=$('hPr');if(!el)return;const l=V.isNew?[]:sessionPrs();
  if(!l.length){if(el.innerHTML)el.innerHTML='';return}
  const html=ghChip(l.at(-1))+(l.length>1?`<button class="ghmore" id="ghMore" data-tip="${l.length-1} more pull request${l.length>2?'s':''} in this session">+${l.length-1}</button>`:'');
  if(el.dataset.h!==html){el.innerHTML=html;el.dataset.h=html}
}
function openPrMenu(){const l=sessionPrs().reverse(),m=$('prm'),r=$('ghMore').getBoundingClientRect();
  m.innerHTML=l.map(k=>{const g=GHS.get(k);return `<a class="prrow" href="${esc(k)}" target="_blank" rel="noopener" data-url="${esc(k)}">${svg(ghIcon('pr',g?.state),'st '+(g?.state||''))}<span class="prt1">${esc(g?.title||ghLabel(k))}</span><span class="k">${esc(ghLabel(k))}</span></a>`}).join('');
  m.hidden=false;m.style.left=Math.max(8,Math.min(r.left,innerWidth-m.offsetWidth-8))+'px';m.style.top=(r.bottom+6)+'px';ghAsk(l.filter(k=>ghStale(k,GH_LIFE)))}
// The links on screen, asked again now (the service asks GitHub unless it did in the last 15 seconds).
function ghFresh(){if(document.hidden)return;const l=new Set();document.querySelectorAll('a[data-gh]').forEach(a=>{if(ghStale(a.dataset.gh,GH_FRESH))l.add(a.dataset.gh)});if(l.size)ghAsk([...l],true)}
addEventListener('focus',ghFresh);document.addEventListener('visibilitychange',ghFresh);
setInterval(()=>{if(!document.hidden)linkLook()},60_000);   // a session left open: what went stale meanwhile
// Hovering a link shows where it goes and Copy; a right-click offers Open and Copy link.
let lcFor=null,lcT=0;
function lcFill(a){const u=a.dataset.url,g=a.dataset.gh&&GHS.get(a.dataset.gh),c=$('lcard');
  c.innerHTML=`${g?.title?`<span class="lt">${g.state?`<b class="${g.state}">${ghWord(g)}</b>`:''}${esc(g.title)}</span>`:''}<span class="lr"><span class="lu">${esc(u.replace(/^https?:\/\//,'').replace(/\/$/,''))}</span><button data-lcopy>${svg('copy')}Copy</button></span>`}
function lcShow(a){lcFor=a;lcFill(a);const c=$('lcard'),r=a.getBoundingClientRect();c.hidden=false;
  const w=c.offsetWidth,h=c.offsetHeight,below=r.bottom+6+h<innerHeight;
  c.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+'px';c.style.top=(below?r.bottom+6:r.top-6-h)+'px'}
function lcHide(){clearTimeout(lcT);lcFor=null;$('lcard').hidden=true}
if(!PHONE){
  document.addEventListener('mouseover',e=>{const a=e.target.closest?.('a[data-url]');
    if(a&&!a.closest('#lcard,#lmenu')){clearTimeout(lcT);if(lcFor!==a)lcT=setTimeout(()=>lcShow(a),lcFor?0:350);return}
    if(e.target.closest?.('#lcard')){clearTimeout(lcT);return}
    if(lcFor||lcT){clearTimeout(lcT);lcT=setTimeout(lcHide,250)}});
  document.addEventListener('contextmenu',e=>{const a=e.target.closest('a[data-url]');if(!a||getSelection().toString())return;e.preventDefault();closePops();lcHide();
    const m=$('lmenu');m.dataset.url=a.dataset.url;m.innerHTML=`<button data-lopen>${svg('ext')}Open in browser</button><button data-lcopy>${svg('copy')}Copy link</button>`;
    m.hidden=false;m.style.left=Math.min(e.clientX,innerWidth-m.offsetWidth-8)+'px';m.style.top=Math.min(e.clientY,innerHeight-m.offsetHeight-8)+'px'});
}
document.addEventListener('click',e=>{
  const cp=e.target.closest('#lcard [data-lcopy],#lmenu [data-lcopy]');
  if(cp){e.preventDefault();e.stopPropagation();const u=cp.closest('#lmenu')?$('lmenu').dataset.url:lcFor?.dataset.url;
    Promise.resolve(copyText(u||'')).then(()=>{if(cp.closest('#lcard')){cp.innerHTML=svg('check')+'Copied';cp.classList.add('ok')}}).catch(()=>{});
    if(cp.closest('#lmenu'))$('lmenu').hidden=true;return}
  if(e.target.closest('#lmenu [data-lopen]')){e.stopPropagation();window.open($('lmenu').dataset.url,'_blank','noopener');$('lmenu').hidden=true;return}
  if(e.target.closest('#ghMore')){e.stopPropagation();const was=$('prm').hidden;closePops();hideTip();if(was)openPrMenu();return}
  if(e.target.closest('#prm a'))$('prm').hidden=true;
  if(e.target.closest('a[data-url]'))lcHide();
},true);

// Just enough Markdown for agent replies. Everything is escaped first.
function md(src){
  const blocks=[];let s=String(src).replace(/```([^\n]*)\n([\s\S]*?)```/g,(_,lang,c)=>{const ch=lang.trim()==='chart'&&readChart(c);blocks.push(ch?chartHtml(ch):`<div class="cdb"><pre><code>${esc(c.replace(/\n$/,''))}</code></pre><button class="cpy" data-cpcode data-tip="Copy">${svg('copy')}</button></div>`);return `\u0000${blocks.length-1}\u0000`});
  // A code span opens with a run of backticks and closes on a run of the same length, so `` a`b `` holds a backtick;
  // one space either side is padding. Its text is set aside first so bold and links never reach inside it.
  // Links are set aside the same way, before escaping, so an address keeps its & and a quote after it ends it.
  const inline=t=>{const cs=[],hold=h=>(cs.push(h),`\u0001${cs.length-1}\u0001`),put=x=>x.replace(/\u0001(\d+)\u0001/g,(_,i)=>cs[i]);
    const words=x=>esc(x).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>');
    t=String(t).replace(/(?<!`)(`+)(?!`)([\s\S]*?[^`])\1(?!`)/g,(_,f,c)=>{if(/^ [\s\S]* $/.test(c)&&c.trim())c=c.slice(1,-1);return hold((WEBU.test(c)&&webLink(c,null,true))||pathTag('code',c,esc(c))||`<code>${esc(c)}</code>`)})
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,(m,x,h)=>{const f=h.replace(/^file:\/\//,'');return hold(pathTag('a',f,put(words(x)))||webLink(h,put(words(x)))||put(words(x)))})
      .replace(BAREU,(m,u)=>{const [a,rest]=trimUrl(u),h=webLink(a);return h?hold(h)+rest:m});
    return put(words(t).replace(TXPATH,(m,tag,p)=>tag||pathTag('span',p,p)||p))};
  const out=[];let list=null,para=[],table=null;
  // A list keeps each item's indent, so items written under another become a list inside it.
  const listHtml=items=>{let h='';const stack=[];
    for(const it of items){
      while(stack.length>1&&it.d<stack.at(-1).d)h+=`</li></${stack.pop().t}>`;
      const top=stack.at(-1);
      if(!top||it.d>top.d){h+=`<${it.t}${it.n>1?` start="${it.n}"`:''}>`;stack.push({d:it.d,t:it.t})}
      else if(it.t!==top.t){h+=`</li></${top.t}><${it.t}>`;top.t=it.t}
      else h+='</li>';
      h+='<li>'+inline(it.x);
    }
    while(stack.length)h+=`</li></${stack.pop().t}>`;return h};
  const flush=()=>{if(para.length){out.push('<p>'+para.map(inline).join('<br>')+'</p>');para=[]}if(list){out.push(listHtml(list.i));list=null}
    if(table){const rows=table.slice(1),numCol=k=>k>0&&(table.al?.[k]==='r'||table.al?.[k]!=='l'&&rows.some(r=>r[k])&&rows.every(r=>!r[k]||/^[-–+~<>≈$€£]?\s?[\d.,\s]*\d\s?(%|[a-zA-Zµ]{1,3}|×)?$|^[-–—]$/.test(r[k].replace(/\*\*|`/g,''))));out.push('<div class="tw"><table>'+table.map((r,i)=>'<tr>'+r.map((c,k)=>{const n=numCol(k)?' class="n"':'';return i?`<td${n}>${inline(c)}</td>`:`<th${n}>${inline(c)}</th>`}).join('')+'</tr>').join('')+'</table></div>');table=null}};
  for(const line of s.split('\n')){
    let m;
    if((m=line.match(/^\s*\u0000(\d+)\u0000$/))){flush();out.push(blocks[+m[1]])}
    else if(!line.trim())flush();
    else if((m=line.match(/^#{1,6}\s+(.*)/))){flush();out.push('<h4>'+inline(m[1])+'</h4>')}
    else if((m=line.match(/^([ \t]*)(?:[-*•]|(\d+)[.)])\s+(.*)/))){const t=m[2]?'ol':'ul',d=m[1].replace(/\t/g,'    ').length;
      if(para.length||table||(list&&d===0&&list.t!==t))flush();if(!list)list={t,i:[]};list.i.push({d,t,x:m[3],n:+m[2]||0})}
    else if(/^\s*\|.*\|\s*$/.test(line)){if(para.length||list)flush();const cs=line.trim().slice(1,-1).split('|').map(c=>c.trim());if(!/^\s*\|[\s:|-]+\|\s*$/.test(line))(table=table||[]).push(cs);else if(table)table.al=cs.map(c=>/^:-/.test(c)&&!/:$/.test(c)?'l':/[^:]:$/.test(c)&&!/^:/.test(c)?'r':'')}
    else if(list&&/^\s+\S/.test(line))list.i[list.i.length-1].x+=' '+line.trim();
    else{if(list||table)flush();para.push(line)}
  }
  flush();return out.join('');
}

/* ---------- nine dots: what a session is doing, as a shape ----------
   <ww-dots st="work|wait|done" k="session" s="14">. Working, they keep forming up in new shapes with a pause between;
   a square is "needs you", a tick "finished". Design: design/round128.html.
   Marks with the same `k` are one session seen in several places: they share a player, and a list drawn anew finds it
   where it was. Those seen working from the start move as one, so a full sidebar stays calm and costs one calculation. */
const Dots=(()=>{
  const TAU=Math.PI*2,lerp=(a,b,u)=>a+(b-a)*u,clip=u=>Math.max(0,Math.min(1,u)),rot=([x,y],a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
  const ring=(n,r,o=0)=>Array.from({length:n},(_,i)=>rot([r,0],o+TAU*i/n)),grid=s=>[-1,0,1].flatMap(y=>[-1,0,1].map(x=>[x*s,y*s]));
  const up=-Math.PI/2,corner=ring(3,.45);
  const WORK={
    columns:grid(.28).map(([x,y])=>[x*1.08,y+(x?-.08:.08)]),
    play:[0,1,2].flatMap(i=>{const a=corner[i],b=corner[(i+1)%3];return [0,1,2].map(j=>[lerp(a[0],b[0],j/3)-.06,lerp(a[1],b[1],j/3)])}),
    clover:ring(3,.28,up).flatMap(c=>ring(3,.127,-up).map(p=>[p[0]+c[0],p[1]+c[1]+.04])),
    slant:grid(.26).map(([x,y])=>[x+y*.5,y*1.1]),
    stairs:[2,3,4].flatMap((n,i)=>Array.from({length:n},(_,j)=>[(i-1)*.27,.375-j*.25]))};
  const REST={wait:grid(.262),done:[[-.23,-.23],[-.115,-.115],...Array.from({length:7},(_,i)=>[i*.104,-i*.122])].map(([x,y])=>[x-.2,y+.33])},R={work:[.108,.118],wait:[.122,.131],done:[.074,.098]},KEYS=Object.keys(WORK);   // a dot's size, large and small
  // Three ways to go round: all together, the inner dots against the outer, or one after another. `d` seconds a move, `p` a shape.
  const WAYS={turn:{d:.84,p:1.29,a:[2.35,2.05,2.65]},counter:{d:.84,p:1.29,a:[1.9,2.2,1.6,2.4]},trail:{d:.74,p:1.4,a:[2.35,2.05,2.65]}},LAG=.025;
  const ease=u=>{if(u<=0)return 0;if(u>=1)return 1;const v=u**.86,a=v**2.2,b=(1-v)**2.2;return a/(a+b)};   // arrives exactly, never past its place
  // A dot's place on its way round; one that would swing outside the mark is drawn in.
  const at=(a,b,g,u)=>{const k=ease(u),r=rot(b,-g),p=[lerp(a[0],r[0],k),lerp(a[1],r[1],k)],l=Math.hypot(...p),f=l>.4?lerp(1,.4/l,Math.min(1,3.2*Math.sin(Math.PI*k))):1;return rot([p[0]*f,p[1]*f],g*k)};
  const far=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2;
  function pair(from,to,g){const n=from.length,p=from.map((_,i)=>i),f=from.map((q,i)=>rot(q,g[i]));
    for(let r=0,more=true;more&&r<12;r++){more=false;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(far(f[i],to[p[j]])+far(f[j],to[p[i]])<far(f[i],to[p[i]])+far(f[j],to[p[j]])-1e-9){[p[i],p[j]]=[p[j],p[i]];more=true}}
    return p.map(j=>to[j])}
  // One move: of a few angles, both ways round, the one where the dots stay clearest of each other.
  function plan(w,to){
    const ways=Object.keys(WAYS).filter(k=>k!==w.way),way=ways[Math.random()*ways.length|0],W=WAYS[way],n=9,size=w.from.map(p=>Math.hypot(...p)),near=size.map((_,i)=>i).sort((a,b)=>size[a]-size[b]);let best=null;
    for(const dir of [w.dir,-w.dir])for(const A of W.a){
      const g=Array(n).fill(dir*A),lag=Array(n).fill(0);if(way==='counter')near.slice(0,4).forEach(i=>{g[i]=-dir*A*.8});
      if(way==='trail'){const an=w.from.map(p=>((Math.atan2(p[1],p[0])*-dir%TAU)+TAU)%TAU);an.map((_,i)=>i).sort((a,b)=>an[a]-an[b]).forEach((i,j)=>{lag[i]=j*LAG})}
      const t=pair(w.from,to,g),all=W.d+Math.max(...lag);let bad=dir===w.dir?0:.02;
      for(let s=.05;s<1;s+=.05){const P=w.from.map((a,i)=>at(a,t[i],g[i],(s*all-lag[i])/W.d));for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)bad+=Math.max(0,.17-Math.hypot(P[i][0]-P[j][0],P[i][1]-P[j][1]))}
      if(!best||bad<best.bad)best={bad,t,g,lag,dir,all}}
    Object.assign(w,{way,to:best.t,g:best.g,lag:best.lag,dir:-best.dir,all:best.all})}
  const pick=w=>{let k;do k=KEYS[Math.random()*KEYS.length|0];while(w.last.includes(k));w.last=[k,...w.last].slice(0,2);return WORK[k]};
  const still=(T,kind)=>({s:0,all:0,rest:true,last:['columns'],dir:1,way:'turn',was:kind,kind,from:T,to:T,g:Array(9).fill(0),lag:Array(9).fill(0)});
  const go=(w,st)=>{w.s=0;w.rest=false;w.was=w.kind;w.kind=st;w.from=w.to;plan(w,st==='work'?pick(w):REST[st])};
  // A move under way is finished first, then the next one starts.
  function step(w,st,dt){
    if(w.rest&&w.kind===st&&st!=='work')return;
    w.s+=dt;if(w.kind!==st||w.rest){if(w.s>=w.all)go(w,st)}else if(st==='work'){if(w.s>=Math.max(WAYS[w.way].p,w.all))go(w,st)}else if(w.s>=w.all){w.rest=true;w.from=w.to}}
  const quiet=matchMedia('(prefers-reduced-motion: reduce)'),shared=still(WORK.columns,'work'),PL=new Map(),live=new Set();let ink=null,raf=0,last=0;
  // The theme's colours, as the numbers a mix needs.
  function inks(){const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d',{willReadFrequently:true}),cs=getComputedStyle(document.documentElement);
    ink=Object.fromEntries(['text','dim','ok','need'].map(k=>{x.clearRect(0,0,1,1);x.fillStyle=cs.getPropertyValue('--'+k).trim()||'#888';x.fillRect(0,0,1,1);return [k,[...x.getImageData(0,0,1,1).data].slice(0,3)]}))}
  const col=(kind,i,small)=>kind==='wait'?ink.need:kind==='done'?ink.ok:i===4?ink.ok:i%2&&!small?ink.dim:ink.text;
  function paint(el){
    const w=el.w,S=el.size,D=Math.max(2,devicePixelRatio||1),px=Math.round(S*D),c=el.cv,x=el.cx,small=S<26,j=small?1:0,key=w.rest||w.s>=w.all?w.kind+px:'';
    if(key&&el.key===key&&el.to===w.to)return;el.key=key;el.to=w.to;
    if(c.width!==px)c.width=c.height=px;else x.clearRect(0,0,px,px);
    for(const i of [0,1,2,3,5,6,7,8,4]){const u=w.rest?1:clip((w.s-w.lag[i])/WAYS[w.way].d),k=ease(u),[a,b]=u===1?w.to[i]:at(w.from[i],w.to[i],w.g[i],u),A=col(w.was,i,small),B=col(w.kind,i,small);
      x.fillStyle=`rgb(${A===B?B:A.map((v,n)=>Math.round(lerp(v,B[n],k)))})`;x.beginPath();x.arc(px/2+a*px*.98,px/2+b*px*.98,lerp(R[w.was][j],R[w.kind][j],k)*(1-.26*Math.sin(Math.PI*u))*px*.98,0,TAU);x.fill()}}
  function frame(now){
    raf=0;const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;if(!ink)inks();let more=false,seen=new Set();
    if(quiet.matches){for(const el of live)paint(el);return}   // less motion asked for: the shapes alone
    for(const el of live){const w=el.w;if(!seen.has(w)){seen.add(w);step(w,w===shared?'work':el.st,dt)}paint(el);more||=w===shared||!w.rest||el.st==='work'}
    if(more)raf=requestAnimationFrame(frame)}
  const wake=()=>{if(!raf&&live.size){last=performance.now();raf=requestAnimationFrame(frame)}};
  function join(el){
    const st=['wait','done'].includes(el.getAttribute('st'))?el.getAttribute('st'):'work',k=el.getAttribute('k');el.st=st;el.size=+el.getAttribute('s')||14;el.key=null;
    if(quiet.matches){el.w=still(st==='work'?WORK.columns:REST[st],st);return}
    if(!k){el.w=st==='work'?shared:still(REST[st],st);return}
    let p=PL.get(k);
    if(!p){if(PL.size>200)for(const q of PL.keys())if(![...live].some(e=>e.getAttribute('k')===q))PL.delete(q);PL.set(k,p={w:st==='work'?shared:still(REST[st],st)})}   // first seen: as it is, nothing to play
    else if(p.w===shared&&st!=='work')p.w={...shared,last:[...shared.last]};                       // it leaves the others, from where they are
    el.w=p.w;for(const e of live)if(e.getAttribute('k')===k){e.w=p.w;e.st=st}}
  customElements.define('ww-dots',class extends HTMLElement{
    static observedAttributes=['st','k','s'];
    connectedCallback(){if(!this.cv){this.cv=document.createElement('canvas');this.cv.style.cssText='display:block;width:100%;height:100%';this.cx=this.cv.getContext('2d');this.attachShadow({mode:'closed'}).append(this.cv)}   // out of innerHTML, which fill() compares
      this.setAttribute('aria-hidden','true');join(this);this.style.width=this.style.height=this.size+'px';live.add(this);if(!ink)inks();paint(this);wake()}
    disconnectedCallback(){live.delete(this)}
    attributeChangedCallback(){if(live.has(this)){join(this);wake()}}});
  const again=()=>{ink=null;for(const e of live)e.key=null;wake()};
  new MutationObserver(again).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','style','class']});
  quiet.addEventListener('change',()=>{PL.clear();for(const e of live)join(e);again()});addEventListener('resize',again);
  return {live,players:PL,shapes:{...WORK,...REST}}})();
const dots=(st,k='',s=14)=>`<ww-dots st="${st}"${k?` k="${esc(k)}"`:''} s="${s}"></ww-dots>`;

/* ---------- sidebar ---------- */
// The sidebar is an inbox: sessions that still need something, under the project they belong to. A done session
// is listed only while it is the one you are looking at.
const shown=s=>!s.done||(!V.isNew&&s.id===V.sel);
const needsYou=s=>s.status==='wait'?2:s.unread?1:0;
const askLabel=l=>{const m=/^(\d+) question/.exec(l);return m?m[1]+' question'+(m[1]>1?'s':''):/plan/i.test(l)?'Plan':/^Wants/.test(l)?'Approve':/sign-in/.test(l)?'Sign in':/^Stopped|^Paused/.test(l)?'Stopped':'Waiting'};
// Work left running in the background, or servers: how many, for the row's second line and its mark.
const leftOver=s=>s.status==='idle'?(s.bg||0)+(s.srv||0):0;
// Work it left running, other than servers, is work it goes on with when that ends: such a session still works.
const worksOn=s=>s.status==='work'||s.status==='idle'&&s.busy>0;
const leftTip=s=>{const n=leftOver(s),k=s.nets?.length||0;return k?`${s.nets.join(', ')} running${n>k?` · ${plural(n-k,'more task')}`:''}`:`${plural(n,'task')} running in the background`};
// The sidebar's marks, calmer than the nine dots: one that breathes while a session works, a tick once finished, an amber one that waits for you (design/round135.html). The phone's list keeps the nine.
const calm=(st,k,z)=>PHONE?dots(st,k,z):`<i class="pdot ${{work:'w',done:'d',wait:'n'}[st]}"></i>`;
const breathe=el=>{for(const a of el.getAnimations({subtree:true}))if(a.animationName==='pdot')a.startTime=0};   // all as one, and a list drawn anew goes on where it was
// The mark before a name: working, something still running, or finished and not read yet.
const markOf=s=>worksOn(s)?calm('work',s.id):leftOver(s)&&!s.unread?`<i class="bgc${s.nets?.length?' sv':''}" data-tip="${esc(leftTip(s))}"></i>`:s.unread?calm('done',s.id):'';
const stateOf=s=>s.status==='wait'?`${dots('wait',s.id)}<span class="askl">${esc(askLabel(s.line))}</span>`:s.status==='work'?dots('work',s.id):`${s.unread?dots('done',s.id):''}<time>${ago(s.mts)}</time>`;
// The prompt cache: kept for a while after each reply (an hour on a subscription), then the next message reads the
// whole conversation again, at full price against your limits. Settings sets how long; a reply that wrote a shorter
// cache (five minutes, once usage runs into overage) counts that. In the list too, the last reply counts, not the file's time: opening a session adds lines to it.
const cacheMin=()=>A.prefs?.cacheMinutes??60;
// A small clock marks the few sessions whose cache is still warm, emptying as it cools; cold ones (most) show nothing.
const hm=ms=>{const m=Math.max(1,Math.round(ms/60000));return m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'')};
const warmLeft=end=>{const l=end-Date.now();return l>0?l:0};
const coldAt=c=>!c?.at||!cacheMin()?null:c.at+Math.min(cacheMin()*60,c.ttl||Infinity)*1000;
// In the list: a bar that drains over the time its cache lasts, beside when it was last worked on. The last ten minutes are
// said instead, with a snowflake. One that works, or has cooled, shows nothing.
const COOL=600000;
function whenOf(s){
  const t=`<time>${ago(s.mts)}</time>`;if(!cacheMin())return PHONE?t:t+'<i class="wb no"></i>';   // its place is kept: the tick stands there
  const end=s.done||s.status==='work'?null:coldAt(s.reply),l=end?warmLeft(end):0,no='<i class="wb no"></i>',d='A reply before then costs far less of your limits; after it, the next message reads the whole conversation again.';
  if(!l)return t+no;
  if(l<=COOL)return `<time class="cool" data-tip="Cools in ${hm(l)}" data-tip-d="${d}">${svg('cold')}${Math.max(1,Math.round(l/60000))}m</time>${no}`;
  return `${t}<i class="wb" style="--w:${Math.round(Math.min(1,l/(end-s.reply.at))*100)}%" data-tip="Warm for ${hm(l)}" data-tip-d="${d}"></i>`}
// Where it works, when that is not the project's own folder on its main branch: the worktree, else the branch.
const treeOf=s=>s.tree||(s.top&&s.root&&s.top!==s.root?s.top.split(/[\\/]/).pop():null);
const whereOf=s=>{const t=treeOf(s);return t?['tree',t]:s.branch&&!/^(main|master)$/.test(s.branch)?['branch',s.branch]:null};
/* ---------- presses that a redraw swallowed ----------
   The browser gives no click when what you pressed was replaced before you let go. Such a press is noticed here and
   written to the log; when the same control stands there again, it gets its click after all. Not on a request's card:
   another request may have taken its place, and that one nobody has read. */
const CTRL='button,a,summary,label,[role=button],[role=switch],[role=tab],[data-gnew],[data-done],[data-grp],[data-hpick]';
const ctrlKey=c=>{const out=[c.dataset.tip||'',c.getAttribute('aria-label')||''];
  for(let e=c;e&&e!==document.body;e=e.parentElement){const d=Object.entries(e.dataset).filter(([k])=>!k.startsWith('tip')).map(x=>x.join('=')).sort().join('&');out.push(e.tagName+(e.id?'#'+e.id:'')+(d?'?'+d:''))}
  return out.join(' ')};
const ctrlName=c=>(c.closest('[id]')?.id||'page')+' '+(Object.keys(c.dataset).filter(k=>!k.startsWith('tip'))[0]||c.className||c.tagName);
const PRESS={down:null,hit:null,lost:0,saved:0};
addEventListener('pointerdown',e=>{const c=e.button===0&&e.isPrimary&&e.target.closest?.(CTRL);PRESS.hit=null;
  PRESS.down=c?{c,key:ctrlKey(c),name:ctrlName(c),ask:!!c.closest('#qcard,#scard,.phneed,.wlcard'),x:e.clientX,y:e.clientY}:null},true);
addEventListener('pointercancel',()=>{PRESS.down=null},true);
addEventListener('click',e=>{PRESS.hit=e.target.closest?.(CTRL)||null},true);
addEventListener('pointerup',e=>{const p=PRESS.down;PRESS.down=null;
  if(!p||p.c.isConnected||Math.hypot(e.clientX-p.x,e.clientY-p.y)>10)return;
  setTimeout(()=>{   // after the browser's own click, if there is one
    if(PRESS.hit)return;
    const c=document.elementFromPoint(e.clientX,e.clientY)?.closest(CTRL),same=!p.ask&&c&&!c.disabled&&ctrlKey(c)===p.key;
    PRESS.lost++;if(same)PRESS.saved++;pageNote(`press lost to a redraw: ${p.name}${same?', delivered after all':''}`);
    if(same)c.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window,detail:1,clientX:e.clientX,clientY:e.clientY,ctrlKey:e.ctrlKey,metaKey:e.metaKey,shiftKey:e.shiftKey,altKey:e.altKey}))})},true);

let drawing=false;
function renderList(){if(PANE)return renderBgs();drawing=true;try{drawList()}finally{drawing=false}renderBgs()
  const r=$('renIn');if(r){r.value=V.renameText;r.focus();r.setSelectionRange(V.caret,V.caret)}}
// Two parts: "Needs you" on top, the longest waiting first so a new one joins at the bottom and nothing moves; then each
// project in its own place (the service keeps the order; drag a heading to change it). Design: design/round93.html.
const waiting=()=>A.sessions.filter(s=>s.status==='wait').sort((a,b)=>(a.waitNo||0)-(b.waitNo||0));
const projKey=s=>s.root||s.cwd;
function projGroups(){
  const g=new Map(),at=new Map((A.prefs?.projectOrder||[]).map((k,i)=>[k,i]));
  for(const s of A.sessions.filter(s=>shown(s)&&(s.status!=='wait'||!PHONE)).sort((a,b)=>b.mts-a.mts)){const k=projKey(s);if(!g.has(k))g.set(k,{name:s.project,list:[]});g.get(k).list.push(s)}
  return [...g].sort((a,b)=>(at.get(a[0])??-1)-(at.get(b[0])??-1))}
const pinned=s=>!!A.prefs?.pinned?.includes(s.id);
const setPin=(s,on)=>{const l=(A.prefs?.pinned||[]).filter(x=>x!==s.id);A.prefs={...A.prefs,pinned:on?[...l,s.id]:l};renderList();api('settings',{pin:s.id,on}).catch(e=>oops(e.message))};
// `inbox`: the row in a group on top, which says what is going on; in its project a session is only its name and a small mark.
let renUp=false;   // the name being changed has its box: once, where the session shows first
function sessRow(s,o={}){
  const sel=!V.isNew&&!V.page&&s.id===V.sel,q=!PHONE&&!o.inbox,need=s.status==='wait'&&!q;
  if(s.id===V.renaming&&!renUp&&(renUp=true))return `<div class="sess ren ${sel?'sel':''}" data-id="${s.id}"><span class="sm"></span><input id="renIn" maxlength="120" autocomplete="off" spellcheck="false" aria-label="Session name"></div>`;
  const dft=!sel&&DRAFTS.has(s.id),n=leftOver(s),w=whereOf(s),pin=pinned(s),here=s.outside||s.term;
  let say=dft?`<em class="dft">Draft</em><span>${esc(draftLine(DRAFTS.get(s.id)))}</span>`:need?`${calm('wait',s.id,12)}<em class="askl">${esc(askLabel(s.line))}</em>`
    :s.status==='work'?`<span>${esc(s.line||'Working')}</span>`:s.unread&&!s.busy?`<span>${esc(s.say||'Finished')}</span>`:n?`<span>${n} still running</span>`:'';
  if(q&&!dft)say='';
  const acts=`<span class="sact"><span data-done class="${s.done?'':'ok'}" data-tip="${s.done?'Reopen':'Mark done'}"${s.done?'':' data-tip-k="Ctrl D"'}>${svg(s.done?'refresh':'check')}</span></span>`;
  return `<button class="sess ${s.status} ${o.fam?'par':''} ${need?'need':''} ${say?'two':''} ${n?'left':''} ${sel?'sel':''} ${s.unread?'unread':''} ${s.done?'isdone':''} ${s.id===V.menuFor?'mopen':''} ${q?'quiet':''} ${o.kid?'kid'+(o.last?' last':''):''}" data-id="${s.id}"><span class="sm">${need||o.inbox?tile(s.project)+'</span>':q&&s.status==='wait'?calm('wait',s.id):markOf(s)||(pin?svg('pin'):'')}</span>${o.fam?`<span class="famf" data-fam="${esc(famKey(s))}" data-tip="${o.shut?'Show':'Fold'} its sessions">${svg(o.shut?'chev-r':'chev-d')}</span>`:''}<span class="txt">`
    +`<span class="l1"><b>${esc(s.title)}</b>${cmOf(s)}${s.thread?`<span class="thr" data-tip="${s.thread} sessions, one thread">${s.thread<=4?'<i></i>'.repeat(s.thread):s.thread}</span>`:''}${here?`<em class="xb" data-tip="In a terminal">${svg('term')}</em>`:''}${!say&&w?`<i class="lw">${svg(w[0])}</i>`:''}${s.from&&!o.kid?`<i class="lw" data-tip="From ${esc(s.from)}">${svg('from')}</i>`:''}${whenOf(s)}</span>`
    +(say?`<span class="l2">${say}${w?`<span class="br">${svg(w[0])}<i>${esc(w[1])}</i></span>`:''}</span>`:'')+`</span>${acts}</button>`;
}
// A session and those it planned are a family (design/round149.html). What still waits to start is in it too, and it folds
// to one line that counts them; the one you have open stays.
const famKey=s=>s.first||s.id;   // a thread keeps its fold when it goes on in a new session
function famRows(s,kids,plans){
  if(!kids.length&&!plans.length)return sessRow(s);
  const shut=V.fam.has(famKey(s)),on=x=>!V.isNew&&x.id===V.sel||x.id===V.renaming,rest=shut?kids.filter(x=>!on(x)):[],show=shut?kids.filter(on):kids,tail=shut?rest.length+plans.length:plans.length;
  const n={need:0,work:0,done:0,idle:0};for(const x of rest)n[x.status==='wait'?'need':worksOn(x)?'work':x.unread?'done':'idle']++;
  const q=plans.filter(p=>p.q).length,part=(k,ic,t)=>k?`<span>${ic}${k} ${t}</span>`:'';
  return `<div class="fam">${sessRow(s,{fam:true,shut})}${show.map((x,i)=>sessRow(x,{kid:true,last:!tail&&i===show.length-1})).join('')}`
    +(!tail?'':shut?`<button class="sess kid last fams" data-fam="${esc(famKey(s))}" aria-expanded="false">${part(n.need,calm('wait'),n.need>1?'need you':'needs you')}${part(n.work,calm('work'),'working')}${part(n.done,calm('done'),'finished')}${part(n.idle,'','resting')}${part(q,svg('planned'),'up next')}${part(plans.length-q,q?'':svg('planned'),'planned')}</button>`
      :plans.map((p,i)=>planRow(p,{kid:true,last:i===plans.length-1})).join(''))+'</div>'}
// Of a project's quiet sessions the three newest show; what works, is unread, pinned or open always does.
const RESTING=3;
function groupRows(k,l){
  l=[...l].sort((a,b)=>pinned(b)-pinned(a));
  let vis=l.filter((s,i)=>i<RESTING||s.status!=='idle'||s.unread||leftOver(s)||pinned(s)||DRAFTS.has(s.id)||s.id===V.renaming||(!V.isNew&&s.id===V.sel));
  const need=new Set(vis);for(const s of need){const up=s.of&&l.find(x=>x.id===s.of);if(up)need.add(up)}vis=l.filter(s=>need.has(s));const m=l.length-vis.length;
  // a session started from another one of these stands under it, and brings it along when it would rest
  const L=V.more[k]?l:vis,kidOf=s=>{let p=s;for(let i=0;i<9&&p?.of;i++){const up=L.find(x=>x.id===p.of);if(!up)break;p=up}return p!==s?p.id:null};
  const top=L.filter(s=>!kidOf(s)).map(s=>[s,L.filter(x=>x!==s&&kidOf(x)===s.id)]);
  return (PHONE?L.map(s=>sessRow(s)):top.map(([s,kids])=>famRows(s,kids,plansNow().filter(p=>p.of&&(p.of===s.id||kids.some(x=>x.id===p.of))&&(p.cwd===k||p.project===s.project))))).join('')+(m?`<button class="smore" data-smore="${esc(k)}">${V.more[k]?'Show fewer':m+' more'}</button>`:'');
}
// Its title is beside its rows, not around them, so it stays on top of the list while they and the projects scroll away under it.
function needsYouPart(need){
  const head=`${svg('need')}<b>Needs you</b>`,n=`<span class="nn">${need.length}</span>`,rows=need.map(s=>sessRow(s,{inbox:true})).join('');
  return PHONE?`<section class="nd"><div class="grp needs">${head}${n}</div>${rows}</section>`:`<button class="grp needs" data-needtop>${head}${svg('up','upa')}${n}</button><section class="nd">${rows}</section>`}
const listUp=()=>$('list').classList.toggle('up',$('list').scrollTop>6);
$('list').addEventListener('scroll',listUp,{passive:true});
function drawList(){
  if(phSw.row){phSw.late=true;return}                         // a row is under a finger
  if(V.dragP||V.holdP)return;                               // a heading is pressed or dragged: drawing now would take it from under the pointer
  $('prog').classList.toggle('on',!A.fresh);$('list').classList.toggle('stale',A.ready&&!A.fresh);
  renUp=false;
  $('newBtn').classList.toggle('on',isHome()&&!V.page);$('newSess').classList.toggle('on',V.isNew&&!V.plan&&!V.toPlan&&!isHome()&&!V.pend&&!V.page);
  renderFoot();
  if(!A.ready){$('list').innerHTML='<div class="none" style="padding:16px">Reading your sessions…</div>';return}
  const need=waiting(),groups=projGroups();
  if(V.compact){drawStrip(need,groups);return}
  if(PHONE&&phQ){fill($('list'),phFound());return}
  const folded=!PHONE&&V.fold.proj,cur=folded&&!V.isNew&&!V.page&&selSession(),inbox=inboxPart();   // folded, the projects still show the session you have open
  const needs=need.length?needsYouPart(need):'';   // before the projects: a name being changed has its box where the session shows first
  const rows=(folded?[]:groups).map(([k,g])=>{
    const shut=!!V.shut[k],mk=groupMark(k,g);
    return `<div class="grp ${shut?'shut':''}" data-grp="${esc(k)}" draggable="${!PHONE}" data-tip-path="${esc(short(k))}">${tile(g.name,'s')}</span><b>${esc(g.name)}</b>${shut?`<small>${g.list.length}</small><span class="sm">${mk}</span>`:''}<span class="fold">${svg(shut?'chev-r':'chev-d')}</span><span class="gnew" data-gnew data-tip="New session in ${esc(g.name)}">${svg('plus')}</span></div>`+(shut?'':PHONE?`<div class="phlst">${groupRows(k,g.list)}</div>`:groupRows(k,g.list));
  }).join('');
  // a panel sets itself apart: only two flat neighbours need the line between them
  const line=folded&&(needs||inbox)&&!inbox.endsWith(SECEND)?'<hr class="shr">':'';
  fill($('list'),(needs+inbox+(PHONE||!groups.length?rows:line+secPart(secHead('proj','Projects',svg('folder'),groups.length,!folded),rows,!folded))
    +(folded?cur&&cur.status!=='wait'&&!fins().includes(cur)&&!(V.fold.work===false&&worksOn(cur))?sessRow(cur):'':''))||`<div class="none inbox0">Nothing here.<br>Find has the sessions that are done.</div>`);
  breathe($('list'));listUp();
  if(V.fly)flyOff();
  if(phSw.id)phSwOpen(phSw.id);
}
const groupMark=(k,g)=>g.list.some(worksOn)?calm('work','g:'+k):g.list.some(s=>s.unread)?calm('done','g:'+k):'';
// The inbox under "Needs you": what has finished and you have not seen, what is planned, what works. Only what asks for you
// is loud; Planned and Working are one line each until you open them (design/round143.html).
const upNow=()=>(A.plans||[]).filter(p=>!p.sid&&p.q).sort((a,b)=>a.q-b.q);
const plansNow=()=>[...upNow(),...(A.plans||[]).filter(p=>!p.sid&&!p.q).sort((a,b)=>(a.when==='later')-(b.when==='later')||b.at-a.at)];
const planNow=()=>V.isNew&&V.plan?(A.plans||[]).find(p=>p.id===V.plan)||null:null;
// The one you opened from Finished stays there while you look at it, so the list does not move under the pointer.
const fins=()=>A.sessions.filter(s=>s.status==='idle'&&!s.busy&&!s.done&&(s.unread||V.finSel===s.id&&!V.isNew&&V.sel===s.id)).sort((a,b)=>b.mts-a.mts);
const secHead=(k,t,ic,n,open)=>`<button class="grp sec" data-sec="${k}" aria-expanded="${!!open}"><span class="sm">${ic}</span><b>${t}</b><small>${n}</small><span class="chv">${svg('chev-r')}</span></button>`;
// An open section is a panel around its heading and rows, a closed one a flat line (design/round152.html). The phone has its own cards.
const SECEND='</section>',secPart=(head,rows,open)=>open&&!PHONE?`<section class="opensec">${head}${rows}${SECEND}`:head+(open?rows:'');
// Planned: its name opens the page, its arrow the list under it.
const planSec=(n,open)=>`<div class="grp sec two ${V.page==='plans'?'on':''}"><button class="secn" data-plans><span class="sm">${svg('planned')}</span><b>Planned</b><small>${n}</small></button><button class="chv" data-sec="plan" aria-expanded="${!!open}" aria-label="${open?'Fold':'List'} what is planned">${svg('chev-r')}</button></div>`;
const planRow=(p,o={})=>`<button class="sess idle ${o.kid?'quiet kid'+(o.last?' last':''):''} ${V.plan===p.id&&V.isNew&&!V.page?'sel':''}" data-plan="${p.id}"><span class="sm">${o.kid?svg('planned'):tile(p.project)+'</span>'}</span><span class="txt"><span class="l1"><b>${esc(p.name)}</b>${p.from&&!o.kid?`<i class="lw" data-tip="From ${esc(p.from)}">${svg('from')}</i>`:''}<time>${p.q?'Up next':o.kid?'Planned':ago(p.at)}</time></span></span></button>`;
const PLANROWS=4;
function planPart(fly){const l=plansNow();return l.slice(0,PLANROWS).map(planRow).join('')+(fly||l.length>PLANROWS?`<button class="smore" data-plans>${l.length>PLANROWS?`All ${l.length}`:'Open the Planned page'}</button>`:'')}
function inboxPart(){
  const f=PHONE?[]:fins(),p=plansNow(),w=PHONE?[]:A.sessions.filter(s=>worksOn(s)&&!s.done).sort((a,b)=>b.mts-a.mts),o=k=>V.fold[k]===false;
  return (f.length?`<div class="grp sec fin"><span class="sm">${calm('done','fin')}</span><b>Finished</b><small>${f.length}</small></div>`+f.map(s=>sessRow(s,{inbox:true})).join(''):'')
    +(p.length?secPart(planSec(p.length,o('plan')),PHONE?`<div class="phlst">${planPart()}</div>`:planPart(),o('plan')):'')
    +(w.length?secPart(secHead('work','Working',calm('work','sec'),w.length,o('work')),o('work')?w.map(s=>sessRow(s,{inbox:true})).join(''):'',o('work')):'')}
function foldSec(k){V.fold[k]=k==='proj'?!V.fold.proj:V.fold[k]===false;localStorage.setItem('ww.fold',JSON.stringify(V.fold));renderList()}
// Compact: a bell for what needs you and a tile per project, each with its count; a click lists the sessions beside it.
function drawStrip(need,groups){
  const cur=!V.isNew&&!V.page&&selSession(),btn=(k,cls,inner,n,label)=>`<button class="ptile ${cls} ${V.fly===k?'open':''}" data-fly="${esc(k)}"${V.fly===k?'':` data-tip="${esc(label)}"`} aria-label="${esc(label)}">${inner}${n?`<u>${n}</u>`:''}</button>`;
  const inb=stripSets().filter(x=>x[0]!=='need'&&x[3].length);
  fill($('list'),(need.length?btn('need','nd',svg('need'),need.length,'Needs you'):'')+inb.map(([k,t,ic,l])=>btn(k,'qu '+(k==='plan'?'pln':k),ic,l.length,t)).join('')+((need.length||inb.length)&&groups.length?'<i class="tsep"></i>':'')+groups.map(([k,g])=>btn(k,cur&&cur.status!=='wait'&&projKey(cur)===k?'here':'',
    `${tile(g.name)}</span>${groupMark(k,g)}`,0,g.name)).join(''));
  breathe($('list'));
  drawFly(need,groups);
}
const stripSets=()=>[['need','Needs you',svg('need'),waiting()],['fin','Finished',svg('check'),fins()],['plan','Planned',svg('planned'),plansNow()],['work','Working',calm('work','strip'),A.sessions.filter(s=>worksOn(s)&&!s.done)]];
function drawFly(need,groups){
  if(!V.fly)return;
  const at=[...$('list').querySelectorAll('[data-fly]')].find(b=>b.dataset.fly===V.fly),g=groups.find(x=>x[0]===V.fly)?.[1];if(!at)return flyOff();
  const f=$('cfly'),top=f.scrollTop,set=stripSets().find(x=>x[0]===V.fly),plus=set?'':`<span class="gnew" data-gnew data-tip="New session in ${esc(g.name)}">${svg('plus')}</span>`;
  cardOff();f.innerHTML=`<div class="grp ${V.fly==='need'?'needs':''}" data-flyhead>${set?set[2]:tile(g.name,'s')+'</span>'}<b>${set?set[1]:esc(g.name)}</b>${plus}</div>`+(V.fly==='plan'?planPart(true):(set?set[3]:g.list).map(s=>sessRow(s,{inbox:!!set})).join(''));
  f.hidden=false;breathe(f);const r=at.getBoundingClientRect();f.style.left=r.right+10+'px';f.style.top=Math.max(8,Math.min(r.top-6,innerHeight-f.offsetHeight-8))+'px';f.scrollTop=top}
function flyOff(){if(!V.fly)return;V.fly=null;$('cfly').hidden=true;$('list').querySelector('.ptile.open')?.classList.remove('open')}
document.addEventListener('pointerdown',e=>{if(V.fly&&!e.target.closest('#cfly,#smenu,[data-fly]'))flyOff()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')flyOff()});
const listClick=e=>{
  const fl=e.target.closest('[data-fly]');if(fl){hideTip();const k=fl.dataset.fly;if(V.fly===k)flyOff();else{V.fly=k;renderList()}return}
  if(e.target.closest('[data-needtop]'))return $('list').scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
  const sc=e.target.closest('[data-sec]'),pl=e.target.closest('[data-plan]');
  if(sc)return foldSec(sc.dataset.sec);if(pl){flyOff();return openPlan(pl.dataset.plan)}if(e.target.closest('[data-plans]')){flyOff();return plansOpen()}
  const fm=e.target.closest('[data-fam]');if(fm){e.stopPropagation();hideTip();const k=fm.dataset.fam;V.fam.has(k)?V.fam.delete(k):V.fam.add(k);localStorage.setItem('ww.fam',JSON.stringify([...V.fam]));return renderList()}
  const g=e.target.closest('[data-grp]'),b=e.target.closest('[data-id]');
  if(e.target.closest('[data-gnew]')){e.stopPropagation();hideTip();const k=g?g.dataset.grp:V.fly;flyOff();startSession(k)}
  else if(e.target.closest('[data-smore]')){const k=e.target.closest('[data-smore]').dataset.smore;if(V.more[k])delete V.more[k];else V.more[k]=1;localStorage.setItem('ww.more',JSON.stringify(V.more));renderList()}
  else if(g){V.shut[g.dataset.grp]=!V.shut[g.dataset.grp];localStorage.setItem('ww.shut',JSON.stringify(V.shut));renderList()}
  else if(b&&!b.classList.contains('ren')){
    const s=A.sessions.find(x=>x.id===b.dataset.id);cardOff();
    if(e.target.closest('[data-done]')){e.stopPropagation();closePops();hideTip();setDone(s,!s.done)}
    else{flyOff();openSession(s.id)}
  }
};
$('list').onclick=$('cfly').onclick=listClick;
// Dragging a project's heading moves the project: above the one you drop it on when it goes up, below it when it goes down.
{const L=$('list'),heads=()=>[...L.querySelectorAll('.grp[data-grp]')];
  const over=e=>{let el=e.target.closest?.('#list .opensec>*');while(el&&!el.dataset.grp)el=el.previousElementSibling;return el};
  const clear=()=>L.querySelectorAll('.dropa,.dropb').forEach(x=>x.classList.remove('dropa','dropb'));
  L.addEventListener('pointerdown',e=>{if(e.button===0&&e.pointerType!=='touch'&&e.target.closest?.('.grp[data-grp]'))V.holdP=true});
  addEventListener('pointerup',()=>{if(V.holdP){V.holdP=false;setTimeout(renderList)}},true);addEventListener('pointercancel',()=>{V.holdP=false},true);addEventListener('blur',()=>{V.holdP=false});
  L.addEventListener('dragstart',e=>{const g=e.target.closest?.('.grp[data-grp]');if(!g)return;hideTip();V.dragP=g.dataset.grp;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',g.querySelector('b').textContent);g.classList.add('dragging')});
  L.addEventListener('dragover',e=>{if(!V.dragP)return;e.preventDefault();e.dataTransfer.dropEffect='move';clear();const to=over(e);if(!to||to.dataset.grp===V.dragP)return;
    const h=heads(),down=h.findIndex(x=>x.dataset.grp===V.dragP)<h.indexOf(to);
    if(!down)return to.classList.add('dropa');
    let end=to;while(end.nextElementSibling&&!end.nextElementSibling.dataset.grp)end=end.nextElementSibling;end.classList.add('dropb')});
  L.addEventListener('drop',e=>{const from=V.dragP;if(!from)return;e.preventDefault();const to=over(e)?.dataset.grp,h=heads().map(x=>x.dataset.grp);V.dragP=null;
    if(to&&to!==from){const down=h.indexOf(from)<h.indexOf(to),all=[...new Set([...h.filter(k=>!(A.prefs?.projectOrder||[]).includes(k)),...(A.prefs?.projectOrder||[])])].filter(k=>k!==from);
      all.splice(all.indexOf(to)+(down?1:0),0,from);A.prefs={...A.prefs,projectOrder:all};
      api('settings',{projectOrder:all}).then(p=>{A.prefs=p;renderList()}).catch(err=>oops(err.message))}
    renderList()});
  L.addEventListener('dragend',()=>{V.dragP=null;renderList()})}

// The foot: the profile this conversation runs on (or a new session would), how much of its 5 hours is used and when they
// start over; the week instead when that is the one near its end. A click opens the profiles in Settings.
function renderFoot(){
  const el=$('fLim'),p=profile(V.isNew?V.profile||A.next:curProfile())||A.profiles[0];el.hidden=!p;if(!p)return;
  const wk=(p.d7||0)>=80&&(p.d7||0)>(p.h5||0),v=wk?p.d7:p.h5,at=wk?p.r7:p.r5,full=v>=100;
  el.className='flim '+lvl(v??0);el.dataset.prof=p.name;
  el.innerHTML=`<svg class="rg2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/>${v?`<circle cx="12" cy="12" r="9.5" pathLength="100" stroke-dasharray="${Math.min(100,v)} 100"/>`:''}</svg><span><b>${esc(p.name)}</b><small>${v==null?'Not read yet':`${v}%${wk?' of the week':''}${at?` · <i>${full?'clears':'resets'} in </i>${until(at)}`:''}`}</small></span>`;
  el.dataset.tip=`5 hours ${p.h5==null?'not read yet':p.h5+'%'} · 7 days ${p.d7==null?'not read yet':p.d7+'%'}`;el.dataset.tipD='Opens the profiles.';fitFoot()}
// Where "resets in 2h" would be cut off, only the time stays.
function fitFoot(){const el=$('fLim'),t=el.querySelector('small');if(!t)return;el.classList.remove('brief');el.classList.toggle('brief',t.scrollWidth>t.clientWidth)}
new ResizeObserver(fitFoot).observe($('fLim'));
$('fLim').onclick=()=>{hideTip();openSettings(STABS.indexOf('Profiles'))};

// The card beside a session you point at, in the sidebar, on Home or the Wall: what it said or wants, where it works, and what is not
// committed there. A command, or one question with a few answers, is answered right here.
const CARD={id:null,want:null,on:0,off:0};
function cardOff(){clearTimeout(CARD.on);clearTimeout(CARD.off);CARD.want=null;if(!CARD.id)return;CARD.id=null;$('scard').hidden=true}
function cardPaint(){
  const s=A.sessions.find(x=>x.id===CARD.id);if(!s)return cardOff();
  const [a,acts]=askBits(s,true),w=H.d?.words?.[s.id],u=(H.d?.uncommitted||[]).find(u=>u.sessionId===s.id||(treeOf(s)?u.worktree===treeOf(s)&&u.root===s.root:u.cwd===s.top)),t=treeOf(s);
  const say=s.status==='work'?s.line:s.status==='wait'?s.line:w?.text||s.say||'';
  const rows=[t&&['Worktree',svg('tree')+esc(t)],s.branch&&['Branch',svg('branch')+esc(s.branch)],u&&['Changes',plural(u.count,'file')+' not committed'],s.profile&&A.profiles.length>1&&['Profile',esc(s.profile)]].filter(Boolean);
  $('scard').dataset.sid=s.id;$('scard').innerHTML=`<h3>${esc(s.title)}</h3>${a||(say?`<p>${esc(say)}</p>`:'')}${rows.length?`<dl>${rows.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`:''}${acts}`;askSeen();
}
function cardOn(id,el){
  if(PHONE||V.renaming||V.menuFor||V.dragP)return;CARD.id=id;hideTip();if(!(Date.now()-H.at<60000))loadHome();cardPaint();if(!CARD.id)return;
  const c=$('scard'),b=el.getBoundingClientRect();c.hidden=false;
  const x=b.right+10+c.offsetWidth<=innerWidth-8?b.right+10:Math.max(8,b.left-c.offsetWidth-10);
  if(el.classList?.contains('wlcard')){c.style.left=Math.max(8,Math.min(b.left,innerWidth-c.offsetWidth-8))+'px';c.style.top=Math.max(8,b.top-c.offsetHeight-8)+'px';return}
  c.style.left=x+'px';c.style.top=Math.max(8,Math.min(b.top,innerHeight-c.offsetHeight-8))+'px'}
{const at=e=>{const el=e.target.closest?.('.sess[data-id]:not(.ren),.hr[data-sid],.wlcard[data-id]');return el&&[el.dataset.id||el.dataset.sid,el]};
  for(const el of [$('list'),$('cfly'),$('dash'),$('wlDock')]){
    // a row that slid under a pointer that rests opens nothing, until the pointer moves
    const over=e=>{if(e.pointerType==='touch'||e.buttons)return;const h=at(e);clearTimeout(CARD.on);CARD.still=!!h&&CARD.id!==h[0]&&CARD.at!==h[0]&&e.type==='pointerover'&&e.clientX===CARD.x&&e.clientY===CARD.y;if(!CARD.still)CARD.at=h?h[0]:null;   // `at`: the row it moved onto, also when that is drawn anew

      if(!h||e.target.closest('.sact,[data-tip]')){if(CARD.id)CARD.off=setTimeout(cardOff,120);return}
      clearTimeout(CARD.off);if(CARD.still){if(CARD.id)CARD.off=setTimeout(cardOff,120);return}if(CARD.id===h[0])return;CARD.on=setTimeout(()=>{const now=[...document.querySelectorAll(`.sess[data-id="${h[0]}"],.hr[data-sid="${h[0]}"],.wlcard[data-id="${h[0]}"]`)].find(x=>x.matches(':hover'));if(now)cardOn(h[0],now)},CARD.id?60:450)};
    el.addEventListener('pointerover',over);el.addEventListener('pointermove',e=>{if(CARD.still&&(e.clientX!==CARD.x||e.clientY!==CARD.y))over(e)});
    el.addEventListener('pointerleave',()=>{CARD.at=null;clearTimeout(CARD.on);clearTimeout(CARD.off);CARD.off=setTimeout(cardOff,160)})}
  document.addEventListener('pointermove',e=>{CARD.x=e.clientX;CARD.y=e.clientY},{passive:true});
  $('scard').addEventListener('pointerenter',()=>{clearTimeout(CARD.off);clearTimeout(CARD.on)});$('scard').addEventListener('pointerleave',()=>{CARD.off=setTimeout(cardOff,160)});
  $('list').addEventListener('scroll',cardOff,{passive:true});document.addEventListener('keydown',e=>{if(e.key==='Escape')cardOff()});
  $('scard').onclick=e=>{const s=A.sessions.find(x=>x.id===CARD.id);if(!s)return;const b=e.target.closest('[data-nact],[data-nopt]');
    if(b){answerHere(s,b).finally(cardOff);cardPaint()}else if(e.target.closest('[data-nopen]')){cardOff();inWall()?wallShow(s.id):openSession(s.id)}}}

/* ---------- session actions: rename, open elsewhere, archive, delete ---------- */
function openMenu(id,x,y){
  const s=A.sessions.find(z=>z.id===id);if(!s)return;
  closePops();V.menuFor=id;
  const m=$('smenu');
  cardOff();m.innerHTML=`<button data-do="pin">${svg('pin')}${pinned(s)?'Unpin':'Pin'}</button><button data-do="rename">${svg('pencil')}Rename</button><button data-do="code">${svg('code')}Open in VS Code</button><button data-do="term">${svg('term')}Open in terminal</button>${s.id===V.sel&&srvHere()?.conf?.names?.length?`<button data-do="serve">${svg('server')}Start servers</button>`:''}<button data-do="copyid" data-tip="${s.id}">${svg('copy')}Copy session ID<span class="k">${s.id.slice(0,8)}</span></button><button data-do="report">${svg('flag')}Report a problem…</button><hr>${swatches(s)}<hr><button data-do="done">${svg(s.done?'refresh':'check')}${s.done?'Reopen':'Mark done'}</button><button class="hot" data-do="delete">${svg('trash')}Delete</button>`;
  m.hidden=false;m.style.left=Math.max(4,Math.min(x,innerWidth-m.offsetWidth-8))+'px';m.style.top=Math.max(4,Math.min(y,innerHeight-m.offsetHeight-8))+'px';
  document.querySelector(`.sess[data-id="${id}"]`)?.classList.add('mopen');
}
$('list').oncontextmenu=$('cfly').oncontextmenu=e=>{const b=e.target.closest('.sess[data-id]');if(!b||b.classList.contains('ren'))return;e.preventDefault();openMenu(b.dataset.id,e.clientX,e.clientY)};
$('smenu').onclick=e=>{
  e.stopPropagation();const b=e.target.closest('[data-do]'),s=A.sessions.find(x=>x.id===V.menuFor);
  const c=e.target.closest('[data-setcol]');if(c&&s){hideTip();closePops();return setCol(s,c.dataset.setcol)}
  if(b?.dataset.do==='copyid'&&s)return copyId(b,s);
  closePops();if(!b||!s)return;
  sessAct(b.dataset.do,s);
};
// The name and the colour in one small box: from the tile in a session's header, and a right click on a card of the Wall.
// A colour shows at once; the name is kept on Enter or a click elsewhere, not on Escape.
let NC=null;
function nameBox(s,at){
  closePops();hideTip();NC=s.id;const m=$('ncol');
  m.innerHTML=`<input id="ncIn" maxlength="120" value="${esc(s.title)}" autocomplete="off" spellcheck="false" aria-label="Session name">${swatches(s)}`;m.hidden=false;
  const r=at.getBoundingClientRect(),h=m.offsetHeight;m.style.left=Math.max(8,Math.min(r.left-4,innerWidth-m.offsetWidth-8))+'px';m.style.top=(r.bottom+10+h>innerHeight-8?Math.max(8,r.top-h-8):r.bottom+10)+'px';
  $('ncIn').focus();$('ncIn').select()}
function nameBoxOff(save){
  if(!NC)return;const s=A.sessions.find(x=>x.id===NC),n=$('ncIn').value.replace(/\s+/g,' ').trim();NC=null;$('ncol').hidden=true;
  if(save&&s&&n&&n!==s.title){s.title=n;render();if(inWall())renderWall();api(`sessions/${s.id}/rename`,{title:n}).catch(e=>oops(e.message))}}
$('ncol').onclick=e=>{e.stopPropagation();const c=e.target.closest('[data-setcol]'),s=A.sessions.find(x=>x.id===NC);if(!c||!s)return;
  hideTip();setCol(s,c.dataset.setcol);for(const b of $('ncol').querySelectorAll('[data-setcol]')){const on=b===c;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}};
$('ncol').onkeydown=e=>{if(e.key==='Escape'||e.key==='Enter'&&e.target.id==='ncIn'){e.preventDefault();e.stopPropagation();nameBoxOff(e.key==='Enter');if(!V.isNew&&!inWall())$('input').focus()}};
document.addEventListener('pointerdown',e=>{if(NC&&!e.target.closest('#ncol,#hTile'))nameBoxOff(true)},true);
addEventListener('blur',()=>setTimeout(()=>{if(NC&&document.activeElement?.tagName==='IFRAME')nameBoxOff(true)},0));   // a click into a pane of the Wall
$('hTile').onclick=e=>{e.stopPropagation();const s=selSession();if(!s||V.isNew)return;NC?nameBoxOff(true):nameBox(s,$('hTile'))};
$('wall').addEventListener('contextmenu',e=>{const c=e.target.closest('.wlcard[data-id]'),s=c&&A.sessions.find(x=>x.id===c.dataset.id);if(s){e.preventDefault();nameBox(s,c)}});
// The session's ID, to name it to an agent: Claude Code keeps it as ~/.claude/projects/<folder>/<id>.jsonl. The row says
// Copied for a moment, then the menu closes.
function copyId(b,s){hideTip();Promise.resolve(copyText(s.id)).then(()=>{b.innerHTML=svg('check')+'Copied'+`<span class="k">${s.id.slice(0,8)}</span>`;b.classList.add('ok');setTimeout(closePops,700)}).catch(()=>oops("Couldn't copy the session ID"))}
function sessAct(d,s){
  const fail=err=>oops(err.message);
  if(d==='report')return openReport(s.id);
  if(d==='rename'){flyOff();if(V.compact)setSide('full');V.renaming=s.id;V.renameText=s.title;V.caret=s.title.length;renderList();$('renIn')?.select()}
  else if(d==='code')api('open-editor',{sessionId:s.id}).catch(fail);
  else if(d==='term')api(`sessions/${s.id}/terminal`,{}).catch(fail);
  else if(d==='done')setDone(s,!s.done);
  else if(d==='pin')setPin(s,!pinned(s));
  else if(d==='serve')srvPopOpen();
  else askDelete(s);
}
// When the session you are looking at goes away, show the next one that needs you, so you can work down the list.
function leave(id){if(PANE)return UP.close(window);if(inWall()&&wallPane(id))return wallDrop(id);if(V.isNew||V.sel!==id)return render();const rest=A.sessions.filter(s=>s.id!==id&&!s.done),n=waiting().find(s=>s.id!==id)||rest.find(s=>s.unread)||rest[0];n?openSession(n.id):newSession()}
async function setDone(s,on){
  if(!s)return;if(PANE)return UP.done(s.id,on);const here=!V.isNew&&V.sel===s.id||!!wallPane(s.id);
  try{await api(`sessions/${s.id}/done`,{on})}catch(e){return oops(e.message)}
  s.done=on;s.unread=false;on?leave(s.id):render();if(on)doneNotice(s,here);else doneBack(s.id)
}
// A session's folder: the top of the checkout or worktree it works in, as the servers are filed.
const sessTop=s=>s.top||s.cwd||null;
// The servers marking a session done can stop: those it started or that run in its folder, started by Workwood or an
// agent (not yours from a terminal), that no other session still in the inbox uses (works in their folder, or started them).
function doneServers(s){
  const top=sessTop(s),others=A.sessions.filter(x=>x.id!==s.id&&!x.done);
  return srvAll().filter(v=>srvUp(v)&&!v.setup&&v.who!=='you'&&(srvSess(v)?.id===s.id||v.top===top)
    &&!others.some(x=>srvSess(v)?.id===x.id||sessTop(x)===v.top))}
/* ---------- notices (design/round146.html): one place, one card at a time ----------
   Whatever wants to tell you something passes through here and never says where it stands. What waits for you (an update)
   has a row above the sidebar's foot, #slot, and the list makes room for it; what is brief (Done, with Undo) takes that
   same spot, #ntc, or its own on the Wall, the phone and beside the compact sidebar. The newest brief one shows; what it
   covers comes back with the time it had left, and an edge behind the card tells that something is there. */
const NT={l:[],run:null,at:0,t:0,over:false,hold:false,open:false};   // l: brief ones, the newest last; hold: the pointer is on what waits, so nothing takes its place
const ntRow=(n,b)=>`<div class="nrow${n.d?'':' long'}"${n.id?` id="${n.id}" data-k="${n.k}"`:''}><p${n.tip?` data-tip="${esc(n.tip)}"`:''}><b>${esc(n.t)}</b>${n.d?`<small${n.warn?` class="${n.warn}"`:''}>${esc(n.d)}</small>`:''}</p>${b}</div>`;
// key: a later one of the same key takes its place; t, d: its two lines (without d, t may run over a few); b: [{k,t,p,go}]
function notice(n){ntPause();NT.l=NT.l.filter(x=>x.key!==n.key).slice(-2);NT.l.push({...n,left:n.ms||8000});drawNotices()}
function ntDrop(key){if(!NT.l.some(x=>x.key===key))return;ntPause();if(NT.l.at(-1).key===key)NT.over=false;NT.l=NT.l.filter(x=>x.key!==key);drawNotices()}
function ntPause(){const n=NT.run;if(!n)return;clearTimeout(NT.t);NT.run=null;n.left-=performance.now()-NT.at}
function ntRun(){const n=NT.l.at(-1);if(!n||NT.run===n||NT.over||NT.hold)return;ntPause();NT.run=n;NT.at=performance.now();NT.t=setTimeout(()=>ntDrop(n.key),Math.max(n.left,0))}
function drawNotices(){
  if(!inWall()&&NT.l.some(x=>x.wall)){ntPause();NT.l=NT.l.filter(x=>!x.wall)}   // what the Wall said goes with it
  // what waits: one row, however many there are; Show opens them all, and one under way is on its own
  const w=[updNt(),ccNt()].filter(Boolean),sl=$('slot'),going=w.find(x=>x.k==='going');if(w.length<2)NT.open=false;if(!w.length)NT.hold=false;
  const L=going?[going]:w,h=!w.length?'':L.length>1&&!NT.open?ntRow({t:`${L.length} updates`,d:'Workwood and Claude Code'},'<button class="nb p" data-nopen>Show</button>'):L.map(x=>ntRow(x,x.b)).join('');
  sl.hidden=!h;if(!sl.firstChild)sl.innerHTML='<div class="ncard"></div>';fill(sl.firstChild,h);
  const n=NT.hold?null:NT.l.at(-1),el=$('ntc');sl.classList.toggle('under',!!n&&!V.compact&&!inWall());
  el.hidden=!n;if(!n){fill(el,'');return}
  fill(el,ntRow(n,(n.b||[]).map(b=>`<button class="nb ${b.p?'p':''}" data-nb="${b.k}">${esc(b.t)}</button>`).join('')));
  el.classList.toggle('over',NT.l.length>1||(!V.compact&&!inWall()&&sl.offsetHeight>0));ntRun()}
$('ntc').onclick=e=>{const b=e.target.closest('[data-nb]'),n=NT.l.at(-1);if(b&&n)n.b.find(x=>x.k===b.dataset.nb)?.go(b)};
// A mouse resting on a card keeps it there: a brief one stays, and one that waits is not covered just as you reach for it.
$('ntc').onpointerenter=e=>{if(e.pointerType==='mouse'){NT.over=true;ntPause()}};
$('ntc').onpointerleave=()=>{if(!NT.over)return;NT.over=false;const n=NT.l.at(-1);if(n)n.left=Math.max(n.left,3000);ntRun()};
$('slot').onpointerenter=e=>{if(e.pointerType==='mouse'&&!NT.l.length)NT.hold=true};
$('slot').onpointerleave=()=>{if(NT.hold){NT.hold=false;drawNotices()}};
$('slot').onclick=e=>{const b=e.target.closest('[data-u],[data-c],[data-nopen]');if(!b)return;hideTip();if(b.dataset.u)updAct(b.dataset.u);else if(b.dataset.c)ccAct(b.dataset.c);else{NT.open=true;drawNotices()}};
document.addEventListener('pointerdown',e=>{if(NT.open&&!e.target.closest('#slot')){NT.open=false;drawNotices()}});
// Marked done, with Undo. Those done one after another count up in one card, and Undo brings them all back. Servers they
// leave that no other session uses are named, with Stop.
function doneNotice(s,here){
  const was=NT.l.find(x=>x.key==='done'),of=[...(was?.of||[]).filter(x=>x.id!==s.id),{id:s.id,title:s.title,here}],srv=[...(was?.srv||[])];
  for(const v of doneServers(s))if(!srv.some(x=>x.top===v.top&&x.id===v.id))srv.push(v);
  sayDone(of,srv.filter(v=>srvAll().some(x=>x.top===v.top&&x.id===v.id&&srvUp(x))))}
function sayDone(of,srv,d){
  const n=srv.length,name=v=>v.name+(v.ports?.length?' :'+v.ports[0]:''),back=of.length>1?`${of.length-1} more`:'';
  NT.open=false;
  notice({key:'done',of,srv,ms:n?15000:8000,t:of.length>1?`${of.length} sessions done`:of[0].title,
    d:d||(n>1?`${n} servers still run`:n?`${name(srv[0])} still runs`:back?`${of.at(-1).title} and ${back}`:'Done'),
    tip:n?`${srv.map(name).join(', ')}: used by no other session`:of.map(x=>x.title).join('\n'),
    b:[...(n?[{k:'stop',t:'Stop',p:1,go:async b=>{b.disabled=true;
      const bad=(await Promise.all(srv.map(v=>api('servers/stop',{top:v.top,id:v.id}).then(()=>null,err=>err.message)))).filter(Boolean);
      const now=NT.l.find(x=>x.key==='done');if(bad.length){b.disabled=false;return oops(bad[0])}
      if(now)sayDone(now.of,now.srv.filter(v=>!srv.includes(v)),n>1?'Servers stopped':'Server stopped')}}]:[]),
     {k:'undo',t:'Undo',go:async()=>{ntDrop('done');
      const L=of.map(x=>[A.sessions.find(y=>y.id===x.id),x.here]).filter(x=>x[0]);for(const [x] of L)await setDone(x,false);
      const open=L.filter(([x,h])=>h&&!x.done);for(const [x] of inWall()?open:open.slice(0,1))openSession(x.id)}}]})}
// One of them brought back another way (Reopen, Ctrl+D): it is no longer counted.
function doneBack(id){const n=NT.l.find(x=>x.key==='done');if(!n?.of.some(x=>x.id===id))return;const of=n.of.filter(x=>x.id!==id);of.length?sayDone(of,n.srv):ntDrop('done')}
function endRename(save){
  const s=A.sessions.find(x=>x.id===V.renaming),name=V.renameText.replace(/\s+/g,' ').trim();V.renaming=null;
  if(save&&s&&name&&name!==s.title){s.title=name;api(`sessions/${s.id}/rename`,{title:name}).catch(e=>oops(e.message))}
  render();
}
$('list').addEventListener('input',e=>{if(e.target.id==='renIn'){V.renameText=e.target.value;V.caret=e.target.selectionStart}});
$('list').addEventListener('keydown',e=>{if(e.target.id!=='renIn')return;if(e.key==='Enter'){e.preventDefault();endRename(true)}else if(e.key==='Escape'){e.stopPropagation();endRename(false)}});
$('list').addEventListener('focusout',e=>{if(e.target.id==='renIn'&&!drawing&&V.renaming)endRename(true)});
function askDelete(s){
  $('ask').innerHTML=`<h3>Delete this session?</h3><p><b>${esc(s.title)}</b> and its whole history will be removed from this computer, for every profile. This cannot be undone.</p><div class="qrow"><button class="qbtn" data-no>Cancel</button><button class="qbtn danger" data-yes="${s.id}">Delete</button></div>`;
  $('dim').hidden=false;$('ask').querySelector('[data-no]').focus();
}
$('dim').onclick=async e=>{
  const y=e.target.closest('[data-yes]');
  const bc=e.target.closest('[data-brclear]');
  if(bc){bc.disabled=true;try{BRD=(await api('browser/clear',{project:bc.dataset.brclear||null})).projects;renderSettings()}catch(err){oops(err.message)}$('dim').hidden=true;return}
  if(!y){if(e.target===$('dim')||e.target.closest('[data-no]'))$('dim').hidden=true;return}
  const id=y.dataset.yes;y.disabled=true;
  try{await api(`sessions/${id}/delete`,{});A.sessions=A.sessions.filter(s=>s.id!==id);$('dim').hidden=true;leave(id)}
  catch(err){$('dim').hidden=true;oops(err.message)}
};
$('wallBtn').onclick=()=>{if(V.page)srvPageOff();setHome('wall')};
$('newBtn').onclick=()=>{H.view='pick';localStorage.setItem('ww.home','pick');newSession();$('scroll').scrollTop=0};
// New session: just the message box and your projects to pick from; what was typed for a new session stays
// (On the Wall it is a pane like any other.)
function startSession(project){inWall()?wallShow('new'):newSession(project,true)}
$('newSess').onclick=()=>startSession();
// The projects it offers under the message box: those of the sidebar, in their order there, and the one picked. The search
// looks through all of them; "Other folder…" opens the menu that also takes a path or makes a folder.
let npQ='';
function renderPick0(){
  const el=$('npick'),on=!PHONE&&V.isNew&&!V.plan&&!V.pend&&!isHome();el.hidden=!on;if(!on){npQ='';el.innerHTML='';return}
  $('hello').hidden=false;$('hello').textContent=helloSay();
  if(!el.firstChild){el.innerHTML=`<header><h2>Projects</h2><label>${svg('search')}<input id="npQ" placeholder="Find a project" aria-label="Find a project" autocomplete="off" spellcheck="false"></label></header><div class="ntl" id="npT"></div>`}
  const h=npTiles();if($('npT').innerHTML!==h)$('npT').innerHTML=h;
}
function npTiles(n=5){
  const at=new Map((A.prefs?.projectOrder||[]).map((k,i)=>[k,i])),q=npQ.trim().toLowerCase(),cur=A.projects.find(p=>p.cwd===V.project);
  let l=A.projects.filter(p=>at.has(p.cwd)).sort((a,b)=>at.get(a.cwd)-at.get(b.cwd));
  if(q)l=[...l,...A.projects.filter(p=>!l.includes(p))].filter(p=>p.name.toLowerCase().includes(q)).slice(0,11);
  else{for(const p of A.projects)if(l.length<3&&!l.includes(p))l.push(p);l=l.slice(0,n);if(cur&&!l.includes(cur))l=[cur,...l.slice(0,n-1)]}
  const last=new Map();for(const s of A.sessions){const k=projKey(s);if(!(last.get(k)>s.mts))last.set(k,s.mts)}
  const about=p=>{const n=(H.d?.uncommitted||[]).filter(u=>u.root===p.cwd).reduce((n,u)=>n+u.count,0),t=last.get(p.cwd);
    return n?plural(n,'file')+' not committed':t?t>=dayStart()?'Used today':t>=dayStart(1)?'Used yesterday':`Used ${ago(t)} ago`:'Not used here yet'};
  return l.map(p=>`<button class="${p===cur?'on':''}" data-np="${esc(p.cwd)}" data-tip-path="${esc(short(p.cwd))}">${tile(p.name)}</span><span><b>${esc(p.name)}</b><small>${about(p)}</small></span></button>`).join('')+`<button class="oth" data-npo>${svg('folder-open')}<span>Other folder…</span></button>`;
}
$('npick').onclick=e=>{const b=e.target.closest('[data-np]');hideTip();
  if(b){V.project=b.dataset.np;render();loadDefaults();$('input').focus()}else if(e.target.closest('[data-npo]')){e.stopPropagation();$('pProject').click()}};
$('npick').oninput=e=>{if(e.target.id==='npQ'){npQ=e.target.value;$('npT').innerHTML=npTiles()}};
$('npick').onkeydown=e=>{if(e.target.id!=='npQ')return;if(e.key==='Enter'){e.preventDefault();$('npT').querySelector('[data-np]')?.click()}else if(e.key==='Escape'&&npQ){e.stopPropagation();npQ=e.target.value='';$('npT').innerHTML=npTiles()}};
document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.shiftKey||e.altKey||e.repeat||e.key.toLowerCase()!=='n'||e.target.closest?.('#xt,#lgx')||PHONE||!$('fdim').hidden||!$('sdim').hidden)return;
  e.preventDefault();startSession()});

// The profile last used in a project: the one that ran its most recent session, if that profile is still here.
const lastProfileIn=cwd=>{const p=A.sessions.filter(s=>(s.root||s.cwd)===cwd&&s.profile).sort((a,b)=>b.mts-a.mts)[0]?.profile;return A.profiles.some(x=>x.name===p)?p:null};
// `plan`: a planned session opened; `toPlan`: a new one written for later, 'next' (Up next), 'soon' or 'later' (saved only when you say so).
function newSession(project,plain=false,plan=null,toPlan=null){
  if(!V.isNew&&R&&!R.done)stopVoice();   // dictation stays with the session it was started in
  if(V.nextMsg)nextBack();keepDraft();const was=draftKey();
  V.plan=plan;V.pEdit=plan&&!A.plans.find(p=>p.id===plan)?.msg.trim()?plan:null;const up=PANE&&!plan&&UP.toPlan();V.toPlan=plan?null:toPlan||up?.to||null;if(up?.cwd)project=up.cwd;V.boxWarn=null;
  resetJump();V.page=null;V.isNew=true;V.plain=plain;V.sel=null;if(was!==draftKey())takeDraft(draftKey());V.pend=null;V.qLocal=[];V.qNow=null;V.place=null;V.skOpen=false;V.q.auto=null;V.items=[];V.run=null;V.context=null;V.used={model:'',effort:'',mode:''};V.last=null;if(V.pick.new){delete V.pick.new.model;delete V.pick.new.effort}V.dismissed=null;V.work=[];V.pv=null;V.full=false;V.br=null;V.ch=null;V.side=null;V.chFile=null;V.chDiff=null;
  V.profile=startProfile()?.name; // every new session starts on your default profile (the global one unless you chose another); the project stays as last chosen
  if(project){V.project=project;V.profile=lastProfileIn(project)||V.profile} // the + on a project in the sidebar
  else V.project=V.project&&A.projects.some(p=>p.cwd===V.project)?V.project:A.projects[0]?.cwd||null;
  {const x=plan&&(A.plans||[]).find(p=>p.id===plan)?.set;if(x){if(profile(x.profile))V.profile=x.profile;V.pick.new={};for(const k of ['model','effort','mode'])if(x[k])V.pick.new[k]=x[k]}V.any=x?.any||(x?.profile?false:null)}   // what was chosen for it
  if(plain&&!PHONE)loadHome();   // for what is not committed, on the project tiles
  if(PANE){V.plain=true;UP.is(window,plan||'new')}cardOff();render();if(PHONE||!isHome())$('input').focus();loadDefaults();H.sig='';homeSoon();
}
// A session as the service has it, and the live events that came while it was being read. The two travel apart, so
// either may arrive first: the events wait until the read has landed, and only those numbered after it are applied,
// so a read taken a moment before a question (or a step, or a message) never hides it again.
const held=new Map();   // session -> {tok, ev}: the read in flight, and the events that came meanwhile
async function readSession(id){
  const h=held.get(id),tok={};held.set(id,{tok,ev:h?h.ev:[]});
  let d;try{d=await api('sessions/'+id)}catch(e){if(held.get(id)?.tok===tok)letGo(id,-1);throw e}
  return held.get(id)?.tok===tok?d:null;   // a newer read of the same session has started: that one counts
}
function letGo(id,seq){const h=held.get(id);held.delete(id);for(const [f,d] of h?.ev||[])if(d.seq>seq)f(d)}
const take=f=>e=>{const d=JSON.parse(e.data),h=held.get(d.sessionId);if(h)h.ev.push([f,d]);else f(d)};
async function openSession(id,sending){
  if(inWall()&&!sending)return wallShow(id);   // from the finder, a notification, a star: it opens beside the others
  if(PANE)UP.is(window,id);
  setTimeout(pcReport,60);   // what this PC shows: what waits for it is not sent
  const from=sending&&V.isNew?id:draftKey(),move=id!==V.sel||V.isNew;   // a new session's first message just went: what you wrote since goes with it
  if(from!==draftKey()&&R?.key===draftKey())R.key=from;   // the new session's box moves to it, and so does dictation into it
  if(move&&R&&!R.done)stopVoice();   // dictation stays with the session it was started in
  if(V.nextMsg)nextBack();   // not sent yet: it stays with the session it was written in
  keepDraft(from);
  if(sending&&V.isNew&&!V.plan&&DRAFTS.delete('new')){draftsMine.add('new');clearTimeout(dT);saveDrafts()}   // it went with the session: the next new one starts empty
  if(!sending)V.pend=null;
  if(V.sel!==id){V.qLocal=[];V.qNow=null}
  resetJump();V.page=null;V.plan=V.toPlan=null;
  if(id!==V.sel||V.isNew)V.finSel=A.sessions.find(s=>s.id===id)?.unread?id:null;
  if(id!==V.sel){V.trayOpen=false;V.br=null;if(V.side==='browser')V.side=null}V.isNew=false;V.sel=id;pcReport();if(move)takeDraft(id);V.place=null;V.ans=null;V.skOpen=false;V.q.auto=null;V.items=[];V.run=null;V.context=null;V.used={model:'',effort:'',mode:''};V.loading=true;V.dismissed=null;V.openTools.clear();V.chAuto.clear();V.filesOpen.clear();V.codeOpen.clear();V.codeShut.clear();V.outOpen.clear();V.outFull.clear();V.cmdAll.clear();V.subAll.clear();V.repAll.clear();V.hd.clear();V.tkText.clear();V.task=null;V.work=[];V.pv=null;V.full=false;V.br=null;V.ch=null;V.side=null;V.chFile=null;V.chDiff=null;
  FD.open=null;V.thread=null;V.handing=null;V.rewound=null;V.rw=null;V.rp=null;V.cont=null;V.older=new Map();V.openE=new Set();V.recap=null;V.recapTab='last';V.hopen.clear();V.olOpen=new Set([id]);
  render();
  let got=null;
  try{const d=await readSession(id);if(!d)return;if(V.sel!==id){held.delete(id);return}got=d;takeWaiting(d,id);V.thread=d.thread||null;V.handing=d.handing||null;V.rewound=d.rewound||null;V.cont=d.continued||null;V.items=d.items;V.costs=d.costs||{};V.br=d.browser||null;brKeep();V.run=d.run;V.context=d.context;V.cut=d.cut;V.work=d.work||[];V.place=d.place||null;V.prs=d.prs||[];ghOpened=true;V.used={model:d.model||'',effort:d.effort||'',mode:d.mode||''};V.def=defOf(d.defaults);freshDef()}
  catch(e){oops(e.message)}
  V.loading=false;render();toBottom(true);loadChanges();
  if(got)letGo(id,got.seq);
  if(V.sel===id&&V.thread){const x=V.thread.sessions[V.thread.sessions.length-1];if(x&&!V.openE.has(x.id))openEarlier(x.id,undefined,true)}   // the session before is open above this one
}

/* ---------- conversation ---------- */
/* ---------- steps: what the agent did, each with its command, how long it took and how it ended ---------- */
// short and relative, the way Claude Code writes it: 0.4s, 48s, 1m 13s, 1h 5m
const sdur=ms=>{const s=Math.max(0,ms)/1000;return s<10?s.toFixed(1)+'s':s<60?Math.floor(s)+'s':s<3600?Math.floor(s/60)+'m '+String(Math.floor(s%60)).padStart(2,'0')+'s':Math.floor(s/3600)+'h '+Math.floor(s%3600/60)+'m'};
const busy=()=>!!V.run&&(V.run.status==='working'||V.run.status==='waiting');
const clockEl=(from,c='')=>`<span class="el live ${c}" data-from="${from}">${sdur(Date.now()-from)}</span>`;
// A shell command, escaped as it is: only the programs it runs and its quoted strings get a colour.
function shellHtml(cmd){
  const re=/('[^']*'?|"(?:[^"\\]|\\.)*"?)|((?:^|&&|\|\||[|;(])[ \t]*)([\w./~+-]+)/g;let h='',i=0,m;
  while((m=re.exec(cmd))){h+=esc(cmd.slice(i,m.index))+(m[1]?`<span class="s">${esc(m[1])}</span>`:`${esc(m[2])}<span class="f">${esc(m[3])}</span>`);i=re.lastIndex}
  return h+esc(cmd.slice(i));
}
// The time a group of steps took, from the first one starting to the last one ending; counting while one still runs.
function stepsTime(tools,live){
  const t=tools.filter(x=>x.start);if(!t.length)return '';
  const from=Math.min(...t.map(x=>x.start));
  if(live&&t.some(x=>!x.end&&!x.state))return clockEl(from);
  const to=Math.max(...t.map(x=>x.end||0));return to>=from?`<span class="el">${sdur(to-from)}</span>`:'';
}
// A step is an item: an icon, what it does in plain words, how long it took and how it ended. The command is a click
// away, never in the way; only one that waits for you shows itself. A chained command is an item for each of its parts
// while it runs, the one running lit (service/now.mjs says which); done, it is one line, and a click has them back.
// A command without a description, in plain words (service/gist.mjs). One that waits for you, or was refused, shows itself; one that failed did not do it.
const gistFor=(x,on)=>!x.gist||x.wait||x.state==='no'?null:on||x.state==='bad'||x.state==='stop'?[x.gist.v,x.gist.w]:[x.gist.p,x.gist.q];
const SIC={read:'file',edit:'pencil',search:'search',web:'globe',run:'term',monitor:'eye',skill:'zap',recall:'history',ask:'chat',plan:'list',todo:'list',agent:'user'};
const stepMark=c=>`<span class="stk1">${c==='run'?'<i></i>':c==='ok'?svg('check'):c==='bad'?svg('x'):''}</span>`;
// One line of it: `key` is what a click opens or closes. The parts, the time and the mark each have a slot of a set width,
// so they stand under each other from line to line; a tag comes before them, in the same place with parts or without.
const itemRow=(c,ic,words,{key,open,tags='',parts='',time='',tip})=>`<div class="sth i-${c}"${key?` role="button" tabindex="0" aria-expanded="${!!open}" data-code="${esc(key)}" data-on="${open?1:''}" data-tip="${tip||(open?'Hide':'Show')+' the command'}"`:''}><span class="sic">${svg(ic)}</span>${words}${tags}${parts?`<span class="stepn">${parts}${svg('chev-r')}</span>`:tags?'<span class="stepn0"></span>':''}${time||'<span class="el"></span>'}${stepMark(c)}</div>`;
function cmdBlock(id,key,cmd,part){const n=cmd.split('\n').length,clip=n>4&&!V.cmdAll.has(key)&&!FD.open?.code.has(id);
  return `<div class="cbk ${clip?'clip':''}"><pre><span class="p">$ </span>${shellHtml(cmd)}</pre><button class="cpy" data-copy="${esc(id)}"${part!=null?` data-part="${part}"`:''} data-tip="Copy" aria-label="Copy">${svg('copy')}</button>${clip?`<button class="more" data-cmdall="${esc(key)}">Show all ${n} lines</button>`:''}</div>`}
// The parts that have a line: a small one (a look at a file, a wait) only once it was seen to take time.
const partsShown=x=>x.parts.filter(p=>!p.minor||p.s).length;
const partCmd=(x,i)=>x.cmd.slice(...x.parts[i].r).trim();
const took=(from,to)=>`<span class="el ${to-from>30000?'slow':''}">${sdur(to-from)}</span>`;
// Which part it stopped at: the one still running as the command ended, when nothing after it could have run and failed instead.
const partAt=x=>{const k=x.parts?x.parts.findIndex(p=>p.s&&!p.e):-1;return k>=0&&(x.state==='stop'||x.state==='bad'&&x.parts.slice(k).every(p=>p.n))?k:-1};
function partsHtml(x,on,tags,after=''){   // `after`: what goes under the part that runs, or that it stopped at
  const P=x.parts,k=on?P.findIndex(p=>p.s&&!p.e):partAt(x),at=on?x.pos??-1:k>=0?k:P.length,ended=!on&&k<0,sure=!ended||x.state==='ok';
  // it ran: seen running, or nothing but it going well lets what came after it run
  const ran=(p,i)=>p.s||sure&&(p.f||P.slice(i,at).every(q=>q.n));
  const row=(p,i)=>{
    const key=x.id+'#'+i,open=V.codeOpen.has(key),c=i===k?(on?'run':x.state):i>at||i===at&&!p.e?'next':ran(p,i)&&sure?'ok':'unk';
    const low=p.b[0].toLowerCase()+p.b.slice(1),[v,w]=c==='run'?[p.v,p.w]:c==='bad'?[p.v,p.w+' failed']:c==='stop'?[p.v,p.w]:c==='next'&&!on?['','Did not '+low+' '+p.w]:c==='ok'||c==='unk'&&p.s?[p.p,p.w]:[p.b,p.w];
    return itemRow(c,p.ic,(v?`<b>${esc(v)}</b>`:'')+`<span class="std stg">${esc(w)}</span>`,{key,open,tags:i===k?tags:'',time:c==='run'?clockEl(p.s,'go'):p.s&&(p.e||x.end)?took(p.s,Math.max(p.s,p.e||x.end)):''})+(open?cmdBlock(x.id,key,partCmd(x,i),i):'')+(i===k?after:'')};
  const L=P.map((p,i)=>[p,i]).filter(([p])=>!p.minor||p.s),was=L.filter(([,i])=>i<at||i===at&&i!==k&&P[i].e),now=L.filter(([,i])=>i===k),next=L.filter(l=>!was.includes(l)&&!now.includes(l));
  const fold=(list,keep,id,say)=>{const key=x.id+id,open=V.codeOpen.has(key),n=list.length-keep;if(ended||n<2)return list.map(l=>row(...l)).join('');
    const more=itemRow(id==='#d'?'ok':'next','list',`<b>${n}</b><span class="std stg">${say}</span>`,{key,open,tip:open?'Show fewer':'Show them'}),cut=id==='#d'?[list.slice(0,n),list.slice(n)]:[list.slice(keep),list.slice(0,keep)],h=l=>l.map(q=>row(...q)).join('');
    return id==='#d'?more+(open?h(cut[0]):'')+h(cut[1]):h(cut[1])+more+(open?h(cut[0]):'')};
  return `<div class="pts ${ended?'in':''}">${fold(was,1,'#d','done')}${now.map(l=>row(...l)).join('')}${fold(next,3,'#m',on?'more to come':'more did not run')}</div>`}
function stepHtml(x,live){
  const run=live&&!x.state,bgRun=x.state==='bg'&&!x.end&&(live||bgList().some(t=>t.tool===x.id)),on=run||bgRun;
  const cls=x.state==='bg'?'bg':run?'run':x.state||'unk',failed=x.state==='bad'||x.state==='stop';
  const gs=gistFor(x,on),own=x.group==='run'&&!!x.what&&x.state!=='no',verb=own?'':gs?gs[0]:x.state==='no'?"Didn't run":on?x.verb:x.past||x.verb;
  const can=!!(x.cmd||x.out),multi=!!x.parts&&!x.wait&&x.state!=='no',found=!!FD.open?.code.has(x.id);
  const alone=multi&&!found&&(on?x.pos!=null:partAt(x)>=0);   // its parts say it all: no line above them
  const open=!alone&&(V.codeOpen.has(x.id)||found||!!x.wait&&!V.codeShut.has(x.id));
  const file=(x.group==='read'||x.group==='edit')&&x.what||!gs&&!open&&!x.what&&x.cmd&&x.cmd.split('\n')[0];
  const tags=[x.wait&&['wait','waiting for you'],x.state==='bad'&&['bad',x.code!=null?'exit '+x.code:x.why||'failed'],
    x.state==='stop'&&['stop','stopped'],x.state==='no'&&['stop','declined'],x.kind&&['n',x.kind],x.nEvents&&['mo',plural(x.nEvents,'event')],x.bg&&x.group!=='monitor'&&['bg','in background']].filter(Boolean).map(([c,t])=>`<span class="stt ${c}">${t}</span>`).join('');
  const time=x.end&&x.start?took(x.start,x.end):(run&&!x.wait||bgRun)&&x.start?clockEl(x.start,'go'):'';
  const limit=run&&x.limit?`<span class="stl">stops after ${x.limit%60000?sdur(x.limit):x.limit/60000+'m'}</span>`:'';
  const words=(verb?`<b>${esc(verb)}</b>`:'')+(file?`<span class="stf ${x.cmd?'mono':''}">${esc(file)}</span>`:gs?`<span class="std stg">${esc(gs[1])}</span>`:`<span class="std ${own?'own':''}">${esc(x.what||'')}</span>`);
  let printed='';
  if(x.out&&(open||failed||V.outOpen.has(x.id)||FD.open?.out.has(x.id))){const all=V.outOpen.has(x.id)||!!FD.open?.out.has(x.id);
    const full=all?(x.cut?V.outFull.get(x.id):x.out):failed?x.out.split('\n').slice(-3).join('\n'):null;
    if(all||failed)printed+=`<div class="cbo ${failed?'bad':''} ${all?'open':''}"><pre>${full==null?'Loading…':esc(full)}</pre></div>`;
    const label=all?'Hide output':failed?(x.lines>3?`Show all output · ${x.lines} lines`:''):`Show output · ${plural(x.lines,'line')}`;
    if(label)printed+=`<div class="stm"><button data-out="${esc(x.id)}">${label}</button></div>`}
  let h=`<div class="step s-${cls} ${can&&!open?'shut':''}" data-step="${esc(x.id||'')}">`
    +(alone?partsHtml(x,on,tags,printed):itemRow(on?x.wait?'wait':'run':cls,x.ic||SIC[x.group]||'cog',words,{key:can&&x.id,open,tags,parts:multi&&partsShown(x)>1?plural(partsShown(x),'part'):'',time,tip:multi?(open?'Hide':'Show')+' its parts':''}));
  // what you can do with a running command has a line of its own, so what it does can be read
  const acts=(run&&x.task?stepActs(x):'')+limit+(alone&&on&&x.start?`<span class="stl">${clockEl(x.start)} in all</span>`:'');
  if(acts)h+=`<div class="sta">${acts}</div>`;
  if(open)h+=multi&&!found?partsHtml(x,on,''):x.cmd?cmdBlock(x.id,x.id,x.cmd):'';
  if(!alone)h+=printed;
  if(x.events?.length)h+=`<div class="evs">${x.events.slice(-3).map(e=>`<time>${new Date(e.t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'})}</time><span>${esc(e.x)}</span>`).join('')}</div>`;
  if(x.group==='recall'&&x.report)h+=`<div class="rcl ${V.repAll.has(x.id)?'all':''}">${esc(x.report)}</div>${x.report.split('\n').length>7?`<button class="agm" data-repall="${esc(x.id)}">${V.repAll.has(x.id)?'Show less':'Show all it found'}</button>`:''}`;
  return h+'</div>';
}
/* ---------- helpers: the agents this one starts (design/round116.html) ----------
   Each has a woven sign and a colour of its own, a bar of its steps over time, and a drawer with all it did. Those the
   agent waits for are a card in its turn; what runs by itself is also in the tray above the message box. */
const HHUE=[285,345,205,250,315,185],HSIGN=['00 02 11 13 04 22','00 01 02 03 13 04 33','00 11 12 22 23 04 14','02 12 22 04 24 44','00 01 12 03 13 33 34','00 11 22 04 14 33 44','01 11 03 13 23 04','00 02 12 13 24 33 04','01 02 22 13 23 14 44'].map(x=>x.split(' ').map(c=>[+c[0],+c[1]]));
// Which one it is, in the order the session started them: neighbours never look alike, and a sign stays the same everywhere.
const HNTH=new Map();
function helperNth(id){
  if(!HNTH.has(id)){let n=[...HNTH.keys()].filter(k=>HNTH.get(k).sel===V.sel).length;
    for(const L of [...[...V.older.values()].map(o=>o.items),V.items])for(const it of L)if(it.kind==='tools')for(const x of it.tools)if(x.group==='agent'&&!HNTH.has(x.id))HNTH.set(x.id,{sel:V.sel,n:n++});
    if(!HNTH.has(id))return 0}
  return HNTH.get(id).n}
const helperHue=id=>HHUE[helperNth(id)%HHUE.length];
const helperSteps=x=>x.count??x.subN??V.hd.get(x.id)?.steps?.length??0;
const helperOn=x=>!x.end&&(x.state==='bg'?bgList().some(t=>t.tool===x.id):!x.state);
const helperWaits=x=>helperOn(x)&&(V.run?.pending?.helper?.id===x.id);
// Mirrored both ways and across, like a woven sign. Stitches fill from the middle with every step, the last when it is done.
function sign(x,c=''){
  const C=HSIGN[helperNth(x.id)%HSIGN.length],k=Math.ceil(C.length*(helperOn(x)?1-1/(1+(1+helperSteps(x))*.7):1));
  return `<svg class="sgn ${c}" viewBox="0 0 11 11" style="--h:${helperHue(x.id)}" aria-hidden="true">${C.map(([i,j],q)=>[...new Set([[i,j],[j,i]].flatMap(([a,b])=>[[a,b],[-a,b],[a,-b],[-a,-b]]).map(([a,b])=>(a+5)+','+(b+5)))].map(p=>{const [px,py]=p.split(',');return `<rect x="${+px+.06}" y="${+py+.06}" width=".88" height=".88"${q<k?'':' class="f0"'}/>`}).join('')).join('')}</svg>`}
const stepWords=(s,on)=>{const g=gistFor(s,on);if(g)return g.join(' ');const v=s.state==='no'?"Didn't run":on?s.verb:s.past||s.verb;return (s.what||s.cmd?.split('\n')[0]?v+' '+(s.what||s.cmd.split('\n')[0]):v)};
const WANT={Running:'run',Reading:'read',Editing:'edit',Writing:'write','Looking up':'look up',Searching:'search'};
const wantsWords=s=>`Wants to ${WANT[s.verb]||'use'} ${s.what||s.cmd?.split('\n')[0]||'a tool'}`;
const firstLine=t=>{const l=plainMd(t||'').split('\n').map(x=>x.trim()).filter(Boolean)[0]||'';return l.length>160?l.slice(0,159)+'…':l};
const helperSays=x=>{if(helperWaits(x)){const s=x.sub?.at(-1);return s&&!s.end?wantsWords(s):'Waits for you'}
  if(helperOn(x)){const s=x.sub?.at(-1);return s&&!s.end?stepWords(s,true):x.doing||(s?stepWords(s,true):'Starting')}
  return x.state==='no'?'Not allowed':x.state==='stop'?'Stopped':x.state==='bad'?(firstLine(x.report)||'Failed'):firstLine(x.report)||(x.state==='bg'?'Ran in the background':'Done')};
const laneEl=(id,c='')=>`<span class="hlane ${c}" data-ln="${esc(id)}" style="--h:${helperHue(id)}"></span>`;
const helperTime=x=>helperOn(x)?clockEl(x.start):x.end&&x.start?`<span class="el">${sdur(x.end-x.start)}</span>`:'<span class="el"></span>';
const helperRow=x=>`<button class="hprow ${helperWaits(x)?'wait':helperOn(x)?'go':x.state==='bad'?'bad':''} ${tkKey()===x.id?'on':''}" data-tk="${esc(x.id)}">${sign(x)}<span class="x"><b>${esc(x.what||'Helper')}</b><small>${esc(helperSays(x))}</small></span>${laneEl(x.id)}${helperTime(x)}${svg('chev-r')}</button>`;
function helpersHtml(L){
  const go=L.filter(helperOn),w=go.filter(helperWaits).length,done=L.filter(x=>!helperOn(x)),key=L[0].id,all=V.subAll.has(key),fold=L.length>5&&done.length>1&&go.length>0;
  const said=[go.length-w&&`${go.length-w} working`,w&&`${w} waiting for you`,done.length&&(go.length?`${done.length} done`:L.length>1?'all done':'done')].filter(Boolean).join(' · ');
  return `<div class="hpc" data-hpc><header><b>${plural(L.length,'helper')}</b><span>${said}</span></header>${(fold&&!all?go:L).map(helperRow).join('')}${fold?`<button class="hprow more" data-suball="${esc(key)}"><span class="stk">${done.slice(0,5).map(x=>sign(x)).join('')}</span><span class="x">${all?'Hide the finished ones':`${done.length} finished`}</span>${svg(all?'chev-u':'chev-d')}</button>`:''}</div>`}
// The bars, drawn after the thread is and once a second: where each step began and how long it took, on one scale for all the
// helpers of a card. Steps too short to see join the one before.
function laneOf(x,from,span){
  const on=helperOn(x),end=on?Date.now():x.end||x.start,st=(V.hd.get(x.id)?.steps?.length>(x.sub?.length||0)?V.hd.get(x.id).steps:x.sub||[]).filter(s=>s.start>=x.start-2000&&s.start<=end+2000),at=[x.start,...st.slice(1).map(s=>s.start)],cut=[];
  for(const t of at)if(!cut.length||(t-cut[cut.length-1])/span>=.025)cut.push(t);
  const w=helperWaits(x);return cut.map((t,i)=>{const to=cut[i+1]??end;return [(t-from)/span*100,(to-t)/span*100,i===cut.length-1&&on?(w?'w':'c'):'']})}
function drawLanes(){
  for(const el of document.querySelectorAll('[data-ln]')){const x=stepById(el.dataset.ln);if(!x?.start)continue;
    const mates=[...(el.closest('[data-hpc]')?.querySelectorAll('[data-ln]')||[el])].map(e=>stepById(e.dataset.ln)).filter(m=>m?.start),now=Date.now();
    const from=Math.min(...mates.map(m=>m.start)),span=Math.max(20000,...mates.map(m=>(helperOn(m)?now:m.end||m.start)-from)),L=laneOf(x,from,span);
    while(el.children.length>L.length)el.lastElementChild.remove();while(el.children.length<L.length)el.append(document.createElement('i'));
    L.forEach(([l,w,c],i)=>{const e=el.children[i];e.className=c;e.style.left=i?`calc(${l.toFixed(2)}% + 2px)`:l.toFixed(2)+'%';e.style.width=i?`calc(${w.toFixed(2)}% - 2px)`:w.toFixed(2)+'%'})}}
setInterval(()=>{if(!document.hidden&&document.querySelector('[data-ln] .c,[data-ln] .w'))drawLanes()},1000);
// a step of this session, or of an earlier one of its thread shown above it (its output is read from that session)
const stepById=id=>{for(const list of [V.items,...[...V.older.values()].map(o=>o.items)])for(const it of list)if(it.kind==='tools')for(const x of it.tools)if(x.id===id)return Object.assign(x,{owner:it.sid||null})};
async function toggleOutput(id){
  const x=stepById(id);if(!x)return;
  if(V.outOpen.delete(id))return renderThread();
  V.outOpen.add(id);renderThread();fullOut(x);
}
async function fullOut(x){const id=x.id;
  if(x.cut&&!V.outFull.has(id)){const sel=V.sel;
    try{const d=await api(`sessions/${x.owner||sel}/output?tool=${encodeURIComponent(id)}`);if(V.sel===sel){V.outFull.set(id,d.text);renderThread()}}
    catch(e){if(V.sel===sel){V.outFull.set(id,x.out+'\n\n('+e.message+')');renderThread()}}}
}
const GROUPS={recall:['looked back','time','times'],read:['read','file','files'],edit:['edited','file','files'],run:['ran','command','commands'],search:['searched','time','times'],web:['looked up','thing','things'],agent:['asked','helper','helpers']};
function toolSummary(tools){
  const n={};for(const t of tools)n[t.group]=(n[t.group]||0)+1;
  const parts=Object.entries(n).map(([g,c])=>GROUPS[g]?`${GROUPS[g][0]} ${c} ${GROUPS[g][c>1?2:1]}`:null).filter(Boolean);
  const rest=tools.filter(t=>!GROUPS[t.group]);
  if(rest.length)parts.push(rest.length===1?rest[0].verb.toLowerCase():`${rest.length} other steps`);
  const s=parts.join(', ');return s.charAt(0).toUpperCase()+s.slice(1);
}
// Redraws only what changed, so previews inside the conversation are not reloaded on every update.
function patch(root,parts){
  let i=0;
  for(const [k,h,inner] of parts){
    const el=root.children[i];
    if(inner){let sec=el;if(!(el&&el.dataset.k===k)){sec=document.createElement('section');sec.className='pst';sec.dataset.k=k;root.insertBefore(sec,el||null)}patch(sec,inner);i++;continue}
    if(!(el&&el.dataset.k===k&&el._h===h)){
      const t=document.createElement('template');t.innerHTML=h.trim();const neu=t.content.firstElementChild;if(!neu)continue;   // nothing to show: the rest is drawn all the same
      neu.dataset.k=k;neu._h=h;
      if(el&&el.dataset.k===k)root.replaceChild(neu,el);else root.insertBefore(neu,el||null);
    }
    i++;
  }
  while(root.children.length>i)root.lastElementChild.remove();
}
const KIND={page:'Page',image:'Image',video:'Video',pdf:'PDF'};
const RANK={page:0,video:1,image:2,pdf:3};
// Pictures you sent show as small cards in your message, from the copy the service keeps; one opens large.
const picUrl=id=>`/api/picture/${encodeURIComponent(id)}?token=${encodeURIComponent(TOKEN)}`;
// Each is the same small square the message box showed before sending; `gap` keeps it off the words that follow.
const picCards=(list,gap)=>list.length?`<div class="mpics${gap?' gap':''}">${list.map(p=>`<button class="mpic" data-tip="${esc(p.name||'Pasted picture')}"><img src="${esc(p.url)}" loading="lazy" alt=""></button>`).join('')}</div>`:'';
// A question card you answered, settled in the thread at full width: the questions named as the live card named them,
// one shown at a time (the others stacked behind, a click on a name away), each with what you picked or wrote.
const ansAt=new Map();   // which question an answered card shows, by card, so redrawing the thread keeps it
const ansKey=it=>V.sel+'|'+it.n;
function answeredCard(it){
  const qs=it.said?(it.asked?.length?it.asked:[{q:'',head:'Question'}]):it.answers,n=qs.length,key=ansKey(it),at=Math.min(ansAt.get(key)||0,n-1);
  const own=(t,label)=>`<div class="aown"><i>${label}</i><div class="atxt">${esc(t)}</div></div>`;
  const answer=x=>it.said?own(it.said,'You wrote instead'):x.picks?`<div class="apicks">${x.picks.map(p=>`<span class="apk"><span class="mark ${x.multi?'sq':''}">${svg('check')}</span>${esc(p)}</span>`).join('')}</div>${x.note?own(x.note,'Your note'):''}`:own(x.a,'You wrote')+(x.note?own(x.note,'Your note'):'');
  return `<div class="ans ${n>1?'stack':''}" data-ans="${esc(key)}"><div class="steps2">${qs.map((x,k)=>`<button class="qhd ${k===at?'':'off'}" data-astep="${k}">${esc(x.head||'Question '+(k+1))}</button>`).join('')}<span class="cnt">${n>1?`${at+1} of ${n} · `:''}Answered</span></div>
    ${qs.map((x,k)=>`<div class="apage" ${k===at?'':'hidden'}>${x.q?`<div class="aq">${esc(x.q)}</div>`:''}${answer(x)}</div>`).join('')}</div>`;
}
const itemsOf=sid=>sid&&sid!==V.sel?V.older.get(sid)?.items||[]:V.items;
// The last answer of a turn that has no foot line (Claude Code seldom writes the time a turn took) gets one, with its time and Copy.
function lastWord(it,ix){const L=itemsOf(it.sid);if(L[ix]!==it)return false;
  for(let k=ix+1;k<L.length&&L[k].kind!=='user';k++)if(L[k].kind==='assistant'||L[k].kind==='done')return false;return true}
// What Copy takes: the turn's last answer, not the lines it wrote on the way there.
function lastAnswer(n,sid){const L=itemsOf(sid),i=L.findIndex(x=>x.n===n);if(i<0)return'';
  let k=i;while(k+1<L.length&&L[k+1].kind!=='user')k++;
  for(;k>=0&&L[k].kind!=='user';k--)if(L[k].kind==='assistant'&&L[k].text?.trim())return L[k].text.trim();return''}
const cpTurn=it=>lastAnswer(it.n,it.sid)?`<button data-cpturn="${it.n}"${it.sid?` data-sid="${esc(it.sid)}"`:''} data-tip="Copy" data-tip-d="The last answer, as Markdown">${svg('copy')}</button>`:'';
$('thread').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('.sth[data-code]')){const k=e.target.dataset.code;e.preventDefault();e.target.click();[...document.querySelectorAll('.sth[data-code]')].find(b=>b.dataset.code===k)?.focus()}});
// Copy, from your message or an answer: the icon turns into a check for a moment.
$('thread').addEventListener('click',e=>{const b=e.target.closest('[data-cpmsg],[data-cpturn]');if(!b)return;e.stopPropagation();
  const sid=b.dataset.sid,t=b.dataset.cpturn?lastAnswer(+b.dataset.cpturn,sid):itemsOf(sid).find(x=>x.n===+b.dataset.cpmsg)?.text||'';
  Promise.resolve(copyText(t)).then(()=>{b.classList.add('ok');b.innerHTML=svg('check');setTimeout(()=>{if(b.isConnected){b.classList.remove('ok');b.innerHTML=svg('copy')}},1200)}).catch(()=>{})});
// A code block in an answer copies its code as written, from the button at its top right.
document.addEventListener('click',e=>{const b=e.target.closest('[data-cpcode]');if(!b)return;e.stopPropagation();
  Promise.resolve(copyText(b.parentElement.querySelector('code')?.textContent||'')).then(()=>{b.classList.add('done');b.innerHTML=svg('check');setTimeout(()=>{if(b.isConnected){b.classList.remove('done');b.innerHTML=svg('copy')}},1200)}).catch(()=>{})});
let lbx=null;   // the pictures of the message open in the large view, and which one shows
/* ---------- finished work folds to one line ----------
   A turn reads as your message, one line for the work, what it made, and the answer. The work is kept as chapters: a
   short thing the agent said on the way and the steps that followed it. While the turn runs it is the same line,
   which then says what happens now. */
const WK=new Map();       // the group drawn under a key's number -> { n, tools, says, items: their numbers, chapters }
// Said in passing: one short, plain paragraph. A longer one, a list, a table, code or a question is meant to be read, and stays in the open.
const passing=t=>!!t&&t.length<=320&&!/\n\s*\n/.test(t.trim())&&!/(^|\n)\s*(#{1,6}\s|\||```|[-*]\s|\d+[.)]\s)/.test(t)&&!/\?\s*$/.test(t);
const chapOpen=(g,c)=>V.openTools.has(c.key)||FD.open?.n===g.n;
// The helpers a stretch of work started are one card, where the first of them was started; the steps around it are lines.
function stepsHtml(tools,live){
  const hp=tools.filter(x=>x.group==='agent'),out=[];let run=[];const flush=()=>{if(run.length)out.push(`<div class="steps">${run.map(x=>stepHtml(x,live)).join('')}</div>`);run=[]};
  for(const x of tools){if(x.group!=='agent')run.push(x);else if(x===hp[0]){flush();out.push(helpersHtml(hp,live))}}
  flush();return out.join('')}
/* The line of a turn in progress (design/round145.html): the one it keeps when it is done, in the same place and as high.
   It says the newest thing, a step or a short word of the agent's (`hold`), with the turn's time beside it. `g`: the
   stretch it opens, none before the first step. `on`: the steps that run now. */
function workLine(g,hold,on){
  const wait=V.run?.status==='waiting'&&!answered(),a=V.run?.activity||'Working',open=!!g&&(V.openTools.has(g.n)||FD.open?.n===g.n);
  const say=wait?'Needs your answer':answered()?'Working':hold&&/^(Writing|Thinking|Working)$/.test(a)?plainMd(hold.text).replace(/\s+/g,' '):/^(A|\d+) helpers? (is )?working$/.test(a)?(a[0]==='A'?'Waiting for a helper':'Waiting for the helpers'):a;
  // one command to stop or to leave running: with more of them, each has its own buttons inside
  const can=on.filter(x=>x.task&&!x.bg&&x.state!=='bg'&&x.group!=='agent');
  const head=`${g?svg('chev-r'):'<i class="nochev"></i>'}${dots(wait?'wait':'work',V.sel,18)}<span class="${wait?'wls':'wls shim'}">${esc(say)}</span>`;
  return `<div class="w1 ${wait?'ask1':''}">${g?`<button class="act" data-tools="${g.n}" data-on="${open?1:''}" aria-expanded="${open}">${head}</button>`:`<span class="act">${head}</span>`}${can.length===1&&!wait?stepActs(can[0],true):''}<span class="wktot"><span class="el" id="elapsed"></span>${g?`<span class="wkn">${stepCount(g.tools)}</span>`:''}</span></div>`}
// `bare`: only the icons, on the line of a turn in progress (design/round153.html); a step has room for the words.
const stepActs=(x,bare)=>{const b=(k,i,word,tip)=>`<button class="stx" data-${k}="${esc(x.id)}" aria-label="${tip}" data-tip="${tip}" data-tip-d="The agent carries on.">${svg(i)}${bare?'':word}</button>`;
  return (x.bg?'':b('bgstep','tuck','Background','Run in the background'))+b('stopstep','stop','Stop','Stop this command')};
// Still going: not answered yet, or in the background and not over.
const stepOn=x=>x.group==='agent'?helperOn(x):!x.state||x.state==='bg'&&!x.end&&bgList().some(t=>t.tool===x.id);
// How long a stretch took, from its first words to the next one's: the thinking counts too.
const chapTime=c=>c.ms>0?`<span class="el">${sdur(c.ms)}</span>`:'';
// A long list ends with its time again, and a way to fold it from there.
const chapEnd=(key,n,ms)=>n>10?`<button class="chend" data-tools="${key}" data-on="1" data-chend>${svg('chev-u')}<span>Fold ${plural(n,'step')}</span>${ms>0?`<span class="el">${sdur(ms)}</span>`:''}</button>`:'';
function chapHtml(g,c,live){
  const on=chapOpen(g,c),n=c.tools.length,bad=c.tools.filter(x=>x.state==='bad').length;
  return `<div class="ch ${on?'open':''} ${c===g.long?'long':''}"${c.say?` data-say="${c.say.n}"`:''}><button class="chb" data-tools="${c.key}" data-on="${on?1:''}">${svg('chev-r')}<span class="cht">${esc(c.say?plainMd(c.say.text).replace(/\s+/g,' '):toolSummary(c.tools))}</span>${bad?`<b>${bad} failed</b>`:''}<small>${stepCount(c.tools).slice(3)}</small>${chapTime(c)}</button>${on?(c.say&&c.say.text.length>60?`<div class="chs">${md(c.say.text)}</div>`:'')+stepsHtml(c.tools,live)+chapEnd(c.key,n,c.ms):''}</div>`}
// `now`: the newest stretch of the turn in progress, with what its line says; `live`: its turn still runs
function groupHtml(g,now,ms,live){
  const timed=g.chapters.filter(c=>c.ms>0);
  g.long=!live&&timed.length>1?timed.reduce((a,c)=>c.ms>a.ms?c:a):null;   // where most of the time went
  const open=V.openTools.has(g.n)||FD.open?.n===g.n,n=g.tools.length,sum=g.chapters.reduce((a,c)=>a+(c.ms||0),0),t=ms||sum>=1000?dur(ms||sum):stepsTime(g.tools,false).replace(/<[^>]*>/g,''),one=g.chapters.length===1;
  // opened while it runs, the newest chapter is open too, and stays so: nothing above what comes moves
  if(now&&open){const c=g.chapters[g.chapters.length-1];if(!V.chAuto.has(c.key)){V.chAuto.add(c.key);V.openTools.add(c.key)}}
  const say=c=>c.say?`<div class="chs" data-say="${c.say.n}">${md(c.say.text)}</div>`:'';
  const body=open?one?say(g.chapters[0])+stepsHtml(g.tools,live)+(now?'':chapEnd(g.n,n,ms||sum)):`<div class="chl">${g.chapters.map(c=>chapHtml(g,c,live)).join('')}</div>`
    // closed, it still shows its helpers, and what the agent said before it asked you something
    :now?(V.run?.status==='waiting'?say(g.chapters[g.chapters.length-1]):'')+(now.helpers.length?helpersHtml(now.helpers):''):'';
  return `<div class="acts ${open?'open':''} ${now?'live':''}">${now?workLine(g,now.hold,now.on):`<button class="act" data-tools="${g.n}" data-on="${open?1:''}" data-tip="${esc(toolSummary(g.tools))}">${svg('chev-r')}<span>Worked${t?' '+t:''}${stepCount(g.tools)}</span></button>`}${body}</div>`}
const stepCount=T=>{const h=T.filter(x=>x.group==='agent').length,n=T.length-h;return (h?' · '+plural(h,'helper'):'')+(n?' · '+plural(n,'step'):'')};
function makeGroup(chapters){
  const g={n:(chapters[0].say||chapters[0].first).n,chapters,tools:chapters.flatMap(c=>c.tools),says:chapters.map(c=>c.say).filter(Boolean),items:new Set(chapters.flatMap(c=>c.ns))};
  WK.set(g.n,g);return g}
/* The conversation as [item, html, group's items] in the order it is read. `since`: where the turn in progress starts. */
function blocksOf(items,{since=Infinity,latest,skip=null}){
  const out=[],put=(it,h,g)=>{if(h)out.push({n:g?g.n:it.n,it,h,g})};
  // a stretch ends where a turn does, or where news of background work wakes the agent after it had answered
  let from=0;const cut=k=>{if(k>from)stretch(from,k);from=k};
  for(let k=0;k<items.length;k++){const it=items[k],was=items[k-1]?.kind;
    if(it.kind==='user'||it.kind==='bg'&&was==='assistant')cut(k);else if(was==='done'||was==='note')cut(k)}
  cut(items.length);
  if(since<items.length)out.on=onIn().filter(x=>x.state!=='bg');
  return out;
  // the steps of the turn in progress that still run
  function onIn(){return items.slice(since+1).filter(it=>it.kind==='tools').flatMap(it=>it.tools).filter(stepOn)}
  // when an item began: a message is kept with the time it was said
  function beganAt(it){return it.kind==='tools'?Math.min(...it.tools.map(x=>x.start||Infinity)):Date.parse(it.ts||'')}
  // how long each stretch took: to where the next item begins, or to the end of its last step when that is not known
  function timeOf(c,a,b){
    const at=c.ns.map(n=>items.findIndex(x=>x.n===n)),i=Math.min(...at),j=Math.max(...at);let f=i;
    if(items.slice(a,i).every(x=>x.kind==='user'||x.kind==='bg'||c.before?.includes(x)))f=a;else if(c.before)f=items.indexOf(c.before[0]);
    const from=[beganAt(items[f]),beganAt(items[i])].find(Number.isFinite),next=items[j+1];
    let to=j+1<b&&/^(assistant|tools|skill|done)$/.test(next.kind)?beganAt(next):NaN;
    if(!Number.isFinite(to))to=Math.max(...c.tools.filter(x=>!x.bg).map(x=>x.end||0));
    return to>from?to-from:0}
  function stretch(a,b){
    const live=b-1>since,base=out.length;let last=-1,ans=null;for(let k=a;k<b;k++)if(items[k].kind==='assistant')last=k;
    const ms=items[b-1].kind==='done'?items[b-1].ms:0;
    let chs=[],groups=0;const lines=[];
    const flush=end=>{
      const L=chs;chs=[];if(!L.length)return;
      // words with no steps after them are not a chapter: they are said in the open
      const tail=[];while(L.length&&!L[L.length-1].tools.length)tail.unshift(L.pop());
      for(let i=0;i<L.length;i++)if(!L[i].tools.length&&L[i+1]){L[i+1].before=[...(L[i].before||[]),L[i].say,...(L[i+1].before||[])];L.splice(i--,1)}
      // the newest of them is on the line while the turn runs: it may be a chapter's first words, and would fold away again
      const hold=live&&end&&V.run?.status==='working'&&tail.length?tail.pop().say:null;if(hold)out.hold=hold;
      let run=[];const close=now=>{if(!run.length)return;for(const c of run)c.ms=timeOf(c,a,b);const g=makeGroup(run);run=[];groups++;
        if(now){const on=onIn(),mine=run0(g);now={hold,on:on.filter(x=>x.state!=='bg'),helpers:[...on.filter(x=>x.group==='agent'&&!mine.includes(x)),...mine]};if(hold)g.items.add(hold.n);out.now=true}
        const at={it:g.chapters[0].say||g.chapters[0].first,g,now};lines.push(at);out.push({n:g.n,it:at.it,h:'',g,at})};
      const run0=g=>g.chapters[g.chapters.length-1].tools.filter(x=>x.group==='agent');
      for(const c of L){if(c.before){close();for(const x of c.before)put(x,itemPart(x,items.indexOf(x),since,latest))}run.push(c)}
      close(live&&end&&!tail.length);
      for(const c of tail)put(c.say,itemPart(c.say,items.indexOf(c.say),since,latest))};
    for(let k=a;k<b;k++){const it=items[k];if(it.n===skip)continue;
      if(it.kind==='tools'){let c=chs[chs.length-1];if(!c){c={say:null,tools:[],ns:[]};chs.push(c)}
        if(!c.first){c.first=it;c.key='c'+(c.say||it).n}c.tools.push(...it.tools);c.ns.push(it.n);continue}
      if(it.kind==='skill'){let c=chs[chs.length-1];if(!c){c={say:null,tools:[],ns:[]};chs.push(c)}if(!c.first){c.first=it;c.key='c'+(c.say||it).n}c.tools.push({group:'skill',verb:'Loading skill',past:'Loaded skill',what:it.name,state:'ok'});c.ns.push(it.n);continue}
      if(it.kind==='assistant'&&(k!==last||live)&&passing(it.text)){chs.push({say:it,tools:[],ns:[it.n]});continue}
      flush(false);
      if(it.kind==='assistant'&&k===last&&!live)ans=out.length;
      // what it made stands above the words about it
      if(it.kind==='work'&&!live&&ans!=null&&A.preview){const h=itemPart(it,k,since,latest);if(h){out.splice(ans,0,{n:it.n,it,h});ans++}continue}   // none when all of it was made again later
      put(it,itemPart(it,k,since,latest))}
    flush(true);
    for(const l of lines)l.html=groupHtml(l.g,l.now,groups===1?ms:0,live);
    for(let i=base;i<out.length;i++)if(out[i].at)out[i].h=out[i].at.html}
}
// Where an item shows in the thread: its own block, or the line it is folded into.
const shownAt=n=>{const el=blockAt('i'+n);if(el)return el;for(const g of WK.values())if(g.items.has(n))return blockAt('i'+g.n);return n===V.held?blockAt('working'):null};
// Opens what holds an item that is folded away (a thing said on the way, a step), so it can be gone to.
function unfold(n){for(const g of WK.values())if(g.items.has(n)){V.openTools.add(g.n);const c=g.chapters.find(c=>c.ns.includes(n));if(c)V.openTools.add(c.key);renderThread();return true}return false}
// What the turn that ends at (or holds) this place took of the 5 hours, or null: kept by the message that began it.
function turnCost(ix,items=V.items){for(let k=ix;k>=0;k--){const it=items[k];if(it.kind==='user'&&V.costs[it.uid])return V.costs[it.uid];if(it.kind==='done'&&k<ix)return null}return null}
const costTxt=it=>{const k=V.items.indexOf(it),c=k>=0?turnCost(k):null;return c?.h5>0?` · <span data-tip="This turn took ${c.h5}% of your 5-hour limit"${c.shared?' data-tip-d="Other work on this profile ran at the same time and counts in it too."':''}>${c.h5}% of your 5 hours</span>`:''};
const sameWatch=(a,b)=>b?.kind==='bg'&&!!b.event&&b.name===a.name&&b.task===a.task;
// Work left running has ended: a line across, which opens what it did.
function endedHtml(it){const x=it.tool&&stepById(it.tool),n=it.name||x?.what||(x?.cmd?'Background command':''),st=it.bad?`failed${x?.code!=null?' with exit code '+x.code:''}`:/killed|stopped/.test(it.status||'')?'was stopped':'finished',t=x?.end&&x.start?' · '+sdur(x.end-x.start):'';
  return `<div class="evt ${it.bad?'bad':''}">${x?`<button data-tk="${esc(it.tool)}">`:'<span>'}${svg(it.bad?'alert':st==='finished'?'check':'stop')}<span>${n?`${esc(n)} ${st}${t}`:esc(it.text||'')}</span>${x?'</button>':'</span>'}</div>`}
// One item of the conversation as the thread draws it. `since`: where the turn in progress starts (its steps are open).
function itemPart(it,ix,since,latest){
    let h='';
    if(it.kind==='user'){const at=it.files||[];h=`<div class="me"><span class="macts">${it.ts&&clock(it.ts)?`<time data-tip="${esc(dayAt(it.ts))}">${clock(it.ts)}</time>`:''}${it.uid&&!it.sid&&canRewind()?`<button class="rwb" data-rw="${it.n}" data-tip="Rewind" data-tip-d="Take this message and all after it back" data-tip-k="Esc Esc">${svg('rewind')}</button>`:''}${it.text?`<button data-cpmsg="${it.n}"${it.sid?` data-sid="${esc(it.sid)}"`:''} data-tip="Copy">${svg('copy')}</button>`:''}</span>${picCards((it.pics||[]).map(p=>({url:picUrl(p.id),name:p.name})),it.text||it.skill||(it.files||[]).length)}${it.skill?`<span class="chip">${svg('zap')}${esc(it.skill)}</span>`:''}${it.from?`<span class="sentfrom">${originBtn({of:it.from.id,from:it.from.title},'From ')}</span>`:''}${ptText(it.text)}${at.length?`<div class="matt">${at.map(n=>`<span class="fch">${svg('file')}${esc(n)}</span>`).join('')}</div>`:''}</div>`}
    else if(it.kind==='assistant')h=`<div class="ai" data-n="${it.n}" data-sid="${esc(it.sid||'')}">${md(it.text)}${ix>since||!lastWord(it,ix)?'':raIs(it)&&raPlace()==='answer'?`<div class="tfoot afoot ply">${raHtml('answer')}</div>`:`<div class="tfoot afoot">${it.ts&&clock(it.ts)?`<time data-tip="${esc(dayAt(it.ts))}">${clock(it.ts)}</time>`:''}${raBtn(it)}${cpTurn(it)}</div>`}</div>`;
    else if(it.kind==='bg'&&!it.event)h=endedHtml(it);
    else if(it.kind==='bg'&&sameWatch(it,itemsOf(it.sid)[ix+1]))h='';   // a watcher's events in a row: the newest stands for them, the drawer has all
    else if(it.kind==='bg')h=`<div class="bgn ${esc(it.of||'')} ${it.bad?'bad':''}"><i></i>${it.event?`<b>${esc(it.name||'Monitor')}</b><span class="mono">${esc(it.event)}</span>`:`<span>${esc(it.text||'')}</span>`}<time>${clock(it.ts)}</time></div>`;
    else if(it.kind==='answers')h=answeredCard(it);
    else if(it.kind==='plans')h=planBlock(it);
    else if(it.kind==='saved')h=savedRow(it.files,it.sid||V.sel);
    else if(it.kind==='skill')h=`<div class="sknote">${svg('zap')}Loaded skill <b>${esc(it.name)}</b></div>`;
    else if(it.kind==='note'&&it.text==='Interrupted'&&V.items[ix]===it)h=`<div><div class="sys">Interrupted</div><div class="bgleft" data-bgleft="${ix}"></div></div>`;   // one element: patch() keeps the first
    else if(it.kind==='note')h=`<div class="sys">${esc(it.stop?`${it.stop==='auth'?'Paused':'Stopped'} at ${clock(it.ts)} · ${it.stop==='auth'?it.profile+' was signed out':it.stop==='limit'?'limit reached on '+it.profile:(it.text||'something went wrong')}`:it.text)}</div>`;
    else if(it.kind==='done')h=raIs(it)&&raPlace()==='answer'?`<div class="tfoot ply">${raHtml('answer')}</div>`:`<div class="tfoot">${V.items[ix]===it&&ix===V.items.length-1&&!busy()?dots('done',V.sel,18):''}<span>${it.ts&&clock(it.ts)?`<time data-tip="${esc(dayAt(it.ts))}">${clock(it.ts)}</time> · `:''}${dur(it.ms)}${costTxt(it)}</span>${raBtn(it)}${cpTurn(it)}</div>`;
    else if(it.kind==='work'&&A.preview)h=workCards(it,latest);
    return h;
}
function showPic(){const {list,i}=lbx;$('lbxImg').src=list[i];$('lbxN').textContent=list.length>1?`${i+1} of ${list.length}`:'';$('lbxN').hidden=list.length<2;$('lbx').hidden=false;barDark()}
function closePic(){lbx=null;$('lbx').hidden=true;$('lbxImg').removeAttribute('src');barDark()}
$('lbx').onclick=closePic;
document.addEventListener('keydown',e=>{if(!lbx)return;e.stopPropagation();
  if(e.key==='Escape'){e.preventDefault();closePic()}
  else if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&lbx.list.length>1){e.preventDefault();lbx.i=(lbx.i+(e.key==='ArrowRight'?1:-1)+lbx.list.length)%lbx.list.length;showPic()}},true);
// a file an earlier session of the thread made is asked for as that session's: the folders it may show from are its own
const fileUrl=f=>`${A.preview}/${f.sid||V.sel}/${f.path.split(/[\\/]/).filter(Boolean).map(encodeURIComponent).join('/')}?v=${f.v}`;
const folderOf=f=>{const cwd=selSession()?.cwd||'',d=f.path.slice(0,f.path.lastIndexOf('/'));return d===cwd?'':d.startsWith(cwd+'/')?d.slice(cwd.length+1):d.replace(/^\/home\/[^/]+/,'~')};
const SANDBOX='allow-scripts allow-forms allow-same-origin allow-popups allow-modals';
function thumb(f,url=fileUrl(f)){
  const u=esc(url);
  return f.kind==='page'?`<iframe src="${u}&amp;still" loading="lazy" tabindex="-1" sandbox="allow-scripts allow-same-origin" title=""></iframe>`
    :f.kind==='image'?`<img src="${u}" loading="lazy" alt="">`
    :f.kind==='video'?`<video src="${u}#t=0.5" preload="metadata" muted></video><span class="play">${svg('play')}</span>`
    :svg('file');
}
// Under a turn: pictures of what is meant for you (what the agent showed, first, and pages and pictures it wrote into the
// project), and one quiet line for the rest it made. A file gets its picture under the latest turn that touched it;
// earlier turns keep only a line that names it.
function workCards(it,latest){
  const now=it.files.filter(f=>latest.get(f.path)===it.n),old=it.files.filter(f=>f.pic&&latest.get(f.path)!==it.n),pics=now.filter(f=>f.pic);
  if(!pics.some(f=>f.spots))pics.sort((a,b)=>(RANK[a.kind]??9)-(RANK[b.kind]??9));
  const show=PHONE?pics:pics.slice(0,4),rest=now.filter(f=>!show.includes(f)),FI={page:'globe',image:'image',video:'film',pdf:'file'};
  const card=(f,i)=>`<button class="hc ${i?'':'lead'}" data-open="${esc(f.path)}" data-tip-path="${esc(f.path)}"><span class="ht k-${f.kind}">${thumb(f)}</span><span class="cap">${svg(FI[f.kind]||'file')}<b>${esc(f.name)}</b><span>${KIND[f.kind]}${folderOf(f)?' · '+esc(folderOf(f)):''}</span></span></button>`;
  const more=rest.length?`<button class="morework" data-files="${it.n}">${svg('file')}${show.length?`${plural(rest.length,'more file')}`:plural(rest.length,'file')}${svg(V.filesOpen.has(it.n)?'chev-u':'chev-d')}</button>${V.filesOpen.has(it.n)?`<div class="mfl">${rest.map(f=>`<button data-open="${esc(f.path)}" data-tip-path="${esc(f.path)}">${svg(FI[f.kind]||'file')}<b>${esc(f.name)}</b><span>${esc(folderOf(f))}</span></button>`).join('')}</div>`:''}`:'';
  if(!show.length&&!more&&!old.length)return '';
  return `<div class="wmade">${show.length?`<div class="hero n${show.length}">${show.map(card).join('')}</div>`:''}${more}${old.length?`<div class="sknote wk">${svg('file')}<span>Worked on ${old.map(f=>`<button data-open="${esc(f.path)}" data-tip-path="${esc(f.path)}">${esc(f.name)}</button>`).join(', ')}</span></div>`:''}</div>`}
function fitThumbs(){document.querySelectorAll('.ht iframe').forEach(f=>{const w=f.parentNode.clientWidth,h=f.parentNode.clientHeight;if(!w)return;const k=w/1280;f.style.transform=`scale(${k})`;f.style.height=Math.ceil(h/k)+'px'})}
new ResizeObserver(fitThumbs).observe($('thread'));
function renderThread(){linkLook();WK.clear();
  const nw=V.isNew,t=$('thread');
  // What you just sent is shown straight away, and gives way to the real message when the service reports it.
  if(V.pend&&V.items.filter(it=>it.kind==='user').length>=V.pend.need)V.pend=null;
  const pd=V.pend,pend=pd?[['pend',`<div class="me">${picCards(pd.pics||[],pd.text||pd.files.length)}${ptText(pd.text)}${pd.files.length?`<div class="matt">${pd.files.map(n=>`<span class="fch">${svg('file')}${esc(n)}</span>`).join('')}</div>`:''}</div>`]].concat(V.run?.status==='working'&&!nw&&!V.loading?[]:[['pendw',`<div class="w1"><span class="act"><i class="nochev"></i>${dots('work','',18)}<span class="wls shim">Starting</span></span></div>`]]):[];
  const pln=planNow();t.hidden=nw&&!pd&&!pln;$('hello').hidden=!nw||!!pd||!!pln||isHome();renderPick0();
  if(pln&&!pd){patch(t,[['plan',planHead(pln)],...(planEdits()?[]:[['plrd',planRead(pln)]])]);renderRail();return}
  if(nw&&!pd){renderRail();return}   // a session not started has no turns: clear the rail left by the one you were reading
  if(nw||V.loading){patch(t,pd?pend:[['loading',`<div class="loading">${dots('work','',56)}<span>Opening the session</span></div>`]]);renderRail();return}
  const parts=[],latest=new Map();
  for(const it of V.items)if(it.kind==='work')for(const f of it.files)latest.set(f.path,it.n);
  if(V.thread)parts.push(...threadParts());
  {const s=selSession();if(s?.from&&!V.cut)parts.push(['origin',`<div class="orig">${originBtn(s,'From ')}</div>`])}
  if(V.cut)parts.push(['cut','<div class="sys">Earlier messages are not shown</div>']);
  // the steps of the turn in progress are open while it runs, unless you closed them; they close when it ends.
  // The turn starts at your last message: an earlier turn that was stopped leaves no end mark, and must not open again.
  const going=busy(),since=going?V.items.findLastIndex(x=>x.kind==='done'||x.kind==='note'||x.kind==='user'):Infinity;
  const skip=firstAuto(V.items,V.thread?.handoff),sv=servedIn(since);let day=null;
  const blocks=blocksOf(V.items,{since,latest,skip});V.held=blocks.hold?.n??null;   // said on the line, with no block of its own yet
  for(const {it,h,g} of blocks){
    // a line where the day changes, at your message; above the first one only when it was not today
    if(h&&it.kind==='user'&&it.ts){const d=dayOf(it.ts);if(d&&d!==day&&(day||d!=='Today'))parts.push(['day'+it.n,`<div class="dayline">${esc(d)}</div>`]);day=d||day}
    if(h&&(it.n===J.at||g?.items.has(J.at)))parts.push(['newline','<div class="newline">New</div>']);
    if(h)parts.push(['i'+(g?g.n:it.n),h]);
    if(sv!=null&&g?.items.has(sv))parts.push(['srvd','<section class="sv-line" data-keep hidden></section>']);
  }
  if(V.cont&&!V.handing)parts.push(['cont',`<div class="tstub"><span>Handed off · <b>continues in Session ${V.cont.n}</b></span><span class="gap"></span><button data-tgo="${esc(V.cont.id)}">Open</button></div>`]);
  if(V.handing)parts.push(['handing',`<div class="wtg" role="status">${dots('work','',18)}<span>Writing the recap for a new session<small>${V.nextMsg?'What you wrote goes with it.':'You can already write what comes next.'} ${esc(hLabel(V.handing))}</small></span></div>`]);
  if(V.handing&&V.nextMsg)parts.push(['nextmsg',`<div class="me later">${esc(V.nextMsg.text)}</div>`]);
  parts.push(...pend);
  // a Stop Claude Code did not answer: it may have hung, and only closing it ends the turn
  if(V.run?.stuck)parts.push(['working',`<div class="w1 stuck">${svg('alert')}<span>Claude Code is not answering Stop</span><button class="mini stop" data-force data-tip="Force stop" data-tip-k="Esc" data-tip-d="Closes Claude Code and everything it started: commands, agents and language servers. The conversation is kept, and your next message carries on from it.">${svg('stop')}Force stop</button></div>`]);
  else if(busy()&&!blocks.now)parts.push(['working',workLine(null,blocks.hold,blocks.on||[])]);
  {const n=nextOne();if(n)parts.push(['next',`<div class="nxt"><span>${V.run?.status==='working'?'Answered. It works on.':'Finished.'}</span><button class="hbt" data-nextup="${n.id}"><span>Next: ${esc(n.title)}</span>${svg('chev-r')}</button></div>`])}
  if(!V.items.length&&!V.run&&!pd&&!V.thread)parts.splice(0,parts.length,['empty','<div class="empty">Nothing in this session yet.</div>']);
  if(V.rw){const k=parts.findIndex(([key])=>key==='i'+V.rw.n),r=rwInfo(V.rw.n);if(k>=0&&r)parts.splice(k,0,['rwcut',`<div class="rwcut"><b>${plural(r.turns,'turn')}</b>${r.gain?' · −'+kTok(r.gain):''}</div>`])}
  patch(t,parts);srvLinePaint();drawLanes();fillBgLeft();markGone();tick();fitThumbs();markCards();cfSoon();renderRail();if(V.side==='outline')renderOutline();raPaint();
}
// After you answered, or when it has finished: the next one that waits for you, a click away. Nothing opens by itself.
function nextOne(){
  if(PHONE||V.isNew||V.handing||V.cont)return null;const s=selSession();if(!s)return null;
  const ans=V.nextA===V.sel&&V.run?.status==='working',fin=s.status==='idle'&&!s.busy&&(V.finSel===V.sel||V.nextF===V.sel);if(!ans&&!fin)return null;
  const o=PANE?UP.shown():[V.sel];return [...waiting(),...A.sessions.filter(x=>x.status==='idle'&&!x.busy&&!x.done&&x.unread).sort((a,b)=>a.mts-b.mts)].find(x=>!o.includes(x.id))||null}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-nextup]');if(!b)return;hideTip();const id=b.dataset.nextup;PANE?UP.next(window,id):openSession(id)});
const markCards=()=>{document.querySelectorAll('#thread [data-open]').forEach(c=>c.classList.toggle('on',c.dataset.open===V.pv));
  document.querySelectorAll('#thread [data-fpath]').forEach(c=>{const f=FP.get(V.sel+'|'+c.dataset.fpath);c.classList.toggle('miss',f===null);c.classList.toggle('on',!!f&&f.path===V.pv)});markEditPaths()};
// Which named paths are there, asked once for all a render shows (a missing one again after a while: it may be made).
const EP=new Map();let epAsking=false;
function markEditPaths(){const sid=V.sel,els=[...document.querySelectorAll('#thread [data-epath]')];if(!sid||V.isNew||!els.length)return;
  const now=performance.now(),want=[...new Set(els.map(e=>e.dataset.epath))].filter(p=>{const f=EP.get(sid+'|'+p);return !f||f.v===null&&now-f.t>15000});
  els.forEach(e=>e.classList.toggle('ok',!!EP.get(sid+'|'+e.dataset.epath)?.v));
  if(!want.length||epAsking)return;epAsking=true;
  api(`sessions/${sid}/paths`,{paths:want}).then(r=>{for(const p of want)EP.set(sid+'|'+p,{v:r[p]||null,t:performance.now()})},()=>{})
    .finally(()=>{epAsking=false;if(V.sel===sid)document.querySelectorAll('#thread [data-epath]').forEach(e=>e.classList.toggle('ok',!!EP.get(sid+'|'+e.dataset.epath)?.v))})}
// What a named path turned out to be, per session: the file, null when it is not there. Asked when you point at it,
// and again when you click it (it may have been made, or gone, since).
const FP=new Map();
function fpath(raw,open){const sid=V.sel,k=sid+'|'+raw;if(!sid||V.isNew)return Promise.resolve(undefined);
  if(!open&&FP.has(k))return Promise.resolve(FP.get(k));
  return api(`sessions/${sid}/file?path=${encodeURIComponent(raw)}${open?'&open=1':''}`).then(f=>f,e=>/Not found/.test(e.message)?null:undefined)
    .then(f=>{if(f!==undefined)FP.set(k,f);markCards();return f})}

/* ---------- side panel: what the agent made ---------- */
let staged=null;
// What the preview steps through: this session's files, then those of the earlier sessions shown above it, newest first
function pvList(){const out=[...V.work],has=new Set(out.map(f=>f.path));
  for(const x of [...(V.thread?.sessions||[])].reverse()){const o=V.older.get(x.id);if(!o)continue;
    for(let j=o.items.length-1;j>=0;j--)if(o.items[j].kind==='work')for(const f of o.items[j].files)if(!has.has(f.path)){has.add(f.path);out.push(f)}}
  return out}
function renderPanel(){
  const W=pvList(),i=W.findIndex(f=>f.path===V.pv),f=W[i],open=!V.isNew&&!!f&&!!A.preview,ch=!V.isNew&&V.side==='changes'&&!!V.ch?.repo,ol=!open&&!V.isNew&&V.side==='outline',cm=!open&&V.side==='compare'?compareSet():null,bw=!open&&brShown();
  const pb=$('bPreview');pb.hidden=V.isNew||!A.preview;hMute(pb,!W.length,'Nothing to preview yet','Preview what the agent made');$('pvN').innerHTML=PHONE?W.length?`<em>${W.length}</em>`:'':'Preview';pb.dataset.tipD=W.length?plural(W.length,'file'):'';pb.classList.toggle('on',open);
  const tk=!open&&!V.isNew&&V.side==='tasks'&&(bgList().length>0||!!tkStep()||!!srvTask());$('tkw').hidden=!tk;if(tk)renderTasks();else clearTimeout(tkTimer);
  $('panel').hidden=!open&&!ch&&!cm&&!ol&&!tk&&!bw;renderBrowser();$('pvw').hidden=!open;$('cmw').hidden=!cm;renderCompare(cm);$('olw').hidden=!ol;renderOutline();$('chw').hidden=open||!ch;renderChanges();
  if(PHONE)phPane();if(PANE)UP.over(window,!$('panel').hidden||!!V.page);
  pwKind=open||bw?'pv':'side';pwCanFull=!!(open||cm||bw);applyPw();
  $('split').classList.toggle('full',!!(open||cm||bw)&&V.full);$('panel').classList.toggle('sheet',tk);markCards();fitSide();
  if(!open){ptOff();if(staged){staged=null;$('stage').innerHTML='';pvGone()}$('menu').hidden=true;raHead();pfStage();return}
  $('pName').textContent=f.name;$('pCnt').textContent=[W.length>1&&`${i+1} of ${W.length}`,PHONE&&KIND[f.kind]].filter(Boolean).join(' · ');
  $('pPrev').disabled=$('pNext').disabled=W.length<2;
  $('menu').innerHTML=W.map(w=>`<button data-pick="${esc(w.path)}" class="${w.path===V.pv?'cur':''}" data-tip-path="${esc(w.path)}"><b>${esc(w.name)}</b><span>${w.ts?ago(Date.parse(w.ts)/1000)==='now'?'just now':ago(Date.parse(w.ts)/1000)+' ago':''}</span></button>`).join('');
  $('bFull').dataset.i=V.full?'min':'max';$('bFull').dataset.tip=V.full?'Show conversation':'Full width';$('bFull').classList.toggle('on',V.full);hydrate($('bFull').parentNode);
  const key=f.path+'|'+f.v+'|'+(f.sid||'');
  if(key!==staged){staged=key;$('stage').innerHTML=stageOf(f);pvGone()}
  raHead();pfStage();ptHead(f);renderStrip2(W,f);
  fitThumbs();if(PHONE)phFit();
}
const stageOf=f=>{const u=esc(fileUrl(f));
  return f.kind==='page'?`<iframe class="pvf" data-find src="${u}&amp;find&amp;pt${A.tts?'&amp;ra':''}" sandbox="${SANDBOX}" title="${esc(f.name)}"></iframe>`
    :f.kind==='image'?`<div class="pvbox"><span class="pvpic"><img src="${u}" alt="${esc(f.name)}"></span></div>`
    :f.kind==='video'?`<div class="pvbox v"><video src="${u}" controls></video></div>`
    :`<iframe class="pvf" src="${u}" title="${esc(f.name)}"></iframe>`};

/* ---------- Point: click something in the preview and say what to change (design/round106.html) ----------
   What you click becomes a numbered pin on the page and a line with the same number in the message box; a picture of the
   spot goes along. A page is another site than this window, so its side is a script the service adds (preview-point.js);
   pictures and videos are pointed at from here. In the message a point is a line anyone can read:
   Point 1: “words” in /path/page.html (at main > h1, 12% across, 40% down) */
const PNT={on:false,go:null};
const ptWords=p=>p.words?`“${p.words.slice(0,60).trim()}${p.words.length>60||p.more?'…':''}”`:'A spot';
const ptLine=p=>`Point ${p.n}: ${p.words?`“${p.words.slice(0,120)}${p.more?'…':''}”`:'A spot'} in ${p.file} (${p.sel?`at ${p.sel}, `:''}${p.at!=null?`${p.at.toFixed(1)}s in, `:''}${Math.round(p.x*100)}% across, ${Math.round(p.y*100)}% down)`;
const PTRE=/^Point (\d+): (“([\s\S]*?)”|A spot) in (.+?) \((?:at (.+), )?(?:([\d.]+)s in, )?(-?\d+)% across, (-?\d+)% down\)$/;
function ptSplit(t){const L=(t||'').split('\n'),pts=[];while(L.length){const m=PTRE.exec(L[L.length-1]);if(!m)break;const w=m[3]||'';
    pts.unshift({n:+m[1],words:w.replace(/…$/,''),more:w.endsWith('…'),file:m[4],sel:m[5]||'',...(m[6]?{at:+m[6]}:{}),x:m[7]/100,y:m[8]/100});L.pop()}
  return {text:pts.length?L.join('\n').trim():t||'',pts}}
const ptText=t=>{const {text,pts}=ptSplit(t);return esc(text)+(pts.length?`<div class="mpts">${pts.map(p=>`<button data-ptgo="${esc(JSON.stringify(p))}"><b class="ptn">${p.n}</b><span>${esc(ptWords(p))} in ${esc(baseName(p.file))}</span></button>`).join('')}</div>`:'')};
const ptFile=()=>V.pv&&!$('pvw').hidden?pvList().find(f=>f.path===V.pv):null;
// What is marked on the file that shows: the points of the message you are writing, else those of the last one that had some;
// one you clicked in an older message; and the spots the agent marked.
function ptMarks(f){
  const draft=V.att.filter(a=>a.pt).map(a=>a.pt);let L=draft;
  if(!L.length)for(let i=V.items.length-1;i>=0&&!L.length;i--)if(V.items[i].kind==='user')L=ptSplit(V.items[i].text).pts;
  L=L.filter(p=>p.file===f.path);const g=PNT.go?.file===f.path?PNT.go:null;
  if(g&&!L.some(p=>p.n===g.n&&p.sel===g.sel&&p.x===g.x))L=[g];
  return [...L.map(p=>({n:p.n,sel:p.sel,words:p.words,x:p.x,y:p.y,...(g&&g.n===p.n?{go:g.k}:{})})),...(f.spots||[]).map((p,i)=>({text:p.text,nth:p.nth,note:p.note,...(!i&&!g&&!draft.length?{go:1}:{})}))]}
const ptAcc=()=>document.documentElement.dataset.theme==='dark'?'#6f64dd':'#5449c4';
function ptPins(){const f=ptFile();if(!f)return;
  if(f.kind==='page')return pvWin()?.postMessage({ww:'pt',t:'pins',pins:ptMarks(f),acc:ptAcc()},'*');
  const box=$('stage').querySelector('.pvpic');if(!box)return;box.querySelectorAll('.ptn').forEach(e=>e.remove());
  for(const p of ptMarks(f))if(p.n)box.insertAdjacentHTML('beforeend',`<b class="ptn" style="left:${p.x*100}%;top:${p.y*100}%">${p.n}</b>`)}
const ptNext=()=>Math.max(0,...V.att.filter(a=>a.pt).map(a=>a.pt.n))+1;
function ptHead(f){const can=f.kind==='page'||f.kind==='image',b=$('bPoint');if(PNT.on&&PNT.on!==f.path)ptOff();hMute(b,!can,'Point works on pages and pictures','Point');b.classList.toggle('on',!!PNT.on);b.setAttribute('aria-pressed',!!PNT.on);
  $('pvSize').hidden=f.kind!=='page';for(const x of $('pvSize').children){const on=x.dataset.sz===pvSize();x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)}fitStage();ptPins()}
function ptOn(){const f=ptFile();if(!f||V.isNew)return;if(V.att.length>=10){oops('Attach at most 10 files at a time.');return}
  PNT.on=f.path;$('stage').classList.add('pting');$('bPoint').classList.add('on');$('bPoint').setAttribute('aria-pressed',true);if(f.kind==='page'){pvWin()?.postMessage({ww:'pt',t:'on',n:ptNext(),acc:ptAcc()},'*');$('stage').querySelector('iframe')?.focus()}}
function ptOff(){if(!PNT.on)return;PNT.on=false;$('stage').classList.remove('pting');$('bPoint').classList.remove('on');$('bPoint').setAttribute('aria-pressed',false);pvWin()?.postMessage({ww:'pt',t:'off'},'*')}
function ptAdd(pt,data){const a={id:++attSeq,name:`point-${pt.n}.jpg`,type:'image/jpeg',pic:!!data,pt,data:data?data.split(',')[1]:undefined,url:null};V.att.push(a);
  if(V.full&&!PHONE){V.full=false;renderPanel()}renderAtt();grow();fitSend();$('input').focus();return a}
$('bPoint').onclick=()=>{if($('bPoint').classList.contains('mute'))return;PNT.on?ptOff():ptOn()};
$('pvSize').onclick=e=>{const b=e.target.closest('[data-sz]');if(!b)return;localStorage.setItem('ww.pvsz',b.dataset.sz);const f=ptFile();if(f)ptHead(f)};
addEventListener('message',e=>{const m=e.data;if(!m||m.ww!=='pt'||e.source!==pvWin())return;const f=ptFile();
  if(m.t==='ready')ptPins();else if(m.t==='off')ptOff();else if(m.t==='swipe'){if(PHONE&&!PNT.on)step(m.d<0?-1:1)()}
  else if(m.t==='hit'&&f&&PNT.on){PNT.go=null;ptOff();ptAdd({n:m.n,file:f.path,sel:String(m.sel||''),words:String(m.words||''),more:!!m.more,x:+m.x||0,y:+m.y||0})}
  else if(m.t==='pic'&&typeof m.data==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(m.data)){const a=V.att.find(a=>a.pt?.n===m.n&&!a.data);if(a){a.data=m.data.split(',')[1];a.pic=true;keepDraft()}}});
// A picture is pointed at where you click it; what goes along is the part around it, ringed.
$('stage').addEventListener('click',async e=>{const f=ptFile(),im=e.target.closest?.('.pvpic')?.querySelector('img');if(!PNT.on||!f||!im)return;
  const r=im.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;if(x<0||y<0||x>1||y>1)return;PNT.go=null;ptOff();
  const a=ptAdd({n:ptNext(),file:f.path,sel:'',words:'',x:+x.toFixed(3),y:+y.toFixed(3)});
  try{const b=new Image();b.crossOrigin='anonymous';b.src=fileUrl(f);await b.decode();const bw=b.naturalWidth||r.width,bh=b.naturalHeight||r.height,w=Math.min(bw,Math.max(480,bw*.5)),h=Math.min(bh,Math.max(360,bh*.5)),X=Math.max(0,Math.min(bw-w,x*bw-w/2)),Y=Math.max(0,Math.min(bh-h,y*bh-h/2)),k=Math.min(1,1400/w),c=document.createElement('canvas');c.width=w*k;c.height=h*k;
    const g=c.getContext('2d');g.scale(k,k);g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(b,-X,-Y,bw,bh);g.strokeStyle='#5449c4';g.lineWidth=4/k;g.beginPath();g.arc(x*bw-X,y*bh-Y,22/k,0,7);g.stroke();a.data=c.toDataURL('image/jpeg',.88).split(',')[1];a.pic=true;keepDraft()}catch{}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&PNT.on){e.preventDefault();e.stopImmediatePropagation();ptOff()}},true);
// A point named in a message or in the box opens its file at the spot.
document.addEventListener('click',e=>{const b=e.target.closest('[data-ptgo]');if(!b)return;e.preventDefault();e.stopPropagation();let p;try{p=JSON.parse(b.dataset.ptgo)}catch{return}
  PNT.go={...p,k:performance.now()};if(pvList().some(f=>f.path===p.file)){showWork(p.file);ptPins();return}
  const sid=V.sel;fpath(p.file,true).then(f=>{if(V.sel!==sid)return;if(!f){oops('That file is no longer there.');return}if(!V.work.some(w=>w.path===f.path))V.work=V.work.concat(f);showWork(f.path);ptPins()})},true);
// Pages at the width of a phone or a tablet, or as wide as there is room; one wider than the panel is scaled to fit.
const pvSize=()=>{const v=localStorage.getItem('ww.pvsz');return v==='phone'||v==='tablet'?v:'fit'};
function fitStage(){const st=$('stage'),fr=st.querySelector('iframe[data-find]'),w={phone:390,tablet:820}[pvSize()];if(PHONE||!fr)return;st.classList.toggle('sized',!!w);
  if(!w){fr.style.cssText='';return}const W=st.clientWidth-32,H=st.clientHeight-32;if(W<=0)return;const k=Math.min(1,W/w);
  fr.style.cssText=`flex:none;width:${w}px;height:${H/k}px;transform:scale(${k});transform-origin:0 0;margin:0 ${-(w-w*k)}px ${-(H/k-H)}px ${Math.max(0,(W-w*k)/2)}px`}
new ResizeObserver(fitStage).observe($('stage'));
// All it made, a small picture each, under the one that shows.
function renderStrip2(W,f){const el=$('pvStrip');el.hidden=W.length<2;if(el.hidden){el.innerHTML='';el._h='';return}
  const h=W.map(w=>`<button data-pick="${esc(w.path)}" class="ht k-${w.kind}" data-tip="${esc(w.name)}">${thumb(w)}</button>`).join('');if(el._h!==h){el._h=h;el.innerHTML=h}
  for(const b of el.children){const on=b.dataset.pick===f.path;if(on&&!b.classList.contains('on'))requestAnimationFrame(()=>b.scrollIntoView({block:'nearest',inline:'nearest'}));b.classList.toggle('on',on);b.setAttribute('aria-current',on)}}
$('pvStrip').onclick=e=>{const b=e.target.closest('[data-pick]');if(b)showWork(b.dataset.pick)};
// The wheel moves it sideways; a touchpad's own sideways move is left alone.
$('pvStrip').addEventListener('wheel',e=>{const el=e.currentTarget;if(e.ctrlKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY)||el.scrollWidth<=el.clientWidth)return;
  e.preventDefault();el.scrollLeft+=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?el.clientWidth:1)},{passive:false});

/* ---------- long conversations: a rail of turns beside the thread, and an outline in the side panel ---------- */
function turnsOf(items=V.items,h=items===V.items?V.thread?.handoff:V.older.get(items[0]?.sid)?.handoff){const out=[];let cur=null;const skip=firstAuto(items,h);
  for(const it of items){if(it.n===skip){cur={n:it.n,files:0,cmds:0,ms:0,asked:0,hide:true};continue}
    if(it.kind==='user'){cur={n:it.n,ts:it.ts,text:((it.skill?'/'+it.skill+' ':'')+(it.text||'')).trim()||(it.files?.length||it.pics?.length?'Attachment':'…'),files:0,cmds:0,ms:0,asked:it.asked||0};out.push(cur)}
    else if(cur){if(it.kind==='tools')for(const t of it.tools){if(t.group==='edit')cur.files++;else if(t.group==='run')cur.cmds++}
      else if(it.kind==='done')cur.ms+=it.ms||0}}
  return out.filter(t=>!t.hide)}
const plural=(n,w)=>`${n} ${w}${n===1?'':w.endsWith('ch')?'es':'s'}`;
const turnMeta=(t,html)=>[t.files&&plural(t.files,'file'),t.cmds&&plural(t.cmds,'command'),t.ms&&dur(t.ms),t.asked&&(html?`<em>${plural(t.asked,'question')}</em>`:plural(t.asked,'question'))].filter(Boolean).join(' · ');
const dayOf=ts=>{const d=new Date(ts);if(!ts||isNaN(d))return '';const a=new Date();a.setHours(0,0,0,0);const b=new Date(d);b.setHours(0,0,0,0);const diff=Math.round((a-b)/864e5);
  return diff===0?'Today':diff===1?'Yesterday':d.toLocaleDateString([],{day:'numeric',month:'short'})};
let curTurn=null,railT;
const goTurn=n=>{let el=blockAt('i'+n);
  if(!el||el.classList.contains('acts'))if(unfold(n))el=$('thread').querySelector(`[data-say="${n}"]`)?.closest('.ch,.acts')||el;if(el)$('scroll').scrollTo({top:Math.max(0,$('scroll').scrollTop+el.getBoundingClientRect().top-$('scroll').getBoundingClientRect().top-(el.closest('.pst')?60:16)),behavior:'smooth'})};
function renderRail(){
  const r=$('rail');
  // in a thread, the turns of the sessions shown above this one count too, with a dot where each starts
  const segs=[...threadShown().map(x=>V.older.get(x.id)?.items||[]),V.items];
  const marks=[];segs.forEach((items,i)=>{const ts=turnsOf(items);if(i&&ts.length)marks.push({brk:true});marks.push(...ts)});
  const all=marks.filter(m=>!m.brk),keep=all.slice(-48),from=marks.indexOf(keep[0]),ts=from>0?marks.slice(from):marks,more=V.thread?V.thread.sessions.length-threadShown().length:0;
  r.hidden=V.isNew||all.length<3&&!V.thread;if(r.hidden){r.innerHTML='';r._h='';return}
  const fk=t=>FD.turns.get(t.n)||'',h=more+'|'+ts.map(t=>t.brk?'|':t.n+(t.asked?'w':'')+(t.n===curTurn?'c':'')+fk(t)).join();if(r._h===h)return;r._h=h;
  let k=all.length-keep.length;
  r.innerHTML=(more?`<button class="more" data-tbrowse data-tip="${esc(plural(more,'folded session'))}" data-tip-d="Browse them in the outline.">+${more}</button>`:'')
    +ts.map(t=>t.brk?'<span class="brk"></span>':`<button data-turn="${t.n}" class="${t.n===curTurn?'cur':t.asked?'w':''} ${fk(t)}" data-tip="${esc(`Turn ${++k} of ${all.length}${t.ts?' · '+clock(t.ts):''}${turnMeta(t)?' · '+turnMeta(t):''} — ${t.text.slice(0,140)}`)}"><i></i></button>`).join('')}
// The turn you are reading: the last message of yours at or above the top of the view, or the newest at the bottom.
function markTurn(){const sc=$('scroll'),top=sc.scrollTop+70,end=sc.scrollTop+sc.clientHeight>=sc.scrollHeight-6;let cur=null,last=null;
  const y0=$('thread').getBoundingClientRect().top-$('thread').offsetTop;
  for(const el of threadKids()){if(!el.classList.contains('me'))continue;const n=+String(el.dataset.k).slice(1);last=n;if(el.getBoundingClientRect().top-y0<=top)cur=n}
  cur=end?last:cur??null;if(cur===curTurn)return;curTurn=cur;renderRail();if(V.side==='outline')renderOutline()}
// How far down the earlier sessions' darker surface goes in what is on screen, for the scrollbar's strip beside it.
function wellEdge(){const sc=$('scroll'),last=[...$('thread').querySelectorAll(':scope>.pst,:scope>.ess')].at(-1);if(!last)return;
  const y=Math.max(0,Math.min(sc.clientHeight,last.getBoundingClientRect().bottom-sc.getBoundingClientRect().top))+'px';if(sc._welly!==y)sc.style.setProperty('--welly',sc._welly=y)}
{const o=new ResizeObserver(wellEdge);o.observe($('thread'));o.observe($('scroll'))}
$('scroll').addEventListener('scroll',()=>{wellEdge();paintJump();clearTimeout(railT);railT=setTimeout(markTurn,80)},{passive:true});
$('rail').onclick=e=>{const b=e.target.closest('[data-turn]');if(!b)return;if(FD.turns.has(+b.dataset.turn)&&cfTurn(+b.dataset.turn))return;goTurn(+b.dataset.turn)};
// What Find in the outline looks through: each message, yours and the agent's, on its own, so a row is what was found
// and leads to it. The message a session of a thread started with by itself is not one of yours, but what the agent
// said to it counts. An answered question counts as yours, with what was asked.
const olWho=()=>{const w=localStorage.getItem('ww.olWho');return w==='you'||w==='agent'?w:'all'};
function olHits(items,h,q){const skip=firstAuto(items,h),w=olWho(),out=[];
  for(const it of items){const you=it.kind==='user'||it.kind==='answers';
    if(it.n===skip||!you&&it.kind!=='assistant'||w!=='all'&&(w==='you')!==you)continue;
    const text=(it.kind==='user'?(it.skill?'/'+it.skill+' ':'')+(it.text||''):it.kind==='answers'?[it.said,...(it.answers||[]).map(a=>[a.q,a.a,a.note].filter(Boolean).join(' '))].filter(Boolean).join(' '):plainMd(it.text)).replace(/\s+/g,' ').trim(),n=cfCount(text,q);
    if(n)out.push({n:it.n,ts:it.ts,you,text,hits:n})}
  return out}
const olHit=(t,q,sid)=>{const at=lower(t.text).indexOf(q),a=at>60?t.text.indexOf(' ',at-50)+1:0;
  return `<div class="olw"><button class="olrow hit" data-turn="${t.n}"${sid?` data-sid="${esc(sid)}"`:''}><time>${t.ts?clock(t.ts):''}</time><span class="tx2"><span class="snip">${a?'…':''}${hlite(t.text.slice(a,a+q.length+200),q)}</span><span class="mt">${t.you?'You':'Agent'}${t.hits>1?` · ${t.hits} times`:''}</span></span></button><button class="olk" data-olk="${t.n}"${sid?` data-sid="${esc(sid)}"`:''} data-tip="More">${svg('kebab')}</button></div>`};
const olNone=what=>olWho()==='all'?`Nothing in this ${what} matches.`:`Nothing ${olWho()==='you'?'you':'the agent'} wrote matches.`;
function olWhoShow(q){$('olWho').classList.toggle('idle',!q);for(const b of $('olWho').children){const on=b.dataset.who===olWho();b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}}
$('olWho').onclick=e=>{const b=e.target.closest('[data-who]');if(!b)return;localStorage.setItem('ww.olWho',b.dataset.who);renderOutline();$('olQ').focus()};
function renderOutline(){
  olWhoShow($('olQ').value.trim());
  if(V.thread)return renderThreadOutline();
  $('olF').hidden=false;const all=turnsOf(),q=lower($('olQ').value.trim()),hit=q?olHits(V.items,null,q):all;
  $('olT').textContent=`Conversation · ${plural(all.length,'turn')}`;$('olQ').placeholder='Find in this conversation';$('bOutline').classList.toggle('on',V.side==='outline'&&!V.pv);
  let day=null;
  $('oll').innerHTML=hit.length?hit.map(t=>{const d=dayOf(t.ts),sep=d&&d!==day?`<div class="daysep">${d}</div>`:'';day=d||day;
    return sep+(q?olHit(t,q):`<div class="olw"><button class="olrow ${t.n===curTurn?'cur':''}" data-turn="${t.n}"><time>${t.ts?clock(t.ts):''}</time><span class="tx2"><b>${esc(t.text.split('\n')[0])}</b><span class="mt">${turnMeta(t,true)}</span></span></button><button class="olk" data-olk="${t.n}" data-tip="More">${svg('kebab')}</button></div>`)}).join('')
    :`<div class="skl" style="padding:14px 10px">${q?olNone('conversation'):'Nothing here yet.'}</div>`}
$('bOutline').onclick=()=>{V.side=V.side==='outline'&&!V.pv?null:'outline';V.pv=null;V.full=false;$('olQ').value='';renderPanel();if(V.side){markTurn();$('olQ').focus()}};
$('olClose').onclick=()=>{V.side=null;renderPanel()};
$('olQ').oninput=renderOutline;
$('oll').onclick=e=>{
  const k=e.target.closest('[data-olk]');if(k){e.stopPropagation();return openOlMenu(k)}
  const g=e.target.closest('[data-sg]');if(g){const id=g.dataset.sg;V.olOpen.has(id)?V.olOpen.delete(id):V.olOpen.add(id);if(V.olOpen.has(id)&&id!==V.sel)loadOlder(id).then(renderOutline);renderOutline();return}
  const b=e.target.closest('[data-turn]');if(!b)return;const sid=b.dataset.sid;
  if(!sid||sid===V.sel||threadShown().some(x=>x.id===sid)){goTurn(+b.dataset.turn);return}
  look(sid,+b.dataset.turn)};

/* ---------- threads: a session handed off goes on in a new one; together they read as one conversation ---------- */
const HMODEL={auto:'Auto',haiku:'Haiku',sonnet:'Sonnet',opus:'Opus'};
const hLabel=h=>`${HMODEL[h.model]||h.model}${h.auto&&h.model!=='auto'?' (Auto)':''} · ${h.effort}`;
const hPick=()=>({model:'auto',effort:'medium',...(A.prefs?.handoff||{}),...(V.hpick[V.sel]||{})});
// The message a new session of a thread started with when you said nothing: the handoff stands in for it.
const firstAuto=(items,h)=>{if(!h?.first)return null;const u=items.find(x=>x.kind==='user');return u&&u.text===h.first?u.n:null};
// The earlier sessions that are open above this one.
const threadShown=()=>V.thread?V.thread.sessions.filter(x=>V.openE.has(x.id)&&V.older.has(x.id)):[];
// The thread's blocks in reading order, those inside an open earlier session among them.
const threadKids=()=>[...$('thread').children].flatMap(c=>c.classList.contains('pst')?[...c.children]:[c]);
const blockOf=el=>{const b=el.closest('#thread>[data-k],#thread>.pst>[data-k]');return b?.classList.contains('pst')?null:b};
const blockAt=k=>$('thread').querySelector(`:scope>[data-k="${k}"],:scope>.pst>[data-k="${k}"]`);
const sessDay=x=>x.mts?dayOf(x.mts*1000):'';
const handHtml=h=>`<div class="hoff"><div class="ai">${md(h.sections||'')}</div><details><summary>Word for word: your messages, answers, files changed, failed commands</summary><div class="ai">${md(h.facts||'')}</div></details><div class="hmeta">Written by ${esc(hLabel(h))}${h.at?' · '+clock(new Date(h.at).toISOString()):''}</div></div>`;
function olderParts(o){
  const out=[],latest=new Map(),skip=firstAuto(o.items,o.handoff);
  for(const it of o.items)if(it.kind==='work')for(const f of it.files)latest.set(f.path,it.n);
  for(const {it,h,g} of blocksOf(o.items,{latest,skip}))out.push(['i'+(g?g.n:it.n),h]);
  return out;
}
// What a session is called: by what happened in it, else by what you first asked.
const sessName=x=>x.name||x.topic||`Session ${x.n}`;
const sessPic=x=>x.pic&&A.preview?`<span class="sth2 ht k-${x.pic.kind}">${thumb(x.pic)}</span>`:`<span class="sth2 none">${svg('chat')}</span>`;
// The earlier sessions: a row each, or, opened, the whole conversation on a sunken surface with its name kept in view.
function threadParts(){
  const T=V.thread,out=[];let rows='',key='';const flush=()=>{if(rows)out.push(['ess'+key,`<div class="ess">${rows}</div>`]);rows='';key=''};
  for(const x of T.sessions){const o=V.older.get(x.id);
    if(V.openE.has(x.id)&&o){flush();
      out.push(['pst'+x.id,null,[['psh'+x.id,`<header class="psh"><b>${esc(sessName(x))}</b><small>Session ${x.n}${sessDay(x)?' · '+esc(sessDay(x)):''}</small><span class="gap"></span><button class="ib" data-eo="${esc(x.id)}" aria-label="Fold this session" data-tip="Fold">${svg('chev-u')}</button></header>`],...olderParts(o)]])}
    else{key+=x.n;rows+=`<button class="esr" data-eo="${esc(x.id)}" aria-expanded="false" ${x.here?'':'disabled'}>${sessPic(x)}<span class="x"><b>${esc(sessName(x))}</b><small>Session ${x.n} · ${x.here?plural(x.turns||0,'turn'):'its history was deleted'}</small></span><time>${esc(sessDay(x))}</time>${V.opening===x.id?'<i class="spin"></i>':svg('chev-r')}</button>`}}
  flush();out.push(['join',joinHtml()]);
  return out;
}
/* The recap, where a new session starts: what the last one came to, the whole thread, and a question that waits for you.
   It folds to one line once you carry on. One from before recaps were written shows where its handoff said things stood. */
const bullets=(h,name,n)=>(new RegExp(`## ${name}\\s*\\n([\\s\\S]*?)(?:\\n##|$)`).exec(h?.sections||'')?.[1]||'').split('\n').filter(l=>/^[-*•]\s/.test(l)).slice(0,n).map(l=>l.replace(/^[-*•]\s+/,''));
const inlineMd=t=>md(t).trim().replace(/^<p>|<\/p>$/g,'');
function joinHtml(){
  const T=V.thread,h=T.handoff,last=T.sessions[T.sessions.length-1],wait=!!T.waiting,name=`Session ${T.n}`;
  if(!h)return `<div class="jn plain"><b>${name}</b></div>`;
  if(!(V.recap??(wait||!V.items.some(i=>i.kind==='user'&&i.n!==firstAuto(V.items,h)))))return `<button class="jn" data-rco aria-expanded="false">${svg('layers')}<b>${name}</b><span class="gap"></span><small>Recap</small>${svg('chev-d')}</button>`;
  const k=h.recap,whole=V.recapTab==='all',pts=k?.points?.length?k.points:bullets(h,'Where it is',3),q=wait&&k?.question,open=V.hopen.has(V.sel);
  const tab=(v,t)=>`<button data-rct="${v}" class="${whole===(v==='all')?'on':''}" aria-pressed="${whole===(v==='all')}">${t}</button>`;
  return `<section class="rcc"><header><b>Where it stands</b><span class="seg2">${tab('last','Last session')}${tab('all','Whole thread')}</span>${wait?'':`<button class="ib" data-rco aria-label="Fold the recap" data-tip="Fold">${svg('chev-u')}</button>`}</header>`
    +(whole?`<div class="rcb one"><div>${k?.goal?`<h4>Goal</h4><p>${inlineMd(k.goal)}</p>`:''}<h4>So far</h4><div class="sls">${T.sessions.map(x=>`<button class="esr" data-eo="${esc(x.id)}" data-go ${x.here?'':'disabled'}>${sessPic(x)}<span class="x"><b>${esc(sessName(x))}</b>${x.recap?.points?.[0]?`<small>${esc(plainMd(x.recap.points[0]))}</small>`:''}</span><time>${esc(sessDay(x))}</time></button>`).join('')}</div>${k?.holds?`<h4>Still holds</h4><p>${inlineMd(k.holds)}</p>`:''}</div></div>`
      :`<div class="rcb ${last?.pic&&A.preview?'':'one'}"><ul>${pts.map(t=>`<li>${inlineMd(t)}</li>`).join('')||'<li>Nothing was written about it.</li>'}</ul>${last?.pic&&A.preview?`<button class="rpic ht k-${last.pic.kind}" data-open="${esc(last.pic.path)}" data-tip-path="${esc(last.pic.path)}">${thumb(last.pic)}</button>`:''}</div>`)
    +(q?`<div class="rwt">${svg('bell')}<span>${inlineMd(q)}</span><button class="qbtn" data-rans>Answer</button></div>`:'')
    +`<footer><span>Written by ${esc(hLabel(h).split(' · ')[0])}</span><span class="gap"></span>${wait?'<button data-rstay data-tip="Go on in the session you had" data-tip-d="The handoff is thrown away. Your next message then reads that whole conversation again.">Stay in this session</button>':''}<button data-hand="${esc(V.sel)}" aria-expanded="${open}">Full handoff${svg(open?'chev-u':'chev-d')}</button></footer>${open?handHtml(h):''}</section>`}
// An earlier session's conversation, read once: its items numbered apart from this session's, and the handoff it began from.
const olderReq=new Map(),numbered=(items,k,id)=>{const base=-(k+1)*1e8;return items.map(it=>({...it,n:base+it.n,sid:id,...(it.kind==='work'?{files:it.files.map(f=>({...f,sid:id}))}:{})}))};
function takeWaiting(d,id){if(!d.thread?.waiting)return d;const k=d.thread.sessions.length-1;
  V.older.set(id,{items:numbered(d.items,k,id),handoff:d.thread.before||null});V.openE.add(id);d.items=[];d.run=null;d.context=null;d.cut=false;d.rewound=null;return d}
function loadOlder(id){
  if(V.older.has(id))return Promise.resolve(V.older.get(id));
  if(olderReq.has(id))return olderReq.get(id);
  const sel=V.sel,k=V.thread?.sessions.findIndex(x=>x.id===id)??-1;
  const p=api('sessions/'+id).then(d=>{const o={items:numbered(d.items,k,id),handoff:d.thread?.handoff||null};if(V.sel===sel)V.older.set(id,o);return o})
    .catch(e=>{oops(e.message);return null}).finally(()=>olderReq.delete(id));
  olderReq.set(id,p);return p;
}
// Opens or folds an earlier session, keeping what you were reading where it was. `go`: a message in it to go to, or true for its start.
// `own`: Workwood unfolds it as the session opens, with nobody pointing at its row: the view stays at the end of this session.
async function openEarlier(id,go,own){
  const T=V.thread,sel=V.sel,x=T?.sessions.find(x=>x.id===id);if(!x||!x.here)return;
  if(!V.older.has(id)){V.opening=id;renderThread();await loadOlder(id);V.opening=null;if(V.sel!==sel)return;if(!V.older.has(id)){renderThread();return}}
  // opened from its row, it unfolds downward from there: its name stays under the pointer
  const sc=$('scroll'),row=go||own?null:$('thread').querySelector(`.ess [data-eo="${CSS.escape(id)}"]`),at=row?.getBoundingClientRect().top,seen=row&&at>=0&&at<innerHeight;
  const end=own&&!awayNow();if(!own)landing=null;
  V.openE.add(id);keepPlace(renderThread,go||seen);if(end&&!landing)landing={n:null,until:performance.now()+4000};   // and stays there while its pictures come in
  if(seen){const el=$('thread').querySelector(`:scope>[data-k="pst${CSS.escape(id)}"]`);if(el)sc.scrollTop+=el.getBoundingClientRect().top-at}
  renderPanel();   // its files join what the preview steps through
  if(typeof go==='number')requestAnimationFrame(()=>goTurn(go));
  else if(go)requestAnimationFrame(()=>{const el=$('thread').querySelector(`:scope>[data-k="pst${CSS.escape(id)}"]`);if(el)$('scroll').scrollTo({top:Math.max(0,el.offsetTop),behavior:'smooth'})})}
function foldEarlier(id){const sc=$('scroll'),el=$('thread').querySelector(`:scope>[data-k="pst${CSS.escape(id)}"]`),at=el?.offsetTop??0;V.openE.delete(id);
  if(FD.open)FD.open=null;const above=el&&at+el.offsetHeight<sc.scrollTop;above?keepPlace(renderThread):renderThread();if(!above&&sc.scrollTop>at)sc.scrollTop=at;renderPanel()}
function keepPlace(draw,go){const sc=$('scroll'),h0=sc.scrollHeight,top0=sc.scrollTop,end=!awayNow();draw();if(!go)sc.scrollTop=end?sc.scrollHeight:top0+(sc.scrollHeight-h0)}
const look=(id,n)=>openEarlier(id,n??true);
function openOutline(){if(V.side!=='outline'||V.pv){V.side='outline';V.pv=null;V.full=false;$('olQ').value='';renderPanel();markTurn()}}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-eo],[data-rco],[data-rct],[data-rans],[data-rstay],[data-tbrowse],[data-hand],[data-tgo],[data-force]');if(!el)return;
  e.stopPropagation();
  if(el.dataset.force!=null){el.disabled=true;return api(`sessions/${V.sel}/stop`,{force:true}).catch(err=>{el.disabled=false;oops(err.message)})}
  if(el.dataset.tgo)return openSession(el.dataset.tgo);
  if(el.dataset.eo)V.openE.has(el.dataset.eo)&&el.dataset.go==null?foldEarlier(el.dataset.eo):openEarlier(el.dataset.eo,el.dataset.go!=null);
  else if(el.dataset.rco!=null){V.recap=el.tagName==='BUTTON'&&el.classList.contains('jn');renderThread()}
  else if(el.dataset.rct){V.recapTab=el.dataset.rct;renderThread()}
  else if(el.dataset.rans!=null)$('input').focus();
  else if(el.dataset.rstay!=null){el.disabled=true;api(`sessions/${V.sel}/handoff`,{drop:true}).catch(err=>{el.disabled=false;oops(err.message)})}
  else if(el.dataset.tbrowse!=null)openOutline();
  else{const id=el.dataset.hand;V.hopen.has(id)?V.hopen.delete(id):V.hopen.add(id);renderThread()}
});
// The outline of a thread: one group per session, the current one open; Find looks through all of them.
let olWant=null;
function renderThreadOutline(){
  const T=V.thread,E=T.sessions,q=lower($('olQ').value.trim()),cur=turnsOf();
  const groups=[...E.map(x=>({x,items:V.older.get(x.id)?.items})),{x:{id:V.sel,n:T.n,turns:cur.length,now:true},items:V.items}];
  if(q){const miss=E.filter(x=>!V.older.has(x.id));if(miss.length&&olWant!==q){olWant=q;Promise.all(miss.map(x=>loadOlder(x.id))).then(()=>{olWant=null;renderOutline()})}}
  const rec=V.olTab==='recap';fill($('olT'),`<span class="seg2"><button data-olt="msgs" class="${rec?'':'on'}">Messages</button><button data-olt="recap" class="${rec?'on':''}">Recap</button></span>`);$('olQ').placeholder='Find in this thread';$('olF').hidden=rec;
  $('bOutline').classList.toggle('on',V.side==='outline'&&!V.pv);
  if(rec){fill($('oll'),recapList(T));return}
  const html=groups.map(({x,items})=>{
    const ts=items?turnsOf(items):null,hits=q&&items?olHits(items,x.now?T.handoff:V.older.get(x.id)?.handoff,q):ts;
    if(q&&ts&&!hits.length)return '';
    const open=!!q||V.olOpen.has(x.id),n=x.now?cur.length:x.turns||0;
    const head=`<button class="sgh" data-sg="${esc(x.id)}"><span class="cv">${svg('chev-r')}</span><span class="tx"><b>${esc(x.now?`Session ${x.n}`:sessName(x))}<time>${x.now?'now':esc(sessDay(x))}</time>${x.now?'<i class="nowdot"></i>':''}</b><small>${q&&hits?`<em>${plural(hits.length,'match')}</em> · `:''}${x.now?'':`Session ${x.n} · `}${plural(n,'turn')}</small></span></button>`;
    const rows=!open?'':!ts?'<div class="skl" style="padding:6px 10px">Loading…</div>':hits.map(t=>q?olHit(t,q,x.id):`<div class="olw"><button class="olrow ${t.n===curTurn?'cur':''}" data-turn="${t.n}" data-sid="${esc(x.id)}"><time>${t.ts?clock(t.ts):''}</time><span class="tx2"><b>${esc(t.text.split('\n')[0])}</b><span class="mt">${turnMeta(t,true)}</span></span></button><button class="olk" data-olk="${t.n}" data-sid="${esc(x.id)}" data-tip="More">${svg('kebab')}</button></div>`).join('');
    return `<div class="sg ${open?'open':''} ${x.now?'here':''} ${!x.now&&V.openE.has(x.id)?'look':''}">${head}${open?`<div class="sgr">${rows}</div>`:''}</div>`}).join('');
  fill($('oll'),html||`<div class="skl" style="padding:14px 10px">${q&&olWant?'Looking…':olNone('thread')}</div>`);
}
// Every recap of the thread in one place: what it is for, then each session, the newest first.
function recapList(T){const k=T.handoff?.recap,q=T.waiting&&k?.question;
  return (k?.goal||k?.holds||q?`<div class="rs"><h3>Whole thread</h3>${k?.goal?`<p>${inlineMd(k.goal)}</p>`:''}${k?.holds?`<h4>Still holds</h4><p>${inlineMd(k.holds)}</p>`:''}${q?`<h4>Waiting on you</h4><p class="need">${inlineMd(q)}</p>`:''}</div>`:'')
    +[...T.sessions].reverse().map(x=>`<div class="rs"><h3>${esc(sessName(x))}<small>${esc(sessDay(x))}</small></h3><div class="rsb"><ul>${(x.recap?.points||[x.topic||'No recap was written of it.']).map(t=>`<li>${inlineMd(t)}</li>`).join('')}</ul>${x.pic&&A.preview?sessPic(x):''}</div></div>`).join('')}
$('olT').onclick=e=>{const b=e.target.closest('[data-olt]');if(!b)return;V.olTab=b.dataset.olt;renderOutline()};
const hlite=(t,q)=>{const i=lower(t).indexOf(q);return i<0?esc(t):esc(t.slice(0,i))+`<mark>${esc(t.slice(i,i+q.length))}</mark>`+esc(t.slice(i+q.length))};


/* ---------- context: how full it is, what fills it, and compacting on request ---------- */
const kTok=n=>n>=1e6?(n/1e6).toFixed(n%1e6?1:0)+'M':Math.round(n/1000)+'k';
function renderCtx(){const c=V.context,m=$('mCtx');if(!c||V.isNew){m.hidden=true;return}
  const d=V.ctx?.id===V.sel?V.ctx:null,pct=Math.min(100,Math.round(c.used/c.window*100)),COL=['var(--accent)','var(--warn)','var(--go)','var(--dim)','var(--hot)'],rows=(d?.rows||[]).slice(0,5),off=isWorking()||!!V.handing;
  m.innerHTML=`<div class="big"><b>${kTok(c.used)}</b><small>of ${kTok(c.window)}</small><em>${pct}%</em></div>`+
    (rows.length?`<div class="cbar">${rows.map((r,i)=>`<i style="width:${Math.min(100,r.tokens/c.window*100)}%;background:${COL[i]}"></i>`).join('')}</div><div class="clg">${rows.map((r,i)=>`<div class="crow"><i style="background:${COL[i]}"></i>${esc(r.name)}<span>${kTok(r.tokens)}</span></div>`).join('')}</div>`
      :`<div class="cbar"><i style="width:${pct}%;background:var(--accent)"></i></div><div class="cap2" id="ctxNote">${d?.err?esc(d.err):'Counting what fills it…'}</div>`)+
    `<div class="sep"></div><button class="item act2 pri" data-handoff ${off?'disabled':''}><span class="ic">${svg('arrow-r')}</span><span class="nm"><b>Continue in a new session</b><span>Handoff by <u data-hpick>${esc(hLabel(hPick()))}</u>${svg('chev-d','cv')}</span></span></button>`+
    `<button class="item act2" data-compact ${off?'disabled':''}><span class="ic">${svg('compress')}</span><span class="nm"><b>Summarise to make room</b><span>Compact · earlier detail fades</span></span></button>`}
$('pCtx').onclick=e=>{e.stopPropagation();const was=$('mCtx').hidden;closePops();hideTip();if(!was)return;
  $('mCtx').hidden=false;$('pCtx').classList.add('open');
  const id=V.sel;
  if(V.ctx?.id!==id||performance.now()-V.ctx.at>30000)countCtx(id);
  renderCtx()};
// Claude Code's own count, asked only when the breakdown is opened: it starts Claude Code on the session for a moment
// (about a second and a few hundred MB), too much for every session clicked in passing. Until then the meter shows the
// last reply's size, which a turn here brings up to date when it ends, /compact included.
function countCtx(id){V.ctx={id,at:performance.now()};
  api(`sessions/${id}/context`).then(r=>{V.ctx={id,at:performance.now(),rows:r.rows};if(V.sel===id&&r.window&&!isWorking()){V.context={...V.context,used:r.used,window:r.window};renderComposer()}},
    err=>{V.ctx={id,at:-Infinity,err:'The breakdown is not available ('+err.message+')'}}).then(()=>{if(V.sel===id&&!$('mCtx').hidden)renderCtx()})}
$('mCtx').onclick=e=>{e.stopPropagation();
  if(e.target.closest('[data-hpick]'))return openHPick(e.target.closest('[data-hpick]'));
  if(e.target.closest('[data-compact]')&&!isWorking()){closePops();sendText('/compact')}
  else if(e.target.closest('[data-handoff]')&&!isWorking()&&!V.handing){closePops();handOff()}};

/* ---------- handing off: a new session goes on from a handoff, and the old one stays to look back at ---------- */
async function handOff(text='',at=null){
  const id=V.sel,p=hPick();if(!id||V.isNew)return false;V.rewound=null;pageNote('handoff asked for '+id.slice(0,8));
  V.handing={model:p.model,effort:p.effort};drawn(renderThread);toBottom(true);drawn(renderComposer);
  try{await api(`sessions/${id}/handoff`,{model:p.model,effort:p.effort,text,...(at?{at}:{}),use:{model:curModel()||undefined,effort:curEffort()||undefined,mode:V.pick[id]?.mode||undefined}});delete V.hpick[id];return true}
  catch(e){pageNote(`handoff refused for ${id.slice(0,8)}: ${e.message}`);if(V.sel===id){V.handing=null;render()}oops('Not handed off: '+e.message,true);return false}
}
// A message kept for the new session goes back to the box when the handoff fails.
const nextBack=()=>{const m=V.nextMsg;V.nextMsg=null;if(m)backToBox([m])};
// Who writes the handoff, for this one: picked from the line under the action, or the strip; Settings holds the default.
function openHPick(anchor){
  const m=$('mHand'),p=hPick(),wasOpen=!m.hidden&&m._a===anchor;
  if(wasOpen){m.hidden=true;return}
  m._a=anchor;
  m.innerHTML=`<div class="skl">Handoff written by</div>`+[['auto','Auto','by how much went on'],['haiku','Haiku','short sessions'],['sonnet','Sonnet','most threads'],['opus','Opus','intricate ones']].map(([v,n,d])=>`<button class="item ${p.model===v?'on':''}" data-hm="${v}"><span class="nm"><b>${n}</b></span><small>${d}</small></button>`).join('')
    +`<div class="hef">${['low','medium','high'].map(v=>`<button class="${p.effort===v?'on':''}" data-he="${v}">${v}</button>`).join('')}</div><div class="cap2">Default in Settings · Sessions</div>`;
  m.hidden=false;
  const c=m.offsetParent.getBoundingClientRect(),r=anchor.getBoundingClientRect();
  m.style.left=Math.max(8,Math.min(r.left-c.left,c.width-m.offsetWidth-8))+'px';m.style.bottom=(c.bottom-r.top+6)+'px';
}
$('mHand').onclick=e=>{e.stopPropagation();const b=e.target.closest('[data-hm],[data-he]');if(!b)return;
  V.hpick[V.sel]={...V.hpick[V.sel],...(b.dataset.hm?{model:b.dataset.hm}:{effort:b.dataset.he})};
  const a=$('mHand')._a;$('mHand').hidden=true;renderComposer();if(!$('mCtx').hidden)renderCtx();if(a?.isConnected)openHPick(a)};
/* ---------- rewind: take back a message of yours and all after it, so it stops filling the context ---------- */
// Found three ways: the arrow beside a message, Esc Esc (or /rewind) in the message box, and ⋮ on a row of the outline.
// Each ends in the same menu; every rewind ends in the strip above the box, with Undo until your next message.
const canRewind=()=>!V.isNew&&!V.loading&&!busy()&&!V.handing&&!V.thread?.waiting;
// What rewinding to before message `n` takes out: how many turns, how much context, which files their turns edited.
function rwInfo(n){
  const i=V.items.findIndex(x=>x.n===n),it=V.items[i];if(!it?.uid)return null;
  const later=V.items.slice(i).filter(x=>x.kind==='user'),edits=new Set(later.flatMap(x=>x.edits||[]));
  return {it,turns:later.length,files:edits.size,gain:it.ctx&&V.context?.used>it.ctx?V.context.used-it.ctx:0};
}
// The messages a rewind can go back to, oldest first: this session's own, not the one a handoff began it with.
const rwPrompts=()=>{const skip=firstAuto(V.items,V.thread?.handoff);return V.items.filter(x=>x.kind==='user'&&x.uid&&x.n!==skip)};
// While a point is picked, what would go is dimmed under a dashed line.
function markGone(){let on=false;const at=V.rw?'i'+V.rw.n:null;
  for(const el of $('thread').children){if(at&&el.dataset.k===at)on=true;el.classList.toggle('rwgone',on&&el.dataset.k!=='rwcut')}}
const rwItems=r=>`<button class="item pri" data-rwgo><span class="ic">${svg('rewind')}</span><span class="nm"><b>Rewind to here</b></span>${r.gain?`<small>−${kTok(r.gain)}</small>`:''}</button>`
  +`<button class="item" data-rwedit><span class="ic">${svg('pencil')}</span><span class="nm"><b>Rewind and edit</b></span></button>`
  +`<button class="item" data-rwhand><span class="ic">${svg('arrow-r')}</span><span class="nm"><b>Hand off from here</b></span><small>new session</small></button>`
  +(r.files?`<div class="sep"></div><button class="rwf" data-rwfiles><span class="sw ${V.rw.files?'on':''}"></span>Undo file edits<small>${plural(r.files,'file')}</small></button>`:'');
// The menu beside the arrow, or beside the outline's ⋮ menu (`side`: open to the left of it).
function openRw(n,anchor,side){
  const r=rwInfo(n);if(!r||!canRewind())return;
  const a=anchor.getBoundingClientRect();   // before the menus close: the anchor may be in one
  closePops();V.rw={n,files:true};const m=$('rwm');m.innerHTML=rwItems(r);m.hidden=false;
  const w=m.offsetWidth,h=m.offsetHeight;
  if(side){m.style.left=Math.max(8,a.left-w-4)+'px';m.style.top=Math.max(8,Math.min(a.top,innerHeight-h-8))+'px'}
  else{m.style.left=Math.max(8,Math.min(a.right-w,innerWidth-w-8))+'px';m.style.top=(a.top-h-6>8?a.top-h-6:Math.min(a.bottom+6,innerHeight-h-8))+'px'}
  renderThread();
}
function rwAct(t,from){
  if(t.closest('[data-rwfiles]')){V.rw.files=!V.rw.files;const r=rwInfo(V.rw.n);from.innerHTML=from===$('rwm')?rwItems(r):pickHtml();return}
  const n=V.rw?.n,files=V.rw?.files!==false,it=rwInfo(n)?.it;if(!it)return;
  if(t.closest('[data-rwgo]'))doRewind(it,files,false);
  else if(t.closest('[data-rwedit]'))doRewind(it,files,true);
  else if(t.closest('[data-rwhand]')){closePops();handOff('',it.uid)}
}
$('rwm').onclick=e=>{e.stopPropagation();rwAct(e.target,$('rwm'))};
$('thread').addEventListener('click',e=>{const b=e.target.closest('[data-rw]');if(!b)return;e.stopPropagation();const n=+b.dataset.rw;if(V.rw?.n===n&&!$('rwm').hidden)return closePops();openRw(n,b)});
// The session as the service has it now (after a rewind, or its undo): items, context and the strip.
async function reread(){const id=V.sel;const d=await readSession(id);if(!d)return;if(V.sel!==id){held.delete(id);return}
  takeWaiting(d,id);if(d.thread)V.thread=d.thread;V.items=d.items;V.prs=d.prs||[];V.run=d.run;V.context=d.context;V.cut=d.cut;V.work=d.work||[];V.rewound=d.rewound||null;V.ctx=null;render();toBottom(true);loadChanges();letGo(id,d.seq)}
async function doRewind(it,files,edit){
  closePops();if(V.rwing)return;V.rwing=true;oops('');
  try{const r=await api(`sessions/${V.sel}/rewind`,{at:it.uid,files});await reread();V.rewound=r;renderStrip();if(edit)rwEdit(it.text)}
  catch(e){oops(e.message)}finally{V.rwing=false}
}
// The message you took back, in the box to change and send again.
function rwEdit(text){if(text==null)return;input.value=text;grow();fitSend();input.focus();input.setSelectionRange(input.value.length,input.value.length)}
async function unRewind(){try{await api(`sessions/${V.sel}/unrewind`,{});await reread();V.rewound=null;renderStrip()}catch(e){oops(e.message)}}
function rwStrip(){const r=V.rewound;
  return {cls:'cache rw',html:`<span class="t">${svg('rewind','ci')}<b>Rewound</b><span> · ${plural(r.turns,'turn')} out${r.undone?`, ${plural(r.undone,'file')} undone`:''}${r.filesError?' · the files were not undone':''}</span></span>`
    +`${r.text?'<button class="hc2" data-rwtext>Edit that prompt</button>':''}<button class="hgo" data-hgo>Hand off</button><button class="hc2 u" data-unrw data-tip="Put back what was taken out" data-tip-d="Until your next message">${svg('rewind')}Undo</button><button class="ib hx" data-rwx data-tip="Close">${svg('x')}</button>`}}

// Esc Esc, or /rewind: your messages above the box, newest last; Enter on one gives the same menu for it.
function openPick(){if(!canRewind()){oops(busy()?'Rewind once the turn is over.':'There is nothing to rewind here.');return}
  const l=rwPrompts();if(!l.length){oops('There is nothing to rewind here.');return}
  closePops();V.rp={sel:l.length-1,menu:false};renderPick()}
function pickHtml(){const l=rwPrompts(),p=V.rp;
  if(p.menu){const r=rwInfo(V.rw.n);return `<div class="bk"><button data-rpback data-tip="Back" data-tip-k="←">${svg('chev-l')}</button><b>${esc((r.it.text||'…').split('\n')[0])}</b><small>${r.it.ts?clock(r.it.ts):''}</small></div>${rwItems(r)}`}
  return `<div class="rph"><b>Rewind to</b><span>↑↓ <kbd>Enter</kbd> <kbd>Esc</kbd></span></div><div class="rpl">`+l.map((it,i)=>{const f=new Set(l.slice(i).flatMap(x=>x.edits||[])).size;
    return `<button class="item ${i===p.sel?'sel':''}" data-rpi="${i}"><span class="nm"><b>${esc((it.text||(it.skill?'/'+it.skill:'')||'Attachment').split('\n')[0])}</b></span>${f?`<span class="fc">${svg('file')}${f}</span>`:''}<span class="k">${it.ctx?kTok(it.ctx):''}</span></button>`}).join('')
    +`<div class="item now"><span class="nm"><b>Now</b></span><span class="k">${V.context?.used?kTok(V.context.used):''}</span></div></div>`}
function renderPick(){const m=$('rwpick');if(!V.rp){m.hidden=true;return}m.innerHTML=pickHtml();m.hidden=false;hydrate(m);m.querySelector('.item.sel')?.scrollIntoView({block:'nearest'})}
function pickTo(i){const l=rwPrompts();if(!l[i])return;V.rp.sel=i;V.rp.menu=true;V.rw={n:l[i].n,files:true};renderPick();renderThread()}
function pickBack(){V.rp.menu=false;V.rw=null;renderPick();renderThread()}
$('rwpick').onclick=e=>{e.stopPropagation();const t=e.target;
  if(t.closest('[data-rpback]'))return pickBack();
  const r=t.closest('[data-rpi]');if(r)return pickTo(+r.dataset.rpi);
  rwAct(t,$('rwpick'))};
function rwPickKey(e){
  if(!V.rp)return false;const l=rwPrompts(),p=V.rp,k=e.key;
  if(k==='Escape'){e.preventDefault();e.stopPropagation();if(p.menu)pickBack();else closePops();return true}
  if(p.menu){
    if(k==='ArrowLeft'){e.preventDefault();pickBack();return true}
    if(k==='ArrowDown'||k==='ArrowUp'){e.preventDefault();const b=[...$('rwpick').querySelectorAll('[data-rwgo],[data-rwedit],[data-rwhand],[data-rwfiles]')],i=b.indexOf(document.querySelector('#rwpick .hot'));
      b.forEach(x=>x.classList.remove('hot'));b[(i+(k==='ArrowDown'?1:-1)+b.length)%b.length]?.classList.add('hot');return true}
    if(k==='Enter'){e.preventDefault();rwAct($('rwpick').querySelector('.hot')||$('rwpick').querySelector('[data-rwgo]'),$('rwpick'));return true}
    return false;
  }
  if(k==='ArrowDown'||k==='ArrowUp'){e.preventDefault();p.sel=Math.max(0,Math.min(l.length-1,p.sel+(k==='ArrowDown'?1:-1)));renderPick();return true}
  if(k==='Enter'){e.preventDefault();pickTo(p.sel);return true}
  return false;
}
// Esc twice within half a second: as in Claude Code, it first clears what you typed; in an empty box it opens the list.
// Both presses in the same session: an Esc that stopped another one a moment ago is not the first of two here.
let lastEsc=-Infinity,lastEscIn=null;
function escEsc(e){
  if(e.key!=='Escape'||e.repeat||V.isNew)return false;
  const now=performance.now(),twice=lastEscIn===V.sel&&now-lastEsc<500;lastEsc=twice?-Infinity:now;lastEscIn=V.sel;if(!twice)return false;
  if(input.value){input.value='';V.att=[];renderAtt();grow();fitSend();renderSlash();return true}
  if(!busy()){e.stopPropagation();setTimeout(openPick);return true}
  return false;
}
// ⋮ on a row of the outline: Go to, Rewind (this session's messages only) and Copy.
function olItem(n,sid){const items=!sid||sid===V.sel?V.items:V.older.get(sid)?.items||[];return items.find(x=>x.n===n)}
function openOlMenu(k){
  const n=+k.dataset.olk,sid=k.dataset.sid||null,here=!sid||sid===V.sel,it=olItem(n,sid),can=here&&it?.uid&&canRewind()&&rwPrompts().some(x=>x.n===n);
  closePops();const m=$('olm');m._n=n;m._sid=sid;
  m.innerHTML=`<button data-olgo>${svg('arrow-r')}Go to</button>${can?`<button data-olrw>${svg('rewind')}Rewind${svg('chev-r','cv')}</button>`:''}<button data-olcopy>${svg('copy')}Copy</button>`;
  m.hidden=false;const a=k.getBoundingClientRect();m.style.left=Math.max(8,Math.min(a.right-m.offsetWidth,innerWidth-m.offsetWidth-8))+'px';
  m.style.top=(a.bottom+4+m.offsetHeight<innerHeight?a.bottom+4:a.top-m.offsetHeight-4)+'px';k.classList.add('on');
}
$('olm').onclick=e=>{e.stopPropagation();const m=$('olm'),n=m._n,sid=m._sid,t=e.target;
  if(t.closest('[data-olrw]')){const b=t.closest('[data-olrw]'),keep=m.innerHTML,pos=[m.style.left,m.style.top];openRw(n,b,true);m.innerHTML=keep;m.hidden=false;[m.style.left,m.style.top]=pos;m.querySelector('[data-olrw]')?.classList.add('on');return}
  if(t.closest('[data-olcopy]')){const it=olItem(n,sid);navigator.clipboard?.writeText(it?.text||'').catch(()=>{});closePops();return}
  if(t.closest('[data-olgo]')){closePops();const r=$('oll').querySelector(`.olrow[data-turn="${n}"]${sid?`[data-sid="${sid}"]`:''}`);r?.click()}};

// From this many tokens a quiet strip above the message box offers the handoff: the setting, or ¾ of a smaller window.
const offerAt=c=>Math.min(A.prefs?.handoff?.offer||400000,Math.round(c.window*.75));
const hDismissed=()=>{try{return JSON.parse(localStorage.getItem('ww.hoff')||'{}')}catch{return {}}};
const coldOff=()=>{try{return JSON.parse(localStorage.getItem('ww.cold')||'{}')}catch{return {}}};
// The cache line: a quiet countdown in the last ten minutes, then a warning once it has likely expired. Its × hides it
// until the next reply. It takes the strip's place, with the same handoff on offer.
function coldStrip(c,id){
  const end=coldAt(c);if(!end||coldOff()[id]===c.at)return null;
  const left=end-Date.now(),soon=Math.min(10*60000,(c.ttl||3600)*1000/3);if(left>soon)return null;
  return {cls:'cache'+(left<=0?' expired':''),html:`<span class="t">${svg('cold','ci')}<b>${left>0?`Cools in ${hm(left)}`:'Cooled'}</b><span>${left>0?'Send before then to use less of your limits':`Your next message reads all ${kTok(c.used)} tokens again`}</span></span>`
    +(left>0||PHONE?'':`<button class="hgo" data-hgo data-tip="Go on in a new session" data-tip-d="Handoff by ${esc(hLabel(hPick()))}. It reads a summary instead of the whole conversation.">Hand off</button>`)
    +`<button class="ib hx" data-cx data-tip="Close" data-tip-d="Until the next reply.">${svg('x')}</button>`}}
// The strips above the box, most urgent first: reading aloud (when its player is the strip), a rewind, the cache
// countdown, the handoff offer. The first is in front; the others wait behind it as lips, and a tab on its top edge
// counts them and opens them all, docked one above another.
function stripList(){
  const c=V.context,id=V.sel,L=[],quiet=!V.isNew&&!V.loading&&!isWorking()&&!V.handing&&!V.thread?.waiting;
  if(raHere()&&!raInHead()&&(raPlace()==='strip'||RA.pv&&raPlace()==='answer'))L.push({k:'ra',cls:'ply',html:raHtml('strip')});
  if(quiet&&V.rewound)L.push({k:'rw',...rwStrip()});
  const cold=quiet&&c&&coldStrip(c,id);if(cold)L.push({k:'cold',...cold});
  if(quiet&&c&&c.used>=offerAt(c)&&!hDismissed()[id])L.push({k:'ctx',cls:'',html:`<span class="t"><b>Context ${kTok(c.used)}</b> · earlier turns start to blur</span><span class="by">by <u data-hpick>${esc(hLabel(hPick()))}</u>${svg('chev-d','cv')}</span><button class="hgo" data-hgo>Hand off</button><button class="hc2" data-hcompact>Compact</button><button class="ib hx" data-hx data-tip="Not now" data-tip-d="It is still in the context menu and as /handoff.">${svg('x')}</button>`});
  return L}
function renderStrip(){
  const el=$('hstrip'),dk=$('hdeck'),c=V.context;
  const w=$('cWarm'),end=!V.isNew&&!isWorking()&&coldAt(c),l=end?warmLeft(end):0,note='A reply before then costs far less of your limits; after it, the next message reads the whole conversation again.';
  w.hidden=!end;w.className='cwarm'+(l>COOL?'':' cool');
  w.innerHTML=!end?'':l>COOL?`<i class="wb" style="--w:${Math.round(Math.min(1,l/(end-c.at))*100)}%"></i><span>${Math.round(l/60000)}m</span>`:svg('cold')+(l?`<span>${Math.max(1,Math.round(l/60000))}m</span>`:'');
  w.dataset.tip=l>COOL?`Warm for ${hm(l)}`:l?`Cools in ${hm(l)}`:'Cooled';w.dataset.tipD=l?note:`The next message reads all ${c?kTok(c.used):''} tokens again.`;
  fitSoon();
  const L=stripList(),[f,...rest]=L;if(!rest.length)V.deckOpen=false;
  const open=!!V.deckOpen;
  if(!f){el.hidden=true;el.className='hstrip';dk.hidden=true;raLift();return}
  el.className='hstrip '+f.cls+(open?' dopen':'');el.dataset.k=f.k;el.style.cssText=f.style||'';fill(el,f.html);el.hidden=false;
  dk.hidden=!rest.length;
  if(rest.length){dk.className='hdeck'+(open?' open':'');
    fill(dk,(open?rest.slice().reverse().map(s=>`<div class="hstrip up ${s.cls}" data-k="${s.k}" style="${s.style||''}">${s.html}</div>`).join('')
      :(rest.length>1?'<i class="lip low"></i>':'')+'<i class="lip"></i>')
      +(open?`<span class="htab open"><button data-hall-x>Close all</button><button class="fold" data-hall-fold data-tip="Fold them back">${svg('chev-d')}</button></span>`
      :`<button class="htab" data-hall data-tip="Show all">${svg('layers')}${L.length}</button>`))}
  raLift();
}
// A strip's ×, also what Close all does to each.
function closeStrip(k){
  if(k==='ra')return raStop();
  if(k==='rw')V.rewound=null;
  else if(k==='cold'){const d=coldOff();d[V.sel]=V.context?.at;const ks=Object.keys(d);if(ks.length>200)delete d[ks[0]];localStorage.setItem('ww.cold',JSON.stringify(d))}
  else if(k==='ctx'){const d=hDismissed();d[V.sel]=Date.now();const ks=Object.keys(d);if(ks.length>200)delete d[ks[0]];localStorage.setItem('ww.hoff',JSON.stringify(d))}
}
function stripClick(e){e.stopPropagation();const t=e.target;
  if(raAct(e))return;
  if(t.closest('[data-hall]')){V.deckOpen=true;return renderStrip()}
  if(t.closest('[data-hall-fold]')){V.deckOpen=false;return renderStrip()}
  if(t.closest('[data-hall-x]')){for(const s of stripList())closeStrip(s.k);V.deckOpen=false;return renderStrip()}
  if(t.closest('[data-hpick]'))return openHPick(t.closest('[data-hpick]'));
  if(t.closest('[data-unrw]'))return unRewind();
  if(t.closest('[data-rwtext]'))return rwEdit(V.rewound?.text);
  if(t.closest('[data-rwx]')){closeStrip('rw');return renderStrip()}
  if(t.closest('[data-hgo]'))handOff();
  else if(t.closest('[data-hcompact]'))sendText('/compact');
  else if(t.closest('[data-cx]')){closeStrip('cold');renderStrip()}
  else if(t.closest('[data-hx]')){closeStrip('ctx');renderStrip()}}
$('hstrip').onclick=stripClick;$('hdeck').onclick=stripClick;
// Show all folds back when you click anywhere else.
document.addEventListener('pointerdown',e=>{if(V.deckOpen&&!e.target.closest?.('#hdeck,#hstrip,.pop')){V.deckOpen=false;renderStrip()}},true);

/* ---------- read aloud: an answer, sentence by sentence, in a voice made on this computer (Kokoro, see service/speech.mjs) ---------- */
// The sentence being read is lit with the CSS Highlight API, so the answer's own HTML is never touched and survives
// the thread being drawn again. Each sentence is its own clip, kept here once made: back, forward and pause are instant.
// The player is one set of parts shown in one of three places (Settings): a strip above the box, the answer's foot
// line, or a small card that floats over the conversation and can be dragged to six spots.
const RA={on:false,home:null,sid:'',n:null,pv:null,sents:[],i:0,playing:false,wait:false,el:new Audio(),clips:new Map(),durs:new Map(),gen:0,watch:{}};
const raVoice=()=>A.prefs?.readVoice||'af_bella',raPlace=()=>A.prefs?.readPlace||'strip',raSpeed=()=>A.prefs?.readSpeed||1;
const raHere=()=>RA.on&&RA.home===V.sel&&!V.isNew;
const raIs=it=>raHere()&&RA.n===it.n&&RA.sid===(it.sid||'');
const RSPEEDS=[1,1.25,1.5,2],spdName=v=>String(v).replace(/^0/,'')+'×';
const raBtn=it=>lastAnswer(it.n,it.sid)?`<button data-ra="${it.n}"${it.sid?` data-sid="${esc(it.sid)}"`:''} class="${raIs(it)?'ok':''}" data-tip="${!A.tts?'Read aloud: set it up':raIs(it)?(RA.playing?'Pause':'Go on reading'):'Read aloud'}">${svg('spk')}</button>`:'';
// what a turn's speaker reads: its last answer, as Copy takes it, not the lines written on the way there
function turnNs(n,sid){const L=itemsOf(sid),i=L.findIndex(x=>x.n===n);if(i<0)return[];
  let k=i;while(k+1<L.length&&L[k+1].kind!=='user')k++;
  for(;k>=0&&L[k].kind!=='user';k--)if(L[k].kind==='assistant'&&L[k].text?.trim())return[L[k].n];return[]}
const raAi=(sid,n)=>document.querySelector(`#thread .ai[data-n="${n}"][data-sid="${CSS.escape(sid||'')}"]`);
// Blocks of text, each read on its own: paragraphs, list items, headings, table cells. A code block is read as "Code block".
const RBLK='p,li,h1,h2,h3,h4,h5,h6,td,th,pre';
const raBlocks=el=>[...el.querySelectorAll(RBLK)].filter(b=>!b.closest('.tfoot')&&(b.tagName==='PRE'||!b.closest('pre')));
function raTexts(b){const w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT,{acceptNode:t=>{const p=t.parentElement;return p.closest(RBLK)===b&&!p.closest('button')?1:3}}),L=[];
  while(w.nextNode())L.push(w.currentNode);return L}
const SEG=typeof Intl.Segmenter==='function'?new Intl.Segmenter('en',{granularity:'sentence'}):null;
function raSentences(sid,ns){const out=[];
  for(const n of ns){const el=raAi(sid,n);if(!el)continue;
    raBlocks(el).forEach((b,bi)=>{
      if(b.tagName==='PRE'){out.push({n,b:bi,s:0,e:0,say:'Code block.',pre:true,first:true});return}
      const txt=raTexts(b).map(t=>t.data).join('');let first=!/^LI$|^T[DH]$/.test(b.tagName);
      for(const g of SEG?SEG.segment(txt):[{index:0,segment:txt}]){let s=g.index,e=s+g.segment.length;
        while(s<e&&/\s/.test(txt[s]))s++;while(e>s&&/\s/.test(txt[e-1]))e--;
        const say=txt.slice(s,e);if(!/[\p{L}\p{N}]/u.test(say))continue;
        out.push({n,b:bi,s,e,say,first});first=false}})}
  return out}
function raRange(x){const el=raAi(RA.sid,x.n),b=el&&raBlocks(el)[x.b];if(!b)return null;const r=document.createRange();
  if(x.pre){r.selectNodeContents(b);return r}
  let pos=0,set=false;
  for(const t of raTexts(b)){const L=t.data.length;
    if(!set&&x.s<=pos+L){r.setStart(t,x.s-pos);set=true}
    if(set&&x.e<=pos+L){r.setEnd(t,x.e-pos);return r}
    pos+=L}
  return null}
function raPaint(){pvLight();const H=window.CSS?.highlights;if(!H)return;H.delete('ra-now');H.delete('ra-done');
  if(!raHere()||RA.pv)return;
  const now=RA.sents[RA.i]&&raRange(RA.sents[RA.i]);if(now)H.set('ra-now',new Highlight(now));
  const done=RA.sents.slice(0,RA.i).map(raRange).filter(Boolean);if(done.length)H.set('ra-done',new Highlight(...done))}
// The clips: made by the service one at a time, kept here by voice and text.
const raUrl=(say,voice)=>`/api/speak?token=${encodeURIComponent(TOKEN)}&voice=${voice}&text=${encodeURIComponent(say)}`;
function raFetch(say,voice=raVoice()){const k=voice+'|'+say;
  if(!RA.clips.has(k)){const p=fetch(raUrl(say,voice)).then(async r=>{if(!r.ok)throw new Error((await r.json().catch(()=>({}))).error||'Could not read that aloud.');return URL.createObjectURL(await r.blob())});
    p.catch(()=>RA.clips.delete(k));RA.clips.set(k,p);
    if(RA.clips.size>400){const [old,op]=RA.clips.entries().next().value;RA.clips.delete(old);op.then(u=>URL.revokeObjectURL(u),()=>{})}}
  return RA.clips.get(k)}
// how long each sentence takes, at normal speed: known once its clip has loaded, guessed from its length before
const raDur=x=>RA.durs.get(raVoice()+'|'+x.say)??x.say.length/15;
const mss=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function raTime(){const sp=raSpeed(),S=RA.sents;let done=0,all=0;S.forEach((x,i)=>{const d=raDur(x);all+=d;if(i<RA.i)done+=d});
  return `<b>${mss((done+(RA.el.currentTime||0))/sp)}</b> / ${mss(all/sp)}`}
function raFrac(){const x=RA.sents[RA.i],d=RA.el.duration||(x&&raDur(x));return d?Math.min(1,(RA.el.currentTime||0)/d):0}
// One segment a sentence; past 12 sentences, one smooth bar with a notch where each paragraph starts.
function raBar(){const N=RA.sents.length,f=raFrac();
  if(N<=12)return RA.sents.map((x,i)=>`<i class="${i<RA.i?'d':i===RA.i?'n':''}"${i===RA.i?` style="--f:${f*100}%"`:''}></i>`).join('');
  return `<span class="cont"><b style="width:${(RA.i+f)/N*100}%"></b>${RA.sents.map((x,i)=>i&&x.first?`<u style="left:${i/N*100}%"></u>`:'').join('')}</span>`}
function raHtml(where){
  const tr=`<button class="tb" data-ra-back data-tip="Back a sentence" data-tip-k="←">${svg('rback')}</button><button class="rapp ${RA.wait?'wait':''}" data-ra-pp data-tip="${RA.playing?'Pause':'Play'}" data-tip-k="Space">${svg(RA.playing?'rpause':'rplay')}</button><button class="tb" data-ra-fwd data-tip="Forward a sentence" data-tip-k="→">${svg('rfwd')}</button>`,
    bar=`<span class="sc ${RA.sents.length>12?'long':''}" data-ra-bar>${raBar()}</span>`,tm=`<span class="tm" data-ra-tm>${raTime()}</span>`,
    spd=`<button class="spd" data-ra-spd data-tip="Speed">${spdName(raSpeed())}</button>`,cx=`<button class="cx" data-ra-x data-tip="Stop" data-tip-k="Esc">${svg('x')}</button>`,
    cnt=`<span data-ra-cnt>${RA.i+1} of ${RA.sents.length}</span>`,sec=RA.pv?`<span data-ra-sec>${esc(RA.sents[RA.i]?.sec||'')}</span> · `:'';
  if(where==='strip')return `<span class="rap">${tr}<span class="ttl"><b>Reading aloud</b> · ${sec}${cnt}</span>${bar}${tm}${spd}${cx}</span>`;
  if(where==='head')return `<span class="rap">${tr}<span class="ttl"><b>Reading aloud</b> · ${sec}${cnt}</span>${bar}${tm}${spd}${cx}</span>`;
  if(where==='answer')return `<span class="rap">${tr}${bar}${tm}${spd}${cx}</span>`;
  return `<span class="grip" data-ra-grip data-tip="Drag to move"></span><div class="r1 rap"><span class="vis ${RA.playing?'on':''}"><u></u><u></u><u></u><u></u></span><span class="ttl"><b>Reading aloud</b> · sentence ${cnt}</span>${spd}${cx}</div><div class="rap">${tr}${bar}${tm}</div>`}
// What changes while it reads, put in place without drawing the player again.
function raUpdate(){
  document.querySelectorAll('[data-ra-bar]').forEach(e=>{e.innerHTML=raBar();e.classList.toggle('long',RA.sents.length>12)});
  document.querySelectorAll('[data-ra-tm]').forEach(e=>e.innerHTML=raTime());
  document.querySelectorAll('[data-ra-cnt]').forEach(e=>e.textContent=`${RA.i+1} of ${RA.sents.length}`);
  document.querySelectorAll('[data-ra-sec]').forEach(e=>e.textContent=RA.sents[RA.i]?.sec||'');
  document.querySelectorAll('[data-ra-spd]').forEach(e=>e.textContent=spdName(raSpeed()));
  document.querySelectorAll('[data-ra-pp]').forEach(e=>{e.innerHTML=svg(RA.playing?'rpause':'rplay');e.classList.toggle('wait',RA.wait);e.dataset.tip=RA.playing?'Pause':'Play'});
  document.querySelectorAll('.mcard .vis').forEach(e=>e.classList.toggle('on',RA.playing&&!RA.wait))}
// Draw the player where it belongs, and the speakers' state.
function raShow(){renderThread();renderStrip();raMini();raHead();raPaint()}
function raStart(sid,n,i=0){
  const S=raSentences(sid||'',turnNs(n,sid||undefined));if(!S.length)return;
  Object.assign(RA,{on:true,home:V.sel,sid:sid||'',n,pv:null,sents:S,playing:true});raShow();raPlay(i)}
function raStop(){if(!RA.on)return;RA.on=false;RA.playing=false;RA.wait=false;RA.gen++;RA.el.pause();RA.el.removeAttribute('src');RA.el.load();raShow()}
function raVisible(r){if(!r)return false;const a=r.getBoundingClientRect(),s=$('scroll').getBoundingClientRect();return a.bottom>s.top&&a.top<s.bottom-40}
// Follow the reading down the page, but only while you are following it: if the sentence before was in view.
function raFollow(prev){if(!raHere())return;const r=RA.sents[RA.i]&&raRange(RA.sents[RA.i]);if(!r||!prev)return;
  const a=r.getBoundingClientRect(),s=$('scroll').getBoundingClientRect();
  if(a.bottom>s.bottom-60||a.top<s.top)$('scroll').scrollBy({top:a.top-s.top-s.height/3,behavior:'smooth'})}
async function raPlay(i){
  const prev=raVisible(RA.sents[RA.i]&&raRange(RA.sents[RA.i]));
  const g=++RA.gen,x=RA.sents[i];if(!x)return raStop();
  RA.i=i;RA.wait=true;RA.el.pause();raPaint();raUpdate();raFollow(prev);
  let url;try{url=await raFetch(x.say)}catch(e){if(g===RA.gen){oops(e.message);raStop()}return}
  if(g!==RA.gen)return;
  RA.wait=false;const a=RA.el;a.src=url;a.preservesPitch=true;a.playbackRate=raSpeed();
  if(RA.playing)a.play().catch(()=>{});
  raUpdate();
  for(const k of [1,2])if(RA.sents[i+k])raFetch(RA.sents[i+k].say).catch(()=>{});   // the next ones are made while this one plays
}
RA.el.onended=()=>{if(!RA.on)return;if(RA.i+1<RA.sents.length)raPlay(RA.i+1);else raStop()};
RA.el.ontimeupdate=()=>{if(RA.on)raUpdate()};
RA.el.onloadedmetadata=()=>{const x=RA.sents[RA.i];if(x&&isFinite(RA.el.duration))RA.durs.set(raVoice()+'|'+x.say,RA.el.duration);RA.el.playbackRate=raSpeed()};
function raToggle(){if(!RA.on)return;RA.playing=!RA.playing;
  if(RA.playing){if(RA.el.ended)return raPlay(RA.i+1<RA.sents.length?RA.i+1:0);if(!RA.wait)RA.el.play().catch(()=>{})}else RA.el.pause();
  raUpdate();renderThread();raHead()}
const raGo=i=>{if(RA.on)raPlay(Math.max(0,Math.min(RA.sents.length-1,i)))};
function raStep(d,para){if(!RA.on)return;let i=RA.i+d;
  if(para){i=RA.i;do i+=d;while(i>0&&i<RA.sents.length&&!RA.sents[i].first)}
  raGo(i)}
async function raSpeedNext(){const v=RSPEEDS[(RSPEEDS.indexOf(raSpeed())+1)%RSPEEDS.length];RA.el.playbackRate=v;
  A.prefs={...A.prefs,readSpeed:v};raUpdate();try{A.prefs=await api('settings',{readSpeed:v})}catch(e){oops(e.message)}}
function raAct(e){const b=e.target.closest('[data-ra-pp],[data-ra-back],[data-ra-fwd],[data-ra-spd],[data-ra-x],[data-ra-bar]');if(!b)return false;e.stopPropagation();
  const d=b.dataset;
  if('raPp' in d)raToggle();else if('raBack' in d)raStep(-1);else if('raFwd' in d)raStep(1);
  else if('raSpd' in d)raSpeedNext();else if('raX' in d)raStop();
  else{const r=b.getBoundingClientRect();raGo(Math.floor((e.clientX-r.left)/r.width*RA.sents.length))}
  return true}
document.addEventListener('click',e=>{if(raAct(e))return;
  const b=e.target.closest('[data-ra]');if(b){e.stopPropagation();if(!A.tts){hideTip();openSettings(STABS.indexOf('Speech'));return}const n=+b.dataset.ra,sid=b.dataset.sid||'';
    if(raHere()&&RA.n===n&&RA.sid===sid)raToggle();else raStart(sid,n);return}
  // a click on a sentence of the answer being read reads from there
  if(!raHere()||e.target.closest('button,a,pre,.tfoot')||!getSelection().isCollapsed)return;
  const ai=e.target.closest('#thread .ai[data-n]');if(!ai||ai.dataset.sid!==RA.sid)return;
  const p=document.caretRangeFromPoint?.(e.clientX,e.clientY);if(!p)return;
  const i=RA.sents.findIndex(x=>{const r=raRange(x);try{return r&&r.isPointInRange(p.startContainer,p.startOffset)}catch{return false}});
  if(i>=0){RA.playing=true;raGo(i)}});
// pointing at a speaker starts making its first sentence, so it plays sooner
document.addEventListener('pointerover',e=>{const b=e.target.closest?.('[data-ra]');if(!b||b._warm||!A.tts)return;b._warm=1;
  const S=raSentences(b.dataset.sid||'',turnNs(+b.dataset.ra,b.dataset.sid||undefined));if(S[0])raFetch(S[0].say).catch(()=>{})});
// Esc stops; with the message box empty (or nothing typed into), Space pauses and ← → step a sentence, with Shift a paragraph.
addEventListener('keydown',e=>{if(!raHere()||e.ctrlKey||e.metaKey||e.altKey)return;
  const t=e.target,typing=t.closest?.('input,textarea,select,[contenteditable="true"],#xt,#lgx');
  if(e.key==='Escape'){if(document.querySelector('.pop:not([hidden])')||!$('sdim').hidden||!$('lbx').hidden||(R&&!R.done))return;
    e.preventDefault();e.stopImmediatePropagation();raStop();return}
  if(typing&&!(t.id==='input'&&!t.value))return;
  if(e.key===' '&&!e.shiftKey){e.preventDefault();e.stopImmediatePropagation();raToggle()}
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopImmediatePropagation();raStep(e.key==='ArrowRight'?1:-1,e.shiftKey)}},true);
// Reading goes on only in the session you are looking at: open another and it pauses, and it is there when you come back.
function raSeen(){if(RA.on&&RA.home!==V.sel&&RA.playing){RA.playing=false;RA.el.pause()}raMini()}
// Read answers when a turn ends (Settings): the session you are looking at, when its turn ends while you look at it.
function raTurnEnd(working){const k=V.sel,w=RA.watch;
  if(w.sel===k&&w.w&&!working&&!V.loading&&!V.isNew&&A.tts&&A.prefs?.readAuto&&!document.hidden)setTimeout(()=>{
    if(V.sel!==k||isWorking())return;const u=V.items.findLastIndex(x=>x.kind==='user'),L=V.items.slice(u+1);
    const it=L.findLast(x=>x.kind==='done')||L.findLast(x=>x.kind==='assistant'&&x.text);if(it)raStart('',it.n)},600);
  RA.watch={sel:k,w:!!working&&!V.loading}}
// Reading a previewed page. The page is another site, so a helper the service adds to it (preview-read.js) finds the
// sections of words, lights the sentence and offers Read section and Read aloud; it talks to the window by messages.
const PV={key:null,secs:[]};
const pvWin=()=>$('stage').querySelector('iframe.pvf')?.contentWindow;
const pvAll=()=>PV.secs.flatMap(s=>s.sents.map(x=>({...x,sec:s.title})));
const raInHead=()=>RA.on&&V.full&&!!staged&&!$('pvw').hidden;
function pvGone(){PV.key=null;PV.secs=[];$('bRead').hidden=true;if(RA.on&&RA.pv)raStop()}
function pvStart(sents,label){if(!sents.length)return;
  Object.assign(RA,{on:true,home:V.sel,sid:'',n:null,pv:{key:staged,label},sents,playing:true});raShow();raPlay(0)}
function pvLight(){const w=pvWin();if(!w)return;const on=raHere()&&RA.pv?.key===staged;
  w.postMessage({ww:'ra',t:'light',reading:on?RA.sents.map(x=>x.id):null,now:on?RA.sents[RA.i]?.id:null,done:on?RA.sents.slice(0,RA.i).map(x=>x.id):[]},'*')}
// the header's speaker, or the player itself when the preview is full width and the message box is hidden
let raWasHead=false;
function raHead(){const h=$('pRa'),inH=raInHead()&&raHere(),pvOn=raHere()&&!!RA.pv;
  if(inH!==raWasHead){raWasHead=inH;renderStrip();raMini()}
  h.hidden=!inH;h.innerHTML=inH?raHtml('head'):'';
  const b=$('bRead');b.hidden=inH||!A.tts||!PV.secs.length;b.classList.toggle('on',pvOn);
  b.dataset.tip=pvOn?(RA.playing?'Pause':'Go on reading'):'Read page aloud'}
$('bRead').onclick=()=>{if(raHere()&&RA.pv)raToggle();else pvStart(pvAll(),'page')};
$('pRa').addEventListener('click',e=>raAct(e));
addEventListener('message',e=>{const m=e.data;if(!m||m.ww!=='ra'||e.source!==pvWin())return;
  if(m.t==='secs'){PV.key=staged;PV.secs=m.secs||[];raHead()}
  else if(m.t==='read')pvStart(m.sents||[],m.title);
  else if(m.t==='go'&&raHere()&&RA.pv){const i=RA.sents.findIndex(x=>x.id===m.id);if(i>=0){RA.playing=true;raGo(i)}}
  else if(m.t==='key'&&raHere()){if(m.key==='Escape')raStop();else if(m.key===' ')raToggle();else raStep(m.key==='ArrowRight'?1:-1,m.shift)}});
// a page that loads says hello back with what it can read; the accent comes along so the lit sentence matches
$('stage').addEventListener('load',e=>{if(e.target.matches?.('iframe.pvf'))e.target.contentWindow.postMessage({ww:'ra',t:'hello',acc:getComputedStyle(document.body).getPropertyValue('--accent').trim()},'*')},true);
// Find in a previewed page (Ctrl+F, or the header's magnifier). A helper the service adds to the page (preview-find.js)
// finds and lights the matches; the bar sits over the page's top right corner, so nothing moves.
const PF={n:0,i:0,on:null};
const pvPage=()=>!$('pvw').hidden&&!!$('stage').querySelector('iframe[data-find]');
const pfSend=m=>pvWin()?.postMessage({ww:'find',...m},'*');
function pfCount(){const q=$('pfQ').value.trim();$('pfN').textContent=q?PF.n?`${PF.i} of ${PF.n}`:'No results':'';
  $('pfBar').classList.toggle('none',!!q&&!PF.n);$('pfUp').disabled=$('pfDn').disabled=!PF.n}
function pfOpen(sel){if(!pvPage())return false;const q=$('pfQ');$('pfBar').hidden=false;$('bPFind').classList.add('on');
  if(sel)q.value=sel;q.focus();q.select();if(q.value.trim())pfSend({t:'q',q:q.value});pfCount();return true}
function pfClose(){if($('pfBar').hidden)return;$('pfBar').hidden=true;$('bPFind').classList.remove('on');pfSend({t:'clear'});PF.n=PF.i=0;pfCount()}
const pfStep=d=>{if($('pfQ').value.trim())pfSend({t:'step',dir:d})};
// a new page in the preview: the bar stays open over another page (which finds again once loaded), and goes with the rest
function pfStage(){const pg=pvPage();$('bPFind').disabled=!pg;const k=pg?staged:null;if(k===PF.on)return;PF.on=k;PF.n=PF.i=0;pfCount();if(!pg)pfClose()}
$('bPFind').onclick=()=>$('pfBar').hidden?pfOpen():pfClose();
$('pfX').onclick=()=>pfClose();
$('pfUp').onclick=()=>pfStep(-1);$('pfDn').onclick=()=>pfStep(1);
$('pfQ').oninput=()=>{PF.n=PF.i=0;pfSend({t:'q',q:$('pfQ').value});pfCount()};
$('pfQ').onkeydown=e=>{if(e.key==='Enter'||e.key==='F3'){e.preventDefault();pfStep(e.shiftKey?-1:1)}
  else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();pfClose()}};
document.addEventListener('keydown',e=>{const k=e.key.toLowerCase(),mod=(e.ctrlKey||e.metaKey)&&!e.altKey;if(e.target.closest?.('#xt,#lgx'))return;
  if(mod&&!e.shiftKey&&k==='f'){const sel=String(getSelection()||'').trim().slice(0,200);
    if(pvPage()&&(e.target.closest?.('#panel')||$('split').classList.contains('full')||!cfCan())){e.preventDefault();pfOpen(sel)}
    else if(cfCan()){e.preventDefault();cfOpen(sel)}}
  else if((e.key==='F3'||mod&&k==='g')&&e.target!==$('pfQ')&&e.target!==$('cfQ')){
    const pf=!$('pfBar').hidden,cf=!$('cfBar').hidden;if(!pf&&!cf)return;e.preventDefault();
    if(cf&&!(pf&&e.target.closest?.('#panel')))cfStep(e.shiftKey?-1:1);else pfStep(e.shiftKey?-1:1)}});
addEventListener('message',e=>{const m=e.data;if(!m||m.ww!=='find'||e.source!==pvWin())return;
  if(m.t==='n'){if(!$('pfBar').hidden&&m.q!==$('pfQ').value)return;PF.n=m.n;PF.i=m.i;pfCount()}
  else if(m.t==='ready'){if(!$('pfBar').hidden&&$('pfQ').value.trim())pfSend({t:'q',q:$('pfQ').value})}
  else if(m.t==='key'){if(m.key==='f')pfOpen(m.sel);else if(m.key==='next'){if($('pfBar').hidden)pfOpen();else pfStep(m.shift?-1:1)}else if(m.key==='Escape')pfClose()}});
/* ---------- find in the conversation (Ctrl F, or Find in ⋮) ----------
   The bar of the preview's find, over the conversation. It looks through the thread as drawn: your messages and the
   agent's answers, and with Steps the commands it ran and what they printed. Steps that are folded, or a command or
   output not shown, still count: their matches are reckoned from the items, and stepping onto one opens what holds it
   until you step off. The earlier sessions of a thread not shown above are counted too, and shown when you step into
   them. Matches are lit with the browser's highlight API, so nothing is written into the thread and a render keeps them. */
const cfSteps=()=>localStorage.getItem('ww.findSteps')==='1';
const cfCan=()=>!PHONE&&!!V.sel&&!V.isNew&&view()==='chat';
const plainMd=t=>String(t||'').replace(/```chart\n([\s\S]*?)```/g,(_,c)=>readChart(c)?.title||'').replace(/!?\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/\*\*|__|`/g,'').replace(/^#{1,6}\s+/gm,'');
// lower case that keeps every character's length, so a place in the lowered text is the same place in the text
const lower=t=>{const l=t.toLowerCase();return l.length===t.length?l:[...t].map(c=>{const x=c.toLowerCase();return x.length===c.length?x:c}).join('')};
const cfCount=(s,q)=>{if(!q||!s)return 0;s=lower(s);let n=0,k=0;while((k=s.indexOf(q,k))>=0){n++;k+=q.length}return n};
const cfStepText=x=>x.group==='agent'?'':[x.what,x.cmd,x.out,x.report].filter(Boolean).join('\n');
const cfItemText=(it,steps)=>it.kind==='user'?ptSplit(it.text).text:it.kind==='assistant'?plainMd(it.text):it.kind==='tools'&&steps?it.tools.map(cfStepText).join('\n'):'';
const itemByN=n=>{for(const L of [V.items,...[...V.older.values()].map(o=>o.items)]){const it=L.find(x=>x.n===n);if(it)return it}return null};
// What the thread shows that is not the conversation: buttons, times, the foot of a turn, the seams of a thread
const CF_SKIP='button,svg,time,summary,.tfoot,.macts,.stm,.newline,.w1,.seam,.tstub,.stt,.el,.stl,.rwcut,.sys,.hmeta,.loading,.empty,.sth>b,.stg,[hidden]';
function cfScan(q,steps){
  const out=[],th=$('thread'),w=document.createTreeWalker(th,NodeFilter.SHOW_TEXT);
  // each block's text is joined, so a match may run across the spans in it (a bold word, a lit command)
  let blk=null,txt='',nodes=[];
  const flush=()=>{if(nodes.length){const low=lower(txt);let k=0;while((k=low.indexOf(q,k))>=0){out.push(rangeAt(nodes,k,k+q.length));k+=q.length}}nodes=[];txt=''};
  for(let n;(n=w.nextNode());){const el=n.parentElement;
    if(!n.data||el.closest(CF_SKIP)||el.closest('details:not([open])')||!steps&&el.closest('.steps'))continue;
    const b=el.closest('p,li,pre,h1,h2,h3,h4,h5,h6,td,th,div');if(b!==blk){flush();blk=b}
    nodes.push({n,at:txt.length});txt+=n.data}
  flush();return out}
function rangeAt(nodes,a,b){const r=new Range();let i=0;while(i+1<nodes.length&&nodes[i+1].at<=a)i++;r.setStart(nodes[i].n,a-nodes[i].at);
  let j=i;while(j+1<nodes.length&&nodes[j+1].at<b)j++;r.setEnd(nodes[j].n,b-nodes[j].at);return r}
const cfBadge=(el,html)=>el?.insertAdjacentHTML('beforeend',`<span class="fnd">${html}</span>`);
// The matches in order. A step's match not on screen is an entry of its own (virt), after those of its group that are.
function cfScanAll(){
  const q=lower($('cfQ').value.trim()),steps=cfSteps(),th=$('thread');
  FD.list=[];FD.hidden=0;FD.earlier=[];th.querySelectorAll('.fnd').forEach(e=>e.remove());if(!q)return;
  const tm=new Map();let tn=null;for(const c of threadKids()){if(c.classList.contains('me')&&/^i-?\d+$/.test(c.dataset.k||''))tn=+c.dataset.k.slice(1);tm.set(c,tn)}
  const dom=cfScan(q,steps).map(r=>({r,el:blockOf(r.startContainer.parentElement)})).filter(e=>e.el);
  const G=[];
  for(const p of th.querySelectorAll(':scope>.acts,:scope>.pst>.acts')){const g=WK.get(+String(p.dataset.k).slice(1));if(!g)continue;
    // what the agent said on the way is found like any message; what its steps hold, only with Steps on
    const said=g.says.reduce((a,x)=>a+cfCount(plainMd(x.text),q),0),ran=cfCount(g.tools.map(cfStepText).join('\n'),q);if(!said&&!ran)continue;
    if(!steps&&ran){FD.hidden+=ran;if(!said)cfBadge(p.querySelector('.act,.chb'),ran)}
    const h=said+(steps?ran:0)-dom.filter(e=>e.el===p).length;if(h<=0)continue;G.push({p,h});if(!p.classList.contains('open'))cfBadge(p.querySelector('.act,.chb'),h)}
  let g=0;const put=x=>{for(let k=0;k<x.h;k++)FD.list.push({virt:true,el:x.p})};
  for(const e of dom){while(g<G.length&&G[g].p!==e.el&&G[g].p.compareDocumentPosition(e.el)&Node.DOCUMENT_POSITION_FOLLOWING)put(G[g++]);FD.list.push(e)}
  while(g<G.length)put(G[g++]);
  for(const e of FD.list)e.turn=tm.get(e.el)??null;
  // the earlier sessions of the thread not shown above: read (as the outline's find does) and counted
  const T=V.thread;if(T){const E=T.sessions,need=[];
    for(let k=0;k<E.length;k++){if(V.openE.has(E[k].id)||!E[k].here)continue;const o=V.older.get(E[k].id);if(!o){need.push(E[k].id);continue}
      const n=o.items.reduce((a,it)=>a+cfCount(cfItemText(it,steps),q),0);if(n){FD.earlier.push({k,n});th.querySelector(`.ess [data-eo="${CSS.escape(E[k].id)}"] .x`)?.insertAdjacentHTML('afterend',`<span class="fnd">${plural(n,'match')}</span>`)}}
    if(need.length&&FD.want!==q){FD.want=q;const sel=V.sel;Promise.all(need.map(loadOlder)).then(()=>{FD.want=null;if(V.sel===sel&&!$('cfBar').hidden)cfFind(true)})}}}
const cfTop=e=>(e.virt?e.el:e.r).getBoundingClientRect().top;
// the match nearest the middle of what you're reading
function cfNear(){const L=FD.list,sc=$('scroll').getBoundingClientRect(),mid=sc.top+sc.height/2;let lo=0,hi=L.length-1;
  while(lo<hi){const m=(lo+hi)>>1;if(cfTop(L[m])<mid)lo=m+1;else hi=m}
  if(lo>0&&Math.abs(cfTop(L[lo-1])-mid)<Math.abs(cfTop(L[lo])-mid))lo--;return lo}
const cfKeep=()=>{const e=FD.list[FD.i];FD.cur=e?{k:e.el.dataset.k,j:FD.list.filter(x=>x.el===e.el).indexOf(e)}:null};
function cfFind(keep,go){
  if($('cfBar').hidden)return;if(!cfCan())return cfClose();
  cfScanAll();let i=-1;
  if(keep&&FD.cur){const same=FD.list.filter(e=>e.el.dataset.k===FD.cur.k);if(same.length)i=FD.list.indexOf(same[Math.min(FD.cur.j,same.length-1)])}
  if(i<0&&FD.list.length)i=cfNear();
  FD.i=i;cfMark(go??!keep)}
function cfSoon(){if($('cfBar').hidden)return;clearTimeout(FD.t);FD.t=setTimeout(()=>cfFind(true),60)}
function cfMark(go){
  const cur=FD.list[FD.i];cfKeep();
  if(window.CSS?.highlights){const all=new Highlight();for(const e of FD.list)if(!e.virt)all.add(e.r);CSS.highlights.set('ww-find',all);
    if(cur&&!cur.virt){const c=new Highlight(cur.r);c.priority=1;CSS.highlights.set('ww-find-cur',c)}else CSS.highlights.delete('ww-find-cur')}
  FD.turns=new Map();for(const e of FD.list)if(e.turn!=null)FD.turns.set(e.turn,'fh');if(cur?.turn!=null)FD.turns.set(cur.turn,'fc');
  if(go&&cur){const sc=$('scroll'),s=sc.getBoundingClientRect(),r=(cur.virt?cur.el:cur.r).getBoundingClientRect();
    if(r.top<s.top+56||r.bottom>s.bottom-40)sc.scrollTop+=r.top-s.top-s.height/3}
  cfPaint();renderRail()}
function cfPaint(){
  const q=$('cfQ').value.trim(),n=FD.list.length,ea=FD.earlier.reduce((a,x)=>a+x.n,0),ex=[];
  if(ea)ex.push(`<u data-cfe>+${ea} earlier</u>`);if(FD.hidden)ex.push(`<u data-cfs>+${FD.hidden} in Steps</u>`);
  $('cfN').innerHTML=!q?'':(n?`${FD.i+1} of ${n}`:ex.length?'None here':'No results')+(ex.length?' · '+ex.join(' · '):'');
  $('cfBar').classList.toggle('none',!!q&&!n&&!ex.length);$('cfUp').disabled=!n&&!ea;$('cfDn').disabled=!n;
  $('cfSteps').classList.toggle('on',cfSteps());$('bCFind').classList.toggle('on',!$('cfBar').hidden)}
// Going to a match: one in steps not on screen opens them; leaving steps the find opened folds them back.
function cfGo(i,d=1){const e=FD.list[i];if(!e)return;
  if(e.virt)return cfOpenGroup(e.el,d);
  FD.i=i;if(FD.open&&e.el.dataset.k!=='i'+FD.open.n){FD.open=null;cfKeep();renderThread();return cfFind(true,true)}
  cfMark(true)}
function cfOpenGroup(p,d){const n=+String(p.dataset.k).slice(1),it=WK.get(n);if(!it)return;
  const q=lower($('cfQ').value.trim()),o={n,code:new Set(),out:new Set()};
  for(const x of it.tools){if(cfCount([x.what,x.cmd].filter(Boolean).join('\n'),q))o.code.add(x.id);if(x.out&&cfCount(x.out,q)){o.code.add(x.id);o.out.add(x.id)}}
  FD.open=o;FD.cur=null;renderThread();cfScanAll();
  for(const x of it.tools)if(o.out.has(x.id))fullOut(x);
  const el=blockAt('i'+n),own=[];FD.list.forEach((e,i)=>{if(e.el===el&&!e.virt)own.push(i)});
  FD.i=own.length?(d<0?own[own.length-1]:own[0]):Math.max(0,FD.list.findIndex(e=>e.el===el));cfMark(true)}
function cfStep(d){if(!$('cfQ').value.trim())return;const n=FD.list.length;let i=FD.i;
  for(let t=0;t<n;t++){if(d<0&&i<=0&&FD.earlier.length)return cfIntoEarlier();i=(i+d+n)%n;const e=FD.list[i];
    if(!(e.virt&&FD.open&&e.el.dataset.k==='i'+FD.open.n))return cfGo(i,d)}   // what the opened steps still don't show is passed over
  if(d<0&&FD.earlier.length)cfIntoEarlier()}
// Up past the first match: the earlier sessions down to the newest one with a match show above, and the find goes on there.
function cfIntoEarlier(){const T=V.thread,last=FD.earlier[FD.earlier.length-1];if(!T||!last)return;
  const keep=FD.list[0]?.el||null,sc=$('scroll'),h0=sc.scrollHeight,top0=sc.scrollTop;
  V.openE.add(T.sessions[last.k].id);FD.open=null;renderThread();sc.scrollTop=top0+(sc.scrollHeight-h0);renderPanel();
  cfScanAll();const k=keep?FD.list.findIndex(e=>e.el===keep):-1;cfGo(k>0?k-1:FD.list.length-1,-1)}
function cfTurn(n){const i=FD.list.findIndex(e=>e.turn===n);if(i<0)return false;cfGo(i);return true}
function cfOpen(sel){if(!cfCan())return;const q=$('cfQ'),was=$('cfBar').hidden;$('cfBar').hidden=false;if(sel)q.value=sel;q.focus();q.select();
  if(was||sel){FD.cur=null;cfFind(false)}else cfPaint()}
function cfClose(){if($('cfBar').hidden)return;$('cfBar').hidden=true;
  window.CSS?.highlights?.delete('ww-find');window.CSS?.highlights?.delete('ww-find-cur');
  FD.list=[];FD.i=-1;FD.cur=null;FD.hidden=0;FD.earlier=[];FD.turns=new Map();$('thread').querySelectorAll('.fnd').forEach(e=>e.remove());
  cfPaint();renderRail();if(FD.open){FD.open=null;renderThread()}}
$('bCFind').onclick=()=>$('cfBar').hidden?cfOpen():cfClose();
$('cfX').onclick=()=>cfClose();
$('cfUp').onclick=()=>cfStep(-1);$('cfDn').onclick=()=>cfStep(1);
$('cfSteps').onclick=()=>{localStorage.setItem('ww.findSteps',cfSteps()?'0':'1');if(!cfSteps()&&FD.open){FD.open=null;renderThread()}cfFind(true);$('cfQ').focus()};
$('cfN').onclick=e=>{if(e.target.closest('[data-cfe]'))cfIntoEarlier();else if(e.target.closest('[data-cfs]'))$('cfSteps').click()};
$('cfQ').oninput=()=>{FD.cur=null;if(FD.open){FD.open=null;renderThread()}cfFind(false)};
$('cfQ').onkeydown=e=>{if(e.key==='Enter'||e.key==='F3'){e.preventDefault();cfStep(e.shiftKey?-1:1)}
  else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cfClose()}};
// The mini player: a card over the conversation, in one of six spots, bottom center unless you dragged it elsewhere.
const raSpot=()=>localStorage.getItem('ww.raSpot')||'bottom-center';
function raMini(){let m=$('raMini');const show=raHere()&&!raInHead()&&raPlace()==='mini';
  if(!m){if(!show)return raLift();m=document.createElement('div');m.id='raMini';m.className='mcard';$('conv').appendChild(m);m.addEventListener('pointerdown',raDrag);
    new ResizeObserver(()=>{if(!m.hidden)raPin(m)}).observe($('conv').querySelector('.composer'))}
  m.hidden=!show;if(show){m.innerHTML=raHtml('mini');raPin(m)}raLift()}
function raPin(m){const [v,h]=raSpot().split('-'),comp=$('conv').querySelector('.composer');
  Object.assign(m.style,{top:v==='top'?'12px':'',bottom:v==='bottom'?comp.offsetHeight+10+'px':'',left:h==='left'?'16px':h==='center'?'50%':'',right:h==='right'?'16px':'',transform:h==='center'?'translateX(-50%)':''});raLift()}
// at bottom center the card sits where "Jump to the end" and "Back to now" show: they rise above it
function raLift(){const m=$('raMini'),on=m&&!m.hidden&&raSpot()==='bottom-center';$('conv').style.setProperty('--ralift',on?m.offsetHeight+10+'px':'0px')}
function raDrag(e){if(!e.target.closest('[data-ra-grip],.r1')||e.target.closest('button'))return;e.preventDefault();
  const m=$('raMini'),conv=$('conv'),cr=conv.getBoundingClientRect(),mr=m.getBoundingClientRect(),dx=e.clientX-mr.left,dy=e.clientY-mr.top,comp=conv.querySelector('.composer');
  const ov=document.createElement('div');ov.className='radrop';
  ov.innerHTML='<div class="scrim"></div>'+['top','bottom'].map(v=>`<div class="row3" style="${v==='top'?'top:10px':`bottom:${comp.offsetHeight+4}px`}">${['left','center','right'].map(h=>`<span class="${h}" data-spot="${v}-${h}"><i class="gh"></i></span>`).join('')}</div>`).join('');
  conv.appendChild(ov);m.classList.add('drag');let spot=raSpot();
  const move=ev=>{Object.assign(m.style,{left:ev.clientX-cr.left-dx+'px',top:ev.clientY-cr.top-dy+'px',right:'',bottom:'',transform:''});
    const x=(ev.clientX-cr.left)/cr.width;spot=(ev.clientY-cr.top<cr.height/2?'top':'bottom')+'-'+(x<1/3?'left':x>2/3?'right':'center');
    ov.querySelectorAll('[data-spot]').forEach(s=>s.classList.toggle('hl',s.dataset.spot===spot))};
  const up=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up);ov.remove();m.classList.remove('drag');localStorage.setItem('ww.raSpot',spot);raPin(m)};
  addEventListener('pointermove',move);addEventListener('pointerup',up);move(e)}
// Until Kokoro is here: one row to get it, then how far the download is.
function readGet(){
  const r=VS?.read;if(!r)return'';
  if(r.state==='getting'){clearTimeout(vsT);vsT=setTimeout(readVS,800)}
  const say=r.state==='getting'?`Getting Kokoro… ${r.progress}%<i class="pbar"><i style="width:${r.progress}%"></i></i>`
    :r.state==='failed'?`<b class="bad">${esc(r.error)}</b>`:r.state==='present'?'Kokoro is here.':`Kokoro, on this computer. Nothing you read leaves it. A ${r.size} download, once.`;
  const right=r.state==='getting'?`<span class="sstate">${r.progress}%</span>`:r.state==='present'?'':`<button class="sval go" data-set="getread">${r.state==='failed'?'Try again':'Download'}</button>`;
  return `<div class="lgrp">Read aloud</div><div class="srow"><span>Read answers aloud<small>${say}</small></span>${right}</div>`}
// Settings: the voice (with a sample), where the player shows (three pictures), the speed, and reading when a turn ends.
let raSampleEl=null;
function raSample(){const v=raVoice(),name={af_bella:'Bella',af_heart:'Heart',af_nicole:'Nicole'}[v];
  raSampleEl?.pause();raFetch(`Hi, I'm ${name}. This is how your answers will sound.`,v).then(u=>{raSampleEl=new Audio(u);raSampleEl.playbackRate=raSpeed();raSampleEl.preservesPitch=true;raSampleEl.play()},e=>oops(e.message))}
function readRows(pf){if(!A.tts)return readGet();const v=pf.readVoice||'af_bella',pl=pf.readPlace||'strip',sp=pf.readSpeed||1;
  const ln=w=>`<i class="ln" style="width:${w}%"></i>`,base=`<i class="bm"></i>${ln(85)}`;
  const card=(k,t,d,sk)=>`<button class="rlc ${pl===k?'on':''}" data-rplace="${k}">${pl===k?`<span class="ok">${svg('check')}</span>`:''}<span class="rsk">${sk}</span><b>${t}</b><small>${d}</small></button>`;
  return `<div class="lgrp">Read aloud</div><div class="srow"><span>Voice and speed<small>Kokoro, on this computer. The player's speed button changes it too.</small></span><button class="sib" data-set="hearvoice" data-tip="Hear it">${svg('rplay')}</button><select class="sval" id="sVoice">${[['af_bella','Bella'],['af_heart','Heart'],['af_nicole','Nicole']].map(([k,n])=>`<option value="${k}" ${v===k?'selected':''}>${n}</option>`).join('')}</select><div class="lseg">${RSPEEDS.map(x=>`<button data-rspd="${x}" class="${x===sp?'on':''}">${spdName(x)}</button>`).join('')}</div></div>
    <div class="srow rplace"><span>Player<small>Where the controls show while it reads.</small></span><div class="rlcards">
      ${card('strip','Strip','Above the message box',`${base}<i class="sst hi"></i><i class="bx"></i>`)}${card('answer','Under the answer','In its foot line',`${base}<i class="ft hi"></i><i class="bx"></i>`)}${card('mini','Mini player','A card you can drag',`<i class="rfl hi"></i>${ln(55)}<i class="bm"></i>${ln(85)}<i class="bx"></i>`)}</div></div>
    <div class="srow"><span>Read answers when a turn ends<small>Only in the session you're looking at.</small></span><i class="stog ${pf.readAuto?'on':''}" data-set="readauto"></i></div>`}

/* ---------- charts and tables in an answer ----------
   The agent writes a fenced block with the language `chart`, holding JSON (service/runs.mjs tells it the form):
   {type:'line'|'bar'|'share', title, unit, x:[…], series:[{name,values:[…]}], mark:{x,label}}. One that does not hold
   together stays what it is: a block of code. */
function readChart(src){
  let c;try{c=JSON.parse(src)}catch{return null}
  if(!c||!['line','bar','share'].includes(c.type)||!Array.isArray(c.x)||!Array.isArray(c.series))return null;
  const n=c.x.length;if(!n||n>400||!c.series.length||c.series.length>8)return null;
  const series=c.series.map(s=>({name:String(s?.name??''),values:Array.isArray(s?.values)?s.values:[]}));
  if(series.some(s=>s.values.length!==n||s.values.some(v=>v!==null&&!Number.isFinite(v)))||!series.some(s=>s.values.some(v=>v!==null)))return null;
  const mk=c.mark&&c.x.findIndex(x=>String(x)===String(c.mark.x));
  return {type:c.type,title:String(c.title||''),unit:String(c.unit||''),x:c.x.map(String),series,mark:mk>=0?{i:mk,label:String(c.mark.label||'')}:null}}
const num=v=>v==null?'–':v.toLocaleString('en-US',{maximumFractionDigits:Math.abs(v)>=100?0:Math.abs(v)>=1?2:4});
const numAxis=v=>Math.abs(v)>=1e4?v.toLocaleString('en-US',{notation:'compact',maximumFractionDigits:1}):num(v);
const PCT=new Set(['%','percent']);
const withUnit=(v,u)=>v==null?'–':num(v)+(PCT.has(u)?'%':'');
// even steps for an axis that holds these values; it starts at zero unless they all lie far above it
function axisOf(lo,hi){
  if(lo>=0&&lo<hi*.4)lo=0;if(lo===hi){hi+=Math.abs(hi)||1;if(lo>0)lo=0}
  const raw=(hi-lo)/4,p=10**Math.floor(Math.log10(raw)),st=[1,2,2.5,5,10].map(k=>k*p).find(k=>k>=raw-1e-12),a=Math.floor(lo/st+1e-9)*st,out=[];
  for(let v=a;out.length<12;v+=st){out.push(+v.toPrecision(12));if(v>=hi-1e-9)break}
  return out}
const chNums=c=>`<div class="tw"><table><tr><th></th>${c.series.map(s=>`<th class="n">${esc(s.name)}</th>`).join('')}</tr>${c.x.map((x,i)=>`<tr><td>${esc(x)}</td>${c.series.map(s=>`<td class="n">${withUnit(s.values[i],c.unit)}</td>`).join('')}</tr>`).join('')}</table></div>`;
function lineSvg(c){
  const W=PHONE?380:640,H=PHONE?190:214,vals=c.series.flatMap(s=>s.values).filter(v=>v!==null),ax=axisOf(Math.min(...vals),Math.max(...vals)),a0=ax[0],a1=ax[ax.length-1];
  const wd=t=>t.length*6.6,n=c.x.length,direct=c.series.length<=4,ends=c.series.map(s=>{let i=n-1;while(i>=0&&s.values[i]===null)i--;return i});
  const name=s=>c.series.length>1&&!PHONE?(s.name.length>16?s.name.slice(0,15)+'…':s.name):'';
  const L=Math.max(24,...ax.map(v=>wd(numAxis(v))))+10,R=W-(direct?Math.max(...c.series.map((s,k)=>ends[k]<0?0:wd(numAxis(s.values[ends[k]]))+(name(s)?wd(name(s))+6:0)))+18:8),T=c.mark?.label?24:10,B=H-30;
  const X=i=>n===1?(L+R)/2:L+6+i*(R-L-12)/(n-1),Y=v=>B-(v-a0)/(a1-a0)*(B-T),f=v=>+v.toFixed(1);
  const every=Math.max(1,Math.ceil(n*(Math.max(...c.x.map(wd))+14)/(R-L)));
  let h=ax.map(v=>`<line class="xgd" x1="${f(L)}" x2="${f(R)}" y1="${f(Y(v))}" y2="${f(Y(v))}"/><text x="${f(L-10)}" y="${f(Y(v)+4)}" text-anchor="end">${numAxis(v)}</text>`).join('');
  h+=c.x.map((x,i)=>i%every?'':`<text x="${f(X(i))}" y="${H-8}" text-anchor="${n>1&&i===0?'start':'middle'}">${esc(x)}</text>`).join('');
  if(c.mark){const x=X(c.mark.i),right=x-L<wd(c.mark.label)+12;h+=`<line class="xrf" x1="${f(x)}" x2="${f(x)}" y1="${T-14}" y2="${B}"/><text x="${f(x+(right?8:-8))}" y="${T-6}" text-anchor="${right?'start':'end'}">${esc(c.mark.label)}</text>`}
  h+=`<line class="xhr" y1="${T}" y2="${B}"/>`;
  c.series.forEach((s,k)=>{let run=[];const cl=`xc${k%4+1}${k>3?' xdash':''}`,draw=()=>{if(run.length>1)h+=`<polyline class="xln ${cl}" points="${run.map(i=>f(X(i))+','+f(Y(s.values[i]))).join(' ')}"/>`;else if(run.length)h+=`<circle class="xpt1 ${cl}" cx="${f(X(run[0]))}" cy="${f(Y(s.values[run[0]]))}" r="3"/>`;run=[]};
    s.values.forEach((v,i)=>{if(v===null)draw();else run.push(i)});draw()});
  if(direct){   // each line's last value and name at its end, kept apart where lines end close together
    const at=c.series.map((s,k)=>({k,i:ends[k]})).filter(e=>e.i>=0).map(e=>({...e,y0:Y(c.series[e.k].values[e.i])})).sort((a,b)=>a.y0-b.y0);
    at.forEach((e,i)=>{e.y=i?Math.max(e.y0,at[i-1].y+16):e.y0});for(let i=at.length-1,m=B+4;i>=0;i--){at[i].y=Math.min(at[i].y,m);m=at[i].y-16}
    for(const e of at){const s=c.series[e.k];h+=`<circle class="xend xc${e.k+1}" cx="${f(X(e.i))}" cy="${f(e.y0)}" r="5"/><text class="xv" x="${f(X(n-1)+12)}" y="${f(e.y+4)}">${numAxis(s.values[e.i])}${name(s)?`<tspan dx="5" class="xnm">${esc(name(s))}</tspan>`:''}</text>`}}
  return `<div class="xpt" data-x="${esc(JSON.stringify(c.x.map((x,i)=>+f(X(i)))))}" data-w="${W}" tabindex="0" role="img" aria-label="${esc(c.series.map(s=>{const v=s.values.filter(x=>x!==null);return `${s.name}: from ${num(v[0])} to ${num(v[v.length-1])}`}).join('. '))}"><svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${h}</svg><div class="ctip" hidden></div></div>`}
// Bars are rows: what it is, how long, how much. Two of a kind compare a muted one with the one in colour (before, now).
function barRows(c){
  const all=c.series.flatMap(s=>s.values).filter(v=>v!==null),lo=Math.min(0,...all),hi=Math.max(0,...all),span=hi-lo||1,one=c.series.length===1,total=all.reduce((a,v)=>a+v,0),sh=c.type==='share'&&one&&lo>=0&&total>0;
  const cl=k=>one?'xc1':c.series.length===2?(k?'xc1':'xc0'):`xc${k%4+1}`;
  return {cl,html:`<div class="tw"><table class="brs">${one&&!sh?'':`<tr><th></th><th></th>${c.series.map(s=>`<th class="n">${esc(s.name)}</th>`).join('')}${sh?'<th class="n">Share</th>':''}</tr>`}${c.x.map((x,i)=>`<tr><td>${esc(x)}</td><td class="br2"><span>${c.series.map((s,k)=>{const v=s.values[i];return `<i class="${cl(k)}" style="${v===null?'width:0':`width:${+(Math.abs(v)/span*100).toFixed(2)}%;margin-left:${+((Math.min(v,0)-lo)/span*100).toFixed(2)}%`}"></i>`}).join('')}</span></td>${c.series.map((s,k)=>`<td class="n">${k===c.series.length-1?`<b>${withUnit(s.values[i],c.unit)}</b>`:withUnit(s.values[i],c.unit)}</td>`).join('')}${sh?`<td class="n">${s100(c.series[0].values[i],total)}</td>`:''}</tr>`).join('')}</table></div>`}}
const s100=(v,t)=>{const p=(v||0)/t*100;return p>0&&p<1?'<1%':Math.round(p)+'%'};
function chartHtml(c){
  const ln=c.type==='line'&&c.x.length>1,b=ln?null:barRows(c),sub=PCT.has(c.unit)?'':c.unit;
  const keys=c.series.length>1?`<div class="lg2 ${ln?'':'sq'}">${c.series.map((s,k)=>`<span><i class="${ln?`xc${k%4+1}`:b.cl(k)}"></i>${esc(s.name)}</span>`).join('')}</div>`:'';
  return `<figure class="fg">${c.title||ln?`<header><div><b>${esc(c.title)}</b>${sub?`<small>${esc(sub)}</small>`:''}</div>${ln?`<button class="ib on" data-chv="0" aria-label="Chart" data-tip="Chart">${svg('cline')}</button><button class="ib" data-chv="1" aria-label="Numbers" data-tip="Numbers">${svg('ctable')}</button>`:''}</header>`:''}${ln?`<div class="cv0">${keys}${lineSvg(c)}</div><div class="cv1" hidden>${chNums(c)}</div>`:keys+b.html}</figure>`}
// The values under the pointer, or at the place the arrow keys have moved to.
function chHover(pt,i){
  const tip=pt.querySelector('.ctip'),hr=pt.querySelector('.xhr'),X=pt._x||=JSON.parse(pt.dataset.x);if(i==null){tip.hidden=true;hr.style.opacity=0;pt._i=null;return}
  if(pt._i===i)return;pt._i=i;hr.setAttribute('x1',X[i]);hr.setAttribute('x2',X[i]);hr.style.opacity=1;
  const rows=[...pt.closest('.fg').querySelectorAll('.cv1 tr')],heads=[...rows[0].children].slice(1),row=[...rows[i+1].children];
  tip.innerHTML=`<div>${row[0].innerHTML}</div>${heads.map((h,k)=>`<div><i class="xc${k%4+1}"></i><b>${row[k+1].innerHTML}</b>${h.innerHTML}</div>`).join('')}`;tip.hidden=false;
  const x=X[i]*pt.clientWidth/pt.dataset.w;tip.style.left=(x+tip.offsetWidth+16>pt.clientWidth?Math.max(0,x-tip.offsetWidth-12):x+12)+'px'}
$('thread').addEventListener('pointermove',e=>{const pt=e.target.closest('.fg .xpt');if(!pt)return;const r=pt.getBoundingClientRect(),X=pt._x||=JSON.parse(pt.dataset.x),at=(e.clientX-r.left)/r.width*pt.dataset.w;
  let i=0;for(let k=1;k<X.length;k++)if(Math.abs(X[k]-at)<Math.abs(X[i]-at))i=k;chHover(pt,i)});
$('thread').addEventListener('pointerout',e=>{const pt=e.target.closest('.fg .xpt');if(pt&&!pt.contains(e.relatedTarget))chHover(pt,null)});
$('thread').addEventListener('focusout',e=>{if(e.target.matches?.('.fg .xpt'))chHover(e.target,null)});
$('thread').addEventListener('keydown',e=>{if(!e.target.matches?.('.fg .xpt')||!/^Arrow(Left|Right)$/.test(e.key))return;e.preventDefault();e.stopPropagation();
  const n=JSON.parse(e.target.dataset.x).length,d=e.key==='ArrowRight'?1:-1;chHover(e.target,Math.max(0,Math.min(n-1,(e.target._i??(d>0?-1:n))+d)))});
$('thread').addEventListener('click',e=>{const b=e.target.closest('[data-chv]');if(!b)return;const f=b.closest('.fg'),v=b.dataset.chv;
  for(const x of f.querySelectorAll('[data-chv]'))x.classList.toggle('on',x===b);f.querySelector('.cv0').hidden=v==='1';f.querySelector('.cv1').hidden=v==='0'});

/* ---------- compare: a question about things the agent just made, with those things next to it ---------- */
// An option is shown with the file it names, in its preview or in its own words, or with the text the agent attached to it.
// One that names none is plain text: which file it could be about is not guessed.
const pathOf=p=>String(p||'').trim().replace(/^`+|`+$/g,'').replace(/^file:\/\//,'').replace(/^\.\//,'');
function compareSet(){
  const p=V.run?.pending;if(V.isNew||p?.kind!=='question')return null;
  const qs=p.input.questions,q=qs[Math.min(V.q.step,qs.length-1)];
  let files=[];
  if(A.preview)for(let j=V.items.length-1;j>=0&&V.items[j].kind!=='user';j--)if(V.items[j].kind==='work')files=V.items[j].files.concat(files);
  files=files.filter((f,i)=>files.findIndex(x=>x.path===f.path)===i).map(f=>V.work.find(w=>w.path===f.path)||f);
  // an option whose preview is a file's path shows that file; other text in a preview is shown as it is
  const byPath=o=>{const t=pathOf(o.preview);if(!t||/\n/.test(t))return null;const ends='/'+t.replace(/\\/g,'/').replace(/^~\//,'');
    return files.find(f=>f.path===t||f.path.replace(/\\/g,'/').endsWith(ends))||null};
  // (a path to a file it cannot show is not shown as text either)
  const isPath=o=>{const t=pathOf(o.preview);return !!t&&!/\s/.test(t.replace(/ /g,''))&&/\.(html?|svg|png|jpe?g|gif|webp|avif|mp4|webm|mov|m4v|pdf)$/i.test(t)};
  const byName=o=>{const hit=files.filter(f=>new RegExp('(^|[^\\w.-])'+f.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![\\w-]|\\.\\w)','i').test(`${o.label} ${o.description||''}`));return hit.length===1?hit[0]:null};
  const of=q.options.map(o=>{const f=byPath(o)||byName(o);if(f)return {file:f};return typeof o.preview==='string'&&o.preview.trim()&&!isPath(o)?{text:o.preview}:null});
  const tabs=of.map((x,k)=>x&&{...x,opt:k,label:q.options[k].label}).filter(Boolean);
  return tabs.length>1?{q,tabs}:null;
}
// The options of a question. When 2 to 4 of them match something the agent made, those are pictures you pick
// directly, and the rest stay rows under them. `data-big` opens that one large in the side panel.
function optionsHtml(q,set){
  const tabOf=k=>set?set.tabs.findIndex(t=>t.opt===k):-1,mark=`<span class="mark ${q.multiSelect?'sq':''}">${svg('check')}</span>`;
  const words=o=>`<span><b>${esc(o.label)}</b><span class="d">${esc(o.description||'')}</span></span>`;
  const row=(o,k)=>`<button class="qopt" data-opt="${k}">${mark}${words(o)}${tabOf(k)>=0?`<span class="eye" data-big="${tabOf(k)}" data-tip="Open it beside the question">view</span>`:''}</button>`;
  const all=q.options.map((o,k)=>k),withPic=all.filter(k=>tabOf(k)>=0);
  if(withPic.length<2||withPic.length>4){
    return `<div class="qgrid ${q.options.length>4||set?'one':''}">${all.map(k=>row(q.options[k],k)).join('')}</div>`;
  }
  const pic=k=>{const t=set.tabs[tabOf(k)];
    return `<button class="qopt pic" data-opt="${k}"><span class="th ${t.file?(t.file.kind==='page'?'pg':''):'txt mono'}"${t.file?` data-tip="${esc(t.file.path)}"`:''}>${t.file?thumb(t.file):esc(t.text)}</span><span class="cap">${mark}${words(q.options[k])}</span><span class="big" data-big="${tabOf(k)}" data-tip="Open it large, beside the question">${svg('max')}</span></button>`};
  const rest=all.filter(k=>tabOf(k)<0);
  return `<div class="qgrid pics" style="--n:${withPic.length===3?3:2}">${withPic.map(pic).join('')}</div>${rest.length?`<div class="qgrid one">${rest.map(k=>row(q.options[k],k)).join('')}</div>`:''}`;
}
// What you picked, and which one the side panel is showing.
function qState(set){
  const picked=V.q.picks[V.q.step]||[],eye=shownOpt(set),c=$('qcard'),box=$('qText');
  if(box)box.placeholder=picked.length?(picked.length>1?'Add a note to your picks…':'Add a note to your pick…'):'Or type your own answer…';   // beside a pick, what you type goes with it
  c.querySelectorAll('[data-opt]').forEach(o=>{const on=picked.includes(+o.dataset.opt);o.classList.toggle('on',on);if(on)o.dataset.tip='Click again to unpick';else delete o.dataset.tip});
  c.querySelectorAll('[data-big]').forEach(b=>{const on=eye!=null&&set.tabs[+b.dataset.big]?.opt===eye;b.classList.toggle('on',on);if(b.classList.contains('eye'))b.textContent=on?'shown →':'view'});
}
let cmStaged=null;
function renderCompare(set){
  if(!set){if(cmStaged){cmStaged=null;$('cmStage').innerHTML=''}return}
  const n=set.tabs.length,want=V.q.show[V.q.step]??0,all=want==='all'&&n<=3,cur=all?-1:Math.min(+want||0,n-1);
  $('cmSeg').innerHTML=set.tabs.map((t,i)=>`<button data-cmp="${i}" class="${i===cur?'on':''}" data-tip="${esc(t.file?t.file.path:t.label)}">${esc(t.label)}</button>`).join('')+(n<=3?`<button data-cmp="all" class="${all?'on':''}">Side by side</button>`:'');
  $('cmFull').dataset.i=V.full?'min':'max';$('cmFull').dataset.tip=V.full?'Show conversation':'Full width';$('cmFull').classList.toggle('on',V.full);hydrate($('cmFull').parentNode);
  const shown=all?set.tabs:[set.tabs[cur]],key=V.q.id+'|'+V.q.step+'|'+shown.map(t=>t.file?t.file.path+'|'+t.file.v:'t'+t.opt).join('|');
  if(key!==cmStaged){cmStaged=key;$('cmStage').innerHTML=shown.map(t=>`<div class="cmcol">${all?`<div class="cmlab">${esc(t.label)}</div>`:''}${t.file?stageOf(t.file):`<div class="cmtext mono">${esc(t.text)}</div>`}</div>`).join('')}
}
const shownOpt=set=>{const w=V.q.show[V.q.step]??0;return set&&V.side==='compare'&&!V.pv&&w!=='all'?set.tabs[Math.min(+w||0,set.tabs.length-1)].opt:null};
$('cmSeg').onclick=e=>{const b=e.target.closest('[data-cmp]'),set=compareSet();if(!b||!set)return;
  const i=V.q.step,w=b.dataset.cmp==='all'?'all':+b.dataset.cmp;V.q.show[i]=w;
  const t=set.tabs[w];if(t&&t.opt!==null&&!set.q.multiSelect)V.q.picks[i]=[t.opt]
  renderCard()};
$('cmFull').onclick=()=>{V.full=!V.full;renderPanel()};
$('cmClose').onclick=()=>{V.side=null;V.full=false;renderCard()};
// A file that changed on disk, whoever changed it, is shown again in its new state.
async function checkWork(){
  if(V.isNew||!V.sel||!V.work.length||document.hidden)return;
  const id=V.sel;let now;try{now=await api(`sessions/${id}/work`)}catch{return}
  if(id!==V.sel)return;let changed=false;
  const fix=f=>{const v=now[f.path];if(v&&v!==f.v){f.v=v;changed=true}};
  V.work.forEach(fix);for(const it of V.items)if(it.kind==='work')it.files.forEach(fix);
  if(changed){renderThread();renderPanel()}
}
// Checked whenever the session reports anything (a step finished, a message arrived). For anything else,
// such as your own edits, there is the refresh button.
let workTimer;const checkSoon=()=>{clearTimeout(workTimer);workTimer=setTimeout(checkWork,150)};
$('bRefresh').onclick=async()=>{staged=null;await checkWork();if(!staged)renderPanel()};
// A card clicked in the conversation opens at full width (beside it while a question or permission waits there);
// the header button opens beside the conversation.
const showWork=(p,full)=>{V.pv=V.lastPv=p;V.side=null;if(full!==undefined)V.full=full;renderPanel();if(V.run?.pending?.kind==='question')renderCard()};
const step=d=>()=>{const W=pvList(),i=W.findIndex(f=>f.path===V.pv),n=W.length;if(n)showWork(W[(i+d+n)%n].path)};
$('pPrev').onclick=step(-1);$('pNext').onclick=step(1);
$('moreBtn').onclick=PHONE?null:e=>{e.stopPropagation();const was=$('menu').hidden;closePops();$('menu').hidden=!was};
$('menu').onclick=e=>{const b=e.target.closest('[data-pick]');if(b){closePops();showWork(b.dataset.pick)}};
$('bFull').onclick=()=>{V.full=!V.full;renderPanel()};
$('bClose').onclick=()=>{V.pv=null;V.full=false;renderPanel()};
// the header button opens the preview on what you last looked at (or the newest), and closes it again
$('bPreview').onclick=()=>{if($('bPreview').classList.contains('mute'))return;if(V.pv){V.pv=null;V.full=false;renderPanel();return}
  const W=pvList(),p=(W.find(f=>f.path===V.lastPv)||W[0])?.path;if(p)showWork(p,false)};
$('bExt').onclick=()=>{const f=pvList().find(w=>w.path===V.pv);if(f)window.open(fileUrl(f),'_blank','noopener')};
// A turn's new files go to the top of the list; a file written again replaces its older entry.
function addWork(files){const has=new Set(files.map(f=>f.path));V.work=files.concat(V.work.filter(f=>!has.has(f.path)))}
$('thread').onclick=e=>{const st=e.target.closest('[data-astep]');if(st){const c=st.closest('.ans'),k=+st.dataset.astep;ansAt.set(c.dataset.ans,k);
    c.querySelectorAll('[data-astep]').forEach(b=>b.classList.toggle('off',+b.dataset.astep!==k));c.querySelectorAll('.apage').forEach((p,j)=>p.hidden=j!==k);
    const cnt=c.querySelector('.cnt');if(cnt)cnt.textContent=`${k+1} of ${c.querySelectorAll('.apage').length} · Answered`;return}
  const pc=e.target.closest('.mpic');if(pc){const all=[...pc.parentNode.querySelectorAll('.mpic')];lbx={list:all.map(b=>b.querySelector('img').src),i:all.indexOf(pc)};hideTip();showPic();return}
  const mf=e.target.closest('[data-files]');if(mf){const n=+mf.dataset.files;V.filesOpen.has(n)?V.filesOpen.delete(n):V.filesOpen.add(n);renderThread();return}
  const o=e.target.closest('[data-open]');if(o){showWork(o.dataset.open,!V.run?.pending);return}
  const ep=e.target.closest('[data-epath].ok');if(ep){if(getSelection().toString())return;e.preventDefault();hideTip();api('open-editor',{sessionId:V.sel,path:ep.dataset.epath}).catch(err=>oops(err.message));return}
  const fp=e.target.closest('[data-fpath]');if(fp){if(getSelection().toString())return;e.preventDefault();hideTip();const sid=V.sel;
    fpath(fp.dataset.fpath,true).then(f=>{if(!f||V.sel!==sid){if(f===null&&fp.isConnected&&fp.matches(':hover')){tipFor=fp;showTip(fp)}return}
      if(!V.work.some(w=>w.path===f.path))V.work=V.work.concat(f);showWork(f.path)});return}
  const t=e.target.closest('[data-copy],[data-cmdall],[data-out],[data-stopstep],[data-bgstep],[data-suball],[data-repall],[data-code]');
  if(t){const d=t.dataset;
    if(d.code){if(getSelection().toString())return;if(d.on){V.codeOpen.delete(d.code);V.codeShut.add(d.code)}else{V.codeOpen.add(d.code);V.codeShut.delete(d.code)}renderThread();return}
    if(d.suball||d.repall){const s=d.suball?V.subAll:V.repAll,k=d.suball||d.repall;s.has(k)?s.delete(k):s.add(k);renderThread();return}
    if(d.copy){const x=stepById(d.copy);if(x?.cmd)navigator.clipboard.writeText(d.part?partCmd(x,+d.part):x.cmd).then(()=>{t.classList.add('done');setTimeout(()=>t.classList.remove('done'),1200)}).catch(()=>{})}
    else if(d.cmdall){V.cmdAll.add(d.cmdall);renderThread()}
    else if(d.out)toggleOutput(d.out);
    else if(d.bgstep){t.disabled=true;api(`sessions/${V.sel}/bg-step`,{id:d.bgstep}).catch(err=>{t.disabled=false;oops(err.message)})}
    else if(d.stopstep){t.disabled=true;api(`sessions/${V.sel}/stop-step`,{id:d.stopstep}).catch(err=>{t.disabled=false;oops(err.message)})}
    return}
  const b=e.target.closest('[data-tools]');if(!b)return;const k=b.dataset.tools,n=k[0]==='c'?k:+k,g=[...WK.values()].find(g=>g.n===n||g.chapters.some(c=>c.key===n));if(FD.open&&FD.open.n===g?.n)FD.open=null;
  if(b.dataset.on)V.openTools.delete(n);else V.openTools.add(n);renderThread();
  // folded from its end: its line comes back into view
  if('chend' in b.dataset)$('thread').querySelector(`[data-tools="${k}"]`)?.scrollIntoView({block:'center'})};
function tick(){const el=$('elapsed');if(el&&V.run?.startedAt)el.textContent=dur(Date.now()-V.run.startedAt);
  const now=Date.now();for(const c of document.querySelectorAll('[data-from]'))c.textContent=sdur(now-c.dataset.from)}
setInterval(tick,200);
setInterval(()=>{if(A.ready){renderList();renderHome()}},60000);
setInterval(()=>{if(!V.isNew&&V.context?.at)renderStrip()},20000);   // the cache countdown
const FOLLOW=160;   // the thread follows the agent while you are within this much of its end
const awayNow=()=>{const s=$('scroll');return s.scrollHeight-s.scrollTop-s.clientHeight>=FOLLOW};
function toBottom(force){const s=$('scroll');if(force||!awayNow())s.scrollTop=s.scrollHeight;paintJump()}
// Live updates: whether you were at the end is read before the thread is drawn, since a long arrival would otherwise
// push the end past the follow distance and leave you behind. At the end, a new reply is brought in the way the
// arrow brings it: its first line at the top of the view, or the end if all of it fits. Anything else follows the end:
// words folded into the line of work too, since the top of that line can be far above them.
// `parked`: the reply brought in that way and where the view was left. If you have not moved since, work that comes after
// it takes the view along to the end again.
let parked=null;
const folded=n=>[...WK.values()].some(g=>g.items.has(n));
const goesOn=it=>!!parked&&it.n>parked.n&&/^(tools|skill|assistant)$/.test(it.kind)&&Math.abs($('scroll').scrollTop-parked.top)<4;
function follow(end,reply,on){
  if(landing&&performance.now()>landing.until)landing=null;
  if(on){landing=null;parked=null}
  if(landing)land();   // already bringing a reply in: it stays where it is going, whatever arrives under it
  else if(end&&reply!=null&&!folded(reply)){landing={n:reply,until:performance.now()+4000,auto:true};land()}
  else if(end){const s=$('scroll');s.scrollTop=s.scrollHeight}
  paintJump()}

/* ---------- new replies while you are scrolled up ----------
   Scrolled up, the thread stays where you are reading. A mark over the foot of the thread counts the replies that arrived
   below, and a click puts the first of them at the top of the view. Only replies count: steps show as a small live dot.
   A reply stops being new once its first line has come into view. The "New" line stays until you send something. */
const J={unseen:new Set(),at:null,below:false};
const resetJump=()=>{J.unseen.clear();J.at=null;J.below=false;landing=null;parked=null};
function noteArrival(item,isNew){   // called before the item is drawn, while the view is still where you left it
  if(V.isNew||V.loading||!awayNow())return;
  if(item.kind==='assistant'){if(isNew){if(!J.unseen.size)J.at=item.n;J.unseen.add(item.n)}}
  else if(item.kind!=='user')J.below=true}
function paintJump(){
  const b=$('jump'),s=$('scroll'),away=!V.isNew&&!V.loading&&awayNow();
  if(!away){J.unseen.clear();J.below=false}
  else{const edge=s.scrollTop+s.clientHeight-24;for(const n of [...J.unseen]){const el=shownAt(n);if(!el||el.offsetTop<edge)J.unseen.delete(n)}}
  const n=J.unseen.size,h=!away?'':n+(J.below?'b':'');if(b._h===h)return;b._h=h;
  b.hidden=!away;b.className='jump'+(n?' new':'');b.dataset.tip=n?'Go to the first new message':'Go to the latest';
  b.innerHTML=svg('arrow-down')+(n?`<span>${plural(n,'new message')}</span>`:J.below?'<i class="dot"></i>':'')}
// Where a click on the mark is heading: the first new reply at the top of the view, or the end. For a few seconds it
// keeps heading there while the thread changes under it (a reply growing, steps closing, a card taking room), so the
// reply does not end up low in the view with the rest of it out of sight. Scrolling yourself ends that.
let landing=null;
function land(){
  if(!landing)return;if(performance.now()>landing.until){landing=null;return}
  const s=$('scroll'),el=landing.n!=null&&!(landing.auto&&folded(landing.n))&&shownAt(landing.n),max=s.scrollHeight-s.clientHeight;
  const head=el&&el.previousElementSibling?.dataset.k==='newline'?el.previousElementSibling:el;
  const to=Math.max(0,Math.min(max,head?head.offsetTop-16:max));
  if(Math.abs(to-s.scrollTop)>2)s.scrollTo({top:to,behavior:landing.smooth?'smooth':'auto'});
  if(landing.auto)parked={n:landing.n,top:s.scrollTop}}
$('jump').onclick=()=>{const s=$('scroll'),line=J.unseen.size&&$('thread').querySelector('[data-k="newline"]');
  landing={n:line&&line.offsetTop-16>s.scrollTop+4?J.at:null,until:performance.now()+4000,smooth:true};land()};
new ResizeObserver(land).observe($('thread'));
// Where you are in the thread, for when its room changes: how far from the end, and what stands at the top of the view.
// The preview beside it wraps its text anew, and at full width hides it; the browser then keeps only a number of pixels,
// which is another place once the text has wrapped. Read only while the size is the one it was last seen at, since the
// browser may move the view for a new size before this hears of it. What you were reading stays the place until the view
// moves again (`top`), and nothing is read from when it is hidden until it is back in place (`hid`): it may come back at
// the very size it had, with the browser's place. In a narrower room it may happen to come near the end, which is not the
// same as being there.
const spot={w:0,h:0,gap:0,el:null,y:0,top:null,hid:false};
function noteSpot(){const s=$('scroll');if(spot.hid||!s.clientHeight||s.clientWidth!==spot.w||s.clientHeight!==spot.h)return;
  if(spot.top!=null&&spot.el?.isConnected&&Math.abs(s.scrollTop-spot.top)<2)return;spot.top=null;
  spot.gap=s.scrollHeight-s.scrollTop-s.clientHeight;spot.el=null;if(spot.gap<FOLLOW)return;
  const r=s.getBoundingClientRect(),t=$('thread'),b=t.getBoundingClientRect();
  for(const y of [70,95,120,160]){const el=document.elementFromPoint(b.left+b.width/2,r.top+y);   // below the name of an earlier session, which stays at the top
    if(el&&el!==t&&t.contains(el)&&!el.closest('.psh')&&(!spot.el||spot.el.contains(el))){spot.el=el;spot.y=el.getBoundingClientRect().top-r.top}}}
function keepSpot(){const s=$('scroll'),still=parked&&Math.abs(s.scrollTop-parked.top)<4;
  if(spot.gap<FOLLOW)s.scrollTop=s.scrollHeight-s.clientHeight-spot.gap;
  else if(spot.el?.isConnected)s.scrollTop+=spot.el.getBoundingClientRect().top-s.getBoundingClientRect().top-spot.y;
  spot.top=spot.el?s.scrollTop:null;
  if(still)parked.top=s.scrollTop;paintJump()}
$('scroll').addEventListener('scroll',noteSpot,{passive:true});new ResizeObserver(noteSpot).observe($('thread'));
// The message box growing (or a card over it) takes its room from the thread: near the end, the end stays as near.
{const s=$('scroll');new ResizeObserver(()=>{const h=s.clientHeight,w=s.clientWidth;if(!h){spot.hid=true;return}
  const lost=spot.h-h,near=s.scrollHeight-s.scrollTop-spot.h<FOLLOW,anew=spot.h&&(spot.hid||w!==spot.w);spot.hid=false;spot.w=w;spot.h=h;
  if(landing)land();else if(V.isNew||V.loading);else if(anew)keepSpot();else if(lost>0&&near){s.scrollTop+=lost;paintJump()}
  noteSpot()}).observe(s)}
for(const ev of ['wheel','touchstart','pointerdown','keydown'])$('scroll').addEventListener(ev,()=>{landing=null;parked=null},{passive:true});

/* ---------- changes: the project's working tree against its last commit, read only ---------- */
function renderChanges(){
  const c=V.ch,b=$('bChanges');
  hMute(b,!c?.repo,'Changes','Changes');b.dataset.tipD=c?.repo?'':'This folder is not a git repository.';$('chN').textContent=c?.count||'';b.classList.toggle('on',V.side==='changes'&&!V.pv);
  if($('chw').hidden)return;
  $('chT').textContent=c.count===1?'1 changed file':`${c.count} changed files`;
  $('chS').innerHTML=c.count?`<span class="plus">+${c.add}</span> <span class="minus">−${c.del}</span>`:'';
  $('files').hidden=!c.count;
  $('files').innerHTML=c.files.map(f=>`<button class="file ${f.path===V.chFile?'on':''}" data-file="${esc(f.path)}" data-tip-path="${esc(f.path)}"><b>${esc(f.path)}</b>${f.kind==='changed'?'':`<i>${f.kind}</i>`}${f.binary?'':`<span class="plus">+${f.add}</span><span class="minus">−${f.del}</span>`}</button>`).join('')
    +(c.count>c.files.length?`<div class="note">and ${c.count-c.files.length} more</div>`:'');
  const d=V.chDiff;
  $('diff').innerHTML=!c.count?'<div class="note">Nothing has changed since the last commit.</div>'
    :!d||d.path!==V.chFile?''
    :d.binary?'<div class="note">This file is not text, so there is nothing to show.</div>'
    :!d.lines.length?'<div class="note">No lines changed.</div>'
    :d.lines.map(l=>`<div class="${l.t==='hd'?'dfh':l.t}">${esc(l.s)||' '}</div>`).join('')+(d.cut?'<div class="note">The rest of this change is too long to show here.</div>':'');
}
async function loadChanges(){
  if(V.isNew||!V.sel)return;const id=V.sel;let c;
  try{c=await api(`sessions/${id}/changes`)}catch{return}
  if(id!==V.sel)return;V.ch=c;
  if(!c.files.some(f=>f.path===V.chFile)){V.chFile=c.files[0]?.path||null;V.chDiff=null}
  renderPanel();if(V.side==='changes'&&V.chFile)loadDiff();
}
async function loadDiff(){
  const id=V.sel,p=V.chFile;let d;
  try{d=await api(`sessions/${id}/changes/file?path=${encodeURIComponent(p)}`)}catch{d={path:p,lines:[],binary:false}}
  if(id!==V.sel||p!==V.chFile)return;
  const keep=V.chDiff?.path===p?$('diff').scrollTop:0;V.chDiff=d;renderChanges();$('diff').scrollTop=keep;
}
let chTimer;const changesSoon=()=>{clearTimeout(chTimer);chTimer=setTimeout(loadChanges,900)};
$('bChanges').onclick=()=>{if($('bChanges').classList.contains('mute'))return;V.side=V.side==='changes'&&!V.pv?null:'changes';V.pv=null;V.full=false;renderPanel();if(V.side)loadChanges()};
$('chClose').onclick=()=>{V.side=null;renderPanel()};
$('chRefresh').onclick=()=>loadChanges();
$('files').onclick=e=>{const f=e.target.closest('[data-file]');if(!f||f.dataset.file===V.chFile)return;V.chFile=f.dataset.file;V.chDiff=null;renderChanges();loadDiff()};
addEventListener('focus',()=>changesSoon());

/* ---------- skills: what "/" can start in this session, as Claude Code reports it ---------- */
const skillsKey=()=>{const s=selSession();return V.isNew?(V.project?V.project+'|'+(V.profile||''):null):s?s.cwd+'|'+(V.run?.profile||s.profile||''):null};
const skillList=()=>V.sk.key===skillsKey()?V.sk.list:null;
async function needSkills(){
  const key=skillsKey();if(!key||V.sk.key===key)return;
  V.sk={key,list:null,err:null};const [cwd,profile]=key.split('|');
  try{const d=await api(`skills?cwd=${encodeURIComponent(cwd)}&profile=${encodeURIComponent(profile)}`);if(V.sk.key!==key)return;V.sk.list=d.skills}
  catch(e){if(V.sk.key!==key)return;V.sk.list=[];V.sk.err=e.message}
  renderSlash();if(!$('sdim').hidden&&(stab===2||sfWords().length))renderSettings();   // the Skills tab may be showing that it is loading
}
let slSel=0,slHits=[];
const slashOpen=()=>!$('slash').hidden&&slHits.length>0;
// The list opens when a message starts with "/", or from the skills button in the box.
function renderSlash(){
  const m=$('input').value.match(/^\/([\w:-]*)$/)||(V.skOpen?['','']:null),el=$('slash');
  $('bSkills').classList.toggle('on',!!V.skOpen);
  if(!m){el.hidden=true;slHits=[];return}
  needSkills();const got=skillList(),q=m[1].toLowerCase();el.hidden=false;
  const all=got&&!V.isNew?[{name:'handoff',about:'Continue in a new session; nothing is lost. Words after it become its first message.',from:'Workwood'},{name:'rewind',about:'Take back a message of yours and all after it.',from:'Workwood'},...(srvHere()?.conf?.names?.length?[{name:'serve',about:'Start this folder\'s servers: all of them, or the ones named after it.',from:'Workwood'}]:[]),...got.filter(x=>x.name!=='handoff'&&x.name!=='rewind'&&x.name!=='serve')]:got;
  if(!all){slHits=[];el.innerHTML='<div class="note">Loading skills…</div>';return}
  slHits=all.filter(s=>s.name.toLowerCase().startsWith(q)).concat(q?all.filter(s=>{const n=s.name.toLowerCase();return !n.startsWith(q)&&n.includes(q)}):[]);
  slSel=Math.min(slSel,Math.max(slHits.length-1,0));
  el.innerHTML=(q?'':`<div class="skl">${all.length} skills in this session</div>`)+(slHits.length?slHits.map((s,i)=>{const k=s.name.toLowerCase().indexOf(q);
    return `<button class="skr ${i===slSel?'on':''}" data-sk="${esc(s.name)}" data-tip="${esc(s.about)}"><b>/${esc(s.name.slice(0,k))}<u>${esc(s.name.slice(k,k+q.length))}</u>${esc(s.name.slice(k+q.length))}</b><span class="d">${esc(s.about)}</span><span class="src">${s.from}</span></button>`}).join('')
    :`<div class="skr none">${V.sk.err?esc(V.sk.err):q?`No skill matches "${esc(q)}"`:'No skills here'}</div>`);
  el.querySelector('.skr.on')?.scrollIntoView({block:'nearest'});
}
function useSkill(n){if(n==='rewind'&&!V.isNew){$('input').value='';V.skOpen=false;renderSlash();grow();fitSend();return openPick()}
  if(n==='serve'&&srvHere()?.conf){$('input').value='';V.skOpen=false;renderSlash();grow();fitSend();return srvPopOpen()}const i=$('input'),rest=/^\/[\w:-]*$/.test(i.value)?'':i.value;V.skOpen=false;i.value='/'+n+' '+rest;renderSlash();grow();fitSend();i.focus();i.setSelectionRange(i.value.length,i.value.length)}
function slashKey(e){
  if($('slash').hidden)return false;
  if(e.key==='Escape'){e.preventDefault();if(V.skOpen)V.skOpen=false;else{$('input').value='';keepDraft()}renderSlash();return true}
  if(!slashOpen())return false;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();slSel=(slSel+(e.key==='ArrowDown'?1:-1)+slHits.length)%slHits.length;renderSlash();return true}
  if((e.key==='Enter'&&!e.shiftKey&&!e.isComposing)||e.key==='Tab'){e.preventDefault();useSkill(slHits[slSel].name);return true}
  return false;
}
$('slash').onclick=e=>{const b=e.target.closest('[data-sk]');if(b)useSkill(b.dataset.sk)};
$('bSkills').onclick=()=>{const i=$('input');if(V.skOpen||/^\/[\w:-]*$/.test(i.value)){V.skOpen=false;if(i.value==='/')i.value=''}else if(i.value.trim())V.skOpen=true;else i.value='/';slSel=0;renderSlash();i.focus()};
document.addEventListener('pointerdown',e=>{if(V.skOpen&&!e.target.closest('#slash,#bSkills')){V.skOpen=false;renderSlash()}});

/* ---------- attachments: pictures as thumbnails and other files as chips, above the text in the box ---------- */
const PICS=['image/png','image/jpeg','image/gif','image/webp'];let attSeq=0;
const b64=blob=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]||'');r.onerror=()=>no(r.error);r.readAsDataURL(blob)});
// A picture too large to send as it is goes smaller, which loses nothing the agent can use.
async function shrink(file){
  const bmp=await createImageBitmap(file),k=Math.min(1,2000/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');
  c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
  return new Promise(ok=>c.toBlob(ok,'image/jpeg',.85));
}
async function addFiles(files){
  if(planView()?.q)return;   // locked: what you agreed to is what starts
  for(const f of [...files]){
    if(V.att.length>=10){oops('Attach at most 10 files at a time.');break}
    const where=window.workwood?.pathFor?.(f)||'';let blob=f,type=f.type,pic=PICS.includes(type);
    if(where){V.att.push({id:++attSeq,name:f.name,type,pic,path:where,url:pic?URL.createObjectURL(f):null});continue} // already on disk: named, not copied
    if(f.size>20e6){oops(`${f.name} is larger than 20 MB.`);continue}
    if(!f.size)continue;
    try{if(pic&&f.size>3.5e6){blob=await shrink(f);type='image/jpeg'}
      V.att.push({id:++attSeq,name:f.name||'pasted image',type,pic,data:await b64(blob),url:pic?URL.createObjectURL(blob):null})}
    catch{oops(`${f.name} could not be read.`)}
  }
  renderAtt();$('input').focus();
}
function renderAtt(){
  keepDraft();ptPins();
  // Pictures and files share one strip above the text, so a long file name never crowds the buttons below it.
  const pt=V.att.filter(a=>a.pt),im=V.att.filter(a=>a.pic&&!a.pt),fl=V.att.filter(a=>!a.pic&&!a.pt);
  $('atts').hidden=!V.att.length;
  // On the phone the message box comes up under the preview once something in it is pointed at.
  if(PHONE)document.documentElement.classList.toggle('page-point',pt.length>0);
  $('atts').innerHTML=pt.map(a=>`<div class="ptr"><button data-ptgo="${esc(JSON.stringify(a.pt))}"><b class="ptn">${a.pt.n}</b><span>${esc(ptWords(a.pt))} in ${esc(baseName(a.pt.file))}</span></button><button class="ib" data-rm="${a.id}" aria-label="Remove" data-tip="Remove">${svg('x')}</button></div>`).join('')
    +im.map(a=>`<span class="ath" data-tip="${esc(a.path||a.name)}" style="background-image:url(${a.url})"><button data-rm="${a.id}" data-tip="Remove">${svg('x')}</button></span>`).join('')
    +fl.map(a=>`<span class="fch"${a.path?` data-tip="${esc(a.path)}"`:''}>${svg('file')}<span class="fn">${esc(a.name)}</span><button data-rm="${a.id}" data-tip="Remove">${svg('x')}</button></span>`).join('');
}
function clearAtt(){for(const a of V.att)if(a.url)URL.revokeObjectURL(a.url);V.att=[];renderAtt()}
/* ---------- drafts: the message box belongs to the session it is in ---------- */
// What you wrote and did not send stays with its session (or with New session) and comes back when you return to it,
// so text meant for one session is never sent to another. Kept in this browser, so it outlasts a restart; a file
// pasted in (not one on disk) is kept over a restart only while the drafts fit.
const DKEY='ww.drafts',DRAFTS=new Map();let dT=null;
// The window, a second one and the Wall's panes keep theirs in one place: each writes only what was changed in it, and
// follows the others in the rest. So a box that only shows what another wrote never brings it back once that is sent.
const draftsMine=new Set(),draftsSeen=new Map();   // changed here and not saved yet; and each as it was last read or saved
let boxKey=null,boxSig='';   // the draft the message box shows, as it was last taken or kept: anything else in it was changed here
const boxNow=()=>JSON.stringify([$('input').value,V.att.map(a=>[a.name,a.path,a.pic,a.data?.length,a.pt])]);
function readDrafts(){const o=JSON.parse(localStorage.getItem(DKEY)||'{}'),was=new Set();
  for(const k of [...draftsSeen.keys()])if(!(k in o)){draftsSeen.delete(k);if(!draftsMine.has(k)){DRAFTS.delete(k);was.add(k)}}
  for(const [k,d] of Object.entries(o)){const raw=JSON.stringify(d);if(draftsSeen.get(k)===raw)continue;draftsSeen.set(k,raw);if(draftsMine.has(k))continue;was.add(k);
    DRAFTS.set(k,{text:d.text||'',att:(d.att||[]).map(a=>{const pic=!!a.pic&&!!a.data;return {...a,id:++attSeq,pic,url:pic?`data:${a.type};base64,${a.data}`:null}})})}
  return was}
// What another window changed, in the box too, unless it was changed here as well.
function followDrafts(){let was;try{was=readDrafts()}catch{return}const k=draftKey();if(k&&was.has(k)&&boxKey===k&&boxNow()===boxSig)takeDraft(k)}
try{readDrafts()}catch{}
addEventListener('storage',e=>{if(e.key!==DKEY)return;followDrafts();renderList()});
const draftKey=()=>V.isNew?V.plan?'p:'+V.plan:'new':V.sel;
function saveDrafts(){
  followDrafts();draftsMine.clear();
  const o={};for(const [k,d] of [...DRAFTS].slice(-50))o[k]={text:d.text,att:d.att.map(({name,type,pic,data,path,pt})=>({name,type,pic,data,path,pt}))};
  try{localStorage.setItem(DKEY,JSON.stringify(o))}
  catch{for(const k in o)o[k].att=o[k].att.filter(a=>!a.data||a.pt).map(a=>a.pt?{...a,data:undefined,pic:false}:a);try{localStorage.setItem(DKEY,JSON.stringify(o))}catch{return}}   // too big: pasted files stay in memory only
  draftsSeen.clear();for(const [k,d] of Object.entries(JSON.parse(localStorage.getItem(DKEY))))draftsSeen.set(k,JSON.stringify(d));
}
// The box as it is now, under the session it belongs to; an empty box is no draft.
function keepDraft(k=draftKey()){
  if(k?.startsWith('p:'))return planKeep(k.slice(2));   // what you write in a planned session changes the plan itself
  if(!k)return;const sig=boxNow();if(k===boxKey&&sig===boxSig)return;boxKey=k;boxSig=sig;
  const text=$('input').value,had=DRAFTS.has(k);if(had||text.trim()||V.att.length)draftsMine.add(k);
  if(text.trim()||V.att.length){DRAFTS.delete(k);DRAFTS.set(k,{text,att:V.att})}else if(had)DRAFTS.delete(k);else return;
  clearTimeout(dT);dT=setTimeout(saveDrafts,300);
}
function takeDraft(k){const d=k?.startsWith('p:')?planDraft(k.slice(2)):DRAFTS.get(k);$('input').value=d?.text||'';V.att=d?d.att:[];boxKey=k;boxSig=boxNow();renderAtt();grow();fitSend()}
// A message that could not be sent goes back to its own session's draft, wherever you are now.
function draftBack(k,text,att){
  if(k===draftKey()){if(!$('input').value)$('input').value=text;V.att=att.concat(V.att);renderAtt();grow();fitSend();return}
  if(k?.startsWith('p:')){planAtt.set(k.slice(2),att);return}
  const d=DRAFTS.get(k)||{text:'',att:[]};DRAFTS.set(k,{text:d.text||text,att:att.concat(d.att)});draftsMine.add(k);saveDrafts();renderList();
}
// A handoff done: what you wrote meanwhile goes on with the thread, into the new session's box (and so does dictation).
function draftOn(from,to){
  const here=from===draftKey();if(here)keepDraft();
  if(R?.key===from)R.key=to;
  const d=DRAFTS.get(from);if(!d||DRAFTS.has(to))return;
  DRAFTS.delete(from);DRAFTS.set(to,d);draftsMine.add(from).add(to);saveDrafts();
  if(here){$('input').value='';V.att=[]}else renderList();   // the box is filled again from the new session's draft as it opens
}
const draftLine=d=>(d.text.replace(/\s+/g,' ').trim()||d.att.map(a=>a.name).join(', '));
$('bAttach').onclick=()=>$('filePick').click();
$('filePick').onchange=e=>{addFiles(e.target.files);e.target.value=''};
$('box').addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(!b)return;const a=V.att.find(x=>x.id===+b.dataset.rm);if(a?.url)URL.revokeObjectURL(a.url);V.att=V.att.filter(x=>x!==a);hideTip();renderAtt()});
$('input').addEventListener('paste',e=>{const f=e.clipboardData?.files;if(f?.length){e.preventDefault();addFiles(f)}});
const hasFiles=e=>[...(e.dataTransfer?.types||[])].includes('Files');
document.addEventListener('dragover',e=>{if(!hasFiles(e))return;e.preventDefault();$('box').classList.add('drop')});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)$('box').classList.remove('drop')});
document.addEventListener('drop',e=>{if(!hasFiles(e))return;e.preventDefault();$('box').classList.remove('drop');if(!$('rdim').hidden)return rpAdd(e.dataTransfer.files);addFiles(e.dataTransfer.files)});

/* ---------- dictation: record here, turn into text on this machine, put it in the message box or a card's answer field ---------- */
let R=null; // the recording under way: {target, stream, ctx, chunks, n, t0, base, timer, preview}
$('wave').innerHTML='<i></i>'.repeat(22);
const joined=r=>{const a=new Float32Array(r.n);let o=0;for(const c of r.chunks){a.set(c,o);o+=c.length}return a};
async function hear(audio,preview){
  const r=await fetch('/api/voice'+(preview?'?preview':''),{method:'POST',headers:{'x-workwood-token':TOKEN,'content-type':'application/octet-stream'},body:audio});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Dictation did not work.');return j;
}
// The waveform and timer sit beside whichever mic is recording: the message box's, or the one in a card's answer field.
const MICTIP='Dictate',MICD='Click to start and stop, or hold while you speak.';
function voiceLook(){
  const on=!!R&&!R.done,inCard=R?.target==='qText',qm=$('qcard').querySelector('[data-mic]'),v=$('voice');
  if(inCard&&qm){if(v.nextSibling!==qm)qm.before(v)}else if(v.nextSibling!==$('mic'))$('mic').before(v);
  v.hidden=!R;$('wave').hidden=$('vCancel').hidden=!on;
  $('box').classList.toggle('rec',on&&!inCard);qm?.parentNode.classList.toggle('rec',on&&inCard);
  for(const [b,mine] of [[$('mic'),!inCard],[qm,inCard]]){if(!b)continue;const live=!!R&&mine;
    b.classList.toggle('live',live&&on);b.classList.toggle('wait',live&&R.done);const i=live&&on?'stop':'mic';
    if(b.dataset.i!==i){b.dataset.i=i;hydrate(b.parentNode)}b.dataset.tip=live&&on?'Stop and keep the text':MICTIP;b.dataset.tipD=live&&on?'':MICD;b.dataset.tipK='Ctrl Shift Space'}
}
// Recording never waits for the speech model: what you say meanwhile is kept and written down once it is in memory.
async function watchModel(r){
  try{for(;;){const s=await api('voice?warm');if(R!==r)return;
    if(s.state==='ready'){r.note='';return}if(s.state==='failed'){r.note='';oops('The speech model could not be loaded: '+s.error);return}
    r.note=s.progress&&s.progress<100?` · getting the speech model, one time, ${s.progress}%`:' · loading the speech model';await new Promise(ok=>setTimeout(ok,400))}}catch{}
}
// A recording is cut at each pause. A finished piece is written down once and then never changes; only the piece
// you are still speaking is shown as a guess and redone. Pieces with no speech in them are dropped.
const QUIET=.012,PAUSE=5,LONGEST=16000*25;
const cut=(r,a,b)=>{const out=new Float32Array(b-a);let o=0,at=r.off;for(const c of r.chunks){const lo=Math.max(a,at),hi=Math.min(b,at+c.length);if(hi>lo){out.set(c.subarray(lo-at,hi-at),o);o+=hi-lo}at+=c.length}return out};
// What is said goes where it was said: the box of the session (or New session) it started in, or that card's answer.
// Once you are somewhere else, the rest is written into that session's draft, or kept for when its card shows again.
const qKept=new Map();   // card -> {step: text}, dictated into a card that is not showing now
function setField(r,v){
  if(r.target==='input'&&r.key!==draftKey()){const d=DRAFTS.get(r.key)||{text:'',att:[]};if(v.trim()||d.att.length)DRAFTS.set(r.key,{text:v,att:d.att});else DRAFTS.delete(r.key);draftsMine.add(r.key);saveDrafts();renderList();return}
  if(r.target==='qText'&&(r.key!==draftKey()||V.q.id!==r.qid)){qKept.set(r.qid,{...qKept.get(r.qid),[r.qstep]:v});return}
  const el=$(r.target);if(!el)return;
  // the field follows what is written down, unless you scrolled up in it to read
  const top=el.scrollTop,end=el.scrollHeight-top-el.clientHeight<30;el.value=v;
  if(r.target==='input'){grow();el.scrollTop=end?el.scrollHeight:top}else{V.q.typed[r.qstep]=v;el.scrollLeft=el.scrollWidth}}
function showSaid(r,guess){setField(r,[r.base.replace(/\s+$/,''),...r.fixed,guess||''].filter(Boolean).join(' '))}
function closePiece(r){
  const a=r.from,b=r.n,spoke=r.spoke;r.from=b;r.spoke=false;r.gap=0;r.seen=b;r.guess='';
  if(!spoke||b-a<4000)return;
  const audio=cut(r,a,b),slot=r.fixed.push('')-1;
  while(r.chunks.length&&r.off+r.chunks[0].length<=r.from)r.off+=r.chunks.shift().length;   // written down, no longer needed
  r.chain=r.chain.then(async()=>{try{r.fixed[slot]=(await hear(audio)).text||''}catch(e){r.err=e.message}if(R===r)showSaid(r,r.guess)});
}
async function startVoice(target='input'){
  if(R)return;oops('');R={done:true,target,key:draftKey(),qid:V.q.id,qstep:V.q.step};voiceLook();
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}});
    R.stream=stream;
    const ctx=new AudioContext({sampleRate:16000}),node=ctx.createScriptProcessor(4096,1,1),bars=[...$('wave').children];
    Object.assign(R,{done:false,note:'',ctx,chunks:[],off:0,n:0,from:0,seen:0,spoke:false,gap:0,fixed:[],guess:'',chain:Promise.resolve(),t0:performance.now(),base:$(target)?.value||''});
    if(target==='input')input.scrollTop=input.scrollHeight;   // what you say is added at the end
    node.onaudioprocess=e=>{const r=R;if(!r||r.done)return;const d=new Float32Array(e.inputBuffer.getChannelData(0));r.chunks.push(d);r.n+=d.length;
      let p=0,sq=0;for(const v of d){p=Math.max(p,Math.abs(v));sq+=v*v}
      bars.forEach((b,i)=>{b.style.transform=`scaleY(${Math.max(.15,Math.min(1,p*3*(.55+.45*Math.sin(i*1.7+r.n/3000))))})`});
      if(Math.sqrt(sq/d.length)>QUIET){r.spoke=true;r.gap=0}else r.gap++;
      if((r.spoke&&r.gap>=PAUSE)||r.n-r.from>=LONGEST||(!r.spoke&&r.n-r.from>16000*4))closePiece(r)};
    ctx.createMediaStreamSource(stream).connect(node);node.connect(ctx.destination);
    R.timer=setInterval(async()=>{const r=R;if(!r||r.done)return;const s=Math.floor((performance.now()-r.t0)/1000);$('vtime').textContent=`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}${r.note}`;
      if(r.asking||!r.spoke||r.n-r.seen<16000)return;r.asking=true;r.seen=r.n;const from=r.from;
      try{const j=await hear(cut(r,from,r.n),true);if(R===r&&!r.done&&r.from===from&&j.text!=null){r.guess=j.text;showSaid(r,r.guess)}}catch{}r.asking=false},500);
    $('vtime').textContent='0:00';voiceLook();watchModel(R);if(R.letGo)stopVoice();
  }catch(e){
    R?.stream?.getTracks().forEach(t=>t.stop());R=null;voiceLook();
    oops(e.name==='NotAllowedError'||e.name==='NotFoundError'?'No microphone is available to this window.':e.message);
  }
}
// Resolves once the text is in its field, also when called again while it is still being written down.
function stopVoice(keep=true){
  const r=R;if(!r)return;if(r.done)return r.fin;r.done=true;clearInterval(r.timer);r.stream.getTracks().forEach(t=>t.stop());r.ctx.close();
  if(!keep){setField(r,r.base);R=null;voiceLook();return}
  $('vtime').textContent='Writing it down…';voiceLook();
  return r.fin=(async()=>{closePiece(r);await r.chain;showSaid(r,'');if(r.err)oops(r.err);
    if(R===r)R=null;voiceLook();const el=r.key===draftKey()&&$(r.target);if(el){el.focus();el.setSelectionRange(el.value.length,el.value.length)}})();
}
// Click to start and click to stop, or hold the button while you speak and let go.
let micDown=0,micHeld=false;
function micPress(e,target){if(e.button)return;hideTip();if(R){micHeld=false;stopVoice()}else{micHeld=true;micDown=performance.now();startVoice(target)}}
$('mic').addEventListener('pointerdown',e=>micPress(e,'input'));
$('qcard').addEventListener('pointerdown',e=>{if(e.target.closest('[data-mic]')){e.preventDefault();micPress(e,'qText')}});   // the answer field keeps the focus
addEventListener('pointerup',()=>{if(!micHeld)return;micHeld=false;if(performance.now()-micDown<450||!R)return;R.done&&!R.ctx?R.letGo=true:stopVoice()});
$('mic').onclick=e=>{if(e.detail===0)R?stopVoice():startVoice()};   // from the keyboard
$('vCancel').onclick=()=>stopVoice(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&R&&!R.done){e.stopPropagation();stopVoice(false)}},true);
// Ctrl+Shift+Space starts and stops dictation from anywhere, into the answer field when that is where you are typing.
document.addEventListener('keydown',e=>{if(!(e.ctrlKey&&e.shiftKey&&!e.altKey&&!e.metaKey&&e.code==='Space')||e.repeat||e.target.closest?.('#xt,#lgx'))return;
  e.preventDefault();if(R){if(!R.done)stopVoice();return}startVoice(document.activeElement?.id==='qText'?'qText':'input')});

/* ---------- settings dialog ---------- */
const STABS=['General','Profiles','Skills','About','Look','Sessions','Speech','Phone','Notifications','Reports','Computer use'],SORDER=[0,5,10,6,8,7,4,-1,1,2,9,3],SETIC=['sliders','user','sparkles','info','palette','chat','mic','phone','bell','cline','point'],LANGS=['english','latvian','russian','german','french','spanish','italian','polish','lithuanian','estonian','finnish','swedish','ukrainian'];
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
let stab=0,about=null,L=null,PE=null,PSel=null,PAdd=false,PD=null,PM=false; // PSel: the profile open on the Profiles page (null: the list); PM: its model menu is open; PAdd: the add form is showing; PD: its Claude Code defaults {name, d}
 // L: the sign-in terminal on screen {name, term, es, ro}; PE: a profile being renamed or asked about {name, kind}
function dropLogin(close){if(!L)return;const l=L;L=null;l.es?.close();l.ro?.disconnect();l.term?.dispose();if(close)api(`profiles/${l.name}/login/close`,{}).catch(()=>{})}
// The better dictation model, offered only where there is an NVIDIA card: Download, and it turns itself on; a switch after that.
let VS=null,vsT=0;   // the speech status, while Settings is open
const readVS=()=>api('voice').then(v=>{VS=v;renderSettings()}).catch(()=>{});
function speechRow(){
  if(!VS){readVS();return''}
  const b=VS.better,on=A.prefs?.speech==='turbo';
  if(!b?.gpu)return b?.wsl?`<div class="srow"><span>Better dictation<small>Needs an NVIDIA graphics card. If this computer has one, install its Windows driver, then restart Workwood.</small></span><a class="sval" href="https://www.nvidia.com/Download/index.aspx" target="_blank" rel="noopener">Get the driver${svg('ext')}</a></div>`:'';
  if(b.state==='getting'||on&&VS.state==='loading'){clearTimeout(vsT);vsT=setTimeout(readVS,800)}
  const say=b.state==='failed'?`<b class="bad">${esc(b.error)}</b>`:on&&VS.fallback?`<b class="bad">${esc(VS.fallback)}</b>`
    :`Whisper Large v3 Turbo on your ${esc(b.gpu)}: more accurate, and faster.${b.state==='present'?'':` A ${b.size} download, once.`}`;
  const right=b.state==='getting'?`<span class="sstate">Downloading ${b.progress}%</span>`
    :b.state==='present'?`${on&&VS.state==='loading'?'<span class="sstate">Loading…</span>':''}<i class="stog ${on?'on':''}" data-set="speech"></i>`
    :`<button class="sval" data-set="getspeech">${b.state==='failed'?'Try again':'Download'}</button>`;
  return `<div class="srow"><span>Better dictation<small>${say}</small></span>${right}</div>`;
}
// Look: the theme, and a background for the Wall, Home, a session and the sidebar.
const lookSeg=(items,cur,attr)=>`<div class="lseg">${items.map(([v,n])=>`<button data-${attr}="${v}" class="${v===cur?'on':''}">${n}</button>`).join('')}</div>`;
const thSeg=()=>lookSeg([['dark','Dark'],['light','Light'],['auto','Auto']],themePref(),'th');
const lookTheme=()=>{const th=themePref();return `<div class="srow"><span>Light or dark${th==='auto'?'<small>Follows your system.</small>':''}</span>${thSeg()}</div>`};
function lookRows(){
  const pref=k=>localStorage.getItem(k),sw=(k,on)=>`<i class="stog ${on?'on':''}" data-set="${k}"></i>`,row=(k,n,say,on)=>`<div class="srow"><span>${n}<small>${say}</small></span>${sw(k,on)}</div>`;
  return row('lookmotion','Motion',lookMoves()?'Slow, and it rests while this window is hidden.':'The theme holds still.',lookMoves())
    +(lookOf().kind==='none'?'':`<div class="srow"><span>Redraw the theme<small>If something in it looks old or out of place.</small></span><button class="sval" data-redraw>Redraw</button></div>`)
    +row('lookbehind','Behind sessions','The theme in the margins of a session. It moves only while that session works.',lookBehind())
    +`<div class="srow"><span>Games<small>${GAMESAY[gamesAt()]}</small></span>${lookSeg([['home','On Home'],['top','Top right'],['off','Off']],gamesAt(),'gamesat')}</div>`
    +row('looklimits','Warn at limits','A soft light at the lower edge: amber from 80%, red at the limit.',lookLimits())
    +row('wallclock','Clock on the Wall','Shown while no session is open there.',pref('ww.wallclock')!=='never')
    +row('wallchime','Chime','A soft one, when a session needs you while the Wall shows.',pref('ww.wallchime')!=='off')
    +row('wallsound','Scene sounds','Notes as you play with the theme on the Wall.',pref('ww.wallsound')==='on')}
function renderLook(pg){
  const {kind:k,sea}=lookOf(),pref=k=>localStorage.getItem(k);
  const key=[k,sea?.key,themePref(),root.dataset.theme,...['ww.motion','ww.behind','ww.limits','ww.wallclock','ww.wallsound','ww.wallchime','ww.seasons','ww.games'].map(pref)].join('|');
  if(pg.dataset.lkey===key&&pg.querySelector('.hbgs'))return;
  pg.dataset.lkey=key;
  pg.innerHTML=`<div class="pgh" data-knock>Look</div>
    ${lookTheme()}
    <div class="setcd lbg">${lookGroups().map(([n,l])=>`<h3>${n}</h3><div class="hbgs">${l.map(v=>`<button class="hbgt ${v===k?'on':''}" data-look="${v}" aria-pressed="${v===k}"><span class="bgth" data-bgpv="${v}"></span><b>${LOOKN[v]}</b></button>`).join('')}</div>`).join('')}${beltCtl()}<div class="bgsay">${esc(LOOKSAY[k])}</div></div>
    `+lookRows();beltSync();
  // the small pictures come in where they belong once the scenes are read: building the page anew would take it from under a click
  const pics=()=>{if(pg.dataset.lkey===key){sceneFeed();lookPics(pg,'bgpv')}};
  if(window.Scenes)pics();else scenes().then(pics,()=>{})
}
// One picture at a time, so that a click is answered in between.
function lookPics(el,attr){
  const next=()=>{const t=[...el.querySelectorAll(`[data-${attr}]`)].find(t=>t.dataset[attr]!=='none'&&!t.firstChild);if(!t||!t.isConnected)return;
    Scenes.thumb(t.dataset[attr],m=>{if(!t.firstChild){const c=document.createElement('canvas');c.width=m.width;c.height=m.height;c.getContext('2d').drawImage(m,0,0);t.append(c)}setTimeout(next)})};next()}
// Rows that follow one another stand on one card. Called before anything in the page takes the focus: a row that moves loses it.
function rowCards(pg){
  for(const x of [...pg.querySelectorAll('.srow,.phq')]){if(x.closest('.setcd'))continue;
    const c=document.createElement('div');c.className='setcd';x.before(c);for(let n=x;n?.matches('.srow,.phq');){const nx=n.nextElementSibling;c.append(n);n=nx}}
}
function renderSettings(){
  if($('sdim').hidden)return;
  const pg=$('spage'),find=sfWords().length;$('sfX').hidden=!$('sfQ').value;if(!find)settingTabs();
  if(L&&stab===1&&!find)return;                              // the sign-in terminal is showing; leave it be
  if((find||[0,5,6].includes(stab))&&$('spage').contains(document.activeElement)&&document.activeElement.tagName==='SELECT')return; // a menu is open
  const top=pg.querySelector('.upmay .pmm')?.scrollTop||0;
  if(find)renderFind(pg);else fillTab(stab,pg);
  rowCards(pg);
  const m=pg.querySelector('.upmay .pmm');if(m){placePM();m.scrollTop=top}
}
// With a search, a tab says how many of its settings match; one with none fades.
const settingTabs=n=>{$('stabs').innerHTML=SORDER.map(i=>i<0?'<i class="nsep"></i>':`<button data-st="${i}" class="${n?n[i]?'':'mut':i===stab?'on':''}">${svg(SETIC[i])}<span>${STABS[i]}</span>${n?.[i]?`<small>${n[i]}</small>`:''}</button>`).join('')};
// A number with a step down and up beside it; the number itself can be typed. For what everyone sets to their own taste.
const UPN={cap:[1,20,1,'','Sessions at once'],h5:[10,100,5,'%','Pause at 5-hour usage'],d7:[10,100,5,'%','Pause at 7-day usage']};
const upStep=k=>{const [lo,hi,by,u,name]=UPN[k],v=upVal(k);return `<div class="nstep" data-upk="${k}" role="group" aria-label="${name}"><button data-upd="${-by}" aria-label="Less" aria-disabled="${v<=lo}">${svg('minus')}</button><label><input inputmode="numeric" maxlength="3" value="${v}" aria-label="${name}" autocomplete="off">${u?`<i>${u}</i>`:''}</label><button data-upd="${by}" aria-label="More" aria-disabled="${v>=hi}">${svg('plus')}</button></div>`};
let upT=null,upNew={};   // upNew: what you set and the service has not confirmed yet; live updates carry the old value until then
const upVal=k=>upNew[k]??A.prefs?.next?.[k]??UPN[k][0];
function upPut(k,v){
  const [lo,hi]=UPN[k],el=document.querySelector(`#spage .nstep[data-upk="${k}"]`),was=upVal(k);v=Number.isFinite(v)?Math.min(hi,Math.max(lo,Math.round(v))):was;
  if(el){el.querySelector('input').value=v;const [a,b]=el.querySelectorAll('button');a.setAttribute('aria-disabled',v<=lo);b.setAttribute('aria-disabled',v>=hi)}
  if(v===was)return;
  upNew[k]=v;clearTimeout(upT);upT=setTimeout(upSave,300);   // several quick presses are saved once
}
async function upSave(){
  const sent={...upNew};
  try{A.prefs=await api('settings',{next:sent})}catch(err){for(const k in sent)if(upNew[k]===sent[k])delete upNew[k];renderSettings();return oops(err.message)}
  for(const k in sent)if(upNew[k]===sent[k])delete upNew[k];
}
// One step lands on a round number: from 72, up is 75 and down is 70.
const upMove=(k,d)=>{const by=Math.abs(d),v=upVal(k);upPut(k,d>0?(Math.floor(v/by)+1)*by:(Math.ceil(v/by)-1)*by)};
// Any profile, for the plans (design/round151.html): the switch, and which profiles it may use, in a menu that scrolls.
function spreadRows(pf){
  const out=new Set(pf.next?.out||[]),l=[...A.profiles].sort((a,b)=>a.name.localeCompare(b.name)),n=l.filter(p=>!out.has(p.name)).length||l.length;
  const menu=PM?`<div class="pmm" role="menu" aria-label="Any profile may use">${l.map(p=>{const on=n===l.length||!out.has(p.name);return `<button class="item" role="menuitemcheckbox" aria-checked="${on}" data-upmay="${esc(p.name)}"><span class="nm"><b>${esc(p.name)}</b></span>${on?svg('check','ck'):''}</button>`}).join('')}<button class="item upmall" data-upmay="" ${n===l.length?'disabled':''}>Include all</button></div>`:'';
  return `<div class="srow"><span>Spread new plans over profiles<small>They begin as Any profile. Room that resets soon is used first.</small></span><i class="stog ${pf.next?.spread?'on':''}" data-set="upspread"></i></div>
    <div class="srow upmay"><span>Any profile may use<small>Leave one out to keep it for yourself.</small></span><button class="sval" data-pmenu aria-haspopup="menu" aria-expanded="${PM}">${n===l.length?`All ${n}`:`${n} of ${l.length}`}${svg('chev-d')}</button>${menu}</div>`}
function fillTab(tab,pg){
  const pf=A.prefs||{};
  if(tab===0)pg.innerHTML=`<div class="pgh">General</div>${LOGIN?`<div class="srow"><span>Open at login<small>Start Workwood when you sign in to this computer.</small></span><i class="stog ${loginOn?'on':''}" data-set="login"></i></div>`:''}${ENV.list.length>1?`<div class="srow"><span>Where sessions run<small data-envsay>${esc(envSay())}</small></span><div class="seg2">${ENV.list.map(x=>`<button data-env="${esc(x.id)}" class="${x.id===ENV.cur?'on':''}" data-tip="${esc(x.detail||'')}">${esc(x.label)}</button>`).join('')}</div></div>`:''}
    <div class="lgrp">Project folders</div>${(A.folders||[]).map(f=>`<div class="srow"><span class="mono">${esc(short(f))}</span>${pf.folders?.length?`<button class="ib" data-fdel="${esc(f)}" data-tip="Take it off the list" data-tip-d="Nothing on the disk is touched.">${svg('x')}</button>`:'<span class="sstate">Default</span>'}</div>`).join('')}
    <div class="srow"><input class="sval sin mono" id="sFolders" spellcheck="false" autocomplete="off" aria-label="Add a folder" placeholder="Add a folder, like ~/code"><button class="sval" id="sFadd">Add</button>${window.workwood?.pickFolder?'<button class="sval" id="sBrowse">Browse…</button>':''}</div>
    <div class="cap2">Every folder inside these shows as a project.</div>`;
  else if(tab===5)pg.innerHTML=`<div class="pgh">Sessions</div>
    <div class="srow"><span>Clear quiet sessions<small>One untouched for this long leaves the sidebar. Search still finds it.</small></span><select class="sval" id="sDays">${[[1,'After a day'],[3,'After 3 days'],[7,'After 7 days'],[14,'After 14 days'],[30,'After 30 days'],[0,'Never']].map(([v,n])=>`<option value="${v}" ${(pf.doneDays??7)===v?'selected':''}>${n}</option>`).join('')}</select></div>
    <div class="srow"><span>Offer Bypass mode<small>A permission mode that never asks before edits or commands. Only for work you fully trust.</small></span><i class="stog ${pf.bypass?'on':''}" data-set="bypass"></i></div>
    <div class="lgrp">Limits</div><div class="srow"><span>Always show limits<small>Under the message box. Otherwise one shows only from 80%.</small></span><i class="stog ${pf.showLimits?'on':''}" data-set="limits"></i></div>${A.profiles.length>1?`<div class="srow"><span>Continue on another profile at a limit<small>At a limit, it goes on with the profile that has the most room after 5 minutes. You can cancel.</small></span><i class="stog ${pf.autoContinue?'on':''}" data-set="auto"></i></div>`:''}
    <div class="srow"><span>Cache lasts<small>How long Claude keeps a conversation cached after a reply. A countdown shows in its last ten minutes.</small></span><select class="sval" id="sCache">${[[0,'No warning'],[5,'5 minutes'],[30,'30 minutes'],[60,'1 hour'],[120,'2 hours']].map(([v,n])=>`<option value="${v}" ${cacheMin()===v?'selected':''}>${n}</option>`).join('')}</select></div>
    <div class="lgrp">Up next</div><div class="srow"><span>Sessions at once<small>Up next waits while this many are working. Sessions you start yourself count too.</small></span>${upStep('cap')}</div>
    ${A.profiles.length>1?spreadRows(pf):''}<div class="srow"><span>Pause at 5-hour usage<small>From here nothing new starts on a profile. Sessions already working carry on.</small></span>${upStep('h5')}</div>
    <div class="srow"><span>Pause at 7-day usage<small>The same, for the weekly limit.</small></span>${upStep('d7')}</div>
    <div class="srow"><span>Continue after a limit resets<small>Otherwise Up next waits until you press Go on.</small></span><i class="stog ${pf.next?.reset?'on':''}" data-set="upreset"></i></div>
    <div class="lgrp">Handoff</div><div class="srow"><span>Offer a handoff at<small>A strip above the message box offers it from here, or at ¾ of a smaller window.</small></span><select class="sval" id="sHOffer">${[100000,200000,300000,400000,600000].map(v=>`<option value="${v}" ${(pf.handoff?.offer||400000)===v?'selected':''}>${v/1000}k tokens</option>`).join('')}</select></div>
    <div class="srow"><span>Handoff written by<small>Auto picks Haiku, Sonnet or Opus by how much went on.</small></span><select class="sval" id="sHModel">${[['auto','Auto'],['haiku','Haiku'],['sonnet','Sonnet'],['opus','Opus']].map(([v,n])=>`<option value="${v}" ${(pf.handoff?.model||'auto')===v?'selected':''}>${n}</option>`).join('')}</select><select class="sval" id="sHEffort">${['low','medium','high'].map(v=>`<option value="${v}" ${(pf.handoff?.effort||'medium')===v?'selected':''}>${cap(v)}</option>`).join('')}</select></div>`;
  else if(tab===6)pg.innerHTML=`<div class="pgh">Speech</div>
    <div class="lgrp">Dictation</div><div class="srow"><span>Language<small>What the mic expects to hear.</small></span><select class="sval" id="sLang">${LANGS.map(l=>`<option value="${l}" ${(pf.language||'english')===l?'selected':''}>${cap(l)}</option>`).join('')}</select></div>${speechRow()}${readRows(pf)}`;
  else if(tab===1)renderProfilePage(pg);
  else if(tab===7)renderPhonePage(pg);
  else if(tab===8)renderNotifyPage(pg);
  else if(tab===4)renderLook(pg);
  else if(tab===9)renderReports(pg);
  else if(tab===10)pg.innerHTML=browserPage();
  else if(tab===2){needSkills();const all=skillList(),by=['Yours','Project','Plugin','Built in'];pg.innerHTML=`<div class="pgh">Skills</div>`+(!all?'<div class="cap2">Loading skills…</div>':V.sk.err?`<div class="cap2">${esc(V.sk.err)}</div>`
    :by.map(k=>{const l=all.filter(x=>x.from===k);return l.length?`<div class="lgrp">${{Project:'This project’s',Plugin:'From plugins'}[k]||k}</div>`+l.map(x=>`<div class="srow"><span><b class="mono">/${esc(x.name)}</b>${x.about?`<small class="sk2" data-tip="${esc(x.about)}">${esc(x.about)}</small>`:''}</span></div>`).join(''):''}).join('')+`<div class="cap2">As Claude Code reports them for ${V.isNew?'a new session here':'the open session'}.</div>`)}
  else{pg.innerHTML=`<div class="pgh">About</div>`+(about?`${updRow()}
    ${ccRows()}
    <div class="lgrp">Running on this computer</div>
    <div class="srow"><span>Speech model<small>${esc(about.speech.model)}, on ${about.speech.device==='cuda'?'the graphics card':'the processor'}.</small></span><span class="sstate ${about.speech.state==='failed'?'bad':''}">${{idle:'Loads when you dictate',loading:'Loading…',ready:'Ready',failed:'Could not be loaded'}[about.speech.state]}</span></div>
    <div class="srow"><span>Service<small>Node ${esc(about.node)}</small></span><span class="sstate">Running</span></div>
    ${PHONE?'':'<div class="srow"><span>Report a problem<small>Saves a file with what Workwood did, for you to pass on.</small></span><button class="sval" data-report="app">Report</button></div>'}`:'<div class="cap2">Loading…</div>');
    if(!about)api('about').then(a=>{about=a;renderSettings()}).catch(()=>{})}
}
/* ---------- find a setting (design/round120.html) ----------
   What it finds are the tabs' own rows, built as their tab builds them, so each works right there. Every word must begin a
   word of the row, its choices, its section, its tab, or the other names people have for it (SFMORE, by the row's title). */
const SFMORE={'Spread new plans over profiles':'up next queue any profile alternate balance limits account','Any profile may use':'up next queue spread exclude keep account','Sessions at once':'up next queue planned parallel at once sessions number','Pause at 5-hour usage':'up next queue limit stop','Pause at 7-day usage':'up next queue limit stop weekly','Continue after a limit resets':'up next queue go on resume','Where sessions run':'windows wsl linux switch side environment','Open at login':'startup boot autostart launch','Add a folder':'project directory path repo workspace','Clear quiet sessions':'old archive done hide remove','Offer Bypass mode':'permissions dangerous skip approve yolo',
  'Always show limits':'usage quota','Continue on another profile at a limit':'usage quota account switch automatically','Cache lasts':'warm cold prompt','Offer a handoff at':'context full window compact','Handoff written by':'model summary',
  'Open any site without asking':'permission approve bypass free trust domain website url browser','Open the panel when the agent starts browsing':'preview live show browser','localhost':'allowed site permission','Every project':'cookies cache sign in history','Language':'voice microphone mic speech to text','Better dictation':'voice microphone mic whisper gpu model','Voice and speed':'sound audio tts speak','Player':'sound audio','Read answers when a turn ends':'voice sound audio speak automatically','Read answers aloud':'voice sound audio tts speak',
  'Send a test':'alert try','Open Workwood on your phone':'mobile remote pair qr wifi','Away':'presence push','While you’re at this PC':'presence push','Away after':'presence push idle',
  'Light or dark':'mode theme colour color appearance','Theme':'wallpaper background scene image colour color appearance','Motion':'animation background still','Redraw the theme':'refresh reload cache background','Behind sessions':'theme background conversation','Clock on the Wall':'time','Chime':'sound audio','Scene sounds':'audio music','Games':'play puzzle constellation pond achievements fun hide','Warn at limits':'usage background',
  'Hours of work':'time stretches usage statistics charts','Workwood':'version update upgrade release','Claude Code':'version update upgrade release','Agent SDK':'version','Speech model':'dictation whisper','Service':'node version'};
const sfSplit=t=>t.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean),sfWords=()=>sfSplit($('sfQ').value);
const sfName=r=>{const s=r.querySelector(':scope>span:first-child,.pfn b');return s?[...s.childNodes].filter(n=>n.nodeName!=='SMALL').map(n=>n.textContent).join('').trim():r.querySelector('[aria-label]')?.getAttribute('aria-label')||''};
let sfPhone=false;   // the phone's state was asked for this search
function sfFill(tab,d){
  const go=(name,say,btn)=>`<div class="srow"><span>${name}<small>${say}</small></span><button class="sval" data-sgo="${tab}">${btn}</button></div>`;
  if(tab===1)d.innerHTML=A.profiles.map(profileRow).join('')+(A.plain?'':'<div class="srow"><span>Add a profile<small>Another Claude account, in a folder of its own.</small></span><button class="sval" data-padd>Add</button></div>');
  else if(tab===9)d.innerHTML=go('Hours of work','By day, week or 30 days, per project or profile.','Open');
  else if(tab===4)d.innerHTML=lookTheme()+go('Theme',esc(LOOKN[lookOf().kind]),'Change')+lookRows();
  else if(tab===7&&!PH){if(!sfPhone){sfPhone=true;api('phone').then(p=>{PH=p;renderSettings()}).catch(()=>{})}}
  else fillTab(tab,d)}
function renderFind(pg){
  const W=sfWords(),n={},out=document.createDocumentFragment(),re=new RegExp('(?<![\\p{L}\\p{N}])(?:'+[...W].sort((a,b)=>b.length-a.length).join('|')+')','giu');let all=0;
  const mark=e=>{const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),l=[];while(w.nextNode())l.push(w.currentNode);
    for(const t of l){const p=[];let at=0;for(const m of t.data.matchAll(re)){const k=document.createElement('mark');k.textContent=m[0];p.push(t.data.slice(at,m.index),k);at=m.index+m[0].length}if(at)t.replaceWith(...p,t.data.slice(at))}};
  for(const i of SORDER){if(i<0)continue;const d=document.createElement('div');sfFill(i,d);let g='',shown=null,list=null;
    for(const r of [...d.children]){
      if(r.matches('.lgrp')){g=r.textContent.trim();continue}
      const pf=r.matches('.pfr');if(!pf&&!r.matches('.srow:not(.off,.phst)'))continue;
      const name=sfName(r),more=pf?'account sign in out login limits usage model effort permissions rename remove':SFMORE[name]||(r.querySelector('[data-fdel],.mono:first-child')?SFMORE['Add a folder']:'');
      // a skill goes by its name: what it is for has words of every kind
      const has=sfSplit(i===2?`${name} skills commands`:[STABS[i],g,name,more,...[...r.querySelectorAll('small,option,button,b,.sstate')].map(e=>e.textContent)].join(' '));
      if(!W.every(w=>has.some(h=>h.startsWith(w))))continue;
      all++;n[i]=(n[i]||0)+1;
      if(shown!==g){shown=g;list=null;const h=document.createElement('div');h.className='lgrp sfh';h.innerHTML=`${svg(SETIC[i])}<span>${STABS[i]}${g&&i!==2?' · '+esc(g):''}</span>`;out.append(h)}
      const s=r.querySelector(':scope>span:first-child');
      if(!pf&&s){const b=document.createElement('button');b.className='sfgo';b.dataset.sgo=i;b.dataset.name=name;b.dataset.tip='Show it in '+STABS[i];b.append(...[...s.childNodes].filter(x=>x.nodeName!=='SMALL'));s.prepend(b)}
      if(pf){if(!list){list=document.createElement('div');list.className='pfls';out.append(list)}mark(r.querySelector('.pfn'));list.append(r)}else{if(s)mark(s);out.append(r)}
    }}
  const h=document.createElement('div');h.className='pgh';h.textContent=all?plural(all,'setting'):'No settings found';out.prepend(h);
  if(!all){const c=document.createElement('div');c.className='cap2';c.textContent=`Nothing matches “${$('sfQ').value.trim()}”. Try another word, like “sound” or “limit”.`;out.append(c)}
  delete pg.dataset.lkey;pg.replaceChildren(out);settingTabs(n)}
const sfClear=()=>{$('sfQ').value='';sfPhone=false};
// From a result to its own tab, where it lights up for a moment.
function sfOpen(tab,name){
  sfClear();stab=tab;PSel=null;renderSettings();$('spage').parentElement.scrollTop=0;
  const r=name&&[...$('spage').querySelectorAll('.srow')].find(x=>sfName(x)===name);if(r){r.scrollIntoView({block:'center'});r.classList.add('sffl')}}
$('sfQ').oninput=()=>{if(L)dropLogin(true);PE=null;PAdd=PM=false;renderSettings();$('spage').parentElement.scrollTop=0};
$('sfX').onclick=e=>{e.preventDefault();sfClear();renderSettings();$('sfQ').focus()};
addEventListener('keydown',e=>{
  if($('sdim').hidden||!$('dim').hidden||e.target.closest?.('#xt,#lgx'))return;const take=()=>{e.preventDefault();e.stopImmediatePropagation()};
  if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()==='f'){take();$('sfQ').focus();$('sfQ').select()}
  else if(e.key==='Escape'&&$('sfQ').value){take();sfClear();renderSettings();$('sfQ').focus()}},true);
// A QR code (byte mode, error correction M, versions 1-10) as a grid of booleans, for the pairing code. Null if too long.
function qrGrid(text){
  const data=[...new TextEncoder().encode(text)],ECC=[0,10,16,26,18,24,16,18,22,22,26],NB=[0,1,1,1,2,2,4,4,4,5,5];
  const raw=v=>{let r=(16*v+128)*v+64;if(v>=2){const n=Math.floor(v/7)+2;r-=(25*n-10)*n-55;if(v>=7)r-=36}return r};
  const dcw=v=>Math.floor(raw(v)/8)-ECC[v]*NB[v];
  let v=1;while(v<=10&&4+(v<10?8:16)+data.length*8>dcw(v)*8)v++;if(v>10)return null;
  const bits=[],put=(x,n)=>{for(let i=n-1;i>=0;i--)bits.push(x>>>i&1)};
  put(4,4);put(data.length,v<10?8:16);for(const b of data)put(b,8);
  const cap=dcw(v)*8;put(0,Math.min(4,cap-bits.length));put(0,(8-bits.length%8)%8);for(let p=0xEC;bits.length<cap;p^=0xEC^0x11)put(p,8);
  const cw=[];for(let i=0;i<bits.length;i+=8)cw.push(bits.slice(i,i+8).reduce((a,b)=>a<<1|b,0));
  const mul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z};
  const deg=ECC[v],div=new Array(deg).fill(0);div[deg-1]=1;for(let i=0,r=1;i<deg;i++){for(let j=0;j<deg;j++){div[j]=mul(div[j],r);if(j+1<deg)div[j]^=div[j+1]}r=mul(r,2)}
  const rem=d=>{const r=new Array(deg).fill(0);for(const b of d){const f=b^r.shift();r.push(0);div.forEach((c,i)=>r[i]^=mul(c,f))}return r};
  const nb=NB[v],tot=Math.floor(raw(v)/8),sh=nb-tot%nb,sl=Math.floor(tot/nb),blocks=[];
  for(let i=0,k=0;i<nb;i++){const d=cw.slice(k,k+sl-deg+(i<sh?0:1));k+=d.length;const e=rem(d);if(i<sh)d.push(0);blocks.push(d.concat(e))}
  const all=[];for(let i=0;i<blocks[0].length;i++)blocks.forEach((b,j)=>{if(i!==sl-deg||j>=sh)all.push(b[i])});
  const n=v*4+17,M=[...Array(n)].map(()=>new Array(n).fill(false)),F=[...Array(n)].map(()=>new Array(n).fill(false)),set=(x,y,d)=>{M[y][x]=d;F[y][x]=true};
  for(let i=0;i<n;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
  for(const [cx,cy] of [[3,3],[n-4,3],[3,n-4]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy)),x=cx+dx,y=cy+dy;if(x>=0&&x<n&&y>=0&&y<n)set(x,y,d!==2&&d!==4)}
  const AL=[[],[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]][v],L=AL.length-1;
  AL.forEach((a,i)=>AL.forEach((b,j)=>{if((!i&&!j)||(!i&&j===L)||(i===L&&!j))return;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(a+dx,b+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}));
  const fmt=m=>{let r=m;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);const b=(m<<10|r)^0x5412,g=i=>(b>>>i&1)===1;
    for(let i=0;i<=5;i++)set(8,i,g(i));set(8,7,g(6));set(8,8,g(7));set(7,8,g(8));for(let i=9;i<15;i++)set(14-i,8,g(i));
    for(let i=0;i<8;i++)set(n-1-i,8,g(i));for(let i=8;i<15;i++)set(8,n-15+i,g(i));set(8,n-8,true)};
  fmt(0);
  if(v>=7){let r=v;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const b=v<<12|r;for(let i=0;i<18;i++){const t=(b>>>i&1)===1,a=n-11+i%3,c=Math.floor(i/3);set(a,c,t);set(c,a,t)}}
  for(let right=n-1,i=0;right>=1;right-=2){if(right===6)right=5;for(let k=0;k<n;k++)for(let j=0;j<2;j++){const x=right-j,y=((right+1)&2)===0?n-1-k:k;if(!F[y][x]&&i<all.length*8){M[y][x]=(all[i>>>3]>>>(7-(i&7))&1)===1;i++}}}
  const MASK=[(x,y)=>(x+y)%2===0,(x,y)=>y%2===0,x=>x%3===0,(x,y)=>(x+y)%3===0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,(x,y)=>x*y%2+x*y%3===0,(x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>((x+y)%2+x*y%3)%2===0];
  const flip=m=>{for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!F[y][x]&&MASK[m](x,y))M[y][x]=!M[y][x]};
  // the mask with the fewest long runs, solid squares and imbalance (the standard's rules 1, 2 and 4)
  const score=()=>{let s=0,dark=0;for(let a=0;a<n;a++){for(const row of [0,1]){let run=1;for(let b=1;b<n;b++){const p=row?M[a][b-1]:M[b-1][a],q=row?M[a][b]:M[b][a];if(p===q){run++;if(run===5)s+=3;else if(run>5)s++}else run=1}}
    for(let b=0;b<n;b++){if(M[a][b])dark++;if(a<n-1&&b<n-1&&M[a][b]===M[a][b+1]&&M[a][b]===M[a+1][b]&&M[a][b]===M[a+1][b+1])s+=3}}
    return s+Math.floor(Math.abs(dark*20-n*n*10)/(n*n))*10};
  let best=0,low=Infinity;for(let m=0;m<8;m++){flip(m);fmt(m);const s=score();if(s<low){low=s;best=m}flip(m)}
  flip(best);fmt(best);return M;
}
/** The QR code as an SVG, with its quiet zone. */
const qrSvg=text=>{const M=qrGrid(text);if(!M)return '';const n=M.length;let d='';M.forEach((r,y)=>r.forEach((on,x)=>{if(on)d+=`M${x+4} ${y+4}h1v1h-1z`}));
  return `<svg viewBox="0 0 ${n+8} ${n+8}" shape-rendering="crispEdges"><rect width="${n+8}" height="${n+8}" style="fill:#fff;stroke:none"/><path d="${d}" style="fill:#111;stroke:none"/></svg>`};
/* ---------- Phone: Workwood on your phone over your home Wi-Fi (see service/phone.mjs). The page asks the service
   every few seconds while it shows: a step ticks, a phone pairs, the code renews. ---------- */
let PH=null,phBusy=false,phRep=null;   // phRep: the code that pairs a phone again, while it shows
function phonePoll(){if(phBusy)return;phBusy=true;
  const go=()=>{if($('sdim').hidden||stab!==7){phBusy=false;return}
    api('phone').then(p=>{PH=p;if(!$('sdim').hidden&&stab===7&&!$('spage').querySelector('.phq:hover'))renderSettings()}).catch(()=>{}).finally(()=>setTimeout(go,2500))};
  go()}
/* ---------- at this PC or away: what the phone's notifications do (see service/presence.mjs) ----------
   Each page on the PC says how long since the last input (to the whole computer, in the window) and which session it
   shows. While a phone has notifications on, the sidebar's footer has a mark: Here (not sent while you use the PC; when it is quiet they wait a minute, and what you
   handle here is not sent), a ring running down to one that waits, or Away (they go at once). Click it to switch. */
const PCR={page:Math.random().toString(36).slice(2,10),input:performance.now(),idle:0,locked:false,busy:false,again:false,pop:false,tick:0};
async function pcReport(){
  if(PHONE||PANE)return;if(PCR.busy){PCR.again=true;return}PCR.busy=true;
  try{let idle=(performance.now()-PCR.input)/1000,locked=PCR.locked;
    const w=await window.workwood?.pcIdle?.().catch(()=>null);if(w){idle=w.idle;locked=locked||!!w.locked}
    const viewing=document.visibilityState!=='visible'||!document.hasFocus()?null:inWall()?WL.panes.map(p=>p.id).filter(wallSess):!V.isNew&&V.sel||null;
    PCR.idle=idle;pcTake(await api('presence',{page:PCR.page,idle,locked,viewing}))}
  catch{}finally{PCR.busy=false;if(PCR.again){PCR.again=false;pcReport()}}
}
const pcInput=()=>{PCR.input=performance.now();PCR.locked=false;if(PCR.idle>=5){PCR.idle=0;pcReport()}};
if(!PHONE&&!PANE){
  for(const t of ['pointerdown','pointermove','keydown','wheel','touchstart'])addEventListener(t,pcInput,{passive:true,capture:true});
  addEventListener('focus',()=>pcReport());document.addEventListener('visibilitychange',()=>pcReport());
  window.workwood?.onPcLock?.(l=>{PCR.locked=l;if(!l)PCR.input=performance.now();pcReport()});
  setInterval(pcReport,5000);setTimeout(pcReport,500);
}
function pcTake(p){if(!p)return;A.pc=p;renderPc();if(PHONE&&isHome())renderHome()}
const pcHeld=p=>!p.away&&p.held?.length?p.held.reduce((a,x)=>x.until<a.until?x:a):null;   // the one sent first
const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const PC_HERE={wait:'While you use the PC, notifications are not sent. One that comes while it is quiet goes a minute later, unless you use the PC meanwhile.',never:'Notifications are not sent while you are here.',now:'Notifications go to your phone at once.'};
const pcWhy=p=>p.why==='manual'?'Set by hand, until you are back.':p.why==='locked'?'This PC is locked.':p.why==='closed'?'Workwood is not open on this PC.':`No input since ${clock(p.since)}.`;
function renderPc(){
  const b=$('pcb'),p=A.pc,on=!PHONE&&!!p?.push;if(!b)return;
  b.hidden=!on;if(!on){$('pcpop').hidden=true;clearInterval(PCR.tick);PCR.tick=0;return}
  const h=pcHeld(p),k=p.away?'away':h?'hold':'here';
  b.className='pcb '+k;
  if(k==='hold'){const hm=p.holdMs||60000,left=h.until-Date.now(),c=2*Math.PI*5.8,n=p.held.length;
    b.innerHTML=`<svg viewBox="0 0 14 14"><circle class="rgb" cx="7" cy="7" r="5.8"/><circle class="rg" cx="7" cy="7" r="5.8" stroke-dasharray="${(c*Math.max(0,Math.min(1,left/hm))).toFixed(1)} 99"/></svg><span>${n>1?n+' · ':''}${mmss(left)}</span>`;
    b.dataset.tip='Sending to your phone in '+mmss(left);b.dataset.tipD=p.held.map(x=>x.title).join(' · ')+'. Use the PC and it is not sent.'}
  else if(k==='away'){b.innerHTML=`<svg viewBox="0 0 14 14"><rect class="bd" x="3.5" y="1" width="7" height="12" rx="1.6"/><path class="wv" d="M12 4.5a4 4 0 0 1 0 5"/></svg><span>Away</span>`;
    b.dataset.tip='Away: your phone gets notifications';b.dataset.tipD=pcWhy(p)}
  else{b.innerHTML=`<svg viewBox="0 0 14 14"><rect class="bd" x="3.5" y="1" width="7" height="12" rx="1.6"/><line class="sl" x1="1.5" y1="12.5" x2="12.5" y2="1.5"/></svg><span>Here</span>`;
    b.dataset.tip='At this PC';b.dataset.tipD=PC_HERE[p.hold]}
  if(h&&!PCR.tick)PCR.tick=setInterval(()=>{renderPc();if(!$('pcpop').hidden)pcPopPaint()},1000);
  if(!h&&PCR.tick){clearInterval(PCR.tick);PCR.tick=0}
  if(!$('pcpop').hidden)pcPopPaint();
}
function pcPopPaint(){
  const p=A.pc;if(!p)return;
  const held=p.away?[]:p.held||[];
  $('pcpop').innerHTML=`<div class="pch ${p.away?'a':''}"><i></i>${p.away?'Away':'At this PC'}</div><div class="pcs">${p.away?pcWhy(p)+' Your phone gets notifications now.':PC_HERE[p.hold]}</div>`
    +held.map(x=>`<div class="pcheld"><b>${esc(x.title)}</b><span>${mmss(x.until-Date.now())}</span></div>`).join('')
    +`<div class="pcbtns">${p.away?'<button class="pri" data-pcset="here">I’m here</button>':'<button class="pri" data-pcset="away">Away now</button>'}<button data-pcset="settings">Settings</button></div>`;
}
$('pcb').onclick=e=>{e.stopPropagation();const o=$('pcpop');if(!o.hidden){o.hidden=true;return}closePops();hideTip();o.hidden=false;pcPopPaint()};
$('pcpop').onclick=async e=>{
  const b=e.target.closest('[data-pcset]');if(!b)return;const k=b.dataset.pcset;
  if(k==='settings'){$('pcpop').hidden=true;openSettings(STABS.indexOf('Phone'));return}
  try{pcTake(await api('presence',{away:k==='away'}));if(k==='here'){PCR.input=performance.now();pcReport()}}catch(err){oops(err.message)}
};
function renderPhonePage(pg){
  phonePoll();
  const p=PH,head='<div class="pgh">Phone</div>';
  if(!p){pg.innerHTML=head+'<div class="cap2">Loading…</div>';return}
  const step=(t,d,wait,bad)=>`<div class="srow phst"><span>${t}<small>${d}</small>${bad?`<small class="bad">${esc(bad)}</small>`:wait?`<small class="phw"><i></i>${wait}</small>`:''}</span></div>`;
  let body='';
  if(p.on){
    if(p.error)body+=step('The phone port could not be opened','Workwood listens on port '+p.port+'.',null,p.error);
    else if(p.wsl&&!p.relay.fresh)body+=step('Open Workwood from its Windows window','Inside WSL, the Windows window opens the way in for your phone.');
    else if(p.wsl&&!p.relay.listening)body+=step('Let your Wi-Fi reach this PC','Windows will ask once. Choose <b>Private networks</b> and Allow.','Waiting for Windows…',p.relay.error);
    else if(!p.url)body+=step('Looking for this PC on your Wi-Fi','Connect this PC to your home network.','Looking…');
    else body+=`<div class="phq">${qrSvg(p.url)}<div><b>Scan with your phone's camera</b><span>Your phone must be on the same Wi-Fi. It walks you through the rest.</span>
      <code><i class="phl"></i>${esc(p.ips[0])} · ${esc(p.name)}</code>${Date.now()-p.setupSeen<120000?'<span class="ok">A phone opened the setup page</span>':''}</div></div>`;
    if(phRep&&(phRep.until<Date.now()||!(p.phones.find(x=>x.id===phRep.id)?.paired<phRep.at)))phRep=null;   // ran out, used, or the phone was revoked
    const sg=(items,cur,attr)=>`<div class="lseg">${items.map(([v,n])=>`<button data-${attr}="${v}" class="${String(v)===String(cur)?'on':''}">${n}</button>`).join('')}</div>`,pr=A.prefs||{};
    body+=`<div class="lgrp">Notifications</div>${A.pc?.push?`<div class="srow"><span>Away<small>${A.pc.away?esc(pcWhy(A.pc))+' Your phone gets notifications now.':'Turn on to send them to your phone from now, until you are back.'}</small></span><i class="stog ${A.pc.away?'on':''}" data-awaynow></i></div>`:''}<div class="srow"><span>While you’re at this PC<small>${({wait:'Not sent while you use the PC. One that comes while it is quiet goes to the phone a minute later, unless you use the PC meanwhile.',never:'Nothing goes to the phone while you are here.',now:'Everything goes to the phone at once, as when away.'})[pr.pcHold||'wait']}</small></span>${sg([['wait','Wait a minute'],['never','Don’t send'],['now','Send at once']],pr.pcHold||'wait','pch')}</div>
      <div class="srow"><span>Away after<small>No keyboard or mouse anywhere on this PC. Locked or asleep is away at once.</small></span>${sg([[2,'2 min'],[5,'5 min'],[15,'15 min']],pr.awayMin||5,'pcm')}</div>`;
    body+='<div class="lgrp">Paired phones</div>'+(p.phones.length?p.phones.map(x=>`<div class="srow"><span>${esc(x.name)}<small>${x.seen?(Date.now()-x.seen<90000?'Seen just now':'Seen '+ago(x.seen/1000)+' ago'):'Not opened yet'}${x.push?' · notifications on':''}</small>${x.lost?`<small class="bad">This PC's address changed since. Pair it again to reach it.</small>`:''}</span><span class="phb"><button class="sval" data-phrep="${esc(x.id)}">Pair again</button><button class="sval" data-phrev="${esc(x.id)}">Revoke</button></span></div>`
      +(phRep?.id===x.id&&phRep.url?`<div class="phq">${qrSvg(phRep.url)}<div><b>Scan with ${esc(x.name)}</b><span>Pairs it again as itself: its name and notifications stay. The code lasts 10 minutes.</span></div></div>`:'')).join('')
      :'<div class="cap2">No phones yet.</div>')+'<div class="cap2">Works while this PC is on and Workwood is open.</div>';
  }
  pg.innerHTML=head+`<div class="srow"><span>Open Workwood on your phone<small>On your home Wi-Fi · only phones you pair</small></span><i class="stog ${p.on?'on':''}" data-set="phone"></i></div>`+body;
}
/* ---------- updates: Workwood runs from a git checkout; when GitHub has more, a notice above the sidebar footer offers a restart ---------- */
const U={later:localStorage.getItem('ww.updLater'),busy:false,err:''};   // later: the upstream commit you said Later to; busy: pulling, then restarting
const canRestart=()=>!!window.workwood?.restart;
function running(){const l=A.sessions.filter(x=>!x.outside&&!x.term);return [l.filter(x=>x.status==='work').length,l.reduce((n,x)=>n+(x.bg||0),0)]}
function updView(){
  const u=A.update||{};
  if(U.busy||u.updating)return {k:'going',t:'Updating',d:'Pulling the changes…'};
  if(U.err)return {k:'fail',t:'Could not update',d:U.err};
  if(u.head&&u.head===U.later)return null;
  if(u.state==='updated')return {k:'done',t:'Updated',d:'Restart Workwood to use it'};
  if(u.state==='blocked')return {k:'fail',t:"Can't update",d:u.why};
  if(u.state!=='ready')return null;
  const [w,b]=running(),stops=[w&&plural(w,'working agent'),b&&plural(b,'background task')].filter(Boolean).join(' and ');
  return stops?{k:'busy',t:'Update ready',d:'Restarting stops '+stops}:{k:'ready',t:'Update ready',d:plural(u.behind,'new change')};
}
const nX=(at,tip='Later')=>`<button class="ib nx" ${at} aria-label="${tip}" data-tip="${tip}">${svg('x')}</button>`;
function updNt(){
  const v=updView(),u=A.update||{};if(!v)return null;
  const titles=(u.titles||[]).join('\n')+(u.behind>3?`\nand ${u.behind-3} more`:''),b=(k,t)=>`<button class="nb p${v.k==='busy'?' warn':''}" data-u="${k}">${t}</button>`;
  return {...v,id:'upd',d:v.k==='busy'?v.d.replace('Restarting stops','Stops'):v.d,tip:v.k==='ready'?titles:v.d,warn:v.k==='busy'?'warn':v.k==='fail'?'bad':'',
    b:v.k==='going'?'<i class="spin"></i>':(v.k==='fail'?b('show','Show'):v.k==='done'?(canRestart()?b('restart','Restart'):''):b('go',canRestart()?'Restart':'Update'))+nX('data-u="later"')}}
function renderUpd(){
  const v=updView(),ccNew=A.claudeCode?.state==='ready'&&!A.claudeCode.updating;
  $('bGear').classList.toggle('pip',!!v&&v.k!=='going');$('bGear').classList.toggle('pipcc',ccNew);
  $('bGear').dataset.tip=v&&v.k!=='going'?'Settings · '+v.t:ccNew?`Settings · Claude Code ${A.claudeCode.latest} is out`:'Settings';
  drawNotices()}
// The same for Claude Code: a newer one Workwood will not put in by itself (its own updates are off, or updating it
// failed), it being updated, and once it was updated by itself. "Later" hides it until the next version.
const CCU={later:localStorage.getItem('ww.ccLater')||''};
function ccView(){
  const c=A.claudeCode||{};
  if(c.updating)return {k:'going',t:'Updating Claude Code',d:'Running claude update…'};
  if(c.state==='ready'&&c.latest!==CCU.later)return c.error?{k:'fail',t:`Claude Code ${c.latest} is out`,d:'Updating it failed: '+c.error,v:c.latest}
    :{k:'ready',t:`Claude Code ${c.latest} is out`,d:c.auto===false?`Its own updates are off (${c.offBy||'in its settings'}), so it waits for you.`:'New models come with it.',v:c.latest};
  if(c.state==='updated'&&c.byItself&&c.installed!==CCU.later)return {k:'done',t:'Claude Code updated',d:`To ${c.installed}. New messages use it.`,v:c.installed};
  return null;
}
function ccNt(){
  const v=ccView();if(!v)return null;
  return {...v,id:'ccupd',tip:v.d,warn:v.k==='fail'?'bad':'',b:v.k==='going'?'<i class="spin"></i>':(v.k==='done'?'':v.k==='fail'?'<button class="nb p" data-c="show">Show</button>':'<button class="nb p" data-c="go">Update</button>')+nX('data-c="later"',v.k==='done'?'Close':'Later')}}
// On Home the same news has the same buttons, so what changes one redraws the other.
const updNews=()=>{renderUpd();renderHome()};
function ccAct(k){
  if(k==='go')ccUpdate();else if(k==='show')openSettings(3);
  else if(k==='later'){CCU.later=ccView()?.v||'';localStorage.setItem('ww.ccLater',CCU.later);updNews()}}
async function doUpdate(){
  U.busy=true;U.err='';updNews();
  try{await api('update/apply',{})}catch(e){U.busy=false;U.err=e.message;updNews();return}
  if(canRestart())try{await window.workwood.restart();return}catch{}   // the window goes away and comes back updated
  U.busy=false;updNews();
}
function updAct(k){
  const u=A.update||{};
  if(k==='go')doUpdate();
  else if(k==='restart')window.workwood.restart().catch(()=>{});
  else if(k==='later'){U.err='';U.later=u.head||'-';localStorage.setItem('ww.updLater',U.later);updNews()}
  else if(k==='show')openSettings(3);
}
// Settings, About: where things stand, and a check right now.
function updRow(){
  const u=A.update||{},a=u.at?ago(u.at/1000):'',when=a?` · checked ${a==='now'?'just now':a+' ago'}`:'';
  const line=u.checking?'Checking GitHub…':U.busy||u.updating?'Updating…':U.err?U.err
    :u.state==='updated'?'Updated. Restart Workwood to use it.'
    :u.state==='ready'?`${plural(u.behind,'new change')}: ${(u.titles||[])[0]||''}`
    :u.state==='blocked'?`${u.why}${u.files?.length>1?': '+u.files.slice(0,3).join(', ')+(u.files.length>3?' …':''):''}. Commit or stash them, then check again.`
    :u.error?u.error:u.state==='current'?'Up to date'+when:u.why||'Not checked yet';
  const bad=!!(U.err||u.state==='blocked'||(u.error&&u.state!=='ready'));
  const btn=u.state==='ready'&&!U.busy?`<button class="sval" data-set="updgo">${canRestart()?'Restart':'Update'}</button>`
    :u.state==='updated'?(canRestart()?'<button class="sval" data-set="updrestart">Restart</button>':'')
    :`<button class="sval" data-set="updcheck" ${u.checking||U.busy?'disabled':''}>Check now</button>`;
  return `<div class="srow" id="sUpd"><span>Workwood<small class="${bad?'bad':''}">${esc(line)}</small></span><span class="sstate">${esc(about?.version||'')}</span>${btn}</div>`;
}
// Settings, About: Claude Code (your own `claude`, which Workwood runs, and its models with it) and the Agent SDK
// Workwood is built with. Claude Code is updated by itself, unless its own updates are off (then with Update here); a
// newer SDK comes with a Workwood update.
const CC={err:''};
function ccRows(){
  const c=A.claudeCode||{},v=c.installed||about?.claude,a=c.at?ago(c.at/1000):'',when=a?` · checked ${a==='now'?'just now':a+' ago'}`:'';
  const line=c.checking?'Checking for a newer Claude Code…':c.updating?'Updating Claude Code…':CC.err||c.error?CC.err||c.error
    :c.state==='ready'?`${c.latest} is out${c.channel==='stable'?' on the stable channel':''}. New models come with it.`
    :c.state==='updated'?`Updated${c.byItself?' by itself':''} to ${c.installed}. New sessions and messages use it; one running now keeps the one it started with.`
    :c.state==='current'?'Up to date'+when:'Not checked yet';
  const off=c.auto===false?` Its own updates are off (${c.offBy||'in its settings'}), so Workwood updates it only when you press Update. To have it kept up to date, turn them on there.`:'';
  const btn=c.state==='ready'&&!c.updating?'<button class="sval pri" data-set="ccgo">Update</button>'
    :`<button class="sval" data-set="cccheck" ${c.checking||c.updating?'disabled':''}>Check now</button>`;
  const sdkNew=c.sdk&&c.sdkLatest&&verCmp(c.sdkLatest,c.sdk)>0;
  return `<div class="srow" id="sCC"><span>Claude Code<small class="${CC.err||c.error?'bad':''}">Runs your sessions. ${esc(line+off)}</small></span><span class="sstate ${v?'':'bad'}">${esc(v||'Not found')}</span>${btn}</div>
    <div class="srow" id="sSDK"><span>Agent SDK<small>How Workwood talks to Claude Code.${sdkNew?` ${esc(c.sdkLatest)} is out; it comes with a Workwood update.`:''}</small></span><span class="sstate">${esc(c.sdk||about?.sdk||'—')}</span></div>`;
}
const verCmp=(a,b)=>{const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);for(let i=0;i<Math.max(x.length,y.length);i++)if((x[i]||0)!==(y[i]||0))return (x[i]||0)<(y[i]||0)?-1:1;return 0};
async function ccUpdate(){
  CC.err='';renderSettings();
  try{await api('claude-code/update',{})}catch(e){CC.err=e.message}
  ML.key=null;loadModels();renderSettings();
}
// A profile's default model: a family (saved as the alias, so it follows new versions) or a version it stays on (saved as
// that version's id), as one button with a menu of both. The menu scrolls, so any number of versions fits.
function pmodel(d){
  const dis=!d||!!d.bad,fams=MODELS.slice(1),olds=[...MORE],pin=!d?.follows&&d?.model||'';
  const F=d?.follows&&fams.find(r=>r[3]===d.follows);
  if(pin&&!olds.some(r=>r[0]===pin))olds.unshift([pin,modelName(pin),'',null,famOf(pin),'']);
  const row=(r,on,attr,ver)=>`<button class="item mrw ${ver?'':'old'} ${on?'on':''}" ${attr}>${glyph(r[0],ver?'':'s')}<span class="nm"><b>${esc(ver?r[4]:r[1])}</b></span>${ver?`<span class="mv">${esc(r[5])}</span>`:''}${on?svg('check','ck'):''}</button>`;
  const menu=PM&&!dis?`<div class="pmm">${fams.map(r=>row(r,r===F,`data-pfam="${esc(r[3])}"`,true)).join('')}`
    +(olds.length?`<div class="lab">Stay on a version</div>${olds.map(r=>row(r,r[0]===pin,`data-pver="${esc(r[0])}"`)).join('')}`:'')
    +`<div class="sep"></div><button class="item mrw old" data-pcc><span class="nm"><b>Let Claude Code choose</b></span>${!d.model?svg('check','ck'):''}</button></div>`:'';
  const name=F?`${glyph(F[0],'s')}${esc(F[4])} <em>${esc(F[5])}</em>`:d?.model?`${glyph(d.model,'s')}${esc(modelName(d.model))}`:d?'Automatic':'…';
  const newer=pin&&fams.find(r=>r[4]===famOf(pin)&&r[0]!==pin);
  const note=!d?'':!d.model?'Claude Code picks':F?'Moves to each new version':`Stays on this version${newer?`; ${esc(newer[5]||newer[1])} is out`:''}`;
  return `<div class="srow pmr"><span data-tip="${POWN}">Model<small class="pnote">${note}</small></span><button class="sval" data-pmenu ${dis?'disabled':''}>${name}${svg('chev-d')}</button>${menu}</div>`;
}
const POWN="This profile's own Claude Code setting. A project's settings win over it.";
// The model menu opens where there is more room, within the page.
function placePM(){
  const m=$('spage').querySelector('.pmm');if(!m)return;
  const pg=$('spage').parentElement.getBoundingClientRect(),b=m.parentElement.querySelector('[data-pmenu]').getBoundingClientRect(),row=m.parentElement.getBoundingClientRect();
  const below=pg.bottom-b.bottom-14,above=b.top-pg.top-14,up=below<240&&above>below;
  m.style.maxHeight=Math.min(320,up?above:below)+'px';m.style[up?'bottom':'top']=(up?row.bottom-b.top:b.bottom-row.top)+4+'px';
}
// ---------- the Profiles page: the list, or the profile opened from it (design/round92.html) ----------
const avHue=n=>[...n].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7)%360;
const avatar=(n,c='')=>`<span class="pav ${c}" style="--h:${avHue(n)}">${esc((n[0]||'?').toUpperCase())}</span>`;
const isDefault=p=>startProfile()?.name===p.name;
// What is wrong with a profile, worst first, each with what to do about it. lv: bad (it cannot be used), warn, info.
function problems(p){
  const out=[],now=Date.now()/1000,signin={k:'signin',t:'Sign in again',pri:1};
  if(p.lapsed||p.failed==='expired')out.push({lv:'bad',t:'Sign-in has lapsed',d:'Claude Code could not renew it. Sessions on this profile pause until you sign in again. Nothing is lost.',a:[signin]});
  else if(p.failed==='signin')out.push({lv:'bad',t:'Signed out',d:'This profile has no sign-in, so nothing can run on it.',a:[{...signin,t:'Sign in'}]});
  else if(p.stop?.reason==='auth')out.push({lv:'bad',t:'A session paused: signed out',d:`At ${clock(p.stop.at*1000)} the sign-in was refused. Sign in again, then continue the session.`,a:[signin,{k:'open',t:'Open the session',id:p.stop.sessionId}]});
  const others=roomOrder(A.profiles.filter(x=>x.name!==p.name&&!x.lapsed&&!x.failed&&Math.max(x.h5||0,x.d7||0)<100));
  for(const k of ['h5','d7']){const v=p[k],r=p[WIN[k][1]],nm=k==='h5'?'5-hour':'7-day';if(v==null)continue;
    if(v>=100)out.push({lv:'bad',t:`${nm} limit reached`,d:`${r?'It clears in '+until(r)+'. ':''}Sessions stopped by it can continue on another profile.${isDefault(p)&&others[0]?' New sessions start here, so they will stop too.':''}`,
      a:isDefault(p)&&others[0]?[{k:'mkdef',t:`Start new sessions on ${others[0].name}`,name:others[0].name,pri:1}]:[]});
    else if(v>=80)out.push({lv:'warn',t:`Close to the ${nm} limit`,d:`${v}% used${r?', resets in '+until(r):''}.`,a:[]})}
  if(p.stop?.reason==='error')out.push({lv:'warn',t:'The last turn failed',d:p.stop.text||'Claude Code stopped with an error.',a:[{k:'open',t:'Open the session',id:p.stop.sessionId},{k:'dismiss',t:'Dismiss'}]});
  if(PD?.name===p.name&&PD.d?.bad)out.push({lv:'warn',t:'Its settings.json cannot be read',d:`${short(PD.d.bad)} is not valid JSON, so Claude Code ignores it. Fix or delete the file; the defaults below cannot be changed until then.`,a:[]});
  if(!p.lapsed&&!p.reading){
    if(p.failed==='offline')out.push({lv:'info',t:'Could not read the limits',d:`Claude did not answer.${p.at?' The numbers are from '+ago(p.at)+' ago.':''}`,a:[{k:'read',t:'Try again'}]});
    else if(p.failed==='busy')out.push({lv:'info',t:'Asked too often',d:'Claude asked Workwood to slow down. Readings resume on their own in a few minutes.',a:[{k:'read',t:'Try again'}]});
    else if(!p.failed&&!A.plain&&(!p.at||now-p.at>3600))out.push({lv:'info',t:p.at?`Limits last read ${ago(p.at)} ago`:'Limits not read yet',d:'',a:[{k:'read',t:'Read now'}]})}
  return out;
}
const worst=ps=>ps.find(x=>x.lv==='bad')||ps.find(x=>x.lv==='warn');
const profileRow=x=>{const w=worst(problems(x)),mini=k=>`<span>${k==='h5'?'5h':'7d'}</span><span class="bar ${lvl(x[k]??0)}"><i style="width:${Math.min(100,x[k]||0)}%"></i></span><em>${x[k]??'–'}%</em>`;
  return `<button class="pfr" data-psel="${esc(x.name)}">${avatar(x.name)}<span class="pfn"><span><b>${esc(x.name)}</b>${isDefault(x)?'<span class="ptag" data-tip="New sessions start here">Default</span>':''}</span><small class="${w?w.lv:''}">${esc(w?w.t:x.email||cap(x.plan||''))}</small></span><span class="pmini">${mini('h5')}${mini('d7')}</span>${svg('chev-r')}</button>`};
function renderProfilePage(pg){
  const ed=!A.plain,top=pg.querySelector('.pmm')?.scrollTop||0;
  const p=PAdd?null:profile(PSel)||(A.plain?A.profiles[0]:null);   // a profile just added may not be listed yet: the list until it is
  const back=ed?`<button class="pback" data-pback>${svg('chev-l')}Profiles</button>`:'Profiles';
  if(PAdd)pg.innerHTML=`<div class="pgh">${back}</div><div class="pfh">${avatar('+','big')}<div><b>Add a profile</b><small>Another Claude account, in a folder of its own.</small></div></div>
    <div class="srow"><span>Name</span><input class="sval sin" id="sNew" placeholder="e.g. work" spellcheck="false" autocomplete="off"></div>
    <div class="cap2">Profiles live in ~/.claude-profiles, where Claudius finds them too.</div>
    <div class="pacts"><button class="sval q" data-pcancel>Cancel</button><span class="gap"></span><button class="sval pri" data-add>Sign in</button></div>`;
  else if(p)pg.innerHTML=`<div class="pgh">${back}</div>`+profileDetail(p,ed);
  else{
    pg.innerHTML=`<div class="pgh">Profiles</div><div class="pfls">${A.profiles.map(profileRow).join('')}
</div>${ed?`<button class="sval padd" data-padd>${svg('plus')}Add profile</button>`:''}`;
  }
  rowCards(pg);
  if(PE?.kind==='rename'&&$('sRen')){const i=$('sRen');i.focus();i.select()}
  if(PAdd&&$('sNew')&&document.activeElement?.id!=='sNew')$('sNew').focus();
  placePM();const m=pg.querySelector('.pmm');if(m)m.scrollTop=top;
}
function profileDetail(p,ed){
  if(PD?.name!==p.name){PD={name:p.name,d:null};api(`defaults?profile=${encodeURIComponent(p.name)}`).then(d=>{if(PD?.name===p.name){PD.d=d;renderSettings()}}).catch(()=>{})}
  const d=PD.d,dis=!d||!!d.bad,ps=problems(p),ren=PE?.name===p.name&&PE.kind==='rename',rm=PE?.name===p.name&&PE.kind==='remove';
  const act=x=>x.k==='signin'?`<button class="sval ${x.pri?'pri':''}" data-login="${esc(p.name)}">${x.t}</button>`:`<button class="sval ${x.pri?'pri':''}" data-fix="${x.k}" ${x.id?`data-id="${esc(x.id)}"`:''} ${x.name?`data-name="${esc(x.name)}"`:''}>${esc(x.t)}</button>`;
  const lim=k=>{const v=p[k],r=p[WIN[k][1]];return `<div class="plim ${lvl(v??0)}"><div><b>${v??'–'}%</b><span>${k==='h5'?'5 hours':'7 days'}</span>${r?`<span class="pr" data-tip="${v>=100?'Clears':'Resets'} ${fullAt(r)}">${v>=100?'clears':'resets'} in ${until(r)}</span>`:''}</div><span class="bar ${lvl(v??0)}"><i style="width:${Math.min(100,v||0)}%"></i></span></div>`};
  const def=isDefault(p),fixed=def&&(p.global||A.prefs?.defaultProfile!==p.name);   // the global one is where they start unless you choose another
  const modes=MODES.filter(m=>m[0]!=='bypassPermissions'||A.prefs?.bypass||d?.mode==='bypassPermissions');
  return `<div class="pfd" data-p="${esc(p.name)}"><div class="pfh">${avatar(p.name,'big')}<div>${ren?`<input class="sval sin pren" id="sRen" value="${esc(p.name)}" spellcheck="false" autocomplete="off" data-tip="Enter saves, Escape cancels">`:`<b>${esc(p.name)}</b>`}${p.global?' <span class="pill" data-tip="The account ~/.claude is signed in to">global</span>':''}<small>${esc([cap(p.plan||''),p.email,p.org].filter(Boolean).join(' · ')||'—')}</small></div><button class="ib rf ${p.reading?'busy':''}" data-fix="read" data-tip="Read this profile's limits again. Nothing is sent to Claude.">${svg('refresh')}</button></div>`
    +ps.map(x=>`<div class="pb ${x.lv}"><div><b>${esc(x.t)}</b>${esc(x.d)}</div>${x.a.length?`<div class="pba">${x.a.map(act).join('')}</div>`:''}</div>`).join('')
    +`<div class="plims">${lim('h5')}${lim('d7')}</div><div class="pset">`
    +(A.profiles.length>1?`<div class="srow"><span>Start new sessions here</span><i class="stog ${def?'on':''} ${fixed?'fixed':''}" ${fixed?'data-tip="To start them elsewhere, turn this on in another profile"':`data-fix="${def?'undef':'mkdef'}" data-name="${esc(p.name)}"`}></i></div>`:'')
    +pmodel(d)
    +`<div class="srow peff"><span data-tip="${POWN}">Effort${d&&!d.effort?'<small>Claude Code picks</small>':''}</span><div class="eseg">${EFFORTS.filter(x=>x[0]).map(([v,n,t])=>`<button class="${d?.effort===v?'on':''}" data-peff="${d?.effort===v?'':v}" ${dis?'disabled':''} data-tip="${esc(t)}${d?.effort===v?'. Press again to let Claude Code choose.':''}">${n}</button>`).join('')}</div></div>
    <div class="srow"><span data-tip="${POWN}">Permissions</span><select class="sval" id="sMode" ${dis?'disabled':''}>${[['',"Claude Code's choice"],...modes].map(([k,n])=>`<option value="${esc(k)}" ${(d?.mode||'')===k?'selected':''}>${esc(n)}</option>`).join('')}</select></div></div>`
    +(rm?`<div class="pacts sconf"><span>Remove <b>${esc(p.name)}</b>? Its sign-in and settings are deleted. Sessions and their history stay.</span><button class="sval" data-pe="cancel">Cancel</button><button class="sval danger" data-pe="remove">Remove</button></div>`
      :`<div class="pacts">${ps.some(x=>x.a.some(a=>a.k==='signin'))?'':`<button class="sval q" data-login="${esc(p.name)}">Sign in again</button>`}${ed?`<button class="sval q" data-pe="rename">Rename</button><span class="gap"></span><button class="sval q red" data-pe="ask" ${p.global?'disabled data-tip="This is the account ~/.claude is signed in to. Switch to another with Claudius before removing it."':''}>Remove</button>`:'<span class="cap2">The account Claude Code is signed in to on this computer.</span>'}</div>`)+'</div>';
}
// The project folders: the default one is listed until you add your own, and stays beside it. With none
// left the service goes back to the default, which comes with its next state.
async function saveFolders(list){
  try{A.prefs=await api('settings',{folders:list});if(A.prefs.folders.length)A.folders=A.prefs.folders;renderSettings();return true}catch(err){oops(err.message);return false}}
async function addFolder(f){if(await saveFolders([...new Set([...(A.folders||[]),f])]))$('sFolders')?.focus()}

/* ---------- the agent's browser (design/round120.html): a live picture of its tab, in the side panel or in a small box
   above the message box while the panel is closed. You can take it over: what you do in the picture goes to the page. ---------- */
const brSeen=new Set();let brPast=null,brQ=[],brBusy=false,brPt=null;   // brSeen: sessions its panel has opened by itself in; brPast: an earlier step being looked at
const brShown=()=>V.side==='browser'&&!V.pv&&!V.isNew&&!!V.br;
const brSaved=(f,sid)=>`href="/api/browser/file?session=${encodeURIComponent(sid)}&path=${encodeURIComponent(f.path)}&token=${TOKEN}" download="${esc(f.name)}"`;
const savedRow=(l,sid)=>`<div class="brsv">${l.map(f=>`<a class="hbt sm" ${brSaved(f,sid)} data-tip="Save a copy" data-tip-d="The agent’s browser downloaded it.">${svg('download')}<span>${esc(f.name)}</span><small>${esc(f.size)}</small></a>`).join('')}</div>`;
const brSrc=(k,x='')=>`/api/browser/${k}?session=${encodeURIComponent(V.sel)}${x}&token=${TOKEN}`;
const BRW={getting:['Getting the browser','gr'],ask:['Waiting','am'],work:['Live','gr'],you:['Yours','ac'],rest:['','']};
function brSay(b){const p=V.run?.pending;
  return b.state==='getting'?`Getting the browser, once${b.pct?` · ${b.pct}%`:'…'}`:b.state==='you'?b.mineSaved||'You have the browser. The agent sees nothing until you hand it back.':p?.kind==='site'?'Wants to open '+p.input.host:p?.kind==='hand'?p.input.why:b.state==='work'||b.now&&busy()?b.now:b.now?'Finished':'Not used yet'}
const brPlace=b=>`${svg(/^https:/.test(b.url)?'lock':'globe')}<b>${esc((()=>{try{const u=new URL(b.url);return u.host+(u.pathname==='/'?'':u.pathname)}catch{return 'No page yet'}})())}</b>`;
const brImg=b=>b.state==='getting'||!b.open&&!b.steps.length?`<div class="brnone">${svg('globe')}</div>`:!b.open?`<img alt="" src="${brSrc('step','&n='+b.steps.at(-1).n)}">`:`<img alt="The agent’s browser, live" src="${brSrc('live')}">`;
// The agent's pointer: one element that glides from place to place, and a ring where it clicks (yours too, while you have the browser).
function brRing(el,x,y){const r=document.createElement('i');r.className='brtap';r.style.left=x+'%';r.style.top=y+'%';r.onanimationend=()=>r.remove();el.append(r)}
function brPoint(el,b){let c=el.querySelector('.brcur');const on=b.at&&b.open&&busy()&&b.state!=='you'&&b.state!=='getting';
  if(!on)c?.remove();
  else{const x=b.at[0]/b.size.width*100,y=b.at[1]/b.size.height*100;
    if(!c){c=document.createElement('i');c.className='brcur';c.innerHTML='<svg viewBox="0 0 24 24"><path d="M5 3v15.5l4.2-4 2.6 6 2.6-1.1-2.6-5.9H18Z"/></svg>';el.append(c)}
    c.style.left=x+'%';c.style.top=y+'%';if(el._taps!=null&&b.taps>el._taps)brRing(el,x,y)}
  el._taps=b.taps}
// The picture stays the same element while it streams: made anew, it would start again and flash.
function brPic(el,b,past){const h=past!=null?`<img alt="" src="${brSrc('step','&n='+past)}">`:brImg(b),k=V.sel+h;
  el.style.aspectRatio=b.size.width+'/'+b.size.height;el.style.setProperty('--ar',b.size.width/b.size.height);
  if(el._k!==k){el._k=k;el.innerHTML=h+'<span class="brlay"></span>'}
  const l=el.lastChild,was=l.querySelector('.brpast');
  if(past==null){was?.remove();return brPoint(l,b)}
  l.innerHTML=`<span class="brpast">An earlier step<button class="qbtn" data-brlive>Back to ${b.state==='work'?'live':'now'}</button></span>`}
// The small box stays a while after the agent's last step in the browser, since it thinks between two; a new turn starts without it.
let brStay=20000,brUntil=0,brT=null;
const brDrop=el=>{if(el._k){el._k='';el.innerHTML=''}};   // the stream ends with its picture
function renderBrowser(){
  if(!busy())brUntil=0;const left=brUntil-performance.now();
  const b=V.isNew?null:V.br,on=brShown(),mini=$('brMini'),small=!!b&&!on&&(b.state!=='rest'||left>0)&&!(b.state==='ask'&&!b.open&&!b.steps.length);   // before there is a page, the card says it all
  $('brw').hidden=!on;$('bBrowser').classList.toggle('on',on);
  clearTimeout(brT);if(small&&b.state==='rest')brT=setTimeout(renderBrowser,left>300?left-300:left+1);
  mini.hidden=!small;if(!small){if(mini._h){mini._h='';mini.innerHTML=''}}
  else{const [w,c]=BRW[b.state];
    mini.className='brmini '+(c||'off')+(b.state==='rest'&&left<=300?' bye':'');
    if(!mini._h){mini._h=1;mini.innerHTML='<span class="mb"><span class="lv"></span><span class="brurl"></span></span><span class="brfit"></span><span class="bract"></span>'}
    mini.querySelector('.lv').innerHTML=w?`<i></i>${w}`:'';mini.querySelector('.brurl').innerHTML=brPlace(b);brPic(mini.querySelector('.brfit'),b);mini.querySelector('.bract').textContent=brSay(b)}
  if(!on){brDrop($('brFit'));brPast=null;$('brKeys').hidden=true;$('brMenu').hidden=true;return}
  const you=b.state==='you';if(brPast!=null&&(you||!b.steps.some(s=>s.n===brPast)))brPast=null;
  $('brUrl').innerHTML=brPlace(b);$('brFull').dataset.i=V.full?'min':'max';$('brFull').dataset.tip=V.full?'Show conversation':'Full width';hydrate($('brFull').parentNode);
  const ctl=you?'<button class="qbtn pri" data-brgo="back">Hand back</button>':`<button class="hbt sm" data-brgo="take" data-tip="Take over" data-tip-d="Use the browser yourself. The agent waits." ${b.open&&b.state!=='getting'?'':'disabled'}>${svg('point')}<span>Take over</span></button><button class="hbt sm" data-brgo="stop" data-tip="Stop the agent" ${busy()?'':'disabled'}>Stop</button>`;
  if($('brCtl')._h!==ctl)$('brCtl').innerHTML=$('brCtl')._h=ctl;
  $('brStg').classList.toggle('you',you);$('brKeys').hidden=!you;brPic($('brFit'),b,brPast);
  $('brAct').className='bract '+(b.state==='ask'?'am':you?'ac':'');$('brAct').textContent=brSay(b);
  const st=b.steps.map(s=>`<button data-brstep="${s.n}" class="${(brPast??b.steps.at(-1).n)===s.n?'on':''}" data-tip="${esc(s.text)}" aria-label="${esc(s.text)}"><img alt="" src="${brSrc('step','&n='+s.n)}"></button>`).join('');
  $('brStrip').hidden=!b.steps.length;if($('brStrip')._h!==V.sel+st){$('brStrip')._h=V.sel+st;$('brStrip').innerHTML=st;if(brPast==null)$('brStrip').scrollLeft=1e6}
}
function brOpen(){V.side='browser';V.pv=null;V.full=false;brSeen.add(V.sel);renderPanel()}
const brKeep=()=>{brUntil=V.br?performance.now()+brStay-V.br.quiet:0};
function brNews(d){if(d.sessionId!==V.sel)return;const was=V.br;V.br=d.browser;brKeep();
  if(d.browser?.state==='you'&&was)d.browser.mineSaved=d.browser.saved.length&&d.browser.saved.at(-1).path!==was.saved.at(-1)?.path?`Downloaded ${d.browser.saved.at(-1).name}. It is in the ⋮ menu.`:was.mineSaved;
  if(d.browser&&d.browser.state==='work'&&!was&&!brSeen.has(V.sel)&&!PHONE&&!PANE&&A.prefs?.browser?.open!==false&&!V.pv&&!V.side)return brOpen();
  if(brShown()&&$('panel').hidden||!V.br&&V.side==='browser')renderPanel();else renderBrowser()}
$('brMini').onclick=brOpen;
$('bBrowser').onclick=()=>brShown()?$('brClose').click():V.br&&brOpen();
$('brClose').onclick=()=>{V.side=null;V.full=false;renderPanel()};
$('brFull').onclick=()=>{V.full=!V.full;renderPanel()};
$('brCtl').onclick=e=>{const k=e.target.closest('[data-brgo]')?.dataset.brgo;if(!k)return;hideTip();
  if(k==='stop')return api(`sessions/${V.sel}/stop`,{}).catch(err=>oops(err.message));
  brPast=null;api('browser/'+k,{session:V.sel,...(k==='take'&&PHONE?{fit:{width:$('brStg').clientWidth,height:$('brStg').clientHeight}}:{})}).then(()=>{if(k==='take')$('brKeys').focus()}).catch(err=>oops(err.message))};
$('brStrip').onclick=e=>{const b=e.target.closest('[data-brstep]');if(!b)return;const n=+b.dataset.brstep;brPast=n===V.br.steps.at(-1).n?null:n;renderBrowser()};
$('brMore').onclick=e=>{e.stopPropagation();const m=$('brMenu'),was=m.hidden;closePops();m.hidden=!was;if(!was)return;
  m.innerHTML=`${V.br?.state==='you'?`<button data-brm="go">${svg('globe')}Go to an address…</button><button data-brm="pback">${svg('chev-l')}Page back</button><button data-brm="reload">${svg('refresh')}Reload</button>${V.br.tabs.length>1?'<hr>'+V.br.tabs.map(t=>`<button data-brm="tab" data-n="${t.n}" class="${t.on?'on':''}">${svg(t.on?'check':'globe')}<span class="el">${esc(t.url.replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,'')||'Empty tab')}</span></button>`).join('')+`<button data-brm="shut">${svg('x')}Close this tab</button>`:''}<hr>`:''}${V.br?.saved.length?V.br.saved.map(f=>`<a data-brm="file" ${brSaved(f,V.sel)}>${svg('download')}<span class="el">${esc(f.name)}</span></a>`).join('')+'<hr>':''}<button data-brm="set">${svg('sliders')}Browser settings</button>${PHONE?'':`<button data-brm="clear">${svg('trash')}Clear browsing data…</button>`}`;
  const r=$('brMore').getBoundingClientRect();m.style.top=r.bottom+4+'px';m.style.left=Math.max(8,r.right-200)+'px'};
$('brMenu').onclick=e=>{const kb=e.target.closest('[data-brm]'),k=kb?.dataset.brm;if(!k)return;$('brMenu').hidden=true;if(k==='file')return;
  if(k==='tab'||k==='shut')return brSend(k==='tab'?{t:'tab',n:+kb.dataset.n}:{t:'shut'});
  if(k==='set')openSettings(STABS.indexOf('Computer use'));else if(k==='clear'){const s=selSession();askClear(s?.root||s?.cwd,s?.project)}
  else if(k==='go'){const u=prompt('Address');if(u)brSend({t:'go',u:u.trim()})}else brSend({t:k==='pback'?'back':k})};
document.addEventListener('click',e=>{if(!e.target.closest('#brMenu'))$('brMenu').hidden=true});
// What you do in the picture, sent in order; while one batch is on its way, moves in between count as the last one.
function brSend(ev){const l=brQ[brQ.length-1];if(ev.t==='move'&&l?.t==='move')brQ[brQ.length-1]=ev;else if(ev.t==='wheel'&&l?.t==='wheel'){l.dx+=ev.dx;l.dy+=ev.dy}else brQ.push(ev);
  if(!brBusy)brFlush()}
async function brFlush(){brBusy=true;try{while(brQ.length){const events=brQ.splice(0);await api('browser/input',{session:V.sel,events})}}catch(err){brQ=[];oops(err.message)}finally{brBusy=false}}
const brAt=e=>{const r=$('brFit').getBoundingClientRect(),z=V.br.size;return{x:Math.round((e.clientX-r.left)/r.width*z.width),y:Math.round((e.clientY-r.top)/r.height*z.height)}};
const brMark=p=>brRing($('brFit').lastChild,p.x/V.br.size.width*100,p.y/V.br.size.height*100);
const brYou=()=>brShown()&&V.br.state==='you';
$('brFit').addEventListener('click',e=>{if(e.target.closest('[data-brlive]')){brPast=null;renderBrowser()}});
let brTouch=null;   // a finger: it taps, or it scrolls
$('brFit').addEventListener('pointerdown',e=>{if(!brYou())return;e.preventDefault();$('brKeys').focus();$('brFit').setPointerCapture(e.pointerId);const p=brAt(e),now=performance.now();
  if(e.pointerType==='touch'){brTouch={...p,x0:p.x,y0:p.y,moved:false};return}
  brPt={...p,c:brPt&&now-brPt.t<400&&Math.hypot(p.x-brPt.x,p.y-brPt.y)<8?brPt.c%3+1:1,t:now};brSend({t:'down',...p,b:e.button,c:brPt.c});brMark(p)});
$('brFit').addEventListener('pointerup',e=>{if(e.pointerType==='touch'){const t=brTouch;brTouch=null;if(t&&!t.moved&&brYou()){brSend({t:'down',x:t.x0,y:t.y0,b:0,c:1});brSend({t:'up',x:t.x0,y:t.y0,b:0,c:1});brMark({x:t.x0,y:t.y0})}return}
  if(brYou())brSend({t:'up',...brAt(e),b:e.button,c:brPt?.c||1})});
$('brFit').addEventListener('pointercancel',()=>{brTouch=null});
$('brFit').addEventListener('pointermove',e=>{if(e.pointerType==='touch'){const t=brTouch,p=t&&brYou()&&brAt(e);if(!p)return;if(!t.moved&&Math.hypot(p.x-t.x0,p.y-t.y0)<8)return;t.moved=true;brSend({t:'wheel',x:t.x0,y:t.y0,dx:t.x-p.x,dy:t.y-p.y});t.x=p.x;t.y=p.y;return}
  if(brYou())brSend({t:'move',...brAt(e)})});
$('brFit').addEventListener('contextmenu',e=>{if(brYou())e.preventDefault()});
$('brFit').addEventListener('wheel',e=>{if(!brYou())return;e.preventDefault();brSend({t:'wheel',...brAt(e),dx:e.deltaX,dy:e.deltaY})},{passive:false});
// Letters arrive as text, so a phone's keyboard, a dead key or a paste work too; the other keys go by name.
$('brKeys').addEventListener('input',e=>{if(e.isComposing)return;const s=$('brKeys').value;$('brKeys').value='';if(s)brSend({t:'text',s})});
$('brKeys').addEventListener('compositionend',()=>{const s=$('brKeys').value;$('brKeys').value='';if(s)brSend({t:'text',s})});
$('brKeys').addEventListener('keydown',e=>{e.stopPropagation();if(e.isComposing||e.key==='Unidentified'||e.key==='Dead'||e.key==='Process')return;const mod=e.ctrlKey||e.metaKey;
  if(mod&&/^v$/i.test(e.key)||!mod&&!e.altKey&&e.key.length===1||/^(Control|Shift|Alt|Meta|AltGraph|CapsLock)$/.test(e.key)||e.getModifierState('AltGraph'))return;
  e.preventDefault();brSend({t:'key',k:[mod&&'Control',e.altKey&&'Alt',e.shiftKey&&'Shift',e.key===' '?'Space':e.key].filter(Boolean).join('+')})});
/* Settings, Computer use */
let BRD=null;   // the projects with browsing data, while Settings is open
const brLoad=()=>api('browser/data').then(d=>{BRD=d.projects;const i=$('sSite'),v=i?.value,on=i&&document.activeElement===i;renderSettings();if(v||on){const n=$('sSite');if(n){n.value=v;if(on)n.focus()}}}).catch(()=>{});   // what you were typing stays
const mb=n=>n<1e6?Math.max(1,Math.round(n/1e3))+' KB':n<1e9?Math.round(n/1e6)+' MB':(n/1e9).toFixed(1)+' GB';
// The browser itself: Workwood fetches it by itself, so this only says how that goes, or lets you try again.
function chromiumRow(){const c=A.chromium||{};return `<div class="srow"><span>Chromium<small>${c.state==='failed'?esc(c.error):'The browser agents use, apart from your own. Workwood keeps it here, about 290 MB.'}</small></span>${
  c.state==='present'?'<span class="sstate">Ready</span>':c.state==='getting'?`<span class="sstate">Downloading${c.pct?` · ${c.pct}%`:'…'}</span>`:`<button class="sval" data-set="brget">${c.state==='failed'?'Try again':'Download'}</button>`}</div>`}
function browserPage(){
  const w=A.prefs?.browser||{free:false,open:true,sites:{}},name=p=>p==='*'?'In every project':'In '+(A.projects.find(x=>x.cwd===p)?.name||baseName(p));
  if(!BRD){BRD=[];brLoad()}
  return `<div class="pgh">Computer use</div><div class="lgrp">Browser</div>${chromiumRow()}
    <div class="srow"><span>Open any site without asking<small>Otherwise the agent asks you the first time it goes to a site. Only for work you fully trust.</small></span><i class="stog ${w.free?'on':''}" data-set="brfree"></i></div>
    <div class="srow"><span>Open the panel when the agent starts browsing<small>Closed, it stays closed for that session.</small></span><i class="stog ${w.open?'on':''}" data-set="bropen"></i></div>
    <div class="lgrp">Allowed sites</div><div class="srow"><span>localhost<small>Pages on this computer.</small></span><span class="sstate">Always</span></div>${Object.entries(w.sites).flatMap(([p,l])=>l.map(r=>`<div class="srow"><span>${esc(r)}<small>${esc(name(p))}</small></span><button class="ib" data-brdel="${esc(r)}" data-brp="${esc(p)}" data-tip="Take it off the list" data-tip-d="The agent asks again." aria-label="Take ${esc(r)} off the list">${svg('x')}</button></div>`)).join('')}
    <div class="srow"><input class="sval sin" id="sSite" spellcheck="false" autocomplete="off" aria-label="Add an allowed site" placeholder="Add a site, like example.com"><button class="sval" id="sSadd">Add</button></div>
    ${BRD.length?`<div class="lgrp">Browsing data</div>${BRD.map(d=>`<div class="srow"><span>${esc(d.name)}<small>${mb(d.size)}</small></span><button class="sval" data-brclr="${esc(d.project)}">Clear</button></div>`).join('')}${BRD.length>1?'<div class="srow"><span>Every project</span><button class="sval" data-brclr="">Clear all</button></div>':''}`:''}`}
const brSet=x=>api('settings',{browser:x}).then(p=>{A.prefs=p;renderSettings()}).catch(err=>oops(err.message));
function browserClick(e){
  const s=e.target.closest('[data-set]')?.dataset.set,w=A.prefs?.browser,d=e.target.closest('[data-brdel]'),c=e.target.closest('[data-brclr]');
  if(s==='brget')api('browser/get',{}).then(c=>{A.chromium=c;renderSettings()}).catch(err=>oops(err.message));else if(s==='brfree')brSet({free:!w.free});else if(s==='bropen')brSet({open:!w.open});else if(d){hideTip();brSet({remove:d.dataset.brdel,project:d.dataset.brp})}
  else if(e.target.closest('#sSadd')){const v=$('sSite').value.trim();if(v)brSet({add:v})}
  else if(c)askClear(c.dataset.brclr||null,c.dataset.brclr&&baseName(c.dataset.brclr));else return false;
  return true}
function askClear(project,name){
  $('ask').innerHTML=`<h3>${project?`Clear browsing data for ${esc(name||baseName(project))}?`:'Clear every project’s browsing data?'}</h3><p>Cookies, sign-ins, site storage and cache all go, and open pages reload. Your own browser is not touched.</p><div class="qrow"><button class="qbtn" data-no>Cancel</button><button class="qbtn pri" data-brclear="${esc(project||'')}">Clear</button></div>`;
  $('dim').hidden=false;$('ask').querySelector('[data-no]').focus()}
function openSettings(tab=0,prof){if(PANE)return UP.settings(tab,prof);closePops();sfClear();stab=tab;PSel=prof||null;PAdd=PM=false;PE=null;about=null;VS=null;BRD=null;$('sdim').hidden=false;renderSettings()}
function closeSettings(){dropLogin(true);$('sdim').hidden=true}
// Links in a terminal open in your browser. xterm's own way opens an empty window and then sends it to the link,
// so the window was handed about:blank to open, and Windows could not.
function openLink(e,uri){if(/^https?:\/\//i.test(uri))window.open(uri,'_blank','noopener')}
const TLINKS={activate:openLink};
// The sign-in page's link in what the sign-in printed: a terminal link (OSC 8) first, else plain text; one that
// looks like a sign-in is preferred.
function linkIn(s){
  const all=[...s.matchAll(/\x1b\]8;[^;\x07\x1b]*;(https:\/\/[^\x07\x1b]+)(?:\x07|\x1b\\)/g)].map(m=>m[1]);
  if(!all.length)all.push(...(s.replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g,'').replace(/\x1b\[[0-9;?]*[ -\/]*[@-~]/g,'').match(/https:\/\/[^\s"'<>\x1b]+/g)||[]));
  return all.filter(u=>/oauth|authorize|login/i.test(u)).pop()||all.pop()||null}
function copyText(t){return navigator.clipboard?.writeText(t).catch(()=>fallback())??fallback();
  function fallback(){const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();const ok=document.execCommand('copy');a.remove();if(!ok)throw new Error('copy')}}
async function startLogin(name,add){
  $('spage').innerHTML=`<div class="lgbar"><div class="lgt"><b>${add?'Add':'Sign in to'} ${esc(name)}</b><span id="lgNote">Follow the steps below. A browser page may open.</span></div><button class="sval pri" id="lgOpen" hidden>Open sign-in page</button><button class="sval" id="lgCopy" hidden>Copy link</button><button class="sval" id="lgBack">Back</button></div><div class="lgx" id="lgx"></div>`;
  const term=new Terminal({fontFamily:'"Cascadia Code","JetBrains Mono",ui-monospace,Menlo,Consolas,monospace',fontSize:13,cursorBlink:true,theme:termTheme(),linkHandler:TLINKS});
  const fit=new FitAddon.FitAddon();term.loadAddon(fit);term.open($('lgx'));try{fit.fit()}catch{}
  const me=L={name,term};const say=t=>{if(L===me)$('lgNote').textContent=t};
  try{if(add){me.name=name=PSel=(await api('profiles',{name,cols:term.cols,rows:term.rows})).name;$('spage').querySelector('.lgbar b').textContent='Add '+name}
    else await api(`profiles/${name}/login`,{cols:term.cols,rows:term.rows})}catch(e){return say(e.message)}
  if(L!==me)return;
  const es=me.es=new EventSource(`/api/profiles/${name}/login?token=${TOKEN}`);
  let seen='';
  es.addEventListener('data',e=>{const d=JSON.parse(e.data);term.write(d);seen=(seen+d).slice(-65536);const u=linkIn(seen);
    if(u&&u!==me.url&&L===me){me.url=u;$('lgOpen').hidden=$('lgCopy').hidden=false}});
  es.addEventListener('exit',e=>{es.close();say(JSON.parse(e.data).code===0?(add?`${name} is added. You can go back.`:'Signed in. You can go back.'):add?'The sign-in did not finish, so nothing was added.':'The sign-in did not finish. The old one is kept.')});
  let q=Promise.resolve();
  term.onData(d=>{q=q.then(()=>api(`profiles/${name}/login/input`,{data:d}).catch(()=>{}))});
  term.onResize(({cols,rows})=>api(`profiles/${name}/login/resize`,{cols,rows}).catch(()=>{}));
  term.attachCustomKeyEventHandler(e=>{if(e.type==='keydown'&&e.ctrlKey&&e.shiftKey&&e.code==='KeyC'){navigator.clipboard?.writeText(term.getSelection());return false}return true});
  me.ro=new ResizeObserver(()=>{try{fit.fit()}catch{}});me.ro.observe($('lgx'));term.focus();
}
$('dClose').onclick=closeSettings;
$('sdim').addEventListener('pointerdown',e=>{if(e.target===$('sdim'))closeSettings()});
$('stabs').onclick=e=>{const b=e.target.closest('[data-st]');if(!b)return;dropLogin(true);sfClear();PE=PSel=null;PAdd=PM=false;stab=+b.dataset.st;renderSettings()};
$('spage').onclick=async e=>{
  if(browserClick(e))return;
  if(sfWords().length){
    const g=e.target.closest('[data-sgo]');
    if(g){hideTip();return sfOpen(+g.dataset.sgo,g.dataset.name)}
    if(e.target.closest('[data-psel],[data-padd]')){sfClear();stab=1}   // it opens in Profiles
  }else if(stab===9&&reportClick(e.target))return;
  const s=e.target.closest('[data-set]'),l=e.target.closest('[data-login]');
  const rp=e.target.closest('[data-rplace]'),rs=e.target.closest('[data-rspd]');
  try{
    if(rp){A.prefs=await api('settings',{readPlace:rp.dataset.rplace});renderSettings();raShow();return}
    if(rs){A.prefs=await api('settings',{readSpeed:+rs.dataset.rspd});RA.el.playbackRate=raSpeed();renderSettings();raUpdate();return}
    if(s?.dataset.set==='readauto'){A.prefs=await api('settings',{readAuto:!A.prefs?.readAuto});renderSettings();return}
    if(s?.dataset.set==='hearvoice'){raSample();return}
  }catch(err){oops(err.message);return}
  if(e.target.closest('#lgBack')){dropLogin(true);renderSettings();return}
  if(e.target.closest('[data-knock]')){if(lookKnock())renderSettings();return}
  if(e.target.closest('[data-redraw]'))return lookRedraw();
  const ga=e.target.closest('[data-gamesat]');if(ga){gamesSet(ga.dataset.gamesat);renderSettings();return}
  const lk=e.target.closest('[data-look],[data-th]');
  if(lk){if(lk.dataset.th)setTheme(lk.dataset.th);else setLook(lk.dataset.look);renderSettings();return}
  const dk=e.target.closest('[data-dk]');if(dk){try{A.prefs=await api('settings',{deskKinds:{[dk.dataset.dk]:!deskOn(dk.dataset.dk)}});renderSettings()}catch(err){oops(err.message)}return}
  if(e.target.closest('[data-dktest]')){DESK.notify({kind:'test',title:'Workwood',body:'Notifications on this PC are working. A click brings Workwood to the front.',tag:'test'});return}
  const pcs=e.target.closest('[data-pch],[data-pcm]');if(pcs){try{A.prefs=await api('settings',pcs.dataset.pch?{pcHold:pcs.dataset.pch}:{awayMin:+pcs.dataset.pcm});renderSettings()}catch(err){oops(err.message)}return}
  if(s?.dataset.set?.startsWith('look')){lookSet(s.dataset.set.slice(4),!s.classList.contains('on'));renderSettings();return}
  if(s?.dataset.set==='wallclock'||s?.dataset.set==='wallchime'||s?.dataset.set==='wallsound'){const k='ww.'+s.dataset.set,off=s.classList.contains('on');localStorage.setItem(k,s.dataset.set==='wallclock'?(off?'never':'quiet'):off?'off':'on');wallLook();renderSettings();return}
  if(e.target.closest('#lgOpen')&&L?.url){openLink(e,L.url);return}
  if(e.target.closest('#lgCopy')&&L?.url){const b=$('lgCopy');try{await copyText(L.url);b.textContent='Copied'}catch{b.textContent='Select it in the terminal'}setTimeout(()=>{if(b.isConnected)b.textContent='Copy link'},1500);return}
  if(l){PE=null;startLogin(l.dataset.login);return}
  const ps=e.target.closest('[data-psel]');if(ps){PSel=ps.dataset.psel;PAdd=PM=false;PE=null;PD=null;renderSettings();return}
  if(e.target.closest('[data-pback]')){PSel=null;PAdd=PM=false;PE=null;renderSettings();return}
  if(e.target.closest('[data-pmenu]')){PM=!PM;renderSettings();return}
  if(e.target.closest('[data-padd]')){PAdd=true;PE=null;renderSettings();return}
  if(e.target.closest('[data-pcancel]')){PAdd=false;renderSettings();return}
  const pm=e.target.closest('[data-pfam],[data-pver],[data-pcc],[data-peff]');
  if(pm&&PD){PM=false;const name=PD.name,patch='peff' in pm.dataset?{effort:pm.dataset.peff||null}:{model:pm.dataset.pfam||pm.dataset.pver||null};
    try{PD={name,d:await api(`profiles/${encodeURIComponent(name)}/defaults`,patch)};renderSettings();if(V.isNew&&V.profile===name)loadDefaults();else if(curProfile()===name&&V.def.from!=='project')V.def={...V.def,...defOf(PD.d),mode:V.def.mode}}catch(err){oops(err.message)}
    renderComposer();return}
  const fx=e.target.closest('[data-fix]');
  if(fx){const k=fx.dataset.fix,name=fx.closest('[data-p]')?.dataset.p;
    try{if(k==='read'){api('limits/refresh',{profile:name}).catch(err=>oops(err.message));const p=profile(name);if(p){p.reading=true;renderSettings()}}
      if(k==='dismiss')await api(`profiles/${name}/dismiss`,{});
      if(k==='mkdef'||k==='undef'){A.prefs=await api('settings',{defaultProfile:k==='mkdef'?fx.dataset.name:null});renderSettings()}
      if(k==='open'&&fx.dataset.id){closeSettings();openSession(fx.dataset.id)}}catch(err){oops(err.message)}
    return}
  const pe=e.target.closest('[data-pe]');
  if(pe){const name=pe.closest('[data-p]').dataset.p,k=pe.dataset.pe;
    if(k==='rename'||k==='ask'){PE={name,kind:k==='ask'?'remove':'rename'};renderSettings();return}
    if(k==='cancel'){PE=null;renderSettings();return}
    if(k==='remove'){try{await api(`profiles/${name}/remove`,{});PE=null;PSel=null;renderSettings()}catch(err){oops(err.message)}return}}
  if(e.target.closest('[data-add]')){const n=$('sNew').value.trim();if(!n){$('sNew').focus();return}PE=null;PAdd=false;PSel=n;startLogin(n,true);return}
  if(e.target.closest('#sBrowse')){const f=await window.workwood.pickFolder();if(!f)return;
    addFolder(f);return}
  if(e.target.closest('#sFadd')){const f=$('sFolders').value.trim();if(f)addFolder(f);else $('sFolders').focus();return}
  {const fd=e.target.closest('[data-fdel]');if(fd){saveFolders(A.folders.filter(f=>f!==fd.dataset.fdel));return}}
  {const aw=e.target.closest('[data-awaynow]');if(aw){const away=!A.pc?.away;try{pcTake(await api('presence',{away}));if(!away){PCR.input=performance.now();pcReport()}renderSettings()}catch(err){oops(err.message)}return}}
  if(s?.dataset.set==='getread'){try{VS=await api('voice/read',{});renderSettings()}catch(err){oops(err.message)}return}
  if(s?.dataset.set==='getspeech'){try{VS=await api('voice/better',{});renderSettings()}catch(err){oops(err.message)}return}
  if(s?.dataset.set==='speech'){try{A.prefs=await api('settings',{speech:A.prefs?.speech==='turbo'?'small':'turbo'});VS=null;renderSettings()}catch(err){oops(err.message)}return}
  {const ev=e.target.closest('[data-env]');if(ev)return envGo(ev.dataset.env)}
  if(s?.dataset.set==='login'){await setLogin(!loginOn);renderSettings()}
  if(s?.dataset.set==='phone'){try{PH=await api('phone/on',{on:!PH?.on});renderSettings()}catch(err){oops(err.message)}return}
  {const pr=e.target.closest('[data-phrep]');if(pr){try{phRep=phRep?.id===pr.dataset.phrep?null:{...await api('phone/repair',{id:pr.dataset.phrep}),at:Date.now()};renderSettings()}catch(err){oops(err.message)}return}}
  {const pr=e.target.closest('[data-phrev]');if(pr){try{PH=await api('phone/revoke',{id:pr.dataset.phrev});renderSettings()}catch(err){oops(err.message)}return}}
  {const un=e.target.closest('[data-upd]');if(un){upMove(un.closest('[data-upk]').dataset.upk,+un.dataset.upd);return}}
  const um=e.target.closest('[data-upmay]');if(um){const k=um.dataset.upmay,was=A.prefs?.next?.out||[],out=!k?[]:was.includes(k)?was.filter(x=>x!==k):[...was,k];
    try{A.prefs=await api('settings',{next:{out}});renderSettings()}catch(err){oops(err.message)}return}
  if(s?.dataset.set==='upspread'){try{A.prefs=await api('settings',{next:{spread:!A.prefs?.next?.spread}});renderSettings();renderComposer()}catch(err){oops(err.message)}return}
  if(s?.dataset.set==='upreset'){try{A.prefs=await api('settings',{next:{reset:!A.prefs?.next?.reset}});renderSettings()}catch(err){oops(err.message)}return}
  if(s?.dataset.set==='limits')return flipLimits();
  if(s?.dataset.set==='auto'){try{A.prefs=await api('settings',{autoContinue:!A.prefs?.autoContinue});renderSettings()}catch(err){oops(err.message)}}
  if(s?.dataset.set==='bypass'){try{A.prefs=await api('settings',{bypass:!A.prefs?.bypass});renderSettings();renderComposer()}catch(err){oops(err.message)}}
  if(s?.dataset.set==='updcheck'){U.err='';U.later=null;localStorage.removeItem('ww.updLater');api('update/check',{}).catch(err=>oops(err.message));setTimeout(renderSettings,50)}
  if(s?.dataset.set==='updgo'){U.later=null;localStorage.removeItem('ww.updLater');closeSettings();doUpdate()}
  if(s?.dataset.set==='updrestart')window.workwood.restart().catch(()=>{});
  if(s?.dataset.set==='cccheck'){CC.err='';api('claude-code/check',{}).catch(err=>oops(err.message));setTimeout(renderSettings,50)}
  if(s?.dataset.set==='ccgo')ccUpdate();
};
$('spage').addEventListener('keydown',async e=>{
  if(e.target.id==='sSite'&&e.key==='Enter'){e.preventDefault();$('sSadd').click();return}
  {const un=e.target.closest('.nstep input');if(un){const k=un.closest('.nstep').dataset.upk,d={ArrowUp:1,ArrowDown:-1}[e.key];if(d){e.preventDefault();upMove(k,d*UPN[k][2])}else if(e.key==='Enter')upPut(k,parseFloat(un.value));return}}
  if(e.target.id==='sNew'&&e.key==='Enter'){e.preventDefault();$('spage').querySelector('[data-add]').click();return}
  if(e.target.id==='sFolders'&&e.key==='Enter'){e.preventDefault();$('sFadd').click();return}
  if(e.target.id!=='sRen')return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();PE=null;renderSettings();return}
  if(e.key!=='Enter')return;
  e.preventDefault();const from=PE.name,to=e.target.value.trim();
  if(!to||to===from){PE=null;renderSettings();return}
  try{await api(`profiles/${from}/rename`,{to});PE=null;if(PSel===from)PSel=to;renderSettings()}catch(err){oops(err.message)}
});
$('spage').onchange=async e=>{
  {const un=e.target.closest('.nstep');if(un){upPut(un.dataset.upk,parseFloat(e.target.value));return}}
  try{const pk={sMode:'mode'}[e.target.id];
    if(pk&&PD){const name=PD.name;PD={name,d:await api(`profiles/${name}/defaults`,{[pk]:e.target.value})};e.target.blur();renderSettings();if(V.isNew&&V.profile===name)loadDefaults()}
    if(e.target.id==='sDays')A.prefs=await api('settings',{doneDays:+e.target.value});
    if(e.target.id==='sLang')A.prefs=await api('settings',{language:e.target.value});
    if(e.target.id==='sVoice'){A.prefs=await api('settings',{readVoice:e.target.value});raSample()}
    if(e.target.id==='sCache'){A.prefs=await api('settings',{cacheMinutes:+e.target.value});renderList();renderStrip()}
    if(e.target.id==='sHModel'||e.target.id==='sHEffort'||e.target.id==='sHOffer')A.prefs=await api('settings',{handoff:{[{sHModel:'model',sHEffort:'effort',sHOffer:'offer'}[e.target.id]]:e.target.id==='sHOffer'?+e.target.value:e.target.value}});
  }catch(err){oops(err.message);renderSettings()}
  e.target.blur();
};

/* ---------- Windows window only: where sessions run, Windows or WSL. Chosen in Settings, General; a session that waits
   for you on the other side is news on Home. The window says every few seconds how things stand there. ---------- */
const ENV={list:window.workwood?.env?.list||[],cur:window.workwood?.env?.current,st:{}};
const envWaits=()=>ENV.list.filter(x=>x.id!==ENV.cur&&ENV.st[x.id]?.wait).map(x=>({...x,n:ENV.st[x.id].wait}));
const envSay=()=>ENV.list.filter(x=>x.id!==ENV.cur).map(x=>{const s=ENV.st[x.id];return s?.wait?`${x.label}: ${s.wait} waiting for you.`:s?.work?`${x.label}: ${s.work} working.`:''}).filter(Boolean).join(' ')||'What runs on the other side goes on when you switch.';
const envGo=id=>{if(id!==ENV.cur)window.workwood.setEnv(id)};
if(ENV.list.length>1)window.workwood.onEnvStatus?.(now=>{if(JSON.stringify(now||{})===JSON.stringify(ENV.st))return;ENV.st=now||{};renderHome();const e=$('spage').querySelector('[data-envsay]');if(e)e.textContent=envSay()});

/* ---------- sidebar width: full, or a strip of project tiles when room is short or you ask for it ---------- */
const RZ={side:{min:240,max:420,strip:180,def:296,snug:280},panel:{min:340,conv:480}};
let sideW=+localStorage.getItem('ww.sideW')||0,pwKind='pv',pwCanFull=false,pwLive=0;   // sideW 0: the default; pwKind: pv (a preview) or side; pwLive: the share being dragged
const pwKey=k=>'ww.panelW.'+k;
const pwSaved=k=>{const f=+localStorage.getItem(pwKey(k));return f>0&&f<1?f:0};
// The panel's width in px for the room right of the sidebar: what you set, else today's 46% (54% in a window up to 1100 px)
const pwPx=(rest,f=pwSaved(pwKind))=>f?Math.min(f*rest,Math.max(RZ.panel.min,rest-RZ.panel.conv)):rest*(innerWidth<=1100?.54:.46);
function applyPw(f=pwLive||pwSaved(pwKind)){   // a redraw mid-drag keeps the width under your hand
  const s=$('split').style;
  if(f)s.setProperty('--pw',`min(${(f*100).toFixed(2)}%, max(${RZ.panel.min}px, calc(100% - ${RZ.panel.conv}px)))`);else s.removeProperty('--pw')}
if(sideW)sideW=Math.max(RZ.side.min,sideW);   // one saved when the sidebar could be narrower
new ResizeObserver(()=>document.documentElement.style.setProperty('--cph',$('input').closest('.composer').offsetHeight+'px')).observe($('input').closest('.composer'));   // what stands above the message box: a notice, the phone's preview
function applySw(){const a=document.querySelector('.app');if(sideW)document.documentElement.style.setProperty('--sw',sideW+'px');else document.documentElement.style.removeProperty('--sw');a.classList.toggle('snug',!!sideW&&sideW<RZ.side.snug)}
let sidePref=localStorage.getItem('ww.side')||'auto';
const autoCompact=()=>{if(innerWidth<1000)return true;
  if($('panel').hidden||$('split').classList.contains('full'))return false;
  const rest=innerWidth-(sideW||RZ.side.def);
  return rest-pwPx(rest)<RZ.panel.conv};     // a side panel must leave the conversation room to read
function fitSide(){const c=!PHONE&&(sidePref==='compact'||(sidePref==='auto'&&autoCompact()));if(c===V.compact)return;
  V.compact=c;document.querySelector('.app').classList.toggle('compact',c);hideTip();
  $('bSide').innerHTML=svg(c?'panel-open':'panel');$('bSide').dataset.tip=c?'Show the full sidebar':'Compact sidebar';$('newBtn').dataset.tip=c?'Home':'';$('wallBtn').dataset.tip=c?'Wall':'';$('newSess').dataset.tip=c?'New session':'';$('newSess').dataset.tipK=c?'Ctrl N':'';$('bFind').dataset.tip=c?'Search':'';$('bFind').dataset.tipK=c?'Ctrl K':'';flyOff();renderList();drawNotices()}
function setSide(p){sidePref=p;localStorage.setItem('ww.side',p);fitSide()}
const toggleSide=()=>{const a=autoCompact();setSide(V.compact?(a?'full':'auto'):(a?'auto':'compact'))};
$('bSide').onclick=toggleSide;
addEventListener('resize',fitSide);

/* ---------- widths you set by dragging an edge (design/round85.html) ----------
   The sidebar: 240–420 px (under 280 the foot leaves out the word Here); narrower than 180 it becomes the strip. The panel: a share of the room right of the sidebar,
   one for previews and one for the outline, Changes, compare and tasks; never under 340 px nor leaving the conversation
   under 480; pulled over the conversation, a preview or compare goes full width. Double-click an edge for its default. */
function dragEdge(el,move,done){
  el.addEventListener('pointerdown',e=>{if(e.button!==0||PHONE)return;e.preventDefault();el.setPointerCapture(e.pointerId);el.classList.add('on');document.body.classList.add('page-rsz');hideTip();
    const mv=ev=>move(ev.clientX),up=()=>{el.classList.remove('on');document.body.classList.remove('page-rsz');rzTag();
      el.removeEventListener('pointermove',mv);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);done()};
    el.addEventListener('pointermove',mv);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)})}
function rzTag(x,text,snap,left){const t=$('rzTag');t.hidden=x==null;if(t.hidden)return;t.textContent=text;t.style.left=x+'px';t.classList.toggle('snap',!!snap);t.classList.toggle('l',!!left)}
dragEdge($('rszS'),x=>{const r=document.querySelector('.side').getBoundingClientRect(),w=x+4-r.left;   // the handle's middle is 4 px inside the edge
  if(w<RZ.side.strip){if(!V.compact)setSide('compact');rzTag(r.left+60,'Strip',1);return}
  sideW=Math.round(Math.max(RZ.side.min,Math.min(RZ.side.max,w)));applySw();
  if(V.compact)setSide(autoCompact()?'full':'auto');
  rzTag(r.left+sideW+10,sideW+' px')},
  ()=>{if(sideW)localStorage.setItem('ww.sideW',sideW);
    if(!V.compact&&sidePref==='auto'&&autoCompact())setSide('full');   // you made it this wide: room short or not, keep it
    else fitSide()});
$('rszS').ondblclick=()=>{sideW=0;localStorage.removeItem('ww.sideW');applySw();if(V.compact)toggleSide();else fitSide()};
dragEdge($('rszP'),x=>{const r=$('split').getBoundingClientRect(),rest=r.width,pan=r.right-x;
  if(pwCanFull&&rest-pan<RZ.panel.conv-80){pwLive=0;if(!V.full){V.full=true;renderPanel()}rzTag(r.left+12,'Full width',1);return}
  if(V.full){V.full=false;renderPanel()}
  const px=Math.max(RZ.panel.min,Math.min(Math.max(RZ.panel.min,rest-RZ.panel.conv),pan));
  pwLive=px/rest;applyPw(pwLive);rzTag(r.right-px-10,`${Math.round(px)} px · ${Math.round(pwLive*100)}%`,0,1)},
  ()=>{if(pwLive)localStorage.setItem(pwKey(pwKind),pwLive.toFixed(4));pwLive=0;applyPw();fitSide()});
$('rszP').ondblclick=()=>{localStorage.removeItem(pwKey(pwKind));V.full=false;renderPanel()};
applySw();
/* ---------- hover notes: one box for every element with something to say, always inside the window ----------
   data-tip      what it is, on one line where it fits
   data-tip-d    a dim line under it, for what the name alone does not say
   data-tip-k    its keys, shown as keys ("Ctrl K")
   data-tip-path a file's path, its folder dimmed
   data-tip-full the element's own text, only while it is cut off */
const TIPSEL='[data-tip],[data-tip-path],[data-tip-full],[data-fpath],[data-epath].ok';
let tipFor=null,tipTimer,tipShown=false,tipWarm=0;
function hideTip(){clearTimeout(tipTimer);if(tipShown)tipWarm=performance.now()+500;tipShown=false;tipFor=null;const t=$('tip');t.hidden=true;t.classList.remove('on')}
function tipHtml(el){
  const d=el.dataset;
  if(d.fpath!=null){const f=FP.get(V.sel+'|'+d.fpath),p=x=>{const i=x.lastIndexOf('/')+1;return `<span class="dir">${esc(x.slice(0,i)).replace(/\//g,'/<wbr>')}</span>${esc(x.slice(i))}`};
    if(f===undefined)return null;
    if(!f)return['path',`<span class="tipn"><span><b class="nf">Not found</b> · ${p(d.fpath)}</span></span>`];
    return['path',`${f.kind==='image'?`<span class="tthm"><img src="${esc(fileUrl(f))}" alt=""></span>`:''}<span class="tipn"><span class="tipp">${p(f.path)}</span><span class="tiph">Click to preview</span></span>`]}
  if(d.epath!=null){const f=EP.get(V.sel+'|'+d.epath)?.v;if(!f)return null;const i=f.path.lastIndexOf('/')+1,ln=d.epath.match(/:(\d+)(?::\d+)?$/);
    return['path',`<span class="tipn"><span class="tipp"><span class="dir">${esc(f.path.slice(0,i)).replace(/\//g,'/<wbr>')}</span>${esc(f.path.slice(i))}</span><span class="tiph">Click to open ${f.dir?'the folder ':ln?'at line '+ln[1]+' ':''}in VS Code</span></span>`]}
  if(d.tipPath){const i=d.tipPath.lastIndexOf('/')+1;return['path',`<span class="dir">${esc(d.tipPath.slice(0,i))}</span>${esc(d.tipPath.slice(i))}`]}
  if(d.tipFull!=null)return el.scrollWidth>el.clientWidth+1&&el.textContent.trim()?['',esc(el.textContent)]:null;
  if(!d.tip)return null;
  const k=d.tipK?`<span class="tipk">${d.tipK.split(' ').map(x=>`<kbd>${esc(x)}</kbd>`).join('')}</span>`:'';
  return[d.tipD?'note':'',`<span class="tipn">${esc(d.tip)}${k}</span>${d.tipD?`<span class="tipd">${esc(d.tipD)}</span>`:''}`];
}
function showTip(el){
  const t=$('tip'),c=el.isConnected&&tipHtml(el);if(!c){hideTip();return}
  t.className='tip2 '+c[0];t.innerHTML=c[1];t.hidden=false;tipShown=true;
  const r=el.getBoundingClientRect(),w=t.offsetWidth,h=t.offsetHeight,pad=8;
  if(el.closest('.app.compact .side')){t.style.left=(r.right+8)+'px';t.style.top=Math.max(pad,Math.min(r.top+(r.height-h)/2,innerHeight-h-pad))+'px'}   // beside the strip, not over it
  else{const below=r.bottom+6+h<=innerHeight-pad;t.classList.toggle('up',!below);
    t.style.left=Math.max(pad,Math.min(r.left+r.width/2-w/2,innerWidth-w-pad))+'px';t.style.top=(below?r.bottom+6:Math.max(pad,r.top-6-h))+'px'}
  requestAnimationFrame(()=>{if(tipShown&&tipFor===el)t.classList.add('on')});
}
// The first note waits a moment; moving straight on to the next one shows it at once.
document.addEventListener('mouseover',e=>{
  const el=e.target.closest?.(TIPSEL);if(el===tipFor)return;
  hideTip();if(!el)return;tipFor=el;const ready=el.dataset.fpath!=null&&fpath(el.dataset.fpath);   // a named path is looked up while the note waits
  tipTimer=setTimeout(()=>{if(tipFor!==el)return;if(ready)ready.then(()=>{if(tipFor===el)showTip(el)});else showTip(el)},performance.now()<tipWarm?0:450);
});
for(const ev of ['pointerdown','keydown','wheel','blur'])addEventListener(ev,()=>{hideTip();tipWarm=0},true);

/* ---------- single keys: B the sidebar, N the preview, M its full width, ← → through what the session made; never while you type ---------- */
const typing=t=>!!t?.closest?.('input,textarea,select,[contenteditable=""],[contenteditable="true"],#xt,#lgx');
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.repeat||typing(e.target)||!$('sdim').hidden||!$('fdim').hidden)return;
  const k=e.key.toLowerCase();
  if(k==='b'){e.preventDefault();toggleSide()}
  else if(k==='n'&&(V.pv||!$('bPreview').hidden&&!$('bPreview').classList.contains('mute'))){e.preventDefault();$('bPreview').click()}
  else if(k==='m'&&V.pv){e.preventDefault();$('bFull').click()}
  else if((k==='arrowleft'||k==='arrowright')&&V.pv&&pvList().length>1&&!e.target.closest?.('video,audio')){e.preventDefault();$(k==='arrowleft'?'pPrev':'pNext').click()}   // a playing video keeps its own arrows
});

/* ---------- terminal view: the session's real Claude Code terminal ---------- */
const view=()=>V.isNew||!V.sel?'chat':V.views[V.sel]||'chat';
const turnBusy=()=>!!V.run&&(V.run.status==='working'||V.run.status==='waiting');
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const termTheme=()=>({background:css('--term'),foreground:css('--term-text'),cursor:css('--term-text'),selectionBackground:'rgba(128,128,128,.35)'});
let T=null; // the terminal on screen: {id, term, es, ro} or {id, wait} while a chat turn still holds the session
function tnote(html){$('tnote').innerHTML=html||'';$('tnote').hidden=!html}
function dropTerm(){if(!T)return;T.es?.close();T.ro?.disconnect();T.term?.dispose();T=null;$('xt').innerHTML='';tnote('')}
function setView(id,v){V.views[id]=v;if(id!==V.sel)return;v==='chat'?openSession(id):render()} // back in the chat, read what the terminal added
function renderTerm(){
  const v=view();
  {const b=$('bView'),to=v==='term'?'chat':'term';if(b.dataset.to!==to){b.dataset.to=to;b.innerHTML=svg(to);b.dataset.tip=to==='chat'?'Back to the chat':'Terminal view'}}
  $('conv').hidden=v!=='chat';$('term').hidden=v!=='term';
  if(v!=='term')return dropTerm();
  if(T&&T.id===V.sel&&!(T.wait&&!turnBusy()))return;
  dropTerm();startTerm(V.sel);
}
async function startTerm(id){
  if(turnBusy()){T={id,wait:true};tnote('<p>The agent is working in the chat. The terminal opens when this turn ends.</p><button class="qbtn" data-stopterm>Stop the turn and open the terminal</button>');return}
  const term=new Terminal({fontFamily:'"Cascadia Code","JetBrains Mono",ui-monospace,Menlo,Consolas,monospace',fontSize:13,cursorBlink:true,scrollback:5000,theme:termTheme(),linkHandler:TLINKS});
  const fit=new FitAddon.FitAddon();term.loadAddon(fit);term.open($('xt'));try{fit.fit()}catch{}
  const me=T={id,term};
  const closed=text=>{if(T===me)tnote(`<p>${esc(text)}</p><button class="qbtn" data-again>Start again</button>`)};
  try{await api(`sessions/${id}/term`,{cols:term.cols,rows:term.rows})}catch(e){return closed(e.message)}
  if(T!==me)return;
  const es=me.es=new EventSource(`/api/sessions/${id}/term?token=${TOKEN}`);
  es.addEventListener('data',e=>term.write(JSON.parse(e.data)));
  es.addEventListener('exit',e=>{es.close();if(T!==me)return;JSON.parse(e.data).code===0?setView(id,'chat'):closed('The terminal closed.')});
  es.onerror=()=>{if(es.readyState===2)closed('The terminal closed.')};
  let q=Promise.resolve();
  term.onData(d=>{q=q.then(()=>api(`sessions/${id}/term/input`,{data:d}).catch(()=>{}))});
  term.onResize(({cols,rows})=>api(`sessions/${id}/term/resize`,{cols,rows}).catch(()=>{}));
  term.attachCustomKeyEventHandler(e=>{if(e.type==='keydown'&&e.ctrlKey&&e.shiftKey&&e.code==='KeyC'){navigator.clipboard?.writeText(term.getSelection());return false}return true});
  me.ro=new ResizeObserver(()=>{if(!$('term').hidden)try{fit.fit()}catch{}});me.ro.observe($('xt'));
  term.focus();
}
$('bView').onclick=()=>setView(V.sel,view()==='term'?'chat':'term');
$('tnote').onclick=e=>{
  if(e.target.closest('[data-stopterm]'))api(`sessions/${V.sel}/stop`,{}).catch(err=>oops(err.message));
  else if(e.target.closest('[data-again]')){dropTerm();renderTerm()}
};

/* ---------- cards: questions, permissions, plans, stops ---------- */
const KEY={enter:'<kbd>↵</kbd>',esc:'<kbd>Esc</kbd>'};
const typeBox=ph=>`<div class="qtype"><input id="qText" placeholder="${esc(ph)}" autocomplete="off"><button class="ib qmic" data-mic data-tip="${MICTIP}" data-tip-d="${MICD}" data-tip-k="Ctrl Shift Space" data-i="mic"></button></div>`;
// A card's answers: yes and no always in the same place, anything wider in a menu at the right (no menu when there is none).
const decide=(yes,no,more,items)=>`<div class="qrow"><button class="qbtn pri" data-act="allow">${yes} ${KEY.enter}</button><button class="qbtn" data-act="deny">${no} ${KEY.esc}</button>${items?`<span class="gap"></span><button class="qbtn qmore" data-qmore aria-haspopup="true">${more}${svg('chev-d')}</button><div class="pop qpop" hidden>${items}</div>`:''}</div>`;
// What Claude Code offers to allow beyond this once; the rule it would add is written once, under the choices that add it.
function widerItems(choices){
  const by=new Map();for(const c of choices||[])by.set(c.code||'',[...(by.get(c.code||'')||[]),c]);
  const name=selSession()?.project;
  return [...by].map(([code,l])=>l.map(c=>`<button class="item" data-act="allow" data-choice="${c.id}">${esc(name&&c.id.startsWith('project:')?`Always allow in ${name}`:c.label)}</button>`).join('')+(code?`<div class="qrule">Applies to <code>${esc(code)}</code></div>`:'')).join('<div class="sep"></div>');
}
function renderCard(){drawCard();askSeen()}
function drawCard(){
  // A card you have just answered, or a stop you have just continued from, goes at once; the service catches up.
  const c=$('qcard'),p=answered()?null:V.run?.pending,st=!V.pend&&V.dismissed!==stopKey()?heldStop():null;
  const show=!V.isNew&&(p||st);
  c.hidden=!show;$('box').hidden=!!show;
  if(R?.target==='qText'&&(!show||!p||R.qid!==p.id))stopVoice(false);    // the field it was writing into has gone
  if(V.side==='compare'&&p?.kind!=='question'){V.side=null;renderPanel()}
  if(!show){c._h=null;return}
  const put=h=>{const k=(p?.id||'')+h;if(c._h===k)return false;c._h=k;if(c.contains($('voice')))$('mic').before($('voice'));c.innerHTML=h;hydrate(c);voiceLook();return true};   // an unchanged card is left alone: its scroll position and typed text survive live updates
  if(st){if(put(stoppedCard(st)))autoTick();return}
  if(V.q.id!==p.id){V.q={id:p.id,step:0,picks:{},typed:qKept.get(p.id)||{},show:{},auto:null,at:performance.now()};qKept.delete(p.id)}
  if(p.kind==='question'){
    const qs=p.input.questions,i=Math.min(V.q.step,qs.length-1),q=qs[i],picked=V.q.picks[i]||[];
    const set=compareSet();
    if(set||V.side==='compare')renderPanel();
    put(`<div class="steps2">${qs.map((x,k)=>`<span class="qhd ${k===i?'':'off'}">${esc(x.header||'Question '+(k+1))}</span>`).join('')}${qs.length>1?`<span class="cnt">${i+1} of ${qs.length}</span>`:''}</div>
      <div class="qbody"><div class="qq">${esc(q.question)}${q.multiSelect?'<small>Pick any</small>':''}</div>
      ${optionsHtml(q,set)}</div>
      ${typeBox('Or type your own answer…')}
      <div class="qfoot"><button class="qbtn" data-act="stop" data-tip="Stop the turn without answering" data-tip-k="Esc">Stop</button><span class="gap"></span>${i>0?'<button class="qbtn" data-act="back">Back</button>':''}${i<qs.length-1?'<button class="qbtn" data-act="skip">Skip</button>':''}<button class="qbtn pri" data-act="${i<qs.length-1?'next':'send'}">${i<qs.length-1?'Next':qs.length>1?'Send answers':'Send answer'} ${KEY.enter}</button></div>`);
    if($('qText').value!==(V.q.typed[i]||''))$('qText').value=V.q.typed[i]||'';qState(set);
  }else if(p.kind==='plan'){
    put(`<div class="qq">Start on this plan?</div>
      <div class="qbody"><div class="planbody ai">${md(p.input.plan||'')}</div></div>
      ${decide('Approve','Keep planning','More','<button class="item" data-act="allow" data-choice="plan:ask">Approve, but ask before each edit</button>')}${typeBox('Or say what to change in the plan…')}`);
  }else if(p.kind==='site'){
    const h=p.input.host,w=p.input.whole,name=selSession()?.project||'this project',all=w?(h===w?`${w} and everything under it`:`all of ${w}`):'';
    put(`<div class="qq">Let the agent use ${esc(h)}?</div>${p.input.why?`<div class="why">${esc(p.input.why)}</div>`:''}
      ${decide('Allow this session','Deny','Allow more',`<button class="item" data-act="allow" data-choice="project">Always allow ${esc(h)} in ${esc(name)}</button>${w?`<div class="sep"></div><button class="item" data-act="allow" data-choice="session:all">Allow ${esc(all)} this session</button><button class="item" data-act="allow" data-choice="project:all">Always allow ${esc(all)} in ${esc(name)}</button>`:''}`)}${typeBox('Or tell the agent what to do instead…')}`);
  }else if(p.kind==='hand'){
    put(`<div class="qq">${esc(p.input.why||'The agent needs you in the browser')}</div><div class="why">On ${esc(p.input.host)}. Take over, do it, and hand it back. The agent sees nothing meanwhile.</div>
      ${decide('Take over','Go on without','','')}${typeBox('Or tell the agent what to do instead…')}`);
  }else if(p.kind==='unknown'){
    put(`<div class="steps2"><span class="qhd">Needs you</span></div><div class="qq">The agent is asking something this app can't show properly yet</div>
      <div class="qbody"><div class="why">Here is what could be read from it:</div><div class="raw">${esc(JSON.stringify(p.input,null,1).slice(0,900))}</div></div>${typeBox('Answer in your own words…')}
      <div class="qfoot"><button class="qbtn" data-act="term" data-tip="Stops this turn" data-tip-d="Ask the agent to put the question again there.">Continue in the terminal</button><span class="gap"></span><button class="qbtn pri" data-act="deny">Send</button></div>`);
  }else{
    const inp=p.input||{},edit=/^(Edit|Write|MultiEdit|NotebookEdit)$/.test(p.toolName);
    let head,sub='',detail;
    if(p.toolName==='Bash'){head='Run this command?';if(inp.description)sub=`<div class="why">${esc(inp.description)}</div>`;detail=`<div class="cmd"><i>$</i><span>${esc(inp.command||'')}</span></div>`}
    else if(edit){
      const del=String(inp.old_string||'').split('\n'),add=String(inp.new_string??inp.content??'').split('\n');
      const full=!!V.q.full,nd=full?1e9:8,na=full?1e9:12;
      const rows=[...(inp.old_string?del.slice(0,nd).map(l=>`<div class="m">- ${esc(l)}</div>`):[]),...add.slice(0,na).map(l=>`<div class="p">+ ${esc(l)}</div>`)];
      const hidden=(inp.old_string?Math.max(0,del.length-nd):0)+Math.max(0,add.length-na);
      head=p.toolName==='Write'?'Write this file?':'Make this edit?';
      sub=`<div class="frow">${esc(inp.file_path||inp.notebook_path||'')}<span class="plus">+${add.length}</span>${inp.old_string?`<span class="minus">−${del.length}</span>`:''}${hidden||full?`<button class="lnk" data-act="full">${full?'Show less':'View full change'}</button>`:''}</div>`;
      detail=`<div class="peek ${full?'all':''}">${rows.join('')}${hidden?`<div>  … ${hidden} more lines</div>`:''}</div>`;
    }else{head=`Allow ${p.toolName.replace(/^mcp__/,'').replace(/__/g,' · ')}?`;detail=`<div class="raw">${esc(JSON.stringify(inp,null,1).slice(0,700))}</div>`}
    const by=p.helper;
    put(`<div class="qq">${esc(head)}</div>${by?`<div class="why by">Asked by a helper: <button data-tk="${esc(by.id)}">${esc(by.name||'Helper')}</button></div>`:''}${sub}<div class="qbody">${detail}</div>
      ${decide('Allow once','Deny','Allow more',widerItems(p.choices))}
      ${typeBox(`Or tell the ${by?'helper':'agent'} what to do instead…`)}`);
  }
}
const answered=()=>!!V.ans&&V.run?.pending?.id===V.ans;
// What holds the session for you: the stop of the turn in memory, or, once that is gone (the app restarted, the terminal
// view took the session), a sign-in or limit stop that ends what the history file says.
function heldStop(){
  if(V.run?.status==='stopped')return {...V.run.stopped,profile:V.run.profile};
  if(V.run&&(V.run.status!=='idle'||V.run.stopped)||selSession()?.done)return null;
  const last=V.items[V.items.length-1];
  return last?.kind==='note'&&(last.stop==='auth'||last.stop==='limit')?{reason:last.stop,profile:last.profile,redo:last.redo}:null;
}
const stopKey=()=>V.run?.status==='stopped'?V.run.startedAt:'n'+V.items[V.items.length-1]?.n;
function stoppedCard(st){
  const cur=st.profile||V.run?.profile||selSession()?.profile,others=A.profiles.filter(p=>p.name!==cur);
  const head={limit:['Limit reached',`Limit reached on ${cur}`],auth:['Sign-in needed',`${cur} is signed out`]}[st.reason]||['Stopped','The turn stopped'];
  const mine=A.profiles.find(p=>p.name===cur),clears=st.reason==='limit'&&(mine?.d7>=100?mine.r7:mine?.r5);
  const auto=st.reason==='limit'&&selSession()?.auto,later=auto&&others.find(p=>p.name===auto.to);
  if(later)others.sort((a,b)=>(b===later)-(a===later));          // the profile it will continue on comes first
  const why=st.reason==='auth'?`Its sign-in could not be renewed. Sign in again, then continue. Nothing is lost.`:esc(st.text||'')+(st.reason==='limit'?` Nothing is lost.${clears?' The limit clears in '+esc(until(clears))+'.':''}`:'');
  return `<div class="steps2"><span class="qhd">${head[0]}</span></div><div class="qq">${esc(head[1])}</div><div class="why">${why}</div>${later?`
    <div class="auto" data-at="${auto.at}" data-wait="${auto.wait}"><span>Continuing on <b>${esc(later.name)}</b> in <span class="acd"></span></span><button class="qbtn" data-act="stay">Cancel</button><i><b></b></i></div>`:''}
    <div class="qrow">${st.reason==='auth'?`<button class="qbtn pri" data-signin="${esc(cur)}">Sign in again</button>`:''}${st.reason==='limit'?'':`<button class="qbtn ${st.reason==='auth'?'':'pri'}" data-go="${esc(cur)}">${st.reason==='auth'?'I have signed in, continue':'Try again'}</button>`}${others.map((p,i)=>`<button class="qbtn ${st.reason==='limit'&&!i?'pri':''} ${p.h5>=100?'off':''}" data-go="${esc(p.name)}">Continue on ${esc(p.name)}${p.h5!=null?`<small>${p.h5>=100?'5h full':p.h5+'% used'}</small>`:''}</button>`).join('')}<button class="qbtn" data-act="dismiss" ${st.reason==='limit'?'data-tip="Closes this card. Write to the session again once the limit has cleared."':''}>${st.reason==='limit'?'Wait for the limit to clear':'Dismiss'} ${KEY.esc}</button></div>`;
}
// The countdown on a limit card that will continue by itself: the time left, and a bar that drains with it.
function autoTick(){const a=document.querySelector('#qcard .auto[data-at]');if(!a)return;const left=Math.max(0,Math.ceil((+a.dataset.at-Date.now())/1000));
  a.querySelector('.acd').textContent=left?`${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`:'a moment';a.querySelector('i b').style.width=Math.min(100,left*1000/(+a.dataset.wait||3e5)*100)+'%'}
setInterval(autoTick,250);
$('qcard').addEventListener('input',e=>{if(e.target.id==='qText')V.q.typed[V.q.step]=e.target.value});
// Keys for the card: Enter takes the highlighted button, Escape denies (or closes a stopped card), and the arrow and page keys
// scroll a long card. They work from anywhere in the window except another text field, a focused button, the terminal or an open
// menu or dialog. A card that has only just appeared ignores Enter and Escape, so a key meant for the message box cannot answer it.
function cardKey(e){
  const c=$('qcard'),t=e.target,inBox=t.id==='qText';
  if(c.hidden||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
  if(!inBox&&t.closest?.('input,textarea,select,button,a,[contenteditable],#xt,#lgx'))return;
  if(!$('dim').hidden||!$('sdim').hidden||document.querySelector('.pop:not([hidden])'))return;
  const body=c.querySelector('.qbody'),page=body?Math.max(40,body.clientHeight-40):0;
  const move={ArrowUp:-40,ArrowDown:40,PageUp:-page,PageDown:page,Home:-1e9,End:1e9}[e.key];
  if(move&&!inBox&&body&&body.scrollHeight>body.clientHeight){e.preventDefault();body.scrollTop+=move;return}
  if(e.key!=='Enter'&&e.key!=='Escape')return;
  if(e.shiftKey||e.repeat)return;
  const p=V.run?.pending;
  if(p&&!inBox&&performance.now()-(V.q.at||0)<500)return;
  let b;
  if(e.key==='Enter'){
    if(!p||(p.kind==='unknown'&&!$('qText')?.value.trim()))return;
    b=c.querySelector('.qbtn.pri[data-act]');
  }else{
    if(inBox&&t.value){e.preventDefault();t.value='';V.q.typed[V.q.step]='';return}
    b=c.querySelector('[data-act=dismiss]')||(p&&p.kind!=='unknown'?c.querySelector('[data-act=deny],[data-act=stop]'):null);
  }
  if(!b)return;
  e.preventDefault();b.click();
}
document.addEventListener('keydown',cardKey);
$('qcard').onclick=async e=>{
  if(e.target.closest('[data-qmore]')){const m=$('qcard').querySelector('.qpop'),was=m.hidden;closePops();m.hidden=!was;return}
  const p=V.run?.pending,o=e.target.closest('[data-opt]'),a=e.target.closest('[data-act]'),go=e.target.closest('[data-go]');
  const si=e.target.closest('[data-signin]');if(si){openSettings(1,si.dataset.signin);startLogin(si.dataset.signin);return}
  if(go){sendText(heldStop()?.redo||'Continue where you left off.',go.dataset.go);return}   // a stopped /compact runs again, at once
  if(a?.dataset.act==='stay'||a?.dataset.act==='dismiss'&&selSession()?.auto){const id=V.sel,s=selSession();if(s)s.auto=null;api(`sessions/${id}/stay`,{}).catch(err=>oops(err.message));if(a.dataset.act==='stay'){renderCard();return}}
  if(a?.dataset.act==='dismiss'){V.dismissed=stopKey();render();return}
  if(a?.dataset.act==='term'){api(`sessions/${V.sel}/stop`,{}).catch(err=>oops(err.message));setView(V.sel,'term');return}
  if(!p)return;
  const big=e.target.closest('[data-big]');
  if(big&&p.kind==='question'){const i=V.q.step,t=+big.dataset.big,open=V.side==='compare'&&!V.pv&&(V.q.show[i]??0)===t;
    if(open){V.side=null;V.full=false}else{V.q.show[i]=t;V.side='compare';V.pv=null}
    renderPanel();renderCard();return}
  if(o){const i=V.q.step,k=+o.dataset.opt,multi=p.input.questions[i].multiSelect,cur=V.q.picks[i]||[];
    V.q.picks[i]=cur.includes(k)?cur.filter(x=>x!==k):multi?[...cur,k]:[k];   // the one picked again is let go, so what you type is your own answer again; what you typed stays: beside a pick it is a note on it
    const t=compareSet()?.tabs.findIndex(x=>x.opt===k);if(t>=0&&V.q.picks[i].includes(k)&&V.side==='compare'&&V.q.show[i]!=='all')V.q.show[i]=t;   // the open panel follows your pick
    renderCard();return}
  if(e.target.closest('[data-mic]')){if(e.detail===0)R?stopVoice():startVoice('qText');return}   // the mouse is handled on pointerdown
  if(!a)return;
  if(a.dataset.act==='stop'){if(R?.target==='qText')stopVoice(false);V.ans=p.id;renderCard();$('input').focus();api(`sessions/${V.sel}/stop`,{}).catch(err=>{V.ans=null;renderCard();oops(err.message)});return}
  if(R?.target==='qText')await stopVoice();                                // what is being dictated goes with the answer
  const act=a.dataset.act,text=($('qText')?.value||'').trim();
  if(act==='next'){V.q.step++;renderCard();return}
  if(act==='skip'){const i=V.q.step;(V.q.skipped||={})[i]=true;V.q.picks[i]=[];V.q.typed[i]='';V.q.step++;renderCard();return}
  if(act==='full'){V.q.full=!V.q.full;renderCard();return}
  if(act==='back'){V.q.step--;renderCard();return}
  let payload;
  if(act==='send'){
    const answers={},notes={};
    p.input.questions.forEach((q,i)=>{const typed=(V.q.typed[i]||'').trim(),labels=(V.q.picks[i]||[]).map(k=>q.options[k].label);
      answers[q.question]=labels.join(', ')||typed||(V.q.skipped?.[i]?'Skipped':'');if(labels.length&&typed)notes[q.question]=typed});
    if(Object.values(answers).some(v=>!v)){oops('Pick an option or type an answer for each question.');return}
    payload={action:'answer',answers,notes};
  }else if(act==='allow')payload={action:text?'deny':'allow',choice:a.dataset.choice,text};
  else payload={action:'deny',text};
  V.ans=p.id;renderCard();renderThread();toBottom(true);$('input').focus();
  if(p.kind==='hand'&&payload.action==='allow'&&V.br)brOpen();
  V.nextA=V.sel;V.nextF=null;try{await api(`sessions/${V.sel}/answer`,{requestId:p.id,...payload})}catch(err){V.ans=null;renderCard();renderThread();oops(err.message)}
};

/* ---------- composer ---------- */
// While the agent works the button stops it, unless you have written something: then it sends that to the agent.
const isWorking=()=>!V.isNew&&!!V.run&&(V.run.status==='working'||V.run.status==='waiting');
const hasDraft=()=>!!$('input').value.trim()||V.att.length>0;
// What the button does: sends or stops. For a new session it is what the menu beside it is set to (V.toPlan: null starts it);
// for an opened plan it is Start. Only its icon tells which; a new plan has the switch between soon and later, left of the microphone.
const SENDS={go:['up','Start now','Sends it right away'],next:['next','Add to Up next','Starts when there is room'],soon:['planned','Plan for soon','Waits until you start it'],later:['planned','Plan for later','Waits further down the list']};
const SENDM=[['go',...SENDS.go],['next',...SENDS.next],['plan','planned','Plan','Waits until you start it']],sendMode=()=>({soon:'plan',later:'plan'})[V.toPlan]||V.toPlan||'go';
const setSend=to=>{V.toPlan=to;V.boxWarn=null;render();$('input').focus()};
const helloSay=()=>({next:'What should be done next?',soon:'What should be done soon?',later:'What should be done later?'})[V.toPlan]||'What should the agent do?';
function fitSend(){
  keepDraft();const stop=isWorking()&&!hasDraft(),b=$('send'),stuck=stop&&!!V.run?.stuck,k=stop?'stop':V.isNew&&V.plan?'start':V.isNew&&V.toPlan||'up',sv=SENDS[k];
  $('sMore').hidden=!V.isNew||!!V.plan||!!V.pend;$('sWhen').hidden=$('sMore').hidden||sendMode()!=='plan';for(const x of $('sWhen').children){const on=x.dataset.when===V.toPlan;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)}
  const t=sv?.[1]||{stop:stuck?'Force stop':'Stop',start:'Start now'}[k]||'Send',i=sv?.[0]||(k==='stop'?'stop':'up');
  if(b.dataset.k===k&&b.dataset.i===i&&b.dataset.tip===t)return;
  b.dataset.k=k;b.dataset.i=i;b.dataset.tip=t;b.dataset.l=k==='start'?'Start':'';b.dataset.tipK=k==='stop'?'Esc':k==='start'?'':'Enter';b.dataset.tipD=stop?'Shift Esc also stops what it left running in the background.':'';hydrate(b.parentNode)}
// A plan may start on any profile, the one with the most room when its turn comes (design/round151.html). V.any: what you
// chose for it, null while that is up to the setting. A session you start now always has a profile of its own.
const anyPick=()=>A.profiles.length>1&&(V.any??!!A.prefs?.next?.spread),anyShown=()=>V.isNew&&!!(V.plan||V.toPlan)&&anyPick();
const anySay=()=>'Picked when it starts. Now: '+(A.any?A.any.name:'none has room');
const pickAny=()=>{V.any=true;planSet();render()};
const curProfile=()=>V.isNew?V.profile:V.pick[V.sel]?.profile||V.run?.profile||selSession()?.profile;
const lvl=v=>v>=100?'hot':v>=80?'mid':'';
// The line under the box in the width it has: all of it, or without the least of it (f1 to f8 in app.css), until it fits.
let shelfT=0;
function fitShelf(){const s=document.querySelector('.support');if(!s?.clientWidth)return;
  for(let k=0;k<=8;k++){for(let i=1;i<=8;i++)s.classList.toggle('f'+i,i<=k);
    const last=[...s.children].filter(e=>e.getClientRects().length).pop();if(!last||s.scrollWidth<=s.clientWidth&&last.getBoundingClientRect().right<=s.getBoundingClientRect().right-parseFloat(getComputedStyle(s).paddingRight)+.5)break}}
const fitSoon=()=>{cancelAnimationFrame(shelfT);shelfT=requestAnimationFrame(fitShelf)};
{const o=new ResizeObserver(fitShelf);o.observe($('box'));o.observe(document.querySelector('.support'))}   // the box is gone while a card waits for you
function renderComposer(){
  planBox();boxWarn();
  const nw=V.isNew,s=selSession(),working=!nw&&V.run&&(V.run.status==='working'||V.run.status==='waiting'),locked=!nw&&s?.locked&&!working;
  $('sProject').hidden=!nw||!!V.plan;
  $('box').classList.toggle('off',!!locked);
  // Disabling the box takes the focus from it; when it opens again, give it back if it was there.
  const inp=$('input');if(locked&&!inp.disabled&&document.activeElement===inp)V.refocus=true;
  inp.disabled=!!locked;if(!locked&&V.refocus){V.refocus=false;const a=document.activeElement;if(!a||a===document.body)inp.focus()}
  $('input').placeholder=nw?V.plan||V.toPlan?'What should it do?':'Describe the task…':locked?'In use in a terminal. You can write here when it is idle.':working&&!PHONE?'Add something while it works…':'Message the agent…';
  fitSend();
  const pr=A.projects.find(p=>p.cwd===V.project);
  $('pProject').innerHTML=pr?`${tile(pr.name,'s')}</span><span>${esc(pr.name)}</span>${svg('chev-d','cv')}`:`${svg('folder')}<span>Pick a project</span>${svg('chev-d','cv')}`;
  // Under the box: who this conversation runs as and how much of that profile's limits is used, then how it will think.
  const any=anyShown(),cur=any?null:profile(curProfile());
  const mine=cur?Math.max(cur.h5||0,cur.d7||0):0;   // the dot is about this profile only; the others show their state in the menu
  $('pProfile').innerHTML=any?`${svg('shuffle')}<span class="nm" data-i="Any"><span>Any profile</span></span>${svg('chev-d','cv')}`:`${svg('user')}${mine>=80?`<i class="adot ${lvl(mine)}"></i>`:''}<span class="nm" data-i="${esc((cur?.name||'P').slice(0,1))}"><span>${esc(cur?.name||'Profile')}</span></span>${svg('chev-d','cv')}`;
  $('pProfile').dataset.tip=any?anySay()+'.':(nw?'The profile this session starts on':'The profile this conversation runs on. Pick another to continue on it.')+(mine>=100?' It has reached a limit.':mine>=80?' It is close to a limit.':'');
  const tc=!nw&&!working&&turnCost(V.items.length-1),b=tc&&cur&&tc.profile===cur.name&&cur.r5&&Math.abs(tc.r5-cur.r5)<600?tc:null,cool=k=>cur&&cur.h5!=null&&cur.d7!=null&&(k==='7d'?cur.d7<=cur.h5:cur.h5<cur.d7)&&lvl(k==='7d'?cur.d7:cur.h5)==='';   // the emptier window, which a tight row lets go
  // What the last turn took of the 5 hours: the tip of the bar, and the number beside the bars. A whole percent, as Claude tells it.
  const took=b?.h5||0;
  const meter=(k,v,tip)=>v==null?'':`<span class="lm ${lvl(v)} ${cool(k)?'cool':''}" data-tip="${k==='5h'?'5-hour':'7-day'} limit · ${v}% used" data-tip-d="${esc(((k==='5h'?cur.r5:cur.r7)?`${v>=100?'Clears':'Resets'} in ${until(k==='5h'?cur.r5:cur.r7)}. `:'')+(tip?`The last turn took ${tip}%.`:''))}"><span class="wn">${k}</span><span class="bar"><i style="width:${Math.min(100,v)}%"></i>${tip&&v<=100?`<i class="mtk" style="left:${v-tip}%;width:${tip}%"></i>`:''}</span><b>${v}%</b></span>`;
  // Both limits always, unless you turned that off (in the profile menu or Settings): then only one that is near.
  const lims=v=>A.prefs?.showLimits||v>=80;
  fill($('lim'),cur?(lims(cur.h5)?meter('5h',cur.h5,took):'')+(lims(cur.d7)?meter('7d',cur.d7):''):'');
  $('lcost').hidden=!took||!lims(cur.h5);$('lcost').textContent=took?`+${took}%`:'';
  // The note speaks for the window that sets its colour: a full 7d one, else a full 5h one, else whichever is higher.
  const h5=cur?.h5||0,d7=cur?.d7||0,full7=d7>=100||(h5<100&&d7>=h5),top=Math.max(h5,d7),rs=cur&&(full7?cur.r7:cur.r5);
  $('limNote').className='limnote '+lvl(top);
  // One row, always: the meter beside it already shows which limit is full, so the note only says when it clears, and it is the part that gives way when the row is tight.
  $('limNote').textContent=top>=100?(rs?`${full7?'7d':'5h'} limit clears in ${until(rs)}`:`${full7?'7d':'5h'} limit reached`):top>=80&&rs?`resets in ${until(rs)}`:'';
  const eff=EFFORTS.find(m=>m[0]===shownEffort())?.[1]||shownEffort();
  const last=fromLast();
  $('pModel').innerHTML=`${shownModel()?glyph(shownModel(),'s'):''}<span>${shownModel()?esc(modelName(shownModel())):'Default model'}${eff&&eff!=='Default'?`<span class="eff"> <i>·</i> ${esc(eff)}</span>`:''}</span>${last?'<i class="lst"></i>':''}${svg('chev-d','cv')}`;
  $('pModel').classList.toggle('last',last);
  $('pModel').dataset.tip=last?"The last session's here. Your default is "+defName():'Model and effort for your next message';
  $('mFrom').hidden=!last;
  if(last){fill($('mFrom'),`<span>Last session's</span><button data-usedef>Use default</button>`);$('mFrom').dataset.tip='Your default: '+defName()}
  const md=shownMode();
  $('pMode').className='pick mode k-'+md+($('mMode').hidden?'':' open');
  $('pMode').innerHTML=`${svg('shield')}<span class="lbl">${esc(modeName(md))}</span>`;
  $('pMode').dataset.tip=`${modeName(md)}: ${MODES.find(x=>x[0]===md)?.[2]||''}. Shift+Tab in the message box switches modes.`;
  $('box').classList.toggle('m-plan',md==='plan');$('box').classList.toggle('m-bypass',md==='bypassPermissions');
  const c=!nw&&V.context,pct=c?Math.min(100,Math.round(c.used/c.window*100)):0;
  $('pCtx').innerHTML=c?`<i class="ring" style="--p:${pct}"></i><span class="pct">${pct}%</span>`:'';$('pCtx').className='ctx '+(pct>=80?'mid':'')+($('mCtx').hidden?'':' open');$('sCtx').hidden=!c;
  $('pCtx').dataset.tip=c?`${pct}% of the agent's memory of this conversation is used: ${kTok(c.used)} of ${kTok(c.window)} tokens`:'';
  renderStrip();raTurnEnd(working);if(PHONE&&$('phPill'))phPill();
}
const short=p=>A.home&&p&&p.startsWith(A.home)?'~'+p.slice(A.home.length):p||'';
// The profile menu: a small table, one row per account with its 5-hour and 7-day limits, the one with most room first.
// The mark on a bar is how far that window has run, so a bar past its mark is being used faster than the clock.
const WIN={h5:[18000,'r5'],d7:[604800,'r7']};
const WHY={expired:'Sign-in lapsed · last reading',signin:'Signed out · last reading',offline:'Could not read · last reading',busy:'Asked too often · last reading'};
const roomOrder=ps=>{const used=p=>p.h5==null&&p.d7==null?1e3:Math.max(p.h5||0,p.d7||0);
  return [...ps].sort((a,b)=>(b.name===A.next)-(a.name===A.next)||used(a)-used(b)||a.name.localeCompare(b.name))};
function renderProfiles(){
  const now=Date.now()/1000,busy=A.profiles.some(p=>p.reading);
  const newest=Math.max(0,...A.profiles.map(p=>p.at||0));
  const cell=(p,k)=>{const v=p[k],r=p[WIN[k][1]],run=r?Math.min(100,Math.max(0,(1-(r-now)/WIN[k][0])*100)):null;
    return `<span class="pc ${lvl(v??0)}" data-k="${k}" ${r?`data-tip="${k==='h5'?'5-hour':'7-day'} limit ${v>=100?'clears':'resets'} in ${until(r)} · ${fullAt(r)}"`:''}><span class="t"><span class="v">${v??'–'}%</span><small class="pcr">${r?until(r):''}</small></span><span class="bar"><i style="width:${Math.min(100,v||0)}%"></i>${run!=null&&v<100?`<b style="left:${run}%"></b>`:''}</span></span>`};
  const plan=V.isNew&&!!(V.plan||V.toPlan)&&A.profiles.length>1,any=anyShown(),top=$('mProfile').querySelector('.prls')?.scrollTop||0;
  $('mProfile').innerHTML=(plan?`<button class="prany ${any?'cur':''}" data-any>${svg('shuffle')}<span><b>Any profile</b><small>${esc(anySay())}</small></span>${any?svg('check','ck'):''}</button>`:'')+`<div class="phd"><span data-tip="${V.isNew?'Start this session on':'Continue this conversation on'}"${V.isNew?'':' data-tip-d="From your next message."'}>${plan?'Or always':'Profile'}</span><span>5 hours</span><span>7 days</span><span></span></div><div class="prls">`
    +roomOrder(A.profiles).map(p=>{const old=p.at&&now-p.at>900,why=p.failed&&WHY[p.failed],full=Math.max(p.h5||0,p.d7||0)>=100,cur=!any&&p.name===curProfile();
      return `<button class="prow ${p.reading?'reading':''} ${full?'full':''} ${cur?'cur':''}" data-prof="${esc(p.name)}">
      <span class="pn"><b>${esc(p.name)}</b><small class="age">${p.reading?'<i class="spin"></i>':why?esc(why)+(p.at?' '+ago(p.at):''):old?ago(p.at)+' ago':''}</small></span>${cell(p,'h5')}${cell(p,'d7')}${cur?svg('check','ck'):'<span></span>'}</button>`}).join('')
    +`</div><div class="lsw"><button class="lsl" data-showlim tabindex="-1" aria-hidden="true">Always show limits</button><button class="inf" data-liminfo aria-label="About this setting" data-tip="Always show limits" data-tip-d="On: both limits always stand under the message box. Off: a limit shows there only once 80% of it is used. On by default.">${svg('info')}</button><span class="gap"></span><button data-showlim role="switch" aria-label="Always show limits" aria-checked="${!!A.prefs?.showLimits}"><i class="stog ${A.prefs?.showLimits?'on':''}"></i></button></div>`
    +`<div class="mft"><button class="mfa" data-manage data-tip="Settings for each profile, and what to do when one has a problem">Manage profiles</button><span class="gap"></span><span class="pread">${busy?'Reading…':newest?'Updated '+(ago(newest)==='now'?'just now':ago(newest)+' ago'):''}</span><button class="ib rf ${busy?'busy':''}" data-refresh aria-label="Read the limits again" data-tip="Read every profile's limits again, one after another. Nothing is sent to Claude.">${svg('refresh')}</button></div>`;$('mProfile').querySelector('.prls').scrollTop=top;
}
// The foot of the Permissions and Model menus: always there, so a choice never changes the menu's height.
const defFoot=(attr,what,who)=>`<div class="mft">${attr?`<button class="mfa" ${attr} data-tip="For new sessions on ${esc(who)}">${svg('star')}<span>Make ${esc(what)} the default</span></button>`:`<span class="mfd">${what}</span>`}</div>`;
const YOURDEF=()=>svg('star')+'Your default';
const effLine=v=>{const e=EFFORTS.find(x=>x[0]===v);return e&&v?`<span>${esc(e[2])}</span>${v===V.def.effort?'<small>Default</small>':''}`:''};
function renderMenus(){
  const f=V.find.toLowerCase(),list=A.projects.filter(p=>!f||p.name.toLowerCase().includes(f)||p.cwd.toLowerCase().includes(f));
  const row=p=>`<button class="item" data-proj="${esc(p.cwd)}">${tile(p.name)}</span><span class="nm"><b>${esc(p.name)}</b><span class="mono">${esc(p.cwd.replace(/^\/home\/[^/]+/,'~'))}</span></span>${p.cwd===V.project?svg('check','ck'):''}</button>`;
  const rec=list.filter(p=>p.recent),rest=list.filter(p=>!p.recent);
  $('mProject').innerHTML=`<div class="find">${svg('search')}<input id="pFind" placeholder="Find a project${PHONE?'':' or type a path'}" value="${esc(V.find)}" autocomplete="off" spellcheck="false"></div>${!PHONE&&/^(~|\/|[A-Za-z]:[\\/]|\\\\)/.test(V.find.trim())?`<button class="item" data-path="${esc(V.find.trim())}">${svg('folder')}<span class="nm"><b>Use this folder</b><span class="mono">${esc(V.find.trim())}</span></span></button>`:''}
    ${rec.length?'<div class="lab">Recent</div>'+rec.map(row).join(''):''}${rest.length?`<div class="lab">${(A.folders||[]).length===1?'In '+esc(short(A.folders[0])):'In your project folders'}</div>`+rest.map(row).join(''):''}${!list.length?'<div class="lab">Nothing matches.</div>':''}
    ${PHONE?'':`<div class="sep"></div>${window.workwood?.pickFolder?`<button class="item" data-browse>${svg('folder')}<span class="nm"><b>Browse…</b></span></button>`:''}${V.mk?`<div class="mk"><span class="mono">${esc(short((A.folders||[])[0]||'')+(/\\/.test((A.folders||[])[0]||'')?'\\':'/'))}</span><input id="mkName" placeholder="folder-name" autocomplete="off"><button data-create>Create</button></div>`:`<button class="item" data-mk>${svg('folder-plus')}<span class="nm"><b>New folder…</b></span></button>`}`}`;
  renderProfiles();
  const md=shownMode(),dmo=V.def.mode||'default',who=curProfile();
  $('mMode').innerHTML=`<div class="lab" data-tip="${V.isNew?'New sessions start in it.':'Changes right away, even mid-turn'}"${V.isNew?'':' data-tip-d="A card already waiting stays until you answer it."'}><span>Permissions</span><span>Shift Tab</span></div>`+modeList().map(([v,n,d])=>`<button class="item k-${v} ${v===md?'on':''}" data-mode="${v}"><span class="nm"><b>${n}</b><span>${d}</span></span>${v===md?svg('check','ck'):''}</button>`).join('')
    +defFoot(md!==dmo&&who?'data-mkdef':'',md!==dmo&&who?modeName(md):md===dmo?YOURDEF():'',who);
  // Model and effort are one decision, so they share one menu. A row per family, always its newest; older versions
  // are a second step that slides in, as large as the first. The star makes a row your default (a family's follows its newest, an older
  // version is pinned); the foot makes the model and effort you picked the default together.
  const dm=V.def.model,de=V.def.effort,sm=shownModel(),se=shownEffort();
  const pinned=!V.def.follows&&!!dm;
  const isDef=r=>r[3]?(V.def.follows?V.def.follows===r[3]:dm===r[0]):dm===r[0];
  const star=`<span class="mstar" data-star data-tip="Make default">${svg('star')}</span>`;
  const mrow=(r,old)=>{const [v,n,,al,fam,ver]=r,on=v===sm,d=isDef(r),cut=n.lastIndexOf(' '),[nm,vr]=!old?[fam,ver]:cut>0?[n.slice(0,cut),n.slice(cut+1)]:[n,''];
    return `<button class="item mrw ${old?'old':''} ${on?'on':''}" data-v="${esc(v)}" data-al="${esc(al||'')}">${glyph(v)}<span class="nm"><b>${esc(nm)}</b>${vr?`<span class="mv">${esc(vr)}</span>`:''}</span>`
      +(d?`<small class="mdef ${pinned?'pin':''}" data-tip="${pinned?'Your default, pinned to this version':'Your default: always the newest '+esc(fam)}">${pinned?'Pinned':'Default'}</small>`:who?star:'')+(on?svg('check','ck'):'<i class="nock"></i>')+'</button>'};
  const fams=MODELS.slice(1),olds=[...MORE];
  for(const m of [V.used.model,dm,sm])if(m&&![...fams,...olds].some(r=>r[0]===m))olds.unshift([m,modelName(m),'',null,modelName(m).split(' ')[0],'']);
  const oldOn=olds.find(r=>r[0]===sm),oldDef=olds.find(isDef);
  const lastTop=fromLast()?`<div class="msrc"><span>From <b>the last session</b> here</span><span class="gap"></span><button data-usedef>Use default</button></div>`:'';
  const pickDiff=who&&V.def.from!=='project'&&((sm&&!isDef([...fams,...olds].find(r=>r[0]===sm)||[sm]))||(se&&se!==de));
  const mkName=sm?(fams.find(r=>r[0]===sm)?.[4]||modelName(sm)):'Default',effName=EFFORTS.find(x=>x[0]===se)?.[1]||se;
  $('mModel').innerHTML='<div class="mp1">'+lastTop+'<div class="lab">Model</div>'+fams.map(r=>mrow(r)).join('')
    +(olds.length?`<button class="item mmore ${oldOn?'on':''}" data-mmore><span class="nm">Older versions</span><small>${oldOn?esc(oldOn[1]):oldDef?(pinned?'Pinned':'Default'):''}</small>${svg('chev-r')}</button>`:'')
    +'<div class="sep"></div><div class="lab">Effort</div><div class="eseg">'+EFFORTS.filter(x=>x[0]).map(([v,n])=>`<button class="${v===se?'on':''} ${v&&v===de?'d':''}" data-e="${esc(v)}" aria-pressed="${v===se}">${n}</button>`).join('')+`</div><div class="edl">${effLine(se)}</div>`
    +defFoot(pickDiff?'data-mkdefm':'',pickDiff?mkName+(se?' · '+effName:''):V.def.from==='project'?'This project\'s settings choose its model.':who?YOURDEF():'',who)
    +`</div><div class="mp2"><button class="mbk" data-mback>${svg('chev-l')}Older versions</button>${olds.map(r=>mrow(r,true)).join('')}</div>`;
}
// The default model as Claude Code's settings keep it: a family's alias follows its newest, an older version is pinned.
const defValue=(v,al)=>al||([...MODELS].find(r=>r[0]===v)?.[3])||v;
async function makeDefault(patch){
  const who=curProfile();if(!who)return;closePops();
  try{const d=await api(`profiles/${encodeURIComponent(who)}/defaults`,patch);if(curProfile()===who){const nd=defOf(d);if(V.def.from==='project')nd.model=V.def.model;V.def={...V.def,...nd,mode:V.def.mode};}
    if(V.isNew&&V.pick.new){delete V.pick.new.model;delete V.pick.new.effort}renderComposer();if(PD?.name===who)PD={name:who,d};renderSettings()}
  catch(err){oops(err.message)}
}
// A menu of the message box opens up, or down where there is more room (New session, with the box mid-page), and fits what is there.
function placePop(m){
  m.classList.remove('down');m.style.maxHeight='';if(PHONE||!m.closest('.composer'))return;
  const b=m.parentElement.getBoundingClientRect(),pg=$('main').getBoundingClientRect(),up=b.top-pg.top-16,below=pg.bottom-b.bottom-16;
  m.classList.toggle('down',m.offsetHeight>up&&below>up);m.style.maxHeight=Math.min(innerHeight*.6,Math.max(m.classList.contains('down')?below:up,160))+'px'}
function closePops(){nameBoxOff(true);document.querySelectorAll('.pop').forEach(p=>p.hidden=true);$('prm').hidden=true;$('lmenu').hidden=true;$('rwm').hidden=true;$('olm').hidden=true;if(V.rw||V.rp){V.rw=null;V.rp=null;renderThread()}$('mHand').hidden=true;$('pCtx').classList.remove('open');$('smenu').hidden=true;$('hmenu').hidden=true;$('bMore').classList.remove('on');$('srvm').hidden=true;$('srvpop').hidden=true;$('bServe').classList.remove('on');V.menuFor=null;document.querySelectorAll('.sess.mopen').forEach(b=>b.classList.remove('mopen'));$('menu').hidden=true;document.querySelectorAll('.pick.open').forEach(b=>b.classList.remove('open'))}
const toggle=(btn,pop,then)=>e=>{e.stopPropagation();const was=$(pop).hidden;closePops();if(was){V.mk=false;V.find='';renderMenus();$(pop).hidden=false;placePop($(pop));$(btn).classList.add('open');then?.()}};
// The menu says what the button is set to, and sets it; nothing is sent or saved by it.
$('bMoreS').onclick=toggle('bMoreS','mSend',()=>{const m=sendMode();$('mSend').innerHTML=SENDM.map(([k,ic,t,x])=>`<button class="item" role="menuitemradio" aria-checked="${k===m}" data-sw="${k}">${svg(ic)}<span class="nm"><b>${t}</b><span>${x}</span></span>${k===m?svg('check','ck'):''}</button>`).join('');placePop($('mSend'))});
$('mSend').onclick=e=>{e.stopPropagation();const k=e.target.closest('[data-sw]')?.dataset.sw;if(!k)return;closePops();setSend(k==='go'?null:k==='plan'?(V.toPlan==='later'?'later':'soon'):k)};
$('sWhen').onclick=e=>{const k=e.target.closest('[data-when]')?.dataset.when;if(k)setSend(k)};
$('pProject').onclick=toggle('pProject','mProject',()=>$('pFind').focus());
$('pProfile').onclick=toggle('pProfile','mProfile');
$('pModel').onclick=toggle('pModel','mModel',()=>{$('mModel').classList.remove('st2');loadModels()});
$('pMode').onclick=toggle('pMode','mMode');
$('mMode').onclick=async e=>{e.stopPropagation();const t=e.target.closest('[data-mode]');if(t)return pickMode(t.dataset.mode);
  if(e.target.closest('[data-mkdef]')){const m=shownMode(),who=curProfile();closePops();
    try{await api('default-mode',{profile:who,mode:m});if(curProfile()===who)V.def.mode=m;renderComposer()}catch(err){oops(err.message)}}};
// Menus close when you press anywhere outside them. (Listening for a click instead let a second click event, which some
// windows deliver for one press, close a menu the moment it opened.)
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.pop,.qmore,.fmenu,.menu,.pick,#bGear,#moreBtn,#bMore,#pcb,#ghMore,#bServe,#ncol,#hTile'))closePops()});
// The model menu on a profile's page: taken away without drawing the page again, so what you pressed still gets its click.
const closePM=()=>{const m=$('spage').querySelector('.pmm'),was=PM;PM=false;m?.remove();return was&&!!m};
document.addEventListener('pointerdown',e=>{if(PM&&!e.target.closest('.pmm,[data-pmenu]'))closePM()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(closePM())return;closePops();$('dim').hidden=true;if(!$('sdim').hidden&&!L)closeSettings()}});
$('mProject').addEventListener('input',e=>{if(e.target.id==='pFind'){V.find=e.target.value;const at=e.target.selectionStart;renderMenus();const i=$('pFind');i.focus();i.setSelectionRange(at,at)}});
$('mProject').addEventListener('keydown',e=>{if(e.target.id==='mkName'&&e.key==='Enter')$('mProject').querySelector('[data-create]').click()});
$('mProject').onclick=async e=>{
  e.stopPropagation();const t=e.target.closest('button');if(!t)return;
  if(t.dataset.proj){V.project=t.dataset.proj;closePops();render();loadDefaults()}
  else if('mk' in t.dataset){V.mk=true;renderMenus();$('mkName').focus()}
  else if('path' in t.dataset||'browse' in t.dataset){const f='browse' in t.dataset?await window.workwood.pickFolder():t.dataset.path;if(!f)return;
    try{const p=await api('projects',{path:f});if(!A.projects.some(x=>x.cwd===p.cwd))A.projects.push(p);V.project=p.cwd;closePops();render()}catch(err){oops(err.message)}}
  else if('create' in t.dataset){try{const p=await api('projects',{name:$('mkName').value.trim()});if(!A.projects.some(x=>x.cwd===p.cwd))A.projects.push(p);V.project=p.cwd;closePops();render()}catch(err){oops(err.message)}}
};
const flipLimits=async()=>{try{A.prefs=await api('settings',{showLimits:!A.prefs?.showLimits})}catch(err){oops(err.message)}renderComposer();renderProfiles();renderSettings()};
// The information mark says its note on a press and from the keyboard too, not only under the pointer.
const infTip=e=>{const b=e.target.closest('[data-liminfo]');if(b&&(e.type==='click'||b.matches(':focus-visible'))){hideTip();tipFor=b;showTip(b)}return !!b};
$('mProfile').addEventListener('focusin',infTip);$('mProfile').addEventListener('focusout',e=>{if(e.target.closest('[data-liminfo]'))hideTip()});
$('mProfile').onclick=e=>{e.stopPropagation();if(infTip(e))return;if(e.target.closest('[data-showlim]'))return flipLimits();if(e.target.closest('[data-manage]')){openSettings(1,curProfile());return}if(e.target.closest('[data-refresh]')){api('limits/refresh',{}).catch(err=>oops(err.message));A.profiles.forEach(p=>p.reading=true);renderProfiles();return}if(e.target.closest('[data-any]')){closePops();return pickAny()}const t=e.target.closest('[data-prof]');if(!t)return;closePops();if(V.isNew){V.profile=t.dataset.prof;V.any=false;planSet();render();loadDefaults()}else{choose('profile',t.dataset.prof);renderComposer()}};
// The model menu's second step. What had the focus is out of sight then, so it goes to the step that came in.
const modelStep=on=>{const m=$('mModel');hideTip();m.offsetWidth;m.classList.toggle('st2',on);m.querySelector(on?'[data-mback]':'[data-mmore]')?.focus({preventScroll:true})};
// Pointing at an effort says what it does before you choose it.
{const say=v=>{const l=$('mModel').querySelector('.edl');if(l)l.innerHTML=effLine(v)},on=e=>{const b=e.target.closest('[data-e]');if(b)say(b.dataset.e)},off=e=>{if(e.target.closest('[data-e]'))say(shownEffort())};
  for(const [ev,f] of [['mouseover',on],['focusin',on],['mouseout',off],['focusout',off]])$('mModel').addEventListener(ev,f)}
$('mModel').onclick=e=>{e.stopPropagation();if(e.target.closest('[data-mmore]'))return modelStep(true);if(e.target.closest('[data-mback]'))return modelStep(false);
  if(e.target.closest('[data-usedef]'))return useDefault();
  if(e.target.closest('[data-mkdefm]')){const sm=shownModel(),se=shownEffort();return makeDefault({...(sm?{model:defValue(sm)}:{}),...(se?{effort:se}:{})})}
  const t=e.target.closest('[data-v]'),f=e.target.closest('[data-e]');
  if(t&&e.target.closest('[data-star]')){hideTip();return makeDefault({model:defValue(t.dataset.v,t.dataset.al)})}
  if(t){choose('model',t.dataset.v);if(t.classList.contains('old')){renderMenus();modelStep(false)}else closePops();renderComposer()}else if(f){choose('effort',f.dataset.e);hideTip();renderMenus();renderComposer()}};
$('mFrom').onclick=e=>{if(e.target.closest('[data-usedef]'))useDefault()};

const input=$('input');
// In a plan it is as tall as its text, and the page scrolls.
const grow=()=>{const s=$('scroll'),y=s.scrollTop,all=planEdits();input.style.height='auto';input.style.height=(all?input.scrollHeight:Math.min(220,input.scrollHeight))+'px';if(all)s.scrollTop=y};
addEventListener('resize',()=>{if(planEdits())grow()});
input.addEventListener('input',grow);
input.addEventListener('input',()=>{slSel=0;renderSlash()});
input.addEventListener('input',fitSend);
input.addEventListener('keydown',e=>{if(rwPickKey(e))return;if(slashKey(e))return;if(planKey(e))return;if(escEsc(e))return;
  if(e.key==='Tab'&&e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey){e.preventDefault();const l=modeList().map(x=>x[0]).filter(v=>v!=='bypassPermissions'),i=l.indexOf(shownMode());pickMode(l[(i+1)%l.length]);return}   // as in Claude Code
  if(e.key==='ArrowUp'&&!e.shiftKey&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&queued().length&&input.selectionStart===0&&input.selectionEnd===0){e.preventDefault();takeBack();return}
  // Ctrl Enter with nothing typed: the first message waiting in the queue goes now, as its Send now does
  if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&!e.isComposing&&!hasDraft()){const m=queued().find(m=>!m.tmp);if(m){e.preventDefault();if(V.qNow!==m.id)sendQueuedNow(m.id);return}}
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!isWorking()||hasDraft()||R?.target==='input')$('send').click()}});   // Enter never stops a turn
// Esc stops the turn, as in Claude Code, when nothing nearer takes it: a menu, dialog, card, the skill list, dictation, reading
// aloud, a find bar or another text field. What you typed stays. Whether anything was open is read before Esc closes it.
// Shift Esc stops also what the agent left running in the background, or only that once the turn is over.
let escHeld=false;
document.addEventListener('keydown',e=>{if(e.key==='Escape')escHeld=!!document.querySelector('.pop:not([hidden])')||!$('dim').hidden||!$('sdim').hidden||!$('lbx').hidden||!$('slash').hidden||!$('qcard').hidden||!!(R&&!R.done)},true);
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||e.repeat||e.defaultPrevented||escHeld||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
  const t=e.target;if(t.id!=='input'&&t.closest?.('input,textarea,select,[contenteditable="true"],#xt,#lgx'))return;
  if(!(isWorking()||e.shiftKey&&bgList().length)||isHome()||V.views[V.sel]==='term')return;
  e.preventDefault();if(e.shiftKey)stopAll();else api(`sessions/${V.sel}/stop`,{}).catch(err=>oops(err.message))});
$('send').onclick=async()=>{
  const b=$('send');
  if(R?.target==='input'){                                                 // still dictating: the message goes once it is written down
    if(b.classList.contains('queued'))return;
    const r=R,fin=stopVoice();b.classList.add('queued');b.dataset.tip='Sends once it is written down';b.dataset.tipK='';$('vtime').textContent='Writing it down, then sending…';
    await fin;b.classList.remove('queued');b.dataset.tip=b.dataset.i==='stop'?'Stop':'Send';b.dataset.tipK=b.dataset.i==='stop'?'Esc':'Enter';fitSend();
    if(r.err)return;                                                       // part of it was not written down: look it over first
  }else if(isWorking()&&!hasDraft()){try{await api(`sessions/${V.sel}/stop`,{})}catch(e){oops(e.message)}return}
  const text=input.value.trim();if(!text&&!V.att.length)return;
  const dk=draftKey(),to=V.isNew&&!V.plan&&V.toPlan;if(to)return boxPlan(to);
  if(V.isNew&&upFull()&&!V.boxGo){V.boxWarn=dk;boxWarn();return}   // the number you set is reached: Up next, or Start anyway
  V.boxGo=false;V.boxWarn=null;boxWarn();
  // The box empties at once; if the message could not be sent, what you wrote comes back.
  const att=V.att;V.att=[];input.value='';renderAtt();grow();fitSend();clearTimeout(dT);saveDrafts();   // gone from the other windows at once
  // One at a time: a message sent while the one before is still on its way goes right after it.
  const [full,files]=boxOut(text,att);
  const go=sendQ.then(()=>sendText(full,undefined,files));sendQ=go.catch(()=>{});
  if(await go)for(const a of att){if(a.url)URL.revokeObjectURL(a.url)}
  else draftBack(dk,text,att);
};
let sendQ=Promise.resolve(),qSeq=0;
const boxOut=(text,att)=>[[text,att.filter(a=>a.pt).map(a=>ptLine(a.pt)).join('\n')].filter(Boolean).join('\n\n'),att.filter(a=>!a.pt||a.data).map(({name,type,data,path})=>({name,type,data,path}))];
// Starting a session by hand always works; at the number set for Up next it says so first (design/round143.html).
const upFull=()=>!!A.up&&A.up.working>=A.up.cap,upBusy=()=>`${A.up.working} already working`;
function boxWarn(){
  const el=$('upWarn'),on=V.isNew&&V.boxWarn===draftKey()&&upFull();if(!on)V.boxWarn=null;el.hidden=!on;if(!on){el.innerHTML='';return}
  const h=`<span>${upBusy()}. One more uses your limits faster.</span>${planNow()?.q?'':'<button class="hbt q" data-boxq>Up next</button>'}<button class="hbt" data-boxgo>Start anyway</button>`;if(el._h!==h||!el.innerHTML)el.innerHTML=el._h=h}
$('upWarn').onclick=e=>{if(e.target.closest('[data-boxgo]')){V.boxGo=true;$('send').click()}else if(e.target.closest('[data-boxq]'))boxPlan('next')};
// What is in the box is planned instead of started: for soon, for later or in Up next. An opened plan goes to Up next as it is now.
async function boxPlan(to){
  if(V.busy)return;if(!V.project)return oops('Pick a project first.');
  if(R?.target==='input'){await stopVoice();if(!hasDraft())return}
  V.busy=true;oops('');const pid=V.plan,dk=draftKey(),text=$('input').value.trim(),att=V.att,[msg,attachments]=boxOut(text,att);
  const b={attachments,cwd:V.project,...planProf(),model:curModel(),effort:curEffort(),mode:V.pick.new?.mode||undefined};
  try{
    if(pid){planLeft(pid);await api(`plans/${pid}/queue`,{...b,text:msg})}
    else{const p=await api('plans',{...b,msg,when:to==='next'?'soon':to,queue:to==='next'});
      if(!A.plans.some(x=>x.id===p.id))A.plans.push({...p,name:p.title||msg.split('\n')[0].slice(0,80)||'New plan'});
      if(draftKey()===dk){V.att=[];$('input').value='';renderAtt();grow();fitSend();clearTimeout(dT);saveDrafts();delete V.pick.new;V.boxWarn=null;V.busy=false;
        if(PANE)return UP.planned(window,p.id,to,{text,cwd:b.cwd,att:att.map(({name,type,pic,data,path,pt})=>({name,type,pic,data,path,pt}))});
        V.toPlan=null;plFresh=p.id;setTimeout(()=>{plFresh=''},2500);if(PHONE){PT='sessions';render()}plansOpen()}}
  }catch(e){oops(e.message)}finally{V.busy=false;V.boxWarn=null;boxWarn()}
}

/* ---------- the queue: what you wrote while the agent works ---------- */
// It waits here until the agent finishes the step it is on. Until then it can be taken back (↑, or the pencil)
// to change it, or sent now, which cuts the step short.
const queued=()=>V.isNew?[]:[...(V.run?.queued||[]).filter(q=>!V.qGone.has(q.id)),...V.qLocal];
/* ---------- background work: a tray above the message box, and a side panel with each task's output ---------- */
const bgList=()=>V.isNew?[]:V.run?.bg||[];
const BGI={shell:'term',monitor:'eye',agent:'user'};
window.wwBackground=()=>[...A.sessions.filter(s=>s.bg).map(s=>({title:s.title,n:s.bg})),
  ...Object.entries(A.servers||{}).map(([top,h])=>[top,h.list.filter(s=>s.who==='workwood'&&s.state!=='exited').length]).filter(([,n])=>n).map(([top,n])=>({title:'Servers in '+top.split(/[\\/]/).pop(),n}))];   // asked by the window before it quits
const tkOf=t=>t.tool||t.id;                          // what the drawer knows a task by: the step that started it
const tkKey=()=>V.side==='tasks'&&!V.pv?V.task:null;
const bgOf2=k=>bgList().find(t=>t.id===k||t.tool===k);
// How far a script is, when it says so: "54 of 212 photos", "[3/12]", "40%".
function progressOf(t){const l=t?.last||'';let m=/(?:^|[\s([])(\d[\d,]*)\s*(?:of|\/)\s*(\d[\d,]*)(?=$|[\s)\],.:;])(?:\s+([a-z]+))?/i.exec(l);
  if(m){const a=+m[1].replace(/,/g,''),b=+m[2].replace(/,/g,'');if(b>1&&a<=b)return {p:a/b*100,a:m[1],of:`of ${m[2]}${m[3]?' '+m[3]:''}`}}
  m=/(?:^|[\s([])(\d{1,3})(?:\.\d+)?\s?%/.exec(l);return m&&+m[1]<=100?{p:+m[1],a:m[1]+'%',of:''}:null}
// A watcher's events as bars, green or red, when they read like test runs.
const runBad=x=>/\b[1-9]\d* (?:tests? )?(?:failed|failing|failures?|errors?)\b|\bFAIL(?:ED)?\b|✖/i.test(x),runGood=x=>/\b\d+ (?:tests? )?(?:passed|passing)\b|\bPASS(?:ED)?\b|✔/i.test(x);
const runsOf=x=>(x?.events||[]).filter(e=>runBad(e.x)||runGood(e.x));
const barsHtml=L=>`<span class="tbars">${L.slice(-14).map(e=>`<i class="${runBad(e.x)?'n':''}"></i>`).join('')}</span>`;
const scriptTile=(t,c='')=>`<span class="sgn ic ${c}">${svg(srvByTask().has(t.id)?'server':t.kind==='monitor'?'eye':'term')}</span>`;
const tkFace=(t,x,c='')=>t?.kind==='agent'||x?.group==='agent'?sign(x||{id:tkOf(t),count:t.steps,state:'bg'},c):scriptTile(t||{id:x.id,kind:x.group==='monitor'?'monitor':'shell'},c);
const tkViz=(t,x)=>{if(t?.kind==='agent'||x?.group==='agent')return x?laneEl(x.id):'<span></span>';
  const p=progressOf(t),R=runsOf(x);return p?`<span class="pgbar"><i style="width:${p.p.toFixed(1)}%"></i></span>`:R.length>1?barsHtml(R):'<span></span>'};
function bgRow(t,sel){
  const x=t.tool?stepById(t.tool):null,sv=srvByTask().get(t.id),fresh=t.kind==='monitor'&&t.events>(V.seenEv[t.id]||0);
  const sub=t.kind==='agent'?(x?helperSays(x):t.last||'Starting'):t.last||(t.kind==='monitor'?'No events yet':x?.cmd&&!x.what?'Background command':t.cmd||'');
  return `<div class="bt1 ${sel?'on':''}"><button class="go1" data-tk="${esc(tkOf(t))}">${tkFace(t,x)}<span class="x"><b>${esc(t.name)}</b><small>${fresh?'<i class="newev" data-tip="New event"></i>':''}${esc(sub)}</small></span>${tkViz(t,x)}${clockEl(t.start)}</button>${sv?portsEl(sv.ports,1):''}<button class="hbt sm" data-bgstop="${esc(t.tool||t.id)}">Stop</button></div>`;
}
const noClock=h=>h.replace(/(data-from="\d+">)[^<]*/g,'$1');   // a clock's text alone is no reason to draw again
function renderTray(){
  const l=bgList(),link=srvByTask(),tr=$('tray'),any=l.length;
  renderServe();renderServers();
  if(V.side==='tasks'&&!any&&!tkStep()&&!srvTask()){V.side=null;renderPanel()}
  // What the agent itself runs in the background, on top of the message box: a line that opens to a row per task, each
  // opening its drawer. Servers have places of their own (Serve in ⋮ and its list, and the Servers page).
  tr.hidden=!l.length;tr.classList.toggle('open',!tr.hidden&&V.trayOpen);
  const ports=[...new Set([...link.values()].flatMap(s=>s.ports))];
  const h=tr.hidden?'':`<div class="tl"><button data-tray aria-expanded="${!!V.trayOpen}"><span class="stk">${l.slice(0,4).map(t=>tkFace(t,t.tool?stepById(t.tool):null)).join('')}</span><b>${l.length} running</b><span class="tnm">${V.trayOpen?'':esc(l.map(t=>t.name).join(' · '))}</span>${svg(V.trayOpen?'chev-d':'chev-u')}</button>${V.trayOpen?'':portsEl(ports,PHONE?1:3)}${l.length>1?`<button class="hbt sm" data-bgall data-tip="Stop what the agent left running" data-tip-d="Servers Workwood started run on.">Stop all</button>`:''}</div>${V.trayOpen?`<div class="tasks">${l.map(t=>bgRow(t,tkKey()===tkOf(t)||tkKey()===t.id)).join('')}</div>`:''}`;
  if(tr._h!==noClock(h)){const at=tr.querySelector('.tasks')?.scrollTop||0;tr._h=noClock(h);tr.innerHTML=h;const T=tr.querySelector('.tasks');if(T)T.scrollTop=at}
  if(V.side==='tasks'&&!V.pv)renderTasks();
  drawLanes();fillBgLeft();
}
// Stopping a turn stops only the turn: under its Interrupted, until you or the agent write again, a line says what the agent
// left running in the background, with Stop them too. Shift Esc stops the turn and all of it at once; the tray has Stop all.
function stopAll(){return api(`sessions/${V.sel}/stop`,{all:true}).catch(err=>oops(err.message))}
$('thread').addEventListener('click',e=>{const b=e.target.closest('[data-bgall]');if(!b)return;e.stopPropagation();b.disabled=true;stopAll()});
function fillBgLeft(){const n=bgList().length;
  for(const el of document.querySelectorAll('[data-bgleft]')){const ix=+el.dataset.bgleft,on=n&&!busy()&&V.items[ix]?.text==='Interrupted'&&!V.items.slice(ix+1).some(x=>x.kind==='user'||x.kind==='assistant');
    el.innerHTML=on?`${plural(n,'task')} still running in the background<button class="mini stop" data-bgall data-tip="Stop them" data-tip-k="Shift Esc">${svg('stop')}Stop ${n>1?'them':'it'} too</button>`:''}}
/* ---------- servers (design/round117.html): what a folder's Procfile lists and what else runs in it, whoever started it ----------
   A server belongs to its folder (a project's own, or a worktree), not to a turn or a session. The same row stands for it
   everywhere: the list under Serve in a session's header, the card where the agent served, and the Servers page, which
   has every folder by project. A press on a row opens its drawer: in a session, in the panel; on the page, beside the list. */
const srvHere=()=>V.isNew||!V.place?.top?null:A.servers?.[V.place.top]||null;
const srvList=()=>srvHere()?.list||[];
const srvByTask=()=>{const m=new Map();for(const s of srvList())if(s.task?.sessionId===V.sel)m.set(s.task.id,s);return m};   // started by this session's agent: shown on its command's row
const portEl=(p,live=true)=>`<a class="prt${live?' live':''}" href="${portHref(p)}" target="_blank" rel="noopener" data-tip="Open ${PHONE?location.hostname:'localhost'}:${p}">:${p}${svg('ext')}</a>`;
// a few ports, then how many more (one on the phone, where the row is narrow)
const portsEl=(ps,max=PHONE?1:4)=>ps.slice(0,max).map(p=>portEl(p)).join('')+(ps.length>max?`<span class="prt n" data-tip="${esc(ps.slice(max).map(p=>':'+p).join(' '))}">+${ps.length-max}</span>`:'');
const srvAll=()=>Object.entries(A.servers||{}).flatMap(([top,h])=>h.list.map(s=>({...s,top,root:h.root||top})));
const srvUp=s=>s.state!=='exited';
const srvSess=s=>{const id=s.task?.sessionId||s.by;return id&&A.sessions.find(x=>x.id===id)||null};
const baseName=p=>String(p||'').split(/[\\/]/).filter(Boolean).pop()||String(p||'');
const srvBusy=new Map();   // pressed, not answered yet: a server's key -> 'start' or 'end'
// What a server is known by here: its folder and name when Workwood can start it, so a row and its drawer outlive a restart.
const srvKey=s=>s.who==='workwood'||s.off?'n:'+s.top+'|'+s.name:s.id;
// A folder's servers in the order it lists them, those not running too. `st`: run, start (not up yet), end (stopping),
// err (stopped with an error), stop (ended by itself), off.
function srvItems(top){
  const h=A.servers?.[top];if(!h)return [];
  const c=h.conf,names=c?.names||[],has=new Set(h.list.flatMap(s=>s.lines||[])),own={top,root:h.root||top};
  const l=h.list.filter(s=>!s.setup).map(s=>({...s,...own,st:s.state==='exited'?(s.code?'err':'stop'):s.starting?'start':'run'}))
    .concat(names.flatMap((name,i)=>has.has(name)?[]:[{...own,off:true,name,st:'off',cmd:c.cmds[i],ports:[],kids:[],lines:[name],restart:true,port:c.from?c.from+i:null}]));
  for(const s of l){s.key=srvKey(s);const b=srvBusy.get(s.key);if(b==='end'&&(s.st==='run'||s.st==='start')||b==='start'&&s.st!=='run')s.st=b}
  const at=s=>names.indexOf(s.lines?.[0]);
  return l.map((s,i)=>[s,i]).sort(([a,i],[b,j])=>at(a)-at(b)||i-j).map(([s])=>s)}
const srvEvery=()=>Object.keys(A.servers||{}).flatMap(srvItems);
const srvAt=key=>srvEvery().find(s=>s.key===key)||null;
// A folder's setup: '' (none, or done), 'need' (runs with the first start), 'doing', or 'fail'.
const srvSetupRow=top=>A.servers?.[top]?.list.find(s=>s.setup);
const srvSetup=top=>{const s=srvSetupRow(top),c=A.servers?.[top]?.conf;return s?(srvUp(s)?'doing':'fail'):c?.setup&&!c.done?'need':''};
const srvFolder=(top,root)=>top===root?'Main folder':baseName(top);
const srvUsers=top=>A.sessions.filter(x=>!x.done&&(sessTop(x)===top||(A.servers?.[top]?.list||[]).some(s=>srvUp(s)&&srvSess(s)?.id===x.id)));
// Left running by sessions that are done: used by none in the sidebar, and not yours from a terminal.
const srvUnused=()=>srvEvery().filter(s=>s.st==='run'&&s.who!=='you'&&!srvUsers(s.top).length);
const srvPort=s=>s.ports[0]||(s.st!=='run'&&s.port&&(/\bPORT\b/.test(s.cmd||'')||s.name===A.servers?.[s.top]?.conf?.open)?s.port:null);
const srvWho=s=>s.who==='you'?'by you, in a terminal':s.who==='agent'?'by the agent':s.who==='workwood'?'by Workwood':'';
const srvAge=t=>{const m=Math.floor((Date.now()-t)/60000);return m<1?'just now':m<60?m+'m':m<1440?Math.floor(m/60)+'h'+(m%60?' '+m%60+'m':''):Math.floor(m/1440)+'d'};
const SRVST={run:'Running',start:'Starting…',end:'Stopping…',err:'Stopped with an error',stop:'Stopped',off:'Not running'};
// Draws `h` into `el` by changing only what differs, so a picture of a page is not loaded again and the place stays.
function morph(el,h){const t=document.createElement('template');t.innerHTML=h;const kids=(a,b)=>{
    const B=[...b.childNodes];let x=a.firstChild;
    for(const y of B){
      const k=y.dataset?.k;if(k&&x?.dataset?.k!==k){const f=[...a.children].find(c=>c.dataset.k===k);if(!f){a.insertBefore(y,x||null);continue}while(x&&x!==f){const n=x.nextSibling;x.remove();x=n}}
      if(!x){a.append(y);continue}
      const nx=x.nextSibling;
      if(x.nodeType!==y.nodeType||x.nodeName!==y.nodeName||x.dataset?.k!==y.dataset?.k)x.replaceWith(y);
      else if(x.nodeType===3){if(x.data!==y.data)x.data=y.data}
      else if(!x.isEqualNode(y)){
        for(const {name} of [...x.attributes])if(!y.hasAttribute(name)&&!(x.nodeName==='IFRAME'&&name==='style'))x.removeAttribute(name);
        for(const {name,value} of y.attributes)if(x.getAttribute(name)!==value)x.setAttribute(name,value);
        if(!('keep' in x.dataset))kids(x,y)}
      x=nx}
    while(x){const n=x.nextSibling;x.remove();x=n}};
  kids(el,t.content)}

/* ---------- a server's row ---------- */
const srvPage=s=>s.page&&s.st==='run'&&!PHONE;   // its front page, small; the phone has the mark alone
const srvFrame=s=>`<iframe src="${portHref(s.ports[0])}" loading="lazy" tabindex="-1" aria-hidden="true" sandbox="allow-scripts allow-same-origin" title=""></iframe>`;
const srvPic=s=>srvPage(s)?`<span class="sv-pic">${srvFrame(s)}</span>`:`<span class="sv-pic no" style="--h:${hueOf(baseName(s.root))}">${svg('server')}</span>`;
const srvTag=(s,who=true)=>`<span class="sv-st ${s.st}"><i></i><span>${SRVST[s.st]}${who&&s.st==='run'&&srvWho(s)?' · '+srvWho(s):''}</span></span>`;
// `where`: 'page' (its age, Restart and Stop too), 'far' (another folder's: which one), or in its own folder's list
function srvRow(s,where=''){
  const p=srvPort(s),run=s.st==='run',busy=s.st==='start'||s.st==='end',pg=where==='page',on=pg?V.srvSel===s.key:tkKey()==='s:'+s.key,doing=srvSetup(s.top)==='doing';
  const open=run&&s.ports[0]?`<a class="hbt sm q" href="${portHref(s.ports[0])}" target="_blank" rel="noopener">Open</a>`:'';
  return `<div class="sv-row ${on?'on':''}" data-k="${esc(s.key)}"><button class="sv-go" data-srvd="${esc(s.key)}" ${on?'aria-pressed="true"':''}>${srvPic(s)}<span class="x"><b>${esc(s.name)}${p?` <span class="pt">:${p}</span>`:''}</b>${where==='far'?`<span class="sv-st run"><i></i><span>${esc(baseName(s.root)+(s.top===s.root?'':' · '+baseName(s.top)))}</span></span>`:srvTag(s)}</span></button>${pg&&run?`<small class="sv-age">${srvAge(s.start)}</small>`:''}${open}`
    +(pg&&(run||s.st==='start')?`${run&&s.restart?`<button class="ib" data-srvre="${esc(s.key)}" aria-label="Restart ${esc(s.name)}" data-tip="Restart">${svg('refresh')}</button>`:'<span class="sv-gap"></span>'}<button class="ib" data-srvstop="${esc(s.key)}" aria-label="Stop ${esc(s.name)}" data-tip="Stop">${svg('stopo')}</button>`:'')
    +(run||busy||doing?'':s.restart?`<button class="hbt sm q" data-srvgo="${esc(s.key)}">${s.st==='err'?'Start again':'Start'}</button>`:`<button class="hbt sm q" data-srvstop="${esc(s.key)}">Clear</button>`)+'</div>'}
const srvName=(top,root)=>`<span class="sv-fn">${svg(top===root?'folder':'tree')}<b>${esc(srvFolder(top,root))}</b></span>`;
// What the first start in a folder does before its servers: said beforehand, shown while it runs, and why when it failed.
function srvSetupHtml(top){
  const k=srvSetup(top),s=srvSetupRow(top),h=A.servers[top],err=h.conf?.error;
  return (err?`<div class="sv-err"><b>Its list of servers could not be read</b>${esc(err.replace(/^Workwood could not read /,''))}</div>`:'')
    +(k==='need'?`<p class="sv-note">First time ${top===h.root?'here':'in this worktree'}: its setup runs once, then they start.</p>`
    :k==='doing'?`<div class="sv-set" role="status"><i class="spin"></i><span><b>Setting up ${top===h.root?'this folder':'this worktree'}</b><small>Only the first time.</small></span><button class="hbt sm q" data-srvsetx="${esc(top)}">Stop</button></div>`
    :k==='fail'?`<div class="sv-err"><b>The setup failed</b>${esc(s.why||'It ended with code '+s.code+'.')}<div class="sv-act"><button class="hbt pri" data-srvserve="${esc(top)}">Try again</button><button class="hbt" data-srvfixs="${esc(top)}">Ask the agent to fix it</button></div></div>`:'')}
// A folder's own button: Serve while nothing in it runs, Stop all while more than one does.
function srvFolderBtn(top,l,pri){
  const on=l.filter(s=>s.st==='run'||s.st==='start'),can=l.filter(s=>s.off||s.st==='err'||s.st==='stop'),k=srvSetup(top);
  return on.length>1&&k!=='doing'?`<button class="hbt sm q" data-srvstopall="${esc(top)}">Stop all</button>`
    :!on.length&&can.some(s=>s.restart)&&k!=='doing'&&k!=='fail'&&!l.some(s=>s.st==='end')?`<button class="hbt sm ${pri?'pri':''}" data-srvserve="${esc(top)}">${svg('play')}${can.length>1&&pri?'Serve all':'Serve'}</button>`:''}

/* ---------- in a session: Serve and its list ---------- */
// One press on Serve, in ⋮ or pinned to the header, starts all the folder lists; the arrow in its row opens the list, to
// start one. While they run it opens the list, and its row has the first one's port; it says so too while they start, or
// when one stopped with an error.
let SRVB=null;
function renderServe(){
  const b=$('bServe'),top=V.isNew?null:V.place?.top,l=top?srvItems(top):[],far=srvAll().some(s=>srvUp(s)&&s.top!==top),was=JSON.stringify(SRVB);
  if(V.isNew||!l.length&&!srvSetup(top)&&!far){SRVB=null;if(!$('srvpop').hidden)$('srvpop').hidden=true}
  else{
    const k=top?srvSetup(top):'',on=l.filter(s=>s.st==='run'),up=on.find(s=>s.ports.length),err=k==='fail'||l.some(s=>s.st==='err'),go=k==='doing'||l.some(s=>s.st==='start'),serve=!!l.length&&!on.length&&!err&&!go;
    SRVB={serve,go,err,on:on.length,name:serve?'Serve':'Servers',meta:go?(k==='doing'?'Setting up':'Starting'):up?`:${up.ports[0]}${on.length>1?` +${on.length-1}`:''}`:'',
      tip:serve?'Start '+l.map(s=>s.name).join(', ').replace(/, ([^,]*)$/,' and $1'):err?'Servers: one stopped with an error':on.length?plural(on.length,'server')+' running here':'Servers'};
    const open=!$('srvpop').hidden,h=(go?'<i class="spin"></i>':svg(serve?'play':'server'))+srvDot();
    b.dataset.do=serve?'serve':'list';if(b._h!==h){b._h=h;b.innerHTML=h}
    b.dataset.tip=open?'':SRVB.tip;b.dataset.tipD=open||go?'':SRVB.meta;b.classList.toggle('on',open);b.setAttribute('aria-expanded',open);
  }
  if(was!==JSON.stringify(SRVB)){applyPins();if(!$('hmenu').hidden)hMenuPaint()}
}
const srvDot=()=>SRVB&&(SRVB.on||SRVB.err)?`<i class="sv-dot ${SRVB.err?'err':''}"></i>`:'';
function srvPopOpen(){closePops();hideTip();$('srvpop').hidden=false;srvPopPaint();renderServe()}
function srvPopPaint(){
  const m=$('srvpop'),top=V.isNew?null:V.place?.top,h=top&&A.servers?.[top],l=h?srvItems(top):[],far=srvEvery().filter(s=>s.top!==top&&s.st==='run');
  morph(m,(l.length||h?.conf?.error?`<div class="sv-ph">${srvName(top,h.root)}<span class="gap"></span>${srvFolderBtn(top,l,true)}</div>${srvSetupHtml(top)}${l.map(s=>srvRow(s)).join('')}`:'<p class="sv-note top">This folder lists no servers.</p>')
    +(far.length?`<div class="sv-lb">Running elsewhere</div>${far.slice(0,3).map(s=>srvRow(s,'far')).join('')}`:'')
    +`<button class="sv-all" data-srvpage>${svg('server')}<span>All servers</span><small>${srvAll().filter(s=>srvUp(s)&&!s.setup).length} running</small></button>`);
  const at=[$('bServe'),$('bMore')].find(x=>x.offsetParent)||$('box'),r=at.getBoundingClientRect(),up=r.top>innerHeight/2;
  m.style.maxHeight=(up?r.top:innerHeight-r.bottom)-14+'px';
  m.style.left=Math.max(8,Math.min(at===$('bMore')?r.left:r.right-m.offsetWidth,innerWidth-m.offsetWidth-8))+'px';m.style.top=(up?Math.max(8,r.top-m.offsetHeight-6):r.bottom+6)+'px';
}
$('bServe').onclick=()=>{if($('bServe').dataset.do==='serve')return srvServe(V.place.top);$('srvpop').hidden?srvPopOpen():(closePops(),renderServe())};
/* Where the agent served (`workwood serve`): one line above that turn's answer, with the folder's servers as they are now
   (design/round148.html). There is one in a conversation, at the last turn that had news: servers it started, on which
   ports, or one it left stopped. A turn that only restarts them ends as it began and leaves the line where it was, and
   the turn in progress (from `since`) has none. Returns the last steps of that turn. */
const SERVED=/(^|[;&|\n]\s*)workwood\s+serve(?!\s+(--status|--logs|--stop))\b/,UNSERVED=/(^|[;&|\n]\s*)workwood\s+serve\s+--stop\b/;
function servedIn(since=Infinity){
  let at=null,steps=null,was='',served=false,bad=false;const now=new Map();   // name -> what `workwood serve` last said of it
  const end=()=>{const is=[...now].map(x=>x.join(' ')).sort().join('\n');if(served&&(at==null||is!==was||bad))at=steps;was=is;steps=null;served=bad=false};
  for(let i=0;i<V.items.length&&i<=since;i++){const it=V.items[i];
    if(it.kind==='user'||it.kind==='done'||it.kind==='note'){end();continue}
    if(it.kind!=='tools')continue;steps=it.n;
    for(const x of it.tools){
      if(!x.cmd?.includes('workwood'))continue;const on=SERVED.test(x.cmd);if(!on&&!UNSERVED.test(x.cmd))continue;
      let said=false;
      for(const l of (x.out||'').split('\n')){
        const off=/^Stopped (.+)\.$/.exec(l),m=/^(\S+): (?:up at \S+:(\d+)|(running)|exited with code -?\d+|not listening on \d+ yet)$/.exec(l);
        if(off)for(const n of off[1].split(', '))now.delete(n);
        else if(m){said=true;now.set(m[1],m[2]||m[3]||'bad')}}
      if(on&&(said||x.state!=='bad'))served=true;
      if(on&&said)bad=[...now.values()].includes('bad')}}
  if(since===Infinity)end();
  return at}
const SVO=new Set();   // the sessions whose line is open
function srvLinePaint(){const el=$('thread').querySelector('.sv-line');if(!el)return;const top=V.place?.top,h=top&&A.servers?.[top],l=h?srvItems(top):[];
  el.hidden=!l.length;if(!l.length)return;
  const open=SVO.has(V.sel),is=(...k)=>l.filter(s=>k.includes(s.st)),up=is('run'),go=is('start'),err=is('err'),on=[...up,...go],max=3;
  const port=s=>{const p=s.st==='run'&&s.ports[0];return p?`<a class="pt" href="${portHref(p)}" target="_blank" rel="noopener" data-tip="Open ${PHONE?location.hostname:'localhost'}:${p}">:${p}</a>`:''};
  const again=s=>s.restart&&srvSetup(top)!=='doing'?`<button class="hbt sm q" data-srvgo="${esc(s.key)}">${s.st==='err'?'Start again':'Start'}</button>`:'';
  const few=err.length?(on.length||''):on.length>1?'+'+(on.length-1):'';   // where it is narrow: one server, or how many beside the one that stopped
  const sum=on.slice(0,max).map((s,i)=>`<span class="${i||err.length?'wide':''}"><span>${esc(s.name)}</span>${port(s)}</span>`).join('')+(on.length>max?`<span class="wide n">+${on.length-max}</span>`:'')+(few?`<span class="few n">${few}</span>`:'')
    +(err.length>1?`<span class="bad">${err.length} stopped</span>`:err.map(s=>`<span class="bad"><span>${esc(s.name)} stopped</span></span>`).join(''));
  morph(el,`<div class="sl-top"><button class="sl-go" data-svline aria-expanded="${open}" aria-label="Servers in ${esc(srvFolder(top,h.root))}"></button>${svg('server')}<b>${go.length?'Starting':up.length?'Serving':'Not running'}</b><small class="wide">${esc(srvFolder(top,h.root))}</small><span class="sl-it">${open?'':sum}</span>${!open&&err.length===1?again(err[0]):''}${svg(open?'chev-u':'chev-d')}</div>`
    +(open?`<div class="sl-rows">${l.map(s=>`<div class="sl-r ${tkKey()==='s:'+s.key?'on':''}" data-k="${esc(s.key)}"><button class="sl-go" data-srvd="${esc(s.key)}" aria-label="${esc(s.name)}"></button><span class="sv-st ${s.st}"><i></i></span><span class="nm"><b>${esc(s.name)}</b>${port(s)}</span><small class="${s.st==='err'?'bad':''}">${s.st==='err'?esc('Stopped: '+(s.why||'it ended with code '+s.code)):SRVST[s.st]}</small>${s.st==='run'?(s.ports[0]?`<a class="hbt sm q" href="${portHref(s.ports[0])}" target="_blank" rel="noopener">Open</a>`:''):s.st==='start'||s.st==='end'?'':again(s)}</div>`).join('')}</div>`:''))}
$('thread').addEventListener('click',e=>{if(!e.target.closest('[data-svline]'))return;SVO.has(V.sel)?SVO.delete(V.sel):SVO.add(V.sel);srvLinePaint()});

/* ---------- the drawer ---------- */
function srvSheet(el,s){
  const run=s.st==='run',busy=s.st==='start'||s.st==='end',p=srvPort(s),us=srvUsers(s.top),own=s.who==='workwood',st=srvSess(s),doing=srvSetup(s.top)==='doing';
  const row=(k,v)=>`<dt>${k}</dt><dd>${v}</dd>`;
  if(el.dataset.srv!==s.key){el.dataset.srv=s.key;el.innerHTML='';clearTimeout(el._t)}
  morph(el,`<header><small>Server</small><span class="gap"></span><button class="ib" data-srvx aria-label="Close" data-tip="Close">${svg('x')}</button></header>
    <div class="scr"><div class="hero2 sv-hero" style="--h:${hueOf(baseName(s.root))}"><div class="tp2">${tile(baseName(s.root))}</span><div><h2>${esc(s.name)}</h2><div class="mt2">${srvTag(s,false)}${run?`<span>${srvAge(s.start)}</span>`:''}<span>${esc(baseName(s.root))}</span></div></div></div>
      <div class="sv-act">${busy?`<button class="hbt" disabled>${SRVST[s.st]}</button>${s.st==='start'&&s.id?`<button class="hbt" data-srvstop="${esc(s.key)}">Stop</button>`:''}`
        :run?`${s.ports[0]?`<a class="hbt pri" href="${portHref(s.ports[0])}" target="_blank" rel="noopener">${svg('ext')}Open</a>`:''}${s.restart?`<button class="hbt" data-srvre="${esc(s.key)}">Restart</button>`:''}<button class="hbt" data-srvstop="${esc(s.key)}">Stop</button>`
        :`${s.restart&&!doing?`<button class="hbt pri" data-srvgo="${esc(s.key)}">${s.st==='err'?'Start again':'Start'}</button>`:''}${s.st==='err'?`<button class="hbt" data-srvfix="${esc(s.key)}">Ask the agent to fix it</button>`:''}${s.id&&!s.restart?`<button class="hbt" data-srvstop="${esc(s.key)}">Clear</button>`:''}`}</div>
      ${srvPage(s)?`<a class="sv-shot" href="${portHref(s.ports[0])}" target="_blank" rel="noopener" aria-label="Open the page"><span class="adr"><u></u><u></u><u></u><span>localhost:${s.ports[0]}</span></span><span class="ht">${srvFrame(s)}</span></a>`:''}</div>
    <div class="bdy2">${s.st==='err'?`<div class="sv-err"><b>It stopped</b>${esc(s.why||'It ended with code '+s.code+'.')}</div>`:''}
      <h3>Output</h3>${own?'<pre class="tko" data-keep data-srvout></pre>':`<p class="askd">${s.off?'Nothing yet. It shows here once it runs.':s.who==='agent'?'Its output is with the agent’s command that started it.':'Its output is in the terminal you started it from.'}</p>`}
      <h3>About</h3><dl class="sv-facts">${run&&p?row('Address',s.ports.map(x=>`<a href="${portHref(x)}" target="_blank" rel="noopener">http://${PHONE?location.hostname:'localhost'}:${x}</a>`).join('<br>')):''}${run?row('Started',(srvWho(s).replace(/^b/,'B')||'')+(st&&s.who!=='you'?`, for <button data-srvsess="${esc(st.id)}">${esc(st.title)}</button>`:'')):''}${row('Command',`<code>${esc(s.cmd)}</code>`)}${row('Folder',`<span data-tip-path="${esc(s.top)}">${esc(baseName(s.root))}, ${s.top===s.root?'main folder':'worktree '+esc(baseName(s.top))}</span>`)}${s.kids?.length?row('Runs with it',s.kids.map(k=>esc(k.name)+(k.ports.length?' :'+k.ports.join(' :'):'')).join(', ')):''}${row('Used by',us.length?us.map(x=>`<button data-srvsess="${esc(x.id)}">${esc(x.title)}</button>`).join(''):'No session')}</dl></div></div>`);
  fitThumbs();
  const id=own?s.id+'|'+s.start:'';if(el._o===id&&el._s===s.key)return;el._o=id;el._s=s.key;clearTimeout(el._t);if(!own)return;
  // what it printed, read again every moment while the drawer shows it
  const pull=async()=>{const out=el.querySelector('[data-srvout]');if(el._o!==id||!out||!el.offsetParent){if(el._o===id)el._o=null;return}
    try{const d=await api(`servers/output?top=${encodeURIComponent(s.top)}&id=${encodeURIComponent(s.id)}`),sc=el.querySelector('.scr'),end=sc.scrollTop>0&&sc.scrollTop+sc.clientHeight>=sc.scrollHeight-12,x=`$ ${s.cmd}\n${d.text||'Nothing printed yet.'}`;
      if(el._o===id&&out.textContent!==x){out.textContent=x.length>60000?'…'+x.slice(-60000):x;if(end)sc.scrollTop=sc.scrollHeight}}catch{}
    if(el._o===id)el._t=setTimeout(pull,1500)};
  pull();
}

/* ---------- the Servers page ---------- */
function srvPageOpen(key){if(PANE)UP.over(window,true);closePops();hideTip();V.srvErr='';V.page='servers';V.srvSel=typeof key==='string'?key:null;renderList();renderServers();$('srvpg').focus()}
function srvPageOff(){V.page=null;V.srvSel=null;if(PANE)UP.over(window,!$('panel').hidden);renderList();renderServers()}
const NUMW=['No','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve'],numW=n=>NUMW[n]||String(n);
function srvPagePaint(){
  const pg=$('srvpg'),all=srvEvery(),up=all.filter(s=>s.st==='run').length,er=all.filter(s=>s.st==='err').length+Object.keys(A.servers||{}).filter(t=>srvSetup(t)==='fail').length,un=srvUnused(),order=A.prefs?.projectOrder||[];
  const at=r=>{const i=order.indexOf(r);return i<0?1e6:i},byRoot=new Map();
  for(const [top,h] of Object.entries(A.servers||{})){const l=srvItems(top),r=h.root||top;if(!l.length&&!srvSetup(top)&&!h.conf?.error)continue;if(!byRoot.has(r))byRoot.set(r,[]);byRoot.get(r).push([top,l])}
  const roots=[...byRoot.keys()].sort((a,b)=>at(a)-at(b)||baseName(a).localeCompare(baseName(b)));
  const rank=([top,l])=>l.some(s=>s.st==='err')||srvSetup(top)==='fail'?0:l.some(s=>s.st!=='off')?1:2;
  const used=top=>{const u=srvUsers(top);return u.length?`<button data-srvsess="${esc(u[0].id)}">${esc(u[0].title)}</button>${u.length>1?`<small data-tip="${esc(u.slice(1).map(x=>x.title).join('\n'))}">and ${u.length-1} more</small>`:''}`:'<small>No session uses it</small>'};
  const card=([top,l])=>`<section class="sv-fc" data-k="${esc(top)}"><header>${srvName(top,A.servers[top].root||top)}<span class="us">${used(top)}</span><span class="gap"></span>${srvFolderBtn(top,l)}</header>${srvSetupHtml(top)}${l.map(s=>srvRow(s,'page')).join('')}</section>`;
  // projects in the sidebar that list none: a line each, at the end
  const none=[...new Set(A.sessions.filter(s=>!s.done&&s.root&&s.root!==A.plain&&s.root!==A.home&&!byRoot.has(s.root)).map(s=>s.root))].sort((a,b)=>at(a)-at(b));
  morph(pg.querySelector('.sv-wrap'),`<div class="sv-h"><h1>${up?`${numW(up)} server${up>1?'s':''} running`:'No servers running'}${er?`, ${numW(er).toLowerCase()} stopped with an error`:''}</h1>${un.length?`<button class="hbt" data-srvun data-tip="Stop what no session uses any more" data-tip-d="${esc(un.map(s=>s.name+' in '+baseName(s.root)+(s.top===s.root?'':' · '+baseName(s.top))).join('\n'))}">Stop ${un.length} unused</button>`:''}</div>${V.srvErr?`<div class="sv-err" role="alert">${esc(V.srvErr)}</div>`:''}`
    +roots.map(r=>`<div class="sv-pj" data-k="${esc(r)}"><h2>${tile(baseName(r),'s')}</span>${esc(baseName(r))}</h2>${byRoot.get(r).map((x,i)=>[x,i]).sort(([a,i],[b,j])=>rank(a)-rank(b)||(b[0]===r)-(a[0]===r)||i-j).map(([x])=>card(x)).join('')}</div>`).join('')
    +(none.length?`<div class="sv-pj" data-k="none"><h2>No servers listed yet</h2><section class="sv-fc">${none.map(r=>`<div class="sv-no" data-k="${esc(r)}">${tile(baseName(r),'s')}</span><b>${esc(baseName(r))}</b><button class="hbt sm q" data-srvask="${esc(r)}">Ask an agent to list them</button></div>`).join('')}</section></div>`:'')
    +(roots.length||none.length?'':'<p class="sv-note">Servers show here once you have a project.</p>'));
  const d=$('svP'),s=V.srvSel&&srvAt(V.srvSel);if(V.srvSel&&!s)V.srvSel=null;d.hidden=!s;pg.classList.toggle('two',!!s);if(s)srvSheet(d,s);else d._o=null;
}
// Called whenever something changes: the sidebar's row, and what shows servers now.
function renderServers(){
  const b=$('bServers'),all=srvEvery(),up=all.filter(s=>s.st==='run'||s.st==='start').length,err=all.some(s=>s.st==='err')||Object.keys(A.servers||{}).some(t=>srvSetup(t)==='fail');
  b.hidden=!A.sessions?.length&&!all.length&&V.page!=='servers';b.classList.toggle('on',V.page==='servers');
  const h=(err?'<i class="dot" data-tip="One stopped with an error"></i>':'')+(up||'');if($('srvN')._h!==h){$('srvN')._h=h;$('srvN').innerHTML=h}
  b.dataset.tip='Servers'+(up?': '+up+' running':'');
  if(!$('srvpop').hidden)srvPopPaint();
  srvLinePaint();
  renderPlans();$('srvpg').hidden=V.page!=='servers';$('main').classList.toggle('onpage',!!V.page);
  if(V.page==='servers')srvPagePaint();renderGames();
}
setInterval(()=>{if(A.ready)renderServers()},60000);   // how long each has run

/* ---------- starting and stopping ---------- */
// said on the page while it covers the place where messages show
let srvET;
function srvSay(m){if(V.page!=='servers')return oops(m);V.srvErr=m;srvPagePaint();clearTimeout(srvET);srvET=setTimeout(()=>{V.srvErr='';if(V.page==='servers')srvPagePaint()},10000)}
const srvDraw=()=>{renderServe();renderServers();if(V.side==='tasks'&&!V.pv)renderTasks()};
async function srvDo(keys,what,f){
  for(const k of keys)srvBusy.set(k,what);srvDraw();
  try{await f()}catch(e){if(!/^The setup \(/.test(e.message))srvSay(e.message)}   // a failed setup has a card of its own
  finally{for(const k of keys)srvBusy.delete(k);srvDraw()}
}
const srvFor=top=>!V.isNew&&top===V.place?.top?V.sel:null;   // the session they are started from
// Starts all a folder lists that do not run, or the ones named. From a session its list opens, to show how it goes.
function srvServe(top,names=null){
  if(!A.servers?.[top]?.conf)return;const l=srvItems(top).filter(s=>s.st!=='run'&&s.st!=='start'&&(!names||names.includes(s.name)));
  const p=srvDo(l.map(s=>s.key),'start',()=>api('servers/start',{top,names,sessionId:srvFor(top)}));
  if(V.page!=='servers'&&!V.isNew&&V.place?.top===top)srvPopOpen();
  return p}
const srvRestart=s=>{const k='n:'+s.top+'|'+(s.lines?.[0]||s.name);   // one an agent or you started comes back as Workwood's
  if(V.srvSel===s.key)V.srvSel=k;if(V.task==='s:'+s.key)V.task='s:'+k;
  return srvDo([s.key,k],'start',()=>api('servers/restart',{top:s.top,id:s.id,sessionId:srvFor(s.top)}))};
// Stops them at once; those you started in a terminal only after a question.
function srvStop(l,el){
  l=l.filter(s=>s.id);if(!l.length)return;const mine=el?l.filter(s=>s.who==='you'&&srvUp(s)):[];
  if(!mine.length){$('srvm').hidden=true;return srvDo(l.map(s=>s.key),'end',async()=>{
    const bad=(await Promise.all(l.map(s=>api('servers/stop',{top:s.top,id:s.id}).then(()=>null,e=>e.message)))).filter(Boolean);if(bad.length)throw new Error(bad[0])})}
  const m=$('srvm'),kids=mine.flatMap(s=>s.kids||[]).map(k=>k.name),and=x=>x.join(', ').replace(/, ([^,]*)$/,' and $1'),back=mine.every(s=>s.restart);
  hideTip();m.innerHTML=`<b>Stop ${l.length>1?plural(l.length,'server'):esc(l[0].name)}?</b><p>You started ${l.length>1?esc(and(mine.map(s=>s.name))):'it'} in a terminal${back?'.':`, so Workwood can’t start ${mine.length>1?'them':'it'} again.`}${kids.length?` ${esc(and(kids))} stop${kids.length>1?'':'s'} with it.`:''}</p><div class="sv-act"><button class="hbt pri" data-srvyes>Stop</button><button class="hbt" data-srvno>Cancel</button></div>`;
  m._l=l;m.hidden=false;const r=el.getBoundingClientRect();
  m.style.left=Math.max(8,Math.min(r.right-m.offsetWidth,innerWidth-m.offsetWidth-8))+'px';m.style.top=Math.min(r.bottom+6,innerHeight-m.offsetHeight-8)+'px';m.querySelector('[data-srvyes]').focus();
}
// A message for you to read and send: in the session at hand if it works in that folder, else in one that does, else in a new one.
function srvDraft(top,text){
  closePops();const here=!V.isNew&&V.place?.top===top?V.sel:srvUsers(top)[0]?.id,root=A.servers?.[top]?.root||top;V.srvSel=null;
  if(here&&here===V.sel&&!V.isNew){V.page=null;if(PANE)UP.over(window,!$('panel').hidden);renderList();renderServers()}else if(here)openSession(here);else newSession(root,true);
  const i=$('input');i.value=i.value.trim()?i.value.trimEnd()+'\n\n'+text:text;keepDraft();grow();fitSend();i.focus();i.setSelectionRange(i.value.length,i.value.length)}
const dotted=t=>/[.!?…]$/.test(t)?t:t+'.';
// Everything a press on a server does, wherever its row stands.
document.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-srvd],[data-srvx],[data-srvgo],[data-srvre],[data-srvstop],[data-srvstopall],[data-srvserve],[data-srvun],[data-srvask],[data-srvfix],[data-srvfixs],[data-srvsess],[data-srvpage],[data-srvyes],[data-srvno],[data-srvsetx]');
  if(!b||e.target.closest('a'))return;e.stopPropagation();const d=b.dataset;
  if('srvno' in d)$('srvm').hidden=true;
  else if('srvyes' in d)srvStop($('srvm')._l||[],null);
  else if(d.srvd){if(V.page==='servers'){V.srvSel=V.srvSel===d.srvd?null:d.srvd;srvPagePaint()}
    else if(V.isNew)srvPageOpen(d.srvd);else{const k='s:'+d.srvd;closePops();tkKey()===k?closeTask():openTask(k)}}
  else if('srvx' in d){if(V.page==='servers'){V.srvSel=null;srvPagePaint()}else closeTask()}
  else if(d.srvgo){const s=srvAt(d.srvgo);if(s)srvDo([s.key],'start',()=>api('servers/start',{top:s.top,names:[s.name],sessionId:srvFor(s.top)}))}
  else if(d.srvre){const s=srvAt(d.srvre);if(s)srvRestart(s)}
  else if(d.srvstop){const s=srvAt(d.srvstop);if(s)srvStop([s],b)}
  else if(d.srvstopall)srvStop(srvItems(d.srvstopall).filter(s=>s.st==='run'||s.st==='start'),b);
  else if('srvun' in d)srvStop(srvUnused(),b);
  else if(d.srvserve)srvServe(d.srvserve);
  else if(d.srvsess){closePops();if(V.page)srvPageOff();if(d.srvsess!==V.sel||V.isNew)openSession(d.srvsess)}
  else if('srvpage' in d)srvPageOpen();
  else if(d.srvsetx){const s=srvSetupRow(d.srvsetx);b.disabled=true;if(s)api('servers/stop',{top:d.srvsetx,id:s.id}).catch(e=>srvSay(e.message))}
  else if(d.srvask){newSession(d.srvask,true);srvDraft(d.srvask,'List this project’s servers for Workwood, so they can be started with Serve: a `Procfile.dev` with a line per server (`name: command`, listening on `$PORT`). If a new worktree needs preparing first, such as its own database, put that command as `"setup"` in `.workwood/servers.json`.')}
  else if(d.srvfix){const s=srvAt(d.srvfix);if(s)srvDraft(s.top,`The ${s.name} server stopped: ${dotted(s.why||'it ended with code '+s.code)} Please fix it.`)}
  else if(d.srvfixs){const s=srvSetupRow(d.srvfixs);if(s)srvDraft(d.srvfixs,`The servers’ setup failed here (\`${s.cmd}\`): ${dotted(s.why||'it ended with code '+s.code)} Please fix it.`)}
},true);
$('bServers').onclick=()=>V.page==='servers'?srvPageOff():srvPageOpen();
// Esc: the question, then the drawer, then the page
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;
  if(!$('srvm').hidden){e.preventDefault();e.stopPropagation();$('srvm').hidden=true;return}
  if(V.page!=='servers'||document.querySelector('.fmenu:not([hidden]),.pop:not([hidden])')||!$('sdim').hidden||!$('fdim').hidden)return;
  e.stopPropagation();if(V.srvSel){V.srvSel=null;srvPagePaint()}else srvPageOff()},true);
$('svS').addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeTask();$('input').focus()}});
const tkStep=()=>{const k=V.task;if(!k||k.startsWith('s:'))return null;const t=bgOf2(k);return stepById(t?.tool||k)||null};
// The drawer beside a session: a server's, or a task's or helper's.
const srvTask=()=>V.task?.startsWith?.('s:')?srvAt(V.task.slice(2)):null;
function renderTasks(){
  const sv=srvTask();$('svS').hidden=!sv;$('tkS').hidden=!!sv;if(sv)return srvSheet($('svS'),sv);$('svS')._o=null;
  if(!bgOf2(V.task)&&!tkStep())V.task=bgList().map(tkOf)[0]||null;
  drawTask()}
// Who else is there to step to: the other helpers of the same card, or what else runs in the background.
function tkMates(){const t=bgOf2(V.task),x=tkStep();if(t&&(t.kind!=='agent'||!x))return bgList().map(tkOf);
  if(x)for(const g of WK.values())for(const c of g.chapters)if(c.tools.includes(x)){const L=c.tools.filter(y=>y.group===x.group&&(x.group==='agent'||y.id===x.id)).map(y=>y.id);if(L.length)return L}
  return [V.task]}
const SICON={read:'file',edit:'pencil',run:'term',search:'search',web:'globe',agent:'user',skill:'zap',recall:'history',monitor:'eye'};
const hdBusy=new Set();
// A helper's whole history is read when its drawer opens and once more when it is done; while it works its newest steps come by themselves.
function helperFetch(x){const on=helperOn(x),had=V.hd.get(x.id);if(hdBusy.has(x.id)||had&&(on||had.over))return;const sel=V.sel;hdBusy.add(x.id);
  api(`sessions/${x.owner||sel}/helper?tool=${encodeURIComponent(x.id)}${x.agent||x.task?'&agent='+encodeURIComponent(x.agent||x.task):''}`).then(d=>{if(V.sel===sel)V.hd.set(x.id,{...d,over:!on})},()=>{if(V.sel===sel)V.hd.set(x.id,{over:!on,none:true})})
    .finally(()=>{hdBusy.delete(x.id);if(V.sel===sel&&tkStep()===x)drawTask()})}
let tkTimer=null,tkPull=null;   // the output being followed
function drawTask(){
  const t=bgOf2(V.task),x=tkStep(),el=$('tkS');if(!t&&!x){el.innerHTML='';return}
  const hp=(t?.kind||x?.group)==='agent',on=t?true:hp?helperOn(x):false,key=t?tkOf(t):x.id,L=tkMates(),at=L.indexOf(key),p=progressOf(t);
  if(t?.kind==='monitor')V.seenEv[t.id]=t.events;
  if(hp&&x)helperFetch(x);
  const d=hp&&x?V.hd.get(x.id):null,start=t?.start||x.start,w=x&&hp&&helperWaits(x),tokens=x?.tokens||t?.tokens,model=x?.model||d?.model;
  const state=w?'<span class="need">Waits for you</span>':`<span>${on?'Running':x?.state==='stop'?'Stopped':x?.state==='bad'?'Failed':'Done'}</span>`;
  const time=on?clockEl(start):x?.end&&x.start?`<span class="el">${sdur(x.end-x.start)}</span>`:'';
  const R=runsOf(x),viz=hp&&x?laneEl(x.id):p?`<span class="pgbar"><i style="width:${p.p.toFixed(1)}%"></i></span>`:R.length>1?barsHtml(R):'';
  let body='';
  if(hp&&x){
    const live=x.sub||[],st=d?.steps?.length>=live.length?d.steps:live,n=Math.max(st.length,x.count||x.subN||0),all=V.subAll.has('d'+x.id),show=all?st:st.slice(-8),rep=on?'':d?.report||x.report||'',ask=d?.ask||x.ask||'';
    const [head,...rest]=rep.trim().split(/\n\s*\n/),big=head&&head.length<=180&&!/^\s*(#|[-*|>]\s|\d+[.)]\s|```)/.test(head)&&!head.includes('\n');
    body=(rep?`${big?`<p class="hfind">${inlineMd(head)}</p>`:''}<div class="ai hrep">${md(big?rest.join('\n\n'):rep)}</div>`:'')
      +(st.length?`<h3>${on?'Doing':'What it did'}</h3>${n>show.length?`<button class="hmore" data-suball="d${esc(x.id)}">${plural(n-show.length,'earlier step')}</button>`:''}<ol class="htl" style="--h:${helperHue(x.id)}">${show.map((s,i)=>{const g=on&&!s.end&&i===show.length-1,W=w&&g;return `<li class="${W?'wait':g?'go':s.state==='bad'?'bad':''}"><span class="nd1">${svg(W?'need':SICON[s.group]||'dots')}</span><span class="tx3">${esc(W?wantsWords(s):stepWords(s,g))}</span>${s.end&&s.start?`<small>${sdur(s.end-s.start)}</small>`:g&&!W?`<small>${clockEl(s.start)}</small>`:'<small></small>'}</li>`}).join('')}</ol>`
        :on?'<h3>Doing</h3><p class="hqt">'+esc(helperSays(x))+'</p>':d||hdBusy.has(x.id)?'':'')
      +(ask?`<h3>What the agent asked for</h3><div class="askd ${V.repAll.has('a'+x.id)?'all':''}">${esc(ask)}</div>${ask.length>420||ask.split('\n').length>7?`<button class="hmore" data-repall="a${esc(x.id)}">${V.repAll.has('a'+x.id)?'Show less':'Show all'}</button>`:''}`:'');
  }else{
    const cmd=t?.cmd||x?.cmd,ev=x?.events||[],long=cmd&&(cmd.length>300||cmd.split('\n').length>5),all=V.repAll.has('c'+key);   // a script stands apart from what it printed, its first lines only
    body=(ev.length?`<h3>${R.length>1?'Test runs':'Events'}</h3><ol class="htl evl">${ev.slice(-8).reverse().map(e=>`<li class="${runBad(e.x)?'bad':''}"><span class="nd1">${svg(runBad(e.x)?'x':runGood(e.x)?'check':'eye')}</span><span class="tx3">${esc(e.x)}</span><small>${clock(new Date(e.t).toISOString())}</small></li>`).join('')}</ol>`:'')
      +(long?`<h3>Command</h3><pre class="tko ${all?'':'cut'}"><b>${esc(cmd)}</b></pre><button class="hmore" data-repall="c${esc(key)}">${all?'Show less':'Show all'}</button>`:'')
      +`<h3>Output</h3><pre class="tko">${cmd&&!long?`<b>$ ${esc(cmd)}</b>\n`:''}<span data-tkout>${esc(V.tkText.get(key)??'')}</span></pre>${t?.limit?`<p class="hqt">Stops by itself after ${sdur(t.limit)}.</p>`:''}`}
  const h=`<header>${L.length>1&&at>=0?`<button class="ib" data-tkn="-1" aria-label="Previous" data-tip="Previous">${svg('chev-l')}</button><button class="ib" data-tkn="1" aria-label="Next" data-tip="Next">${svg('chev-r')}</button><small>${at+1} of ${L.length}</small>`:''}<span class="gap"></span>${on&&!t&&x?.task?`<button class="hbt sm" data-bgstep="${esc(x.id)}" data-tip="Keep it running in the background" data-tip-d="The agent carries on.">Background</button>`:''}${on&&(t||x?.task)?`<button class="hbt sm" data-bgstop="${esc(key)}">Stop</button>`:''}<button class="ib" data-tkx aria-label="Close" data-tip="Close">${svg('x')}</button></header>
    <div class="scr"><div class="hero2 ${hp?'':'nt'}"${hp&&x?` style="--h:${helperHue(x.id)}"`:''}>${hp&&x?sign({...x,state:'ok',end:1},'bgm'):''}<div class="tp2">${tkFace(t,x)}<div><h2>${esc(!hp&&x?.cmd&&!x.what?t||x.bg?'Background command':'Command':t?.name||x.what||'Helper')}</h2><div class="mt2">${state}${time}${model?`<span>${esc(modelName(model))}</span>`:''}${tokens?`<span>${kTok(tokens)} tokens</span>`:''}</div></div></div>${p?`<div class="hbig"><b>${esc(p.a)}</b> ${esc(p.of)}</div>`:''}${viz}</div><div class="bdy2">${body}</div></div>`;
  if(el._h!==noClock(h)||el._k!==key){const same=el._k===key,sc=same?el.querySelector('.scr')?.scrollTop||0:0,f=same&&el.contains(document.activeElement)?Object.keys(document.activeElement.dataset)[0]:null;el._h=noClock(h);el._k=key;el.innerHTML=h;el.querySelector('.scr').scrollTop=sc;
    if(f)el.querySelector(`[data-${f.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())}]`)?.focus({preventScroll:true})}
  drawLanes();
  if(hp||tkPull===key&&t)return;
  clearTimeout(tkTimer);tkPull=key;const sid=x?.owner||V.sel,sel=V.sel;
  const pull=async()=>{if(V.sel!==sel||V.side!=='tasks'||V.pv||tkKey()!==key&&bgOf2(V.task)!==bgOf2(key)){if(tkPull===key)tkPull=null;return}
    try{const o=await api(`sessions/${sid}/task-output?task=${encodeURIComponent(key)}`),q=el.querySelector('[data-tkout]'),sc=el.querySelector('.scr');V.tkText.set(key,o.text||'Nothing printed yet.');
      if(q&&el._k===key&&q.textContent!==V.tkText.get(key)){const end=sc.scrollTop+sc.clientHeight>=sc.scrollHeight-12;q.textContent=V.tkText.get(key);if(end&&sc.scrollTop>0)sc.scrollTop=sc.scrollHeight}}
    catch{if(!V.tkText.has(key)&&el._k===key){V.tkText.set(key,'Its output is no longer kept.');const q=el.querySelector('[data-tkout]');if(q)q.textContent=V.tkText.get(key)}}
    if(bgOf2(key))tkTimer=setTimeout(pull,1500);else tkPull=null};
  pull();
}
const closeTask=()=>{V.side=null;V.task=null;renderPanel();renderTray();renderThread()};
$('tkS').addEventListener('click',e=>{const b=e.target.closest('[data-tkx],[data-tkn],[data-bgstop],[data-bgstep],[data-suball],[data-repall],[data-tk]');if(!b)return;const d=b.dataset;
  if('tkx' in d)return closeTask();
  if(d.tkn){const L=tkMates(),k=bgOf2(V.task)?tkOf(bgOf2(V.task)):V.task;return openTask(L[(L.indexOf(k)+ +d.tkn+L.length)%L.length])}
  if(d.suball||d.repall){const S=d.suball?V.subAll:V.repAll,k=d.suball||d.repall;S.has(k)?S.delete(k):S.add(k);return drawTask()}
  if(d.bgstop||d.bgstep){b.disabled=true;api(`sessions/${V.sel}/${d.bgstop?'stop-step':'bg-step'}`,{id:d.bgstop||d.bgstep}).catch(err=>{b.disabled=false;oops(err.message)})}});
// Esc closes the drawer while you are in it; anywhere else it still stops the turn.
$('tkS').addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeTask();$('input').focus()}});
// A helper or a task named anywhere (its card, the tray, the line where it ended, a permission it asks for) opens its drawer.
document.addEventListener('click',e=>{const b=e.target.closest('[data-tk]');if(!b)return;e.stopPropagation();if(getSelection().toString()&&b.contains(getSelection().anchorNode))return;tkKey()===b.dataset.tk?closeTask():openTask(b.dataset.tk)},true);
const openTask=id=>{V.side='tasks';V.task=id;V.pv=null;V.full=false;renderPanel();renderTray();renderThread()};
function bgClick(e){
  if(e.target.closest('a.prt'))return;   // a port: opens the page
  const b=e.target.closest('[data-tray],[data-bgstop],[data-bgall]');if(!b)return;const d=b.dataset;
  if('bgall' in d){e.stopPropagation();b.disabled=true;stopAll()}
  else if('tray' in d){V.trayOpen=!V.trayOpen;renderTray()}
  else if(d.bgstop){b.disabled=true;api(`sessions/${V.sel}/stop-step`,{id:d.bgstop}).catch(err=>{b.disabled=false;oops(err.message)})}
}
$('tray').onclick=bgClick;
function renderQueue(){renderTray();renderBrowser();
  const q=queued(),el=$('queue'),busy=V.run?.status==='working';
  el.hidden=!q.length||!$('qcard').hidden;
  if(el.hidden){el.innerHTML='';return}
  el.innerHTML=`<div class="qh"><span>${busy?(PHONE?'Queued for the end of this step':'Queued: the agent reads '+(q.length>1?'these':'this')+' when its current step ends'):'Waiting to be sent'}</span><span class="gap"></span><span class="hint"><kbd>↑</kbd> to edit · <kbd>Ctrl ↵</kbd> to send now</span></div>`
    +q.map((m,i)=>`<div class="qm${m.tmp||V.qNow===m.id?' going':''}" data-q="${esc(m.id)}"><span class="qt">${esc(m.text.replace(/^\[From the session "([^"\n]*)"[^\]\n]*\]\n+/,'From $1: ').replace(/\s+/g,' ').trim()||'Attached files')}</span>${m.files?.length?`<span class="qf">${svg('file')}${m.files.length}</span>`:''}`
      +(m.tmp?'':`<button class="ib" data-qedit data-tip="Take it back to change it" data-i="pencil"></button><button class="qnow" data-qnow data-tip="${busy?'Send this now: a command it waits on goes on in the background, anything else is cut short':'Send this now'}${i?'':' (Ctrl Enter)'}">Send now</button>`)+'</div>').join('');
  hydrate(el);
}
function backToBox(items){
  if(!items.length)return;
  const was=input.value.trim();
  // points come back as the lines they were, each with its picture, numbered on from the ones already here
  items=items.map(m=>{const {text,pts}=ptSplit(m.text),att=[...(m.attachments||[])];for(const pt of pts){const k=att.findIndex(a=>a.name===`point-${pt.n}.jpg`),a=k>=0?att.splice(k,1)[0]:null,n=ptNext();V.att.push({id:++attSeq,name:`point-${n}.jpg`,type:'image/jpeg',pic:!!a?.data,data:a?.data,url:null,pt:{...pt,n}})}return {...m,text,attachments:att}});
  input.value=[...items.map(m=>m.text.trim()).filter(Boolean),...(was?[was]:[])].join('\n\n');
  for(const m of items)for(const a of m.attachments||[]){const pic=PICS.includes(a.type);V.att.push({...a,id:++attSeq,pic,url:pic&&a.data?`data:${a.type};base64,${a.data}`:null})}
  renderAtt();grow();fitSend();input.focus();input.setSelectionRange(input.value.length,input.value.length);
}
async function takeBack(ids){
  // ↑ straight after sending: the message is still on its way to the queue; take it back once it has arrived
  if(!ids&&V.qSending&&!queued().some(m=>!m.tmp)){await V.qSending;return takeBack()}
  const sid=V.sel,gone=ids||queued().filter(m=>!m.tmp).map(m=>m.id);if(!gone.length)return;
  for(const id of gone)V.qGone.add(id);renderQueue();
  try{const r=await api(`sessions/${sid}/unqueue`,ids?{ids}:{});if(V.sel===sid)backToBox(r.items)}
  catch(e){oops(e.message)}
  finally{for(const id of gone)V.qGone.delete(id);if(V.run)V.run.queued=(V.run.queued||[]).filter(m=>!gone.includes(m.id));renderQueue()}
}
$('queue').onclick=async e=>{
  const row=e.target.closest('[data-q]');if(!row)return;const id=row.dataset.q;hideTip();
  if(e.target.closest('[data-qedit]'))return takeBack([id]);
  if(e.target.closest('[data-qnow]'))sendQueuedNow(id);
};
async function sendQueuedNow(id){
  if(V.run?.status==='working'){V.qNow=id;renderQueue();try{await api(`sessions/${V.sel}/now`,{id})}catch(err){V.qNow=null;renderQueue();oops(err.message)}return}
  // nothing is running: it simply goes as your next message
  const sid=V.sel;V.qGone.add(id);renderQueue();
  try{const r=await api(`sessions/${sid}/unqueue`,{ids:[id]});if(V.run)V.run.queued=(V.run.queued||[]).filter(m=>m.id!==id);const m=r.items[0];if(m&&V.sel===sid)await sendText(m.text,undefined,m.attachments)}
  catch(err){oops(err.message)}finally{V.qGone.delete(id);renderQueue()}
}
async function sendText(text,asProfile,attachments){
  if(!V.isNew&&/^\/handoff(\s|$)/.test(text.trim())){   // Workwood's own command: hand off, with what follows as the new session's first message
    if(attachments?.length){oops('Send the files in the new session, after the handoff.');return false}
    if(isWorking()){oops('Hand off once the turn is over.');return false}
    return handOff(text.trim().slice(8).trim());
  }
  if(!V.isNew&&text.trim()==='/rewind'&&!attachments?.length){openPick();return true}
  {const m=/^\/serve(?:\s+(.+))?$/.exec(text.trim());if(!V.isNew&&m&&srvHere()?.conf&&!attachments?.length){srvServe(V.place.top,m[1]?m[1].split(/[\s,]+/):null);return true}}
  if(V.handing&&!V.isNew){V.nextMsg=V.nextMsg?{text:V.nextMsg.text+'\n\n'+text,attachments:[...(V.nextMsg.attachments||[]),...(attachments||[])]}:{text,attachments};renderThread();toBottom(true);return true}   // it begins the new session, once the recap is written
  if(V.busy)return false;V.busy=true;oops('');const pid=V.isNew?V.plan:null;
  if(PHONE&&!$('panel').hidden){V.pv=null;V.side=null;renderPanel()}   // back to the conversation, where the answer comes
  const later=isWorking()&&V.run?.status==='working';   // the agent is busy: it waits in the queue, where it can still be changed
  const tmp=later?{id:'tmp'+(++qSeq),text,files:(attachments||[]).map(a=>a.name),tmp:true}:null;
  if(later){V.qLocal.push(tmp);renderQueue()}
  else V.pend={text,files:(attachments||[]).filter(a=>!(PICS.includes(a.type)&&a.data)).map(a=>a.name),pics:(attachments||[]).filter(a=>PICS.includes(a.type)&&a.data).map(a=>({url:`data:${a.type};base64,${a.data}`,name:a.path?a.name:null})),need:(V.isNew?0:V.items.filter(it=>it.kind==='user').length)+1+(V.pend&&!V.isNew?1:0)};resetJump();render();toBottom(true);
  try{
    if(V.isNew){
      if(!V.project){oops('Pick a project first.');return false}
      $('hello').textContent='Starting…';
      if(pid){planLeft(pid);planGoing.add(pid)}
      const r=await api(pid?`plans/${pid}/start`:'sessions',{cwd:V.project,...(pid?planProf():{profile:V.profile}),text,attachments,model:curModel(),effort:curEffort(),mode:V.pick.new?.mode||undefined});
      if(pid)planAtt.delete(pid);
      if(V.pick.new){V.pick[r.sessionId]=V.pick.new;delete V.pick.new}
      await openSession(r.sessionId,true);
    }else{
      V.dismissed=null;if(V.rewound){V.rewound=null;renderStrip()}   // the strip goes at your next message, and so does Undo
      if(asProfile)V.pick[V.sel]={...V.pick[V.sel],profile:asProfile};   // continued on another profile: it is this conversation's profile from now on, over one picked before
      const req=api(`sessions/${V.sel}/send`,{text,attachments,profile:asProfile||V.pick[V.sel]?.profile,model:curModel(),effort:curEffort(),mode:V.pick[V.sel]?.mode||undefined});
      if(tmp)V.qSending=req.catch(()=>{});
      const r=await req;
      if(tmp){V.qLocal=V.qLocal.filter(x=>x!==tmp);if(r.queued&&V.run&&!(V.run.queued||[]).some(x=>x.id===r.queued))(V.run.queued=V.run.queued||[]).push({id:r.queued,text:tmp.text,files:tmp.files})}
      if(tmp)renderQueue();
    }
    return true;
  }catch(e){if(tmp)V.qLocal=V.qLocal.filter(x=>x!==tmp);V.pend=null;render();oops(e.message);return false}
  finally{V.busy=false;if(pid)planGoing.delete(pid);if(tmp)V.qSending=null;$('hello').textContent='What should the agent do?'}
}

/* ---------- planned sessions: written down now, started later (design/round143.html) ---------- */
// One opens as a page to read (design/round150.html): its message as formatted text, which a click or Edit turns into the
// message box itself, in that place and without its frame. What you change there is kept in the plan, and Start sends it.
const planAtt=new Map(),planGoing=new Set();   // plan -> files added to it in this window; plans being started
let plT=0,plOut=null;
function openPlan(id){
  const p=(A.plans||[]).find(x=>x.id===id);if(!p)return;if(p.sid)return openSession(p.sid);
  if(inWall())return wallShow(id);if(PHONE)PT='new';if(V.plan===id&&V.isNew&&!V.page)return;
  if(V.page)V.page=null;newSession(p.cwd,true,id);$('scroll').scrollTop=0;renderServers()}
const planDraft=id=>({text:(plOut?.id===id?plOut.msg:null)??(A.plans||[]).find(p=>p.id===id)?.msg??'',att:planAtt.get(id)||planFiles((A.plans||[]).find(p=>p.id===id))});
const planFiles=p=>(p?.files||[]).map(({name,type,path})=>({name,type,path}));
function planKeep(id){
  if(V.plan!==id||planGoing.has(id))return;const had=planAtt.get(id);planAtt.set(id,V.att);const p=(A.plans||[]).find(x=>x.id===id),msg=$('input').value;
  if(p&&!p.sid&&(had||planFiles(p)).map(a=>a.name).join()!==V.att.map(a=>a.name).join()){planSays('Saving…');api('plans/'+id,{attachments:boxOut('',V.att)[1]}).then(()=>planSays('Saved'),e=>{planSays('');oops(e.message)})}
  if(!p||p.sid||msg===p.msg||!msg.trim()&&p.msg.trim())return;   // an emptied box is not a plan to do nothing: the message stays
  p.msg=msg;plOut={id,msg};planSays('Saving…');clearTimeout(plT);plT=setTimeout(planPut,400);if(planView()&&!planEdits())renderThread()}
async function planPut(){clearTimeout(plT);const o=plOut;if(!o)return;plOut=null;try{await api('plans/'+o.id,{msg:o.msg});if(V.plan===o.id&&!plOut)planSays('Saved')}catch{if(V.plan===o.id)planSays('Not saved')}}
// What you change in an opened plan is kept as you go, and the line above says so.
let plSaid={};
function planSays(t){plSaid={id:V.plan,t};const e=document.querySelector('.plhd .svd');if(e)e.textContent=t}
const planProf=()=>anyPick()?{any:true}:{profile:V.profile};
const planSet=()=>{const id=V.isNew&&V.plan;if(!id||planGoing.has(id))return;const set={...planProf(),model:curModel(),effort:curEffort(),mode:V.pick.new?.mode},p=A.plans.find(x=>x.id===id);if(p)p.set=set;api('plans/'+id,{set}).then(()=>{if(V.plan===id)planSays('Saved')},e=>oops(e.message))};
const planLeft=id=>{if(plOut?.id===id){plOut=null;clearTimeout(plT)}};   // its last words go with Start
addEventListener('pagehide',planPut);
const planApi=(id,act)=>api(`plans/${id}/${act}`,{}).catch(e=>{V.page==='plans'||WL.plan?plSay(e.message):oops(e.message)});
let plWarn=null;   // the plan whose Start warned that enough are working
async function planStart(id,anyway){
  if(planGoing.has(id))return;if(!anyway&&upFull()){plWarn=id;return planRepaint()}
  plWarn=null;planGoing.add(id);planRepaint();
  if(plOut?.id===id)await api('plans/'+id,{msg:plOut.msg}).catch(()=>{}),planLeft(id);
  try{await planApi(id,'start')}finally{planGoing.delete(id);planRepaint()}}
async function planQueue(id){await planPut();await planApi(id,'queue')}
const planRepaint=()=>{renderPlans();if(WL.plan)wallOver();if(!V.isNew)renderThread()};
async function planRemove(id){planLeft(id);const l=V.plan===id&&V.isNew;await planApi(id,'remove');if(l&&!A.plans.some(p=>p.id===id&&!p.sid)&&V.plan===id)PANE?UP.close(window):newSession()}
// On the Wall: a window for it, also when one for a new session is open.
function wallNew(){wallShow('new');const p=wallPane('new');if(WL.toPlan&&p?.ready)tellPane(p,w=>w.go('new'))}
// A new one is only a draft in the message box, set to plan, until you save it.
function planNew(){if(PANE)return;if(inWall()){WL.toPlan={to:'soon'};return wallNew()}if(PHONE)PT='new';newSession(null,true,null,'soon');renderServers()}
let plErr='',plET=0,plFresh='';const plSay=m=>{plErr=m;planRepaint();clearTimeout(plET);plET=setTimeout(()=>{plErr='';planRepaint()},8000)};
const agoLong=t=>{const a=ago(t);return /^\d/.test(a)?a+' ago':a};
// The session something came from: a button while that session is still there, else its name.
const originBtn=(s,pre='')=>!s.from?'':A.sessions.some(x=>x.id===s.of)?`<button class="fromb" data-gose="${s.of}">${svg('from')}<span>${pre}${esc(s.from)}</span></button>`:`<span class="fromb">${svg('from')}<span>${pre}${esc(s.from)}</span></span>`;
// A saved plan on its page, not one just started; and whether its text is being changed. In Up next it is locked.
const planView=()=>V.pend?null:planNow(),planEdits=()=>{const p=planView();return !!p&&!p.q&&V.pEdit===p.id};
// Agents often begin a paragraph with WHERE: or DO:. Those words are shown as a heading; the text itself stays as it is.
const planMd=src=>String(src).split(/(```[\s\S]*?```)/).map((s,i)=>i%2?s:s.replace(/(^|\n[ \t]*\n)([A-Z][A-Z ]{1,23}):[ \t]*(?:([a-z])(?=[a-z]*[ ,]))?/g,(m,a,w,c)=>/^(API|URL|UI|UX|CSS|SQL|HTML|HTTPS?|JSON|JS|DB|CLI|PR|CI|ID|SSO)$/.test(w)?m:`${a}#### ${w[0]+w.slice(1).toLowerCase()}\n${(c||'').toUpperCase()}`)).join('');
function planRead(p){noPaths=true;try{return `<div class="ai plrd">${p.msg.trim()?md(planMd(p.msg)):`<p class="none">${p.q?'It has no text.':'Nothing written yet.'}</p>`}</div>`}finally{noPaths=false}}
// The message box stands in the page while a plan is open, for its text and files, and under the conversation otherwise.
function planBox(){
  const p=planView(),ed=planEdits(),b=$('box'),s=$('scroll'),was=b.parentNode===s;
  $('main').classList.toggle('planmode',!!p);$('main').classList.toggle('pledit',ed);$('main').classList.toggle('pllock',!!p?.q);
  if(p&&!was){$('thread').after(b);(PHONE?$('plAct'):document.querySelector('.support')).before($('upWarn'))}
  else if(!p&&was){$('hstrip').after(b);b.prepend($('upWarn'))}
  $('plAct').hidden=!p;if(!p){if(was)grow();return}
  // changed by an agent or in another window: what is read is what Start sends
  if(!ed&&R?.target!=='input'&&input.value!==planDraft(p.id).text)takeDraft(draftKey());
  if(ed&&!input.style.height.startsWith(input.scrollHeight+''))grow();
  const no=hasDraft()?'':'disabled';
  fill($('plAct'),(p.q?`<button class="hbt" data-plunq="${p.id}">Not now</button>`:`<button class="hbt" data-plboxq ${no}>Up next</button>`)+`<button class="hbt pri" data-plstart ${no}>${svg('up')}Start</button>`)}
/** Opens the text for changes, with the cursor at `at` and that line at the height `y` on the screen, or goes back to reading. */
function planEdit(on,at=0,y=null){
  const p=planView();if(!p||on&&p.q||on===planEdits())return;
  if(on){V.pEdit=p.id;renderThread();planBox();
    const v=input.value;input.value=v.slice(0,at);input.style.height='auto';const h=input.scrollHeight;input.value=v;grow();
    input.focus({preventScroll:true});input.setSelectionRange(at,at);if(y!=null)$('scroll').scrollTop+=input.getBoundingClientRect().top+h-parseFloat(getComputedStyle(input).lineHeight)/2-y;return}
  if(R?.target==='input')stopVoice()?.then?.(()=>fitSend());
  V.skOpen=false;renderSlash();input.blur();V.pEdit=null;if(!input.value.trim())takeDraft(draftKey());   // an emptied one keeps its text
  planPut();renderThread();planBox()}
// Enter is a new line here, and Esc goes back to reading.
function planKey(e){if(!planEdits())return false;
  if(e.key==='Escape'&&!e.isComposing){if(R&&!R.done)return true;e.preventDefault();e.stopPropagation();planEdit(false);return true}
  return e.key==='Enter'}
// Where in the text you clicked: the letters before the pointer are counted, since the formatting leaves out only signs.
const letters=t=>{let s='';const at=[];for(const m of t.matchAll(/[\p{L}\p{N}]/gu)){s+=m[0].toLowerCase()[0];at.push(m.index)}return {s,at}};
function planSpot(el,x,y){
  const all=letters(input.value),key=n=>letters(n.textContent).s,k=key(el);if(!k)return 0;
  let from=-1;for(const n of el.closest('.plrd').querySelectorAll('p,li,h4,pre,td,th')){if(key(n)===k)from=all.s.indexOf(k,from+1);if(n===el)break}
  if(from<0)from=all.s.indexOf(k.slice(0,30));if(from<0)return 0;
  const c=document.caretRangeFromPoint?.(x,y);let n=0;
  if(c&&el.contains(c.startContainer)){const r=document.createRange();r.selectNodeContents(el);r.setEnd(c.startContainer,c.startOffset);n=letters(r.toString()).s.length}
  const i=from+n;return n&&i>=from+k.length?all.at[i-1]+1:all.at[i]??input.value.length}
$('thread').addEventListener('click',e=>{const r=e.target.closest('.plrd');if(!r||String(getSelection())||e.target.closest('a,button,summary,input'))return;
  const el=e.target.closest('p,li,h4,pre,td,th');el&&!el.classList.contains('none')?planEdit(true,planSpot(el,e.clientX,e.clientY),e.clientY):planEdit(true)});
$('scroll').addEventListener('mousedown',e=>{if(planEdits()&&(e.target===$('scroll')||e.target===$('thread'))&&e.offsetX<e.target.clientWidth)planEdit(false)});   // beside the text, not on the scroll bar
const planAfter=p=>{const a=p.after&&(A.plans||[]).find(x=>x.id===p.after);return a&&(!a.sid||A.sessions.some(s=>s.id===a.sid&&(s.status!=='idle'||s.busy)))?a:null};
const whenSeg=p=>`<span class="seg2 plwhen" role="group" aria-label="When">${[['soon','Soon'],['later','Later']].map(([k,t])=>`<button data-plwhen="${k}" data-pid="${p.id}" class="${p.when===k?'on':''}" aria-pressed="${p.when===k}">${t}</button>`).join('')}</span>`;
// Above the box of a planned session: who planned it, when, and why.
const planHead=p=>`<div class="plhd"><div class="plhr"><b>${p.q?'Up next':'Planned'}</b><span class="by">${p.from?originBtn(p,'by '):'<span>by you</span>'}<span>· ${esc(agoLong(p.at))}</span></span><span class="svd" role="status">${plSaid.id===p.id?plSaid.t:''}</span><span class="gap"></span>${p.q?'':whenSeg(p)+`<button class="hbt pled" data-pledit>${planEdits()?'Done':'Edit'}</button>`}<button class="hbt q" data-plrm="${p.id}">Remove</button></div>${p.err?`<p class="plbad">Could not start. ${esc(p.err)}</p>`:''}${p.q?`<p>${esc(upNow()[0]?.id===p.id||A.up?.id===p.id?upSay():`${upNow().findIndex(x=>x.id===p.id)} before it.`)} “Not now” lets you change it.</p>`:''}${planAfter(p)&&!p.q?`<p>Meant to start after <b>${esc(planAfter(p).name)}</b></p>`:''}${p.why?`<p class="plwy">${esc(p.why)}</p>`:''}</div>`;
const startBtn=p=>`<button class="hbt plgo" data-plgo="${p.id}" ${planGoing.has(p.id)?'disabled':''}>${planGoing.has(p.id)?'Starting…':'Start'}</button>`;
// When a limit clears: the time, with its day when that is more than a day away.
const resetAt=t=>new Date(t*1000).toLocaleString([],{...(t*1000-Date.now()>864e5?{weekday:'short'}:{}),hour:'2-digit',minute:'2-digit'});
// Why the next one has not started, or that it is about to.
function upSay(){
  const u=A.up||{},at=u.reset?` It resets ${resetAt(u.reset)}.`:'',to=u.any&&u.profile?` The next one starts on ${u.profile}${u.r7&&u.r7-Date.now()/1000<172800?`, whose 7-day limit resets in ${until(u.r7)}`:', which has the most room'}.`:'';
  if(u.any&&u.why==='limit')return `Every profile it may use is at a limit.${u.reset?` ${u.profile} has room first, ${/^\d/.test(resetAt(u.reset))?'at ':''}${resetAt(u.reset)}.`:''}`;
  if(u.any&&u.why==='auth')return 'Every profile it may use has to be signed in again first.';
  return ({empty:'Up next is empty.',hold:'On hold. '+(u.say||'Nothing in Up next starts.'),reset:'The limit has reset. Press Go on to start the next one.',auth:`${u.profile} has to be signed in again first.`,
    limit:u.pct==null?`${u.profile} ran into its limit.`:`${u.profile} is at ${u.pct}% of its ${u.of} limit. Up next pauses at ${u.stop}%.${at}`,
    after:`The next one starts after ${u.on}.`,full:u.working>u.cap?`Waiting: ${u.working} sessions are working, and you allow ${u.cap} at once.`:u.cap===1?'Waiting for the working session to finish.':`Waiting for one of the ${u.cap} working sessions to finish.`}[u.why]||(to?'':'The next one is about to start.'))+(u.why==='full'||!u.why?to:'').replace(/^ /,u.why?' ':'')}
// The profile a row of Up next starts on: any, or its own, and from when if that is full.
const runChip=p=>{const r=p.run;return !r?'':`<span class="plwho ${r.full?'wn':''}">${svg(r.any?'shuffle':'user')}<span>${r.any?'Any profile':esc(r.profile)+(r.full?r.reset?' · from '+esc(resetAt(r.reset)):' · at its limit':'')}</span></span>`};
const plBtns=(p,page)=>{
  const q=`<button class="hbt q" data-plq="${p.id}">Up next</button>`,go=t=>`<button class="hbt plgo" data-plany="${p.id}">${t}</button>`;
  if(plWarn===p.id&&upFull())return `<span class="plwhy wn">${upBusy()}</span>${p.q?'':q}${go('Start anyway')}`;
  if(p.q)return `${page?runChip(p):`<span class="plwhy">${A.up?.why==='hold'?'On hold':planAfter(p)?'After '+esc(planAfter(p).name):'Up next'}</span>`}<button class="hbt q" data-plunq="${p.id}">Not now</button>${page?startBtn(p):''}`;
  return (page?q:'')+startBtn(p)};
function planLine(p,page){
  const s=p.sid&&A.sessions.find(x=>x.id===p.sid);
  if(p.sid)return s?`<button class="plr" data-gose="${s.id}">${tile(p.project)}</span><span class="x"><b>${esc(s.title)}</b><span class="${s.status==='wait'?'askl':''}">${esc(s.status==='wait'?askLabel(s.line):s.status==='work'?s.line||'Working':s.say||'Finished')}</span></span>${s.status==='idle'&&!s.busy?dots('done',s.id,16):dots(s.status==='wait'?'wait':'work',s.id,16)}</button>`:'';
  const a=planAfter(p),sub=[p.from?page?originBtn(p):'':'You',page?`<span class="ago">${esc(agoLong(p.at))}</span>`:'',a?`<span class="aft">after ${esc(a.name)}</span>`:'',p.tree?`<span class="br">${svg('tree')}<i>${esc(p.tree)}</i></span>`:''].filter(Boolean).join('<i>·</i>');
  return `<div class="plr pln${plFresh===p.id?' fresh':''}"${page&&p.q?` data-plrow="${p.id}"`:''}>${page&&p.q?`<button class="grip" data-plgrip="${p.id}" aria-label="Move ${esc(p.name)}" data-tip="Drag to change the order"></button>`:''}<button class="plo" data-plopen="${p.id}">${tile(p.project)}</span><span class="x"><b>${esc(p.name)}</b>${p.err?`<span class="plbad">Could not start. ${esc(p.err)}</span>`:`<span>${esc(p.why||p.msg.replace(/\s+/g,' '))}</span>`}</span></button>${page?`<span class="sub">${sub}</span>`:''}<span class="plbt">${plBtns(p,page)}</span></div>`}
// Under the answer that planned them: each with Start, and once started how it goes.
function planBlock(it){const l=it.ids.map(id=>(A.plans||[]).find(p=>p.id===id)).filter(Boolean).map(p=>planLine(p)).filter(Boolean);
  if(!l.length)return '';
  const on=it.ids.map(id=>(A.plans||[]).find(p=>p.id===id)?.sid).map(id=>id&&A.sessions.find(s=>s.id===id)).filter(Boolean),back=on.length&&on.every(s=>s.status==='idle'&&!s.busy)&&!isWorking()&&!V.run?.pending;
  return `<div class="plb">${l.join('')}<div class="plft">${PHONE?'':`<button class="hbt q" data-plwall="${on.map(s=>s.id).join()}" ${on.length?'':'disabled'}>${svg('panes')}Show on the Wall</button>`}<button class="hbt q" data-plback="${on.map(s=>s.id).join()}" ${back?'':'disabled'} data-tip="${back?'Asks this session to read them and sum up':'Once all of them have finished'}">${svg('undo')}Bring the results back</button></div></div>`}
// What the ones it started came to: asked of this session in your name, so it may read them wherever they are.
function planBack(ids){const l=ids.map(id=>A.sessions.find(s=>s.id===id)).filter(Boolean);if(l.length)sendText('Bring the results back: read these sessions and sum up what each one did, and what is left for me to do.\n\n'+l.map(s=>`- ${s.title} (${s.id})`).join('\n'))}
function plansOpen(){if(PANE)return;closePops();hideTip();cardOff();V.page='plans';renderList();renderServers();$('plpg').focus()}
// The Planned page's inside; the Wall shows the same in a panel over it.
function plansBody(){
  const up=upNow(),l=plansNow().filter(p=>!p.q),hold=['hold','reset'].includes(A.up?.why)||A.up?.hold,part=(k,t)=>{const L=l.filter(p=>p.when===k).sort((a,b)=>a.project.localeCompare(b.project)||b.at-a.at);return L.length?`<section class="sv-pj"><h2>${t}</h2><div class="sv-fc">${L.map(p=>planLine(p,true)).join('')}</div></section>`:''};
  return `<div class="sv-h"><h1>Planned</h1><button class="hbt" data-plnew>${svg('plus')}<span>Plan a session</span></button></div>${plErr?`<div class="sv-err">${esc(plErr)}</div>`:''}`
    +(up.length||hold?`<div class="plbar"><span>${esc(up.length||!A.up?.hold?upSay():'On hold. Nothing put in Up next starts.')}</span><button class="hbt" data-plhold="${hold?0:1}">${hold?'Go on':'Hold'}</button></div>`:'')
    +((up.length?`<section class="sv-pj"><h2>Up next</h2><div class="sv-fc" data-plup>${up.map(p=>planLine(p,true)).join('')}</div></section>`:'')+part('soon','Soon')+part('later','Later')||'<p class="plno">Nothing is planned. Ask an agent to plan work for later, or plan a session yourself.</p>')}
function renderPlans(){const on=V.page==='plans',g=$('plpg');g.hidden=!on;if(!on||PLD)return;fill(g.querySelector('.sv-wrap'),plansBody());breathe(g)}
// Dragging a row of Up next by its grip, with a mouse or a finger; the arrow keys move it too.
let PLD=null;
const plOrder=ids=>{ids.forEach((id,i)=>{const p=A.plans.find(p=>p.id===id);if(p)p.q=i+1});renderList();api('plans/order',{ids}).catch(e=>plSay(e.message))};
for(const G of [$('plpg'),$('wlOver')]){
G.addEventListener('pointerdown',e=>{const g=e.target.closest('[data-plgrip]');if(!g||e.button)return;e.preventDefault();hideTip();const row=g.closest('[data-plrow]');PLD={row,id:e.pointerId};row.classList.add('lift');G.setPointerCapture(e.pointerId)});
G.addEventListener('pointermove',e=>{if(!PLD||e.pointerId!==PLD.id)return;const r=[...PLD.row.parentNode.children].filter(x=>x!==PLD.row),to=r.find(x=>{const b=x.getBoundingClientRect();return e.clientY<b.top+b.height/2})||null;if(to!==PLD.row.nextElementSibling)PLD.row.parentNode.insertBefore(PLD.row,to)});
const plDrop=e=>{if(!PLD||e.pointerId!==PLD.id)return;const ids=[...PLD.row.parentNode.children].map(x=>x.dataset.plrow);PLD.row.classList.remove('lift');PLD=null;if(ids.join()!==upNow().map(p=>p.id).join())plOrder(ids);planRepaint()};
G.addEventListener('pointerup',plDrop);G.addEventListener('pointercancel',plDrop);
G.addEventListener('keydown',e=>{const g=e.target.closest?.('[data-plgrip]'),d={ArrowUp:-1,ArrowDown:1}[e.key];if(!g||!d)return;e.preventDefault();const id=g.dataset.plgrip,l=upNow().map(p=>p.id),i=l.indexOf(id),j=i+d;if(j<0||j>=l.length)return;[l[i],l[j]]=[l[j],l[i]];plOrder(l);planRepaint();G.querySelector(`[data-plgrip="${id}"]`)?.focus()});
}
document.addEventListener('click',e=>{if(plWarn&&!e.target.closest?.('[data-plgo],[data-plany],[data-plq]')){plWarn=null;planRepaint()}});
document.addEventListener('click',e=>{const t=e.target.closest?.('[data-plwall],[data-plback],[data-plany],[data-plq],[data-plunq],[data-plhold],[data-plboxq],[data-pledit],[data-plstart],[data-plgo],[data-plrm],[data-plopen],[data-plwhen],[data-plnew],[data-gose]');if(!t)return;const d=t.dataset;hideTip();
  if('plboxq' in d)return void boxPlan('next');if('pledit' in d)return planEdit(!planEdits());if('plstart' in d)return $('send').click();if(d.plwall){const l=[V.sel,...d.plwall.split(',')];PANE?UP.show(l):wallTeam(l)}else if(d.plback)planBack(d.plback.split(','));else if(d.plgo)planStart(d.plgo);else if(d.plany)planStart(d.plany,true);else if(d.plq){plWarn=null;planQueue(d.plq)}else if(d.plunq)planApi(d.plunq,'unqueue');else if(d.plhold)api('plans/hold',{on:d.plhold==='1'}).catch(err=>plSay(err.message));else if(d.plrm)planRemove(d.plrm);else if(d.plopen)PANE?UP.plan(d.plopen):openPlan(d.plopen);else if('plnew' in d)planNew();
  else if(d.plwhen){const p=A.plans.find(p=>p.id===d.pid);if(p){p.when=d.plwhen;render();api('plans/'+p.id,{when:p.when}).catch(err=>oops(err.message))}}
  else if(d.gose){if(PHONE)PT='session';openSession(d.gose)}});
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||V.page!=='plans'||!$('sdim').hidden||!$('fdim').hidden||!$('dim').hidden||document.querySelector('.fmenu:not([hidden]),.pop:not([hidden])'))return;e.stopPropagation();srvPageOff()},true);

/* ---------- home: where you left off ---------- */
// Shown in place of an empty new session: the message box stays under it, so starting new work is still one step.
// Three views of the same things: what to pick up, each project, and when you worked.
const H={seen:new Set(),d:null,act:null,fresh:false,view:localStorage.getItem('ww.home')==='wall'?'wall':'pick',busy:false,again:false,sig:'',actAt:0,actBusy:false};
// Home is one page; the Wall is a button away, and brings you back.
const setHome=v=>{if(v==='wall'&&(!V.isNew||V.plain))newSession();H.view=v;localStorage.setItem('ww.home',v);hideTip();cardOff();renderHome();$('scroll').scrollTop=0};
const inWall=()=>H.view==='wall'&&!PHONE&&!PANE&&isHome();
// What Home showed last time, so it opens with that instead of empty boxes; fresh readings replace it in place.
// Only the very first opening, with nothing remembered, draws skeletons.
const HCACHE='ww.homeCache';
try{const c=JSON.parse(localStorage.getItem(HCACHE)||'null');if(c){H.d=c.d||null;H.act=c.act||null}}catch{}
function saveHome(){try{localStorage.setItem(HCACHE,JSON.stringify({d:H.d,act:H.act}))}catch{}}
const skl=(w,c='')=>`<span class="sk ${c}" style="width:${w}"></span>`;
const isHome=()=>V.isNew&&!V.plain&&!V.pend&&A.ready&&A.sessions.length>0;
async function loadHome(){
  if(H.busy){H.again=true;return}H.busy=true;H.at=Date.now();
  try{H.d=await api('home');H.fresh=true;saveHome()}catch{}
  H.busy=false;if(H.again){H.again=false;return loadHome()}
  renderHome();renderPick0();if(CARD.id&&!$('scard').hidden)cardPaint();
}
async function loadActivity(force){
  if(H.actBusy||(!force&&H.act&&Date.now()-H.actAt<300000))return;H.actBusy=true;
  try{H.act=await api('home/activity');H.actAt=Date.now();saveHome()}catch{}
  H.actBusy=false;renderHome();if(stab===9)renderSettings();
}
// It follows what changes while you look at it: a session's state or time, a profile's reading.
const homeSig=()=>A.sessions.map(s=>s.id+s.mts+s.status+(s.unread?1:0)).join()+A.profiles.map(p=>p.name+p.at+p.h5+p.d7+(p.reading?1:0)).join();
let homeT=null;
// A commit made in a terminal changes no session: look when you come back to the window, and now and then while Home shows.
const homeLook=()=>{if(A.ready&&!PANE&&!document.hidden&&(isHome()||V.isNew&&V.plain))loadHome()};
addEventListener('focus',homeLook);document.addEventListener('visibilitychange',homeLook);setInterval(homeLook,60000);
function homeSoon(){if(!isHome()||PANE)return;const g=homeSig();if(g===H.sig&&H.d)return;H.sig=g;clearTimeout(homeT);homeT=setTimeout(()=>{loadHome();loadActivity()},H.fresh?2500:0)}
const dayStart=(back=0)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-back);return d.getTime()/1000};
const dayName=ts=>new Date(ts*1000).toLocaleDateString([],{weekday:'short',day:'numeric',month:'short'});
const hsec=(k,title,right,body)=>[k,`<section class="hs hs-${k}"><h4><span>${title}</span><span class="gap"></span>${right||''}</h4>${body}</section>`];
// What you asked for says what the work is. One that waits on you shows what it waits for, and is answered here when the card
// can show all of it: a command, or one question with a few options. Anything larger is reviewed in the session.
// The command or file it waits on; a file by its path in the session's folder.
const askWhat=s=>s.ask.what.startsWith(s.cwd+'/')?s.ask.what.slice(s.cwd.length+1):short(s.ask.what);
function askBits(s,parts){
  const a=s.status==='wait'&&!s.outside&&!s.term?s.ask:null,busy=NOW.busy.has(s.id)?' disabled':'',btn=(t,d,c='')=>`<button class="qbtn ${c}" ${d}${busy}>${esc(t)}</button>`;
  const said=a?.kind==='permission'?a.what?`<code class="${a.cut?'cut':''}">${esc(askWhat(s))}</code>`:`<p>${esc(s.line)}</p>`:a?.opts?`<p class="hq">${esc(a.q)}</p>`:'';
  const acts=!said?'':`<span class="hca">${a.opts?a.opts.map((o,i)=>btn(o,`data-nopt="${i}"`)).join(''):(a.cut?btn('Review','data-nopen','pri'):btn('Allow once','data-nact="allow"','pri'))+btn('Deny','data-nact="deny"')}</span>`;
  return parts?[said,acts]:said+acts;
}
// Limits: a slim row per profile with both its windows. How fast one is used, and when that pace would reach the limit, is on hover.
function winMeter(p,k,tr){
  const v=p[k],r=p[WIN[k][1]],h=k==='h5',rate=tr?.[h?'rate5':'rate7'],eta=tr?.[h?'eta5':'eta7'],full=v>=100;
  const when=eta?(h?clock(eta*1000):new Date(eta*1000).toLocaleDateString([],{weekday:'short'})+' '+clock(eta*1000)):'';
  const more=[r?`${full?'Clears':'Resets'} ${fullAt(r)}.`:'',rate!=null?`Used at ${rate.toFixed(1)}% an hour${when&&!full?`, which reaches the limit ${h?'at':'on'} ${when}`:''}.`:''].filter(Boolean).join(' ');
  return `<span class="hlx ${lvl(v??0)}" data-tip="${h?'5-hour':'7-day'} limit: ${v==null?'not read yet':v+'% used'}" data-tip-d="${esc(more)}"><span>${h?'5 hours':'7 days'}</span><span class="trk ${lvl(v??0)}"><i style="left:0;width:${Math.min(100,v||0)}%"></i></span><b>${v==null?'–':v+'%'}</b></span>`;
}
// When the limits were last read, for the refresh button's note: the oldest reading speaks for all.
const limRead=()=>{const at=A.profiles.map(p=>p.at).filter(Boolean);if(A.profiles.some(p=>p.reading))return 'Reading…';if(!at.length)return 'Not read yet';const t=ago(Math.min(...at));return t==='now'?'Read just now':`Read ${t} ago`};
// Home on the PC (design/round104.html): what is going on, in a sentence; the day by project; what happened since you looked;
// and each profile's limits. There is nothing to fill in: New session is for that.
const NUM=['No','One','Two','Three','Four','Five','Six','Seven','Eight','Nine'],say9=n=>NUM[n]||String(n);
function homeSays(){
  const l=A.sessions.filter(s=>!s.done),w=l.filter(s=>s.status==='wait').length,k=l.filter(s=>s.status==='work').length,u=l.filter(s=>s.unread).length;
  const p=[w&&`${say9(w)} need${w===1?'s':''} you`,k&&`${say9(k)} ${k===1?'is':'are'} working`,!w&&!k&&u&&`${say9(u)} finished`].filter(Boolean);
  return p.length?p.map((t,i)=>i?t[0].toLowerCase()+t.slice(1):t).join(', '):'All quiet'}
const hcard=(k,title,body)=>`<section class="hcd h-${k}"><h2>${title}</h2>${body}</section>`;
// Each project worked on today, along the day: its stretches of work, and how it stands.
function todayCard(){
  const t0=dayStart(),now=Date.now()/1000,rows=(H.act?.projects||[]).map(p=>({...p,b:p.blocks.filter(b=>b[1]>t0).map(b=>[Math.max(b[0],t0),b[1]])})).filter(p=>p.b.length);
  const at=p=>A.sessions.filter(s=>projKey(s)===p.root&&!s.done);
  for(const s of A.sessions)if(s.mts>t0&&!s.done&&!rows.some(p=>p.root===projKey(s)))rows.push({root:projKey(s),name:s.project,b:[[s.mts-60,s.mts]]});   // newer than the last reading of the histories
  if(!H.act&&!rows.length)return hcard('today','Today',[0,1,2].map(()=>`<div class="hr">${skl('18px','sq')}${skl('80px','ln')}<span class="trk"></span></div>`).join(''));
  if(!rows.length)return hcard('today','Today','<p>Nothing yet today.</p>');
  const from=Math.min(t0+8*3600,...rows.map(p=>p.b[0][0])),to=Math.max(now,from+12*3600),pc=t=>((t-from)/(to-from)*100).toFixed(1);
  rows.sort((a,b)=>b.b[b.b.length-1][1]-a.b[a.b.length-1][1]);
  return hcard('today','Today',rows.slice(0,6).map(p=>{const l=at(p),n=k=>l.filter(s=>s.status===k).length,w=n('wait'),k=n('work'),f=l.filter(s=>s.status==='idle'&&s.mts>t0).length,files=(H.d?.uncommitted||[]).filter(u=>u.root===p.root).reduce((n,u)=>n+u.count,0);
    return `<div class="hr" style="--h:${hueOf(p.name)}">${tile(p.name)}</span><span class="pn">${esc(p.name)}</span><span class="trk day" data-tip="${esc(p.b.map(b=>clock(b[0]*1000)+'–'+clock(b[1]*1000)).join(', '))}"${files?` data-tip-d="${plural(files,'file')} not committed"`:''}>${p.b.map(b=>`<i style="left:${pc(b[0])}%;width:max(4px,${(pc(b[1])-pc(b[0])).toFixed(1)}%)"></i>`).join('')}</span><small class="rt ${w?'w':''}">${w?w+' waiting':k?k+' working':f?f+' finished':'Quiet'}</small></div>`}).join(''));
}
// Who waits first (three at most, so they never crowd out the news; the sidebar has them all), then what finished unread, what works, and what else finished today.
function sinceCard(){
  const t0=dayStart(),rank=s=>s.status==='wait'?0:s.unread?1:s.status==='work'?2:3;
  const l=A.sessions.filter(s=>!s.done&&(rank(s)<3||s.mts>t0)).sort((a,b)=>rank(a)-rank(b)||(rank(a)?b.mts-a.mts:(a.waitNo||0)-(b.waitNo||0))).filter((s,i)=>i<3||rank(s)).slice(0,6);
  return hcard('since','Since you looked',l.length?l.map(s=>`<button class="hr" data-sid="${s.id}">${tile(s.project)}</span><span class="gx"><b>${esc(s.title)}</b><small class="${s.status==='wait'?'w':''}">${esc(s.status!=='idle'?s.line:s.say||'Finished')}</small></span>${cmOf(s)}<time>${ago(s.mts)}</time></button>`).join(''):'<p>Nothing new.</p>');
}
function limitCards(){
  const tr=new Map((H.d?.trends||[]).map(t=>[t.name,t]));
  return A.profiles.length?`<div class="hpfs">${A.profiles.map(p=>{const full=Math.max(p.h5||0,p.d7||0)>=100,why=p.failed&&WHY[p.failed],r=full&&(p.d7||0)>=100?p.r7:p.r5,t=tr.get(p.name),say=why?why.split(' · ')[0]:p.reading&&!p.at?'Reading…':r?`${full?'Clears':'Resets'} in ${until(r)}`:'';
    return `<button class="hcd hpf" data-prof="${esc(p.name)}"><span class="top"><b>${esc(p.name)}</b><small class="${full?'hot':why?'w':''}">${esc(say)}</small></span>${winMeter(p,'h5',t)}${winMeter(p,'d7',t)}</button>`}).join('')}</div>`:'';
}

function perDay(turns,days,back=0){const base=dayStart(days-1+back),out=new Array(days).fill(0);for(const t of turns){const i=Math.floor((t-base)/86400);if(i>=0&&i<days)out[i]++}return out}
// Settings, Reports: when you worked, as a day, a week or the last 30 days, in rows per project or per profile. A day and a week
// show each stretch of work; 30 days is a heatmap of the messages you wrote. A click on a day opens that day.
const TV={scale:localStorage.getItem('ww.tscale')||'week',by:localStorage.getItem('ww.tby')||'projects',back:0};
const TSCALES=[['day','Day'],['week','Week'],['30','30 days']],TMAX={day:29,week:3,30:0};
function trange(){const b=TV.back;
  if(TV.scale==='day')return {s:dayStart(b),e:dayStart(b-1),label:b===0?'Today':b===1?'Yesterday':dayName(dayStart(b))};
  if(TV.scale==='week'){const s=dayStart(6+7*b),e=dayStart(7*b-1);return {s,e,label:b===0?'Last 7 days':`${dayName(s)} – ${dayName(e-1)}`}}
  return {s:dayStart(29),e:dayStart(-1),label:'Last 30 days'};
}
const daysBack=t=>Math.round((dayStart(0)-new Date(t*1000).setHours(0,0,0,0)/1000)/86400);
const tclip=(b,r)=>Math.max(0,Math.min(b[1],r.e)-Math.max(b[0],r.s));
// Stretches of work laid over each other: those that overlap become one.
function unite(l){const out=[];for(const [s,e] of [...l].sort((a,b)=>a[0]-b[0])){const o=out[out.length-1];if(o&&s<=o[1])o[1]=Math.max(o[1],e);else out.push([s,e])}return out}
function timeView(){
  const a=H.act,r=trange(),now=Date.now()/1000,span=r.e-r.s,profs=A.profiles.length>1;
  const by=profs?TV.by:'projects';
  const rows=(a?.[by]||[]).map(p=>({...p,b:p.blocks.filter(b=>tclip(b,r)>0),t:p.turns.filter(t=>t>=r.s&&t<r.e)}))
    .map(p=>({...p,secs:p.b.reduce((n,b)=>n+tclip(b,r),0)})).filter(p=>p.b.length||p.t.length).sort((x,y)=>y.secs-x.secs||y.t.length-x.t.length).slice(0,8);
  // the numbers: time by the clock, so sessions side by side count once, over every project, also those past the rows shown
  const each=a?.projects||[],all=unite(each.flatMap(p=>p.blocks).filter(b=>tclip(b,r)>0)),secs=all.reduce((n,b)=>n+tclip(b,r),0),msgs=each.reduce((n,p)=>n+p.turns.filter(t=>t>=r.s&&t<r.e).length,0);
  const perDayS=new Map();for(const b of all)for(let s=Math.max(b[0],r.s),end=Math.min(b[1],r.e);s<end;){   // a stretch past midnight belongs to both days
    const d=new Date(s*1000);d.setHours(0,0,0,0);const k=d.getTime()/1000;d.setDate(d.getDate()+1);const e=Math.min(end,d.getTime()/1000);perDayS.set(k,(perDayS.get(k)||0)+e-s);s=e}
  const best=[...perDayS].sort((x,y)=>y[1]-x[1])[0];
  const hrs=v=>(v/3600).toFixed(v<36000?1:0);
  const stat=(v,l,c='')=>`<div class="hstat ${c}"><b>${a?esc(String(v)):skl('56px','num')}</b><span>${l}</span></div>`;
  const stats=TV.scale==='day'
    ?[stat(hrs(secs),'hours of work'),stat(msgs,msgs===1?'message':'messages'),stat(all.length,all.length===1?'stretch':'stretches'),stat(all.length?clock(Math.min(...all.map(b=>b[0]))*1000)+'–'+clock(Math.min(r.e,Math.max(...all.map(b=>b[1])))*1000):'–','first to last','rng')]
    :[stat(hrs(secs),'hours of work'),stat(msgs,msgs===1?'message':'messages'),stat(perDayS.size,perDayS.size===1?'day worked':'days worked'),stat(best?new Date(best[0]*1000).toLocaleDateString([],{day:'numeric',month:'short'}):'–','busiest day')];
  // the bar above: scale, back and forth, and what the rows are
  const max=TMAX[TV.scale];
  const bar=`<div class="ttb"><div class="dseg">${TSCALES.map(([k,n])=>`<button class="${TV.scale===k?'on':''}" data-tscale="${k}">${n}</button>`).join('')}</div>
    ${max?`<span class="tnav"><button class="ib" data-tstep="1" ${TV.back>=max?'disabled':''} data-tip="Earlier">${svg('chevL')}</button><button class="ib" data-tstep="-1" ${TV.back<=0?'disabled':''} data-tip="Later">${svg('chevR')}</button></span>`:''}
    <b class="tlbl">${esc(r.label)}</b><span class="gap"></span>
    ${profs?`<div class="dseg">${[['projects','Projects'],['profiles','Profiles']].map(([k,n])=>`<button class="${by===k?'on':''}" data-tby="${k}">${n}</button>`).join('')}</div>`:''}</div>`;
  const name=p=>`<span class="hpn">${tile(p.name,'s')}</span>${esc(p.name)}</span>`;
  let body;
  if(!a){   // the first time, before any history has been read: the rows' shape, shimmering
    body=TV.scale==='30'?`<div class="heat">${[0,1,2].map(()=>`<span class="hpn">${skl('70%','ln')}</span>`+'<i class="c sk"></i>'.repeat(30)).join('')}</div>`
      :`<div class="lanes">${[0,1,2].map(i=>`<div class="lane"><span class="hpn">${skl('70%','ln')}</span><span class="ltrk"><span class="sk bar" style="left:${8+i*21}%;width:${18+i*9}%"></span></span></div>`).join('')}</div>`;
  }else if(!rows.length)body=`<div class="hwait">Nothing ${TV.scale==='day'?'on this day':TV.scale==='week'?'in these 7 days':'in the last 30 days'}.</div>`;
  else if(TV.scale==='30'){
    const ds=rows.map(p=>({...p,days:perDay(p.t,30)})),mx=Math.max(1,...ds.flatMap(p=>p.days)),lv=n=>n?Math.max(1,Math.ceil(n/mx*4)):0;
    body=`<div class="heat">${ds.map(p=>name(p)+p.days.map((n,i)=>`<i class="c v${lv(n)}" data-tday="${29-i}" data-tip="${esc(p.name)} · ${dayName(dayStart(29-i))} · ${n?plural(n,'message'):'nothing'}"></i>`).join('')).join('')}
      <span></span><span class="hax">30 days ago</span><span class="hax r">Today</span></div>`;
  }else{
    const pos=t=>((t-r.s)/span*100).toFixed(2)+'%';
    const ticks=TV.scale==='day'?[0,3,6,9,12,15,18,21].map(h=>[r.s+h*3600,String(h).padStart(2,'0')+':00',null])
      :[...Array(7)].map((_,i)=>{const d=dayStart(6+7*TV.back-i);return [d,new Date(d*1000).toLocaleDateString([],{weekday:'short'}),6+7*TV.back-i]});
    body=`<div class="lanes">${rows.map(p=>`<div class="lane">${name(p)}<span class="ltrk" style="--h:${hueOf(p.name)}">${ticks.map(t=>`<u style="left:${pos(t[0])}"></u>`).join('')}${p.b.map(b=>{const s0=Math.max(b[0],r.s),s1=Math.min(b[1],r.e);
        return `<b style="left:${pos(s0)};width:max(3px,${((s1-s0)/span*100).toFixed(2)}%)" ${TV.scale==='week'?`data-tday="${daysBack(s0)}"`:''} data-tip="${esc(p.name)} · ${esc(new Date(s0*1000).toLocaleDateString([],{weekday:'short'}))} ${clock(s0*1000)}–${clock(s1*1000)}${b[2]?' · '+plural(b[2],'message'):''}"></b>`}).join('')}${now>r.s&&now<r.e?`<s style="left:${pos(now)}"></s>`:''}</span></div>`).join('')}
      <div class="lane days"><span></span><span class="ltrk">${ticks.map(t=>`<em style="left:${TV.scale==='day'?pos(t[0]):`calc(${pos(t[0])} + ${(50/7).toFixed(2)}%)`}" ${t[2]!=null?`data-tday="${t[2]}" class="z"`:''}>${t[1]}</em>`).join('')}</span></div></div>`;
  }
  const leg=TV.scale==='30'&&a&&rows.length?`<span class="hleg">Less${[0,1,2,3,4].map(i=>`<i class="c v${i}"></i>`).join('')}More</span>`:'';
  return [['tbar',`<section class="hs">${bar}</section>`],['tstats',`<section class="hs"><div class="hstats">${stats.join('')}</div></section>`],hsec('tbody',TV.scale==='30'?'Messages per day':'Stretches of work',leg,body)];
}
// What is new that is about no session here (design/round123.html): an update, a profile that is signed out, a session
// waiting on the other side. Sessions have their cards, on the Wall too. `need`: it waits for you; `id`: what makes it this news.
function homeNews(){
  const out=[],u=updView(),c=ccView(),b=(t,d,p)=>`<button class="wlb ${p?'p':'q'}" ${d}>${esc(t)}</button>`,spin='<i class="spin"></i>';
  for(const p of A.profiles)if(p.lapsed||p.failed==='expired'||p.failed==='signin')out.push({id:'out:'+p.name,need:true,ic:'user',t:p.name+' is signed out',d:'Its sessions pause until you sign in again.',b:b('Sign in',`data-signin="${esc(p.name)}"`,1)});
  for(const x of envWaits())out.push({id:'env:'+x.id,need:true,ic:'chat',t:`${plural(x.n,'session')} in ${x.label} ${x.n>1?'need':'needs'} you`,d:'Switching shows them. What runs here goes on.',b:b('Switch to '+x.label,`data-env="${esc(x.id)}"`,1)});
  if(u){const go=canRestart()?'Restart':'Update',titles=(A.update?.titles||[]).join(' · ');
    out.push({id:u.k==='going'?null:`upd:${u.k==='busy'?'ready':u.k}:${A.update?.head||''}`,bad:u.k==='fail',ic:u.k==='fail'?'alert':'up',t:u.t,d:u.k==='ready'&&titles?`${u.d}: ${titles}`:u.d,
      b:u.k==='going'?spin:b('Later','data-u="later"')+(u.k==='fail'?b('Show','data-u="show"',1):u.k==='done'?(canRestart()?b('Restart','data-u="restart"',1):''):b(u.k==='busy'?go+' anyway':go,'data-u="go"',1))})}
  if(c)out.push({id:c.k==='going'?null:`cc:${c.k}:${c.v}`,bad:c.k==='fail',ic:c.k==='fail'?'alert':'up',t:c.t,d:c.d,b:c.k==='going'?spin:c.k==='done'?b('OK','data-c="later"'):b('Later','data-c="later"')+(c.k==='fail'?b('Show','data-c="show"'):'')+b('Update','data-c="go"',1)});
  return out}
// The mark on the Wall's Home button: news Home has not shown yet. A profile signed in again, or nobody waiting on the
// other side any more, is forgotten, so the next time is news again.
const NEWS=(()=>{let l=[];try{l=JSON.parse(localStorage.getItem('ww.homeSeen')||'[]')}catch{}return new Set(Array.isArray(l)?l:[])})();
function newsSeen(looked){
  const n=homeNews().filter(x=>x.id),ids=new Set(n.map(x=>x.id)),was=[...NEWS].join();
  for(const id of [...NEWS])if(!ids.has(id)&&(id.startsWith('env:')&&ENV.st[id.slice(4)]||id.startsWith('out:')&&A.ready&&!A.profiles.some(p=>'out:'+p.name===id&&p.reading)))NEWS.delete(id);
  if(looked)for(const id of ids)NEWS.add(id);
  if([...NEWS].join()!==was)localStorage.setItem('ww.homeSeen',JSON.stringify([...NEWS].slice(-30)));
  return n.filter(x=>!NEWS.has(x.id))}
const newsCard=()=>`<section class="hcd h-news" aria-label="News">${homeNews().map(x=>`<div class="hr ${x.need?'need':x.bad?'bad':''}"><span class="hni">${svg(x.ic)}</span><span class="gx"><b>${esc(x.t)}</b><small data-tip="${esc(x.d)}">${esc(x.d)}</small></span><span class="hnb">${x.b}</span></div>`).join('')}</section>`;
function renderHome(){
  const on=isHome(),d=$('dash');
  d.hidden=!on;$('hbar').hidden=!on||PHONE||!!PANE;$('hGames').hidden=!gamesOn();$('main').classList.toggle('home',on);if(!PHONE&&!PANE){renderBgs();renderWall()}
  if(!on||inWall()||PHONE&&phScreen()!=='home')return;
  const parts=PHONE?phHome():[['say',`<h1 class="hh1">${homeSays()}</h1>`],...(seasonCard()?[['season',seasonCard()]]:[]),...(homeNews().length?[['news',newsCard()]]:[]),...(gamesCard()?[['games',gamesCard()]]:[]),['cols',`<div class="hcols">${lookOf().kind==='belt'?todayCard().replace('</h2>','</h2>'+BELTRIB):todayCard()}${sinceCard()}</div>`],['prof',`<div>${limitCards()}</div>`]];
  patch(d,parts.map(([k,h])=>[H.view+':'+k,h]));askSeen();if(CARD.id&&!$('scard').hidden)cardPaint();window.Scenes?.fit();
  // A section fades in when it first appears, not each time a reading redraws it.
  for(const el of d.children){if(H.seen.has(el.dataset.k))el.style.animation='none';H.seen.add(el.dataset.k)}
  if(!PHONE&&!PANE&&!document.hidden)newsSeen(true);
}
$('dash').onclick=async e=>{
  const t=e.target;
  if(t.closest('[data-seaoff]')){setLook();return}
  if(t.closest('[data-seaok]')){setLook(season()?.k);return}
  const nw=t.closest('.h-news');if(nw){const b=t.closest('button');if(!b)return;hideTip();const d=b.dataset;
    if(d.u)updAct(d.u);else if(d.c)ccAct(d.c);else if(d.env)envGo(d.env);else if(d.signin){openSettings(1,d.signin);startLogin(d.signin)}return}
  if(t.closest('[data-gplay],[data-gnever]'))return gamesClick(t);
  if(t.closest('[data-limrefresh]')){api('limits/refresh',{}).catch(err=>oops(err.message));A.profiles.forEach(p=>p.reading=true);renderHome();return}
  const an=t.closest('[data-nact],[data-nopt]');if(an){const x=A.sessions.find(x=>x.id===an.closest('[data-sid]').dataset.sid);if(x)answerHere(x,an);return}
  const pr=t.closest('[data-prof]');if(pr){if(PHONE)return;hideTip();openSettings(STABS.indexOf('Profiles'),pr.dataset.prof);return}
  const s=t.closest('[data-sid]');if(s){hideTip();cardOff();openSession(s.dataset.sid)}
};
// Reports, in Settings.
function renderReports(pg){loadActivity();pg.innerHTML='<div class="pgh">Reports</div>'+timeView().map(([,h])=>h).join('')}
function reportClick(t){
  const tsc=t.closest('[data-tscale]'),tby=t.closest('[data-tby]'),tst=t.closest('[data-tstep]'),td=t.closest('[data-tday]');if(!(tsc||tby||tst||td))return false;
  if(tsc){TV.scale=tsc.dataset.tscale;TV.back=0;localStorage.setItem('ww.tscale',TV.scale)}
  else if(tby){TV.by=tby.dataset.tby;localStorage.setItem('ww.tby',TV.by)}
  else if(tst)TV.back=Math.max(0,Math.min(TMAX[TV.scale],TV.back+ +tst.dataset.tstep));
  else{TV.scale='day';TV.back=+td.dataset.tday}
  hideTip();renderSettings();return true}

// The theme (ui/scenes.js draws it; design/round127.html, round129.html, round131.html): one choice, seen on the Wall and Home, and behind a
// session when asked. Kept in this window. A seasonal theme comes by itself on its days and leaves again; choosing another
// while it is here keeps it away until its next time. Those from Latvia come only where the clock is Latvia's.
// The file is read only where there is something to draw: not on a phone, nor in the Wall's panes.
const LOOKN={dawn:'Dawn',contour:'Contour',silk:'Silk',mist:'Mist',grid:'Grid',none:'Plain',neb:'Nebula',sky:'Constellation',pond:'Pond',snow:'Snow',jani:'Midsummer',belt:'Independence',hallow:'Halloween'};
const LOOKSAY={dawn:'Soft light that shifts slowly, and leans to your pointer.',contour:'Lines of a map. A low hill rises under your pointer.',silk:'Folds of cloth. They ease as you pass.',mist:'Ridges in fog, with a little depth.',grid:'Fine dots that make room for your pointer. Click for a ripple, or hold to gather them.',none:'No background.',
  neb:'One sky. A project lights a part of the gas, its sessions are the stars in it, and the moons are your limits.',sky:'A star chart. Projects are the constellations and sessions their stars; the bar on it chooses parchment or night.',pond:'Sessions are the koi. Click to feed them.',
  snow:'Flakes open near your pointer, and snow gathers on what lies still. Brush it off.',jani:'People round the fire, and a couple that leaps over it. Click the fire.',belt:'Pull the belt along. Click a sign on it, and it spreads over the background.',hallow:'Point at the moon, click a lantern.'};
// Is what lies behind it dark? These are in the light theme too; the star chart on the Wall is as its own dial says.
const NIGHTS=['neb','hallow'],chartInk=()=>{const m=localStorage.getItem('ww.chart');return m==='paper'||m==='night'?m:'auto'};
const nightLook=(k,dark)=>NIGHTS.includes(k)||(k==='sky'&&inWall()&&chartInk()!=='auto'?chartInk()==='night':dark);
const LOOKS=[['Calm',['dawn','contour','silk','mist','grid','none']],['With your sessions in it',['neb','sky','pond']]];
// month and day, first and last; 1: only on Latvian time
const SEASONS=[['snow',1201,106],['belt',424,507,1],['jani',617,625,1],['hallow',1025,1101],['belt',1111,1125,1]];
const dayNow=()=>new Date(localStorage.getItem('ww.day')||Date.now());   // ww.day: another day, to see a season early
function season(){
  const d=dayNow(),n=(d.getMonth()+1)*100+d.getDate(),lv=Intl.DateTimeFormat().resolvedOptions().timeZone==='Europe/Riga';
  for(const [k,a,b,own] of SEASONS)if((lv||!own)&&(a<=b?n>=a&&n<=b:n>=a||n<=b))
    return {k,a,key:`${k}-${d.getFullYear()-(a>b&&n<=b?1:0)}-${a}`,till:new Date(2026,(b/100|0)-1,b%100).toLocaleDateString('en-GB',{day:'numeric',month:'long'})};
  return null}
// Not told anywhere: five quick clicks on the heading over the themes, in Settings or on the Wall, and the seasonal ones can be
// chosen on any day; five more and they are a secret again, and the everyday theme from before is back.
const SEASONAL=['snow','belt','jani','hallow'],lookAll=()=>localStorage.getItem('ww.seasons')==='all',KNOCK={n:0,t:0};
function lookKnock(){
  const t=performance.now();KNOCK.n=t-KNOCK.t<700?KNOCK.n+1:1;KNOCK.t=t;if(KNOCK.n<5)return false;
  KNOCK.n=0;if(lookAll())for(const k of ['ww.seasons','ww.belt'])localStorage.removeItem(k);else localStorage.setItem('ww.seasons','all');lookNow();return true}
// The belt follows the calendar: a day of its season, or whole outside of it. While the seasonal themes are unlocked the season
// and the day can be chosen (beltCtl); during the season itself that holds until the next day.
const BELTD={nov:[10,11,15],may:[3,24,14]};   // month from 0, first day, days
const readKept=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
function beltNow(){
  const t=dayNow(),n=(t.getMonth()+1)*100+t.getDate(),Y=t.getFullYear(),sea=season(),here=sea?.k==='belt',s=here?(sea.a===424?'may':'nov'):n>=1111||n<424?'nov':'may',[m,d0,len]=BELTD[s];
  const o=lookAll()?readKept('ww.belt'):null,y=s==='nov'&&n<424?Y-1:Y;
  if(BELTD[o?.s]&&(!here||o.on===t.toDateString()))return {s:o.s,d:Math.max(0,Math.min(BELTD[o.s][2]-1,o.d|0)),y:o.s===s?y:Y,k:'set-'+o.s,set:true};
  return here?{s,d:Math.round((Date.UTC(Y,t.getMonth(),t.getDate())-Date.UTC(Y,m,d0))/864e5),y,k:`${s}-${y}`}:{s,d:len-1,y,k:'set-'+s,set:true}}
const beltCtl=()=>lookAll()&&lookOf().kind==='belt'?`<div class="bctl"><span class="lseg"><button data-belts="nov">November</button><button data-belts="may">May</button></span><input type="range" min="0" data-beltd aria-label="Day"><output></output></div>`:'';
function beltSync(){const b=beltNow(),[m,d0,len]=BELTD[b.s],day=new Date(b.y,m,d0+b.d).toLocaleDateString('en-GB',{day:'numeric',month:'long'});
  for(const e of document.querySelectorAll('.bctl')){for(const x of e.querySelectorAll('[data-belts]')){const on=x.dataset.belts===b.s;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)}
    const i=e.querySelector('input');i.max=len-1;if(+i.value!==b.d)i.value=b.d;i.setAttribute('aria-valuetext',day);e.querySelector('output').textContent=day}}
function beltSet(s,d){localStorage.setItem('ww.belt',JSON.stringify({s,d,on:dayNow().toDateString()}));beltSync();lookNow()}
document.addEventListener('input',e=>{if(e.target.matches?.('[data-beltd]'))beltSet(beltNow().s,+e.target.value)});
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-belts]');if(b&&b.dataset.belts!==beltNow().s)beltSet(b.dataset.belts,BELTD[b.dataset.belts][2]-1)});
const BELTRIB=(b=>`<svg class="rib" viewBox="0 0 48 60" aria-hidden="true"><clipPath id="ribc"><path d="M0 0H48V44L24 56 0 44Z"/></clipPath><g clip-path="url(#ribc)">${b(19,1)}${b(-19,0)}</g><circle cx="24" cy="43" r="1.9"/></svg>`)((t,f)=>`<g transform="rotate(${t} 24 50)"><path class="r" d="M18 3h12v47H18z"/><path class="w" d="M22.6 3h2.8v47h-2.8z"/>${f?'<path class="s" d="M18 3h12v47H18z"/>':''}</g>`);
const seaKept=()=>{try{return JSON.parse(localStorage.getItem('ww.season'))||{}}catch{return {}}};
function lookOf(){
  const fits=k=>LOOKS.some(g=>g[1].includes(k))||lookAll()&&SEASONAL.includes(k),base=['ww.look','ww.lookWas'].map(k=>localStorage.getItem(k)).find(fits)||'neb',sea=season(),m=sea&&seaKept(),off=!!m&&m.key===sea.key&&m.off;
  return {kind:sea&&!off?sea.k:base,base,sea,note:sea&&base!==sea.k&&!(m.key===sea.key&&(m.off||m.seen))}}
const lookGroups=()=>{const {sea}=lookOf();return [...(sea?[[`Until ${sea.till}`,[sea.k]]]:[]),...(lookAll()?[['Seasonal',SEASONAL.filter(k=>k!==sea?.k)]]:[]),...LOOKS]};
function setLook(k){
  const {sea}=lookOf();if(k===sea?.k)localStorage.setItem('ww.season',JSON.stringify({key:sea.key,seen:true}));
  else{if(k){const was=localStorage.getItem('ww.look');if(SEASONAL.includes(k)&&was&&!SEASONAL.includes(was))localStorage.setItem('ww.lookWas',was);localStorage.setItem('ww.look',k)}if(sea)localStorage.setItem('ww.season',JSON.stringify({key:sea.key,off:true}))}
  lookNow()}
const lookMoves=()=>localStorage.getItem('ww.motion')!=='off',lookBehind=()=>localStorage.getItem('ww.behind')==='on',lookLimits=()=>localStorage.getItem('ww.limits')!=='off';
const lookSet=(what,on)=>{localStorage.setItem('ww.'+what,on?'on':'off');lookNow()};
// Painted anew, with what the sessions are now: nothing that was kept is used again.
const lookRedraw=()=>{if(!window.Scenes)return;sceneFeed();Scenes.redraw()};
const lookNow=()=>{if(WL.on)wallLook();else renderHome()};
// Before 0.32 the Wall, Home, sessions and the sidebar each had a background of their own: the Wall's is the theme now.
{const L=localStorage,w=L.getItem('ww.bg.wall'),se=L.getItem('ww.bg.session');
  if(!L.getItem('ww.look')&&w)L.setItem('ww.look',LOOKN[w]?w:'neb');if(se&&se!=='none'&&!L.getItem('ww.behind'))L.setItem('ww.behind','on');
  if(L.getItem('ww.motion.wall')==='never')L.setItem('ww.motion','off');if(L.getItem('ww.limits.session')==='off')L.setItem('ww.limits','off');
  for(const k of ['ww.hbg','ww.hlive','ww.wall','ww.skylabels',...['wall','home','session','side'].flatMap(p=>['bg','motion','limits'].map(x=>`ww.${x}.${p}`))])L.removeItem(k)}
const inbox=()=>A.sessions.filter(s=>!s.done).sort((a,b)=>b.mts-a.mts);
let scP=null;
const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no(new Error('The background could not be read.'))};document.body.append(s)});
// The puzzles are needed on Home too, where the theme may be none.
let puP=null;const puzzles=()=>puP||=script('puzzles.js').catch(e=>{puP=null;throw e});
const scenes=()=>scP||=Promise.all([puzzles(),script('painter.js')]).then(()=>Promise.all([script('chart.js'),script('nebula.js')])).then(()=>script('scenes.js')).then(sceneInit).catch(e=>{scP=null;throw e});
const numOf=id=>{let h=7;for(const c of id)h=(h*33+c.charCodeAt(0))>>>0;return h%9973};
// A session as the Wall tells it: one that finished and was not looked at since is done, the others that rest are quiet.
const wallSt=s=>s.status==='wait'?'wait':worksOn(s)?'work':s.unread||NOW.ended.has(s.id)?'done':'idle';
// What the scenes draw: the newest sessions still in the sidebar, seven a project at most, in the projects used last.
function sceneFeed(){
  if(!window.Scenes)return;
  const most=innerWidth<760?4:6,ps=[],n={},ss=[];
  for(const s of inbox().sort((a,b)=>(b.status!=='idle')-(a.status!=='idle')||b.mts-a.mts)){
    if(!ps.includes(s.project)){if(ps.length>=most)continue;ps.push(s.project)}
    if((n[s.project]=(n[s.project]||0)+1)>7)continue;
    ss.push({sid:s.id,id:numOf(s.id),p:s.project,t:s.title.length>90?s.title.slice(0,89)+'…':s.title,say:(s.status!=='idle'?s.line:s.say||H.d?.words?.[s.id]?.text)||'',st:wallSt(s),h:hueOf(s.project),pf:A.profiles.findIndex(p=>p.name===s.profile)})}
  Scenes.set({sessions:ss,projects:ps.map(p=>({n:p,l:monogram(p),h:hueOf(p)})),
    profiles:A.profiles.map(p=>({n:p.name,u:lpOut(p)?1:Math.min(1,(p.h5||0)/100),d:Math.min(1,(p.d7||0)/100),h:hueOf(p.name),back:lpOut(p)?lpBack(p):'',r5:p.r5?clock(p.r5*1000):'',r:lpOut(p)?(lpBack(p)?'back '+lpBack(p):'at its limit'):p.r5?'resets in '+until(p.r5):''}))})}
const lpOut=p=>Math.max(p.h5||0,p.d7||0)>=100;
const lpBack=p=>{const r=p[WIN[(p.d7||0)>=100?'d7':'h5'][1]];return r?clock(r*1000):''};

/* ---- behind Home and a session ---- */
function renderBgs(){
  if(PHONE)return;
  const s=selSession(),place=inWall()?null:isHome()?'home':!V.isNew&&s?'session':null,{kind}=lookOf(),el=$('hbg'),Sc=window.Scenes;
  const p=place&&profile(place==='session'?(s.profile||V.run?.profile):V.profile),use=p?Math.max(p.h5||0,p.d7||0):0,warn=!lookLimits()?'':use>=100?'hot':use>=80?'warm':'';
  const on=!PANE&&kind!=='none'&&(place==='home'||place==='session'&&lookBehind());
  el.hidden=!on&&!warn;el.className='hbg'+(warn?' '+warn:'');$('hbgCv').hidden=!on;
  $('main').classList.toggle('bgpage',on&&place==='session');$('main').classList.toggle('nightbg',on&&place==='home'&&NIGHTS.includes(kind));barDark();
  if(!on){if(Sc?.on&&Sc.place!=='wall')Sc.stop();return}
  if(!Sc){scenes().then(renderBgs,()=>{});return}
  sceneFeed();Sc.opt({quiet:true,moving:lookMoves()&&(place==='home'||s.status==='work')});
  if(!Sc.on||Sc.place!==place||Sc.kind!==kind)Sc.start({place,el,canvas:$('hbgCv'),top:place==='home'?$('hbgTop'):null,kind})}
/* What a scene is told of the window: where the cards lie that snow falls on, and where a fire or a lantern may stand. */
const lookR={};
function lookRects(place){
  const o=$(place==='wall'?'wall':'main').getBoundingClientRect(),n={},out=[];
  for(const e of document.querySelectorAll(place==='wall'?'#wlDock .wlcard,#wlPanes .wlpane,#wlTop .wlpill':'#dash .hcd,#dash .hpf')){const q=e.getBoundingClientRect();if(!q.width||q.top<o.top)continue;
    const c=e.classList[0],k=e.dataset.id||e.dataset.prof||c+(n[c]=(n[c]||0)+1);out.push({k,id:numOf(k)%97,c,x:q.left-o.left,y:q.top-o.top,w:q.width,h:q.height,r:lookR[c]??=parseFloat(getComputedStyle(e).borderTopLeftRadius)||0})}
  return out}
function lookEnv(place,w,h){
  const R=lookRects(place),i=Math.round,belt=beltNow();
  if(place==='session')return {belt,ground:h-40,fs:.6,band:h-150,fire:w-120,over:false,perch:[],moon:[w-90,120,100]};
  if(place==='home'){const c=R.filter(q=>q.c==='hcd').sort((a,b)=>i(a.y-b.y)||b.x-a.x)[0],end=Math.max(0,...R.map(q=>q.y+q.h)),y=c&&i(c.y),x=c&&i(c.x+c.w);
    return {belt,ground:h-46,fire:i(w/2),fs:Math.max(.55,Math.min(1.05,i((h-end-60)/12.5)/10)),band:h-162,over:true,moon:[w-90,120,i(Math.min(170,h*.24))],perch:c?[{x:x-96,y:y+4,R:19,f:1,t:-.5},{x:x-48,y:y+4,R:27,f:0,t:-.25}]:[]}}
  const d=R.filter(q=>q.c==='wlcard'),g=i(d[0]?.y??h-110),o=!!WL.panes.length,ck=$('wlClk'),c=!ck.hidden&&ck.offsetHeight?ck.offsetTop+ck.offsetHeight/2:0,at=(q,u,R,f,t)=>q&&{x:i(q.x+q.w*u),y:g+5,R,f,t},z=d.at(-1);
  return {belt,ground:o?g-6:g-26,fs:o?.8:1.1,band:i(o?h*.5:g*.56),over:!o,wr:c&&!o?{x:i(w/2),y:i(c),r:i(Math.max(Math.min(124,h*.185),(ck.offsetWidth/2-24)*1.5))}:null,perch:o?[]:[at(d[0],.5,26,2,.5),d.length>2&&at(d.at(-2),.7,30,1,.35),z!==d[0]&&at(z,.72,36,2,-.55),z!==d[0]&&at(z,.34,54,0,-.12)].filter(Boolean)}}
{let t=0;new ResizeObserver(()=>{clearTimeout(t);t=setTimeout(()=>{if(window.Scenes?.on&&Scenes.place!=='wall')Scenes.resize()},120)}).observe($('main'))}
// Snow is brushed wherever the pointer is; the belt is taken hold of where nothing lies over it.
{const m=$('main'),at=e=>{const r=m.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]},free=e=>!e.target.closest('.hcd,.hbar,#hbar,button,a,input,.pop,.fmenu')&&at(e)[0]<$('scroll').offsetLeft+$('scroll').clientWidth,hold=on=>m.classList.toggle('pulls',on);
m.addEventListener('pointermove',e=>{const S=window.Scenes;if(!S?.on||S.place!=='home')return;if(S.sc?.grab){const held=m.classList.contains('pulls');if(!held&&!free(e)){m.classList.remove('onbelt');return S.brush()}m.classList.toggle('onbelt',S.home('move',...at(e)))}else S.brush(...at(e))},{passive:true});
m.addEventListener('pointerdown',e=>{if(!e.button&&free(e)&&window.Scenes?.home('down',...at(e))){hold(true);try{m.setPointerCapture(e.pointerId)}catch{}}});
for(const k of ['pointerup','pointercancel'])m.addEventListener(k,e=>{if(!m.classList.contains('pulls'))return;hold(false);window.Scenes?.home(k==='pointerup'?'up':'cancel',...at(e))});
m.addEventListener('wheel',e=>{const s=$('scroll');if(s.scrollHeight<=s.clientHeight+1&&free(e))window.Scenes?.home('wheel',...at(e),e.deltaY)},{passive:true});
m.addEventListener('pointerleave',()=>{m.classList.remove('onbelt');window.Scenes?.brush()})}
$('scroll').addEventListener('scroll',()=>{if(window.Scenes?.on&&Scenes.place==='home')Scenes.fit()},{passive:true});
const seasonCard=()=>{const {sea,note}=lookOf();return !note||PHONE?'':`<div class="hcd hsea"><span>${LOOKN[sea.k]} is here until ${sea.till}.</span><button class="hbt" data-seaoff>Keep my usual theme</button><button class="ib" data-seaok aria-label="Close">${svg('x')}</button></div>`};
$('hset').onclick=()=>openLook();$('hGames').onclick=()=>V.page==='games'?srvPageOff():gamesOpen();$('hFind').onclick=()=>openFinder();$('hGear').onclick=e=>$('bGear').onclick(e);
const openLook=()=>openSettings(STABS.indexOf('Look'));

/* ---------- the games (design/round140.html) ----------
   Two of them, each played on the Wall in its own scene, whatever the theme is: Constellations on the star chart, and Pond.
   Where they are offered is one setting. Nothing about them has a date, a streak or a reminder. */
const gamesAt=()=>{const v=localStorage.getItem('ww.games');return v==='top'||v==='off'?v:'home'},gamesOn=()=>gamesAt()!=='off'&&!PHONE&&!PANE;
const GAMESAY={home:'New ones are shown on Home. The button at the top right is always there.',top:'Only the button at the top right of Home and the Wall.',off:'Hidden everywhere, also on the Wall.'};
const GAMES={sky:['Constellations','Find the figure among the stars.'],pond:['Pond','Eat, grow, take the pond.']};
function gamesSet(v){
  localStorage.setItem('ww.games',v);if(v==='off'){if(V.page==='games')srvPageOff();if(WL.play)gameBack()}
  if(window.Scenes?.on)Scenes.sc.games?.();renderHome();if(inWall()){wallTop();wallOver()}}
// What a game has that is new: Pond until it was opened once, Constellations each new one until it was opened.
const gamesSeen=()=>{const l=readKept('ww.gamesSeen');return Array.isArray(l)?l:[]};
const gameSaw=id=>{const l=gamesSeen();if(!l.includes(id))localStorage.setItem('ww.gamesSeen',JSON.stringify([...l,id].slice(-80)))};
function gamesNew(){
  if(gamesAt()!=='home'||PHONE||PANE)return [];
  if(!window.Stars){puzzles().then(()=>renderHome(),()=>{});return []}
  const seen=gamesSeen(),T=Stars.tonight(),out=[];
  if(T&&!seen.includes('sky:'+T.k))out.push(['sky',Stars.own.length||seen.some(x=>x.startsWith('sky:'))?'New constellation':'New game: Constellations',`“${T.q}”`]);
  if(!seen.includes('pond')&&!(+localStorage.getItem('ww.pond')))out.push(['pond','New game: Pond',GAMES.pond[1]]);
  return out}
function gamesCard(){
  const l=gamesNew();return !l.length?'':`<section class="hcd h-games" aria-label="Games">${l.map(([k,t,d])=>`<button class="gg" data-gplay="${k}"><i class="gmpic ${k}"></i><span><b>${esc(t)}</b><small>${esc(d)}</small></span></button>`).join('')}<button class="wlb q" data-gnever>Don’t show again</button></section>`}
// Onto the Wall, over its scene. what: 'tonight' (the one to find now, or an invented one when it is found) or 'invented'.
function gamePlay(k,what='tonight'){
  closeAch();if(k==='pond')gameSaw(k);if(V.page)srvPageOff();
  WL.play=k;WL.begin=what;WL.all=WL.look=WL.game=false;if(inWall())wallLook();else setHome('wall')}
function gameBack(){if(window.Scenes?.sc?.playing?.())Scenes.sc.stop();setHome('pick');gamesOpen()}
function gamesOpen(){if(!gamesOn())return;closePops();hideTip();V.page='games';renderList();renderServers();$('gmpg').focus()}
const ACHD={sky:()=>achSky(),pond:()=>achPond()};
function renderGames(){
  const on=V.page==='games',g=$('gmpg');g.hidden=!on;$('hGames').classList.toggle('on',on);if(!on)return closeAch();
  const h=`<div class="sv-h"><h1>Games</h1></div><div class="gm-two">${Object.entries(GAMES).map(([k,[n,d]])=>`<section class="gmc"><button class="gmpic ${k}" data-gplay="${k}" tabindex="-1" aria-hidden="true"></button><div><h2>${n}</h2><p>${d}</p><div class="ro"><button class="wlb p" data-gplay="${k}">Play</button><button class="wlb" data-gach="${k}">${svg('cup')}Achievements</button></div></div></section>`).join('')}</div>`;
  const w=g.querySelector('.sv-wrap');if(w._h!==h){w._h=h;w.innerHTML=h}}
function gamesClick(t){
  const p=t.closest('[data-gplay]'),a=t.closest('[data-gach]');
  if(p){hideTip();return gamePlay(p.dataset.gplay,p.dataset.what)}
  if(a)return puzzles().then(()=>openAch(a.dataset.gach),e=>oops(e.message));
  if(t.closest('[data-gnever]')){gamesSet('top');
    notice({key:'games',t:'Games are at the top right',d:'Settings, Look brings them back',b:[{k:'undo',t:'Undo',go:()=>{ntDrop('games');gamesSet('home')}}]})}}
$('gmpg').onclick=e=>gamesClick(e.target);
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||V.page!=='games'||$('gmd').open||!$('sdim').hidden||!$('fdim').hidden||!$('dim').hidden||document.querySelector('.fmenu:not([hidden]),.pop:not([hidden])'))return;e.stopPropagation();srvPageOff()},true);
/* what you have done, in a panel of its own */
const closeAch=()=>{if($('gmd').open)$('gmd').close()};
function openAch(k){const d=$('gmd');d.setAttribute('aria-label',GAMES[k][0]+': achievements');d.innerHTML=`<header><h2>${GAMES[k][0]}</h2><button class="ib" data-gx aria-label="Close">${svg('x')}</button></header>${ACHD[k]()}`;d.scrollTop=0;if(!d.open)d.showModal()}
const starPic=o=>{const P=o.p,m=[0,1].map(i=>(Math.min(...P.map(p=>p[i]))+Math.max(...P.map(p=>p[i])))/2),z=15/Math.max(...P.flatMap(p=>[Math.abs(p[0]-m[0]),Math.abs(p[1]-m[1])])),Q=P.map(p=>[((p[0]-m[0])*z).toFixed(1),((p[1]-m[1])*z).toFixed(1)]);
  return `<svg viewBox="-20 -20 40 40" aria-hidden="true"><path d="${o.e.map(([a,b])=>`M${Q[a]}L${Q[b]}`).join('')}"/>${Q.map(q=>`<circle cx="${q[0]}" cy="${q[1]}" r="1.7"/>`).join('')}</svg>`};
const ZSIGN=['M0 9C0-2-2-9-6-9C-9-9-9-4-6-4M0 9C0-2 2-9 6-9C9-9 9-4 6-4','M5.2 3A5.2 5.2 0 1 1 5.2 2.99M-7-9C-5-3-3-2 0-2C3-2 5-3 7-9','M-7-9C-3-7 3-7 7-9M-7 9C-3 7 3 7 7 9M-3-7.6L-3 7.6M3-7.6L3 7.6','M-2.4-2A2.6 2.6 0 1 1-2.4-2.01M-7.6-3C-5-8 4-8 8-5M7.6 2A2.6 2.6 0 1 1 7.6 1.99M7.6 3C5 8-4 8-8 5','M-1 1A3 3 0 1 1-1 .99M-2-1.5C-6-9 5-11 4-4C3 1 1 4 2 7C3 10 6 9 7 7','M-9-7C-7-8-6-6-6-4L-6 6M-6-4C-5-8-2-8-2-4L-2 6M-2-4C-1-8 2-8 2-4L2 5C2 8 4 9 6 10M2-3C5-7 8-4 7 0C6 4 2 7-1 9','M-8 7L8 7M-8 2L-3 2C-7-2-4-8 0-8C4-8 7-2 3 2L8 2','M-9-7C-7-8-6-6-6-4L-6 6M-6-4C-5-8-2-8-2-4L-2 6M-2-4C-1-8 2-8 2-4L2 5C2 8 5 8 8 5M5.5 4.5L8.4 4.6L8.2 7.6','M-8 8L8-8M2-8L8-8L8-2M-5 0L1 6','M-8-7C-5-8-4-5-4-1L-4 4M-4-1C-3-7 1-8 1-3L1 5C1 9-2 10-4 9M1 3C2-1 7-1 7 3C7 7 2 7 1 3','M-8-2L-5-5L-2-2L1-5L4-2L8-5M-8 4L-5 1L-2 4L1 1L4 4L8 1','M-6-9C-2-4-2 4-6 9M6-9C2-4 2 4 6 9M-7 0L7 0'];
function achSky(){
  Stars.read();const {REAL,own,inv,SIGNS}=Stars,n=Stars.total(),cell=o=>`<li><button data-star="${o.k}" aria-label="${esc(o.n)}">${starPic(o)}</button></li>`;
  return `<div class="gmh"><h3>Your sky</h3><span>${own.length} of ${REAL.length}</span></div><ul class="g">${own.map(k=>cell(Stars.of(k))).join('')}${(Stars.all()?Stars.SECRET:[]).map(cell).join('')}${'<li class="no" aria-hidden="true"><i></i></li>'.repeat(REAL.length-own.length)}</ul><div class="nm" data-nm="own" aria-live="polite">${own.length?'':'What you find is kept here.'}</div>
<div class="gmh"><h3>Invented</h3><span>${inv.length} found</span><button class="wlb" data-gplay="sky" data-what="invented">Play one</button></div>${inv.length?`<ul class="g">${inv.map(k=>cell(Stars.of(k))).join('')}</ul>`:''}<div class="nm" data-nm="inv" aria-live="polite"></div>
<div class="gmh"><h3>The zodiac</h3><span>Every five you find turn a sign gold</span></div><ul class="zd">${SIGNS.map((s,i)=>{const g=Math.max(0,Math.min(5,n-i*5));return `<li class="${g===5?'au':''}" data-tip="${s}"><svg viewBox="-11 -12 22 24" role="img" aria-label="${s}${g===5?', gold':g?`, ${g} of 5`:''}"><path d="${ZSIGN[i]}"/></svg><u>${g&&g<5?[0,1,2,3,4].map(j=>`<i class="${j<g?'y':''}"></i>`).join(''):''}</u></li>`}).join('')}</ul>`}
function achPond(){
  const o=readKept('ww.pondDeeds')||{},got=Array.isArray(o.got)?o.got:[],best=+localStorage.getItem('ww.pond')||0;
  return `<div class="nums"><div><b>${best.toLocaleString()}</b>Best score</div><div><b>${o.big?o.big+'×':'–'}</b>Largest you grew</div><div><b>${(o.ate||0).toLocaleString()}</b>Fish eaten</div></div><ul class="ac">${[['twice','Growing up','Reach twice your size'],['colour','Colour sense','Eat one project in a row until it counts five times'],['hunter','Big fish','Eat a profile that was hunting you'],['breath','Deep breath','Carry three bubbles at once'],['whole','Untouched','Win without losing a bubble'],['win','The pond is yours','Outgrow every profile']]
    .map(([k,n,d])=>`<li class="${got.includes(k)?'ok':''}"><i>${got.includes(k)?svg('check'):''}</i><span><b>${n}</b><small>${d}</small></span></li>`).join('')}</ul>`}
{const d=$('gmd');d.onclick=e=>{if(e.target===d||e.target.closest('[data-gx]'))return d.close();gamesClick(e.target)};
for(const v of ['pointerover','focusin'])d.addEventListener(v,e=>{const b=e.target.closest('[data-star]');if(!b)return;const o=Stars.of(b.dataset.star)||Stars.SECRET.find(o=>o.k===b.dataset.star),inv=Stars.INV.includes(o);d.querySelector(`[data-nm=${inv?'inv':'own'}]`).innerHTML=`<b>${esc(o.n)}</b><br>${esc(o.f||(inv?`“${o.q}”`:''))}`})}

/* ---------- the Wall (design/round108.html to round111.html): the whole window, over a scene ----------
   Up to three sessions stand side by side, by the window's width; one more takes the place of the one opened longest ago,
   unless it is pinned. Along the bottom is a card per session, in places that hold. Each pane is this same page in a frame
   of its own, showing only its session (PANE), so all that works in a session works here; it hears the service through
   this window, which keeps the one connection. A pane that opens a preview, or another panel, is laid over everything.
   The cards of the open sessions come first in the row, in the order they stand; a card, or a pane by its header, is
   dragged to where it should stand (design/round122.html), and the row and the panes always follow each other. */
const NOW={was:new Map(),ended:new Map(),busy:new Set(),ac:null},NOW_KEEP=60000;
const WL={since:new Map(),sinceN:0,panes:[],pins:new Set(),big:null,over:null,foc:null,tick:0,row:[],all:false,look:false,game:false,plan:false,toPlan:null,play:null,begin:null,on:false,t:0,sayT:0,state:null,shot:'',drag:null,down:null,sig:'',snap:false,order:''};
const wallSlots=()=>Math.max(1,Math.min(3,Math.floor((innerWidth-12)/402)));
const wallPane=id=>WL.panes.find(p=>p.id===id),wallOf=win=>WL.panes.find(p=>p.fr.contentWindow===win);
const wallSess=id=>id!=='new'&&!id.startsWith('plan-');   // a window may also hold a new session, or one that is planned
const wallKeep=()=>localStorage.setItem('ww.wallOpen',JSON.stringify({ids:WL.panes.map(p=>p.id).filter(wallSess),pins:[...WL.pins]}));
const tellPane=(p,f)=>{if(p.ready)try{f(p.fr.contentWindow.WW)}catch(e){console.error(e)}};
function sceneInit(){
  Object.assign(Scenes.host,{open:id=>wallShow(id),prof:n=>openSettings(STABS.indexOf('Profiles'),n),say:wallSay,ui:()=>{wallTop();wallOver();barDark()},game:on=>{WL.game=on;wallTop();wallOver()},games:gamesOn,opened:k=>gameSaw('sky:'+k),
    env:lookEnv,rects:lookRects,
    // how far the belt was when it was last seen, and the sign spread from it
    belt:(k,v)=>{if(v)localStorage.setItem('ww.beltSeen',JSON.stringify({k,...v}));else{const o=readKept('ww.beltSeen');return o?.k===k?o:null}},
    // a session, wherever a scene shows it, has the same card as in the sidebar; anything else a line
    tip(t,x,y){const e=$('wlTip');e.hidden=!t||!!t.id;
      if(t?.id){clearTimeout(CARD.off);if(CARD.id===t.id||CARD.want===t.id)return;CARD.want=t.id;clearTimeout(CARD.on);CARD.on=setTimeout(()=>{CARD.want=null;cardOn(t.id,{getBoundingClientRect:()=>({left:x-12,right:x+12,top:y-20})})},CARD.id?60:280);return}
      if(CARD.want||CARD.id){CARD.want=null;clearTimeout(CARD.on);clearTimeout(CARD.off);CARD.off=setTimeout(cardOff,160)}
      if(!t)return;e.innerHTML=`<b>${esc(t.b)}</b><span>${esc(t.s)}</span>`;e.style.left=Math.min(innerWidth-e.offsetWidth-10,x+16)+'px';e.style.top=Math.min(innerHeight-e.offsetHeight-10,y+16)+'px'}});
  Scenes.mount($('wall'),$('wlCv'));
  let rt=0;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(WL.on){Scenes.resize();renderWall()}},120)})}
const wallOpt=()=>({moving:lookMoves(),sound:localStorage.getItem('ww.wallsound')==='on',quiet:!wallFree()});
// A game is played over whatever the theme is: its scene stands in for it, and the open sessions step aside until it is left.
const wallKind=()=>WL.play||lookOf().kind,wallFree=()=>!WL.panes.length||!!WL.play;
function wallLook(){if(!window.Scenes?.on||!WL.on)return;const kind=wallKind();Scenes.opt(wallOpt());if(Scenes.kind!==kind){WL.game=false;Scenes.go(kind)}renderWall();wallBegin()}
function wallBegin(){
  const w=WL.begin,S=window.Scenes;if(!w||!S?.on||S.place!=='wall'||S.kind!==WL.play)return;WL.begin=null;
  if(WL.play==='sky')S.sc.play(w);else if(!S.sc.playing()){WL.game=true;S.GAME.last=null}
  wallTop();wallOver();wallClock()}
// What changed since the last reading: a turn that ended keeps its session marked a minute.
function nowTrack(){
  const t=performance.now();
  for(const s of A.sessions){const was=NOW.was.get(s.id);
    if(was==='work'&&s.status==='idle')NOW.ended.set(s.id,t);
    if(s.status!=='idle')NOW.ended.delete(s.id);
    if(was&&was!=='wait'&&s.status==='wait'&&inWall()&&localStorage.getItem('ww.wallchime')!=='off')chime();
    NOW.was.set(s.id,s.status)}
  for(const [id,at] of NOW.ended)if(t-at>NOW_KEEP)NOW.ended.delete(id)}
function renderWall(){
  nowTrack();
  const wait=A.sessions.filter(s=>s.status==='wait'&&!s.done).length,tt=document.querySelector('title'),want=wait?`(${wait}) Workwood`:'Workwood';if(tt.textContent!==want)tt.textContent=want;   // the window's title counts what waits
  const on=inWall();$('wall').hidden=!on;document.querySelector('.app').classList.toggle('behind',on);document.body.classList.toggle('page-wall',on);drawNotices();
  if(!on){if(WL.on)wallLeave();return barDark()}
  if(WL.drag){if(wallSess(WL.drag.id)&&!A.sessions.some(s=>s.id===WL.drag.id&&!s.done))return wallLand(false);wallAim()}
  if(!WL.on){WL.on=true;
    try{const o=JSON.parse(localStorage.getItem('ww.wallOpen')||'{}');for(const id of o.pins||[])WL.pins.add(id);for(const id of (o.ids||[]).slice(-wallSlots()))if(A.sessions.some(s=>s.id===id&&!s.done))wallPut(id)}catch{}
    scenes().then(()=>{if(!inWall())return;sceneFeed();Scenes.opt(wallOpt());Scenes.start({place:'wall',el:$('wall'),canvas:$('wlCv'),top:$('wlTopCv'),kind:wallKind()});renderWall();wallBegin()},e=>wallSay(e.message));
    WL.t=setInterval(()=>{if(WL.on)window.Scenes?.on?wallLook():renderWall()},20000)}
  if(window.Scenes)sceneFeed();
  wallDock();wallTop();wallClock();wallPanes();if(WL.all||WL.look||WL.plan)wallOver();barDark()}
function wallLeave(){
  if(WL.drag){WL.drag=null;wallUnheld()}
  cardOff();WL.on=false;WL.order=WL.sig='';clearInterval(WL.t);wallKeep();for(const p of WL.panes)p.el.remove();WL.panes=[];WL.pins.clear();
  WL.big=WL.over=WL.foc=null;WL.play=WL.begin=null;WL.all=WL.look=WL.game=WL.plan=false;$('wlOver').innerHTML='';WL.shot='';window.Scenes?.stop();renderBgs()}
/* ---- panes ---- */
function wallPut(id,at){
  const el=document.createElement('section');el.className='wlpane';el.innerHTML='<iframe title="Session" allow="microphone; clipboard-write; clipboard-read; autoplay"></iframe>';
  const p={id,el,fr:el.firstChild,ready:false,age:++WL.tick};WL.panes.splice(at??WL.panes.length,0,p);
  p.fr.src=`/?token=${encodeURIComponent(TOKEN)}&pane=${encodeURIComponent(id)}`;$('wlPanes').append(el);return p}
// A session on the Wall: where it already stands, on a free place, or in place of the one opened longest ago. The others stay.
// Dropped there, it stands between the others (at) or takes the place of the one it was dropped on (rep).
function wallShow(id,{at,rep}={}){
  if(!inWall())setHome('wall');
  WL.all=WL.look=WL.game=WL.plan=false;if(window.Scenes?.sc?.playing?.()){Scenes.sc.stop();WL.game=false}
  if(WL.play){WL.play=WL.begin=null;wallLook()}
  if(WL.over&&WL.over!==id)WL.over=null;if(WL.big&&WL.big!==id)WL.big=null;
  let p=wallPane(id);
  if(!p){
    if(WL.panes.length>=wallSlots()){const free=WL.panes.filter(x=>!WL.pins.has(x.id)),o=WL.panes[rep]||(free.length?free:[...WL.panes]).sort((a,b)=>a.age-b.age)[0];
      WL.pins.delete(o.id);p=o;p.id=id;p.age=++WL.tick;if(p.ready)tellPane(p,w=>w.go(id));else p.fr.src=`/?token=${encodeURIComponent(TOKEN)}&pane=${encodeURIComponent(id)}`}
    else p=wallPut(id,at)}
  p.age=++WL.tick;WL.foc=id;wallKeep();wallOver();renderWall();
  if(p.ready){p.fr.focus();tellPane(p,w=>w.type())}
  pcReport()}
function wallDrop(id){
  const p=wallPane(id);if(!p)return;tellPane(p,w=>w.bye());p.el.remove();WL.panes=WL.panes.filter(x=>x!==p);WL.pins.delete(id);
  if(WL.big===id)WL.big=null;if(WL.over===id)WL.over=null;if(WL.foc===id)WL.foc=WL.panes.at(-1)?.id??null;wallKeep();renderWall();pcReport()}
// All of them at once, for a look at the background; Undo puts them back as they stood.
function wallClear(){
  const ids=WL.panes.map(p=>p.id),pins=[...WL.pins],foc=WL.foc;if(!ids.length)return;
  for(const id of ids)wallDrop(id);
  wallSay(ids.length>1?`${ids.length} sessions closed`:'Session closed',()=>{for(const id of ids)wallShow(id);for(const id of pins)if(wallPane(id))WL.pins.add(id);if(wallPane(foc))wallShow(foc);else renderWall()})}
// A sliding change of places: each element starts from where it was seen and goes to where it now stands.
const wallGlide=(was,els,key)=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  for(const e of els){const x=was.get(key(e));if(x==null)continue;e.glide?.cancel();const d=x-e.getBoundingClientRect().left;if(Math.abs(d)>1)e.glide=e.animate([{transform:`translateX(${d}px)`},{transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'})}};
// The order the open sessions stand in, or would if what is dragged were let go now.
const wallPlan=()=>{const D=WL.drag,l=WL.panes.map(p=>p.id);if(D?.at==null)return l;const o=l.filter(id=>id!==D.id);o.splice(D.at,0,D.id);return o};
function wallPanes(){
  const n=wallSlots();while(WL.panes.length>n){const o=WL.panes.find(p=>!WL.pins.has(p.id)&&p.id!==WL.foc)||WL.panes[0];wallDrop(o.id);return}
  for(const id of [...WL.pins])if(!wallPane(id)||n===1)WL.pins.delete(id);
  const many=WL.panes.length>1,w=$('wall');w.classList.toggle('over',!!WL.over);$('wlPanes').classList.toggle('full',!!WL.big);
  const D=WL.drag,plan=wallPlan(),sig=plan.join()+'|'+D?.at+'|'+D?.rep,els=()=>$('wlPanes').children,was=sig!==WL.sig&&!WL.snap?new Map([...els()].map(e=>[e,e.getBoundingClientRect().left])):null;WL.sig=sig;WL.snap=false;
  w.classList.toggle('open',!wallFree()||D?.at!=null);w.classList.toggle('gaming',!!WL.play&&!D);wallSlot();
  WL.panes.forEach(p=>{p.el.style.order=plan.indexOf(p.id);p.el.classList.toggle('lift',D?.at!=null&&D.id===p.id);p.el.classList.toggle('big',WL.big===p.id);p.el.classList.toggle('over',WL.over===p.id);p.el.classList.toggle('foc',many&&!WL.big&&!WL.over&&WL.foc===p.id);
    const o={pin:WL.pins.has(p.id),canPin:n>1&&(WL.pins.has(p.id)||WL.pins.size<n-1),big:WL.big===p.id,canBig:n>1,over:WL.over===p.id},k=JSON.stringify(o);if(p.ready&&p.told!==k){p.told=k;tellPane(p,x=>x.chrome(o))}});
  if(was)wallGlide(was,els(),e=>e);
  window.Scenes?.opt({quiet:!wallFree()});barDark()}
/* ---- dragging: a card of the row, or a pane by its header ---- */
// The dashed frame where it will stand.
function wallSlot(){
  const D=WL.drag;let z=$('wlSlot');if(!D||D.at==null&&D.rep==null){z?.remove();return}
  if(!z){z=document.createElement('div');z.id='wlSlot';$('wlPanes').append(z)}
  const s=A.sessions.find(x=>x.id===D.id),o=D.rep!=null&&WL.panes[D.rep],os=o&&A.sessions.find(x=>x.id===o.id);
  z.className='wlslot'+(o?' rep':'');z.style.order=D.at??'';z.style.left=o?o.el.offsetLeft+'px':'';z.style.width=o?o.el.offsetWidth+'px':'';
  const h=`${s?tile(s.project)+"</span>":svg("plus")}<b>${esc(s?.title||(A.plans||[]).find(p=>p.id===D.id)?.name||'New session')}</b><span>${o?`Takes the place of ${esc(os?.title||(A.plans||[]).find(p=>p.id===o.id)?.name||'the new session')}`:wallPane(D.id)?'Moves here':'Opens here'}</span>`;if(z.dataset.h!==h){z.dataset.h=h;z.innerHTML=h}}
// Which place the pointer is over, counted in the layout as it will be, so that places do not move away from under it.
function wallAim(){
  const D=WL.drag,r=$('wlPanes').getBoundingClientRect(),rest=WL.panes.filter(p=>p.id!==D.id),mine=rest.length<WL.panes.length,full=rest.length>=wallSlots(),put=i=>{if(full)D.rep=i;else D.at=i};
  D.at=D.rep=null;
  if(D.y>=r.top-40&&D.y<=r.bottom+4){
    const n=rest.length+(full?0:1),w=Math.min(660,(r.width-12*(n-1))/n),x0=r.left+(r.width-w*n-12*(n-1))/2;
    return put(Math.max(0,Math.min(n-1,Math.floor((D.x-x0+6)/(w+12)))))}
  // over the row: among the cards of the open sessions, which come first
  const c=D.y>r.bottom&&wallSess(D.id)&&$('wlDock').querySelector('.wlcard[data-id]');if(!c)return;
  const k=Math.floor((D.x-$('wlDock').getBoundingClientRect().left-c.offsetLeft+$('wlDock').offsetLeft+4)/(c.offsetWidth+8)),L=rest.filter(p=>wallSess(p.id)),i=mine?Math.max(0,Math.min(L.length,k)):k;
  if(i>=0&&i<L.length)put(rest.indexOf(L[i]));else if(mine)put(L.length?rest.indexOf(L.at(-1))+1:0)}
function wallLift(id,x,y){
  if(WL.over||WL.drag)return false;hideTip();cardOff();
  const D=WL.drag={id,at:null,rep:null,x,y,big:WL.big},p=wallPane(id),s=A.sessions.find(x=>x.id===id);WL.big=null;WL.all=WL.look=WL.plan=false;wallOver();wallPanes();
  if(p){p.el.style.setProperty('--l',p.el.offsetLeft+'px');p.el.style.setProperty('--w',p.el.offsetWidth+'px')}   // out of the way it keeps its size, and its place: its header still has the pointer
  const g=document.createElement('div');g.id='wlGhost';g.className='wlcard';g.innerHTML=`<span class="a">${s?tile(s.project)+"</span>":svg("plus")}<b>${esc(s?.title||(A.plans||[]).find(p=>p.id===id)?.name||'New session')}</b></span>${s?`<span class="l">${esc(s.line||s.project)}</span>`:''}`;document.body.append(g);
  document.body.classList.add('page-drag');wallCarry(x,y,true);return true}
function wallCarry(x,y,first){
  const D=WL.drag,g=$('wlGhost');if(!D)return;const k=D.at+'|'+D.rep;D.x=x;D.y=y;
  g.style.left=Math.min(innerWidth-218,x+10)+'px';g.style.top=Math.min(innerHeight-70,y+10)+'px';wallAim();if(first||k!==D.at+'|'+D.rep){wallDock();wallPanes()}}
const wallUnheld=()=>{WL.down=null;$('wlGhost')?.remove();document.body.classList.remove('page-drag','page-hold')};
function wallLand(ok){
  const D=WL.drag;wallUnheld();if(!D)return;if(ok)wallAim();WL.drag=null;
  if(!ok||D.at==null&&D.rep==null){WL.big=D.big&&wallPane(D.big)?D.big:null;return renderWall()}
  WL.snap=true;const p=wallPane(D.id);if(!p)return wallShow(D.id,D);
  WL.panes=WL.panes.filter(x=>x!==p);WL.panes.splice(D.at,0,p);wallKeep();renderWall()}
$('wall').addEventListener('pointerdown',e=>{
  const c=e.target.closest('.wlcard[data-id]');if(e.button||!e.isPrimary||!c||e.target.closest('.wlb')||e.pointerType==='touch'&&c.closest('.wlall'))return;   // a finger scrolls the list of the rest
  WL.down={id:c.dataset.id,x:e.clientX,y:e.clientY};document.body.classList.add('page-hold')});
addEventListener('pointermove',e=>{
  const d=WL.down;if(!d)return;if(!e.buttons)return wallLand(false);
  if(!d.on){if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<6)return;if(!wallLift(d.id,e.clientX,e.clientY))return wallUnheld();d.on=true;try{$('wlDock').setPointerCapture(e.pointerId)}catch{}}   // the row itself: its cards are drawn anew as they move
  else wallCarry(e.clientX,e.clientY)});
addEventListener('pointerup',e=>{const d=WL.down;if(!d)return;if(d.on)wallCarry(e.clientX,e.clientY);wallLand(true)});
addEventListener('pointercancel',()=>{if(WL.down)wallLand(false)});
addEventListener('keydown',e=>{if(WL.drag&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();wallLand(false)}},true);
const wallFocus=id=>{if(WL.foc===id)return;WL.foc=id;for(const p of WL.panes)p.el.classList.toggle('foc',WL.panes.length>1&&!WL.big&&!WL.over&&p.id===id);pcReport()};
// What a pane asks of this window.
const PANEUP={
  ready(win){const p=wallOf(win);if(!p)return;p.ready=true;p.told='';p.el.classList.add('up');if(WL.state)tellPane(p,w=>w.feed('state',WL.state));wallPanes();if(WL.foc===p.id){p.fr.focus();tellPane(p,w=>w.type())}},
  is(win,id){const p=wallOf(win);if(!p||p.id===id)return;const dup=wallPane(id);if(dup)wallDrop(dup.id);if(WL.pins.delete(p.id))WL.pins.add(id);for(const k of ['big','over','foc'])if(WL[k]===p.id)WL[k]=id;if(WL.drag?.id===p.id)WL.drag.id=id;p.id=id;wallKeep();renderWall();pcReport()},
  close(win){const p=wallOf(win);if(p)wallDrop(p.id)},
  // Next, in a window: the session takes its place there. What is planned opens on its own page; those an answer started, beside it.
  next(win,id){const p=wallOf(win);if(!p)return;if(wallPane(id))return wallShow(id);const o=p.id;for(const k of ['big','over','foc'])if(WL[k]===o)WL[k]=k==='foc'?id:null;if(WL.pins.delete(o))WL.pins.add(id);p.id=id;p.age=++WL.tick;tellPane(p,w=>w.go(id));wallShow(id)},
  // A window set to plan, and what it saved: the window goes, and the plan is with the others. Undo brings the words back.
  toPlan(){const o=WL.toPlan;WL.toPlan=null;return o},
  planned(win,id,to,d){const p=wallOf(win);if(p)wallDrop(p.id);if(!A.plans.some(x=>x.id===id))A.plans.push({id,name:d.text.split('\n')[0].slice(0,80)||'New plan',msg:d.text,project:'',when:'soon',at:Date.now()/1000});wallDock();
    wallSay({next:'Added to Up next',soon:'Planned for soon',later:'Planned for later'}[to],async()=>{
      try{await api(`plans/${id}/remove`,{})}catch(e){return wallSay(e.message)}
      A.plans=A.plans.filter(x=>x.id!==id);readDrafts();const o=DRAFTS.get('new');DRAFTS.set('new',{text:[d.text,o?.text].filter(Boolean).join('\n\n'),att:[...d.att,...(o?.att||[])]});draftsMine.add('new');saveDrafts();
      WL.toPlan={to,cwd:d.cwd};wallNew()})},
  shown:()=>WL.panes.map(p=>p.id),plan:id=>openPlan(id),show:ids=>wallTeam(ids),
  over(win,on){const p=wallOf(win);if(!p||(WL.over===p.id)===on)return;WL.over=on?p.id:WL.over===p.id?null:WL.over;wallPanes()},
  big(win){const p=wallOf(win);if(p){WL.big=WL.big===p.id?null:p.id;wallPanes()}},
  pin(win){const p=wallOf(win);if(p){WL.pins.has(p.id)?WL.pins.delete(p.id):WL.pins.add(p.id);wallKeep();wallPanes()}},
  focus(win){const p=wallOf(win);if(p){wallFocus(p.id);if(WL.all||WL.look||WL.plan){WL.all=WL.look=WL.plan=false;wallOver();wallDock();wallTop()}}},
  done(id,on){const s=A.sessions.find(x=>x.id===id);if(s)setDone(s,on)},
  // Dragged by its header: the pane has the pointer, and says where it is.
  lift(win,x,y){const p=wallOf(win),r=p?.fr.getBoundingClientRect();return !!p&&!WL.big&&WL.panes.length>1&&wallLift(p.id,r.left+x,r.top+y)},
  carry(win,x,y){const p=wallOf(win),r=p?.fr.getBoundingClientRect();if(p&&WL.drag?.id===p.id)wallCarry(r.left+x,r.top+y)},
  land(win,ok){const p=wallOf(win);if(p&&WL.drag?.id===p.id)wallLand(ok)},dragging:()=>!!WL.drag,
  find:()=>openFinder(),neu:()=>wallShow('new'),settings:(tab,prof)=>openSettings(tab,prof),input:()=>pcInput()};
// Several at once: the first few that fit, in their order.
function wallTeam(ids){const l=ids.slice(0,wallSlots());if(!inWall())setHome('wall');for(const p of [...WL.panes])if(!l.includes(p.id)&&WL.panes.length+l.filter(id=>!wallPane(id)).length>wallSlots())wallDrop(p.id);for(const id of l)if(!wallPane(id))wallShow(id);wallShow(l[0])}
/* ---- the cards along the bottom ---- */
const wallBr=s=>s.branch&&!/^(main|master)$/.test(s.branch)?`<span class="wlbr">${svg('branch')}<i>${esc(s.branch)}</i></span>`:`<span class="wlpn">${esc(s.project)}</span>`;
function wallCard(s){
  const st=wallSt(s),on=!!wallPane(s.id),away=s.outside||s.term,a=st==='wait'&&!on&&!away?s.ask:null,perm=a?.kind==='permission'&&!a.cut,busy=NOW.busy.has(s.id)?' disabled':'';
  const cmd=perm&&a.what?askWhat(s):'',line=away&&st!=='wait'?'In a terminal':cmd||(a?.q&&a.opts?a.q:st==='wait'||st==='work'?s.line:s.say||H.d?.words?.[s.id]?.text||(st==='done'?'Finished':'Quiet'));
  return `<div class="wlcard ${st}${on?' on':''}${WL.drag?.id===s.id?' src':''}" data-id="${esc(s.id)}" ${colOf(s)}><button class="hit" data-wc="${esc(s.id)}" aria-label="${esc(s.title)}, ${({wait:'needs you',work:'working',done:'finished',idle:'quiet'})[st]}"${on?' data-tip="Close it here"':''}></button><span class="a">${tile(s.project)}</span><b>${esc(s.title)}</b>${st==='idle'?'':dots(st,s.id)}</span><span class="l${cmd?' mono':''}">${esc(line||'')}</span>`
    +`<span class="f">${a?perm?`<button class="wlb p" data-nact="allow"${busy}>Allow once</button><button class="wlb" data-nact="deny"${busy}>Deny</button>`:`<button class="wlb" data-wc="${esc(s.id)}">${a.opts||a.kind!=='permission'?'Answer':'Review'}</button>`:wallBr(s)}<time>${ago(s.mts)}</time></span></div>`}
// The row has two parts (design/round143.html): the open sessions as their windows stand, then the rest: what needs you,
// what has finished, what works, what is quiet, each with the one that got there last in front. While the pointer is over
// them the rest keep their places, so none moves away from under it.
const wallHeld=()=>matchMedia('(hover:hover)').matches&&!!document.querySelector('#wlDock:hover,#wlOver .wlall:hover');
function wallRow(){
  const by=new Map(A.sessions.filter(s=>!s.done).map(s=>[s.id,s])),rank={wait:0,done:1,work:2,idle:3};
  for(const id of WL.since.keys())if(!by.has(id))WL.since.delete(id);
  for(const s of [...by.values()].sort((a,b)=>a.mts-b.mts)){const st=wallSt(s);if(WL.since.get(s.id)?.st!==st)WL.since.set(s.id,{st,n:++WL.sinceN})}
  const open=wallPlan().filter(id=>by.has(id)),was=WL.row;let rest=[...by.keys()].sort((a,b)=>{const x=WL.since.get(a),y=WL.since.get(b);return rank[x.st]-rank[y.st]||y.n-x.n});
  if(wallHeld()){const at=new Map(was.map((id,i)=>[id,i]));rest=[...rest.filter(id=>at.has(id)).sort((a,b)=>at.get(a)-at.get(b)),...rest.filter(id=>!at.has(id))]}
  WL.row=rest;const of=l=>l.map(id=>by.get(id));return {open:of(open),rest:of(rest.filter(id=>!open.includes(id)))}}
$('wlDock').addEventListener('pointerleave',()=>setTimeout(()=>{if(inWall()&&!WL.drag)wallDock()},60));
function wallDock(){
  const {open,rest:R}=wallRow(),np=plansNow().length,W=innerWidth-24-128-(np?100:0)-(open.length&&R.length?17:0),r=Math.max(1,Math.floor(W/206)-open.length),f=R.length<=r?R.length:Math.max(0,Math.floor((W-100)/206)-open.length),rest=R.slice(f),n=rest.filter(s=>s.status==='wait').length;WL.rest=rest;if(!rest.length)WL.all=false;
  const h=`<button class="wlcard new" data-wnew data-tip="New session" data-tip-k="Ctrl N">${svg('plus')}<span>New session</span></button>`+open.map(wallCard).join('')+(open.length&&R.length?'<i class="wln"></i>':'')+R.slice(0,f).map(wallCard).join('')
    +(rest.length?`<button class="wlcard mor${n?' am':''}" data-wall-all aria-expanded="${WL.all}">${WL.all?'Fewer':'+'+rest.length}${n?`<small>${n} need${n>1?'':'s'} you</small>`:WL.all?'':'<small>more</small>'}</button>`:'')
    +(np?`<button class="wlcard mor pls" data-wplans data-tip="What is planned" aria-expanded="${WL.plan}"><span>${svg('planned')}${np}</span><small>planned</small></button>`:'');
  if(h!==WL.shot){
    const o=[...open,...R.slice(0,f)].map(s=>s.id).join(),cards=()=>$('wlDock').querySelectorAll('.wlcard[data-id]'),was=WL.order&&o!==WL.order?new Map([...cards()].map(e=>[e.dataset.id,e.getBoundingClientRect().left])):null;
    WL.shot=h;WL.order=o;$('wlDock').innerHTML=h;if(was)wallGlide(was,cards(),e=>e.dataset.id)}
  askSeen()}
/* ---- the top row, the clock and what opens over the scene ---- */
function wallTop(){
  const k=window.Scenes?.kind,sc=window.Scenes?.sc,free=wallFree(),play=k==='pond'&&sc?.playing?.(),games=gamesOn();
  const nw=newsSeen(),h=`<div class="hsw"><button class="navb" data-whome${nw.length?` data-tip="New on Home" data-tip-d="${esc(nw.map(x=>x.t).join(' · '))}" aria-label="Home. New: ${esc(nw.map(x=>x.t).join(', '))}"`:''}><i>${svg('home')}</i><span>Home</span>${nw.length?`<i class="wpip ${nw.some(x=>x.need)?'need':''}"></i>`:''}</button><button class="navb on" aria-current="page"><i>${svg('panes')}</i><span>Wall</span></button></div>`
    +(WL.play?`<div class="wlpill"><button class="wlt" data-wback>${svg('chevL')}Games</button></div>`:'')+'<span class="gap"></span>'
    +(k==='pond'&&free&&games?`<div class="wlpill">${play?`<span class="wlsc"><b id="wlScore">${sc.score().toLocaleString()}</b><span class="wd"> points</span></span><button class="wlt" data-wstop>End</button>`:`<button class="wlt ${WL.game?'on':''}" data-wgame>${svg('fish')}Play</button>`}</div>`:'')
    +(free?'':`<div class="wlpill"><button class="wlt" data-wnone data-tip="Close all" data-tip-d="They keep running" aria-label="Close all">${svg('x')}<span class="wd">Close all</span></button></div>`)
    +`<div class="wlpill"><button class="ib" data-wfind data-tip="Find a session" data-tip-k="Ctrl K">${svg('search')}</button>${games&&!WL.play?`<button class="ib" data-wgames data-tip="Games">${svg('pad')}</button>`:''}${WL.play?'':`<button class="ib ${WL.look?'on':''}" data-wlook data-tip="Theme">${svg('image')}</button>`}<button class="ib" data-wset data-tip="Settings">${svg('cog')}</button></div>`;
  if($('wlTop').dataset.h!==h){$('wlTop').dataset.h=h;$('wlTop').innerHTML=h}}
function wallClock(){
  const e=$('wlClk'),off=!wallFree()||localStorage.getItem('ww.wallclock')==='never';e.hidden=off;if(off)return;
  const l=A.sessions.filter(s=>!s.done),w=l.filter(s=>s.status==='wait').length,k=l.filter(s=>s.status==='work').length;
  const h=`<span>${esc(new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}))}</span><small>${[w&&`${w} need${w>1?'':'s'} you`,k&&`${k} working`].filter(Boolean).join(' · ')||'All quiet'}</small>`;if(e.innerHTML!==h)e.innerHTML=h}
const wlFish=(c,b='')=>`<svg class="fsh" viewBox="0 0 40 22"><path d="M38 11C32 3 18 3 10 10L2 4Q6 11 2 18L10 12C18 19 32 19 38 11Z" fill="${c}"/>${b}</svg>`;
function wallOver(){
  const O=$('wlOver');let h='';const Sc=window.Scenes,free=wallFree();
  if(WL.plan){if(PLD)return;h=`<div class="wlplan" role="dialog" aria-label="Planned">${plansBody()}</div>`}
  else if(WL.all&&WL.rest?.length)h=`<div class="wlall">${WL.rest.map(wallCard).join('')}</div>`;
  else if(WL.look&&Sc){const {kind}=lookOf();h=`<div class="wllk"><h2 data-knock>Theme</h2><div class="wlr"><span>Light or dark</span>${thSeg()}</div>${lookGroups().map(([n,l])=>`<h3>${n}</h3><div class="wlths">${l.map(k=>`<button data-look="${k}" class="${k===kind?'on':''}" aria-pressed="${k===kind}"><i data-lkth="${k}"></i>${LOOKN[k]}</button>`).join('')}</div>`).join('')}${beltCtl()}<div class="wlr"><span>Motion</span><i class="stog ${lookMoves()?'on':''}" data-wmotion role="switch" aria-checked="${lookMoves()}" tabindex="0"></i></div>${kind==='none'?'':'<div class="wlr"><span>Something looks off?</span><button class="wlb" data-redraw>Redraw</button></div>'}</div>`}
  else if(WL.game&&Sc?.kind==='pond'&&free&&!Sc.sc.playing()){const l=Sc.GAME.last,best=Sc.GAME.best,P=Sc.projects,np=Sc.profiles.length;
    h=`<div class="wlgame" role="dialog" aria-label="Pond game">${l?`<h2>${l.why==='win'?'The pond is yours':l.why==='stop'?'Good swim':P[l.why]?`Eaten by a ${esc(l.why)} fish`:'Eaten by '+esc(l.why)}</h2><p class="wlpts">${l.sc.toLocaleString()}</p><p>${l.n} fish eaten, ${l.big} times your size${l.rec&&l.sc?'. <b>Your best yet</b>':best?'. Best '+best.toLocaleString():''}</p>`
      :`<h2>Eat, grow, take the pond</h2><ul><li>${wlFish('#fffdf8','<circle cx="30" cy="11" r="3.2" fill="#d8352a"/>')}<span><b>You.</b> Move to swim, click to dash. Eat what is smaller.</span></li><li>${wlFish(`hsl(${Object.values(P)[0]?.[1]??200} 50% 58%)`)}<span><b>Projects</b> are the shoals. The same colour in a row is worth more.</span></li><li>${wlFish('#3a5557')}<span><b>Profiles</b> hunt you. The more of a limit is used, the bigger the fish. Outgrow ${np>1?'all '+np:'it'}.</span></li><li>${wlFish('#e08c14')}<span><b>Your koi</b> help: hunters avoid working ones, finished ones carry a bubble, answering one starts a frenzy.</span></li></ul>`}<div class="ro"><button class="wlb p" data-wbegin>${l?'Again':'Play'}</button><button class="wlb" data-wgx>Close</button></div></div>`}
  if(O.dataset.h===h&&O.innerHTML)return;const top=O.querySelector('.wlplan')?.scrollTop;O.dataset.h=h;O.innerHTML=h;if(top&&WL.plan)O.firstChild.scrollTop=top;
  if(WL.look&&Sc){beltSync();lookPics(O,'lkth')}}
function wallSay(t,undo){if(inWall())notice({key:'wall',wall:true,t,ms:undo||t.length>60?7000:2400,b:undo?[{k:'undo',t:'Undo',go:()=>{ntDrop('wall');undo()}}]:[]})}
$('wall').addEventListener('click',e=>{
  cardOff();
  const q=s=>e.target.closest(s),Sc=window.Scenes;let b;hideTip();
  const c=q('.wlcard[data-id]'),an=q('[data-nact]');
  if(c&&an){const s=A.sessions.find(x=>x.id===c.dataset.id);if(s)answerHere(s,an);return}
  if(q('[data-wc]')&&e.detail&&ASK.click?.from<ASK.click?.t)return;   // the second click of a double click: the card it was for may have moved to the front
  if(b=q('[data-wc]')){const id=b.dataset.wc;wallPane(id)&&!WL.all&&!WL.play?wallDrop(id):wallShow(id);return}
  if(q('[data-wnew]'))return wallShow('new');
  if(q('[data-whome]'))return setHome('pick');
  if(q('[data-wnone]'))return wallClear();
  if(q('[data-wfind]'))return openFinder();
  if(q('[data-wset]'))return $('bGear').click();
  if(q('[data-wback]'))return gameBack();
  if(q('[data-wgames]')){setHome('pick');return gamesOpen()}
  if(q('[data-wstop]'))return Sc.sc.stop();
  if(q('.bctl'))return;
  if(q('[data-knock]'))return void lookKnock();
  if(b=q('[data-th]')){setTheme(b.dataset.th);return wallOver()}
  if(b=q('[data-look]'))return setLook(b.dataset.look);
  if(q('[data-redraw]'))return lookRedraw();
  if(q('[data-wmotion]'))return lookSet('motion',!lookMoves());
  if(q('[data-wbegin]')){WL.game=false;gameSaw('pond');return Sc.sc.begin()}
  const was={all:WL.all,look:WL.look,game:WL.game,plan:WL.plan},one=k=>{for(const x in was)WL[x]=x===k&&!was[x]};
  if(q('[data-wplans]'))one('plan');else if(q('[data-wall-all]'))one('all');else if(q('[data-wlook]'))one('look');else if(q('[data-wgame]')){one('game');Sc.GAME.last=null}else if(q('[data-wgx]')){if(WL.play)return gameBack();one('')}
  else if(!q('.wllk,.wlall,.wlgame,.wlplan,.wlpill,.wlcard')&&(was.all||was.look||was.plan))one('');else if(e.target.id==='wall'&&WL.over){tellPane(wallPane(WL.over),w=>w.shut())}else return;
  wallDock();wallTop();wallOver()});
$('wlVeil').onclick=()=>{const p=wallPane(WL.over);if(p)tellPane(p,w=>w.shut())};
document.addEventListener('keydown',e=>{
  if(!inWall()||!$('sdim').hidden||!$('fdim').hidden||!$('dim').hidden)return;const Sc=window.Scenes,t=/^(INPUT|TEXTAREA)$/.test(e.target.tagName);
  if(!t&&!WL.look&&!WL.all&&!WL.plan&&wallFree()&&!e.target.closest?.('.ch-strip')&&Sc?.sc?.key?.(e)){e.preventDefault();e.stopPropagation();return}
  if(e.key!=='Escape')return;
  if(WL.look)WL.look=false;else if(WL.plan)WL.plan=false;else if(Sc?.sc?.playing?.()){Sc.sc.stop();return}else if(WL.game&&!WL.play)WL.game=false;else if(WL.all)WL.all=false;else if(WL.play){e.preventDefault();e.stopPropagation();return gameBack()}else if(WL.over){tellPane(wallPane(WL.over),w=>w.shut());return}else if(WL.big){WL.big=null;wallPanes();return}else return;
  e.preventDefault();e.stopPropagation();wallDock();wallTop();wallOver()},true);
// A click meant for one request never answers another. When one is answered the next may take its place under the pointer
// at once: the second click of a double click (or a second Enter) is then for a request nobody has read. So a click is
// ignored when the request came to where it is after an earlier click in the same spot, a moment ago; and so is any
// click right after a card moved or took another's place. ASK.at says since when each request is where it is now.
const ASK={at:new Map(),click:null,DOUBLE:600,MOVED:350};
const askBox=el=>el.id==='qcard'?['q',V.run?.pending?.id,V.sel]:[el.id==='scard'?'s':el.classList.contains('wlcard')?'w':'h',A.sessions.find(s=>s.id===(el.dataset.sid||el.dataset.id))?.ask?.id];
function askSeen(){
  const was=ASK.at,now=performance.now();ASK.at=new Map();
  if(!was.size&&!V.run?.pending&&!A.sessions.some(s=>s.ask))return;
  for(const el of document.querySelectorAll('#qcard:not([hidden]),#scard:not([hidden]),#dash .phneed[data-sid],#wlDock .wlcard[data-id]')){
    const [k,id,sel]=askBox(el);if(!id)continue;
    const x=k==='h'||k==='w'?el.offsetLeft:0,y=k==='h'||k==='w'?el.offsetTop:0,had=was.get(k+id),same=o=>o.k===k&&o.sel===sel&&Math.abs(o.x-x)<20&&Math.abs(o.y-y)<20;
    ASK.at.set(k+id,had&&same(had)?had:{k,sel,x,y,at:now,moved:!!had||[...was.values()].some(same)});
  }
}
addEventListener('click',e=>{
  const now=performance.now(),l=ASK.click,again=l&&now-l.t<ASK.DOUBLE&&Math.hypot(e.clientX-l.x,e.clientY-l.y)<40;
  ASK.click={x:e.clientX,y:e.clientY,t:now,from:again?l.from:now,id:again?l.id:null};
  const b=e.target.closest?.('[data-nact],[data-nopt],#qcard [data-act],#qcard [data-opt]'),box=b?.closest('#qcard,#scard,.phneed,.wlcard');if(!box)return;
  const [k,id]=askBox(box),o=ASK.at.get(k+id);if(!o)return;
  if(ASK.click.id===id||k==='q'&&$('qText')?.value.trim())return;   // the same one again (its answer did not arrive), or you have typed on it: it is one you know
  if(again&&o.at>l.from||o.moved&&now-o.at<ASK.MOVED){e.preventDefault();e.stopImmediatePropagation()}
  else ASK.click.id=id;
},true);
// Answers what a session waits on from a card outside it: a permission allowed or denied, or one question's option.
async function answerHere(s,b){
  const a=s.ask;if(!a||NOW.busy.has(s.id))return;
  const payload=b.dataset.nopt!=null?{action:'answer',answers:{[a.q]:a.opts[+b.dataset.nopt]}}:{action:b.dataset.nact};
  NOW.busy.add(s.id);renderHome();
  try{await api(`sessions/${s.id}/answer`,{requestId:a.id,...payload})}catch(err){oops(err.message)}
  finally{NOW.busy.delete(s.id);renderHome()}
}
// A soft two-note chime, made here rather than shipped as a sound.
function chime(){
  try{const c=NOW.ac||=new AudioContext();c.resume();const t=c.currentTime;
    for(const [f,d] of [[660,0],[880,.16]]){const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=f;
      g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(.07,t+d+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d+.9);
      o.connect(g).connect(c.destination);o.start(t+d);o.stop(t+d+1)}}catch{}
}

/* ---------- this page as one of the Wall's panes ---------- */
const FEED={};
let PST=null;   // how this window stands on the Wall, when it is one of its panes: kept open, large
window.WW={up:PANEUP};
if(PANE){
  document.body.classList.add('page-pane');
  const me=window,o={pin:false,canPin:false,big:false,canBig:false,over:false};
  const bar=()=>{$('ptools').hidden=false;$('ptools').innerHTML=(o.canBig?`<button class="ib ${o.big?'on':''}" data-pb data-tip="${o.big?'Back to side by side':'Make it large'}" data-tip-d="Or double-click the header.">${svg(o.big?'min':'max')}</button>`:'')+`<button class="ib" data-px data-tip="Close" data-tip-d="The session goes on.">${svg('x')}</button>`;PST=o};
  $('ptools').onclick=e=>{hideTip();if(e.target.closest('[data-pb]'))UP.big(me);else if(e.target.closest('[data-px]'))UP.close(me)};
  document.querySelector('.head').addEventListener('dblclick',e=>{if(o.canBig&&!e.target.closest('button,a,input,.pop,.menu')){getSelection()?.removeAllRanges();UP.big(me)}});
  const shut=()=>{V.pv=null;V.side=null;V.full=false;V.page=null;renderPanel();renderServers()};
  Object.assign(window.WW,{feed:(t,d)=>FEED[t]?.({data:d}),go:id=>id==='new'?newSession(null,true):id.startsWith('plan-')?openPlan(id):openSession(id),chrome(n){Object.assign(o,n);document.body.classList.toggle('page-over',o.over);bar();renderHead();applyPins();if(!$('hmenu').hidden)hMenuPaint()},theme:()=>setTheme(themePref()),
    type(){if(!V.isNew&&(V.run?.pending||!$('qcard').hidden))return;$('input').focus()},shut,bye(){if(R&&!R.done)stopVoice(false);keepDraft();clearTimeout(dT);saveDrafts()}});
  bar();addEventListener('pagehide',()=>window.WW.bye());
  for(const t of ['pointerdown','focusin'])addEventListener(t,()=>UP.focus(me),true);
  for(const t of ['pointerdown','pointermove','keydown','wheel'])addEventListener(t,()=>UP.input(),{passive:true,capture:true});
  // Held by its header it is dragged to another place on the Wall.
  const hd=document.querySelector('.head');let held=null;
  hd.addEventListener('pointerdown',e=>{if(!e.button&&e.isPrimary&&!e.target.closest('button,a,input,.pop,.menu')){held={x:e.clientX,y:e.clientY};hd.setPointerCapture(e.pointerId)}});
  hd.addEventListener('pointermove',e=>{if(!held)return;if(held.on)return UP.carry(me,e.clientX,e.clientY);if(Math.hypot(e.clientX-held.x,e.clientY-held.y)<6)return;hideTip();if(UP.lift(me,e.clientX,e.clientY))held.on=true;else held=null});
  hd.addEventListener('pointerup',e=>{if(held?.on){UP.carry(me,e.clientX,e.clientY);UP.land(me,true)}held=null});
  hd.addEventListener('lostpointercapture',()=>{if(held?.on)UP.land(me,false);held=null});
  addEventListener('keydown',e=>{
    if(e.key==='Escape'&&held?.on&&UP.dragging()){e.preventDefault();e.stopImmediatePropagation();UP.land(me,false);return}
    if(e.target.closest?.('#xt,#lgx'))return;const k=e.key.toLowerCase(),mod=(e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey,take=()=>{e.preventDefault();e.stopImmediatePropagation()};
    if(mod&&k==='k'){take();UP.find()}else if(mod&&k==='n'){take();if(!e.repeat)UP.neu()}
    else if(k==='b'&&!mod&&!e.altKey&&!e.ctrlKey&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)&&!e.target.isContentEditable)take();
    else if(e.key==='Escape'&&!e.shiftKey&&!PNT.on&&!document.querySelector('.pop:not([hidden]),.fmenu:not([hidden])')&&$('dim').hidden&&$('lbx').hidden&&$('slash').hidden&&!(R&&!R.done)&&!(e.target.id!=='input'&&e.target.closest?.('input,textarea,select'))){
      if(!$('panel').hidden||V.page){take();shut()}else if(o.big&&$('qcard').hidden&&!isWorking()){take();UP.big(me)}}
  },true);
}

/* ---------- everything together ---------- */
// Under the title, always starting at the same place: where the work is happening. The worktree when there is one,
// else the branch; the project comes after it.
function renderHead(){
  const nw=V.isNew,s=selSession(),w=$('where');
  const pln=planNow();$('title').textContent=nw?(isHome()?'Home':pln?pln.name:V.toPlan?'New plan':'New session'):s?.title||'';
  renderPrs();linkLook();
  if(pln){$('hTile').hidden=false;$('hTile').innerHTML=tile(pln.project);$('hTile').dataset.tip=pln.project;$('hTile').dataset.tipD=short(pln.cwd);delete $('main').dataset.col;
    fill(w,`<span class="pn">${esc(pln.project)}</span>${pln.tree?`<span class="br" data-tip="Worktree ${esc(pln.tree)}" data-tip-d="Made when it starts">${svg('tree')}<i>${esc(pln.tree)}</i></span>`:''}`);return}
  $('hTile').hidden=nw||!s;{const m=$('main');if(nw||!s)delete m.dataset.col;else{m.dataset.col=s.color||'project';m.style.setProperty('--h',hueOf(V.place?.project||s.project))}}
  if(nw||!s){w.innerHTML='';return}
  const pl=V.place||{project:s.project,worktree:null,branch:s.branch,cwd:s.cwd};
  // its project's tile and, under the title, the project, then where it works when that is not its main branch: the
  // worktree, else the branch; then its pull request (renderPrs). On the Wall a pin says that the window is kept open.
  const pn=pl.project||s.project,wt=pl.worktree,br=pl.branch&&pl.branch!==wt&&(wt||!/^(main|master)$/.test(pl.branch))?pl.branch:null;
  $('hTile').innerHTML=tile(pn);$('hTile').dataset.tip=pn;$('hTile').dataset.tipD=short(pl.cwd||s.cwd)+(PHONE?'':' · Click for the name and colour');
  fill(w,(PST?.pin?`<span class="kept" data-tip="Kept open" data-tip-d="Another session will not take its place.">${svg('pin')}</span>`:'')+`<span class="pn">${esc(pn)}</span>`+(wt?`<span class="br" data-tip="Worktree ${esc(wt)}" data-tip-d="${esc(short(pl.cwd||s.cwd))}">${svg('tree')}<i>${esc(wt)}</i></span>`:'')
    +(br&&!wt?`<span class="br" data-tip="Branch ${esc(br)}">${svg('branch')}<i>${esc(br)}</i></span>`:''));
  $('erN').textContent=V.thread?V.thread.n-1:'';
  const d=$('bDone');d.innerHTML=`${svg(s.done?'refresh':'check')}<span>${s.done?'Reopen':'Done'}</span>`;d.dataset.tip=s.done?'Bring this session back into the sidebar':'Mark done';d.dataset.tipD=s.done?'':'It leaves the sidebar, and search still finds it.';d.dataset.tipK=s.done?'':'Ctrl D';
}
// One part that cannot be drawn must not take the rest with it, nor what called for it (sending, handing off): it is
// written to the log, and the other parts go on.
function drawn(f){try{f()}catch(e){console.error(e);pageNote(`error: ${e.message} ${errAt(e)}`)}}
function render(){
  const nw=V.isNew,s=selSession();
  if(s?.unread&&!nw&&!document.hidden&&!(PHONE&&PT!=='session')){s.unread=false;api(`sessions/${s.id}/seen`,{}).catch(()=>{})}   // you are looking at it
  for(const f of [renderList,...(PANE?[]:[renderUpd]),renderThread,renderHome,renderCard,renderQueue,renderComposer,renderPanel,renderTerm,renderHead,raSeen])drawn(f);
  $('tools').style.visibility=nw||!s?'hidden':'visible';$('bMore').hidden=nw||!s;
  $('main').classList.toggle('newmode',nw&&!V.pend&&!planNow());$('main').classList.toggle('planmode',!!planView());
  applyPins();
  if(PHONE)phRender();
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});
$('bDone').onclick=()=>{const s=selSession();if(s)setDone(s,!s.done)};

/* ---------- find: every session, in the inbox or done, by its name, project or branch ---------- */
let fSel=0,fHits=[];
function renderFinder(){
  const q=$('fQ').value.trim().toLowerCase(),hit=A.sessions.filter(s=>!q||(s.title+' '+s.project+' '+(s.branch||'')+' '+(s.line||'')).toLowerCase().includes(q)).sort((a,b)=>b.mts-a.mts);
  const inb=hit.filter(s=>!s.done).slice(0,30),dn=hit.filter(s=>s.done).slice(0,q?200:60);fHits=inb.concat(dn);fSel=Math.min(fSel,Math.max(fHits.length-1,0));
  const row=(s,i)=>`<button class="frow2 ${i===fSel?'on':''}" data-find="${s.id}"><b>${esc(s.title)}</b><span>${esc(s.project)}${s.branch?`<i class="fbr">${svg('branch')}${esc(s.branch)}</i>`:''}${s.line?' · '+esc(s.line):''}</span>${s.done?'<em class="reop" data-reop>Reopen</em>':''}${s.status==='idle'?`<time>${ago(s.mts)}</time>`:stateOf(s)}</button>`;
  $('fList').innerHTML=(inb.length?'<div class="lab">In the sidebar</div>'+inb.map(row).join(''):'')+(dn.length?'<div class="lab">Done</div>'+dn.map((s,i)=>row(s,i+inb.length)).join(''):'')||`<div class="lab" style="padding:14px 12px">${q?'No session matches.':'No sessions yet.'}</div>`;
  $('fList').querySelector('.on')?.scrollIntoView({block:'nearest'});
}
function openFinder(){if(PANE)return UP.find();cardOff();closePops();flyOff();hideTip();$('fdim').hidden=false;$('fQ').value='';fSel=0;renderFinder();$('fQ').focus()}
const closeFinder=()=>{$('fdim').hidden=true};
const pickFound=id=>{closeFinder();openSession(id)};
$('bFind').onclick=()=>openFinder();
$('fQ').oninput=()=>{fSel=0;renderFinder()};
$('fQ').onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(fHits.length){fSel=(fSel+(e.key==='ArrowDown'?1:-1)+fHits.length)%fHits.length;renderFinder()}}
  else if(e.key==='Enter'){e.preventDefault();if(fHits[fSel])pickFound(fHits[fSel].id)}else if(e.key==='Escape'){e.stopPropagation();closeFinder()}};
$('fList').onclick=async e=>{const b=e.target.closest('[data-find]');if(!b)return;
  if(e.target.closest('[data-reop]')){const s=A.sessions.find(x=>x.id===b.dataset.find);if(s)await setDone(s,false)}
  pickFound(b.dataset.find)};
$('fdim').addEventListener('pointerdown',e=>{if(e.target===$('fdim'))closeFinder()});
document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.shiftKey||e.altKey||e.target.closest?.('#xt,#lgx'))return;const k=e.key.toLowerCase();
  if(k==='k'){e.preventDefault();$('fdim').hidden?openFinder():closeFinder()}
  else if(k==='d'&&!V.isNew&&selSession()&&$('fdim').hidden&&$('sdim').hidden){e.preventDefault();const s=selSession();if(!s.done)setDone(s,true)}});

$('bCode').onclick=()=>api('open-editor',{sessionId:V.sel}).catch(e=>oops(e.message));
$('bOTerm').onclick=()=>api(`sessions/${V.sel}/terminal`,{}).catch(e=>oops(e.message));

/* ---------- the header's actions (design/round132.html, round133.html) ----------
   Preview and Done are always there, Preview muted with nothing to show, so neither moves. The rest is in ⋮: what you pin
   comes first there, in your order (drag to change it), and the first three also stand in the header, left of Preview.
   The title goes first: when it does not fit, the pins leave from the last one up, then the two names, then Preview, into
   ⋮. A small window on the Wall has no pins and no names in its header, and under 440 px no Preview. */
const hMute=(el,on,tip,tipOn)=>{el.classList.toggle('mute',on);el.dataset.tip=on?tip:tipOn};
const PIN_KEYS=['changes','outline','browser','earlier','find','view','serve','code','oterm'],PIN_MAX=3;
const readPins=()=>{try{const p=JSON.parse(localStorage.getItem('ww.pins'));if(Array.isArray(p))return [...new Set(p)].filter(k=>PIN_KEYS.includes(k))}catch{}return []};
let pins=readPins(),HFIT='',hMoreOpen=false,hDrag=null;
const setPins=l=>{pins=l;localStorage.setItem('ww.pins',JSON.stringify(l));applyPins();hMenuPaint()};
addEventListener('storage',e=>{if(e.key==='ww.pins'){pins=readPins();applyPins();if(!$('hmenu').hidden)hMenuPaint()}});   // the other windows on the Wall
const pinHas=k=>k==='earlier'?!!V.thread:k==='browser'?!!V.br:k==='serve'?!!SRVB:true;
function applyPins(force){
  if(PHONE)return;const s=!V.isNew&&selSession(),hd=document.querySelector('.head'),bar=pins.filter(pinHas),W=hd.clientWidth;
  if(!s||!W){HFIT='';return}
  const key=[W,$('title').textContent,bar,$('bDone').textContent,$('bPreview').hidden,$('ptools').childElementCount].join('|');if(key===HFIT&&!force)return;HFIT=key;
  const els=new Map([...$('hpins').children].map(e=>[e.dataset.pin,e])),t=$('title'),small=PANE&&W<700;
  const put=(n,names,pv)=>{for(const [k,e] of els){const at=bar.indexOf(k);e.classList.toggle('np',at<0||at>=n);e.style.order=at}
    hd.classList.toggle('nonames',!names);hd.classList.toggle('nopv',!pv);return t.scrollWidth<=t.clientWidth};
  if(small){put(0,false,W>=440);return}
  let n=Math.min(PIN_MAX,bar.length);while(!put(n,true,true)&&n)n--;
  if(!n&&!put(0,true,true)&&!put(0,false,true))put(0,false,false);
}
new ResizeObserver(()=>applyPins()).observe(document.querySelector('.head'));
document.fonts?.ready.then(()=>applyPins(true));
function hMenuPaint(){
  const s=selSession(),m=$('hmenu');if(!s)return;
  const t=view()==='term',c=V.ch,mine=pins.filter(k=>pinHas(k)&&(k!=='changes'||c?.repo));
  const R={changes:c?.repo&&['diff','Changes',c.count?String(c.count):''],outline:['list','Outline','',V.side==='outline'&&!V.pv],browser:V.br&&['globe','Agent’s browser','',brShown()],earlier:V.thread&&['layers','Earlier sessions',String(V.thread.n-1)],
    find:['search','Find in conversation','Ctrl F',!$('cfBar').hidden],view:[t?'chat':'term',t?'Back to the chat':'Terminal view'],serve:SRVB&&[SRVB.serve?'play':'server',SRVB.name,SRVB.meta],
    code:['code','Open in VS Code'],oterm:['ext','Open in a terminal window']};
  const row=k=>{const x=R[k];if(!x)return '';const [icon,label,meta='',on]=x,p=pins.includes(k);
    return `<button data-h="${k}" class="${on?'cur':''}" ${p?'draggable="true"':''}>${svg(icon)}${label}${k==='serve'?srvDot():''}${meta?`<span class="k">${esc(meta)}</span>`:''}${k==='serve'&&SRVB.serve?`<i class="pin" data-hlist data-tip="Choose what to start">${svg('chev-d')}</i>`:''}<i class="pin ${p?'on':''}" data-hpin="${k}" data-tip="${p?'Unpin':'Pin to the top'}">${svg('pin')}</i></button>`};
  const rest=l=>l.filter(k=>!mine.includes(k)).map(row).join(''),fold=document.querySelector('.head').classList.contains('nopv')&&!$('bPreview').hidden,none=$('bPreview').classList.contains('mute');
  m.innerHTML=[(fold?`<button data-h="preview" ${none?'disabled':''}>${svg('monitor')}Preview<span class="k">N</span></button>`:'')
      +(PST&&(PST.canBig||PST.pin)?`<button data-h="keep" aria-pressed="${PST.pin}" class="${PST.pin?'cur':''}" ${PST.canPin?'':'disabled'} data-tip="${PST.pin?'':'Another session will not take its place.'}">${svg('pin')}${PST.pin?'Kept open':'Keep open'}</button>`:''),
    mine.map(row).join(''),rest(['changes','outline','browser','earlier','find','view']),rest(['serve','code','oterm']),
    `<button data-h="rename">${svg('pencil')}Rename</button><button data-h="more" aria-expanded="${hMoreOpen}">${svg('dots')}More<span class="k">${svg(hMoreOpen?'chev-u':'chev-d')}</span></button>`
      +(hMoreOpen?`<button data-h="copyid" data-tip="${s.id}">${svg('copy')}Copy session ID<span class="k">${s.id.slice(0,8)}</span></button><button data-h="report">${svg('flag')}Report a problem…</button><button data-h="delete" class="hot">${svg('trash')}Delete…</button>`:'')].filter(Boolean).join('<hr>');
  hMenuPlace();
}
function hMenuPlace(){const m=$('hmenu'),r=$('bMore').getBoundingClientRect();if(m.hidden)return;
  m.style.maxHeight=innerHeight-r.bottom-14+'px';m.style.left=Math.max(6,Math.min(r.left,innerWidth-m.offsetWidth-6))+'px';m.style.top=r.bottom+6+'px'}
$('bMore').onclick=e=>{
  e.stopPropagation();const m=$('hmenu');if(!m.hidden){closePops();return}
  closePops();hideTip();hMoreOpen=false;m.hidden=false;hMenuPaint();$('bMore').classList.add('on');
};
$('hmenu').onclick=e=>{
  e.stopPropagation();const p=e.target.closest('[data-hpin]');hideTip();
  if(p){const k=p.dataset.hpin;setPins(pins.includes(k)?pins.filter(x=>x!==k):[...pins,k]);return}
  if(e.target.closest('[data-hlist]'))return srvPopOpen();
  const b=e.target.closest('[data-h]'),s=selSession();if(!b||!s)return;const k=b.dataset.h;
  if(k==='copyid')return copyId(b,s);
  if(k==='more'){hMoreOpen=!hMoreOpen;hMenuPaint();return}
  closePops();
  if(k==='report')return openReport(s.id);
  if(k==='rename')return nameBox(s,$('hTile'));
  if(k==='keep')return PANE&&UP.pin(window);
  const own={preview:'bPreview',changes:'bChanges',outline:'bOutline',browser:'bBrowser',earlier:'bEarlier',find:'bCFind',view:'bView',serve:'bServe',code:'bCode',oterm:'bOTerm'}[k];
  own?$(own).click():sessAct(k,s);
};
// A pinned row is dragged to its place among the pinned ones.
{const m=$('hmenu'),over=e=>{const b=e.target.closest?.('[draggable]');return hDrag&&b&&b.dataset.h!==hDrag?b:null},clear=()=>m.querySelectorAll('.dropat').forEach(x=>x.classList.remove('dropat','below'));
  m.addEventListener('dragstart',e=>{hDrag=e.target.closest?.('[draggable]')?.dataset.h||null;hideTip();if(hDrag){e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','')}});
  m.addEventListener('dragover',e=>{const b=over(e);clear();if(!b)return;e.preventDefault();b.classList.add('dropat');b.classList.toggle('below',pins.indexOf(hDrag)<pins.indexOf(b.dataset.h))});
  m.addEventListener('drop',e=>{const b=over(e);if(!b)return;e.preventDefault();const at=pins.indexOf(b.dataset.h),l=pins.filter(x=>x!==hDrag);l.splice(at,0,hDrag);hDrag=null;setPins(l)});
  m.addEventListener('dragend',()=>{hDrag=null;clear()})}
applyPins();

const root=document.documentElement;
const themePref=()=>{const t=localStorage.getItem('ww.theme');return ['dark','light','auto'].includes(t)?t:'dark'};
const sysDark=matchMedia('(prefers-color-scheme: dark)');
const setTheme=t=>{localStorage.setItem('ww.theme',t);if(PHONE)requestAnimationFrame(()=>{const m=document.querySelector('meta[name=theme-color]');if(m)m.content=getComputedStyle(document.body).backgroundColor});root.dataset.theme=t==='auto'?(sysDark.matches?'dark':'light'):t;
  if(T?.term)T.term.options.theme=termTheme();if(!PHONE&&!PANE&&typeof WL!=='undefined'){for(const p of WL.panes)tellPane(p,w=>w.theme());if(window.Scenes?.on)Scenes.theme();barDark()}};
sysDark.addEventListener('change',()=>{if(themePref()==='auto'){setTheme('auto');renderSettings()}});
let gearAt=-1e9;
// The cog opens Settings itself: on About while an update waits there (the cog's dot), else on General.
$('bGear').onclick=e=>{e.stopPropagation();if(e.timeStamp-gearAt<350)return;gearAt=e.timeStamp;$('bGear').blur();openSettings(/\bpip/.test($('bGear').className)?3:0)};
// Open at login: only where the window can arrange it (the Windows window).
const LOGIN=window.workwood?.login||null;let loginOn=!!LOGIN?.on;
async function setLogin(on){try{loginOn=!!(await LOGIN.set(on))}catch{}}

/* ---------- the system's own notifications on this PC (design/round83.html) ----------
   The service sends each piece of news it would give a phone, for the kinds turned on here (Settings › Notifications);
   only the Workwood window shows them (see shell/notify.cjs), a browser tab does not. Nothing for what is in front of
   you: with the window in front, only a session that needs you and is not the one showing. While a question waits, the
   taskbar button glows, until the window is looked at or the sessions that lit it no longer wait. */
const DESK=!PHONE&&window.workwood?.notify?window.workwood:null,deskAttn=new Set();   // the sessions whose question lit the taskbar
const deskOn=k=>!!A.prefs?.deskKinds?.[k];
function deskNote(m){
  if(!DESK)return;
  const front=document.hasFocus()&&!document.hidden,here=!V.isNew&&V.sel===m.session||inWall()&&!!wallPane(m.session);
  if(front&&(m.kind!=='needs'||here))return;
  DESK.notify(m);
  if(m.kind==='needs'&&!front&&m.session){deskAttn.add(m.session);DESK.attention?.(true)}
}
function deskCalm(){if(!deskAttn.size)return;for(const id of deskAttn)if(!A.sessions.some(s=>s.id===id&&s.status==='wait'&&!s.done))deskAttn.delete(id);if(!deskAttn.size)DESK?.attention?.(false)}
// A toast's button (design/round84.html), done here without bringing the window up; a small toast says it was done. One
// whose moment has passed (answered meanwhile, here or on the phone; nothing waiting to move) opens its session instead.
const DESK_DONE={allow:'Allowed',deny:'Denied',stay:'Waits for the limit',go:'Continues on the other profile',handoff:'Handing off',later:'Handoff not offered again'};
async function deskAct({session:id,act,req}){
  if(!DESK||!DESK_DONE[act])return;
  try{
    if(act==='allow'||act==='deny')await api(`sessions/${id}/answer`,{requestId:req,action:act});
    else if(act==='stay'){if(!A.sessions?.find(s=>s.id===id)?.auto)throw new Error('Nothing waits to move.');await api(`sessions/${id}/stay`,{})}
    else if(act==='go')await api(`sessions/${id}/go-now`,{});
    else if(act==='handoff')await api(`sessions/${id}/handoff`,{});
    else{const d=hDismissed();d[id]=Date.now();const ks=Object.keys(d);if(ks.length>200)delete d[ks[0]];localStorage.setItem('ww.hoff',JSON.stringify(d));if(V.sel===id)renderStrip()}
  }catch{DESK.noteOpen?.(id);return}
  const t=A.sessions?.find(s=>s.id===id)?.title||'A session';
  DESK.notify({kind:'done',title:`${DESK_DONE[act]} · ${t}`,body:'',session:id,tag:'done'+id.slice(0,12)});
}
DESK?.onNotifyAct?.(deskAct);
DESK?.onNotifyOpen?.(id=>{if(first){history.replaceState(null,'','#'+id);return}   // the sessions are not in yet: open it once they are
  if(!A.sessions?.some(s=>s.id===id))return;if(!$('sdim').hidden)closeSettings();if(V.isNew||V.sel!==id)openSession(id)});
function renderNotifyPage(pg){
  pg.innerHTML=`<div class="pgh">Notifications</div><div class="cap2">${DESK?'Shown by this PC’s own notifications when Workwood is not in front. With it in front, only a session that needs you, when it is not the one showing. Your phone’s are chosen on the phone.':'They show in the Workwood window on this PC, not in a browser tab.'}</div>
    <div class="lgrp">Notify this PC when</div>${PH_KINDS.map(([k,n,dd])=>`<div class="srow"><span>${n}<small>${dd}</small></span><i class="stog ${deskOn(k)?'on':''}" data-dk="${k}"></i></div>`).join('')}
    ${DESK?'<div class="srow"><span>Send a test<small>Shows one now, as a session would.</small></span><button class="sval" data-dktest>Send</button></div>':''}`;
}

/* ---------- Report a problem (design/round121.html): a file with what Workwood did, your words and your screenshots ---------- */
const RP={id:null,pics:[],conv:false,look:null,text:'',done:null,err:'',busy:false};
function openReport(id){closePops();hideTip();for(const p of RP.pics)URL.revokeObjectURL(p.url);Object.assign(RP,{id:id||null,pics:[],conv:false,look:null,text:'',done:null,err:'',busy:false});$('rdim').hidden=false;drawReport();$('rpText').focus()}
function closeReport(){$('rdim').hidden=true}
const rpBody=()=>({sessionId:RP.id,text:RP.text,conversation:RP.conv,pictures:RP.pics.map(p=>({type:p.type,data:p.data}))});
function drawReport(){
  const s=A.sessions.find(x=>x.id===RP.id),el=$('rdlg'),head=t=>`<header><h2>${t}</h2><button class="ib" data-rpx aria-label="Close">${svg('x')}</button></header>`;
  if(RP.done){el.innerHTML=head('Report ready')+`<div class="rpok">${svg('check')}<div><b>${esc(RP.done)}</b><small>Pass it on to whoever looks after your Workwood.</small></div></div><footer><p></p><button class="sval pri" data-rpx>Done</button></footer>`;return}
  el.innerHTML=head('Report a problem')+`<textarea id="rpText" placeholder="What did you do, and what happened instead?">${esc(RP.text)}</textarea>
    <div class="rppics">${RP.pics.map((p,i)=>`<span><img src="${p.url}" alt="Screenshot ${i+1}"><button class="ib" data-rprm="${i}" aria-label="Remove screenshot ${i+1}">${svg('x')}</button></span>`).join('')}<button class="rpadd" data-rpadd>${svg('image')}<span>${RP.pics.length?'Add another':'Add screenshots<small>Paste, drop or choose</small>'}</span></button></div>
    <div class="rprows"><div class="rprow"><div>What Workwood did<small>${s?`“${esc(s.title||'This session')}”, up to 7 days back`:'All sessions, up to 7 days back'}</small></div><button class="rpl" data-rplook>${RP.look==null?'Look inside':'Hide'}</button></div>
    ${s?`<button class="rprow" role="switch" aria-checked="${RP.conv}" data-rpconv><div>Include the conversation<small>What you and the agent wrote, and its commands</small></div><i class="stog ${RP.conv?'on':''}"></i></button>`:''}</div>
    ${RP.look==null?'':`<pre tabindex="0">${esc(RP.look)}</pre>`}${RP.err?`<p class="rperr" role="alert">${esc(RP.err)}</p>`:''}
    <footer><p>Nothing is sent. You get a file to pass on.</p><button class="sval pri" data-rpsave ${RP.busy?'disabled':''}>Save report</button></footer>`}
async function rpAdd(files){RP.err='';
  for(const f of [...files]){if(!PICS.includes(f.type)){RP.err=`${f.name||'That'} is not a picture.`;continue}
    if(RP.pics.length>=10||f.size>20e6){RP.err='At most 10 screenshots, each up to 20 MB.';break}
    try{RP.pics.push({type:f.type,data:await b64(f),url:URL.createObjectURL(f)})}catch{RP.err='That picture could not be read.'}}
  if(!$('rdim').hidden)drawReport()}
async function rpLook(){try{RP.look=(await api('report',{...rpBody(),pictures:[],look:true})).text}catch(e){RP.err=e.message}drawReport()}
async function rpSave(){RP.busy=true;RP.err='';drawReport();
  try{const r=await api('report',rpBody()),u=URL.createObjectURL(new Blob([Uint8Array.from(atob(r.data),c=>c.charCodeAt(0))],{type:r.type})),a=document.createElement('a');
    a.href=u;a.download=r.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);RP.done=r.name}
  catch(e){RP.err='Not saved: '+e.message}
  RP.busy=false;drawReport()}
$('rdlg').addEventListener('input',e=>{if(e.target.id==='rpText')RP.text=e.target.value});
$('rdim').addEventListener('pointerdown',e=>{if(e.target===$('rdim')&&!RP.text&&!RP.pics.length)closeReport()});   // what you wrote is not lost to a stray click
$('rdlg').addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset;
  if('rpx' in d)closeReport();else if('rpadd' in d)$('rpPick').click();else if('rpsave' in d)rpSave();
  else if('rprm' in d){URL.revokeObjectURL(RP.pics.splice(+d.rprm,1)[0].url);drawReport()}
  else if('rplook' in d){if(RP.look==null)rpLook();else{RP.look=null;drawReport()}}
  else if('rpconv' in d){RP.conv=!RP.conv;RP.look==null?drawReport():rpLook()}});
$('rpPick').onchange=e=>{rpAdd(e.target.files);e.target.value=''};
document.addEventListener('paste',e=>{const f=e.clipboardData?.files;if($('rdim').hidden||!f?.length)return;e.preventDefault();e.stopPropagation();rpAdd(f)},true);
// While it is open the keys are its own: no shortcut of the window behind it.
addEventListener('keydown',e=>{if($('rdim').hidden)return;e.stopImmediatePropagation();if(e.key==='Escape'){e.preventDefault();closeReport()}},true);
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-report]');if(!b)return;e.stopPropagation();const app=b.dataset.report==='app';if(app)closeSettings();openReport(app||V.isNew?null:V.sel)},true);

/* ---------- live updates from the service ---------- */
let first=true;
function connect(){
  const es=PANE?{addEventListener:(t,f)=>{FEED[t]=f}}:new EventSource('/api/events?token='+TOKEN);
  window.WW.live=es;
  if(!PHONE&&!PANE)for(const t of ['state','cost','run','item','handoff','browser'])es.addEventListener(t,e=>{if(t==='state')WL.state=e.data;for(const p of WL.panes)tellPane(p,w=>w.feed(t,e.data))});
  if(PHONE)es.addEventListener('error',()=>phLost(es));
  es.addEventListener('state',e=>{
    const mine=V.isNew&&V.project&&A.projects?.find(p=>p.cwd===V.project);
    Object.assign(A,JSON.parse(e.data));renderPc();deskCalm();
    if(mine&&!A.projects.some(p=>p.cwd===mine.cwd))A.projects.push(mine);   // a folder just picked: a list that was already on its way does not know it yet
    if(PHONE&&A.preview)A.preview=location.origin+'/preview'+new URL(A.preview).pathname;   // the phone reaches previews through the app's own address
    if(A.ready)$('boot')?.remove();
    if(first&&A.ready){first=false;if(PANE){if(PANE==='new')newSession(null,true);else if(PANE.startsWith('plan-')&&(A.plans||[]).some(p=>p.id===PANE))openPlan(PANE);else if(A.sessions.some(x=>x.id===PANE))openSession(PANE);else UP.close(window);return}const s=A.sessions.find(x=>x.id===location.hash.slice(1));if(s)openSession(s.id);else newSession();return}   // home, unless the address names a session
    if(!V.isNew&&V.sel&&A.fresh&&!V.loading&&!A.sessions.some(x=>x.id===V.sel)){leave(V.sel);return} // deleted somewhere else
    if(V.isNew&&V.plan&&!V.busy&&!V.pend){const p=(A.plans||[]).find(p=>p.id===V.plan);if(!p||p.sid){planLeft(V.plan);p?.sid&&A.sessions.some(s=>s.id===p.sid)?openSession(p.sid):PANE?UP.close(window):newSession();return}}   // removed or started somewhere else
    if(V.isNew){if(!V.profile)V.profile=startProfile()?.name;if(!V.project)V.project=A.projects[0]?.cwd||null}
    if(PHONE)phAlive();
    loadModels();render();if(V.page==='plans')renderPlans();homeSoon();{const f=document.activeElement;if(!$('spage').contains(f)||!/^(SELECT|INPUT)$/.test(f.tagName))renderSettings()}if(!$('mProfile').hidden)renderProfiles();
  });
  es.addEventListener('cost',take(d=>{if(d.sessionId!==V.sel)return;V.costs[d.uid]=d.cost;renderThread();renderComposer()}));
  es.addEventListener('run',take(d=>{if(d.sessionId!==V.sel)return;const end=!awayNow();const was=V.run?.status;V.run=d.run;if(V.ans&&d.run?.pending?.id!==V.ans)V.ans=null;
    if(was==='working'&&d.run?.status!=='working'&&d.run?.status!=='waiting'){const id=V.sel;V.nextF=id;V.nextA=null;if(V.ctx?.id===id)V.ctx=null;setTimeout(()=>api('sessions/'+id).then(x=>{if(V.sel===id&&x.place){V.place=x.place;renderHead()}}).catch(()=>{}),900)}   // the agent may have moved to a worktree
    if(d.run?.context)V.context=d.run.context;if(d.run?.model)V.used.model=d.run.model;if(d.run?.effort)V.used.effort=d.run.effort;if(d.run?.mode){V.used.mode=d.run.mode;if(V.pick[d.sessionId])delete V.pick[d.sessionId].mode}if(V.qNow&&!(d.run?.queued||[]).some(q=>q.id===V.qNow))V.qNow=null;checkSoon();changesSoon();renderThread();renderCard();renderQueue();renderComposer();renderTerm();follow(end)}));
  es.addEventListener('item',take(d=>{if(d.sessionId!==V.sel)return;const i=V.items.findIndex(x=>x.n===d.item.n),on=goesOn(d.item),end=on||!awayNow();if(!on)noteArrival(d.item,i<0);if(i>=0)V.items[i]=d.item;else V.items.push(d.item);if(d.item.kind==='work'){addWork(d.item.files);renderPanel()}checkSoon();changesSoon();renderThread();follow(end,i<0&&d.item.kind==='assistant'?d.item.n:null,on)}));
  es.addEventListener('browser',take(brNews));
  es.addEventListener('home',()=>{if(isHome()||V.isNew&&V.plain||CARD.id)loadHome()});   // what is not committed has changed since Home was told
  es.addEventListener('notify',e=>deskNote(JSON.parse(e.data)));
  es.addEventListener('handoff',take(d=>{if(d.state==='done')draftOn(d.sessionId,d.to);if(d.sessionId!==V.sel)return;
    if(d.state==='writing'){V.handing={model:d.model,effort:d.effort,auto:d.auto};renderThread();renderComposer()}
    else if(d.state==='done'){V.handing=null;openSession(d.to)}
    else if(d.state==='ready'||d.state==='dropped'){V.handing=null;const m=V.nextMsg;V.nextMsg=null;openSession(d.sessionId).then(()=>{if(m&&V.sel===d.sessionId)sendText(m.text,undefined,m.attachments)})}
    else{V.handing=null;nextBack();render();oops('The handoff was not written: '+(d.error||'something went wrong'),true)}}));
  es.onerror=()=>{};
}
/* ---------- the phone: the same app, laid out for one hand (design/round113.html). Only a paired phone gets it, from
   the phone port (see service/phone.mjs). Home and Sessions, and New between them; a session, a new one and this phone's
   settings open over them and go Back to where you were. Under the message box one line always says the profile, its
   limits, the model and the context; it opens a sheet to change them, and ⋯ one with the rest. ---------- */
const PH_KINDS=[['needs','A session needs you','A question, a plan or a permission to answer'],['turn','A turn ends','In a session you are not looking at'],['stopped','Work stops mid-turn','A limit, a sign-out or an error'],['cleared','A limit has cleared','A profile has room again'],['near','A limit is near','Above 80% of 5h or 7d'],['cool','The cache is about to cool','Ten minutes before, in a session at rest'],['context','Context is large','Time to continue in a new session']];
const MODE_SAY={default:'asks first',acceptEdits:'edits freely',plan:'plans first',auto:'auto mode',bypassPermissions:'never asks'};
const MODE_SHORT={default:'Ask',acceptEdits:'Edits',plan:'Plan',auto:'Auto',bypassPermissions:'Bypass'};
let PT='home',phFrom='home',phMe=null,phDr=null,phAfter=null,phLastV={id:undefined,at:0},phVT=0,phInstall=null,phEdit=false,phQ='';
const phStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const phIos=()=>/iPhone|iPad|iPod/.test(navigator.userAgent);
const phScreen=()=>PT==='sessions'||PT==='settings'?PT:V.isNew?(PT==='new'?'new':'home'):'session';
function phInit(){
  document.documentElement.classList.add('page-phone');
  {const m=/^#s=([^&]+)(?:&do=(\w+))?/.exec(location.hash);if(m){phAfter={s:decodeURIComponent(m[1]),act:m[2]||null};PT='session';history.replaceState(null,'','#'+phAfter.s)}}
  const nav=document.createElement('nav');nav.className='ptabs';nav.id='ptabs';
  nav.innerHTML=[['home','home','Home'],['new','plus','New'],['sessions','chat','Sessions']].map(([k,i,n])=>`<button data-pt="${k}"${k==='new'?' aria-label="New session"':''}>${svg(i)}<span>${n}</span><u></u></button>`).join('');
  document.body.appendChild(nav);nav.onclick=e=>{const b=e.target.closest('[data-pt]');if(b)phGo(b.dataset.pt)};
  const back=document.createElement('button');back.className='ib phback';back.id='phBack';back.setAttribute('aria-label','Back');back.onclick=()=>history.state?.ph?history.back():phGo(phFrom);
  document.querySelector('.head').prepend(back);
  const cache=document.createElement('div');cache.id='phCache';cache.className='phcache';document.querySelector('.hd').appendChild(cache);
  const more=document.createElement('button');more.className='ib';more.id='phMore';more.setAttribute('aria-label','More');more.innerHTML=svg('dots');$('tools').append(more);more.onclick=e=>{e.stopPropagation();phOpen('more')};
  $('bPreview').setAttribute('aria-label','Preview what it made');
  // the line under the box: a tap opens the sheet; on a profile that is full, the one with most room is a tap away
  const pill=document.createElement('div');pill.className='phline';pill.id='phPill';pill.innerHTML='<button class="phlb" id="phLine"></button><button class="phuse" id="phUse" hidden></button>';document.querySelector('.support').after(pill);document.querySelector('.support').before($('plAct'));
  $('phLine').onclick=e=>{e.stopPropagation();phOpen('main')};const use=$('phUse');
  use.onclick=e=>{e.stopPropagation();const n=use.dataset.to;if(!n)return;if(V.isNew){V.profile=n;planSet();loadDefaults()}else choose('profile',n);render()};
  const pick=document.createElement('div');pick.id='phPick';pick.className='phpick';$('conv').querySelector('.composer').before(pick);
  pick.onclick=e=>{const b=e.target.closest('[data-np]');if(b){V.project=b.dataset.np;render();loadDefaults();$('input').focus()}else if(e.target.closest('[data-npo]')){e.stopPropagation();$('pProject').click()}};
  const find=document.createElement('label');find.className='phfind';find.innerHTML=`${svg('search')}<input id="phQ" placeholder="Find any session" aria-label="Find any session" autocomplete="off" spellcheck="false">`;$('list').before(find);
  $('phQ').oninput=e=>{phQ=e.target.value.trim();renderList();$('list').scrollTop=0};
  const off=document.createElement('div');off.id='phOffBar';off.className='phoffb';off.hidden=true;off.setAttribute('role','status');off.innerHTML='<i class="spin"></i>Can’t reach your PC, trying again';document.querySelector('.head').after(off);
  const d=document.createElement('div');d.id='phDim';d.className='phdim';d.hidden=true;d.innerHTML='<div class="phdr" id="phDr"></div>';document.body.appendChild(d);
  d.addEventListener('pointerdown',e=>{if(e.target===d)phClose()});$('phDr').onclick=phDrawerClick;
  const s=document.createElement('div');s.id='phSet';s.className='phset';$('main').appendChild(s);s.onclick=phSetClick;s.addEventListener('change',phSetChange);
  $('bAttach').dataset.i='plus';hydrate($('bAttach').parentNode);
  {const b=document.createElement('button');b.className='ib';b.id='phPv';b.setAttribute('aria-label','More');b.innerHTML=svg('dots');$('bClose').after(b);b.onclick=e=>{e.stopPropagation();phOpen('pv')}}
  // Fit: the page laid out at a desktop width and scaled down to the screen, as a browser shows a page made for a computer.
  V.pvFit=localStorage.getItem('ww.pvFit')==='1';   // it stays as you left it, across previews and visits
  addEventListener('resize',phFit);phSwipePv();
  // Zoomed out, a swipe in from the left or right edge goes to the previous or next preview. The page takes its own
  // touches, so two thin strips over its edges catch these.
  for(const d of [-1,1]){const e=document.createElement('div');e.className='phedge '+(d<0?'l':'r');e.innerHTML=`<i>${svg(d<0?'chev-l':'chev-r')}</i>`;$('pvw').appendChild(e);
    let x0=null,dx=0;const pull=v=>{e.style.setProperty('--dx',v+'px');e.classList.toggle('arm',Math.abs(v)>=56)};
    e.addEventListener('touchstart',t=>{x0=t.touches[0].clientX;dx=0;e.classList.add('drag')},{passive:true});
    e.addEventListener('touchmove',t=>{if(x0==null)return;t.preventDefault();dx=t.touches[0].clientX-x0;pull(Math.max(0,Math.min(80,-d*dx))*-d)},{passive:false});
    const end=()=>{if(x0==null)return;x0=null;e.classList.remove('drag');const go=-d*dx>=56;pull(0);if(go)step(d)()};
    e.addEventListener('touchend',end,{passive:true});e.addEventListener('touchcancel',()=>{x0=null;e.classList.remove('drag');pull(0)},{passive:true})}
  // Swipe up on the box, or on the line under it, opens the sheet. It opens while the finger moves, so a gesture the
  // browser takes over (a focused box, the keyboard moving the page) still counts. Text that scrolls keeps its swipe.
  for(const el of [$('box'),pill]){let y0=null;
    el.addEventListener('touchstart',e=>{const ta=e.target.closest('textarea');y0=ta&&ta.scrollHeight>ta.clientHeight+1?null:e.touches[0].clientY},{passive:true});
    el.addEventListener('touchmove',e=>{if(y0!=null&&y0-e.touches[0].clientY>40){y0=null;phOpen('main')}},{passive:true});
    el.addEventListener('touchend',()=>{y0=null},{passive:true});el.addEventListener('touchcancel',()=>{y0=null},{passive:true})}
  phDrag();phSwipeDone();
  $('list').addEventListener('click',e=>{const b=e.target.closest('.sess[data-id]');if(b)PT='session'},true);
  $('dash').addEventListener('click',e=>{if(e.target.closest('[data-nact],[data-nopt],[data-phg]'))return;if(e.target.closest('[data-sid],[data-made],[data-ch]'))PT='session'},true);
  $('dash').addEventListener('click',phHomeClick);
  // Back closes an open sheet first, then a preview (or other panel), and only then goes to the screen you came from
  addEventListener('popstate',()=>{if(phSkipPop){phSkipPop=false;return}
    if(phDr){const pane=!$('panel').hidden,k=phKey();phClose();if(k)phPush(k);if(k&&pane)phPush(k,1);return}
    if(!$('panel').hidden&&!history.state?.pane){V.pv=null;V.full=false;V.side=null;renderPanel();return}
    if(phKey())phGo(phFrom)});
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();phInstall=e;phSettings();phAddUi()});
  addEventListener('appinstalled',()=>{phAdded=true;phAsk=false;phSettings();phAddUi()});
  const strip=document.createElement('div');strip.id='phStrip';strip.className='phstrip';strip.hidden=true;$('dash').before(strip);strip.onclick=phAddClick;
  phAsk=!phStandalone()&&!sessionStorage.getItem('ww.addAsked');phAddUi();
  navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.ww==='open')phFromNote(e.data.session,e.data.act)});
  navigator.serviceWorker?.register('/sw.js').then(()=>phResubscribe()).catch(()=>{});
  api('phone/me').then(m=>{phMe=m;phRender()}).catch(()=>{});
  setInterval(()=>{phViewing();phCache()},30000);document.addEventListener('visibilitychange',phViewing);
}
// On the phone the panel covers the screen, so it gets its own step in the history: Back closes it. Closed another
// way (its ×), that step is taken back so the next Back leaves the session.
let phSkipPop=false;
function phPane(){const on=!$('panel').hidden&&phScreen()==='session',st=history.state;
  if(on&&!st?.pane){if(st?.ph!==V.sel)phPush(V.sel);phPush(V.sel,1)}
  else if(!on&&st?.pane&&!phSkipPop){phSkipPop=true;history.back()}}   // once: the step is still there until the browser has gone back
// What opens over Home and Sessions is a step in the history, named by its session or its screen.
const phKey=()=>{const sc=phScreen();return sc==='session'?V.sel:sc==='new'||sc==='settings'?sc:null};
const phPush=(k,pane)=>history.pushState(pane?{ph:k,pane:1}:{ph:k},'','#'+k);
const PH_FIT=980;
function phFit(){const st=$('stage'),on=!!V.pvFit;$('pvw').classList.toggle('fit',on);
  $('pvw').classList.toggle('many',pvList().length>1);$('pvw').style.setProperty('--st',st.offsetTop+'px');
  if(on&&st.clientWidth){const k=st.clientWidth/PH_FIT;st.style.setProperty('--fs',k);st.style.setProperty('--fh',st.clientHeight/k+'px')}}
function phGo(k){phClose();if(V.page)srvPageOff();
  if((k==='home'||k==='sessions')&&history.state?.ph)history.replaceState(null,'',location.pathname);   // back on a tab: the address no longer names what was open
  if(k==='home'||k==='new'){PT=k;newSession();if(k==='home')$('input').blur()}else{PT=k;if(k==='sessions'&&V.isNew===false)keepDraft();render()}if(k==='settings')phSettings();$('scroll').scrollTop=0}
function phFromNote(sid,act){if(!sid)return;phAfter={s:sid,act};PT='session';openSession(sid)}
function phRender(){
  const sc=phScreen(),key=phKey(),wait=A.sessions.filter(s=>s.status==='wait').length;if(document.documentElement.dataset.pt!==sc){document.documentElement.dataset.pt=sc;grow()}phAddUi();   // the box has another shape on another screen
  if(sc==='home'||sc==='sessions')phFrom=sc;
  $('ptabs').querySelectorAll('[data-pt]').forEach(b=>b.classList.toggle('on',b.dataset.pt===sc&&!V.page));
  $('ptabs').querySelector('[data-pt=home] u').textContent=wait||'';
  if(key&&history.state?.ph!==key)phPush(key);
  const b=$('phBack'),bi=sc==='new'?'x':'chev-l';if(b.dataset.k!==bi){b.dataset.k=bi;b.innerHTML=svg(bi)}
  if(sc==='new'&&!planNow())$('title').textContent='';
  if(sc==='settings')$('title').textContent='Settings';
  if(phAfter&&V.sel===phAfter.s&&!V.loading){const {s,act}=phAfter;phAfter=null;if(act==='stay')api(`sessions/${s}/stay`,{}).catch(()=>{});if(act==='go')api(`sessions/${s}/go-now`,{}).catch(err=>oops(err.message))}
  phPick();phPill();phCache();clearTimeout(phVT);phVT=setTimeout(phViewing,300);
  if(sc==='settings'&&document.activeElement?.id!=='phName')phSettings();
  if(!$('phDim').hidden&&phDr!=='name')phDrawer();
}
// A new session: its projects, over the message box
function phPick(){const el=$('phPick'),on=phScreen()==='new'&&!V.pend&&!planNow();el.hidden=!on;if(!on)return;
  const h=`<h1>${helloSay()}</h1>`+'<div class="ntl">'+npTiles(4)+'</div>';if(el._h!==h){el._h=h;el.innerHTML=h}}
// Both limits and what the last turn took, always; one that is full says when it clears, and offers the profile with most room.
function phPill(){
  const c=!V.isNew&&V.context,cp=c?Math.min(100,Math.round(c.used/c.window*100)):0,any=anyShown(),cur=any?null:profile(curProfile()),h5=cur?.h5,d7=cur?.d7;
  const tc=!V.isNew&&!isWorking()&&turnCost(V.items.length-1),took=tc&&cur&&tc.profile===cur.name&&cur.r5&&Math.abs(tc.r5-cur.r5)<600?tc.h5||0:0;
  const w=(k,v,r)=>v==null?'':`<span class="pw ${lvl(v)}">${v>=100?`${k} full${r?`<small> until ${k==='7d'?new Date(r*1000).toLocaleDateString([],{weekday:'short'})+' ':''}${clock(r*1000)}</small>`:''}`:`${k} <b>${Math.round(v)}%</b>${k==='5h'&&took?`<em>+${took}%</em>`:''}`}</span>`;
  const full=Math.max(h5||0,d7||0)>=100,m=shownModel()?modelName(shownModel()).split(' ')[0]:'Default';
  $('phLine').innerHTML=`<span class="pn1">${svg(any?'shuffle':'user')}<b>${esc(any?'Any profile':cur?.name||'Profile')}</b></span>`+(full?(d7>=100?w('7d',d7,cur?.r7):w('5h',h5,cur?.r5)):w('5h',h5,cur?.r5)+w('7d',d7,cur?.r7))
    +`<span class="gap"></span><span class="pm1 k-${shownMode()}">${svg('shield')}<span>${esc(m)}</span></span>${c?`<span class="pc1 ${cp>=80?'mid':''}"><i class="ring" style="--p:${cp}"></i>${cp>=80?cp+'%':''}</span>`:''}`;
  $('phLine').setAttribute('aria-label',`Profile ${any?'any':cur?.name||''}, ${h5==null?'':h5+'% of 5 hours, '}${d7==null?'':d7+'% of 7 days, '}${m}, ${modeName(shownMode())}${c?`, context ${cp}% full`:''}`);
  const alt=full?roomOrder(A.profiles).find(p=>p.name!==cur?.name&&Math.max(p.h5||0,p.d7||0)<100):null,u=$('phUse');
  u.hidden=!alt;if(alt){u.dataset.to=alt.name;u.innerHTML=`Use ${esc(alt.name)}${svg('chev-r')}`}
}
// Under the session's title: where it works, and whether its prompt cache is still warm.
function phCache(){
  const el=$('phCache'),s=selSession();if(!el)return;
  if(PT==='settings'){el.className='phcache';el.innerHTML='For this phone';return}
  if(V.isNew||!s){el.innerHTML='';return}
  const end=s.status!=='idle'?null:coldAt(s.reply),left=end?warmLeft(end):0,pl=V.place,wt=pl?.worktree||treeOf(s),br=pl?pl.branch:s.branch,w=wt?['tree',wt]:br&&!/^(main|master)$/.test(br)?['branch',br]:null;
  el.className='phcache';
  el.innerHTML=`<span class="pj">${esc(pl?.project||s.project)}</span>${w?`<span class="wh">${svg(w[0])}<span>${esc(w[1])}</span></span>`:''}`
    +(s.status!=='idle'?'':left>COOL?`<span class="wm">Warm ${Math.round(left/60000)}m</span>`:left>0?`<span class="wm cool">Cools in ${Math.max(1,Math.round(left/60000))}m</span>`:'<span class="wm">Cache cold</span>');
}
function phViewing(){const id=!document.hidden&&phScreen()==='session'&&V.sel?V.sel:null;if(id===phLastV.id&&performance.now()-phLastV.at<25000)return;phLastV={id,at:performance.now()};api('phone/viewing',{sessionId:id}).catch(()=>{})}

/* the sheets: profile, limits and model (with what fills the context behind it), a session's ⋯, a preview's ⋯, its new
   name, and every profile's limits from Home */
function phOpen(k){if(phScreen()==='home'&&k!=='lims')return;phDr=k;$('phDim').hidden=false;$('phDr').scrollTop=0;if(k==='ctx')phCtxLoad();phDrawer();if(k==='main')loadDefaults();if(k==='name'){const i=$('phNew');i.focus();i.select()}}
function phCtxLoad(){phDr='ctx';const id=V.sel;V.ctx={id,at:performance.now()};
  api(`sessions/${id}/context`).then(r=>{V.ctx={id,at:performance.now(),rows:r.rows}},err=>{V.ctx={id,at:-Infinity,err:'The breakdown is not available ('+err.message+')'}}).then(()=>{if(phDr==='ctx'&&V.sel===id)phDrawer()})}
function phClose(){phDr=null;$('phDim').hidden=true;const dr=$('phDr');dr.style.transform=dr.style.transition='';$('phDim').style.background=''}
// Swiped left in the Sessions list, a row shows Pin and Done; swiped on across most of the screen it is marked done at
// once (or, when done, goes back to the list), as in a mail app. The list may be drawn again meanwhile, with new times or
// a session that finished: a row that is open stays open, and while a finger moves one the drawing waits for it.
const phSw={id:null,row:null,late:false};
function phSwOpen(id){
  const L=$('list');L.querySelectorAll('.phund').forEach(x=>x.remove());L.querySelectorAll('.swp').forEach(r=>{r.classList.remove('swp');r.style.transform=''});phSw.id=null;
  const row=id&&L.querySelector(`.sess[data-id="${CSS.escape(id)}"]`),s=row&&A.sessions.find(x=>x.id===id);if(!s)return;
  phSw.id=id;phUnder(row,s);row.classList.add('swp');row.style.transition='none';row.style.transform='translateX(-152px)';void row.offsetWidth;row.style.transition=''}   // redrawn: it stands open, without sliding again
function phUnder(row,s){const u=document.createElement('div'),pin=pinned(s);u.className='phund';u.dataset.for=s.id;
  u.innerHTML=`<button data-phpin>${svg('pin')}${pin?'Unpin':'Pin'}</button><button data-phdone>${svg(s.done?'refresh':'check')}${s.done?'Reopen':'Done'}</button>`;
  u.style.top=row.offsetTop+'px';u.style.height=row.offsetHeight+'px';row.parentElement.prepend(u);return u}
function phSwipeDone(){
  const L=$('list');let row=null,x0=0,y0=0,dx=0,from=0,dir=null,und=null,swiped=-1e9,turn=0;
  L.addEventListener('pointerdown',()=>{swiped=-1e9},true);   // a new touch is a tap of its own
  L.addEventListener('click',e=>{
    if(performance.now()-swiped<400&&!e.target.closest('.phund')){e.stopImmediatePropagation();e.preventDefault();return}
    const b=e.target.closest('[data-phpin],[data-phdone]');
    if(b){e.stopImmediatePropagation();const s=A.sessions.find(x=>x.id===b.parentElement.dataset.for);phSwOpen(null);if(s)b.dataset.phpin!=null?setPin(s,!pinned(s)):setDone(s,!s.done);return}
    if(phSw.id){e.stopImmediatePropagation();e.preventDefault();phSwOpen(null)}   // a tap elsewhere puts the row back
  },true);
  const settle=()=>{row=und=null;dir=null;phSw.row=null;if(phSw.late){phSw.late=false;renderList()}};
  L.addEventListener('touchstart',e=>{if(e.target.closest('.phund'))return;const r=e.target.closest('.sess[data-id]');if(phSw.id&&r?.dataset.id!==phSw.id)phSwOpen(null);
    if(!r||r.classList.contains('ren'))return;row=r;x0=e.touches[0].clientX;y0=e.touches[0].clientY;dx=0;dir=null;from=phSw.id===r.dataset.id?-152:0;turn++;phSw.row=r},{passive:true});   // the list waits while a finger is on it: a row redrawn under it would lose its touch
  L.addEventListener('touchmove',e=>{if(!row)return;const t=e.touches[0],mx=t.clientX-x0,my=t.clientY-y0;
    if(!dir){if(Math.abs(mx)<8&&Math.abs(my)<8)return;dir=Math.abs(mx)>Math.abs(my)&&(mx<0||from)?'x':'y';if(dir==='y'){settle();return}
      const s=A.sessions.find(x=>x.id===row.dataset.id);if(!s){settle();return}
      und=row.parentElement.querySelector('.phund')||phUnder(row,s);row.classList.add('swp','drag')}
    e.preventDefault();dx=Math.min(0,from+mx);row.style.transform=`translateX(${dx}px)`;und.classList.toggle('all',-dx>row.offsetWidth*.6)},{passive:false});
  const end=()=>{if(!row)return;if(dir!=='x'){row=null;dir=null;setTimeout(()=>{if(!row)settle()},60);return}   // a tap: its click comes first
    const r=row,id=r.dataset.id,mine=turn,done=()=>{if(turn===mine)settle()},all=-dx>r.offsetWidth*.6,open=!all&&dx<-60;swiped=performance.now();   // the lift is not a tap
    r.classList.remove('drag');r.style.transform=all?'translateX(-100%)':open?'translateX(-152px)':'';phSw.id=open?id:null;
    setTimeout(()=>{if(all){const s=A.sessions.find(x=>x.id===id);done();phSwOpen(null);if(s)setDone(s,!s.done)}else{if(!open&&phSw.id!==id)phSwOpen(phSw.id);done()}},200)};
  L.addEventListener('touchend',end,{passive:true});L.addEventListener('touchcancel',()=>{if(row&&dir==='x')phSwOpen(null);settle()},{passive:true});
  L.addEventListener('scroll',()=>{if(phSw.id&&!phSw.row)phSwOpen(null)},{passive:true});
}
// What the search finds: every session, those done too.
function phFound(){const q=phQ.toLowerCase(),l=A.sessions.filter(s=>(s.title+' '+s.project+' '+(s.branch||'')).toLowerCase().includes(q)).sort((a,b)=>a.done-b.done||b.mts-a.mts).slice(0,60);
  const part=(t,l)=>l.length?`<div class="grp phlab"><b>${t}</b></div><div class="phlst">${l.map(sessRow).join('')}</div>`:'';
  return part('Open',l.filter(s=>!s.done))+part('Done',l.filter(s=>s.done))||'<div class="none">No session matches that.</div>'}
// A preview swiped sideways goes to the next one. A page is another site and tells of the swipe itself (preview-point.js).
function phSwipePv(){const st=$('stage');let t0=null;
  st.addEventListener('touchstart',e=>{t0=e.touches.length===1&&!e.target.closest('video')?{x:e.touches[0].clientX,y:e.touches[0].clientY,t:performance.now()}:null},{passive:true});
  st.addEventListener('touchend',e=>{if(!t0||PNT.on||(visualViewport?.scale||1)>1.02)return;const t=e.changedTouches[0],dx=t.clientX-t0.x,dy=t.clientY-t0.y,k=performance.now()-t0.t;t0=null;
    if(Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(dy)&&k<700)step(dx<0?1:-1)()},{passive:true})}
// Pulled down from its top (or from anywhere once its list is scrolled to the top), a sheet follows the finger and
// closes past a third of its height or on a quick flick; short of that it springs back.
function phDrag(){
  const dr=$('phDr'),dim=$('phDim');let y0=null,dy=0,t0=0,on=false;
  const set=y=>{dr.style.transform=y?`translateY(${y}px)`:'';dim.style.background=y?`rgba(0,0,0,${.45*Math.max(0,1-y/dr.offsetHeight)})`:''};
  dr.addEventListener('touchstart',e=>{y0=dr.scrollTop<=0?e.touches[0].clientY:null;dy=0;on=false;t0=performance.now();dr.style.transition=''},{passive:true});
  dr.addEventListener('touchmove',e=>{if(y0==null)return;dy=e.touches[0].clientY-y0;
    if(!on&&dy<=6){if(dy<-6)y0=null;return}   // an upward move is the list scrolling
    on=true;e.preventDefault();set(Math.max(0,dy))},{passive:false});
  const end=()=>{if(!on){y0=null;return}on=false;y0=null;const fast=dy/(performance.now()-t0)>.6&&dy>30;
    dr.style.transition='transform .2s ease-out';dim.style.transition='background .2s';
    if(fast||dy>dr.offsetHeight/3){set(dr.offsetHeight);setTimeout(()=>{dim.style.transition='';phClose()},200)}else{set(0);setTimeout(()=>{dr.style.transition=dim.style.transition=''},200)}};
  dr.addEventListener('touchend',end,{passive:true});dr.addEventListener('touchcancel',end,{passive:true});
}
const phBar=(v,r)=>`<span class="dbar ${lvl(v??0)}"><span class="db"><i style="width:${Math.min(100,v||0)}%"></i></span><span class="dv">${v==null?'–':Math.round(v)+'%'}</span><small>${r?until(r):''}</small></span>`;
const phProf=(p,cur)=>`<button class="prw ${p.name===cur?'on':''}" data-dprof="${esc(p.name)}" ${p.name===cur?'aria-current="true"':''}>${svg('user')}<b>${esc(p.name)}</b><span class="pk">5h</span>${phBar(p.h5,p.r5)}<span class="pk">7d</span>${phBar(p.d7,p.r7)}</button>`;
function phDrawer(){
  const nw=V.isNew,dr=$('phDr'),c=!nw&&V.context,s=selSession(),head=t=>`<div class="pdg"></div><div class="pdh"><b>${t}</b></div>`;
  const item=(act,icon,t,sub='',x='')=>`<button class="pmi" data-act2="${act}" ${x}>${svg(icon)}<span><b>${t}</b>${sub?`<small>${sub}</small>`:''}</span></button>`;
  const off=isWorking()||!!V.handing;
  if(phDr==='ctx'&&c){
    const d=V.ctx?.id===V.sel?V.ctx:null,pct=Math.min(100,Math.round(c.used/c.window*100)),COL=['var(--c1)','var(--c2)','var(--c3)','var(--c4)','var(--faint)'],rows=d?.rows||[];
    dr.innerHTML=`<div class="pdg"></div><div class="pdh"><button class="ib" data-dback aria-label="Back">${svg('chev-l')}</button><b>What fills the context</b></div>
      <div class="pbig"><b>${kTok(c.used)}</b><small>of ${kTok(c.window)} tokens</small><em>${pct}%</em></div>`
      +(rows.length?`<div class="cbar">${rows.slice(0,5).map((r,i)=>`<i style="width:${Math.min(100,r.tokens/c.window*100)}%;background:${COL[i]}"></i>`).join('')}</div><div class="plst">`+rows.map((r,i)=>`<div class="pit"><i style="background:${COL[i%5]}"></i><span>${esc(r.name)}</span><b>${kTok(r.tokens)}</b></div>`).join('')+'</div>'
        :`<div class="cbar"><i style="width:${pct}%;background:var(--c1)"></i></div><div class="cap2">${d?.err?esc(d.err):'Counting what fills it…'}</div>`);
    return}
  if(phDr==='lims'){dr.innerHTML=head('Limits')+`<div class="plst">${roomOrder(A.profiles).map(p=>phProf(p).replace('<button','<div').replace('</button>','</div>')).join('')}</div><button class="pwide" data-act2="readlims" ${A.profiles.some(p=>p.reading)?'disabled':''}>${svg('refresh')}${A.profiles.some(p=>p.reading)?'Reading…':'Read again'}</button><div class="cap2">${limRead()}. Nothing is sent to Claude.</div>`;return}
  if(phDr==='pv'){dr.innerHTML=head(esc($('pName').textContent))+`<div class="plst">${item('fit','zoomout',V.pvFit?'Show at the phone’s width':'Fit the whole page','',$('stage').querySelector('iframe')?'':'disabled')}${$('stage').querySelector('iframe[data-find]')?item('pfind','search','Find in page'):''}${$('bRead').hidden?'':item('pread','spk','Read page aloud')}${item('prel','refresh','Refresh')}</div>`;return}
  if(phDr==='name'&&s){dr.innerHTML=head('Name and colour')+`<label class="phfld"><input id="phNew" maxlength="120" value="${esc(s.title)}" autocomplete="off" aria-label="Session name"></label>${swatches(s)}<button class="pwide pri" data-act2="save">Save</button>`;return}
  if(phDr==='more'&&s){dr.innerHTML=head(esc(s.title))+`<div class="plst">${item('search','search','Search this thread')}${V.thread?item('recap','history','Recap'):''}${item('hand','arrow-r','Hand off to a new session','',`data-dho ${off?'disabled':''}`)}${item('rename','pencil','Name and colour')}${item('pin','pin',pinned(s)?'Unpin':'Pin')}${item('done',s.done?'refresh':'check',s.done?'Reopen':'Mark done','','data-ddone')}</div>`;return}
  const seg=(k,list,cur)=>`<div class="pseg">${list.map(([v,n])=>`<button class="${v===cur?'on':''}" data-${k}="${esc(v)}" aria-pressed="${v===cur}">${esc(n)}</button>`).join('')}</div>`;
  const dm=V.def.model,de=V.def.effort,any=anyShown(),cur=any?null:curProfile();
  const models=MODELS.filter(x=>x[0]||!dm).map(([v,n])=>[v,n.split(' ')[0]]),effs=EFFORTS.filter(x=>x[0]||!de).map(([v,n])=>[v,n==='Medium'?'Med':n]);
  dr.innerHTML=head('Profile and model')+`<div class="plst">${V.isNew&&(V.plan||V.toPlan)&&A.profiles.length>1?`<button class="pmi" data-dany aria-pressed="${any}">${svg('shuffle')}<span><b>Any profile</b><small>${esc(anySay())}</small></span>${any?svg('check'):''}</button>`:''}${roomOrder(A.profiles).map(p=>phProf(p,cur)).join('')}</div>`
    +`<div class="pdl">Model</div>${seg('dm',models,shownModel())}<div class="pdl">Effort</div>${seg('de',effs,shownEffort())}<div class="pdl">Before edits and commands</div>${seg('dmode',modeList().map(([v])=>[v,MODE_SHORT[v]||v]),shownMode())}<div class="cap2">The agent ${esc(MODE_SAY[shownMode()]||modeName(shownMode()))}.</div>`
    +(c?`<div class="pdl">Context</div><div class="plst"><button class="pmi" data-dctx><i class="ring" style="--p:${Math.min(100,Math.round(c.used/c.window*100))}"></i><span><b>${Math.min(100,Math.round(c.used/c.window*100))}% full</b><small>${kTok(c.used)} of ${kTok(c.window)} tokens</small></span>${svg('chev-r')}</button>
      <button class="pmi" data-dcompact ${off?'disabled':''}>${svg('compress')}<span><b>Summarise to make room</b><small>Earlier detail fades</small></span></button></div>`:'');
}
async function phDrawerClick(e){
  const t=e.target.closest('button');if(!t||t.disabled)return;const d=t.dataset;
  if('dany' in d){pickAny();return phDrawer()}
  if('dback' in d){phDr='main';return phDrawer()}
  if('setcol' in d){const s=selSession(),n=$('phNew').value;if(s){setCol(s,d.setcol);phDrawer();$('phNew').value=n}return}
  if(d.act2){const s=selSession(),k=d.act2;
    if(k==='readlims'){api('limits/refresh',{}).catch(err=>oops(err.message));A.profiles.forEach(p=>p.reading=true);return phDrawer()}
    if(k==='rename')return phOpen('name');
    if(k==='save')return phRename();
    phClose();
    if(k==='fit'){V.pvFit=!V.pvFit;localStorage.setItem('ww.pvFit',V.pvFit?'1':'0');phFit()}
    else if(k==='pfind')$('bPFind').click();else if(k==='pread')$('bRead').click();else if(k==='prel')$('bRefresh').click();
    else if(k==='search'||k==='recap'){V.olTab=k==='recap'?'recap':'msgs';V.pv=null;V.side='outline';renderPanel();if(k==='search')$('olQ').focus()}
    else if(k==='hand'){if(!isWorking()&&!V.handing)handOff()}
    else if(k==='pin'&&s)setPin(s,!pinned(s));
    else if(k==='done'&&s){const on=!s.done;await setDone(s,on);if(on)phGo(phFrom)}
    return}
  if(d.dprof){if(V.isNew){V.profile=d.dprof;V.any=false;planSet();await loadDefaults()}else{choose('profile',d.dprof)}render()}
  else if('dm' in d){choose('model',d.dm);renderComposer()}
  else if('de' in d){choose('effort',d.de);renderComposer()}
  else if(d.dmode){await pickMode(d.dmode)}
  else if('dctx' in d)phCtxLoad()
  else if('dcompact' in d){if(isWorking())return;phClose();sendText('/compact');return}
  phRender();if(phDr)phDrawer();
}
function phRename(){const s=selSession(),n=($('phNew')?.value||'').replace(/\s+/g,' ').trim();phClose();if(!s||!n||n===s.title)return;s.title=n;render();api(`sessions/${s.id}/rename`,{title:n}).catch(err=>oops(err.message))}

/* Home on the phone: who waits, answered right there; what works; what is new; and how much of the limits is left. */
function phNeed(s){
  const a=s.outside||s.term?null:s.ask,busy=NOW.busy.has(s.id)?' disabled':'',btn=(t,d,c='')=>`<button class="phbt ${c}" ${d}${busy}>${esc(t)}</button>`;
  const pics=a?.pics&&A.preview?a.pics.map((f,i)=>`<button class="phpic" data-phpick="${i}"><span class="th ${f.kind==='page'?'pg':''}">${thumb(f,fileUrl({...f,sid:s.id,v:0}))}</span><b>${esc(a.opts[i])}</b></button>`):null;
  const body=a?.kind==='permission'&&a.what?`<p>${esc(s.line)}</p><pre>${esc(askWhat(s))}</pre><div class="phtwo">${a.cut?btn('Review','','p'):btn('Allow once','data-nact="allow"','p')}${btn('Deny','data-nact="deny"')}</div>`
    :a?.opts?`<p>${esc(a.q)}</p>`+(pics?`<div class="phtwo">${pics.join('')}</div>`:`<div class="phtwo">${a.opts.map((o,i)=>btn(o,`data-nopt="${i}"`)).join('')}</div>`)
    :`<p>${esc(s.line)}</p><div class="phtwo one">${btn(a?.q||a?.kind==='question'?'Answer':'Review','','p')}</div>`;
  return `<div class="phneed" data-sid="${esc(s.id)}"><button class="hd1">${tile(s.project)}</span><b>${esc(s.title)}</b>${cmOf(s)}<time>${ago(s.mts)}</time></button>${body}</div>`}
function phHome(){
  const t0=dayStart(),l=A.sessions.filter(s=>!s.done),need=waiting().filter(s=>!s.done),work=l.filter(s=>s.status==='work').sort((a,b)=>b.mts-a.mts),fresh=l.filter(s=>s.status==='idle'&&(s.unread||s.mts>t0)).sort((a,b)=>b.unread-a.unread||b.mts-a.mts).slice(0,5);
  const row=(s,sub,end)=>`<button class="phr" data-sid="${esc(s.id)}">${tile(s.project)}</span><span class="x"><b>${esc(s.title)}</b><small>${esc(sub)}</small></span>${cmOf(s)}${end}</button>`,sec=(k,t,h)=>[k,`<section class="phs s-${k}"><h2>${t}</h2><div class="phlst">${h}</div></section>`];
  const P=[['say',`<div class="phsay"><h1>${phOff.on?'Can’t reach your PC':homeSays()}</h1><button class="ib" data-phg="settings" aria-label="Settings">${svg('cog')}</button></div>`]];
  if(phOff.on)return [...P,['off',`<section class="phs s-off"><div class="phlst"><div class="phr"><span class="x"><b>It may be asleep, or this phone is not on your home Wi-Fi.</b><small>This page comes back by itself once the PC answers.</small></span></div></div></section>`],
    ...(l.length?[sec('was','As it was at '+clock(phOff.at),[...need,...work,...fresh].slice(0,8).map(s=>row(s,s.status==='work'?'Was working':s.status==='wait'?s.line:s.say||'',`<time>${ago(s.mts)}</time>`).replace('data-sid','data-was')).join('')||'<div class="phr">Nothing was going on.</div>')]:[])];
  for(const s of need.slice(0,3))P.push(['n:'+s.id,phNeed(s)]);
  if(need.length>3)P.push(['nmore',`<button class="phmore" data-phg="sessions">${need.length-3} more need${need.length===4?'s':''} you${svg('chev-r')}</button>`]);
  if(work.length)P.push(sec('work','Working',work.slice(0,5).map(s=>row(s,s.line||'Working',dots('work',s.id,18)).replace('<small>','<small class="w">')).join('')));
  if(fresh.length)P.push(sec('since','Since you looked',fresh.map(s=>row(s,s.say||'Finished',(s.unread?dots('done',s.id,16):'')+`<time>${ago(s.mts)}</time>`)).join('')));
  if(A.profiles.length)P.push(['lim',`<section class="phs s-lim"><h2>Limits</h2><button class="phlst phrings" data-phg="lims">${A.profiles.map(p=>{const wk=(p.d7||0)>=80&&(p.d7||0)>(p.h5||0),v=wk?p.d7:p.h5,r=wk?p.r7:p.r5,why=p.failed&&WHY[p.failed];
    return `<span class="${lvl(v??0)}"><span class="o"><svg viewBox="0 0 24 24" class="rg2" aria-hidden="true"><circle cx="12" cy="12" r="10"/>${v?`<circle cx="12" cy="12" r="10" pathLength="100" stroke-dasharray="${Math.min(100,v)} 100"/>`:''}</svg><b>${v==null?'–':v+'%'}</b></span><b class="nm">${esc(p.name)}</b><small>${why?esc(why.split(' · ')[0]):(wk?'of the week':'of 5 hours')}</small><small>${why||!r?'':(v>=100?'clears':'resets')+' in '+until(r)}</small></span>`}).join('')}</button></section>`]);
  const n=srvEvery().filter(x=>x.st==='run').length,p=A.pc;
  P.push(['foot',`<section class="phs"><div class="phlst"><button class="phr" data-phg="servers">${svg('server')}<span class="x"><b>Servers</b><small>${n?n+' running':'None running'}</small></span>${svg('chev-r')}</button>${p?.push?`<div class="phr s-pc">${svg('monitor')}<span class="x"><b>${p.away?'You’re away from the PC':'You’re at the PC'}</b><small>${p.away?'Notifications come here':p.hold==='wait'?'Notifications wait a minute while you use it':p.hold==='never'?'Notifications stay there':'Notifications come here too'}</small></span></div>`:''}</div></section>`]);
  return P}
function phHomeClick(e){
  const g=e.target.closest('[data-phg]')?.dataset.phg;if(g){e.stopPropagation();g==='lims'?phOpen('lims'):g==='servers'?(srvPageOpen(),phRender()):phGo(g);return}
  const pk=e.target.closest('[data-phpick]');if(pk){   // a picture opens the question with it chosen: nothing is answered yet
    e.stopImmediatePropagation();const s=A.sessions.find(x=>x.id===pk.closest('[data-sid]').dataset.sid),k=+pk.dataset.phpick;if(!s)return;PT='session';const rid=s.ask?.id;
    openSession(s.id).then(()=>{if(V.sel===s.id&&rid&&V.run?.pending?.id===rid){V.q.picks[0]=[k];renderCard()}})}}
/* The PC sleeps, or the phone left the Wi-Fi: the event stream breaks and a ping goes unanswered. Home then says so with
   what it last knew; elsewhere one line does. What the list was is kept on this phone for phone-asleep.html, which the
   service worker shows when the app itself cannot be loaded. */
const phOff={on:false,at:0,t:0,snap:0};
function phLost(es){if(phOff.t)return;const at=phOff.at||Date.now();
  const look=async()=>{phOff.t=0;let ok=false;try{const c=new AbortController();setTimeout(()=>c.abort(),4000);ok=(await fetch('/phone/ping',{signal:c.signal,cache:'no-store'})).ok}catch{}
    if(ok){if(es.readyState===2)location.reload();else if(es.readyState===0)phOff.t=setTimeout(look,2000);return}   // the stream comes back by itself, with everything as it is now
    if(!phOff.on){phOff.on=true;phOff.at=at;phOffShow()}phOff.t=setTimeout(look,3000)};
  phOff.t=setTimeout(look,document.hidden?4000:1500)}
function phAlive(){clearTimeout(phOff.t);phOff.t=0;phOff.at=Date.now();if(phOff.on){phOff.on=false;phOffShow()}
  if(Date.now()-phOff.snap>5000){phOff.snap=Date.now();try{localStorage.setItem('ww.phSnap',JSON.stringify({at:Date.now(),l:A.sessions.filter(s=>!s.done).sort((a,b)=>b.mts-a.mts).slice(0,8).map(s=>({t:s.title,p:s.project,h:hueOf(s.project),s:s.status==='work'?'Was working':s.status==='wait'?s.line:s.say||''}))}))}catch{}}}
function phOffShow(){$('phOffBar').hidden=!phOff.on;document.documentElement.classList.toggle('page-off',phOff.on);renderHome()}

/* Not on the Home Screen yet: in a browser tab, each visit asks right where the phone lands (Chrome's own install box
   once it offers one, until then where its menu has it), then a strip on Home stays until it is added or put off for a
   week. Chrome leaves the tab open after adding it, so the tab then says where Workwood is now. */
let phAsk=false,phAdded=false;
const PH_LATER='ww.addLater';
function phAddUi(){
  const el=$('phAdd')||Object.assign(document.createElement('div'),{id:'phAdd',onclick:phAddClick}),sa=phStandalone(),icon='<img src="/icon-192.png" alt="">';
  if(!el.isConnected)document.body.appendChild(el);
  if(phAdded&&phAdded!=='kept'&&!sa){el.className='phok';el.hidden=false;
    if(!el.querySelector('[data-padd-keep]'))el.innerHTML=`${icon}<h2>Workwood is on your Home Screen</h2><p>Open it from there. You can close this tab.</p><button data-padd-keep>Keep using the browser</button>`}
  else if(phAsk&&!phAdded&&!sa){el.className='phdim';el.hidden=false;const k=phInstall?'go':phIos()?'ios':'menu';
    if(el.dataset.k!==k){el.dataset.k=k;el.innerHTML=`<div class="phdr phadd"><div class="pdg"></div><div class="pah">${icon}<span><b>Add Workwood</b><small>to your Home Screen</small></span></div>${
      k==='go'?'<p>Opens full screen like an app, and can tell you when a session needs you.</p>'
      :k==='ios'?'<div class="pahow">Tap <b>Share</b> › <b>Add to Home Screen</b>, then open Workwood from there. Notifications need it.</div>'
      :'<div class="pahow">Tap <b>⋮</b> at the top › <b>Add to Home screen</b> or <b>Install app</b></div>'
    }<div class="pabt"><button data-padd-no>Not now</button>${k==='go'?'<button class="y" data-padd-go>Add</button>':''}</div></div>`}}
  else{el.hidden=true;el.dataset.k=''}
  const st=$('phStrip');if(!st)return;
  const show=!sa&&!phAdded&&!phAsk&&!(Number(localStorage.getItem(PH_LATER))>Date.now());
  st.hidden=!show;if(show&&!st.innerHTML)st.innerHTML=`${icon}<span>Add to Home Screen<small>Full screen, with notifications</small></span><button class="y" data-padd-strip>Add</button><button class="ib" data-padd-later aria-label="Not this week">${svg('x')}</button>`;
}
async function phAddNow(){
  const e=phInstall;if(!e){phAsk=true;phAddUi();return}
  phInstall=null;e.prompt();const c=await e.userChoice.catch(()=>null);
  if(c?.outcome==='accepted')phAdded=true;phAskDone();phSettings();
}
function phAskDone(){phAsk=false;sessionStorage.setItem('ww.addAsked','1');phAddUi()}
function phAddClick(e){const t=e.target;
  if(t.closest('[data-padd-go],[data-padd-strip]'))return phAddNow();
  if(t.closest('[data-padd-no]')||t.id==='phAdd'&&t.classList.contains('phdim'))return phAskDone();
  if(t.closest('[data-padd-keep]')){phAdded='kept';phAddUi();return}
  if(t.closest('[data-padd-later]')){localStorage.setItem(PH_LATER,String(Date.now()+7*864e5));phAddUi()}}

/* this phone's settings: its name, what it is told, and unpairing. Until it is set up, how to finish. */
function phSettings(){
  const el=$('phSet');if(!el||PT!=='settings')return;const me=phMe;
  if(!me){el.innerHTML='<div class="cap2">Loading…</div>';return}
  const sa=phStandalone(),perm=typeof Notification==='undefined'?'none':Notification.permission,pushOk=me.push&&perm==='granted';
  const sw=(on,attr)=>`<i class="stog ${on?'on':''}" ${attr}></i>`;
  const setup=sa&&pushOk?'':`<div class="pgl">Finish setting up</div><div class="pgrp">
    <div class="pitm"><span class="pn2 ${sa?'ok':''}">${sa?svg('check'):'1'}</span><span class="tx">Add to Home Screen<small>${sa?'Done':phAdded?'Added. Open it from your Home Screen.':phInstall?'Opens like an app.':phIos()?'Share › Add to Home Screen, then open it from there.':'Browser menu › Add to Home screen.'}</small></span>${!sa&&!phAdded&&phInstall?'<button class="sval pri" data-pinstall>Add</button>':''}</div>
    <div class="pitm"><span class="pn2 ${pushOk?'ok':''}">${pushOk?svg('check'):'2'}</span><span class="tx">Allow notifications<small>${pushOk?'Done':perm==='denied'?'Blocked. Allow them for Workwood in the phone\'s settings.':phIos()&&!sa?'Open Workwood from your Home Screen first.':'When a session needs you or a turn ends.'}</small></span>${!pushOk&&perm!=='denied'&&!(phIos()&&!sa)?'<button class="sval pri" data-ppush>Allow</button>':''}</div></div>`;
  el.innerHTML=setup+`<div class="pgl">Notify me when</div><div class="pgrp">${PH_KINDS.map(([k,n,dd])=>`<div class="pitm"><span class="tx">${n}<small>${dd}</small></span>${sw(me.kinds?.[k],`data-pkind="${k}" role="switch" aria-checked="${!!me.kinds?.[k]}" aria-label="${n}"`)}</div>`).join('')}</div>
    ${!pushOk?'<div class="cap2">Notifications start once they are allowed above.</div>':''}
    <div class="pgl">Look</div><div class="pseg">${[['light','Light'],['dark','Dark'],['auto','Automatic']].map(([v,n])=>`<button class="${v===themePref()?'on':''}" data-pth="${v}" aria-pressed="${v===themePref()}">${n}</button>`).join('')}</div>
    <div class="pgl">This phone</div><div class="pgrp"><div class="pitm"><span class="tx">Name</span>${phEdit?`<input class="sval sin" id="phName" value="${esc(me.name)}" maxlength="40">`:`<button class="pval" data-pname>${esc(me.name)}</button>`}</div>
    <div class="pitm"><span class="tx">Paired with<small>${esc(me.pc||'')}, on your home Wi-Fi</small></span><button class="phbt s" data-punpair>Unpair</button></div></div>
    <div class="cap2">Profiles, models and everything else are set on the PC.</div>`;
}
const b64bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
async function phSubscribe(){
  const reg=await navigator.serviceWorker.ready;
  const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64bytes(phMe.vapid)});
  phMe=await api('phone/me',{push:sub.toJSON()});
}
// Permission given before (or the app installed again): keep the PC's copy of the subscription in step, quietly.
async function phResubscribe(){try{if(typeof Notification!=='undefined'&&Notification.permission==='granted'){await (phMe?Promise.resolve():api('phone/me').then(m=>{phMe=m}));await phSubscribe();phSettings()}}catch{}}
async function phSetClick(e){
  const t=e.target;
  try{
    if(t.closest('[data-pinstall]')){await phAddNow();return}
    const th=t.closest('[data-pth]');if(th){setTheme(th.dataset.pth);phSettings();return}
    if(t.closest('[data-ppush]')){const p=await Notification.requestPermission();if(p==='granted')await phSubscribe();phSettings();return}
    const k=t.closest('[data-pkind]');if(k){const kinds={...phMe.kinds,[k.dataset.pkind]:!phMe.kinds[k.dataset.pkind]};phMe={...phMe,kinds};phSettings();phMe=await api('phone/me',{kinds});return}
    if(t.closest('[data-pname]')){phEdit=true;phSettings();const i=$('phName');i.focus();i.select();return}
    if(t.closest('[data-punpair]')){if(!confirm('Unpair this phone? Scan the code on the PC again to use it.'))return;await api('phone/unpair',{});phGone();return}
  }catch(err){oops(err.message)}
}
async function phSetChange(e){if(e.target.id==='phName'){phEdit=false;try{phMe=await api('phone/me',{name:e.target.value})}catch(err){oops(err.message)}phSettings()}}
function phGone(){for(const k of ['ww.phSnap',HCACHE])localStorage.removeItem(k);document.body.innerHTML='<div class="phgone"><h1>This phone is not paired</h1><p>Open Settings › Phone in Workwood on your PC and scan the code with this phone.</p></div>'}

hydrate();setTheme(themePref());if(PHONE)phInit();render();connect();if(PANE)UP.ready(window);
