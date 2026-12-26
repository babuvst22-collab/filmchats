# FilmChats

A responsive movie-review community starter website. It includes:
- Email sign-up and login (Supabase Auth)
- Community movie reviews with 1–10 ratings
- Comments under each review
- Delete-own-review permission
- Responsive dark cinematic layout

## 1. Create your free database
1. Create a project at https://supabase.com.
2. Open **SQL Editor** → **New query**.
3. Copy all of `schema.sql` into the editor and click **Run**.
4. Open **Project Settings → API** (or **Data API**) and copy the Project URL and `anon` / publishable key.

## 2. Connect FilmChats
1. Open `app.js`.
2. Replace:
   - `YOUR_SUPABASE_PROJECT_URL` with your Supabase Project URL.
   - `YOUR_SUPABASE_ANON_KEY` with your Supabase anon/publishable key.
3. Save the file.

The anon/publishable key is intended for browser use when Row Level Security is enabled. Never put a `service_role` or secret key in this website.

## 3. Preview on your computer
Open `index.html` in a browser after adding your Supabase settings. If browser restrictions cause issues, use VS Code Live Server.

Until Supabase is configured, the site runs in demo mode with sample reviews and browser-local sign-in and reviews. Demo accounts and data are not shared between visitors or devices.

## 4. Publish free with GitHub Pages
1. Push the project files to a public GitHub repository.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, select **GitHub Actions** as the source.
4. The included workflow deploys the static site whenever you push to the `main` branch. Its public address will be `https://YOUR_GITHUB_USERNAME.github.io/REPOSITORY_NAME/`.

No build command or output directory is needed. To enable shared accounts, reviews, and comments, configure Supabase as described above before publishing.

## Notes
- Free-plan limits and terms can change. Supabase free projects may pause after inactivity.
- Email confirmation may be enabled by default. Check Supabase **Authentication → Providers → Email**.
- This starter currently has basic user reviews and comments. It does not yet include admin moderation, user profile pages, movie search/catalogue, edit-review, likes, or report/block tools.
- Before opening to the public, add moderation/reporting and spam protection.
