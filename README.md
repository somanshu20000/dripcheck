## DripCheck

Minimalist virtual closet and outfit recommendation app built with **React**, **Vite**, **TypeScript**, **Tailwind CSS**, and **Supabase**.

### Tech Stack

- **Frontend**: React + Vite + TypeScript
- **Styling**: Tailwind CSS (modern, minimalist aesthetic)
- **Backend**: Supabase (PostgreSQL + Storage)

### Core Concepts

- **Virtual Closet**: Upload and categorize clothing items (Tops, Bottoms, Outerwear, Shoes).
- **Outfit Generator**: `Style Me` button that builds outfits across categories.
- **Color Logic**: Simple color-group tags (neutral, warm, cool, accent) to guide combinations.
- **Weather-aware**: Optional weather integration to bias lighter/heavier outfits.
- **Lookbook**: Save favorite generated looks.

### Getting Started

```bash
cd dripcheck
npm install
npm run dev
```

Then open the printed local URL in your browser.

### Tailwind Setup

This project uses Tailwind CSS v4. Global styles are defined in `src/index.css` and rely on:

- `@import "tailwindcss";`
- Utility classes directly in JSX.

No manual Tailwind config is required for basic usage.

### Supabase Setup

1. Create a Supabase project and storage bucket for clothing images.
2. Create a `.env.local` file in the project root:

```bash
VITE_SUPABASE_URL=your_project_url
VITE_SUPABASE_ANON_KEY=your_anon_key
VITE_SUPABASE_BUCKET=your_bucket_name
```

3. Run `npm install` to ensure `@supabase/supabase-js` is installed.

The app code is structured so that if Supabase is not configured, the UI still works with in-memory data for experimentation.

### Scripts

- `npm run dev` – start development server
- `npm run build` – production build
- `npm run preview` – preview build locally
- `npm run lint` – run ESLint

# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
