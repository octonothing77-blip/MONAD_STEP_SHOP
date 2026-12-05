# Monad Shop

```
index.html       Нүүр           products.html  Бараа (хайлт, ангилал, эрэмбэ)
product.html     Барааны дэлгэрэнгүй   cart.html      Сагс
checkout.html    Захиалах + QPay       account.html   Нэвтрэх / бүртгүүлэх (утасны дугаар), миний захиалгууд
orders.html    Захиалга хайх (нэвтрээгүй)
more.html        Бусад (нөхцөл, холбоо барих)
admin/           index.html (нэвтрэх), dashboard.html, orders.html, products.html
img/             Туршилтын барааны зураг
schema.sql  add_admin.sql  catalog.json (бэлэн 20 бараа, img/catalog/ зурагтай)
supabase/functions/qpay/index.ts
config.js        Supabase тохиргоо, дэлгүүрийн нэр, утас, имэйл
```

## 1. Supabase (SQL Editor дээр дарааллаар нь)
1. `schema.sql` (дахин ажиллуулахад алдаа гарахгүй)
2. Бараагаа SQL-ээр биш **админ хэсгээс** оруулна (доор)
3. Authentication > Users > Add user: `octo.nothing77@gmail.com` + нууц үг, "Auto Confirm User" сонгоно
4. `add_admin.sql`

Хэрэглэгчийн нэвтрэлт (утасны дугаар + нууц үг) ажиллуулахын тулд:
Authentication > Providers > Email дотор **Confirm email**-ийг унтраана.

Холболтоо шалгах: сайтын `/check.html` хуудсыг нээнэ (Supabase, хүснэгт, функц, зураг, админ, QPay-г шалгаж, юу дутуу байгааг хэлнэ).

## 2. QPay
```
supabase login
supabase link --project-ref rmsxhlfjgczxciudwmtv
supabase secrets set QPAY_USERNAME=... QPAY_PASSWORD=... QPAY_INVOICE_CODE=...
# туршилт: supabase secrets set QPAY_BASE_URL=https://merchant-sandbox.qpay.mn/v2
supabase functions deploy qpay --no-verify-jwt
```
QPay тохируулаагүй үед захиалга бүртгэгдэж, админ дээр "Төлөгдсөн" товчоор гараар баталгаажуулна.

## 3. Байршуулах
Бүх файлыг (supabase/ болон .sql-ээс бусад) Netlify, Vercel эсвэл Cloudflare Pages-ийн root дээр байршуулна.
Дэлгүүр: `/`, админ: `/admin/`. Локалд: `python3 -m http.server`.

Жинхэнэ дэлгүүр болгохдоо `config.js` дотор `DEMO_NOTICE: false` болгож, утас/имэйлээ солино.

## Админ нэвтэрч чадахгүй бол
`/admin/` дээр нэвтрэх үед шалтгааныг шууд харуулна:
- "Имэйл эсвэл нууц үг буруу" → Supabase > Authentication > Users дээр хэрэглэгч үүсээгүй. Add user хийж "Auto Confirm User" сонгоно.
- "admins хүснэгтийг уншиж чадсангүй" → `schema.sql`-ийг ажиллуулаагүй.
- "админ жагсаалтад алга" → `add_admin.sql`-ийг ажиллуулаагүй.

Шалгах SQL:
```sql
select id, email, email_confirmed_at from auth.users where email = 'octo.nothing77@gmail.com';
select * from admins;
```

## Бараа оруулах (SQL-гүй, админ хэсгээс)
1. `/admin/` -> **Бараа** -> **Каталог оруулах** -> **Оруулах**.
   `admin/catalog.js` доторх 20 барааг (зураг, үнэ, размер) нэг дор нэмнэ. Туршилтын (demo) барааг хамт устгана.
2. Үлдэгдлийг оруулахдаа бүгдэд нь тавина, дараа нь бараа бүрийг "Засах"-аар тусад нь тохируулна.
3. Шинэ бараа: **+ Бараа нэмэх**. Размерийг "Хувцас S–XL" / "Гутал 40–44" товчоор сонгоно.
Бараа бүгд **захиалгаар** (7-14 хоногийн дараа) ирдэг тул үлдэгдэл хэрэггүй. Хугацааг `config.js` -> `LEAD_TIME`-аас солино.

## Хүргэлт
Хот дотор 5,000₮. 3 ба түүнээс дээш бараа авбал үнэгүй.
Өөрчлөх бол `config.js` (DELIVERY_FEE, FREE_DELIVERY_QTY) болон `schema.sql` доторх `create_order` функцийн `v_fee_amount`, `v_free_qty`-г хоёуланг нь солино (шинэ `schema.sql`-ийг дахин ажиллуулна).
