CREATE TABLE `brands` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`image_path` text,
	`description` text,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `brands_name_uq` ON `brands` (`name`);--> statement-breakpoint
CREATE INDEX `brands_active_name_idx` ON `brands` (`is_active`,`name`);--> statement-breakpoint
CREATE TABLE `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`icon_path` text,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `categories_name_uq` ON `categories` (`name`);--> statement-breakpoint
CREATE INDEX `categories_active_name_idx` ON `categories` (`is_active`,`name`);--> statement-breakpoint
CREATE TABLE `products` (
	`id` text PRIMARY KEY NOT NULL,
	`sku` text,
	`barcode` text,
	`name` text NOT NULL,
	`hindi_name` text,
	`description` text,
	`brand_id` text NOT NULL,
	`category_id` text NOT NULL,
	`sub_category_id` text,
	`image1_path` text,
	`image2_path` text,
	`unit` text NOT NULL,
	`unit_price_paise` integer,
	`pack_type` text,
	`bulk_pack_type` text,
	`bulk_pack_size` integer DEFAULT 1 NOT NULL,
	`retail_price_paise` integer NOT NULL,
	`wholesale_price_paise` integer NOT NULL,
	`delivery_wholesale_price_paise` integer NOT NULL,
	`mrp_paise` integer NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`brand_id`) REFERENCES `brands`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`category_id`,`sub_category_id`) REFERENCES `sub_categories`(`category_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "products_prices_check" CHECK(
      "products"."unit_price_paise" IS NULL OR "products"."unit_price_paise" >= 0
    ),
	CONSTRAINT "products_positive_prices_check" CHECK(
      "products"."retail_price_paise" >= 0 AND
      "products"."wholesale_price_paise" >= 0 AND
      "products"."delivery_wholesale_price_paise" >= 0 AND
      "products"."mrp_paise" >= 0 AND
      "products"."bulk_pack_size" >= 1
    )
);
--> statement-breakpoint
CREATE UNIQUE INDEX `products_sku_uq` ON `products` (`sku`);--> statement-breakpoint
CREATE UNIQUE INDEX `products_barcode_uq` ON `products` (`barcode`);--> statement-breakpoint
CREATE INDEX `products_category_active_name_idx` ON `products` (`category_id`,`is_active`,`name`);--> statement-breakpoint
CREATE INDEX `products_sub_category_idx` ON `products` (`sub_category_id`);--> statement-breakpoint
CREATE INDEX `products_brand_active_idx` ON `products` (`brand_id`,`is_active`);--> statement-breakpoint
CREATE TABLE `sub_categories` (
	`id` text PRIMARY KEY NOT NULL,
	`category_id` text NOT NULL,
	`name` text NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `sub_categories_category_active_idx` ON `sub_categories` (`category_id`,`is_active`);--> statement-breakpoint
CREATE UNIQUE INDEX `sub_categories_category_name_uq` ON `sub_categories` (`category_id`,`name`);--> statement-breakpoint
CREATE UNIQUE INDEX `sub_categories_category_id_uq` ON `sub_categories` (`category_id`,`id`);
--> statement-breakpoint
INSERT INTO categories (id, name, icon_path, is_active, created_at, updated_at) VALUES
('cat-toffees', 'Toffees', NULL, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('cat-candies', 'Candies', NULL, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('cat-chocolates', 'Chocolates', NULL, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('cat-packaged-sweets', 'Packaged Sweets', NULL, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('cat-biscuits', 'Biscuits', NULL, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('cat-cookies', 'Cookies', NULL, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('cat-dairy', 'Dairy', NULL, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('cat-bakery', 'Bakery', NULL, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000);
--> statement-breakpoint
INSERT INTO brands (id, name, image_path, description, is_active, created_at, updated_at) VALUES
('brand-cadbury', 'Cadbury', NULL, NULL, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('brand-parle', 'Parle', NULL, NULL, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('brand-klm', 'KLM', NULL, NULL, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('brand-dukes', 'Dukes', NULL, NULL, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('brand-haldiram-s', 'Haldiram''s', NULL, NULL, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('brand-britannia', 'Britannia', NULL, NULL, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('brand-sunfeast', 'Sunfeast', NULL, NULL, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('brand-amul', 'Amul', NULL, NULL, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000);
--> statement-breakpoint
INSERT INTO products (
  id, sku, barcode, name, hindi_name, description, brand_id, category_id,
  sub_category_id, image1_path, image2_path, unit, unit_price_paise, pack_type,
  bulk_pack_type, bulk_pack_size, retail_price_paise, wholesale_price_paise,
  delivery_wholesale_price_paise, mrp_paise, is_active, created_at, updated_at
) VALUES
('1', NULL, NULL, 'Chocolate Eclairs', 'चॉकलेट एक्लेयर्स', NULL, 'brand-cadbury', 'cat-toffees', NULL, 'https://tse4.mm.bing.net/th/id/OIP.NOxRsjtQRkz5a7wZnWUYzwHaMy?r=0&pid=Api&h=220&P=0', NULL, '80 pieces', 100, 'jar', 'carton', 32, 6000, 5000, 5500, 8000, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('2', NULL, NULL, 'Kismi Assorted Toffees', 'किस्मी टॉफी', NULL, 'brand-parle', 'cat-toffees', NULL, 'https://www.quickpantry.in/cdn/shop/files/ParleKismiAssortedToffeesQuickPantry.jpg?v=1744559807&width=1214', NULL, '100 pieces', 50, 'polybag', 'carton', 20, 4000, 3400, 3700, 5000, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('3', NULL, NULL, 'Milk Toffee', 'मिल्क टॉफी', NULL, 'brand-klm', 'cat-toffees', NULL, 'https://www.quickpantry.in/cdn/shop/files/ParleKismiAssortedToffeesQuickPantry.jpg?v=1744559807&width=1214', NULL, '100 pieces', 50, 'jar', 'carton', 6, 4000, 3400, 3700, 5000, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('4', NULL, NULL, 'Mango Candy', 'मैंगो कैंडी', NULL, 'brand-parle', 'cat-candies', NULL, 'https://5.imimg.com/data5/SELLER/Default/2022/9/DN/PU/HC/74094663/mango-candy-1000x1000.jpg', NULL, '100 pieces', 50, 'polybag', 'carton', 24, 4000, 3400, 3700, 5000, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('5', NULL, NULL, 'Orange Candy', 'ऑरेंज कैंडी', NULL, 'brand-klm', 'cat-candies', NULL, 'https://miro.medium.com/v2/resize%3Afit%3A1400/1%2AbfihdkSrTOk3myjjeBl1fQ.jpeg', NULL, '100 pieces', 50, 'jar', 'carton', 6, 3500, 3000, 3300, 5000, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('6', NULL, NULL, 'Mango Bite Candy', 'मैंगो बाइट', NULL, 'brand-parle', 'cat-candies', NULL, 'https://miro.medium.com/v2/resize%3Afit%3A1400/1%2AbfihdkSrTOk3myjjeBl1fQ.jpeg', NULL, '100 pieces', 50, 'polybag', 'carton', 24, 4000, 3400, 3700, 5000, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('7', NULL, NULL, 'Dairy Milk Chocolate', 'डेयरी मिल्क चॉकलेट', NULL, 'brand-cadbury', 'cat-chocolates', NULL, 'https://m.media-amazon.com/images/I/61Iy5XrzC-L.jpg', NULL, '24 pieces', 1000, 'box', 'carton', 12, 20000, 18000, 19000, 24000, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('8', NULL, NULL, 'Chocolate Wafer', 'चॉकलेट वेफर', NULL, 'brand-dukes', 'cat-chocolates', NULL, 'https://s3-us-west-2.amazonaws.com/issuewireassets/primg/8951/ravi-foods-dukes-india.jpg', NULL, '20 pieces', 500, 'box', 'carton', 12, 8000, 7000, 7500, 10000, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('9', NULL, NULL, 'Soan Papdi', 'सोन पापड़ी', NULL, 'brand-haldiram-s', 'cat-packaged-sweets', NULL, 'https://www.hariramfoods.com/img/outlet/rohini-sector-6/pic-1.webp', NULL, '250 g', 40, 'box', 'carton', 24, 10000, 8500, 9000, 12000, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('10', NULL, NULL, 'Gulab Jamun', 'गुलाब जामुन', NULL, 'brand-haldiram-s', 'cat-packaged-sweets', NULL, 'https://www.hariramfoods.com/img/outlet/rohini-sector-6/pic-1.webp', NULL, '1 kg', 16, 'tin', 'carton', 12, 16000, 14000, 15000, 19000, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('11', NULL, NULL, 'Peanut Chikki', 'मूंगफली चिक्की', NULL, 'brand-klm', 'cat-packaged-sweets', NULL, 'https://tiimg.tistatic.com/fp/1/006/005/peanut-chikki-764.jpg', NULL, '200 g', 20, 'polybag', 'carton', 24, 4000, 3200, 3500, 5000, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('12', NULL, NULL, 'Parle-G Gold Biscuits', 'पारले जी गोल्ड', NULL, 'brand-parle', 'cat-biscuits', NULL, 'https://d313jvllml69zz.cloudfront.net/storage/category/Cookies-Biscuit.png?q=72&w=340', NULL, '100 g', 12, 'wrapper', 'carton', 48, 1200, 1000, 1100, 1500, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('13', NULL, NULL, 'Marie Gold Biscuits', 'मेरी गोल्ड', NULL, 'brand-britannia', 'cat-biscuits', NULL, 'https://d313jvllml69zz.cloudfront.net/storage/category/Cookies-Biscuit.png?q=72&w=340', NULL, '120 g', 17, 'wrapper', 'carton', 24, 2000, 1700, 1800, 2500, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('14', NULL, NULL, 'Good Day Butter Cookies', 'गुड डे बटर कुकीज़', NULL, 'brand-britannia', 'cat-cookies', NULL, 'https://d313jvllml69zz.cloudfront.net/storage/category/Cookies-Biscuit.png?q=72&w=340', NULL, '150 g', 17, 'wrapper', 'carton', 24, 2500, 2200, 2300, 3000, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('15', NULL, NULL, 'Dark Fantasy Choco Fills', 'डार्क फैंटेसी', NULL, 'brand-sunfeast', 'cat-cookies', NULL, 'https://d313jvllml69zz.cloudfront.net/storage/category/Cookies-Biscuit.png?q=72&w=340', NULL, '75 g', 47, 'wrapper', 'carton', 24, 3500, 3000, 3200, 4000, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('16', NULL, NULL, 'Amul Butter', 'अमूल बटर', NULL, 'brand-amul', 'cat-dairy', NULL, 'https://dairynews.today/upload/iblock/6dd/a0qc49uqyopatta1df9wsk1jfccpju3t/Whole_range_9038e8fdd1f132330cf1e4a84aaae173_scaled_1.jpg', NULL, '100 g', 62, 'wrapper', 'carton', 50, 6200, 5600, 5900, 6500, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('17', NULL, NULL, 'Amul Cheese Slices', 'अमूल चीज़ स्लाइस', NULL, 'brand-amul', 'cat-dairy', NULL, 'https://dairynews.today/upload/iblock/6dd/a0qc49uqyopatta1df9wsk1jfccpju3t/Whole_range_9038e8fdd1f132330cf1e4a84aaae173_scaled_1.jpg', NULL, '200 g', 63, 'wrapper', 'carton', 24, 12500, 11200, 11800, 13500, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('18', NULL, NULL, 'Fresh Milk', 'ताज़ा दूध', NULL, 'brand-amul', 'cat-dairy', NULL, 'https://dairynews.today/upload/iblock/6dd/a0qc49uqyopatta1df9wsk1jfccpju3t/Whole_range_9038e8fdd1f132330cf1e4a84aaae173_scaled_1.jpg', NULL, '500 ml', 6, 'pouch', 'crate', 20, 2900, 2700, 2800, 3000, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('19', NULL, NULL, 'Milk Rusk', 'मिल्क रस्क', NULL, 'brand-klm', 'cat-bakery', NULL, 'https://d313jvllml69zz.cloudfront.net/storage/category/Cookies-Biscuit.png?q=72&w=340', NULL, '200 g', 20, 'polybag', 'carton', 20, 4000, 3400, 3700, 5000, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000),
('20', NULL, NULL, 'Fruit Cake', 'फ्रूट केक', NULL, 'brand-klm', 'cat-bakery', NULL, 'https://d313jvllml69zz.cloudfront.net/storage/category/Cookies-Biscuit.png?q=72&w=340', NULL, '250 g', 32, 'container', 'carton', 12, 8000, 7000, 7500, 10000, 1, CAST(strftime('%s','now') AS INTEGER) * 1000, CAST(strftime('%s','now') AS INTEGER) * 1000);