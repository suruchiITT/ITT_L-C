import { Component, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Feedback';

interface ErrorBoundaryProps {
  /** Opening another page clears the error. */
  pathname: string;
  children: ReactNode;
}

/** Keeps the rest of the app alive when one page has an unexpected error. React only offers this for classes. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate({ pathname }: ErrorBoundaryProps) {
    if (this.state.hasError && pathname !== this.props.pathname) this.setState({ hasError: false });
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <EmptyState title="This page ran into a problem" action={<Button onClick={() => window.location.reload()}>Reload the page</Button>}>
        Your saved data is safe.
      </EmptyState>
    );
  }
}
