# Deploy: Netlify + Supabase

## 1. Supabase (database + receipt storage)
1. supabase.com > New project. Choose a database password and save it.
2. Storage > New bucket: name `receipts`, keep it **private**.
3. Project Settings > Database > Connection string > **Transaction pooler** (port 6543). Copy it and put your password in place of `[YOUR-PASSWORD]`. This is `DATABASE_URL`.
4. Project Settings > API: copy the **Project URL** (`SUPABASE_URL`) and the **service_role** key (`SUPABASE_SERVICE_KEY`). The service key is secret: never commit it.

## 2. Create the tables (once, from your laptop)
Copy `.env.example` to `.env`, fill `DATABASE_URL` and `SESSION_SECRET`, then:

    npm install
    npm run db:setup
    npm run db:demo     (optional: demo orders for the charts)

## 3. Netlify
1. app.netlify.com > Add new site > Import from GitHub > pick the repo (branch `main`).
2. Build settings are read from `netlify.toml`; leave the build command empty.
3. Site configuration > Environment variables, add: `DATABASE_URL`, `SESSION_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `SUPABASE_BUCKET` (= `receipts`), `ALLOWED_STUDENT_DOMAIN` (= `my.cspc.edu.ph`).
4. Deploy. Open the site URL and log in with the demo accounts.

## Notes
- Receipt screenshots are never public: the app checks who is asking before it sends one.
- Netlify Functions accept requests up to about 6 MB; receipts are limited to 3 MB.
- Use the **pooler** connection string. The direct one does not work from Netlify.
