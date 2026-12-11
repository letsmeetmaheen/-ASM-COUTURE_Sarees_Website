-- Groups variant colours into families for the storefront colour filter.
create or replace function color_family(hex text) returns text language plpgsql immutable as $$
declare r float; g float; b float; mx float; mn float; d float; h float; s float; l float;
begin
  r := ('x' || substr(hex, 2, 2))::bit(8)::int / 255.0;
  g := ('x' || substr(hex, 4, 2))::bit(8)::int / 255.0;
  b := ('x' || substr(hex, 6, 2))::bit(8)::int / 255.0;
  mx := greatest(r, g, b); mn := least(r, g, b); d := mx - mn; l := (mx + mn) / 2;
  if d < 0.08 or (l > 0.82 and d < 0.2) then
    if l < 0.2 then return 'black'; elsif l > 0.78 then return 'ivory'; else return 'grey'; end if;
  end if;
  s := d / (1 - abs(2 * l - 1));
  if mx = r then h := 60 * mod(((g - b) / d)::numeric, 6);
  elsif mx = g then h := 60 * (((b - r) / d) + 2);
  else h := 60 * (((r - g) / d) + 4); end if;
  if h < 0 then h := h + 360; end if;
  if l > 0.72 and s < 0.6 then return 'pastel'; end if;
  if h < 12 or h >= 340 then return 'red';
  elsif h < 40 then return case when l < 0.4 then 'brown' else 'orange' end;
  elsif h < 65 then return 'gold';
  elsif h < 170 then return 'green';
  elsif h < 255 then return 'blue';
  elsif h < 290 then return 'purple';
  else return 'pink'; end if;
end $$;

alter table product_variants add column color_family text generated always as (color_family(color_hex)) stored;
create index variants_color_family_idx on product_variants(color_family);
