import { supabase } from "./supabase";

/* ============================================================================
   api.js — toda comunicação com o banco + motores de cálculo puros
   ========================================================================== */

/* ---------- Helpers de formatação ---------------------------------------- */
export const brl = (v) =>
  Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/* ---------- INGREDIENTES -------------------------------------------------- */
export async function listIngredients() {
  const { data, error } = await supabase
    .from("ingredients")
    .select("*")
    .order("nome");
  if (error) throw error;
  return data;
}
export async function addIngredient(nome, unidade) {
  const { data, error } = await supabase
    .from("ingredients")
    .insert({ nome, unidade })
    .select()
    .single();
  if (error) throw error;
  return data;
}
export async function deleteIngredient(id) {
  const { error } = await supabase.from("ingredients").delete().eq("id", id);
  if (error) throw error;
}

/* ---------- LANCHES (com ficha técnica) ----------------------------------- */
export async function listBurgers() {
  const { data, error } = await supabase
    .from("burgers")
    .select("*, burger_ingredients(*)")
    .order("created_at");
  if (error) throw error;
  return (data || []).map((b) => ({
    ...b,
    ficha: (b.burger_ingredients || []).map((f) => ({
      ingredienteId: f.ingredient_id,
      qtd: Number(f.qtd),
    })),
  }));
}

export async function saveBurger(burger) {
  const payload = {
    nome: burger.nome,
    descricao: burger.descricao,
    preco: Number(burger.preco) || 0,
    emoji: burger.emoji,
    foto_url: burger.foto_url || null,
    permite_personalizar: burger.permite_personalizar !== false,
    qtd_maxima: burger.qtd_maxima ? Number(burger.qtd_maxima) : null,
    estoque: (burger.estoque === "" || burger.estoque === null || burger.estoque === undefined)
      ? null : Number(burger.estoque),
    categoria_id: burger.categoria_id || null,
  };

  let burgerId = burger.id;
  if (burger._isNew) {
    const { data, error } = await supabase
      .from("burgers")
      .insert(payload)
      .select()
      .single();
    if (error) throw error;
    burgerId = data.id;
  } else {
    const { error } = await supabase
      .from("burgers")
      .update(payload)
      .eq("id", burgerId);
    if (error) throw error;
  }

  // Substitui a ficha técnica (delete + insert)
  await supabase.from("burger_ingredients").delete().eq("burger_id", burgerId);
  const fichaRows = burger.ficha
    .filter((f) => f.ingredienteId && f.qtd > 0)
    .map((f) => ({
      burger_id: burgerId,
      ingredient_id: f.ingredienteId,
      qtd: f.qtd,
    }));
  if (fichaRows.length) {
    const { error } = await supabase.from("burger_ingredients").insert(fichaRows);
    if (error) throw error;
  }
  return burgerId;
}

export async function deleteBurger(id) {
  const { error } = await supabase.from("burgers").delete().eq("id", id);
  if (error) throw error;
}

/* ---------- UPLOAD DE FOTO (com recorte quadrado + compressão) ------------ */
/* Recorta a imagem em quadrado (centralizado), reduz para `size` px e
   comprime em JPEG. Tudo no navegador, antes de enviar ao Storage.        */
function processarImagem(file, size = 800, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const reader = new FileReader();
    reader.onload = () => { img.src = reader.result; };
    reader.onerror = reject;
    img.onload = () => {
      const lado = Math.min(img.width, img.height);
      const sx = (img.width - lado) / 2;
      const sy = (img.height - lado) / 2;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, sx, sy, lado, lado, 0, 0, size, size);
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Falha ao processar imagem"))),
        "image/jpeg",
        quality
      );
    };
    img.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* Envia a foto ao bucket "lanches" e devolve a URL pública. */
export async function uploadFotoLanche(file) {
  const blob = await processarImagem(file);
  const nome = `lanche-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await supabase.storage
    .from("lanches")
    .upload(nome, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw error;
  const { data } = supabase.storage.from("lanches").getPublicUrl(nome);
  return data.publicUrl;
}

/* Envia o logo da loja ao bucket "logos" e devolve a URL pública.
   Logo é comprimido um pouco maior e com mais qualidade que as fotos. */
export async function uploadLogo(file) {
  const blob = await processarImagem(file, 512, 0.9);
  const nome = `logo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await supabase.storage
    .from("logos")
    .upload(nome, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw error;
  const { data } = supabase.storage.from("logos").getPublicUrl(nome);
  return data.publicUrl;
}

/* Imagem de fundo do banner: mais larga, sem recorte quadrado forçado. */
export async function uploadBanner(file) {
  const blob = await processarImagemLarga(file, 1200, 0.82);
  const nome = `banner-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await supabase.storage
    .from("logos")
    .upload(nome, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw error;
  const { data } = supabase.storage.from("logos").getPublicUrl(nome);
  return data.publicUrl;
}

/* Processa mantendo proporção (sem recorte), limitando a largura máxima. */
function processarImagemLarga(file, maxW = 1200, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const reader = new FileReader();
    reader.onload = () => { img.src = reader.result; };
    reader.onerror = reject;
    img.onload = () => {
      const escala = Math.min(1, maxW / img.width);
      const w = Math.round(img.width * escala);
      const h = Math.round(img.height * escala);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Falha ao processar imagem"))),
        "image/jpeg",
        quality
      );
    };
    img.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* ---------- CONFIGURAÇÃO DO LOTE ------------------------------------------ */
export async function getBatchConfig() {
  const { data, error } = await supabase
    .from("batch_config")
    .select("*")
    .eq("id", 1)
    .single();
  if (error) throw error;
  return data;
}
export async function setBatchConfig(patch) {
  const { error } = await supabase
    .from("batch_config")
    .update(patch)
    .eq("id", 1);
  if (error) throw error;
}

/* ---------- PEDIDOS -------------------------------------------------------- */
export async function listOrders() {
  const { data, error } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw error;
  return data;
}

export async function getOrder(id) {
  const { data, error } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .eq("id", id)
    .single();
  if (error) throw error;
  return data;
}

export async function createOrder({ cliente, telefone, itens, burgers, pagamentoForma, entregaModo, entregaTexto }) {
  const burgerMap = Object.fromEntries(burgers.map((b) => [b.id, b]));
  const total = itens.reduce(
    (s, it) => s + (burgerMap[it.burgerId]?.preco || 0) * it.qtd,
    0
  );

  const { data: order, error } = await supabase
    .from("orders")
    .insert({
      cliente, telefone, total, status: "pendente",
      pagamento_forma: pagamentoForma || "pix",
      pagamento_status: "nao_pago",
      entrega_modo: entregaModo || "retirada",
      entrega_texto: entregaTexto || "",
    })
    .select()
    .single();
  if (error) throw error;

  const rows = itens.map((it) => {
    const b = burgerMap[it.burgerId];
    return {
      order_id: order.id,
      burger_id: it.burgerId,
      nome_lanche: b?.nome || "Lanche",
      preco_unit: b?.preco || 0,
      qtd: it.qtd,
      observacao: it.observacao || "",
      removidos: it.removidos || [],
    };
  });
  const { error: e2 } = await supabase.from("order_items").insert(rows);
  if (e2) throw e2;

  // Notifica o dono no Telegram (não bloqueia o pedido se falhar)
  const itensTexto = itens
    .map((it) => {
      const b = burgerMap[it.burgerId];
      return `• ${it.qtd}x ${b?.nome || "Item"}`;
    })
    .join("\n");
  notificarTelegram(
    `🔔 <b>Novo pedido!</b>\n\n` +
    `<b>Cliente:</b> ${cliente}\n` +
    `<b>Contato:</b> ${telefone}\n\n` +
    `${itensTexto}\n\n` +
    `<b>Total:</b> ${brl(total)}\n` +
    (entregaTexto ? `📍 ${entregaTexto}` : "")
  );

  return order;
}

/* Envia uma notificação ao Telegram do dono via Edge Function.
   Fire-and-forget: qualquer erro é ignorado para não travar o fluxo. */
export function notificarTelegram(texto) {
  try {
    supabase.functions
      .invoke("notificar-telegram", { body: { texto } })
      .catch(() => {}); // silencioso: notificação é um extra, não pode quebrar o pedido
  } catch (_) {
    // se o cliente do supabase não tiver functions, ignora
  }
}

/* ---------- PAGAMENTO ----------------------------------------------------- */
/* Cliente avisa que pagou (na página de acompanhamento) */
export async function informarPagamento(orderId) {
  const { error } = await supabase
    .from("orders")
    .update({ pagamento_status: "informado" })
    .eq("id", orderId);
  if (error) throw error;

  // Notifica o dono que o cliente avisou o pagamento
  try {
    const { data: o } = await supabase
      .from("orders")
      .select("cliente, telefone, total")
      .eq("id", orderId)
      .single();
    if (o) {
      notificarTelegram(
        `💰 <b>Cliente avisou pagamento!</b>\n\n` +
        `<b>Cliente:</b> ${o.cliente}\n` +
        `<b>Contato:</b> ${o.telefone}\n` +
        `<b>Total:</b> ${brl(o.total)}\n\n` +
        `Confira o PIX e confirme no painel.`
      );
    }
  } catch (_) {}
}
/* Admin define o status de pagamento (nao_pago | informado | pago) */
export async function setPagamentoStatus(orderId, status) {
  const { error } = await supabase
    .from("orders")
    .update({ pagamento_status: status })
    .eq("id", orderId);
  if (error) throw error;
}

export async function updateOrderStatus(id, status) {
  const { error } = await supabase
    .from("orders")
    .update({ status })
    .eq("id", id);
  if (error) throw error;
}

/* Aceite de pedidos (fila de aprovação) */
export async function aceitarPedido(id) {
  await updateOrderStatus(id, "recebido");
}
export async function recusarPedido(id) {
  await updateOrderStatus(id, "recusado");
}

/* Exclui um pedido de vez (itens somem junto por cascade). Usado para
   remover duplicados que já estavam na cozinha. */
export async function deleteOrder(id) {
  const { error } = await supabase.from("orders").delete().eq("id", id);
  if (error) throw error;
}

/* Arquiva um pedido individual: sai da cozinha, mas continua contando
   no faturamento e na lista (status 'arquivado'). */
export async function arquivarPedido(id) {
  await updateOrderStatus(id, "arquivado");
}

/* Baixa por UNIDADE. Define quantas unidades de uma linha de item já saíram
   (0..qtd) e recalcula o status do pedido:
   - nenhuma unidade entregue → recebido
   - algumas entregues        → producao
   - todas entregues          → concluido                                    */
export async function setItemEntregues(orderId, itemId, entregues) {
  const n = Math.max(0, parseInt(entregues) || 0);
  const { error } = await supabase
    .from("order_items")
    .update({ entregues: n, entregue: false }) // `entregue` recalculado abaixo
    .eq("id", itemId);
  if (error) throw error;

  // marca o booleano legado conforme a linha estiver completa
  const { data: item } = await supabase
    .from("order_items")
    .select("qtd")
    .eq("id", itemId)
    .single();
  if (item) {
    await supabase
      .from("order_items")
      .update({ entregue: n >= item.qtd })
      .eq("id", itemId);
  }

  // recalcula o status do pedido com base em todas as linhas
  const { data: items, error: e2 } = await supabase
    .from("order_items")
    .select("qtd, entregues")
    .eq("order_id", orderId);
  if (e2) throw e2;

  const totalUnidades = items.reduce((s, i) => s + i.qtd, 0);
  const entreguesUnidades = items.reduce((s, i) => s + Math.min(i.entregues, i.qtd), 0);
  const novoStatus =
    entreguesUnidades === 0 ? "recebido"
    : entreguesUnidades >= totalUnidades ? "concluido"
    : "producao";

  await updateOrderStatus(orderId, novoStatus);
  return novoStatus;
}

/* Dá baixa em TODOS os itens do pedido de uma vez (entregues = qtd).
   O baixa item-a-item continua funcionando normalmente. */
export async function entregarPedidoCompleto(orderId) {
  const { data: items, error } = await supabase
    .from("order_items")
    .select("id, qtd")
    .eq("order_id", orderId);
  if (error) throw error;

  // marca cada linha como totalmente entregue
  for (const it of items) {
    const { error: eUp } = await supabase
      .from("order_items")
      .update({ entregues: it.qtd, entregue: true })
      .eq("id", it.id);
    if (eUp) throw eUp;
  }

  await updateOrderStatus(orderId, "concluido");
  return "concluido";
}

/* ---------- SETTINGS (marca + textos do cardápio) ------------------------- */
export async function getSettings() {
  const { data, error } = await supabase
    .from("settings")
    .select("*")
    .eq("id", 1)
    .single();
  if (error) throw error;
  return data;
}
export async function saveSettings(patch) {
  const { error } = await supabase
    .from("settings")
    .update(patch)
    .eq("id", 1);
  // banco ainda sem alguma coluna nova (SQL não rodado): salva o resto e avisa
  if (error && /pedido_minimo|retirada_texto|retirada_titulo|unidade_texto|entrega_titulo/i.test(error.message || "")) {
    const { pedido_minimo, pedido_minimo_modo, pedido_minimo_modos,
      retirada_texto, retirada_titulo, unidade_texto, entrega_titulo, ...resto } = patch;
    const r = await supabase.from("settings").update(resto).eq("id", 1);
    if (r.error) throw r.error;
    return {
      semPedidoMinimo: /pedido_minimo/i.test(error.message || "") || undefined,
      semRetiradaTexto: true,
    };
  }
  if (error) throw error;
  return {};
}

/* Textos editáveis do "Onde entregar" (vazio = texto padrão) */
const txt = (v, padrao) => String(v || "").trim() || padrao;
export const textoRetirada = (s) => txt(s?.retirada_titulo, "Retirar no local");   // título do botão
export const detalheRetirada = (s) => String(s?.retirada_texto || "").trim();       // endereço/detalhe (opcional)
export const textoUnidade = (s) => txt(s?.unidade_texto, "Unidade");
export const tituloEntrega = (s) => txt(s?.entrega_titulo, "Onde entregar");
/* Como a retirada aparece no pedido: "Retirar no local: Rua X, 123" */
export function retiradaNoPedido(s) {
  const d = detalheRetirada(s);
  return d ? `${textoRetirada(s)}: ${d}` : "Retirada no local";
}

/* ---------- CATEGORIAS ----------------------------------------------------- */
export async function listCategorias() {
  const { data, error } = await supabase
    .from("categorias")
    .select("*")
    .order("ordem")
    .order("nome");
  if (error) throw error;
  return data;
}
export async function addCategoria(nome) {
  const { data, error } = await supabase
    .from("categorias")
    .insert({ nome })
    .select()
    .single();
  if (error) throw error;
  return data;
}
export async function deleteCategoria(id) {
  const { error } = await supabase.from("categorias").delete().eq("id", id);
  if (error) throw error;
}

/* Salva a ordem das categorias. Recebe um array de ids na ordem desejada
   e grava o índice de cada um no campo `ordem`. */
export async function reordenarCategorias(idsEmOrdem) {
  for (let i = 0; i < idsEmOrdem.length; i++) {
    const { error } = await supabase
      .from("categorias")
      .update({ ordem: i })
      .eq("id", idsEmOrdem[i]);
    if (error) throw error;
  }
}

/* ---------- UNIDADES / FÁBRICAS ------------------------------------------- */
export async function listUnidades() {
  const { data, error } = await supabase
    .from("unidades")
    .select("*")
    .order("nome");
  if (error) throw error;
  return data;
}
export async function addUnidade(nome) {
  const { data, error } = await supabase
    .from("unidades")
    .insert({ nome })
    .select()
    .single();
  if (error) throw error;
  return data;
}
export async function deleteUnidade(id) {
  const { error } = await supabase.from("unidades").delete().eq("id", id);
  if (error) throw error;
}

/* ---------- LOTES (histórico arquivado) ----------------------------------- */
export async function listLotes() {
  const { data, error } = await supabase
    .from("lotes")
    .select("*")
    .order("arquivado_em", { ascending: false });
  if (error) throw error;
  return data;
}

/* Exclui um lote arquivado do histórico. Permanente. */
export async function deleteLote(id) {
  const { error } = await supabase.from("lotes").delete().eq("id", id);
  if (error) throw error;
}

/* Arquiva o lote atual: monta um retrato completo, salva em `lotes`,
   e limpa os pedidos ativos para começar o próximo lote do zero.        */
export async function arquivarLote({ orders, burgers, ingredients }) {
  if (!orders.length) throw new Error("Nenhum pedido para arquivar.");

  const total = orders.reduce((s, o) => s + Number(o.total), 0);
  const qtdLanches = totalLanchesPedidos(orders);
  const compras = calcShoppingList(orders, burgers, ingredients);
  const contagem = calcBurgerCounts(orders, burgers).map((c) => ({
    nome: c.nome, emoji: c.emoji, total: c.total,
  }));

  // Retrato fiel dos pedidos (não depende de dados que podem mudar depois)
  const pedidosSnapshot = orders.map((o) => ({
    cliente: o.cliente,
    telefone: o.telefone,
    total: Number(o.total),
    status: o.status,
    pagamento_forma: o.pagamento_forma || "—",
    pagamento_status: o.pagamento_status || "nao_pago",
    criado_em: o.created_at,
    itens: (o.order_items || []).map((it) => ({
      burger_id: it.burger_id || null,
      nome: it.nome_lanche,
      qtd: it.qtd,
      preco_unit: Number(it.preco_unit),
      observacao: it.observacao || "",
      removidos: it.removidos || [],
      entregues: it.entregues || 0,
      entregue: !!it.entregue,
    })),
  }));

  const resumo = { pedidos: pedidosSnapshot, contagem, compras };

  // 1) salva o lote no histórico
  const { error: e1 } = await supabase.from("lotes").insert({
    total, qtd_lanches: qtdLanches, qtd_pedidos: orders.length, resumo,
  });
  if (e1) throw e1;

  // 2) limpa os pedidos ativos (order_items some junto por cascade)
  const ids = orders.map((o) => o.id);
  const { error: e2 } = await supabase.from("orders").delete().in("id", ids);
  if (e2) throw e2;

  // 3) fecha o recebimento — o próximo lote é aberto manualmente pelo admin
  await setBatchConfig({ receiving_open: false });
}

/* ============================================================================
   MOTORES DE CÁLCULO (puros, testáveis)
   ========================================================================== */

/* Um pedido só "conta" (faturamento, compras, contagem, capacidade) quando
   já foi aceito. Pendentes e recusados ficam de fora. */
export function pedidoConta(order) {
  return order.status !== "pendente" && order.status !== "recusado";
}

/* Quantidade já pedida de cada lanche (considerando pendentes + aceitos,
   para não vender além do estoque enquanto o pedido aguarda aprovação). */
export function quantidadePedidaPorLanche(orders) {
  const m = {};
  for (const o of orders) {
    if (o.status === "recusado") continue; // recusado libera o estoque
    for (const it of o.order_items || []) {
      m[it.burger_id] = (m[it.burger_id] || 0) + it.qtd;
    }
  }
  return m;
}

/* Estoque restante de um lanche. Retorna null se o lanche não tem controle
   de estoque (campo estoque = null). */
export function estoqueRestante(burger, pedidasMap) {
  if (burger.estoque === null || burger.estoque === undefined) return null;
  const pedidas = pedidasMap[burger.id] || 0;
  return Math.max(0, burger.estoque - pedidas);
}

/* Normaliza um telefone brasileiro para o formato do WhatsApp (55 + DDD + número).
   Se o cliente esquecer o DDD, assume 11 por padrão. */
export function normalizarTelefoneWhats(telefone, dddPadrao = "11") {
  let d = String(telefone || "").replace(/\D/g, "");
  // remove zeros à esquerda (ex: 011 -> 11)
  d = d.replace(/^0+/, "");
  // se já vier com DDI 55 e comprimento completo (12 ou 13 dígitos), mantém
  if (d.startsWith("55") && (d.length === 12 || d.length === 13)) return d;
  // número com DDD: 10 dígitos (fixo) ou 11 (celular com 9)
  if (d.length === 10 || d.length === 11) return "55" + d;
  // número SEM DDD: 8 dígitos (fixo) ou 9 (celular) → adiciona o DDD padrão
  if (d.length === 8 || d.length === 9) return "55" + dddPadrao + d;
  // fallback: garante o 55 na frente
  return d.startsWith("55") ? d : "55" + d;
}

/* Explosão de ingredientes: pedidos × ficha técnica → lista consolidada.
   Desconta ingredientes que o cliente removeu (campo `removidos` por item). */
export function calcShoppingList(orders, burgers, ingredients) {
  const ingMap = Object.fromEntries(ingredients.map((i) => [i.id, i]));
  const burgerMap = Object.fromEntries(burgers.map((b) => [b.id, b]));
  const totals = {};

  for (const order of orders) {
    if (!pedidoConta(order)) continue;
    for (const item of order.order_items || []) {
      const burger = burgerMap[item.burger_id];
      if (!burger) continue;
      // nomes de ingredientes removidos neste item (em minúsculas)
      const removidos = (item.removidos || []).map((r) =>
        String(r).toLowerCase()
      );
      for (const comp of burger.ficha) {
        const ing = ingMap[comp.ingredienteId];
        if (ing && removidos.includes(ing.nome.toLowerCase())) continue; // pulou: foi removido
        totals[comp.ingredienteId] =
          (totals[comp.ingredienteId] || 0) + comp.qtd * item.qtd;
      }
    }
  }

  return Object.entries(totals)
    .filter(([, qtd]) => qtd > 0)
    .map(([ingId, qtd]) => ({
      id: ingId,
      nome: ingMap[ingId]?.nome ?? "Ingrediente removido",
      unidade: ingMap[ingId]?.unidade ?? "",
      qtd,
    }))
    .sort((a, b) => a.nome.localeCompare(b.nome));
}

/* Contagem por tipo de lanche (só pedidos aceitos) */
export function calcBurgerCounts(orders, burgers) {
  const counts = {};
  for (const order of orders) {
    if (!pedidoConta(order)) continue;
    for (const item of order.order_items || [])
      counts[item.burger_id] = (counts[item.burger_id] || 0) + item.qtd;
  }
  return burgers
    .map((b) => ({ ...b, total: counts[b.id] || 0 }))
    .filter((b) => b.total > 0)
    .sort((a, b) => b.total - a.total);
}

/* Total de lanches já pedidos e aceitos (para checar capacidade do lote) */
export function totalLanchesPedidos(orders) {
  let n = 0;
  for (const o of orders) {
    if (!pedidoConta(o)) continue;
    for (const it of o.order_items || []) n += it.qtd;
  }
  return n;
}

/* ---------- PEDIDO MÍNIMO ----------------------------------------------- */
// O dono escolhe em quais formas de receber o mínimo vale:
// "retirada", "endereco" (entrega no endereço) e/ou "unidade" (entrega no local).
export const MODOS_MINIMO = [
  { id: "endereco", label: "Entrega no endereço" },
  { id: "unidade", label: "Entrega no local (unidade)" },
  { id: "retirada", label: "Retirada" },
];
export function modosMinimo(settings) {
  const m = settings?.pedido_minimo_modos;
  if (Array.isArray(m)) return m.filter((x) => ["retirada", "endereco", "unidade"].includes(x));
  // compatibilidade com a versão anterior (todos / só entrega)
  return settings?.pedido_minimo_modo === "entrega" ? ["endereco"] : ["retirada", "endereco", "unidade"];
}
// Formas de receber que a loja oferece hoje (mesma regra do seletor do cliente)
export function modosDisponiveis(settings) {
  const m = [];
  if (settings?.entrega_retirada !== false) m.push("retirada");
  if (settings?.entrega_endereco) m.push("endereco");
  if (settings?.entrega_unidade) m.push("unidade");
  return m.length ? m : ["retirada"];
}
// Retorna o mínimo que vale para a forma escolhida (0 = sem mínimo).
export function valorMinimoAplicavel(settings, entregaModo) {
  const min = Number(settings?.pedido_minimo) || 0;
  if (min <= 0) return 0;
  return modosMinimo(settings).includes(entregaModo || "retirada") ? min : 0;
}
// true quando TODAS as formas oferecidas exigem o mínimo (trava já no carrinho)
export function minimoEmTodasAsFormas(settings) {
  if (!(Number(settings?.pedido_minimo) > 0)) return false;
  const modos = modosMinimo(settings);
  return modosDisponiveis(settings).every((m) => modos.includes(m));
}
export function faltaParaMinimo(settings, total, entregaModo) {
  const min = valorMinimoAplicavel(settings, entregaModo);
  return Math.max(0, Math.round((min - (Number(total) || 0)) * 100) / 100);
}

/* ---------- ANÚNCIOS (parceiros/patrocinadores) -------------------------- */
export async function listAnuncios() {
  const { data, error } = await supabase
    .from("anuncios")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

/* Anúncios ativos de uma posição: "acompanhamento" ou "cardapio" */
export async function listAnunciosAtivos(posicao) {
  const coluna = posicao === "cardapio" ? "no_cardapio" : "no_acompanhamento";
  const { data, error } = await supabase
    .from("anuncios")
    .select("*")
    .eq("ativo", true)
    .eq(coluna, true);
  if (error) throw error;
  return data || [];
}

export async function saveAnuncio(a) {
  const payload = {
    titulo: (a.titulo || "").trim(),
    texto: (a.texto || "").trim(),
    imagem_url: a.imagem_url || null,
    botao_texto: (a.botao_texto || "").trim() || "Clique aqui e saiba mais",
    anunciante: (a.anunciante || "").trim(),
    destino: a.destino === "site" ? "site" : "whatsapp",
    whatsapp: (a.whatsapp || "").trim(),
    mensagem: (a.mensagem || "").trim(),
    url: (a.url || "").trim(),
    no_acompanhamento: !!a.no_acompanhamento,
    no_cardapio: !!a.no_cardapio,
    ativo: a.ativo !== false,
  };
  const gravar = (dados) => a.id
    ? supabase.from("anuncios").update(dados).eq("id", a.id)
    : supabase.from("anuncios").insert(dados);
  let { error } = await gravar(payload);
  // banco ainda sem a coluna "anunciante" (SQL não rodado): salva o resto
  if (error && /anunciante/i.test(error.message || "")) {
    const { anunciante, ...semAnunciante } = payload;
    ({ error } = await gravar(semAnunciante));
  }
  if (error) throw error;
}

export async function setAnuncioCampos(id, campos) {
  const { error } = await supabase.from("anuncios").update(campos).eq("id", id);
  if (error) throw error;
}

export async function deleteAnuncio(id) {
  const { error } = await supabase.from("anuncios").delete().eq("id", id);
  if (error) throw error;
}

export async function uploadImagemAnuncio(file) {
  const blob = await processarImagemLarga(file, 1000, 0.82);
  const nome = `anuncio-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await supabase.storage
    .from("logos")
    .upload(nome, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw error;
  const { data } = supabase.storage.from("logos").getPublicUrl(nome);
  return data.publicUrl;
}

/* Conta visualização/clique. Silencioso: nunca atrapalha o cliente. */
export function registrarAnuncio(id, tipo) {
  try {
    supabase.rpc("anuncio_registrar", { p_id: id, p_tipo: tipo }).then(() => {}, () => {});
  } catch (_) {}
}

/* Monta o link de destino do anúncio */
export function linkAnuncio(a) {
  if (a.destino === "site") {
    const u = (a.url || "").trim();
    if (!u) return "";
    return /^https?:\/\//i.test(u) ? u : `https://${u}`;
  }
  if (!(a.whatsapp || "").trim()) return "";
  const tel = normalizarTelefoneWhats(a.whatsapp);
  const msg = (a.mensagem || "").trim();
  return `https://wa.me/${tel}` + (msg ? `?text=${encodeURIComponent(msg)}` : "");
}


/* ============================================================================
   CUSTOS E LUCRO
   ========================================================================== */
export async function setIngredienteCusto(id, custo_compra, qtd_compra) {
  const { error } = await supabase.from("ingredients")
    .update({ custo_compra: Number(custo_compra) || 0, qtd_compra: Number(qtd_compra) || 0 })
    .eq("id", id);
  if (error) throw error;
}
export async function setProdutoCustoExtra(id, valor) {
  const { error } = await supabase.from("burgers")
    .update({ custo_extra: Number(valor) || 0 }).eq("id", id);
  if (error) throw error;
}
export async function listCustos() {
  const { data, error } = await supabase.from("custos").select("*").order("created_at");
  if (error) throw error;
  return data || [];
}
export async function addCusto(nome, valor, tipo = "mensal") {
  const { error } = await supabase.from("custos")
    .insert({ nome: nome.trim(), valor: Number(valor) || 0, tipo });
  if (error) throw error;
}
export async function updateCusto(id, campos) {
  const { error } = await supabase.from("custos").update(campos).eq("id", id);
  if (error) throw error;
}
export async function deleteCusto(id) {
  const { error } = await supabase.from("custos").delete().eq("id", id);
  if (error) throw error;
}

/* "12,50" / "1.234,56" / 12.5 → número */
export function numeroBR(v) {
  if (typeof v === "number") return v;
  const s = String(v || "").trim();
  if (!s) return 0;
  if (s.includes(",")) return Number(s.replace(/\./g, "").replace(",", ".")) || 0;
  if (/^\d{1,3}(\.\d{3})+$/.test(s)) return Number(s.replace(/\./g, "")) || 0; // "1.000" = mil
  return Number(s) || 0;
}

/* custo de 1 unidade de medida do insumo (ex: R$ por grama) */
export function custoUnitarioInsumo(i) {
  const c = Number(i?.custo_compra) || 0, q = Number(i?.qtd_compra) || 0;
  return c > 0 && q > 0 ? c / q : 0;
}

/* Custo de 1 unidade do produto = ficha técnica × custo dos insumos + embalagem/extras.
   completo=false quando falta preço de algum insumo (o lucro aparece maior que o real). */
export function custoDoProduto(burger, ingredients) {
  const ingMap = Object.fromEntries((ingredients || []).map((i) => [i.id, i]));
  let insumos = 0, faltando = [];
  for (const f of burger?.ficha || []) {
    const ing = ingMap[f.ingredienteId];
    if (!ing) continue;
    const cu = custoUnitarioInsumo(ing);
    if (cu <= 0) faltando.push(ing.nome);
    insumos += cu * (Number(f.qtd) || 0);
  }
  const extra = Number(burger?.custo_extra) || 0;
  const temAlgo = (burger?.ficha || []).length > 0 || extra > 0;
  return { insumos, extra, total: insumos + extra, faltando, completo: temAlgo && faltando.length === 0 };
}

/* Junta pedidos ativos + pedidos dos lotes arquivados, só com pagamento confirmado.
   → [{ data: Date, total, itens: [{ burgerId, nome, qtd, preco }] }] */
export function vendasPagas(orders, lotes) {
  const out = [];
  for (const o of orders || []) {
    if (o.pagamento_status !== "pago" || !pedidoConta(o)) continue;
    out.push({
      data: new Date(o.created_at), total: Number(o.total) || 0,
      itens: (o.order_items || []).map((it) => ({
        burgerId: it.burger_id, nome: it.nome_lanche, qtd: Number(it.qtd) || 0, preco: Number(it.preco_unit) || 0,
      })),
    });
  }
  for (const l of lotes || []) {
    for (const p of l?.resumo?.pedidos || []) {
      if (p.pagamento_status !== "pago" || p.status === "recusado" || p.status === "pendente") continue;
      out.push({
        data: new Date(p.criado_em || l.arquivado_em), total: Number(p.total) || 0,
        itens: (p.itens || []).map((it) => ({
          burgerId: it.burger_id || null, nome: it.nome, qtd: Number(it.qtd) || 0, preco: Number(it.preco_unit) || 0,
        })),
      });
    }
  }
  return out;
}

/* Períodos do painel de lucro: [início, fim) e quantos meses de custo fixo entram */
export function periodoLucro(id, hoje = new Date()) {
  const y = hoje.getFullYear(), m = hoje.getMonth();
  if (id === "mes_passado") return { inicio: new Date(y, m - 1, 1), fim: new Date(y, m, 1), meses: 1 };
  if (id === "30d") { const i = new Date(hoje); i.setDate(i.getDate() - 30); return { inicio: i, fim: new Date(8640000000000000), meses: 1 }; }
  if (id === "ano") return { inicio: new Date(y, 0, 1), fim: new Date(y + 1, 0, 1), meses: m + 1 };
  return { inicio: new Date(y, m, 1), fim: new Date(y, m + 1, 1), meses: 1 }; // mês atual
}

/* Motor do painel: faturamento, custo dos produtos, custos fixos, lucro e ranking */
export function calcLucro({ orders, lotes, burgers, ingredients, custos, periodo = "mes", hoje = new Date() }) {
  const { inicio, fim, meses } = periodoLucro(periodo, hoje);
  const vendas = vendasPagas(orders, lotes).filter((v) => v.data >= inicio && v.data < fim);
  const porId = Object.fromEntries((burgers || []).map((b) => [b.id, b]));
  const porNome = Object.fromEntries((burgers || []).map((b) => [String(b.nome).trim().toLowerCase(), b]));
  const custoCache = {};
  const custoDe = (b) => (custoCache[b.id] ||= custoDoProduto(b, ingredients));

  const prod = {};
  let faturamento = 0, cmv = 0;
  for (const v of vendas) {
    faturamento += v.total;
    for (const it of v.itens) {
      const b = (it.burgerId && porId[it.burgerId]) || porNome[String(it.nome || "").trim().toLowerCase()];
      const chave = b ? b.id : "nome:" + it.nome;
      const c = b ? custoDe(b) : { total: 0, completo: false };
      const p = (prod[chave] ||= { id: chave, nome: b ? b.nome : it.nome, emoji: b?.emoji || "", qtd: 0, receita: 0, custo: 0, completo: c.completo, custoUnit: c.total, existe: !!b });
      p.qtd += it.qtd;
      p.receita += it.qtd * it.preco;
      p.custo += it.qtd * c.total;
      cmv += it.qtd * c.total;
    }
  }
  const produtos = Object.values(prod).map((p) => ({
    ...p,
    lucro: p.receita - p.custo,
    margem: p.receita > 0 ? (p.receita - p.custo) / p.receita : 0,
    precoMedio: p.qtd > 0 ? p.receita / p.qtd : 0,
  }));

  const mensal = (custos || []).filter((c) => c.tipo !== "pedido").reduce((s, c) => s + (Number(c.valor) || 0), 0);
  const porPedido = (custos || []).filter((c) => c.tipo === "pedido").reduce((s, c) => s + (Number(c.valor) || 0), 0);
  const fixos = mensal * meses;
  const custoPedidos = porPedido * vendas.length;
  const lucroBruto = faturamento - cmv - custoPedidos;
  const lucroLiquido = lucroBruto - fixos;
  const margemContribuicao = faturamento > 0 ? lucroBruto / faturamento : 0;
  return {
    periodo, inicio, fim, meses,
    pedidos: vendas.length, itens: produtos.reduce((s, p) => s + p.qtd, 0),
    faturamento, cmv, custoPedidos, lucroBruto, fixos, mensal, porPedido, lucroLiquido,
    margemBruta: margemContribuicao,
    margemLiquida: faturamento > 0 ? lucroLiquido / faturamento : 0,
    ticketMedio: vendas.length ? faturamento / vendas.length : 0,
    // faturamento necessário para pagar os custos fixos do período
    equilibrio: margemContribuicao > 0 ? fixos / margemContribuicao : null,
    produtos,
    semCusto: produtos.filter((p) => !p.completo).length,
  };
}
