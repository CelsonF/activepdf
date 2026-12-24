export type FieldType = "text" | "checkbox" | "date" | "number";

/** Campo desenhado no editor. Coordenadas 0..1 sobre a página como ela aparece na tela. */
export type Field = {
  id: string;
  page: number;
  type: FieldType;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  value: string;
  fontSize: number;
};

export type PageRange = { start: number; end: number };

export type TextStyle = { size: number; bold?: boolean; italic?: boolean };

export type TextRun = { text: string; bold?: boolean; italic?: boolean };

/** Texto desenhado como imagem; medidas em pontos do PDF. */
export type RasterText = {
  png: Uint8Array;
  width: number;
  height: number;
  /** Distância do topo da imagem até a linha de base. */
  baseline: number;
  /** Quanto a imagem começa antes da origem do texto. */
  left: number;
};

/**
 * Desenha uma linha de texto como imagem. É injetado para que a montagem do PDF
 * rode também fora do navegador (testes).
 */
export interface TextRasterizer {
  measure(text: string, style: TextStyle): number;
  rasterize(text: string, style: TextStyle): Promise<RasterText>;
}
