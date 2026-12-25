import { Component, type ReactNode } from "react";
import { appReady } from "./opening";

export class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    appReady();
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="mx-auto max-w-md p-6 pt-20" role="alert">
        <h1 className="text-2xl font-bold">
          The app could not open your records
        </h1>
        <p className="mt-2 text-soft">
          Nothing was deleted. Private browsing or full storage can cause this.
          Close the app, free up some space, then open it again.
        </p>
        <button
          type="button"
          onClick={() => location.reload()}
          className="mt-5 h-12 rounded-full bg-collar px-6 font-bold text-collar-ink"
        >
          Reload
        </button>
      </main>
    );
  }
}
