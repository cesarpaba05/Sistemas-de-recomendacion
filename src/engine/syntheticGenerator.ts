import { DatasetMeta, Transaction } from '../types/apriori';

export interface SectorTemplate {
  id: string;
  label: string;
  description: string;
  catalog: string[];
  bundles: Array<{
    name: string;
    weight: number;
    core: string[];
    companions: Array<{ item: string; prob: number }>;
  }>;
}

export const SECTOR_TEMPLATES: SectorTemplate[] = [
  {
    id: 'supermercado',
    label: 'Supermercado y Abarrotes',
    description: 'Canasta básica, lácteos, panadería, desayunos y parrillada.',
    catalog: [
      'Leche',
      'Pan',
      'Huevos',
      'Mantequilla',
      'Café Molido',
      'Azúcar',
      'Cereal',
      'Queso Panela',
      'Jamón de Pavo',
      'Yogurt Natural',
      'Galletas',
      'Mermelada',
      'Carne Asada',
      'Carbón',
      'Cerveza',
      'Limones',
      'Salsa Picante',
      'Refresco',
      'Botanas',
      'Atún',
    ],
    bundles: [
      {
        name: 'Desayuno clásico',
        weight: 34,
        core: ['Leche', 'Pan'],
        companions: [
          { item: 'Mantequilla', prob: 0.78 },
          { item: 'Huevos', prob: 0.68 },
          { item: 'Mermelada', prob: 0.42 },
          { item: 'Café Molido', prob: 0.55 },
        ],
      },
      {
        name: 'Café y merienda',
        weight: 24,
        core: ['Café Molido', 'Azúcar'],
        companions: [
          { item: 'Leche', prob: 0.65 },
          { item: 'Galletas', prob: 0.72 },
          { item: 'Pan', prob: 0.48 },
        ],
      },
      {
        name: 'Sándwich y lonche',
        weight: 22,
        core: ['Pan', 'Jamón de Pavo'],
        companions: [
          { item: 'Queso Panela', prob: 0.81 },
          { item: 'Yogurt Natural', prob: 0.45 },
          { item: 'Refresco', prob: 0.38 },
        ],
      },
      {
        name: 'Reunión y parrilla',
        weight: 20,
        core: ['Carne Asada', 'Carbón'],
        companions: [
          { item: 'Cerveza', prob: 0.79 },
          { item: 'Limones', prob: 0.75 },
          { item: 'Salsa Picante', prob: 0.66 },
          { item: 'Botanas', prob: 0.52 },
        ],
      },
    ],
  },
  {
    id: 'farmacia',
    label: 'Farmacia y Salud',
    description: 'Cuidado respiratorio, higiene diaria, dermatología y suplementos.',
    catalog: [
      'Analgésico 500mg',
      'Vitamina C',
      'Jarabe Antitusivo',
      'Pastillas Garganta',
      'Termómetro Digital',
      'Cubrebocas',
      'Gel Antibacterial',
      'Protector Solar FPS 50',
      'Crema Hidratante',
      'Agua Micelar',
      'Pasta Dental',
      'Cepillo Dental',
      'Enjuague Bucal',
      'Hilo Dental',
      'Shampoo Anticaída',
      'Acondicionador',
      'Curitas',
      'Alcohol Etílico',
    ],
    bundles: [
      {
        name: 'Alivio gripal',
        weight: 30,
        core: ['Analgésico 500mg', 'Vitamina C'],
        companions: [
          { item: 'Jarabe Antitusivo', prob: 0.68 },
          { item: 'Pastillas Garganta', prob: 0.72 },
          { item: 'Termómetro Digital', prob: 0.34 },
          { item: 'Cubrebocas', prob: 0.55 },
        ],
      },
      {
        name: 'Higiene bucal completa',
        weight: 28,
        core: ['Pasta Dental', 'Cepillo Dental'],
        companions: [
          { item: 'Enjuague Bucal', prob: 0.74 },
          { item: 'Hilo Dental', prob: 0.52 },
        ],
      },
      {
        name: 'Rutina dermatológica',
        weight: 24,
        core: ['Protector Solar FPS 50', 'Crema Hidratante'],
        companions: [
          { item: 'Agua Micelar', prob: 0.69 },
          { item: 'Shampoo Anticaída', prob: 0.32 },
        ],
      },
      {
        name: 'Botiquín básico',
        weight: 18,
        core: ['Curitas', 'Alcohol Etílico'],
        companions: [
          { item: 'Gel Antibacterial', prob: 0.64 },
          { item: 'Analgésico 500mg', prob: 0.5 },
        ],
      },
    ],
  },
  {
    id: 'electronica',
    label: 'Electrónica y Cómputo',
    description: 'Accesorios móviles, periféricos de oficina, audio y conectividad.',
    catalog: [
      'Laptop Pro 14"',
      'Mouse Inalámbrico',
      'Teclado Mecánico',
      'Monitor 27"',
      'Cable HDMI 2.1',
      'Hub USB-C',
      'Mochila Antirrobo',
      'Base Refrigerante',
      'Smartphone 5G',
      'Funda Protectora',
      'Mica de Vidrio',
      'Cargador Rápido 30W',
      'Audífonos Bluetooth',
      'Power Bank 20000mAh',
      'Memoria SSD 1TB',
      'Webcam Full HD',
    ],
    bundles: [
      {
        name: 'Kit movilidad laptop',
        weight: 28,
        core: ['Laptop Pro 14"', 'Mouse Inalámbrico'],
        companions: [
          { item: 'Mochila Antirrobo', prob: 0.76 },
          { item: 'Hub USB-C', prob: 0.71 },
          { item: 'Base Refrigerante', prob: 0.44 },
        ],
      },
      {
        name: 'Protección smartphone',
        weight: 32,
        core: ['Smartphone 5G', 'Funda Protectora'],
        companions: [
          { item: 'Mica de Vidrio', prob: 0.86 },
          { item: 'Cargador Rápido 30W', prob: 0.69 },
          { item: 'Audífonos Bluetooth', prob: 0.48 },
        ],
      },
      {
        name: 'Estación de trabajo',
        weight: 24,
        core: ['Monitor 27"', 'Cable HDMI 2.1'],
        companions: [
          { item: 'Teclado Mecánico', prob: 0.73 },
          { item: 'Mouse Inalámbrico', prob: 0.65 },
          { item: 'Webcam Full HD', prob: 0.51 },
        ],
      },
      {
        name: 'Audio y energía portátil',
        weight: 16,
        core: ['Audífonos Bluetooth', 'Power Bank 20000mAh'],
        companions: [
          { item: 'Cargador Rápido 30W', prob: 0.62 },
          { item: 'Memoria SSD 1TB', prob: 0.35 },
        ],
      },
    ],
  },
  {
    id: 'cafeteria',
    label: 'Cafetería y Panadería',
    description: 'Bebidas de barra, repostería artesanal y desayunos rápidos.',
    catalog: [
      'Capuchino',
      'Latte Vainilla',
      'Espresso Doble',
      'Americano',
      'Té Matcha',
      'Croissant Mantequilla',
      'Pan de Chocolate',
      'Muffin Arándano',
      'Bagel Queso Crema',
      'Sándwich Pavo',
      'Galleta Avena',
      'Pastel Tres Leches',
      'Jugo Naranja Natural',
      'Agua Mineral',
      'Leche de Almendra',
    ],
    bundles: [
      {
        name: 'Combo mañana europea',
        weight: 32,
        core: ['Capuchino', 'Croissant Mantequilla'],
        companions: [
          { item: 'Jugo Naranja Natural', prob: 0.58 },
          { item: 'Pan de Chocolate', prob: 0.41 },
        ],
      },
      {
        name: 'Almuerzo exprés',
        weight: 26,
        core: ['Sándwich Pavo', 'Americano'],
        companions: [
          { item: 'Agua Mineral', prob: 0.64 },
          { item: 'Galleta Avena', prob: 0.53 },
        ],
      },
      {
        name: 'Tarde dulce',
        weight: 24,
        core: ['Latte Vainilla', 'Muffin Arándano'],
        companions: [
          { item: 'Pastel Tres Leches', prob: 0.36 },
          { item: 'Leche de Almendra', prob: 0.49 },
        ],
      },
      {
        name: 'Bienestar Matcha',
        weight: 18,
        core: ['Té Matcha', 'Bagel Queso Crema'],
        companions: [
          { item: 'Leche de Almendra', prob: 0.72 },
          { item: 'Galleta Avena', prob: 0.45 },
        ],
      },
    ],
  },
  {
    id: 'ferreteria',
    label: 'Ferretería y Hogar',
    description: 'Herramienta eléctrica, fijación, pintura y mantenimiento.',
    catalog: [
      'Taladro Percutor',
      'Juego de Brocas',
      'Taquetes Plásticos',
      'Tornillos 2"',
      'Desarmador Cruz',
      'Martillo Carpintero',
      'Clavos Acero',
      'Cinta Métrica 5m',
      'Nivel de Burbuja',
      'Pintura Vinílica 4L',
      'Rodillo Felpa',
      'Charola Pintor',
      'Brocha 3"',
      'Cinta Masking',
      'Lija Grano 120',
      'Guantes Seguridad',
    ],
    bundles: [
      {
        name: 'Instalación en muro',
        weight: 30,
        core: ['Taladro Percutor', 'Juego de Brocas'],
        companions: [
          { item: 'Taquetes Plásticos', prob: 0.85 },
          { item: 'Tornillos 2"', prob: 0.82 },
          { item: 'Nivel de Burbuja', prob: 0.54 },
        ],
      },
      {
        name: 'Renovación de pintura',
        weight: 34,
        core: ['Pintura Vinílica 4L', 'Rodillo Felpa'],
        companions: [
          { item: 'Charola Pintor', prob: 0.81 },
          { item: 'Brocha 3"', prob: 0.76 },
          { item: 'Cinta Masking', prob: 0.72 },
          { item: 'Lija Grano 120', prob: 0.48 },
        ],
      },
      {
        name: 'Carpintería básica',
        weight: 20,
        core: ['Martillo Carpintero', 'Clavos Acero'],
        companions: [
          { item: 'Cinta Métrica 5m', prob: 0.67 },
          { item: 'Guantes Seguridad', prob: 0.59 },
        ],
      },
      {
        name: 'Ajuste general',
        weight: 16,
        core: ['Desarmador Cruz', 'Tornillos 2"'],
        companions: [
          { item: 'Guantes Seguridad', prob: 0.52 },
          { item: 'Cinta Métrica 5m', prob: 0.46 },
        ],
      },
    ],
  },
  {
    id: 'moda',
    label: 'Moda y Calzado',
    description: 'Indumentaria deportiva, casual, accesorios y cuidado textil.',
    catalog: [
      'Tenis Running',
      'Calcetines Técnicos',
      'Playera Dry-Fit',
      'Short Deportivo',
      'Gorra Visera',
      'Mochila Gym',
      'Jeans Slim Fit',
      'Cinturón Piel',
      'Camisa Lino',
      'Zapatos Casual',
      'Chamarra Mezclilla',
      'Lentes de Sol',
      'Reloj Análogo',
      'Protector Calzado',
    ],
    bundles: [
      {
        name: 'Equipamiento runner',
        weight: 34,
        core: ['Tenis Running', 'Calcetines Técnicos'],
        companions: [
          { item: 'Short Deportivo', prob: 0.71 },
          { item: 'Playera Dry-Fit', prob: 0.74 },
          { item: 'Gorra Visera', prob: 0.45 },
          { item: 'Protector Calzado', prob: 0.52 },
        ],
      },
      {
        name: 'Look casual urbano',
        weight: 30,
        core: ['Jeans Slim Fit', 'Cinturón Piel'],
        companions: [
          { item: 'Camisa Lino', prob: 0.69 },
          { item: 'Zapatos Casual', prob: 0.63 },
          { item: 'Reloj Análogo', prob: 0.41 },
        ],
      },
      {
        name: 'Fin de semana',
        weight: 20,
        core: ['Chamarra Mezclilla', 'Jeans Slim Fit'],
        companions: [
          { item: 'Lentes de Sol', prob: 0.58 },
          { item: 'Tenis Running', prob: 0.44 },
        ],
      },
      {
        name: 'Entrenamiento completo',
        weight: 16,
        core: ['Mochila Gym', 'Playera Dry-Fit'],
        companions: [
          { item: 'Calcetines Técnicos', prob: 0.66 },
          { item: 'Short Deportivo', prob: 0.61 },
        ],
      },
    ],
  },
  {
    id: 'mascotas',
    label: 'Tienda de Mascotas',
    description: 'Nutrición canina/felina, higiene, paseo y entretenimiento.',
    catalog: [
      'Croquetas Perro 10kg',
      'Premios Dentales',
      'Correa Retráctil',
      'Collar Ajustable',
      'Juguete Mordedera',
      'Shampoo Antipulgas',
      'Arena Sanitaria Gato',
      'Alimento Húmedo Gato',
      'Croquetas Gato 5kg',
      'Rascador Cartón',
      'Plato Doble Acero',
      'Bolsas Biodegradables',
    ],
    bundles: [
      {
        name: 'Cuidado perro adulto',
        weight: 36,
        core: ['Croquetas Perro 10kg', 'Premios Dentales'],
        companions: [
          { item: 'Shampoo Antipulgas', prob: 0.54 },
          { item: 'Juguete Mordedera', prob: 0.62 },
          { item: 'Plato Doble Acero', prob: 0.35 },
        ],
      },
      {
        name: 'Paseo diario',
        weight: 26,
        core: ['Correa Retráctil', 'Collar Ajustable'],
        companions: [
          { item: 'Bolsas Biodegradables', prob: 0.82 },
          { item: 'Premios Dentales', prob: 0.48 },
        ],
      },
      {
        name: 'Hogar felino',
        weight: 38,
        core: ['Arena Sanitaria Gato', 'Croquetas Gato 5kg'],
        companions: [
          { item: 'Alimento Húmedo Gato', prob: 0.77 },
          { item: 'Rascador Cartón', prob: 0.56 },
        ],
      },
    ],
  },
];

export interface SyntheticConfig {
  sectorId: string;
  transactionCount: number;
  avgBasketSize: number;
  noiseLevel: number; // 0.05 to 0.45
  customSectorName?: string;
  customItems?: string[];
}

export function generateSyntheticDataset(config: SyntheticConfig): {
  transactions: Transaction[];
  meta: DatasetMeta;
} {
  const count = Math.max(10, Math.min(3000, Math.round(config.transactionCount)));
  const targetSize = Math.max(2, Math.min(8, config.avgBasketSize));

  if (config.sectorId === 'custom' && config.customItems && config.customItems.length >= 3) {
    const items = Array.from(
      new Set(config.customItems.map((s) => s.trim()).filter(Boolean))
    );
    // Create synthetic latent pairs/triplets from custom catalog
    const clusters: string[][] = [];
    for (let i = 0; i < items.length; i += 3) {
      clusters.push(items.slice(i, Math.min(i + 3, items.length)));
    }
    const transactions: Transaction[] = [];
    for (let i = 1; i <= count; i++) {
      const basket = new Set<string>();
      const cluster = clusters[Math.floor(Math.random() * clusters.length)];
      basket.add(cluster[0]);
      for (let j = 1; j < cluster.length; j++) {
        if (Math.random() < 0.72) basket.add(cluster[j]);
      }
      while (basket.size < targetSize && basket.size < items.length) {
        if (Math.random() < 0.65 || basket.size < 2) {
          basket.add(items[Math.floor(Math.random() * items.length)]);
        } else {
          break;
        }
      }
      transactions.push({ id: `T-${i}`, items: Array.from(basket) });
    }
    return {
      transactions,
      meta: {
        name: `Sintético: ${config.customSectorName || 'Sector Personalizado'}`,
        source: 'synthetic',
        sector: config.customSectorName || 'Sector Personalizado',
        format: 'Generación Sintética',
        parseMode: 'wide',
        rowCount: count,
        notes: `${count} transacciones generadas con ${items.length} productos personalizados.`,
      },
    };
  }

  const template =
    SECTOR_TEMPLATES.find((s) => s.id === config.sectorId) ?? SECTOR_TEMPLATES[0];

  const totalWeight = template.bundles.reduce((acc, b) => acc + b.weight, 0);
  const transactions: Transaction[] = [];

  for (let i = 1; i <= count; i++) {
    // Pick a shopping mission weighted by bundle weight
    let roll = Math.random() * totalWeight;
    let chosenBundle = template.bundles[0];
    for (const bundle of template.bundles) {
      roll -= bundle.weight;
      if (roll <= 0) {
        chosenBundle = bundle;
        break;
      }
    }

    const basket = new Set<string>();

    // Add core items of the mission
    for (const coreItem of chosenBundle.core) {
      if (Math.random() < 0.92) {
        basket.add(coreItem);
      }
    }

    // Add correlated companion items
    for (const comp of chosenBundle.companions) {
      if (Math.random() < comp.prob) {
        basket.add(comp.item);
      }
    }

    // Add occasional cross-mission noise up to target basket size
    const noiseProb = Math.max(0.05, Math.min(0.6, config.noiseLevel));
    let guard = 0;
    while (basket.size < targetSize && guard < 8) {
      guard++;
      if (basket.size < 2 || Math.random() < noiseProb) {
        const randomItem =
          template.catalog[Math.floor(Math.random() * template.catalog.length)];
        basket.add(randomItem);
      } else {
        break;
      }
    }

    if (basket.size === 0) {
      basket.add(template.catalog[0]);
    }

    transactions.push({
      id: `T-${i}`,
      items: Array.from(basket),
    });
  }

  return {
    transactions,
    meta: {
      name: `Sintético: ${template.label}`,
      source: 'synthetic',
      sector: template.label,
      format: 'Generación Sintética',
      parseMode: 'wide',
      rowCount: count,
      notes: `${count} cestas simuladas con patrones de compra del sector ${template.label}.`,
    },
  };
}
