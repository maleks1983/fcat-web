import type { Plugin } from 'vite';

// `import { IconX } from '@tabler/icons-react'` pulls the package's barrel file, which holds
// all ~6000 icons. In `npm run dev` Vite pre-bundles that barrel into one ~5 MB file (plus a
// ~9 MB source map) that every first page load has to download and parse. This plugin rewrites
// such imports to one file per icon (`@tabler/icons-react/icons/IconX`), so only the icons the
// app uses are loaded. Production builds tree-shake either way; this mainly fixes dev.
const IMPORT = /import\s*\{([^}]*)\}\s*from\s*['"]@tabler\/icons-react['"];?/g;

export function tablerIconsPerFile(): Plugin {
  return {
    name: 'fcat:tabler-icons-per-file',
    enforce: 'pre',
    transform(code, id) {
      if (id.includes('/node_modules/') || !/\.[jt]sx?$/.test(id.split('?')[0])) return null;
      if (!code.includes('@tabler/icons-react')) return null;
      const out = code.replace(IMPORT, (whole, names: string) => {
        const specs = names
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        // Type-only imports have no per-icon file; leave such statements alone.
        if (specs.some((s) => s.startsWith('type ') || !s.startsWith('Icon'))) return whole;
        return specs
          .map((s) => {
            const [name, alias] = s.split(/\s+as\s+/);
            return `import ${alias ?? name} from '@tabler/icons-react/icons/${name}';`;
          })
          .join('\n');
      });
      return out === code ? null : { code: out, map: null };
    },
  };
}
