// Fonts.js – fonts that exist in Q-SYS Designer (usable in layout Font fields)
// (Q-SYS help: Reserved Functions > Font and FontStyle Combinations)
var QPLUG_FONTS = [
  'Adamina',
  'Droid Sans',
  'Lato',
  'Montserrat',
  'Noto Serif',
  'Open Sans',
  'Poppins',
  'Roboto',
  'Roboto Mono',
  'Roboto Slab',
  'Slabo 27px'
];

// valid FontStyle values per font (Q-SYS help: "Font and FontStyle Combinations" —
// the capitalisation differs between fonts, e.g. Noto Serif "BoldItalic",
// Open Sans "Semibold"/"Extrabold" vs Poppins "SemiBold")
var QPLUG_FONT_STYLES = {
  'Adamina': ['Regular'],
  'Droid Sans': ['Regular', 'Bold'],
  'Lato': ['Light', 'Light Italic', 'Regular', 'Italic', 'Bold', 'Bold Italic', 'Black', 'Black Italic'],
  'Montserrat': ['Thin', 'Thin Italic', 'ExtraLight', 'ExtraLight Italic', 'Light', 'Light Italic', 'Regular', 'Italic',
    'Medium', 'Medium Italic', 'SemiBold', 'SemiBold Italic', 'Bold', 'Bold Italic', 'ExtraBold', 'ExtraBold Italic',
    'Black', 'Black Italic'],
  'Noto Serif': ['Regular', 'Italic', 'Bold', 'BoldItalic'],
  'Open Sans': ['Light', 'Light Italic', 'Regular', 'Italic', 'Semibold', 'Semibold Italic', 'Bold', 'Bold Italic',
    'Extrabold', 'Extrabold Italic'],
  'Poppins': ['Light', 'Regular', 'Medium', 'SemiBold', 'Bold'],
  'Roboto': ['Thin', 'Thin Italic', 'Light', 'Light Italic', 'Regular', 'Italic', 'Medium', 'Medium Italic', 'Bold',
    'Bold Italic', 'Black', 'Black Italic'],
  'Roboto Mono': ['Thin', 'Thin Italic', 'Light', 'Light Italic', 'Regular', 'Italic', 'Medium', 'Medium Italic',
    'Bold', 'Bold Italic'],
  'Roboto Slab': ['Thin', 'Light', 'Regular', 'Bold'],
  'Slabo 27px': ['Regular']
};

// styles for a font (Q-SYS default font is Roboto)
function qplugFontStyles(font) {
  return QPLUG_FONT_STYLES[font] || QPLUG_FONT_STYLES['Roboto'];
}

// css font stacks used for the editor preview
function qplugFontStack(name) {
  if (!name) return '';
  return `'${name}', 'Segoe UI', sans-serif`;
}

// css font-weight for a Q-SYS FontStyle value (preview)
function qplugFontWeight(style) {
  var s = String(style || '');
  if (/thin/i.test(s)) return 100;
  if (/extralight/i.test(s)) return 200;
  if (/light/i.test(s)) return 300;
  if (/medium/i.test(s)) return 500;
  if (/semibold/i.test(s)) return 600;
  if (/extrabold/i.test(s)) return 800;
  if (/black/i.test(s)) return 900;
  if (/bold/i.test(s)) return 700;
  return 400;
}
