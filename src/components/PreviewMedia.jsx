import { useEffect, useRef, useState } from "react";
import { asset } from "./projects";
import lqip from "./lqip.json";
import "./preview-media.css";
export default function PreviewMedia({ media, alt = "", fixed = false, active = true }) {
  const preview = lqip[media.src];
  const video = media.type === "video";
  const ref = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [ratio, setRatio] = useState(preview ? `${preview.w} / ${preview.h}` : "4 / 3");
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (video) { if (active) el.play().catch(() => {}); else el.pause(); }
    else if (el.complete && el.naturalWidth) { setRatio(`${el.naturalWidth} / ${el.naturalHeight}`); setLoaded(true); }
  }, [active, video]);
  return <div className={`preview-media${loaded ? " is-loaded" : ""}`} style={{ aspectRatio: fixed ? "16 / 9" : ratio }}>
    {preview && !loaded && <img className="preview-media-placeholder" src={preview.src} alt="" aria-hidden="true" />}
    {video ? <video ref={ref} className="preview-media-full" src={asset(media.src)} muted loop playsInline preload={active ? "auto" : "metadata"} onLoadedMetadata={e => setRatio(`${e.currentTarget.videoWidth} / ${e.currentTarget.videoHeight}`)} onLoadedData={e => { setRatio(`${e.currentTarget.videoWidth} / ${e.currentTarget.videoHeight}`); setLoaded(true); }} /> : <img ref={ref} className="preview-media-full" src={asset(media.src)} alt={alt} loading="lazy" decoding="async" onLoad={e => { setRatio(`${e.currentTarget.naturalWidth} / ${e.currentTarget.naturalHeight}`); setLoaded(true); }} />}
  </div>;
}
