import { Calendar, Hash, SquareCheck, Type } from "lucide-react";
import type { FieldType } from "@/lib/pdf-export/types";

export type EditorMode = "edit" | "fill";

export const FIELD_TYPES = ["text", "checkbox", "date", "number"] as const;

export const FIELD_ICONS: Record<FieldType, React.ComponentType<{ className?: string }>> = {
  text: Type,
  checkbox: SquareCheck,
  date: Calendar,
  number: Hash,
};
