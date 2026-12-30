import { PETS, WEAPON_SKINS, type PetId, type WeaponSkinId } from './features.ts';

export type CosmeticSlot =
  | 'hat'
  | 'vest'
  | 'shirt'
  | 'pants'
  | 'shoes'
  | 'hair'
  | 'glasses'
  | 'gloves'
  | 'legendary';

export const COSMETIC_SLOTS: CosmeticSlot[] = [
  'hat',
  'vest',
  'shirt',
  'pants',
  'shoes',
  'hair',
  'glasses',
  'gloves',
  'legendary',
];

export const COSMETIC_SLOT_LABELS: Record<CosmeticSlot, string> = {
  hat: 'Sombrero',
  vest: 'Chaleco',
  shirt: 'Camisa',
  pants: 'Pantalón',
  shoes: 'Zapatos',
  hair: 'Pelo',
  glasses: 'Gafas',
  gloves: 'Guantes',
  legendary: 'Legendarios',
};

export interface CosmeticItem {
  id: string;
  slot: CosmeticSlot;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  style: string;
  achievementId?: string;
  unlockHint?: string;
}

export interface PlayerAppearance {
  hat: string;
  vest: string;
  shirt: string;
  pants: string;
  shoes: string;
  hair: string;
  glasses: string;
  gloves: string;
  legendary: string; // '' = ninguno equipado
  weaponSkin?: WeaponSkinId;
  pet?: PetId;
}

function buildSlotItems(
  slot: Exclude<CosmeticSlot, 'legendary'>,
  specs: Array<[string, string, string, string, string]>
): CosmeticItem[] {
  return specs.map(([name, primary, secondary, accent, style], idx) => ({
    id: `${slot}_${String(idx + 1).padStart(2, '0')}`,
    slot,
    name,
    primary,
    secondary,
    accent,
    style,
  }));
}

// 40 Sombreros
const HAT_ITEMS: CosmeticItem[] = buildSlotItems('hat', [
  ['Sin sombrero', 'transparent', 'transparent', 'transparent', 'none'],
  ['Gorra Negra', '#1e293b', '#0f172a', '#64748b', 'cap'],
  ['Gorra Roja', '#b91c1c', '#7f1d1d', '#fca5a5', 'cap'],
  ['Gorra Azul', '#1d4ed8', '#1e3a8a', '#93c5fd', 'cap'],
  ['Gorra Militar', '#3f6212', '#1a2e05', '#a3e635', 'cap'],
  ['Gorra Camuflaje', '#4d7c0f', '#365314', '#713f12', 'cap'],
  ['Gorra Blanca', '#e2e8f0', '#94a3b8', '#0f172a', 'cap'],
  ['Gorra Ámbar', '#d97706', '#78350f', '#fde68a', 'cap'],
  ['Casco Táctico', '#334155', '#1e293b', '#f59e0b', 'helmet'],
  ['Casco SWAT', '#0f172a', '#1e293b', '#38bdf8', 'helmet'],
  ['Casco Desierto', '#a89274', '#7c6a52', '#fef08a', 'helmet'],
  ['Casco Selva', '#166534', '#14532d', '#4ade80', 'helmet'],
  ['Casco Médico', '#f1f5f9', '#cbd5e1', '#dc2626', 'helmet_med'],
  ['Casco Obrero', '#facc15', '#ca8a04', '#fef9c3', 'helmet'],
  ['Casco Bombero', '#dc2626', '#991b1b', '#facc15', 'helmet'],
  ['Casco Antidisturbios', '#1e293b', '#0f172a', '#e2e8f0', 'riot'],
  ['Casco Nieve', '#cbd5e1', '#64748b', '#7dd3fc', 'helmet'],
  ['Casco Moto Negro', '#111827', '#374151', '#ef4444', 'moto'],
  ['Casco Moto Cian', '#0c4a6e', '#0284c7', '#e0f2fe', 'moto'],
  ['Boina Carmesí', '#991b1b', '#450a0a', '#fbbf24', 'beret'],
  ['Boina Verde', '#14532d', '#052e16', '#fde047', 'beret'],
  ['Boina Azul', '#1e3a8a', '#172554', '#7dd3fc', 'beret'],
  ['Boina Rosa', '#9d174d', '#500724', '#f472b6', 'beret'],
  ['Boina Negra', '#1f2937', '#090d16', '#cbd5e1', 'beret'],
  ['Gorro Lana Gris', '#475569', '#334155', '#94a3b8', 'beanie'],
  ['Gorro Lana Rojo', '#dc2626', '#991b1b', '#fca5a5', 'beanie'],
  ['Gorro Lana Mostaza', '#ca8a04', '#854d0e', '#fef08a', 'beanie'],
  ['Gorro Lana Turquesa', '#0f766e', '#115e59', '#5eead4', 'beanie'],
  ['Sombrero Vaquero', '#78350f', '#451a03', '#f59e0b', 'cowboy'],
  ['Sombrero Guardabosques', '#57534e', '#292524', '#a3e635', 'cowboy'],
  ['Sombrero Forajido', '#1c1917', '#0c0a09', '#dc2626', 'cowboy'],
  ['Sombrero Explorador', '#92400e', '#451a03', '#d6d3d1', 'cowboy'],
  ['Bandana Roja', '#dc2626', '#7f1d1d', '#fef08a', 'bandana'],
  ['Bandana Negra', '#1e293b', '#090d16', '#e2e8f0', 'bandana'],
  ['Bandana Naranja', '#ea580c', '#7c2d12', '#fde68a', 'bandana'],
  ['Bandana Azul', '#0284c7', '#0c4a6e', '#bae6fd', 'bandana'],
  ['Ushanka Rusa', '#57534e', '#292524', '#e5e7eb', 'ushanka'],
  ['Capucha Sombra', '#1e1b4b', '#09090b', '#a855f7', 'hood'],
  ['Capucha Hazmat', '#eab308', '#a16207', '#0f172a', 'hood'],
  ['Casco Astronauta', '#e2e8f0', '#94a3b8', '#38bdf8', 'astro'],
]);

// 40 Chalecos
const VEST_ITEMS: CosmeticItem[] = buildSlotItems('vest', [
  ['Sin chaleco', 'transparent', 'transparent', 'transparent', 'none'],
  ['Chaleco Táctico', '#334155', '#1e293b', '#64748b', 'tac'],
  ['Kevlar Negro', '#111827', '#090d16', '#475569', 'plate'],
  ['Kevlar Azul Policía', '#1e3a8a', '#172554', '#fbbf24', 'plate'],
  ['Chaleco SWAT', '#0f172a', '#1e293b', '#cbd5e1', 'heavy'],
  ['Chaleco Militar', '#3f6212', '#1a2e05', '#a3e635', 'tac'],
  ['Chaleco Desierto', '#a89274', '#7c6a52', '#451a03', 'tac'],
  ['Chaleco Camo Bosque', '#166534', '#365314', '#1c1917', 'camo'],
  ['Chaleco Urbano', '#475569', '#1e293b', '#cbd5e1', 'camo'],
  ['Chaleco Médico', '#e2e8f0', '#94a3b8', '#dc2626', 'med'],
  ['Chaleco Reflectante', '#ea580c', '#c2410c', '#fef08a', 'hi_vis'],
  ['Chaleco Obra Lima', '#65a30d', '#3f6212', '#fef08a', 'hi_vis'],
  ['Chaleco Cuero Negro', '#1c1917', '#0c0a09', '#94a3b8', 'open'],
  ['Chaleco Cuero Café', '#78350f', '#451a03', '#d97706', 'open'],
  ['Chaleco Motero', '#292524', '#0c0a09', '#ef4444', 'open'],
  ['Arnés Munición', '#44403c', '#1c1917', '#fbbf24', 'harness'],
  ['Arnés Explosivos', '#7f1d1d', '#450a0a', '#f97316', 'harness'],
  ['Chaleco Asalto Rojo', '#991b1b', '#450a0a', '#f87171', 'plate'],
  ['Chaleco Titanio', '#64748b', '#334155', '#e2e8f0', 'heavy'],
  ['Chaleco Grafito', '#27272a', '#18181b', '#38bdf8', 'plate'],
  ['Chaleco Cobalto', '#1d4ed8', '#1e3a8a', '#bae6fd', 'tac'],
  ['Chaleco Esmeralda', '#047857', '#064e3b', '#6ee7b7', 'tac'],
  ['Chaleco Púrpura', '#581c87', '#3b0764', '#d8b4fe', 'plate'],
  ['Chaleco Magenta', '#831843', '#500724', '#f472b6', 'tac'],
  ['Chaleco Ámbar', '#b45309', '#78350f', '#fde047', 'plate'],
  ['Chaleco Hazmat', '#eab308', '#a16207', '#0f172a', 'hazmat'],
  ['Chaleco Bombero', '#b91c1c', '#7f1d1d', '#fef08a', 'hi_vis'],
  ['Chaleco Polar', '#cbd5e1', '#64748b', '#38bdf8', 'heavy'],
  ['Chaleco Salvavidas', '#dc2626', '#991b1b', '#f8fafc', 'med'],
  ['Chaleco Carbono', '#18181b', '#09090b', '#a3e635', 'plate'],
  ['Pechera Hierro', '#52525b', '#27272a', '#d4d4d8', 'heavy'],
  ['Pechera Bronce', '#92400e', '#451a03', '#fbbf24', 'heavy'],
  ['Arnés Caza', '#57534e', '#292524', '#a16207', 'harness'],
  ['Chaleco Táctico Turquesa', '#0e7490', '#164e63', '#67e8f9', 'tac'],
  ['Chaleco Comando', '#365314', '#14532d', '#f59e0b', 'heavy'],
  ['Chaleco Rebelde', '#6d28d9', '#3b0764', '#f43f5e', 'open'],
  ['Chaleco Nocturno', '#172554', '#020617', '#6366f1', 'plate'],
  ['Chaleco Cobre', '#c2410c', '#7c2d12', '#fdba74', 'plate'],
  ['Chaleco Científico', '#f8fafc', '#cbd5e1', '#06b6d4', 'tac'],
  ['Chaleco Blindado Élite', '#334155', '#0f172a', '#facc15', 'heavy'],
]);

// 40 Camisas
const SHIRT_ITEMS: CosmeticItem[] = buildSlotItems('shirt', [
  ['Camisa Ámbar', '#f59e0b', '#b45309', '#fde68a', 'solid'],
  ['Camisa Celeste', '#38bdf8', '#0284c7', '#bae6fd', 'solid'],
  ['Camisa Lima', '#a3e635', '#65a30d', '#ecfccb', 'solid'],
  ['Camisa Rosa', '#f472b6', '#db2777', '#fbcfe8', 'solid'],
  ['Camisa Negra', '#1e293b', '#0f172a', '#475569', 'solid'],
  ['Camisa Blanca', '#e2e8f0', '#94a3b8', '#f8fafc', 'solid'],
  ['Camisa Roja', '#dc2626', '#991b1b', '#fca5a5', 'solid'],
  ['Camisa Carmesí', '#881337', '#4c0519', '#fb7185', 'solid'],
  ['Camisa Azul Marino', '#1e3a8a', '#172554', '#60a5fa', 'solid'],
  ['Camisa Turquesa', '#0d9488', '#115e59', '#5eead4', 'solid'],
  ['Camisa Verde Militar', '#3f6212', '#1a2e05', '#84cc16', 'solid'],
  ['Camisa Oliva', '#4d7c0f', '#365314', '#bef264', 'solid'],
  ['Camisa Naranja', '#ea580c', '#9a3412', '#fdba74', 'solid'],
  ['Camisa Mostaza', '#ca8a04', '#854d0e', '#fef08a', 'solid'],
  ['Camisa Morada', '#7e22ce', '#581c87', '#d8b4fe', 'solid'],
  ['Camisa Índigo', '#4338ca', '#312e81', '#a5b4fc', 'solid'],
  ['Camisa Gris Acero', '#475569', '#334155', '#94a3b8', 'solid'],
  ['Camisa Café', '#78350f', '#451a03', '#b45309', 'solid'],
  ['Camisa Arena', '#d6c3a5', '#a89274', '#fef3c7', 'solid'],
  ['Camisa Leñador Roja', '#b91c1c', '#1c1917', '#ef4444', 'plaid'],
  ['Camisa Leñador Verde', '#15803d', '#1c1917', '#4ade80', 'plaid'],
  ['Camisa Leñador Azul', '#1d4ed8', '#0f172a', '#60a5fa', 'plaid'],
  ['Camisa Rayas Marinera', '#1e3a8a', '#e2e8f0', '#38bdf8', 'stripe'],
  ['Camisa Rayas Presidiario', '#1c1917', '#d6d3d1', '#78716c', 'stripe'],
  ['Camisa Rayas Tigre', '#ea580c', '#1c1917', '#facc15', 'stripe'],
  ['Camisa Camo Selva', '#166534', '#365314', '#713f12', 'camo'],
  ['Camisa Camo Desierto', '#a89274', '#78350f', '#e7e5e4', 'camo'],
  ['Camisa Camo Nieve', '#cbd5e1', '#64748b', '#0f172a', 'camo'],
  ['Chaqueta Bomber Oliva', '#4d7c0f', '#1a2e05', '#f59e0b', 'jacket'],
  ['Chaqueta Bomber Negra', '#18181b', '#09090b', '#f97316', 'jacket'],
  ['Chaqueta Vaquera', '#2563eb', '#1e3a8a', '#93c5fd', 'jacket'],
  ['Chaqueta Cuero', '#292524', '#0c0a09', '#a8a29e', 'jacket'],
  ['Bata Médica', '#f1f5f9', '#cbd5e1', '#dc2626', 'coat'],
  ['Bata Laboratorio', '#e2e8f0', '#94a3b8', '#06b6d4', 'coat'],
  ['Uniforme Hazmat', '#eab308', '#ca8a04', '#0f172a', 'hazard'],
  ['Traje Ejecutivo', '#1f2937', '#0f172a', '#e2e8f0', 'suit'],
  ['Traje Carmesí', '#7f1d1d', '#450a0a', '#fbbf24', 'suit'],
  ['Camisa Técnica Cian', '#0c4a6e', '#082f49', '#22d3ee', 'neon'],
  ['Camisa Técnica Neón', '#1e1b4b', '#09090b', '#f472b6', 'neon'],
  ['Camisa Sobreviviente', '#57534e', '#292524', '#dc2626', 'torn'],
]);

// 40 Pantalones
const PANTS_ITEMS: CosmeticItem[] = buildSlotItems('pants', [
  ['Pantalón Gris', '#334155', '#1e293b', '#64748b', 'solid'],
  ['Pantalón Negro', '#0f172a', '#020617', '#334155', 'solid'],
  ['Jeans Azul', '#1d4ed8', '#1e3a8a', '#60a5fa', 'solid'],
  ['Jeans Oscuro', '#1e3a8a', '#172554', '#3b82f6', 'solid'],
  ['Jeans Desgastado', '#3b82f6', '#1d4ed8', '#bfdbfe', 'solid'],
  ['Cargo Militar', '#3f6212', '#1a2e05', '#84cc16', 'cargo'],
  ['Cargo Arena', '#a89274', '#7c6a52', '#d6c3a5', 'cargo'],
  ['Cargo Negro', '#18181b', '#09090b', '#52525b', 'cargo'],
  ['Cargo Oliva', '#4d7c0f', '#365314', '#a3e635', 'cargo'],
  ['Cargo Café', '#78350f', '#451a03', '#b45309', 'cargo'],
  ['Camo Bosque', '#166534', '#365314', '#1c1917', 'camo'],
  ['Camo Desierto', '#a89274', '#78350f', '#d6d3d1', 'camo'],
  ['Camo Urbano', '#475569', '#1e293b', '#94a3b8', 'camo'],
  ['Camo Nieve', '#cbd5e1', '#64748b', '#1e293b', 'camo'],
  ['Pantalón Cuero', '#1c1917', '#0c0a09', '#78716c', 'solid'],
  ['Pantalón Rojo', '#991b1b', '#450a0a', '#ef4444', 'solid'],
  ['Pantalón Blanco', '#e2e8f0', '#94a3b8', '#f8fafc', 'solid'],
  ['Pantalón Turquesa', '#0f766e', '#115e59', '#5eead4', 'solid'],
  ['Pantalón Púrpura', '#581c87', '#3b0764', '#c084fc', 'solid'],
  ['Pantalón Naranja', '#c2410c', '#7c2d12', '#fb923c', 'solid'],
  ['Pantalón Hazmat', '#ca8a04', '#854d0e', '#0f172a', 'stripe'],
  ['Pantalón Obra', '#ea580c', '#9a3412', '#fef08a', 'stripe'],
  ['Pantalón Deportivo', '#1e293b', '#0f172a', '#e2e8f0', 'stripe'],
  ['Pantalón Puma Cian', '#0f172a', '#020617', '#22d3ee', 'stripe'],
  ['Pantalón Fuego', '#450a0a', '#1c1917', '#f97316', 'stripe'],
  ['Pantalón Tóxico', '#1a2e05', '#052e16', '#a3e635', 'stripe'],
  ['Pantalón Policía', '#172554', '#020617', '#38bdf8', 'solid'],
  ['Pantalón Médico', '#cbd5e1', '#94a3b8', '#dc2626', 'solid'],
  ['Pantalón Bombero', '#7f1d1d', '#450a0a', '#facc15', 'stripe'],
  ['Pantalón Blindado', '#475569', '#1e293b', '#cbd5e1', 'armor'],
  ['Pantalón Titanio', '#64748b', '#334155', '#e2e8f0', 'armor'],
  ['Pantalón Grafito', '#27272a', '#09090b', '#f59e0b', 'armor'],
  ['Pantalón Índigo', '#312e81', '#1e1b4b', '#818cf8', 'cargo'],
  ['Pantalón Esmeralda', '#065f46', '#022c22', '#34d399', 'cargo'],
  ['Pantalón Rosa Neón', '#500724', '#18181b', '#f472b6', 'stripe'],
  ['Pantalón Cobre', '#7c2d12', '#431407', '#fbbf24', 'armor'],
  ['Pantalón Noche', '#0f172a', '#020617', '#6366f1', 'cargo'],
  ['Pantalón Desgarrado', '#44403c', '#292524', '#a8a29e', 'torn'],
  ['Pantalón Polar', '#94a3b8', '#475569', '#e0f2fe', 'cargo'],
  ['Pantalón Élite', '#1e293b', '#0f172a', '#facc15', 'armor'],
]);

// 40 Zapatos
const SHOES_ITEMS: CosmeticItem[] = buildSlotItems('shoes', [
  ['Botas Negras', '#1e293b', '#090d16', '#475569', 'boot'],
  ['Botas Militares', '#365314', '#1a2e05', '#0f172a', 'boot'],
  ['Botas Desierto', '#a16207', '#713f12', '#fde68a', 'boot'],
  ['Botas Cuero Café', '#78350f', '#451a03', '#b45309', 'boot'],
  ['Botas Acero', '#475569', '#1e293b', '#cbd5e1', 'heavy'],
  ['Botas Bombero', '#1c1917', '#0c0a09', '#facc15', 'heavy'],
  ['Botas Hazmat', '#eab308', '#854d0e', '#0f172a', 'boot'],
  ['Botas Policía', '#0f172a', '#020617', '#64748b', 'boot'],
  ['Botas Nieve', '#cbd5e1', '#64748b', '#38bdf8', 'heavy'],
  ['Botas Selva', '#166534', '#052e16', '#4ade80', 'boot'],
  ['Botas Carmesí', '#7f1d1d', '#450a0a', '#ef4444', 'boot'],
  ['Botas Titanio', '#64748b', '#334155', '#f8fafc', 'heavy'],
  ['Botas Bronce', '#92400e', '#451a03', '#fbbf24', 'heavy'],
  ['Botas Cobalto', '#1e3a8a', '#172554', '#60a5fa', 'boot'],
  ['Botas Púrpura', '#581c87', '#3b0764', '#d8b4fe', 'boot'],
  ['Botas Turquesa', '#115e59', '#042f2e', '#5eead4', 'boot'],
  ['Botas Naranja', '#c2410c', '#7c2d12', '#fdba74', 'boot'],
  ['Botas Grafito', '#27272a', '#09090b', '#a1a1aa', 'boot'],
  ['Botas Barro', '#57534e', '#292524', '#78716c', 'boot'],
  ['Botas Élite', '#1e293b', '#0f172a', '#facc15', 'heavy'],
  ['Tenis Blancos', '#f1f5f9', '#cbd5e1', '#0f172a', 'sneaker'],
  ['Tenis Negros', '#18181b', '#09090b', '#f8fafc', 'sneaker'],
  ['Tenis Rojos', '#dc2626', '#7f1d1d', '#ffffff', 'sneaker'],
  ['Tenis Azules', '#2563eb', '#1e3a8a', '#e0f2fe', 'sneaker'],
  ['Tenis Verdes', '#16a34a', '#14532d', '#dcfce7', 'sneaker'],
  ['Tenis Ámbar', '#f59e0b', '#b45309', '#fef9c3', 'sneaker'],
  ['Tenis Morados', '#9333ea', '#581c87', '#f3e8ff', 'sneaker'],
  ['Tenis Rosa', '#ec4899', '#9d174d', '#fce7f3', 'sneaker'],
  ['Tenis Cian Neón', '#0891b2', '#164e63', '#67e8f9', 'neon'],
  ['Tenis Lima Neón', '#65a30d', '#365314', '#bef264', 'neon'],
  ['Tenis Fuego', '#ea580c', '#7c2d12', '#fde047', 'neon'],
  ['Tenis Plasma', '#1e1b4b', '#09090b', '#38bdf8', 'neon'],
  ['Tenis Sombra', '#09090b', '#18181b', '#a855f7', 'neon'],
  ['Tenis Oro', '#ca8a04', '#713f12', '#fef08a', 'sneaker'],
  ['Tenis Gris', '#64748b', '#334155', '#e2e8f0', 'sneaker'],
  ['Zapatos Cuero', '#451a03', '#271203', '#78350f', 'boot'],
  ['Zapatos Ejecutivo', '#111827', '#020617', '#4b5563', 'boot'],
  ['Sandalias Combate', '#78350f', '#451a03', '#d6c3a5', 'sneaker'],
  ['Botas Tóxicas', '#3f6212', '#1a2e05', '#a3e635', 'neon'],
  ['Botas Magneto', '#334155', '#0f172a', '#22d3ee', 'heavy'],
]);

// 40 Estilos / Colores de Pelo
const HAIR_ITEMS: CosmeticItem[] = buildSlotItems('hair', [
  ['Rapado', 'transparent', 'transparent', 'transparent', 'none'],
  ['Corto Negro', '#0f172a', '#1e293b', '#334155', 'short'],
  ['Corto Castaño', '#451a03', '#78350f', '#92400e', 'short'],
  ['Corto Rubio', '#ca8a04', '#eab308', '#fef08a', 'short'],
  ['Corto Pelirrojo', '#9a3412', '#c2410c', '#fb923c', 'short'],
  ['Corto Gris', '#475569', '#64748b', '#cbd5e1', 'short'],
  ['Corto Blanco', '#cbd5e1', '#e2e8f0', '#ffffff', 'short'],
  ['Corto Azul', '#1d4ed8', '#38bdf8', '#bae6fd', 'short'],
  ['Corto Verde', '#15803d', '#4ade80', '#bbf7d0', 'short'],
  ['Corto Rosa', '#be185d', '#f472b6', '#fbcfe8', 'short'],
  ['Mohicano Negro', '#0f172a', '#334155', '#64748b', 'mohawk'],
  ['Mohicano Rojo', '#991b1b', '#ef4444', '#fca5a5', 'mohawk'],
  ['Mohicano Verde', '#166534', '#4ade80', '#bef264', 'mohawk'],
  ['Mohicano Cian', '#0369a1', '#22d3ee', '#e0f2fe', 'mohawk'],
  ['Mohicano Rosa', '#9d174d', '#ec4899', '#f9a8d4', 'mohawk'],
  ['Mohicano Oro', '#a16207', '#facc15', '#fef9c3', 'mohawk'],
  ['Despeinado Negro', '#0f172a', '#1e293b', '#475569', 'spiky'],
  ['Despeinado Castaño', '#451a03', '#78350f', '#b45309', 'spiky'],
  ['Despeinado Rubio', '#a16207', '#facc15', '#fef08a', 'spiky'],
  ['Despeinado Rojo', '#7f1d1d', '#dc2626', '#f97316', 'spiky'],
  ['Despeinado Plata', '#64748b', '#94a3b8', '#f8fafc', 'spiky'],
  ['Despeinado Morado', '#581c87', '#9333ea', '#e879f9', 'spiky'],
  ['Despeinado Cian', '#0e7490', '#06b6d4', '#a5f3fc', 'spiky'],
  ['Largo Negro', '#0f172a', '#1e293b', '#334155', 'long'],
  ['Largo Castaño', '#451a03', '#78350f', '#92400e', 'long'],
  ['Largo Rubio', '#ca8a04', '#eab308', '#fef08a', 'long'],
  ['Largo Pelirrojo', '#9a3412', '#ea580c', '#fdba74', 'long'],
  ['Largo Blanco', '#cbd5e1', '#e2e8f0', '#ffffff', 'long'],
  ['Largo Morado', '#581c87', '#a855f7', '#f0abfc', 'long'],
  ['Largo Azul', '#1e3a8a', '#3b82f6', '#93c5fd', 'long'],
  ['Coleta Negra', '#0f172a', '#1e293b', '#f59e0b', 'ponytail'],
  ['Coleta Castaña', '#451a03', '#78350f', '#ef4444', 'ponytail'],
  ['Coleta Rubia', '#a16207', '#eab308', '#38bdf8', 'ponytail'],
  ['Coleta Roja', '#991b1b', '#ef4444', '#fde047', 'ponytail'],
  ['Coleta Rosa', '#9d174d', '#f472b6', '#ffffff', 'ponytail'],
  ['Afro Negro', '#0f172a', '#1e293b', '#334155', 'afro'],
  ['Afro Castaño', '#451a03', '#78350f', '#a16207', 'afro'],
  ['Afro Rubio', '#a16207', '#eab308', '#fef08a', 'afro'],
  ['Afro Fuego', '#9a3412', '#ea580c', '#facc15', 'afro'],
  ['Afro Galaxia', '#3b0764', '#9333ea', '#38bdf8', 'afro'],
]);

// 40 Gafas
const GLASSES_ITEMS: CosmeticItem[] = buildSlotItems('glasses', [
  ['Sin gafas', 'transparent', 'transparent', 'transparent', 'none'],
  ['Gafas Sol Negras', '#090d16', '#1e293b', '#64748b', 'shades'],
  ['Aviador Oro', '#b45309', '#0f172a', '#fde68a', 'aviator'],
  ['Aviador Plata', '#94a3b8', '#0c4a6e', '#e0f2fe', 'aviator'],
  ['Aviador Espejo', '#475569', '#0284c7', '#7dd3fc', 'aviator'],
  ['Tácticas Ámbar', '#334155', '#d97706', '#fef08a', 'visor'],
  ['Tácticas Cian', '#1e293b', '#0891b2', '#67e8f9', 'visor'],
  ['Tácticas Rojas', '#1e293b', '#dc2626', '#fca5a5', 'visor'],
  ['Tácticas Verdes', '#1e293b', '#16a34a', '#86efac', 'visor'],
  ['Tácticas Moradas', '#1e293b', '#9333ea', '#e879f9', 'visor'],
  ['Visor Nocturno Verde', '#0f172a', '#22c55e', '#bbf7d0', 'nvg'],
  ['Visor Nocturno Rojo', '#0f172a', '#ef4444', '#fecaca', 'nvg'],
  ['Visor Nocturno Azul', '#0f172a', '#38bdf8', '#e0f2fe', 'nvg'],
  ['Visor Nocturno Oro', '#0f172a', '#facc15', '#fef9c3', 'nvg'],
  ['Gafas Esquí Rojas', '#991b1b', '#f97316', '#fef08a', 'ski'],
  ['Gafas Esquí Azules', '#1e3a8a', '#38bdf8', '#e0f2fe', 'ski'],
  ['Gafas Esquí Lima', '#365314', '#a3e635', '#ecfccb', 'ski'],
  ['Gafas Esquí Rosa', '#831843', '#f472b6', '#fce7f3', 'ski'],
  ['Gafas Esquí Hielo', '#334155', '#e0f2fe', '#ffffff', 'ski'],
  ['Ciber-Visor Cian', '#0f172a', '#06b6d4', '#cffafe', 'cyber'],
  ['Ciber-Visor Magenta', '#0f172a', '#db2777', '#fbcfe8', 'cyber'],
  ['Ciber-Visor Rojo', '#0f172a', '#ef4444', '#fef08a', 'cyber'],
  ['Ciber-Visor Lima', '#0f172a', '#84cc16', '#ecfccb', 'cyber'],
  ['Ciber-Visor Oro', '#0f172a', '#f59e0b', '#fef9c3', 'cyber'],
  ['Redondas Negras', '#0f172a', '#334155', '#94a3b8', 'round'],
  ['Redondas Oro', '#d97706', '#1e293b', '#fef08a', 'round'],
  ['Redondas Carmesí', '#991b1b', '#dc2626', '#fca5a5', 'round'],
  ['Redondas Azules', '#1e3a8a', '#38bdf8', '#bae6fd', 'round'],
  ['Redondas Moradas', '#581c87', '#a855f7', '#e9d5ff', 'round'],
  ['Lentes Soldador', '#475569', '#052e16', '#4ade80', 'round'],
  ['Lentes Científico', '#e2e8f0', '#7dd3fc', '#ffffff', 'ski'],
  ['Lentes Médico', '#cbd5e1', '#bae6fd', '#f8fafc', 'visor'],
  ['Parche Izquierdo', '#0f172a', '#020617', '#475569', 'patch_l'],
  ['Parche Derecho', '#0f172a', '#020617', '#475569', 'patch_r'],
  ['Monóculo Oro', '#f59e0b', '#38bdf8', '#fef9c3', 'mono'],
  ['Monóculo Láser', '#334155', '#ef4444', '#fecaca', 'mono'],
  ['Antifaz Negro', '#09090b', '#27272a', '#e4e4e7', 'mask'],
  ['Antifaz Carmesí', '#450a0a', '#dc2626', '#fca5a5', 'mask'],
  ['Antifaz Cobalto', '#172554', '#2563eb', '#93c5fd', 'mask'],
  ['Gafas Hazmat', '#eab308', '#14532d', '#a3e635', 'ski'],
]);

// 40 Guantes
const GLOVES_ITEMS: CosmeticItem[] = buildSlotItems('gloves', [
  ['Sin guantes', '#f1c29b', '#d69e74', '#e2b494', 'bare'],
  ['Guantes Negros', '#1e293b', '#0f172a', '#475569', 'full'],
  ['Guantes Cuero Café', '#78350f', '#451a03', '#b45309', 'full'],
  ['Guantes Cuero Oscuro', '#292524', '#0c0a09', '#57534e', 'full'],
  ['Sin Dedos Negro', '#1e293b', '#f1c29b', '#64748b', 'fingerless'],
  ['Sin Dedos Rojo', '#b91c1c', '#f1c29b', '#fca5a5', 'fingerless'],
  ['Sin Dedos Militar', '#3f6212', '#f1c29b', '#a3e635', 'fingerless'],
  ['Sin Dedos Azul', '#1d4ed8', '#f1c29b', '#93c5fd', 'fingerless'],
  ['Kevlar Táctico', '#334155', '#0f172a', '#f59e0b', 'armor'],
  ['Kevlar SWAT', '#0f172a', '#1e293b', '#38bdf8', 'armor'],
  ['Guantes Médicos Azul', '#0284c7', '#0369a1', '#bae6fd', 'full'],
  ['Guantes Médicos Blanco', '#e2e8f0', '#94a3b8', '#f8fafc', 'full'],
  ['Guantes Hazmat', '#eab308', '#a16207', '#0f172a', 'full'],
  ['Guantes Bombero', '#991b1b', '#450a0a', '#facc15', 'armor'],
  ['Guantes Obra', '#ea580c', '#9a3412', '#fef08a', 'full'],
  ['Guantes Desierto', '#a89274', '#7c6a52', '#fef3c7', 'full'],
  ['Guantes Selva', '#166534', '#052e16', '#4ade80', 'full'],
  ['Guantes Nieve', '#cbd5e1', '#64748b', '#e0f2fe', 'full'],
  ['Guantes Rojo Fuego', '#dc2626', '#7f1d1d', '#f97316', 'neon'],
  ['Guantes Cian Eléctrico', '#0891b2', '#164e63', '#67e8f9', 'neon'],
  ['Guantes Lima Tóxico', '#4d7c0f', '#1a2e05', '#a3e635', 'neon'],
  ['Guantes Rosa Neón', '#be185d', '#500724', '#f472b6', 'neon'],
  ['Guantes Púrpura', '#6b21a8', '#3b0764', '#e879f9', 'neon'],
  ['Guantes Oro', '#ca8a04', '#713f12', '#fef08a', 'armor'],
  ['Guantes Plata', '#94a3b8', '#475569', '#f8fafc', 'armor'],
  ['Guantes Bronce', '#92400e', '#451a03', '#fbbf24', 'armor'],
  ['Guantes Carbono', '#18181b', '#09090b', '#71717a', 'armor'],
  ['Guantes Caza', '#57534e', '#292524', '#a16207', 'fingerless'],
  ['Guantes Motero', '#1c1917', '#0c0a09', '#ef4444', 'fingerless'],
  ['Guantes Vendados', '#d6d3d1', '#a8a29e', '#991b1b', 'fingerless'],
  ['Guantes Acero', '#64748b', '#334155', '#e2e8f0', 'armor'],
  ['Guantes Cobre', '#c2410c', '#7c2d12', '#fdba74', 'armor'],
  ['Guantes Cobalto', '#1e3a8a', '#172554', '#60a5fa', 'full'],
  ['Guantes Esmeralda', '#047857', '#022c22', '#34d399', 'full'],
  ['Guantes Índigo', '#3730a3', '#1e1b4b', '#818cf8', 'full'],
  ['Guantes Mostaza', '#a16207', '#713f12', '#fde047', 'full'],
  ['Guantes Turquesa', '#0f766e', '#115e59', '#5eead4', 'full'],
  ['Guantes Soldador', '#44403c', '#1c1917', '#f97316', 'armor'],
  ['Guantes Plasma', '#0c4a6e', '#082f49', '#22d3ee', 'neon'],
  ['Guantes Élite', '#1e293b', '#0f172a', '#facc15', 'armor'],
]);

// 40 Items Legendarios — cada uno ligado a un logro MUY difícil
export const LEGENDARY_ITEMS: CosmeticItem[] = [
  { id: 'leg_01', slot: 'legendary', name: 'Corona de Ceniza', primary: '#f59e0b', secondary: '#78350f', accent: '#fef08a', style: 'crown', achievementId: 'leg_kills_10000', unlockHint: 'Elimina 10,000 zombies en total.' },
  { id: 'leg_02', slot: 'legendary', name: 'Aura del Segador', primary: '#ef4444', secondary: '#450a0a', accent: '#fca5a5', style: 'aura', achievementId: 'leg_kills_25000', unlockHint: 'Elimina 25,000 zombies en total.' },
  { id: 'leg_03', slot: 'legendary', name: 'Manto del Exterminio', primary: '#dc2626', secondary: '#1c1917', accent: '#fde047', style: 'cape', achievementId: 'leg_kills_50000', unlockHint: 'Elimina 50,000 zombies en total.' },
  { id: 'leg_04', slot: 'legendary', name: 'Halo Solar', primary: '#fde047', secondary: '#ca8a04', accent: '#ffffff', style: 'halo', achievementId: 'leg_kills_100000', unlockHint: 'Elimina 100,000 zombies en total.' },
  { id: 'leg_05', slot: 'legendary', name: 'Trono Apocalíptico', primary: '#f97316', secondary: '#431407', accent: '#fef9c3', style: 'wings', achievementId: 'leg_kills_250000', unlockHint: 'Elimina 250,000 zombies en total.' },

  { id: 'leg_06', slot: 'legendary', name: 'Máscara Pesadilla', primary: '#991b1b', secondary: '#09090b', accent: '#f43f5e', style: 'horns', achievementId: 'leg_nm_kills_1000', unlockHint: 'Elimina 1,000 zombies en Modo Pesadilla.' },
  { id: 'leg_07', slot: 'legendary', name: 'Capa Carmesí', primary: '#b91c1c', secondary: '#450a0a', accent: '#fb7185', style: 'cape', achievementId: 'leg_nm_kills_2500', unlockHint: 'Elimina 2,500 zombies en Modo Pesadilla.' },
  { id: 'leg_08', slot: 'legendary', name: 'Orbes de Sangre', primary: '#f43f5e', secondary: '#4c0519', accent: '#fecdd3', style: 'orbs', achievementId: 'leg_nm_kills_5000', unlockHint: 'Elimina 5,000 zombies en Modo Pesadilla.' },
  { id: 'leg_09', slot: 'legendary', name: 'Alas de Pesadilla', primary: '#be123c', secondary: '#09090b', accent: '#fde047', style: 'wings', achievementId: 'leg_nm_kills_10000', unlockHint: 'Elimina 10,000 zombies en Modo Pesadilla.' },
  { id: 'leg_10', slot: 'legendary', name: 'Corona Abisal', primary: '#e11d48', secondary: '#18181b', accent: '#fda4af', style: 'crown', achievementId: 'leg_nm_kills_25000', unlockHint: 'Elimina 25,000 zombies en Modo Pesadilla.' },

  { id: 'leg_11', slot: 'legendary', name: 'Cráneo de Titán', primary: '#f59e0b', secondary: '#451a03', accent: '#fef3c7', style: 'horns', achievementId: 'leg_boss_50', unlockHint: 'Derrota 50 jefes de oleada.' },
  { id: 'leg_12', slot: 'legendary', name: 'Aura de Coloso', primary: '#fb923c', secondary: '#7c2d12', accent: '#fef08a', style: 'aura', achievementId: 'leg_boss_100', unlockHint: 'Derrota 100 jefes de oleada.' },
  { id: 'leg_13', slot: 'legendary', name: 'Capa Matatitanes', primary: '#b45309', secondary: '#1c1917', accent: '#facc15', style: 'cape', achievementId: 'leg_boss_250', unlockHint: 'Derrota 250 jefes de oleada.' },
  { id: 'leg_14', slot: 'legendary', name: 'Satélites Omega', primary: '#eab308', secondary: '#422006', accent: '#ffffff', style: 'orbs', achievementId: 'leg_boss_500', unlockHint: 'Derrota 500 jefes de oleada.' },
  { id: 'leg_15', slot: 'legendary', name: 'Alas de Leviatán', primary: '#facc15', secondary: '#451a03', accent: '#fef9c3', style: 'wings', achievementId: 'leg_boss_1000', unlockHint: 'Derrota 1,000 jefes de oleada.' },

  { id: 'leg_16', slot: 'legendary', name: 'Cuernos del Terror', primary: '#a855f7', secondary: '#3b0764', accent: '#f0abfc', style: 'horns', achievementId: 'leg_nm_boss_10', unlockHint: 'Derrota 10 jefes en Modo Pesadilla.' },
  { id: 'leg_17', slot: 'legendary', name: 'Halo Espectral', primary: '#c084fc', secondary: '#4c1d95', accent: '#f5d0fe', style: 'halo', achievementId: 'leg_nm_boss_25', unlockHint: 'Derrota 25 jefes en Modo Pesadilla.' },
  { id: 'leg_18', slot: 'legendary', name: 'Orbes del Vacío', primary: '#d946ef', secondary: '#2e1065', accent: '#fae8ff', style: 'orbs', achievementId: 'leg_nm_boss_50', unlockHint: 'Derrota 50 jefes en Modo Pesadilla.' },
  { id: 'leg_19', slot: 'legendary', name: 'Capa Sombra Viva', primary: '#7e22ce', secondary: '#09090b', accent: '#e879f9', style: 'cape', achievementId: 'leg_nm_boss_100', unlockHint: 'Derrota 100 jefes en Modo Pesadilla.' },
  { id: 'leg_20', slot: 'legendary', name: 'Corona del Vacío', primary: '#e879f9', secondary: '#09090b', accent: '#ffffff', style: 'crown', achievementId: 'leg_nm_boss_250', unlockHint: 'Derrota 250 jefes en Modo Pesadilla.' },

  { id: 'leg_21', slot: 'legendary', name: 'Aura de Resistencia', primary: '#22d3ee', secondary: '#083344', accent: '#cffafe', style: 'aura', achievementId: 'leg_wave_35', unlockHint: 'Alcanza la oleada 35 en una partida.' },
  { id: 'leg_22', slot: 'legendary', name: 'Halo de Escarcha', primary: '#67e8f9', secondary: '#0c4a6e', accent: '#ecfeff', style: 'halo', achievementId: 'leg_wave_50', unlockHint: 'Completa la oleada 50 y rota de mapa.' },
  { id: 'leg_23', slot: 'legendary', name: 'Orbes Cryo', primary: '#38bdf8', secondary: '#082f49', accent: '#e0f2fe', style: 'orbs', achievementId: 'leg_wave_75', unlockHint: 'Alcanza la oleada 75 en Supervivencia.' },
  { id: 'leg_24', slot: 'legendary', name: 'Alas de Tormenta', primary: '#0ea5e9', secondary: '#0f172a', accent: '#bae6fd', style: 'wings', achievementId: 'leg_wave_100', unlockHint: 'Alcanza la oleada 100 en Supervivencia.' },
  { id: 'leg_25', slot: 'legendary', name: 'Corona Eterna', primary: '#7dd3fc', secondary: '#0f172a', accent: '#fef08a', style: 'crown', achievementId: 'leg_wave_150', unlockHint: 'Alcanza la oleada 150 en Supervivencia.' },

  { id: 'leg_26', slot: 'legendary', name: 'Cuernos Voltio', primary: '#38bdf8', secondary: '#172554', accent: '#fde047', style: 'horns', achievementId: 'leg_nm_wave_15', unlockHint: 'Alcanza la oleada 15 en Modo Pesadilla.' },
  { id: 'leg_27', slot: 'legendary', name: 'Aura Relámpago', primary: '#60a5fa', secondary: '#0f172a', accent: '#fef9c3', style: 'aura', achievementId: 'leg_nm_wave_25', unlockHint: 'Alcanza la oleada 25 en Modo Pesadilla.' },
  { id: 'leg_28', slot: 'legendary', name: 'Manto Tempestad', primary: '#2563eb', secondary: '#020617', accent: '#67e8f9', style: 'cape', achievementId: 'leg_nm_wave_40', unlockHint: 'Alcanza la oleada 40 en Modo Pesadilla.' },
  { id: 'leg_29', slot: 'legendary', name: 'Alas de Trueno', primary: '#38bdf8', secondary: '#0c4a6e', accent: '#fde047', style: 'wings', achievementId: 'leg_nm_wave_50', unlockHint: 'Alcanza la oleada 50 en Modo Pesadilla.' },

  { id: 'leg_30', slot: 'legendary', name: 'Halo de Fuga', primary: '#4ade80', secondary: '#052e16', accent: '#dcfce7', style: 'halo', achievementId: 'leg_nm_ext_1', unlockHint: 'Completa 1 extracción en Modo Pesadilla.' },
  { id: 'leg_31', slot: 'legendary', name: 'Orbes Bio-X', primary: '#a3e635', secondary: '#1a2e05', accent: '#ecfccb', style: 'orbs', achievementId: 'leg_nm_ext_5', unlockHint: 'Completa 5 extracciones en Modo Pesadilla.' },
  { id: 'leg_32', slot: 'legendary', name: 'Alas Esmeralda', primary: '#10b981', secondary: '#022c22', accent: '#a7f3d0', style: 'wings', achievementId: 'leg_nm_ext_15', unlockHint: 'Completa 15 extracciones en Modo Pesadilla.' },

  { id: 'leg_33', slot: 'legendary', name: 'Aura de Arsenal', primary: '#fbbf24', secondary: '#451a03', accent: '#e0f2fe', style: 'aura', achievementId: 'leg_weapons_40', unlockHint: 'Desbloquea las 40 armas del juego.' },
  { id: 'leg_34', slot: 'legendary', name: 'Orbes Centinela', primary: '#22d3ee', secondary: '#1e293b', accent: '#f59e0b', style: 'orbs', achievementId: 'leg_def_kills_500', unlockHint: 'Consigue 500 bajas con defensas.' },
  { id: 'leg_35', slot: 'legendary', name: 'Corona Fortuna', primary: '#eab308', secondary: '#3b0764', accent: '#f0abfc', style: 'crown', achievementId: 'leg_box_100', unlockHint: 'Gira la Caja Misteriosa 100 veces.' },

  { id: 'leg_36', slot: 'legendary', name: 'Halo Intocable', primary: '#f8fafc', secondary: '#334155', accent: '#4ade80', style: 'halo', achievementId: 'leg_ext_clean_10', unlockHint: 'Completa 10 extracciones sin caer nunca.' },
  { id: 'leg_37', slot: 'legendary', name: 'Cuernos de Horda', primary: '#f97316', secondary: '#431407', accent: '#ef4444', style: 'horns', achievementId: 'leg_events_50', unlockHint: 'Supera 50 eventos de horda especial.' },
  { id: 'leg_38', slot: 'legendary', name: 'Capa Ángel de Guerra', primary: '#34d399', secondary: '#064e3b', accent: '#fef08a', style: 'cape', achievementId: 'leg_revives_50', unlockHint: 'Revive a aliados caídos 50 veces.' },
  { id: 'leg_39', slot: 'legendary', name: 'Aura de Fortuna', primary: '#facc15', secondary: '#713f12', accent: '#ffffff', style: 'aura', achievementId: 'leg_points_500k', unlockHint: 'Acumula 500,000 puntos totales.' },
  { id: 'leg_40', slot: 'legendary', name: 'Alas Leyenda Suprema', primary: '#f472b6', secondary: '#1e1b4b', accent: '#fde047', style: 'wings_crown', achievementId: 'leg_match_kills_500', unlockHint: 'Consigue 500 bajas en una sola partida.' },
];

export const COSMETICS_BY_SLOT: Record<CosmeticSlot, CosmeticItem[]> = {
  hat: HAT_ITEMS,
  vest: VEST_ITEMS,
  shirt: SHIRT_ITEMS,
  pants: PANTS_ITEMS,
  shoes: SHOES_ITEMS,
  hair: HAIR_ITEMS,
  glasses: GLASSES_ITEMS,
  gloves: GLOVES_ITEMS,
  legendary: LEGENDARY_ITEMS,
};

export const ALL_COSMETICS: CosmeticItem[] = COSMETIC_SLOTS.flatMap(
  (s) => COSMETICS_BY_SLOT[s]
);

export const COSMETICS_BY_ID: Record<string, CosmeticItem> = ALL_COSMETICS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, CosmeticItem>
);

export const DEFAULT_APPEARANCE: PlayerAppearance = {
  hat: 'hat_09',
  vest: 'vest_02',
  shirt: 'shirt_01',
  pants: 'pants_01',
  shoes: 'shoes_01',
  hair: 'hair_02',
  glasses: 'glasses_01',
  gloves: 'gloves_02',
  legendary: '',
  weaponSkin: 'default',
  pet: 'drone_gun',
};

export function getCosmeticById(id: string | undefined): CosmeticItem | undefined {
  if (!id) return undefined;
  return COSMETICS_BY_ID[id];
}

export function sanitizeAppearance(
  raw: Partial<PlayerAppearance> | undefined | null
): PlayerAppearance {
  const out: PlayerAppearance = { ...DEFAULT_APPEARANCE };
  if (!raw || typeof raw !== 'object') return out;
  for (const slot of COSMETIC_SLOTS) {
    const val = raw[slot];
    if (slot === 'legendary' && (val === '' || val == null)) {
      out.legendary = '';
      continue;
    }
    if (typeof val === 'string') {
      const item = COSMETICS_BY_ID[val];
      if (item && item.slot === slot) {
        out[slot] = item.id;
      }
    }
  }
  if (typeof raw.weaponSkin === 'string' && raw.weaponSkin in WEAPON_SKINS) {
    out.weaponSkin = raw.weaponSkin as WeaponSkinId;
  }
  if (typeof raw.pet === 'string' && raw.pet in PETS) {
    out.pet = raw.pet as PetId;
  }
  return out;
}
