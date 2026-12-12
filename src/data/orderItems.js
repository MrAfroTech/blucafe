import { menuSections } from './menu.js';

const sizeSlug = (size) => size.replace(/\s+/g, '').toLowerCase();

/**
 * The orderable rows for online ordering, built from src/data/menu.js: one row
 * per size ("Wings 6 pc"); add-ons become their own rows, named so staff and
 * customers can tell what they attach to ("Add Salmon (Salads add-on)").
 * Used by scripts/menu-seed.mjs (public.menu_items) and the ordering demo.
 */
export function orderRows() {
  const rows = [];
  for (const section of menuSections) {
    for (const item of section.items) {
      const sized = section.sizes?.length > 1;
      item.prices.forEach((cents, i) => {
        const size = sized ? section.sizes[i] : null;
        let name = size ? `${item.name} ${size}` : item.name;
        if (item.addOn) name = `${name} (${section.title} add-on)`;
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
