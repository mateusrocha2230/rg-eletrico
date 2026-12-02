# RG Elétrico Voltec (versão de teste para os sócios)

Site estático. Não tem servidor, banco nem build. Abre direto no navegador.
Todos os dados são de demonstração (casa exemplo, código `RG-K7M2QX`).

## Como ver no computador

Abra `index.html` com duplo clique. Para o celular, publique no GitHub Pages (abaixo).

## Publicar no GitHub Pages

1. No GitHub, crie um repositório novo, por exemplo `rg-eletrico`.
2. Nesta pasta (`site`), rode:
   ```
   git init
   git add .
   git commit -m "RG Elétrico: versão de teste"
   git branch -M main
   git remote add origin https://github.com/SEU-USUARIO/rg-eletrico.git
   git push -u origin main
   ```
3. No repositório: Settings, Pages, Source "Deploy from a branch", branch `main`, pasta `/ (root)`.
4. Em 1 a 2 minutos o site abre em `https://SEU-USUARIO.github.io/rg-eletrico/`.
5. O RG de demonstração fica em `.../rg/K7M2QX/`. A área da equipe (teste) fica em `.../rg/K7M2QX/#admin`, senha `voltec26`.

## Atenção: repositório público

O GitHub Pages grátis só publica repositório público. Qualquer pessoa com o endereço abre o site.
Por isso:

- Use só dados de demonstração neste repositório. Nada de cliente real.
- O site pede `noindex` e tem `robots.txt` bloqueando buscadores, mas isso não é segurança.
- Para clientes reais, use hospedagem privada (por exemplo Cloudflare Pages, como a Simulação) e endereço do RG sorteado.
- Não há senha para ver planta e eletrodutos, por decisão do Igor. A proteção é o código sorteado no endereço.

## Estrutura

```
index.html              página de entrada para os sócios
app/app.css, app.js     o programa, igual para todos os RGs
app/vendor/             three.js (3D), guardado aqui para não depender de CDN
rg/K7M2QX/index.html    página do RG
rg/K7M2QX/dados.js      TODOS os dados da casa (único arquivo a editar por cliente)
rg/K7M2QX/fotos/        fotos da obra (o caminho vai em dados.js, campo "src")
app/quadro.js           desenha o quadro de luz realista a partir dos circuitos
app/parede3d.js         sala em 3D (ambiente fechado): gire e toque onde quer furar
app/override.js         aplica por cima de dados.js o que a equipe registrou neste navegador
app/equipe.js           entrada do QR Code, Área da equipe Voltec, planta DXF, modelo 3D e fotos
app/img/mascote.png     imagem do ajudante (o bonequinho da Voltec)
```

## Quadro igual ao do cliente

Sem configurar nada, o quadro é desenhado em ordem (6 disjuntores por fileira). Para copiar a ordem exata do quadro real, acrescente em `dados.js`:

```
quadro: { fileiras: [ ["C1","C2","C3","C4","C5","C6"], ["C7","C8","R","R"] ] }
```

`"R"` é vaga reservada e `null` é espaço vazio. Até 8 posições por fileira. Fileira 1 é o geral e fileira 2 é o DR com os DPS.

## Criar o RG de outro cliente

1. Copie a pasta `rg/K7M2QX` para `rg/<CÓDIGO NOVO>` (6 letras e números sorteados, sem ordem).
2. Edite `dados.js`: `id`, cliente, cômodos, circuitos, pontos, fotos, datas.
3. Ponha as fotos em `fotos/` e preencha `src` de cada foto.
4. O QR Code do adesivo aponta para `.../rg/<CÓDIGO NOVO>/`.

## O que já funciona

- Início com 6 botões, emergência, quadro de luz, "Desarmou?", cuidados e garantia.
- Entrada do QR Code com dois botões: "Acessar" (o dono vê o RG) e "Acesso restrito Voltec" (a equipe).
- Segurança para furar: o cômodo inteiro em 3D, fechado, que se gira com o dedo. A pessoa toca na parede onde quer furar e vê se pode, as distâncias até o canto e o chão e até o fio mais perto. "Visão geral" mostra a sala de cima; "Dentro da sala" é como um panorama. "Ver os fios" mostra os eletrodutos por dentro.
- Quadro de luz: toque num disjuntor e use "Desligar para ver o que apaga".
- Quadro de luz desenhado como o real: geral, DR com botão T, DPS, disjuntores, barras de neutro e terra, fios de fase (preto e vermelho), neutro azul e terra verde e amarelo.
- Ajudante (bonequinho) na tela inicial, com perguntas rápidas e dicas, e em dicas curtas nas telas.
- Contato da Voltec: (84) 99196-5631, com WhatsApp e ligar.
- Raio-X da parede (ilustração pelo projeto) e fotos da obra.
- Casa em 3D gerada dos dados (eletrodutos pelo teto e descida reta até a caixa).
- Posso ligar isso?: mostra só a capacidade do circuito.
- Histórico, registro de entrega, "casa vendida?", PDF para imprimir, lembrete mensal do DR.
- Área da equipe Voltec (botão da entrada, senha de teste `voltec26`): dados da casa, planta DXF (gera cômodos, pontos, quadro e circuitos), tabela de cômodos e de circuitos, ordem do quadro, foto do quadro, modelo 3D realista (.glb), fotos da obra, conferência das paredes, registro de serviços e exportação do `dados.js`.

## Como a equipe publica um RG

Enquanto o site não tem servidor, o que a equipe registra fica no navegador de quem registrou. Para valer para todos:

1. Em "Publicar", baixe o `dados.js` e os outros arquivos (fotos, modelo 3D, planta).
2. Coloque tudo na pasta `rg/<código>/` do repositório.
3. Envie ao GitHub.

A leitura do DXF é um rascunho: os cômodos saem das paredes e as áreas abertas (garagem, varanda, piscina) saem com medida provisória. Confira a tabela de cômodos e a de circuitos.

## O que ainda não existe

- Login de verdade e banco de dados. A senha da área da equipe está no código e serve só para teste.
- Gerar o `dados.js` automaticamente a partir do DXF. Hoje o DXF só é validado.
- Fotos reais com trena. O raio-X usa uma ilustração até a foto entrar.
- Domínio próprio. Só colar o adesivo em cliente depois de ter o domínio.
- Responsável técnico (TRT) no RG. Depende do aceite do professor.

Documentação da instalação feita pela Voltec. Não substitui laudo nem TRT.
