import React, { useEffect, useState } from "react";
import { MessageCircle, ExternalLink, ArrowLeft, Megaphone } from "lucide-react";
import { listAnunciosAtivos, registrarAnuncio, linkAnuncio } from "../lib/api";

/* Card visual do anúncio. Usado no app e na prévia do painel.
   Fica bem separado do restante da tela e, antes de abrir o WhatsApp/site,
   pede uma confirmação deixando claro que NÃO é a loja (evita o cliente
   achar que está falando com a lanchonete). */
export function AnuncioCard({ anuncio, loja, onAbrir }) {
  const a = anuncio;
  const whats = a.destino !== "site";
  const quem = (a.anunciante || "").trim() || "o anunciante";
  const daLoja = (loja || "").trim() ? `da ${loja.trim()}` : "da loja";
  const [confirmando, setConfirmando] = useState(false);

  return (
    <div className="pt-2">
      {/* Divisor: deixa claro que daqui para baixo não é do pedido */}
      <div className="flex items-center gap-3 mb-2">
        <span className="h-px flex-1 bg-graph" />
        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-mut flex items-center gap-1.5">
          <Megaphone size={11} /> Publicidade
        </span>
        <span className="h-px flex-1 bg-graph" />
      </div>

      <div className="rounded-2xl border border-dashed border-mut/40 bg-[#1b1b1f] overflow-hidden">
        <div className="px-4 py-2 bg-ink/60 border-b border-graph">
          <p className="text-[11px] font-bold text-mut">
            Anúncio de parceiro · <span className="text-cream">não é {daLoja}</span>
          </p>
        </div>

        {a.imagem_url && <img src={a.imagem_url} alt="" className="w-full max-h-64 object-cover" />}

        <div className="p-4 space-y-2">
          {a.titulo && <p className="font-black text-lg leading-tight">{a.titulo}</p>}
          {a.texto && <p className="text-sm text-mut whitespace-pre-line">{a.texto}</p>}

          {!confirmando ? (
            <>
              <button
                type="button"
                onClick={() => setConfirmando(true)}
                className="mt-1 w-full py-3 rounded-xl border-2 border-cream/70 text-cream font-black flex items-center justify-center gap-2 hover:bg-cream hover:text-ink active:scale-[0.98] transition"
              >
                {whats ? <MessageCircle size={18} /> : <ExternalLink size={18} />}
                {a.botao_texto || "Clique aqui e saiba mais"}
              </button>
              <p className="text-[11px] text-mut text-center">
                {whats ? `Abre o WhatsApp de ${quem}` : `Abre o site de ${quem}`}
              </p>
            </>
          ) : (
            <div className="mt-1 rounded-xl bg-ink border border-mustard/50 p-3 space-y-3">
              <p className="text-sm">
                Você vai sair do app e falar com <b className="text-mustard">{quem}</b>, um parceiro.
              </p>
              <p className="text-xs text-mut">
                Para pedir ou tirar dúvidas sobre o seu lanche, continue aqui no app {daLoja}.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setConfirmando(false)}
                  className="py-2.5 rounded-xl bg-graph font-bold flex items-center justify-center gap-1.5 text-sm">
                  <ArrowLeft size={15} /> Voltar
                </button>
                <button type="button" onClick={() => { setConfirmando(false); onAbrir && onAbrir(); }}
                  className="py-2.5 rounded-xl bg-mustard text-ink font-black text-sm">
                  Continuar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* Espaço de anúncio em uma posição do app ("acompanhamento" ou "cardapio").
   Escolhe um anúncio ativo, conta 1 visualização por sessão e conta os cliques
   (só quando o cliente confirma). Sem anúncio (ou sem tabela) não mostra nada. */
export default function AnuncioSlot({ posicao, loja = "", className = "" }) {
  const [anuncio, setAnuncio] = useState(null);

  useEffect(() => {
    let vivo = true;
    listAnunciosAtivos(posicao)
      .then((lista) => {
        const validos = lista.filter((a) => linkAnuncio(a));
        if (!vivo || validos.length === 0) return;
        const a = validos[Math.floor(Math.random() * validos.length)];
        setAnuncio(a);
        // 1 visualização por anúncio por sessão (não infla com recarregamentos)
        let contar = true;
        try {
          const k = `anuncio_vis_${a.id}_${posicao}`;
          if (sessionStorage.getItem(k)) contar = false;
          else sessionStorage.setItem(k, "1");
        } catch (_) {}
        if (contar) registrarAnuncio(a.id, "visualizacao");
      })
      .catch(() => {});
    return () => { vivo = false; };
  }, [posicao]);

  if (!anuncio) return null;

  const abrir = () => {
    registrarAnuncio(anuncio.id, "clique");
    window.open(linkAnuncio(anuncio), "_blank", "noopener");
  };

  return (
    <div className={className}>
      <AnuncioCard anuncio={anuncio} loja={loja} onAbrir={abrir} />
    </div>
  );
}
