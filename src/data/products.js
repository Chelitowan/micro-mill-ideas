import almohadonImage from '../../img/almohadon-30x30.jpg';
import { supabase, productImagesBucket } from '../lib/supabase';
import { getProductImages as getImages } from '../utils/productImages';

const catalogImages = import.meta.glob('../../img/catalogo/*.{png,jpg,jpeg,webp,PNG,JPG,JPEG,WEBP}', {
  eager: true,
  query: '?url',
  import: 'default'
});

function indexImages(images) {
  return Object.fromEntries(
    Object.entries(images).map(([path, url]) => [
      path.split('/').pop().replace(/\.[^.]+$/, '').toLowerCase(),
      url
    ])
  );
}

const catalogImagesByName = indexImages(catalogImages);
const additionalImagesByName = {
  'almohadon-30x30': almohadonImage
};
const initialPrices = { 1: 23, 6: 4, 12: 28 };

function getBundledImage(imageName) {
  const fileName = imageName
    .replace(/\\/g, '/')
    .split('/')
    .pop()
    .split(/[?#]/)[0]
    .replace(/\.[^.]+$/, '')
    .toLowerCase();

  return catalogImagesByName[fileName] || additionalImagesByName[fileName];
}

export function resolveProductImage(image) {
  if (!image) return '';
  if (image.startsWith(`${productImagesBucket}/`)) {
    const path = image.slice(productImagesBucket.length + 1);
    return supabase
      ? supabase.storage.from(productImagesBucket).getPublicUrl(path).data.publicUrl
      : image;
  }
  if (/^(https?:|data:image\/|blob:)/i.test(image)) return image;

  return getBundledImage(image) || image;
}

export function getProductImages(product) {
  return getImages(product);
}

function createProduct(id, name, category, description, sourceFile, imageFile = sourceFile) {
  if (!getBundledImage(imageFile)) {
    throw new Error(`No image found for product "${name}" (${imageFile}).`);
  }

  return {
    id,
    name,
    category,
    price: initialPrices[id] || 0,
    description,
    image: imageFile,
    sourceImage: sourceFile,
    active: true
  };
}

export const seedProducts = [
  createProduct(1, 'Remera de algodón', 'Prendas', 'Remera de algodón para personalizar con tu diseño.', 'remera-algodon.JPG'),
  createProduct(2, 'Buzo canguro', 'Prendas', 'Buzo canguro.', 'buzo-canguro.png'),
  createProduct(3, 'Campera de algodón adulto', 'Prendas', 'Campera de algodón para personalizar.', 'campera-algodon-adulto.png'),
  createProduct(4, 'Taza de polímero', 'Objetos', 'Taza personalizable con tu diseño.', 'taza-polimero.png'),
  createProduct(5, 'Mate de polímero', 'Objetos', 'Mate personalizable para regalar o disfrutar.', 'mate-polimero.png'),
  createProduct(6, 'Stickers', 'Accesorios', 'Stickers personalizados para tus ideas.', 'stickers.PNG'),
  createProduct(7, 'Almohadón 30 × 30', 'Hogar', 'Almohadón personalizable de 30 × 30 cm.', 'almohadon-30x30.png'),
  createProduct(8, 'Bolso morral', 'Accesorios', 'Bolso morral personalizable.', 'bolso-morral.png'),
  createProduct(9, 'Botinero', 'Accesorios', 'Botinero personalizable para llevar tu equipo.', 'botinero.PNG'),
  createProduct(10, 'Cartón sublimable A4', 'Objetos', 'Base sublimable tamaño A4 para personalizar.', 'carton-a4.png'),
  createProduct(11, 'Cartucheras', 'Accesorios', 'Cartucheras personalizables.', 'cartucheras.PNG'),
  createProduct(12, 'Chomba de algodón', 'Prendas', 'Chomba de algodón para personalizar.', 'chomba-algodon.png'),
  createProduct(13, 'Jarro térmico de polímero', 'Objetos', 'Jarro térmico personalizable.', 'jarro-termico-polimero.png', 'jarro-termico.jpg'),
  createProduct(14, 'Llavero camiseta', 'Accesorios', 'Llavero de polímero con forma de camiseta.', 'llaveros-polimero-camiseta.png'),
  createProduct(15, 'Medallas de polímero', 'Accesorios', 'Medallas personalizables de polímero.', 'medallas-polimero.PNG'),
  createProduct(16, 'Mochilas', 'Accesorios', 'Mochilas personalizables.', 'mochilas.png'),
  createProduct(17, 'Palanquera', 'Accesorios', 'Palanquera personalizable.', 'palanquera.PNG'),
  createProduct(18, 'Remera de algodón manga larga', 'Prendas', 'Remera de algodón de manga larga.', 'remera-algodon-manga-larga.png'),
  createProduct(19, 'Remera modal', 'Prendas', 'Remera modal personalizable.', 'remera-modal.PNG'),
  createProduct(20, 'Remera raglán adulto', 'Prendas', 'Remera raglán para adulto.', 'remera-ranglan-adulto.png'),
  createProduct(21, 'Rompecabezas de polímero', 'Objetos', 'Rompecabezas personalizable de polímero.', 'rompecabezas-polimero.PNG'),
  createProduct(22, 'Set de jardín', 'Objetos', 'Set de jardín personalizable.', 'set-jardin.png'),
  createProduct(23, 'Taza mágica', 'Objetos', 'Taza mágica personalizable.', 'taza-magica.PNG'),
  createProduct(24, 'Chop esmerilado', 'Objetos', 'Chop de vidrio esmerilado personalizable.', 'chop-esmerilado.jpg')
];
