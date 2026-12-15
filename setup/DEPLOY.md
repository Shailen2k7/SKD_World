# Going live: Netlify (website) + Supabase (enquiries)

The site is plain HTML/CSS/JS in this `site/` folder. No build step.

## 1. Supabase: where enquiries are saved

1. Sign in at supabase.com → **New project** (region: Mumbai, `ap-south-1`).
2. Open **SQL Editor → New query**, paste all of `supabase/schema.sql`, press **Run**.
   This creates the `leads` table. The website can only *add* rows; nobody can read them with the public key.
3. Open **Project Settings → API** and copy:
   - **Project URL** (looks like `https://abcd1234.supabase.co`)
   - **anon public** key
4. Paste both into `js/config.js`.
5. To see enquiries: **Table Editor → leads**. Use the `status` column (new / called / visited / closed) to track follow-ups.

Each enquiry stores: name, phone, what they are interested in, message, extra details (city, plot size, preferred date), the page it came from, and the time.
After saving, the visitor still sees a "Send on WhatsApp" button, so the team gets a WhatsApp message too.

## 2. Plot Manager (admin panel): update plots, prices and availability

The page is `admin.html` (for example `https://skdpropworld.com/admin.html`). It is not linked from the menu and search engines are told not to list it.

**Before the Supabase keys are added (demo mode):** the panel opens without a login and saves in that browser only. This is just for trying it out.

**After the keys are added (live mode):**
1. The `schema.sql` you ran in step 1 also creates the `plots` table with the 16 current plots, the `plot-photos` storage bucket and the admin rules.
2. In Supabase, open **Authentication → Users → Add user**. Create a user for each person who should manage plots (their own email and a strong password they choose). Tick **Auto confirm user**.
3. Open **SQL Editor** and give that email admin rights:
   ```sql
   insert into admins (email) values ('name@example.com');
   ```
4. Open `admin.html` and sign in. Only emails in the `admins` table can change anything. Everyone else can only see published plots.

What the team can do there:
- Add, edit, duplicate or delete a plot: location, sector, plot number, size (sq m or sq yd), price, registry, facing, road, corner, park facing, features, a note, a photo and a Google Maps link.
- Change the status from the list: **Available**, **On hold** (shows a badge) or **Sold** (hidden from customers straight away).
- Hide a plot from the website without deleting it, mark plots as featured, and set their order.
- Import many plots at once from a CSV file, and export the list to CSV (Excel opens it). Export once to get the column layout.

Photos are resized in the browser before upload, so phone photos are fine.

## 3. Netlify: the website

From this `site/` folder:

```bash
netlify deploy            # preview link to check first
netlify deploy --prod     # go live
```

The first time, choose **Create & configure a new project**. `netlify.toml` already sets the publish folder, caching and security headers, and redirects for old page addresses.

### Custom domain
Netlify → Project → **Domain management** → add `skdpropworld.com` (or the new domain), then point the domain's DNS to Netlify as shown there. HTTPS is switched on automatically.

## 4. After going live, check
- Submit the form on the contact page: a row should appear in Supabase → `leads`.
- Open the site on a phone: video, menu, and WhatsApp/Call buttons.
- Sign in to `admin.html`, mark a plot On hold, and check that the plots page shows the badge.
- On the plots page, press **Enquire on WhatsApp** on a card: the message should name the plot, size and price.
