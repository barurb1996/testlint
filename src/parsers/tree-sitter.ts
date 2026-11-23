import { createRequire } from "node:module";
import Parser from "web-tree-sitter";

export type Language = "typescript" | "tsx" | "javascript" | "java";

const require = createRequire(import.meta.url);

const EXTENSION_LANGUAGE: Record<string, Language> = {
  ".ts": "typescript",
  ".tsx": "tsx",
  ".js": "javascript",
  ".jsx": "javascript",
  ".mjs": "javascript",
  ".cjs": "javascript",
  ".java": "java",
};

export function languageFor(ext: string): Language | undefined {
  return EXTENSION_LANGUAGE[ext];
}

let initPromise: Promise<void> | undefined;
const parsers = new Map<Language, Promise<Parser>>();

function getParser(language: Language): Promise<Parser> {
  let p = parsers.get(language);
  if (!p) {
    p = (async () => {
      initPromise ??= Parser.init();
      await initPromise;
      const lang = await Parser.Language.load(require.resolve(`tree-sitter-wasms/out/tree-sitter-${language}.wasm`));
      const parser = new Parser();
      parser.setLanguage(lang);
      return parser;
    })();
    parsers.set(language, p);
  }
  return p;
}

export async function parseSource(language: Language, content: string): Promise<Parser.Tree> {
  const parser = await getParser(language);
  const tree = parser.parse(content);
  return tree;
}

export type SyntaxNode = Parser.SyntaxNode;
export type Tree = Parser.Tree;
