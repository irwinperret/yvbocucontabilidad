import { useRef, useState, type DragEvent } from "react";
import { Input } from "@/components/ui/input";
import { UploadCloud } from "lucide-react";
import { toast } from "sonner";

type FileDropInputProps = {
  /** Mismo formato que el atributo `accept` del input nativo, ej.
   * ".xlsx,.xls,application/vnd.ms-excel". Se usa también para validar el
   * archivo soltado por drag & drop (el navegador no filtra eso por sí solo
   * como sí hace con el selector nativo). */
  accept: string;
  onFile: (file: File) => void;
  fileName?: string | null;
  disabled?: boolean;
  /** Cambiar este valor remonta el input nativo (limpia la selección) --
   * mismo truco que ya usaban las páginas de importar para poder volver a
   * elegir el mismo archivo después de un import exitoso. */
  inputKey?: string | number;
  label?: string;
};

/**
 * Selector de archivo para las pantallas de "Importar ...", con soporte de
 * arrastrar y soltar (drag & drop) además del selector nativo de toda la
 * vida. Antes cada página solo tenía un <Input type="file"> plano -- el
 * usuario se veía obligado a hacer clic y navegar carpetas, sin poder
 * simplemente arrastrar el archivo desde el Explorador/Finder.
 */
export function FileDropInput({ accept, onFile, fileName, disabled, inputKey, label }: FileDropInputProps) {
  const [draggingOver, setDraggingOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const extensionesValidas = accept
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.startsWith("."));

  const esValido = (file: File) => {
    if (extensionesValidas.length === 0) return true;
    const nombre = file.name.toLowerCase();
    return extensionesValidas.some((ext) => nombre.endsWith(ext));
  };

  const manejarArchivo = (file: File | undefined | null) => {
    if (!file) return;
    if (!esValido(file)) {
      toast.error(`Tipo de archivo no soportado -- se espera ${extensionesValidas.join(" / ") || accept}.`);
      return;
    }
    onFile(file);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDraggingOver(false);
    if (disabled) return;
    manejarArchivo(e.dataTransfer.files?.[0]);
  };

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      onKeyDown={(e) => { if (!disabled && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); inputRef.current?.click(); } }}
      onDragOver={(e) => { e.preventDefault(); if (!disabled) setDraggingOver(true); }}
      onDragLeave={() => setDraggingOver(false)}
      onDrop={onDrop}
      onClick={() => !disabled && inputRef.current?.click()}
      className={`flex flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed px-4 py-6 text-center transition-colors ${
        disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
      } ${draggingOver ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-muted-foreground/50"}`}
    >
      <UploadCloud className="h-6 w-6 text-muted-foreground" />
      <div className="text-sm">{label ?? "Arrastra el archivo aquí, o haz clic para seleccionarlo"}</div>
      {fileName && <div className="text-xs text-muted-foreground mt-1">{fileName}</div>}
      <Input
        key={inputKey}
        ref={inputRef}
        type="file"
        accept={accept}
        disabled={disabled}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => {
          manejarArchivo(e.target.files?.[0]);
          // Limpia el valor para que, si el usuario vuelve a soltar o elegir
          // el mismo archivo (por ejemplo tras corregirlo y re-exportarlo con
          // el mismo nombre), el navegador dispare onChange de nuevo -- antes
          // esto se resolvía a medias con el truco de `inputKey` solo en la
          // pantalla de ajustes.
          e.target.value = "";
        }}
        className="hidden"
      />
    </div>
  );
}
