
/* =====================================================================
   RG ELÉTRICO: DADOS DO IMÓVEL.  EDITE SÓ ESTE ARQUIVO PARA CADA CLIENTE.
   Coordenadas em metros. x = da esquerda para a direita na planta,
   y = da frente (rua) para o fundo. A altura sai do tipo do ponto.
   Tipos: luz (teto), arand (arandela 2,2 m), int (interruptor 1,1 m),
   tb (tomada baixa 0,3 m), tm (tomada média 1,1 m), ta (tomada alta 2,2 m),
   ch (chuveiro 2,2 m), ac (ar-condicionado 2,2 m)
   ===================================================================== */
const RG = {
  id: "RG-K7M2QX",
  versao: "1.0",
  atualizado: "22/11/2026",
  demo: true,
  cliente: "Residência exemplo",
  endereco: "Touros/RN · casa térrea, 3 quartos, 140 m²",
  emissao: "Outubro de 2026",
  responsavel: "Igor Kauã",
  responsavelCargo: "Técnico em Eletrotécnica (IFRN)",
  empresaDoc: "MEI (informar CNPJ)",
  whatsapp: "5584991965631",          // telefone e WhatsApp da Voltec
  whatsappTexto: "(84) 99196-5631",
  garantia: { prazo: "6 meses a partir da entrega", cobre: "Mão de obra da instalação e montagem do quadro de luz", naoCobre: "Aparelhos do cliente, mau uso e alterações feitas por terceiros", acionar: "Pelo WhatsApp, informando o código do imóvel" },
  tensao: 220,
  entrada: "Bifásica 380/220 V",
  concessionaria: "Neoenergia Cosern",
  aterramento: "TN-S · haste cobreada 2,4 m · condutor de proteção separado do neutro",
  geral: { In: 50, polos: 2, cabo: 10 },
  dr: { In: 63, idn: 30 },
  dps: { qtd: 3, uc: 275, imax: 20 },
  qd: { x: 4.06, y: 5.7, local: "no corredor, na parede da suíte, a 1,50 m do chão" },
  padrao: { x: -0.7, y: 0.5 },
  medidor: "no muro da frente, à esquerda do portão da garagem",
  entrega: { data: "20/11/2026", por: "Equipe Voltec" },

  etapas: [
    { nome: "Projeto elétrico e cálculos", status: "done", quando: "set/2026" },
    { nome: "Eletrodutos e caixas (infraestrutura)", status: "done", quando: "out/2026" },
    { nome: "Passagem dos fios e montagem do quadro", status: "done", quando: "nov/2026" },
    { nome: "Acabamento, testes e entrega", status: "done", quando: "nov/2026" }
  ],
  verificacao: [
    { item: "Conferência visual da instalação", status: "ok", por: "Igor Kauã", data: "20/11/2026" },
    { item: "Continuidade do condutor de proteção (terra)", status: "ok", por: "Igor Kauã", data: "20/11/2026" },
    { item: "Resistência de isolamento", status: "ok", por: "Igor Kauã", data: "20/11/2026" },
    { item: "Funcionamento do DR (botão de teste)", status: "ok", por: "Igor Kauã", data: "20/11/2026" },
    { item: "Polaridade das tomadas", status: "ok", por: "Igor Kauã", data: "20/11/2026" },
    { item: "Identificação dos circuitos no quadro", status: "ok", por: "Igor Kauã", data: "20/11/2026" }
  ],

  comodos: [
    { id: "garagem",  nome: "Garagem",       r: [0, 0, 4, 5],       aberto: "N" },
    { id: "sala",     nome: "Sala",          r: [4, 0, 9, 5] },
    { id: "cozinha",  nome: "Cozinha",       r: [9, 0, 14, 3.2] },
    { id: "servico",  nome: "Área de serviço", r: [9, 3.2, 14, 5] },
    { id: "suite",    nome: "Suíte",         r: [0, 5, 4, 8.2] },
    { id: "bwcs",     nome: "Banheiro da suíte", r: [0, 8.2, 4, 10] },
    { id: "corredor", nome: "Corredor",      r: [4, 5, 5.4, 10] },
    { id: "q1",       nome: "Quarto 1",      r: [5.4, 5, 8.7, 10] },
    { id: "bwc",      nome: "Banheiro social", r: [8.7, 5, 10.5, 10] },
    { id: "q2",       nome: "Quarto 2",      r: [10.5, 5, 14, 10] }
  ],

  // curto = nome que cabe nos botões pequenos
  circuitos: [
    { id: "C1",  nome: "Iluminação da garagem e da fachada", curto: "Luz garagem", tipo: "Iluminação", fase: "A", disj: 10, cabo: 1.5, cor: "#C98F00" },
    { id: "C2",  nome: "Iluminação da sala, cozinha e área de serviço", curto: "Luz sala/cozinha", tipo: "Iluminação", fase: "B", disj: 10, cabo: 1.5, cor: "#E0651A" },
    { id: "C3",  nome: "Iluminação dos quartos, corredor e banheiros", curto: "Luz quartos", tipo: "Iluminação", fase: "A", disj: 10, cabo: 1.5, cor: "#A16207" },
    { id: "C4",  nome: "Tomadas da garagem e da sala", curto: "Tomadas sala", tipo: "Tomadas de uso geral (TUG)", fase: "B", disj: 16, cabo: 2.5, cor: "#2563EB" },
    { id: "C5",  nome: "Tomadas dos quartos e do corredor", curto: "Tomadas quartos", tipo: "Tomadas de uso geral (TUG)", fase: "A", disj: 16, cabo: 2.5, cor: "#0284C7" },
    { id: "C6",  nome: "Tomadas da cozinha", curto: "Tomadas cozinha", tipo: "Tomadas de uso geral (TUG)", fase: "B", disj: 20, cabo: 2.5, cor: "#7C3AED" },
    { id: "C7",  nome: "Tomadas da área de serviço e dos banheiros", curto: "Tomadas serviço", tipo: "Tomadas de uso geral (TUG)", fase: "A", disj: 20, cabo: 2.5, cor: "#DB2777" },
    { id: "C8",  nome: "Chuveiro do banheiro social", curto: "Chuveiro social", tipo: "Chuveiro (TUE)", fase: "A", disj: 32, cabo: 6, cor: "#DC2626" },
    { id: "C9",  nome: "Chuveiro do banheiro da suíte", curto: "Chuveiro suíte", tipo: "Chuveiro (TUE)", fase: "B", disj: 32, cabo: 6, cor: "#E11D48" },
    { id: "C10", nome: "Ar-condicionado da suíte", curto: "Ar suíte", tipo: "Ar-condicionado (TUE)", fase: "A", disj: 16, cabo: 2.5, cor: "#047857" },
    { id: "C11", nome: "Ar-condicionado do quarto 1", curto: "Ar quarto 1", tipo: "Ar-condicionado (TUE)", fase: "B", disj: 10, cabo: 2.5, cor: "#0F9488" },
    { id: "C12", nome: "Ar-condicionado do quarto 2", curto: "Ar quarto 2", tipo: "Ar-condicionado (TUE)", fase: "B", disj: 10, cabo: 2.5, cor: "#4D7C0F" }
  ],
  reservas: 2,

  aparelhos: [
    { nome: "Chuveiro do banheiro social", c: "C8" }, { nome: "Chuveiro da suíte", c: "C9" },
    { nome: "Ar da suíte", c: "C10" }, { nome: "Ar do quarto 1", c: "C11" }, { nome: "Ar do quarto 2", c: "C12" },
    { nome: "Geladeira", c: "C6" }, { nome: "Micro-ondas", c: "C6" }, { nome: "Máquina de lavar", c: "C7" }, { nome: "Televisão da sala", c: "C4" }
  ],

  pontos: [
    { c:"C1", t:"luz",   x:1.3,  y:2.5,   va:100, com:"garagem" },
    { c:"C1", t:"luz",   x:2.7,  y:2.5,   va:100, com:"garagem" },
    { c:"C1", t:"arand", x:6.5,  y:-0.06, va:60,  com:"sala", obs:"Luz da fachada" },
    { c:"C1", t:"arand", x:11.5, y:-0.06, va:60,  com:"cozinha", obs:"Luz da fachada" },
    { c:"C1", t:"int",   x:3.94, y:4.6,   va:0,   com:"garagem" },
    { c:"C2", t:"luz",   x:5.5,  y:2.5,   va:100, com:"sala" },
    { c:"C2", t:"luz",   x:7.5,  y:2.5,   va:100, com:"sala" },
    { c:"C2", t:"int",   x:4.3,  y:4.94,  va:0,   com:"sala" },
    { c:"C2", t:"luz",   x:11.5, y:1.6,   va:100, com:"cozinha" },
    { c:"C2", t:"int",   x:9.06, y:2.7,   va:0,   com:"cozinha" },
    { c:"C2", t:"luz",   x:11.5, y:4.1,   va:100, com:"servico" },
    { c:"C2", t:"int",   x:9.06, y:4.6,   va:0,   com:"servico" },
    { c:"C3", t:"luz",   x:2,    y:6.6,   va:100, com:"suite" },
    { c:"C3", t:"int",   x:3.94, y:5.35,  va:0,   com:"suite" },
    { c:"C3", t:"luz",   x:2,    y:9.1,   va:100, com:"bwcs" },
    { c:"C3", t:"int",   x:3.94, y:8.5,   va:0,   com:"bwcs" },
    { c:"C3", t:"luz",   x:4.7,  y:7.5,   va:100, com:"corredor" },
    { c:"C3", t:"int",   x:5.34, y:5.3,   va:0,   com:"corredor" },
    { c:"C3", t:"luz",   x:7.05, y:7.5,   va:100, com:"q1" },
    { c:"C3", t:"int",   x:5.46, y:5.5,   va:0,   com:"q1" },
    { c:"C3", t:"luz",   x:9.6,  y:7.5,   va:100, com:"bwc" },
    { c:"C3", t:"int",   x:8.76, y:5.5,   va:0,   com:"bwc" },
    { c:"C3", t:"luz",   x:12.25,y:7.5,   va:100, com:"q2" },
    { c:"C3", t:"int",   x:10.56,y:5.5,   va:0,   com:"q2" },
    { c:"C4", t:"tb",    x:0.06, y:2.5,   va:100, com:"garagem" },
    { c:"C4", t:"tb",    x:3.94, y:1.0,   va:100, com:"garagem" },
    { c:"C4", t:"tb",    x:4.06, y:1.5,   va:100, com:"sala" },
    { c:"C4", t:"tb",    x:6.5,  y:0.06,  va:100, com:"sala", obs:"Tomada da televisão" },
    { c:"C4", t:"tb",    x:8.94, y:2.5,   va:100, com:"sala" },
    { c:"C4", t:"tb",    x:6.5,  y:4.94,  va:100, com:"sala" },
    { c:"C5", t:"tb",    x:0.06, y:6.0,   va:100, com:"suite" },
    { c:"C5", t:"tb",    x:2,    y:5.06,  va:100, com:"suite" },
    { c:"C5", t:"tb",    x:3.94, y:7.8,   va:100, com:"suite" },
    { c:"C5", t:"tb",    x:4.06, y:9.0,   va:100, com:"corredor" },
    { c:"C5", t:"tb",    x:8.64, y:7.5,   va:100, com:"q1" },
    { c:"C5", t:"tb",    x:7.0,  y:9.94,  va:100, com:"q1" },
    { c:"C5", t:"tb",    x:5.46, y:9.0,   va:100, com:"q1" },
    { c:"C5", t:"tb",    x:13.94,y:7.5,   va:100, com:"q2" },
    { c:"C5", t:"tb",    x:12.25,y:9.94,  va:100, com:"q2" },
    { c:"C5", t:"tb",    x:10.56,y:9.0,   va:100, com:"q2" },
    { c:"C6", t:"tm",    x:10.5, y:0.06,  va:600, com:"cozinha", obs:"Bancada" },
    { c:"C6", t:"tm",    x:12,   y:0.06,  va:600, com:"cozinha", obs:"Bancada" },
    { c:"C6", t:"tm",    x:13.94,y:1.5,   va:600, com:"cozinha", obs:"Micro-ondas" },
    { c:"C6", t:"tb",    x:9.06, y:1.2,   va:100, com:"cozinha", obs:"Geladeira" },
    { c:"C7", t:"tm",    x:13.94,y:4.1,   va:600, com:"servico", obs:"Máquina de lavar" },
    { c:"C7", t:"tm",    x:12,   y:4.94,  va:600, com:"servico" },
    { c:"C7", t:"tb",    x:10,   y:3.26,  va:100, com:"servico" },
    { c:"C7", t:"tm",    x:3.2,  y:8.26,  va:600, com:"bwcs", obs:"Bancada da pia" },
    { c:"C7", t:"tm",    x:10.44,y:6.0,   va:600, com:"bwc", obs:"Bancada da pia" },
    { c:"C8", t:"ch",    x:9.6,  y:9.94,  va:5500, com:"bwc", obs:"Chuveiro 5.500 W" },
    { c:"C9", t:"ch",    x:0.6,  y:9.94,  va:5500, com:"bwcs", obs:"Chuveiro 5.500 W" },
    { c:"C10",t:"ac",    x:0.06, y:7.2,   va:1300, com:"suite", obs:"Split 12.000 BTU" },
    { c:"C11",t:"ac",    x:7.05, y:9.94,  va:1000, com:"q1", obs:"Split 9.000 BTU" },
    { c:"C12",t:"ac",    x:13.94,y:9.0,   va:1000, com:"q2", obs:"Split 9.000 BTU" }
  ],

  fotos: [
    { etapa:"Marcação", titulo:"Marcação dos pontos na garagem", data:"02/10/2026", com:"garagem", local:[2,2.5,2.8], src:"", desc:"Posição das luminárias e tomadas marcada conforme o projeto." },
    { etapa:"Eletrodutos", titulo:"Eletrodutos na parede da cozinha", data:"05/10/2026", com:"cozinha", local:[11.2,0.06,1.4], src:"", desc:"Descidas para as tomadas da bancada, antes do reboco." },
    { etapa:"Eletrodutos", titulo:"Eletrodutos na laje da sala", data:"05/10/2026", com:"sala", local:[6.5,2.5,2.8], src:"", desc:"Trajeto dos circuitos C2 e C4 pela laje até o quadro." },
    { etapa:"Caixas", titulo:"Caixas das tomadas da suíte", data:"06/10/2026", com:"suite", local:[2,5.06,0.3], src:"", desc:"Caixas niveladas a 30 cm do piso acabado." },
    { etapa:"Quadro", titulo:"Caixa do quadro de luz", data:"06/10/2026", com:"corredor", local:[4.06,5.7,1.5], src:"", desc:"Quadro de embutir para 24 disjuntores, com espaço reserva." },
    { etapa:"Aterramento", titulo:"Haste de aterramento", data:"06/10/2026", com:"garagem", local:[-0.7,0.5,0], src:"", desc:"Haste cobreada junto ao padrão de entrada, com caixa de inspeção." }
  ],

  testes: [
    { o: "Testar o DR pelo botão de teste", q: "Todo mês" },
    { o: "Ver se algum disjuntor está quente ou com cheiro", q: "A cada 6 meses" },
    { o: "Limpeza e reaperto do quadro (Voltec)", q: "Todo ano" },
    { o: "Revisão completa da instalação", q: "A cada 5 anos" }
  ],
  historico: [
    { data: "Set/2026", txt: "Projeto elétrico e memorial de cálculo", por: "Igor Kauã · Voltec", mudou: "Projeto entregue e aprovado pelo dono." },
    { data: "Out/2026", txt: "Eletrodutos, caixas e quadro", por: "Equipe Voltec", mudou: "Infraestrutura feita e fotografada antes do reboco." },
    { data: "20/11/2026", txt: "Entrega da instalação", por: "Equipe Voltec", mudou: "Testes feitos, quadro identificado, RG colado no quadro." }
  ]
};
