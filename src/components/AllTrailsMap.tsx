import { useState } from "react";
import { ExternalLink } from "lucide-react";
import type { AdventureDefinition } from "../types";

function widgetSource(value?: string) {
  if (!value) return;
  try {
    const url = new URL(value);
    if (
      url.origin === "https://www.alltrails.com" &&
      !url.username &&
      !url.password &&
      url.pathname.startsWith("/widget/")
    ) {
      return url.href;
    }
  } catch {
    // An invalid configuration leaves the external route link available.
  }
}

export function AllTrailsMap({ hike }: { hike: AdventureDefinition }) {
  const [showMap, setShowMap] = useState(false);
  const source = widgetSource(hike.allTrails?.embedUrl);
  const allTrailsRoute = hike.routeSources?.allTrails;
  const officialRoute = hike.routeSources?.nps;

  return (
    <section className="paper-card trail-explorer">
      <h2>
        {source
          ? "Trail map"
          : hike.allTrails || officialRoute
            ? "Route and trail guides"
            : hike.minElevationFeet !== undefined || hike.maxElevationFeet !== undefined
              ? "Trail elevations"
              : "Route"}
      </h2>
      {source && (
        <button
          className="button button--secondary"
          aria-expanded={showMap}
          onClick={() => setShowMap((visible) => !visible)}
        >
          {showMap ? "Hide AllTrails map" : "Load AllTrails map"}
        </button>
      )}
      {source && showMap && (
        <iframe
          className="alltrails-map"
          title={`AllTrails map of ${hike.name}`}
          src={source}
          referrerPolicy="no-referrer"
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          allow="geolocation 'none'"
        />
      )}
      {source && <p>If the map does not load, open the route link below.</p>}
      {!source && allTrailsRoute && (
        <p>Open the published AllTrails route for its map and navigation details.</p>
      )}
      {!source && !allTrailsRoute && officialRoute && (
        <p>Use the official park route guide for trail access and navigation.</p>
      )}
      {(allTrailsRoute || officialRoute) && (
        <nav className="route-source-links" aria-label="Route information links">
          {allTrailsRoute && (
            <a
              className="route-source-link"
              href={allTrailsRoute.url}
              target="_blank"
              rel="noreferrer"
            >
              <strong>{allTrailsRoute.label ?? "AllTrails"}</strong>
              <span>{allTrailsRoute.description}</span>
              <ExternalLink size={15} aria-hidden="true" />
            </a>
          )}
          {officialRoute && (
            <a
              className="route-source-link"
              href={officialRoute.url}
              target="_blank"
              rel="noreferrer"
            >
              <strong>{officialRoute.label ?? "NPS"}</strong>
              <span>{officialRoute.description}</span>
              <ExternalLink size={15} aria-hidden="true" />
            </a>
          )}
        </nav>
      )}
      {(hike.maxElevationFeet !== undefined || hike.minElevationFeet !== undefined) && (
        <dl className="trail-profile-facts">
          {hike.maxElevationFeet !== undefined && (
            <div>
              <dt>Highest point</dt>
              <dd>{Math.round(hike.maxElevationFeet)} ft</dd>
            </div>
          )}
          {hike.minElevationFeet !== undefined && (
            <div>
              <dt>Lowest point</dt>
              <dd>{Math.round(hike.minElevationFeet)} ft</dd>
            </div>
          )}
        </dl>
      )}
    </section>
  );
}
