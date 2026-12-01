# Aadat frontend

React 19 + Vite + Tailwind CSS 4. See the root `README.md` for setup.

```bash
cp .env.example .env
npm install
npm run dev
```

Structure:

```
src/
  api/          one file per backend area (axios.js adds silent token refresh)
  auth/         ProtectedRoute
  components/   dashboard/, habitPage/, analytics/, ui/
  hooks/        useAsync (loading / error / data for any async call)
  pages/        one file per route
  utils/        heatmap helpers, analytics response adapters
```
