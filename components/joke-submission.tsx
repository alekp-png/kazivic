import { Check, CircleHelp, PenLine, X } from "lucide-react"
import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { readDraft, saveDraft, type Draft } from "@/lib/daily-game"

const emptyDraft: Draft = { text: "", category: "" }
const submissionCategories = ["Виц", "Фора"] as const

export function JokeSubmission() {
  const [draft, setDraft] = useState(emptyDraft)
  const [status, setStatus] = useState("")

  function submitDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = draft.text.trim()
    if (!text || !submissionCategories.some((category) => category === draft.category)) {
      setStatus("Внеси текст и ознака.")
      return
    }
    setStatus(
      saveDraft({ text, category: draft.category })
        ? "Нацртот е зачуван на овој уред."
        : "Прелистувачот не дозволи зачувување."
    )
  }

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) {
          const saved = readDraft()
          setDraft(saved ? { ...saved, category: saved.category && !submissionCategories.some((category) => category === saved.category) ? "Виц" : saved.category } : emptyDraft)
          setStatus("")
        }
      }}
    >
      <DialogTrigger render={<Button lang="mk" variant="ghost" size="icon" aria-label="Кажи ни виц" title="Кажи ни виц" />}>
        <PenLine aria-hidden="true" />
      </DialogTrigger>
      <DialogContent
        lang="mk"
        className="max-h-[calc(100%-2rem)] overflow-y-auto sm:max-w-lg"
        showCloseButton={false}
      >
        <DialogHeader className="text-center">
          <DialogTitle>Кажи ни виц</DialogTitle>
          <DialogClose
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute top-2 right-2"
                aria-label="Затвори"
              />
            }
          >
            <X aria-hidden="true" />
          </DialogClose>
        </DialogHeader>
        <form className="submission" onSubmit={submitDraft}>
          <label>
            Виц
            <Textarea
              value={draft.text}
              required
              rows={5}
              maxLength={1600}
              onChange={(event) => setDraft({ ...draft, text: event.target.value })}
            />
          </label>
          <label>
            Категорија
            <NativeSelect
              className="w-full"
              value={draft.category}
              required
              onChange={(event) => setDraft({ ...draft, category: event.target.value })}
            >
              <NativeSelectOption value="" disabled>
                Избери категорија
              </NativeSelectOption>
              {submissionCategories.map((category) => (
                <NativeSelectOption key={category}>{category}</NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          <DialogDescription className="draft-note">
            <CircleHelp aria-hidden="true" /> Оваа верзија чува нацрти на уредот.
          </DialogDescription>
          <Button type="submit">
            <Check aria-hidden="true" /> Зачувај нацрт
          </Button>
        </form>
        <p className="modal-status" role="status">{status}</p>
      </DialogContent>
    </Dialog>
  )
}
