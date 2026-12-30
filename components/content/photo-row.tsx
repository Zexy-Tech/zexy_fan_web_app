/** Every photo of a post side by side; swipe or scroll to move between them. */
export function PhotoRow({ images, alt }: { images: string[]; alt: string }) {
  return (
    <div
      className="absolute inset-0 flex snap-x snap-mandatory overflow-x-auto"
      role="group"
      aria-label={`${images.length} photos`}
      tabIndex={0}
    >
      {images.map((src, i) => (
        <div key={src} className="relative h-full w-full shrink-0 snap-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={`${alt} (${i + 1} of ${images.length})`}
            className="h-full w-full select-none object-contain"
            draggable={false}
          />
          <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2 py-0.5 text-xs font-semibold text-white">
            {i + 1}/{images.length}
          </span>
        </div>
      ))}
    </div>
  );
}
