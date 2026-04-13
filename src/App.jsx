import { useState, useEffect, useCallback } from "react";

// ─── Constants ───────────────────────────────────────────────────────────────
const STORAGE_KEY = "liked_quotes";
const API_URL = "/api/zenquotes/api/random";

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Load liked quotes from localStorage, fallback to empty array */
function loadLikedFromStorage() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

/** Save liked quotes array to localStorage */
function saveLikedToStorage(quotes) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(quotes));
}

/** Check if a quote is already liked (by content match) */
function isQuoteLiked(likedQuotes, quote) {
  return likedQuotes.some((q) => q.quote === quote);
}

// ─── Sub-components ───────────────────────────────────────────────────────────

/** Single liked quote row in the saved section */
function LikedQuoteItem({ item }) {
  return (
    <li className="flex flex-col gap-1 bg-gray-50 hover:bg-indigo-50 border border-gray-100 hover:border-indigo-200 rounded-xl px-5 py-4 transition-colors duration-150">
      <p className="text-sm text-gray-700 leading-relaxed">"{item.quote}"</p>
      <p className="text-xs font-medium text-indigo-400">— {item.author}</p>
    </li>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function App() {
  // ── State ──
  const [quote, setQuote] = useState("");
  const [author, setAuthor] = useState("");
  const [loading, setLoading] = useState(false);
  const [likedQuotes, setLikedQuotes] = useState(loadLikedFromStorage);

  // ── Persist liked quotes to localStorage whenever they change ──
  useEffect(() => {
    saveLikedToStorage(likedQuotes);
  }, [likedQuotes]);

  // ── Fetch a quote from the API ──
  // Wrapped in useCallback so it has a stable reference and can be safely
  // listed in useEffect dependency arrays without triggering infinite loops.
  const fetchQuote = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(API_URL);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0 && data[0].q) {
            setQuote(data[0].q);
            setAuthor((data[0].a || "Unknown").replace(", type.fit", ""));
            return;
          }
        }

        const fallbackRes = await fetch("https://dummyjson.com/quotes/random");
        if (!fallbackRes.ok) throw new Error("HTTP error: " + fallbackRes.status);
        const fallbackData = await fallbackRes.json();
        if (fallbackData.quote) {
          setQuote(fallbackData.quote);
          setAuthor(fallbackData.author || "Unknown");
      } else {
        throw new Error("Invalid response format");
      }
    } catch (error) {
      console.error("Fetch error:", error);
      setQuote("Could not load a quote. Please check your connection.");
      setAuthor("");
    } finally {
      setLoading(false);
    }
  }, []); // no external deps — API_URL is a module-level constant

  // ── Load a quote on app start ──
  useEffect(() => {
    fetchQuote();
  }, [fetchQuote]); // ✅ fetchQuote is stable (useCallback), so this only runs once

  // ── Toggle like / unlike for the current quote ──
  function handleLike() {
    if (!quote) return;

    if (isQuoteLiked(likedQuotes, quote)) {
      // Unlike: remove it
      setLikedQuotes((prev) => prev.filter((q) => q.quote !== quote));
    } else {
      // Like: add it (no duplicates because we check first)
      setLikedQuotes((prev) => [...prev, { quote, author }]);
    }
  }

  const liked = isQuoteLiked(likedQuotes, quote);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50 to-white flex flex-col">

      {/* ── Header ── */}
      <header className="py-5 px-6 border-b border-gray-100 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-indigo-500 text-lg">✦</span>
            <h1 className="text-lg font-bold tracking-tight text-gray-800">
              Daily Motivation
            </h1>
          </div>
          {/* Liked count badge */}
          <span className="inline-flex items-center gap-1.5 bg-rose-50 text-rose-500 text-xs font-semibold px-3 py-1.5 rounded-full border border-rose-100">
            ❤️ {likedQuotes.length} saved
          </span>
        </div>
      </header>

      {/* ── Main ── */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-14">
        <div className="w-full max-w-xl">

          {/* Quote card */}
          <div className="bg-white rounded-2xl shadow-md border border-gray-100/80 p-8 mb-5 relative overflow-hidden">
            {/* Decorative background accent */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-bl-full opacity-60 pointer-events-none" />

            {loading ? (
              <div className="flex flex-col items-center justify-center h-36 gap-3">
                <div className="w-7 h-7 border-2 border-indigo-200 border-t-indigo-500 rounded-full animate-spin" />
                <p className="text-sm text-gray-400 tracking-wide">Fetching inspiration...</p>
              </div>
            ) : (
              <>
                <span className="text-6xl text-indigo-200 font-serif leading-none select-none block -mb-2">
                  "
                </span>
                <p className="text-gray-800 text-lg leading-relaxed mt-2 mb-1 font-medium">
                  {quote}
                </p>
                <div className="flex justify-end -mt-2 mb-2">
                  <span className="text-6xl text-indigo-200 font-serif leading-none select-none">
                    "
                  </span>
                </div>
                {author && (
                  <div className="flex items-center gap-2">
                    <div className="h-px flex-1 bg-gray-100" />
                    <p className="text-sm text-indigo-400 font-semibold">
                      {author}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex gap-3">
            {/* New Quote button */}
            <button
              onClick={fetchQuote}
              disabled={loading}
              className="flex-1 py-3 px-5 rounded-xl bg-indigo-600 text-white text-sm font-semibold
                         hover:bg-indigo-700 active:scale-95 transition-all duration-150 shadow-sm
                         disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Loading..." : "✦ New Quote"}
            </button>

            {/* Like / Unlike button */}
            <button
              onClick={handleLike}
              disabled={loading || !quote}
              title={liked ? "Unlike this quote" : "Like this quote"}
              className={`py-3 px-5 rounded-xl border text-sm font-semibold transition-all duration-150
                          active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm
                          ${
                            liked
                              ? "bg-rose-50 border-rose-200 text-rose-500 hover:bg-rose-100"
                              : "bg-white border-gray-200 text-gray-500 hover:border-indigo-200 hover:text-indigo-500 hover:bg-indigo-50"
                          }`}
            >
              {liked ? "❤️ Liked" : "🤍 Like"}
            </button>
          </div>
        </div>
      </main>

      {/* ── Liked Quotes Section ── */}
      {likedQuotes.length > 0 && (
        <aside className="border-t border-gray-100 bg-white/70 backdrop-blur-sm px-4 py-10">
          <div className="max-w-xl mx-auto">
            <div className="flex items-center gap-3 mb-5">
              <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                Saved Quotes
              </h2>
              <span className="bg-indigo-100 text-indigo-500 text-xs font-bold px-2 py-0.5 rounded-full">
                {likedQuotes.length}
              </span>
            </div>
            <ul className="space-y-3">
              {likedQuotes.map((item) => (
                <LikedQuoteItem key={`${item.author}-${item.quote.slice(0, 20)}`} item={item} />
              ))}
            </ul>
          </div>
        </aside>
      )}
    </div>
  );
}

