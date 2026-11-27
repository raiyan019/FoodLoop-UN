import { useId, useRef, useState } from "react";
import { ImagePlus, RefreshCw, Trash2, Upload } from "lucide-react";
import { ACCEPTED_TYPES, MAX_SIZE_MB } from "@/hooks/useImageUpload";
import { cn } from "@/lib/cn";
import Button from "@/components/ui/Button";
import { FieldError } from "./FormControls";

const formatSize = (bytes) => (bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

/**
 * Drag-and-drop or click-to-choose image picker with preview, replace and remove.
 * The real <input type="file"> stays in the DOM so keyboard and screen-reader users can use it.
 */
export default function ImageUpload({ image, error, onSelect, onRemove }) {
  const inputId = useId();
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files) => onSelect(files?.[0]);

  return (
    <div>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={ACCEPTED_TYPES.join(",")}
        className="peer sr-only"
        tabIndex={image ? -1 : 0}
        aria-describedby={error ? `${inputId}-error` : `${inputId}-hint`}
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = ""; // lets the same file be chosen again after removal
        }}
      />

      {image ? (
        <div className="overflow-hidden rounded-card border border-forest/15 bg-ivory">
          <img src={image.url} alt="Preview of your uploaded food photo" className="aspect-[16/10] w-full object-cover" />
          <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="min-w-0 text-sm text-ink/75">
              <span className="block truncate font-semibold text-ink">{image.name}</span>
              {formatSize(image.size)}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => inputRef.current?.click()}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Replace
              </Button>
              <Button variant="outline" onClick={onRemove}>
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Remove
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <label
          htmlFor={inputId}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          className={cn(
            "flex cursor-pointer flex-col items-center rounded-card border-2 border-dashed px-6 py-12 text-center transition-colors",
            "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-forest",
            dragging ? "border-forest bg-forest/5" : "border-forest/25 bg-ivory hover:border-forest/50",
          )}
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-forest/8 text-forest">
            <ImagePlus className="h-6 w-6" aria-hidden="true" />
          </span>
          <span className="mt-5 font-display text-2xl text-forest">Add a photo of the food</span>
          <span id={`${inputId}-hint`} className="mt-2 max-w-sm text-sm leading-relaxed text-ink/70">
            Drag an image here or choose one. JPG, PNG or WebP, up to {MAX_SIZE_MB} MB. A clear photo helps people see
            what is on offer.
          </span>
          <span className="mt-6 inline-flex h-11 items-center gap-2 rounded-full border border-forest/35 px-5 text-[0.95rem] font-semibold text-forest">
            <Upload className="h-4 w-4" aria-hidden="true" />
            Choose photo
          </span>
        </label>
      )}

      <FieldError id={`${inputId}-error`} error={error} />
    </div>
  );
}
