import type { PluginOption } from 'vite';

const splitExtendsBases = (bases: string) => {
  const parts: string[] = [];
  let current = '';
  let depthAngle = 0;
  let depthParen = 0;
  let depthBracket = 0;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;

  for (let i = 0; i < bases.length; i++) {
    const char = bases[i];
    const prev = bases[i - 1];

    if (inSingle) {
      current += char;
      if (char === "'" && prev !== '\\') {
        inSingle = false;
      }
      continue;
    }

    if (inDouble) {
      current += char;
      if (char === '"' && prev !== '\\') {
        inDouble = false;
      }
      continue;
    }

    if (inTemplate) {
      current += char;
      if (char === '`' && prev !== '\\') {
        inTemplate = false;
      }
      continue;
    }

    switch (char) {
      case "'":
        inSingle = true;
        current += char;
        continue;
      case '"':
        inDouble = true;
        current += char;
        continue;
      case '`':
        inTemplate = true;
        current += char;
        continue;
      case '<':
        depthAngle++;
        current += char;
        continue;
      case '>':
        if (depthAngle > 0) depthAngle--;
        current += char;
        continue;
      case '(':
        depthParen++;
        current += char;
        continue;
      case ')':
        if (depthParen > 0) depthParen--;
        current += char;
        continue;
      case '[':
        depthBracket++;
        current += char;
        continue;
      case ']':
        if (depthBracket > 0) depthBracket--;
        current += char;
        continue;
      case ',':
        if (depthAngle === 0 && depthParen === 0 && depthBracket === 0) {
          parts.push(current);
          current = '';
          continue;
        }
        current += char;
        continue;
      default:
        current += char;
    }
  }

  if (current) {
    parts.push(current);
  }

  return parts;
};

const addVueIgnoreToBases = (bases: string) => {
  const chunks = splitExtendsBases(bases);

  return chunks
    .map((part) => {
      const leadingWhitespace = part.match(/^\s*/)?.[0] ?? '';
      const trimmed = part.trim();

      if (!trimmed || trimmed.startsWith('/* @vue-ignore */')) {
        return part;
      }

      return `${leadingWhitespace}/* @vue-ignore */ ${trimmed}`;
    })
    .join(',');
};

const nuxtUiVueIgnorePlugin = (): PluginOption => ({
  name: 'nuxt-ui-vue-ignore-extends',
  enforce: 'pre',
  transform(code, id) {
    if (
      !id.includes('@nuxt/ui/dist/runtime/components') ||
      !id.endsWith('.vue')
    ) {
      return null;
    }

    if (!code.includes('interface') || !code.includes('extends')) {
      return null;
    }

    const pattern = /(interface\s+[^{]+?\s+extends\s+)([^{]+)/g;
    let mutated = false;

    const transformed = code.replace(pattern, (match, prefix, bases) => {
      if (bases.includes('/* @vue-ignore */')) {
        return match;
      }

      mutated = true;
      return `${prefix}${addVueIgnoreToBases(bases)}`;
    });

    if (!mutated) {
      return null;
    }

    return { code: transformed, map: null };
  },
});

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  css: ['~/assets/css/main.css'],
  modules: ['@nuxt/ui', '@nuxt/eslint', '@nuxtjs/mdc'],
  vite: {
    plugins: [nuxtUiVueIgnorePlugin()],
    optimizeDeps: {
      include: ['debug'],
    },
  },
  runtimeConfig: {
    openaiApiKey: 'taco!',
    public: {
      someValue: 'burrito!',
    },
  },
  mdc: {
    highlight: {
      theme: 'material-theme-palenight',
      langs: ['javascript', 'typescript', 'vue', 'html', 'css', 'json'],
    },
  },
});
