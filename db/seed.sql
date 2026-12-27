-- Demo accounts and menus. Paste this into Supabase > SQL Editor AFTER schema.sql. Safe to run once.
-- Logins: admin@my.cspc.edu.ph / admin12345, rosa.stall@ and kape.stall@my.cspc.edu.ph / stall12345,
-- student@my.cspc.edu.ph / student12345. Change the admin password after the demo.
INSERT INTO users (name,email,password_hash,role) VALUES
 ('System Admin','admin@my.cspc.edu.ph','$2a$10$WQNKf/h8l2t9MH7JzJsZa.xRDy/fLG2OXgsaQjAEc6G4mqW4FnnZS','admin'),
 ('Aling Rosa Silog','rosa.stall@my.cspc.edu.ph','$2a$10$CPZih8Rns8XU1f631RQncuEcve9OZejtGWjjCX/3nF3HslzkuUtnG','stall'),
 ('Kape at Tinapay','kape.stall@my.cspc.edu.ph','$2a$10$CPZih8Rns8XU1f631RQncuEcve9OZejtGWjjCX/3nF3HslzkuUtnG','stall'),
 ('Demo Student','student@my.cspc.edu.ph','$2a$10$lX6iFxjRs1TllMqJ3fjrK.p.3jmMeB6AfNJ8LkehUfU6yM6zVdRPG','student')
ON CONFLICT (email) DO NOTHING;

INSERT INTO stalls (name,description,gcash_number,user_id) VALUES
 ('Aling Rosa Silog','Silog meals and rice bowls','09123456789',(SELECT id FROM users WHERE email='rosa.stall@my.cspc.edu.ph')),
 ('Kape at Tinapay','Coffee, snacks and pastries','09123456789',(SELECT id FROM users WHERE email='kape.stall@my.cspc.edu.ph'))
ON CONFLICT (name) DO NOTHING;

INSERT INTO menu_items (stall_id,name,price,category)
SELECT s.id,m.name,m.price,m.cat FROM stalls s JOIN (VALUES
 ('Aling Rosa Silog','Tapsilog',75,'Meals'),('Aling Rosa Silog','Longsilog',60,'Meals'),('Aling Rosa Silog','Tosilog',65,'Meals'),
 ('Kape at Tinapay','Iced Coffee',45,'Drinks'),('Kape at Tinapay','Ensaymada',30,'Snacks'),('Kape at Tinapay','Pandesal Pack',25,'Snacks')
) AS m(stall,name,price,cat) ON m.stall=s.name
WHERE NOT EXISTS (SELECT 1 FROM menu_items x WHERE x.stall_id=s.id);
