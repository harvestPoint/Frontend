// Mostrado só no instante em que uma tela ainda está chegando (primeira visita, antes do pré-carregamento).
// Barra fina no topo + esqueleto com a forma da página, para não "piscar" uma tela vazia.
export default function CarregandoTela() {
  return (
    <div className="hp-carregando-tela" role="status" aria-live="polite" aria-busy="true">
      <span className="hp-carregando-barra" aria-hidden="true" />
      <span className="hp-sr">Carregando a tela...</span>
      <div className="hp-carregando-cab" aria-hidden="true"><i /><i /></div>
      <div className="hp-carregando-cartoes" aria-hidden="true">{[0, 1, 2, 3].map((k) => <i key={k} />)}</div>
      <div className="hp-carregando-bloco" aria-hidden="true" />
    </div>
  );
}
