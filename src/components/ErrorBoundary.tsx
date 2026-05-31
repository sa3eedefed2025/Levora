import React, { Component, ErrorInfo, ReactNode } from "react";

interface Props {
  children?: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div style={{ padding: "20px", color: "red", backgroundColor: "white", width: "100%", height: "100%", fontFamily: "monospace", display: "flex", flexDirection: "column" }}>
          <h2>React App Crashed</h2>
          <pre style={{ whiteSpace: "pre-wrap", overflow: "auto" }}>{this.state.error?.toString()}</pre>
          <pre style={{ whiteSpace: "pre-wrap", overflow: "auto", fontSize: "10px" }}>{this.state.error?.stack}</pre>
        </div>
      );
    }

    return this.props.children;
  }
}
