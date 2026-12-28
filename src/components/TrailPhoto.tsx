import { assetUrl } from "../data/hikes";
import type { AdventureDefinition } from "../types";

type Photo = NonNullable<NonNullable<AdventureDefinition["story"]>["photo"]>;

export function TrailPhoto({ photo }: { photo: Photo }) {
  return (
    <figure className="trail-photo">
      <img src={assetUrl(photo.image)} alt={photo.alt} width={999} height={774} loading="lazy" />
      <figcaption>
        {photo.caption}{" "}
        <a className="text-link" href={photo.url} target="_blank" rel="noreferrer">
          Photo source
        </a>
      </figcaption>
    </figure>
  );
}
