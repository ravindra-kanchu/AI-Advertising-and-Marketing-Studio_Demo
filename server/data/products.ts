import path from 'node:path';

export interface SampleProduct {
  id: string;
  name: string;
  tagline: string;
  defaultDescription: string;
  suggestedPrompt: string;
  imageUrl: string;
  localImageRelativePath: string;
  accentHex: string;
  backdropHex: string;
}

export const SAMPLE_PRODUCTS: SampleProduct[] = [
  {
    id: 'school-bag',
    name: 'RocketPack School Bag',
    tagline: 'Light on shoulders, ready for class',
    defaultDescription:
      'A bright blue and yellow backpack with padded straps, two bottle pockets, and a fun rocket patch for school days.',
    suggestedPrompt:
      'Create a colourful advertisement for a school bag with a bright classroom background and happy school vibes.',
    imageUrl: '/src/assets/images/product_school_bag_1796414877665.jpg',
    localImageRelativePath: 'src/assets/images/product_school_bag_1796414877665.jpg',
    accentHex: '#2563EB',
    backdropHex: '#EFF6FF',
  },
  {
    id: 'water-bottle',
    name: 'KiddoWave Water Bottle',
    tagline: 'Keeps water cool from recess to home',
    defaultDescription:
      'A leak-proof stainless steel bottle in mint teal and coral orange with an easy flip straw for school and sports.',
    suggestedPrompt:
      'Make a fresh and sporty poster for a reusable kids water bottle after playground games.',
    imageUrl: '/src/assets/images/product_water_bottle_1796414876901.jpg',
    localImageRelativePath: 'src/assets/images/product_water_bottle_1796414876901.jpg',
    accentHex: '#0D9488',
    backdropHex: '#F0FDFA',
  },
  {
    id: 'toy-car',
    name: 'TurboWood Racer Toy Car',
    tagline: 'Smooth rolling fun on every track',
    defaultDescription:
      'A classic red and cream wooden-and-metal toy race car with real rubber wheels built for imaginative indoor tracks.',
    suggestedPrompt:
      'Design a playful retro advertisement for a red racing toy car zooming across a sunny playroom floor.',
    imageUrl: '/src/assets/images/product_toy_car_1796414876518.jpg',
    localImageRelativePath: 'src/assets/images/product_toy_car_1796414876518.jpg',
    accentHex: '#DC2626',
    backdropHex: '#FEF2F2',
  },
  {
    id: 'shoes',
    name: 'SkyBounce Kids Sneakers',
    tagline: 'Cushioned steps for every playground race',
    defaultDescription:
      'Lightweight sky-blue and orange running shoes with breathable mesh and grippy soles made for active school days.',
    suggestedPrompt:
      'Create an energetic, modern sneaker ad showing bright sky-blue running shoes ready for track day.',
    imageUrl: '/src/assets/images/product_shoes_1796414878080.jpg',
    localImageRelativePath: 'src/assets/images/product_shoes_1796414878080.jpg',
    accentHex: '#0284C7',
    backdropHex: '#F0F9FF',
  },
  {
    id: 'notebook',
    name: 'Emerald Sketch & Study Notebook',
    tagline: 'Crisp pages for big ideas and drawings',
    defaultDescription:
      'A sturdy emerald-green spiral notebook with smooth cream ruled pages for class notes, stories, and sketches.',
    suggestedPrompt:
      'Write and design a friendly back-to-school ad for a green spiral notebook on a sunny wooden desk.',
    imageUrl: '/src/assets/images/product_notebook_1796414879343.jpg',
    localImageRelativePath: 'src/assets/images/product_notebook_1796414879343.jpg',
    accentHex: '#059669',
    backdropHex: '#ECFDF5',
  },
  {
    id: 'teddy-bear',
    name: 'CuddleScarf Teddy Bear',
    tagline: 'A soft reading buddy for story time',
    defaultDescription:
      'A plush caramel-brown teddy bear wearing a cozy knitted navy scarf, perfect for bedtime reading and gifts.',
    suggestedPrompt:
      'Create a warm, gentle story-time advertisement for a soft teddy bear wearing a knitted blue scarf.',
    imageUrl: '/src/assets/images/product_teddy_bear_1796414879907.jpg',
    localImageRelativePath: 'src/assets/images/product_teddy_bear_1796414879907.jpg',
    accentHex: '#D97706',
    backdropHex: '#FFFBEB',
  },
];

export function findProductById(productId: string): SampleProduct | undefined {
  return SAMPLE_PRODUCTS.find((p) => p.id === productId);
}

export function resolveProductImagePath(productId: string): string {
  const product = findProductById(productId) ?? SAMPLE_PRODUCTS[0];
  return path.resolve(process.cwd(), product.localImageRelativePath);
}
