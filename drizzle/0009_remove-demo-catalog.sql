DELETE FROM products
WHERE id IN (
	'1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
	'11', '12', '13', '14', '15', '16', '17', '18', '19', '20'
);
--> statement-breakpoint
DELETE FROM brands
WHERE id IN (
	'brand-cadbury', 'brand-parle', 'brand-klm', 'brand-dukes',
	'brand-haldiram-s', 'brand-britannia', 'brand-sunfeast', 'brand-amul'
)
AND NOT EXISTS (
	SELECT 1 FROM products WHERE products.brand_id = brands.id
);
--> statement-breakpoint
DELETE FROM categories
WHERE id IN (
	'cat-toffees', 'cat-candies', 'cat-chocolates', 'cat-packaged-sweets',
	'cat-biscuits', 'cat-cookies', 'cat-dairy', 'cat-bakery'
)
AND NOT EXISTS (
	SELECT 1 FROM products WHERE products.category_id = categories.id
);