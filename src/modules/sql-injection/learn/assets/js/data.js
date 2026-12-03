// The practice database used across the course. Harmless shop data only.
export const shopDb = {
  tables: {
    products: {
      columns: [
        { name: 'id', type: 'number' },
        { name: 'name', type: 'text' },
        { name: 'category', type: 'text' },
        { name: 'price', type: 'number' },
        { name: 'released', type: 'date' },
      ],
      rows: [
        { id: 1, name: 'Rubber Duck', category: 'Gifts', price: 4.99, released: '2023-02-14' },
        { id: 2, name: 'Desk Plant', category: 'Home', price: 12.5, released: '2022-11-03' },
        { id: 3, name: 'Puzzle Box', category: 'Gifts', price: 18, released: '2024-05-20' },
        { id: 4, name: 'Coffee Mug', category: 'Kitchen', price: 7.25, released: '2021-08-09' },
        { id: 5, name: 'Star Projector', category: 'Home', price: 29.99, released: '2024-01-30' },
        { id: 6, name: 'Board Game', category: 'Gifts', price: 24, released: '2023-10-01' },
        { id: 7, name: 'Tea Infuser', category: 'Kitchen', price: 5.75, released: '2022-03-18' },
        { id: 8, name: 'Mystery Gadget', category: 'Gifts', price: 39.99, released: null },
      ],
    },
    orders: {
      columns: [
        { name: 'id', type: 'number' },
        { name: 'product_id', type: 'number' },
        { name: 'customer', type: 'text' },
        { name: 'quantity', type: 'number' },
        { name: 'order_date', type: 'date' },
      ],
      rows: [
        { id: 101, product_id: 1, customer: 'Asha', quantity: 2, order_date: '2024-06-01' },
        { id: 102, product_id: 5, customer: 'Ben', quantity: 1, order_date: '2024-06-02' },
        { id: 103, product_id: 3, customer: 'Chen', quantity: 1, order_date: '2024-06-02' },
        { id: 104, product_id: 1, customer: 'Dana', quantity: 3, order_date: '2024-06-05' },
        { id: 105, product_id: 7, customer: 'Ben', quantity: 4, order_date: '2024-06-07' },
        { id: 106, product_id: 6, customer: 'Asha', quantity: 1, order_date: '2024-06-09' },
      ],
    },
  },
};

// Module 2 onwards: the shop has grown. Products gained a `listed` column
// (1 = shown in the shop, 0 = kept off the shop pages) and there's a users table.
export const shopDb2 = {
  tables: {
    products: {
      columns: [
        { name: 'id', type: 'number' },
        { name: 'name', type: 'text' },
        { name: 'category', type: 'text' },
        { name: 'price', type: 'number' },
        { name: 'released', type: 'date' },
        { name: 'listed', type: 'number' },
      ],
      rows: [
        { id: 1, name: 'Rubber Duck', category: 'Gifts', price: 4.99, released: '2023-02-14', listed: 1 },
        { id: 2, name: 'Desk Plant', category: 'Home', price: 12.5, released: '2022-11-03', listed: 1 },
        { id: 3, name: 'Puzzle Box', category: 'Gifts', price: 18, released: '2024-05-20', listed: 1 },
        { id: 4, name: 'Coffee Mug', category: 'Kitchen', price: 7.25, released: '2021-08-09', listed: 1 },
        { id: 5, name: 'Star Projector', category: 'Home', price: 29.99, released: '2024-01-30', listed: 1 },
        { id: 6, name: 'Board Game', category: 'Gifts', price: 24, released: '2023-10-01', listed: 1 },
        { id: 7, name: 'Tea Infuser', category: 'Kitchen', price: 5.75, released: '2022-03-18', listed: 1 },
        { id: 8, name: 'Mystery Gadget', category: 'Gifts', price: 39.99, released: null, listed: 0 },
        { id: 9, name: 'Old Teapot', category: 'Kitchen', price: 3.5, released: '2019-04-02', listed: 0 },
      ],
    },
    users: {
      columns: [
        { name: 'id', type: 'number' },
        { name: 'username', type: 'text' },
        { name: 'password', type: 'text' },
        { name: 'role', type: 'text' },
      ],
      rows: [
        { id: 1, username: 'admin', password: 'blueKettle42', role: 'administrator' },
        { id: 2, username: 'asha', password: 'sunflower7', role: 'customer' },
        { id: 3, username: 'ben', password: 'pancakes', role: 'customer' },
      ],
    },
    orders: shopDb.tables.orders,
  },
};

// Module 4 onwards: an archive of products the shop no longer sells.
// The old Rubber Duck batch is an exact name + price copy of a current product.
export const shopDb4 = {
  tables: {
    ...shopDb2.tables,
    archive: {
      columns: [
        { name: 'id', type: 'number' },
        { name: 'name', type: 'text' },
        { name: 'price', type: 'number' },
        { name: 'retired', type: 'number' },
      ],
      rows: [
        { id: 1, name: 'Pet Rock', price: 9.99, retired: 2021 },
        { id: 2, name: 'Fidget Cube', price: 3, retired: 2022 },
        { id: 3, name: 'Rubber Duck', price: 4.99, retired: 2020 },
        { id: 4, name: 'Lava Lamp', price: 19.5, retired: 2023 },
      ],
    },
  },
};

export function tableRows(db, name) {
  const t = db.tables[name];
  return t.rows.map((r) => t.columns.map((c) => r[c.name]));
}
