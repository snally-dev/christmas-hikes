import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Expand, X } from "lucide-react";
import { assetUrl } from "../data/hikes";
import type { AdventureDefinition } from "../types";

export function IllustratedTrailMap({ hike }: { hike: AdventureDefinition }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const headingId = `illustrated-map-title-${hike.id}`;
  const dialogHeadingId = `illustrated-map-dialog-title-${hike.id}`;
  const noteId = `illustrated-map-note-${hike.id}`;

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
      } else if (event.key === "Tab") {
        // The close button is the lightbox's only focusable control.
        event.preventDefault();
        closeRef.current?.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      triggerRef.current?.focus();
    };
  }, [open]);

  const map = hike.trailMap;
  if (!map) return null;

  const svgUrl = assetUrl(map.image);
  const webpUrl = assetUrl(map.fallbackImage);

  const image = (loading: "lazy" | "eager") => (
    <picture>
      <source srcSet={svgUrl} type="image/svg+xml" />
      <img
        src={webpUrl}
        alt={map.alt}
        width="900"
        height="600"
        loading={loading}
        decoding="async"
      />
    </picture>
  );

  return (
    <>
      <section className="paper-card illustrated-map-card" aria-labelledby={headingId}>
        <div className="illustrated-map-heading">
          <div>
            <span className="eyebrow">Field guide illustration</span>
            <h2 id={headingId}>{hike.event ? "Illustrated site map" : "Illustrated trail map"}</h2>
          </div>
          <button
            className="button button--secondary"
            type="button"
            aria-expanded={open}
            aria-haspopup="dialog"
            onClick={(event) => {
              triggerRef.current = event.currentTarget;
              setOpen(true);
            }}
          >
            <Expand size={17} aria-hidden="true" /> View full map
          </button>
        </div>
        <button
          ref={triggerRef}
          className="illustrated-map-preview"
          type="button"
          aria-label={`Enlarge illustrated map for ${hike.name}`}
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          {image("lazy")}
        </button>
        {map.note && <p className="illustrated-map-note">{map.note}</p>}
        <p className="illustrated-map-disclaimer">
          Schematic illustration, not for navigation. Use official park maps, posted trail signs and
          current closure notices.
        </p>
      </section>

      {open &&
        createPortal(
          <div
            className="trail-map-lightbox"
            onClick={(event) => {
              if (event.target === event.currentTarget) setOpen(false);
            }}
          >
            <section
              className="trail-map-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby={dialogHeadingId}
              aria-describedby={noteId}
              tabIndex={-1}
            >
              <button
                ref={closeRef}
                className="icon-button trail-map-close"
                type="button"
                aria-label="Close enlarged trail map"
                onClick={() => setOpen(false)}
              >
                <X aria-hidden="true" />
              </button>
              <span className="eyebrow">Six Hikes of Christmas · Field map</span>
              <h2 id={dialogHeadingId}>{hike.name}</h2>
              <div className="trail-map-large">{image("eager")}</div>
              <p id={noteId} className="illustrated-map-disclaimer">
                Schematic illustration, not for navigation. Use official park maps, posted trail
                signs and current closure notices. {map.note}
              </p>
            </section>
          </div>,
          document.body,
        )}
    </>
  );
}
