
import {
  pgTable,
  pgEnum,
  serial,
  varchar,
  text,
  integer,
  numeric,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";

// ==========================================
// CATEGORIES
// ==========================================

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ==========================================
// PRODUCTS
// ==========================================


export const products = pgTable("products", {
  id: serial("id").primaryKey(),

  categoryId: integer("category_id")
    .references(() => categories.id, { onDelete: "set null" }),

  name: varchar("name", { length: 200 }).notNull(),
  slug: varchar("slug", { length: 220 }).notNull().unique(),
  description: text("description"),

  price: numeric("price", {
    precision: 10,
    scale: 2,
  }).notNull(),

  compareAtPrice: numeric("compare_at_price", {
    precision: 10,
    scale: 2,
  }),

  isActive: boolean("is_active").default(true).notNull(),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),

  currency: varchar("currency", { length: 3 })
    .notNull()
    .default("USD"),

  // Stock des produits sans variantes
  stock: integer("stock").default(0).notNull(),
});


// ==========================================
// PRODUCT IMAGES
// ==========================================

export const productImages = pgTable("product_images", {
  id: serial("id").primaryKey(),

  productId: integer("product_id")
    .references(() => products.id, { onDelete: "cascade" })
    .notNull(),

  imageUrl: text("image_url").notNull(),
  fileId: varchar("file_id", { length: 255 }),
  altText: varchar("alt_text", { length: 200 }),
  isPrimary: boolean("is_primary").default(false).notNull(),
  position: integer("position").default(0).notNull(),
});

// ==========================================
// PRODUCT VARIANTS
// ==========================================

export const productVariants = pgTable("product_variants", {
  id: serial("id").primaryKey(),

  productId: integer("product_id")
    .references(() => products.id, { onDelete: "cascade" })
    .notNull(),

  size: varchar("size", { length: 30 }),
  color: varchar("color", { length: 50 }),
  sku: varchar("sku", { length: 100 }).unique(),

  stock: integer("stock").default(0).notNull(),

  createdAt: timestamp("created_at").defaultNow().notNull(),

  isActive: boolean("is_active").notNull().default(true),
});

// ==========================================
// USER ROLES
// ==========================================

export const userRoleEnum = pgEnum("user_role", [
  "OWNER",
  "ADMIN",
]);

// ==========================================
// USERS
// ==========================================

export const users = pgTable("users", {
  id: serial("id").primaryKey(),

  name: varchar("name", { length: 150 }).notNull(),

  email: varchar("email", { length: 255 })
    .notNull()
    .unique(),

  passwordHash: text("password_hash").notNull(),

  role: userRoleEnum("role").notNull(),

  isActive: boolean("is_active")
    .default(true)
    .notNull(),

  createdAt: timestamp("created_at")
    .defaultNow()
    .notNull(),

  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull(),
});

// ==========================================
// ORDER STATUS
// ==========================================

export const orderStatusEnum = pgEnum("order_status", [
  "PENDING",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
]);

// ==========================================
// ORDERS
// ==========================================

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),

  orderNumber: varchar("order_number", { length: 50 })
    .notNull()
    .unique(),

  customerName: varchar("customer_name", { length: 150 })
    .notNull(),

  customerPhone: varchar("customer_phone", { length: 30 })
    .notNull(),

  deliveryAddress: text("delivery_address")
    .notNull(),

  city: varchar("city", { length: 100 })
    .notNull(),

  total: numeric("total", {
    precision: 10,
    scale: 2,
  }).notNull(),

  currency: varchar("currency", { length: 3 })
    .notNull()
    .default("USD"),

  status: orderStatusEnum("status")
    .notNull()
    .default("PENDING"),
  
  stockDeducted: boolean("stock_deducted")
    .default(false)
    .notNull(),

  createdAt: timestamp("created_at")
    .defaultNow()
    .notNull(),

  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull(),
});

// ==========================================
// ORDER ITEMS
// ==========================================

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),

  orderId: integer("order_id")
    .references(() => orders.id, { onDelete: "cascade" })
    .notNull(),

  productId: integer("product_id")
    .references(() => products.id, { onDelete: "set null" }),

  variantId: integer("variant_id")
  .references(() => productVariants.id, { onDelete: "set null" }),

  variantSize: varchar("variant_size", { length: 30 }),

  variantColor: varchar("variant_color", { length: 50 }),

  productName: varchar("product_name", { length: 200 })
    .notNull(),

  unitPrice: numeric("unit_price", {
    precision: 10,
    scale: 2,
  }).notNull(),

  quantity: integer("quantity")
    .notNull(),

  subtotal: numeric("subtotal", {
    precision: 10,
    scale: 2,
  }).notNull(),
});

// ==========================================
// STORE SETTINGS
// ==========================================

export const storeSettings = pgTable("store_settings", {
  id: serial("id").primaryKey(),

  whatsappPhone: varchar("whatsapp_phone", { length: 20 }),

  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull(),
});

// ==========================================
// STOCK MOVEMENTS
// ==========================================

export const stockMovementTypeEnum = pgEnum("stock_movement_type", [
  "INITIAL",
  "SALE",
  "CANCELLATION",
  "ADJUSTMENT",
  "RESTOCK",
]);

export const stockMovements = pgTable("stock_movements", {
  id: serial("id").primaryKey(),

  productId: integer("product_id")
    .references(() => products.id, { onDelete: "set null" }),

  variantId: integer("variant_id")
    .references(() => productVariants.id, { onDelete: "set null" }),

  orderId: integer("order_id")
    .references(() => orders.id, { onDelete: "set null" }),

  userId: integer("user_id")
    .references(() => users.id, { onDelete: "set null" }),

  productName: varchar("product_name", { length: 200 }).notNull(),

  variantSize: varchar("variant_size", { length: 30 }),
  variantColor: varchar("variant_color", { length: 50 }),

  type: stockMovementTypeEnum("type").notNull(),

  quantityChange: integer("quantity_change").notNull(),

  stockBefore: integer("stock_before").notNull(),
  stockAfter: integer("stock_after").notNull(),

  note: text("note"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
});