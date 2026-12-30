"use client";

import { type CSSProperties, useEffect, useId, useState } from "react";

import styles from "./MermaidDiagram.module.css";

const themeVariables = {
  primaryColor: "#ffe9cf",
  primaryTextColor: "#14103a",
  primaryBorderColor: "#14103a",
  secondaryColor: "#c9f13d",
  tertiaryColor: "#fff6ea",
  lineColor: "#14103a",
  textColor: "#14103a",
  mainBkg: "#ffe9cf",
  nodeBorder: "#14103a",
  clusterBkg: "#fff6ea",
  clusterBorder: "#8a87a0",
  titleColor: "#14103a",
  edgeLabelBackground: "#fff6ea",
  noteBkgColor: "#c9f13d",
  noteTextColor: "#14103a",
};

export function MermaidDiagram({ code }: { code: string }) {
  const id = `mermaid-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [svg, setSvg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let current = true;
    (async () => {
      const { default: mermaid } = await import("mermaid");
      mermaid.initialize({
        startOnLoad: false,
        theme: "base",
        fontFamily: "inherit",
        securityLevel: "strict",
        themeVariables,
      });
      const result = await mermaid.render(id, code.trim());
      if (current) setSvg(result.svg);
    })().catch((reason) => current && setError(String(reason)));
    return () => {
      current = false;
    };
  }, [code, id]);

  if (error) {
    return (
      <pre className={styles.error}>
        {error}
        {"\n\n"}
        {code}
      </pre>
    );
  }
  const width = /viewBox="[-\d.]+ [-\d.]+ ([\d.]+)/.exec(svg)?.[1] ?? 0;
  return (
    <div
      className={styles.diagram}
      style={{ "--diagram-width": `${width}px` } as CSSProperties}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: diagrams come from this repository
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
