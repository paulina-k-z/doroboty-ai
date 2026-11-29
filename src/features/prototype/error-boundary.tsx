import { Component, createRef, type ReactNode } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { SUPPORT_FORM_URL } from "./support";

type Props = { children: ReactNode };
type State = { failed: boolean };

/**
 * Recovery screen for render errors (C17 empty/recovery anatomy). Works with or without router
 * context, so it can wrap both the route outlet and the whole app. No remote reporting is added:
 * the error may contain scenario free text (React's default local console report still applies).
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };
  private heading = createRef<HTMLHeadingElement>();

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidUpdate(_props: Props, previous: State) {
    if (this.state.failed && !previous.failed) this.heading.current?.focus();
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="prototype-section error-recovery" aria-labelledby="error-recovery-title">
        <h1 id="error-recovery-title" ref={this.heading} tabIndex={-1}>
          Coś poszło nie tak
        </h1>
        <p>
          Tego widoku nie udało się wyświetlić. Twoje dane zostają w tej przeglądarce — odśwież
          stronę albo wróć na stronę główną.
        </p>
        <div className="error-recovery-actions">
          <Button type="button" onClick={() => window.location.reload()}>
            Odśwież stronę
          </Button>
          <a
            className={buttonVariants({ variant: "outline" })}
            href="#/"
            onClick={(event) => {
              event.preventDefault();
              window.location.hash = "#/";
              window.location.reload();
            }}
          >
            Strona główna
          </a>
        </div>
        <p>
          Jeśli błąd się powtarza,{" "}
          <a className="underline" href={SUPPORT_FORM_URL} target="_blank" rel="noreferrer">
            zgłoś problem
            <span className="sr-only"> (otwiera się w nowej karcie)</span>
          </a>
          . Nie wpisuj w zgłoszeniu prawdziwych danych osobowych.
        </p>
      </section>
    );
  }
}
