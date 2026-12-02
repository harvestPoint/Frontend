// Limite de erro: se um pedaço da tela (ex.: o mapa) quebrar, mostra um aviso no lugar dele
// em vez de deixar a página inteira em branco.
import { Component, type ErrorInfo, type ReactNode } from 'react';

type Props = { children: ReactNode; titulo?: string; altura?: number | string };
type Estado = { erro: Error | null };

export default class LimiteErro extends Component<Props, Estado> {
  state: Estado = { erro: null };
  static getDerivedStateFromError(erro: Error): Estado { return { erro }; }
  componentDidCatch(erro: Error, info: ErrorInfo) { console.error('[LimiteErro]', erro, info.componentStack); }
  render() {
    if (!this.state.erro) return this.props.children;
    return (
      <div role="alert" style={{ display: 'grid', placeItems: 'center', alignContent: 'center', gap: 6, height: this.props.altura ?? 220, padding: 20, textAlign: 'center', background: 'var(--hp-surface-2)', color: 'var(--hp-text-2)', borderRadius: 'inherit', fontSize: 13 }}>
        <span className="hp-ic" aria-hidden="true" style={{ fontSize: 28 }}>map</span>
        <b style={{ color: 'var(--hp-text)' }}>{this.props.titulo ?? 'Não foi possível mostrar esta parte da tela.'}</b>
        <button type="button" onClick={() => this.setState({ erro: null })} style={{ marginTop: 4, height: 32, padding: '0 12px', border: '1px solid var(--hp-input-border)', borderRadius: 8, background: 'var(--hp-surface)', color: 'var(--hp-text)', cursor: 'pointer' }}>Tentar de novo</button>
      </div>
    );
  }
}
