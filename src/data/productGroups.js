const GROUP_ORDER = ['textil', 'sublimable', 'ceramica', 'metal', 'otros'];

const GROUP_LABELS = {
  textil: 'Textil',
  sublimable: 'Sublimables',
  ceramica: 'Cerámica',
  metal: 'Metal',
  otros: 'Otros'
};

const MATERIAL_MATCHERS = [
  ['ceramica', /cer[aá]mica|porcelana|loza|taza m[aá]gica/i],
  ['metal', /metal|acero|aluminio|termo\b/i],
  ['sublimable', /pol[ií]mero|sublima|esmerilado|vidrio/i],
  ['textil', /remera|chomba|buzo|campera|musculosa|spun|modal|algod[oó]n/i],
  [
    'sublimable',
    /sticker|almohad[oó]n|llavero|medalla|rompecabezas|cartuchera|mochila|bolso|botinero|palanquera|set de jard[ií]n|cart[oó]n/i
  ]
];

const CATEGORY_MATCHERS = [
  ['textil', /textil|prenda|indumentaria|ropa/i],
  ['ceramica', /cer[aá]mica|porcelana|loza/i],
  ['metal', /metal|acero|aluminio/i],
  ['sublimable', /sublima|pol[ií]mero|accesorio|objeto|hogar/i]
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

  const searchable = `${product?.name ?? ''} ${product?.description ?? ''}`;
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
