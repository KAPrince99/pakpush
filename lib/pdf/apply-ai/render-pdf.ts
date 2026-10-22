import "server-only";

import { createElement, type ComponentType } from "react";
import { renderToBuffer } from "@react-pdf/renderer";

type PdfDocument = Parameters<typeof renderToBuffer>[0];

export function renderPdfToBuffer<P extends object>(
  DocumentComponent: ComponentType<P>,
  props: P,
) {
  return renderToBuffer(
    createElement(DocumentComponent, props) as unknown as PdfDocument,
  );
}
