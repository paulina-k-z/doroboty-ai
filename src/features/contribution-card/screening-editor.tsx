import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { defaultScreening, type OfferCriterion, type OfferScreening } from "./model";

function newCriterion(question: 0 | 1): OfferCriterion {
  return { id: crypto.randomUUID(), question, label: "", checks: "", interviewQuestion: "" };
}

/** Job editor section: questions for candidates and answer criteria (technical person). */
export function ScreeningEditor({
  value,
  onChange,
}: {
  value: OfferScreening | undefined;
  onChange: (next: OfferScreening | undefined) => void;
}) {
  if (!value)
    return (
      <section className="contribution-editor" aria-labelledby="screening-title">
        <h2 id="screening-title">Pytania do kandydatów i kryteria odpowiedzi</h2>
        <p>
          Osoba techniczna może dodać 1–2 pytania, po których rozpozna samodzielną pracę, i do
          każdego kryteria, czyli informacje, które powinny paść w odpowiedzi. Kandydaci wskażą
          projekt i odpowiedzą na te pytania, a rekruter zobaczy ocenę każdego kryterium.
        </p>
        <div className="record-actions">
          <Button
            type="button"
            variant="outline"
            onClick={() => onChange({ questions: [""], criteria: [newCriterion(0)] })}
          >
            <Plus aria-hidden="true" />
            Dodaj pytania i kryteria
          </Button>
          <Button type="button" variant="outline" onClick={() => onChange(defaultScreening())}>
            Wstaw przykładowy zestaw (Apply)
          </Button>
        </div>
      </section>
    );

  const set = (patch: Partial<OfferScreening>) => onChange({ ...value, ...patch });
  const setCriterion = (id: string, patch: Partial<OfferCriterion>) =>
    set({ criteria: value.criteria.map((c) => (c.id === id ? { ...c, ...patch } : c)) });
  const removeQuestion = (index: 0 | 1) =>
    set({
      questions: value.questions.filter((_, i) => i !== index),
      criteria: value.criteria
        .filter((c) => c.question !== index)
        .map((c) => ({ ...c, question: 0 as const })),
    });

  return (
    <section className="contribution-editor" aria-labelledby="screening-title">
      <h2 id="screening-title">Pytania do kandydatów i kryteria odpowiedzi</h2>
      <p className="screening-hint">
        Zmiany dotyczą nowych aplikacji. Wysłane aplikacje zachowują pytania i kryteria z chwili
        wysłania.
      </p>
      {value.questions.map((question, qi) => {
        const index = qi as 0 | 1;
        const criteria = value.criteria.filter((c) => c.question === index);
        return (
          <fieldset key={index} className="contribution-editor-question">
            <legend>Pytanie {index + 1}</legend>
            <label className="field">
              <span>Treść pytania do kandydata</span>
              <Textarea
                rows={2}
                maxLength={300}
                value={question}
                placeholder="np. Skąd wiesz, że ludzie z tego korzystają, a nie tylko mają dostęp?"
                onChange={(e) =>
                  set({
                    questions: value.questions.map((q, i) => (i === index ? e.target.value : q)),
                  })
                }
              />
            </label>
            <h3 className="contribution-editor-subtitle">Kryteria odpowiedzi</h3>
            {criteria.length === 0 && (
              <p className="screening-hint">Dodaj co najmniej jedno kryterium do tego pytania.</p>
            )}
            <ol className="contribution-editor-criteria">
              {criteria.map((c, ci) => (
                <li key={c.id}>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <label className="field">
                      <span>Kryterium {ci + 1}</span>
                      <Input
                        maxLength={300}
                        value={c.label}
                        placeholder="np. Własne działanie"
                        onChange={(e) => setCriterion(c.id, { label: e.target.value })}
                      />
                    </label>
                    <label className="field">
                      <span>Co AI sprawdza w odpowiedzi</span>
                      <Input
                        maxLength={300}
                        value={c.checks}
                        placeholder="np. Czy opisuje, co zrobił sam"
                        onChange={(e) => setCriterion(c.id, { checks: e.target.value })}
                      />
                    </label>
                    <label className="field">
                      <span>Pytanie na rozmowę, gdy brakuje</span>
                      <Input
                        maxLength={300}
                        value={c.interviewQuestion}
                        placeholder="np. Co w tym było Twoje?"
                        onChange={(e) => setCriterion(c.id, { interviewQuestion: e.target.value })}
                      />
                    </label>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => set({ criteria: value.criteria.filter((x) => x.id !== c.id) })}
                  >
                    <Trash2 aria-hidden="true" />
                    Usuń kryterium {ci + 1} z pytania {index + 1}
                  </Button>
                </li>
              ))}
            </ol>
            <div className="record-actions">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={value.criteria.length >= 10}
                onClick={() => set({ criteria: [...value.criteria, newCriterion(index)] })}
              >
                <Plus aria-hidden="true" />
                Dodaj kryterium do pytania {index + 1}
              </Button>
              {value.questions.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeQuestion(index)}
                >
                  Usuń pytanie {index + 1}
                </Button>
              )}
            </div>
          </fieldset>
        );
      })}
      <div className="record-actions">
        {value.questions.length < 2 && (
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              set({
                questions: [...value.questions, ""],
                criteria: [...value.criteria, newCriterion(1)],
              })
            }
          >
            <Plus aria-hidden="true" />
            Dodaj drugie pytanie
          </Button>
        )}
        <Button type="button" variant="ghost" onClick={() => onChange(undefined)}>
          Usuń pytania z oferty
        </Button>
      </div>
    </section>
  );
}
