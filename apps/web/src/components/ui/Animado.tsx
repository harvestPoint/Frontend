// Entrada animada com GSAP: os blocos da tela sobem e aparecem em sequência.
// <Animado> não cria caixa no layout (display: contents), então não mexe em grid/gap da página.
// Dentro dele, elementos com [data-gsap="barra"] crescem de baixo e [data-gsap="faixa"] da esquerda.
// Respeita "reduzir movimento" do sistema.
import { useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);

export default function Animado({ children, chave }: { children: ReactNode; chave?: unknown }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const blocos = Array.from(el.children);
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    if (blocos.length) tl.from(blocos, { y: 18, autoAlpha: 0, duration: 0.55, stagger: 0.07, clearProps: 'transform,opacity,visibility' });
    const barras = el.querySelectorAll('[data-gsap="barra"]');
    if (barras.length) tl.from(barras, { scaleY: 0, transformOrigin: '50% 100%', duration: 0.6, stagger: 0.03, clearProps: 'transform' }, 0.15);
    const faixas = el.querySelectorAll('[data-gsap="faixa"]');
    if (faixas.length) tl.from(faixas, { scaleX: 0, transformOrigin: '0% 50%', duration: 0.7, stagger: 0.05, clearProps: 'transform' }, 0.2);
    // fitas de fluxo (Sankey) saem da esquerda, uma após a outra
    const fitas = el.querySelectorAll('[data-gsap="fita"]');
    if (fitas.length) tl.from(fitas, { scaleX: 0, opacity: 0, transformOrigin: '0% 50%', duration: 0.9, stagger: 0.08, ease: 'power2.out', clearProps: 'transform,opacity' }, 0.25);
    // arcos de rosca (pathLength=100) crescem um após o outro
    const aneis = el.querySelectorAll('[data-gsap="anel"]');
    aneis.forEach((a, k) => { const fim = (a as SVGElement).style.strokeDasharray; tl.fromTo(a, { strokeDasharray: '0 100' }, { strokeDasharray: fim, duration: 0.8, ease: 'power2.out' }, 0.25 + k * 0.12); });
    // linhas de gráfico com pathLength="1" se desenham da esquerda para a direita
    const linhas = el.querySelectorAll('[pathLength="1"], [pathlength="1"]');
    if (linhas.length) tl.fromTo(linhas, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' }, 0.2);
  }, { scope: ref, dependencies: [chave], revertOnUpdate: true });
  return <div ref={ref} style={{ display: 'contents' }}>{children}</div>;
}
