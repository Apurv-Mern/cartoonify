import { useCallback, useEffect, useRef, useState } from "react";

const LOADING_PHASES = {
  analyzing: "Analyzing your features...",
  creating: "Creating your caricature...",
};

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export default function App() {
  const fileInputRef = useRef(null);
  const [originalDataUrl, setOriginalDataUrl] = useState(null);
  const [cartoonUrl, setCartoonUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingPhase, setLoadingPhase] = useState("analyzing");
  const [error, setError] = useState(null);
  const [description, setDescription] = useState(null);

  useEffect(() => {
    if (!loading) return;
    setLoadingPhase("analyzing");
    const t = window.setTimeout(() => {
      setLoadingPhase("creating");
    }, 2500);
    return () => window.clearTimeout(t);
  }, [loading]);

  const handlePickClick = () => fileInputRef.current?.click();

  const handleFileChange = useCallback(async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !file.type.startsWith("image/")) {
      setError("Please choose an image file (JPEG, PNG, or WebP).");
      return;
    }
    setError(null);
    setCartoonUrl(null);
    setDescription(null);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setOriginalDataUrl(dataUrl);
      setLoading(true);
      const res = await fetch("/api/cartoonify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: dataUrl,
          mimeType: file.type || "image/jpeg",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || `Request failed (${res.status})`);
      }
      if (!data.cartoonUrl) {
        throw new Error("No image URL in response.");
      }
      setDescription(data.description || null);
      setCartoonUrl(data.cartoonUrl);
    } catch (err) {
      setError(err?.message || "Something went wrong. Try again.");
      setCartoonUrl(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadingMessage = LOADING_PHASES[loadingPhase];

  return (
    <div className="min-h-screen bg-gradient-to-br from-bubble-cream via-white to-bubble-sky/30 relative overflow-hidden">
      <div
        className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-bubble-pink/40 blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute bottom-0 -left-16 h-80 w-80 rounded-full bg-bubble-mint/35 blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute top-1/3 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-bubble-grape/20 blur-3xl"
        aria-hidden
      />

      <div className="relative mx-auto max-w-5xl px-4 py-10 sm:py-14">
        <header className="text-center mb-10 animate-float">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-1.5 text-sm font-semibold text-bubble-grape shadow-card backdrop-blur">
            <span className="text-lg" aria-hidden>
              ✨
            </span>
            AI caricature studio
          </p>
          <h1 className="mt-4 font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-800 drop-shadow-sm">
            Cartoonify{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-bubble-pink via-bubble-grape to-bubble-sky">
              your selfie
            </span>
          </h1>
          <p className="mt-3 max-w-xl mx-auto text-slate-600 text-lg">
            Upload a photo — we study your look, then paint a bubbly animated-movie style portrait.
          </p>
        </header>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="sr-only"
          onChange={handleFileChange}
        />

        <div className="flex flex-col items-center gap-6">
          <button
            type="button"
            onClick={handlePickClick}
            disabled={loading}
            className="group relative font-display text-xl font-bold text-white px-10 py-5 rounded-[2rem] bg-gradient-to-r from-bubble-pink to-bubble-grape shadow-bubbly border-4 border-white/50 transition hover:scale-[1.02] hover:shadow-lg active:scale-[0.98] disabled:opacity-60 disabled:pointer-events-none focus:outline-none focus-visible:ring-4 focus-visible:ring-bubble-sky/60"
          >
            <span className="relative z-10 flex items-center gap-3">
              {loading ? (
                <>
                  <Spinner />
                  Working magic…
                </>
              ) : (
                <>
                  <span className="text-2xl" aria-hidden>
                    📷
                  </span>
                  Upload Photo
                </>
              )}
            </span>
          </button>

          {error && (
            <div
              className="w-full max-w-lg rounded-2xl border-2 border-red-200 bg-red-50 px-5 py-4 text-red-800 text-center"
              role="alert"
            >
              {error}
            </div>
          )}
        </div>

        {originalDataUrl && (
          <div className="mt-12 grid gap-8 sm:grid-cols-2">
            <figure className="rounded-[2rem] bg-white p-4 shadow-card border-4 border-white ring-2 ring-bubble-sky/20">
              <figcaption className="font-display font-bold text-slate-600 mb-3 text-center">
                Original
              </figcaption>
              <img
                src={originalDataUrl}
                alt="Your uploaded photo"
                className="w-full rounded-2xl object-cover aspect-square"
              />
            </figure>
            <figure className="rounded-[2rem] bg-white p-4 shadow-card border-4 border-white ring-2 ring-bubble-pink/30">
              <figcaption className="font-display font-bold text-slate-600 mb-3 text-center">
                Your caricature
              </figcaption>
              {cartoonUrl ? (
                <img
                  src={cartoonUrl}
                  alt="AI-generated cartoon caricature"
                  className="w-full rounded-2xl object-cover aspect-square bg-bubble-cream/50"
                />
              ) : loading ? (
                <div
                  className="aspect-square rounded-2xl bg-gradient-to-br from-bubble-cream via-white to-bubble-mint/20 flex flex-col items-center justify-center gap-3 text-slate-500 font-body px-4 text-center border-2 border-dashed border-bubble-mint/40"
                  role="status"
                  aria-live="polite"
                >
                  <Spinner className="h-12 w-12 border-bubble-pink/30 border-t-bubble-pink" />
                  <span className="font-display font-semibold text-slate-600 text-sm">
                    {loadingMessage}
                  </span>
                </div>
              ) : (
                <div className="aspect-square rounded-2xl bg-gradient-to-br from-bubble-cream to-bubble-sky/20 flex items-center justify-center text-slate-500 font-body px-4 text-center">
                  {error ? "Generation didn’t complete." : "Cartoon will appear here."}
                </div>
              )}
            </figure>
          </div>
        )}

        {description && !loading && (
          <p className="mt-8 text-center text-slate-600 max-w-2xl mx-auto text-sm leading-relaxed rounded-2xl bg-white/70 px-6 py-4 border border-bubble-mint/30">
            <span className="font-semibold text-slate-700">What we noticed: </span>
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

function Spinner({ className = "" }) {
  return (
    <span
      className={`inline-block h-8 w-8 shrink-0 rounded-full border-[3px] border-white/40 border-t-white animate-spin ${className}`}
      aria-hidden
    />
  );
}
