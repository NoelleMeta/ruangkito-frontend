import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null, info: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // You can also log the error to an external service here
    console.error("ErrorBoundary caught:", error, info);
    this.setState({ info });
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 24 }}>
          <h2>Terjadi kesalahan pada aplikasi</h2>
          <p>{this.state.error && this.state.error.toString()}</p>
          <details style={{ whiteSpace: "pre-wrap" }}>{this.state.info?.componentStack}</details>
          <p>Silakan refresh halaman (Ctrl+F5) untuk mencoba lagi. Jika ini tetap terjadi, restart dev server dan periksa konsol.</p>
        </div>
      );
    }
    return this.props.children;
  }
}
