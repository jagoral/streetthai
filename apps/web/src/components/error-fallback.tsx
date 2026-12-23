import { Component, type ReactNode } from "react";

export interface ErrorFallbackProps {
  /** Stands in for `children` once one of them has failed. */
  fallback: ReactNode;
  children: ReactNode;
}

interface ErrorFallbackState {
  readonly hasFailed: boolean;
}

/** Keeps an error in one part of a screen from replacing the whole app. */
export class ErrorFallback extends Component<ErrorFallbackProps, ErrorFallbackState> {
  static getDerivedStateFromError(): ErrorFallbackState {
    return { hasFailed: true };
  }

  override state: ErrorFallbackState = { hasFailed: false };

  override render() {
    return this.state.hasFailed ? this.props.fallback : this.props.children;
  }
}
