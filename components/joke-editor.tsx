"use client"

import { PencilLine, Plus, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useRef, useState, useSyncExternalStore, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import {
  readCatalog,
  catalogTags,
  getCatalogEntries,
  readServerCatalog,
  saveCatalogEntry,
  subscribeCatalog,
  usesProjectCatalog,
  type CatalogEntry,
  type JokeText,
} from "@/lib/joke-catalog"

const blank: JokeText = { text: "", tag: "Фора" }

export function JokeEditor({ entries }: { entries: CatalogEntry[] }) {
  const edits = useSyncExternalStore(
    subscribeCatalog,
    readCatalog,
    readServerCatalog
  )
  const [selection, setSelection] = useState<string | null>(null)
  const [draft, setDraft] = useState(blank)
  const [status, setStatus] = useState("")
  const [saving, setSaving] = useState(false)
  const [lastDeleted, setLastDeleted] = useState<CatalogEntry | null>(null)
  const undoButton = useRef<HTMLButtonElement>(null)
  const catalogEntries = getCatalogEntries(entries, edits)
  const catalog = [
    ...catalogEntries.filter((entry) => entry.id.startsWith("local-")).reverse(),
    ...catalogEntries.filter((entry) => !entry.id.startsWith("local-")),
  ]

  function edit(id: string, entry: JokeText) {
    setDraft(entry)
    setStatus("")
    setSelection(id)
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selection || !draft.text.trim() || saving) return
    const id = selection === "new" ? `local-${crypto.randomUUID()}` : selection
    setSaving(true)
    const saved = await saveCatalogEntry(id, draft)
    setSaving(false)
    if (saved) setSelection(null)
    setStatus(saved ? "Зачувано." : "Не успеа зачувувањето. Пробај повторно.")
  }

  async function remove(entry: CatalogEntry, deleted: boolean) {
    if (saving) return
    setSaving(true)
    const saved = await saveCatalogEntry(entry.id, entry, deleted)
    setSaving(false)
    if (!saved) {
      setStatus("Не успеа промената. Пробај повторно.")
      return
    }
    setSelection(null)
    setLastDeleted(deleted ? entry : null)
    setStatus(deleted ? "Вицот е избришан." : "Вицот е вратен.")
    if (deleted) window.requestAnimationFrame(() => undoButton.current?.focus())
  }

  function form(entry?: CatalogEntry) {
    return (
      <form className="catalog-form" onSubmit={save}>
        <label>
          Текст
          <Textarea
            value={draft.text}
            onChange={(event) =>
              setDraft({ ...draft, text: event.target.value })
            }
            required
            rows={4}
          />
        </label>
        <label>
          Ознака
          <NativeSelect
            className="w-full"
            value={draft.tag}
            onChange={(event) => {
              const tag = catalogTags.find(
                (category) => category === event.target.value
              )
              if (tag) setDraft({ ...draft, tag })
            }}
          >
            {catalogTags.map((tag) => (
              <NativeSelectOption key={tag} value={tag}>
                {tag}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </label>
        <div className="catalog-actions">
          {entry && (
            <Button
              type="button"
              variant="destructive"
              className="mr-auto"
              disabled={saving}
              onClick={() => void remove(entry, true)}
            >
              <Trash2 aria-hidden="true" /> Избриши
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => setSelection(null)}
          >
            Откажи
          </Button>
          <Button type="submit" disabled={saving || !draft.text.trim()}>
            Зачувај
          </Button>
        </div>
      </form>
    )
  }

  return (
    <section className="catalog" aria-labelledby="catalog-title">
      <div className="catalog-header">
        <div>
          <h1 id="catalog-title">Вицеви</h1>
          <p>{usesProjectCatalog ? "Промените се зачувуваат во проектот." : "Промените се зачувуваат во овој прелистувач."}</p>
        </div>
        <Button
          type="button"
          onClick={() => edit("new", blank)}
          disabled={saving}
        >
          <Plus aria-hidden="true" /> Додај виц
        </Button>
      </div>
      <div className="catalog-status flex items-center gap-2">
        <p role="status">{status}</p>
        {lastDeleted && (
          <Button
            ref={undoButton}
            type="button"
            variant="link"
            size="sm"
            disabled={saving}
            onClick={() => void remove(lastDeleted, false)}
          >
            Врати
          </Button>
        )}
      </div>
      {selection === "new" && (
        <Card className="catalog-new">
          <CardContent>{form()}</CardContent>
        </Card>
      )}
      <ul className="catalog-list">
        {catalog.map((entry) => (
          <li key={entry.id} data-catalog-id={entry.id}>
            <Card>
              <CardContent>
                {selection === entry.id ? (
                  form(entry)
                ) : (
                  <>
                    <div className="catalog-row">
                      <Badge variant={entry.tag === "Disabled" ? "destructive" : "secondary"}>{entry.tag}</Badge>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Уреди виц"
                        disabled={saving}
                        onClick={() => edit(entry.id, entry)}
                      >
                        <PencilLine aria-hidden="true" />
                      </Button>
                    </div>
                    <p className="catalog-text">{entry.text}</p>
                  </>
                )}
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  )
}
