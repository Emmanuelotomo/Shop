CREATE TYPE public.app_role AS ENUM ('admin', 'customer');
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  phone text,
  address text,
  city text,
  newsletter boolean NOT NULL DEFAULT true,
  sms_offers boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own profile read" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Own profile insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "Own profile update" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'))
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'customer') ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.products (
  slug text PRIMARY KEY,
  name text NOT NULL,
  brand text NOT NULL,
  ref text NOT NULL UNIQUE,
  price integer NOT NULL CHECK (price >= 0),
  old_price integer,
  gender text NOT NULL,
  style text NOT NULL,
  material text NOT NULL,
  colors jsonb NOT NULL DEFAULT '[]'::jsonb,
  popularity integer NOT NULL DEFAULT 0,
  tags text[] NOT NULL DEFAULT '{}',
  description text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  created_at date NOT NULL DEFAULT current_date
);
GRANT SELECT ON public.products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read active products" ON public.products FOR SELECT TO anon, authenticated USING (active OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage products" ON public.products FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.product_stock (
  product_slug text NOT NULL REFERENCES public.products(slug) ON DELETE CASCADE,
  size integer NOT NULL,
  qty integer NOT NULL DEFAULT 0 CHECK (qty >= 0),
  PRIMARY KEY (product_slug, size)
);
GRANT SELECT ON public.product_stock TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.product_stock TO authenticated;
GRANT ALL ON public.product_stock TO service_role;
ALTER TABLE public.product_stock ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read stock" ON public.product_stock FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins manage stock" ON public.product_stock FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.orders (
  id text PRIMARY KEY,
  user_id uuid NOT NULL,
  email text NOT NULL,
  full_name text NOT NULL,
  address text NOT NULL,
  city text NOT NULL,
  phone text NOT NULL,
  shipping_method text NOT NULL,
  payment_method text NOT NULL,
  promo_code text,
  subtotal integer NOT NULL,
  discount integer NOT NULL DEFAULT 0,
  shipping integer NOT NULL DEFAULT 0,
  total integer NOT NULL,
  status text NOT NULL DEFAULT 'En attente' CHECK (status IN ('En attente','En préparation','Expédiée','Livrée','Annulée')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX orders_user_idx ON public.orders(user_id, created_at DESC);
GRANT SELECT, UPDATE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own orders read" ON public.orders FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update orders" ON public.orders FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id text NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_slug text NOT NULL REFERENCES public.products(slug),
  color text NOT NULL,
  size integer NOT NULL,
  qty integer NOT NULL CHECK (qty > 0),
  unit_price integer NOT NULL
);
CREATE INDEX order_items_order_idx ON public.order_items(order_id);
GRANT SELECT ON public.order_items TO authenticated;
GRANT ALL ON public.order_items TO service_role;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Order items read" ON public.order_items FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.has_role(auth.uid(), 'admin')))
);

CREATE TABLE public.wishlist (
  user_id uuid NOT NULL,
  product_slug text NOT NULL REFERENCES public.products(slug) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, product_slug)
);
GRANT SELECT, INSERT, DELETE ON public.wishlist TO authenticated;
GRANT ALL ON public.wishlist TO service_role;
ALTER TABLE public.wishlist ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own wishlist read" ON public.wishlist FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Own wishlist insert" ON public.wishlist FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own wishlist delete" ON public.wishlist FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.place_order(p_items jsonb, p_promo text, p_shipping text, p_payment text, p_contact jsonb)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_id text;
  v_item jsonb;
  v_price integer;
  v_stock integer;
  v_subtotal integer := 0;
  v_rate numeric := 0;
  v_discount integer;
  v_ship integer;
  v_promo text := upper(nullif(trim(coalesce(p_promo, '')), ''));
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN RAISE EXCEPTION 'Panier vide'; END IF;
  IF coalesce(p_contact->>'email','') = '' OR coalesce(p_contact->>'name','') = '' OR coalesce(p_contact->>'address','') = ''
     OR coalesce(p_contact->>'city','') = '' OR coalesce(p_contact->>'phone','') = '' THEN
    RAISE EXCEPTION 'Coordonnées incomplètes';
  END IF;

  v_ship := CASE p_shipping WHEN 'standard' THEN 2500 WHEN 'express' THEN 5000 WHEN 'relais' THEN 1000 ELSE NULL END;
  IF v_ship IS NULL THEN RAISE EXCEPTION 'Mode de livraison invalide'; END IF;
  IF p_payment NOT IN ('card','momo','paypal') THEN RAISE EXCEPTION 'Moyen de paiement invalide'; END IF;
  v_rate := CASE v_promo WHEN 'BIENVENUE10' THEN 0.10 WHEN 'FOULEE20' THEN 0.20 ELSE 0 END;
  IF v_rate = 0 THEN v_promo := NULL; END IF;

  v_id := 'FL-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    IF (v_item->>'qty')::int <= 0 THEN RAISE EXCEPTION 'Quantité invalide'; END IF;
    SELECT price INTO v_price FROM products WHERE slug = v_item->>'slug' AND active;
    IF v_price IS NULL THEN RAISE EXCEPTION 'Produit indisponible'; END IF;
    SELECT qty INTO v_stock FROM product_stock WHERE product_slug = v_item->>'slug' AND size = (v_item->>'size')::int FOR UPDATE;
    IF v_stock IS NULL OR v_stock < (v_item->>'qty')::int THEN
      RAISE EXCEPTION 'Stock insuffisant pour % (pointure %)', v_item->>'slug', v_item->>'size';
    END IF;
    UPDATE product_stock SET qty = qty - (v_item->>'qty')::int WHERE product_slug = v_item->>'slug' AND size = (v_item->>'size')::int;
    v_subtotal := v_subtotal + v_price * (v_item->>'qty')::int;
  END LOOP;

  v_discount := round(v_subtotal * v_rate);
  IF v_subtotal - v_discount >= 50000 THEN v_ship := 0; END IF;

  INSERT INTO orders (id, user_id, email, full_name, address, city, phone, shipping_method, payment_method, promo_code, subtotal, discount, shipping, total)
  VALUES (v_id, v_uid, p_contact->>'email', p_contact->>'name', p_contact->>'address', p_contact->>'city', p_contact->>'phone',
          p_shipping, p_payment, v_promo, v_subtotal, v_discount, v_ship, v_subtotal - v_discount + v_ship);

  INSERT INTO order_items (order_id, product_slug, color, size, qty, unit_price)
  SELECT v_id, i->>'slug', i->>'color', (i->>'size')::int, (i->>'qty')::int, p.price
  FROM jsonb_array_elements(p_items) i JOIN products p ON p.slug = i->>'slug';

  RETURN v_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.place_order(jsonb, text, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.place_order(jsonb, text, text, text, jsonb) TO authenticated;

INSERT INTO public.products (slug,name,brand,ref,price,old_price,gender,style,material,colors,popularity,tags,description,created_at) VALUES ('atlas-cuir-blanc','Atlas Cuir','Foulée','FL-1001',45000,NULL,'Unisex','Baskets','Cuir','[{"name":"Blanc","swatch":"oklch(0.97 0 0)","image":"sneaker"},{"name":"Terracotta","swatch":"oklch(0.58 0.15 40)","image":"hero"}]'::jsonb,98,ARRAY['best','new']::text[],'La basket minimaliste en cuir pleine fleur, semelle cousue et doublure respirante.','2026-10-20');
INSERT INTO public.product_stock (product_slug,size,qty) VALUES ('atlas-cuir-blanc',36,4),('atlas-cuir-blanc',37,0),('atlas-cuir-blanc',38,6),('atlas-cuir-blanc',39,2),('atlas-cuir-blanc',40,8),('atlas-cuir-blanc',41,1),('atlas-cuir-blanc',42,5),('atlas-cuir-blanc',43,4),('atlas-cuir-blanc',44,0),('atlas-cuir-blanc',45,6);
INSERT INTO public.products (slug,name,brand,ref,price,old_price,gender,style,material,colors,popularity,tags,description,created_at) VALUES ('sahel-terracotta','Sahel Duo','Foulée','FL-1002',52000,65000,'Homme','Sport','Cuir','[{"name":"Terracotta","swatch":"oklch(0.58 0.15 40)","image":"hero"},{"name":"Blanc","swatch":"oklch(0.97 0 0)","image":"sneaker"}]'::jsonb,90,ARRAY['best','love']::text[],'Bicolore cuir et daim, inspirée des terrains des années 80.','2026-09-12');
INSERT INTO public.product_stock (product_slug,size,qty) VALUES ('sahel-terracotta',36,3),('sahel-terracotta',37,5),('sahel-terracotta',38,0),('sahel-terracotta',39,7),('sahel-terracotta',40,2),('sahel-terracotta',41,4),('sahel-terracotta',42,3),('sahel-terracotta',43,5),('sahel-terracotta',44,0),('sahel-terracotta',45,7);
INSERT INTO public.products (slug,name,brand,ref,price,old_price,gender,style,material,colors,popularity,tags,description,created_at) VALUES ('chelsea-noisette','Chelsea Noisette','Maison Kora','MK-2040',78000,NULL,'Homme','Bottes','Cuir','[{"name":"Noisette","swatch":"oklch(0.45 0.09 50)","image":"boot"}]'::jsonb,85,ARRAY['love']::text[],'Bottine Chelsea en cuir patiné, élastiques latéraux, semelle Goodyear.','2026-08-01');
INSERT INTO public.product_stock (product_slug,size,qty) VALUES ('chelsea-noisette',36,2),('chelsea-noisette',37,3),('chelsea-noisette',38,0),('chelsea-noisette',39,1),('chelsea-noisette',40,4),('chelsea-noisette',41,2),('chelsea-noisette',42,3),('chelsea-noisette',43,0),('chelsea-noisette',44,1),('chelsea-noisette',45,4);
INSERT INTO public.products (slug,name,brand,ref,price,old_price,gender,style,material,colors,popularity,tags,description,created_at) VALUES ('escarpin-nuit','Escarpin Nuit','Maison Kora','MK-3011',69000,85000,'Femme','Escarpins','Cuir','[{"name":"Noir","swatch":"oklch(0.18 0 0)","image":"heel"}]'::jsonb,80,ARRAY['new','best']::text[],'Escarpin pointu talon 9 cm, cuir nappa et semelle intérieure rembourrée.','2026-10-28');
INSERT INTO public.product_stock (product_slug,size,qty) VALUES ('escarpin-nuit',36,5),('escarpin-nuit',37,2),('escarpin-nuit',38,4),('escarpin-nuit',39,0),('escarpin-nuit',40,3),('escarpin-nuit',41,5),('escarpin-nuit',42,2),('escarpin-nuit',43,4),('escarpin-nuit',44,0),('escarpin-nuit',45,3);
INSERT INTO public.products (slug,name,brand,ref,price,old_price,gender,style,material,colors,popularity,tags,description,created_at) VALUES ('atlas-femme','Atlas Femme','Foulée','FL-1010',42000,NULL,'Femme','Baskets','Toile','[{"name":"Blanc","swatch":"oklch(0.97 0 0)","image":"sneaker"}]'::jsonb,72,ARRAY['new']::text[],'Version toile, légère et lavable, pour la ville au quotidien.','2026-10-30');
INSERT INTO public.product_stock (product_slug,size,qty) VALUES ('atlas-femme',36,6),('atlas-femme',37,4),('atlas-femme',38,3),('atlas-femme',39,2),('atlas-femme',40,6),('atlas-femme',41,4),('atlas-femme',42,3),('atlas-femme',43,2),('atlas-femme',44,6),('atlas-femme',45,4);
INSERT INTO public.products (slug,name,brand,ref,price,old_price,gender,style,material,colors,popularity,tags,description,created_at) VALUES ('boot-desert','Desert Boot','Djeli','DJ-5005',59000,NULL,'Femme','Bottes','Cuir','[{"name":"Noisette","swatch":"oklch(0.45 0.09 50)","image":"boot"}]'::jsonb,65,ARRAY['love']::text[],'Bottine souple en cuir gras, idéale pour toutes les saisons.','2026-07-15');
INSERT INTO public.product_stock (product_slug,size,qty) VALUES ('boot-desert',36,1),('boot-desert',37,0),('boot-desert',38,2),('boot-desert',39,3),('boot-desert',40,1),('boot-desert',41,0),('boot-desert',42,2),('boot-desert',43,3),('boot-desert',44,1),('boot-desert',45,0);
INSERT INTO public.products (slug,name,brand,ref,price,old_price,gender,style,material,colors,popularity,tags,description,created_at) VALUES ('mini-atlas','Mini Atlas','Foulée','FL-K100',25000,30000,'Enfant','Baskets','Synthétique','[{"name":"Blanc","swatch":"oklch(0.97 0 0)","image":"sneaker"},{"name":"Terracotta","swatch":"oklch(0.58 0.15 40)","image":"hero"}]'::jsonb,70,ARRAY['best']::text[],'La basket des petits, fermeture scratch et semelle antidérapante.','2026-09-30');
INSERT INTO public.product_stock (product_slug,size,qty) VALUES ('mini-atlas',28,0),('mini-atlas',29,3),('mini-atlas',30,6),('mini-atlas',31,2),('mini-atlas',32,5),('mini-atlas',33,1),('mini-atlas',34,4),('mini-atlas',35,0);
INSERT INTO public.products (slug,name,brand,ref,price,old_price,gender,style,material,colors,popularity,tags,description,created_at) VALUES ('derby-ville','Derby Ville','Djeli','DJ-5100',72000,NULL,'Homme','Ville','Cuir','[{"name":"Noisette","swatch":"oklch(0.45 0.09 50)","image":"boot"},{"name":"Noir","swatch":"oklch(0.18 0 0)","image":"heel"}]'::jsonb,60,ARRAY[]::text[],'Derby classique cousu main pour les grandes occasions.','2026-06-10');
INSERT INTO public.product_stock (product_slug,size,qty) VALUES ('derby-ville',36,2),('derby-ville',37,4),('derby-ville',38,1),('derby-ville',39,0),('derby-ville',40,3),('derby-ville',41,2),('derby-ville',42,4),('derby-ville',43,1),('derby-ville',44,0),('derby-ville',45,3);