"use client"

import Image from "next/image"
import { useId, useState } from "react"
import { heroDefaults, type HeroImage } from "@/lib/events/hero"
import { cn } from "@/lib/utils"
import styles from "./events-landing.module.css"

const OPTIMIZABLE_HOSTS = [
  "images.unsplash.com",
  "plus.unsplash.com",
  "lh3.googleusercontent.com",
  "*.supabase.co",
  "img.youtube.com",
  "*.gstatic.com",
  "*.fbcdn.net",
  "*.facebook.com",
]

function isOptimizableImage(src: string): boolean {
  if (src.startsWith("/")) return true
  try {
    const url = new URL(src)
    if (url.protocol !== "https:" && url.protocol !== "http:") return false
    return OPTIMIZABLE_HOSTS.some((pattern) =>
      pattern.startsWith("*.")
        ? url.hostname === pattern.slice(2) || url.hostname.endsWith(pattern.slice(1))
        : url.hostname === pattern
    )
  } catch {
    return false
  }
}

function CollageImage({ photo, index }: { photo: HeroImage; index: number }) {
  const [failed, setFailed] = useState(false)
  const image = failed ? heroDefaults[index] : photo
  return (
    <Image
      src={image.url}
      alt={image.alt}
      fill
      unoptimized={!isOptimizableImage(image.url)}
      sizes="(min-width: 1024px) 24vw, 45vw"
      loading="eager"
      fetchPriority={index < 3 ? "high" : "auto"}
      className="object-cover"
      onError={() => setFailed(true)}
    />
  )
}

export function EventsHeroCollage({ images = heroDefaults }: { images?: HeroImage[] }) {
  const id = useId().replace(/:/g, "")
  return (
          <figure className={cn(styles.heroFigure, "min-w-0")}>
            <svg width="0" height="0" aria-hidden="true">
              <defs>
                <clipPath id={`${id}-photo-1`} clipPathUnits="objectBoundingBox">
                  <path
                    id={`${id}-outline-1`}
                    d="M.02,.65 C.05,.39 .3,.25 .48,.09 C.69,-.08 .94,.07 .99,.35 C1,.65 .82,.83 .55,.94 C.29,1.08 -.04,.94 .02,.65Z"
                  />
                </clipPath>
                <clipPath id={`${id}-photo-2`} clipPathUnits="objectBoundingBox">
                  <path
                    id={`${id}-outline-2`}
                    d="M.05,.12 C.23,-.04 .73,-.03 .89,.08 C1,.18 .84,.35 .93,.49 C1,.65 .99,.74 .8,.87 C.59,1.03 .45,1.07 .27,.85 C.09,.65 -.07,.31 .05,.12Z"
                  />
                </clipPath>
                <clipPath id={`${id}-photo-3`} clipPathUnits="objectBoundingBox">
                  <path
                    id={`${id}-outline-3`}
                    d="M.05,.15 C.15,-.06 .41,-.02 .57,.08 C.73,.18 .88,-.05 .97,.08 C1,.19 .99,.48 .96,.69 C.91,.98 .66,1.04 .4,.9 C.18,.8 -.08,.48 .05,.15Z"
                  />
                </clipPath>
                <clipPath id={`${id}-photo-4`} clipPathUnits="objectBoundingBox">
                  <path
                    id={`${id}-outline-4`}
                    d="M.04,.48 C.15,.22 .43,-.08 .66,.03 C.83,.12 .85,.35 .97,.57 C1,.74 .94,.9 .71,.97 C.48,1.04 .14,.94 .05,.77 C-.02,.65 .01,.57 .04,.48Z"
                  />
                </clipPath>
                <clipPath id={`${id}-photo-5`} clipPathUnits="objectBoundingBox">
                  <path
                    id={`${id}-outline-5`}
                    d="M.02,.62 C.09,.41 .48,-.03 .72,.01 C.93,.02 .97,.23 .99,.55 C1,.83 .92,.97 .7,.98 C.49,1.02 .16,1.02 .05,.88 C-.02,.8 0,.7 .02,.62Z"
                  />
                </clipPath>
              </defs>
            </svg>
            <div className={styles.collage}>
              {images.map((photo, index) => (
                <div key={index} className={styles.collagePhoto} data-photo={index + 1} style={{ clipPath: `url(#${id}-photo-${index + 1})` }}>
                  <CollageImage key={photo.url} photo={photo} index={index} />
                  <svg className={styles.photoOutline} viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
                    <use href={`#${id}-outline-${index + 1}`} />
                  </svg>
                </div>
              ))}
              <svg className={styles.doodles} viewBox="0 0 750 340" fill="none" aria-hidden="true">
                <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M237 21q-6-24-10-9t1 22q8-9 9-13 M240 31q17-18 28-13q-4 13-25 20 M641 9q-6-14-12 1m2-1q9-9 14-4l-2 7m-7 5 11-5 M13 126q-9-8-5-12l7 6m-5 7-8 1m7 7-6 6 M335 237q12 8 28 6m-20 7 10 4 M708 311q-23-20-14-28q9-6 13 10q5-25 14-19q8 6-13 37" />
                  <path d="M505 223l-9-13m24 6-3-17m17 13 3-17m12 19 9-14" />
                </g>
                <g fill="currentColor" opacity=".45">
                  <circle cx="626" cy="295" r="2" />
                  <circle cx="636" cy="289" r="2" />
                  <circle cx="643" cy="301" r="2" />
                  <circle cx="632" cy="306" r="2" />
                  <circle cx="641" cy="316" r="2" />
                  <circle cx="620" cy="310" r="2" />
                </g>
                <g stroke="#f7c52b" strokeWidth="4" opacity=".45" strokeLinecap="round">
                  <path d="M23 208l47 17m-35 18 38-9m-24 46 28-38" />
                </g>
              </svg>
            </div>
            <figcaption className="sr-only">Images celebrating deessa events and community.</figcaption>
          </figure>
  )
}
