import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  LayoutDashboard, Boxes, Truck, Plus, Minus, Trash2, Lock, Unlock, Check,
  ArrowLeft, Phone, Flame, Package, ClipboardList, TrendingUp,
  ListChecks, X, Printer, ShoppingBag, LogOut, Settings, Copy, Palette,
  Archive, History, ChevronDown, ChevronUp, ChevronRight, Calendar, Wallet,
  Image as ImageIcon, Upload, Bell, MapPin, Clock, MessageCircle, CheckCheck,
  Megaphone, Eye, MousePointerClick, Pencil, Power, ExternalLink as ExternalLinkIcon,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import {
  listIngredients, addIngredient, deleteIngredient,
  listBurgers, saveBurger, deleteBurger, uploadFotoLanche, uploadLogo, uploadBanner,
  getBatchConfig, setBatchConfig,
  listOrders, updateOrderStatus, setItemEntregues,
  getSettings, saveSettings,
  listLotes, arquivarLote, deleteLote, setPagamentoStatus,
  aceitarPedido, recusarPedido, pedidoConta, deleteOrder, arquivarPedido,
  normalizarTelefoneWhats,
  listCategorias, addCategoria, deleteCategoria, reordenarCategorias, entregarPedidoCompleto,
  listUnidades, addUnidade, deleteUnidade,
  calcShoppingList, calcBurgerCounts, totalLanchesPedidos, brl,
  modosMinimo, MODOS_MINIMO,
  calcLucro, custoDoProduto, custoUnitarioInsumo, numeroBR, vendasPagas,
  setIngredienteCusto, setProdutoCustoExtra, listCustos, addCusto, updateCusto, deleteCusto,
  listAnuncios, saveAnuncio, setAnuncioCampos, deleteAnuncio, uploadImagemAnuncio, linkAnuncio,
} from "../lib/api";
import { Brand, Spinner, StatusBadge } from "./ui";
import { AnuncioCard } from "./Anuncio";

const SESSION_KEY = "burgerflow_admin_ok";

const PAGAMENTO_LABEL = {
  pix: "PIX", dinheiro: "Dinheiro", credito: "Crédito", debito: "Débito",
};

export default function AdminPage() {
  const [tab, setTab] = useState("pedidos");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");

  const reload = useCallback(async () => {
    try {
      const [ingredients, burgers, orders, config, settings, lotes, unidades, categorias, anuncios, custos] = await Promise.all([
        listIngredients(), listBurgers(), listOrders(), getBatchConfig(),
        getSettings().catch(() => null),
        listLotes().catch(() => []),
        listUnidades().catch(() => []),
        listCategorias().catch(() => []),
        listAnuncios().catch(() => null), // null = tabela ainda não criada
        listCustos().catch(() => null), // null = SQL de custos ainda não rodado
      ]);
      setData({ ingredients, burgers, orders, config, settings, lotes, unidades, categorias, anuncios, custos });
      setErro("");
    } catch (e) {
      setErro(
        "Não foi possível conectar ao banco de dados. Verifique as variáveis " +
        "VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY na Vercel e tente recarregar."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);

  // Realtime: novos pedidos aparecem no painel sem refresh
  useEffect(() => {
    const ch = supabase
      .channel("admin-orders")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, reload)
      .on("postgres_changes", { event: "*", schema: "public", table: "order_items" }, reload)
      .on("postgres_changes", { event: "*", schema: "public", table: "batch_config" }, reload)
      .subscribe();
    return () => supabase.removeChannel(ch);
  }, [reload]);

  const sair = () => {
    try { sessionStorage.removeItem(SESSION_KEY); } catch {}
    window.location.reload();
  };

  if (loading) return <div className="min-h-screen bg-ink"><Spinner label="Abrindo o painel..." /></div>;

  if (erro || !data) return (
    <div className="min-h-screen bg-ink text-cream grid place-items-center px-4">
      <div className="max-w-md text-center">
        <div className="w-16 h-16 rounded-2xl bg-coal border border-graph grid place-items-center mx-auto mb-4">
          <X size={28} className="text-burnt" />
        </div>
        <h2 className="font-black text-xl mb-2">Erro de conexão</h2>
        <p className="text-mut text-sm mb-5">{erro || "Dados indisponíveis."}</p>
        <button onClick={() => { setLoading(true); reload(); }} className="px-5 py-3 rounded-xl bg-mustard text-ink font-black">
          Tentar de novo
        </button>
      </div>
    </div>
  );

  const pendentesAprovacao = data.orders.filter((o) => o.status === "pendente").length;

  const tabs = [
    { id: "pedidos", label: "Pedidos", icon: <Bell size={18} />, badge: pendentesAprovacao },
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard size={18} /> },
    { id: "faturamento", label: "Faturamento", icon: <TrendingUp size={18} /> },
    { id: "lucro", label: "Custos e Lucro", icon: <Wallet size={18} /> },
    { id: "cozinha", label: "Cozinha", icon: <Truck size={18} /> },
    { id: "compras", label: "Compras", icon: <Boxes size={18} /> },
    { id: "cadastro", label: "Ficha Técnica", icon: <ClipboardList size={18} /> },
    { id: "historico", label: "Histórico", icon: <History size={18} /> },
    { id: "aparencia", label: "Aparência", icon: <Palette size={18} /> },
    { id: "anuncios", label: "Anúncios", icon: <Megaphone size={18} /> },
  ];

  return (
    <div className="min-h-screen bg-ink text-cream">
      <header className="sticky top-0 z-30 bg-ink/95 backdrop-blur border-b border-graph no-print">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Brand />
          <div className="flex items-center gap-2">
            <Link to="/" className="text-mut hover:text-cream text-sm font-bold flex items-center gap-1.5 px-3 py-2 rounded-lg hover:bg-coal transition">
              <ShoppingBag size={15} /> Cardápio
            </Link>
            <button onClick={sair} className="text-mut hover:text-burnt text-sm font-bold flex items-center gap-1.5 px-3 py-2 rounded-lg hover:bg-coal transition">
              <LogOut size={15} /> Sair
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 pb-8 pt-6">
        <div className="flex gap-2 overflow-x-auto pb-2 mb-6 -mx-1 px-1 no-print">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`relative flex items-center gap-2 px-4 py-3 rounded-xl font-bold whitespace-nowrap transition ${
                tab === t.id ? "bg-mustard text-ink" : "bg-coal text-mut hover:text-cream border border-graph"
              }`}
            >
              {t.icon} {t.label}
              {t.badge > 0 && (
                <span className="ml-0.5 bg-burnt text-white text-xs font-black rounded-full min-w-5 h-5 px-1.5 grid place-items-center">
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {tab === "pedidos" && <Aprovacao data={data} reload={reload} />}
        {tab === "dashboard" && <Dashboard data={data} reload={reload} />}
        {tab === "faturamento" && <Faturamento data={data} />}
        {tab === "lucro" && <CustosLucro data={data} reload={reload} />}
        {tab === "cozinha" && <Cozinha data={data} reload={reload} />}
        {tab === "compras" && <Compras data={data} />}
        {tab === "cadastro" && <Cadastro data={data} reload={reload} />}
        {tab === "historico" && <Historico data={data} reload={reload} />}
        {tab === "aparencia" && <Aparencia data={data} reload={reload} />}
        {tab === "anuncios" && <Anuncios data={data} reload={reload} />}
      </div>
    </div>
  );
}

/* ---------- DASHBOARD ----------------------------------------------------- */
function Dashboard({ data, reload }) {
  const { orders: allOrders, burgers, config, ingredients } = data;
  const orders = allOrders.filter(pedidoConta); // só pedidos aceitos contam
  const counts = useMemo(() => calcBurgerCounts(orders, burgers), [orders, burgers]);
  // entregues por lanche (soma das unidades dadas baixa)
  const entreguesPorLanche = useMemo(() => {
    const m = {};
    for (const o of orders)
      for (const it of o.order_items || [])
        m[it.burger_id] = (m[it.burger_id] || 0) + Math.min(it.entregues || 0, it.qtd);
    return m;
  }, [orders]);
  const faturamento = orders.reduce((s, o) => s + Number(o.total), 0);
  const totalLanches = totalLanchesPedidos(orders);
  const maxCount = Math.max(1, ...counts.map((c) => c.total));
  const [copiado, setCopiado] = useState(false);
  const [confirmArq, setConfirmArq] = useState(false);
  const [arquivando, setArquivando] = useState(false);

  const toggleReceiving = async (open) => {
    await setBatchConfig({ receiving_open: open });
    reload();
  };

  const pendentes = orders.reduce(
    (s, o) => s + (o.order_items || []).filter((it) => !it.entregue).length, 0
  );

  const fazerArquivar = async () => {
    setArquivando(true);
    try {
      await arquivarLote({ orders, burgers, ingredients });
      setConfirmArq(false);
      reload();
    } catch (e) {
      alert("Erro ao arquivar: " + (e.message || "tente novamente"));
    } finally {
      setArquivando(false);
    }
  };

  const copiarLink = () => {
    navigator.clipboard?.writeText(window.location.origin + "/");
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Link de compartilhamento */}
      <div className="bg-gradient-to-br from-burnt to-ink rounded-2xl border border-mustard/20 p-5">
        <p className="font-black flex items-center gap-2 mb-1"><ShoppingBag size={18} className="text-mustard"/> Link do cardápio</p>
        <p className="text-sm text-cream/70 mb-3">Compartilhe este link com seus clientes. É público e seguro.</p>
        <div className="flex gap-2">
          <code className="flex-1 bg-ink/60 rounded-lg px-3 py-2.5 text-sm font-mono truncate border border-graph">
            {window.location.origin}/
          </code>
          <button onClick={copiarLink} className="px-4 py-2.5 rounded-lg bg-mustard text-ink font-black flex items-center gap-1.5 whitespace-nowrap">
            {copiado ? <><Check size={16}/> Copiado</> : <><Copy size={16}/> Copiar</>}
          </button>
        </div>
      </div>

      {/* Status do lote */}
      <div className={`rounded-2xl p-5 flex items-center justify-between gap-4 border ${
        config.receiving_open ? "bg-[#1c2a1a] border-[#3d5c34]" : "bg-[#2a1a18] border-[#5c342f]"
      }`}>
        <div className="flex items-center gap-3">
          {config.receiving_open ? <Unlock className="text-[#7BC96F]" size={24} /> : <Lock className="text-burnt" size={24} />}
          <div>
            <p className="font-black text-lg leading-tight">
              {config.receiving_open
                ? "Recebendo pedidos"
                : orders.length === 0 ? "Pronto para um novo lote" : "Lote fechado"}
            </p>
            <p className="text-sm text-mut">
              {config.receiving_open
                ? "Clientes podem enviar pedidos."
                : orders.length === 0
                  ? "Abra um novo lote quando quiser começar a receber pedidos."
                  : "Novos pedidos bloqueados."}
            </p>
          </div>
        </div>
        {config.receiving_open ? (
          <button onClick={() => toggleReceiving(false)} className="px-5 py-3 rounded-xl bg-burnt text-white font-black flex items-center gap-2 active:scale-95 transition whitespace-nowrap">
            <Lock size={18} /> Encerrar
          </button>
        ) : (
          <button onClick={() => toggleReceiving(true)} className={`px-5 py-3 rounded-xl font-black flex items-center gap-2 active:scale-95 transition whitespace-nowrap ${
            orders.length === 0 ? "bg-[#7BC96F] text-[#11200d]" : "bg-graph text-cream"
          }`}>
            <Unlock size={18} /> {orders.length === 0 ? "Abrir novo lote" : "Reabrir"}
          </button>
        )}
      </div>

      {/* Fechar e arquivar lote */}
      {orders.length > 0 && (
        <div className="bg-coal rounded-2xl border border-graph p-5">
          <div className="flex items-center gap-2 mb-1">
            <Archive size={18} className="text-mustard" />
            <span className="font-black">Fechar e arquivar lote</span>
          </div>
          <p className="text-sm text-mut mb-3">
            Salva este lote no histórico (faturamento, lanches, compras e todos os pedidos)
            e limpa a tela para começar o próximo lote do zero.
          </p>
          {!confirmArq ? (
            <button onClick={() => setConfirmArq(true)}
              className="w-full py-3 rounded-xl bg-graph hover:bg-mustard hover:text-ink font-bold flex items-center justify-center gap-2 transition">
              <Archive size={18} /> Fechar e arquivar lote atual
            </button>
          ) : (
            <div className="bg-[#2a1a18] border border-[#5c342f] rounded-xl p-4">
              {pendentes > 0 && (
                <p className="text-sm text-burnt font-bold mb-2">
                  ⚠ Atenção: ainda há {pendentes} {pendentes === 1 ? "item" : "itens"} não entregue(s) na cozinha.
                </p>
              )}
              <p className="text-sm text-cream mb-3">
                Confirma arquivar <strong>{orders.length}</strong> pedido(s),
                total <strong>{brl(faturamento)}</strong>? Isso limpa a tela atual.
                O lote fica salvo no Histórico.
              </p>
              <div className="flex gap-2">
                <button onClick={() => setConfirmArq(false)} disabled={arquivando}
                  className="flex-1 py-2.5 rounded-xl bg-graph font-bold">Cancelar</button>
                <button onClick={fazerArquivar} disabled={arquivando}
                  className="flex-1 py-2.5 rounded-xl bg-burnt text-white font-black flex items-center justify-center gap-2 disabled:opacity-50">
                  {arquivando ? "Arquivando..." : <><Check size={16} /> Confirmar e arquivar</>}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <Kpi icon={<ClipboardList size={20} />} label="Pedidos" valor={orders.length} />
        <Kpi icon={<Package size={20} />} label="Lanches" valor={totalLanches} />
        <Kpi icon={<TrendingUp size={20} />} label="Faturamento" valor={brl(faturamento)} destaque full />
      </div>

      {/* Ranking */}
      <div className="bg-coal rounded-2xl border border-graph p-5">
        <h3 className="font-black text-lg mb-4 flex items-center gap-2">
          <TrendingUp size={18} className="text-mustard" /> Quantidade por lanche
        </h3>
        {counts.length === 0 ? (
          <p className="text-mut py-6 text-center">Nenhum pedido recebido ainda.</p>
        ) : (
          <div className="space-y-3">
            {counts.map((c) => {
              const feitos = entreguesPorLanche[c.id] || 0;
              const pct = c.total > 0 ? (feitos / c.total) * 100 : 0; // progresso do próprio lanche
              return (
              <div key={c.id}>
                <div className="flex justify-between text-sm font-bold mb-1">
                  <span>{c.emoji} {c.nome}</span>
                  <span className="text-mustard">{feitos} de {c.total} entregues</span>
                </div>
                <div className="h-3 rounded-full bg-ink overflow-hidden relative">
                  {/* barra de progresso: enche 100% quando todos entregues */}
                  <div className="h-full rounded-full bg-gradient-to-r from-mustard to-burnt transition-all"
                    style={{ width: `${pct}%` }} />
                </div>
              </div>
            );})}
          </div>
        )}
      </div>
    </div>
  );
}

function CapacidadeCard({ config, usados, reload }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(config.capacidade || 0);
  const cap = config.capacidade || 0;

  const salvar = async () => {
    await setBatchConfig({ capacidade: Math.max(0, parseInt(val) || 0) });
    setEditing(false);
    reload();
  };

  return (
    <div className="bg-coal rounded-2xl border border-graph p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Settings size={18} className="text-mustard" />
          <span className="font-black">Capacidade do lote</span>
        </div>
        {!editing && (
          <button onClick={() => { setVal(cap); setEditing(true); }} className="text-sm font-bold text-mustard">
            Editar
          </button>
        )}
      </div>
      {editing ? (
        <div className="flex gap-2 mt-3">
          <input type="number" value={val} onChange={(e) => setVal(e.target.value)}
            className="flex-1 bg-ink rounded-lg px-3 py-2 border border-graph focus:border-mustard outline-none font-bold"
            placeholder="0 = ilimitado" />
          <button onClick={salvar} className="px-4 py-2 rounded-lg bg-mustard text-ink font-black">Salvar</button>
          <button onClick={() => setEditing(false)} className="px-3 py-2 rounded-lg bg-graph">Cancelar</button>
        </div>
      ) : (
        <p className="text-sm text-mut mt-1">
          {cap === 0
            ? "Ilimitado — sem trava de produção."
            : `${usados} de ${cap} lanches preenchidos. ${cap - usados > 0 ? `Restam ${cap - usados}.` : "Lote cheio."}`}
        </p>
      )}
    </div>
  );
}

function Kpi({ icon, label, valor, destaque, full }) {
  return (
    <div className={`rounded-2xl p-5 border ${full ? "col-span-2 sm:col-span-1" : ""} ${
      destaque ? "bg-gradient-to-br from-mustard to-burnt border-transparent text-ink" : "bg-coal border-graph"
    }`}>
      <div className={`mb-2 ${destaque ? "text-ink/70" : "text-mustard"}`}>{icon}</div>
      <p className={`text-3xl font-black leading-none ${destaque ? "" : "text-cream"}`}>{valor}</p>
      <p className={`text-sm font-bold mt-1 ${destaque ? "text-ink/70" : "text-mut"}`}>{label}</p>
    </div>
  );
}

/* ---------- COMPRAS (com exportar/imprimir) ------------------------------ */
function Compras({ data }) {
  const { orders, burgers, ingredients, config, settings } = data;
  const lista = useMemo(
    () => calcShoppingList(orders, burgers, ingredients),
    [orders, burgers, ingredients]
  );
  const lanches = useMemo(
    () => calcBurgerCounts(orders, burgers),
    [orders, burgers]
  );
  const [comprados, setComprados] = useState({}); // visual: ingredienteId -> true
  const [gerando, setGerando] = useState(false);

  const toggleComprado = (id) =>
    setComprados((c) => ({ ...c, [id]: !c[id] }));

  const totalLanches = totalLanchesPedidos(orders);
  const totalPedidos = orders.filter(pedidoConta).length;

  const baixarPdf = async () => {
    setGerando(true);
    try {
      await gerarPdfCompras({ lista, lanches, settings, totalLanches, totalPedidos });
    } catch (e) {
      alert("Não foi possível gerar o PDF. Tente novamente.");
    } finally {
      setGerando(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap no-print">
        <h3 className="font-black text-xl flex items-center gap-2">
          <Boxes size={20} className="text-mustard" /> Lista final de insumos
        </h3>
        <button onClick={baixarPdf} disabled={gerando || lista.length === 0}
          className="px-4 py-2.5 rounded-xl bg-mustard text-ink font-black flex items-center gap-2 disabled:opacity-50">
          <Printer size={16} /> {gerando ? "Gerando..." : "Baixar PDF"}
        </button>
      </div>

      {config.receiving_open && (
        <div className="bg-[#2a2418] border border-[#5c4f2f] rounded-xl p-4 text-sm text-[#E8C977]">
          Prévia em tempo real. Feche o recebimento no Dashboard para consolidar o lote definitivo.
        </div>
      )}

      {/* Lanches a produzir */}
      {lanches.length > 0 && (
        <div className="bg-coal rounded-2xl border border-graph p-4">
          <p className="text-sm font-black text-mustard mb-3 flex items-center gap-2">
            <ClipboardList size={16} /> Produtos a produzir
          </p>
          <div className="grid sm:grid-cols-2 gap-2">
            {lanches.map((b) => (
              <div key={b.id} className="flex items-center justify-between bg-ink rounded-lg px-3 py-2">
                <span className="font-bold text-sm">{b.emoji} {b.nome}</span>
                <span className="font-black text-mustard whitespace-nowrap">{b.total} un</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {lista.length > 0 && (
        <p className="text-sm text-mut font-black flex items-center gap-2 mt-2">
          <Boxes size={16} className="text-mustard" /> Ingredientes para comprar
        </p>
      )}

      {lista.length === 0 ? (
        <p className="text-mut py-10 text-center bg-coal rounded-2xl border border-graph">
          Sem insumos — nenhum pedido aceito ainda.
        </p>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {lista.map((item) => {
            const ok = comprados[item.id];
            return (
              <button key={item.id} onClick={() => toggleComprado(item.id)}
                className={`rounded-xl border p-4 flex items-center justify-between gap-3 text-left transition ${
                  ok ? "bg-[#1c2018] border-[#3d5c34]/50 opacity-60" : "bg-coal border-graph hover:border-mustard/40"
                }`}>
                <span className="flex items-center gap-2.5">
                  <span className={`w-6 h-6 rounded-md grid place-items-center shrink-0 ${ok ? "bg-[#7BC96F] text-[#11200d]" : "bg-graph text-mut"}`}>
                    {ok && <Check size={15} />}
                  </span>
                  <span className={`font-bold ${ok ? "line-through" : ""}`}>{item.nome}</span>
                </span>
                <span className={`font-black text-xl whitespace-nowrap ${ok ? "text-mut line-through" : "text-mustard"}`}>
                  {item.qtd.toLocaleString("pt-BR")} {item.unidade}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* Gera o PDF da lista de compras com logo, data e totais (carrega jsPDF via CDN). */
async function gerarPdfCompras({ lista, lanches, settings, totalLanches, totalPedidos }) {
  // carrega jsPDF sob demanda
  if (!window.jspdf) {
    await new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const marca = settings?.marca || "BurgerFlow OS";

  let y = 18;

  // Logo (se houver) — carrega como dataURL
  if (settings?.logo_url) {
    try {
      const dataUrl = await urlParaDataUrl(settings.logo_url);
      doc.addImage(dataUrl, "JPEG", 15, y - 6, 18, 18);
    } catch (_) {}
  }

  doc.setFontSize(18);
  doc.setFont(undefined, "bold");
  doc.text(marca, settings?.logo_url ? 38 : 15, y);
  y += 7;
  doc.setFontSize(11);
  doc.setFont(undefined, "normal");
  doc.text("Lista de Produção e Compras", settings?.logo_url ? 38 : 15, y);
  y += 10;

  doc.setFontSize(10);
  doc.text(`Data: ${new Date().toLocaleString("pt-BR")}`, 15, y); y += 5;
  doc.text(`Pedidos: ${totalPedidos}   |   Lanches: ${totalLanches}`, 15, y); y += 8;

  doc.setDrawColor(200);
  doc.line(15, y, 195, y); y += 8;

  // ── Lanches a produzir ──
  if (lanches && lanches.length > 0) {
    doc.setFontSize(13);
    doc.setFont(undefined, "bold");
    doc.text("Produtos a produzir", 15, y); y += 7;
    doc.setFontSize(12);
    lanches.forEach((b) => {
      if (y > 280) { doc.addPage(); y = 20; }
      doc.setFont(undefined, "normal");
      doc.text(String(b.nome), 15, y);
      doc.setFont(undefined, "bold");
      doc.text(`${b.total} un`, 195, y, { align: "right" });
      y += 7;
    });
    y += 4;
    doc.setDrawColor(220);
    doc.line(15, y, 195, y); y += 8;
  }

  // ── Ingredientes ──
  doc.setFontSize(13);
  doc.setFont(undefined, "bold");
  doc.text("Ingredientes para comprar", 15, y); y += 7;
  doc.setFontSize(12);
  lista.forEach((item) => {
    if (y > 280) { doc.addPage(); y = 20; }
    doc.setFont(undefined, "normal");
    doc.text(String(item.nome), 15, y);
    doc.setFont(undefined, "bold");
    doc.text(`${item.qtd.toLocaleString("pt-BR")} ${item.unidade}`, 195, y, { align: "right" });
    y += 7;
  });

  doc.save(`lista-compras-${new Date().toISOString().slice(0, 10)}.pdf`);
}

function urlParaDataUrl(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width; canvas.height = img.height;
      canvas.getContext("2d").drawImage(img, 0, 0);
      resolve(canvas.toDataURL("image/jpeg", 0.9));
    };
    img.onerror = reject;
    img.src = url;
  });
}

/* ---------- COZINHA ------------------------------------------------------- */
function Cozinha({ data, reload }) {
  const { orders, settings } = data;
  const pendentes = orders.filter((o) => o.status !== "concluido" && o.status !== "arquivado" && pedidoConta(o));
  const concluidos = orders.filter((o) => o.status === "concluido");

  // unidades ainda não entregues (para o resumo)
  const unidadesPendentes = pendentes.reduce(
    (s, o) => s + (o.order_items || []).reduce(
      (ss, it) => ss + Math.max(0, it.qtd - (it.entregues || 0)), 0
    ), 0
  );

  const baixarUnidade = async (orderId, itemId, novoValor) => {
    await setItemEntregues(orderId, itemId, novoValor);
    reload();
  };
  const reabrir = async (id) => { await updateOrderStatus(id, "recebido"); reload(); };
  const mudarPagamento = async (id, status) => { await setPagamentoStatus(id, status); reload(); };
  const excluir = async (id) => { await deleteOrder(id); reload(); };
  const arquivar = async (id) => { await arquivarPedido(id); reload(); };
  const entregarTudo = async (id) => { await entregarPedidoCompleto(id); reload(); };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-coal rounded-2xl border border-graph p-5">
          <p className="text-3xl font-black text-mustard">{pendentes.length}</p>
          <p className="text-sm font-bold text-mut mt-1">Pedidos na fila</p>
        </div>
        <div className="bg-coal rounded-2xl border border-graph p-5">
          <p className="text-3xl font-black text-burnt">{unidadesPendentes}</p>
          <p className="text-sm font-bold text-mut mt-1">Lanches a sair</p>
        </div>
        <div className="bg-coal rounded-2xl border border-graph p-5">
          <p className="text-3xl font-black text-[#7BC96F]">{concluidos.length}</p>
          <p className="text-sm font-bold text-mut mt-1">Concluídos</p>
        </div>
      </div>

      <div>
        <h3 className="font-black text-lg mb-3 flex items-center gap-2">
          <Flame size={18} className="text-burnt" /> Na fila ({pendentes.length})
        </h3>
        {pendentes.length === 0 ? (
          <p className="text-mut py-8 text-center bg-coal rounded-2xl border border-graph">
            Tudo entregue. Cozinha limpa! ✨
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {pendentes.map((o) => <Ticket key={o.id} order={o} settings={settings} baixarUnidade={baixarUnidade} mudarPagamento={mudarPagamento} excluir={excluir} arquivar={arquivar} entregarTudo={entregarTudo} />)}
          </div>
        )}
      </div>

      {concluidos.length > 0 && (
        <div>
          <h3 className="font-black text-lg mb-3 flex items-center gap-2">
            <Check size={18} className="text-[#7BC96F]" /> Concluídos ({concluidos.length})
          </h3>
          <div className="grid sm:grid-cols-2 gap-3">
            {concluidos.map((o) => <Ticket key={o.id} order={o} settings={settings} baixarUnidade={baixarUnidade} reabrir={reabrir} mudarPagamento={mudarPagamento} excluir={excluir} arquivar={arquivar} done />)}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Mensagens de WhatsApp (semi-automático: abre o WhatsApp com o texto pronto) ── */

/* Monta os blocos de variáveis a partir do pedido e settings. */
function montarVariaveis(order, settings, motivo) {
  const itens = (order.order_items || [])
    .map((it) => `- ${it.qtd}x ${it.nome_lanche}`)
    .join("\n");

  const pixChave = settings?.pix_chave;
  const pixNome = settings?.pix_nome;
  const pix = pixChave
    ? `💳 *Pagamento via PIX:*\nChave: ${pixChave}` + (pixNome ? `\nEm nome de: ${pixNome}` : "") +
      `\nValor: ${brl(order.total)}\n\nApós pagar, é só nos avisar. 🙏`
    : `Total: ${brl(order.total)}`;

  const entrega = order.entrega_texto ? `📍 ${order.entrega_texto}` : "";

  return {
    "{cliente}": order.cliente || "",
    "{itens}": itens,
    "{total}": brl(order.total),
    "{pix}": pix,
    "{entrega}": entrega,
    "{motivo}": motivo || "",
  };
}

/* Aplica as variáveis num template de texto. */
function aplicarTemplate(template, vars) {
  let txt = template || "";
  for (const [chave, valor] of Object.entries(vars)) {
    txt = txt.split(chave).join(valor);
  }
  // limpa linhas em branco duplicadas quando alguma variável fica vazia
  return txt.replace(/\n{3,}/g, "\n\n").trim();
}

/* Abre o WhatsApp do cliente com o texto informado. */
function abrirWhatsApp(order, texto) {
  const tel = normalizarTelefoneWhats(order.telefone);
  const url = `https://wa.me/${tel}?text=${encodeURIComponent(texto)}`;
  window.open(url, "_blank");
}

/* Avisa que o pedido ficou PRONTO. */
function avisarClienteWhatsApp(order, settings) {
  const vars = montarVariaveis(order, settings);
  const template = settings?.msg_pronto ||
    "Olá, {cliente}!\n\nSeu pedido está pronto! ✅\n\n{itens}\n\nTotal: {total}\n{entrega}\n\nObrigado pela preferência!";
  abrirWhatsApp(order, aplicarTemplate(template, vars));
}

/* Avisa que o pedido foi ACEITO, já com a chave PIX. */
function avisarAceiteWhatsApp(order, settings) {
  const vars = montarVariaveis(order, settings);
  const template = settings?.msg_aceite ||
    "Olá, {cliente}!\n\nSeu pedido foi *confirmado*! ✅\n\n{itens}\n{entrega}\n\n{pix}\n\nObrigado pela preferência!";
  abrirWhatsApp(order, aplicarTemplate(template, vars));
}

/* Avisa que o pedido foi RECUSADO, com o motivo. */
function avisarRecusaWhatsApp(order, settings, motivo) {
  const vars = montarVariaveis(order, settings, motivo);
  const template = settings?.msg_recusa ||
    "Olá, {cliente}.\n\nInfelizmente não vamos conseguir atender seu pedido desta vez.\nMotivo: {motivo}\n\nPedimos desculpas pelo transtorno. 🙏";
  abrirWhatsApp(order, aplicarTemplate(template, vars));
}

function Ticket({ order, settings, baixarUnidade, reabrir, mudarPagamento, excluir, arquivar, entregarTudo, done }) {
  const items = [...(order.order_items || [])].sort((a, b) =>
    String(a.id).localeCompare(String(b.id))
  );
  const totalUni = items.reduce((s, it) => s + it.qtd, 0);
  const feitasUni = items.reduce((s, it) => s + Math.min(it.entregues || 0, it.qtd), 0);
  const pagForma = PAGAMENTO_LABEL[order.pagamento_forma] || order.pagamento_forma || "—";
  const pagStatus = order.pagamento_status || "nao_pago";
  const [confirmandoExcluir, setConfirmandoExcluir] = useState(false);

  return (
    <div className={`rounded-2xl border p-4 transition ${done ? "bg-[#1c2018] border-[#3d5c34]/50" : "bg-coal border-graph"}`}>
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <p className="font-black text-lg leading-tight">{order.cliente}</p>
          <p className="text-xs text-mut flex items-center gap-1 mt-0.5"><Phone size={11} /> {order.telefone}</p>
          <p className="text-sm font-black text-mustard mt-0.5">{brl(order.total)}</p>
          {order.entrega_modo && order.entrega_modo !== "retirada" && order.entrega_texto && (
            <p className="text-xs text-cream flex items-start gap-1 mt-1 bg-ink rounded-lg p-1.5">
              <MapPin size={12} className="text-mustard shrink-0 mt-0.5" /> {order.entrega_texto}
            </p>
          )}
          {order.entrega_modo === "retirada" && (
            <p className="text-xs text-mut flex items-center gap-1 mt-1">
              <MapPin size={11} /> {order.entrega_texto || "Retirada no local"}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={order.status} />
          <button
            onClick={() => setConfirmandoExcluir(true)}
            className="text-mut hover:text-burnt p-1 transition"
            title="Excluir pedido (duplicado/engano)"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {/* Confirmação de exclusão */}
      {confirmandoExcluir && (
        <div className="bg-[#2a1a18] border border-[#5c342f] rounded-xl p-3 mb-3">
          <p className="text-sm text-cream font-bold mb-2">
            Excluir o pedido de {order.cliente}? Some de tudo (cozinha, faturamento e compras). Não dá pra desfazer.
          </p>
          <div className="flex gap-2">
            <button onClick={() => setConfirmandoExcluir(false)}
              className="flex-1 py-2 rounded-lg bg-graph font-bold text-sm">Cancelar</button>
            <button onClick={() => excluir(order.id)}
              className="flex-1 py-2 rounded-lg bg-burnt text-white font-black text-sm flex items-center justify-center gap-1.5">
              <Trash2 size={14} /> Excluir de vez
            </button>
          </div>
        </div>
      )}

      {/* Pagamento */}
      <div className={`rounded-xl p-2.5 mb-3 border ${
        pagStatus === "pago" ? "bg-[#1c2a1a] border-[#3d5c34]"
        : pagStatus === "informado" ? "bg-[#2a2418] border-[#5c4f2f]"
        : "bg-ink border-graph"
      }`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold flex items-center gap-1.5">
            <Wallet size={14} className="text-mustard" /> {pagForma}
          </span>
          {pagStatus === "pago" ? (
            <span className="text-xs font-black text-[#7BC96F] flex items-center gap-1"><Check size={13} /> PAGO</span>
          ) : pagStatus === "informado" ? (
            <span className="text-xs font-black text-[#E8C977]">cliente avisou</span>
          ) : (
            <span className="text-xs font-bold text-mut">não pago</span>
          )}
        </div>
        {pagStatus !== "pago" ? (
          <button onClick={() => mudarPagamento(order.id, "pago")}
            className="w-full mt-2 py-2 rounded-lg bg-[#7BC96F] text-[#11200d] font-black text-sm flex items-center justify-center gap-1.5 active:scale-[0.98] transition">
            <Check size={15} /> Confirmar pagamento
          </button>
        ) : (
          <button onClick={() => mudarPagamento(order.id, "nao_pago")}
            className="w-full mt-2 py-1.5 rounded-lg bg-graph text-mut hover:text-cream font-bold text-xs transition">
            Desfazer
          </button>
        )}
      </div>

      {!done && (
        <p className="text-xs text-mut mb-2 font-bold">{feitasUni} de {totalUni} lanches entregues</p>
      )}

      {/* Cada linha de item com baixa por unidade */}
      <ul className="space-y-2 mb-2">
        {items.map((it) => {
          const feitas = Math.min(it.entregues || 0, it.qtd);
          const completo = feitas >= it.qtd;
          return (
            <li key={it.id} className={`rounded-xl p-2.5 transition ${completo ? "bg-[#1c2018]" : "bg-ink"}`}>
              <div className="flex items-center justify-between gap-2">
                <div className={`flex-1 ${completo ? "opacity-60" : ""}`}>
                  <span className="font-bold">
                    <span className="text-mustard">{it.qtd}x</span> {it.nome_lanche}
                  </span>
                  {(it.removidos || []).length > 0 && (
                    <span className="block text-xs text-burnt font-bold">sem: {(it.removidos || []).join(", ")}</span>
                  )}
                  {it.observacao && <span className="block text-xs text-mut italic">↳ {it.observacao}</span>}
                </div>
                {completo && <Check size={18} className="text-[#7BC96F] shrink-0" />}
              </div>

              {/* Controle por unidade: só aparece se a linha tem mais de 1, ou para marcar/desmarcar */}
              {!done && (
                <div className="flex items-center gap-2 mt-2">
                  {it.qtd > 1 ? (
                    <>
                      <button
                        onClick={() => baixarUnidade(order.id, it.id, feitas - 1)}
                        disabled={feitas === 0}
                        className="w-9 h-9 rounded-lg bg-graph text-cream grid place-items-center disabled:opacity-30 active:scale-95 transition"
                      >
                        <Minus size={16} />
                      </button>
                      <span className="flex-1 text-center font-black text-sm">
                        {feitas} / {it.qtd} entregues
                      </span>
                      <button
                        onClick={() => baixarUnidade(order.id, it.id, feitas + 1)}
                        disabled={completo}
                        className="w-9 h-9 rounded-lg bg-[#7BC96F] text-[#11200d] grid place-items-center disabled:opacity-30 active:scale-95 transition"
                      >
                        <Plus size={16} />
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => baixarUnidade(order.id, it.id, completo ? 0 : 1)}
                      className={`w-full py-2 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition active:scale-[0.98] ${
                        completo ? "bg-graph text-mut" : "bg-[#7BC96F] text-[#11200d]"
                      }`}
                    >
                      <Check size={16} /> {completo ? "Desfazer" : "Dar baixa"}
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {/* Fechar o pedido inteiro de uma vez */}
      {!done && entregarTudo && (() => {
        const totalUnid = items.reduce((s, it) => s + it.qtd, 0);
        const feitasUnid = items.reduce((s, it) => s + Math.min(it.entregues || 0, it.qtd), 0);
        const faltam = totalUnid - feitasUnid;
        if (faltam <= 0) return null;
        return (
          <button
            onClick={() => {
              if (confirm(`Dar baixa em todos os ${faltam} lanche(s) restantes do pedido de ${order.cliente}?`)) {
                entregarTudo(order.id);
              }
            }}
            className="w-full mt-1 py-3 rounded-xl bg-[#7BC96F] text-[#11200d] font-black flex items-center justify-center gap-2 active:scale-[0.98] transition"
          >
            <CheckCheck size={18} /> Entregar tudo ({faltam} restante{faltam > 1 ? "s" : ""})
          </button>
        );
      })()}

      {done && (
        <div className="mt-1 space-y-2">
          {/* Avisar cliente via WhatsApp */}
          <button onClick={() => avisarClienteWhatsApp(order, settings)}
            className="w-full py-2.5 rounded-xl bg-[#25D366] text-[#0a3d1c] font-black flex items-center justify-center gap-2 transition active:scale-[0.98]">
            <MessageCircle size={16} /> Avisar cliente (WhatsApp)
          </button>
          <div className="flex gap-2">
            {reabrir && (
              <button onClick={() => reabrir(order.id)}
                className="flex-1 py-2.5 rounded-xl bg-graph text-mut hover:text-cream font-bold flex items-center justify-center gap-2 transition">
                <ArrowLeft size={16} /> Reabrir
              </button>
            )}
            {arquivar && (
              <button onClick={() => arquivar(order.id)}
                className="flex-1 py-2.5 rounded-xl bg-graph text-mut hover:text-cream font-bold flex items-center justify-center gap-2 transition">
                <Archive size={16} /> Arquivar
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}



/* ---------- FATURAMENTO --------------------------------------------------- */
function Faturamento({ data }) {
  // só pedidos com pagamento confirmado — ativos + lotes já arquivados
  const pagos = vendasPagas(data.orders, data.lotes).map((v) => ({ created_at: v.data, total: v.total }));

  const hoje = new Date();
  const mesAtual = hoje.getMonth();
  const anoAtual = hoje.getFullYear();

  // agrega faturamento por dia (últimos 30 dias)
  const dias = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(hoje);
    d.setDate(hoje.getDate() - i);
    d.setHours(0, 0, 0, 0);
    dias.push({ data: d, total: 0 });
  }
  const idxPorData = {};
  dias.forEach((d, i) => {
    idxPorData[d.data.toDateString()] = i;
  });

  let totalMes = 0;
  let totalAno = 0;
  let totalHoje = 0;
  const hojeStr = new Date(hoje).setHours(0, 0, 0, 0);

  for (const o of pagos) {
    const dt = new Date(o.created_at);
    const val = Number(o.total) || 0;
    // dia (últimos 30)
    const key = new Date(dt).toDateString();
    if (key in idxPorData) dias[idxPorData[key]].total += val;
    // mês atual
    if (dt.getMonth() === mesAtual && dt.getFullYear() === anoAtual) totalMes += val;
    // ano atual
    if (dt.getFullYear() === anoAtual) totalAno += val;
    // hoje
    if (new Date(dt).setHours(0, 0, 0, 0) === hojeStr) totalHoje += val;
  }

  const maxDia = Math.max(1, ...dias.map((d) => d.total));
  const totalPeriodo = dias.reduce((s, d) => s + d.total, 0);
  const diasComVenda = dias.filter((d) => d.total > 0).length;
  const mediaDia = diasComVenda > 0 ? totalPeriodo / diasComVenda : 0;

  const nomesMes = ["janeiro", "fevereiro", "março", "abril", "maio", "junho",
    "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

  const fmtDataCurta = (d) =>
    `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-black text-2xl">Faturamento</h2>
        <p className="text-sm text-mut mt-1">Apenas pedidos com pagamento confirmado.</p>
      </div>

      {/* Cards de resumo */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-coal rounded-2xl border border-graph p-4">
          <p className="text-xs font-bold text-mut uppercase tracking-wide">Hoje</p>
          <p className="text-xl font-black text-mustard mt-1">{brl(totalHoje)}</p>
        </div>
        <div className="bg-coal rounded-2xl border border-graph p-4">
          <p className="text-xs font-bold text-mut uppercase tracking-wide">Mês ({nomesMes[mesAtual]})</p>
          <p className="text-xl font-black text-mustard mt-1">{brl(totalMes)}</p>
        </div>
        <div className="bg-coal rounded-2xl border border-graph p-4">
          <p className="text-xs font-bold text-mut uppercase tracking-wide">Ano ({anoAtual})</p>
          <p className="text-xl font-black text-mustard mt-1">{brl(totalAno)}</p>
        </div>
      </div>

      {/* Gráfico de barras — últimos 30 dias */}
      <div className="bg-coal rounded-2xl border border-graph p-5">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <h3 className="font-black flex items-center gap-2">
            <TrendingUp size={18} className="text-mustard" /> Últimos 30 dias
          </h3>
          <div className="text-right">
            <p className="text-xs text-mut">Total no período</p>
            <p className="font-black text-mustard">{brl(totalPeriodo)}</p>
          </div>
        </div>

        {totalPeriodo === 0 ? (
          <p className="text-mut py-10 text-center">
            Nenhum pagamento confirmado nos últimos 30 dias ainda.
          </p>
        ) : (
          <>
            {/* barras */}
            <div className="flex items-end gap-1 h-48 border-b border-graph pb-0">
              {dias.map((d, i) => {
                const h = (d.total / maxDia) * 100;
                const temVenda = d.total > 0;
                return (
                  <div key={i} className="flex-1 flex flex-col items-center justify-end h-full group relative">
                    {/* tooltip */}
                    {temVenda && (
                      <div className="absolute -top-1 opacity-0 group-hover:opacity-100 transition pointer-events-none z-10 bg-ink border border-graph rounded-lg px-2 py-1 whitespace-nowrap">
                        <p className="text-[10px] text-mut">{fmtDataCurta(d.data)}</p>
                        <p className="text-xs font-black text-mustard">{brl(d.total)}</p>
                      </div>
                    )}
                    <div
                      className={`w-full rounded-t transition-all ${temVenda ? "bg-gradient-to-t from-burnt to-mustard" : "bg-graph/30"}`}
                      style={{ height: temVenda ? `${Math.max(4, h)}%` : "2px" }}
                    />
                  </div>
                );
              })}
            </div>
            {/* eixo de datas (a cada 5 dias) */}
            <div className="flex gap-1 mt-1.5">
              {dias.map((d, i) => (
                <div key={i} className="flex-1 text-center">
                  {i % 5 === 0 && (
                    <span className="text-[9px] text-mut">{fmtDataCurta(d.data)}</span>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Estatísticas extras */}
      {totalPeriodo > 0 && (
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-coal rounded-2xl border border-graph p-4">
            <p className="text-xs font-bold text-mut uppercase tracking-wide">Média por dia com venda</p>
            <p className="text-lg font-black text-cream mt-1">{brl(mediaDia)}</p>
          </div>
          <div className="bg-coal rounded-2xl border border-graph p-4">
            <p className="text-xs font-bold text-mut uppercase tracking-wide">Dias com venda (30d)</p>
            <p className="text-lg font-black text-cream mt-1">{diasComVenda}</p>
          </div>
        </div>
      )}

      <div className="bg-[#2a2418] border border-[#5c4f2f] rounded-xl p-3 text-xs text-[#E8C977]">
        💡 Este painel mostra os pedidos que estão no sistema. Ao fechar e arquivar um lote, os pedidos vão para o Histórico — o faturamento total de cada lote fica registrado lá.
      </div>
    </div>
  );
}

/* ---------- CADASTRO ------------------------------------------------------ */
function Cadastro({ data, reload }) {
  const [sub, setSub] = useState("lanches");
  return (
    <div className="space-y-5">
      <div className="flex bg-coal rounded-xl p-1 border border-graph w-fit">
        {[{ id: "lanches", label: "Produtos" }, { id: "categorias", label: "Categorias" }, { id: "ingredientes", label: "Ingredientes" }].map((s) => (
          <button key={s.id} onClick={() => setSub(s.id)}
            className={`px-4 py-2 rounded-lg font-bold text-sm transition ${sub === s.id ? "bg-mustard text-ink" : "text-mut"}`}>
            {s.label}
          </button>
        ))}
      </div>
      {sub === "ingredientes" ? <IngredientesCadastro data={data} reload={reload} />
        : sub === "categorias" ? <CategoriasCadastro data={data} reload={reload} />
        : <LanchesCadastro data={data} reload={reload} />}
    </div>
  );
}

/* ---------- CATEGORIAS (cadastro) ----------------------------------------- */
function CategoriasCadastro({ data, reload }) {
  const categorias = data.categorias || [];
  const burgers = data.burgers || [];
  const [nova, setNova] = useState("");
  const [salvando, setSalvando] = useState(false);

  const criar = async () => {
    if (!nova.trim()) return;
    setSalvando(true);
    try { await addCategoria(nova.trim()); setNova(""); reload(); }
    finally { setSalvando(false); }
  };

  const remover = async (c) => {
    const usados = burgers.filter((b) => b.categoria_id === c.id).length;
    const msg = usados > 0
      ? `Excluir "${c.nome}"? ${usados} produto(s) ficarão sem categoria.`
      : `Excluir a categoria "${c.nome}"?`;
    if (!confirm(msg)) return;
    await deleteCategoria(c.id);
    reload();
  };

  const mover = async (index, direcao) => {
    const novo = [...categorias];
    const alvo = index + direcao;
    if (alvo < 0 || alvo >= novo.length) return;
    [novo[index], novo[alvo]] = [novo[alvo], novo[index]];
    await reordenarCategorias(novo.map((c) => c.id));
    reload();
  };

  return (
    <div className="space-y-4">
      <div className="bg-coal rounded-2xl border border-graph p-5">
        <h3 className="font-black text-lg mb-1">Categorias do cardápio</h3>
        <p className="text-sm text-mut mb-4">
          Agrupe os produtos em seções (ex: Baguetes Salgadas, Baguetes Doces, Coxinhas).
          No cardápio, o cliente vê cada categoria como uma seção separada, na ordem abaixo.
        </p>

        <div className="flex gap-2">
          <input
            value={nova}
            onChange={(e) => setNova(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && criar()}
            placeholder="Ex: Baguetes Salgadas"
            className="flex-1 bg-ink rounded-xl px-4 py-3 border border-graph outline-none focus:border-mustard text-sm"
          />
          <button onClick={criar} disabled={!nova.trim() || salvando}
            className="px-5 py-3 rounded-xl bg-mustard text-ink font-black disabled:opacity-40 flex items-center gap-2">
            <Plus size={18} /> Criar
          </button>
        </div>
      </div>

      {categorias.length === 0 ? (
        <p className="text-mut text-center py-8">
          Nenhuma categoria ainda. Sem categorias, todos os produtos aparecem numa lista única.
        </p>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-mut px-1">Use as setas para mudar a ordem em que as categorias aparecem no cardápio.</p>
          {categorias.map((c, i) => {
            const qtd = burgers.filter((b) => b.categoria_id === c.id).length;
            return (
              <div key={c.id} className="bg-coal rounded-xl border border-graph p-4 flex items-center gap-3">
                {/* Setas de ordem */}
                <div className="flex flex-col gap-1">
                  <button onClick={() => mover(i, -1)} disabled={i === 0}
                    className="p-1 rounded text-mut hover:text-mustard hover:bg-ink disabled:opacity-25 disabled:cursor-not-allowed transition">
                    <ChevronUp size={18} />
                  </button>
                  <button onClick={() => mover(i, 1)} disabled={i === categorias.length - 1}
                    className="p-1 rounded text-mut hover:text-mustard hover:bg-ink disabled:opacity-25 disabled:cursor-not-allowed transition">
                    <ChevronDown size={18} />
                  </button>
                </div>
                <div className="flex-1">
                  <p className="font-black">{c.nome}</p>
                  <p className="text-xs text-mut mt-0.5">
                    {qtd === 0 ? "Nenhum produto" : `${qtd} produto${qtd > 1 ? "s" : ""}`}
                  </p>
                </div>
                <button onClick={() => remover(c)}
                  className="p-2 rounded-lg text-mut hover:text-burnt hover:bg-ink transition">
                  <Trash2 size={18} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function IngredientesCadastro({ data, reload }) {
  const { ingredients } = data;
  const [nome, setNome] = useState("");
  const [unidade, setUnidade] = useState("un");
  const [busy, setBusy] = useState(false);

  const add = async () => {
    if (!nome.trim()) return;
    setBusy(true);
    await addIngredient(nome.trim(), unidade);
    setNome(""); setBusy(false); reload();
  };
  const remover = async (id) => { await deleteIngredient(id); reload(); };

  return (
    <div className="space-y-4">
      <div className="bg-coal rounded-2xl border border-graph p-5 space-y-3">
        <h3 className="font-black flex items-center gap-2"><Plus size={18} className="text-mustard" /> Novo ingrediente base</h3>
        <div className="grid sm:grid-cols-[1fr_auto_auto] gap-2">
          <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: Queijo Prato"
            className="bg-ink rounded-xl px-4 py-3 border border-graph outline-none focus:border-mustard text-sm" />
          <select value={unidade} onChange={(e) => setUnidade(e.target.value)}
            className="bg-ink rounded-xl px-4 py-3 border border-graph outline-none focus:border-mustard text-sm font-bold">
            <option value="un">unidade</option>
            <option value="g">gramas (g)</option>
            <option value="ml">mililitros (ml)</option>
            <option value="kg">quilos (kg)</option>
            <option value="l">litros (l)</option>
          </select>
          <button onClick={add} disabled={busy} className="px-5 py-3 rounded-xl bg-mustard text-ink font-black disabled:opacity-50">
            Adicionar
          </button>
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-2">
        {ingredients.map((i) => (
          <div key={i.id} className="bg-coal rounded-xl border border-graph p-4 flex items-center justify-between">
            <div>
              <p className="font-bold">{i.nome}</p>
              <p className="text-xs text-mut">medido em {i.unidade}</p>
            </div>
            <button onClick={() => remover(i.id)} className="text-mut hover:text-burnt p-2"><Trash2 size={18} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

function LanchesCadastro({ data, reload }) {
  const { burgers, ingredients } = data;
  const categorias = data.categorias || [];
  const [editing, setEditing] = useState(null);

  const novo = () => setEditing({ id: null, nome: "", descricao: "", preco: "", emoji: "🍔", ficha: [], permite_personalizar: true, qtd_maxima: null, estoque: null, categoria_id: null, _isNew: true });

  const salvar = async (burger) => { await saveBurger(burger); setEditing(null); reload(); };
  const remover = async (id) => { await deleteBurger(id); reload(); };

  if (editing) {
    return <LancheForm burger={editing} ingredients={ingredients} categorias={categorias} onSave={salvar} onCancel={() => setEditing(null)} />;
  }

  return (
    <div className="space-y-4">
      <button onClick={novo}
        className="w-full py-4 rounded-2xl border-2 border-dashed border-graph text-mut hover:border-mustard hover:text-mustard font-bold flex items-center justify-center gap-2 transition">
        <Plus size={20} /> Cadastrar novo produto
      </button>
      <div className="space-y-3">
        {burgers.map((b) => (
          <div key={b.id} className="bg-coal rounded-2xl border border-graph p-4">
            <div className="flex items-start gap-3">
              <div className="w-14 h-14 rounded-xl bg-ink overflow-hidden grid place-items-center shrink-0">
                {b.foto_url
                  ? <img src={b.foto_url} alt="" className="w-full h-full object-cover" />
                  : <span className="text-3xl">{b.emoji}</span>}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-black text-lg">{b.nome}</h4>
                  <span className="font-black text-mustard">{brl(b.preco)}</span>
                </div>
                <p className="text-sm text-mut mt-0.5">{b.descricao}</p>
                <div className="flex items-center gap-3 flex-wrap mt-2">
                  <p className="text-xs text-mut/70 flex items-center gap-1"><ListChecks size={13} /> {b.ficha.length} ingrediente(s)</p>
                  {(() => {
                    const cat = categorias.find((c) => c.id === b.categoria_id);
                    return cat ? (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-ink border border-graph text-cream">{cat.nome}</span>
                    ) : null;
                  })()}
                  {b.estoque !== null && b.estoque !== undefined && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-ink border border-graph text-mustard">
                      estoque: {b.estoque}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex gap-2 mt-3">
              <button onClick={() => setEditing({ ...b, _isNew: false })}
                className="flex-1 py-2.5 rounded-xl bg-graph hover:bg-mustard hover:text-ink font-bold text-sm transition">
                Editar ficha
              </button>
              <button onClick={() => remover(b.id)} className="px-4 py-2.5 rounded-xl bg-graph text-mut hover:text-burnt transition">
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function LancheForm({ burger, ingredients, categorias = [], onSave, onCancel }) {
  const [form, setForm] = useState(burger);
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const addFicha = () => set("ficha", [...form.ficha, { ingredienteId: ingredients[0]?.id || "", qtd: 1 }]);
  const updFicha = (i, k, v) => set("ficha", form.ficha.map((f, idx) => (idx === i ? { ...f, [k]: v } : f)));
  const rmFicha = (i) => set("ficha", form.ficha.filter((_, idx) => idx !== i));

  const emojis = ["🍔", "🥓", "🧀", "🥗", "🌶️", "🔥", "🐔", "🥬"];
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const [erroFoto, setErroFoto] = useState("");

  const escolherFoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setEnviandoFoto(true);
    setErroFoto("");
    try {
      const url = await uploadFotoLanche(file);
      set("foto_url", url);
    } catch (err) {
      setErroFoto("Não foi possível enviar a foto. Verifique se o bucket 'lanches' foi criado no Supabase.");
    } finally {
      setEnviandoFoto(false);
      e.target.value = "";
    }
  };

  const salvar = async () => { setBusy(true); await onSave(form); };

  return (
    <div className="bg-coal rounded-2xl border border-graph p-5 space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="font-black text-lg">{form._isNew ? "Novo lanche" : "Editar lanche"}</h3>
        <button onClick={onCancel} className="text-mut hover:text-cream p-1"><X size={20} /></button>
      </div>

      {/* Foto do lanche */}
      <div>
        <label className="text-xs font-bold text-mut mb-2 block uppercase tracking-wide flex items-center gap-1.5">
          <ImageIcon size={14} /> Foto do produto
        </label>
        <div className="flex items-center gap-3">
          <div className="w-20 h-20 rounded-xl bg-ink border border-graph overflow-hidden grid place-items-center shrink-0">
            {form.foto_url
              ? <img src={form.foto_url} alt="" className="w-full h-full object-cover" />
              : <span className="text-3xl">{form.emoji}</span>}
          </div>
          <div className="flex-1 space-y-2">
            <label className="block">
              <span className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm cursor-pointer transition ${
                enviandoFoto ? "bg-graph text-mut" : "bg-graph hover:bg-mustard hover:text-ink"
              }`}>
                <Upload size={15} /> {enviandoFoto ? "Enviando..." : form.foto_url ? "Trocar foto" : "Enviar foto"}
              </span>
              <input type="file" accept="image/*" onChange={escolherFoto} disabled={enviandoFoto} className="hidden" />
            </label>
            {form.foto_url && (
              <button onClick={() => set("foto_url", null)} className="block text-xs font-bold text-mut hover:text-burnt">
                Remover foto (usar emoji)
              </button>
            )}
          </div>
        </div>
        {erroFoto && <p className="text-xs text-burnt mt-2 font-bold">{erroFoto}</p>}
        <p className="text-[11px] text-mut/60 mt-2">A foto é recortada em quadrado e comprimida automaticamente.</p>
      </div>

      {/* Emoji (reserva, usado quando não há foto) */}
      <div>
        <label className="text-xs font-bold text-mut mb-2 block uppercase tracking-wide">Emoji (usado se não houver foto)</label>
        <div className="flex gap-1.5 flex-wrap">
          {emojis.map((e) => (
            <button key={e} onClick={() => set("emoji", e)}
              className={`w-11 h-11 rounded-xl text-2xl grid place-items-center transition ${form.emoji === e ? "bg-mustard" : "bg-ink hover:bg-graph"}`}>
              {e}
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <LabeledInput label="Nome do produto" value={form.nome} onChange={(v) => set("nome", v)} placeholder="Ex: X-Tudo" />
        <LabeledInput label="Preço de venda (R$)" value={form.preco} onChange={(v) => set("preco", v)} placeholder="0.00" type="number" />
      </div>
      <div>
        <label className="text-xs font-bold text-mut mb-1.5 block uppercase tracking-wide">Descrição</label>
        <textarea value={form.descricao} onChange={(e) => set("descricao", e.target.value)} rows={2}
          placeholder="Ingredientes e diferenciais..." 
          className="w-full bg-ink rounded-xl px-4 py-3 border border-graph outline-none focus:border-mustard text-sm resize-none" />
      </div>

      {/* Permitir personalização */}
      <label className="flex items-center justify-between gap-3 cursor-pointer bg-ink rounded-xl p-3 border border-graph">
        <div>
          <p className="font-bold text-sm">Permitir o cliente personalizar</p>
          <p className="text-xs text-mut">Se ligado, o cliente pode tirar ingredientes (ex: hambúrguer). Se desligado, só mostra os ingredientes (ex: baguete).</p>
        </div>
        <button
          type="button"
          onClick={() => set("permite_personalizar", form.permite_personalizar === false ? true : false)}
          className={`w-12 h-7 rounded-full p-1 transition shrink-0 ${form.permite_personalizar !== false ? "bg-[#7BC96F]" : "bg-graph"}`}
        >
          <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${form.permite_personalizar !== false ? "translate-x-5" : ""}`} />
        </button>
      </label>

      {/* Categoria */}
      <div className="bg-ink rounded-xl p-3 border border-graph">
        <label className="text-xs font-bold text-mut mb-1.5 block uppercase tracking-wide">
          Categoria
        </label>
        <select
          value={form.categoria_id || ""}
          onChange={(e) => set("categoria_id", e.target.value || null)}
          className="w-full bg-coal rounded-lg px-4 py-2.5 border border-graph outline-none focus:border-mustard text-sm"
        >
          <option value="">Sem categoria</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>{c.nome}</option>
          ))}
        </select>
        <p className="text-[11px] text-mut/60 mt-1.5">
          {categorias.length === 0
            ? 'Nenhuma categoria criada ainda. Vá em Cadastro → Categorias para criar.'
            : "No cardápio, os produtos aparecem agrupados por categoria."}
        </p>
      </div>

      {/* Estoque disponível */}
      <div className="bg-ink rounded-xl p-3 border border-graph">
        <label className="text-xs font-bold text-mut mb-1.5 block uppercase tracking-wide">
          Estoque disponível (deixe vazio = ilimitado)
        </label>
        <input
          type="number"
          min="0"
          value={form.estoque === null || form.estoque === undefined ? "" : form.estoque}
          onChange={(e) => set("estoque", e.target.value === "" ? null : Number(e.target.value))}
          placeholder="Ex: 20"
          className="w-full bg-coal rounded-lg px-4 py-2.5 border border-graph outline-none focus:border-mustard text-sm"
        />
        <p className="text-[11px] text-mut/60 mt-1.5">
          Quantas unidades deste produto estão disponíveis. O cardápio mostra "restam X" e esgota quando chega a zero.
        </p>
      </div>

      {/* Quantidade máxima por pedido */}
      <div className="bg-ink rounded-xl p-3 border border-graph">
        <label className="text-xs font-bold text-mut mb-1.5 block uppercase tracking-wide">
          Quantidade máxima por pedido (deixe vazio = sem limite)
        </label>
        <input
          type="number"
          min="1"
          value={form.qtd_maxima || ""}
          onChange={(e) => set("qtd_maxima", e.target.value ? Number(e.target.value) : null)}
          placeholder="Ex: 10"
          className="w-full bg-coal rounded-lg px-4 py-2.5 border border-graph outline-none focus:border-mustard text-sm"
        />
        <p className="text-[11px] text-mut/60 mt-1.5">
          O cliente não consegue adicionar mais do que esse número de unidades deste produto num pedido.
        </p>
      </div>

      <div className="border-t border-graph pt-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="font-black flex items-center gap-2"><ListChecks size={18} className="text-mustard" /> Ficha técnica</h4>
          <button onClick={addFicha} disabled={ingredients.length === 0}
            className="text-sm font-bold text-mustard flex items-center gap-1 disabled:opacity-40">
            <Plus size={16} /> Ingrediente
          </button>
        </div>
        {ingredients.length === 0 && (
          <p className="text-sm text-mut bg-ink rounded-xl p-3">Cadastre ingredientes base primeiro.</p>
        )}
        <div className="space-y-2">
          {form.ficha.map((f, i) => {
            const ing = ingredients.find((x) => x.id === f.ingredienteId);
            return (
              <div key={i} className="flex gap-2 items-center bg-ink rounded-xl p-2">
                <select value={f.ingredienteId} onChange={(e) => updFicha(i, "ingredienteId", e.target.value)}
                  className="flex-1 bg-coal rounded-lg px-3 py-2.5 border border-graph outline-none focus:border-mustard text-sm">
                  {ingredients.map((ig) => <option key={ig.id} value={ig.id}>{ig.nome}</option>)}
                </select>
                <input type="number" value={f.qtd} onChange={(e) => updFicha(i, "qtd", parseFloat(e.target.value) || 0)}
                  className="w-20 bg-coal rounded-lg px-3 py-2.5 border border-graph outline-none focus:border-mustard text-sm text-center font-bold" />
                <span className="text-xs text-mut w-7 font-bold">{ing?.unidade}</span>
                <button onClick={() => rmFicha(i)} className="text-mut hover:text-burnt p-1.5"><Trash2 size={16} /></button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex gap-2 pt-2">
        <button onClick={onCancel} className="flex-1 py-3 rounded-xl bg-graph font-bold">Cancelar</button>
        <button onClick={salvar} disabled={!form.nome.trim() || busy}
          className="flex-1 py-3 rounded-xl bg-mustard text-ink font-black disabled:opacity-40">
          {busy ? "Salvando..." : "Salvar lanche"}
        </button>
      </div>
    </div>
  );
}

function LabeledInput({ label, value, onChange, placeholder, type = "text" }) {
  return (
    <div>
      <label className="text-xs font-bold text-mut mb-1.5 block uppercase tracking-wide">{label}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="w-full bg-ink rounded-xl px-4 py-3 border border-graph outline-none focus:border-mustard text-sm" />
    </div>
  );
}

function ToggleRow({ titulo, sub, on, onToggle }) {
  return (
    <label className="flex items-center justify-between gap-3 cursor-pointer">
      <div>
        <p className="font-bold">{titulo}</p>
        <p className="text-xs text-mut">{sub}</p>
      </div>
      <button type="button" onClick={onToggle}
        className={`w-12 h-7 rounded-full p-1 transition shrink-0 ${on ? "bg-[#7BC96F]" : "bg-graph"}`}>
        <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${on ? "translate-x-5" : ""}`} />
      </button>
    </label>
  );
}

/* Campo de texto multilinha para editar uma mensagem. */
function MsgField({ label, hint, value, onChange }) {
  return (
    <div>
      <label className="text-xs font-bold text-mut mb-1 block uppercase tracking-wide">{label}</label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={5}
        className="w-full bg-ink rounded-xl px-4 py-3 border border-graph outline-none focus:border-mustard text-sm resize-y font-mono leading-relaxed"
      />
      {hint && <p className="text-[11px] text-mut/60 mt-1">{hint}</p>}
    </div>
  );
}

/* Formata "2026-07-10" como "10/07 (sex)" */
function formatarDataBR(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const dias = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")} (${dias[dt.getDay()]})`;
}

/* ---------- APARÊNCIA (marca + textos do cardápio) ----------------------- */
function Aparencia({ data, reload }) {
  const s = data.settings || {};
  const [marca, setMarca] = useState(s.marca || "BurgerFlow OS");
  const [titulo, setTitulo] = useState(s.banner_titulo || "");
  const [selo, setSelo] = useState(s.banner_selo || "Lote aberto agora");
  const [msgAceite, setMsgAceite] = useState(s.msg_aceite || "");
  const [msgRecusa, setMsgRecusa] = useState(s.msg_recusa || "");
  const [msgPronto, setMsgPronto] = useState(s.msg_pronto || "");
  const [msgAguardando, setMsgAguardando] = useState(s.msg_aguardando || "");
  const [motivosRecusa, setMotivosRecusa] = useState(s.motivos_recusa || []);
  const [novoMotivo, setNovoMotivo] = useState("");
  const [sub, setSub] = useState(s.banner_sub || "");
  const [logoUrl, setLogoUrl] = useState(s.logo_url || null);
  const [bannerUrl, setBannerUrl] = useState(s.banner_url || null);
  const [pixChave, setPixChave] = useState(s.pix_chave || "");
  const [pixNome, setPixNome] = useState(s.pix_nome || "");
  const [somentePix, setSomentePix] = useState(!!s.somente_pix);
  const [entRetirada, setEntRetirada] = useState(s.entrega_retirada !== false);
  const [retiradaTexto, setRetiradaTexto] = useState(s.retirada_texto || "");
  const [retiradaTitulo, setRetiradaTitulo] = useState(s.retirada_titulo || "");
  const [unidadeTexto, setUnidadeTexto] = useState(s.unidade_texto || "");
  const [entregaTitulo, setEntregaTitulo] = useState(s.entrega_titulo || "");
  const [avisoRetiradaSql, setAvisoRetiradaSql] = useState(false);
  const [entEndereco, setEntEndereco] = useState(!!s.entrega_endereco);
  const [entUnidade, setEntUnidade] = useState(!!s.entrega_unidade);
  const [pedidoMinimo, setPedidoMinimo] = useState(Number(s.pedido_minimo) > 0 ? String(s.pedido_minimo).replace(".", ",") : "");
  const [avisoMinimoSql, setAvisoMinimoSql] = useState(false);
  const [pedidoMinimoModos, setPedidoMinimoModos] = useState(() => modosMinimo(s));
  const alternarModoMinimo = (id) =>
    setPedidoMinimoModos((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
  const [novaUnidade, setNovaUnidade] = useState("");
  const [horariosRetirada, setHorariosRetirada] = useState(s.horarios_retirada || []);
  const [novoHorario, setNovoHorario] = useState("");
  const [datasDisponiveis, setDatasDisponiveis] = useState(s.datas_disponiveis || []);
  const [novaData, setNovaData] = useState("");
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState(false);
  const [enviandoLogo, setEnviandoLogo] = useState(false);
  const [enviandoBanner, setEnviandoBanner] = useState(false);
  const [erroLogo, setErroLogo] = useState("");

  const semSettings = !data.settings;

  const addUnidadeHandler = async () => {
    if (!novaUnidade.trim()) return;
    await addUnidade(novaUnidade.trim());
    setNovaUnidade("");
    reload();
  };
  const removerUnidade = async (id) => { await deleteUnidade(id); reload(); };

  const escolherLogo = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setEnviandoLogo(true);
    setErroLogo("");
    try {
      const url = await uploadLogo(file);
      setLogoUrl(url);
    } catch (err) {
      setErroLogo("Não foi possível enviar o logo. Verifique se o bucket 'logos' foi criado no Supabase.");
    } finally {
      setEnviandoLogo(false);
      e.target.value = "";
    }
  };

  const escolherBanner = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setEnviandoBanner(true);
    setErroLogo("");
    try {
      const url = await uploadBanner(file);
      setBannerUrl(url);
    } catch (err) {
      setErroLogo("Não foi possível enviar a imagem de fundo.");
    } finally {
      setEnviandoBanner(false);
      e.target.value = "";
    }
  };

  const salvar = async () => {
    setBusy(true);
    try {
      const r = await saveSettings({
        marca, banner_titulo: titulo, banner_sub: sub, banner_selo: selo,
        msg_aceite: msgAceite, msg_recusa: msgRecusa, msg_pronto: msgPronto,
        msg_aguardando: msgAguardando, motivos_recusa: motivosRecusa,
        logo_url: logoUrl, banner_url: bannerUrl,
        pix_chave: pixChave, pix_nome: pixNome,
        somente_pix: somentePix,
        entrega_retirada: entRetirada,
        retirada_texto: retiradaTexto.trim(),
        retirada_titulo: retiradaTitulo.trim(),
        unidade_texto: unidadeTexto.trim(),
        entrega_titulo: entregaTitulo.trim(),
        entrega_endereco: entEndereco,
        entrega_unidade: entUnidade,
        pedido_minimo: Math.max(0, Number(String(pedidoMinimo).replace(/\./g, "").replace(",", ".")) || 0),
        pedido_minimo_modos: pedidoMinimoModos,
        // versão anterior: mantém coerente para quem ainda usa o campo antigo
        pedido_minimo_modo: pedidoMinimoModos.length === 3 ? "todos" : "entrega",
        horarios_retirada: horariosRetirada,
        datas_disponiveis: datasDisponiveis,
      });
      // o banco ainda não tem as colunas do pedido mínimo: avisa em vez de "sumir" o valor
      setAvisoMinimoSql(!!(r && r.semPedidoMinimo));
      setAvisoRetiradaSql(!!(r && r.semRetiradaTexto));
      setOk(true);
      setTimeout(() => setOk(false), 2500);
      reload();
    } finally {
      setBusy(false);
    }
  };

  if (semSettings) {
    return (
      <div className="bg-[#2a1a18] border border-[#5c342f] rounded-2xl p-5">
        <h3 className="font-black text-lg mb-2 flex items-center gap-2">
          <Palette size={18} className="text-burnt" /> Configuração pendente
        </h3>
        <p className="text-sm text-mut mb-3">
          A tabela de personalização ainda não existe no banco. Rode a migração
          <code className="bg-ink px-1.5 py-0.5 rounded mx-1">migracao_v2.sql</code>
          no SQL Editor do Supabase e recarregue esta página.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-2xl">
      {/* Logo + identidade */}
      <div className="bg-coal rounded-2xl border border-graph p-5 space-y-4">
        <h3 className="font-black text-lg flex items-center gap-2">
          <Palette size={18} className="text-mustard" /> Identidade da loja
        </h3>

        {/* Logo */}
        <div>
          <label className="text-xs font-bold text-mut mb-2 block uppercase tracking-wide flex items-center gap-1.5">
            <ImageIcon size={14} /> Logo da loja
          </label>
          <div className="flex items-center gap-3">
            <div className="w-20 h-20 rounded-xl bg-ink border border-graph overflow-hidden grid place-items-center shrink-0">
              {logoUrl
                ? <img src={logoUrl} alt="" className="w-full h-full object-cover" />
                : <ImageIcon size={28} className="text-mut" />}
            </div>
            <div className="flex-1 space-y-2">
              <label className="block">
                <span className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm cursor-pointer transition ${
                  enviandoLogo ? "bg-graph text-mut" : "bg-graph hover:bg-mustard hover:text-ink"
                }`}>
                  <Upload size={15} /> {enviandoLogo ? "Enviando..." : logoUrl ? "Trocar logo" : "Enviar logo"}
                </span>
                <input type="file" accept="image/*" onChange={escolherLogo} disabled={enviandoLogo} className="hidden" />
              </label>
              {logoUrl && (
                <button onClick={() => setLogoUrl(null)} className="block text-xs font-bold text-mut hover:text-burnt">
                  Remover logo
                </button>
              )}
            </div>
          </div>
          {erroLogo && <p className="text-xs text-burnt mt-2 font-bold">{erroLogo}</p>}
        </div>

        {/* Imagem de fundo do banner */}
        <div>
          <label className="text-xs font-bold text-mut mb-2 block uppercase tracking-wide flex items-center gap-1.5">
            <ImageIcon size={14} /> Imagem de fundo do banner
          </label>
          <div className="flex items-center gap-3">
            <div className="w-28 h-16 rounded-xl bg-ink border border-graph overflow-hidden grid place-items-center shrink-0">
              {bannerUrl
                ? <img src={bannerUrl} alt="" className="w-full h-full object-cover" />
                : <ImageIcon size={24} className="text-mut" />}
            </div>
            <div className="flex-1 space-y-2">
              <label className="block">
                <span className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm cursor-pointer transition ${
                  enviandoBanner ? "bg-graph text-mut" : "bg-graph hover:bg-mustard hover:text-ink"
                }`}>
                  <Upload size={15} /> {enviandoBanner ? "Enviando..." : bannerUrl ? "Trocar fundo" : "Enviar fundo"}
                </span>
                <input type="file" accept="image/*" onChange={escolherBanner} disabled={enviandoBanner} className="hidden" />
              </label>
              {bannerUrl && (
                <button onClick={() => setBannerUrl(null)} className="block text-xs font-bold text-mut hover:text-burnt">
                  Remover fundo
                </button>
              )}
            </div>
          </div>
          <p className="text-[11px] text-mut/60 mt-2">O texto do banner aparece por cima, com um escurecimento para manter a leitura.</p>
        </div>

        <LabeledInput label="Nome da loja / marca" value={marca} onChange={setMarca} placeholder="Ex: Baguetes do João" />

        <LabeledInput label="Selo do banner (etiqueta amarela)" value={selo} onChange={setSelo} placeholder="Ex: Lote aberto agora / Pedidos abertos" />

        <div>
          <label className="text-xs font-bold text-mut mb-1.5 block uppercase tracking-wide">Título do banner</label>
          <textarea value={titulo} onChange={(e) => setTitulo(e.target.value)} rows={2}
            placeholder="Faça seu pedido. A gente caprichou."
            className="w-full bg-ink rounded-xl px-4 py-3 border border-graph outline-none focus:border-mustard text-sm resize-none" />
        </div>

        <div>
          <label className="text-xs font-bold text-mut mb-1.5 block uppercase tracking-wide">Subtítulo / recado (pode usar várias linhas)</label>
          <textarea value={sub} onChange={(e) => setSub(e.target.value)} rows={4}
            placeholder={"Escolha seus itens e envie.\nEntregas a partir das 12h.\nPagamento via PIX."}
            className="w-full bg-ink rounded-xl px-4 py-3 border border-graph outline-none focus:border-mustard text-sm resize-none" />
        </div>
      </div>

      {/* Pagamento */}
      <div className="bg-coal rounded-2xl border border-graph p-5 space-y-4">
        <h3 className="font-black text-lg flex items-center gap-2">
          <Wallet size={18} className="text-mustard" /> Pagamento
        </h3>

        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <div>
            <p className="font-bold">Aceitar somente PIX</p>
            <p className="text-xs text-mut">Esconde as outras formas. O cliente vê só PIX no checkout.</p>
          </div>
          <button
            type="button"
            onClick={() => setSomentePix((v) => !v)}
            className={`w-12 h-7 rounded-full p-1 transition shrink-0 ${somentePix ? "bg-[#7BC96F]" : "bg-graph"}`}
          >
            <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${somentePix ? "translate-x-5" : ""}`} />
          </button>
        </label>

        <div className="border-t border-graph pt-4 space-y-3">
          <LabeledInput label="Chave PIX (aparece pro cliente copiar)" value={pixChave} onChange={setPixChave} placeholder="CPF, e-mail, telefone ou chave aleatória" />
          <LabeledInput label="Nome do recebedor (opcional)" value={pixNome} onChange={setPixNome} placeholder="Ex: João da Silva" />
          {!pixChave && (
            <p className="text-xs text-[#E8C977]">Sem a chave PIX preenchida, o cliente não vê para onde transferir.</p>
          )}
        </div>
      </div>

      {/* Entrega */}
      <div className="bg-coal rounded-2xl border border-graph p-5 space-y-4">
        <h3 className="font-black text-lg flex items-center gap-2">
          <MapPin size={18} className="text-mustard" /> Entrega e Agenda
        </h3>
        <p className="text-sm text-mut">Escolha as opções que o cliente pode usar ao pedir. Se marcar mais de uma, ele seleciona no checkout.</p>

        {/* Agenda: datas + horários (valem para retirada E entrega) */}
        <div className="bg-ink rounded-xl p-3 border border-graph space-y-4">
          {/* Datas disponíveis */}
          <div>
            <p className="text-xs font-bold text-mut mb-2 uppercase tracking-wide flex items-center gap-1.5">
              <Calendar size={13} /> Datas disponíveis para pedido
            </p>
            <div className="flex gap-2 mb-2">
              <input
                type="date"
                value={novaData}
                onChange={(e) => setNovaData(e.target.value)}
                className="flex-1 bg-coal rounded-lg px-3 py-2 border border-graph outline-none focus:border-mustard text-sm"
              />
              <button
                onClick={() => {
                  if (novaData && !datasDisponiveis.includes(novaData)) {
                    setDatasDisponiveis((d) => [...d, novaData].sort());
                    setNovaData("");
                  }
                }}
                className="px-3 py-2 rounded-lg bg-mustard text-ink font-black text-sm"
              >
                +
              </button>
            </div>
            {datasDisponiveis.length === 0 ? (
              <p className="text-[11px] text-mut/60">Nenhuma data cadastrada — o cliente não verá seletor de data.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {datasDisponiveis.map((d, i) => (
                  <span key={i} className="flex items-center gap-1.5 bg-coal rounded-lg px-3 py-1.5 text-sm font-bold border border-graph">
                    {formatarDataBR(d)}
                    <button onClick={() => setDatasDisponiveis((arr) => arr.filter((_, j) => j !== i))}
                      className="text-mut hover:text-burnt ml-1">
                      <X size={13} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Horários disponíveis */}
          <div className="border-t border-graph pt-3">
            <p className="text-xs font-bold text-mut mb-2 uppercase tracking-wide flex items-center gap-1.5">
              <Clock size={13} /> Horários disponíveis
            </p>
            <div className="flex gap-2 mb-2">
              <input
                value={novoHorario}
                onChange={(e) => setNovoHorario(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && novoHorario.trim()) {
                    setHorariosRetirada((h) => [...h, novoHorario.trim()]);
                    setNovoHorario("");
                  }
                }}
                placeholder="Ex: 12h00"
                className="flex-1 bg-coal rounded-lg px-3 py-2 border border-graph outline-none focus:border-mustard text-sm"
              />
              <button
                onClick={() => {
                  if (novoHorario.trim()) {
                    setHorariosRetirada((h) => [...h, novoHorario.trim()]);
                    setNovoHorario("");
                  }
                }}
                className="px-3 py-2 rounded-lg bg-mustard text-ink font-black text-sm"
              >
                +
              </button>
            </div>
            {horariosRetirada.length === 0 ? (
              <p className="text-[11px] text-mut/60">Nenhum horário cadastrado — o cliente não verá seletor de horário.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {horariosRetirada.map((h, i) => (
                  <span key={i} className="flex items-center gap-1.5 bg-coal rounded-lg px-3 py-1.5 text-sm font-bold border border-graph">
                    {h}
                    <button onClick={() => setHorariosRetirada((arr) => arr.filter((_, j) => j !== i))}
                      className="text-mut hover:text-burnt ml-1">
                      <X size={13} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
          <p className="text-[11px] text-mut/60">As datas e horários valem para retirada e entrega. Salvam com o botão "Salvar alterações".</p>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-bold text-mut">Título da seção (o cliente vê acima dos botões)</p>
          <input value={entregaTitulo} maxLength={30} onChange={(e) => setEntregaTitulo(e.target.value)}
            placeholder="Onde entregar" className={campoTextoCls} />
        </div>
        {avisoRetiradaSql && (
          <p className="text-xs font-bold text-burnt bg-burnt/10 border border-burnt/40 rounded-lg px-3 py-2">
            Os textos de entrega NÃO foram salvos: falta rodar o guilucca-textos-entrega.sql no Supabase. O resto foi salvo.
          </p>
        )}

        <ToggleRow titulo="Retirada no local" sub="Cliente retira no ponto de venda (evento, local fixo)." on={entRetirada} onToggle={() => setEntRetirada((v) => !v)} />
        {entRetirada && (
          <div className="pl-1 space-y-1.5">
            <p className="text-xs font-bold text-mut">Nome do botão</p>
            <input value={retiradaTitulo} maxLength={25} onChange={(e) => setRetiradaTitulo(e.target.value)}
              placeholder="Retirar no local" className={campoTextoCls} />
            <p className="text-xs font-bold text-mut pt-1">Endereço ou detalhe (opcional, aparece embaixo do nome)</p>
            <input value={retiradaTexto} maxLength={50} onChange={(e) => setRetiradaTexto(e.target.value)}
              placeholder="Ex: Rua Cônego Luís Catelli, 123" className={campoTextoCls} />
          </div>
        )}
        <ToggleRow titulo="Endereço de entrega" sub="Cliente informa rua, bairro, CEP e complemento." on={entEndereco} onToggle={() => setEntEndereco((v) => !v)} />
        <ToggleRow titulo="Escolher unidade / fábrica" sub="Cliente seleciona de uma lista e informa o setor/sala." on={entUnidade} onToggle={() => setEntUnidade((v) => !v)} />
        {entUnidade && (
          <div className="pl-1 space-y-1.5">
            <p className="text-xs font-bold text-mut">Nome do botão</p>
            <input value={unidadeTexto} maxLength={25} onChange={(e) => setUnidadeTexto(e.target.value)}
              placeholder="Unidade" className={campoTextoCls} />
            <p className="text-[11px] text-mut/60">Ex: "Entrega na Scania". Vazio = "Unidade".</p>
          </div>
        )}

        {/* Pedido mínimo */}
        <div className="border-t border-graph pt-4 space-y-3">
          <div>
            <p className="font-bold">Pedido mínimo</p>
            <p className="text-xs text-mut">O cliente só consegue finalizar quando o total chegar a esse valor. Deixe vazio para não ter mínimo.</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-mut font-bold">R$</span>
            <input inputMode="decimal" value={pedidoMinimo} onChange={(e) => setPedidoMinimo(e.target.value.replace(/[^0-9.,]/g, ""))}
              placeholder="Ex: 100,00"
              className="w-40 bg-ink rounded-xl px-4 py-3 border border-graph outline-none focus:border-mustard text-sm font-bold" />
          </div>
          <p className="text-xs font-bold text-mut uppercase tracking-wide">Vale para (marque uma ou mais)</p>
          <div className="space-y-2">
            {MODOS_MINIMO.map(({ id, label }) => {
              const on = pedidoMinimoModos.includes(id);
              return (
                <button key={id} type="button" onClick={() => alternarModoMinimo(id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-sm font-bold text-left transition ${on ? "bg-mustard/15 border-mustard text-cream" : "bg-ink border-graph text-mut"}`}>
                  <span className={`w-5 h-5 rounded-md border-2 grid place-items-center shrink-0 ${on ? "bg-mustard border-mustard text-ink" : "border-mut"}`}>
                    {on && <Check size={13} />}
                  </span>
                  {label}
                </button>
              );
            })}
          </div>
          {Number(String(pedidoMinimo).replace(",", ".")) > 0 && pedidoMinimoModos.length === 0 && (
            <p className="text-xs font-bold text-burnt">Nenhuma opção marcada: o mínimo não vai valer para nenhum pedido.</p>
          )}
          {avisoMinimoSql && (
            <p className="text-xs font-bold text-burnt bg-burnt/10 border border-burnt/40 rounded-lg px-3 py-2">
              O pedido mínimo NÃO foi salvo: falta rodar o arquivo guilucca-migracao-anuncios-minimo.sql no SQL Editor do Supabase. O resto foi salvo.
            </p>
          )}
          <p className="text-[11px] text-mut/60">As formas desmarcadas ficam sem mínimo. Ex: marcar só as entregas deixa a retirada livre.</p>
        </div>

        {/* Cadastro de unidades — só aparece se o modo unidade estiver ligado */}
        {entUnidade && (
          <div className="border-t border-graph pt-4">
            <p className="text-xs font-bold text-mut mb-2 uppercase tracking-wide">Unidades cadastradas</p>
            <div className="flex gap-2 mb-3">
              <input value={novaUnidade} onChange={(e) => setNovaUnidade(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addUnidadeHandler()}
                placeholder="Ex: Fábrica A"
                className="flex-1 bg-ink rounded-xl px-4 py-2.5 border border-graph outline-none focus:border-mustard text-sm" />
              <button onClick={addUnidadeHandler} className="px-4 py-2.5 rounded-xl bg-mustard text-ink font-black text-sm">
                Adicionar
              </button>
            </div>
            {(data.unidades || []).length === 0 ? (
              <p className="text-xs text-mut">Nenhuma unidade cadastrada ainda.</p>
            ) : (
              <div className="space-y-2">
                {data.unidades.map((u) => (
                  <div key={u.id} className="flex items-center justify-between bg-ink rounded-lg px-3 py-2">
                    <span className="font-bold text-sm">{u.nome}</span>
                    <button onClick={() => removerUnidade(u.id)} className="text-mut hover:text-burnt p-1">
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <p className="text-[11px] text-mut/60 mt-2">As unidades são salvas na hora. Os modos de entrega salvam no botão abaixo.</p>
          </div>
        )}
      </div>

      {/* Mensagens ao cliente */}
      <div className="bg-coal rounded-2xl border border-graph p-5 space-y-4">
        <h3 className="font-black text-lg flex items-center gap-2">
          <MessageCircle size={18} className="text-mustard" /> Mensagens ao cliente
        </h3>
        <div className="bg-ink rounded-xl p-3 border border-graph">
          <p className="text-xs text-mut leading-relaxed">
            Use estas etiquetas no texto — elas são trocadas automaticamente:
          </p>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {["{cliente}", "{itens}", "{total}", "{pix}", "{entrega}", "{motivo}"].map((v) => (
              <code key={v} className="text-[11px] font-mono px-2 py-1 rounded bg-coal border border-graph text-mustard">{v}</code>
            ))}
          </div>
        </div>

        <MsgField
          label="WhatsApp — Pedido aceito (com PIX)"
          hint="Enviada ao tocar em 'Aceitar e avisar'. Use {pix} para incluir a chave."
          value={msgAceite} onChange={setMsgAceite}
        />
        <MsgField
          label="WhatsApp — Pedido recusado"
          hint="Enviada ao recusar com aviso. Use {motivo} para incluir o motivo escolhido."
          value={msgRecusa} onChange={setMsgRecusa}
        />
        <MsgField
          label="WhatsApp — Pedido pronto"
          hint="Enviada ao tocar em 'Avisar cliente' num pedido concluído."
          value={msgPronto} onChange={setMsgPronto}
        />
        <MsgField
          label="Tela — Aguardando confirmação"
          hint="Este texto NÃO é WhatsApp. Aparece na página de acompanhamento do cliente enquanto o pedido está pendente."
          value={msgAguardando} onChange={setMsgAguardando}
        />

        {/* Motivos de recusa */}
        <div className="bg-ink rounded-xl p-3 border border-graph">
          <p className="text-xs font-bold text-mut mb-2 uppercase tracking-wide">Motivos de recusa prontos</p>
          <div className="flex gap-2 mb-2">
            <input
              value={novoMotivo}
              onChange={(e) => setNovoMotivo(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && novoMotivo.trim()) {
                  setMotivosRecusa((m) => [...m, novoMotivo.trim()]); setNovoMotivo("");
                }
              }}
              placeholder="Ex: Produto esgotado"
              className="flex-1 bg-coal rounded-lg px-3 py-2 border border-graph outline-none focus:border-mustard text-sm"
            />
            <button
              onClick={() => { if (novoMotivo.trim()) { setMotivosRecusa((m) => [...m, novoMotivo.trim()]); setNovoMotivo(""); } }}
              className="px-3 py-2 rounded-lg bg-mustard text-ink font-black text-sm"
            >+</button>
          </div>
          {motivosRecusa.length === 0 ? (
            <p className="text-[11px] text-mut/60">Nenhum motivo cadastrado — serão usados os padrões.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {motivosRecusa.map((m, i) => (
                <span key={i} className="flex items-center gap-1.5 bg-coal rounded-lg px-3 py-1.5 text-sm font-bold border border-graph">
                  {m}
                  <button onClick={() => setMotivosRecusa((arr) => arr.filter((_, j) => j !== i))}
                    className="text-mut hover:text-burnt ml-1"><X size={13} /></button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <button onClick={salvar} disabled={busy}
        className="w-full py-3 rounded-xl bg-mustard text-ink font-black disabled:opacity-50 flex items-center justify-center gap-2">
        {ok ? <><Check size={18} /> Salvo!</> : busy ? "Salvando..." : "Salvar alterações"}
      </button>

      {/* Prévia */}
      <div>
        <p className="text-xs font-bold text-mut mb-2 uppercase tracking-wide">Prévia do banner</p>
        <div className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-burnt via-[#C2451A] to-ink border border-mustard/20">
          {bannerUrl && (
            <>
              <img src={bannerUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/55" />
            </>
          )}
          <div className="relative">
            {!bannerUrl && <div className="absolute -right-4 -top-6 text-[90px] opacity-20 rotate-12 select-none">🍔</div>}
            {logoUrl && <img src={logoUrl} alt="" className="w-12 h-12 rounded-lg object-cover mb-2" />}
            <p className="text-ink font-black text-[10px] uppercase tracking-[0.2em] bg-mustard inline-block px-2 py-0.5 rounded-full mb-2">
              {selo || "Lote aberto agora"}
            </p>
            <h1 className="text-2xl font-black leading-tight mb-1">{titulo || "Faça seu pedido."}</h1>
            <p className="text-cream/80 text-sm whitespace-pre-line">{sub || "Escolha seus itens e envie."}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- HISTÓRICO (lotes arquivados) --------------------------------- */
function Historico({ data, reload }) {
  const lotes = data.lotes || [];
  const settings = data.settings || {};
  const [aberto, setAberto] = useState(null);
  const [gerando, setGerando] = useState(false);

  const excluirLote = async (lote) => {
    const msg =
      `Excluir o Lote #${lote.numero} (${brl(lote.total)})?\n\n` +
      `Esta ação é permanente. O lote sai do histórico e o valor deixa de contar no faturamento total. ` +
      `Se quiser guardar os dados antes, gere o PDF do lote primeiro.`;
    if (!confirm(msg)) return;
    await deleteLote(lote.id);
    reload();
  };

  const pdfGeral = async () => {
    setGerando(true);
    try { await gerarPdfHistoricoGeral(lotes, settings); }
    catch (e) { alert("Não foi possível gerar o PDF."); }
    finally { setGerando(false); }
  };

  const pdfLote = async (lote) => {
    setGerando(true);
    try { await gerarPdfLote(lote, settings); }
    catch (e) { alert("Não foi possível gerar o PDF."); }
    finally { setGerando(false); }
  };

  if (lotes.length === 0) {
    return (
      <div className="text-center py-12 bg-coal rounded-2xl border border-graph">
        <History size={36} className="text-mut mx-auto mb-3" />
        <p className="font-black text-lg">Nenhum lote arquivado ainda</p>
        <p className="text-mut text-sm mt-1">
          Quando você fechar e arquivar um lote no Dashboard, ele aparece aqui.
        </p>
      </div>
    );
  }

  const fmtData = (s) =>
    new Date(s).toLocaleString("pt-BR", {
      day: "2-digit", month: "2-digit", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 mb-2 flex-wrap">
        <h3 className="font-black text-xl flex items-center gap-2">
          <History size={20} className="text-mustard" /> Lotes arquivados ({lotes.length})
        </h3>
        <button onClick={pdfGeral} disabled={gerando}
          className="px-4 py-2.5 rounded-xl bg-graph hover:bg-mustard hover:text-ink font-bold text-sm flex items-center gap-2 disabled:opacity-50 transition">
          <Printer size={16} /> {gerando ? "Gerando..." : "PDF geral"}
        </button>
      </div>

      {lotes.map((lote) => {
        const expand = aberto === lote.id;
        const resumo = lote.resumo || {};
        return (
          <div key={lote.id} className="bg-coal rounded-2xl border border-graph overflow-hidden">
            <button
              onClick={() => setAberto(expand ? null : lote.id)}
              className="w-full p-5 flex items-center justify-between gap-3 text-left"
            >
              <div className="flex items-center gap-3">
                {expand ? <ChevronDown size={20} className="text-mustard" /> : <ChevronRight size={20} className="text-mut" />}
                <div>
                  <p className="font-black text-lg">Lote #{lote.numero}</p>
                  <p className="text-xs text-mut flex items-center gap-1">
                    <Calendar size={11} /> {fmtData(lote.arquivado_em)}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-black text-mustard text-lg">{brl(lote.total)}</p>
                <p className="text-xs text-mut">{lote.qtd_pedidos} pedido(s) · {lote.qtd_lanches} lanche(s)</p>
              </div>
            </button>

            {expand && (
              <div className="px-5 pb-5 space-y-4 border-t border-graph pt-4">
                {/* Contagem por lanche */}
                {(resumo.contagem || []).length > 0 && (
                  <div>
                    <p className="text-xs font-bold text-mut uppercase tracking-wide mb-2">Lanches vendidos</p>
                    <div className="flex flex-wrap gap-2">
                      {resumo.contagem.map((c, i) => (
                        <span key={i} className="bg-ink rounded-lg px-3 py-1.5 text-sm font-bold">
                          {c.emoji} {c.nome}: <span className="text-mustard">{c.total}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Lista de compras consolidada */}
                {(resumo.compras || []).length > 0 && (
                  <div>
                    <p className="text-xs font-bold text-mut uppercase tracking-wide mb-2">Lista de compras</p>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {resumo.compras.map((item, i) => (
                        <div key={i} className="bg-ink rounded-lg px-3 py-2 flex justify-between text-sm">
                          <span>{item.nome}</span>
                          <span className="font-bold text-mustard">{item.qtd} {item.unidade}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Pedidos detalhados */}
                {(resumo.pedidos || []).length > 0 && (
                  <div>
                    <p className="text-xs font-bold text-mut uppercase tracking-wide mb-2">Pedidos ({resumo.pedidos.length})</p>
                    <div className="space-y-2">
                      {resumo.pedidos.map((p, i) => (
                        <div key={i} className="bg-ink rounded-xl p-3">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-bold">{p.cliente}</p>
                              <p className="text-xs text-mut flex items-center gap-1"><Phone size={10} /> {p.telefone}</p>
                            </div>
                            <span className="font-black text-mustard text-sm">{brl(p.total)}</span>
                          </div>
                          <ul className="mt-2 space-y-0.5">
                            {(p.itens || []).map((it, j) => (
                              <li key={j} className="text-sm">
                                <span className="text-mustard font-bold">{it.qtd}x</span> {it.nome}
                                {(it.removidos || []).length > 0 && (
                                  <span className="text-xs text-burnt font-bold"> · sem: {it.removidos.join(", ")}</span>
                                )}
                                {it.observacao && <span className="text-xs text-mut italic"> · {it.observacao}</span>}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {/* Ações do lote */}
                <div className="flex gap-2 pt-2 border-t border-graph">
                  <button onClick={() => pdfLote(lote)} disabled={gerando}
                    className="flex-1 py-2.5 rounded-xl bg-graph hover:bg-mustard hover:text-ink font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50 transition">
                    <Printer size={16} /> PDF deste lote
                  </button>
                  <button onClick={() => excluirLote(lote)}
                    className="px-4 py-2.5 rounded-xl bg-graph text-mut hover:text-burnt hover:bg-ink font-bold text-sm flex items-center justify-center gap-2 transition">
                    <Trash2 size={16} /> Excluir
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ── PDF: histórico geral (resumo de todos os lotes) ── */
async function gerarPdfHistoricoGeral(lotes, settings) {
  if (!window.jspdf) {
    await new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
      s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const marca = settings?.marca || "Guilucca";
  let y = 18;

  doc.setFontSize(18); doc.setFont(undefined, "bold");
  doc.text(marca, 15, y); y += 7;
  doc.setFontSize(11); doc.setFont(undefined, "normal");
  doc.text("Histórico de Lotes — Resumo Geral", 15, y); y += 6;
  doc.setFontSize(10);
  doc.text(`Gerado em: ${new Date().toLocaleString("pt-BR")}`, 15, y); y += 8;
  doc.setDrawColor(200); doc.line(15, y, 195, y); y += 8;

  // Cabeçalho da tabela
  doc.setFont(undefined, "bold"); doc.setFontSize(11);
  doc.text("Lote", 15, y);
  doc.text("Data", 40, y);
  doc.text("Pedidos", 110, y);
  doc.text("Itens", 140, y);
  doc.text("Total", 195, y, { align: "right" });
  y += 5; doc.setDrawColor(220); doc.line(15, y, 195, y); y += 5;

  doc.setFont(undefined, "normal");
  let totalGeral = 0;
  const ordenados = [...lotes].sort((a, b) => (a.numero || 0) - (b.numero || 0));
  for (const l of ordenados) {
    if (y > 275) { doc.addPage(); y = 20; }
    const data = new Date(l.arquivado_em).toLocaleDateString("pt-BR");
    doc.text(`#${l.numero}`, 15, y);
    doc.text(data, 40, y);
    doc.text(String(l.qtd_pedidos || 0), 110, y);
    doc.text(String(l.qtd_lanches || 0), 140, y);
    doc.text(brl(l.total), 195, y, { align: "right" });
    totalGeral += Number(l.total) || 0;
    y += 6;
  }
  y += 2; doc.setDrawColor(200); doc.line(15, y, 195, y); y += 7;
  doc.setFont(undefined, "bold"); doc.setFontSize(13);
  doc.text("Total geral", 15, y);
  doc.text(brl(totalGeral), 195, y, { align: "right" });

  doc.save(`historico-geral-${new Date().toISOString().slice(0, 10)}.pdf`);
}

/* ── PDF: um lote detalhado (com os pedidos) ── */
async function gerarPdfLote(lote, settings) {
  if (!window.jspdf) {
    await new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
      s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const marca = settings?.marca || "Guilucca";
  const resumo = lote.resumo || {};
  let y = 18;

  doc.setFontSize(18); doc.setFont(undefined, "bold");
  doc.text(marca, 15, y); y += 7;
  doc.setFontSize(13); doc.setFont(undefined, "bold");
  doc.text(`Lote #${lote.numero}`, 15, y); y += 6;
  doc.setFontSize(10); doc.setFont(undefined, "normal");
  doc.text(`Arquivado em: ${new Date(lote.arquivado_em).toLocaleString("pt-BR")}`, 15, y); y += 5;
  doc.text(`${lote.qtd_pedidos || 0} pedido(s) · ${lote.qtd_lanches || 0} item(ns) · Total: ${brl(lote.total)}`, 15, y); y += 8;
  doc.setDrawColor(200); doc.line(15, y, 195, y); y += 8;

  // Produtos vendidos
  if ((resumo.contagem || []).length > 0) {
    doc.setFontSize(12); doc.setFont(undefined, "bold");
    doc.text("Produtos vendidos", 15, y); y += 6;
    doc.setFontSize(11); doc.setFont(undefined, "normal");
    for (const c of resumo.contagem) {
      if (y > 278) { doc.addPage(); y = 20; }
      doc.text(String(c.nome), 15, y);
      doc.setFont(undefined, "bold");
      doc.text(`${c.total} un`, 195, y, { align: "right" });
      doc.setFont(undefined, "normal");
      y += 6;
    }
    y += 3;
  }

  // Pedidos detalhados
  if ((resumo.pedidos || []).length > 0) {
    if (y > 265) { doc.addPage(); y = 20; }
    doc.setDrawColor(220); doc.line(15, y, 195, y); y += 7;
    doc.setFontSize(12); doc.setFont(undefined, "bold");
    doc.text(`Pedidos (${resumo.pedidos.length})`, 15, y); y += 7;
    for (const p of resumo.pedidos) {
      if (y > 270) { doc.addPage(); y = 20; }
      doc.setFontSize(11); doc.setFont(undefined, "bold");
      doc.text(`${p.cliente || "Cliente"}`, 15, y);
      doc.text(brl(p.total), 195, y, { align: "right" });
      y += 5;
      doc.setFontSize(9); doc.setFont(undefined, "normal");
      if (p.telefone) { doc.text(String(p.telefone), 15, y); y += 4; }
      for (const it of (p.itens || [])) {
        if (y > 285) { doc.addPage(); y = 20; }
        let linha = `   ${it.qtd}x ${it.nome}`;
        if ((it.removidos || []).length > 0) linha += ` (sem: ${it.removidos.join(", ")})`;
        doc.text(linha, 15, y); y += 4;
      }
      y += 3;
    }
  }

  doc.save(`lote-${lote.numero}-${new Date().toISOString().slice(0, 10)}.pdf`);
}

/* ---------- APROVAÇÃO (fila de aceite de pedidos) ------------------------ */
function Aprovacao({ data, reload }) {
  const settings = data.settings || {};
  const pendentes = data.orders
    .filter((o) => o.status === "pendente")
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  const [processando, setProcessando] = useState(null);
  const [recusandoId, setRecusandoId] = useState(null); // qual pedido está com o menu de motivo aberto
  const motivos = settings.motivos_recusa || [
    "Produto esgotado", "Fora da área de entrega", "Fora do horário de atendimento", "Não foi possível confirmar o pagamento",
  ];

  const aceitar = async (id) => {
    setProcessando(id);
    try { await aceitarPedido(id); reload(); } finally { setProcessando(null); }
  };
  const aceitarEAvisar = async (order) => {
    setProcessando(order.id);
    try {
      await aceitarPedido(order.id);
      avisarAceiteWhatsApp(order, settings); // abre WhatsApp com PIX
      reload();
    } finally { setProcessando(null); }
  };
  const recusar = async (id) => {
    setProcessando(id);
    try { await recusarPedido(id); reload(); } finally { setProcessando(null); setRecusandoId(null); }
  };
  const recusarEAvisar = async (order, motivo) => {
    setProcessando(order.id);
    try {
      await recusarPedido(order.id);
      avisarRecusaWhatsApp(order, settings, motivo); // abre WhatsApp com o motivo
      reload();
    } finally { setProcessando(null); setRecusandoId(null); }
  };

  const fmtHora = (s) =>
    new Date(s).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

  if (pendentes.length === 0) {
    return (
      <div className="text-center py-12 bg-coal rounded-2xl border border-graph">
        <Bell size={36} className="text-mut mx-auto mb-3" />
        <p className="font-black text-lg">Nenhum pedido aguardando</p>
        <p className="text-mut text-sm mt-1">
          Pedidos novos aparecem aqui para você aceitar antes de irem à cozinha.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-mustard/10 border border-mustard/30 rounded-xl p-3">
        <p className="text-sm font-bold text-mustard">
          {pendentes.length} {pendentes.length === 1 ? "pedido aguardando" : "pedidos aguardando"} sua confirmação.
          Aceite para enviar à cozinha, ou recuse se for duplicado.
        </p>
      </div>

      {pendentes.map((o) => {
        const busy = processando === o.id;
        return (
          <div key={o.id} className="bg-coal rounded-2xl border border-mustard/30 p-4">
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <p className="font-black text-lg leading-tight">{o.cliente}</p>
                <p className="text-xs text-mut flex items-center gap-1 mt-0.5">
                  <Phone size={11} /> {o.telefone} · {fmtHora(o.created_at)}
                </p>
                {o.entrega_texto && (
                  <p className="text-xs text-cream flex items-start gap-1 mt-1">
                    <MapPin size={11} className="text-mustard shrink-0 mt-0.5" /> {o.entrega_texto}
                  </p>
                )}
              </div>
              <div className="text-right">
                <span className="font-black text-mustard text-lg block">{brl(o.total)}</span>
                <span className="text-xs text-mut">{PAGAMENTO_LABEL[o.pagamento_forma] || o.pagamento_forma}</span>
              </div>
            </div>

            <ul className="space-y-1.5 mb-4 bg-ink rounded-xl p-3">
              {(o.order_items || []).map((it) => (
                <li key={it.id} className="text-sm">
                  <span className="font-black text-mustard">{it.qtd}x</span> {it.nome_lanche}
                  {(it.removidos || []).length > 0 && (
                    <span className="block text-xs text-burnt font-bold ml-5">sem: {(it.removidos || []).join(", ")}</span>
                  )}
                  {it.observacao && <span className="block text-xs text-mut italic ml-5">↳ {it.observacao}</span>}
                </li>
              ))}
            </ul>

            <div className="space-y-2">
              {recusandoId === o.id ? (
                <div className="bg-ink rounded-xl p-3 border border-burnt/40 space-y-2">
                  <p className="text-xs font-bold text-mut uppercase tracking-wide">Motivo da recusa</p>
                  {motivos.map((m, i) => (
                    <button key={i} onClick={() => recusarEAvisar(o, m)} disabled={busy}
                      className="w-full py-2.5 rounded-lg bg-coal hover:bg-graph text-left px-3 text-sm font-bold flex items-center justify-between gap-2 disabled:opacity-50 transition">
                      {m}
                      <MessageCircle size={15} className="text-[#25D366] shrink-0" />
                    </button>
                  ))}
                  <div className="flex gap-2 pt-1">
                    <button onClick={() => setRecusandoId(null)} disabled={busy}
                      className="flex-1 py-2 rounded-lg bg-graph text-mut font-bold text-sm disabled:opacity-50">
                      Voltar
                    </button>
                    <button onClick={() => recusar(o.id)} disabled={busy}
                      className="flex-1 py-2 rounded-lg bg-graph text-mut hover:text-burnt font-bold text-sm disabled:opacity-50">
                      Recusar sem avisar
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <button onClick={() => aceitarEAvisar(o)} disabled={busy}
                    className="w-full py-3 rounded-xl bg-[#25D366] text-[#0a3d1c] font-black flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.98] transition">
                    <MessageCircle size={18} /> {busy ? "..." : "Aceitar e avisar cliente (WhatsApp + PIX)"}
                  </button>
                  <button onClick={() => setRecusandoId(o.id)} disabled={busy}
                    className="w-full py-3 rounded-xl bg-burnt text-white font-black flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.98] transition">
                    <X size={18} /> Recusar e avisar cliente
                  </button>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- ANÚNCIOS (parceiros/patrocinadores) -------------------------- */
const ANUNCIO_VAZIO = {
  id: null, titulo: "", texto: "", imagem_url: null, anunciante: "", botao_texto: "Clique aqui e saiba mais",
  destino: "whatsapp", whatsapp: "", mensagem: "Olá! Vi o anúncio no app de pedidos e quero saber mais.",
  url: "", no_acompanhamento: true, no_cardapio: false, ativo: true,
};

function Anuncios({ data, reload }) {
  const anuncios = data.anuncios;
  const [editando, setEditando] = useState(null);

  if (anuncios === null) {
    return (
      <div className="bg-[#2a2418] border border-[#5c4f2f] rounded-2xl p-5 text-sm text-[#E8C977]">
        Falta criar a tabela de anúncios no Supabase. Rode o arquivo <strong>guilucca-migracao-anuncios-minimo.sql</strong> no SQL Editor e recarregue esta página.
      </div>
    );
  }

  if (editando) {
    return <AnuncioForm inicial={editando} marcaLoja={data.settings?.marca || ""} onCancel={() => setEditando(null)} onSaved={() => { setEditando(null); reload(); }} />;
  }

  const alternarAtivo = async (a) => { await setAnuncioCampos(a.id, { ativo: !a.ativo }); reload(); };
  const zerar = async (a) => {
    if (!confirm(`Zerar visualizações e cliques de "${a.titulo || "anúncio"}"?`)) return;
    await setAnuncioCampos(a.id, { visualizacoes: 0, cliques: 0 }); reload();
  };
  const excluir = async (a) => {
    if (!confirm(`Excluir o anúncio "${a.titulo || "sem título"}"?`)) return;
    await deleteAnuncio(a.id); reload();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h3 className="font-black text-xl flex items-center gap-2">
            <Megaphone size={20} className="text-mustard" /> Anúncios de parceiros
          </h3>
          <p className="text-sm text-mut mt-1">Aparecem para o cliente na tela de acompanhamento e/ou no fim do cardápio.</p>
        </div>
        <button onClick={() => setEditando({ ...ANUNCIO_VAZIO })}
          className="px-4 py-2.5 rounded-xl bg-mustard text-ink font-black flex items-center gap-2">
          <Plus size={18} /> Novo anúncio
        </button>
      </div>

      {anuncios.length === 0 ? (
        <p className="text-mut text-center py-10 bg-coal rounded-2xl border border-graph">
          Nenhum anúncio ainda. Crie o primeiro para testar.
        </p>
      ) : (
        <div className="space-y-3">
          {anuncios.map((a) => {
            const taxa = a.visualizacoes > 0 ? (a.cliques / a.visualizacoes) * 100 : 0;
            const semLink = !linkAnuncio(a);
            return (
              <div key={a.id} className={`bg-coal rounded-2xl border border-graph p-4 ${a.ativo ? "" : "opacity-60"}`}>
                <div className="flex items-start gap-3">
                  {a.imagem_url
                    ? <img src={a.imagem_url} alt="" className="w-16 h-16 rounded-lg object-cover shrink-0" />
                    : <div className="w-16 h-16 rounded-lg bg-ink grid place-items-center shrink-0"><Megaphone size={22} className="text-mut" /></div>}
                  <div className="flex-1 min-w-0">
                    <p className="font-black truncate">{a.titulo || "Sem título"}</p>
                    <p className="text-xs text-mut mt-0.5">
                      {[a.no_acompanhamento && "Acompanhamento", a.no_cardapio && "Cardápio"].filter(Boolean).join(" + ") || "Nenhuma posição marcada"}
                      {" · "}{a.destino === "site" ? "Site" : "WhatsApp"}
                    </p>
                    {semLink && <p className="text-xs text-burnt font-bold mt-1">Sem destino preenchido — não aparece no app.</p>}
                  </div>
                  <span className={`text-[11px] font-black px-2 py-1 rounded-full shrink-0 ${a.ativo ? "bg-[#7BC96F] text-[#11200d]" : "bg-graph text-mut"}`}>
                    {a.ativo ? "No ar" : "Pausado"}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 mt-3">
                  <div className="bg-ink rounded-lg px-3 py-2">
                    <p className="text-[10px] text-mut font-bold uppercase flex items-center gap-1"><Eye size={11} /> Vistos</p>
                    <p className="font-black text-lg">{a.visualizacoes}</p>
                  </div>
                  <div className="bg-ink rounded-lg px-3 py-2">
                    <p className="text-[10px] text-mut font-bold uppercase flex items-center gap-1"><MousePointerClick size={11} /> Cliques</p>
                    <p className="font-black text-lg">{a.cliques}</p>
                  </div>
                  <div className="bg-ink rounded-lg px-3 py-2">
                    <p className="text-[10px] text-mut font-bold uppercase">Taxa</p>
                    <p className="font-black text-lg text-mustard">{taxa.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%</p>
                  </div>
                </div>

                <div className="flex gap-2 mt-3 flex-wrap">
                  <button onClick={() => setEditando(a)}
                    className="flex-1 py-2 rounded-lg bg-graph hover:bg-mustard hover:text-ink font-bold text-sm flex items-center justify-center gap-1.5 transition">
                    <Pencil size={14} /> Editar
                  </button>
                  <button onClick={() => alternarAtivo(a)}
                    className="flex-1 py-2 rounded-lg bg-graph font-bold text-sm flex items-center justify-center gap-1.5 transition hover:text-cream text-mut">
                    <Power size={14} /> {a.ativo ? "Pausar" : "Ativar"}
                  </button>
                  <button onClick={() => zerar(a)}
                    className="py-2 px-3 rounded-lg bg-graph text-mut hover:text-cream font-bold text-sm transition">
                    Zerar
                  </button>
                  <button onClick={() => excluir(a)}
                    className="py-2 px-3 rounded-lg bg-graph text-mut hover:text-burnt transition">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <p className="text-[11px] text-mut/70">
        "Vistos" conta 1 vez por pessoa a cada visita (recarregar a página não infla o número). "Taxa" = cliques ÷ vistos.
      </p>
    </div>
  );
}

function AnuncioForm({ inicial, onCancel, onSaved, marcaLoja = "" }) {
  const [a, setA] = useState(inicial);
  const [busy, setBusy] = useState(false);
  const [subindo, setSubindo] = useState(false);
  const [erro, setErro] = useState("");
  const set = (k, v) => setA((x) => ({ ...x, [k]: v }));
  const inputCls = "w-full bg-ink rounded-xl px-4 py-3 border border-graph outline-none focus:border-mustard text-sm";

  const enviarImagem = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setSubindo(true); setErro("");
    try { set("imagem_url", await uploadImagemAnuncio(f)); }
    catch (_) { setErro("Não foi possível enviar a imagem."); }
    finally { setSubindo(false); e.target.value = ""; }
  };

  const salvar = async () => {
    if (!a.titulo.trim() && !a.imagem_url) { setErro("Coloque pelo menos um título ou uma imagem."); return; }
    if (!linkAnuncio(a)) { setErro(a.destino === "site" ? "Informe o endereço do site." : "Informe o número de WhatsApp."); return; }
    if (!a.no_acompanhamento && !a.no_cardapio) { setErro("Marque pelo menos uma posição."); return; }
    setBusy(true); setErro("");
    try { await saveAnuncio(a); onSaved(); }
    catch (_) { setErro("Erro ao salvar. Confira a conexão e tente de novo."); setBusy(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-black text-xl">{a.id ? "Editar anúncio" : "Novo anúncio"}</h3>
        <button onClick={onCancel} className="text-mut hover:text-cream p-1"><X size={22} /></button>
      </div>

      <div className="grid md:grid-cols-2 gap-5 items-start">
        <div className="bg-coal rounded-2xl border border-graph p-5 space-y-4">
          {/* Imagem */}
          <div>
            <label className="text-xs font-bold text-mut mb-1.5 block uppercase tracking-wide">Imagem (opcional)</label>
            <div className="flex items-center gap-2 flex-wrap">
              <label className="px-4 py-2.5 rounded-xl bg-graph hover:bg-mustard hover:text-ink font-bold text-sm cursor-pointer flex items-center gap-2 transition">
                <Upload size={16} /> {subindo ? "Enviando..." : a.imagem_url ? "Trocar imagem" : "Enviar imagem"}
                <input type="file" accept="image/*" onChange={enviarImagem} className="hidden" disabled={subindo} />
              </label>
              {a.imagem_url && (
                <button onClick={() => set("imagem_url", null)} className="text-sm text-mut hover:text-burnt font-bold">Remover</button>
              )}
            </div>
            <p className="text-[11px] text-mut/60 mt-1.5">Formato deitado funciona melhor (ex: 1200 × 630). A imagem é reduzida automaticamente.</p>
          </div>

          <LabeledInput label="Nome do anunciante" value={a.anunciante || ""} onChange={(v) => set("anunciante", v)} placeholder="Ex: Trinity Solaris" />
          <p className="text-[11px] text-mut/60 -mt-2">Aparece no aviso "Você vai falar com ..., um parceiro" — evita o cliente achar que é a loja.</p>

          <LabeledInput label="Título" value={a.titulo} onChange={(v) => set("titulo", v)} placeholder="Ex: Conta de luz alta? Gere sua própria energia" />

          <div>
            <label className="text-xs font-bold text-mut mb-1.5 block uppercase tracking-wide">Texto</label>
            <textarea value={a.texto} onChange={(e) => set("texto", e.target.value)} rows={3}
              placeholder="Ex: Simulação gratuita de energia solar para sua casa. Atendemos São Paulo e região."
              className={inputCls + " resize-y"} />
          </div>

          <LabeledInput label="Texto do botão" value={a.botao_texto} onChange={(v) => set("botao_texto", v)} placeholder="Ex: Clique aqui e saiba mais" />

          {/* Destino */}
          <div>
            <label className="text-xs font-bold text-mut mb-1.5 block uppercase tracking-wide">Ao clicar, abrir</label>
            <div className="grid grid-cols-2 gap-2">
              {[{ id: "whatsapp", label: "WhatsApp", icon: MessageCircle }, { id: "site", label: "Site", icon: ExternalLinkIcon }].map((d) => {
                const Icon = d.icon;
                const ativo = a.destino === d.id;
                return (
                  <button key={d.id} onClick={() => set("destino", d.id)}
                    className={`py-2.5 rounded-xl border font-bold text-sm flex items-center justify-center gap-2 transition ${ativo ? "bg-mustard text-ink border-transparent" : "bg-ink border-graph text-mut"}`}>
                    <Icon size={16} /> {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          {a.destino === "site" ? (
            <LabeledInput label="Endereço do site" value={a.url} onChange={(v) => set("url", v)} placeholder="Ex: trinitysolaris.com.br" />
          ) : (
            <>
              <LabeledInput label="Número de WhatsApp" value={a.whatsapp} onChange={(v) => set("whatsapp", v)} placeholder="Ex: 11 91234-5678" />
              <div>
                <label className="text-xs font-bold text-mut mb-1.5 block uppercase tracking-wide">Mensagem que já vem escrita</label>
                <textarea value={a.mensagem} onChange={(e) => set("mensagem", e.target.value)} rows={2} className={inputCls + " resize-y"} />
              </div>
            </>
          )}

          {/* Posições */}
          <div className="space-y-3 border-t border-graph pt-4">
            <ToggleRow titulo="Na tela de acompanhamento" sub="Depois do pedido, enquanto o cliente aguarda. Melhor lugar." on={a.no_acompanhamento} onToggle={() => set("no_acompanhamento", !a.no_acompanhamento)} />
            <ToggleRow titulo="No fim do cardápio" sub="Abaixo dos produtos, antes do carrinho." on={a.no_cardapio} onToggle={() => set("no_cardapio", !a.no_cardapio)} />
            <ToggleRow titulo="No ar" sub="Desligue para pausar sem apagar." on={a.ativo} onToggle={() => set("ativo", !a.ativo)} />
          </div>

          {erro && <p className="text-sm text-burnt font-bold">{erro}</p>}

          <div className="flex gap-2">
            <button onClick={onCancel} className="flex-1 py-3 rounded-xl bg-graph text-mut font-bold">Cancelar</button>
            <button onClick={salvar} disabled={busy || subindo}
              className="flex-1 py-3 rounded-xl bg-mustard text-ink font-black disabled:opacity-50">
              {busy ? "Salvando..." : "Salvar anúncio"}
            </button>
          </div>
        </div>

        {/* Prévia ao vivo */}
        <div className="md:sticky md:top-4">
          <p className="text-xs font-bold text-mut mb-2 uppercase tracking-wide">Prévia (como o cliente vê)</p>
          <div className="bg-ink rounded-2xl p-3 border border-graph">
            <AnuncioCard anuncio={a} loja={marcaLoja} onAbrir={() => { const l = linkAnuncio(a); if (l) window.open(l, "_blank", "noopener"); }} />
          </div>
          <p className="text-[11px] text-mut/60 mt-2">Clicar na prévia testa o link, mas não conta como clique.</p>
        </div>
      </div>
    </div>
  );
}


const campoTextoCls = "w-full bg-ink rounded-xl px-4 py-3 border border-graph outline-none focus:border-mustard text-sm font-bold";

/* ---------- CUSTOS E LUCRO ------------------------------------------------
   Painel de lucro + cadastro simples de custos:
   insumos (preço de compra), produtos (embalagem/extras), custos fixos e por pedido. */
const PERIODOS_LUCRO = [
  { id: "mes", label: "Este mês" },
  { id: "mes_passado", label: "Mês passado" },
  { id: "30d", label: "30 dias" },
  { id: "ano", label: "Ano" },
];
const pct = (v) => `${Math.round((v || 0) * 100)}%`;
const corMargem = (m) => (m >= 0.5 ? "text-[#7BC96F]" : m >= 0.3 ? "text-mustard" : "text-burnt");
const paraCampo = (n) => {
  const v = Number(n) || 0;
  if (v <= 0) return "";
  return Number.isInteger(v) ? String(v) : v.toFixed(2).replace(".", ",");
};

function CustosLucro({ data, reload }) {
  const [sub, setSub] = useState("painel");
  if (data.custos === null) {
    return (
      <div className="bg-coal rounded-2xl border border-burnt/50 p-6 space-y-2">
        <h2 className="font-black text-xl">Custos e Lucro</h2>
        <p className="text-mut text-sm">
          Para usar esta aba, rode o arquivo <b className="text-cream">guilucca-migracao-custos.sql</b> no SQL Editor do Supabase e recarregue a página.
        </p>
      </div>
    );
  }
  const subs = [
    { id: "painel", label: "Painel" },
    { id: "insumos", label: "Insumos" },
    { id: "produtos", label: "Produtos" },
    { id: "fixos", label: "Custos gerais" },
  ];
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-black text-2xl">Custos e Lucro</h2>
        <p className="text-sm text-mut mt-1">Quanto sobra de verdade depois dos custos. Só conta pedidos com pagamento confirmado.</p>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {subs.map((s) => (
          <button key={s.id} onClick={() => setSub(s.id)}
            className={`px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition ${sub === s.id ? "bg-mustard text-ink" : "bg-coal border border-graph text-mut hover:text-cream"}`}>
            {s.label}
          </button>
        ))}
      </div>
      {sub === "painel" && <LucroPainel data={data} irPara={setSub} />}
      {sub === "insumos" && <CustoInsumos data={data} reload={reload} />}
      {sub === "produtos" && <CustoProdutos data={data} reload={reload} />}
      {sub === "fixos" && <CustosGerais data={data} reload={reload} />}
    </div>
  );
}

function LucroPainel({ data, irPara }) {
  const [periodo, setPeriodo] = useState("mes");
  const r = useMemo(() => calcLucro({
    orders: data.orders, lotes: data.lotes, burgers: data.burgers,
    ingredients: data.ingredients, custos: data.custos || [], periodo,
  }), [data, periodo]);

  const top = (arr, campo, n = 5) => [...arr].filter((p) => p.qtd > 0).sort((a, b) => b[campo] - a[campo]).slice(0, n);
  const maisVendidos = top(r.produtos, "qtd");
  // lucro/margem só de produtos com custo completo (senão o ranking engana)
  const maisLucro = top(r.produtos.filter((p) => p.completo), "lucro");
  const melhorMargem = top(r.produtos.filter((p) => p.completo), "margem");
  const progresso = r.equilibrio ? Math.min(100, Math.round((r.faturamento / r.equilibrio) * 100)) : 0;
  const positivo = r.lucroLiquido >= 0;

  const Kpi = ({ titulo, valor, sub, cor = "text-cream" }) => (
    <div className="bg-coal rounded-2xl border border-graph p-4">
      <p className="text-[11px] font-bold text-mut uppercase tracking-wide">{titulo}</p>
      <p className={`text-xl font-black mt-1 ${cor}`}>{valor}</p>
      {sub && <p className="text-[11px] text-mut mt-0.5">{sub}</p>}
    </div>
  );
  const Ranking = ({ titulo, itens, valor }) => (
    <div className="bg-coal rounded-2xl border border-graph p-4">
      <p className="font-black mb-3">{titulo}</p>
      {itens.length === 0 ? <p className="text-sm text-mut">Sem vendas no período.</p> : (
        <ol className="space-y-2">
          {itens.map((p, i) => (
            <li key={p.id} className="flex items-center gap-2 text-sm">
              <span className={`w-6 h-6 rounded-full grid place-items-center text-xs font-black shrink-0 ${i === 0 ? "bg-mustard text-ink" : "bg-graph text-mut"}`}>{i + 1}</span>
              <span className="flex-1 truncate font-bold">{p.nome}</span>
              <span className="font-black text-mustard shrink-0">{valor(p)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex gap-2 flex-wrap">
        {PERIODOS_LUCRO.map((p) => (
          <button key={p.id} onClick={() => setPeriodo(p.id)}
            className={`px-3 py-1.5 rounded-lg text-sm font-bold border transition ${periodo === p.id ? "bg-mustard/15 border-mustard text-mustard" : "bg-ink border-graph text-mut"}`}>
            {p.label}
          </button>
        ))}
      </div>

      {r.semCusto > 0 && (
        <button onClick={() => irPara("insumos")}
          className="w-full text-left bg-burnt/10 border border-burnt/50 rounded-xl px-4 py-3">
          <p className="text-sm font-black text-[#F2A37E]">⚠️ {r.semCusto} produto(s) vendido(s) sem custo completo</p>
          <p className="text-xs text-mut mt-0.5">O lucro deles aparece maior do que é. Toque aqui para preencher o preço dos insumos.</p>
        </button>
      )}

      {/* Resultado principal */}
      <div className={`rounded-2xl border p-5 ${positivo ? "bg-[#7BC96F]/10 border-[#7BC96F]/40" : "bg-burnt/10 border-burnt/50"}`}>
        <p className="text-xs font-bold text-mut uppercase tracking-wide">Lucro líquido</p>
        <p className={`text-4xl font-black mt-1 ${positivo ? "text-[#7BC96F]" : "text-burnt"}`}>{brl(r.lucroLiquido)}</p>
        <p className="text-sm text-mut mt-1">
          {r.faturamento > 0 ? `${pct(r.margemLiquida)} do faturamento · ` : ""}{r.pedidos} pedido(s) pago(s) · {r.itens} item(ns)
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Kpi titulo="Faturamento" valor={brl(r.faturamento)} sub={`Ticket médio ${brl(r.ticketMedio)}`} cor="text-mustard" />
        <Kpi titulo="Custo dos produtos" valor={brl(r.cmv + r.custoPedidos)} sub={r.custoPedidos > 0 ? `inclui ${brl(r.custoPedidos)} por pedido` : "insumos + embalagens"} />
        <Kpi titulo="Lucro bruto" valor={brl(r.lucroBruto)} sub={`margem ${pct(r.margemBruta)}`} cor={corMargem(r.margemBruta)} />
        <Kpi titulo="Custos fixos" valor={brl(r.fixos)} sub={r.meses > 1 ? `${brl(r.mensal)}/mês × ${r.meses}` : "gás, energia, etc."} />
      </div>

      {/* Ponto de equilíbrio */}
      {r.fixos > 0 && (
        <div className="bg-coal rounded-2xl border border-graph p-4 space-y-2">
          <div className="flex justify-between gap-3 text-sm">
            <span className="font-bold">Para pagar os custos fixos</span>
            <span className="font-black text-mustard">{r.equilibrio ? brl(r.equilibrio) : "—"}</span>
          </div>
          <div className="h-2.5 rounded-full bg-ink overflow-hidden">
            <div className={`h-full ${progresso >= 100 ? "bg-[#7BC96F]" : "bg-gradient-to-r from-mustard to-burnt"}`} style={{ width: `${progresso}%` }} />
          </div>
          <p className="text-xs text-mut">
            {r.equilibrio
              ? progresso >= 100
                ? "Custos fixos pagos. Daqui pra frente, o lucro bruto vira lucro de verdade."
                : `Faltam ${brl(r.equilibrio - r.faturamento)} de faturamento (${progresso}% do caminho).`
              : "Sem vendas no período para calcular."}
          </p>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <Ranking titulo="🔥 Mais pedidos" itens={maisVendidos} valor={(p) => `${p.qtd} un`} />
        <Ranking titulo="💰 Mais lucro (total)" itens={maisLucro} valor={(p) => brl(p.lucro)} />
        <Ranking titulo="📈 Melhor margem" itens={melhorMargem} valor={(p) => pct(p.margem)} />
      </div>

      {/* Tabela por produto */}
      {r.produtos.length > 0 && (
        <div className="bg-coal rounded-2xl border border-graph overflow-hidden">
          <p className="font-black px-4 pt-4 pb-2">Por produto</p>
          <div className="divide-y divide-graph">
            {[...r.produtos].sort((a, b) => b.lucro - a.lucro).map((p) => (
              <div key={p.id} className="px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold truncate">{p.nome}{!p.existe && <span className="text-[10px] text-mut ml-1">(excluído)</span>}</p>
                  <p className={`font-black shrink-0 ${p.completo ? corMargem(p.margem) : "text-mut"}`}>{p.completo ? brl(p.lucro) : "?"}</p>
                </div>
                <p className="text-xs text-mut mt-0.5">
                  {p.qtd} vendido(s) · preço {brl(p.precoMedio)} · custo {p.completo ? brl(p.custoUnit) : <span className="text-burnt font-bold">incompleto</span>} {p.completo && <> · margem <b className={corMargem(p.margem)}>{pct(p.margem)}</b></>}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
      <p className="text-[11px] text-mut/70">
        O custo usa os preços de compra cadastrados hoje. Se o preço de um insumo mudar, atualize em "Insumos" e o painel recalcula.
      </p>
    </div>
  );
}

/* Preço de compra de cada insumo: "paguei R$ X por Y unidades" */
function CustoInsumos({ data, reload }) {
  const ingredients = [...(data.ingredients || [])].sort((a, b) => String(a.nome).localeCompare(String(b.nome)));
  const usados = new Set((data.burgers || []).flatMap((b) => (b.ficha || []).map((f) => f.ingredienteId)));
  if (ingredients.length === 0) {
    return <p className="text-mut bg-coal rounded-2xl border border-graph p-5">Nenhum insumo cadastrado. Cadastre em Ficha Técnica → Ingredientes.</p>;
  }
  const semPreco = ingredients.filter((i) => usados.has(i.id) && custoUnitarioInsumo(i) <= 0).length;
  return (
    <div className="space-y-3">
      <p className="text-sm text-mut">
        Coloque quanto você paga na compra. Ex: <b className="text-cream">R$ 32,00 por 1000 g</b> de calabresa, ou <b className="text-cream">R$ 18,00 por 10 un</b> de pão. O sistema calcula o custo de cada produto pela ficha técnica.
      </p>
      {semPreco > 0 && <p className="text-xs font-bold text-burnt">{semPreco} insumo(s) usados nos produtos ainda sem preço.</p>}
      {ingredients.map((i) => <LinhaInsumo key={i.id} ing={i} usado={usados.has(i.id)} reload={reload} />)}
    </div>
  );
}

function LinhaInsumo({ ing, usado, reload }) {
  const [custo, setCusto] = useState(paraCampo(ing.custo_compra));
  const [qtd, setQtd] = useState(paraCampo(ing.qtd_compra));
  const [estado, setEstado] = useState(""); // "", "salvando", "ok", "erro"
  const mudou = numeroBR(custo) !== (Number(ing.custo_compra) || 0) || numeroBR(qtd) !== (Number(ing.qtd_compra) || 0);
  const unit = numeroBR(custo) > 0 && numeroBR(qtd) > 0 ? numeroBR(custo) / numeroBR(qtd) : 0;
  const salvar = async () => {
    setEstado("salvando");
    try { await setIngredienteCusto(ing.id, numeroBR(custo), numeroBR(qtd)); setEstado("ok"); reload(); }
    catch (_) { setEstado("erro"); }
  };
  const fmtUnit = (v) => (v >= 0.1 ? brl(v) : `R$ ${v.toFixed(4).replace(".", ",")}`);
  return (
    <div className={`bg-coal rounded-xl border p-3 ${usado && unit <= 0 ? "border-burnt/50" : "border-graph"}`}>
      <div className="flex items-center justify-between gap-2 mb-2">
        <p className="font-bold truncate">{ing.nome} {!usado && <span className="text-[10px] text-mut font-normal">(não usado em produtos)</span>}</p>
        <p className="text-xs text-mut shrink-0">{unit > 0 ? <><b className="text-mustard">{fmtUnit(unit)}</b> / {ing.unidade}</> : "sem preço"}</p>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <span className="text-mut font-bold">R$</span>
        <input inputMode="decimal" value={custo} onChange={(e) => { setCusto(e.target.value.replace(/[^0-9.,]/g, "")); setEstado(""); }}
          placeholder="32,00" className="w-24 bg-ink rounded-lg px-3 py-2 border border-graph outline-none focus:border-mustard font-bold" />
        <span className="text-mut">por</span>
        <input inputMode="decimal" value={qtd} onChange={(e) => { setQtd(e.target.value.replace(/[^0-9.,]/g, "")); setEstado(""); }}
          placeholder={ing.unidade === "g" || ing.unidade === "ml" ? "1000" : "1"} className="w-20 bg-ink rounded-lg px-3 py-2 border border-graph outline-none focus:border-mustard font-bold" />
        <span className="text-mut">{ing.unidade}</span>
        <button onClick={salvar} disabled={!mudou || estado === "salvando"}
          className="ml-auto px-3 py-2 rounded-lg bg-mustard text-ink font-black disabled:opacity-30">
          {estado === "salvando" ? "..." : estado === "ok" && !mudou ? <Check size={16} /> : "Salvar"}
        </button>
      </div>
      {estado === "erro" && <p className="text-xs text-burnt font-bold mt-1">Não salvou. Rodou o SQL de custos?</p>}
    </div>
  );
}

/* Custo de cada produto: insumos (automático) + embalagem/extras (manual) */
function CustoProdutos({ data, reload }) {
  const burgers = data.burgers || [];
  if (burgers.length === 0) return <p className="text-mut">Nenhum produto cadastrado.</p>;
  return (
    <div className="space-y-3">
      <p className="text-sm text-mut">O custo dos insumos vem da ficha técnica. Some aqui a <b className="text-cream">embalagem e extras</b> de cada unidade (caixinha, papel, molho em sachê...).</p>
      {burgers.map((b) => <LinhaProdutoCusto key={b.id} b={b} ingredients={data.ingredients} reload={reload} />)}
    </div>
  );
}

function LinhaProdutoCusto({ b, ingredients, reload }) {
  const [extra, setExtra] = useState(paraCampo(b.custo_extra));
  const [estado, setEstado] = useState("");
  const c = custoDoProduto({ ...b, custo_extra: numeroBR(extra) }, ingredients);
  const preco = Number(b.preco) || 0;
  const lucro = preco - c.total;
  const margem = preco > 0 ? lucro / preco : 0;
  const mudou = numeroBR(extra) !== (Number(b.custo_extra) || 0);
  const salvar = async () => {
    setEstado("salvando");
    try { await setProdutoCustoExtra(b.id, numeroBR(extra)); setEstado("ok"); reload(); }
    catch (_) { setEstado("erro"); }
  };
  return (
    <div className="bg-coal rounded-xl border border-graph p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="font-bold truncate">{b.nome}{!b.ativo && <span className="text-[10px] text-mut ml-1">(inativo)</span>}</p>
        <p className="text-sm font-black text-mustard shrink-0">{brl(preco)}</p>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="bg-ink rounded-lg py-2">
          <p className="text-mut">Insumos</p>
          <p className="font-black">{(b.ficha || []).length ? brl(c.insumos) : "—"}</p>
        </div>
        <div className="bg-ink rounded-lg py-2">
          <p className="text-mut">Lucro / un</p>
          <p className={`font-black ${c.completo ? corMargem(margem) : "text-mut"}`}>{c.completo ? brl(lucro) : "?"}</p>
        </div>
        <div className="bg-ink rounded-lg py-2">
          <p className="text-mut">Margem</p>
          <p className={`font-black ${c.completo ? corMargem(margem) : "text-mut"}`}>{c.completo ? pct(margem) : "?"}</p>
        </div>
      </div>
      {c.faltando.length > 0 && <p className="text-xs text-burnt font-bold">Falta o preço de: {c.faltando.join(", ")} (aba Insumos)</p>}
      {(b.ficha || []).length === 0 && <p className="text-xs text-mut">Sem ficha técnica: o custo é só a embalagem/extras.</p>}
      <div className="flex items-center gap-2 text-sm">
        <span className="text-mut">Embalagem/extras R$</span>
        <input inputMode="decimal" value={extra} onChange={(e) => { setExtra(e.target.value.replace(/[^0-9.,]/g, "")); setEstado(""); }}
          placeholder="0,00" className="w-24 bg-ink rounded-lg px-3 py-2 border border-graph outline-none focus:border-mustard font-bold" />
        <button onClick={salvar} disabled={!mudou || estado === "salvando"}
          className="ml-auto px-3 py-2 rounded-lg bg-mustard text-ink font-black disabled:opacity-30">
          {estado === "salvando" ? "..." : estado === "ok" && !mudou ? <Check size={16} /> : "Salvar"}
        </button>
      </div>
      {estado === "erro" && <p className="text-xs text-burnt font-bold">Não salvou. Rodou o SQL de custos?</p>}
    </div>
  );
}

/* Custos gerais: por mês (gás, energia...) e por pedido (sacola...) */
function CustosGerais({ data, reload }) {
  const custos = data.custos || [];
  const mensais = custos.filter((c) => c.tipo !== "pedido");
  const porPedido = custos.filter((c) => c.tipo === "pedido");
  return (
    <div className="space-y-5">
      <BlocoCustos titulo="Por mês" sub="Gastos que existem mesmo sem vender: gás, energia, água, aluguel, internet, MEI."
        tipo="mensal" lista={mensais} sugestoes={["Gás", "Energia", "Água", "Aluguel", "Internet", "MEI / impostos"]} reload={reload} />
      <BlocoCustos titulo="Por pedido" sub="Gastos que acontecem a cada pedido: sacola, guardanapo, etiqueta."
        tipo="pedido" lista={porPedido} sugestoes={["Sacola", "Guardanapo", "Etiqueta"]} reload={reload} />
    </div>
  );
}

function BlocoCustos({ titulo, sub, tipo, lista, sugestoes, reload }) {
  const [nome, setNome] = useState("");
  const [valor, setValor] = useState("");
  const [erro, setErro] = useState("");
  const total = lista.reduce((s, c) => s + (Number(c.valor) || 0), 0);
  const adicionar = async (n = nome) => {
    if (!n.trim()) return;
    setErro("");
    try { await addCusto(n, numeroBR(valor), tipo); setNome(""); setValor(""); reload(); }
    catch (_) { setErro("Não salvou. Rodou o SQL de custos?"); }
  };
  const nomesExistentes = new Set(lista.map((c) => String(c.nome).toLowerCase()));
  return (
    <div className="bg-coal rounded-2xl border border-graph p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-black">{titulo}</p>
          <p className="text-xs text-mut">{sub}</p>
        </div>
        <p className="font-black text-mustard shrink-0">{brl(total)}{tipo === "pedido" ? "/pedido" : "/mês"}</p>
      </div>
      {lista.map((c) => <LinhaCusto key={c.id} c={c} reload={reload} />)}
      <div className="flex gap-2">
        <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome (ex: Gás)"
          className="flex-1 min-w-0 bg-ink rounded-lg px-3 py-2 border border-graph outline-none focus:border-mustard text-sm" />
        <input inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value.replace(/[^0-9.,]/g, ""))} placeholder="R$"
          className="w-24 bg-ink rounded-lg px-3 py-2 border border-graph outline-none focus:border-mustard text-sm font-bold" />
        <button onClick={() => adicionar()} className="px-3 rounded-lg bg-mustard text-ink font-black"><Plus size={18} /></button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {sugestoes.filter((s) => !nomesExistentes.has(s.toLowerCase())).map((s) => (
          <button key={s} onClick={() => setNome(s)} className="px-2.5 py-1 rounded-lg bg-ink border border-graph text-xs font-bold text-mut hover:text-cream">+ {s}</button>
        ))}
      </div>
      {erro && <p className="text-xs text-burnt font-bold">{erro}</p>}
    </div>
  );
}

function LinhaCusto({ c, reload }) {
  const [valor, setValor] = useState(paraCampo(c.valor));
  const mudou = numeroBR(valor) !== (Number(c.valor) || 0);
  return (
    <div className="flex items-center gap-2 bg-ink rounded-lg px-3 py-2">
      <span className="flex-1 font-bold text-sm truncate">{c.nome}</span>
      <span className="text-mut text-sm">R$</span>
      <input inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value.replace(/[^0-9.,]/g, ""))}
        className="w-20 bg-coal rounded-lg px-2 py-1.5 border border-graph outline-none focus:border-mustard text-sm font-bold" />
      {mudou && (
        <button onClick={async () => { await updateCusto(c.id, { valor: numeroBR(valor) }); reload(); }}
          className="p-1.5 rounded-lg bg-mustard text-ink"><Check size={15} /></button>
      )}
      <button onClick={async () => { await deleteCusto(c.id); reload(); }} className="p-1.5 text-mut hover:text-burnt"><Trash2 size={15} /></button>
    </div>
  );
}
