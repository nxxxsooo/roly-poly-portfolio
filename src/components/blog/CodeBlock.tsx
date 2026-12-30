import { bundledLanguages, bundledLanguagesAlias, codeToHtml } from "shiki";
import { CopyButton } from "@/components/CopyButton";
import styles from "./CodeBlock.module.css";

interface CodeBlockProps {
  code: string;
  language?: string;
}

function detectLanguage(code: string): string {
  const trimmed = code.trim();
  if (!trimmed) return "text";

  if ((trimmed.startsWith("{") && trimmed.endsWith("}")) ||
      (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
    try {
      JSON.parse(trimmed);
      return "json";
    } catch {
      /* fall through */
    }
  }

  const lines = trimmed.split("\n");
  const firstLine = lines[0] ?? "";

  if (firstLine.startsWith("#!/")) {
    if (firstLine.includes("python")) return "python";
    if (firstLine.includes("node")) return "javascript";
    return "bash";
  }

  const bashPatterns = [
    /(^|\s)(cd|ls|pwd|mkdir|rm|cp|mv|cat|echo|export|chmod|chown|sudo|curl|wget|ssh|scp|git|npm|npx|pnpm|yarn|bun|docker|brew|apt|kubectl|tar|grep|sed|awk|find|which|ps|kill|ln|touch|source|bash|sh|zsh)(\s|$)/m,
    /\$\s/m,
    /^\s*\$\s/m,
    /&&|\|\|/,
    /^\s*#\s/m,
  ];
  if (bashPatterns.some((rx) => rx.test(trimmed))) return "bash";

  if (/\b(const|let|var|function|import|export|interface|type|async|await|=>)\b/.test(trimmed)) {
    if (/\b(interface|type|: string|: number|: boolean|<[A-Z])\b/.test(trimmed)) return "typescript";
    return "javascript";
  }

  if (/^\s*(def|class|import|from|print\(|if __name__)/m.test(trimmed)) return "python";

  const yamlLines = lines.filter((l) => /^[a-zA-Z_][a-zA-Z0-9_-]*:\s/.test(l)).length;
  if (yamlLines >= 2 && yamlLines / lines.length > 0.3) return "yaml";

  if (/^#{1,6}\s/m.test(trimmed) || /^\s*[-*]\s/m.test(trimmed)) return "markdown";

  if (/^[+-]\s/m.test(trimmed) && /^@@/m.test(trimmed)) return "diff";

  return "text";
}

export async function CodeBlock({ code, language = "text" }: CodeBlockProps) {
  let lang = language.trim() || "text";
  if (lang === "text") {
    lang = detectLanguage(code);
  }
  const label = lang.charAt(0).toUpperCase() + lang.slice(1);

  const known = lang in bundledLanguages || lang in bundledLanguagesAlias || lang === "text";
  const highlighted = await codeToHtml(code.replace(/\n$/, ""), {
    lang: known ? lang : "text",
    theme: "github-dark",
    // Comments are too dim on the ink background.
    colorReplacements: { "#6a737d": "#a3a0c2" },
  });

  return (
    <div className={styles.wrapper} data-code-block>
      <div className={styles.header}>
        <span className={styles.label}>{label}</span>
        <CopyButton className={styles.copy} text={code} label="Copy" />
      </div>
      <div
        className={styles.shikiWrap}
        // biome-ignore lint/security/noDangerouslySetInnerHtml: Shiki escapes the code
        dangerouslySetInnerHTML={{ __html: highlighted }}
      />
    </div>
  );
}
