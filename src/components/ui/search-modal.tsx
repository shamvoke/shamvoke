"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { FiSearch, FiX } from "react-icons/fi";
import { LuLoader } from "react-icons/lu";
import Link from "next/link"

type PagefindSubResult = {
  title: string
  url: string
  excerpt: string
}

type PagefindResult = {
  id: string
  data: () => Promise<{
    url: string
    meta: {
      title?: string
      shamthing?: string
    }
    excerpt?: string

    sub_results?: PagefindSubResult[]
  }>
}

type PagefindSearchResponse = {
  results: PagefindResult[]
}

type Pagefind = {
  search: (query: string) => Promise<PagefindSearchResponse>
}

type SearchResult = {
  url: string
  title: string
  excerpt: string
  shamthing?: string
  subResults?: PagefindSubResult[]
}

function isPagefind(value: unknown): value is Pagefind {
  return (
    typeof value === "object" &&
    value !== null &&
    "search" in value &&
    typeof value.search === "function"
  )
}

async function loadPagefind(): Promise<Pagefind> {
  const pagefind: unknown = await new Function(
    "return import('/pagefind/pagefind.js')"
  )()

  if (!isPagefind(pagefind)) {
    throw new Error("Pagefind did not expose a search function.")
  }

  return pagefind
}

function cleanUrl(url: string) {
  return url.replace(/\.html(?=#|$)/, "")
}

export default function SearchModal() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<SearchResult[]>([])
  const [searchedQuery, setSearchedQuery] = useState("")
  const [loading, setLoading] = useState(false)
  const [pagefind, setPagefind] = useState<Pagefind | null>(null)
  const [pagefindLoading, setPagefindLoading] = useState(false)
  const [searchError, setSearchError] = useState("")
  const [retryCount, setRetryCount] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  const openSearch = useCallback(() => {
    if (!pagefind) setPagefindLoading(true)
    setOpen(true)
  }, [pagefind])

  const closeSearch = useCallback(() => {
    setOpen(false)
    setQuery("")
    setResults([])
    setSearchedQuery("")
    setLoading(false)
    setSearchError("")
  }, [])

  useEffect(() => {
    if (!open || pagefind) return

    let cancelled = false

    loadPagefind()
      .then((loadedPagefind) => {
        if (!cancelled) setPagefind(loadedPagefind)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          console.error("Failed to load Pagefind:", error)
          setSearchError("Search couldn't be loaded. Please try again.")
        }
      })
      .finally(() => {
        if (!cancelled) setPagefindLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [open, pagefind, retryCount])

  useEffect(() => {
  if (!open) return

  const originalOverflow = document.body.style.overflow

  document.body.style.overflow = "hidden"

  return () => {
    document.body.style.overflow = originalOverflow
  }
}, [open])

useEffect(() => {
  if (!open) return

  const dialog = dialogRef.current
  if (!dialog) return

  const focusableElements = dialog.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
  )

  const firstElement = focusableElements[0]
  const lastElement = focusableElements[focusableElements.length - 1]

  inputRef.current?.focus()

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      closeSearch()
      return
    }

    if (event.key !== "Tab" || focusableElements.length === 0) return

    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault()
      lastElement.focus()
    }

    if (!event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault()
      firstElement.focus()
    }
  }

  window.addEventListener("keydown", handleKeyDown)
  return () => window.removeEventListener("keydown", handleKeyDown)
}, [open, closeSearch])

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      const isSearchShortcut =
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"

      if (isSearchShortcut) {
        event.preventDefault()
        openSearch()
      }
    }

  window.addEventListener("keydown", handleShortcut)
  return () => window.removeEventListener("keydown", handleShortcut)
}, [openSearch])

  useEffect(() => {
    const trimmedQuery = query.trim()

    if (!open || !trimmedQuery || !pagefind) {
      return
    }

    let cancelled = false
    const timeoutId = window.setTimeout(async () => {
      setLoading(true)
      setSearchError("")

      try {
        const search = await pagefind.search(trimmedQuery)
        const data = await Promise.all(
          search.results.slice(0, 8).map(async (result) => {
            const item = await result.data()

            return {
              url: cleanUrl(item.url),
              title: item.meta.title || "Untitled",
              shamthing: item.meta.shamthing || "",
              excerpt: item.excerpt || "",
              subResults: item.sub_results?.slice(0, 3).map((subResult) => ({
                title: subResult.title,
                url: cleanUrl(subResult.url),
                excerpt: subResult.excerpt,
              })),
            }
          })
        )

        if (!cancelled) {
          setResults(data)
          setSearchedQuery(trimmedQuery)
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Pagefind search failed:", error)
          setResults([])
          setSearchError("Search couldn't be completed. Please try again.")
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }, 150)

    return () => {
      cancelled = true
      window.clearTimeout(timeoutId)
    }
  }, [open, pagefind, query, retryCount])

  return (
    <>
      <button
        type="button"
        onClick={openSearch}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-sham transition hover:text-voke dark:text-foreground dark:hover:text-voke"
        aria-label="Search Shamvoke"
      >
        <FiSearch className="h-6 w-6 text-sham dark:text-voke" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            aria-label="Close search"
            onClick={closeSearch}
          />

          <div 
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="search-dialog-title"
          className="relative mx-auto mt-24 w-[92vw] max-w-2xl rounded-3xl border border-sham/10 bg-white p-4 shadow-2xl dark:border-voke/20 dark:bg-[#02044a]"
          >
            <h2 id="search-dialog-title" className="sr-only">
              Search Shamvoke
            </h2>
            <div className="flex items-center gap-3 rounded-2xl border border-sham/10 bg-gray-50 px-4 py-3 dark:border-voke/20 dark:bg-black/30">
              <FiSearch className="h-5 w-5 text-sham dark:text-voke" />

              <input
                ref={inputRef}
                value={query}
                onChange={(event) => {
                  const value = event.target.value
                  setQuery(value)
                  setResults([])
                  setSearchedQuery("")
                  setLoading(Boolean(value.trim() && pagefind))
                  if (pagefind || !value.trim()) setSearchError("")
                }}
                aria-label="Search Shamvoke posts"
                placeholder="Search and thou shall scroll..."
                className="w-full bg-transparent text-base text-sham outline-none placeholder:text-gray-400 dark:text-white"
              />

              {(pagefindLoading || loading) && (
                <LuLoader
                  className="h-5 w-5 animate-spin text-voke"
                  aria-label="Searching"
                />
              )}

              <button
                type="button"
                onClick={closeSearch}
                className="text-sham transition hover:text-voke dark:text-gray-300 dark:hover:text-voke"
                aria-label="Close search"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 max-h-[60vh] overflow-y-auto">
              {pagefindLoading && (
                <p
                  role="status"
                  className="px-2 py-8 text-center text-sm text-gray-500 dark:text-gray-400"
                >
                  Loading search...
                </p>
              )}

              {searchError && (
                <p
                  role="alert"
                  className="px-2 py-8 text-center text-sm text-red-600 dark:text-red-400"
                >
                  {searchError}{" "}
                  <button
                    type="button"
                    className="font-semibold underline"
                    onClick={() => {
                      setSearchError("")
                      if (!pagefind) setPagefindLoading(true)
                      setRetryCount((count) => count + 1)
                    }}
                  >
                    Retry
                  </button>
                </p>
              )}

              {!query.trim() && !pagefindLoading && !searchError && (
                <p className="px-2 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                  Search posts, Linux chaos, design thoughts, code notes, and shamthings.
                </p>
              )}

              {query.trim() &&
                pagefind &&
                !loading &&
                !searchError &&
                searchedQuery === query.trim() &&
                results.length === 0 && (
                  <p className="px-2 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                    No results found.
                  </p>
                )}

              <div className="space-y-3">
                {results.map((result) => (
                  <div
                    key={result.url}
                    className="rounded-2xl border border-transparent p-4 transition hover:border-voke/40 hover:bg-sham/5 dark:hover:bg-white/5"
                  >
                    <Link
                      href={result.url}
                      onClick={closeSearch}
                      className="block"
                    >
                      <h3 className="font-bold text-sham dark:text-white">
                        {result.title}
                      </h3>
                      <p className="mt-2 text-sm font-voke text-gray-600 dark:text-gray-300">
                        {result.shamthing}
                      </p>
                    </Link>
                    {result.subResults && result.subResults.length > 0 && (
                      <div className="mt-3 space-y-2 border-l border-voke/30 pl-3">
                        {result.subResults.map((subResult) => (
                          <Link
                            key={subResult.url}
                            href={subResult.url}
                            onClick={closeSearch}
                            className="block rounded-xl px-3 py-2 transition hover:bg-voke/10"
                          >
                            <p className="text-sm font-semibold text-sham dark:text-voke">
                              {subResult.title}
                            </p>

                            {subResult.excerpt && (
                              <p
                                className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400"
                                dangerouslySetInnerHTML={{
                                  __html: subResult.excerpt,
                                }}
                              />
                            )}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 flex justify-between px-2 text-xs text-gray-400">
              <span>Press Esc to close</span>
              <span>Stay Curious!</span>
            </div>
          </div>
        </div>
      )}
    </>
  )
}