"use client";
import { Button, Panel } from "@/components/ui";
export default function ErrorBoundary({ reset }: { reset: () => void }) {
  return (
    <Panel title="Page unavailable">
      <p role="alert">Something interrupted this page.</p>
      <Button onClick={reset}>Try again</Button>
    </Panel>
  );
}
