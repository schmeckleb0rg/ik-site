"use client";

import { useState, useRef, useEffect } from "react";

interface LocationResult {
  display: string;
  lat: number;
  lng: number;
  type: string;
}

interface LocationSearchProps {
  value: string;
  lat: number | null;
  lng: number | null;
  onChange: (location: string, lat: number | null, lng: number | null) => void;
  inputStyle: React.CSSProperties;
}

const PREFERRED_TYPES = new Set(["city", "town", "village", "hamlet", "municipality", "administrative", "suburb"]);

function typeLabel(type: string): string {
  const labels: Record<string, string> = {
    city: "City", town: "Town", village: "Village", hamlet: "Hamlet",
    municipality: "Municipality", administrative: "Region", suburb: "Suburb",
    state: "State", county: "County", country: "Country",
  };
  return labels[type] || "";
}

// Simple client-side cache to avoid re-fetching
const searchCache = new Map<string, LocationResult[]>();

export default function LocationSearch({ value, lat, lng, onChange, inputStyle }: LocationSearchProps) {
  const [query, setQuery] = useState(value);
  const [results, setResults] = useState<LocationResult[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [confirmed, setConfirmed] = useState(lat != null && lng != null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(value);
    setConfirmed(lat != null && lng != null);
  }, [value, lat, lng]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  interface NominatimResult {
    display_name: string;
    lat: string;
    lon: string;
    type?: string;
    class?: string;
    importance?: number;
    address?: {
      city?: string; town?: string; village?: string;
      state?: string; country?: string;
      county?: string; municipality?: string;
    };
  }

  function parseResults(data: NominatimResult[]): LocationResult[] {
    return data.map((r) => {
      const addr = r.address || {};
      const city = addr.city || addr.town || addr.village || addr.municipality || "";
      const parts = [city, addr.state || addr.county || "", addr.country].filter(Boolean);
      const display = parts.length > 0 ? parts.join(", ") : r.display_name.split(",").slice(0, 3).join(",").trim();
      return {
        display,
        lat: parseFloat(r.lat),
        lng: parseFloat(r.lon),
        type: r.type || "",
      };
    });
  }

  async function handleSearch(q: string) {
    setQuery(q);
    // Mark as unconfirmed when user edits (coordinates cleared on blur/save)
    if (confirmed) {
      setConfirmed(false);
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (q.length < 2) {
      setResults([]);
      setShowDropdown(false);
      return;
    }

    // Check cache
    const cacheKey = q.toLowerCase().trim();
    if (searchCache.has(cacheKey)) {
      const cached = searchCache.get(cacheKey)!;
      setResults(cached);
      setShowDropdown(cached.length > 0);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      setShowDropdown(true);
      try {
        // Use server-side proxy to avoid browser CORS/User-Agent issues
        const [cityRes, broadRes] = await Promise.all([
          fetch(`/api/geocode?q=${encodeURIComponent(q)}&limit=5&featuretype=city`),
          fetch(`/api/geocode?q=${encodeURIComponent(q)}&limit=8`),
        ]);

        const [cityData, broadData] = await Promise.all([cityRes.json(), broadRes.json()]);

        const cityResults = parseResults(cityData);
        const broadResults = parseResults(broadData);

        // Merge: cities first, then broader results, deduplicated
        const all = [...cityResults, ...broadResults];

        // Sort: preferred types first
        all.sort((a, b) => {
          const aP = PREFERRED_TYPES.has(a.type) ? 0 : 1;
          const bP = PREFERRED_TYPES.has(b.type) ? 0 : 1;
          return aP - bP;
        });

        // Deduplicate by display name
        const seen = new Set<string>();
        const unique = all.filter((r) => {
          if (seen.has(r.display)) return false;
          seen.add(r.display);
          return true;
        }).slice(0, 8);

        searchCache.set(cacheKey, unique);
        setResults(unique);
        setShowDropdown(unique.length > 0);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 400);
  }

  function handleSelect(result: LocationResult) {
    setQuery(result.display);
    setShowDropdown(false);
    setConfirmed(true);
    onChange(result.display, result.lat, result.lng);
  }

  function handleClear() {
    setQuery("");
    setConfirmed(false);
    setResults([]);
    onChange("", null, null);
  }

  const hasText = query.trim().length > 0;

  return (
    <div ref={containerRef} style={{ position: "relative" }}>
      <input
        style={{
          ...inputStyle,
          borderColor: hasText && !confirmed ? "rgba(255,180,0,0.5)" : undefined,
        }}
        value={query}
        onChange={(e) => handleSearch(e.target.value)}
        onFocus={() => { if (results.length > 0) setShowDropdown(true); }}
        onBlur={() => {
          // If user typed but never confirmed, clear coordinates after a short delay
          // (delay allows dropdown click to register first)
          setTimeout(() => {
            if (!confirmed && hasText && (lat != null || lng != null)) {
              onChange(query, null, null);
            }
          }, 300);
        }}
        placeholder="Search for a city or location..."
      />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 3 }}>
        {confirmed && lat != null && lng != null ? (
          <span style={{ fontSize: 11, color: "rgba(100,200,100,0.7)" }}>
            Confirmed: {lat.toFixed(4)}, {lng.toFixed(4)}
          </span>
        ) : hasText ? (
          <span style={{ fontSize: 11, color: "rgba(255,180,0,0.7)" }}>
            Select a location from the dropdown to confirm coordinates
          </span>
        ) : (
          <span style={{ fontSize: 11, color: "rgba(255,255,255,0.25)" }}>
            Type to search, then select a result
          </span>
        )}
        {hasText && (
          <button
            type="button"
            onClick={handleClear}
            style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", background: "none", border: "none", cursor: "pointer", padding: "2px 4px" }}
          >
            Clear
          </button>
        )}
      </div>
      {showDropdown && (
        <div style={{
          position: "absolute",
          top: "100%",
          left: 0,
          right: 0,
          zIndex: 100,
          background: "#1a2035",
          border: "1px solid rgba(255,255,255,0.15)",
          borderRadius: 8,
          marginTop: 4,
          maxHeight: 280,
          overflowY: "auto",
          boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
        }}>
          {loading && (
            <div style={{ padding: "10px 14px", fontSize: 13, color: "rgba(255,255,255,0.4)" }}>
              Searching...
            </div>
          )}
          {results.map((r, i) => {
            const label = typeLabel(r.type);
            return (
              <button
                key={i}
                type="button"
                onClick={() => handleSelect(r)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  width: "100%",
                  textAlign: "left",
                  padding: "10px 14px",
                  fontSize: 14,
                  color: "#fff",
                  background: "transparent",
                  border: "none",
                  borderBottom: i < results.length - 1 ? "1px solid rgba(255,255,255,0.06)" : "none",
                  cursor: "pointer",
                  gap: 8,
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.08)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                <span>{r.display}</span>
                {label && (
                  <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", flexShrink: 0 }}>
                    {label}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
