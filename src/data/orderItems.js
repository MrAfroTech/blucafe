import { menuSections } from './menu.js';

const sizeSlug = (size) => size.replace(/\s+/g, '').toLowerCase();

/**
 * The orderable rows for online ordering, built from src/data/menu.js with the
 * names, descriptions and prices as printed on the client's menu. Add-ons are
 * their own rows, named as printed ("Add Salmon").
 * Used by scripts/menu-seed.mjs (public.menu_items) and the ordering demo.
 */
export function orderRows() {
  const rows = [];
  for (const section of menuSections) {
    for (const item of section.items) {
      const sized = section.sizes?.length > 1;
      item.prices.forEach((cents, i) => {
        const size = sized ? section.sizes[i] : null;
        const name = size ? `${item.name} ${size}` : item.name;
        const notes = [item.availability, section.availability, item.description || (sized ? section.subtitle : null)].filter(Boolean);
        rows.push({
          slug: size ? `${item.slug}-${sizeSlug(size)}` : item.slug,
          name,
          description: notes.join(' — '),
          cents,
          category: section.title,
          order: (rows.length + 1) * 10,
        });
      });
    }
  }
  return rows;
}
