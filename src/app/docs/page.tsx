import type { Metadata } from "next";
import DocsSite from "@/components/docs/DocsSite";

export const metadata: Metadata = {
  title: "POLIAC Docs · programs as geometry",
  description:
    "The complete POLIAC language documentation with live, visual examples: draw your program as nodes and wires, and the machine executes the diagram.",
  keywords: ["poliac", "documentation", "visual programming", "nodes", "wires"],
};

export default function DocsPage() {
  return <DocsSite />;
}
