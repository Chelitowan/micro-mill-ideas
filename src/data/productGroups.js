export const PRODUCT_GROUP_OPTIONS = [
  { value: 'textil', label: 'Textil' },
  { value: 'polimero', label: 'Polímero' },
  { value: 'ceramica', label: 'Cerámica' },
  { value: 'metal', label: 'Metal' },
  { value: 'otros', label: 'Otros' }
];

const GROUP_ORDER = PRODUCT_GROUP_OPTIONS.map(({ value }) => value);
const GROUP_LABELS = Object.fromEntries(
  PRODUCT_GROUP_OPTIONS.map(({ value, label }) => [value, label])
);

// Si un producto nuevo cae en "Otros" pero debe estar en otra sección,
// agregá su nombre exacto acá (en minúsculas).
const NAME_OVERRIDES = {
  // 'taza térmica': 'metal'
};

const OTROS_MATCHERS = /cart[oó]n|sticker|chop|vidrio|esmerilado/i;

const MATERIAL_MATCHERS = [
  ['ceramica', /cer[aá]mica|porcelana|loza|taza m[aá]gica/i],
  ['metal', /metal|acero|aluminio|\btermo\b/i],
  ['polimero', /pol[ií]mero|\bllavero|\bmedalla|rompecabezas/i],
  [
    'textil',
    /remera|chomba|buzo|campera|musculosa|spun|modal|almohad[oó]n|bolso|morral|botinero|cartuchera|mochila|set de jard[ií]n|palanquera|gorra/i
  ],
  ['polimero', /\btaza\b|\bmate\b|\bjarro\b/i]
];

const CATEGORY_MATCHERS = [
  ['textil', /textil|prenda|indumentaria|ropa/i],
  ['ceramica', /cer[aá]mica|porcelana|loza/i],
  ['metal', /metal|acero|aluminio/i],
  ['polimero', /pol[ií]mero|sublimable/i]
];

const TEXTIL_PRIORITY = [
  /remera.*(spun|modal)/i,
  /remera.*algod[oó]n/i,
  /remera/i,
  /chomba/i,
  /buzo/i,
  /campera/i,
  /musculosa/i
];

export function getProductGroup(product) {
  if (GROUP_ORDER.includes(product?.group)) return product.group;

  const name = typeof product?.name === 'string' ? product.name.trim().toLowerCase() : '';
  if (NAME_OVERRIDES[name]) return NAME_OVERRIDES[name];

  const searchable = `${product?.name ?? ''} ${product?.description ?? ''}`;
  if (OTROS_MATCHERS.test(searchable)) return 'otros';

  const materialMatch = MATERIAL_MATCHERS.find(([, pattern]) => pattern.test(searchable));
  if (materialMatch) return materialMatch[0];

  const category = product?.category ?? '';
  const categoryMatch = CATEGORY_MATCHERS.find(([, pattern]) => pattern.test(category));
  return categoryMatch ? categoryMatch[0] : 'otros';
}

function textilPriority(product) {
  const name = product?.name ?? '';
  const index = TEXTIL_PRIORITY.findIndex((pattern) => pattern.test(name));
  return index === -1 ? TEXTIL_PRIORITY.length : index;
}

function compareProducts(first, second) {
  const groupDifference = GROUP_ORDER.indexOf(getProductGroup(first))
    - GROUP_ORDER.indexOf(getProductGroup(second));
  if (groupDifference !== 0) return groupDifference;

  const priorityDifference = textilPriority(first) - textilPriority(second);
  if (priorityDifference !== 0) return priorityDifference;

  return (first.id ?? 0) - (second.id ?? 0);
}

export function sortProducts(products) {
  return [...products].sort(compareProducts);
}

export function groupProducts(products) {
  const sorted = sortProducts(products);

  return GROUP_ORDER
    .map((key) => ({
      key,
      label: GROUP_LABELS[key],
      products: sorted.filter((product) => getProductGroup(product) === key)
    }))
    .filter((group) => group.products.length > 0);
}
